#!/usr/bin/env node
/**
 * test-conformance.ts — Appendix D MCP conformance (G0b / T184). [gate]
 *
 * Launches the server against the Appendix W.1 fixture, creates a Novel and the
 * artifact set every listed resource template needs, then asserts the Appendix D
 * checklist: the advertised capability set, unique tool names with output
 * schemas, tool-error semantics, resource list/template media types and titles,
 * Markdown reads with a source header, the structured `?format=json` selector,
 * `run_workflow`'s required `intent` argument, badge gating, and MCP Apps
 * negotiation.
 *
 * Cases are named `T184/<REQ>` and collected, not stopped at the first failure.
 *
 * Usage: npx tsx scripts/test-conformance.ts
 * Exit codes: 0 = every case passed, 1 = one or more failed, 2 = fatal.
 *
 * REQ citations: REQ-022b (resources: Markdown + source header, media type and
 * title), REQ-023b (prompt titles and argument descriptions), REQ-426c (MCP Apps
 * negotiation), REQ-015 (action classification), REQ-149 (the G0b gate and its
 * evidence record), REQ-425a (output format catalog), REQ-032 (badge gating),
 * REQ-548b (output schemas), REQ-001 (tool-error semantics).
 */

import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { installHarnessGuard, harnessComplete } from "./lib/harness-guard.js";
import {
  assert,
  assertContains,
  bootReplayClient,
  fencedBlockAfter,
  type ReplayClient,
} from "./lib/transcript-replay.js";

installHarnessGuard();

const SERVER_SCRIPT = join(import.meta.dirname!, "..", "src", "index.ts");
const SPEC_PATH = join(import.meta.dirname!, "..", "..", "spec", "appendices-fixtures.md");
const DATA_DIR = mkdtempSync(join(tmpdir(), "holonovel-conformance-"));
const SLUG = "g0b-conformance";

// ── Test bookkeeping ───────────────────────────────────────────────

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

const specText = readFileSync(SPEC_PATH, "utf-8");
const W1 = fencedBlockAfter(specText, "### W.1", "spec/appendices-fixtures.md");

