#!/usr/bin/env node
/**
 * test-ruleset-reload.ts — Ruleset reload action harness (REQ-672 / T827). [gate]
 *
 * Exercises `manage_ruleset (action: reload)` against a live server process:
 * classification into disjoint added/re_added/changed/unchanged/removed sets
 * plus errors, content-hash verification, per-class tool/resource/hydration
 * behavior, the restart_required warning on tool-digest changes, and the
 * `reload_rulesets` audit entry. Covers live add, unchanged retention, changed
 * hash refresh, corrupt rejection, remove and re-add (same and changed digest),
 * a fresh-process restart registering the updated tool, and audit visibility.
 *
 * Usage: `npx tsx scripts/test-ruleset-reload.ts`
 * Exit codes: 0 = pass, 1 = one or more assertions failed, 2 = fatal error.
 */
import { spawn, type ChildProcess } from "node:child_process";
import * as crypto from "node:crypto";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { computeContentHash } from "../src/rulesets.js";
import { PACKAGE_FORMAT } from "../src/generated/contract-fingerprints.js";
import { installHarnessGuard, harnessComplete } from "./lib/harness-guard.js";

installHarnessGuard();

const ROOT = join(import.meta.dirname!, "..");
const SERVER_SCRIPT = join(ROOT, "src", "index.ts");
const DATA_DIR = mkdtempSync(join(tmpdir(), "holonovel-ruleset-reload-"));

let passed = 0;
let failed = 0;
async function test(name: string, fn: () => void | Promise<void>): Promise<void> {
  try {
    await fn();
    passed++;
    console.log(`  PASS ${name}`);
  } catch (e: any) {
    failed++;
    console.error(`  FAIL ${name}: ${e?.message ?? e}`);
  }
}
function assert(cond: unknown, message: string): void {
  if (!cond) throw new Error(message);
}
function assertIncludes(hay: string, needle: string, ctx = ""): void {
  if (!hay.includes(needle)) throw new Error(`${ctx} expected to include '${needle}'`);
}
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ── Package fixture writer ─────────────────────────────────────────────
interface PackageSpec {
  slug: string;
  modelContent?: string;
  indexContent?: string;
  toolName?: string;
  toolTitle?: string;
  resourceText?: string;
  manifestHashOverride?: string;
  manifestText?: string;
  omitResource?: boolean;
}
function packageParts(spec: PackageSpec) {
  const modelContent = spec.modelContent ?? `Original entry for ${spec.slug}.`;
  const indexContent = spec.indexContent ?? modelContent;
  const index = [
    {
      id: "entry",
      anchor: "Entry",
      source_file: `${spec.slug}.md`,
      content: indexContent,
      category: "concepts",
      confidence: "HIGH",
    },
  ];
  const model = {
    concepts: { entry: { name: "Entry", content: modelContent, source_file: `${spec.slug}.md` } },
    tables: {},
    generation_tables: {},
  };
  const tools = [
    {
      name: spec.toolName ?? "lookup_entry",
      title: spec.toolTitle ?? "Lookup Entry",
      description:
        `Look up an entry in the ${spec.slug} ruleset. Use when: you need the entry. ` +
        `Do NOT use when: the ruleset is unknown — use manage_context.`,
      kind: "lookup",
      collection: "concepts",
      group: "lookup",
      phases: ["none", "setup", "scene", "combat", "downtime", "closed"],
      mutation_class: "read",
      inputSchema: {
        type: "object",
        properties: { key: { type: "string", description: "Entry key or name." } },
        required: ["key"],
      },
    },
  ];
  const resources = spec.omitResource
    ? []
    : [
        {
          name: "note",
          uri: `holotest://${spec.slug}/note`,
          title: "Note",
          mimeType: "text/plain",
          text: spec.resourceText ?? `Original resource text for ${spec.slug}.`,
        },
      ];
  const prompts: any[] = [];
  const manifest = {
    slug: spec.slug,
    name: `${spec.slug} reload fixture`,
    host_version: "2026.12.28",
    package_format: PACKAGE_FORMAT,
    content_hash: spec.manifestHashOverride ?? computeContentHash(index, model, tools, resources, prompts),
    built_at: "2026-12-28T00:00:00.000Z",
    counts: { index: index.length, tools: tools.length },
  };
  return { index, model, tools, resources, prompts, manifest };
}
function writePackage(spec: PackageSpec) {
  const parts = packageParts(spec);
  const dir = join(DATA_DIR, "rulesets", spec.slug);
  mkdirSync(dir, { recursive: true });
  if (spec.manifestText !== undefined) {
    writeFileSync(join(dir, "manifest.json"), spec.manifestText);
    return parts;
  }
  const files: Record<string, any> = {
    "manifest.json": parts.manifest,
    "index.json": parts.index,
    "model.json": parts.model,
    "tools.json": parts.tools,
    "resources.json": parts.resources,
    "prompts.json": parts.prompts,
  };
  for (const [name, obj] of Object.entries(files)) {
    writeFileSync(join(dir, name), JSON.stringify(obj, null, 2) + "\n");
  }
  return parts;
}
function toolDigest(tools: any[]): string {
  return crypto.createHash("sha256").update(JSON.stringify(tools)).digest("hex");
}
function resourceUri(slug: string): string {
  return `holotest://${slug}/note`;
}

