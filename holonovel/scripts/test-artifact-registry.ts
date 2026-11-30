#!/usr/bin/env node
/**
 * test-artifact-registry.ts — local artifact registry and admission harness. [gate]
 *
 * Exercises REQ-620/T738 and REQ-621/T739 against two isolated servers: an
 * artifact set is created on installation A, copied through the filesystem
 * exchange inbox, installed on installation B, and resolved offline through
 * `manage_artifact`. Covers registry equality and determinism, per-kind
 * catalogs, tamper/duplicate/traversal refusal, dependency-safe removal, and
 * security-event audit entries. A third isolated server C installs the
 * committed artifact refusal corpus (REQ-662/T808) read from Appendix W.9, so
 * a malformed fixture that stops being refused and a conformant twin that
 * stops admitting both fail this gate.
 *
 * Usage: tsx scripts/test-artifact-registry.ts
 * Exit codes: 0 = all checks passed, 1 = a check failed, 2 = fatal.
 */
import { strict as assert } from "node:assert";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, readdirSync, statSync, cpSync, rmSync, existsSync } from "node:fs";
import { basename, join } from "node:path";
import { tmpdir } from "node:os";
import { createHash } from "node:crypto";
import { installHarnessGuard, harnessComplete } from "./lib/harness-guard.js";
import { resourceReader } from "./lib/jsonrpc.js";
import { fencedBlockAfter } from "./lib/transcript-replay.js";
import { computeContentHash } from "../src/rulesets.js";
import { canonicalJson } from "../src/core/state-hash.js";
import { PACKAGE_FORMAT } from "../src/generated/contract-fingerprints.js";
import type { ArtifactKind } from "../src/core/artifact-registry.js";
installHarnessGuard();

const SERVER_SCRIPT = join(import.meta.dirname!, "..", "src", "index.ts");
const REPO_ROOT = join(import.meta.dirname!, "..", "..");
const SPEC_PATH = join(REPO_ROOT, "spec", "appendices-fixtures.md");
const CORPUS_ROOT = join(REPO_ROOT, "holonovel", "testdata", "refusals");
const ROOT_A = mkdtempSync(join(tmpdir(), "holonovel-artifact-a-"));
const ROOT_B = mkdtempSync(join(tmpdir(), "holonovel-artifact-b-"));
const ROOT_C = mkdtempSync(join(tmpdir(), "holonovel-artifact-c-"));

// REQ-662/T808 — the refusal corpus lives in the specification (Appendix W.9),
// so a fixture and its expected class cannot drift from the gate that checks it.
interface CorpusRow {
  kind: ArtifactKind;
  malformed: string;
  conformant: string;
  error_class: string;
  names: string;
  reason: string;
}
const CORPUS: CorpusRow[] = JSON.parse(fencedBlockAfter(
  readFileSync(SPEC_PATH, "utf-8"),
  "### W.9 Artifact refusal corpus",
  "Appendix W.9",
)).corpus;

// A fifth ArtifactKind cannot compile without a corpus row.
const CORPUS_KINDS = ["novel", "adventure", "ruleset", "codex"] as const satisfies readonly ArtifactKind[];
type UncoveredKind = Exclude<ArtifactKind, (typeof CORPUS_KINDS)[number]>;
const kindCoverage: UncoveredKind extends never ? true : never = true;
void kindCoverage;