const HEADER = /^> \*\*Source:\*\* `[^`]+`$/;

function firstTwoLines(text: string): string[] {
  return text.split("\n").slice(0, 2);
}

function hasSourceHeader(text: string, uri: string): boolean {
  return firstTwoLines(text).some((line) => HEADER.test(line) && line.includes(uri.split("?")[0]!));
}

function parsesAsJson(text: string): boolean {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}

type Client = ReplayClient;

async function boot(capabilities?: Record<string, unknown>, clientName = "conformance"): Promise<Client> {
  return bootReplayClient({ serverScript: SERVER_SCRIPT, dataDir: DATA_DIR, clientName, capabilities });
}

async function listResources(c: Client): Promise<Array<Record<string, any>>> {
  const raw = await c.send("resources/list", {});
  assert(!raw.error, `resources/list: ${raw.error?.message ?? ""}`);
  return raw.result?.resources ?? [];
}

async function listTemplates(c: Client): Promise<Array<Record<string, any>>> {
  const raw = await c.send("resources/templates/list", {});
  assert(!raw.error, `resources/templates/list: ${raw.error?.message ?? ""}`);
  return raw.result?.resourceTemplates ?? [];
}

async function seedNovel(c: Client): Promise<void> {
  const create = await c.call("manage_novel", { action: "create", name: "G0b Conformance" });
  assert(!create.isError, `manage_novel create failed: ${create.text.slice(0, 160)}`);
  const convert = await c.call("manage_world", { action: "convert", source: W1 });
  assert(!convert.isError, `manage_world convert failed: ${convert.text.slice(0, 160)}`);
  const character = await c.call("manage_character", { action: "create", name: "Conformance Hero" });
  assert(!character.isError, `manage_character create failed: ${character.text.slice(0, 160)}`);
  const npc = await c.call("manage_npc", { action: "create", name: "Conformance Keeper", location: "The Entrance Chamber" });
  assert(!npc.isError, `manage_npc create failed: ${npc.text.slice(0, 160)}`);
  const lore = await c.call("manage_lore", { action: "set", key: "conformance lore", content: "A conformance secret." });
  assert(!lore.isError, `manage_lore set failed: ${lore.text.slice(0, 160)}`);
  const countdown = await c.call("manage_countdown", { action: "set", name: "Conformance Clock", ticks: 3 });
  assert(!countdown.isError, `manage_countdown set failed: ${countdown.text.slice(0, 160)}`);
  const scene = await c.call("manage_scene", {
    action: "set",
    description: "A vast hall carved from living stone.",
    location: "The Entrance Chamber",
  });
  assert(!scene.isError, `manage_scene set failed: ${scene.text.slice(0, 160)}`);
}

async function main(): Promise<void> {
  console.log("Appendix D MCP conformance (G0b / T184)");
  console.log(`  spec: ${SPEC_PATH}`);
  console.log(`  W.1:  ${W1.split("\n").length} lines`);

  let client: Client | null = null;
  let appsClient: Client | null = null;
  try {
    client = await boot();
    await seedNovel(client);

    await test("T184/APPENDIX-D: capabilities are exactly tools, resources, prompts, extensions", () => {
      const caps = client!.capabilities;
      const problems: string[] = [];
      const keys = Object.keys(caps).sort();
      if (JSON.stringify(keys) !== JSON.stringify(["extensions", "prompts", "resources", "tools"])) {
        problems.push(`advertised capabilities are ${JSON.stringify(keys)}`);
      }
      for (const surface of ["tools", "resources", "prompts"] as const) {
        if (caps[surface]?.listChanged === true) problems.push(`${surface} advertises listChanged`);
      }
      if (caps.resources?.subscribe === true) problems.push("resources advertises subscribe");
      if (!(caps.extensions && "io.modelcontextprotocol/ui" in caps.extensions)) {
        problems.push("the MCP Apps extension is not declared");
      }
      assert(problems.length === 0, problems.join("; "));
    });

    await test("T184/REQ-548b: tools/list names are unique and every tool declares an output schema", async () => {
      const raw = await client!.send("tools/list", {});
      const tools: any[] = raw.result?.tools ?? [];
      assert(tools.length > 0, "tools/list is empty");
      const names = tools.map((t) => t.name);
      assert(new Set(names).size === names.length, "tools/list contains a duplicate name");
      const missing = tools.filter((t) => !t.outputSchema).map((t) => t.name);
      assert(missing.length === 0, `tools without an outputSchema: ${missing.join(", ")}`);
    });

    await test("T184/REQ-001: a known-absent lookup is a result with isError and [NOT_FOUND]", async () => {
      const raw = await client!.send("tools/call", {
        name: "manage_character",
        arguments: { action: "sheet", entity_id: "missing" },
      });
      assert(!raw.error, `the call returned a JSON-RPC error: ${raw.error?.message ?? ""}`);
      assert(raw.result?.isError === true, "isError is not true");
      const text = (raw.result?.content ?? []).map((c: any) => c.text ?? "").join("\n");
      assertContains(text, "[ERROR]", "REQ-001 prefix");
      assertContains(text, "[NOT_FOUND]", "REQ-001 category");
    });

    await test("T184/REQ-022b: every listed resource declares a title and media type, ui:// hidden", async () => {
      const resources = await listResources(client!);
      assert(resources.length > 0, "resources/list is empty");
      const problems: string[] = [];
      for (const r of resources) {
        if (!r.title) problems.push(`${r.uri} has no title`);
        if (!r.mimeType) problems.push(`${r.uri} has no mimeType`);
        if (String(r.uri).startsWith("ui://")) problems.push(`${r.uri} is advertised without negotiation`);
        else if (r.mimeType !== "text/markdown") problems.push(`${r.uri} declares ${r.mimeType}`);
      }
      assert(problems.length === 0, problems.slice(0, 4).join("; "));
    });

    await test("T184/REQ-022b: every resource template declares a title and media type, ui:// hidden", async () => {
      const templates = await listTemplates(client!);
      assert(templates.length > 0, "resources/templates/list is empty");
      const problems: string[] = [];
      for (const t of templates) {
        if (!t.title) problems.push(`${t.uriTemplate} has no title`);
        if (!t.mimeType) problems.push(`${t.uriTemplate} has no mimeType`);
        if (String(t.uriTemplate).startsWith("ui://")) problems.push(`${t.uriTemplate} is advertised without negotiation`);
        else if (t.mimeType !== "text/markdown") problems.push(`${t.uriTemplate} declares ${t.mimeType}`);
      }
      assert(problems.length === 0, problems.slice(0, 4).join("; "));
    });

    await test("T184/REQ-022b: every listed resource reads as Markdown with a source header", async () => {
      const resources = await listResources(client!);
      const problems: string[] = [];
      for (const r of resources) {
        const uri = String(r.uri);
        if (uri.startsWith("ui://")) continue;
        const raw = await client!.send("resources/read", { uri });
        if (raw.error) {
          problems.push(`${uri} read failed: ${raw.error.message}`);
          continue;
        }
        const contents = raw.result?.contents ?? [];
        const text = contents.map((x: any) => x.text ?? "").join("\n");
        const mime = contents[0]?.mimeType ?? "";
        if (!String(mime).startsWith("text/markdown")) problems.push(`${uri} returned ${mime}`);
        if (!hasSourceHeader(text, uri)) problems.push(`${uri} has no source header`);
        if (parsesAsJson(text)) problems.push(`${uri} returned a bare JSON value`);
      }
      assert(problems.length === 0, problems.slice(0, 4).join("; "));
    });

    await test("T184/REQ-425a: entity://current is Markdown and ?format=json is structured", async () => {
      const md = await client!.send("resources/read", { uri: "entity://current" });
      const mdText = (md.result?.contents ?? []).map((x: any) => x.text ?? "").join("\n");
      assert(md.result?.contents?.[0]?.mimeType === "text/markdown", "entity://current is not text/markdown");
      assert(hasSourceHeader(mdText, "entity://current"), "entity://current has no source header");
      const json = await client!.send("resources/read", { uri: "entity://current?format=json" });
      assert(!json.error, `entity://current?format=json failed: ${json.error?.message ?? ""}`);
      assert(json.result?.contents?.[0]?.mimeType === "application/json", "the json selector did not return application/json");
      JSON.parse((json.result?.contents ?? []).map((x: any) => x.text ?? "").join("\n"));
    });

    await test("T184/REQ-022b: audit://novel is Markdown with a source header", async () => {
      const raw = await client!.send("resources/read", { uri: "audit://novel" });
      const text = (raw.result?.contents ?? []).map((x: any) => x.text ?? "").join("\n");
      assert(raw.result?.contents?.[0]?.mimeType === "text/markdown", "audit://novel is not text/markdown");
      assert(hasSourceHeader(text, "audit://novel"), "audit://novel has no source header");
    });

    await test("T184/REQ-023b: run_workflow declares one required intent argument with a description", async () => {
      const raw = await client!.send("prompts/list", {});
      const prompts: any[] = raw.result?.prompts ?? [];
      const wf = prompts.find((p) => p.name === "run_workflow");
      assert(!!wf, "prompts/list has no run_workflow");
      assert(Array.isArray(wf.arguments) && wf.arguments.length === 1, `run_workflow declares ${wf.arguments?.length ?? 0} arguments`);
      assert(wf.arguments[0].name === "intent", `run_workflow argument is '${wf.arguments[0].name}'`);
      assert(wf.arguments[0].required === true, "run_workflow intent is not required");
      assert(String(wf.arguments[0].description ?? "").trim() !== "", "run_workflow intent has no description");
      for (const name of ["intro", "badge_briefing", "narrate", "session_zero", "novel_setup"]) {
        const prompt = prompts.find((p) => p.name === name);
        assert(!!prompt, `prompts/list has no ${name}`);
        assert((prompt.arguments ?? []).length === 0, `${name} declares arguments`);
      }
    });

    await test("T184/REQ-023b/REQ-015: prompts/get requires intent and maps it to live tools", async () => {
      const missing = await client!.send("prompts/get", { name: "run_workflow" });
      assert(!!missing.error, "prompts/get without intent succeeded");
      assert(missing.error.code === -32602, `expected -32602, got ${missing.error.code}`);
      const first = await client!.send("prompts/get", { name: "run_workflow", arguments: { intent: "create a character" } });
      assert(!first.error, `intent 'create a character' failed: ${first.error?.message ?? ""}`);
      const messages = first.result?.messages ?? [];
      assert(messages.length === 1 && messages[0]?.role === "user", "run_workflow did not return one user message");
      const text = messages[0]?.content?.text ?? "";
      assertContains(text, "create a character", "the served prompt names the intent");
      assertContains(text, "manage_character", "the served prompt names manage_character");
      const second = await client!.send("prompts/get", { name: "run_workflow", arguments: { intent: "draw a map of the world" } });
      assert(!second.error, `intent 'draw a map of the world' failed: ${second.error?.message ?? ""}`);
      const text2 = second.result?.messages?.[0]?.content?.text ?? "";
      assertContains(text2, "manage_world", "the served prompt names manage_world");
      assert(text2 !== text, "the two intents served identical prompt text");
    });

    await test("T184/REQ-032: a Player resources/list omits spec://build and the GM list restores it", async () => {
      const gmBefore = await listResources(client!);
      assert(gmBefore.some((r) => r.uri === "spec://build"), "the GM list has no spec://build");
      await client!.call("set_badge", { badge: "player" });
      const player = await listResources(client!);
      assert(!player.some((r) => r.uri === "spec://build"), "the Player list exposes spec://build");
      await client!.call("set_badge", { badge: "game_master" });
      const gmAfter = await listResources(client!);
      assert(gmAfter.some((r) => r.uri === "spec://build"), "the restored GM list has no spec://build");
    });

    await test("T184/REQ-426a/c: a negotiating client sees and reads ui:// resources", async () => {
      await client!.close();
      client = null;
      appsClient = await boot({ extensions: { "io.modelcontextprotocol/ui": {} } }, "conformance-apps");
      const resume = await appsClient.call("manage_novel", { action: "resume", slug: SLUG });
      assert(!resume.isError, `manage_novel resume failed: ${resume.text.slice(0, 160)}`);
      const resources = await listResources(appsClient);
      const ui = resources.filter((r) => String(r.uri).startsWith("ui://"));
      assert(ui.length > 0, "the negotiating client sees no ui:// resources");
      const sheet = ui.find((r) => String(r.uri).startsWith("ui://character-sheet/"));
      assert(!!sheet, "no ui://character-sheet resource was advertised");
      const raw = await appsClient.send("resources/read", { uri: String(sheet!.uri) });
      assert(!raw.error, `ui read failed: ${raw.error?.message ?? ""}`);
      assert(
        raw.result?.contents?.[0]?.mimeType === "text/html;profile=mcp-app",
        `ui read returned ${raw.result?.contents?.[0]?.mimeType}`,
      );
    });
  } finally {
    if (client) await client.close();
    if (appsClient) await appsClient.close();
    try { rmSync(DATA_DIR, { recursive: true, force: true }); } catch { /* best-effort temp cleanup */ }
  }

  console.log(`\n${passed} passed, ${failed} failed`);
  harnessComplete();
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((e) => { console.error(`FATAL: ${e?.message ?? e}`); process.exit(2); });