// ── MCP client ─────────────────────────────────────────────────────────
interface Client {
  proc: ChildProcess;
  send(method: string, params: any): Promise<any>;
  stderr(): string;
}
function bootClient(): Client {
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    TTRPG_DATA_DIR: DATA_DIR,
    TTRPG_STARTER_NOVEL: "off",
  };
  delete env.HOLONOVEL_NO_AUTOSTART;
  delete env.TTRPG_NOVEL;
  delete env.TTRPG_RULESETS;
  const proc = spawn("npx", ["tsx", SERVER_SCRIPT], { env, stdio: ["pipe", "pipe", "pipe"] });
  let nextId = 0;
  let buffer = "";
  let errTail = "";
  const pending = new Map<number, (value: any) => void>();
  proc.stdout!.on("data", (data: Buffer) => {
    buffer += data.toString();
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.trim()) continue;
      let msg: any;
      try {
        msg = JSON.parse(line);
      } catch {
        continue; // Non-JSON diagnostic on stdout is not a protocol response.
      }
      if (msg.id !== undefined && pending.has(msg.id)) {
        pending.get(msg.id)!(msg);
        pending.delete(msg.id);
      }
    }
  });
  proc.stderr!.on("data", (data: Buffer) => {
    errTail = (errTail + data.toString()).slice(-4000);
  });
  const send = (method: string, params: any) =>
    new Promise<any>((resolve, reject) => {
      const id = ++nextId;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`MCP ${method} timed out; stderr: ${errTail.slice(-500)}`));
      }, 30000);
      pending.set(id, (msg: any) => {
        clearTimeout(timer);
        resolve(msg);
      });
      proc.stdin!.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
    });
  return { proc, send, stderr: () => errTail };
}
async function startServer(): Promise<Client> {
  const client = bootClient();
  await client.send("initialize", {
    protocolVersion: "2024-11-05",
    capabilities: {},
    clientInfo: { name: "ruleset-reload", version: "1" },
  });
  client.proc.stdin!.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
  await sleep(300);
  return client;
}
async function stopServer(client: Client): Promise<void> {
  await new Promise<void>((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      resolve();
    };
    const timer = setTimeout(() => {
      try {
        client.proc.kill("SIGKILL");
      } catch {
        // Process already gone; finish resolves below.
      }
      finish();
    }, 2000);
    client.proc.once("exit", () => {
      clearTimeout(timer);
      finish();
    });
    client.proc.kill();
  });
}

