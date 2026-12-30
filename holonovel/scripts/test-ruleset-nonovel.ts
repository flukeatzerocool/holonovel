#!/usr/bin/env node
// Ruleset no-Novel access harness (REQ-558). Exercises T651 [gate]: an installed
// package serves every Novel-independent derived tool — search, lookup, roll,
// table, info — with no active Novel and no eager-hydration env, and `spec_health`
// reports the installed packages. A `create` tool (REQ-042g) is Novel-dependent:
// with no active Novel it refuses with [STATE_CONFLICT] rather than serving a
// result. Also asserts info tools return [NOT_FOUND] (not their own description)
// when no model entry backs them, name/alias resolution, and declared defaultDice.
//
// Uses a self-contained synthetic package fixture, so the reference server's test
// surface carries no ruleset-specific content. With `--package <dir>`, replays
// that package instead (REQ-560 reuse by the package gates): lists its declared
// tools, calls each once with an argument derived from its model, and asserts no
// [NOT_FOUND].
//
// Exit codes: 0 = pass, 1 = one or more assertions failed.

import { spawn, ChildProcess } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, cpSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { computeContentHash } from "../src/rulesets.js";
import { searchIndex, searchIndexWithTotal, scoreSearchEntry, tokenizeSearchQuery } from "../src/core/ruleset-search.js";
import { PACKAGE_FORMAT } from "../src/generated/contract-fingerprints.js";
import { installHarnessGuard, harnessComplete } from "./lib/harness-guard.js";
installHarnessGuard();

const SERVER_SCRIPT = process.env.HOLONOVEL_SERVER ?? join(import.meta.dirname!, "..", "src", "index.ts");
const DATA_DIR = mkdtempSync(join(tmpdir(), "holonovel-ruleset-nonovel-"));
const DEFAULT_SLUG = "fixture558";

// REQ-560 — the package gates replay an emitted package through this harness.
const pkgFlag = process.argv.indexOf("--package");
const EXTERNAL_DIR = pkgFlag >= 0 ? process.argv[pkgFlag + 1] : null;
if (pkgFlag >= 0 && (!EXTERNAL_DIR || !existsSync(join(EXTERNAL_DIR, "manifest.json")))) {
  console.error(`--package requires a directory containing manifest.json (got: ${EXTERNAL_DIR ?? "<none>"})`);
  process.exit(2);
}
const SLUG = EXTERNAL_DIR
  ? JSON.parse(readFileSync(join(EXTERNAL_DIR, "manifest.json"), "utf-8")).slug
  : DEFAULT_SLUG;

let passed = 0;
let failed = 0;
async function test(name: string, fn: () => void | Promise<void>): Promise<void> {
  try { await fn(); passed++; console.log(`  PASS ${name}`); }
  catch (e: any) { failed++; console.error(`  FAIL ${name}: ${e.message}`); }
}
function assertContains(hay: string, needle: string, ctx = ""): void {
  if (!hay.toLowerCase().includes(needle.toLowerCase())) throw new Error(`${ctx} expected to contain "${needle}"`);
}
function assertNotContains(hay: string, needle: string, ctx = ""): void {
  if (hay.toLowerCase().includes(needle.toLowerCase())) throw new Error(`${ctx} expected NOT to contain "${needle}"`);
}

// ── Synthetic package fixture (REQ-389 six-file format) ───────────────
// `slug` lets one run install a second package (the legacy variant below). A
// package's tools are registered as `${slug}_${tool.name}`
// (src/index.ts:2462) and resolved by `startsWith(slug + "_")`
// (src/index.ts:2071-2073), so the install slugs must not be `_`-prefix
// related — and `isSafeSlug` (src/rulesets.ts:688) forbids `_` in a slug, so
// the constraint is structural. Keep the pair distinct anyway.
const LEGACY_SLUG = `${DEFAULT_SLUG}legacy`;
function installFixture(opts: { slug?: string; legacy?: boolean; legacySurface?: boolean } = {}): string {
  const slug = opts.slug ?? SLUG;
  // REQ-210d — three index entries carry the model's declared `badge_scope`.
  // `legacy` strips the field and marks the GM entry by `category` only, the
  // shape a package built before REQ-210d ships.
  const scoped = !opts.legacy;
  const index: any[] = [
    { id: "the-thing-2", anchor: "The Thing", source_file: "fixture.md", content: "A thing.", category: "concepts", confidence: "HIGH" },
    { id: "random-hit-location", anchor: "Random Hit Location", source_file: "fixture.md", content: "Roll d100.", category: "tables", confidence: "HIGH" },
    { id: "shared-lore", anchor: "Shared Lore", source_file: "fixture.md", content: "A shared thing about the thing.", category: "concepts", confidence: "HIGH", badge_scope: "shared" },
    { id: "gm-secret-thing", anchor: "GM Secret Thing", source_file: "fixture.md", content: "hidden gm thing", category: scoped ? "concepts" : "gm", confidence: "HIGH" },
    { id: "core_mechanic", anchor: "Fixture resolution", source_file: "fixture.md", content: "percentile die resolution", category: scoped ? "concepts" : "gm", confidence: "HIGH" },
  ];
  if (scoped) {
    index[3].badge_scope = "game_master";
    index[4].badge_scope = "game_master";
  }
  // REQ-674 — synthetic golden retrieval entries plus lexical distractors that
  // score highly under naive substring matching but lose to field-weighted BM25.
  for (let i = 1; i <= 8; i++) {
    index.push({ id: `decoy-s1-${i}`, anchor: "Saves", source_file: "fixture.md", content: "Saves reference filler entry.", category: "concepts", confidence: "HIGH" });
    index.push({ id: `decoy-e1-${i}`, anchor: "Exhaustion", source_file: "fixture.md", content: "Exhaustion reference filler entry.", category: "concepts", confidence: "HIGH" });
    index.push({ id: `decoy-d${i}death`, anchor: "Table Entry", source_file: "fixture.md", content: "Filler record for ranking.", category: "concepts", confidence: "HIGH" });
    index.push({ id: `decoy-w1-${i}`, anchor: "Reference Entry", source_file: "fixture.md", content: "When to roll dice for sample filler.", category: "concepts", confidence: "HIGH" });
  }
  index.push(
    { id: "psg-saves", anchor: "Saves", source_file: "fixture.md", content: "Roll a save to avoid harm; apply modifiers before comparing the result.", category: "rules", confidence: "HIGH" },
    { id: "psg-death-table", anchor: "Mortality Results", source_file: "fixture.md", content: "A death table result determines the lasting injury after a character falls to zero hits.", category: "tables", confidence: "HIGH" },
    { id: "psg-exhaustion", anchor: "Exhaustion", source_file: "fixture.md", content: "Exhaustion penalties accumulate after forced marches.", category: "rules", confidence: "HIGH" },
    { id: "wom-when-to-roll", anchor: "When to Roll", source_file: "fixture.md", content: "Roll dice when the outcome is uncertain and the stakes matter.", category: "rules", confidence: "HIGH" },
    { id: "gm-exhaustion", anchor: "GM Exhaustion", source_file: "fixture.md", content: "Secret exhaustion penalties.", category: scoped ? "concepts" : "gm", confidence: "HIGH", ...(scoped ? { badge_scope: "game_master" } : {}) },
  );
  const model = {
    concepts: {},
    things: { "the-thing-2": { name: "Big Thing", aliases: ["Huge Thing"], content: "A big thing.", source_file: "fixture.md" }, "gm-secret-thing": { name: "GM Secret Thing", aliases: ["Forbidden Alias"], content: "hidden gm thing", badge_scope: "game_master", source_file: "fixture.md" } },
    info: { core_mechanic: { name: "Fixture resolution", content: "Roll a percentile die and compare to the skill.", source_file: "fixture.md", anchor: "Fixture resolution", badge_scope: "game_master" } },
    generation_tables: { "gen-hitloc": { name: "Random Hit Location", aliases: ["random hit location", "hit location"], headers: ["d100", "Location"], rows: [["01-50", "Head"], ["51-00", "Body"]], type: "generation" } },
    tables: {},
    resolution: {},
    roles: {},
    // REQ-042g — a declared creation surface proves the kind is Novel-dependent:
    // with no active Novel it refuses with [STATE_CONFLICT], not [NOT_FOUND].
    creation: {
      create_hero: {
        entity: "Hero",
        id_prefix: "hero",
        steps: [{ id: "boon", question: "Choose one boon.", options: [{ value: "ace-pilot", label: "Ace Pilot" }] }],
        stats: { Peril: "0/8" },
      },
    },
  };
  const tools: any[] = [
    { name: "search_rules", title: "Search Rules", description: "Search the fixture. Use when: term unknown. Do NOT use when: type known — use lookup_thing.", kind: "search", group: "lookup", phases: ["none", "setup", "scene", "combat", "downtime", "closed"], mutation_class: "read", inputSchema: { type: "object", properties: { query: { type: "string", description: "Term." } }, required: ["query"] } },
    { name: "lookup_thing", title: "Look Up Thing", description: "Look up a thing by name. Use when: resolving a thing. Do NOT use when: unknown — use search_rules.", kind: "lookup", collection: "things", group: "lookup", phases: ["none", "setup", "scene", "combat", "downtime", "closed"], mutation_class: "read", inputSchema: { type: "object", properties: { key: { type: "string", description: "Thing name." } }, required: ["key"] } },
    { name: "roll_check", title: "Roll Check", description: "Roll a fixture check. Use when: attempting a check. Do NOT use when: rolling damage — use roll_dice.", kind: "roll", defaultDice: "1d100", group: "resolve", phases: ["none", "setup", "scene", "combat", "downtime", "closed"], mutation_class: "read", inputSchema: { type: "object", properties: { modifier: { type: "number", description: "Skill percentage." }, dice: { type: "string", description: "Optional dice notation; defaults to 1d100." } }, required: ["modifier"] } },
    { name: "roll_on_table", title: "Roll on Table", description: "Roll on a fixture table. Use when: resolving a table. Do NOT use when: looking up a thing — use lookup_thing.", kind: "table", collection: "tables", group: "lookup", phases: ["none", "setup", "scene", "combat", "downtime", "closed"], mutation_class: "read", inputSchema: { type: "object", properties: { table: { type: "string", description: "Table name." } }, required: ["table"] } },
    { name: "core_mechanic", title: "Core Mechanic", description: "Return the fixture core mechanic. Use when: asked how a check resolves. Do NOT use when: rolling — use roll_check.", kind: "info", group: "lookup", phases: ["none", "setup", "scene", "combat", "downtime", "closed"], mutation_class: "read", inputSchema: { type: "object", properties: {} } },
    { name: "orphan_info", title: "Orphan Info", description: "An info tool with no backing model entry. Use when: testing. Do NOT use when: real use — use core_mechanic.", kind: "info", group: "lookup", phases: ["none", "setup", "scene", "combat", "downtime", "closed"], mutation_class: "read", inputSchema: { type: "object", properties: {} } },
    { name: "create_hero", title: "Create Hero", description: "Create a Hero through a declared workflow. Use when: starting a hero. Do NOT use when: looking a thing up — use lookup_thing.", kind: "create", group: "author", phases: ["none", "setup", "scene", "closed"], mutation_class: "write", inputSchema: { type: "object", properties: { name: { type: "string", description: "Hero name." } }, required: ["name"] } },
  ];
  if (opts.legacySurface) for (const tool of tools) delete tool.mutation_class;
  const resources: any[] = [];
  const prompts: any[] = [];
  const manifest = {
    slug,
    name: opts.legacy ? "No-Novel Legacy Fixture (REQ-210d)" : "No-Novel Fixture (REQ-558)",
    host_version: "0.0.0",
    package_format: PACKAGE_FORMAT,
    content_hash: computeContentHash(index, model, tools, resources, prompts),
    built_at: new Date().toISOString(),
    counts: {},
  };
  const dir = join(DATA_DIR, "rulesets", slug);
  mkdirSync(dir, { recursive: true });
  for (const [name, obj] of Object.entries({ "manifest.json": manifest, "index.json": index, "model.json": model, "tools.json": tools, "resources.json": resources, "prompts.json": prompts })) {
    writeFileSync(join(dir, name), JSON.stringify(obj, null, 2) + "\n");
  }
  return slug;
}

