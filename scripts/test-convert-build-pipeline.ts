#!/usr/bin/env npx tsx
/**
 * test-convert-build-pipeline.ts — end-to-end Convert/Build pipeline harness
 * (REQ-671 / T826). [gate]
 *
 * Starts an empty server against a fresh temp data directory, then runs a
 * durable-parts fixture through emit, gates, install, registry, and reload:
 * `build-ruleset` installs a durable-parts package that `manage_ruleset
 * (action: reload)` exposes as a callable tool, and the build-attempt record
 * in `<dataDir>/build-jobs.jsonl` carries the schema-1 success,
 * gate-failure, and emitter-failure variants (counts exclude `info`,
 * `creation`, `parser_verbs`, and `prompt_inputs`). Also asserts `update
 * --apply` records its rebuild and that a gate-defective emit leaves the prior
 * installed package byte-unchanged.
 *
 * Usage: `npm run test:convert-build-pipeline`
 * Exit codes: 0 = pass, 1 = one or more assertions failed, 2 = fatal error.
 */
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { installHarnessGuard, harnessComplete } from "../holonovel/scripts/lib/harness-guard.js";
import { bootServer, type McpClient } from "../holonovel/scripts/lib/mcp-client.js";
import { PACKAGE_FORMAT } from "../holonovel/src/generated/contract-fingerprints.js";
import { hashParts, readParts } from "./lib/ruleset-supplement.js";
import { fetchWebSource, writeWebSnapshot } from "./lib/convert-web.js";

installHarnessGuard();
// Never inherit routing env from an outer run: build scripts and nested gate
// harnesses must use this harness's temp data/install dirs.
delete process.env.TTRPG_NOVEL;
delete process.env.TTRPG_RULESETS;
delete process.env.TTRPG_RULESET_DIRS;
delete process.env.HOLONOVEL_NO_AUTOSTART;

const ROOT = join(import.meta.dirname, "..");
const BUILD_RULESET = join(ROOT, "scripts", "build-ruleset.ts");
const UPDATE_SCRIPT = join(ROOT, "scripts", "update.ts");
const DATA_DIR = mkdtempSync(join(tmpdir(), "holonovel-convert-build-pipeline-"));
const INSTALL_DIR = join(DATA_DIR, "rulesets");
const SOURCES_DIR = join(DATA_DIR, "sources");
const EXCLUDED_MODEL_KEYS = ["info", "creation", "parser_verbs", "prompt_inputs"];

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
  if (!hay.includes(needle)) throw new Error(`${ctx} expected to include '${needle}', got: ${hay.slice(0, 300)}`);
}
// ── Durable-parts fixtures ─────────────────────────────────────────────
function lookupTool(): any {
  return {
    name: "lookup_entry",
    title: "Lookup Entry",
    description:
      "Look up an entry in the pipeline ruleset. Use when: resolving an entry. " +
      "Do NOT use when: the ruleset is unknown — use manage_context.",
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
  };
}

function writeDurableParts(
  dir: string,
  spec: { name: string; converter?: string; tools?: any[] },
): { model: Record<string, any>; tools: any[]; index: any[] } {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const index = [
    {
      id: "entry",
      anchor: "Entry",
      source_file: "pipeline.md",
      content: "Pipeline fixture entry.",
      category: "concepts",
      confidence: "HIGH",
    },
    {
      id: "second",
      anchor: "Second",
      source_file: "pipeline.md",
      content: "Second pipeline entry.",
      category: "concepts",
      confidence: "HIGH",
    },
  ];
  const model = {
    concepts: {
      entry: { name: "Entry", content: "Pipeline fixture entry." },
      second: { name: "Second", content: "Second pipeline entry." },
    },
    tables: {},
    generation_tables: {},
    info: { entry: { name: "Info Entry", content: "Info-only block excluded from collections." } },
    creation: {
      create_hero: {
        entity: "hero",
        steps: [{ id: "name", options: [{ value: "hero", label: "Hero" }] }],
      },
    },
    parser_verbs: {
      examine_extra: { verb: "examine_extra" },
      inspect_extra: { verb: "inspect_extra" },
    },
    prompt_inputs: { intro: ["Welcome to the pipeline fixture."] },
  };
  const tools = spec.tools ?? [lookupTool()];
  const parts: Record<string, any> = {
    "index.json": index,
    "model.json": model,
    "tools.json": tools,
    "resources.json": [],
    "prompts.json": [],
  };
  for (const [file, value] of Object.entries(parts)) {
    writeFileSync(join(dir, file), JSON.stringify(value, null, 2) + "\n");
  }
  writeFileSync(
    join(dir, "ruleset.json"),
    JSON.stringify({ name: spec.name, converter: spec.converter ?? "poppler-24.02" }, null, 2) + "\n",
  );
  return { model, tools, index };
}