async function callTool(client: Client, name: string, args: Record<string, unknown> = {}): Promise<string> {
  const res = await client.send("tools/call", { name, arguments: args });
  if (res?.error) throw new Error(`${name}: ${res.error.message ?? JSON.stringify(res.error)}`);
  const content = res?.result?.content ?? [];
  return content.map((part: any) => part?.text ?? "").join("\n");
}
async function listToolNames(client: Client): Promise<string[]> {
  const res = await client.send("tools/list", { _meta: { scope: "all" } });
  if (res?.error) throw new Error(`tools/list: ${res.error.message ?? JSON.stringify(res.error)}`);
  return ((res?.result?.tools ?? []) as any[]).map((tool) => String(tool.name));
}
async function listResourceUris(client: Client): Promise<string[]> {
  const res = await client.send("resources/list", {});
  if (res?.error) throw new Error(`resources/list: ${res.error.message ?? JSON.stringify(res.error)}`);
  return ((res?.result?.resources ?? []) as any[]).map((resource) => String(resource.uri));
}
async function readResource(client: Client, uri: string): Promise<{ ok: boolean; text: string }> {
  const res = await client.send("resources/read", { uri });
  if (res?.error) return { ok: false, text: String(res.error.message ?? JSON.stringify(res.error)) };
  const text = ((res?.result?.contents ?? []) as any[]).map((part) => String(part?.text ?? "")).join("\n");
  if (res?.result?.isError) return { ok: false, text };
  return { ok: true, text };
}
async function manageList(client: Client): Promise<any[]> {
  return JSON.parse(await callTool(client, "manage_ruleset", { action: "list" }));
}
async function listState(client: Client, slug: string): Promise<string | undefined> {
  const list = await manageList(client);
  return list.find((entry: any) => entry?.slug === slug)?.state;
}
async function health(client: Client): Promise<any> {
  return JSON.parse(await callTool(client, "manage_diagnostics", { action: "health" }));
}

function assertClassification(res: any): void {
  for (const key of ["added", "re_added", "changed", "unchanged", "removed", "errors", "restart_required"]) {
    assert(Array.isArray(res?.[key]), `reload response missing array '${key}'`);
  }
  const sets = ["added", "re_added", "changed", "unchanged", "removed"];
  const seen = new Map<string, string>();
  for (const key of sets) {
    const arr: string[] = res[key];
    const sorted = [...arr].sort((a, b) => a.localeCompare(b));
    assert(JSON.stringify(arr) === JSON.stringify(sorted), `reload '${key}' is not sorted: ${JSON.stringify(arr)}`);
    for (const slug of arr) {
      assert(!seen.has(slug), `reload slug '${slug}' appears in both ${seen.get(slug)} and ${key}`);
      seen.set(slug, key);
    }
  }
  const errorSlugs: string[] = res.errors.map((e: any) => e?.slug);
  const sortedErrors = [...errorSlugs].sort((a, b) => a.localeCompare(b));
  assert(JSON.stringify(errorSlugs) === JSON.stringify(sortedErrors), "reload errors are not sorted by slug");
  for (const entry of res.errors) {
    assert(typeof entry?.reason === "string" && entry.reason.length > 0, `reload error missing reason: ${JSON.stringify(entry)}`);
    assert(!seen.has(entry.slug), `error slug '${entry.slug}' also appears in ${seen.get(entry.slug)}`);
  }
  const rrSlugs: string[] = res.restart_required.map((r: any) => r?.slug);
  const sortedRr = [...rrSlugs].sort((a, b) => a.localeCompare(b));
  assert(JSON.stringify(rrSlugs) === JSON.stringify(sortedRr), "restart_required is not sorted by slug");
  for (const entry of res.restart_required) {
    assert(
      ["re_added", "changed"].includes(seen.get(entry.slug) ?? ""),
      `restart_required slug '${entry.slug}' is not in re_added or changed`,
    );
    for (const field of ["slug", "reason", "previous_tool_digest", "current_tool_digest"]) {
      assert(typeof entry?.[field] === "string", `restart_required entry missing string '${field}'`);
    }
  }
}
async function reload(client: Client): Promise<any> {
  const text = await callTool(client, "manage_ruleset", { action: "reload" });
  let parsed: any;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(`reload did not return JSON: ${text.slice(0, 200)}`);
  }
  assertClassification(parsed);
  return parsed;
}