function installWeakFixture(slug: string): void {
  const index: any[] = [];
  const model: Record<string, any> = {};
  const tools = [
    { name: "weak_tool", title: "Weak Tool", description: "weak_tool", kind: "lookup", group: "lookup", phases: ["none", "setup", "scene", "combat", "downtime", "closed"], mutation_class: "read", inputSchema: { type: "object", properties: { key: { type: "string" } } } },
  ];
  const resources: any[] = [];
  const prompts: any[] = [];
  const manifest = {
    slug,
    name: "Weak Ruleset Fixture (REQ-552)",
    host_version: "0.0.0",
    package_format: PACKAGE_FORMAT,
    content_hash: computeContentHash(index, model, tools, resources, prompts),
    built_at: new Date().toISOString(),
    counts: {},
  };
  const dir = join(DATA_DIR, "rulesets", slug);
  mkdirSync(dir, { recursive: true });
  for (const [name, obj] of Object.entries({ "manifest.json": manifest, "index.json": index, "model.json": model, "tools.json": tools, "resources.json": resources, "prompts.json": prompts })) {
    writeFileSync(join(dir, name), JSON.stringify(obj, null, 2) + "\n");
  }
}

function installOverTenFixture(slug: string): void {
  const index: any[] = [];
  const model: Record<string, any> = {};
  const tools = Array.from({ length: 11 }, (_, i) => ({
    name: `over_${i}`, title: `Over Tool ${i}`,
    description: `Look up over entry ${i}. Use when: testing group balance ${i}. Do NOT use when: another entry is needed — use over_0.`,
    kind: "lookup", group: "lookup", phases: ["none", "setup", "scene", "combat", "downtime", "closed"], mutation_class: "read",
    inputSchema: { type: "object", properties: { key: { type: "string", description: "Entry key." } } },
  }));
  const resources: any[] = [];
  const prompts: any[] = [];
  const manifest = {
    slug,
    name: "Over-ten Ruleset Fixture (REQ-673)",
    host_version: "0.0.0",
    package_format: PACKAGE_FORMAT,
    content_hash: computeContentHash(index, model, tools, resources, prompts),
    built_at: new Date().toISOString(),
    counts: {},
  };
  const dir = join(DATA_DIR, "rulesets", slug);
  mkdirSync(dir, { recursive: true });
  for (const [name, obj] of Object.entries({ "manifest.json": manifest, "index.json": index, "model.json": model, "tools.json": tools, "resources.json": resources, "prompts.json": prompts })) {
    writeFileSync(join(dir, name), JSON.stringify(obj, null, 2) + "\n");
  }
}