let passed = 0;
let failed = 0;
async function test(name: string, fn: () => void | Promise<void>): Promise<void> {
  try { await fn(); passed++; console.log(`  PASS ${name}`); }
  catch (e: any) { failed++; console.error(`  FAIL ${name}: ${e.message}`); }
}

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
        const msg = JSON.parse(line);
        if (msg.id !== undefined && pending.has(msg.id)) { pending.get(msg.id)!(msg); pending.delete(msg.id); }
      } catch { /* non-JSON diagnostic line */ }
    }
  });
}
async function boot(dataDir: string): Promise<ChildProcess> {
  const proc = spawn("npx", ["tsx", SERVER_SCRIPT], {
    env: { ...process.env, TTRPG_DATA_DIR: dataDir },
    stdio: ["pipe", "pipe", "pipe"],
  });
  attach(proc);
  await send(proc, { method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "artifact-registry-test", version: "1.0.0" } } });
  proc.stdin!.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
  await new Promise((r) => setTimeout(r, 300));
  return proc;
}
async function call(proc: ChildProcess, name: string, args: Record<string, unknown> = {}): Promise<string> {
  const resp = await send(proc, { method: "tools/call", params: { name, arguments: args } });
  if (resp.error) throw new Error(`RPC error: ${JSON.stringify(resp.error)}`);
  return (resp.result?.content ?? []).map((c: any) => c?.text ?? "").join("\n");
}
const readResource = resourceReader(send);
async function listPromptNames(proc: ChildProcess): Promise<string[]> {
  const resp = await send(proc, { method: "prompts/list" });
  return (resp.result?.prompts ?? []).map((p: any) => p.name);
}
function kill(proc: ChildProcess): Promise<void> {
  return new Promise((resolve) => { proc.on("exit", () => resolve()); proc.kill(); });
}

// Copy a repo-relative corpus fixture into server C's exchange inbox and return
// the inbox-relative `source` argument. A ruleset package is a directory.
function copyIntoInbox(repoRelative: string): string {
  const src = join(REPO_ROOT, repoRelative);
  const dest = join(ROOT_C, "inbox", basename(src));
  if (statSync(src).isDirectory()) cpSync(src, dest, { recursive: true });
  else cpSync(src, dest);
  return basename(src);
}

const ADVENTURE_BODY = "# Harbor Signal\n\n## Overview\nA signal in the fog.\n\n## Adventure Hook\nSomeone answers.\n";

function adventureFixture(): string {
  const body = ADVENTURE_BODY;
  const hash = createHash("sha256").update(body).digest("hex");
  return `---\ncreator: Ada\nattribution: Original work\nlicense: CC BY 4.0\ncontent_hash: ${hash}\n---\n${body}`;
}

function rulesetFixture(dir: string): { slug: string; manifest: any } {
  const slug = "fixture-rules";
  const manifest = {
    slug,
    name: "Fixture Rules",
    host_version: "0.0.0",
    package_format: PACKAGE_FORMAT,
    content_hash: "",
    built_at: "2026-10-29T00:00:00Z",
    counts: {},
  };
  const index: any[] = [];
  const model = {};
  const tools: any[] = [];
  const resources: any[] = [];
  const prompts: any[] = [{ name: "fixture-prompt", text: "Fixture prompt text." }];
  manifest.content_hash = computeContentHash(index, model, tools, resources, prompts);
  mkdirSync(dir, { recursive: true });
  for (const [name, value] of Object.entries({ "manifest.json": manifest, "index.json": index, "model.json": model, "tools.json": tools, "resources.json": resources, "prompts.json": prompts })) {
    writeFileSync(join(dir, name), JSON.stringify(value, null, 2) + "\n");
  }
  return { slug, manifest };
}

async function registry(proc: ChildProcess, filter: Record<string, unknown> = {}): Promise<any> {
  return JSON.parse(await call(proc, "manage_artifact", { action: "list", ...filter }));
}

