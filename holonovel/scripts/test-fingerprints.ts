#!/usr/bin/env node
// §5.18 fingerprint/entry-point conformance harness (REQ-420 through REQ-424). [gate]
// Exercises T498–T504 and T773–T775: package-format fingerprint (REQ-420), source registry
// (REQ-421), update entry point (REQ-422), data-format fingerprint (REQ-423),
// migration entry point (REQ-424), legacy-artifact transition (REQ-420/423),
// update preservation (T460/REQ-393), and migration-failure preservation
// (REQ-424). Each test name carries the
// T-ID(s) it exercises so the coverage register can promote the REQ to C.
//
// The server-side fingerprint tests boot a real server against a temp data dir;
// the entry-point tests (T499/T500/T502/T504) invoke the root build-tooling
// scripts (`scripts/build-ruleset.ts`, `update-rulesets.ts`, `migrate-user-data.ts`)
// against the same temp dir, since those REQs are builder/verifier-side.

import { spawn, spawnSync, ChildProcess } from "node:child_process";
import { mkdtempSync, rmSync, mkdirSync, writeFileSync, readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createHash } from "node:crypto";

import { PACKAGE_FORMAT, DATA_FORMAT } from "../src/generated/contract-fingerprints.js";
import { sha256Canonical } from "../../scripts/lib/hash.js";
import { installHarnessGuard, harnessComplete } from "./lib/harness-guard.js";
installHarnessGuard();

const ROOT = join(import.meta.dirname!, "..", "..");
const SERVER_SCRIPT = join(import.meta.dirname!, "..", "src", "index.ts");
const FIXTURE_DIR = join(import.meta.dirname!, "..", "testdata", "rulesets", "fixture");
const STATE_FIXTURE_DIR = join(import.meta.dirname!, "..", "testdata", "state");
const DATA_DIR = mkdtempSync(join(tmpdir(), "holonovel-fingerprint-"));

// A deliberately-prior fingerprint value, distinct from the live constants.
const PRIOR_PKG = "1111111111111111111111111111111111111111111111111111111111111111";
const _PRIOR_DATA = "0000000000000000000000000000000000000000000000000000000000000000";

let passed = 0;
let failed = 0;
async function test(name: string, fn: () => void | Promise<void>): Promise<void> {
  try { await fn(); passed++; console.log(`  PASS ${name}`); }
  catch (e: any) { failed++; console.error(`  FAIL ${name}: ${e.message}`); }
}
function assertContains(hay: string, needle: string): void {
  if (!hay.toLowerCase().includes(needle.toLowerCase())) throw new Error(`expected to contain "${needle}", got: ${hay.substring(0, 300)}`);
}
function assertNotContains(hay: string, needle: string): void {
  if (hay.toLowerCase().includes(needle.toLowerCase())) throw new Error(`expected NOT to contain "${needle}"`);
}

// ── MCP client (server-side tests) ──────────────────────────────────

let msgId = 0;
const pending = new Map<number, (msg: any) => void>();
let buffer = "";
function send(proc: ChildProcess, msg: any): Promise<any> {
  return new Promise((resolve) => {
    const id = ++msgId;
    pending.set(id, resolve);
    proc.stdin!.write(JSON.stringify({ ...msg, id, jsonrpc: "2.0" }) + "\n");
  });
}
function attach(proc: ChildProcess): void {
  buffer = "";
  proc.stdout!.on("data", (data: Buffer) => {
    buffer += data.toString();
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const m = JSON.parse(line);
        if (m.id !== undefined && pending.has(m.id)) { pending.get(m.id)!(m); pending.delete(m.id); }
      } catch { /* non-JSON */ }
    }
  });
}
async function boot(env: Record<string, string> = {}): Promise<ChildProcess> {
  const proc = spawn("npx", ["tsx", SERVER_SCRIPT], {
    // T501/T503 assert the [data-stale] advisory, so automatic startup
    // reconciliation is off by default in this harness; T774 turns it on.
    env: { ...process.env, TTRPG_DATA_DIR: DATA_DIR, TTRPG_AUTO_MIGRATE: "off", ...env },
    stdio: ["pipe", "pipe", "pipe"],
  });
  attach(proc);
  await send(proc, { method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "fingerprint", version: "1.0.0" } } });
  proc.stdin!.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
  await sleep(300);
  return proc;
}
async function call(proc: ChildProcess, name: string, args: Record<string, unknown> = {}): Promise<string> {
  const resp = await send(proc, { method: "tools/call", params: { name, arguments: args } });
  if (resp.error) throw new Error(`RPC error: ${JSON.stringify(resp.error)}`);
  const content = resp.result?.content ?? [];
  return content.map((c: any) => (c?.text ?? "")).join("\n");
}
function kill(proc: ChildProcess): Promise<void> {
  return new Promise((resolve) => {
    if (proc.exitCode !== null || proc.signalCode !== null) { resolve(); return; }
    let done = false;
    const finish = () => { if (!done) { done = true; resolve(); } };
    proc.on("exit", finish);
    proc.on("error", finish);
    try { proc.kill(); } catch { finish(); }
    setTimeout(finish, 5000);
  });
}
function sleep(ms: number) { return new Promise((r) => setTimeout(r, ms)); }

// ── Ruleset package seeding ─────────────────────────────────────────

function contentHash(index: any, model: any, tools: any, resources: any, prompts: any): string {
  return sha256Canonical(index, model, tools, resources, prompts);
}