function installMalformedFixture(slug: string): void {
  const index: any[] = [];
  const model: Record<string, any> = {};
  const resources: any[] = [];
  const prompts: any[] = [];
  const manifest = {
    slug,
    name: "Malformed Ruleset Fixture (REQ-552)",
    host_version: "0.0.0",
    package_format: PACKAGE_FORMAT,
    content_hash: computeContentHash(index, model, [], resources, prompts),
    built_at: new Date().toISOString(),
    counts: {},
  };
  const dir = join(DATA_DIR, "rulesets", slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  writeFileSync(join(dir, "index.json"), JSON.stringify(index, null, 2) + "\n");
  writeFileSync(join(dir, "model.json"), JSON.stringify(model, null, 2) + "\n");
  writeFileSync(join(dir, "tools.json"), "{ not valid json");
  writeFileSync(join(dir, "resources.json"), JSON.stringify(resources, null, 2) + "\n");
  writeFileSync(join(dir, "prompts.json"), JSON.stringify(prompts, null, 2) + "\n");
}

// T360/REQ-315b — single-package fixture declaring complete heading coverage.
function installCoverageFixture(dataDir: string): string {
  const slug = "coverage360";
  const index = [
    { id: "cov-ability-scores", anchor: "ability-scores", source_file: "source.md", content: "Generate ability scores for a character.", category: "rules", confidence: "HIGH" },
    { id: "cov-combat", anchor: "combat", source_file: "source.md", content: "Combat overview.", category: "rules", confidence: "HIGH" },
    { id: "cov-attack-roll", anchor: "attack-roll", source_file: "source.md", content: "Roll a d20 and add modifiers.", category: "rules", confidence: "HIGH" },
  ];
  const model = {};
  const tools = [
    { name: "search_rules", title: "Search Rules", description: "Search the coverage fixture. Use when: term unknown. Do NOT use when: looking up a specific entry.", kind: "search", group: "lookup", phases: ["none", "setup", "scene", "combat", "downtime", "closed"], mutation_class: "read", inputSchema: { type: "object", properties: { query: { type: "string", description: "Search query." } }, required: ["query"] } },
  ];
  const resources: any[] = [];
  const prompts: any[] = [];
  const manifest = {
    slug,
    name: "Coverage Fixture (REQ-315b)",
    host_version: "0.0.0",
    package_format: PACKAGE_FORMAT,
    content_hash: computeContentHash(index, model, tools, resources, prompts),
    built_at: "2026-01-01T00:00:00.000Z",
    counts: {},
    search_index_coverage: {
      declared: true,
      source_headings: 3,
      indexed: 3,
      waived: [],
      coverage_pct: 100,
      headings: [
        { heading: "Ability Scores", anchor: "ability-scores" },
        { heading: "Combat", anchor: "combat" },
        { heading: "Attack Roll", anchor: "attack-roll" },
      ],
    },
  };
  const dir = join(dataDir, "rulesets", slug);
  mkdirSync(dir, { recursive: true });
  for (const [name, obj] of Object.entries({ "manifest.json": manifest, "index.json": index, "model.json": model, "tools.json": tools, "resources.json": resources, "prompts.json": prompts })) {
    writeFileSync(join(dir, name), JSON.stringify(obj, null, 2) + "\n");
  }
  return slug;
}

// T360/REQ-061/REQ-280 — single-package fixture for source-anchor citations.
function installAnchorFixture(dataDir: string): string {
  const slug = "anchor360";
  const index = [
    { id: "anchor-goblin", anchor: "goblin", heading_path: "Monsters > Goblin", line_range: "12-14", source_file: "anchor.md", content: "Goblin AC 15.", category: "concepts", confidence: "HIGH" },
    { id: "anchor-attack", anchor: "Combat > Attack Roll", heading_path: "Combat > Attack Roll", line_range: "20-24", source_file: "anchor.md", content: "Roll d20 for the attack.", category: "rules", confidence: "HIGH" },
  ];
  const model = {
    things: {
      goblin: { name: "Goblin", content: "Goblin AC 15.", source_anchor: "Monsters > Goblin" },
      attack_roll: { name: "Attack Roll", content: "Roll d20 for the attack.", source_anchor: "combat-attack-roll" },
    },
    info: {},
    tables: {},
    generation_tables: {},
    concepts: {},
    resolution: {},
    roles: {},
    creation: {},
  };
  const tools = [
    { name: "search_rules", title: "Search Rules", description: "Search the anchor fixture. Use when: term unknown. Do NOT use when: looking up a specific entry.", kind: "search", group: "lookup", phases: ["none", "setup", "scene", "combat", "downtime", "closed"], mutation_class: "read", inputSchema: { type: "object", properties: { query: { type: "string", description: "Search query." } }, required: ["query"] } },
    { name: "lookup_thing", title: "Look Up Thing", description: "Look up a thing by name. Use when: resolving a thing. Do NOT use when: searching broadly — use search_rules.", kind: "lookup", collection: "things", group: "lookup", phases: ["none", "setup", "scene", "combat", "downtime", "closed"], mutation_class: "read", inputSchema: { type: "object", properties: { key: { type: "string", description: "Thing name." } }, required: ["key"] } },
  ];
  const resources: any[] = [];
  const prompts: any[] = [];
  const manifest = {
    slug,
    name: "Anchor Fixture (REQ-061/REQ-280)",
    host_version: "0.0.0",
    package_format: PACKAGE_FORMAT,
    content_hash: computeContentHash(index, model, tools, resources, prompts),
    built_at: "2026-01-01T00:00:00.000Z",
    counts: {},
  };
  const dir = join(dataDir, "rulesets", slug);
  mkdirSync(dir, { recursive: true });
  for (const [name, obj] of Object.entries({ "manifest.json": manifest, "index.json": index, "model.json": model, "tools.json": tools, "resources.json": resources, "prompts.json": prompts })) {
    writeFileSync(join(dir, name), JSON.stringify(obj, null, 2) + "\n");
  }
  return slug;
}

// REQ-560 — replay an emitted package supplied with `--package`.
function installExternal(dir: string): { tools: any[]; index: any[]; model: any } {
  const target = join(DATA_DIR, "rulesets", SLUG);
  mkdirSync(target, { recursive: true });
  for (const file of ["manifest.json", "index.json", "model.json", "tools.json", "resources.json", "prompts.json"]) {
    if (existsSync(join(dir, file))) cpSync(join(dir, file), join(target, file));
  }
  return {
    tools: JSON.parse(readFileSync(join(dir, "tools.json"), "utf-8")),
    index: JSON.parse(readFileSync(join(dir, "index.json"), "utf-8")),
    model: JSON.parse(readFileSync(join(dir, "model.json"), "utf-8")),
  };
}

// T653/REQ-559a — a roll tool exposing an optional dice/notation parameter must
// declare defaultDice, so an omitted parameter still rolls the intended die.
// Every replay failure names a next-step fix for the tool's kind.
function optionalDiceDefect(tool: any): string | null {
  if (tool?.kind !== "roll") return null;
  const props = tool?.inputSchema?.properties ?? {};
  const required: string[] = Array.isArray(tool?.inputSchema?.required) ? tool.inputSchema.required : [];
  const optionalDice = ["dice", "notation"].some((key) => key in props && !required.includes(key));
  if (optionalDice && (tool.defaultDice === undefined || tool.defaultDice === null || String(tool.defaultDice).trim() === "")) {
    return `roll tool '${tool.name}' exposes an optional dice parameter but declares no defaultDice — fix: add a valid defaultDice (for example "1d20") to the tool declaration so omitted dice still rolls`;
  }
  return null;
}

function replayFix(tool: any): string {
  switch (tool?.kind) {
    case "lookup":
      return `fix: add the key to model.${tool.collection ?? "concepts"} or an alias on the entry`;
    case "table":
      return "fix: add the table to model.tables or model.generation_tables with a human name";
    case "search":
      return "fix: add index entries so search resolves the query";
    case "roll":
      return "fix: declare defaultDice and a valid input schema for the roll tool";
    case "info":
      return "fix: add a backing model.info entry for the tool";
    case "create":
      return "fix: declare model.creation[tool] with a valid entity and step workflow";
    default:
      return "fix: check the tool's backing model entry and inputSchema";
  }
}

// A canonical argument per tool kind, derived from the package's own parts.
function replayArgs(tool: any, index: any[], model: any): Record<string, unknown> {
  const firstKey = (obj: any): string | undefined => (obj && typeof obj === "object" ? Object.keys(obj)[0] : undefined);
  const required: string[] = Array.isArray(tool?.inputSchema?.required) ? tool.inputSchema.required : [];
  const valueFor = (prop: string): unknown => {
    const schema = tool?.inputSchema?.properties?.[prop] ?? {};
    if (schema.type === "number" || schema.type === "integer") return 50;
    if (schema.type === "boolean") return false;
    return firstKey(model?.[tool?.collection])
      ?? firstKey(model?.generation_tables)
      ?? firstKey(model?.tables)
      ?? index?.[0]?.id
      ?? index?.[0]?.anchor
      ?? "test";
  };
  const args: Record<string, unknown> = {};
  if (tool?.kind === "search") {
    args[required[0] ?? "query"] = index?.[0]?.anchor ?? "test";
  } else if (tool?.kind === "table") {
    args[required[0] ?? "table"] = firstKey(model?.generation_tables) ?? firstKey(model?.tables) ?? "test";
  } else if (tool?.kind === "roll" || tool?.kind === "info") {
    for (const prop of required) args[prop] = valueFor(prop);
  } else {
    for (const prop of required) args[prop] = valueFor(prop);
  }
  return args;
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
      } catch { /* non-JSON */ }
    }
  });
}
function bootEnv(dataDir = DATA_DIR): NodeJS.ProcessEnv {
  const env = { ...process.env, TTRPG_DATA_DIR: dataDir };
  // REQ-558 — no Novel, no eager-hydration env: tools must serve on demand.
  delete env.TTRPG_NOVEL;
  delete env.TTRPG_RULESETS;
  delete env.TTRPG_RULESET_DIRS;
  return env;
}
async function boot(dataDir = DATA_DIR): Promise<ChildProcess> {
  const proc = spawn("npx", ["tsx", SERVER_SCRIPT], { env: bootEnv(dataDir), stdio: ["pipe", "pipe", "pipe"] });
  attach(proc);
  await send(proc, { method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "ruleset-nonovel", version: "1.0.0" } } });
  proc.stdin!.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
  await sleep(250);
  return proc;
}
async function call(proc: ChildProcess, name: string, args: Record<string, unknown> = {}): Promise<string> {
  const resp = await send(proc, { method: "tools/call", params: { name, arguments: args } });
  if (resp.error) throw new Error(`${name}: ${resp.error.message ?? JSON.stringify(resp.error)}`);
  const content = resp.result?.content ?? [];
  return content.map((c: any) => c?.text ?? "").join("\n");
}
function kill(proc: ChildProcess): Promise<void> {
  return new Promise((resolve) => { proc.on("exit", () => resolve()); proc.kill(); });
}
function sleep(ms: number) { return new Promise((r) => setTimeout(r, ms)); }