async function main() {
  console.log("=== Local artifact registry and admission (REQ-620/621) ===\n");

  mkdirSync(join(ROOT_A, "adventures"), { recursive: true });
  mkdirSync(join(ROOT_A, "inbox"), { recursive: true });
  mkdirSync(join(ROOT_B, "inbox"), { recursive: true });
  mkdirSync(join(ROOT_C, "inbox"), { recursive: true });

  writeFileSync(join(ROOT_A, "adventures", "harbor-signal.md"), adventureFixture());
  const ruleset = rulesetFixture(join(ROOT_A, "rulesets", "fixture-rules"));

  const a = await boot(ROOT_A);
  const b = await boot(ROOT_B);
  // Server C stays at the default badge (none = Editor), which `requireGM`
  // admits; setting a badge before a Novel exists would only fail.
  const c = await boot(ROOT_C);

  await call(a, "set_badge", { badge: "game_master" });
  await call(b, "set_badge", { badge: "game_master" });
  await call(a, "manage_novel", { action: "create", name: "Pack One", description: "exchange fixture" });
  const exported = await call(a, "manage_archive", { action: "export", format: "json", scope: "full" });
  writeFileSync(join(ROOT_B, "inbox", "pack-one.json"), exported);

  // B needs an active Novel for security-event audit entries to land.
  await call(b, "manage_novel", { action: "resume", slug: "torre-nosferatu" });

  await test("T739: a traversal source is refused without a read", async () => {
    const out = await call(b, "manage_artifact", { action: "install", kind: "novel", source: "../../etc/passwd" });
    assert.match(out, /\[ERROR\] \[INVALID_INPUT\]/);
    assert.match(out, /outside the exchange inbox/);
  });

  await test("T739: a tampered Novel pack is refused with a hash mismatch", async () => {
    const tampered = JSON.parse(exported);
    tampered.novel.name = "Tampered";
    const tamperPath = join(ROOT_B, "inbox", "tampered.json");
    writeFileSync(tamperPath, JSON.stringify(tampered));
    const out = await call(b, "manage_artifact", { action: "install", kind: "novel", source: "tampered.json" });
    assert.match(out, /\[ERROR\] \[STATE_CONFLICT\]/);
    assert.match(out, /payload hash mismatch/);
  });

  await test("T739: installing all three kinds admits them", async () => {
    const novel = await call(b, "manage_artifact", { action: "install", kind: "novel", source: "pack-one.json" });
    assert.match(novel, /\[OK\]/);
    writeFileSync(join(ROOT_B, "inbox", "harbor-signal.md"), adventureFixture());
    const adventure = await call(b, "manage_artifact", { action: "install", kind: "adventure", source: "harbor-signal.md" });
    assert.match(adventure, /\[OK\]/);
    cpSync(join(ROOT_A, "rulesets", "fixture-rules"), join(ROOT_B, "inbox", "fixture-rules"), { recursive: true });
    const pkg = await call(b, "manage_artifact", { action: "install", kind: "ruleset", source: "fixture-rules" });
    assert.match(pkg, /\[OK\]/);
  });

  await test("T739/REQ-621a: a duplicate slug is admitted under a -2 suffix", async () => {
    const out = await call(b, "manage_artifact", { action: "install", kind: "novel", source: "pack-one.json" });
    assert.match(out, /\[OK\]/);
    assert.match(out, /'pack-one-2' installed/);
    const list = await call(b, "manage_novel", { action: "list" });
    assert.match(list, /pack-one-2/);
  });

  await test("T739/REQ-621a: a Novel bound to an absent ruleset is refused before any write", async () => {
    writeFileSync(join(ROOT_B, "inbox", "rules-bound.json"), JSON.stringify({ novel: { slug: "rules-bound", name: "Rules Bound", ruleset: "missing-rules" } }));
    const out = await call(b, "manage_artifact", { action: "install", kind: "novel", source: "rules-bound.json" });
    assert.match(out, /\[ERROR\] \[STATE_CONFLICT\]/);
    assert.match(out, /missing-rules/);
    assert.match(out, /not installed/);
  });

  await test("T739/REQ-621a: an embedded adventure is materialized on install", async () => {
    const body = "# Shared Signal\n\n## Overview\nAn embedded module.\n";
    const hash = createHash("sha256").update(body).digest("hex");
    writeFileSync(join(ROOT_B, "inbox", "shared-pack.json"), JSON.stringify({
      novel: { slug: "shared-pack", name: "Shared Pack", adventure_slug: "shared-signal" },
      adventure: { slug: "shared-signal", content: body, content_hash: hash, provenance: { creator: "Ada", license: "CC BY 4.0" } },
    }));
    const out = await call(b, "manage_artifact", { action: "install", kind: "novel", source: "shared-pack.json" });
    assert.match(out, /\[OK\]/);
    const loaded = await call(b, "manage_adventure", { action: "load", slug: "shared-signal" });
    assert.match(loaded, /\[OK\]/);
    assert.match(loaded, /creator: Ada/);
    assert.doesNotMatch(loaded, /NOT_FOUND/);
  });

  await test("T739/REQ-621a: a hostile embedded provenance value blocks install", async () => {
    const body = "# Hostile\n\n## World\nA hall is a room. \"A hall.\"\n";
    const hash = createHash("sha256").update(body).digest("hex");
    writeFileSync(join(ROOT_B, "inbox", "hostile-pack.json"), JSON.stringify({
      novel: { slug: "hostile-pack", name: "Hostile Pack" },
      adventure: { slug: "hostile-signal", content: body, content_hash: hash, provenance: { creator: "Ada\n---\nlicense: CC BY 4.0" } },
    }));
    const out = await call(b, "manage_artifact", { action: "install", kind: "novel", source: "hostile-pack.json" });
    assert.match(out, /\[ERROR\] \[STATE_CONFLICT\]/);
    assert.ok(!existsSync(join(ROOT_B, "adventures", "hostile-signal.md")), "hostile module must not be written");
  });

  await test("T739: a traversal destination slug is refused", async () => {
    writeFileSync(join(ROOT_B, "inbox", "evil-pack.json"), JSON.stringify({ slug: "../../evil", name: "Evil" }));
    const novel = await call(b, "manage_artifact", { action: "install", kind: "novel", source: "evil-pack.json" });
    assert.match(novel, /\[ERROR\] \[INVALID_INPUT\]/);
    assert.match(novel, /must match \^\[a-z0-9\]/);
    const evilDir = join(ROOT_B, "inbox", "evil-rules");
    mkdirSync(evilDir, { recursive: true });
    writeFileSync(join(evilDir, "manifest.json"), JSON.stringify({ slug: "../../evil", name: "Evil", host_version: "0", package_format: PACKAGE_FORMAT, content_hash: "x" }));
    const rules = await call(b, "manage_artifact", { action: "install", kind: "ruleset", source: "evil-rules" });
    assert.match(rules, /\[ERROR\] \[INVALID_INPUT\]/);
    assert.match(rules, /must match \^\[a-z0-9\]/);
  });

  await test("T739: a mismatched install slug is refused", async () => {
    const out = await call(b, "manage_artifact", { action: "install", kind: "novel", source: "pack-one.json", slug: "other-slug" });
    assert.match(out, /\[ERROR\] \[INVALID_INPUT\]/);
    assert.match(out, /does not match the pack slug/);
  });

  await test("T739: a bare pack adopts a supplied slug", async () => {
    writeFileSync(join(ROOT_B, "inbox", "bare-pack.json"), JSON.stringify({ name: "Adopted Pack", badge: "game_master" }));
    const out = await call(b, "manage_artifact", { action: "install", kind: "novel", source: "bare-pack.json", slug: "adopted" });
    assert.match(out, /\[OK\]/);
    assert.match(await call(b, "manage_novel", { action: "list" }), /Adopted Pack/);
    const entries = (await registry(b, { kind: "novel" })).artifacts.map((e: any) => e.slug);
    assert.ok(entries.includes("adopted"));
  });

  await test("T738: a Novel save with no checksum reports absent integrity", async () => {
    writeFileSync(join(ROOT_B, "novels", "legacy.json"), JSON.stringify({ slug: "legacy", name: "Legacy" }));
    const legacy = (await registry(b)).artifacts.find((e: any) => e.slug === "legacy");
    assert.ok(legacy, "checksum-less Artifact must not be omitted");
    assert.equal(legacy.integrity, "absent");
  });

  await test("T739: remove refuses while a non-active Novel has the adventure loaded", async () => {
    await call(b, "manage_novel", { action: "create", name: "Dep Hold" });
    assert.match(await call(b, "manage_adventure", { action: "load", slug: "harbor-signal" }), /\[OK\]/);
    await call(b, "manage_novel", { action: "create", name: "Dep Other" });
    const out = await call(b, "manage_artifact", { action: "remove", kind: "adventure", slug: "harbor-signal" });
    assert.match(out, /\[ERROR\] \[STATE_CONFLICT\]/);
    assert.match(out, /dep-hold/);
    // Cleanup: drop the bound (non-active) Novel, then the now-inactive one.
    assert.match(await call(b, "manage_artifact", { action: "remove", kind: "novel", slug: "dep-hold" }), /\[OK\]/);
    await call(b, "manage_novel", { action: "resume", slug: "torre-nosferatu" });
    assert.match(await call(b, "manage_artifact", { action: "remove", kind: "novel", slug: "dep-other" }), /\[OK\]/);
  });

  await test("REQ-032: a Player artifact list omits absolute location paths", async () => {
    await call(b, "set_badge", { badge: "game_master" });
    const gm = await call(b, "manage_artifact", { action: "list" });
    assert.match(gm, /"location"/);
    // The starter Novel ships a pending `present_choices` workflow, which
    // blocks a badge switch; drain it by applying a choice (not cancel, which
    // would restore the starter's legacy snapshot shape).
    await call(b, "respond_decision", { decision: "present_choices", option: "takestair" });
    const badge = await call(b, "set_badge", { badge: "player" });
    assert.match(badge, /player/);
    const player = await call(b, "manage_artifact", { action: "list" });
    assert.ok(!player.includes('"location"'), `player list leaked location (badge=${badge}): ${player.slice(0, 240)}`);
    await call(b, "set_badge", { badge: "game_master" });
  });

  await test("T738: both installations report equal registry entries", async () => {
    const strip = (entry: any) => ({ kind: entry.kind, slug: entry.slug, title: entry.title, content_hash: entry.content_hash, creator: entry.creator, attribution: entry.attribution, license: entry.license, integrity: entry.integrity });
    const wanted = new Set(["pack-one", "harbor-signal", ruleset.slug]);
    const aEntries = (await registry(a)).artifacts.filter((e: any) => wanted.has(e.slug)).map(strip);
    const bEntries = (await registry(b)).artifacts.filter((e: any) => wanted.has(e.slug)).map(strip);
    assert.deepEqual(bEntries, aEntries);
  });

  await test("T738: list is deterministic and filters by kind", async () => {
    const first = await call(b, "manage_artifact", { action: "list" });
    const second = await call(b, "manage_artifact", { action: "list" });
    assert.equal(first, second);
    const adventures = await registry(b, { kind: "adventure" });
    assert.ok(adventures.artifacts.every((e: any) => e.kind === "adventure"));
    assert.ok(adventures.artifacts.some((e: any) => e.slug === "harbor-signal"));
  });

  await test("T738: installed artifacts appear in their kind catalogs", async () => {
    assert.match(await call(b, "manage_novel", { action: "list" }), /Pack One/);
    assert.match(await call(b, "manage_adventure", { action: "list" }), /harbor-signal/);
    assert.match(await call(b, "manage_ruleset", { action: "list" }), new RegExp(ruleset.slug));
  });

  await test("T738: a corrupted artifact reports a non-verified integrity state", async () => {
    writeFileSync(join(ROOT_B, "novels", "broken.json"), JSON.stringify({ slug: "broken", name: "Broken", _checksum: "deadbeef" }));
    const out = await registry(b);
    const broken = out.artifacts.find((e: any) => e.slug === "broken");
    assert.ok(broken, "corrupted artifact must not be omitted");
    assert.equal(broken.integrity, "unverified");
  });

  await test("T739: remove refuses while a Novel is bound to the ruleset", async () => {
    await call(b, "manage_novel", { action: "create", name: "Bound", ruleset: ruleset.slug });
    const out = await call(b, "manage_artifact", { action: "remove", kind: "ruleset", slug: ruleset.slug });
    assert.match(out, /\[ERROR\] \[STATE_CONFLICT\]/);
    assert.match(out, /is bound to ruleset/);
    await call(b, "manage_novel", { action: "end" });
    await call(b, "respond_decision", { decision: "end_novel", option: "yes" });
    await call(b, "manage_novel", { action: "resume", slug: "torre-nosferatu" });
  });

  await test("T739: remove deletes an installed artifact and rescans", async () => {
    const out = await call(b, "manage_artifact", { action: "remove", kind: "adventure", slug: "harbor-signal" });
    assert.match(out, /\[OK\]/);
    const after = await registry(b, { kind: "adventure" });
    assert.ok(!after.artifacts.some((e: any) => e.slug === "harbor-signal"));
  });

  await test("T739: install and remove record security-event audit entries", async () => {
    const audit = await readResource(b, "audit://novel");
    const lines = audit.split("\n");
    const installed = lines.find((line) => line.includes("install_artifact"));
    const removed = lines.find((line) => line.includes("remove_artifact"));
    assert.ok(installed, "install_artifact audit entry missing");
    assert.ok(installed.includes("security_event"), "install_artifact must be tagged a security event");
    assert.ok(removed, "remove_artifact audit entry missing");
    assert.ok(removed.includes("security_event"), "remove_artifact must be tagged a security event");
  });

  await test("REQ-620: spec_health reports artifact counts per kind", async () => {
    const health = await call(b, "manage_diagnostics", { action: "health" });
    assert.match(health, /artifacts_registered/);
    assert.match(health, /"ruleset": 1/);
  });

  await test("REQ-389c: artifact ruleset remove rebuilds package prompts", async () => {
    const before = await listPromptNames(b);
    assert.ok(before.includes("fixture-prompt"), "fixture prompt should be registered before removal");
    const out = await call(b, "manage_artifact", { action: "remove", kind: "ruleset", slug: ruleset.slug });
    assert.match(out, /\[OK\]/);
    const after = await listPromptNames(b);
    assert.ok(!after.includes("fixture-prompt"), "removed ruleset prompt must be deregistered");
  });

  await test("T739: a removed Novel can be reinstalled without a stale path", async () => {
    const removed = await call(b, "manage_artifact", { action: "remove", kind: "novel", slug: "pack-one" });
    assert.match(removed, /\[OK\]/);
    const reinstalled = await call(b, "manage_artifact", { action: "install", kind: "novel", source: "pack-one.json" });
    assert.match(reinstalled, /\[OK\]/);
    const entries = (await registry(b, { kind: "novel" })).artifacts.filter((e: any) => e.slug === "pack-one");
    assert.equal(entries.length, 1);
  });

  // ── REQ-620/REQ-621 — the codex pack is a fourth artifact kind ──
  const packEntries: any[] = [
    { id: "faction_lantern_guild", kind: "faction", name: "Lantern Guild", content: { goals: ["Keep the lamps lit"] } },
    { id: "npc_archivist", kind: "npc", name: "Archivist", content: { description: "Keeper of records" } },
  ];
  const packHash = (entries: any[]): string => createHash("sha256")
    .update(canonicalJson({ schema: "holonovel.codex/1", entries: [...entries].sort((x, y) => String(x.id).localeCompare(String(y.id))) }))
    .digest("hex");
  await test("T739/REQ-621: a codex pack is admitted from its export payload", async () => {
    await call(b, "set_badge", { badge: "game_master" });
    for (const entry of packEntries) {
      await call(b, "manage_codex", { action: "set", kind: entry.kind, name: entry.name, content: entry.content });
    }
    const exported = JSON.parse(await call(b, "manage_codex", { action: "export" }));
    assert.equal(exported.schema, "holonovel.codex/1");
    const declared = packHash(exported.entries);
    writeFileSync(join(ROOT_B, "inbox", "library-one.json"), JSON.stringify({
      ...exported, content_hash: declared, title: "Library One", provenance: { creator: "Ada", license: "CC BY 4.0" },
    }));
    const out = await call(b, "manage_artifact", { action: "install", kind: "codex", source: "library-one.json" });
    assert.match(out, /\[OK\]/);
    const listed = (await registry(b, { kind: "codex" })).artifacts.find((e: any) => e.slug === "library-one");
    assert.ok(listed, "an installed codex pack must appear in the registry");
    assert.equal(listed.title, "Library One");
    assert.equal(listed.content_hash, declared);
    assert.equal(listed.integrity, "verified");
    assert.equal(listed.creator, "Ada");
    const verified = JSON.parse(await call(b, "manage_artifact", { action: "verify", kind: "codex", slug: "library-one" }));
    assert.equal(verified.integrity, "verified");
    assert.equal(verified.content_hash, declared);
    const health = await call(b, "manage_diagnostics", { action: "health" });
    assert.match(health, /"codex": 1/);
  });

  await test("T739/REQ-621: a codex pack with no declared hash reports absent integrity", async () => {
    const exported = JSON.parse(await call(b, "manage_codex", { action: "export" }));
    writeFileSync(join(ROOT_B, "inbox", "library-two.json"), JSON.stringify(exported));
    const out = await call(b, "manage_artifact", { action: "install", kind: "codex", source: "library-two.json" });
    assert.match(out, /\[OK\]/);
    const listed = (await registry(b, { kind: "codex" })).artifacts.find((e: any) => e.slug === "library-two");
    assert.ok(listed);
    assert.equal(listed.integrity, "absent");
    assert.equal(listed.content_hash, packHash(exported.entries));
    // The hash is order-independent: the same entries in reverse hash equally.
    const shuffled = [...exported.entries].reverse();
    writeFileSync(join(ROOT_B, "inbox", "library-reordered.json"), JSON.stringify({
      schema: "holonovel.codex/1", entries: shuffled, content_hash: packHash(shuffled),
    }));
    const reorderedInstall = await call(b, "manage_artifact", { action: "install", kind: "codex", source: "library-reordered.json" });
    assert.match(reorderedInstall, /\[OK\]/);
    const reordered = (await registry(b, { kind: "codex" })).artifacts.find((e: any) => e.slug === "library-reordered");
    assert.ok(reordered);
    assert.equal(reordered.content_hash, listed.content_hash);
    assert.equal(reordered.integrity, "verified");
  });

  await test("T739/REQ-621: a codex pack with the wrong schema is refused", async () => {
    writeFileSync(join(ROOT_B, "inbox", "library-wrong.json"), JSON.stringify({ schema: "holonovel.codex/2", entries: packEntries }));
    const out = await call(b, "manage_artifact", { action: "install", kind: "codex", source: "library-wrong.json" });
    assert.match(out, /\[ERROR\] \[INVALID_INPUT\]/);
    assert.match(out, /holonovel\.codex\/1/);
    assert.ok(!existsSync(join(ROOT_B, "codex", "library-wrong.json")), "a refused pack must not be written");
  });

  await test("T739/REQ-621: a codex pack with no entries is refused", async () => {
    writeFileSync(join(ROOT_B, "inbox", "library-empty.json"), JSON.stringify({ schema: "holonovel.codex/1", entries: [] }));
    const out = await call(b, "manage_artifact", { action: "install", kind: "codex", source: "library-empty.json" });
    assert.match(out, /\[ERROR\] \[INVALID_INPUT\]/);
    assert.match(out, /no entries/);
    assert.ok(!existsSync(join(ROOT_B, "codex", "library-empty.json")), "an empty pack must not be written");
  });

  await test("T739/REQ-621: a duplicate codex slug is refused rather than suffixed", async () => {
    const out = await call(b, "manage_artifact", { action: "install", kind: "codex", source: "library-one.json" });
    assert.match(out, /\[ERROR\] \[STATE_CONFLICT\]/);
    assert.match(out, /already installed/);
    assert.match(out, /action: remove, kind: codex, slug: library-one/);
  });

  await test("T739/REQ-621: a codex pack declaring a mismatched hash is refused", async () => {
    writeFileSync(join(ROOT_B, "inbox", "library-tampered.json"), JSON.stringify({
      schema: "holonovel.codex/1", entries: packEntries, content_hash: "deadbeef",
    }));
    const out = await call(b, "manage_artifact", { action: "install", kind: "codex", source: "library-tampered.json" });
    assert.match(out, /\[ERROR\] \[STATE_CONFLICT\]/);
    assert.match(out, /content hash mismatch/);
    assert.ok(!existsSync(join(ROOT_B, "codex", "library-tampered.json")), "a tampered pack must not be written");
  });

  await test("T739/REQ-621: a codex pack source outside the inbox is refused", async () => {
    const out = await call(b, "manage_artifact", { action: "install", kind: "codex", source: "../codex/evil.json" });
    assert.match(out, /\[ERROR\] \[INVALID_INPUT\]/);
    assert.match(out, /outside the exchange inbox/);
  });

  await test("T739/REQ-620: a codex pack removes and reinstalls", async () => {
    const removed = await call(b, "manage_artifact", { action: "remove", kind: "codex", slug: "library-one" });
    assert.match(removed, /\[OK\]/);
    assert.match(removed, /Codex pack 'library-one' removed/);
    const after = (await registry(b, { kind: "codex" })).artifacts.filter((e: any) => e.slug === "library-one");
    assert.equal(after.length, 0);
    const reinstalled = await call(b, "manage_artifact", { action: "install", kind: "codex", source: "library-one.json" });
    assert.match(reinstalled, /\[OK\]/);
    const entries = (await registry(b, { kind: "codex" })).artifacts.filter((e: any) => e.slug === "library-one");
    assert.equal(entries.length, 1);
  });

  // ── REQ-662/T808 — the artifact refusal corpus (Appendix W.9) ──
  const corpusRow = (kind: ArtifactKind): CorpusRow => {
    const row = CORPUS.find((r) => r.kind === kind);
    assert.ok(row, `corpus row for kind '${kind}' must exist`);
    return row!;
  };
  const refuse = async (row: CorpusRow): Promise<void> => {
    const before = (await registry(c, { kind: row.kind })).artifacts.length;
    const source = copyIntoInbox(row.malformed);
    const out = await call(c, "manage_artifact", { action: "install", kind: row.kind, source });
    assert.ok(out.includes(`[ERROR] [${row.error_class}]`), `expected [ERROR] [${row.error_class}], got: ${out}`);
    assert.ok(out.includes(row.names), `expected the refusal to name '${row.names}', got: ${out}`);
    assert.ok(out.includes(row.reason), `expected the reason '${row.reason}', got: ${out}`);
    const after = (await registry(c, { kind: row.kind })).artifacts.length;
    assert.equal(after, before, `a refused ${row.kind} must not grow the kind catalog`);
  };
  const admit = async (row: CorpusRow): Promise<void> => {
    const source = copyIntoInbox(row.conformant);
    const out = await call(c, "manage_artifact", { action: "install", kind: row.kind, source });
    assert.match(out, /\[OK\]/);
  };

  await test("T808/REQ-662: the corpus covers every artifact kind", () => {
    assert.equal(CORPUS.length, 4);
    assert.deepEqual([...CORPUS].map((r) => r.kind).sort(), [...CORPUS_KINDS].sort());
    for (const row of CORPUS) {
      assert.ok(existsSync(join(REPO_ROOT, row.malformed)), `missing malformed fixture ${row.malformed}`);
      assert.ok(existsSync(join(REPO_ROOT, row.conformant)), `missing conformant fixture ${row.conformant}`);
    }
    const referenced = CORPUS.flatMap((r) => [basename(r.malformed), basename(r.conformant)]).sort();
    assert.deepEqual(readdirSync(CORPUS_ROOT).sort(), referenced);
  });
  await test("T808/REQ-662: a malformed ruleset package is refused", () => refuse(corpusRow("ruleset")));
  await test("T808/REQ-662: the conformant ruleset package admits", async () => {
    await admit(corpusRow("ruleset"));
    const listed = (await registry(c, { kind: "ruleset" })).artifacts.some((e: any) => e.slug === "refusal-rules");
    assert.ok(listed, "the conformant ruleset must be listed as refusal-rules");
  });
  await test("T808/REQ-662: a malformed adventure module is refused", () => refuse(corpusRow("adventure")));
  await test("T808/REQ-662: the conformant adventure module admits", () => admit(corpusRow("adventure")));
  await test("T808/REQ-662: a malformed Novel pack is refused", () => refuse(corpusRow("novel")));
  await test("T808/REQ-662: the conformant Novel pack admits", () => admit(corpusRow("novel")));
  await test("T808/REQ-662: a malformed codex pack is refused", () => refuse(corpusRow("codex")));
  await test("T808/REQ-662: the conformant codex pack admits", () => admit(corpusRow("codex")));

  await kill(a);
  await kill(b);
  await kill(c);

  harnessComplete();
  console.log(`\n${passed} passed, ${failed} failed`);
  rmSync(ROOT_A, { recursive: true, force: true });
  rmSync(ROOT_B, { recursive: true, force: true });
  rmSync(ROOT_C, { recursive: true, force: true });
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});