function seedInstalledPackage(slug: string, packageFormat: string): string {
  const dir = join(INSTALL_DIR, slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    join(dir, "manifest.json"),
    JSON.stringify(
      { slug, name: slug, package_format: packageFormat, content_hash: "x", built_at: "2026-01-01T00:00:00.000Z" },
      null,
      2,
    ) + "\n",
  );
  return dir;
}

function expectedCollections(model: Record<string, any>): number {
  return Object.entries(model)
    .filter(([key, value]) => !EXCLUDED_MODEL_KEYS.includes(key) && value && typeof value === "object" && !Array.isArray(value))
    .reduce((sum, [, value]) => sum + Object.keys(value as Record<string, any>).length, 0);
}

function unfilteredCollections(model: Record<string, any>): number {
  return Object.entries(model)
    .filter(([, value]) => value && typeof value === "object" && !Array.isArray(value))
    .reduce((sum, [, value]) => sum + Object.keys(value as Record<string, any>).length, 0);
}

function readBuildJobs(): any[] {
  const file = join(DATA_DIR, "build-jobs.jsonl");
  if (!existsSync(file)) throw new Error(`build-jobs.jsonl was not written at ${file}`);
  return readFileSync(file, "utf-8")
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => JSON.parse(line));
}

function packageSnapshot(dir: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const name of readdirSync(dir).sort()) {
    out[name] = createHash("sha256").update(readFileSync(join(dir, name))).digest("hex");
  }
  return out;
}

function runScriptAsync(script: string, args: string[], env: Record<string, string> = {}): Promise<{ stdout: string; stderr: string; status: number }> {
  return new Promise((resolve) => {
    const merged: NodeJS.ProcessEnv = { ...process.env, TTRPG_DATA_DIR: DATA_DIR, ...env };
    delete merged.TTRPG_RULESET_DIRS;
    const child = spawn("npx", ["tsx", script, ...args], { cwd: ROOT, env: merged });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => { stdout += String(chunk); });
    child.stderr.on("data", (chunk) => { stderr += String(chunk); });
    child.on("close", (code) => resolve({ stdout, stderr, status: code ?? -1 }));
  });
}

function webFixturePage(options: { title: string; license?: string; author?: string }): string {
  const filler = "Synthetic web fixture rules prose that clears the dynamic content floor and carries a mechanical table and fields for intake tests. ".repeat(5);
  const license = options.license ? `<meta name="license" content="${options.license}">` : "";
  const author = options.author ? `<meta name="author" content="${options.author}">` : "";
  return `<!doctype html><html><head><title>${options.title}</title>${license}${author}</head><body>` +
    `<nav><a href="/">Home</a></nav><main><h1>${options.title}</h1><p>${filler}</p>` +
    `<table><tr><th>Key</th><th>Value</th></tr><tr><td>AC</td><td>15</td></tr></table>` +
    `<p><strong>Difficulty Class:</strong> 12</p></main><footer>Footer</footer></body></html>`;
}

async function startWebFixture(pages: Record<string, { license?: string; author?: string; body?: string }>): Promise<{ base: string; close: () => Promise<void> }> {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      const path = req.url ?? "/";
      if (path === "/robots.txt") {
        res.writeHead(404, { "content-type": "text/plain" });
        res.end("");
        return;
      }
      const page = pages[path] ?? null;
      res.writeHead(page ? 200 : 404, { "content-type": "text/html; charset=utf-8" });
      res.end(page ? page.body ?? webFixturePage({ title: `Web ${path}`, license: page.license, author: page.author }) : "missing");
    });
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      resolve({
        base: `http://127.0.0.1:${port}`,
        close: () => new Promise<void>((done) => server.close(() => done())),
      });
    });
  });
}