async function main(): Promise<void> {
  console.log("=== Ruleset reload action (REQ-672 / T827) ===\n");
  mkdirSync(join(DATA_DIR, "rulesets"), { recursive: true });
  let client: Client | null = await startServer();

  try {
    await test("T827/REQ-672: live add registers tools and resources without restart", async () => {
      writePackage({ slug: "liveadd", resourceText: "live add resource text" });
      const res = await reload(client!);
      assert(JSON.stringify(res.added) === JSON.stringify(["liveadd"]), `added: ${JSON.stringify(res.added)}`);
      assert(res.re_added.length === 0 && res.changed.length === 0 && res.unchanged.length === 0 && res.removed.length === 0 && res.errors.length === 0 && res.restart_required.length === 0, `unexpected other classes: ${JSON.stringify(res)}`);
      const names = await listToolNames(client!);
      assertIncludes(names.join(","), "liveadd_lookup_entry", "live-add tool listed");
      const looked = await callTool(client!, "liveadd_lookup_entry", { key: "entry" });
      assertIncludes(looked, "Original entry for liveadd.", "live-add tool callable");
      const uris = await listResourceUris(client!);
      assert(uris.includes(resourceUri("liveadd")), "live-add resource listed");
      const read = await readResource(client!, resourceUri("liveadd"));
      assert(read.ok && read.text.includes("live add resource text"), `live-add resource read: ${JSON.stringify(read)}`);
    });

    await test("T827/REQ-672: unchanged reload retains hydration, tools, and resources", async () => {
      // Hydrate the package through a tool call before the no-op reload.
      await callTool(client!, "liveadd_lookup_entry", { key: "entry" });
      assert((await listState(client!, "liveadd")) === "loaded", "package should be hydrated before reload");
      const beforeHealth = await health(client!);
      const res = await reload(client!);
      assert(res.unchanged.includes("liveadd"), `unchanged: ${JSON.stringify(res.unchanged)}`);
      assert(!res.added.includes("liveadd") && !res.changed.includes("liveadd"), "unchanged slug misclassified");
      assert(res.restart_required.length === 0, "unchanged reload requested restart");
      assert((await listState(client!, "liveadd")) === "loaded", "unchanged reload dropped hydration");
      const afterHealth = await health(client!);
      assert(beforeHealth.rulesets_hydrated === afterHealth.rulesets_hydrated, `hydration count changed: ${beforeHealth.rulesets_hydrated} -> ${afterHealth.rulesets_hydrated}`);
      const names = await listToolNames(client!);
      assertIncludes(names.join(","), "liveadd_lookup_entry", "unchanged tool retained");
      const read = await readResource(client!, resourceUri("liveadd"));
      assert(read.ok && read.text.includes("live add resource text"), "unchanged resource retained");
    });

    await test("T827/REQ-672: changed package with same tool digest refreshes data and resources without restart", async () => {
      writePackage({ slug: "liveadd", modelContent: "Updated data body for liveadd.", indexContent: "Updated searchable content.", resourceText: "updated resource text" });
      const res = await reload(client!);
      assert(res.changed.includes("liveadd"), `changed: ${JSON.stringify(res.changed)}`);
      assert(res.restart_required.length === 0, `same-digest change requested restart: ${JSON.stringify(res.restart_required)}`);
      assert((await listState(client!, "liveadd")) === "installed", "changed reload did not invalidate hydration");
      const looked = await callTool(client!, "liveadd_lookup_entry", { key: "entry" });
      assertIncludes(looked, "Updated data body for liveadd.", "refreshed data after change");
      const read = await readResource(client!, resourceUri("liveadd"));
      assert(read.ok && read.text.includes("updated resource text"), "refreshed resource after change");
      const names = await listToolNames(client!);
      assertIncludes(names.join(","), "liveadd_lookup_entry", "changed same-digest tool stays visible");
    });

    await test("T827/REQ-672: changed package with changed tool digest refreshes resources, keeps handlers, warns restart", async () => {
      const oldParts = writePackage({ slug: "changedtools", resourceText: "changedtools resource v1" });
      const add = await reload(client!);
      assert(add.added.includes("changedtools"), `changedtools add: ${JSON.stringify(add)}`);
      assert((await listToolNames(client!)).includes("changedtools_lookup_entry"), "changedtools tool listed");
      const oldDigest = toolDigest(oldParts.tools);
      const newParts = writePackage({ slug: "changedtools", toolTitle: "Lookup Entry v2", resourceText: "changedtools resource v2" });
      const newDigest = toolDigest(newParts.tools);
      assert(oldDigest !== newDigest, "tool digest fixture did not change");
      const res = await reload(client!);
      assert(res.changed.includes("changedtools"), `changedtools change: ${JSON.stringify(res.changed)}`);
      assert(res.restart_required.length === 1 && res.restart_required[0].slug === "changedtools", `restart_required: ${JSON.stringify(res.restart_required)}`);
      const entry = res.restart_required[0];
      assert(entry.previous_tool_digest === oldDigest, `previous_tool_digest ${entry.previous_tool_digest} != ${oldDigest}`);
      assert(entry.current_tool_digest === newDigest, `current_tool_digest ${entry.current_tool_digest} != ${newDigest}`);
      assertIncludes(entry.reason, "changedtools", "restart reason names slug");
      assertIncludes(entry.reason, oldDigest, "restart reason names previous digest");
      assertIncludes(entry.reason, newDigest, "restart reason names current digest");
      assert((await listToolNames(client!)).includes("changedtools_lookup_entry"), "changed-digest tool visibility kept");
      const looked = await callTool(client!, "changedtools_lookup_entry", { key: "entry" });
      assertIncludes(looked, "Original entry for changedtools.", "changed-digest handler still serves");
      const read = await readResource(client!, resourceUri("changedtools"));
      assert(read.ok && read.text.includes("changedtools resource v2"), "changed-digest resources refreshed");
    });

    await test("T827/REQ-672: corrupt and malformed packages reject into errors, hide tools, deregister resources", async () => {
      writePackage({ slug: "corrupt", resourceText: "corrupt resource text" });
      const added = await reload(client!);
      assert(added.added.includes("corrupt"), `corrupt add: ${JSON.stringify(added)}`);
      await callTool(client!, "corrupt_lookup_entry", { key: "entry" });
      assert((await listToolNames(client!)).includes("corrupt_lookup_entry"), "corrupt tool listed before corruption");
      assert((await listResourceUris(client!)).includes(resourceUri("corrupt")), "corrupt resource listed before corruption");
      // Rewrite the manifest with a different content hash while the parts stay unchanged.
      writePackage({ slug: "corrupt", manifestHashOverride: "0".repeat(64), resourceText: "corrupt resource text" });
      // A malformed manifest in a newly placed directory.
      const malformedDir = join(DATA_DIR, "rulesets", "malformed");
      mkdirSync(malformedDir, { recursive: true });
      writeFileSync(join(malformedDir, "manifest.json"), "{not valid json\n");
      const res = await reload(client!);
      const corruptErr = res.errors.find((e: any) => e.slug === "corrupt");
      const malformedErr = res.errors.find((e: any) => e.slug === "malformed");
      assert(corruptErr, `corrupt not in errors: ${JSON.stringify(res.errors)}`);
      assertIncludes(corruptErr.reason, "content hash mismatch", "corrupt rejection reason");
      assert(malformedErr, `malformed not in errors: ${JSON.stringify(res.errors)}`);
      assertIncludes(malformedErr.reason, "unreadable manifest", "malformed rejection reason");
      assert(!res.added.includes("corrupt") && !res.re_added.includes("corrupt") && !res.changed.includes("corrupt") && !res.unchanged.includes("corrupt") && !res.removed.includes("corrupt"), "corrupt leaked into a classification set");
      assert(!(await manageList(client!)).some((entry: any) => entry.slug === "corrupt"), "corrupt still installed after error");
      const names = await listToolNames(client!);
      assert(!names.includes("corrupt_lookup_entry"), "corrupt tool still listed");
      const called = await callTool(client!, "corrupt_lookup_entry", { key: "entry" });
      assertIncludes(called, "[ERROR] [STATE_CONFLICT]", "corrupt tool dispatch refused");
      assertIncludes(called, "not installed", "corrupt dispatch names not installed");
      assert(!(await listResourceUris(client!)).includes(resourceUri("corrupt")), "corrupt resource still listed");
      const read = await readResource(client!, resourceUri("corrupt"));
      assert(!read.ok || !read.text.includes("corrupt resource text"), "corrupt resource still readable");
    });

    await test("T827/REQ-672: removed package deregisters resources and hides tools without restart", async () => {
      writePackage({ slug: "removable", resourceText: "removable resource text" });
      const add = await reload(client!);
      assert(add.added.includes("removable"), `removable add: ${JSON.stringify(add)}`);
      assert((await listToolNames(client!)).includes("removable_lookup_entry"), "removable tool listed before removal");
      assert((await listResourceUris(client!)).includes(resourceUri("removable")), "removable resource listed before removal");
      rmSync(join(DATA_DIR, "rulesets", "removable"), { recursive: true, force: true });
      const res = await reload(client!);
      assert(res.removed.includes("removable"), `removed: ${JSON.stringify(res.removed)}`);
      assert(res.restart_required.length === 0, "removal requested restart");
      assert(!(await manageList(client!)).some((entry: any) => entry.slug === "removable"), "removed package still installed");
      const names = await listToolNames(client!);
      assert(!names.includes("removable_lookup_entry"), "removed tool still listed");
      const called = await callTool(client!, "removable_lookup_entry", { key: "entry" });
      assertIncludes(called, "[ERROR] [STATE_CONFLICT]", "removed tool still dispatchable");
      assertIncludes(called, "not installed", "removed tool handler remains but is hidden by installed-set filter");
      assert(!(await listResourceUris(client!)).includes(resourceUri("removable")), "removed resource still listed");
      const read = await readResource(client!, resourceUri("removable"));
      assert(!read.ok || !read.text.includes("removable resource text"), "removed resource still readable");
    });

    await test("T827/REQ-672: re-added package with same tool digest restores visibility and resources", async () => {
      writePackage({ slug: "removable", resourceText: "removable resource re-added" });
      const res = await reload(client!);
      assert(res.re_added.includes("removable"), `re_added: ${JSON.stringify(res.re_added)}`);
      assert(!res.added.includes("removable") && !res.changed.includes("removable"), "re-added slug misclassified");
      assert(res.restart_required.length === 0, `same-digest re-add requested restart: ${JSON.stringify(res.restart_required)}`);
      assert((await listToolNames(client!)).includes("removable_lookup_entry"), "re-added same-digest tool not visible");
      const looked = await callTool(client!, "removable_lookup_entry", { key: "entry" });
      assertIncludes(looked, "Original entry for removable.", "re-added same-digest tool callable");
      const read = await readResource(client!, resourceUri("removable"));
      assert(read.ok && read.text.includes("removable resource re-added"), "re-added same-digest resources registered");
    });

    await test("T827/REQ-672: reload is audited as reload_rulesets on audit://novel", async () => {
      const created = await callTool(client!, "manage_novel", { action: "create", name: "reload-audit" });
      assertIncludes(created, "[OK]", "Novel created for audit");
      await callTool(client!, "set_badge", { badge: "game_master" });
      writePackage({ slug: "audited", resourceText: "audited resource text" });
      const res = await reload(client!);
      assert(res.added.includes("audited"), `audited add: ${JSON.stringify(res.added)}`);
      const audit = await readResource(client!, "audit://novel");
      assert(audit.ok, `audit resource read failed: ${audit.text.slice(0, 200)}`);
      const line = audit.text.split("\n").find((l) => l.includes("reload_rulesets"));
      assert(line, "reload_rulesets missing from audit://novel");
      assertIncludes(line!, "security_event", "reload_rulesets audit entry lacks security_event");
      assertIncludes(line!, "audited", "reload_rulesets audit entry lacks classification summary");
    });

    await test("T827/REQ-672: re-added changed-digest package stays hidden, refreshes resources, warns restart, and a restart registers fresh tools", async () => {
      const oldParts = writePackage({ slug: "readdedchanged", toolName: "lookup_old", resourceText: "readd old resource" });
      const oldDigest = toolDigest(oldParts.tools);
      const add = await reload(client!);
      assert(add.added.includes("readdedchanged"), `readdedchanged add: ${JSON.stringify(add)}`);
      assert((await listToolNames(client!)).includes("readdedchanged_lookup_old"), "old tool listed before removal");
      assert((await readResource(client!, resourceUri("readdedchanged"))).text.includes("readd old resource"), "old resource readable");
      rmSync(join(DATA_DIR, "rulesets", "readdedchanged"), { recursive: true, force: true });
      const removed = await reload(client!);
      assert(removed.removed.includes("readdedchanged"), `readdedchanged removal: ${JSON.stringify(removed.removed)}`);
      const newParts = writePackage({
        slug: "readdedchanged",
        toolName: "lookup_new",
        modelContent: "Fresh model content after restart.",
        resourceText: "readd new resource",
      });
      const newDigest = toolDigest(newParts.tools);
      assert(oldDigest !== newDigest, "changed-digest fixture did not change digest");
      const res = await reload(client!);
      assert(res.re_added.includes("readdedchanged"), `re-added changed digest: ${JSON.stringify(res.re_added)}`);
      assert(!res.added.includes("readdedchanged"), "re-added changed-digest slug leaked into added");
      assert(res.restart_required.length === 1 && res.restart_required[0].slug === "readdedchanged", `restart_required: ${JSON.stringify(res.restart_required)}`);
      const entry = res.restart_required[0];
      assert(entry.previous_tool_digest === oldDigest, `previous_tool_digest mismatch: ${entry.previous_tool_digest}`);
      assert(entry.current_tool_digest === newDigest, `current_tool_digest mismatch: ${entry.current_tool_digest}`);
      assertIncludes(entry.reason, "readdedchanged", "restart reason names slug");
      assertIncludes(entry.reason, oldDigest, "restart reason names previous digest");
      assertIncludes(entry.reason, newDigest, "restart reason names current digest");
      const names = await listToolNames(client!);
      assert(!names.includes("readdedchanged_lookup_old"), "re-added changed-digest old tool still listed");
      assert(!names.includes("readdedchanged_lookup_new"), "re-added changed-digest new tool listed before restart");
      const called = await callTool(client!, "readdedchanged_lookup_old", { key: "entry" });
      assertIncludes(called, "[ERROR] [STATE_CONFLICT]", "hidden pending-restart tool dispatch not refused");
      assertIncludes(called.toLowerCase(), "restart", "hidden pending-restart refusal does not name restart");
      const read = await readResource(client!, resourceUri("readdedchanged"));
      assert(read.ok && read.text.includes("readd new resource"), "re-added changed-digest resources not refreshed");
      assert((await listResourceUris(client!)).includes(resourceUri("readdedchanged")), "re-added changed-digest resource not listed");

      // A fresh process (restart) registers the new tool schema from disk.
      await stopServer(client!);
      const fresh = await startServer();
      try {
        const freshNames = await listToolNames(fresh);
        assert(freshNames.includes("readdedchanged_lookup_new"), "restart did not register the fresh tool");
        assert(!freshNames.includes("readdedchanged_lookup_old"), "restart kept the retired tool");
        const freshCall = await callTool(fresh, "readdedchanged_lookup_new", { key: "entry" });
        assertIncludes(freshCall, "Fresh model content after restart.", "fresh tool callable after restart");
      } finally {
        await stopServer(fresh);
      }
      client = null;
    });
  } finally {
    if (client) await stopServer(client);
    rmSync(DATA_DIR, { recursive: true, force: true });
  }

  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed === 0) harnessComplete();
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});