// Copy the committed fixture's five content files into `dir`, write a manifest,
// and return the content hash. `packageFormat` may be the live constant, a prior
// value, or `undefined` (legacy — no package_format field).
function seedPackage(dir: string, slug: string, packageFormat: string | undefined, toolsOverride?: any[]): string {
  mkdirSync(dir, { recursive: true });
  const index = JSON.parse(readFileSync(join(FIXTURE_DIR, "index.json"), "utf-8"));
  const model = JSON.parse(readFileSync(join(FIXTURE_DIR, "model.json"), "utf-8"));
  const tools = toolsOverride ?? JSON.parse(readFileSync(join(FIXTURE_DIR, "tools.json"), "utf-8"));
  const resources = JSON.parse(readFileSync(join(FIXTURE_DIR, "resources.json"), "utf-8"));
  const prompts = JSON.parse(readFileSync(join(FIXTURE_DIR, "prompts.json"), "utf-8"));
  const hash = contentHash(index, model, tools, resources, prompts);
  const manifest: Record<string, any> = {
    slug, name: `${slug} ruleset`, host_version: "2026.08.30",
    content_hash: hash, built_at: "2026-08-30T00:00:00Z",
    counts: { index: index.length, model: Object.keys(model).length, tools: tools.length },
  };
  if (packageFormat !== undefined) manifest.package_format = packageFormat;
  writeFileSync(join(dir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  writeFileSync(join(dir, "index.json"), JSON.stringify(index, null, 2) + "\n");
  writeFileSync(join(dir, "model.json"), JSON.stringify(model, null, 2) + "\n");
  writeFileSync(join(dir, "tools.json"), JSON.stringify(tools, null, 2) + "\n");
  writeFileSync(join(dir, "resources.json"), JSON.stringify(resources, null, 2) + "\n");
  writeFileSync(join(dir, "prompts.json"), JSON.stringify(prompts, null, 2) + "\n");
  return hash;
}

function writeDurableParts(
  dir: string,
  opts: {
    metadata?: Record<string, any> | null;
    index?: any;
    model?: any;
    tools?: any;
    resources?: any;
    prompts?: any;
    converted?: string;
  } = {},
): void {
  mkdirSync(dir, { recursive: true });
  const read = (f: string) => JSON.parse(readFileSync(join(FIXTURE_DIR, f), "utf-8"));
  const parts: Record<string, any> = {
    "index.json": opts.index ?? read("index.json"),
    "model.json": opts.model ?? read("model.json"),
    "tools.json": opts.tools ?? read("tools.json"),
    "resources.json": opts.resources ?? read("resources.json"),
    "prompts.json": opts.prompts ?? read("prompts.json"),
  };
  for (const [file, value] of Object.entries(parts)) {
    writeFileSync(join(dir, file), JSON.stringify(value, null, 2) + "\n");
  }
  if (opts.converted !== undefined) writeFileSync(join(dir, "converted.md"), opts.converted);
  const metadata = opts.metadata === undefined ? { name: "Durable Parts Fixture" } : opts.metadata;
  if (metadata !== null) {
    writeFileSync(join(dir, "ruleset.json"), JSON.stringify(metadata, null, 2) + "\n");
  }
}

function seedInstallDir(installDir: string): void {
  mkdirSync(installDir, { recursive: true });
  seedPackage(join(installDir, "current"), "current", PACKAGE_FORMAT);
  seedPackage(join(installDir, "stale"), "stale", PRIOR_PKG);
  seedPackage(join(installDir, "legacy"), "legacy", undefined);
}

// ── State fixture seeding (prior data-format fingerprint) ───────────

function seedStateFixtures(dataDir: string): void {
  mkdirSync(join(dataDir, "novels"), { recursive: true });
  // Novel under a prior data-format fingerprint, no checksum (prior artifacts
  // predate checksumming) so it loads directly.
  const novel = JSON.parse(readFileSync(join(STATE_FIXTURE_DIR, "novel-prior.json"), "utf-8"));
  writeFileSync(join(dataDir, "novels", `${novel.slug}.json`), JSON.stringify(novel, null, 2) + "\n");
  for (const f of ["roster", "codex", "server-notes"]) {
    const data = JSON.parse(readFileSync(join(STATE_FIXTURE_DIR, `${f}-prior.json`), "utf-8"));
    writeFileSync(join(dataDir, `${f}.json`), JSON.stringify(data, null, 2) + "\n");
  }
}

// ── Root build-tooling script runner (T499/T500/T502/T504) ──────────

function runRootScript(scriptName: string, args: string[] = []): { stdout: string; stderr: string; status: number } {
  const r = spawnSync("npx", ["tsx", join(ROOT, "scripts", scriptName), ...args], {
    env: { ...process.env, TTRPG_DATA_DIR: DATA_DIR, TTRPG_RULESET_DIRS: join(DATA_DIR, "rulesets") },
    encoding: "utf-8",
    timeout: 30000,
  });
  return { stdout: r.stdout ?? "", stderr: r.stderr ?? "", status: r.status ?? -1 };
}

async function main() {
  console.log("=== §5.18 Fingerprints & Entry Points (REQ-420–424) ===\n");
  mkdirSync(DATA_DIR, { recursive: true });

  // ── T498 + T503 (package side) — server-runtime fingerprint gate ──
  {
    seedInstallDir(join(DATA_DIR, "rulesets"));
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create",  name: "fp-novel" });
    await call(proc, "set_badge", { badge: "game_master" });

    await test("T498/REQ-420: package-format fingerprint flags prior-fingerprint package, keeps current", async () => {
      const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      const alerts: { slug: string; reason: string }[] = health.ruleset_package_alerts ?? [];
      const stale = alerts.find((a) => a.slug === "stale");
      if (!stale) throw new Error(`no stale alert; alerts=${JSON.stringify(alerts)}`);
      assertContains(stale.reason, "[package-incompatible]".toLowerCase());
      // Both fingerprints named.
      if (!stale.reason.includes(PRIOR_PKG)) throw new Error(`reason missing prior fingerprint: ${stale.reason}`);
      if (!stale.reason.includes(PACKAGE_FORMAT)) throw new Error(`reason missing current fingerprint: ${stale.reason}`);
      // Current package is installed (not flagged) — stays loaded.
      if (alerts.some((a) => a.slug === "current")) throw new Error("current package wrongly flagged");
      if (health.rulesets_installed < 1) throw new Error("current package not installed");
      // Stale package held inactive — not installable/usable.
      const bind = await call(proc, "manage_novel", { action: "create",  name: "fp-bind", ruleset: "stale" });
      assertContains(bind, "not installed");
    });

    await test("T503/REQ-420+REQ-423: legacy package without package_format flagged, not hard-blocked", async () => {
      const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      const alerts: { slug: string; reason: string }[] = health.ruleset_package_alerts ?? [];
      const legacy = alerts.find((a) => a.slug === "legacy");
      if (!legacy) throw new Error(`no legacy alert; alerts=${JSON.stringify(alerts)}`);
      assertContains(legacy.reason, "missing package-format fingerprint");
      // Not hard-blocked: server still serves other calls.
      const list = await call(proc, "manage_ruleset", { action: "list" });
      assertContains(list, "current");
    });

    await kill(proc);
  }

  // ── T460 (REQ-393) — an update preserves data across the fingerprint gate ──
  {
    // Package state and user data are seeded together so one boot observes
    // both sides of REQ-393: the stale package is held inactive, the current
    // one stays loaded with its installed data, and the user files survive
    // byte-for-byte.
    seedInstallDir(join(DATA_DIR, "rulesets"));
    seedStateFixtures(DATA_DIR);
    const hashFile = (path: string): string => createHash("sha256").update(readFileSync(path)).digest("hex");
    const userFiles = ["roster.json", "codex.json", "server-notes.json"].map((f) => join(DATA_DIR, f));
    // The Novel is compared without its data_format stamp: activation re-stamps
    // it (REQ-652), so the stamp is the one field an update may touch.
    const novelPath = join(DATA_DIR, "novels", "prior-novel.json");
    const novelBody = (): string => {
      const parsed = JSON.parse(readFileSync(novelPath, "utf-8"));
      delete parsed.data_format;
      return JSON.stringify(parsed);
    };
    const packageFiles = ["manifest.json", "index.json", "model.json", "tools.json", "resources.json", "prompts.json"]
      .map((f) => join(DATA_DIR, "rulesets", "current", f));

    const before = {
      user: userFiles.map(hashFile),
      novel: novelBody(),
      pkg: packageFiles.map(hashFile),
    };

    const first = await boot();
    await call(first, "set_badge", { badge: "game_master" });
    await call(first, "manage_novel", { action: "create",  name: "update-novel" });
    await kill(first);

    const second = await boot();
    await test("T460/REQ-393: a compatible package stays loaded and both data tiers survive a restart", async () => {
      const health = JSON.parse(await call(second, "manage_diagnostics", { action: "health" }));
      const alerts: { slug: string; reason: string }[] = health.ruleset_package_alerts ?? [];
      if (alerts.some((a) => a.slug === "current")) throw new Error("the compatible package was flagged");
      const inactive = alerts.find((a) => a.slug === "stale");
      if (!inactive) throw new Error("the incompatible package was not flagged");
      assertContains(inactive.reason, "[package-incompatible]");
      // Held inactive: a Novel cannot bind it, while the compatible slug binds.
      const refused = await call(second, "manage_novel", { action: "create",  name: "held-inactive", ruleset: "stale" });
      assertContains(refused, "not installed");
      const bound = await call(second, "manage_novel", { action: "create",  name: "compatible", ruleset: "current" });
      assertContains(bound, "compatible");
      // Indexed data intact: the installed package was not re-extracted.
      for (let i = 0; i < packageFiles.length; i++) {
        if (hashFile(packageFiles[i]!) !== before.pkg[i]) throw new Error(`package file changed: ${packageFiles[i]}`);
      }
      // User data byte-for-byte across the restart.
      for (let i = 0; i < userFiles.length; i++) {
        if (hashFile(userFiles[i]!) !== before.user[i]) throw new Error(`user data changed: ${userFiles[i]}`);
      }
      if (novelBody() !== before.novel) throw new Error("Novel content changed across the update");
    });
    await kill(second);
  }

  // ── T501 + T503 (data side) — data-format fingerprint gate ────────
  {
    seedStateFixtures(DATA_DIR);
    // REQ-423 — a legacy Novel with no data_format key, seeded before boot so
    // the startup hydration flags it.
    const legacySeed = JSON.parse(readFileSync(join(STATE_FIXTURE_DIR, "novel-prior.json"), "utf-8"));
    delete legacySeed.data_format;
    legacySeed.slug = "legacy-novel";
    legacySeed.name = "legacy-novel";
    writeFileSync(join(DATA_DIR, "novels", "legacy-novel.json"), JSON.stringify(legacySeed, null, 2) + "\n");
    const proc = await boot();
    await call(proc, "set_badge", { badge: "game_master" });

    await test("T501/REQ-423: prior data-format fingerprint flags Novel/roster/codex/notes, still loads", async () => {
      // Read the advisory before resuming: an activation that writes the Novel
      // stamps the current format and clears the flag (REQ-652).
      const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      const stale: Record<string, string> = health.data_health?.stale ?? {};
      if (!stale["novel:prior-novel"]) throw new Error(`novel not flagged stale; stale=${JSON.stringify(stale)}`);
      for (const k of ["roster", "codex", "server-notes"]) {
        if (!stale[k]) throw new Error(`${k} not flagged stale; stale=${JSON.stringify(stale)}`);
      }
      if (health.data_health?.data_format !== DATA_FORMAT) throw new Error("current data_format not surfaced");
      const res = await call(proc, "manage_novel", { action: "resume",  slug: "prior-novel" });
      assertContains(res, "prior-novel");
    });

    await test("T503/REQ-423: Novel lacking a data_format stamp flagged [data-stale] and loads", async () => {
      const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      const stale: Record<string, string> = health.data_health?.stale ?? {};
      if (!stale["novel:legacy-novel"]) throw new Error(`legacy novel not flagged; stale=${JSON.stringify(stale)}`);
      assertContains(stale["novel:legacy-novel"], "missing data-format fingerprint");
      // It still loads (REQ-423: staleness never blocks loading).
      const res = await call(proc, "manage_novel", { action: "resume",  slug: "legacy-novel" });
      assertContains(res, "legacy-novel");
    });

    await kill(proc);
  }

  // ── T499 (REQ-421) — source registry ─────────────────────────────
  {
    const srcDir = join(DATA_DIR, "src");
    mkdirSync(srcDir, { recursive: true });
    writeFileSync(join(srcDir, "rules.md"), "# Rules\n");
    await test("T499/REQ-421: build-ruleset records slug→source registry; bare slug defaults to recorded path", async () => {
      const r1 = runRootScript("build-ruleset.ts", [`demo=${srcDir}`]);
      if (r1.status !== 0) throw new Error(`build-ruleset failed: ${r1.stdout} ${r1.stderr}`);
      const registry = JSON.parse(readFileSync(join(DATA_DIR, "ruleset-registry.json"), "utf-8"));
      const entry = registry["demo"];
      if (!entry) throw new Error(`no registry entry; ${JSON.stringify(registry)}`);
      if (entry.source !== srcDir) throw new Error(`source mismatch: ${entry.source}`);
      if (entry.package_format !== PACKAGE_FORMAT) throw new Error(`package_format mismatch: ${entry.package_format}`);
      if (!entry.built_at) throw new Error("missing built_at");
      // Bare slug defaults to the recorded path.
      const r2 = runRootScript("build-ruleset.ts", ["demo"]);
      assertContains(r2.stdout, `recorded source ${srcDir}`);
    });

    await test("T499/REQ-421+REQ-671: durable parts recipe records built-in emitter, metadata, and license", async () => {
      const dir = join(DATA_DIR, "durable-meta-src");
      writeDurableParts(dir, {
        metadata: {
          name: "Recipe Meta Fixture",
          source_license: "CC BY 4.0",
          creator: "Recipe Creator",
          built_at: "2026-04-04T00:00:00.000Z",
        },
      });
      const r1 = runRootScript("build-ruleset.ts", [`durablemeta=${dir}`]);
      if (r1.status !== 0) throw new Error(`durable build failed: ${r1.stdout} ${r1.stderr}`);
      const registry = JSON.parse(readFileSync(join(DATA_DIR, "ruleset-registry.json"), "utf-8"));
      const entry = registry.durablemeta;
      if (!entry) throw new Error(`no durable recipe recorded: ${JSON.stringify(registry)}`);
      if (entry.source !== dir) throw new Error(`source mismatch: ${entry.source}`);
      if (JSON.stringify(entry.sources) !== JSON.stringify([{ path: dir, role: "new" }])) {
        throw new Error(`recipe mismatch: ${JSON.stringify(entry.sources)}`);
      }
      const builtIn = join(ROOT, "scripts", "emit-ruleset-package.mjs");
      if (entry.emitter !== builtIn) throw new Error(`built-in emitter not recorded: ${entry.emitter}`);
      const args = entry.emitter_args ?? [];
      for (const needle of ["--parts", dir, "--slug", "durablemeta", "--out"]) {
        if (!args.includes(needle)) throw new Error(`emitter_args missing ${needle}: ${JSON.stringify(args)}`);
      }
      if (entry.package_format !== PACKAGE_FORMAT) throw new Error(`package_format mismatch: ${entry.package_format}`);
      if (entry.built_at !== "2026-04-04T00:00:00.000Z") throw new Error(`built_at mismatch: ${entry.built_at}`);
      if (entry.source_license !== "CC BY 4.0") throw new Error(`metadata license not recorded: ${entry.source_license}`);
      const manifestPath = join(DATA_DIR, "rulesets", "durablemeta", "manifest.json");
      if (!existsSync(manifestPath)) throw new Error("durable build wrote no manifest");
      const manifest = JSON.parse(readFileSync(manifestPath, "utf-8"));
      if (manifest.name !== "Recipe Meta Fixture") throw new Error(`name mismatch: ${manifest.name}`);
      if (manifest.source_license !== "CC BY 4.0") throw new Error(`manifest license mismatch: ${manifest.source_license}`);
      if (manifest.creator !== "Recipe Creator") throw new Error(`manifest creator missing: ${manifest.creator}`);
      if (manifest.built_at !== "2026-04-04T00:00:00.000Z") throw new Error(`manifest built_at mismatch: ${manifest.built_at}`);

      const r2 = runRootScript("build-ruleset.ts", [`durablemeta=${dir}`, "--license=MIT"]);
      if (r2.status !== 0) throw new Error(`license override build failed: ${r2.stdout} ${r2.stderr}`);
      const overridden = JSON.parse(readFileSync(manifestPath, "utf-8"));
      if (overridden.source_license !== "MIT") throw new Error(`--license did not override ruleset.json: ${overridden.source_license}`);
      const registry2 = JSON.parse(readFileSync(join(DATA_DIR, "ruleset-registry.json"), "utf-8"));
      if (registry2.durablemeta?.source_license !== "MIT") {
        throw new Error(`registry did not record --license override: ${registry2.durablemeta?.source_license}`);
      }
    });

    await test("T499/REQ-421+REQ-671: legacy registry entries load unchanged and invalid fields are refused", async () => {
      const registryPath = join(DATA_DIR, "ruleset-registry.json");
      const before = readFileSync(registryPath, "utf-8");
      try {
        const registry = JSON.parse(before);
        registry.legacyentry = { source: join(DATA_DIR, "src"), package_format: PACKAGE_FORMAT, built_at: "2026-08-30T00:00:00Z" };
        writeFileSync(registryPath, JSON.stringify(registry, null, 2) + "\n");
        const ok = runRootScript("update-rulesets.ts");
        if (ok.status !== 0) throw new Error(`legacy registry entry failed to load: ${ok.stdout} ${ok.stderr}`);

        registry.badentry = { emitter: 123 };
        writeFileSync(registryPath, JSON.stringify(registry, null, 2) + "\n");
        const bad = runRootScript("update-rulesets.ts");
        if (bad.status === 0) throw new Error("invalid registry entry was accepted");
        assertContains(`${bad.stdout}${bad.stderr}`, "badentry");
        assertContains(`${bad.stdout}${bad.stderr}`, "emitter");
      } finally {
        writeFileSync(registryPath, before);
      }
    });
  }

  // ── T463 (REQ-395a) — build entry point contract ──────────────────
  {
    await test("T463/REQ-395a: build-ruleset prints usage and rejects a Markdown-less path", async () => {
      const usage = runRootScript("build-ruleset.ts");
      if (usage.status !== 0) throw new Error(`no-argument invocation failed: ${usage.stdout} ${usage.stderr}`);
      assertContains(usage.stdout, "Usage:");
      assertContains(usage.stdout, "Install directory:");
      const empty = join(DATA_DIR, "empty-intake");
      mkdirSync(empty, { recursive: true });
      const bad = runRootScript("build-ruleset.ts", [`baddemo=${empty}`]);
      if (bad.status === 0) throw new Error("expected a nonzero exit for a Markdown-less path");
      assertContains(bad.stderr, "not a directory containing");
    });

    await test("T463/REQ-395a+REQ-671: durable parts are accepted and built-in emitter emits metadata", async () => {
      const dir = join(DATA_DIR, "durable-t463-src");
      writeDurableParts(dir, {
        metadata: {
          name: "Durable T463 Fixture",
          creator: "T463 Creator",
          source_license: "CC BY 4.0",
          built_at: "2026-05-05T00:00:00.000Z",
        },
      });
      const r = runRootScript("build-ruleset.ts", [`durableok=${dir}`]);
      if (r.status !== 0) throw new Error(`durable build failed: ${r.stdout} ${r.stderr}`);
      assertContains(r.stdout, "durableok: emitted");
      const manifestPath = join(DATA_DIR, "rulesets", "durableok", "manifest.json");
      if (!existsSync(manifestPath)) throw new Error("built-in emitter wrote no package");
      const manifest = JSON.parse(readFileSync(manifestPath, "utf-8"));
      if (manifest.name !== "Durable T463 Fixture") throw new Error(`name mismatch: ${manifest.name}`);
      if (manifest.creator !== "T463 Creator") throw new Error(`creator missing: ${manifest.creator}`);
      if (manifest.source_license !== "CC BY 4.0") throw new Error(`license missing: ${manifest.source_license}`);
      if (manifest.built_at !== "2026-05-05T00:00:00.000Z") throw new Error(`built_at mismatch: ${manifest.built_at}`);
      if (manifest.package_format !== PACKAGE_FORMAT) throw new Error(`package_format mismatch: ${manifest.package_format}`);
      if (typeof manifest.counts?.collections !== "number") throw new Error(`counts missing: ${JSON.stringify(manifest.counts)}`);

      const badDir = join(DATA_DIR, "durable-t463-bad");
      writeDurableParts(badDir, {
        metadata: { name: "Bad Durable Fixture" },
        tools: [{ name: "bad_tool", title: "Bad Tool", kind: "lookup", inputSchema: { type: "object", properties: {} } }],
      });
      const bad = runRootScript("build-ruleset.ts", [`durablefail=${badDir}`]);
      if (bad.status === 0) throw new Error("defective durable parts must fail the emitter");
      assertContains(`${bad.stdout}${bad.stderr}`, "bad_tool");
      if (existsSync(join(DATA_DIR, "rulesets", "durablefail", "manifest.json"))) {
        throw new Error("failed built-in emission wrote the install target");
      }
    });

    await test("T463/REQ-395a+REQ-671: a committed emitter keeps precedence and receives durable metadata on staging", async () => {
      const dir = join(DATA_DIR, "fixture-meta-src");
      writeDurableParts(dir, {
        metadata: {
          name: "Fixture Meta Name",
          creator: "Fixture Meta Creator",
          attribution: "Fixture Meta Attribution",
          source_license: "MIT",
        },
        index: [{ id: "durable-only", anchor: "Durable Only", source_file: "d.md", content: "durable", category: "concepts", confidence: "HIGH" }],
      });
      const r = runRootScript("build-ruleset.ts", [`fixture=${dir}`]);
      if (r.status !== 0) throw new Error(`committed-emitter build failed: ${r.stdout} ${r.stderr}`);
      const manifest = JSON.parse(readFileSync(join(DATA_DIR, "rulesets", "fixture", "manifest.json"), "utf-8"));
      if (manifest.creator !== "Fixture Meta Creator") throw new Error(`metadata creator not applied: ${manifest.creator}`);
      if (manifest.attribution !== "Fixture Meta Attribution") throw new Error(`metadata attribution not applied: ${manifest.attribution}`);
      if (manifest.source_license !== "MIT") throw new Error(`metadata license not applied: ${manifest.source_license}`);
      if (manifest.name !== "Fixture Meta Name") throw new Error(`metadata name not applied: ${manifest.name}`);
      const baseline = JSON.parse(readFileSync(join(FIXTURE_DIR, "manifest.json"), "utf-8"));
      if (manifest.content_hash !== baseline.content_hash) {
        throw new Error(`committed emitter did not keep precedence: ${manifest.content_hash} vs ${baseline.content_hash}`);
      }
      const installedIndex = JSON.parse(readFileSync(join(DATA_DIR, "rulesets", "fixture", "index.json"), "utf-8"));
      if (installedIndex.length !== 0) throw new Error("durable source content overrode the committed emitter");
    });
  }

  // ── T650 (REQ-395a, REQ-557) — supplement overlay + provenance ────
  {
    const suppDir = join(DATA_DIR, "supp");
    mkdirSync(suppDir, { recursive: true });
    writeFileSync(join(suppDir, "index.json"), JSON.stringify([{ id: "supp-rule", anchor: "Supplement Rule", source_file: "supp.md", content: "A supplement rule.", category: "concepts", confidence: "HIGH" }], null, 2) + "\n");
    writeFileSync(join(suppDir, "model.json"), JSON.stringify({ concepts: { "supp-rule": { name: "Supplement Rule", content: "A supplement rule.", source_file: "supp.md" } } }, null, 2) + "\n");
    for (const f of ["tools.json", "resources.json", "prompts.json"]) writeFileSync(join(suppDir, f), "[]\n");

    const fixtureManifest = () => JSON.parse(readFileSync(join(DATA_DIR, "rulesets", "fixture", "manifest.json"), "utf-8"));

    await test("T650/REQ-557: supplement overlay is idempotent and base drift is reported", async () => {
      const base = runRootScript("build-ruleset.ts", [`fixture=${FIXTURE_DIR}`]);
      if (base.status !== 0) throw new Error(`base emission failed: ${base.stdout} ${base.stderr}`);
      const first = runRootScript("build-ruleset.ts", [`fixture+=${suppDir}`]);
      if (first.status !== 0) throw new Error(`supplement overlay failed: ${first.stdout} ${first.stderr}`);
      const hash1 = fixtureManifest().content_hash;
      const second = runRootScript("build-ruleset.ts", [`fixture+=${suppDir}`]);
      if (second.status !== 0) throw new Error(`second overlay failed: ${second.stdout} ${second.stderr}`);
      if (fixtureManifest().content_hash !== hash1) throw new Error("re-running the overlay changed the content hash (not idempotent)");

      const registry = JSON.parse(readFileSync(join(DATA_DIR, "ruleset-registry.json"), "utf-8"));
      if (!registry.fixture.base_content_hash) throw new Error("base_content_hash not recorded");
      if ((registry.fixture.supplements ?? []).length === 0) throw new Error("supplement source hashes not recorded");
      const model = JSON.parse(readFileSync(join(DATA_DIR, "rulesets", "fixture", "model.json"), "utf-8"));
      if (Object.keys(model.concepts ?? {}).length !== 1) throw new Error("supplement content was duplicated");

      // Drift: the recorded base hash no longer matches the current base emission.
      registry.fixture.base_content_hash = "0".repeat(64);
      writeFileSync(join(DATA_DIR, "ruleset-registry.json"), JSON.stringify(registry, null, 2) + "\n");
      const report = runRootScript("update-rulesets.ts");
      if (report.status !== 0) throw new Error(`update-rulesets failed: ${report.stdout} ${report.stderr}`);
      assertContains(report.stdout, "base content hash changed");
      assertContains(report.stdout, "fixture");
    });

    await test("T650/REQ-557+REQ-671: durable supplement overlays refreshed base, copies converted_source, and records hashes", async () => {
      const baseDir = join(DATA_DIR, "durable-base-src");
      writeDurableParts(baseDir, {
        metadata: { name: "Durable Base", source_license: "CC BY 4.0", creator: "Base Creator" },
      });
      const base = runRootScript("build-ruleset.ts", [`durablebase=${baseDir}`]);
      if (base.status !== 0) throw new Error(`durable base emission failed: ${base.stdout} ${base.stderr}`);

      // Refresh the durable base source after install; the overlay must resolve
      // the durable source rather than the frozen snapshot.
      const modelPath = join(baseDir, "model.json");
      const baseModel = JSON.parse(readFileSync(modelPath, "utf-8"));
      baseModel.concepts = {
        ...(baseModel.concepts ?? {}),
        "base-refreshed": { name: "Base Refreshed", content: "refreshed base", source_file: "base.md" },
      };
      writeFileSync(modelPath, JSON.stringify(baseModel, null, 2) + "\n");

      const suppDir = join(DATA_DIR, "durable-supp-src");
      writeDurableParts(suppDir, {
        metadata: {
          name: "Durable Supplement",
          creator: "Supplement Creator",
          source_license: "MIT",
          converted_source: "converted.md",
        },
        converted: "# Converted Supp\n",
        model: { concepts: { "supp-rule": { name: "Supplement Rule", content: "A supplement rule.", source_file: "supp.md" } } },
      });

      const first = runRootScript("build-ruleset.ts", [`durablebase+=${suppDir}`]);
      if (first.status !== 0) throw new Error(`durable supplement overlay failed: ${first.stdout} ${first.stderr}`);
      const manifestPath = join(DATA_DIR, "rulesets", "durablebase", "manifest.json");
      const manifest1 = JSON.parse(readFileSync(manifestPath, "utf-8"));
      if (manifest1.creator !== "Supplement Creator") throw new Error(`supplement metadata did not win: ${manifest1.creator}`);
      if (manifest1.source_license !== "MIT") throw new Error(`supplement license did not win: ${manifest1.source_license}`);
      if (manifest1.converted_source !== "converted-source.md") throw new Error(`converted_source missing: ${manifest1.converted_source}`);
      if (manifest1.source_workflow !== "convert") throw new Error(`workflow not convert: ${manifest1.source_workflow}`);
      const copied = join(DATA_DIR, "rulesets", "durablebase", "converted-source.md");
      if (!existsSync(copied) || readFileSync(copied, "utf-8") !== "# Converted Supp\n") {
        throw new Error("converted source was not copied into the installed package");
      }
      const installedModel = JSON.parse(readFileSync(join(DATA_DIR, "rulesets", "durablebase", "model.json"), "utf-8"));
      if (!installedModel.concepts?.["supp-rule"]) throw new Error("supplement content was not overlaid");
      if (!installedModel.concepts?.["base-refreshed"]) throw new Error("refreshed base source parts were not overlaid");

      const hash1 = manifest1.content_hash;
      const second = runRootScript("build-ruleset.ts", [`durablebase+=${suppDir}`]);
      if (second.status !== 0) throw new Error(`second durable overlay failed: ${second.stdout} ${second.stderr}`);
      const manifest2 = JSON.parse(readFileSync(manifestPath, "utf-8"));
      if (manifest2.content_hash !== hash1) throw new Error("durable supplement overlay was not idempotent");

      const registry = JSON.parse(readFileSync(join(DATA_DIR, "ruleset-registry.json"), "utf-8"));
      const entry = registry.durablebase;
      if (!/^[0-9a-f]{64}$/.test(entry?.base_content_hash ?? "")) throw new Error(`base hash not recorded: ${entry?.base_content_hash}`);
      if (!Array.isArray(entry.supplements) || entry.supplements.length === 0) throw new Error("supplement hashes not recorded");
      if (!entry.supplements.some((h: string) => /^[0-9a-f]{64}\s\s/.test(h))) throw new Error("supplement hash format invalid");
      if (entry.result_content_hash !== hash1) throw new Error(`result hash not recorded: ${entry.result_content_hash}`);
      const provenance = readFileSync(join(DATA_DIR, "build-provenance.md"), "utf-8");
      assertContains(provenance, entry.base_content_hash);
      assertContains(provenance, hash1);

      // Drift: changing the durable base source moves the base emission hash.
      baseModel.concepts["base-v2"] = { name: "Base V2", content: "v2", source_file: "base.md" };
      writeFileSync(modelPath, JSON.stringify(baseModel, null, 2) + "\n");
      const report = runRootScript("update-rulesets.ts");
      if (report.status !== 0) throw new Error(`update-rulesets failed: ${report.stdout} ${report.stderr}`);
      assertContains(report.stdout, "durablebase");
      assertContains(report.stdout, "base content hash changed");
    });
  }

  // ── T657 (REQ-564) — tool-quality remediation through the emitter ─
  {
    await test("T657/REQ-564: a tool-quality defect is rebuilt through the emitter and clears", async () => {
      const toolsPath = join(DATA_DIR, "rulesets", "fixture", "tools.json");
      writeFileSync(toolsPath, JSON.stringify([{ name: "bad_tool", title: "Bad Tool", kind: "lookup", inputSchema: { type: "object", properties: {} } }], null, 2) + "\n");
      const run = runRootScript("update.ts", ["--packages-only", "--apply"]);
      if (run.status !== 0) throw new Error(`update failed: ${run.stdout} ${run.stderr}`);
      assertContains(run.stdout, "fixture: updated");
      const tools = JSON.parse(readFileSync(toolsPath, "utf-8"));
      if (tools.length !== 0) throw new Error("the defective tool survived the rebuild");
    });
  }

  // ── T500 (REQ-422) — update entry point ──────────────────────────
  {
    const registry = { stale: { source: join(DATA_DIR, "src"), package_format: PACKAGE_FORMAT, built_at: "2026-08-30T00:00:00Z" } };
    writeFileSync(join(DATA_DIR, "ruleset-registry.json"), JSON.stringify(registry, null, 2) + "\n");
    await test("T500/REQ-422: update-rulesets reports stale slug with source and Build workflow pointer, omits current", async () => {
      const r = runRootScript("update-rulesets.ts");
      if (r.status !== 0) throw new Error(`update-rulesets failed: ${r.stdout} ${r.stderr}`);
      assertContains(r.stdout, "stale");
      assertContains(r.stdout, "source:");
      assertContains(r.stdout, "Build workflow");
      assertContains(r.stdout, "Install directory");
      // REQ-394a — the reporter names the pending rebuild; it prints no agent
      // invocation for the operator to copy.
      assertNotContains(r.stdout, "opencode run");
      // The current package must not appear in the stale rebuild list
      // (which prints "<slug> — source: ..."), even though it appears in the
      // per-package summary as "current: current".
      assertNotContains(r.stdout, "current — source:");
    });
  }

  // ── T672 (REQ-579) — legacy package rebuild, deferral, and load ──
  {
    const installDir = join(DATA_DIR, "rulesets");
    const baseTool: any = {
      name: "legacy_lookup", title: "Legacy Lookup", kind: "lookup",
      description: "Look up a legacy thing. Use when: resolving. Do NOT use when: unknown — use core_mechanic.",
      inputSchema: { type: "object", properties: { key: { type: "string", description: "k" } } },
    };
    const rebuiltTool: any = {
      ...baseTool, name: "rebuilt_lookup", group: "lookup", phases: ["scene"], mutation_class: "read", collection: "things",
    };
    seedPackage(join(installDir, "precontract"), "precontract", PACKAGE_FORMAT, [baseTool]);
    seedPackage(join(installDir, "rebuilt"), "rebuilt", PACKAGE_FORMAT, [rebuiltTool]);
    seedPackage(join(installDir, "noemitter"), "noemitter", PRIOR_PKG, [baseTool]);
    const registry = JSON.parse(readFileSync(join(DATA_DIR, "ruleset-registry.json"), "utf-8"));
    registry.precontract = { source: join(DATA_DIR, "src"), package_format: PACKAGE_FORMAT, built_at: "2026-08-30T00:00:00Z" };
    registry.rebuilt = { source: join(DATA_DIR, "src"), package_format: PACKAGE_FORMAT, built_at: "2026-08-30T00:00:00Z" };
    writeFileSync(join(DATA_DIR, "ruleset-registry.json"), JSON.stringify(registry, null, 2) + "\n");

    await test("T672/REQ-579: pre-contract package reported, no-emitter deferred, rebuilt package loads", async () => {
      const report = runRootScript("update-rulesets.ts");
      if (report.status !== 0) throw new Error(`update-rulesets failed: ${report.stdout} ${report.stderr}`);
      assertContains(report.stdout, "precontract");
      assertContains(report.stdout, "missing surface declaration");
      assertContains(report.stdout, "noemitter");
      assertContains(report.stdout, "no registry entry");

      const proc = await boot();
      try {
        const loaded = await call(proc, "manage_novel", { action: "create", name: "legacy-load", ruleset: "precontract" });
        if (/not installed|load-rejected|incompatible/i.test(loaded)) throw new Error(`pre-contract package did not load: ${loaded.slice(0, 200)}`);
        const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
        const rebuilds: { slug: string }[] = health.legacy_package_rebuilds ?? [];
        if (!rebuilds.some((entry) => entry.slug === "precontract")) {
          throw new Error(`precontract not reported for rebuild: ${JSON.stringify(rebuilds)}`);
        }

        const rebuilt = await call(proc, "manage_novel", { action: "create", name: "rebuilt-load", ruleset: "rebuilt" });
        if (/not installed|load-rejected|incompatible/i.test(rebuilt)) throw new Error(`rebuilt package did not load: ${rebuilt.slice(0, 200)}`);
        const health2 = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
        if ((health2.legacy_package_rebuilds ?? []).some((entry: any) => entry.slug === "rebuilt")) {
          throw new Error("rebuilt package was still reported for rebuild");
        }
        if ((health2.ruleset_tool_quality?.conformant ?? 0) < 1) {
          throw new Error(`no conformant ruleset tool was loaded: ${JSON.stringify(health2.ruleset_tool_quality)}`);
        }
      } finally {
        proc.kill();
      }
    });
  }

  // ── T502 + T504 (REQ-424) — migration entry point ────────────────
  {
    await test("T502/REQ-424: migrate-user-data default is dry-run; --apply re-stamps", async () => {
      // Resume in T501 re-stamped the prior novel to the current fingerprint;
      // re-seed it under the prior fingerprint so migrate has something stale.
      const prior = JSON.parse(readFileSync(join(STATE_FIXTURE_DIR, "novel-prior.json"), "utf-8"));
      writeFileSync(join(DATA_DIR, "novels", "prior-novel.json"), JSON.stringify(prior, null, 2) + "\n");
      const dry = runRootScript("migrate-user-data.ts");
      if (dry.status !== 0) throw new Error(`dry run failed: ${dry.stdout} ${dry.stderr}`);
      assertContains(dry.stdout, "dry run");
      assertContains(dry.stdout, "prior-novel");
      // Dry run changed nothing.
      const before = readFileSync(join(DATA_DIR, "novels", "prior-novel.json"), "utf-8");
      if (before.includes(DATA_FORMAT)) throw new Error("dry run unexpectedly re-stamped the novel");
      // Apply re-stamps.
      const apply = runRootScript("migrate-user-data.ts", ["--apply"]);
      if (apply.status !== 0) throw new Error(`apply failed: ${apply.stdout} ${apply.stderr}`);
      const after = JSON.parse(readFileSync(join(DATA_DIR, "novels", "prior-novel.json"), "utf-8"));
      if (after.data_format !== DATA_FORMAT) throw new Error(`not re-stamped: ${after.data_format}`);

      // Integrity preservation: a checksummed novel (real current-format writes
      // carry `_checksum`, state.ts writePayload) must have its checksum
      // recomputed when re-stamped — otherwise the host's hasValidChecksum
      // rejects the primary and silently restores the pre-migration `.bak`.
      const base = JSON.parse(readFileSync(join(STATE_FIXTURE_DIR, "novel-prior.json"), "utf-8"));
      base.slug = "checksummed-novel";
      const seedPayload: any = { ...base };
      delete seedPayload._checksum;
      base._checksum = createHash("sha256").update(JSON.stringify(seedPayload)).digest("hex");
      const checksummedPath = join(DATA_DIR, "novels", "checksummed-novel.json");
      writeFileSync(checksummedPath, JSON.stringify(base, null, 2) + "\n");

      const apply2 = runRootScript("migrate-user-data.ts", ["--apply"]);
      if (apply2.status !== 0) throw new Error(`apply (checksummed) failed: ${apply2.stdout} ${apply2.stderr}`);
      const struck = JSON.parse(readFileSync(checksummedPath, "utf-8"));
      if (struck.data_format !== DATA_FORMAT) throw new Error(`checksummed novel not re-stamped: ${struck.data_format}`);
      const struckPayload: any = { ...struck };
      delete struckPayload._checksum;
      const expected = createHash("sha256").update(JSON.stringify(struckPayload)).digest("hex");
      if (struck._checksum !== expected) {
        throw new Error("re-stamp did not recompute _checksum — host would fall back to .bak (would report [data-stale])");
      }
    });

    await test("T504/REQ-424: corrupt stale artifact aborts migration without replacing, names it", async () => {
      // Re-introduce a stale artifact, then corrupt it so the round-trip fails.
      const legacy = JSON.parse(readFileSync(join(STATE_FIXTURE_DIR, "novel-prior.json"), "utf-8"));
      writeFileSync(join(DATA_DIR, "novels", "corrupt.json"), JSON.stringify(legacy, null, 2) + "\n");
      writeFileSync(join(DATA_DIR, "novels", "corrupt.json"), "{ not valid json ");
      const before = readFileSync(join(DATA_DIR, "novels", "corrupt.json"), "utf-8");
      const r = runRootScript("migrate-user-data.ts", ["--apply"]);
      if (r.status === 0) throw new Error(`expected non-zero exit; stdout=${r.stdout}`);
      assertContains(r.stdout, "corrupt");
      assertContains(r.stdout, "FAILED");
      const after = readFileSync(join(DATA_DIR, "novels", "corrupt.json"), "utf-8");
      if (after !== before) throw new Error("corrupt artifact was modified");
    });
  }

  // ── T773/T774/T775 (REQ-650/651/652) — shipped command, self-heal, health ──
  {
    const runCli = (args: string[], env: Record<string, string> = {}) =>
      spawnSync("npx", ["tsx", join(import.meta.dirname!, "..", "src", "cli", "update.ts"), ...args], {
        env: { ...process.env, TTRPG_DATA_DIR: DATA_DIR, ...env },
        encoding: "utf-8",
        timeout: 60000,
      });

    await test("T773/REQ-650: shipped update dry-run writes nothing; apply re-stamps with a backup", async () => {
      const prior = JSON.parse(readFileSync(join(STATE_FIXTURE_DIR, "novel-prior.json"), "utf-8"));
      prior.slug = "cli-novel";
      const target = join(DATA_DIR, "novels", "cli-novel.json");
      writeFileSync(target, JSON.stringify(prior, null, 2) + "\n");
      const before = readFileSync(target, "utf-8");
      const dry = runCli(["--dry-run", "--json"]);
      if (dry.status !== 0) throw new Error(`dry run exited ${dry.status}: ${dry.stderr}`);
      const report = JSON.parse(dry.stdout.trim());
      if (report.dry_run !== true) throw new Error("report did not mark dry_run");
      if (!Array.isArray(report.outcomes) || report.outcomes.length === 0) throw new Error("no tier outcomes");
      if (readFileSync(target, "utf-8") !== before) throw new Error("dry run wrote state");
      const apply = runCli(["--json"]);
      if (apply.status !== 0) throw new Error(`apply exited ${apply.status}: ${apply.stderr}`);
      const struck = JSON.parse(readFileSync(target, "utf-8"));
      if (struck.data_format !== DATA_FORMAT) throw new Error(`not re-stamped: ${struck.data_format}`);
      const backups = readdirSync(join(DATA_DIR, "novels")).filter((f) => f.startsWith("cli-novel.json.bak-"));
      if (backups.length === 0) throw new Error("no backup written");
    });

    await test("T774/REQ-651: startup reconciliation re-stamps and backs up; TTRPG_AUTO_MIGRATE=off keeps the flag", async () => {
      const prior = JSON.parse(readFileSync(join(STATE_FIXTURE_DIR, "novel-prior.json"), "utf-8"));
      prior.slug = "auto-novel";
      writeFileSync(join(DATA_DIR, "novels", "auto-novel.json"), JSON.stringify(prior, null, 2) + "\n");
      const on = await boot({ TTRPG_AUTO_MIGRATE: "on" });
      await kill(on);
      const struck = JSON.parse(readFileSync(join(DATA_DIR, "novels", "auto-novel.json"), "utf-8"));
      if (struck.data_format !== DATA_FORMAT) throw new Error(`startup did not re-stamp: ${struck.data_format}`);
      const backups = readdirSync(join(DATA_DIR, "novels")).filter((f) => f.startsWith("auto-novel.json.bak-"));
      if (backups.length === 0) throw new Error("startup re-stamp wrote no backup");

      // A stale artifact survives when automatic reconciliation is off.
      prior.slug = "off-novel";
      writeFileSync(join(DATA_DIR, "novels", "off-novel.json"), JSON.stringify(prior, null, 2) + "\n");
      const off = await boot({ TTRPG_AUTO_MIGRATE: "off" });
      await kill(off);
      const kept = JSON.parse(readFileSync(join(DATA_DIR, "novels", "off-novel.json"), "utf-8"));
      if (kept.data_format === DATA_FORMAT) throw new Error("reconciliation ran despite TTRPG_AUTO_MIGRATE=off");
    });

    await test("T775/REQ-652: data_health names both fingerprints and a remedy", async () => {
      const prior = JSON.parse(readFileSync(join(STATE_FIXTURE_DIR, "novel-prior.json"), "utf-8"));
      prior.slug = "health-novel";
      writeFileSync(join(DATA_DIR, "novels", "health-novel.json"), JSON.stringify(prior, null, 2) + "\n");
      const proc = await boot({ TTRPG_AUTO_MIGRATE: "off" });
      await call(proc, "set_badge", { badge: "game_master" });
      const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      const detail = health.data_health?.stale_detail?.["novel:health-novel"];
      if (!detail) throw new Error(`no stale_detail; got ${JSON.stringify(health.data_health)}`);
      if (detail.stored !== prior.data_format || detail.current !== DATA_FORMAT) {
        throw new Error(`fingerprints not named: ${JSON.stringify(detail)}`);
      }
      if (typeof detail.remedy !== "string" || !detail.remedy.includes("holonovel update")) {
        throw new Error(`no remedy: ${JSON.stringify(detail)}`);
      }
      if (health.data_health?.stale_count < 1) throw new Error("stale_count missing");
      await kill(proc);
    });
  }

  harnessComplete();
  console.log(`\n${passed} passed, ${failed} failed`);
  rmSync(DATA_DIR, { recursive: true, force: true });
  if (failed > 0) process.exit(1);
  process.exit(0);
}

main().catch((e) => { console.error("Fatal:", e); process.exit(2); });