async function main() {
  if (EXTERNAL_DIR) {
    console.log(`=== Ruleset replay for an emitted package (REQ-559a/REQ-560) — ${SLUG} ===\n`);
    const parts = installExternal(EXTERNAL_DIR);
    await test(`T653/REQ-560+REQ-559a: roll tools with an optional dice parameter declare defaultDice (${SLUG})`, () => {
      const defects = parts.tools.map(optionalDiceDefect).filter((d): d is string => d !== null);
      if (defects.length > 0) throw new Error(defects.join("; "));
      console.log(`  optional-dice check: ${parts.tools.filter((t: any) => t.kind === "roll").length} roll tool(s)`);
    });
    await test(`T653/REQ-560: every declared tool replays without [NOT_FOUND] (${SLUG})`, async () => {
      const p = await boot();
      const listed = await send(p, { method: "tools/list", params: { _meta: { scope: "all" } } });
      const names = ((listed.result?.tools ?? []) as any[]).map((t) => t.name);
      let called = 0;
      for (const tool of parts.tools) {
        const name = `${SLUG}_${tool.name}`;
        assertContains(names.join(","), name, `tool ${name} not registered — fix: declare the tool in tools.json and re-emit the package`);
        const out = await call(p, name, replayArgs(tool, parts.index, parts.model));
        if (tool.kind === "create") {
          // REQ-042g — creation is Novel-dependent: with no active Novel it
          // refuses with [STATE_CONFLICT], not [NOT_FOUND] and not a silent pass.
          assertContains(out, "[ERROR] [STATE_CONFLICT]", `replay ${name} refused without a Novel — ${replayFix(tool)}`);
        } else {
          assertNotContains(out, "[ERROR] [NOT_FOUND]", `replay ${name} answered — ${replayFix(tool)}`);
          assertNotContains(out, "[ERROR]", `replay ${name} did not error — ${replayFix(tool)}`);
        }
        called++;
      }
      console.log(`  replay: ${called} declared tool(s)`);
      await kill(p);
    });
    console.log(`\n${passed} passed, ${failed} failed`);
    rmSync(DATA_DIR, { recursive: true, force: true });
    if (failed === 0) harnessComplete();
    process.exit(failed > 0 ? 1 : 0);
  }

  console.log("=== Ruleset no-Novel access (REQ-558 / T651) ===\n");
  installFixture();
  // REQ-210d — the legacy variant ships no `badge_scope` on its index entries.
  installFixture({ slug: LEGACY_SLUG, legacy: true });

  await test("T829/REQ-674: pure search API tokenizes, scores, ranks, and totals deterministically", () => {
    const entries = JSON.parse(readFileSync(join(DATA_DIR, "rulesets", SLUG, "index.json"), "utf-8"));
    if (tokenizeSearchQuery("Death's Table!").join(" ") !== "death table") throw new Error("possessive/punctuation tokenization wrong");
    if (tokenizeSearchQuery("the when to of roll dice").join(" ") !== "roll dice") throw new Error("stopword filtering wrong");
    const death = entries.find((entry: any) => entry.id === "psg-death-table");
    if (!(scoreSearchEntry(death, tokenizeSearchQuery("Death Table")) > 0)) throw new Error("scoreSearchEntry returned no score for a match");
    const one = searchIndexWithTotal(entries, "Saves", 1);
    if (one.hits.length !== 1 || one.total <= 1) throw new Error(`one-pass total wrong: ${JSON.stringify({ hits: one.hits.length, total: one.total })}`);
    const a = searchIndex(entries, "When to roll dice", 8).map((entry: any) => entry.id);
    const b = searchIndex(entries, "When to roll dice", 8).map((entry: any) => entry.id);
    if (a.join(",") !== b.join(",") || a[0] !== "wom-when-to-roll") throw new Error(`ranking not deterministic or relevant miss: ${a.join(",")}`);
    const ties = [
      { id: "b", anchor: "Same", category: "x", content: "alpha" },
      { id: "a", anchor: "Same", category: "x", content: "alpha" },
    ];
    if (searchIndex(ties, "alpha", 2).map((entry) => entry.id).join(",") !== "a,b") throw new Error("tie-break by id then anchor failed");
  });

  await test("T4/REQ-012: search returns the expected section in the top 3 for exact, prefix, and substring queries", async () => {
    const entries = JSON.parse(readFileSync(join(DATA_DIR, "rulesets", SLUG, "index.json"), "utf-8"));
    const queries: Array<[string, string]> = [
      ["accumulate", "exact"],
      ["accum", "prefix"],
      ["cumul", "substring"],
    ];
    for (const [query, label] of queries) {
      const ids = searchIndex(entries, query, 3).map((entry: any) => String(entry.id ?? ""));
      if (!ids.includes("psg-exhaustion")) {
        throw new Error(`pure search ${label} '${query}' missed psg-exhaustion in top 3: ${ids.join(",")}`);
      }
    }
    const p = await boot();
    try {
      const top3Has = (out: string): boolean =>
        out.split("\n").slice(0, 3).some((line) => line.includes('"id":"psg-exhaustion"'));
      for (const [query, label] of queries) {
        const pkgOut = await call(p, `${SLUG}_search_rules`, { query });
        if (!top3Has(pkgOut)) {
          throw new Error(`package search_rules ${label} '${query}' missed psg-exhaustion in top 3: ${pkgOut.slice(0, 300)}`);
        }
        const hostOut = await call(p, "manage_ruleset", { action: "search", slug: SLUG, query, max_results: 3 });
        if (!top3Has(hostOut)) {
          throw new Error(`manage_ruleset search ${label} '${query}' missed psg-exhaustion in top 3: ${hostOut.slice(0, 300)}`);
        }
      }
    } finally {
      await kill(p);
    }
  });

  await test("T651/REQ-558: tools serve with no active Novel", async () => {
    const p = await boot();
    const out = await call(p, `${SLUG}_lookup_thing`, { key: "the-thing-2" });
    assertContains(out, "big thing", "lookup by exact key");
    assertNotContains(out, "not activated", "no hydration gate");
    await kill(p);
  });

  await test("T651/REQ-558a: info returns model content, not its description", async () => {
    const p = await boot();
    const out = await call(p, `${SLUG}_core_mechanic`, {});
    assertContains(out, "percentile die", "resolution text");
    assertNotContains(out, "Return the fixture core mechanic", "must not echo tool description");
    await kill(p);
  });

  await test("T651/REQ-558a: info with no backing entry returns [NOT_FOUND]", async () => {
    const p = await boot();
    const out = await call(p, `${SLUG}_orphan_info`, {});
    assertContains(out, "NOT_FOUND", "honest not-found");
    assertNotContains(out, "An info tool with no backing model entry", "must not echo tool description");
    await kill(p);
  });

  await test("T651/REQ-558b: lookups resolve by name and alias", async () => {
    const p = await boot();
    const byName = await call(p, `${SLUG}_lookup_thing`, { key: "Big Thing" });
    assertContains(byName, "A big thing", "resolved by canonical name");
    const byAlias = await call(p, `${SLUG}_lookup_thing`, { key: "Huge Thing" });
    assertContains(byAlias, "A big thing", "resolved by alias");
    await kill(p);
  });

  await test("T651/REQ-558c: declared defaultDice is honored", async () => {
    const p = await boot();
    const out = await call(p, `${SLUG}_roll_check`, { modifier: 55 });
    assertContains(out, "1d100", "declared percentile die");
    assertNotContains(out, "1d20", "must not fall back to the host default");
    await kill(p);
  });

  await test("T651/REQ-558b: table rolls resolve by name", async () => {
    const p = await boot();
    const out = await call(p, `${SLUG}_roll_on_table`, { table: "random hit location" });
    assertNotContains(out, "[ERROR] [NOT_FOUND]", "table resolved by name");
    await kill(p);
  });

  await test("T651/REQ-558: manage_ruleset search by slug works with no Novel", async () => {
    const p = await boot();
    const out = await call(p, "manage_ruleset", { action: "search", slug: SLUG, query: "thing" });
    assertContains(out, "thing", "slug-scoped search returns entries");
    await kill(p);
  });

  await test("T179/REQ-002c1: GM-only entries stay hidden from the Player lookup surface", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create", name: "t179", ruleset: SLUG });
    await call(p, "set_badge", { badge: "player" });
    // Enumeration and hint: the GM-only name and alias are absent.
    const missing = await call(p, `${SLUG}_lookup_thing`, { key: "missing-thing" });
    assertContains(missing, "[ERROR] [NOT_FOUND]", "player unknown key refuses");
    assertContains(missing, "Big Thing", "player enumeration keeps shared names");
    assertNotContains(missing, "GM Secret Thing", "player enumeration omits the GM-only name");
    const hint = await call(p, `${SLUG}_lookup_thing`, { key: "GM Secret Thin" });
    assertNotContains(hint, "Did you mean 'GM Secret Thing'", "player hint omits the GM-only name");
    assertNotContains(hint, "Forbidden Alias", "player hint omits the GM-only alias");
    // Resolution: exact key and alias are treated as absent.
    const exact = await call(p, `${SLUG}_lookup_thing`, { key: "gm-secret-thing" });
    assertContains(exact, "[ERROR] [NOT_FOUND]", "player exact key is absent");
    assertNotContains(exact, "hidden gm thing", "player exact key discloses no content");
    const byAlias = await call(p, `${SLUG}_lookup_thing`, { key: "Forbidden Alias" });
    assertContains(byAlias, "[ERROR] [NOT_FOUND]", "player alias is absent");
    assertNotContains(byAlias, "hidden gm thing", "player alias discloses no content");
    // Info-kind entry: absent for Player, present for GM.
    const playerInfo = await call(p, `${SLUG}_core_mechanic`, {});
    assertContains(playerInfo, "[ERROR] [NOT_FOUND]", "player info entry is absent");
    await call(p, "set_badge", { badge: "game_master" });
    const gmExact = await call(p, `${SLUG}_lookup_thing`, { key: "gm-secret-thing" });
    assertContains(gmExact, "hidden gm thing", "GM sees the GM-only entry");
    const gmMissing = await call(p, `${SLUG}_lookup_thing`, { key: "missing-thing" });
    assertContains(gmMissing, "GM Secret Thing", "GM enumeration lists the GM-only name");
    const gmInfo = await call(p, `${SLUG}_core_mechanic`, {});
    assertContains(gmInfo, "percentile die", "GM sees the info entry");
    await kill(p);
  });

  await test("T784/REQ-210d: index-backed search and the entry resource honor badge scope", async () => {
    const p = await boot();
    const readResource = async (uri: string): Promise<string> => {
      const resp = await send(p, { method: "resources/read", params: { uri } });
      return (resp.result?.contents ?? []).map((c: any) => c?.text ?? "").join("\n");
    };
    await call(p, "manage_novel", { action: "create", name: "t784", ruleset: SLUG });

    // 1 — hits and the reported total are both filtered; `max_results` is a
    // host-search parameter, so the total assertion drives `manage_ruleset`.
    await call(p, "set_badge", { badge: "player" });
    const playerHits = await call(p, `${SLUG}_search_rules`, { query: "thing" });
    assertNotContains(playerHits, "gm-secret-thing", "player search omits the GM-only hit");
    const playerTotal = await call(p, "manage_ruleset", { action: "search", query: "thing", max_results: 1 });
    assertContains(playerTotal, "[1 of 2 results]", "player total counts visible matches only");
    // 2 — a query matching only GM entries is indistinguishable from no match.
    const onlyGm = await call(p, `${SLUG}_search_rules`, { query: "hidden gm" });
    assertContains(onlyGm, "[ERROR] [NOT_FOUND]", "player query matching only GM entries is absent");
    assertNotContains(onlyGm, "hidden gm thing", "no content disclosure");
    // 3 — the blank/whitespace query path takes the same filter.
    const blank = await call(p, `${SLUG}_search_rules`, { query: "" });
    assertNotContains(blank, "hidden gm thing", "blank query discloses no GM content");
    const spaced = await call(p, "manage_ruleset", { action: "search", query: " " });
    assertNotContains(spaced, "hidden gm thing", "whitespace query discloses no GM content");
    // 4 — Observer behaves as Player.
    await call(p, "set_badge", { badge: "observer" });
    const observer = await call(p, `${SLUG}_search_rules`, { query: "thing" });
    assertNotContains(observer, "gm-secret-thing", "observer search omits the GM-only hit");
    const observerTotal = await call(p, "manage_ruleset", { action: "search", query: "thing", max_results: 1 });
    assertContains(observerTotal, "[1 of 2 results]", "observer total is filtered");
    // 5 — Editor sees every entry.
    await call(p, "set_badge", { badge: "none" });
    const editorTotal = await call(p, "manage_ruleset", { action: "search", query: "thing", max_results: 1 });
    assertContains(editorTotal, "[1 of 3 results]", "editor total includes every entry");
    // 6 — Game Master sees and reads it.
    await call(p, "set_badge", { badge: "game_master" });
    const gmTotal = await call(p, "manage_ruleset", { action: "search", query: "thing", max_results: 1 });
    assertContains(gmTotal, "[1 of 3 results]", "GM total includes the GM-only entry");
    const gmRead = await readResource(`ruleset://${SLUG}/gm-secret-thing`);
    assertContains(gmRead, "hidden gm thing", "GM can read the entry resource");
    // 7 — the resource read is non-disclosing for Player.
    await call(p, "set_badge", { badge: "player" });
    const denied = await readResource(`ruleset://${SLUG}/gm-secret-thing`);
    assertContains(denied, "[ERROR] [NOT_FOUND]", "player entry read is absent");
    assertNotContains(denied, "hidden gm thing", "no content disclosure");
    assertNotContains(denied, "Game Master only", "no scope confirmation");

    // 8 — a package with no declared scope keeps its legacy category refusal.
    await call(p, "manage_novel", { action: "create", name: "t784-legacy", ruleset: LEGACY_SLUG });
    await call(p, "set_badge", { badge: "player" });
    const legacy = await call(p, `${LEGACY_SLUG}_search_rules`, { query: "thing" });
    assertNotContains(legacy, "hidden gm thing", "legacy category:gm entry is withheld from search");
    const legacyHost = await call(p, "manage_ruleset", { action: "search", slug: LEGACY_SLUG, query: "thing" });
    assertNotContains(legacyHost, "hidden gm thing", "host search withholds the legacy entry");
    const legacyRead = await readResource(`ruleset://${LEGACY_SLUG}/gm-secret-thing`);
    assertContains(legacyRead, "[ERROR] [NOT_FOUND]", "legacy entry resource is withheld");
    await call(p, "set_badge", { badge: "game_master" });
    const legacyGm = await call(p, `${LEGACY_SLUG}_search_rules`, { query: "hidden gm thing" });
    assertContains(legacyGm, "hidden gm thing", "GM sees the legacy entry");
    await kill(p);
  });

  await test("T829/REQ-674: golden queries rank relevant entries, stay compact, deterministic, and badge-scoped", async () => {
    const p = await boot();
    try {
      await call(p, "manage_novel", { action: "create", name: "t829", ruleset: SLUG });
      await call(p, "set_badge", { badge: "game_master" });
      const golden: Array<[string, string]> = [
        ["Saves", "psg-saves"],
        ["Death Table", "psg-death-table"],
        ["exhaustion", "psg-exhaustion"],
        ["When to roll dice", "wom-when-to-roll"],
        ["Death's Table!", "psg-death-table"],
        ["the when to of roll dice", "wom-when-to-roll"],
      ];
      for (const [query, expected] of golden) {
        const pkgOut = await call(p, `${SLUG}_search_rules`, { query });
        const hostOut = await call(p, "manage_ruleset", { action: "search", slug: SLUG, query, max_results: 8 });
        if (!pkgOut.includes(`"id":"${expected}"`)) throw new Error(`package search '${query}' missed ${expected} or output was not compact`);
        if (!hostOut.includes(`"id":"${expected}"`)) throw new Error(`host search '${query}' missed ${expected} or output was not compact`);
        if (pkgOut.includes(`"id": "${expected}"`) || hostOut.includes(`"id": "${expected}"`)) throw new Error(`search '${query}' emitted pretty-printed JSON`);
        const decoyIndex = pkgOut.indexOf('"id":"decoy-');
        if (decoyIndex >= 0 && pkgOut.indexOf(`"id":"${expected}"`) > decoyIndex) {
          throw new Error(`package search '${query}' ranked ${expected} behind a decoy`);
        }
      }
      const first = await call(p, "manage_ruleset", { action: "search", slug: SLUG, query: "Death Table", max_results: 8 });
      const second = await call(p, "manage_ruleset", { action: "search", slug: SLUG, query: "Death Table", max_results: 8 });
      if (first !== second) throw new Error("host search is not deterministic");
      await call(p, "set_badge", { badge: "player" });
      const playerPkg = await call(p, `${SLUG}_search_rules`, { query: "exhaustion" });
      const playerHost = await call(p, "manage_ruleset", { action: "search", slug: SLUG, query: "exhaustion", max_results: 8 });
      if (playerPkg.includes("gm-exhaustion") || playerHost.includes("gm-exhaustion")) {
        throw new Error("player search disclosed the game-master exhaustion entry");
      }
      await call(p, "set_badge", { badge: "game_master" });
      const gmHost = await call(p, "manage_ruleset", { action: "search", slug: SLUG, query: "exhaustion", max_results: 8 });
      if (!gmHost.includes('"id":"gm-exhaustion"')) throw new Error("GM search omitted the game-master exhaustion entry");
      await call(p, "set_badge", { badge: "player" });
      const thingHost = await call(p, "manage_ruleset", { action: "search", query: "thing", slug: SLUG, max_results: 1 });
      if (!thingHost.includes("[1 of 2 results]")) throw new Error(`existing thing query total changed: ${thingHost}`);
    } finally {
      await kill(p);
    }
  });

  await test("T651/REQ-558d: spec_health reports installed packages and confidence", async () => {
    const p = await boot();
    const out = await call(p, "manage_diagnostics", { action: "health" });
    assertContains(out, SLUG, "installed package reported");
    assertNotContains(out, "N/A — ruleset-free", "confidence reflects installed packages");
    const health = JSON.parse(out);
    const legacyCoverage = health.ruleset_health?.[LEGACY_SLUG]?.search_index_coverage;
    if (!legacyCoverage || legacyCoverage.declared !== false) {
      throw new Error(`legacy package must report declared-false coverage: ${JSON.stringify(legacyCoverage)}`);
    }
    if (!Array.isArray(health.search_index_coverage?.legacy_packages) || !health.search_index_coverage.legacy_packages.includes(LEGACY_SLUG)) {
      throw new Error(`legacy package missing from top-level coverage report: ${JSON.stringify(health.search_index_coverage)}`);
    }
    await kill(p);
  });

  await test("T360/REQ-061/REQ-280: package and host search/lookup carry file, heading path, line range, and canonical source labels", async () => {
    const dir = mkdtempSync(join(tmpdir(), "holonovel-anchor360-"));
    try {
      const slug = installAnchorFixture(dir);
      const p = await boot(dir);
      try {
        const goblin = await call(p, `${slug}_lookup_thing`, { key: "goblin" });
        assertContains(goblin, '"file": "anchor.md"', "lookup source file");
        assertContains(goblin, '"heading": "Monsters > Goblin"', "lookup heading path");
        assertContains(goblin, '"line_range": "12-14"', "lookup line range");
        assertContains(goblin, "anchor.md#goblin", "lookup canonical source block label");
        const attack = await call(p, `${slug}_lookup_thing`, { key: "attack_roll" });
        assertContains(attack, '"heading": "Combat > Attack Roll"', "legacy path heading");
        assertContains(attack, '"line_range": "20-24"', "legacy path line range");
        assertContains(attack, "anchor.md#combat-attack-roll", "legacy path canonical source block label");
        const pkgSearch = await call(p, `${slug}_search_rules`, { query: "Goblin" });
        assertContains(pkgSearch, '"heading":"Monsters > Goblin"', "package search heading path");
        assertContains(pkgSearch, '"line_range":"12-14"', "package search line range");
        const hostSearch = await call(p, "manage_ruleset", { action: "search", slug, query: "Goblin" });
        assertContains(hostSearch, '"heading":"Monsters > Goblin"', "host search heading path");
        assertContains(hostSearch, '"line_range":"12-14"', "host search line range");
        assertContains(hostSearch, "anchor.md#goblin", "host search canonical source block label");
      } finally {
        await kill(p);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  await test("T360/REQ-315b: search index coverage health is 100, headings search, and a mutation lists the unmapped heading", async () => {
    const dir = mkdtempSync(join(tmpdir(), "holonovel-t360-"));
    try {
      const slug = installCoverageFixture(dir);
      let p = await boot(dir);
      try {
        const health = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
        const coverage = health.search_index_coverage;
        if (!coverage || coverage.coverage_pct !== 100 || (coverage.unmapped_sections ?? []).length !== 0) {
          throw new Error(`coverage report not 100/empty: ${JSON.stringify(coverage)}`);
        }
        const pkgCoverage = health.ruleset_health?.[slug]?.search_index_coverage;
        if (!pkgCoverage || pkgCoverage.declared !== true || pkgCoverage.coverage_pct !== 100) {
          throw new Error(`per-package coverage wrong: ${JSON.stringify(pkgCoverage)}`);
        }
        const ability = await call(p, "manage_ruleset", { action: "search", slug, query: "ability scores" });
        assertContains(ability, "cov-ability-scores", "ability scores search");
        for (const [heading, id] of [["Ability Scores", "cov-ability-scores"], ["Combat", "cov-combat"], ["Attack Roll", "cov-attack-roll"]] as const) {
          const host = await call(p, "manage_ruleset", { action: "search", slug, query: heading });
          if (!host.includes(`"id":"${id}"`)) throw new Error(`host search missed heading '${heading}': ${host}`);
          const pkg = await call(p, `${slug}_search_rules`, { query: heading });
          if (!pkg.includes(`"id":"${id}"`)) throw new Error(`package search missed heading '${heading}': ${pkg}`);
        }
      } finally {
        await kill(p);
      }
      // REQ-315b negative mutation: remove one heading entry and recompute the
      // package content hash so the tampered package still loads.
      const pkgDir = join(dir, "rulesets", slug);
      const index = JSON.parse(readFileSync(join(pkgDir, "index.json"), "utf-8"));
      const mutatedIndex = index.filter((entry: any) => entry.id !== "cov-attack-roll");
      writeFileSync(join(pkgDir, "index.json"), JSON.stringify(mutatedIndex, null, 2) + "\n");
      const manifest = JSON.parse(readFileSync(join(pkgDir, "manifest.json"), "utf-8"));
      const model = JSON.parse(readFileSync(join(pkgDir, "model.json"), "utf-8"));
      const tools = JSON.parse(readFileSync(join(pkgDir, "tools.json"), "utf-8"));
      const resources = JSON.parse(readFileSync(join(pkgDir, "resources.json"), "utf-8"));
      const prompts = JSON.parse(readFileSync(join(pkgDir, "prompts.json"), "utf-8"));
      manifest.content_hash = computeContentHash(mutatedIndex, model, tools, resources, prompts);
      writeFileSync(join(pkgDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
      p = await boot(dir);
      try {
        const health = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
        const coverage = health.search_index_coverage;
        if (!coverage || !(coverage.coverage_pct < 100)) {
          throw new Error(`coverage did not drop below 100: ${JSON.stringify(coverage)}`);
        }
        if (!(coverage.unmapped_sections ?? []).some((entry: string) => entry.includes("Attack Roll"))) {
          throw new Error(`unmapped heading not listed: ${JSON.stringify(coverage.unmapped_sections)}`);
        }
        const missing = await call(p, "manage_ruleset", { action: "search", slug, query: "Attack Roll" });
        if (missing.includes("cov-attack-roll")) {
          throw new Error(`removed heading still searchable: ${missing}`);
        }
      } finally {
        await kill(p);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  await test("T651/REQ-552: spec_health reports per-tool ruleset TDQS proxies without hydrating", async () => {
    const p = await boot();
    const health = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    try {
      if (health.rulesets_hydrated !== 0) throw new Error(`health call hydrated packages: ${health.rulesets_hydrated}`);
      const rq = health.ruleset_tool_quality;
      if (!rq || typeof rq !== "object") throw new Error("spec_health.ruleset_tool_quality missing");
      const pkg = rq.packages?.[SLUG];
      if (!pkg || pkg.slug !== SLUG) throw new Error(`ruleset_tool_quality.packages.${SLUG} missing`);
      const dimensionKeys = ["purpose_clarity", "usage_guidelines", "behavioral_transparency", "parameter_semantics", "conciseness_structure", "contextual_completeness"];
      const declared = ["search_rules", "lookup_thing", "roll_check", "roll_on_table", "core_mechanic", "orphan_info", "create_hero"];
      if (pkg.tool_count !== declared.length) throw new Error(`package tool_count ${pkg.tool_count} != ${declared.length}`);
      if (pkg.conformant !== declared.length || pkg.non_conformant !== 0) throw new Error(`unexpected package counts: ${JSON.stringify({ conformant: pkg.conformant, non_conformant: pkg.non_conformant })}`);
      for (const tool of declared) {
        const name = `${SLUG}_${tool}`;
        const entry = (pkg.tools ?? []).find((e: any) => e.name === name);
        if (!entry) throw new Error(`missing tool entry ${name}`);
        if (entry.slug !== SLUG || entry.tool !== tool) throw new Error(`tool entry identity mismatch for ${name}`);
        if (entry.conformant !== true || !Array.isArray(entry.defects) || entry.defects.length !== 0) throw new Error(`tool ${name} not conformant: ${JSON.stringify(entry.defects)}`);
        if (!entry.scores || typeof entry.scores !== "object") throw new Error(`tool ${name} missing scores`);
        for (const k of dimensionKeys) if (typeof entry.scores[k] !== "number") throw new Error(`tool ${name} missing proxy ${k}`);
        if (typeof entry.tdqs !== "number" || typeof entry.tier !== "string") throw new Error(`tool ${name} missing tdqs/tier`);
        if (entry.tier > "B") throw new Error(`tool ${name} tier ${entry.tier} below passing`);
        if (!Array.isArray(entry.smells) || !Array.isArray(entry.hard_gates)) throw new Error(`tool ${name} missing smells/hard_gates`);
      }
      for (const key of ["mean_tdqs", "min_tdqs", "description_quality"]) {
        if (typeof pkg[key] !== "number" || typeof rq[key] !== "number") throw new Error(`missing aggregate ${key}`);
      }
      if (!["A", "B", "C", "D", "F"].includes(pkg.description_quality_tier) || !["A", "B", "C", "D", "F"].includes(rq.description_quality_tier)) throw new Error("bad description_quality_tier");
      if (!Array.isArray(pkg.below_passing) || pkg.below_passing.length !== 0) throw new Error(`package below_passing not empty: ${JSON.stringify(pkg.below_passing)}`);
      if (!pkg.hard_gate_defects || Object.keys(pkg.hard_gate_defects).length !== 0) throw new Error(`package hard_gate_defects not empty: ${JSON.stringify(pkg.hard_gate_defects)}`);
      const tdqs = health.tdqs;
      if (!tdqs || tdqs.scope !== "host") throw new Error(`spec_health.tdqs.scope '${tdqs?.scope}' is not host`);
      const rulesetNames = (rq.tools ?? []).map((e: any) => e.name) as string[];
      for (const name of rulesetNames) {
        if (tdqs.below_passing?.includes(name)) throw new Error(`ruleset tool ${name} leaked into health.tdqs.below_passing`);
        if (name in (tdqs.hard_gate_defects ?? {})) throw new Error(`ruleset tool ${name} leaked into health.tdqs.hard_gate_defects`);
      }
    } finally {
      await kill(p);
    }
  });

  // T651 — test-only weak and malformed packages in the same data root.
  const WEAK_SLUG = "weak651";
  const BROKEN_SLUG = "broken651";
  installWeakFixture(WEAK_SLUG);
  installMalformedFixture(BROKEN_SLUG);

  await test("T651/REQ-552: weak and malformed ruleset packages surface as below passing, distinct alerts, and load_errors", async () => {
    const p = await boot();
    const health = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    try {
      const rq = health.ruleset_tool_quality;
      if (!rq || typeof rq !== "object") throw new Error("spec_health.ruleset_tool_quality missing");
      const weakName = `${WEAK_SLUG}_weak_tool`;
      if (!Array.isArray(rq.below_passing) || !rq.below_passing.includes(weakName)) throw new Error(`weak tool missing from below_passing: ${JSON.stringify(rq.below_passing)}`);
      if (!Array.isArray(rq.hard_gate_defects?.[weakName]) || rq.hard_gate_defects[weakName].length === 0) throw new Error("weak tool hard_gate_defects missing");
      const weakPkg = rq.packages?.[WEAK_SLUG];
      if (!weakPkg || !Array.isArray(weakPkg.below_passing) || !weakPkg.below_passing.includes(weakName)) throw new Error("weak tool missing from package below_passing");
      if (!Array.isArray(weakPkg.hard_gate_defects?.[weakName]) || weakPkg.hard_gate_defects[weakName].length === 0) throw new Error("weak tool missing from package hard_gate_defects");
      const alerts = health.ruleset_package_alerts ?? [];
      const weakQuality = alerts.filter((a: any) => a.slug === WEAK_SLUG && String(a.reason ?? "").startsWith("[tool-quality]"));
      if (weakQuality.length !== 1 || !String(weakQuality[0].reason).includes("weak_tool")) throw new Error(`weak tool-quality alert missing: ${JSON.stringify(weakQuality)}`);
      const brokenLoad = alerts.filter((a: any) => a.slug === BROKEN_SLUG && String(a.reason ?? "").startsWith("[load-rejected]"));
      if (brokenLoad.length !== 1 || !String(brokenLoad[0].reason).includes("tools.json") || !String(brokenLoad[0].reason).includes(BROKEN_SLUG)) throw new Error(`malformed load-rejected alert missing: ${JSON.stringify(brokenLoad)}`);
      const brokenQuality = alerts.filter((a: any) => a.slug === BROKEN_SLUG && String(a.reason ?? "").startsWith("[tool-quality]"));
      if (brokenQuality.length !== 0) throw new Error(`malformed package emitted a tool-quality alert: ${JSON.stringify(brokenQuality)}`);
      if (!Array.isArray(rq.load_errors)) throw new Error("ruleset_tool_quality.load_errors missing");
      const loadErrors = rq.load_errors.filter((e: any) => e.slug === BROKEN_SLUG);
      if (loadErrors.length !== 1 || !String(loadErrors[0].reason).includes("tools.json")) throw new Error(`malformed package load_errors entry missing: ${JSON.stringify(rq.load_errors)}`);
    } finally {
      await kill(p);
    }
  });

  // T828/REQ-673 — legacy and over-ten package load/flag/removal behavior.
  const LEGACY_SURFACE_SLUG = "legacy673";
  const OVERTEN_SLUG = "overt673";
  installFixture({ slug: LEGACY_SURFACE_SLUG, legacySurface: true });
  installOverTenFixture(OVERTEN_SLUG);
  await test("T828/REQ-673: legacy and over-ten packages load, stay unhydrated, are flagged, and clear on removal", async () => {
    const p = await boot();
    try {
      const health = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
      if (health.rulesets_hydrated !== 0) throw new Error(`health call hydrated packages: ${health.rulesets_hydrated}`);
      const alerts: any[] = health.ruleset_package_alerts ?? [];
      const legacyAlerts = alerts.filter((a) => a.slug === LEGACY_SURFACE_SLUG);
      if (!legacyAlerts.some((a) => String(a.reason).includes("[tool-quality]") && String(a.reason).includes("missing mutation_class"))) {
        throw new Error(`legacy missing mutation_class alert missing: ${JSON.stringify(legacyAlerts)}`);
      }
      const rebuilds: any[] = health.legacy_package_rebuilds ?? [];
      if (!rebuilds.some((a) => a.slug === LEGACY_SURFACE_SLUG)) {
        throw new Error(`legacy package missing from legacy_package_rebuilds: ${JSON.stringify(rebuilds)}`);
      }
      const overAlerts = alerts.filter((a) => a.slug === OVERTEN_SLUG);
      if (!overAlerts.some((a) => String(a.reason).startsWith("[tool-quality]") && String(a.reason).includes("lookup") && String(a.reason).includes("11"))) {
        throw new Error(`over-ten group alert missing: ${JSON.stringify(overAlerts)}`);
      }
      if (rebuilds.some((a) => a.slug === OVERTEN_SLUG)) {
        throw new Error("over-ten package wrongly reported as a legacy rebuild");
      }
      const rq = health.ruleset_tool_quality;
      if (!rq?.packages?.[LEGACY_SURFACE_SLUG]) throw new Error("legacy package did not load");
      if (!rq?.packages?.[OVERTEN_SLUG] || rq.packages[OVERTEN_SLUG].tool_count !== 11) {
        throw new Error(`over-ten package did not load with 11 tools: ${JSON.stringify(rq?.packages?.[OVERTEN_SLUG])}`);
      }
      for (const slug of [LEGACY_SURFACE_SLUG, OVERTEN_SLUG]) {
        const out = await call(p, "manage_ruleset", { action: "remove", slug });
        if (!out.includes("removed")) throw new Error(`remove ${slug} failed: ${out.slice(0, 160)}`);
      }
      const after = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
      for (const slug of [LEGACY_SURFACE_SLUG, OVERTEN_SLUG]) {
        if ((after.ruleset_package_alerts ?? []).some((a: any) => a.slug === slug)) throw new Error(`stale alert after removing ${slug}`);
        if ((after.legacy_package_rebuilds ?? []).some((a: any) => a.slug === slug)) throw new Error(`stale legacy rebuild after removing ${slug}`);
        if (after.ruleset_tool_quality?.packages?.[slug]) throw new Error(`stale package quality after removing ${slug}`);
      }
    } finally {
      await kill(p);
    }
  });

  await test("T653/REQ-560: every declared tool replays without [NOT_FOUND]", async () => {
    const p = await boot();
    // REQ-391a — with no Novel, package tools are reachable through scope=all.
    const listed = await send(p, { method: "tools/list", params: { _meta: { scope: "all" } } });
    const names = ((listed.result?.tools ?? []) as any[]).map((t) => t.name);
    for (const t of [`${SLUG}_search_rules`, `${SLUG}_lookup_thing`, `${SLUG}_roll_check`, `${SLUG}_roll_on_table`, `${SLUG}_core_mechanic`]) {
      assertContains(names.join(","), t, `tool ${t} registered`);
    }
    // Canonical argument per tool kind: first lookup key, first table name, info, roll.
    const calls: Array<[string, Record<string, unknown>, string]> = [
      [`${SLUG}_search_rules`, { query: "thing" }, "search"],
      [`${SLUG}_lookup_thing`, { key: "the-thing-2" }, "lookup"],
      [`${SLUG}_roll_check`, { modifier: 50 }, "roll"],
      [`${SLUG}_roll_on_table`, { table: "random hit location" }, "table"],
      [`${SLUG}_core_mechanic`, {}, "info"],
      [`${SLUG}_create_hero`, { name: "Nobody" }, "create"],
    ];
    for (const [name, args, kind] of calls) {
      const out = await call(p, name, args);
      if (kind === "create") {
        // REQ-042g — a create tool is Novel-dependent and must refuse, not
        // serve a no-Novel result or report the tool missing.
        assertContains(out, "[ERROR] [STATE_CONFLICT]", `replay ${name} refused without a Novel`);
        continue;
      }
      assertNotContains(out, "[ERROR] [NOT_FOUND]", `replay ${name} answered`);
      assertNotContains(out, "[ERROR]", `replay ${name} did not error`);
    }
    await kill(p);
  });

  console.log(`\n${passed} passed, ${failed} failed`);
  rmSync(DATA_DIR, { recursive: true, force: true });
  if (failed === 0) harnessComplete();
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