function runScript(script: string, args: string[], env: Record<string, string> = {}) {
  // Never export TTRPG_RULESET_DIRS: nested gate harnesses inherit the env and
  // would scan this harness's install dir instead of their own temp dir.
  const merged: NodeJS.ProcessEnv = { ...process.env, TTRPG_DATA_DIR: DATA_DIR, ...env };
  delete merged.TTRPG_RULESET_DIRS;
  const r = spawnSync("npx", ["tsx", script, ...args], {
    cwd: ROOT,
    encoding: "utf-8",
    timeout: 180000,
    env: merged,
  });
  return { stdout: r.stdout ?? "", stderr: r.stderr ?? "", status: r.status ?? -1 };
}

// ── MCP client helpers (shared stdio client) ──────────────────────────
async function callTool(client: McpClient, name: string, args: Record<string, unknown> = {}): Promise<string> {
  const result = await client.call(name, args);
  if (result.isError) throw new Error(`${name}: ${result.text.slice(0, 200)}`);
  return result.text;
}
async function reloadPackages(client: McpClient): Promise<any> {
  const text = await callTool(client, "manage_ruleset", { action: "reload" });
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`reload did not return JSON: ${text.slice(0, 200)}`);
  }
}

async function main(): Promise<void> {
  console.log("=== Convert/Build pipeline harness and build record (REQ-671 / T826) ===\n");
  mkdirSync(INSTALL_DIR, { recursive: true });
  const PIPELINE_SLUG = "pipeline";
  const PARTS_DIR = join(SOURCES_DIR, PIPELINE_SLUG);
  const client = await bootServer({
    serverDir: join(ROOT, "holonovel"),
    dataDir: DATA_DIR,
    env: { TTRPG_STARTER_NOVEL: "off" },
  });
  try {
    await test("T826/REQ-671: build-ruleset emits, installs, reloads callable, and records a success line", async () => {
      const fixture = writeDurableParts(PARTS_DIR, { name: "Pipeline Fixture", converter: "poppler-24.02" });
      const run = runScript(BUILD_RULESET, [`${PIPELINE_SLUG}=${PARTS_DIR}`]);
      assert(run.status === 0, `build-ruleset exited ${run.status}: ${run.stdout}${run.stderr}`);
      assertIncludes(run.stdout, "emitted", "build-ruleset output");

      const reloaded = await reloadPackages(client);
      assert(
        Array.isArray(reloaded.added) && reloaded.added.includes(PIPELINE_SLUG),
        `reload added: ${JSON.stringify(reloaded.added)}`,
      );
      const listed = JSON.parse(await callTool(client, "manage_ruleset", { action: "list" }));
      assert(
        Array.isArray(listed) && listed.some((entry: any) => entry?.slug === PIPELINE_SLUG),
        `installed package missing after reload: ${JSON.stringify(listed)}`,
      );
      const looked = await callTool(client, `${PIPELINE_SLUG}_lookup_entry`, { key: "entry" });
      assertIncludes(looked, "Pipeline fixture entry.", "lookup tool output");

      const jobs = readBuildJobs();
      assert(jobs.length === 1, `expected 1 build record, got ${jobs.length}: ${JSON.stringify(jobs)}`);
      const rec = jobs[0];
      const manifest = JSON.parse(readFileSync(join(INSTALL_DIR, PIPELINE_SLUG, "manifest.json"), "utf-8"));
      assert(rec.schema_version === 1, `schema_version: ${rec.schema_version}`);
      assert(rec.outcome === "ok", `outcome: ${rec.outcome}`);
      assert(rec.slug === PIPELINE_SLUG, `slug: ${rec.slug}`);
      assert(
        JSON.stringify(rec.recipe) === JSON.stringify([{ path: PARTS_DIR, role: "new" }]),
        `recipe: ${JSON.stringify(rec.recipe)}`,
      );
      assert(/^[0-9a-f]{64}$/.test(String(rec.source_hash)), `source_hash not 64 hex: ${rec.source_hash}`);
      assert(rec.source_hash === hashParts(readParts(PARTS_DIR)), "source_hash does not match the durable-parts hash");
      assert(rec.content_hash === manifest.content_hash, `content_hash ${rec.content_hash} != manifest ${manifest.content_hash}`);
      assert(
        rec.package_format === manifest.package_format && manifest.package_format === PACKAGE_FORMAT,
        `package_format ${rec.package_format} != manifest ${manifest.package_format}`,
      );
      const expected = expectedCollections(fixture.model);
      assert(expected < unfilteredCollections(fixture.model), "fixture does not exercise the excluded model keys");
      assert(rec.counts.index === manifest.counts.index && rec.counts.tools === manifest.counts.tools, `counts: ${JSON.stringify(rec.counts)}`);
      assert(rec.counts.collections === expected, `collections ${rec.counts.collections} != expected ${expected}`);
      assert(manifest.counts.collections === expected, `manifest collections ${manifest.counts.collections} != expected ${expected}`);
      assert(
        Array.isArray(rec.gates) && rec.gates.length === 3 && rec.gates.every((g: any) => g.status === "pass"),
        `gates: ${JSON.stringify(rec.gates)}`,
      );
      assert(
        JSON.stringify(rec.gates.map((g: any) => g.name)) ===
          JSON.stringify(["check-ruleset-package", "check-ruleset-model", "test-ruleset-nonovel"]),
        `gate names: ${JSON.stringify(rec.gates)}`,
      );
      assert(rec.converter && rec.converter.name === "poppler-24.02", `converter: ${JSON.stringify(rec.converter)}`);
      assert(rec.reason === null, `reason: ${JSON.stringify(rec.reason)}`);
      assert(
        typeof rec.recorded_at === "string" && !Number.isNaN(Date.parse(rec.recorded_at)),
        `recorded_at: ${rec.recorded_at}`,
      );
      assert(
        rec.coverage &&
          rec.coverage.source_anchors === 2 &&
          rec.coverage.covered === 2 &&
          rec.coverage.percent === 100 &&
          Array.isArray(rec.coverage.uncovered_sample) &&
          rec.coverage.uncovered_sample.length === 0,
        `coverage record wrong: ${JSON.stringify(rec.coverage)}`,
      );
    });

    await test("T826/REQ-671: a gate-defective emit records a failed line and leaves the prior package unchanged", async () => {
      const target = join(INSTALL_DIR, PIPELINE_SLUG);
      const before = packageSnapshot(target);
      const beforeManifest = JSON.parse(readFileSync(join(target, "manifest.json"), "utf-8"));
      // Gate-defective tool: the required three-clause description is missing
      // its routing clauses (normalizeTools hydrates surface fields, not prose).
      const badTool = { ...lookupTool(), description: "A deliberately defective tool description." };
      writeDurableParts(PARTS_DIR, { name: "Pipeline Fixture", converter: "poppler-24.02", tools: [badTool] });
      const run = runScript(BUILD_RULESET, [`${PIPELINE_SLUG}=${PARTS_DIR}`]);
      assert(run.status === 1, `expected gate failure exit 1, got ${run.status}: ${run.stdout}${run.stderr}`);
      const jobs = readBuildJobs();
      assert(jobs.length === 2, `expected 2 build records, got ${jobs.length}`);
      const rec = jobs[1];
      assert(rec.outcome === "failed", `outcome: ${rec.outcome}`);
      assert(rec.slug === PIPELINE_SLUG, `slug: ${rec.slug}`);
      const failedGate = (rec.gates ?? []).find((g: any) => g.status === "fail");
      assert(failedGate, `no failing gate entry: ${JSON.stringify(rec.gates)}`);
      assertIncludes(String(failedGate.defect ?? ""), "lookup_entry", "gate defect names the tool");
      assertIncludes(String(failedGate.defect ?? ""), "Use when", "gate defect names the missing clause");
      assertIncludes(String(rec.reason ?? ""), failedGate.name, "reason names the failed gate");
      assert(
        typeof rec.content_hash === "string" && /^[0-9a-f]{64}$/.test(rec.content_hash),
        `staged content_hash missing: ${rec.content_hash}`,
      );
      assert(rec.converter && rec.converter.name === "poppler-24.02", `converter: ${JSON.stringify(rec.converter)}`);
      assert(
        typeof rec.recorded_at === "string" && !Number.isNaN(Date.parse(rec.recorded_at)),
        `recorded_at: ${rec.recorded_at}`,
      );
      const after = packageSnapshot(target);
      assert(JSON.stringify(after) === JSON.stringify(before), "installed package files changed after defective emit");
      assert(
        JSON.parse(readFileSync(join(target, "manifest.json"), "utf-8")).content_hash === beforeManifest.content_hash,
        "installed content hash changed after defective emit",
      );
    });

    await test("T826/REQ-671: an emitter failure records gates [], null hash, zero counts, and the emitter exit", async () => {
      const trustedRoot = join(DATA_DIR, "trusted-emitter");
      mkdirSync(trustedRoot, { recursive: true });
      const emitter = join(trustedRoot, "fail-emitter.mjs");
      writeFileSync(emitter, "console.error('synthetic emitter failure');\nprocess.exit(1);\n");
      const slug = "emitterfail";
      seedInstalledPackage(slug, "old-format");
      const missingSource = join(SOURCES_DIR, "missing-emitterfail");
      const registryPath = join(DATA_DIR, "ruleset-registry.json");
      const registry = existsSync(registryPath) ? JSON.parse(readFileSync(registryPath, "utf-8")) : {};
      registry[slug] = {
        source: missingSource,
        sources: [{ path: missingSource, role: "new" }],
        emitter,
        emitter_args: ["--out", "{dir}"],
        package_format: "old-format",
        built_at: "2026-01-01T00:00:00.000Z",
      };
      writeFileSync(registryPath, JSON.stringify(registry, null, 2) + "\n");
      const run = runScript(UPDATE_SCRIPT, ["--packages-only", "--apply"], {
        HOLONOVEL_TRUSTED_EMITTER_ROOT: trustedRoot,
      });
      assert(run.status === 0, `update exited ${run.status}: ${run.stdout}${run.stderr}`);
      assertIncludes(run.stdout, `${slug}: deferred`, "update outcome");
      const jobs = readBuildJobs();
      assert(jobs.length === 3, `expected 3 build records, got ${jobs.length}`);
      const rec = jobs[2];
      assert(rec.outcome === "failed", `outcome: ${rec.outcome}`);
      assert(rec.slug === slug, `slug: ${rec.slug}`);
      assert(
        JSON.stringify(rec.recipe) === JSON.stringify([{ path: missingSource, role: "new" }]),
        `recipe: ${JSON.stringify(rec.recipe)}`,
      );
      assert(rec.source_hash === "missing", `source_hash: ${rec.source_hash}`);
      assert(Array.isArray(rec.gates) && rec.gates.length === 0, `gates: ${JSON.stringify(rec.gates)}`);
      assert(rec.content_hash === null, `content_hash: ${JSON.stringify(rec.content_hash)}`);
      assert(
        JSON.stringify(rec.counts) === JSON.stringify({ index: 0, tools: 0, collections: 0 }),
        `counts: ${JSON.stringify(rec.counts)}`,
      );
      assertIncludes(String(rec.reason ?? ""), "emitter exited 1", "reason names emitter exit");
      assertIncludes(String(rec.reason ?? ""), "synthetic emitter failure", "reason carries emitter diagnostic");
      assert(rec.converter === null, `converter: ${JSON.stringify(rec.converter)}`);
    });

    await test("T826/REQ-671: update rebuild appends an ok record with slug, hash, counts, and passing gates", async () => {
      // Drop the emitter-failure fixture so this update pass rebuilds only the
      // stale durable-parts package.
      const failSlug = "emitterfail";
      rmSync(join(INSTALL_DIR, failSlug), { recursive: true, force: true });
      const registryPath = join(DATA_DIR, "ruleset-registry.json");
      const registry = JSON.parse(readFileSync(registryPath, "utf-8"));
      delete registry[failSlug];
      const slug = "updatepkg";
      const partsDir = join(SOURCES_DIR, slug);
      writeDurableParts(partsDir, { name: "Update Rebuild Fixture", converter: "poppler-24.02" });
      seedInstalledPackage(slug, "old-format");
      registry[slug] = {
        source: partsDir,
        sources: [{ path: partsDir, role: "new" }],
        package_format: "old-format",
        built_at: "2026-01-01T00:00:00.000Z",
      };
      writeFileSync(registryPath, JSON.stringify(registry, null, 2) + "\n");
      const before = readBuildJobs().length;
      const run = runScript(UPDATE_SCRIPT, ["--packages-only", "--apply"]);
      assert(run.status === 0, `update exited ${run.status}: ${run.stdout}${run.stderr}`);
      assertIncludes(run.stdout, `${slug}: updated`, "update outcome");
      const jobs = readBuildJobs();
      assert(jobs.length === before + 1, `expected one appended record, got ${jobs.length - before}`);
      const rec = jobs[jobs.length - 1];
      const manifest = JSON.parse(readFileSync(join(INSTALL_DIR, slug, "manifest.json"), "utf-8"));
      assert(rec.outcome === "ok", `outcome: ${rec.outcome}`);
      assert(rec.slug === slug, `slug: ${rec.slug}`);
      assert(
        JSON.stringify(rec.recipe) === JSON.stringify([{ path: partsDir, role: "new" }]),
        `recipe: ${JSON.stringify(rec.recipe)}`,
      );
      assert(rec.source_hash === hashParts(readParts(partsDir)), "source_hash does not match the durable-parts hash");
      assert(rec.content_hash === manifest.content_hash, `content_hash ${rec.content_hash} != manifest ${manifest.content_hash}`);
      assert(
        rec.package_format === manifest.package_format && manifest.package_format === PACKAGE_FORMAT,
        `package_format ${rec.package_format} != manifest ${manifest.package_format}`,
      );
      assert(JSON.stringify(rec.counts) === JSON.stringify(manifest.counts), `counts: ${JSON.stringify(rec.counts)}`);
      assert(
        Array.isArray(rec.gates) && rec.gates.length === 3 && rec.gates.every((g: any) => g.status === "pass"),
        `gates: ${JSON.stringify(rec.gates)}`,
      );
      assert(rec.converter && rec.converter.name === "poppler-24.02", `converter: ${JSON.stringify(rec.converter)}`);
      assert(rec.reason === null, `reason: ${JSON.stringify(rec.reason)}`);
      assert(
        typeof rec.recorded_at === "string" && !Number.isNaN(Date.parse(rec.recorded_at)),
        `recorded_at: ${rec.recorded_at}`,
      );
      assert(
        rec.coverage &&
          rec.coverage.source_anchors === 2 &&
          rec.coverage.covered === 2 &&
          rec.coverage.percent === 100,
        `update coverage record wrong: ${JSON.stringify(rec.coverage)}`,
      );
    });

    await test("T830/REQ-675+REQ-671: nested ruleset harness clears inherited TTRPG_RULESET_DIRS", () => {
      const env: NodeJS.ProcessEnv = {
        ...process.env,
        TTRPG_DATA_DIR: DATA_DIR,
        TTRPG_RULESET_DIRS: INSTALL_DIR,
      };
      delete env.TTRPG_NOVEL;
      delete env.TTRPG_RULESETS;
      const nested = spawnSync("npx", ["tsx", join(ROOT, "holonovel", "scripts", "test-ruleset-nonovel.ts")], {
        cwd: ROOT,
        encoding: "utf-8",
        timeout: 180000,
        env,
      });
      assert(
        nested.status === 0,
        `nested harness failed with outer TTRPG_RULESET_DIRS set (status ${nested.status}): ${(nested.stdout ?? "").slice(-500)}${(nested.stderr ?? "").slice(-500)}`,
      );
    });
    await test("T831/REQ-676: snapshot-directory intake annotates offline and records web provenance without license gating", async () => {
      const srv = await startWebFixture({ "/": { license: "All Rights Reserved", author: "Fixture Author" } });
      const snapshotDir = join(SOURCES_DIR, "web-snapshot-intake");
      try {
        const fetched = await fetchWebSource(srv.base + "/", { delayMs: 0, retries: 0, timeoutMs: 2000 });
        writeWebSnapshot(snapshotDir, fetched);
      } finally {
        await srv.close();
      }
      const registryPath = join(DATA_DIR, "ruleset-registry.json");
      const before = readFileSync(registryPath, "utf-8");
      const snapshotBefore = readFileSync(join(snapshotDir, "web-snapshot.json"), "utf-8");
      const run = runScript(BUILD_RULESET, [`webpilot=${snapshotDir}`]);
      assert(run.status === 0, `snapshot intake exited ${run.status}: ${run.stdout}${run.stderr}`);
      assertIncludes(run.stdout, "recorded, no emitter", "snapshot intake output");
      assertIncludes(run.stdout, "Pending Build workflow", "pending Build workflow report");
      const derivedDir = join(DATA_DIR, "web-sources", "webpilot");
      assert(existsSync(join(derivedDir, "source", "webpilot.md")), "annotated markdown missing under derived source/");
      assert(existsSync(join(derivedDir, "DECISIONS.web.md")), "DECISIONS.web.md missing in derived directory");
      assert(existsSync(join(derivedDir, "annotation_manifest.json")), "annotation manifest missing");
      assert(readFileSync(join(snapshotDir, "web-snapshot.json"), "utf-8") === snapshotBefore, "pinned snapshot metadata was mutated");
      assert(!existsSync(join(snapshotDir, "source")) && !existsSync(join(snapshotDir, "DECISIONS.web.md")), "pinned snapshot received annotation outputs");
      const registry = JSON.parse(readFileSync(registryPath, "utf-8"));
      const entry = registry.webpilot;
      assert(entry?.source_url === srv.base + "/", `source_url: ${entry?.source_url}`);
      assert(entry?.web_snapshot === snapshotDir, `web_snapshot: ${entry?.web_snapshot}`);
      assert(entry?.annotation_dir === derivedDir, `annotation_dir: ${entry?.annotation_dir}`);
      assert(/^[0-9a-f]{64}$/.test(entry?.annotation_freshness_sha256 ?? ""), `annotation_freshness_sha256: ${entry?.annotation_freshness_sha256}`);
      assert(entry?.source_selection?.selected === srv.base + "/" && entry?.source_selection?.fallback_used === false, `source_selection: ${JSON.stringify(entry?.source_selection)}`);
      assert(/^[0-9a-f]{64}$/.test(entry?.snapshot_sha256 ?? ""), `snapshot_sha256: ${entry?.snapshot_sha256}`);
      assert(entry?.declared_license === "All Rights Reserved", `declared license not recorded verbatim: ${entry?.declared_license}`);
      assert(entry?.attribution === "Fixture Author", `attribution: ${entry?.attribution}`);
      assert(!before.includes('"webpilot"'), "registry already had webpilot before intake");
      const update = runScript(UPDATE_SCRIPT, ["--packages-only"]);
      assert(update.status === 0, `update dry run failed on web entry: ${update.stdout}${update.stderr}`);
    });

    await test("T831/REQ-676: URL intake fetches into the data directory and omits absent declared license/attribution", async () => {
      const srv = await startWebFixture({ "/": {} });
      try {
        const run = await runScriptAsync(BUILD_RULESET, [`weburl=${srv.base}/`]);
        assert(run.status === 0, `URL intake exited ${run.status}: ${run.stdout}${run.stderr}`);
        assertIncludes(run.stdout, "Pending Build workflow", "URL intake pending workflow");
        const snapshotDir = join(DATA_DIR, "web-sources", "weburl");
        assert(existsSync(join(snapshotDir, "web-snapshot.json")), "URL intake snapshot missing");
        assert(existsSync(join(snapshotDir, "source", "weburl.md")), "URL intake markdown missing");
        assert(existsSync(join(snapshotDir, "DECISIONS.web.md")), "URL intake DECISIONS.web.md missing");
        const registry = JSON.parse(readFileSync(join(DATA_DIR, "ruleset-registry.json"), "utf-8"));
        const entry = registry.weburl;
        assert(entry?.source_url === srv.base + "/", `source_url: ${entry?.source_url}`);
        assert(entry?.web_snapshot === snapshotDir, `web_snapshot: ${entry?.web_snapshot}`);
        assert("declared_license" in entry === false, `absent declared license should be omitted: ${JSON.stringify(entry)}`);
        assert("attribution" in entry === false, `absent attribution should be omitted: ${JSON.stringify(entry)}`);
      } finally {
        await srv.close();
      }
    });

    await test("T831/REQ-676: a snapshot with durable parts stages read-only and uses the built-in emitter", async () => {
      const partsSnapshot = join(SOURCES_DIR, "snapshot-with-parts");
      writeDurableParts(partsSnapshot, { name: "Snapshot Parts Fixture", converter: "poppler-24.02" });
      const srvParts = await startWebFixture({ "/": {} });
      try {
        const fetched = await fetchWebSource(srvParts.base + "/", { delayMs: 0, retries: 0, timeoutMs: 2000 });
        writeWebSnapshot(partsSnapshot, fetched);
      } finally {
        await srvParts.close();
      }
      const snapshotBefore = readFileSync(join(partsSnapshot, "web-snapshot.json"), "utf-8");
      const run = runScript(BUILD_RULESET, [`snapparts=${partsSnapshot}`]);
      assert(run.status === 0, `snapshot+parts intake exited ${run.status}: ${run.stdout}${run.stderr}`);
      assertIncludes(run.stdout, "snapparts: emitted", "snapshot+parts emitted");
      const registry = JSON.parse(readFileSync(join(DATA_DIR, "ruleset-registry.json"), "utf-8"));
      const entry = registry.snapparts;
      assert(entry?.emitter === join(ROOT, "scripts", "emit-ruleset-package.mjs"), `built-in emitter not selected: ${entry?.emitter}`);
      assert(entry?.web_snapshot === partsSnapshot, `pinned snapshot provenance lost: ${entry?.web_snapshot}`);
      assert(entry?.annotation_dir === join(DATA_DIR, "web-sources", "snapparts"), `derived annotation dir missing: ${entry?.annotation_dir}`);
      assert(readFileSync(join(partsSnapshot, "web-snapshot.json"), "utf-8") === snapshotBefore, "snapshot+parts intake mutated the pinned snapshot");
      const installed = JSON.parse(readFileSync(join(INSTALL_DIR, "snapparts", "manifest.json"), "utf-8"));
      assert(installed.name === "Snapshot Parts Fixture", `installed manifest name: ${installed.name}`);
      const records = readFileSync(join(DATA_DIR, "build-jobs.jsonl"), "utf-8").trim().split("\n").map((line) => JSON.parse(line));
      const rec = records.reverse().find((r: any) => r.slug === "snapparts");
      assert(rec && rec.outcome === "ok", `build record missing: ${JSON.stringify(rec)}`);
      assert(rec.recipe?.[0]?.path === entry.annotation_dir, `recipe source not derived parts: ${JSON.stringify(rec.recipe)}`);
      assert(rec.source_hash === hashParts(readParts(entry.annotation_dir)), "source_hash is not the durable-parts hash");
    });

    await test("T831/REQ-676: failed URL fetch and tampered snapshot exit 1 leaving prior registry and package unchanged", async () => {
      const registryPath = join(DATA_DIR, "ruleset-registry.json");
      const installedDir = join(INSTALL_DIR, PIPELINE_SLUG);
      const registryBefore = readFileSync(registryPath, "utf-8");
      const packageBefore = packageSnapshot(installedDir);
      const failed = await runScriptAsync(BUILD_RULESET, [`webfail=http://127.0.0.1:1/`]);
      assert(failed.status === 1, `failed fetch must exit 1, got ${failed.status}: ${failed.stdout}${failed.stderr}`);
      assert(failed.stderr.includes("http://127.0.0.1:1/") && failed.stderr.includes("web fetch failed"), `failure not named: ${failed.stderr}`);
      assert(readFileSync(registryPath, "utf-8") === registryBefore, "failed fetch mutated the registry");
      assert(JSON.stringify(packageSnapshot(installedDir)) === JSON.stringify(packageBefore), "failed fetch mutated the installed package");

      const snapshotDir = join(SOURCES_DIR, "web-tampered");
      const srv = await startWebFixture({ "/": {} });
      try {
        const fetched = await fetchWebSource(srv.base + "/", { delayMs: 0, retries: 0, timeoutMs: 2000 });
        writeWebSnapshot(snapshotDir, fetched);
      } finally {
        await srv.close();
      }
      const mechanical = JSON.parse(readFileSync(join(snapshotDir, "web-snapshot.json"), "utf-8")).pages.find((page: any) => page.classification === "mechanical");
      writeFileSync(join(snapshotDir, mechanical.path), readFileSync(join(snapshotDir, mechanical.path), "utf-8") + "tamper");
      const tampered = runScript(BUILD_RULESET, [`webtamper=${snapshotDir}`]);
      assert(tampered.status === 1, `tampered snapshot must exit 1, got ${tampered.status}: ${tampered.stdout}${tampered.stderr}`);
      assert(tampered.stderr.includes("hash mismatch"), `tamper not named: ${tampered.stderr}`);
      assert(readFileSync(registryPath, "utf-8") === registryBefore, "tampered snapshot mutated the registry");
      assert(JSON.stringify(packageSnapshot(installedDir)) === JSON.stringify(packageBefore), "tampered snapshot mutated the installed package");
    });
  } finally {
    await client.close();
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
