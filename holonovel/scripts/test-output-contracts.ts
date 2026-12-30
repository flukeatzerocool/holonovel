#!/usr/bin/env node
// Wave-1 §5.1 Output & Error Contracts harness. [gate]
// Covers REQ-003 (roll transparency), REQ-004 (truncation + output://),
// REQ-060 (verbose output), REQ-061 (source quoting), REQ-064 (badge boundary),
// REQ-070 (anti-slop), REQ-071 (narrative tone), REQ-113 (result counts),
// REQ-118 (prompt budget), REQ-184 (anti-slop resource), REQ-194 (anchor),
// REQ-280 (source anchor), REQ-089e/REQ-089f (novel setup authoring + writer).

import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { deriveAnchor } from "../src/core/anchors.js";
import { deriveSlug, fitSlug, isReservedSlugStem, SLUG_PATH_CEILING } from "../src/core/slug.js";
import { PACKAGE_FORMAT } from "../src/generated/contract-fingerprints.js";
import { sha256Canonical } from "../../scripts/lib/hash.js";
import { installHarnessGuard, harnessComplete } from "./lib/harness-guard.js";
import { recordedDescriptionBudget } from "./lib/tool-budget.js";
installHarnessGuard();

const SERVER_SCRIPT = join(process.cwd(), "src", "index.ts");
const DATA_DIR = mkdtempSync(join(tmpdir(), "wave1-"));
let msgId = 0; const pending = new Map(); let buffer = ""; let lastInit: any = null;
function send(proc: any, msg: any) { return new Promise((r) => { const id = ++msgId; pending.set(id, r); proc.stdin!.write(JSON.stringify({ ...msg, id, jsonrpc: "2.0" }) + "\n"); }); }
function attach(proc: any) { buffer = ""; proc.stdout!.on("data", (d: Buffer) => { buffer += d.toString(); const ls = buffer.split("\n"); buffer = ls.pop() ?? ""; for (const l of ls) { if (!l.trim()) continue; try { const m = JSON.parse(l); if (m.id !== undefined && pending.has(m.id)) { pending.get(m.id)!(m); pending.delete(m.id); } } catch { /* non-JSON line */ } } }); }
async function boot(env: any = {}) { const p = spawn("npx", ["tsx", SERVER_SCRIPT], { env: { ...process.env, TTRPG_DATA_DIR: DATA_DIR, ...env }, stdio: ["pipe", "pipe", "pipe"] }); attach(p); lastInit = await send(p, { method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "wave1", version: "1" } } }); p.stdin!.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n"); await new Promise((r) => setTimeout(r, 250)); return p; }
// REQ-426c — boot with the MCP Apps extension negotiated (io.modelcontextprotocol/ui).
async function bootApps(env: any = {}) { const p = spawn("npx", ["tsx", SERVER_SCRIPT], { env: { ...process.env, TTRPG_DATA_DIR: DATA_DIR, ...env }, stdio: ["pipe", "pipe", "pipe"] }); attach(p); await send(p, { method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: { extensions: { "io.modelcontextprotocol/ui": {} } }, clientInfo: { name: "wave1", version: "1" } } }); p.stdin!.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n"); await new Promise((r) => setTimeout(r, 250)); return p; }
async function callRaw(proc: any, name: string, args: any = {}) { const r = await send(proc, { method: "tools/call", params: { name, arguments: args } }); return r.result ?? {}; }
async function readRaw(proc: any, uri: string) { const r = await send(proc, { method: "resources/read", params: { uri } }); return r.result ?? {}; }
async function call(proc: any, name: string, args: any = {}) { const r = await send(proc, { method: "tools/call", params: { name, arguments: args } }); if (r.error) throw new Error(`${name}: ${r.error.message ?? JSON.stringify(r.error)}`); const c = r.result?.content ?? []; return c.map((x: any) => x?.text ?? "").join("\n"); }
// REQ-574 — a story record requires the handle minted by take_turn. Harness
// callers mint one first so tests that are not about turns stay focused.
async function storyRecord(proc: any, args: any = {}) {
  const turn = await call(proc, "take_turn", { intent: String(args.entry ?? "story record") });
  const handle = turn.match(/\[TURN\]\s+(\S+)/)?.[1];
  if (!handle) throw new Error(`take_turn minted no handle: ${turn.slice(0, 160)}`);
  return call(proc, "manage_story", { ...args, turn_handle: handle });
}
async function proto(proc: any, method: string, params: any) {
  const r = await send(proc, { method, params });
  if (r.result?.contents) return r.result.contents.map((x: any) => x.text ?? "").join("\n");
  if (r.result?.messages) return r.result.messages.map((m: any) => m.content?.text ?? "").join("\n");
  return JSON.stringify(r.result).slice(0, 500);
}
async function kill(proc: any) { try { proc.kill("SIGKILL"); } catch { /* already exited */ } await new Promise((r) => setTimeout(r, 100)); }

let passed = 0; let failed = 0;
async function test(name: string, fn: () => void | Promise<void>): Promise<void> {
  try { await fn(); } catch (e: any) { failed++; console.error(`FAIL ${name}: ${e.message ?? e}`); }
}
function assertContains(hay: string, needle: string, label: string) {
  if (hay.includes(needle)) { passed++; return; }
  failed++;
  console.error(`FAIL ${label}: expected to contain "${needle}" but got:\n${hay.slice(0, 400)}`);
}
function assertNotContains(hay: string, needle: string, label: string) {
  if (!hay.includes(needle)) { passed++; return; }
  failed++;
  console.error(`FAIL ${label}: expected NOT to contain "${needle}" but it did:\n${hay.slice(0, 400)}`);
}

// Compute the ruleset content hash the same way the host does (REQ-389).
function contentHash(pkg: any): string {
  return sha256Canonical(pkg.index, pkg.model, pkg.tools, pkg.resources, pkg.prompts);
}

const RULESET_PKG = {
  slug: "wave1test",
  manifest: { slug: "wave1test", name: "Wave1 Test", host_version: "2026.08.18", package_format: PACKAGE_FORMAT, content_hash: "TBD", built_at: "2026-08-24", counts: { index: 4 } },
  index: [
    { id: "fireball", anchor: "Spells > Level 3 > Fireball", source_file: "wave1test.md", content: "Fireball deals 8d6 fire damage. See Monsters > Goblin for a common target.", category: "Spells", confidence: "high", line_range: "1420-1445" },
    { id: "goblin", anchor: "Monsters > Goblin", source_file: "wave1test.md", content: "Goblin: AC 15, HP 7.", category: "Monsters", confidence: "high", line_range: "200-210" },
    { id: "goblin_king", anchor: "Monsters > Goblin King", source_file: "wave1test.md", content: "Goblin King: AC 17, HP 22.", category: "Monsters", confidence: "high", line_range: "211-220" },
    // Hyphenated index id vs underscored model key (the anchor-join regression).
    { id: "stat-checks", anchor: "Stats > Checks", source_file: "wave1test.md", content: "Roll d100 under the Stat.", category: "Rules", confidence: "high", line_range: "10-12" },
  ],
  model: {
    concepts: {
      fireball: { name: "Fireball", level: 3, school: "Evocation", damage: "8d6 fire" },
      goblin: { name: "Goblin", ac: 15, hp: 7, traits: ["nimble escape"] },
      stat_check: { name: "Stat Check", source_anchor: "Stats > Checks" },
    },
    tables: { "omen": [{ result: "A cold wind", weight: 1 }, { result: "A crow caws", weight: 1 }] },
    generation_tables: {
      "omen": { name: "omen", badge_scope: "shared", dice_expression: "1d6", ranges: [{ min: 1, max: 6, result: "A cold wind" }] },
      "secret_table": { name: "secret_table", badge_scope: "game_master", dice_expression: "1d6", ranges: [{ min: 1, max: 6, result: "hidden" }] },
    },
    prompt_inputs: {
      display_name: "Wave1 Test Ruleset",
      tagline: "Wave1 Test Ruleset — a fixture for prompt composition.",
      core_mechanic: "Stat Check (roll d100 under the stat)",
      sourcebooks: ["wave1test"],
      creation_categories: [
        { label: "Species", options: ["Human", "Elf"] },
        { label: "Class", options: ["Warrior", "Scholar"] },
        { label: "Ability scores", options: ["Might", "Grace", "Wits", "standard", "planned"] },
        { label: "Starting equipment", options: ["Warrior", "Scholar"] },
      ],
      personality_constructs: [
        { name: "Traits", field: "description" },
        { name: "Ideals", field: "goals" },
        { name: "Bonds", field: "background" },
        { name: "Flaws", field: "voice" },
      ],
      narrative_tone: ["Wave1 tone: grounded, sensory detail."],
    },
  },
  tools: [
    { name: "lookup_spell", title: "Lookup Spell", description: "Look up a spell's full rules text by name. Use when: you need a spell's casting details. Do NOT use when: you need to roll a check — use roll_check.", kind: "lookup", group: "lookup", phases: ["none", "setup", "scene", "combat", "downtime", "closed"], mutation_class: "read", collection: "concepts", inputSchema: { type: "object", properties: { key: { type: "string", description: "The spell name to look up." } } } },
    { name: "roll_check", title: "Roll Check", description: "Roll a dice check with an optional skill label. Use when: you need to resolve a skill or ability check. Do NOT use when: you need spell text — use lookup_spell.", kind: "roll", defaultDice: "1d20", group: "resolve", phases: ["scene", "combat", "downtime"], mutation_class: "read", inputSchema: { type: "object", properties: { dice: { type: "string", description: "Dice notation, e.g. 1d20." }, skill: { type: "string", description: "Optional skill label for the check." } } } },
  ],
  resources: [],
  prompts: [
    { name: "wave1test_intro", title: "Wave1 Introduction", text: "Welcome to the Wave1 test ruleset. This guide explains the fixture's tone and setting." },
    { name: "wave1test_long", title: "Wave1 Long Guide", text: "## Section one\n" + "A long paragraph of fixture guidance. ".repeat(20) + "\n\n## Section two\nAnother paragraph of fixture guidance. ".repeat(20) },
  ],
};
RULESET_PKG.manifest.content_hash = contentHash(RULESET_PKG);

// Seed the package on disk so startup tool registration picks it up (REQ-373).
function seedRuleset(): void {
  const dir = join(DATA_DIR, "rulesets", "wave1test");
  mkdirSync(dir, { recursive: true });
  const files: Record<string, any> = {
    "manifest.json": RULESET_PKG.manifest,
    "index.json": RULESET_PKG.index,
    "model.json": RULESET_PKG.model,
    "tools.json": RULESET_PKG.tools,
    "resources.json": [],
    "prompts.json": RULESET_PKG.prompts,
  };
  for (const [name, obj] of Object.entries(files)) writeFileSync(join(dir, name), JSON.stringify(obj, null, 2) + "\n");
}

// A death-condition variant of the Wave1 package (REQ-072a1 / T212): the model
// declares `death_condition`, so an applied "destroyed" reads as dead and an
// unapplied 0-HP entity reads as unconscious rather than incapacitated.
const DEATH_PKG: any = JSON.parse(JSON.stringify(RULESET_PKG));
DEATH_PKG.slug = "wave1death";
DEATH_PKG.manifest = { ...RULESET_PKG.manifest, slug: "wave1death", name: "Wave1 Death Test" };
DEATH_PKG.model = { ...RULESET_PKG.model, death_condition: "destroyed" };
DEATH_PKG.manifest.content_hash = contentHash(DEATH_PKG);

function seedDeathRuleset(): void {
  const dir = join(DATA_DIR, "rulesets", "wave1death");
  mkdirSync(dir, { recursive: true });
  const files: Record<string, any> = {
    "manifest.json": DEATH_PKG.manifest,
    "index.json": DEATH_PKG.index,
    "model.json": DEATH_PKG.model,
    "tools.json": DEATH_PKG.tools,
    "resources.json": [],
    "prompts.json": DEATH_PKG.prompts,
  };
  for (const [name, obj] of Object.entries(files)) writeFileSync(join(dir, name), JSON.stringify(obj, null, 2) + "\n");
}

// A second minimal valid package, used by the lazy-hydration test (REQ-390):
// two installed packages, only the bound one hydrates.
const SECOND_PKG: any = {
  slug: "wave2test",
  manifest: { slug: "wave2test", name: "Wave2 Test", host_version: "2026.08.18", package_format: PACKAGE_FORMAT, content_hash: "TBD", built_at: "2026-08-24", counts: { index: 1 } },
  index: [
    { id: "shield", anchor: "Items > Shield", source_file: "wave2test.md", content: "Shield: +2 AC.", category: "Items", confidence: "high", line_range: "1-3" },
  ],
  model: {
    concepts: { shield: { name: "Shield", ac_bonus: 2 } }, tables: {}, generation_tables: {},
    prompt_inputs: { display_name: "Wave2 Test Ruleset", sourcebooks: ["wave2test"] },
  },
  tools: [
    { name: "lookup_item", title: "Lookup Item", description: "Look up an item's full rules text. Use when: you need an item's details. Do NOT use when: you need a spell — use lookup_spell.", kind: "lookup", group: "lookup", phases: ["none", "setup", "scene", "combat", "downtime", "closed"], mutation_class: "read", collection: "concepts", inputSchema: { type: "object", properties: { key: { type: "string", description: "The item name to look up." } } } },
  ],
  resources: [],
  prompts: [{ name: "intro", title: "Shadow Introduction", text: "This package prompt collides with the host intro prompt." }],
};
SECOND_PKG.manifest.content_hash = contentHash(SECOND_PKG);

function seedSecondRuleset(): void {
  const dir = join(DATA_DIR, "rulesets", "wave2test");
  mkdirSync(dir, { recursive: true });
  const files: Record<string, any> = {    "manifest.json": SECOND_PKG.manifest,
    "index.json": SECOND_PKG.index,
    "model.json": SECOND_PKG.model,
    "tools.json": SECOND_PKG.tools,
    "resources.json": [],
    "prompts.json": SECOND_PKG.prompts,
  };
  for (const [name, obj] of Object.entries(files)) writeFileSync(join(dir, name), JSON.stringify(obj, null, 2) + "\n");
}

async function main() {
  // ── REQ-577 composite session actions: the handshake names the entry point ──
  await test("T670/REQ-577: initialize instructions name the session entry points", async () => {
    const p = await boot();
    const text = String(lastInit?.result?.instructions ?? "");
    assertContains(text, "open_session", "T670 instructions name open_session");
    assertContains(text, "take_turn", "T670 instructions name take_turn");
    assertContains(text, "close_session", "T670 instructions name close_session");
    if (text.length > 600) throw new Error(`instructions too long (${text.length} chars) — keep the handshake lean`);
    await kill(p);
  });

  // ── REQ-003 roll transparency + REQ-060 verbose + REQ-061/280 source ──
  await test("T210/T47/REQ-003 + REQ-060 + REQ-061/REQ-280: ruleset lookup full entry, source quoting, roll transparency", async () => {
    seedRuleset();
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w1", ruleset: "wave1test" });
    await call(p, "set_badge", { badge: "game_master" });
    const look = await call(p, "wave1test_lookup_spell", { key: "fireball" });
    assertContains(look, '"school": "Evocation"', "REQ-060 verbose full entry");
    assertContains(look, "---\nwave1test.md#spells-level-3-fireball", "REQ-061 source block");
    assertContains(look, '"heading": "Spells > Level 3 > Fireball"', "REQ-061 heading path carried in source_anchor");
    assertContains(look, '"line_range": "1420-1445"', "REQ-061 line range carried in source_anchor");
    const roll = await call(p, "wave1test_roll_check", { dice: "2d6", skill: "strength", seed: "seed1" });
    assertContains(roll, "(2d6)", "REQ-003 dice notation");
    assertContains(roll, "modifier +0", "REQ-003 modifier reporting");
    const nl = await call(p, "manage_ruleset", { action: "search",  query: "goblin" });
    assertContains(nl, "Monsters > Goblin", "REQ-280 source anchor via search");
    assertContains(nl, '"heading":"Monsters > Goblin"', "REQ-061 heading path on host search");
    assertContains(nl, '"line_range":"200-210"', "REQ-061 line range on host search");
    assertContains(nl, "wave1test.md#monsters-goblin", "REQ-061 source block label on host search");
    await kill(p);
  });

  // ── REQ-064 boundary + REQ-070 anti-slop + REQ-071 tone (default budget) ──
  await test("T461/REQ-064 + T223/REQ-070 + T26/REQ-071: briefing orientation layer", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w1b" });
    const brief = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(brief, "Confine tool use and responses to the current Novel", "REQ-064 badge boundary");
    assertContains(brief, "[anti-slop]", "REQ-070 anti-slop items");
    assertContains(brief, "[narrative-tone]", "REQ-071 tone sample");
    await kill(p);
  });

  // ── T461 (extended) — REQ-064c/d/f player register ──
  await test("T461/REQ-064d+f: player register line, meta framing suppression, and restart reset", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create", name: "t461-register" });
    await call(p, "set_badge", { badge: "player" });
    let brief = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(brief, "Player-Register:** character", "REQ-064d default register line");
    const framed = await call(p, "run_command", { action: "suggest", intent: "take the lantern" });
    assertContains(framed, "Actions for", "REQ-064d character register keeps the framing");
    assertContains(await call(p, "manage_character", { action: "signal", signal: "register", value: "meta" }), "Player register: meta", "REQ-064c register signal accepted");
    brief = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(brief, "Player-Register:** meta", "REQ-064d briefing reflects register");
    const bare = await call(p, "run_command", { action: "suggest", intent: "take the lantern" });
    assertNotContains(bare, "Actions for", "REQ-064d meta register drops the framing");
    assertContains(bare, "Spatial:", "REQ-064d meta register keeps mechanical content");
    assertContains(await call(p, "manage_character", { action: "signal", signal: "register", value: "" }), "reset to character", "REQ-064d empty value resets");
    // REQ-064f — the register does not survive restart.
    await kill(p);
    const p2 = await boot();
    await call(p2, "open_session", { novel: "t461-register" });
    const resumed = await proto(p2, "prompts/get", { name: "badge_briefing" });
    assertContains(resumed, "Player-Register:** character", "REQ-064f register resets on restart");
    await kill(p2);
  });

  // ── REQ-118 prompt length budget truncation (small budget) ──
  await test("T123/REQ-118: prompt budget truncation with never-truncated elements", async () => {
    const p = await boot({ TTRPG_PROMPT_BUDGET: "500" });
    await call(p, "manage_novel", { action: "create",  name: "w1e" });
    const brief = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(brief, "[truncated", "REQ-118 prompt budget truncation");
    assertContains(brief, "### Badge boundary", "REQ-118 never-truncated badge boundary");
    await kill(p);
  });

  // ── REQ-118 budget applies to every prompt, not only badge_briefing ──
  await test("T123/REQ-118: session_zero, novel_setup, and run_workflow respect the budget", async () => {
    const p = await boot({ TTRPG_PROMPT_BUDGET: "400" });
    await call(p, "manage_novel", { action: "create",  name: "w1e2" });
    for (const name of ["session_zero", "novel_setup", "run_workflow"]) {
      const text = await proto(p, "prompts/get", name === "run_workflow"
        ? { name, arguments: { intent: "look around the room" } }
        : { name });
      assertContains(text, "[truncated", `REQ-118 ${name} truncation marker`);
    }
    await kill(p);
  });

  // ── REQ-184 anti-slop resource + REQ-070 badge filtering ──
  await test("T223/REQ-184 + REQ-070: guidance anti-slop resource badge-filtered", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w1c" });
    await call(p, "set_badge", { badge: "player" });
    const pr = await proto(p, "resources/read", { uri: "guidance://player/anti-slop" });
    assertContains(pr, "Establishing world facts", "REQ-184 player anti-slop resource");
    assertNotContains(pr, "Purple prose", "REQ-070 player excludes GM-only items");
    await call(p, "set_badge", { badge: "game_master" });
    const gm = await proto(p, "resources/read", { uri: "guidance://game_master/anti-slop" });
    assertContains(gm, "Purple prose", "REQ-184 GM anti-slop resource");
    await kill(p);
  });

  // ── REQ-071a/REQ-062 + §11.3 — badge guidance views render live synthesis state ──
  await test("T791/REQ-071: badge guidance renders live synthesis state", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w1cg" });
    // (1) the ruleset tone branch is always present, tag intact (DP-7).
    const pt = await proto(p, "resources/read", { uri: "guidance://player/tone" });
    const gt = await proto(p, "resources/read", { uri: "guidance://game_master/tone" });
    assertContains(pt, "[narrative-tone]", "REQ-071a player tone tag");
    assertContains(pt, "provenance: [ruleset]", "REQ-071a player tone provenance");
    assertContains(gt, "[narrative-tone]", "REQ-071a GM tone tag");
    // (2) the vendor tier is present before synthesis; the Player view is empty
    // by badge scope and never carries a GM-scoped profile (REQ-032a).
    await call(p, "set_badge", { badge: "game_master" });
    const gv = await proto(p, "resources/read", { uri: "guidance://game_master/voice" });
    assertContains(gv, "Atmospheric Dread", "REQ-022a GM voice vendor tier");
    assertContains(gv, "[vendor]", "REQ-022a GM voice provenance");
    await call(p, "set_badge", { badge: "player" });
    const pv = await proto(p, "resources/read", { uri: "guidance://player/voice" });
    assertContains(pv, "(no voice profiles — module empty)", "REQ-022a player voice empty marker");
    assertNotContains(pv, "Atmospheric Dread", "REQ-032a player voice excludes GM scope");
    // a Player caller never sees GM-scoped items through the GM view.
    const pgm = await proto(p, "resources/read", { uri: "guidance://game_master/voice" });
    assertNotContains(pgm, "Atmospheric Dread", "REQ-032a player caller filters GM view content");
    // (3) the live manifest replaces the vendor tier without losing Ruleset Wisdom (§11.3).
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_synthesis", { action: "run" });
    const gv2 = await proto(p, "resources/read", { uri: "guidance://game_master/voice" });
    assertContains(gv2, "Atmospheric Dread", "§11.3 vendor tier survives a synthesis run");
    // (4) presence + badge-filtered listing (REQ-139/REQ-022b/REQ-032a).
    const health = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    for (const uri of ["guidance://{badge}/voice", "guidance://{badge}/tone"]) {
      const row = (health.resource_uris ?? []).find((r: any) => r.uri === uri);
      if (!row || row.presence !== "present") throw new Error(`REQ-022b ${uri} presence=${row?.presence}`);
    }
    await call(p, "set_badge", { badge: "player" });
    const list = await send(p, { method: "resources/list", params: {} });
    const listed = (list.result?.resources ?? []).map((r: any) => r.uri);
    if (listed.includes("guidance://game_master/voice")) throw new Error("REQ-032a GM voice listed for the Player badge");
    if (!listed.includes("guidance://player/voice")) throw new Error("REQ-022b player voice missing from the Player list");
    await kill(p);
  });

  // ── REQ-004 truncation channel + REQ-179/REQ-179c badge-scoped pointers ──
  await test("T13/REQ-004 + T221/REQ-179 + REQ-179c/REQ-180c: truncation channel, badge-scoped pointers, ledger", async () => {
    // (1) the ruleset search surface still truncates, and the key is the
    // registered tool name (REQ-179a), not the retired `search_rules` label.
    seedRuleset();
    const p = await boot({ TTRPG_OUTPUT_LIMIT: "100" });
    await call(p, "manage_novel", { action: "create",  name: "w1d", ruleset: "wave1test" });
    await call(p, "set_badge", { badge: "game_master" });
    const s = await call(p, "manage_ruleset", { action: "search",  query: "fireball" });
    assertContains(s, "[truncated — full content: output://manage_ruleset/", "REQ-004 truncation pointer keyed by the registered tool name");
    const uri = s.match(/output:\/\/manage_ruleset\/\d+/)?.[0];
    if (!uri) throw new Error("REQ-004: no output uri");
    const full = await proto(p, "resources/read", { uri });
    assertContains(full, "Fireball", "REQ-179 output:// full content under the producing badge");
    // (2) a different badge cannot read the payload, and the refusal is the
    // same non-disclosing body an evicted pointer returns (REQ-179c, REQ-445).
    await call(p, "set_badge", { badge: "player" });
    const denied = await proto(p, "resources/read", { uri });
    assertContains(denied, "[ERROR] [NOT_FOUND]", "REQ-179c Player read of a GM payload is refused");
    assertNotContains(denied, "Fireball", "REQ-179c refusal does not disclose payload content");
    await call(p, "set_badge", { badge: "none" });
    const editor = await proto(p, "resources/read", { uri });
    assertContains(editor, "Fireball", "REQ-179c Editor reads any payload");
    await kill(p);

    // (3) truncation is measured in UTF-8 bytes, not UTF-16 length: 60 CJK
    // characters are 60 code units but 180 bytes, so a 150-byte limit cuts.
    const p2 = await boot({ TTRPG_OUTPUT_LIMIT: "150" });
    await call(p2, "manage_novel", { action: "create", name: "bytes" });
    await call(p2, "set_badge", { badge: "none" });
    await call(p2, "manage_world", { action: "create_room", name: "CJK", description: "火".repeat(60) });
    const look = await call(p2, "run_command", { action: "execute", command: "look" });
    assertContains(look, "output://run_command/", "REQ-180b byte-length truncation");
    await kill(p2);

    // (4) every tool result passes the channel, not only ruleset surfaces.
    const p3 = await boot({ TTRPG_OUTPUT_LIMIT: "100" });
    await call(p3, "manage_novel", { action: "create", name: "chan" });
    await call(p3, "set_badge", { badge: "game_master" });
    const recap = await call(p3, "manage_context", { action: "recap" });
    assertContains(recap, "[truncated — full content: output://manage_context/", "REQ-004 truncation covers every tool result");
    // (5) the structured mirror carries the pointer, not the payload.
    const rawRecap = await callRaw(p3, "manage_context", { action: "recap" });
    const structuredText = String(rawRecap.structuredContent?.text ?? "");
    assertContains(structuredText, "output://manage_context/", "REQ-004 structured mirror is the pointer");
    assertNotContains(structuredText, "# ", "REQ-004 structured mirror is not the payload");
    await kill(p3);

    // (6) eviction: the oldest payload's URI returns the same NOT_FOUND text,
    // naming eviction (REQ-179b).
    const p4 = await boot({ TTRPG_OUTPUT_LIMIT: "100", TTRPG_OUTPUT_SESSION_LIMIT: "1" });
    await call(p4, "manage_novel", { action: "create", name: "evict" });
    await call(p4, "set_badge", { badge: "none" });
    const first = await call(p4, "manage_context", { action: "recap" });
    const firstUri = first.match(/output:\/\/manage_context\/\d+/)?.[0];
    await call(p4, "manage_context", { action: "recap" });
    if (!firstUri) throw new Error("REQ-179b: no first pointer");
    const evicted = await proto(p4, "resources/read", { uri: firstUri });
    assertContains(evicted, "[ERROR] [NOT_FOUND]", "REQ-179b evicted pointer returns NOT_FOUND");
    assertContains(evicted.toLowerCase(), "evict", "REQ-179b eviction message");
    await kill(p4);

    // (7) the context ledger is the store's second reader (REQ-179c).
    const p5 = await boot({ TTRPG_OUTPUT_LIMIT: "100" });
    await call(p5, "manage_novel", { action: "create", name: "ledger" });
    await call(p5, "set_badge", { badge: "game_master" });
    const gmRecap = await call(p5, "manage_context", { action: "recap" });
    const gmUri = gmRecap.match(/output:\/\/manage_context\/\d+/)?.[0];
    if (!gmUri) throw new Error("REQ-179c: no ledger pointer");
    // The ledger exceeds the limit, so read its pointer; the report carries the
    // `last_tool_output` token count of the newest visible payload.
    const ledgerTokens = async (proc: any) => {
      const res = await call(proc, "manage_diagnostics", { action: "context_report" });
      const resUri = res.match(/output:\/\/manage_diagnostics\/\d+/)?.[0];
      const full = resUri ? await proto(proc, "resources/read", { uri: resUri }) : res;
      const payload = full
        .split("\n")
        .filter((line) => !/^> \*\*Source:\*\* `[^`]+`$/.test(line))
        .join("\n")
        .replace(/^\[OK\]\s*/, "");
      const report = JSON.parse(payload);
      return (report.sections ?? []).find((s: any) => s.name === "last_tool_output")?.tokens ?? -1;
    };
    const gmTokens = await ledgerTokens(p5);
    if (!(gmTokens > 0)) throw new Error(`REQ-179c producing-badge ledger counts the last payload (got ${gmTokens})`);
    await call(p5, "set_badge", { badge: "player" });
    const playerTokens = await ledgerTokens(p5);
    if (playerTokens !== 0) throw new Error(`REQ-179c Player ledger omits a GM payload (got ${playerTokens})`);
    void gmUri;
    await kill(p5);

    // (8) REQ-180c — a machine-readable JSON document is delivered intact even
    // when it exceeds the limit (spec_health is ~47 KB at the default limit).
    const p6 = await boot();
    await call(p6, "manage_novel", { action: "create", name: "json" });
    const health = await call(p6, "manage_diagnostics", { action: "health" });
    try { JSON.parse(health); } catch { throw new Error("REQ-180c: spec_health JSON was truncated or altered"); }
    await kill(p6);
  });

  // ── REQ-001b2 error boundary: structural vs semantic (T180) ──
  await test("T180/REQ-001b2: structural parameter errors keep the SDK shape; semantic errors keep the category", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create", name: "t180" });
    const structural = await callRaw(p, "set_badge", { badge: "wizard" });
    const structuralText = (structural.content ?? []).map((c: any) => c?.text ?? "").join("\n");
    if (structural.isError !== true) throw new Error("T180 structural error is not isError");
    if (structural.structuredContent !== undefined) throw new Error("T180 structural error carries a structured result");
    assertContains(structuralText, "MCP error -32602", "T180 structural error keeps the SDK shape");
    if (/\[ERROR\] \[[A-Z_]+\]/.test(structuralText)) throw new Error(`T180 structural error carries a REQ-002 category: ${structuralText.slice(0, 120)}`);
    const semantic = await callRaw(p, "manage_scene", { action: "set", scene_type: "nonsense" });
    const semanticText = (semantic.content ?? []).map((c: any) => c?.text ?? "").join("\n");
    assertContains(semanticText, "[ERROR] [NOT_FOUND]", "T180 semantic error keeps the category and its enumeration");
    assertContains(semanticText, "Valid values:", "T180 semantic error enumerates valid values");
    await kill(p);
  });

  // ── REQ-001b1 error boundary: every tool-level error is isError ──
  await test("T180/REQ-001b1: every [ERROR] result carries isError", async () => {
    seedRuleset();
    const p = await boot();
    await call(p, "manage_novel", { action: "create", name: "t783", ruleset: "wave1test" });
    await call(p, "set_badge", { badge: "game_master" });
    const cases: [string, string, any][] = [
      ["returned err() (ruleset lookup)", "wave1test_lookup_spell", { key: "no-such-spell" }],
      ["returned err() (host tool)", "manage_npc", { action: "get", name: "does-not-exist" }],
      ["raw() [ERROR] (parser)", "run_command", { action: "execute", command: "go north" }],
      ["structural (SDK -32602)", "set_badge", { badge: "wizard" }],
    ];
    for (const [label, name, args] of cases) {
      const r = await callRaw(p, name, args);
      const text = (r.content ?? []).map((c: any) => c?.text ?? "").join("\n");
      const isErrorEnvelope = /^\s*\[ERROR\]/.test(text) || /MCP error -32602/.test(text);
      if (!isErrorEnvelope) throw new Error(`T783 ${label}: case did not produce an error result: ${text.slice(0, 120)}`);
      if (r.isError !== true) throw new Error(`T783 ${label}: error result is not isError`);
    }
    await kill(p);
  });

  // ── REQ-548c structured dispatcher refusal (retired alias) ──
  await test("T180b/REQ-548c: a dispatcher refusal carries a structured result", async () => {
    const p = await boot();
    const r = await callRaw(p, "resolve_fate", { action: "roll" });
    if (r.isError !== true) throw new Error("T180b dispatcher refusal is not isError");
    const sc = r.structuredContent;
    if (!sc || sc.status !== "ERROR" || sc.category !== "NOT_FOUND") throw new Error(`T180b structured refusal missing: ${JSON.stringify(sc)}`);
    if (!sc.corrective_action) throw new Error("T180b refusal carries no corrective_action");
    await kill(p);
  });

  // ── REQ-194 anchor determinism (unit-level, same function the server uses) ──
  await test("T236/REQ-194: anchor derivation determinism, CJK, explicit id, duplicates", async () => {
    const seen = new Set<string>();
    if (deriveAnchor("Spells > Level 3 > Fireball", undefined, seen) !== "spells-level-3-fireball") throw new Error("basic derivation failed");
    if (deriveAnchor("Spells > Level 3 > Fireball", undefined, seen) !== "spells-level-3-fireball-1") throw new Error("duplicate -1 failed");
    if (deriveAnchor("角色介绍", undefined, seen) !== "角色介绍") throw new Error("CJK preservation failed");
    if (deriveAnchor("Keeper Secrets {#secrets}", undefined, seen) !== "secrets") throw new Error("explicit id override failed");
    if (deriveAnchor("*Keeper only* The Door", undefined, seen) !== "the-door") throw new Error("role-scoping strip failed");
    if (deriveAnchor("_GM only_ The Door", undefined, new Set<string>()) !== "the-door") throw new Error("underscore role-scoping strip failed");
    if (deriveAnchor("_GM only_, The Door", undefined, new Set<string>()) !== "the-door") throw new Error("underscore marker before punctuation failed");
    if (deriveAnchor("set_active_state", undefined, new Set<string>()) !== "setactivestate") throw new Error("identifier underscore must stay off the marker path");
    if (deriveAnchor("A & B — C", undefined, seen) !== "a-b-c") throw new Error("punctuation strip failed");
    passed++;
  });

  // ── REQ-659 slug derivation (unit-level, same helpers the server uses) ──
  await test("T787/REQ-659: slug derivation — reserved stems, fallback, ceiling, determinism", async () => {
    if (deriveSlug("CON") !== "con-1") throw new Error("reserved stem CON not remapped");
    if (deriveSlug("aux") !== "aux-1") throw new Error("reserved stem aux not remapped");
    if (deriveSlug("COM1") !== "com1-1") throw new Error("reserved stem COM1 not remapped");
    if (deriveSlug("My Novel!") !== "my-novel") throw new Error("core derivation failed");
    if (deriveSlug("!!!") !== "novel") throw new Error("punctuation-only name did not fall back");
    if (deriveSlug("CON") !== deriveSlug("CON")) throw new Error("derivation is not deterministic");
    if (!isReservedSlugStem("con")) throw new Error("literal reserved stem not detected");
    if (isReservedSlugStem("con-1")) throw new Error("a produced suffixed slug must be admissible");
    const shortDir = "/tmp/slug-short";
    const longDir = "/" + "x".repeat(200);
    const longName = "a".repeat(300);
    const shortFit = fitSlug(deriveSlug(longName), shortDir);
    const longFit = fitSlug(deriveSlug(longName), longDir);
    if (shortFit !== fitSlug(deriveSlug(longName), shortDir)) throw new Error("fitSlug is not deterministic");
    if (join(longDir, "novels", `${longFit}.json`).length > SLUG_PATH_CEILING) throw new Error("ceiling not enforced");
    if (shortFit === longFit) throw new Error("fit must depend on the data directory the rule measures");
    for (const value of [shortFit, longFit, deriveSlug("CON"), deriveSlug("!!!")]) {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) throw new Error(`slug is not safe: ${value}`);
      if (isReservedSlugStem(value)) throw new Error(`fitted slug collapsed to a reserved stem: ${value}`);
    }

    // Wiring: the helper is what create and rename use, and admission refuses a
    // pack slug this build would never derive.
    const inbox = join(DATA_DIR, "inbox");
    mkdirSync(inbox, { recursive: true });
    const p = await boot();
    await call(p, "set_badge", { badge: "game_master" });
    const created = await call(p, "manage_novel", { action: "create", name: "CON" });
    if (!/con-1/.test(created)) throw new Error(`create did not remap a reserved name: ${created}`);
    const renamed = await call(p, "manage_novel", { action: "rename", new_slug: "CON" });
    if (!/con-1/.test(renamed)) throw new Error(`rename did not remap a reserved slug: ${renamed}`);
    writeFileSync(join(inbox, "reserved.json"), JSON.stringify({ slug: "con", name: "Reserved" }));
    const refused = await callRaw(p, "manage_artifact", { action: "install", kind: "novel", source: "reserved.json" });
    const refusedText = (refused.content ?? []).map((x: any) => x?.text ?? "").join("\n");
    if (!/INVALID_INPUT/.test(refusedText) || !/reserved device name/.test(refusedText)) {
      throw new Error(`admission did not refuse a reserved slug: ${refusedText}`);
    }
    writeFileSync(join(inbox, "overlong.json"), JSON.stringify({ slug: "a".repeat(260), name: "Overlong" }));
    const longRefused = await callRaw(p, "manage_artifact", { action: "install", kind: "novel", source: "overlong.json" });
    const longText = (longRefused.content ?? []).map((x: any) => x?.text ?? "").join("\n");
    if (!/INVALID_INPUT/.test(longText) || !/240 characters/.test(longText)) {
      throw new Error(`admission did not refuse an over-length slug: ${longText}`);
    }
    await kill(p);
    passed++;
  });

  // ── REQ-061 source quoting + REQ-280 ruleset-free null anchor ──
  await test("T48/REQ-061 + T329/REQ-280: source quoting and ruleset-free null source_anchor", async () => {
    seedRuleset();
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w1f" });
    await call(p, "set_badge", { badge: "game_master" });
    // Ruleset-free novel with installed rulesets: search reports no binding.
    const rf = await call(p, "manage_ruleset", { action: "search",  query: "nothing" });
    assertContains(rf, "No ruleset selected", "REQ-280 ruleset-free no source anchor path");
    await call(p, "manage_novel", { action: "create",  name: "w1g", ruleset: "wave1test" });
    const g = await call(p, "manage_ruleset", { action: "search",  query: "fireball" });
    assertContains(g, "source_anchor", "REQ-280 source_anchor field present");
    assertContains(g, "---", "REQ-061 source block present");
    await kill(p);
  });

  // ── REQ-106 spec repo URL + REQ-413/414/415 catalog surfaces ──
  await test("T105/REQ-106 + T486/REQ-413 + T487/REQ-414 + T488/REQ-415: spec_health surfaces", async () => {
    const p = await boot({ TTRPG_SPEC_REPO_URL: "https://example.com/spec" });
    await call(p, "manage_novel", { action: "create",  name: "w1h" });
    const health = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    assertContains(JSON.stringify(health.spec_repo_url), "example.com", "REQ-106 spec_repo_url");
    if (!("catalog_verbosity" in health)) throw new Error("REQ-415 catalog_verbosity missing");
    if (!("action_discriminators" in health)) throw new Error("REQ-413 action_discriminators missing");
    if (!("nested_input_counts" in health)) throw new Error("REQ-414 nested_input_counts missing");
    if (typeof health.tool_parameter_counts?.manage_character !== "number") throw new Error("REQ-408 param counts missing");
    // REQ-408 (amended, per-action): action-discriminator tools are evaluated on
    // their required-per-action parameters, not the union of optional fields.
    if (health.parameter_ceiling_exceeded === true) {
      throw new Error("REQ-408 per-action ceiling exceeded");
    }
    if ((health.tool_required_param_counts?.manage_character ?? 0) > health.parameter_ceiling) {
      throw new Error(`REQ-408 per-action ceiling exceeded: character requires ${health.tool_required_param_counts?.manage_character} > ${health.parameter_ceiling}`);
    }
    const intro = await proto(p, "prompts/get", { name: "intro" });
    assertContains(intro, "example.com", "REQ-106 intro pointer");
    passed++;
    await kill(p);
  });

  // ── REQ-057/059/183 lookup enumeration + REQ-112 cross-references ──
  await test("T39/REQ-057 + T39a/REQ-059 + T39b/REQ-183 + T115/REQ-112: lookup NOT_FOUND enumeration and cross-refs", async () => {
    seedRuleset();
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w1i", ruleset: "wave1test" });
    await call(p, "set_badge", { badge: "game_master" });
    const nf = await call(p, "wave1test_lookup_spell", { key: "fireballx" });
    assertContains(nf, "Valid values: Fireball, Goblin", "REQ-057/059/183 NOT_FOUND enumeration");
    assertContains(nf, "Did you mean 'Fireball'?", "REQ-002 did-you-mean hint");
    const okLookup = await call(p, "wave1test_lookup_spell", { key: "fireball" });
    assertContains(okLookup, "cross_references", "REQ-112 cross-reference discovery");
    passed++;
    await kill(p);
  });

  // ── REQ-078 session zero + REQ-138 prompt health + REQ-139/169/269 ──
  await test("T124/REQ-078: session zero has all 8 sections and model-derived creation", async () => {
    seedRuleset();
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w1j", ruleset: "wave1test" });
    const sz = await proto(p, "prompts/get", { name: "session_zero" });
    for (const s of ["## 1.", "## 2.", "## 3.", "## 4.", "## 5.", "## 6.", "## 7.", "## 8."]) {
      if (!sz.includes(s)) throw new Error(`session_zero missing ${s}`);
    }
    for (const term of ["Human", "Elf", "Warrior", "Scholar", "Might", "Grace", "Wits", "standard", "planned", "Starting equipment"]) {
      if (!sz.includes(term)) throw new Error(`session_zero §4 missing model term "${term}"`);
    }
    passed++;
    await kill(p);
  });

  // ── T141/REQ-127 — ruleset-native personality constructs ──
  await test("T141/REQ-127: session_zero uses native personality constructs when present", async () => {
    seedRuleset();
    const p = await boot();
    await call(p, "manage_novel", { action: "create", name: "w1native", ruleset: "wave1test" });
    const sz = await proto(p, "prompts/get", { name: "session_zero" });
    for (const term of ["Traits", "Ideals", "Bonds", "Flaws"]) {
      if (!sz.includes(term)) throw new Error(`session_zero missing native construct "${term}"`);
    }
    await kill(p);
    passed++;
  });

  await test("T141/REQ-127: ruleset without native constructs uses Holonovel field names only", async () => {
    seedSecondRuleset();
    const p = await boot();
    await call(p, "manage_novel", { action: "create", name: "w1plain", ruleset: "wave2test" });
    const sz = await proto(p, "prompts/get", { name: "session_zero" });
    if (sz.includes("Traits") || sz.includes("Ideals") || sz.includes("Bonds") || sz.includes("Flaws")) {
      throw new Error("session_zero invented native constructs for a ruleset without them");
    }
    passed++;
    await kill(p);
    rmSync(join(DATA_DIR, "rulesets", "wave2test"), { recursive: true, force: true });
  });

  // ── T49/T50/T259/REQ-063 — intro names the package and its sourcebooks ──
  await test("T49/T50/T259/REQ-063: intro is model-derived, sourced, and within 300 words", async () => {
    const iso = mkdtempSync(join(tmpdir(), "wave1-intro-"));
    const p = await boot({ TTRPG_DATA_DIR: iso });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_ruleset", { action: "install", slug: "wave1test", manifest: RULESET_PKG.manifest, index: RULESET_PKG.index, model: RULESET_PKG.model, tools: RULESET_PKG.tools, resources: [], prompts: RULESET_PKG.prompts });
    await call(p, "manage_novel", { action: "create", name: "w1intro", ruleset: "wave1test" });
    const intro = await proto(p, "prompts/get", { name: "intro" });
    for (const term of ["Wave1 Test Ruleset", "Wave1 Test Ruleset — a fixture for prompt composition.", "wave1test"]) {
      if (!intro.includes(term)) throw new Error(`intro missing "${term}"`);
    }
    const words = intro.trim().split(/\s+/).length;
    if (words > 300) throw new Error(`intro is ${words} words (REQ-063 cap 300)`);
    for (const action of ["Create a world", "Run the setup guide", "Choose your role", "Enter the story"]) {
      if (!intro.includes(action)) throw new Error(`intro missing next action "${action}"`);
    }
    await kill(p);
    rmSync(iso, { recursive: true, force: true });
    passed++;
  });

  // ── T155/REQ-023 — run_workflow derives from live action classifications ──
  await test("T155/REQ-023: run_workflow maps intents from live action classifications", async () => {
    const p = await boot();
    const wf = await proto(p, "prompts/get", { name: "run_workflow", arguments: { intent: "look around the room" } });
    if (!wf.includes("- **")) throw new Error("run_workflow has no derived category lines");
    if (!wf.includes("manage_context")) throw new Error("run_workflow does not name a live registered tool");
    if (wf.includes("combat (init/advance/end)")) throw new Error("run_workflow still uses the hardcoded category fallback");
    await kill(p);
    passed++;
  });

  // ── T74a/REQ-089e/f — novel setup authoring phase + completion writer ──
  await test("T74a/REQ-089: novel_setup four steps, authoring, and completion writer", async () => {
    let p = await boot();
    await call(p, "manage_novel", { action: "create", name: "w1tz" });
    const setup = await proto(p, "prompts/get", { name: "novel_setup" });
    for (const s of ["## Step 1 — Story source", "## Step 2 — Author the world", "## Step 3 — Characters", "## Step 4 — Session zero"]) {
      if (!setup.includes(s)) throw new Error(`novel_setup missing "${s}"`);
    }
    await call(p, "set_badge", { badge: "game_master" });
    const done = await call(p, "manage_novel", { action: "complete_session_zero" });
    if (!/complete/i.test(done)) throw new Error(`complete_session_zero failed: ${done.slice(0, 200)}`);
    const brief = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(brief, "Session zero: [✓]", "REQ-089f briefing marker");
    await call(p, "manage_archive", { action: "clone", source_slug: "w1tz", new_name: "w1tz-copy" });
    const cloneFile = JSON.parse(readFileSync(join(DATA_DIR, "novels", "w1tz-copy.json"), "utf8"));
    if (cloneFile.session_zero_completed !== true) throw new Error("clone dropped session_zero_completed (REQ-089c)");
    await kill(p);
    p = await boot();
    await call(p, "manage_novel", { action: "resume", slug: "w1tz" });
    await call(p, "set_badge", { badge: "game_master" });
    const brief2 = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(brief2, "Session zero: [✓]", "REQ-089f persists across restart");
    passed++;
    await kill(p);
  });

  await test("T152/REQ-138 + T153/REQ-139 + T204/REQ-169 + T289/REQ-269: spec_health reporting surfaces", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w1k" });
    const health = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    if (!Array.isArray(health.prompt_health) || health.prompt_health.length === 0) throw new Error("REQ-138 prompt_health empty");
    const hostNames = ["intro", "badge_briefing", "narrate", "session_zero", "novel_setup", "run_workflow"];
    for (const ph of health.prompt_health) {
      if (!("name" in ph) || !("within" in ph) || !("stale_references" in ph)) throw new Error("REQ-138 prompt_health shape");
      if (!hostNames.includes(ph.name)) continue;
      if (ph.presence !== "present") throw new Error(`REQ-138 '${ph.name}' presence ${ph.presence}`);
      if (!(ph.length > 0)) throw new Error(`REQ-138 '${ph.name}' length not measured`);
      if (!Array.isArray(ph.stale_references) || ph.stale_references.length !== 0) {
        throw new Error(`REQ-138 '${ph.name}' stale refs: ${(ph.stale_references ?? []).join(",")}`);
      }
    }
    // REQ-138b — the health read renders prompts without mutating state.
    const repeated = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    if (JSON.stringify(repeated.prompt_health) !== JSON.stringify(health.prompt_health)) {
      throw new Error("REQ-138 prompt_health changed between identical reads");
    }
    // REQ-138a (D2b) — user-authored Novel text is data, not a prompt reference.
    await call(p, "manage_novel", { action: "create", name: "manage_dragon", description: "open_the_gate awaits." });
    const withUserData = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    for (const ph of (withUserData.prompt_health ?? []).filter((x: any) => hostNames.includes(x.name))) {
      if (ph.stale_references.length !== 0) throw new Error(`REQ-138 user data leaked into '${ph.name}': ${ph.stale_references.join(",")}`);
    }
    if (!Array.isArray(health.resource_uris) || health.resource_uris.length === 0) throw new Error("REQ-139 resource_uris empty");
    for (const ru of health.resource_uris) {
      if (!("uri" in ru) || !("presence" in ru)) throw new Error("REQ-139 resource_uris shape");
      if (ru.presence === "present" && typeof ru.name !== "string") throw new Error(`REQ-139 '${ru.uri}' present without a registration name`);
    }
    // REQ-139 — live-only host entries outside the REQ-022 catalog are listed,
    // and a catalog template is present when its concrete registrations are.
    if (!health.resource_uris.some((ru: any) => ru.uri === "holonovel://tool-groups")) throw new Error("REQ-139 live-only host entry missing");
    if (!health.resource_uris.some((ru: any) => ru.uri === "ruleset://{slug}/{anchor}")) throw new Error("REQ-139 live template missing");
    const antiSlop = health.resource_uris.find((ru: any) => ru.uri === "guidance://{badge}/anti-slop");
    if (!antiSlop || antiSlop.presence !== "present") throw new Error("REQ-139 concrete template instances not recognised");
    if (health.resource_count !== health.resource_uris.filter((ru: any) => ru.presence === "present").length) {
      throw new Error("REQ-139 resource_count disagrees with resource_uris");
    }
    // REQ-138a/REQ-139 — install adds a declared resource and a prompt that
    // names an unregistered tool reports it; a live name stays clean.
    const healthPkg: any = {
      manifest: { slug: "healthres", name: "Health Resources", host_version: "2026.10.20", package_format: PACKAGE_FORMAT, content_hash: "TBD", built_at: "2026-10-20", counts: { index: 0 } },
      index: [],
      model: { concepts: {}, tables: {}, generation_tables: {} },
      tools: [],
      resources: [
        { name: "runtime_entry", uri: "runtime://entry", title: "Runtime Entry", mimeType: "text/plain", text: "runtime resource text" },
        { name: "dup_entry", uri: "runtime://dup-a", title: "Dup A", mimeType: "text/plain", text: "a" },
        { name: "dup_entry", uri: "runtime://dup-b", title: "Dup B", mimeType: "text/plain", text: "b" },
      ],
      prompts: [
        { name: "healthref_missing", title: "Missing Reference", text: "Use manage_absent_tool to continue." },
        { name: "healthref_live", title: "Live Reference", text: "Use manage_context to continue." },
      ],
    };
    healthPkg.manifest.content_hash = contentHash(healthPkg);
    assertContains(await call(p, "manage_ruleset", { action: "install", slug: "healthres", manifest: healthPkg.manifest, index: healthPkg.index, model: healthPkg.model, tools: healthPkg.tools, resources: healthPkg.resources, prompts: healthPkg.prompts }), "installed", "health package installed");
    const pkgHealth = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    const missingRef = (pkgHealth.prompt_health ?? []).find((x: any) => x.name === "healthref_missing");
    if (!missingRef || !missingRef.stale_references.includes("manage_absent_tool")) throw new Error("REQ-138 stale reference not reported");
    const liveRef = (pkgHealth.prompt_health ?? []).find((x: any) => x.name === "healthref_live");
    if (!liveRef || liveRef.stale_references.length !== 0) throw new Error("REQ-138 registered reference reported stale");
    const installedUri = (pkgHealth.resource_uris ?? []).find((x: any) => x.uri === "runtime://entry");
    if (!installedUri || installedUri.presence !== "present" || installedUri.name !== "pkg:healthres:runtime_entry" || installedUri.mime_type !== "text/plain") {
      throw new Error(`REQ-139 installed resource entry: ${JSON.stringify(installedUri)}`);
    }
    const unregistered = (pkgHealth.resource_uris ?? []).find((x: any) => x.uri === "runtime://dup-b");
    if (!unregistered || unregistered.presence !== "absent") throw new Error(`REQ-139 declared-unregistered URI: ${JSON.stringify(unregistered)}`);
    assertContains(await call(p, "manage_ruleset", { action: "remove", slug: "healthres" }), "removed", "health package removed");
    const afterRemove = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    if ((afterRemove.resource_uris ?? []).some((x: any) => x.uri === "runtime://entry")) throw new Error("REQ-139 removed package resource still reported");
    if ((afterRemove.prompt_health ?? []).some((x: any) => x.name === "healthref_missing")) throw new Error("REQ-138 removed package prompt still reported");
    if (!health.audit_chain || health.audit_chain.valid !== true) throw new Error("REQ-169 audit_chain missing/valid");
    if (!health.safety_protocols?.state_loss) throw new Error("REQ-269 safety_protocols missing");
    passed++;
    await kill(p);
  });

  // ── Wave 3: §5.5 Badges & Access ──
  await test("T9/REQ-031 + T147/REQ-133: badge activation and forbidden-call audit", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w3a" });
    const s = await call(p, "set_badge", { badge: "game_master" });
    assertContains(s, "[OK]", "REQ-031 badge activation");
    await call(p, "set_badge", { badge: "player" });
    const fb = await call(p, "manage_npc", { action: "create",  name: "Denied" });
    assertContains(fb, "[FORBIDDEN]", "REQ-032 player GM gate");
    await call(p, "set_badge", { badge: "game_master" });
    const audit = await proto(p, "resources/read", { uri: "audit://novel" });
    assertContains(audit, "npc", "REQ-133 forbidden call audited");
    assertContains(audit, "boundary", "REQ-133 boundary marker");
    passed++;
    await kill(p);
  });

  // ── T44 — REQ-032b Player → GM → Player cycle and the Editor's ungated surface ──
  await test("T44/REQ-032b: Player boundary cycle, GM restore, and Editor no-gating", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create", name: "t44-cycle" });
    await call(p, "manage_lore", { action: "set_secret", key: "gm_only", content: "TOPSECRET-BODY" });
    await call(p, "set_badge", { badge: "player" });
    const denied = await call(p, "manage_npc", { action: "create", name: "Denied" });
    assertContains(denied, "[FORBIDDEN]", "REQ-032b Player refusal");
    assertContains(denied, "set_badge", "REQ-032b refusal names the corrective action");
    assertNotContains(denied, "TOPSECRET-BODY", "REQ-032b no hidden content in the refusal");
    await call(p, "set_badge", { badge: "game_master" });
    assertContains(await call(p, "manage_npc", { action: "create", name: "Allowed" }), "[OK]", "REQ-032b GM succeeds");
    await call(p, "set_badge", { badge: "player" });
    assertContains(await call(p, "manage_npc", { action: "create", name: "DeniedAgain" }), "[FORBIDDEN]", "REQ-032b switching back re-applies the gate");
    await call(p, "set_badge", { badge: "none" });
    assertContains(await call(p, "manage_npc", { action: "create", name: "EditorAllowed" }), "[OK]", "REQ-032b Editor badge is ungated");
    passed++;
    await kill(p);
  });

  // ── T8 — REQ-040c/040d badge-switch audit and undo inertness ──
  await test("T8/REQ-040c/REQ-040d: badge switches record both badges and are not history steps", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create", name: "t8" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_scene", { action: "set", description: "before" });
    await call(p, "manage_scene", { action: "set", description: "switch-target" });
    await call(p, "set_badge", { badge: "player" });
    await call(p, "set_badge", { badge: "game_master" });
    const audit = await proto(p, "resources/read", { uri: "audit://novel" });
    const switches = audit.split("\n").filter((l: string) => l.includes("set_badge"));
    if (switches.length !== 3) throw new Error(`T8 expected 3 set_badge entries, got ${switches.length}`);
    assertContains(switches[1], '"from":"game_master"', "T8 old badge recorded");
    assertContains(switches[1], '"to":"player"', "T8 new badge recorded");
    const undone = await call(p, "manage_history", { action: "undo" });
    assertContains(undone, "[OK]", "T8 undo after switches");
    // I7/REQ-196h — the undo names the mutation it reversed, not the badge
    // switches that followed it.
    assertContains(undone, "scene-transition", "T8 undo names the reversed mutation");
    assertNotContains(undone, "set_badge", "T8 undo does not name a badge switch");
    const history = JSON.stringify(JSON.parse(await proto(p, "resources/read", { uri: "scene://history?format=json" })));
    assertNotContains(history, "switch-target", "T8 undo reversed the mutation, not a switch");
    const brief = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(brief, "GAME_MASTER", "T8 badge unchanged by undo");
    await kill(p);
  });

  await test("T150/REQ-136: editor badge briefing (no novel) lists Novels + intro pointer", async () => {
    const p = await boot();
    const brief = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(brief, "Editor Briefing", "REQ-136 editor orientation");
    assertContains(brief, "intro prompt", "REQ-136 intro pointer");
    passed++;
    await kill(p);
  });

  await test("T257/REQ-216: GM-only generation table filtered under Player", async () => {
    seedRuleset();
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w3b", ruleset: "wave1test" });
    await call(p, "set_badge", { badge: "player" });
    const roll = await call(p, "resolve_mechanic", { action: "roll",  table: "secret_table" });
    assertContains(roll, "[FORBIDDEN]", "REQ-216 player table filtered");
    assertNotContains(roll, "hidden", "REQ-216 table content not revealed");
    await call(p, "set_badge", { badge: "game_master" });
    const gmRoll = await call(p, "resolve_mechanic", { action: "roll",  table: "secret_table" });
    assertContains(gmRoll, "Roll:", "REQ-216 GM sees table result");
    passed++;
    await kill(p);
  });

  await test("T262/REQ-220 + T265/REQ-223: POV directive and pov mode control", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w3c" });
    await call(p, "set_badge", { badge: "player" });
    await call(p, "manage_character", { action: "create",  name: "PovChar" });
    await call(p, "manage_character", { action: "set_active",  entity_id: "character_01", pov: "omniscient" });
    const brief1 = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(brief1, "POV: none — narration is omniscient", "REQ-223 omniscient marker");
    await call(p, "manage_character", { action: "set_active",  entity_id: "character_01", pov: "character" });
    const brief2 = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(brief2, "Describe the scene through PovChar's eyes", "REQ-220 character POV");
    passed++;
    await kill(p);
  });

  await test("T348/REQ-304: TTRPG_AI_ROLE locks orientation", async () => {
    const p = await boot({ TTRPG_AI_ROLE: "player" });
    await call(p, "manage_novel", { action: "create",  name: "w3d" });
    await call(p, "set_badge", { badge: "game_master" });
    const brief = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(brief, "[anti-slop]", "REQ-304 anti-slop present under forced role");
    passed++;
    await kill(p);
  });

  await test("T349/REQ-305+REQ-032c: observer mode read-only", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w3e" });
    const s = await call(p, "set_badge", { badge: "observer" });
    assertContains(s, "read-only spectator mode", "REQ-305 observer mode");
    const fb = await call(p, "manage_npc", { action: "create",  name: "No" });
    assertContains(fb, "[FORBIDDEN]", "REQ-305 observer mutating call forbidden");
    const help = await call(p, "manage_context", { action: "discover" });
    assertNotContains(help, "[ERROR]", "REQ-305 observer read-only succeeds");
    passed++;
    await kill(p);
  });

  await test("T151/REQ-032c: observer dispatch gate and badge-filtered metadata", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create", name: "t151c" });
    await call(p, "set_badge", { badge: "observer" });
    const tools = ((await send(p, { method: "tools/list", params: {} })).result?.tools ?? []).map((t: any) => t.name);
    if (tools.includes("manage_scene")) throw new Error("observer tools/list leaked manage_scene");
    if (!tools.includes("take_turn") || !tools.includes("set_badge")) throw new Error("observer tools/list is missing read tools");
    const denied = await call(p, "manage_scene", { action: "set", description: "x" });
    if (!denied.includes("[FORBIDDEN]")) throw new Error("observer mutating action was not refused: " + denied.slice(0, 120));
    const closed = await call(p, "close_session", {});
    if (!closed.includes("[FORBIDDEN]")) throw new Error("observer close_session was not refused");
    const audit = await proto(p, "resources/read", { uri: "audit://novel" });
    const boundaries = (audit.match(/BOUNDARY_VIOLATION/g) ?? []).length;
    if (boundaries < 2) throw new Error(`expected >=2 boundary entries, got ${boundaries}`);
    await call(p, "set_badge", { badge: "game_master" });
    const gmPrompts = ((await send(p, { method: "prompts/list", params: {} })).result?.prompts ?? []).map((x: any) => x.name).sort();
    await call(p, "set_badge", { badge: "player" });
    const playerPrompts = ((await send(p, { method: "prompts/list", params: {} })).result?.prompts ?? []).map((x: any) => x.name).sort();
    for (const n of playerPrompts) if (!gmPrompts.includes(n)) throw new Error(`player prompt '${n}' missing from GM list`);
    const workflow = await proto(p, "prompts/get", { name: "run_workflow", arguments: { intent: "look around the room" } });
    if (workflow.includes("manage_world") || workflow.includes("manage_story")) throw new Error("run_workflow leaked a GM-only tool to Player");
    await kill(p);
  });

  // ── REQ-281 narrative threads section token ──
  await test("T330/REQ-281: narrative_threads section renders in briefing", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w3f" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_countdown", { action: "set",  name: "Doom", ticks: 3 });
    await call(p, "manage_npc", { action: "create",  name: "Grumpy", disposition: "hostile" });
    // REQ-281b — thread sources for the Player filter: two characters with one
    // bond each, an unresolved decision, and a shared plus a GM-scope vow.
    await call(p, "manage_character", { action: "create", name: "Mira" });
    await call(p, "manage_character", { action: "create", name: "Tov" });
    const ents = JSON.parse(await proto(p, "resources/read", { uri: "entities://?format=json" }));
    const ids = Object.keys(ents);
    await call(p, "manage_character", { action: "set_active", entity_id: ids[0] });
    await storyRecord(p, { action: "record", type: "bond", entry: "Mira owes the ferryman" });
    await call(p, "manage_character", { action: "set_active", entity_id: ids[1] });
    await storyRecord(p, { action: "record", type: "bond", entry: "Tov owes the guild" });
    await storyRecord(p, { action: "record", type: "decision", entry: "The bridge collapses" });
    await call(p, "manage_vow", { action: "set", name: "Shared Oath", description: "Oath to the ferryman", difficulty: "troublesome", scope: "shared", parties: [ids[0]] });
    await call(p, "manage_vow", { action: "set", name: "Secret Oath", description: "Oath kept from the party", difficulty: "troublesome", scope: "game_master" });
    // REQ-356 — a vow-lore coupling advisory, GM/observer guidance.
    await call(p, "manage_lore", { action: "set", key: "oath_lore", content: "Oaths bind the living and the dead", triggers: ["oath"] });
    const brief = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(brief, "Countdown: Doom", "REQ-281 countdown in threads");
    assertContains(brief, "Grumpy (hostile)", "REQ-281 NPC disposition in threads");
    assertContains(brief, "Unresolved: The bridge collapses", "REQ-281 unresolved decision in threads");
    assertContains(brief, "Promise: Tov owes the guild", "REQ-281 bond in threads");
    assertContains(brief, "Vow: Secret Oath", "REQ-289 GM vow in threads");
    assertContains(brief, "Vow countdown suggestion:", "REQ-322a suggestion in threads");
    assertContains(brief, "[vow-relevant] oath_lore", "REQ-356 coupling advisory in threads");
    // REQ-281b/REQ-281c — the Player leg keeps own-entity bonds and shared-scope
    // content only; decisions, dispositions, advisories, and the GM vow are out.
    await call(p, "manage_character", { action: "set_active", entity_id: ids[0] });
    await call(p, "set_badge", { badge: "player" });
    const player = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(player, "Promise: Mira owes the ferryman", "REQ-281b Player sees the own-entity bond");
    assertContains(player, "Countdown: Doom", "REQ-281b Player sees the shared countdown");
    assertContains(player, "Vow: Shared Oath", "REQ-289e Player sees the shared vow");
    assertNotContains(player, "Promise: Tov owes the guild", "REQ-281b Player does not see another entity's bond");
    assertNotContains(player, "Unresolved: The bridge collapses", "REQ-109c3 Player does not see the story-journal decision");
    assertNotContains(player, "Grumpy (hostile)", "REQ-281b Player does not see NPC dispositions");
    assertNotContains(player, "Vow: Secret Oath", "REQ-289e Player does not see the GM-scope vow");
    assertNotContains(player, "Vow countdown suggestion:", "REQ-322a Player does not see the GM suggestion");
    assertNotContains(player, "[vow-relevant] oath_lore", "REQ-356 Player does not see the coupling advisory");
    assertContains(player, "### Narrative threads", "REQ-281b Player renders the section");
    // REQ-281c — an empty Player surface renders the marker, not a missing section.
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_novel", { action: "create", name: "w3f-empty" });
    await call(p, "set_badge", { badge: "player" });
    const empty = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(empty, "### Narrative threads", "REQ-281c Player renders the empty section");
    assertContains(empty, "[No unresolved threads.]", "REQ-281c empty-state marker");
    passed++;
    await kill(p);
  });

  // ── Wave 4: §5.6 State/lifecycle + §5.9 ──
  await test("T216/REQ-176 + T217/REQ-177 + T219/REQ-178 + T220/REQ-074c: entity/roster lifecycle", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w4a" });
    await call(p, "manage_character", { action: "create",  name: "R1", species: "Elf", stage_to_roster: true });
    await call(p, "set_badge", { badge: "game_master" });
    const lst = await call(p, "manage_character", { action: "roster_list" });
    assertContains(lst, "character_01", "REQ-178 roster listing id");
    assertContains(lst, "R1", "REQ-178 roster listing name");
    assertContains(lst, "\"race\": \"Elf\"", "REQ-178 race derived from stats");
    assertNotContains(lst, "\"class\"", "REQ-178 class omitted when the ruleset defines none");
    assertNotContains(lst, "\"level\"", "REQ-178 level omitted when the ruleset defines none");
    const byRace = await proto(p, "resources/read", { uri: "roster://race" });
    assertContains(byRace, "Elf", "REQ-178b roster://race groups by race");
    assertContains(byRace, "character_01", "REQ-178b roster://race lists the entry");
    const byClass = await proto(p, "resources/read", { uri: "roster://class" });
    assertContains(byClass, "groups", "REQ-178b roster://class returns the group shape");
    const rm = await call(p, "manage_character", { action: "roster_remove",  roster_id: "character_01" });
    assertContains(rm, "[OK]", "REQ-177 roster removal");
    const rm2 = await call(p, "manage_character", { action: "roster_remove",  roster_id: "character_01" });
    assertContains(rm2, "[NOT_FOUND]", "REQ-177 NOT_FOUND on absent");
    assertContains(rm2, "character_0", "REQ-177 NOT_FOUND enumerates valid roster IDs");

    // REQ-074c — a second import of the same roster character is a per-Novel
    // STATE_CONFLICT naming the existing Novel entity.
    await call(p, "manage_character", { action: "stage",  entity_id: "character_01" });
    const dup = await call(p, "manage_character", { action: "import",  roster_id: "character_01" });
    assertContains(dup, "[STATE_CONFLICT]", "REQ-074c duplicate import is a STATE_CONFLICT");
    assertContains(dup, "Entity already imported as", "REQ-074c hint wording");
    assertContains(dup, "character_01", "REQ-074c conflict names the existing entity");

    // REQ-176a — removal clears the active field and the presence list, so a
    // fresh import is present rather than invisible.
    const entRm = await call(p, "manage_character", { action: "remove",  entity_id: "character_01" });
    assertContains(entRm, "[OK]", "REQ-176 entity removal");
    const reimport = await call(p, "manage_character", { action: "import",  roster_id: "character_01" });
    assertContains(reimport, "[OK]", "REQ-176 re-import after removal creates a fresh copy");
    const party = await proto(p, "resources/read", { uri: "party://current?format=json" });
    assertContains(party, "\"present\": true", "REQ-176a presence cleared, not empty");
    const dup2 = await call(p, "manage_character", { action: "import",  roster_id: "character_01" });
    assertContains(dup2, "[STATE_CONFLICT]", "REQ-074c duplicate by roster source id");
    const empty = await call(p, "manage_character", { action: "roster_remove",  roster_id: "character_01" });
    assertContains(empty, "[OK]", "REQ-177 remove the last roster entry");
    const emptyLst = await call(p, "manage_character", { action: "roster_list" });
    assertContains(emptyLst, "Roster is empty", "REQ-178a empty-state marker");
    passed++;
    await kill(p);
  });

  await test("T137/REQ-076b2: scene history cap reports suppressed entries and a [truncated] marker", async () => {
    const p = await boot({ TTRPG_SCENE_HISTORY_MAX: "2" });
    await call(p, "manage_novel", { action: "create",  name: "w4scenehist" });
    await call(p, "set_badge", { badge: "game_master" });
    for (const description of ["one", "two", "three", "four"]) {
      await call(p, "manage_scene", { action: "set",  description });
    }
    const history = JSON.parse(await proto(p, "resources/read", { uri: "scene://history?format=json" }));
    assertContains(JSON.stringify(history[0]), "[truncated]", "REQ-076b2 truncation marker");
    assertContains(JSON.stringify(history[0]), "suppressed", "REQ-076b2 suppressed count");
    if (history.length !== 3) { failed++; console.error(`FAIL REQ-076b2 cap: expected marker + 2 entries, got ${history.length}`); }
    else passed++;
    await kill(p);
  });

  await test("T258/REQ-217: condition tools with validation and warnings", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w4b" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_character", { action: "create",  name: "Cond" });
    await call(p, "manage_character", { action: "create",  name: "Other" });
    const a = await call(p, "manage_condition", { action: "apply",  entity_id: "character_01", condition: "prone" });
    assertContains(a, "[OK]", "REQ-217 apply");
    const dup = await call(p, "manage_condition", { action: "apply",  entity_id: "character_01", condition: "prone" });
    assertContains(dup, "[WARNING]", "REQ-217 duplicate warning");
    const bad = await call(p, "manage_condition", { action: "apply",  entity_id: "character_01", condition: "not_a_condition" });
    assertContains(bad, "[INVALID_INPUT]", "REQ-217 unknown condition");
    const rem = await call(p, "manage_condition", { action: "remove",  entity_id: "character_01", condition: "prone" });
    assertContains(rem, "[OK]", "REQ-217 remove");
    const rem2 = await call(p, "manage_condition", { action: "remove",  entity_id: "character_01", condition: "prone" });
    assertContains(rem2, "[WARNING]", "REQ-217 remove absent warning");
    // REQ-217b — the Player may condition their own active entity only.
    await call(p, "set_badge", { badge: "player" });
    const selfApply = await call(p, "manage_condition", { action: "apply",  entity_id: "character_01", condition: "prone" });
    assertContains(selfApply, "[OK]", "REQ-217b Player self-apply");
    const selfRemove = await call(p, "manage_condition", { action: "remove",  entity_id: "character_01", condition: "prone" });
    assertContains(selfRemove, "[OK]", "REQ-217b Player self-remove");
    const other = await call(p, "manage_condition", { action: "apply",  entity_id: "character_02", condition: "prone" });
    assertContains(other, "[FORBIDDEN]", "REQ-217b Player other-entity refusal");
    assertContains(other, "character_02", "REQ-217b refusal names the target");
    await call(p, "set_badge", { badge: "observer" });
    const observer = await call(p, "manage_condition", { action: "apply",  entity_id: "character_01", condition: "prone" });
    assertContains(observer, "[FORBIDDEN]", "REQ-217b Observer refusal");
    await call(p, "set_badge", { badge: "game_master" });
    // REQ-217c — both mutations are audited; the no-op warnings are not.
    const audit = await proto(p, "resources/read", { uri: "audit://novel" });
    assertContains(audit, "apply_condition", "REQ-217c apply audited");
    assertContains(audit, "remove_condition", "REQ-217c remove audited");
    const applies = audit.split("\n").filter((l: string) => l.includes("apply_condition"));
    if (applies.length !== 2) throw new Error(`REQ-217c expected 2 apply entries (GM + Player self), got ${applies.length}`);
    passed++;
    await kill(p);
  });

  // ── Invariant gates from the 2026-09-29 playtest matrix ──────────────

  await test("G1/REQ-280: indexed lookup emits a non-null source anchor (id/key separator)", async () => {
    seedRuleset();
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "g1", ruleset: "wave1test" });
    await call(p, "set_badge", { badge: "game_master" });
    const r = await call(p, "wave1test_lookup_spell", { key: "stat_check" });
    let parsed: any;
    try { parsed = JSON.parse(r.split("\n---\n")[0]); } catch { throw new Error("lookup did not return JSON: " + r.slice(0, 200)); }
    // A model entry with no derivable source_file/anchor must keep its own
    // anchor rather than being clobbered to null (the pre-fix regression).
    if (parsed.source_anchor === null || parsed.source_anchor === undefined) {
      throw new Error("source_anchor is null for an indexed entry: " + r.slice(0, 200));
    }
    assertContains(JSON.stringify(parsed.source_anchor), "Stats > Checks", "REQ-280 anchor preserved");
    passed++;
    await kill(p);
  });

  await test("G3/REQ-217: a bound ruleset with no condition list accepts free-form (no D&D leak)", async () => {
    seedRuleset();
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "g3", ruleset: "wave1test" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_character", { action: "create",  name: "G3Char" });
    const r = await call(p, "manage_condition", { action: "apply",  entity_id: "character_01", condition: "panicked" });
    assertContains(r, "[OK]", "REQ-217 free-form condition accepted under a bound ruleset");
    if (r.includes("blinded") || r.includes("charmed")) throw new Error("foreign condition vocabulary leaked: " + r.slice(0, 200));
    passed++;
    await kill(p);
  });

  await test("G4/REQ-200: cross-room object actions are refused (parser/writer scope agree)", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "g4" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_character", { action: "create",  name: "G4Char" });
    await call(p, "manage_world", { action: "create_room",  name: "Alpha", description: "a" });
    await call(p, "manage_world", { action: "create_room",  name: "Beta", description: "b" });
    await call(p, "manage_world", { action: "create_thing",  name: "Sample Case", description: "c", location: "Beta", location_type: "room", openable: true });
    const remote = await call(p, "run_command", { command: "open sample case" });
    if (remote.includes("[OK]")) throw new Error("cross-room open returned [OK]: " + remote.slice(0, 200));
    passed++;
    await kill(p);
  });

  await test("G5/REQ-067: discover renders an example without schema internals", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "g5" });
    await call(p, "set_badge", { badge: "game_master" });
    const help = await call(p, "manage_context", { action: "discover",  query: "story" });
    if (/_def|ZodObject|safeParse|toJSONSchema|ZodOptional/.test(help)) {
      throw new Error("discover leaked schema internals: " + help.slice(0, 200));
    }
    passed++;
    await kill(p);
  });

  await test("G2: every tool result is enveloped, isError, or JSON", async () => {
    seedRuleset();
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "g2", ruleset: "wave1test" });
    await call(p, "set_badge", { badge: "game_master" });
    const samples: [string, any][] = [
      ["manage_diagnostics", { action: "health" }],
      ["wave1test_lookup_spell", { key: "fireball" }],
      ["manage_npc", { action: "get",  name: "does-not-exist" }],
      ["manage_story", { action: "record",  type: "bogus", entry: "x" }],
    ];
    for (const [name, args] of samples) {
      const r = await callRaw(p, name, args);
      const text = (r.content ?? []).map((c: any) => c?.text ?? "").join("\n");
      // Ruleset lookup payloads are JSON (optionally followed by a source
      // block), so accept a JSON-payload lead as a valid non-envelope form.
      const t = text.trimStart();
      const isJsonPayload = t.startsWith("{") || t.startsWith("[");
      const ok = r.isError === true || /^\s*\[[A-Z_]+\]/.test(text) || isJsonPayload;
      if (!ok) throw new Error(`${name}: result is neither enveloped, isError, nor JSON: ${text.slice(0, 120)}`);
      // REQ-001b1 — an [ERROR] envelope is a tool-level error and must carry
      // the protocol-level error flag.
      if (/^\s*\[ERROR\]/.test(text) && r.isError !== true) {
        throw new Error(`${name}: [ERROR] result is not isError: ${text.slice(0, 120)}`);
      }
    }
    passed++;
    await kill(p);
  });

  await test("G7/REQ-125: suggest surfaces the unlock verb on an unlock intent", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "g7s" });
    await call(p, "set_badge", { badge: "game_master" });
    const s = await call(p, "run_command", { action: "suggest",  intent: "unlock the door with my keycard" });
    assertContains(s, "unlock", "suggest includes the unlock verb");
    passed++;
    await kill(p);
  });

  await test("G8/REQ-353: a parser move ticks on_scene_transition countdowns", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "g8" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_character", { action: "create",  name: "G8C" });
    await call(p, "manage_world", { action: "create_room",  name: "Alpha", description: "a" });
    await call(p, "manage_world", { action: "create_room",  name: "Beta", description: "b" });
    await call(p, "manage_world", { action: "create_exit",  direction: "north", room_a: "Alpha", room_b: "Beta" });
    await call(p, "manage_countdown", { action: "set",  name: "Clock", ticks: 3, on_scene_transition: true });
    await call(p, "run_command", { command: "go north" });
    const novel = JSON.parse(readFileSync(join(DATA_DIR, "novels", "g8.json"), "utf-8"));
    const cd = novel?.countdowns?.Clock;
    if (!cd || cd.ticks !== 2) throw new Error(`clock did not tick on parser move: ${JSON.stringify(cd)}`);
    passed++;
    await kill(p);
  });

  await test("G9/REQ-002 + REQ-001b2: argument-schema violations keep the SDK shape, not a REQ-002 envelope", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "g9" });
    await call(p, "set_badge", { badge: "game_master" });
    const r = await callRaw(p, "manage_story", { action: "record",  type: "bogus", entry: "x" });
    const text = (r.content ?? []).map((c: any) => c?.text ?? "").join("\n");
    if (r.isError !== true) throw new Error("expected an isError result");
    // REQ-001b2 — an SDK-level schema failure carries no REQ-002 taxonomy.
    if (!/MCP error -32602/.test(text)) throw new Error("not the SDK validation shape: " + text.slice(0, 160));
    if (/\[ERROR\] \[[A-Z_]+\]/.test(text)) throw new Error("structural error carries a REQ-002 category: " + text.slice(0, 160));
    passed++;
    await kill(p);
  });

  await test("G10/REQ-200: take/drop with a leading article moves and returns the item", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "g10" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_character", { action: "create",  name: "G10C" });
    await call(p, "manage_world", { action: "create_room",  name: "Hall", description: "h" });
    await call(p, "manage_world", { action: "create_thing",  name: "A Pulse Rifle", description: "r", location: "Hall", location_type: "room", portable: true });
    const take = await call(p, "run_command", { command: "take the pulse rifle" });
    assertContains(take, "[OK]", "take with article");
    const n1 = JSON.parse(readFileSync(join(DATA_DIR, "novels", "g10.json"), "utf-8"));
    const inv = n1.entities?.character_01?.inventory ?? [];
    if (!inv.some((i: string) => /pulse rifle/i.test(i))) throw new Error(`take-with-article did not move the item: ${JSON.stringify(inv)}`);
    const drop = await call(p, "run_command", { command: "drop the pulse rifle" });
    assertContains(drop, "[OK]", "drop with article");
    const n2 = JSON.parse(readFileSync(join(DATA_DIR, "novels", "g10.json"), "utf-8"));
    const inv2 = n2.entities?.character_01?.inventory ?? [];
    if (inv2.some((i: string) => /pulse rifle/i.test(i))) throw new Error("drop-with-article left the item in inventory");
    const rifle = Object.values(n2.world?.things ?? {}).find((t: any) => t.name && /pulse rifle/i.test(t.name));
    if (!rifle || rifle.location == null) throw new Error(`dropped item lost: ${JSON.stringify(rifle)}`);
    passed++;
    await kill(p);
  });

  await test("T275/REQ-237 + T328/REQ-279: session segmentation, scoping, and orientation", async () => {
    const p = await boot({ TTRPG_SESSION_ID: "sess-1" });
    await call(p, "manage_novel", { action: "create",  name: "w4c" });
    await call(p, "set_badge", { badge: "game_master" });
    await storyRecord(p, { action: "record",  type: "decision", entry: "The party weighs the two doors." });
    await call(p, "manage_scene", { action: "set",  description: "Session one hall" });
    // Persist the scene audit entry before the process restarts.
    await call(p, "manage_novel", { action: "save_context",  current_scene: "Session one hall" });
    const recap = await call(p, "manage_context", { action: "recap" });
    assertContains(recap, "narrative_orientation", "REQ-279 orientation field");
    assertContains(recap, "The party weighs the two doors", "REQ-279 decision in orientation");
    await kill(p);

    // REQ-237b1 — a second session under a different TTRPG_SESSION_ID adds a
    // second boundary marker; a scoped recap returns only that session's range.
    const p2 = await boot({ TTRPG_SESSION_ID: "sess-2" });
    await call(p2, "manage_novel", { action: "resume", slug: "w4c" });
    await call(p2, "set_badge", { badge: "game_master" });
    await call(p2, "manage_countdown", { action: "set",  name: "session-two-clock", ticks: 3, type: "round" });
    await call(p2, "manage_note", { action: "set",  key: "session-two", content: "persist marker" });

    const audit = ((await readRaw(p2, "audit://novel")).contents ?? []).map((c: any) => c.text ?? "").join("\n");
    const boundaries = (audit.match(/\[session-boundary\]/g) ?? []).length;
    if (boundaries < 2) throw new Error(`expected two [session-boundary] markers, got ${boundaries}`);

    const s1 = await call(p2, "manage_context", { action: "recap", session_id: "sess-1" });
    assertContains(s1, "session_scope: sess-1", "T275 scoped recap names the session");
    assertContains(s1, "set_scene_state", "T275 session 1 entry present");
    if (s1.includes("set_countdown")) throw new Error("T275 session 1 recap leaked a session 2 entry");
    const s2 = await call(p2, "manage_context", { action: "recap", session_id: "sess-2" });
    assertContains(s2, "session_scope: sess-2", "T275 scoped recap names session 2");
    assertContains(s2, "set_countdown", "T275 session 2 entry present");
    if (s2.includes("set_scene_state")) throw new Error("T275 session 2 recap leaked a session 1 entry");

    // REQ-237b1 — per-session metrics for both sessions.
    const health = JSON.parse(await call(p2, "manage_diagnostics", { action: "health" }));
    if (!Array.isArray(health.sessions)) throw new Error("REQ-237 sessions array missing");
    if (health.sessions.length < 2) throw new Error(`expected two session metrics, got ${health.sessions.length}`);
    for (const s of health.sessions) {
      for (const field of ["session_id", "entry_count", "timespan_start", "timespan_end", "combat_rounds", "significant_roll_count", "scene_transitions"]) {
        if (!(field in s)) throw new Error(`REQ-237 session metric '${field}' missing: ${JSON.stringify(s)}`);
      }
    }

    // REQ-237b1 — the Player sees boundary timespans without the session_id.
    await call(p2, "set_badge", { badge: "player" });
    const playerAudit = ((await readRaw(p2, "audit://novel")).contents ?? []).map((c: any) => c.text ?? "").join("\n");
    assertContains(playerAudit, "[session-boundary]", "Player sees the boundary marker");
    if (playerAudit.includes("sess-1") || playerAudit.includes("sess-2")) throw new Error("Player audit leaked a session_id");
    passed++;
    await kill(p2);
  });

  await test("T352/REQ-308 + T377/REQ-330: knowledge gating by presence and exploration", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w4d" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_character", { action: "create",  name: "Explorer" });
    await call(p, "manage_world", { action: "create_room",  name: "Entrance", description: "d" });
    await call(p, "manage_world", { action: "create_room",  name: "Guard Room", description: "g" });
    await call(p, "manage_world", { action: "create_exit",  direction: "north", room_a: "Entrance", room_b: "Guard Room" });
    const nav = await call(p, "run_command", { command: "go north" });
    assertContains(nav, "[OK]", "REQ-330 parser navigation");
    const brief = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(brief, "Explored:", "REQ-330 exploration knowledge");
    passed++;
    await kill(p);
  });

  await test("T369/REQ-322: vow-countdown coupling", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w4e" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_vow", { action: "set",  name: "Find Crown", description: "Recover the Crown", parties: ["pc_1"], difficulty: "dangerous", scope: "shared" });
    const brief = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(brief, "Vow countdown suggestion", "REQ-322 suggestion in threads");
    const accepted = await call(p, "respond_decision", { decision: "accept", option: "accept" });
    assertContains(accepted, "20 ticks", "REQ-322c the clock carries the rank total");
    const brief2 = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(brief2, "vow:Find Crown (0/20)", "REQ-322a the clock starts empty");
    const advanced = await call(p, "manage_vow", { action: "milestone",  vow_name: "Find Crown" });
    assertContains(advanced, "Linked countdown at 1/20", "REQ-322c milestone advances both");
    for (let i = 0; i < 19; i++) await call(p, "manage_vow", { action: "milestone",  vow_name: "Find Crown" });
    const brief3 = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(brief3, "vow:Find Crown (filled)", "REQ-322d filled clock renders filled");
    const resolved = await call(p, "manage_vow", { action: "resolve",  vow_name: "Find Crown", outcome: "Found it", consequences: "Kingdom restored" });
    assertContains(resolved, "resolved", "REQ-322d filled clock makes the vow resolvable");
    const brief4 = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertNotContains(brief4, "vow:Find Crown", "REQ-322b resolve removes the linked countdown");
    const audit = await proto(p, "resources/read", { uri: "audit://novel" });
    assertContains(audit, "vow_countdown_removed", "REQ-322b removal audited");
    passed++;
    await kill(p);
  });

  // ── T335 — REQ-289 vow lifecycle ──
  await test("T335/REQ-289: vow lifecycle gates resolve and surfaces consequences", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "t335" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_scene", { action: "set", description: "The hall" });
    await storyRecord(p, { action: "record", type: "decision", entry: "The party chose the west door." });
    const set = await call(p, "manage_vow", {
      action: "set", name: "Find the Crown", description: "Recover the lost Crown of Alara",
      parties: ["pc_1", "pc_2"], difficulty: "dangerous", scope: "shared",
    });
    assertContains(set, "20 milestones", "REQ-289b dangerous is a 20-milestone track");
    const denySuggestion = await call(p, "respond_decision", { decision: "decline", option: "decline" });
    void denySuggestion;
    const brief = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(brief, "Find the Crown", "REQ-289d active vow in threads");
    assertContains(brief, "Recover the lost Crown of Alara", "T335 description in threads");
    assertContains(brief, "pc_1", "T335 parties in threads");
    const early = await call(p, "manage_vow", { action: "resolve", vow_name: "Find the Crown", outcome: "Too soon" });
    assertContains(early, "[STATE_CONFLICT]", "REQ-289c resolve gated on the track");
    assertContains(early, "milestones", "REQ-289c refusal names the track");
    for (let i = 0; i < 20; i++) await call(p, "manage_vow", { action: "milestone",  vow_name: "Find the Crown" });
    const resolved = await call(p, "manage_vow", { action: "resolve", vow_name: "Find the Crown", outcome: "The Crown is found", consequences: "The kingdom is restored" });
    assertContains(resolved, "resolved", "REQ-289c resolve on a complete track");
    const recap = await call(p, "manage_context", { action: "recap" });
    assertContains(recap, "fulfilled", "REQ-289d resolved vow in recap");
    assertContains(recap, "The Crown is found", "REQ-289d outcome in recap");
    const story = await call(p, "manage_story", { action: "list", detail: true });
    assertContains(story, "The kingdom is restored", "REQ-289c consequences story entry");
    assertContains(story, "vow:Find the Crown", "REQ-289c consequence anchored to the vow");
    const brief2 = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(brief2, "The party chose the west door.", "T335 the open decision survives the resolve");
    const second = await call(p, "manage_vow", { action: "set", name: "Other Vow", description: "A minor task", parties: ["pc_1"], difficulty: "troublesome", scope: "game_master" });
    void second;
    const declined = await call(p, "respond_decision", { decision: "decline", option: "decline" });
    void declined;
    const forsaken = await call(p, "manage_vow", { action: "forsake", vow_name: "Other Vow", reason: "Too dangerous" });
    assertContains(forsaken, "forsaken", "REQ-289c forsake");
    const recap2 = await call(p, "manage_context", { action: "recap" });
    assertContains(recap2, "[vow-forsaken]", "REQ-289d forsaken marker in recap");
    const list = await call(p, "manage_vow", { action: "list" });
    assertContains(list, "Find the Crown", "T335 list retains resolved vow");
    assertContains(list, "Other Vow", "T335 list retains forsaken vow");
    const audit = await proto(p, "resources/read", { uri: "audit://novel" });
    for (const tool of ["set_vow", "advance_vow", "resolve_vow", "forsake_vow"]) {
      assertContains(audit, tool, `REQ-040a ${tool} audited`);
    }
    passed++;
    await kill(p);
  });

  // ── REQ-094 lorebook round-trip + REQ-295 genre filtering ──
  await test("T80/REQ-094 + T340/REQ-295: lorebook round-trip and genre-filtered generation", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w4f" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_lore", { action: "set",  key: "city", content: "The city is old.", triggers: ["city"], badge_scope: "shared" });
    const exp = await call(p, "manage_lore", { action: "export" });
    const imp = await call(p, "manage_lore", { action: "import",  data: exp, mode: "replace" });
    assertContains(imp, "[OK]", "REQ-094 import replace");
    const exp2 = await call(p, "manage_lore", { action: "export" });
    assertContains(exp2, "The city is old.", "REQ-094 round-trip preserves content");
    const playerBlocked = await call(p, "set_badge", { badge: "player" });
    void playerBlocked;
    const expP = await call(p, "manage_lore", { action: "export" });
    assertContains(expP, "[FORBIDDEN]", "REQ-094 player forbidden");
    await call(p, "set_badge", { badge: "game_master" });
    passed++;
    await kill(p);
  });

  // ── REQ-329 countdown-world trigger ──
  await test("T376/REQ-329: countdown on_room_enter trigger advances", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w4g" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_character", { action: "create",  name: "Wanderer" });
    await call(p, "manage_world", { action: "create_room",  name: "Hall", description: "h" });
    await call(p, "manage_world", { action: "create_room",  name: "guard_room", description: "g" });
    await call(p, "manage_world", { action: "create_exit",  direction: "east", room_a: "Hall", room_b: "guard_room" });
    await call(p, "manage_countdown", { action: "set",  name: "ambush", ticks: 2, type: "narrative", triggers: ["on_room_enter(guard_room)"] });
    const nav = await call(p, "run_command", { command: "go east" });
    assertContains(nav, "[OK]", "REQ-329 navigation");
    const brief = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(brief, "ambush (1", "REQ-329 trigger advanced countdown");
    assertNotContains(brief, "ambush (1/2", "REQ-281a briefing omits the total");

    await call(p, "manage_world", { action: "create_thing",  name: "wax", description: "w", portable: true, location: "guard_room" });
    await call(p, "manage_countdown", { action: "set",  name: "candle", ticks: 5, total: 12, type: "narrative", direction: "decrement", triggers: ["on_thing_take(wax)+10"] });
    const took = await call(p, "run_command", { command: "take wax" });
    assertContains(took, "[OK]", "REQ-329 refill take");
    const refilled = await call(p, "manage_context", { action: "recap" });
    assertContains(refilled, "candle(12 remaining", "REQ-329 signed trigger refills and clamps at total");
    assertNotContains(refilled, "candle(12/12", "REQ-281a refill recap omits the total");

    await call(p, "manage_countdown", { action: "set",  name: "climb", ticks: 0, total: 2, type: "narrative", direction: "increment" });
    await call(p, "manage_countdown", { action: "advance",  name: "climb" });
    const climbed = await call(p, "manage_context", { action: "recap" });
    assertContains(climbed, "climb(1 remaining", "REQ-073c2 advance honors increment direction");
    await call(p, "manage_countdown", { action: "advance",  name: "climb" });
    const fired = await call(p, "manage_context", { action: "recap" });
    assertNotContains(fired, "climb(", "REQ-073c2 increment countdown fires at total");

    await call(p, "set_badge", { badge: "player" });
    const playerList = await call(p, "manage_countdown", { action: "list" });
    assertNotContains(playerList, '"total"', "REQ-281a player countdown list omits the total");
    passed++;
    await kill(p);
  });

  // ── REQ-321d codex import materialization + REQ-332 provenance ──
  await test("T382/REQ-321: batch codex import is atomic", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w4batch" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_codex", { action: "set",  kind: "npc", name: "Blacksmith", content: { description: "Sturdy smith" } });
    await call(p, "manage_codex", { action: "set",  kind: "npc", name: "Innkeeper", content: { description: "Cheery host" } });
    const batch = await call(p, "manage_codex", { action: "import",  id: ["npc_blacksmith", "npc_innkeeper"] });
    assertContains(batch, "[OK]", "T382 batch import");
    const list = await call(p, "manage_npc", { action: "list" });
    assertContains(list, "Blacksmith", "T382 first NPC created");
    assertContains(list, "Innkeeper", "T382 second NPC created");
    await call(p, "manage_codex", { action: "set",  kind: "npc", name: "Guard", content: { description: "Watchful" } });
    const bad = await call(p, "manage_codex", { action: "import",  id: ["npc_guard", "npc_missing"] });
    assertContains(bad, "[NOT_FOUND]", "T382 missing entry");
    assertContains(bad, "index 1", "T382 failing index reported");
    const list2 = await call(p, "manage_npc", { action: "list" });
    if (/Guard/.test(list2)) throw new Error("T382 atomic rollback failed: Guard imported");
    passed++;
    await kill(p);
  });

  // ── REQ-660 preparation parity: the library leaves the server ──
  await test("T792/REQ-660: codex export is deterministic and complete", async () => {
    const p = await boot();
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_codex", { action: "set",  kind: "npc", name: "Archivist", content: { description: "Keeper of records" } });
    await call(p, "manage_codex", { action: "set",  kind: "faction", name: "Lantern Guild", content: { goals: ["Keep the lamps lit"] } });
    const first = await call(p, "manage_codex", { action: "export" });
    const second = await call(p, "manage_codex", { action: "export" });
    if (first !== second) throw new Error("T792 export is not deterministic");
    assertContains(first, "holonovel.codex/1", "T792 export carries its schema");
    assertContains(first, "Archivist", "T792 export carries the npc");
    assertContains(first, "Lantern Guild", "T792 export carries the faction");
    const filtered = await call(p, "manage_codex", { action: "export", kind: "faction" });
    if (/Archivist/.test(filtered)) throw new Error("T792 kind filter leaked another kind");
    const missing = await call(p, "manage_codex", { action: "export", id: "npc_missing" });
    assertContains(missing, "[NOT_FOUND]", "T792 unknown id is refused");
    await call(p, "manage_novel", { action: "create",  name: "w4export" });
    await call(p, "set_badge", { badge: "player" });
    const refused = await call(p, "manage_codex", { action: "export" });
    assertContains(refused, "[FORBIDDEN]", "REQ-660 export is Editor/GM only");
    passed++;
    await kill(p);
  });

  await test("T383/REQ-321: bidirectional codex sync updates source in place", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w4sync" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_codex", { action: "set",  kind: "npc", name: "Blacksmith", content: { description: "Gruff" } });
    const imp = await call(p, "manage_codex", { action: "import",  id: "npc_blacksmith" });
    assertContains(imp, "[OK]", "T383 import");
    const cap = await call(p, "manage_codex", { action: "capture",  kind: "npc", source_id: "Blacksmith", update_source: true });
    assertContains(cap, "[OK]", "T383 capture update_source");
    const got = JSON.parse(await call(p, "manage_codex", { action: "get",  id: "npc_blacksmith" }));
    if (got.source !== "captured:w4sync") throw new Error(`T383 source not updated: ${got.source}`);
    await call(p, "manage_npc", { action: "create",  name: "Guard Captain" });
    const conflict = await call(p, "manage_codex", { action: "capture",  kind: "npc", source_id: "Guard Captain", update_source: true });
    assertContains(conflict, "[STATE_CONFLICT]", "T383 no-provenance conflict");
    // REQ-321g — a captured entry defaults its ruleset to the source Novel's
    // scope. This Novel is ruleset-free, so the scope is null; the key must
    // still be written.
    await call(p, "manage_codex", { action: "capture",  kind: "npc", source_id: "Guard Captain" });
    const captured = JSON.parse(await call(p, "manage_codex", { action: "get",  id: "npc_guard_captain" }));
    if (!Object.hasOwn(captured, "ruleset")) throw new Error("REQ-321g captured entry omitted the ruleset field");
    if (captured.ruleset !== null) throw new Error(`REQ-321g ruleset scope: ${JSON.stringify(captured.ruleset)}`);
    passed++;
    await kill(p);
  });

  await test("T366/REQ-321: codex is out-of-play; player badge is refused", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w4gate" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_codex", { action: "set",  kind: "npc", name: "Blacksmith", content: { description: "Gruff, scarred" } });
    await call(p, "manage_codex", { action: "set",  kind: "character", name: "Fighter", content: { description: "Bold" } });
    const gmImport = await call(p, "manage_codex", { action: "import",  id: "npc_blacksmith" });
    assertContains(gmImport, "[OK]", "T366 GM import");
    const gmList = await call(p, "manage_npc", { action: "list" });
    assertContains(gmList, "Blacksmith", "T366 NPC materialized");
    await call(p, "set_badge", { badge: "player" });
    const playerList = await call(p, "manage_codex", { action: "list" });
    assertContains(playerList, "FORBIDDEN", "T366 Player codex list forbidden");
    const playerGet = await call(p, "manage_codex", { action: "get", id: "npc_blacksmith" });
    assertContains(playerGet, "FORBIDDEN", "T366 Player codex get forbidden");
    const playerImport = await call(p, "manage_codex", { action: "import",  id: "character_fighter" });
    assertContains(playerImport, "FORBIDDEN", "T366 Player codex import forbidden");
    passed++;
    await kill(p);
  });

  await test("T366/REQ-321: codex-first persistence and partial update", async () => {
    const p = await boot();
    await call(p, "set_badge", { badge: "game_master" });
    const noNovel = await call(p, "manage_codex", { action: "set",  kind: "reference", name: "Codex First", content: { note: "kept" } });
    assertContains(noNovel, "[OK]", "T366 codex set with no Novel active");
    await call(p, "manage_codex", { action: "set",  kind: "reference", name: "Codex First", description: "desc only" });
    const got = JSON.parse(await call(p, "manage_codex", { action: "get", id: "reference_codex_first" }));
    if (!got.content || got.content.note !== "kept") throw new Error(`T366 content not preserved on omit: ${JSON.stringify(got)}`);
    if (got.description !== "desc only") throw new Error(`T366 description not updated: ${got.description}`);
    const missing = await call(p, "manage_codex", { action: "set", content: { orphan: true } });
    assertContains(missing, "[INVALID_INPUT]", "T366 set requires kind and name");
    const listed = await call(p, "manage_codex", { action: "list" });
    assertContains(listed, "Codex First", "T366 codex list is not badge-filtered");
    passed++;
    await kill(p);
  });

  await test("T366/REQ-321: partial updates (codex merge, character update, upsert)", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create", name: "w4partial" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_codex", { action: "set",  kind: "reference", name: "MergeRef", content: { a: 1, b: 2 } });
    await call(p, "manage_codex", { action: "set",  kind: "reference", name: "MergeRef", content: { b: 9, c: 3 }, merge: true });
    const ref = JSON.parse(await call(p, "manage_codex", { action: "get", id: "reference_mergeref" }));
    if (ref.content.a !== 1 || ref.content.b !== 9 || ref.content.c !== 3) throw new Error(`T366 codex merge failed: ${JSON.stringify(ref.content)}`);
    await call(p, "manage_character", { action: "create", name: "Patcher", description: "Tester" });
    const upd = await call(p, "manage_character", { action: "update", entity_id: "character_01", stats: { hp: 20 }, inventory: ["blaster"] });
    assertContains(upd, "[OK]", "T366 character update");
    const sheet = await call(p, "manage_character", { action: "sheet", entity_id: "character_01", format: "json" });
    assertContains(sheet, "blaster", "T366 character inventory updated in place");
    await call(p, "manage_note", { action: "set", key: "k", content: "first" });
    await call(p, "manage_note", { action: "set", key: "k" });
    const notes = await call(p, "manage_note", { action: "list" });
    assertContains(notes, "first", "T366 note content preserved on omit");
    await call(p, "manage_note", { action: "set", key: "scoped", content: "s1", badge_scope: "shared" });
    await call(p, "manage_note", { action: "set", key: "scoped", content: "s2" });
    const scopedNotes = JSON.parse(await call(p, "manage_note", { action: "list" }));
    const scoped = scopedNotes.find((n: any) => n.key === "scoped");
    if (!scoped || scoped.badge_scope !== "shared") throw new Error(`T366 note scope not preserved on omit: ${JSON.stringify(scopedNotes)}`);
    await call(p, "set_badge", { badge: "player" });
    const playerNote = await call(p, "manage_note", { action: "set", key: "scoped", content: "s3" });
    assertContains(playerNote, "[OK]", "T366 Player can update own shared note");
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_countdown", { action: "set", name: "Doom", ticks: 5, type: "round" });
    await call(p, "manage_countdown", { action: "set", name: "Doom", scope: "village" });
    const adv = await call(p, "manage_countdown", { action: "advance", name: "Doom" });
    assertContains(adv, "4", "T366 countdown ticks preserved on omit");
    await call(p, "manage_relationship", { action: "set", entity_a: "a", entity_b: "b", type: "ally" });
    await call(p, "manage_relationship", { action: "set", entity_a: "a", entity_b: "b", value: 3 });
    const rel = JSON.parse(await call(p, "manage_relationship", { action: "get", entity_id: "a" }));
    if (rel.outgoing.length !== 1) throw new Error(`T366 relationship duplicated: ${JSON.stringify(rel.outgoing)}`);
    await call(p, "manage_vow", { action: "set", name: "V1", description: "d", difficulty: "troublesome" });
    const vu = await call(p, "manage_vow", { action: "set", name: "V1", description: "d2" });
    assertContains(vu, "updated", "T366 vow edit in place");
    await call(p, "set_badge", { badge: "player" });
    await call(p, "manage_synthesis", { action: "player_add", module: "supplementary_guidance", key: "p1", content: "x" });
    const pu = await call(p, "manage_synthesis", { action: "player_add", module: "supplementary_guidance", key: "p1", content: "y" });
    assertContains(pu, "updated", "T366 synthesis edit in place");
    passed++;
    await kill(p);
  });

  await test("T384/REQ-332: codex import materializes provenance and reports stale", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w4h" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_codex", { action: "set",  kind: "npc", name: "Blacksmith", content: { description: "Sturdy smith" } });
    const imp = await call(p, "manage_codex", { action: "import",  id: "npc_blacksmith" });
    assertContains(imp, "[OK]", "T384 import");
    const list = JSON.parse(await call(p, "manage_npc", { action: "list", detail: true }));
    const smith = list.find((n: any) => n.name === "Blacksmith");
    if (!smith || !smith.codex_source || smith.codex_source.id !== "npc_blacksmith") {
      throw new Error(`T384 codex_source missing: ${JSON.stringify(list)}`);
    }
    const info = JSON.parse(await call(p, "manage_novel", { action: "info" }));
    assertContains(JSON.stringify(info.codex_sources), "npc_blacksmith", "T384 codex_sources in novel_info");
    // REQ-321l — the count is partitioned by kind.
    const codexHealth = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    if (!codexHealth.codex || typeof codexHealth.codex.total !== "number" || (codexHealth.codex.by_kind?.npc ?? 0) < 1) {
      throw new Error(`T384 codex partition wrong: ${JSON.stringify(codexHealth.codex)}`);
    }
    await call(p, "manage_codex", { action: "set",  kind: "npc", name: "Blacksmith", content: { description: "Renamed smith" } });
    // REQ-332b — the template changed after import, so the artifact is stale.
    const staleHealth = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    assertContains(JSON.stringify(staleHealth.codex_stale ?? []), "[codex-stale]", "T384 stale flag missing");
    await call(p, "manage_codex", { action: "import",  id: "npc_blacksmith" });
    const clearedHealth = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    if ((clearedHealth.codex_stale ?? []).length !== 0) throw new Error(`T384 stale flag not cleared: ${JSON.stringify(clearedHealth.codex_stale)}`);
    const list2 = JSON.parse(await call(p, "manage_npc", { action: "list", detail: true }));
    const smith2 = list2.filter((n: any) => n.name === "Blacksmith");
    if (smith2.length !== 1) throw new Error(`T384 duplicate NPCs: ${smith2.length}`);
    if (smith2[0].description !== "Renamed smith") throw new Error(`T384 in-place update failed: ${smith2[0].description}`);
    const health = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    assertContains(JSON.stringify(health), "codex", "T384 health codex counts");
    passed++;
    await kill(p);
  });

  // ── Wave 5: §5.6 NPC surface & memory ──
  await test("T126/REQ-119 + T127/REQ-120 + T128/REQ-121: NPC stat reference, rendering, resources", async () => {
    seedRuleset();
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w5a", ruleset: "wave1test" });
    await call(p, "set_badge", { badge: "game_master" });
    const created = await call(p, "manage_npc", { action: "create",  name: "Goblin", ruleset_reference: "Goblin" });
    assertContains(created, "[OK]", "REQ-119 create with reference");
    const list = await proto(p, "resources/read", { uri: "npcs://" });
    assertContains(list, "Goblin", "REQ-121 npcs resource");
    const bad = await call(p, "manage_npc", { action: "create",  name: "X", ruleset_reference: "NoSuchThing" });
    assertContains(bad, "[NOT_FOUND]", "REQ-119 unknown reference");
    passed++;
    await kill(p);
  });

  await test("T129/REQ-122 + T191/REQ-156: NPC personality fields and description field", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w5b" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_npc", { action: "create",  name: "Guard", description: "Tall" });
    const npcs = JSON.parse(await proto(p, "resources/read", { uri: "npcs://?format=json" }));
    const id = Object.keys(npcs)[0];
    await call(p, "manage_character", { action: "personality",  entity_id: id, description: "Suspicious" });
    const res = await proto(p, "resources/read", { uri: `npc://${id}/personality` });
    assertContains(res, "Suspicious", "REQ-156 description most-recent-wins");
    // REQ-156 — every read surface returns the same value.
    const record = await proto(p, "resources/read", { uri: `npc://${id}` });
    assertContains(record, "Suspicious", "REQ-156 npc://<id> reads the same field");
    assertNotContains(record, "\"Tall\"", "REQ-156 npc://<id> retained the stale value");
    await call(p, "manage_npc", { action: "update",  npc_id: id, description: "Greying" });
    const res2 = await proto(p, "resources/read", { uri: `npc://${id}/personality` });
    assertContains(res2, "Greying", "REQ-156 manage_npc update wins the next write");
    const sheet = await call(p, "manage_character", { action: "sheet",  entity_id: id });
    assertContains(sheet, "Greying", "REQ-156 sheet reads the same field");
    passed++;
    await kill(p);
  });

  await test("T356/REQ-311: NPC memory updates on combat engagement", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w5c" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_character", { action: "create",  name: "Fighter" });
    await call(p, "manage_npc", { action: "create",  name: "Thug" });
    const npcs = JSON.parse(await proto(p, "resources/read", { uri: "npcs://?format=json" }));
    const id = Object.keys(npcs)[0];
    await call(p, "manage_combat", { action: "init",  participants: ["character_01", id] });
    await call(p, "manage_combat", { action: "advance" });
    const health = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    if (typeof health.npc_memory_count !== "number") throw new Error("REQ-311 npc_memory_count missing");
    if (health.npc_memory_count < 1) throw new Error(`REQ-311 npc_memory_count ${health.npc_memory_count}`);
    passed++;
    await kill(p);
  });

  // ── Wave 5b: remaining NPC/personality surfaces ──
  await test("T201/REQ-166 + T126/REQ-126: personality rendering and voice examples", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w5d" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_npc", { action: "create",  name: "Smith", description: "A smith" });
    const npcs = JSON.parse(await proto(p, "resources/read", { uri: "npcs://?format=json" }));
    const id = Object.keys(npcs)[0];
    await call(p, "manage_character", { action: "personality",  entity_id: id, voice: "gruff" });
    await call(p, "manage_character", { action: "voice",  entity_id: id, examples: [{ context: "greeting", dialogue: "What do you need?" }] });
    const pers = await proto(p, "resources/read", { uri: `npc://${id}/personality` });
    assertContains(pers, "gruff", "REQ-166 personality rendering");
    const brief = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(brief, "### Personality", "T201 briefing personality group");
    assertContains(brief, "What do you need?", "T201 briefing voice example");
    assertContains(brief, "[NPC]", "T201 NPC marker in the briefing");
    const voice = await proto(p, "resources/read", { uri: `npc://${id}/voice_examples` });
    assertContains(voice, "What do you need?", "REQ-126 voice examples resource");
    passed++;
    await kill(p);
  });

  await test("T203/REQ-168 + T332/REQ-282: audit resource and NPC voice directive", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w5e" });
    await call(p, "set_badge", { badge: "game_master" });
    const pcCreated = await call(p, "manage_character", { action: "create",  name: "PC" });
    const pcId = pcCreated.match(/Entity id (\w+)/)?.[1] ?? "";
    const aud = await proto(p, "resources/read", { uri: "audit://novel" });
    assertContains(aud, "create_novel", "REQ-168 audit resource");
    // REQ-168a — Markdown, one entry per line: timestamp | badge | tool | prefix | hash.
    if (!/T\d{2}:\d{2}:\d{2}\.\d{3}Z \| (game_master|none) \| create_novel \| [^|]+ \| [0-9a-f]{8}/.test(aud)) {
      throw new Error(`REQ-168a audit line format: ${aud.split("\n")[0]?.slice(0, 200)}`);
    }
    // REQ-168a — state queries are not recorded.
    await call(p, "manage_diagnostics", { action: "health" });
    const afterHealth = await proto(p, "resources/read", { uri: "audit://novel" });
    if (afterHealth.split("\n").some((line) => line.split(" | ")[2] === "health")) {
      throw new Error("REQ-168a state query recorded in audit");
    }
    // REQ-168a — the Player badge sees own-badge entries, and GM-badge entries
    // only where they name the player's own entity (the creation audit does).
    await call(p, "set_badge", { badge: "player" });
    const playerAud = await proto(p, "resources/read", { uri: "audit://novel" });
    assertContains(playerAud, "set_badge", "REQ-168a player own-badge entry");
    assertContains(playerAud, pcId, "REQ-168a own-entity creation entry visible to the Player");
    const gmLines = playerAud.split("\n").filter((line) => line.split(" | ")[1] === "game_master");
    const foreignGm = gmLines.filter((line) => !pcId || !line.includes(pcId));
    if (foreignGm.length > 0) {
      throw new Error(`REQ-168a player saw a GM-badge entry for another entity: ${foreignGm[0]?.slice(0, 160)}`);
    }
    const forbidden = await call(p, "manage_npc", { action: "create",  name: "Denied" });
    assertContains(forbidden, "[FORBIDDEN]", "REQ-032 player GM gate");
    await call(p, "set_badge", { badge: "game_master" });
    const boundary = await proto(p, "resources/read", { uri: "audit://novel" });
    assertContains(boundary, "[BOUNDARY_VIOLATION]", "REQ-168a boundary prefix");
    const boundaryLine = boundary.split("\n").find((line) => line.includes("[BOUNDARY_VIOLATION]")) ?? "";
    if (!boundaryLine.includes("| player |")) throw new Error(`REQ-133a boundary entry carries the wrong badge: ${boundaryLine.slice(0, 160)}`);
    await call(p, "manage_npc", { action: "create",  name: "Smith" });
    const npcs = JSON.parse(await proto(p, "resources/read", { uri: "npcs://?format=json" }));
    const id = Object.keys(npcs)[0];
    await call(p, "manage_npc", { action: "update",  npc_id: id, location: "smithy" });
    await call(p, "manage_character", { action: "voice",  entity_id: id, examples: [{ context: "hi", dialogue: "Gruff hello." }] });
    await call(p, "manage_scene", { action: "set",  description: "forge", location: "smithy" });
    const brief = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(brief, "Voice directive", "REQ-282 NPC voice directive");
    await kill(p);
    // REQ-168b — with no active Novel the resource returns [ERROR] [STATE_CONFLICT].
    const p2 = await boot();
    const empty = await proto(p2, "resources/read", { uri: "audit://novel" });
    assertContains(empty, "[ERROR] [STATE_CONFLICT]", "REQ-168b no-Novel error");
    await kill(p2);
    passed++;
  });

  // ── Wave 6: §5.6 Adventure resources ──
  await test("T146/REQ-132: generated adventure lifecycle and coexistence", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w6a" });
    await call(p, "set_badge", { badge: "game_master" });
    const gen = await call(p, "manage_adventure", { action: "generate",  premise: "A haunted station" });
    assertContains(gen, "**World:**", "REQ-132c generated ## World section");
    assertContains(gen, "room(s) materialized", "REQ-132d starting room and exits");
    const ov = await proto(p, "resources/read", { uri: "adventure://generated/overview" });
    assertContains(ov, "Premise", "REQ-248 overview resource");
    const hook = await proto(p, "resources/read", { uri: "adventure://generated/hook" });
    assertContains(hook, "draws the characters in", "REQ-132a /generated/hook");
    const nav = await proto(p, "resources/read", { uri: "adventure://generated/navigation" });
    assertContains(nav, "Navigation", "REQ-249 navigation resource");
    // Coexistence: load an indexed module and keep the generated adventure.
    const load = await call(p, "manage_adventure", { action: "load",  slug: "tomb-of-the-serpent-king" });
    assertContains(load, "[OK]", "REQ-079a indexed load");
    const brief = await proto(p, "prompts/get", { name: "badge_briefing" });
    const indexedAt = brief.indexOf("## Adventure");
    const generatedAt = brief.indexOf("## Generated Adventure");
    if (indexedAt < 0 || generatedAt < 0 || indexedAt > generatedAt) {
      throw new Error(`REQ-132c briefing must list the indexed adventure first, then the generated (got ${indexedAt}/${generatedAt})`);
    }
    // Regenerate replaces the prior generated content.
    const worldBefore = await proto(p, "resources/read", { uri: "adventure://generated/world" });
    const regen = await call(p, "manage_adventure", { action: "generate",  premise: "A sunken temple" });
    assertContains(regen, "sunken temple", "REQ-132b regenerate replaces");
    const worldAfter = await proto(p, "resources/read", { uri: "adventure://generated/world" });
    if (worldBefore === worldAfter) throw new Error("REQ-132b regeneration must replace the prior generated world");
    await kill(p);
    // Restart preserves the generated adventure.
    const p2 = await boot();
    await call(p2, "manage_novel", { action: "resume",  slug: "w6a" });
    const worldRestored = await proto(p2, "resources/read", { uri: "adventure://generated/world" });
    if (worldRestored !== worldAfter) throw new Error("REQ-132e restart did not preserve the generated adventure");
    // End discards the generated adventure with the Novel.
    await call(p2, "manage_novel", { action: "end",  dispose: "yes" });
    await call(p2, "manage_novel", { action: "create",  name: "w6a2" });
    const gone = await proto(p2, "resources/read", { uri: "adventure://generated/overview" });
    assertContains(gone, "[ERROR] [STATE_CONFLICT]", "REQ-132e end discards generated content");
    passed++;
    await kill(p2);
  });

  await test("T207/REQ-170 + T338/REQ-292: adventure catalog and discovery surface", async () => {
    // Empty state: an isolated data dir and an empty adventure dir.
    const emptyAdv = mkdtempSync(join(tmpdir(), "adv-empty-"));
    const emptyData = mkdtempSync(join(tmpdir(), "adv-empty-data-"));
    const p0 = await boot({ TTRPG_ADVENTURE_DIR: emptyAdv, TTRPG_DATA_DIR: emptyData });
    await call(p0, "manage_novel", { action: "create",  name: "w6b0" });
    const cat0 = await call(p0, "manage_adventure", { action: "list" });
    assertContains(cat0, "[No adventure modules found.]", "REQ-292 empty-state");
    await kill(p0);

    // Populated: the shipped catalog.
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w6b" });
    const cat = JSON.parse(await call(p, "manage_adventure", { action: "list" }));
    if (!Array.isArray(cat) || cat.length < 2) throw new Error(`expected the shipped catalog, got ${JSON.stringify(cat)}`);
    for (const field of ["slug", "title", "preview", "genre_tags", "room_count", "npc_count", "complexity", "last_modified"]) {
      if (!(field in cat[0])) throw new Error(`REQ-292a catalog entry missing '${field}': ${JSON.stringify(cat[0])}`);
    }
    const filtered = JSON.parse(await call(p, "manage_adventure", { action: "list",  filter: "no-such-genre" }));
    if (filtered.length !== 0) throw new Error(`REQ-292a genre filter ignored: ${JSON.stringify(filtered)}`);
    const health = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    if (typeof health.adventure_catalog_count !== "number") throw new Error("REQ-292 adventure_catalog_count");
    // REQ-170 — slugs and build-time content hashes.
    if (!health.indexed_adventures || !health.indexed_adventures["tomb-of-the-serpent-king"]) {
      throw new Error(`REQ-170 indexed_adventures missing the shipped module: ${JSON.stringify(health.indexed_adventures)}`);
    }
    const tomb = health.indexed_adventures["tomb-of-the-serpent-king"];
    if (!tomb.content_hash || tomb.content_hash.length < 32) throw new Error(`REQ-170 content hash missing: ${JSON.stringify(tomb)}`);
    if (!Array.isArray(tomb.malformed) || tomb.malformed.length !== 0) throw new Error(`REQ-171b shipped module must be conforming: ${JSON.stringify(tomb.malformed)}`);
    const catalog = await proto(p, "resources/read", { uri: "adventures://" });
    assertContains(catalog, "tomb-of-the-serpent-king", "REQ-170 adventures:// listing");
    await kill(p);
    // REQ-292b — a hookless, unflagged module is GM-only.
    const visDir = mkdtempSync(join(tmpdir(), "adv-vis-"));
    const visData = mkdtempSync(join(tmpdir(), "adv-vis-data-"));
    writeFileSync(join(visDir, "gm-only.md"), `# GM Only\n\n## Overview — *Keeper only*\nHidden premise.\n`);
    writeFileSync(join(visDir, "shared.md"), `# Shared\n\n## Adventure Hook\nA shared hook.\n`);
    const pv = await boot({ TTRPG_ADVENTURE_DIR: visDir, TTRPG_DATA_DIR: visData });
    await call(pv, "manage_novel", { action: "create",  name: "w6bv" });
    await call(pv, "set_badge", { badge: "player" });
    const playerCat = JSON.parse(await call(pv, "manage_adventure", { action: "list" }));
    if (playerCat.some((e: any) => e.slug === "gm-only")) throw new Error("REQ-292b Player saw a hookless, unflagged module");
    if (!playerCat.some((e: any) => e.slug === "shared")) throw new Error("REQ-292b Player lost a shared-hook module");
    passed++;
    await kill(pv);
  });

  await test("T284/REQ-250 + T312/REQ-252: adventure waypoint, transition, and fast-forward", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w6c" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_adventure", { action: "load",  slug: "tomb-of-the-serpent-king" });
    await call(p, "manage_countdown", { action: "set",  name: "ritual", ticks: 3, type: "narrative" });
    const set = await call(p, "manage_scene", { action: "set",  description: "foyer", adventure_scene: "Hall of Statues" });
    assertContains(set, "[OK]", "REQ-250a waypoint set");
    const brief = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(brief, "Adventure Scene (tomb-of-the-serpent-king § Hall of Statues)", "REQ-250a labelled block");
    assertContains(brief, "prev: Entrance Chamber", "REQ-250a adjacent scenes");
    assertContains(brief, "next: Inner Sanctum", "REQ-250a adjacent scenes");
    assertContains(brief, "**Scene:** foyer", "REQ-250a free-text description stays independent");
    // REQ-250b — a waypoint-only change fires the transition hook.
    const aud = await proto(p, "resources/read", { uri: "audit://novel" });
    assertContains(aud, "scene-transition", "REQ-250b transition hook");
    assertContains(aud, "Hall of Statues", "REQ-250b audited waypoint");
    const unknown = await call(p, "manage_scene", { action: "set",  adventure_scene: "No Such Hall" });
    assertContains(unknown, "[NOT_FOUND]", "REQ-250b unknown anchor");
    assertContains(unknown, "Entrance Chamber", "REQ-250b nearby names");
    const cleared = await call(p, "manage_scene", { action: "set",  adventure_scene: "" });
    assertContains(cleared, "[OK]", "REQ-250b clear waypoint");
    // Player reads passively but cannot set the field.
    await call(p, "set_badge", { badge: "player" });
    const playerBrief = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(playerBrief, "## Adventure", "REQ-250c Player pass-through");
    const forbidden = await call(p, "manage_scene", { action: "set",  adventure_scene: "Entrance Chamber" });
    assertContains(forbidden, "FORBIDDEN", "REQ-250b waypoint is GM only");
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_scene", { action: "set",  fast_forward: { interval: "three days of travel" } });
    const aud2 = await proto(p, "resources/read", { uri: "audit://novel" });
    assertContains(aud2, "fast-forward", "REQ-252 fast-forward audit entry");
    passed++;
    await kill(p);
  });

  await test("T285/REQ-248 + T286/REQ-249: adventure overview and navigation resources", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w6r" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_adventure", { action: "load",  slug: "tomb-of-the-serpent-king" });
    const ov = await proto(p, "resources/read", { uri: "adventure://tomb-of-the-serpent-king/overview" });
    assertContains(ov, "Serpent King Ghost — 3 HP", "REQ-248a NPC role/description");
    assertContains(ov, "Hall of Statues", "REQ-248a location description");
    assertContains(ov, "Marshwardens Guild", "REQ-248a faction line");
    assertContains(ov, "**Scenes:**", "REQ-248a scene count");
    const nav = await proto(p, "resources/read", { uri: "adventure://tomb-of-the-serpent-king/navigation" });
    assertContains(nav, "(#entrance-chamber)", "REQ-249a heading anchors");
    await call(p, "manage_scene", { action: "set",  adventure_scene: "Hall of Statues" });
    const marked = await proto(p, "resources/read", { uri: "adventure://tomb-of-the-serpent-king/navigation" });
    assertContains(marked, "[→] [Hall of Statues]", "REQ-249a waypoint marker");
    await call(p, "set_badge", { badge: "player" });
    const playerOv = await proto(p, "resources/read", { uri: "adventure://tomb-of-the-serpent-king/overview" });
    assertContains(playerOv, "**Premise:**", "REQ-248a Player premise");
    await call(p, "manage_novel", { action: "create",  name: "w6r2" });
    const noAdv = await proto(p, "resources/read", { uri: "adventure://tomb-of-the-serpent-king/navigation" });
    assertContains(noAdv, "[ERROR] [STATE_CONFLICT]", "REQ-249a no-adventure branch");
    passed++;
    await kill(p);
  });

  // ── REQ-229 adventure synthesis linkage ──
  await test("T305/REQ-229: adventure synthesis linkage and augmentation", async () => {
    const advDir = mkdtempSync(join(tmpdir(), "adv-synth-"));
    const dataDir = mkdtempSync(join(tmpdir(), "adv-synth-data-"));
    writeFileSync(join(advDir, "test-tower.md"), `# Test Tower\n## Premise\nA tall tower.\n## Adventure Hook\nThe tower rises.\n## World\nThe Watchtower is a room. "A cold tower."\n## Scenes\n### Watchtower\nThe watchtower overlooks the marsh.\n## NPCs\n**Test Warden**\n3 HP. Clipped and careful.\n`);
    writeFileSync(join(advDir, "quiet-hall.md"), `# Quiet Hall\n## Premise\nAn empty hall.\n## Adventure Hook\nThe hall waits.\n`);
    const p = await boot({ TTRPG_ADVENTURE_DIR: advDir, TTRPG_DATA_DIR: dataDir });
    await call(p, "manage_novel", { action: "create",  name: "w6d" });
    await call(p, "set_badge", { badge: "player" });
    await call(p, "manage_synthesis", { action: "player_add",  module: "voice_examples", key: "warden-voice", content: "Test Warden speaks in clipped tones." });
    await call(p, "set_badge", { badge: "game_master" });
    const load = await call(p, "manage_adventure", { action: "load",  slug: "test-tower" });
    assertContains(load, "Synthesis found 1 voice examples", "REQ-229a/b voice linkage");
    // REQ-229b — the linked item carries the adventure slug at read time.
    await call(p, "set_badge", { badge: "game_master" });
    const list = await call(p, "manage_synthesis", { action: "list" });
    assertContains(list, "adventure_slug", "REQ-229b adventure tag in synthesis list");
    assertContains(list, "test-tower", "REQ-229b adventure slug value");
    // REQ-229d — no matches omits the section.
    const quiet = await call(p, "manage_adventure", { action: "load",  slug: "quiet-hall" });
    if (quiet.includes("Synthesis found")) throw new Error("REQ-229d augmentation must be omitted when nothing matches");
    // REQ-229b — revert leaves adventure-linked items in place.
    await call(p, "manage_synthesis", { action: "revert" });
    const afterRevert = await call(p, "manage_synthesis", { action: "list" });
    assertContains(afterRevert, "warden-voice", "REQ-229b revert leaves adventure-linked items");
    passed++;
    await kill(p);
  });

  // ── Wave 7: Combat ──
  await test("T246/REQ-203 + T247/REQ-204 + T248/REQ-205: combat init guard, participant validation, mid-combat changes", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w7a" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_character", { action: "create",  name: "Hero" });
    await call(p, "manage_npc", { action: "create",  name: "Goblin" });
    const g = await call(p, "manage_combat", { action: "init",  participants: ["nonexistent"] });
    assertContains(g, "[NOT_FOUND]", "REQ-204 participant validation");
    const c1 = await call(p, "manage_combat", { action: "init",  participants: ["character_01", "npc_"] });
    void c1;
    const npcs = JSON.parse(await proto(p, "resources/read", { uri: "npcs://?format=json" }));
    const npcId = Object.keys(npcs)[0];
    await call(p, "manage_combat", { action: "init",  participants: ["character_01", npcId] });
    const again = await call(p, "manage_combat", { action: "init",  participants: ["character_01", npcId] });
    assertContains(again, "[STATE_CONFLICT]", "REQ-203 combat-init guard");
    assertContains(again, "manage_combat (action: end)", "REQ-203 corrective action names the tool action");
    const add = await call(p, "manage_combat", { action: "add_participant",  participant_id: "nonexistent2" });
    assertContains(add, "[NOT_FOUND]", "REQ-205 add validation");
    passed++;
    await kill(p);
  });

  await test("T249/REQ-206: combat-round condition expiry", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w7b" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_character", { action: "create",  name: "Fighter" });
    await call(p, "manage_condition", { action: "apply",  entity_id: "character_01", condition: "prone", rounds: 1 });
    await call(p, "manage_combat", { action: "init",  participants: ["character_01"] });
    await call(p, "manage_combat", { action: "advance" });
    await call(p, "manage_combat", { action: "advance" });
    const sheet = await call(p, "manage_character", { action: "sheet",  entity_id: "character_01" });
    assertNotContains(sheet, "prone", "REQ-206 condition expired");
    const aud = await proto(p, "resources/read", { uri: "audit://novel" });
    assertContains(aud, "condition_expired", "REQ-206 expiry audited");
    passed++;
    await kill(p);
  });

  await test("T263/REQ-221: combat-navigation interaction blocks movement", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w7c" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_character", { action: "create",  name: "W" });
    await call(p, "manage_world", { action: "create_room",  name: "A", description: "a" });
    await call(p, "manage_world", { action: "create_room",  name: "B", description: "b" });
    await call(p, "manage_world", { action: "create_exit",  direction: "north", room_a: "A", room_b: "B" });
    await call(p, "manage_combat", { action: "init",  participants: ["character_01"] });
    const nav = await call(p, "run_command", { command: "go north" });
    assertContains(nav, "[STATE_CONFLICT]", "REQ-221 navigation blocked in combat");
    assertContains(nav, "manage_combat (action: end)", "REQ-221 corrective action names the tool action");
    const look = await call(p, "run_command", { command: "look" });
    assertNotContains(look, "[ERROR]", "REQ-221 inspection allowed");
    await call(p, "manage_combat", { action: "end" });
    const nav2 = await call(p, "run_command", { command: "go north" });
    assertNotContains(nav2, "Combat is active", "REQ-221 navigation resumes");
    passed++;
    await kill(p);
  });

  await test("T311/REQ-251: generation intent guard warns on harm/power-inversion", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w7d" });
    await call(p, "set_badge", { badge: "game_master" });
    const warn = await call(p, "manage_adventure", { action: "generate",  premise: "create an adversary capable of defeating Hero" });
    assertContains(warn, "[WARNING]", "REQ-251 generation guard warns");
    const force = await call(p, "manage_adventure", { action: "generate",  premise: "!force create an adversary capable of defeating Hero" });
    assertContains(force, "[OK]", "REQ-251 !force override proceeds");
    const aud = await proto(p, "resources/read", { uri: "audit://novel" });
    assertContains(aud, "generation-guard-overridden", "REQ-251 override audited");
    passed++;
    await kill(p);
  });

  await test("T313/REQ-253: terse output verbosity", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w7e" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_context", { action: "verbosity",  mode: "terse" });
    const health = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    if (health.verbosity_mode !== "terse") throw new Error("REQ-253 verbosity_mode not reported");
    passed++;
    await kill(p);
  });

  await test("T192/REQ-157: combat determinism with per-call seed", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w7f" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_combat", { action: "init",  participants: [], dangers: [{ name: "goblin" }, { name: "orc" }], seed: "42" });
    await call(p, "manage_combat", { action: "end" });
    await call(p, "manage_combat", { action: "init",  participants: [], dangers: [{ name: "goblin" }, { name: "orc" }], seed: "42" });
    const aud = await proto(p, "resources/read", { uri: "audit://novel" });
    assertContains(aud, "init_combat", "REQ-157 combat seeded init");
    passed++;
    await kill(p);
  });

  // ── Wave 8: §5.7/§5.2 determinism & safety ──
  await test("T20/T42/REQ-054: adversarial input stored and echoed verbatim", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w8a" });
    await call(p, "set_badge", { badge: "game_master" });
    const evil = "'); DROP TABLE novels;--";
    const s = await call(p, "manage_scene", { action: "set",  description: evil });
    assertContains(s, evil, "REQ-054 verbatim echo");
    const cur = await proto(p, "resources/read", { uri: "scene://current" });
    assertContains(cur, evil, "REQ-054 stored verbatim");
    passed++;
    await kill(p);
  });

  await test("T357/REQ-312 + T490/REQ-417: narration validation gate and startup probes", async () => {
    const p = await boot({ TTRPG_NARRATION_VALIDATION: "on" });
    await call(p, "manage_novel", { action: "create",  name: "w8b" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_npc", { action: "create",  name: "Corpse", stats: { hp: 0 } });
    const h1 = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    if (h1.narration_validation !== "on") throw new Error("REQ-312 narration_validation missing");
    if (typeof h1.narration_rejection_count !== "number") throw new Error("REQ-312 rejection count");
    if (h1.startup_probes?.ruleset_scan !== "completed") throw new Error("REQ-417 probe status");
    passed++;
    await kill(p);
  });

  // ── Wave 9: §5.8 Synthesis ──
  await test("T70/REQ-086: compress_audit format and INVALID_INPUT", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w9a" });
    await call(p, "set_badge", { badge: "game_master" });
    const ca = await call(p, "manage_diagnostics", { action: "compress",  max_entries: 5 });
    assertContains(ca, "Compressed audit log", "REQ-086 header line");
    const bad = await call(p, "manage_diagnostics", { action: "compress",  max_entries: 0 });
    assertContains(bad, "[INVALID_INPUT]", "REQ-086 zero entries");
    passed++;
    await kill(p);
  });

  await test("T476/REQ-087 + T119/REQ-115: scene type tagging and action pattern toggle", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w9b" });
    await call(p, "set_badge", { badge: "game_master" });
    const st = await call(p, "manage_scene", { action: "set",  description: "social scene", scene_type: "social" });
    assertContains(st, "[OK]", "REQ-087 scene type");
    const tg = await call(p, "manage_synthesis", { action: "toggle_action" });
    assertContains(tg, "[OK]", "REQ-115 action pattern toggle");
    passed++;
    await kill(p);
  });

  await test("T300/REQ-185 + T225/REQ-186: section token vocabulary and discoverability", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w9c" });
    await call(p, "set_badge", { badge: "game_master" });
    const health = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    if (!Array.isArray(health.section_tokens) || health.section_tokens.length === 0) throw new Error("REQ-185/186 section_tokens missing");
    for (const row of health.section_tokens) {
      if (typeof row.token !== "string" || typeof row.group !== "string" || typeof row.has_content !== "boolean") {
        throw new Error(`REQ-186a section_tokens row is missing a field: ${JSON.stringify(row)}`);
      }
    }
    const tokens: string[] = health.section_tokens.map((row: any) => row.token);
    if (!tokens.includes("scene_state") || !tokens.includes("narrative_threads") || !tokens.includes("countdowns")) {
      throw new Error(`REQ-185a token set incomplete: ${tokens.join(", ")}`);
    }
    const bad = await call(p, "manage_context", { action: "briefing_order",  sections: ["not_a_token"] });
    assertContains(bad, "[INVALID_INPUT]", "REQ-082 unknown token");
    const enumerated = (bad.match(/Valid tokens: (.*?)\./) ?? [])[1] ?? "";
    if (enumerated !== tokens.join(", ")) throw new Error("REQ-186b enumeration does not match spec_health.section_tokens");
    for (const query of ["briefing", "section ordering"]) {
      const found = await call(p, "manage_context", { action: "discover",  query });
      for (const token of tokens) {
        if (!found.includes(token)) throw new Error(`REQ-186a discover('${query}') omitted ${token}`);
      }
    }
    // REQ-186a/REQ-083g — the lore predicate agrees with the rendered section
    // under a fitting budget, with the badge set explicitly.
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_lore", { action: "set", key: "parity_fit", content: "A fitting lore line.", triggers: ["parity"], visibility: "shared" });
    await call(p, "manage_scene", { action: "set", description: "parity scene", location: "hall" });
    const fitBrief = await proto(p, "prompts/get", { name: "badge_briefing" });
    const fitHealth = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    const fitRow = fitHealth.section_tokens.find((r: any) => r.token === "lore");
    if (fitBrief.includes("### Lore") !== fitRow.has_content) throw new Error("REQ-186a lore has_content disagrees under a fitting budget");
    await kill(p);
    // An over-tight budget must omit the section and report no content.
    const tight = await boot({ TTRPG_MAX_LORE_TOKENS: "1" });
    await call(tight, "manage_novel", { action: "create", name: "w9c-tight" });
    await call(tight, "set_badge", { badge: "game_master" });
    await call(tight, "manage_lore", { action: "set", key: "parity_tight", content: `${"A long lore line ".repeat(8)}`, constant: true, visibility: "shared" });
    const tightBrief = await proto(tight, "prompts/get", { name: "badge_briefing" });
    const tightHealth = JSON.parse(await call(tight, "manage_diagnostics", { action: "health" }));
    const tightRow = tightHealth.section_tokens.find((r: any) => r.token === "lore");
    if (tightBrief.includes("### Lore") !== tightRow.has_content) throw new Error("REQ-186a lore has_content disagrees under an over-tight budget");
    if (tightRow.has_content !== false) throw new Error("REQ-186a has_content true for an omitted lore section");
    passed++;
    await kill(tight);
  });

  await test("T299/REQ-155: sticky counter decay", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w9d" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_lore", { action: "set",  key: "k", content: "c", triggers: ["fire"], sticky: 2, badge_scope: "shared" });
    await call(p, "manage_scene", { action: "set",  description: "the fire burns" });
    await call(p, "manage_scene", { action: "set",  description: "quiet now" });
    await call(p, "manage_scene", { action: "set",  description: "quiet now" });
    const brief = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertNotContains(brief, "Triggered Lore", "REQ-155 sticky entry not triggered");
    assertNotContains(brief, "the fire burns", "REQ-155 sticky content absent");
    passed++;
    await kill(p);
  });

  // ── T342/REQ-083 — dynamic lore lifecycle + visibility read gate ──
  await test("T342/REQ-083: dynamic lore lifecycle and visibility read gate", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create", name: "t342-lore" });
    await call(p, "set_badge", { badge: "game_master" });

    // REQ-083a — trigger, disable, re-enable, remove.
    await call(p, "manage_lore", { action: "set", key: "tavern_secret", content: "The barkeep is a retired assassin", triggers: ["tavern", "barkeep"] });
    await call(p, "manage_scene", { action: "set", description: "The tavern is quiet" });
    let brief = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(brief, "tavern_secret", "T342 lore set triggers");
    await call(p, "manage_lore", { action: "toggle", key: "tavern_secret" });
    brief = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertNotContains(brief, "tavern_secret", "T342 toggle off removes lore");
    await call(p, "manage_lore", { action: "toggle", key: "tavern_secret" });
    brief = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(brief, "tavern_secret", "T342 toggle on restores lore");
    await call(p, "manage_lore", { action: "remove", key: "tavern_secret" });
    brief = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertNotContains(brief, "tavern_secret", "T342 remove clears lore");

    // REQ-083d/083e — visibility gates Player read access; badge_scope does not.
    await call(p, "manage_lore", { action: "set", key: "shared_fact", content: "The town is walled", triggers: ["town"], badge_scope: "game_master", visibility: "shared" });
    const gmOnly = await call(p, "manage_lore", { action: "set", key: "gm_secret", content: "The mayor is a doppelganger", triggers: ["mayor"] });
    assertContains(gmOnly, "created", "T342 default visibility is gm_only");

    const created = await call(p, "manage_character", { action: "create", name: "Rogue" });
    const id = (created.match(/Entity id ([A-Za-z0-9_]+)/) ?? [])[1];
    if (!id) throw new Error("T342 entity id missing: " + created);
    await call(p, "manage_staging", { action: "presence", entity_ids: [id] });
    await call(p, "manage_scene", { action: "set", description: "Inside the town walls, the mayor waits" });

    await call(p, "set_badge", { badge: "player" });
    const list = await call(p, "manage_lore", { action: "list" });
    assertContains(list, "shared_fact", "T342 player list includes shared");
    assertNotContains(list, "gm_secret", "T342 player list hides gm_only");
    const get = await call(p, "manage_lore", { action: "get", key: "gm_secret" });
    assertContains(get, "[NOT_FOUND]", "T342 player get hides gm_only");
    const active = await proto(p, "resources/read", { uri: "lore://active" });
    assertContains(active, "shared_fact", "T342 lore://active includes shared");
    assertNotContains(active, "gm_secret", "T342 lore://active hides gm_only");
    const graph = await proto(p, "resources/read", { uri: "graph://novel" });
    assertContains(graph, "shared_fact", "T342 graph://novel includes shared");
    assertNotContains(graph, "gm_secret", "T342 graph://novel hides gm_only");
    brief = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(brief, "shared_fact", "T342 player briefing includes shared");
    assertNotContains(brief, "gm_secret", "T342 player briefing hides gm_only");

    // REQ-083d/083f — reveal marks player_discovered and records the knower;
    // the presence gate hides it when no knower attends.
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_lore", { action: "set", key: "well_secret", content: "The well leads to the undercity", triggers: ["well"] });
    const revealed = await call(p, "manage_lore", { action: "reveal", key: "well_secret", entity_id: id });
    assertContains(revealed, "revealed", "T342 reveal marks lore player_discovered");
    await call(p, "manage_scene", { action: "set", description: "At the old well" });
    await call(p, "set_badge", { badge: "player" });
    brief = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(brief, "well_secret", "T342 discovered lore fires with the knower present");
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_staging", { action: "presence", entity_ids: [] });
    await call(p, "set_badge", { badge: "player" });
    brief = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertNotContains(brief, "well_secret", "T342 presence gate hides discovered lore without a knower");
    await kill(p);
  });

  await test("T307/REQ-231 + T322/REQ-263: per-module toggle and auto-trigger reporting", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w9e" });
    await call(p, "set_badge", { badge: "game_master" });
    const bad = await call(p, "manage_synthesis", { action: "toggle",  module: "nope", enabled: false });
    assertContains(bad, "[INVALID_INPUT]", "REQ-231 unknown module");
    const h = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    if (!("synthesis_auto_trigger" in h)) throw new Error("REQ-263 auto-trigger missing");
    passed++;
    await kill(p);
  });

  await test("T321/REQ-262 + T323/REQ-264 + T326/REQ-265: synthesize tool and briefing presence", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w9f" });
    await call(p, "set_badge", { badge: "game_master" });
    const s = await call(p, "manage_synthesis", { action: "run" });
    assertContains(s, "[OK]", "REQ-262 synthesize runs");
    const s2 = await call(p, "manage_synthesis", { action: "run" });
    assertContains(s2, "up to date", "REQ-262 staleness fingerprint");
    passed++;
    await kill(p);
  });

  await test("T355/REQ-310: campaign memory counts", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w9g" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_npc", { action: "create",  name: "MemNpc" });
    const h = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    if (h.campaign_memory?.npcs < 1) throw new Error("REQ-310 campaign_memory npcs missing");
    const brief = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(brief, "Campaign Memory", "REQ-310 briefing section");
    passed++;
    await kill(p);
  });

  await test("T375/REQ-328 + T378/REQ-331: lore-world and story-world coupling", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w9h" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_lore", { action: "set",  key: "altar", content: "The altar hums", triggers: ["altar"], world_target: "altar_01" });
    const s = await storyRecord(p, { action: "record",  type: "moment", entry: "Found the door" });
    assertContains(s, "[OK]", "REQ-331 record_story");
    passed++;
    await kill(p);
  });

  await test("T302/REQ-226: narrative voice profiles resource", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w9i" });
    const r = await proto(p, "resources/read", { uri: "synthesis://narrative_voices" });
    assertContains(r, "Narrative Voice Profiles", "REQ-226 narrative voices resource");
    passed++;
    await kill(p);
  });

  // ── Wave 10: §5.10 World-model couplings ──
  await test("T240/REQ-197 + T333/REQ-283: description modes and verb coverage", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w10a" });
    await call(p, "set_badge", { badge: "game_master" });
    const b = await call(p, "run_command", { command: "brief" });
    assertContains(b, "[OK]", "REQ-197 brief mode");
    const v = await call(p, "run_command", { command: "verbs" });
    assertContains(v, "core (7)", "REQ-283 verb tiers");
    const h = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    if (typeof h.parser_verb_coverage?.core !== "number") throw new Error("REQ-283 parser_verb_coverage");
    if (h.description_mode !== "brief") throw new Error("REQ-197 description_mode");

    // REQ-196d/REQ-283b/T333 — one canonical help text, alias-identical, with
    // categories, descriptions, and tier grouping.
    const helpText = await call(p, "run_command", { command: "help" });
    assertContains(helpText, "navigation", "REQ-196d help category");
    assertContains(helpText, "Pick up a portable thing", "REQ-196d help description");
    assertContains(helpText, "core (7)", "REQ-283b tier grouping");
    if (v !== helpText) throw new Error("T333: `verbs` must be byte-identical to `help`");

    // REQ-197a/T240 — exits render as the final status line, not in the body.
    await call(p, "manage_world", { action: "create_room",  name: "vestibule", description: "A tiled vestibule." });
    await call(p, "manage_world", { action: "create_room",  name: "corridor", description: "A narrow corridor." });
    await call(p, "manage_world", { action: "create_exit",  direction: "north", room_a: "vestibule", room_b: "corridor" });
    await call(p, "manage_character", { action: "create",  name: "Looker", description: "observer" });
    await call(p, "manage_character", { action: "set_active",  entity_id: "character_01" });
    await call(p, "run_command", { command: "normal" });
    const look = await call(p, "run_command", { command: "look" });
    const lines = look.split("\n").filter((l: string) => l.trim().length > 0);
    if (!lines[0].includes("vestibule")) throw new Error(`REQ-197 first line must be the room name: ${look}`);
    if (!look.includes("A tiled vestibule.")) throw new Error(`REQ-197 verbatim description missing: ${look}`);
    if (!lines[lines.length - 1].startsWith("Exits:")) throw new Error(`REQ-197 exits must be the final status line: ${look}`);

    // REQ-197c/d — the detail signal is the session detail control: three
    // values, room-mode override, Player-Detail line, and a rich-mode lore
    // notice. The signal is Player-badge only.
    await call(p, "set_badge", { badge: "player" });
    const terse = await call(p, "manage_character", { action: "signal",  signal: "detail", value: "terse" });
    assertContains(terse, "[OK]", "REQ-197c detail terse accepted");
    const hTerse = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    if (hTerse.detail_level !== "terse") throw new Error(`REQ-197c detail_level must be terse: ${JSON.stringify(hTerse.detail_level)}`);
    const terseLook = await call(p, "run_command", { command: "look" });
    if (terseLook.includes("A tiled vestibule.")) throw new Error(`REQ-197d terse must override the room mode: ${terseLook}`);
    const briefing = await proto(p, "prompts/get", { name: "badge_briefing", arguments: {} });
    assertContains(briefing, "Player-Detail", "REQ-197d Player-Detail line");
    assertContains(briefing, "terse", "REQ-197d Player-Detail value");
    const badDetail = await call(p, "manage_character", { action: "signal",  signal: "detail", value: "loud" });
    assertContains(badDetail, "[INVALID_INPUT]", "REQ-197c invalid detail value refused");
    assertContains(badDetail, "terse", "REQ-197c invalid detail names the values");

    // A `brief` command while terse records the chosen mode but output stays terse.
    await call(p, "run_command", { command: "brief" });
    if ((await call(p, "run_command", { command: "look" })).includes("A tiled vestibule.")) {
      throw new Error("REQ-197d a brief command must not defeat an active terse level");
    }
    // rich forces full descriptions even though the chosen mode is brief.
    await call(p, "manage_character", { action: "signal",  signal: "detail", value: "rich" });
    const richLook = await call(p, "run_command", { command: "look" });
    assertContains(richLook, "A tiled vestibule.", "REQ-197c rich forces the full description");
    // rich -> normal restores the chosen brief mode without a prior terse.
    await call(p, "manage_character", { action: "signal",  signal: "detail", value: "normal" });
    if ((await call(p, "run_command", { command: "look" })).includes("A tiled vestibule.")) {
      throw new Error("REQ-197c rich->normal must restore the chosen brief mode");
    }
    // rich -> terse -> normal restores brief, not the forced verbose.
    await call(p, "manage_character", { action: "signal",  signal: "detail", value: "rich" });
    await call(p, "manage_character", { action: "signal",  signal: "detail", value: "terse" });
    await call(p, "manage_character", { action: "signal",  signal: "detail", value: "normal" });
    if ((await call(p, "run_command", { command: "look" })).includes("A tiled vestibule.")) {
      throw new Error("REQ-197c rich->terse->normal must restore brief, not the forced verbose");
    }
    // normal after terse restores a previously chosen verbose mode.
    await call(p, "run_command", { command: "verbose" });
    await call(p, "manage_character", { action: "signal",  signal: "detail", value: "terse" });
    await call(p, "manage_character", { action: "signal",  signal: "detail", value: "normal" });
    assertContains(await call(p, "run_command", { command: "look" }), "A tiled vestibule.", "REQ-197c normal after terse restores the chosen verbose mode");

    // rich-mode lore notice: a shared world-targeted entry becomes active on entry.
    await call(p, "manage_character", { action: "signal",  signal: "detail", value: "rich" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_lore", { action: "set",  key: "corridor-lore", content: "The corridor hums.", visibility: "shared", world_target: "corridor" });
    const richMove = await call(p, "run_command", { command: "go north" });
    assertContains(richMove, "[lore] corridor-lore", "REQ-197c rich lore notice");

    passed++;
    await kill(p);
  });

  await test("T373/REQ-326 + T374/REQ-327: scene-world and NPC-world coupling", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w10b" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_world", { action: "create_room",  name: "Throne Room", description: "golden" });
    await call(p, "manage_npc", { action: "create",  name: "Blacksmith", location: "Throne Room" });
    await call(p, "manage_scene", { action: "set",  description: "The throne room", location: "Throne Room" });
    const cur = await proto(p, "resources/read", { uri: "scene://current" });
    assertContains(cur, "Throne Room", "REQ-326 scene-world coupling room match");
    const npcs = JSON.parse(await proto(p, "resources/read", { uri: "npcs://?format=json" }));
    const id = Object.keys(npcs)[0];
    const upd = await call(p, "manage_npc", { action: "update",  npc_id: id, location: "Inn" });
    assertContains(upd, "[OK]", "REQ-327 update_npc location");
    passed++;
    await kill(p);
  });

  await test("T419/REQ-368: countdown world_effect fires and applies", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w10c" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_world", { action: "create_room",  name: "cellar", description: "dry" });
    await call(p, "manage_countdown", { action: "set",  name: "flood", ticks: 1, type: "narrative", world_effect: { type: "describe", target: "cellar", value: "Knee-deep water" } });
    await call(p, "manage_countdown", { action: "advance",  name: "flood" });
    const cur = await proto(p, "resources/read", { uri: "scene://current" });
    void cur;
    const room = await proto(p, "resources/read", { uri: "room://cellar" });
    assertContains(room, "Knee-deep water", "REQ-368 world_effect applied");
    passed++;
    await kill(p);
  });

  await test("T419b/REQ-368: countdown exit effect removes the exit", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w10exit" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_world", { action: "create_room",  name: "vault", description: "sealed" });
    await call(p, "manage_world", { action: "create_room",  name: "outside", description: "open air" });
    await call(p, "manage_world", { action: "create_exit",  room: "vault", direction: "out", room_b: "outside" });
    const before = await proto(p, "resources/read", { uri: "room://vault" });
    assertContains(before, "out → outside", "REQ-368 exit exists before firing");
    await call(p, "manage_countdown", { action: "set",  name: "seal", ticks: 1, type: "narrative", world_effect: { type: "exit", target: "vault", direction: "out" } });
    await call(p, "manage_countdown", { action: "advance",  name: "seal" });
    const after = await proto(p, "resources/read", { uri: "room://vault" });
    assertNotContains(after, "out →", "REQ-368 bare-direction exit effect removes the exit");
    passed++;
    await kill(p);
  });

  await test("T370/REQ-323 + REQ-325: resolve blocks a closed door and emits override hints", async () => {
    const p = await boot();
    const created = await call(p, "manage_novel", { action: "create",  name: "w10r" });
    assertContains(created, "[OK]", "REQ-323 resolve novel created");
    await call(p, "set_badge", { badge: "game_master" });
    const chr = await call(p, "manage_character", { action: "create",  name: "Rogue" });
    const pcId = (chr.match(/Entity id ([A-Za-z0-9_]+)/) ?? [])[1] ?? "character_01";
    await call(p, "manage_character", { action: "set_active",  entity_id: pcId });
    await call(p, "manage_world", { action: "create_room",  name: "Entrance", description: "A cold threshold." });
    await call(p, "manage_world", { action: "create_room",  name: "Hall", description: "A long hall." });
    await call(p, "manage_world", { action: "create_exit",  direction: "north", room_a: "Entrance", room_b: "Hall" });
    await call(p, "manage_world", { action: "create_room",  name: "Chapel", description: "A dark chapel." });
    await call(p, "manage_world", { action: "create_thing",  name: "iron door", kind: "door", location: "Hall", locked: true, fixed: true });
    await call(p, "manage_world", { action: "create_exit",  direction: "north", room_a: "Hall", room_b: "Chapel", door: "iron door" });

    // Entrance -> Hall is open: resolved with the destination context.
    const open = JSON.parse(await call(p, "run_command", { action: "resolve",  intent: "go north" }));
    if (open.status !== "resolved" || !String(JSON.stringify(open.room_context ?? {})).includes("Hall")) {
      throw new Error(`REQ-323 open exit should resolve to Hall: ${JSON.stringify(open).slice(0, 300)}`);
    }
    // Move the active entity into Hall; the north exit is a locked door.
    await call(p, "run_command", { command: "go north" });

    const noOverride = JSON.parse(await call(p, "run_command", { action: "resolve",  intent: "go north" }));
    if (noOverride.status !== "blocked" || noOverride.constraint !== "locked") {
      throw new Error(`REQ-325b locked door should block with constraint locked: ${JSON.stringify(noOverride)}`);
    }
    if ("override_hints" in noOverride) throw new Error(`REQ-325c no override: hints must be absent: ${JSON.stringify(noOverride)}`);

    // Inject a catalog entry for the active entity and a foreign entity's entry.
    const exportText = await call(p, "manage_archive", { action: "export",  format: "json", scope: "full" });
    const bundle = JSON.parse(exportText);
    bundle.novel.constraint_overrides = [
      { type: "door", name: "Knock", source: "spell", prerequisites: ["1 slot"], slots_remaining: 1, entities: [pcId] },
      { type: "door", name: "Passwall", source: "spell", prerequisites: ["level 9"], slots_remaining: 2, entities: ["character_99"] },
    ];
    delete bundle.integrity;
    const imported = await call(p, "manage_archive", { action: "import",  mode: "replace", data: JSON.stringify(bundle) });
    assertContains(imported, "imported (replace mode)", "REQ-325 override import");
    await call(p, "set_badge", { badge: "game_master" });

    const hinted = JSON.parse(await call(p, "run_command", { action: "resolve",  intent: "go north" }));
    if (hinted.status !== "blocked" || hinted.constraint !== "locked") {
      throw new Error(`REQ-325b an override must not resolve past the door: ${JSON.stringify(hinted)}`);
    }
    const hints = (hinted.override_hints ?? []) as string[];
    if (!hints.includes("Knock (1 slot remaining) can open it.")) {
      throw new Error(`REQ-325b hint text wrong: ${JSON.stringify(hints)}`);
    }
    if (!hints.some((h) => h.includes("Passwall"))) {
      throw new Error(`REQ-325c GM errors enumerate all known overrides: ${JSON.stringify(hints)}`);
    }

    const noExit = JSON.parse(await call(p, "run_command", { action: "resolve",  intent: "go east" }));
    if (noExit.status !== "blocked" || noExit.constraint !== "exit") {
      throw new Error(`REQ-323b missing exit should block with constraint exit: ${JSON.stringify(noExit)}`);
    }

    const toolsRaw = await send(p, { method: "tools/list", params: {} });
    const toolsText = JSON.stringify(toolsRaw.result?.tools ?? []);
    assertContains(toolsText, "run_command", "REQ-323 resolve tool registered");

    await call(p, "set_badge", { badge: "player" });
    const forbidden = await call(p, "run_command", { action: "resolve",  intent: "go north" });
    assertContains(forbidden, "[FORBIDDEN]", "REQ-323a Player resolve forbidden");

    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_novel", { action: "create",  name: "w10r-empty" });
    const noWorld = JSON.parse(await call(p, "run_command", { action: "resolve",  intent: "go north" }));
    if (noWorld.status !== "no_world_model") throw new Error(`REQ-323a unpopulated world: ${JSON.stringify(noWorld)}`);
    passed++;
    await kill(p);
  });

  await test("T372/REQ-325: constraint override catalog", async () => {
    const p = await boot();
    const created = await call(p, "manage_novel", { action: "create",  name: "w10d" });
    assertContains(created, "[OK]", "REQ-325 novel created");
    await call(p, "set_badge", { badge: "game_master" });
    const chr = await call(p, "manage_character", { action: "create",  name: "Oracle" });
    const pcId = (chr.match(/Entity id ([A-Za-z0-9_]+)/) ?? [])[1] ?? "character_01";
    await call(p, "manage_character", { action: "set_active",  entity_id: pcId });

    const exportText = await call(p, "manage_archive", { action: "export",  format: "json", scope: "full" });
    const bundle = JSON.parse(exportText);
    bundle.novel.constraint_overrides = [
      { type: "door", name: "Knock", source: "spell", prerequisites: ["1 slot"], slots_remaining: 1, entities: [pcId] },
      { type: "door", name: "Passwall", source: "spell", prerequisites: ["level 9"], entities: ["character_99"] },
      { type: "door", name: "Darkvision", source: "spell", prerequisites: ["level 1"], match_all: true },
    ];
    delete bundle.integrity;
    const imported = await call(p, "manage_archive", { action: "import",  mode: "replace", data: JSON.stringify(bundle) });
    assertContains(imported, "imported (replace mode)", "REQ-325 import");

    const gm = await proto(p, "resources/read", { uri: "constraints://active?format=json" });
    assertContains(gm, "Knock", "REQ-325 GM sees attributed override");
    assertContains(gm, "Passwall", "REQ-325 GM sees other-entity override");
    assertContains(gm, "Darkvision", "REQ-325 GM sees match_all override");
    const gmList = JSON.parse(gm);
    if (!Array.isArray(gmList) || gmList.length !== 3) throw new Error(`REQ-325 GM list size: ${gm}`);
    for (const entry of gmList) {
      if (!entry.type || !entry.source || !Array.isArray(entry.prerequisites)) {
        throw new Error(`REQ-325 entry must carry type, source, prerequisites: ${JSON.stringify(entry)}`);
      }
    }

    await call(p, "set_badge", { badge: "player" });
    const playerHealth = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    if (playerHealth.constraint_override_counts !== undefined) {
      throw new Error(`REQ-325a Player health must omit constraint_override_counts: ${JSON.stringify(playerHealth.constraint_override_counts)}`);
    }
    const player = await proto(p, "resources/read", { uri: "constraints://active?format=json" });
    assertContains(player, "Knock", "REQ-325 Player sees own override");
    assertContains(player, "Darkvision", "REQ-325 Player sees match_all override");
    assertNotContains(player, "Passwall", "REQ-325 Player must not see another entity's override");

    // No active entity: only match_all entries survive.
    const empty = await call(p, "manage_novel", { action: "create",  name: "w10d-empty" });
    assertContains(empty, "[OK]", "REQ-325 empty novel created");
    await call(p, "set_badge", { badge: "game_master" });
    const emptyExport = JSON.parse(await call(p, "manage_archive", { action: "export",  format: "json", scope: "full" }));
    emptyExport.novel.constraint_overrides = [
      { type: "door", name: "Knock", source: "spell", entities: ["character_01"] },
      { type: "door", name: "Darkvision", source: "spell", match_all: true },
    ];
    delete emptyExport.integrity;
    await call(p, "manage_archive", { action: "import",  mode: "replace", data: JSON.stringify(emptyExport) });
    await call(p, "set_badge", { badge: "player" });
    const noEntity = await proto(p, "resources/read", { uri: "constraints://active" });
    assertContains(noEntity, "Darkvision", "REQ-325 no-entity Player sees match_all");
    assertNotContains(noEntity, "Knock", "REQ-325 no-entity Player drops unattributable overrides");

    await call(p, "set_badge", { badge: "game_master" });
    const h = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    const counts = h.constraint_override_counts;
    if (counts?.total !== 2) throw new Error(`REQ-325 total count wrong: ${JSON.stringify(counts)}`);
    if (counts?.by_type?.door !== 2) throw new Error(`REQ-325 by_type wrong: ${JSON.stringify(counts)}`);
    if (counts?.by_source?.spell !== 2) throw new Error(`REQ-325 by_source wrong: ${JSON.stringify(counts)}`);
    passed++;
    await kill(p);
  });

  await test("T354/REQ-284: implicit action hints on locked open", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w10e" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_character", { action: "create",  name: "W" });
    await call(p, "manage_character", { action: "set_active",  entity_id: "character_01" });
    await call(p, "manage_world", { action: "create_room",  name: "Hall", description: "h" });
    await call(p, "manage_world", { action: "create_room",  name: "Shore", description: "s" });
    await call(p, "manage_world", { action: "create_exit",  direction: "north", room_a: "Hall", room_b: "Shore" });
    await call(p, "manage_world", { action: "create_thing",  name: "chest", description: "a chest", openable: true, lockable: true, locked: true, fixed: true, location: "Hall" });
    const noKey = await call(p, "run_command", { command: "open chest" });
    assertContains(noKey, "[ERROR] [RULE_VIOLATION]", "REQ-284b locked open is a rule violation");
    if (noKey.includes("Hint:")) throw new Error(`REQ-284b no key exists, no hint expected: ${noKey}`);
    await call(p, "manage_world", { action: "create_thing",  name: "iron key", description: "k", location: "Hall" });
    const hint = await call(p, "run_command", { command: "open chest" });
    assertContains(hint, "Hint: You need the iron key (Hall) first.", "REQ-284a/b hint names the reachable key and its room");

    // REQ-284c/e — a readable thing inside a closed container names the
    // container; a vehicle one open exit away names the direction and room.
    await call(p, "manage_world", { action: "create_thing",  name: "glass jar", description: "j", openable: true, fixed: true, transparent: true, location: "Hall" });
    await call(p, "manage_world", { action: "create_thing",  name: "inscription", description: "i", readable: true, read_text: "Beware.", fixed: true, location: "glass jar", location_type: "container" });
    const jarRead = await call(p, "run_command", { command: "read inscription" });
    assertContains(jarRead, "[ERROR] [RULE_VIOLATION]", "REQ-284c unreadable-in-closed-container is a rule violation");
    assertContains(jarRead, "Hint: The inscription is inside the glass jar — open it first.", "REQ-284c/e closed-container hint");
    await call(p, "manage_world", { action: "create_thing",  name: "raft", kind: "vehicle", enterable: true, description: "A raft.", location: "Shore" });
    const raftEnter = await call(p, "run_command", { command: "enter raft" });
    assertContains(raftEnter, "[NOT_FOUND]", "REQ-284c adjacent-room enter still reports NOT_FOUND");
    assertContains(raftEnter, "Hint: The raft is in the Shore (north) — go north first.", "REQ-284c adjacent-room vehicle hint");

    // No hint for a container in an adjacent room, a switched-off device, or a
    // name that matches nothing anywhere.
    await call(p, "manage_world", { action: "create_thing",  name: "crate", kind: "container", openable: true, fixed: true, location: "Shore" });
    const crateEnter = await call(p, "run_command", { command: "enter crate" });
    assertContains(crateEnter, "[NOT_FOUND]", "REQ-284c adjacent container is not enterable here");
    if (crateEnter.includes("Hint:")) throw new Error(`REQ-284c adjacent container must not hint: ${crateEnter}`);
    await call(p, "manage_world", { action: "create_thing",  name: "lantern", kind: "device", lit: true, switchable: true, switched_on: false, fixed: true, location: "Hall" });
    const lanternEnter = await call(p, "run_command", { command: "enter lantern" });
    if (lanternEnter.includes("Hint:")) throw new Error(`REQ-284c switched-off device must not hint: ${lanternEnter}`);
    const nowhere = await call(p, "run_command", { command: "enter nonexistent" });
    assertContains(nowhere, "[NOT_FOUND]", "REQ-284c unknown target keeps NOT_FOUND");
    if (nowhere.includes("Hint:")) throw new Error(`REQ-284c unknown target must not hint: ${nowhere}`);
    passed++;
    await kill(p);
  });

  await test("T553/REQ-284f: bound-key unlock enforcement", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w10g" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_character", { action: "create",  name: "K" });
    await call(p, "manage_character", { action: "set_active",  entity_id: "character_01" });
    await call(p, "manage_world", { action: "create_room",  name: "Hall", description: "h" });
    await call(p, "manage_world", { action: "create_room",  name: "Vault", description: "v" });
    await call(p, "manage_world", { action: "create_thing",  name: "door", description: "d", kind: "door", lockable: true, locked: true, fixed: true, location: "Hall", key: "brass key" });
    await call(p, "manage_world", { action: "create_thing",  name: "brass key", description: "k", location: "Vault" });
    const noKey = await call(p, "run_command", { command: "unlock door" });
    assertContains(noKey, "locked", "REQ-284f bound-key locked message");
    await call(p, "manage_world", { action: "update_thing",  name: "brass key", location: "Hall" });
    const hint = await call(p, "run_command", { command: "unlock door" });
    assertContains(hint, "Hint: You need the brass key", "REQ-284f reachable bound-key hint");
    await call(p, "run_command", { command: "take brass key" });
    const withKey = await call(p, "run_command", { command: "unlock door" });
    assertContains(withKey, "[OK]", "REQ-284f unlock with the bound key");
    await call(p, "manage_world", { action: "create_thing",  name: "latch", description: "l", kind: "door", lockable: true, locked: true, fixed: true, location: "Hall" });
    const free = await call(p, "run_command", { command: "unlock latch" });
    assertContains(free, "unlock", "REQ-284f unbound lock unlocks freely");
    await call(p, "manage_world", { action: "create_thing",  name: "The Vault Door", description: "vd", kind: "door", lockable: true, locked: true, fixed: true, location: "Hall" });
    await call(p, "run_command", { command: "unlock vault door" });
    const reopened = await call(p, "run_command", { command: "open vault door" });
    assertContains(reopened, "[OK]", "article-less unlock persists so the door opens");
    passed++;
    await kill(p);
  });

  await test("T418/REQ-367: property propagation across containment", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w10f" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_character", { action: "create",  name: "W2" });
    await call(p, "manage_world", { action: "create_room",  name: "Dark", description: "d" });
    await call(p, "manage_world", { action: "create_thing",  name: "glass jar", description: "j", openable: true, fixed: true, transparent: true, location: "Dark" });
    await call(p, "manage_world", { action: "create_thing",  name: "lantern", description: "l", lit: true, switched_on: true, location: "glass jar", location_type: "container" });
    const look = await call(p, "run_command", { command: "look" });
    assertContains(look, "glowing lantern", "REQ-367 transparent container propagation");
    passed++;
    await kill(p);
  });

  // ── Wave 11: §5.16/§5.17 Ruleset packages + §5.4 workflows ──
  await test("T441/REQ-380: Novel ruleset binding, health count, unknown-ruleset rejection", async () => {
    seedRuleset();
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w11a", ruleset: "wave1test" });
    await call(p, "set_badge", { badge: "game_master" });
    const h = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    if (h.rulesets_installed !== 1) throw new Error(`REQ-380 rulesets_installed ${h.rulesets_installed}`);
    const info = await call(p, "manage_novel", { action: "info" });
    assertContains(info, "wave1test", "REQ-380 info reports bound ruleset");
    const bad = await call(p, "manage_novel", { action: "create",  name: "w11bad", ruleset: "nonexistent" });
    assertContains(bad, "[INVALID_INPUT]", "REQ-380 unknown ruleset rejected");
    assertContains(bad, "Valid rulesets", "REQ-380 valid rulesets enumerated");
    passed++;
    await kill(p);
  });

  // ── REQ-389b/c package integrity and install surface ──
  await test("T452/T453/REQ-389: package serves tools; bound-package removal refused; list reports state", async () => {
    seedRuleset();
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w11p", ruleset: "wave1test" });
    await call(p, "set_badge", { badge: "game_master" });
    const look = await call(p, "wave1test_lookup_spell", { key: "fireball" });
    assertContains(look, "Evocation", "REQ-389 package tool serves without source Markdown");
    const remove = await call(p, "manage_ruleset", { action: "remove",  slug: "wave1test" });
    assertContains(remove, "[STATE_CONFLICT]", "REQ-389c remove refused while Novel bound");
    const list = await call(p, "manage_ruleset", { action: "list" });
    assertContains(list, "wave1test", "REQ-389c list reports installed package");
    passed++;
    await kill(p);
  });

  await test("T453/T155/REQ-389c: package prompts register at startup and deregister on remove", async () => {
    seedRuleset();
    seedSecondRuleset();
    const p = await boot();
    const listed = await send(p, { method: "prompts/list", params: {} });
    const prompts = listed?.result?.prompts ?? [];
    const names = prompts.map((x: any) => x.name);
    assertContains(names.join(","), "wave1test_intro", "package prompt listed");
    assertContains(names.join(","), "intro", "host prompt still listed");
    const host = prompts.find((x: any) => x.name === "intro");
    assertContains(host?.description ?? host?.title ?? "", "Introduction", "host prompt title preserved");
    const got = await send(p, { method: "prompts/get", params: { name: "wave1test_intro", arguments: {} } });
    const messages = got?.result?.messages ?? [];
    if (messages.length !== 1 || messages[0]?.role !== "user") throw new Error("package prompt did not return exactly one user message");
    assertContains(messages[0]?.content?.text ?? "", "Wave1 test ruleset", "package prompt text served");
    const health = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    const ph = (health.prompt_health ?? []).find((x: any) => x.name === "wave1test_intro");
    if (!ph || ph.length <= 0 || typeof ph.budget !== "number") throw new Error("package prompt health entry missing");
    assertContains(JSON.stringify(health.package_prompts ?? {}), "collides with a host prompt", "host prompt collision reported");
    await call(p, "manage_novel", { action: "create", name: "prompt-mismatch", ruleset: "wave2test" });
    const mismatched = await send(p, { method: "prompts/get", params: { name: "wave1test_intro", arguments: {} } });
    assertContains(mismatched?.error?.message ?? "", "[INVALID_INPUT]", "ruleset-mismatched package prompt refused");
    await call(p, "set_badge", { badge: "game_master" });
    const removed = await call(p, "manage_ruleset", { action: "remove", slug: "wave1test" });
    assertContains(removed, "removed", "package removed");
    const after = await send(p, { method: "prompts/list", params: {} });
    const afterNames = (after?.result?.prompts ?? []).map((x: any) => x.name);
    assertNotContains(afterNames.join(","), "wave1test_intro", "package prompt deregistered on remove");
    const gone = await send(p, { method: "prompts/get", params: { name: "wave1test_intro", arguments: {} } });
    if (!gone?.error) throw new Error("removed package prompt still served");
    await kill(p);
    seedRuleset();
    passed++;
  });

  await test("T155/REQ-118: package prompt text respects the prompt budget", async () => {
    seedRuleset();
    const p = await boot({ TTRPG_MAX_BRIEFING_TOKENS: "80" });
    const got = await send(p, { method: "prompts/get", params: { name: "wave1test_long", arguments: {} } });
    const text = (got?.result?.messages ?? []).map((m: any) => m?.content?.text ?? "").join("\n");
    assertContains(text, "[truncated", "package prompt budget truncation");
    await kill(p);
    passed++;
  });

  await test("T453/REQ-389c: runtime install registers prompts without restart", async () => {
    const p = await boot();
    await call(p, "set_badge", { badge: "game_master" });
    const beforeCount = JSON.parse(await call(p, "manage_diagnostics", { action: "health" })).tool_count;
    const runtimeTool = {
      name: "lookup_runtime", title: "Lookup Runtime",
      description: "Look up a runtime entry. Use when: testing runtime install. Do NOT use when: another package serves it.",
      kind: "lookup", group: "lookup", phases: ["none", "setup", "scene", "combat", "downtime", "closed"], mutation_class: "read", collection: "concepts",
      inputSchema: { type: "object", properties: { key: { type: "string", description: "The entry key." } } },
    };
    const runtimeResources = [{ name: "runtime_entry", uri: "runtime://entry", title: "Runtime Entry", mimeType: "text/plain", text: "runtime resource text" }];
    const runtime: any = {
      manifest: { slug: "rtprompt", name: "Runtime Prompt", host_version: "2026.10.20", package_format: PACKAGE_FORMAT, content_hash: "TBD", built_at: "2026-10-20", counts: { index: 1 } },
      index: [{ id: "runtime_entry", anchor: "Runtime > Entry", source_file: "runtime.md", content: "runtime entry text", category: "Entry", confidence: "high" }],
      model: { concepts: { runtime_entry: { name: "Runtime Entry" } }, tables: {}, generation_tables: {} },
      tools: [runtimeTool], resources: runtimeResources,
      prompts: [{ name: "runtime_intro", title: "Runtime Introduction", text: "A runtime-installed package prompt." }],
    };
    runtime.manifest.content_hash = contentHash(runtime);
    const installed = await call(p, "manage_ruleset", { action: "install", slug: "rtprompt", manifest: runtime.manifest, index: runtime.index, model: runtime.model, tools: runtime.tools, resources: runtime.resources, prompts: runtime.prompts });
    assertContains(installed, "installed", "runtime package installed");
    // REQ-558 — the runtime-installed package's tools serve immediately.
    const immediate = await call(p, "rtprompt_lookup_runtime", { key: "runtime_entry" });
    assertContains(immediate, "runtime entry text", "runtime package tool did not serve without restart");
    // REQ-389c — declared resources are listed and readable.
    const resourceList = await send(p, { method: "resources/list", params: {} });
    assertContains(JSON.stringify(resourceList?.result ?? {}), "runtime://entry", "runtime resource not listed");
    const read = await send(p, { method: "resources/read", params: { uri: "runtime://entry" } });
    assertContains(JSON.stringify(read?.result ?? {}), "runtime resource text", "runtime resource not readable");
    const listed = await send(p, { method: "prompts/list", params: {} });
    assertContains((listed?.result?.prompts ?? []).map((x: any) => x.name).join(","), "runtime_intro", "runtime prompt registered without restart");
    const removed = await call(p, "manage_ruleset", { action: "remove", slug: "rtprompt" });
    assertContains(removed, "removed", "runtime package removed");
    const after = await send(p, { method: "prompts/list", params: {} });
    assertNotContains((after?.result?.prompts ?? []).map((x: any) => x.name).join(","), "runtime_intro", "runtime prompt deregistered");
    // REQ-389c — the removed package's tools leave the served list and the
    // reported count, and its resources are deregistered rather than filtered.
    const scoped = await send(p, { method: "tools/list", params: { _meta: { scope: "all", profile: "full" } } });
    const scopedNames = (scoped?.result?.tools ?? []).map((x: any) => x.name);
    assertNotContains(scopedNames.join(","), "rtprompt_lookup_runtime", "removed package tool still listed");
    assertNotContains(scopedNames.join(","), "rtprompt_", "removed package prefix still listed");
    const healthAfterRemove = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    if (healthAfterRemove.tool_count !== beforeCount) throw new Error(`REQ-389c tool_count ${healthAfterRemove.tool_count} != ${beforeCount}`);
    if (healthAfterRemove.resource_uris.some((r: any) => r.uri === "runtime://entry")) throw new Error("REQ-389c removed resource still reported");
    // REQ-389c — a reinstall re-registers the same resource (no duplicate guard).
    assertContains(await call(p, "manage_ruleset", { action: "install", slug: "rtprompt", manifest: runtime.manifest, index: runtime.index, model: runtime.model, tools: runtime.tools, resources: runtime.resources, prompts: runtime.prompts }), "installed", "runtime package reinstalled");
    const reread = await send(p, { method: "resources/read", params: { uri: "runtime://entry" } });
    assertContains(JSON.stringify(reread?.result ?? {}), "runtime resource text", "reinstalled package resource not readable");
    // Leave the install set as the test found it: later tests count packages.
    assertContains(await call(p, "manage_ruleset", { action: "remove", slug: "rtprompt" }), "removed", "runtime package removed again");
    await kill(p);
    passed++;
  });

  // ── REQ-023b/REQ-025c — prompt registration lifecycle and live counts ──
  await test("T22/REQ-023b+REQ-025c: prompt registration lifecycle and live spec_health counts", async () => {
    const p = await boot();
    await call(p, "set_badge", { badge: "game_master" });
    // REQ-023b — every prompt carries a served title and every declared
    // argument carries a description. Host prompts declare no arguments except
    // run_workflow's required `intent`; the argument leg stays as a guard.
    const listed = await send(p, { method: "prompts/list", params: {} });
    const promptList: any[] = listed?.result?.prompts ?? [];
    if (promptList.length === 0) throw new Error("REQ-023b: prompts/list is empty");
    for (const prompt of promptList) {
      // The SDK's Prompt schema carries `description`; `server.prompt(name, title, cb)`
      // serves the human title there, so the served title reads title ?? description.
      const served = String(prompt?.description ?? prompt?.title ?? "");
      if (served.trim() === "") throw new Error(`REQ-023b: prompt '${prompt?.name}' carries no served title`);
      for (const arg of prompt?.arguments ?? []) {
        if (String(arg?.description ?? "").trim() === "") {
          throw new Error(`REQ-023b: prompt argument '${prompt?.name}.${arg?.name}' carries no description`);
        }
      }
    }
    // REQ-023b — prompts/get returns exactly one user-role message.
    for (const prompt of promptList) {
      const argumentsFor = prompt.name === "run_workflow" ? { intent: "look around the room" } : {};
      const got = await send(p, { method: "prompts/get", params: { name: prompt.name, arguments: argumentsFor } });
      if (got?.error) throw new Error(`REQ-023b: prompts/get '${prompt.name}' failed: ${got.error.message}`);
      const messages = got?.result?.messages ?? [];
      if (messages.length !== 1 || messages[0]?.role !== "user") {
        throw new Error(`REQ-023b: prompts/get '${prompt.name}' returned ${messages.length} message(s), role ${messages[0]?.role}`);
      }
    }
    // REQ-025c — counts derive from the live registrations at call time.
    const before = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    const stubTool = {
      name: "lookup_stub", title: "Stub Entry",
      description: "Look up a stub entry. Use when: asserting live registration. Do NOT use when: a real package serves it.",
      kind: "lookup", group: "lookup", phases: ["none", "setup", "scene", "combat", "downtime", "closed"], mutation_class: "read", collection: "concepts",
      inputSchema: { type: "object", properties: { key: { type: "string", description: "The stub key." } } },
    };
    const pkg: any = {
      manifest: { slug: "lifecycle", name: "Lifecycle Stub", host_version: "2026.10.20", package_format: PACKAGE_FORMAT, content_hash: "TBD", built_at: "2026-10-20", counts: { index: 0 } },
      index: [],
      model: { concepts: {}, tables: {}, generation_tables: {} },
      tools: [stubTool],
      resources: [],
      prompts: [{ name: "lifecycle_intro", title: "Lifecycle Introduction", text: "A stub prompt registered at runtime." }],
    };
    pkg.manifest.content_hash = contentHash(pkg);
    const installed = await call(p, "manage_ruleset", {
      action: "install", slug: "lifecycle", manifest: pkg.manifest, index: pkg.index,
      model: pkg.model, tools: pkg.tools, resources: pkg.resources, prompts: pkg.prompts,
    });
    assertContains(installed, "installed", "REQ-023b stub package installed without restart");
    const afterPrompts = await send(p, { method: "prompts/list", params: {} });
    assertContains((afterPrompts?.result?.prompts ?? []).map((x: any) => x.name).join(","), "lifecycle_intro", "REQ-023b stub prompt served without restart");
    const afterTools = await send(p, { method: "tools/list", params: { _meta: { scope: "all" } } });
    assertContains((afterTools?.result?.tools ?? []).map((x: any) => x.name).join(","), "lifecycle_lookup_stub", "REQ-023b stub tool served without restart");
    const after = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    if (after.tool_count !== before.tool_count + 1) {
      throw new Error(`REQ-025c: tool_count ${before.tool_count} -> ${after.tool_count}, expected +1 on install`);
    }
    if (after.prompt_count !== before.prompt_count + 1) {
      throw new Error(`REQ-025c: prompt_count ${before.prompt_count} -> ${after.prompt_count}, expected +1 on install`);
    }
    const removed = await call(p, "manage_ruleset", { action: "remove", slug: "lifecycle" });
    assertContains(removed, "removed", "REQ-023b stub package removed");
    const gonePrompts = await send(p, { method: "prompts/list", params: {} });
    assertNotContains((gonePrompts?.result?.prompts ?? []).map((x: any) => x.name).join(","), "lifecycle_intro", "REQ-023b stub prompt deregistered");
    await kill(p);
    // REQ-023b — removing the stub and restarting keeps it absent.
    const restarted = await boot();
    const afterRestart = await send(restarted, { method: "prompts/list", params: {} });
    assertNotContains((afterRestart?.result?.prompts ?? []).map((x: any) => x.name).join(","), "lifecycle_intro", "REQ-023b stub prompt absent after restart");
    const restartTools = await send(restarted, { method: "tools/list", params: { _meta: { scope: "all" } } });
    assertNotContains((restartTools?.result?.tools ?? []).map((x: any) => x.name).join(","), "lifecycle_lookup_stub", "REQ-023b stub tool absent after restart");
    await kill(restarted);
    passed++;
  });

  // ── REQ-024a — installed-package isolation and title pass-through ──
  await test("T35/REQ-024a: fixture-only package tools stay isolated and keep their declared titles", async () => {
    seedRuleset();
    const p = await boot();
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_novel", { action: "create", name: "isolation", ruleset: "wave1test" });
    const fixtureNames = ["create_delver", "roll_move", "start_confrontation"];
    const listed = await send(p, { method: "tools/list", params: {} });
    const targetNames: string[] = (listed?.result?.tools ?? []).map((x: any) => x.name);
    for (const name of fixtureNames) {
      const leaked = targetNames.filter((n) => n.endsWith(`_${name}`));
      assertNotContains(leaked.join(","), name, `REQ-024a fixture-only tool '${name}' absent from the target ruleset`);
    }
    const tools = fixtureNames.map((name) => ({
      name,
      title: name === "create_delver" ? "Create Delver" : name === "roll_move" ? "Roll Move" : "Start Confrontation",
      description: `A fixture-only ${name} action. Use when: serving the delver fixture. Do NOT use when: serving another ruleset.`,
      kind: name === "roll_move" ? "roll" : "lookup",
      collection: "concepts",
      inputSchema: { type: "object", properties: { name: { type: "string", description: "The delver or move name." } } },
    }));
    const pkg: any = {
      manifest: { slug: "fixtiso", name: "Fixture Isolation", host_version: "2026.10.20", package_format: PACKAGE_FORMAT, content_hash: "TBD", built_at: "2026-10-20", counts: { index: 0 } },
      index: [],
      model: { concepts: {}, tables: {}, generation_tables: {} },
      tools, resources: [], prompts: [],
    };
    pkg.manifest.content_hash = contentHash(pkg);
    const installed = await call(p, "manage_ruleset", {
      action: "install", slug: "fixtiso", manifest: pkg.manifest, index: pkg.index,
      model: pkg.model, tools: pkg.tools, resources: pkg.resources, prompts: pkg.prompts,
    });
    assertContains(installed, "installed", "REQ-024a fixture package installed");
    // REQ-391a — the default listing is infrastructure plus the active Novel's
    // ruleset, so the installed package is asserted through the full catalog
    // (scope=all) while the absence above used the scoped listing.
    const serving = await send(p, { method: "tools/list", params: { _meta: { scope: "all" } } });
    const servingTools: any[] = serving?.result?.tools ?? [];
    for (const [i, name] of fixtureNames.entries()) {
      const entry = servingTools.find((t: any) => t.name === `fixtiso_${name}`);
      if (!entry) throw new Error(`REQ-024a fixture tool 'fixtiso_${name}' not served`);
      if (entry.title !== tools[i].title) {
        throw new Error(`REQ-024a '${entry.name}' title '${entry.title}', expected the package-declared '${tools[i].title}'`);
      }
    }
    const removed = await call(p, "manage_ruleset", { action: "remove", slug: "fixtiso" });
    assertContains(removed, "removed", "REQ-024a fixture package removed");
    // The SDK has no tool-deregistration API, so a removed package's tool stays
    // in the catalog and is refused only by the scope gate. That listing residue
    // is recorded in the register (F-P2-6); the isolation contract asserted
    // here is absence before install and presence while installed.
    await kill(p);
    passed++;
  });

  // ── REQ-389b corrupted-hash rejection ──
  await test("T452/REQ-389: corrupted package manifest hash is rejected by slug with hashes named", async () => {
    seedRuleset();
    const corrupt = JSON.parse(JSON.stringify(RULESET_PKG.manifest));
    corrupt.content_hash = "0".repeat(64);
    writeFileSync(join(DATA_DIR, "rulesets", "wave1test", "manifest.json"), JSON.stringify(corrupt, null, 2) + "\n");
    const p = await boot();
    const bad = await call(p, "manage_novel", { action: "create",  name: "w11cx", ruleset: "wave1test" });
    assertContains(bad, "[INVALID_INPUT]", "REQ-389b corrupted package rejected");
    assertContains(bad, "hash", "REQ-389b rejection names the hash");
    passed++;
    await kill(p);
    // Restore a valid manifest so later tests are not poisoned by the corrupt one.
    seedRuleset();
  });

  // ── REQ-390 lazy hydration (host-level serving per REQ-558) ──
  await test("T454/T455/REQ-390: installed packages hydrate lazily on first use", async () => {
    seedRuleset();
    seedSecondRuleset();
    const p = await boot();
    // REQ-558 — ruleset content is host-level: an installed package's derived
    // tool serves with no active Novel, hydrating that package on first call.
    const pre = await call(p, "wave1test_lookup_spell", { key: "fireball" });
    assertContains(pre, "Evocation", "REQ-558 unbound package tool serves");
    await call(p, "manage_novel", { action: "create",  name: "w11l", ruleset: "wave1test" });
    await call(p, "set_badge", { badge: "game_master" });
    const h = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    if (h.rulesets_installed !== 2) throw new Error(`REQ-390b installed ${h.rulesets_installed}`);
    if (h.rulesets_hydrated !== 1) throw new Error(`REQ-390b hydrated ${h.rulesets_hydrated} (expected only the used package; spec_health must not hydrate)`);
    const after = await call(p, "wave1test_lookup_spell", { key: "fireball" });
    assertContains(after, "Evocation", "REQ-390a used package serves after activation");
    // REQ-390b — the aggregate installed index bytes are reported without
    // hydrating another package.
    if (typeof h.ruleset_index_bytes !== "number" || h.ruleset_index_bytes <= 0) {
      throw new Error(`REQ-390b ruleset_index_bytes ${h.ruleset_index_bytes}`);
    }
    // Seed three more copies so the installed set is five; the default scoped
    // listing must stay independent of the package count (REQ-391c).
    for (const extra of ["wave3test", "wave4test", "wave5test"]) {
      const dir = join(DATA_DIR, "rulesets", extra);
      mkdirSync(dir, { recursive: true });
      for (const [name, obj] of Object.entries({
        "manifest.json": { ...RULESET_PKG.manifest, slug: extra, name: `${extra} ruleset` },
        "index.json": RULESET_PKG.index,
        "model.json": RULESET_PKG.model,
        "tools.json": RULESET_PKG.tools,
        "resources.json": [],
        "prompts.json": RULESET_PKG.prompts,
      })) writeFileSync(join(dir, name), JSON.stringify(obj, null, 2) + "\n");
    }
    const five = await boot();
    await call(five, "manage_novel", { action: "create", name: "w11five", ruleset: "wave1test" });
    const h5 = JSON.parse(await call(five, "manage_diagnostics", { action: "health" }));
    if (h5.rulesets_installed !== 5) throw new Error(`REQ-390b five-package installed ${h5.rulesets_installed}`);
    if (h5.rulesets_hydrated !== 1) throw new Error(`REQ-390b spec_health hydrated ${h5.rulesets_hydrated} packages (only the bound one may load)`);
    const scoped = await send(five, { method: "tools/list", params: {} });
    const scopedNames = ((scoped?.result?.tools ?? []) as any[]).map((t: any) => t.name);
    if (scopedNames.some((n: string) => n.startsWith("wave2test_"))) throw new Error("REQ-391a default listing included an unbound package");
    if (Buffer.byteLength(JSON.stringify(scoped?.result?.tools ?? []), "utf-8") > 200000) throw new Error("REQ-391c default scoped listing grew with installed packages");
    await kill(five);
    passed++;
    await kill(p);
  });

  // ── REQ-160 synthesis health reporting ──
  await test("T195/REQ-160: spec_health reports synthesis activation and per-module counts", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "wS1" });
    await call(p, "set_badge", { badge: "game_master" });
    const before = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    if (!("synthesis_active" in before)) throw new Error("REQ-160 synthesis_active absent");
    if (!before.synthesis_health || typeof before.synthesis_health.module_counts !== "object") throw new Error("REQ-160 module_counts absent");
    await call(p, "manage_synthesis", { action: "run" });
    const after = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    if (after.synthesis_health.synthesis_active !== true) throw new Error("REQ-160 synthesis_active not true after run");
    for (const mod of ["voice_examples", "briefing_order", "lore_templates", "action_patterns", "supplementary_guidance", "adventure_advice", "narrative_voices"]) {
      if (!(mod in after.synthesis_health.module_counts)) throw new Error(`REQ-160 module_counts missing ${mod}`);
    }
    if (!after.synthesis_health.fingerprint) throw new Error("REQ-160 fingerprint absent");
    passed++;
    await kill(p);
  });

  // ── REQ-072 typed recap payload ──
  await test("T53/REQ-072: recap returns the 15 declared fields with typed values", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create", name: "recap53" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_character", { action: "create", name: "Ana" });
    await call(p, "manage_character", { action: "create", name: "Bo" });
    await call(p, "manage_scene", { action: "set", description: "Hall" });
    await call(p, "manage_scene", { action: "set", description: "Crypt", scene_type: "exploration" });
    await call(p, "manage_lore", { action: "set", key: "ward", content: "A ward hums.", triggers: ["crypt"] });
    await call(p, "manage_scene", { action: "directive", directive: "Find the reliquary." });
    await storyRecord(p, { action: "record", type: "decision", entry: "They chose the crypt." });
    const raw: any = await callRaw(p, "manage_context", { action: "recap", max_transitions: 2, max_rolls: 3 });
    const sc = raw.structuredContent ?? {};
    const fields = [
      "narrative_orientation", "timespan_start", "timespan_end", "entities",
      "confrontations_completed", "confrontation_pending", "scene", "scene_type",
      "lore_entries", "narrative_directive", "scene_transitions", "roster_changes",
      "condition_changes", "significant_rolls", "total_combat_rounds", "story_entries",
    ];
    for (const f of fields) if (!(f in sc)) throw new Error(`REQ-072c1/c2 missing declared field: ${f}`);
    if (!(typeof sc.timespan_start === "string" && !Number.isNaN(Date.parse(sc.timespan_start)))) throw new Error("REQ-072c1 timespan_start is not ISO 8601");
    if (!Array.isArray(sc.entities) || sc.entities.length < 2) throw new Error("REQ-072c1 entities missing the created characters");
    for (const e of sc.entities) {
      for (const k of ["name", "hp", "max_hp", "conditions", "status"]) if (!(k in e)) throw new Error(`REQ-072c1 entity missing ${k}`);
      if (!Array.isArray(e.conditions)) throw new Error("REQ-072c1 entity conditions is not an array");
      if (!["alive", "unconscious", "dead", "incapacitated"].includes(e.status)) throw new Error(`REQ-072a1 unknown status ${e.status}`);
    }
    if (!Array.isArray(sc.confrontations_completed)) throw new Error("REQ-072c1 confrontations_completed is not an array");
    if (sc.confrontation_pending !== null) throw new Error("REQ-175b pending must be null when no combat is active");
    if (!sc.lore_entries.some((l: any) => l.key === "ward" && l.active === true)) throw new Error("REQ-072c1 lore_entries missing the active ward");
    if (sc.narrative_directive !== "Find the reliquary.") throw new Error("REQ-072c1 narrative_directive not reported");
    if (sc.scene_type !== "exploration") throw new Error(`REQ-072c1 scene_type ${sc.scene_type}`);
    if (!Number.isInteger(sc.total_combat_rounds)) throw new Error("REQ-072c2 total_combat_rounds is not an integer");
    if (sc.scene_transitions.length > 2) throw new Error("REQ-072e max_transitions not honoured");
    if (sc.significant_rolls.length > 3) throw new Error("REQ-072e max_rolls not honoured");
    if (!sc.story_entries.some((s: any) => s.entry === "They chose the crypt.")) throw new Error("REQ-072c2 story_entries missing the recorded beat");
    // REQ-548a parity — the payload reports what the text reports.
    const text = (raw.content ?? []).map((c: any) => c.text ?? "").join("\n");
    if (!text.includes(String(sc.total_combat_rounds))) throw new Error("REQ-548a parity: total_combat_rounds absent from the text envelope");
    // REQ-072f bounds.
    const bad = await callRaw(p, "manage_context", { action: "recap", max_transitions: 0 });
    const badText = (bad.content ?? []).map((c: any) => c.text ?? "").join("\n");
    if (!badText.includes("[ERROR] [INVALID_INPUT]") || !badText.includes("1–20")) throw new Error("REQ-072f max_transitions range not refused");
    // REQ-072a2 / REQ-072f — Player badge sees own-entity data only.
    await call(p, "set_badge", { badge: "player" });
    const playerRaw: any = await callRaw(p, "manage_context", { action: "recap" });
    const psc = playerRaw.structuredContent ?? {};
    if (!Array.isArray(psc.entities) || psc.entities.length !== 1) throw new Error(`REQ-072a2 Player entities not scoped (${psc.entities?.length})`);
    await call(p, "set_badge", { badge: "game_master" });
    passed++;
    await kill(p);
  });

  await test("T212/REQ-072: recap entity status follows HP and the declared death condition", async () => {
    seedRuleset();
    seedDeathRuleset();
    const p = await boot();
    const createId = async (name: string) => {
      const text = await call(p, "manage_character", { action: "create", name });
      return text.match(/Entity id (\w+)/)?.[1] ?? "";
    };
    // No declared death condition: alive above 0 HP, incapacitated at 0.
    await call(p, "manage_novel", { action: "create", name: "recap212a", ruleset: "wave1test" });
    await call(p, "set_badge", { badge: "game_master" });
    const haleId = await createId("Hale");
    const downId = await createId("Down");
    await call(p, "manage_character", { action: "update", entity_id: downId, stats: { hp: 0, max_hp: 10 } });
    let sc: any = (await callRaw(p, "manage_context", { action: "recap" })).structuredContent ?? {};
    const statusOf = (s: any, name: string) => s.entities.find((e: any) => e.name === name)?.status;
    if (!haleId || !downId) throw new Error("REQ-072 fixture: character ids not allocated");
    if (statusOf(sc, "Hale") !== "alive") throw new Error(`REQ-072a1 expected alive, got ${statusOf(sc, "Hale")}`);
    if (statusOf(sc, "Down") !== "incapacitated") throw new Error(`REQ-072a1 no-death ruleset at 0 HP must be incapacitated, got ${statusOf(sc, "Down")}`);
    // Declared death condition: 0 HP is unconscious until it is applied.
    await call(p, "manage_novel", { action: "create", name: "recap212b", ruleset: "wave1death" });
    const doomedId = await createId("Doomed");
    await call(p, "manage_character", { action: "update", entity_id: doomedId, stats: { hp: 0, max_hp: 10 } });
    sc = (await callRaw(p, "manage_context", { action: "recap" })).structuredContent ?? {};
    if (statusOf(sc, "Doomed") !== "unconscious") throw new Error(`REQ-072a1 declared-but-unapplied death condition must be unconscious, got ${statusOf(sc, "Doomed")}`);
    await call(p, "manage_condition", { action: "apply", entity_id: doomedId, condition: "destroyed" });
    sc = (await callRaw(p, "manage_context", { action: "recap" })).structuredContent ?? {};
    if (statusOf(sc, "Doomed") !== "dead") throw new Error(`REQ-072a1 applied death condition must be dead, got ${statusOf(sc, "Doomed")}`);
    passed++;
    await kill(p);
  });

  // ── REQ-175 confrontation summary derivation ──
  await test("T214/REQ-175: recap derives completed and pending confrontations", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "wR1" });
    await call(p, "set_badge", { badge: "game_master" });
    const ann = (await call(p, "manage_character", { action: "create",  name: "Ann" })).match(/Entity id (\w+)/)?.[1] ?? "";
    const foe = (await call(p, "manage_npc", { action: "create",  name: "Foe" })).match(/\((\w+)\)/)?.[1] ?? "";
    if (!ann || !foe) throw new Error("REQ-175 fixture: participant ids not allocated");
    await call(p, "manage_combat", { action: "init", participants: [ann, foe] });
    await call(p, "manage_combat", { action: "advance" });
    await call(p, "manage_combat", { action: "advance" });
    await call(p, "manage_combat", { action: "end",  outcome: "goblins routed" });
    const raw: any = await callRaw(p, "manage_context", { action: "recap" });
    const sc = raw.structuredContent ?? {};
    const text = (raw.content ?? []).map((c: any) => c.text ?? "").join("\n");
    assertContains(text, "confrontations_completed:", "REQ-175 completed confrontations");
    if (!Array.isArray(sc.confrontations_completed) || sc.confrontations_completed.length !== 1) {
      throw new Error(`REQ-175a expected one completed confrontation object, got ${JSON.stringify(sc.confrontations_completed)}`);
    }
    const done = sc.confrontations_completed[0];
    if (!Array.isArray(done.participants) || !done.participants.includes(ann) || !done.participants.includes(foe)) {
      throw new Error(`REQ-175a participants missing: ${JSON.stringify(done.participants)}`);
    }
    if (done.rounds !== 2) throw new Error(`REQ-175a rounds must be the recorded rounds_played (2), got ${done.rounds}`);
    if (done.outcome !== "goblins routed") throw new Error(`REQ-175a outcome ${done.outcome}`);
    if (sc.confrontation_pending !== null) throw new Error("REQ-175b pending must be null with no active combat");
    await call(p, "manage_combat", { action: "init", participants: [ann, foe] });
    const raw2: any = await callRaw(p, "manage_context", { action: "recap" });
    const sc2 = raw2.structuredContent ?? {};
    if (sc2.confrontations_completed.length !== 1) throw new Error("REQ-175b completed count must stay one while a second combat is pending");
    if (!sc2.confrontation_pending) throw new Error("REQ-175b pending confrontation absent");
    for (const k of ["participants", "round", "turn_position"]) {
      if (!(k in sc2.confrontation_pending)) throw new Error(`REQ-175a pending missing ${k}`);
    }
    if (typeof sc2.confrontation_pending.turn_position !== "string") {
      throw new Error(`REQ-175a pending turn_position must name a participant, got ${JSON.stringify(sc2.confrontation_pending.turn_position)}`);
    }
    passed++;
    await kill(p);
  });

  await test("T459/REQ-392 + T456/REQ-391: tool budget and scoped listing", async () => {
    seedRuleset();
    const p = await boot();
    // REQ-391a — with no Novel active the default listing is infrastructure
    // only; package tools are reachable through scope=all.
    const def = await send(p, { method: "tools/list", params: {} });
    const defNames = (def.result?.tools ?? []).map((t: any) => t.name);
    if (!defNames.includes("manage_novel")) throw new Error("default listing omitted infrastructure tools");
    if (defNames.some((n: string) => n.startsWith("wave1test_"))) throw new Error("default listing exposed a package tool with no Novel");
    // REQ-392 — tools_list_bytes reflects the default listing. The figure is
    // the catalog projection, measured before the REQ-379b host `_meta`
    // annotation and before the REQ-214c per-ruleset table-enum patch, so
    // compare against the served listing with those extensions removed.
    const stripAnnotations = (tools: any[]): any[] => tools.map((t: any) => {
      if (!t || typeof t._meta !== "object" || t._meta === null) return t;
      const { ruleset, inapplicable, ...rest } = t._meta;
      if (Object.keys(rest).length > 0) return { ...t, _meta: rest };
      const { _meta, ...without } = t;
      return without;
    });
    const defHealth = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    const projectionBytes = Buffer.byteLength(JSON.stringify(stripAnnotations(def.result?.tools ?? [])), "utf-8");
    if (defHealth.tools_list_bytes !== projectionBytes) {
      throw new Error(`REQ-392 tools_list_bytes ${defHealth.tools_list_bytes} != default listing projection ${projectionBytes}`);
    }
    const all = await send(p, { method: "tools/list", params: { _meta: { scope: "all" } } });
    const allNames = (all.result?.tools ?? []).map((t: any) => t.name);
    if (!allNames.some((n: string) => n.startsWith("wave1test_"))) throw new Error("scope=all omitted package tools");

    await call(p, "manage_novel", { action: "create",  name: "w11b", ruleset: "wave1test" });
    const bound = await send(p, { method: "tools/list", params: {} });
    const boundNames = (bound.result?.tools ?? []).map((t: any) => t.name);
    if (!boundNames.some((n: string) => n.startsWith("wave1test_"))) throw new Error("default listing omitted the active ruleset's tools");
    if (!boundNames.includes("manage_novel")) throw new Error("bound default listing omitted infrastructure tools");
    const h = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    if (typeof h.rulesets_hydrated !== "number") throw new Error("rulesets_hydrated missing");
    if (typeof h.tools_list_bytes !== "number") throw new Error("REQ-392 tools_list_bytes");
    // REQ-392 — every registered tool's description fits the build-time budget
    // recorded in DECISIONS.md, host and package tools alike.
    const budget = recordedDescriptionBudget();
    const overBudget = (all.result?.tools ?? [])
      .map((t: any) => ({ name: t.name, bytes: Buffer.byteLength(typeof t.description === "string" ? t.description : "", "utf-8") }))
      .filter((t: any) => t.bytes > budget);
    if (overBudget.length > 0) {
      throw new Error(`REQ-392 description budget ${budget}B exceeded: ${overBudget.map((t: any) => `${t.name} ${t.bytes}B`).join(", ")}`);
    }
    const list = await call(p, "manage_ruleset", { action: "list" });
    assertContains(list, "wave1test", "REQ-391 scoped listing");
    passed++;
    await kill(p);
  });

  await test("T32/REQ-056: advancement workflow raises NEED_INPUT per open choice", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w11c" });
    await call(p, "set_badge", { badge: "game_master" });
    const nf = await call(p, "manage_character", { action: "create" });
    assertContains(nf, "[NEED_INPUT]", "REQ-056 workflow raises");
    await call(p, "respond_decision", { decision: "cancel", option: "cancel" });
    passed++;
    await kill(p);
  });

  await test("T494/REQ-193: pending workflow staleness surfaced in spec_health", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w11d" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_character", { action: "create" });
    const h = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    if (!("pending_workflow" in h)) throw new Error("REQ-193 staleness surface");
    passed++;
    await kill(p);
  });

  // ── Wave 12: output format catalog (REQ-425) + MCP Apps UI surface (REQ-426) ──
  await test("T505/REQ-425: output format catalog uniformity + validation", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w12a" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_character", { action: "create",  name: "Fen", description: "scarred" });
    const entity_id = "character_01";
    // markdown default
    const mdDefault = await call(p, "manage_character", { action: "sheet",  entity_id });
    assertContains(mdDefault, "## Fen", "T505 character_sheet markdown default");
    // json structured
    const j = await call(p, "manage_character", { action: "sheet",  entity_id, format: "json" });
    const parsed = JSON.parse(j);
    if (parsed.name !== "Fen") throw new Error("T505 json name mismatch");
    // html presentational
    const html = await call(p, "manage_character", { action: "sheet",  entity_id, format: "html" });
    assertContains(html, "<h2>", "T505 character_sheet html");
    // ascii
    const ascii = await call(p, "manage_character", { action: "sheet",  entity_id, format: "ascii" });
    assertContains(ascii, "Fen", "T505 character_sheet ascii");
    // unsupported format -> INVALID_INPUT with enumeration
    const bad = await call(p, "manage_character", { action: "sheet",  entity_id, format: "pdf" });
    assertContains(bad, "[INVALID_INPUT]", "T505 unsupported format rejects");
    assertContains(bad, "Supported formats", "T505 unsupported format enumerates");
    // resource ?format= markdown/json/html + byte-consistency via same renderer
    await call(p, "manage_npc", { action: "create",  name: "Goblin" });
    const npcs = JSON.parse(await proto(p, "resources/read", { uri: "npcs://?format=json" }));
    const npc_id = Object.keys(npcs)[0];
    const npcMd = await proto(p, "resources/read", { uri: `npc://${npc_id}` });
    assertContains(npcMd, "## Goblin", "T505 npc resource markdown default");
    const npcHtml = await proto(p, "resources/read", { uri: `npc://${npc_id}?format=html` });
    assertContains(npcHtml, "<h2>", "T505 npc resource html");
    // codex + lore resources honor the catalog
    await call(p, "manage_codex", { action: "set",  kind: "npc", name: "Blacksmith", content: { ac: 14 } });
    const codexHtml = await proto(p, "resources/read", { uri: "codex://npc_blacksmith?format=html" });
    assertContains(codexHtml, "<h2>", "T505 codex resource html");
    await call(p, "manage_lore", { action: "set",  key: "treaty", content: "A border treaty." });
    const loreJson = await proto(p, "resources/read", { uri: "lore://treaty?format=json" });
    assertContains(loreJson, "border treaty", "T505 lore resource json");
    passed++;
    await kill(p);
  });

  await test("T506/REQ-425d: ruleset-declared format registry surfaced in spec_health", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w12b" });
    await call(p, "set_badge", { badge: "game_master" });
    const h = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
    const of = h.output_formats;
    if (!of || !Array.isArray(of.declared)) throw new Error("T506 output_formats.declared missing");
    if (!Array.isArray(of.universal) || !of.universal.includes("html")) throw new Error("T506 universal html missing");
    passed++;
    await kill(p);
  });

  await test("T507/REQ-426: MCP Apps ui:// surface (negotiated)", async () => {
    const p = await bootApps();
    await call(p, "manage_novel", { action: "create",  name: "w12c" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_character", { action: "create",  name: "Fen" });
    const entity_id = "character_01";
    // tool result carries ui:// linkage metadata (REQ-426b)
    const r = await callRaw(p, "manage_character", { action: "sheet",  entity_id });
    const item = (r.content ?? [])[0] ?? {};
    if (item._meta?.ui?.resourceUri !== `ui://character-sheet/${entity_id}`) throw new Error("T507 character_sheet ui linkage missing");
    // ui:// resource served as text/html;profile=mcp-app with restrictive CSP (REQ-426a/d)
    const res = await readRaw(p, `ui://character-sheet/${entity_id}`);
    const c = (res.contents ?? [])[0];
    if (!c || c.mimeType !== "text/html;profile=mcp-app") throw new Error("T507 ui mimeType mismatch: " + c?.mimeType);
    if (!(c.text ?? "").includes("<h2>")) throw new Error("T507 ui html body missing");
    const csp = c._meta?.ui?.csp;
    if (!csp || (csp.connectDomains ?? []).length !== 0) throw new Error("T507 ui CSP must declare no external origins");
    passed++;
    await kill(p);
  });

  await test("T508/REQ-426c: fallback without negotiation", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w12d" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_character", { action: "create",  name: "Fen" });
    const entity_id = "character_01";
    // tool result has no ui linkage metadata when the client did not negotiate
    const r = await callRaw(p, "manage_character", { action: "sheet",  entity_id });
    const item = (r.content ?? [])[0] ?? {};
    if (item._meta?.ui?.resourceUri !== undefined) throw new Error("T508 unexpected ui linkage");
    // ui:// read returns a plain-text fallback, not HTML
    const res = await readRaw(p, `ui://character-sheet/${entity_id}`);
    const c = (res.contents ?? [])[0];
    if (c?.mimeType === "text/html;profile=mcp-app") throw new Error("T508 ui served HTML without negotiation");
    assertContains(c?.text ?? "", "MCP Apps extension", "T508 fallback notice");
    passed++;
    await kill(p);
  });

  // ── REQ-113 result count reporting (T116) ──
  await test("T116/REQ-113: result count reporting", async () => {
    seedRuleset();
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w1r", ruleset: "wave1test" });
    await call(p, "set_badge", { badge: "game_master" });
    const limited = await call(p, "manage_ruleset", { action: "search",  query: "goblin", max_results: 1 });
    assertContains(limited, "1 of 3 results", "REQ-113 returned vs total counts");
    const full = await call(p, "manage_ruleset", { action: "search",  query: "goblin", max_results: 10 });
    assertNotContains(full, "of 3 results", "REQ-113 no count line when total <= returned");
    await kill(p);
  });

  // ── REQ-135 badge briefing size budget (T149) ──
  await test("T149/REQ-135: badge briefing size budget", async () => {
    const p = await boot({ TTRPG_MAX_BRIEFING_TOKENS: "600" });
    await call(p, "manage_novel", { action: "create",  name: "w1t" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_character", { action: "create",  name: "Budgeted" });
    await call(p, "manage_lore", { action: "set",  key: "budget-lore", content: "A long-forgotten sigil marks the door", triggers: ["sigil"], visibility: "shared" });
    await call(p, "manage_scene", { action: "set",  description: "The sigil glows" });
    const brief = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(brief, "[truncated", "REQ-135 truncation marker at small budget");
    assertContains(brief, "Confine tool use and responses to the current Novel", "REQ-135 badge boundary never truncated");
    // REQ-063/REQ-118 — the intro pointer is appended after the budget pass.
    assertContains(brief, "Use the intro prompt to get started", "REQ-063 intro pointer was truncated");
    await kill(p);
    // REQ-109e — at a budget that fits the decision-critical layer, only
    // supplementary sections truncate.
    const pl = await boot({ TTRPG_MAX_BRIEFING_TOKENS: "2500" });
    await call(pl, "manage_novel", { action: "create",  name: "w1t-layer" });
    await call(pl, "set_badge", { badge: "game_master" });
    await call(pl, "manage_character", { action: "create",  name: "Budgeted" });
    await call(pl, "manage_lore", { action: "set",  key: "budget-lore", content: "A long-forgotten sigil marks the door", triggers: ["sigil"], visibility: "shared" });
    await call(pl, "manage_scene", { action: "set",  description: "The sigil glows" });
    const layered = await proto(pl, "prompts/get", { name: "badge_briefing" });
    assertContains(layered, "[truncated", "REQ-109e no truncation at the layer budget");
    const truncatedHeadings = [...layered.matchAll(/^#{2,3} ([^\n]*?) \[truncated/gm)].map((m) => m[1].toLowerCase());
    if (truncatedHeadings.length === 0) throw new Error("REQ-109e no truncated section to inspect");
    for (const critical of ["point of view", "party", "narrative threads", "combat", "npcs (depth)", "lore",
      "knowledge state", "state persistence", "state_ledger", "available actions (available_actions)", "story journal"]) {
      if (truncatedHeadings.includes(critical)) throw new Error(`decision-critical section ${critical} was truncated before supplementary ones`);
    }
    const supplementary = ["autonomy", "novel setup", "personality", "gm state", "anti-slop guidance"];
    if (!supplementary.some((h) => truncatedHeadings.includes(h))) throw new Error(`no supplementary section truncated: ${truncatedHeadings.join(", ")}`);
    await kill(pl);
    const p2 = await boot({ TTRPG_MAX_BRIEFING_TOKENS: "1000000" });
    await call(p2, "manage_novel", { action: "create",  name: "w1t2" });
    const brief2 = await proto(p2, "prompts/get", { name: "badge_briefing" });
    assertNotContains(brief2, "[truncated", "REQ-135 no truncation under large budget");
    await kill(p2);
  });

  // ── REQ-333 story journal to lore promotion (T380) ──
  await test("T380/REQ-333: story journal to lore promotion", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w1s" });
    await call(p, "set_badge", { badge: "game_master" });
    await storyRecord(p, { action: "record",  type: "revelation", entry: "The old well leads to the undercity" });
    const promote = await call(p, "manage_story", { action: "promote",  index: 0, key: "well-undercity-link" });
    assertContains(promote, "[OK]", "REQ-333 promotion succeeds");
    const lore = await call(p, "manage_lore", { action: "get",  key: "well-undercity-link" });
    assertContains(lore, "story_journal:0", "REQ-333 promotion records source");
    await storyRecord(p, { action: "record",  type: "decision", entry: "We chose to trust the vampire" });
    const bad = await call(p, "manage_story", { action: "promote",  index: 1 });
    assertContains(bad, "[RULE_VIOLATION]", "REQ-333 immutable entry not promotable");
    await kill(p);
  });

  // ── REQ-134 minimum Player tool surface (T148) ──
  await test("T148/REQ-134: minimum Player tool surface", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w1p" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_character", { action: "create",  name: "Pia" });
    await call(p, "manage_character", { action: "set_active",  entity_id: "character_01" });
    await call(p, "set_badge", { badge: "player" });
    const groups: Array<[string, string, Record<string, unknown>]> = [
      ["dice-resolution", "resolve_mechanic", { action: "fate_roll" }],
      ["ruleset lookup", "manage_ruleset", { action: "search", query: "x" }],
      ["character sheet", "manage_character", { action: "sheet", entity_id: "character_01" }],
      ["action suggestions", "run_command", { action: "suggest" }],
      ["player signal", "manage_character", { action: "signal", entity_id: "character_01", signal: "note" }],
      ["tool discovery", "help", {}],
      ["history", "manage_history", {}],
      ["badge switching", "set_badge", { badge: "player" }],
    ];
    for (const [label, tool, args] of groups) {
      const r = await call(p, tool, args);
      if (r.includes("[FORBIDDEN]")) throw new Error(`REQ-134 Player cannot reach ${label} via ${tool}: ${r.slice(0, 200)}`);
      passed++;
    }
    const forbidden = await call(p, "manage_npc", { action: "create",  name: "X", description: "d", disposition: "neutral" });
    assertContains(forbidden, "[FORBIDDEN]", "REQ-134 GM-exclusive returns FORBIDDEN for Player");
    await kill(p);
  });

  // ── REQ-072e/f/g recap notation and configurable bounds (T272) ──
  await test("T272/REQ-072: recap Lonelog notation, bounded arrays, audit notation", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create",  name: "w272" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_character", { action: "create",  name: "Rook" });
    await call(p, "manage_scene", { action: "set",  description: "A cold courtyard", location: "Courtyard" });
    await call(p, "manage_scene", { action: "set",  description: "The guard room is wrecked", location: "Guard Room" });
    await storyRecord(p, { action: "record",  type: "decision", entry: "We chose to enter the guard room" });
    const md = await call(p, "manage_context", { action: "recap" });
    assertContains(md, "narrative_orientation:", "T272 markdown recap field");
    assertContains(md, "scene_transitions:", "T272 scene transitions block");
    assertNotContains(md, "### ", "T272 markdown has no Lonelog headers");
    const ll = await call(p, "manage_context", { action: "recap", format: "lonelog" });
    assertContains(ll, "narrative_orientation:", "T272 lonelog orientation");
    assertContains(ll, "### Guard Room", "T272 lonelog scene header");
    assertContains(ll, "### Courtyard", "T272 lonelog transition header");
    assertContains(ll, "? We chose to enter the guard room", "T272 lonelog decision");
    const compressed = await call(p, "manage_diagnostics", { action: "compress", max_entries: 10, format: "lonelog" });
    assertContains(compressed, "Lonelog notation", "T272 lonelog compress header");
    assertContains(compressed, "d: ", "T272 lonelog mechanics line");
    const badRolls = await call(p, "manage_context", { action: "recap", max_rolls: 0 });
    assertContains(badRolls, "[INVALID_INPUT]", "T272 max_rolls range error");
    assertContains(badRolls, "1–50", "T272 max_rolls enumerates range");
    const badTransitions = await call(p, "manage_context", { action: "recap", max_transitions: 21 });
    assertContains(badTransitions, "[INVALID_INPUT]", "T272 max_transitions range error");
    assertContains(badTransitions, "1–20", "T272 max_transitions enumerates range");
    const exported = await call(p, "manage_archive", { action: "export", format: "json", scope: "full" });
    assertContains(exported, "\"notation\"", "T272 audit entries carry notation");
    assertContains(exported, "characters_present_ids", "T272 GM export retains attendance");
    await call(p, "set_badge", { badge: "player" });
    const playerBundle = await call(p, "manage_archive", { action: "export", format: "json", scope: "player" });
    assertNotContains(playerBundle, "characters_present_ids", "T272 Player export redacts attendance");
    await kill(p);
  });

  // ── T282/REQ-246: story journal lifecycle (F-P7b-1) ───────────────
  await test("T282/REQ-246a + REQ-246b1 + REQ-246b2: story journal lifecycle", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create", name: "story-journal-req246" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_character", { action: "create", name: "Eira" });
    await call(p, "manage_character", { action: "set_active", entity_id: "character_01" });
    await call(p, "manage_staging", { action: "presence", entity_ids: ["character_01"] });
    await call(p, "manage_scene", { action: "set", description: "river-crossing", location: "river-crossing" });
    await storyRecord(p, { action: "record", type: "moment", entry: "The ferryman told a story" });

    const bundle = JSON.parse(await call(p, "manage_archive", { action: "export", format: "json", scope: "full" }));
    const journal = bundle.novel.story_journal;
    assertContains(JSON.stringify(journal), "\"moment\"", "T282 entry type");
    assertContains(JSON.stringify(journal), "ferryman", "T282 entry text");
    assertContains(JSON.stringify(journal), "character_01", "T282 entity ids");
    if (!/\"timestamp\":\s*\"\d{4}-\d{2}-\d{2}T/.test(JSON.stringify(journal))) throw new Error("T282 timestamp is not ISO 8601");

    await call(p, "manage_history", { action: "undo" });
    const afterUndo = JSON.parse(await call(p, "manage_archive", { action: "export", format: "json", scope: "full" }));
    assertContains(JSON.stringify(afterUndo.novel.story_journal), "ferryman", "T282 undo does not reverse the journal");

    await call(p, "set_badge", { badge: "player" });
    const denied = await send(p, { method: "tools/call", params: { name: "manage_story", arguments: { action: "record", type: "moment", entry: "x" } } });
    const deniedText = (denied.result?.content ?? []).map((c: any) => c?.text ?? "").join("\n") || String(denied.error?.message ?? JSON.stringify(denied));
    assertContains(deniedText, "[FORBIDDEN]", "T282 Player record refused");
    await call(p, "set_badge", { badge: "game_master" });

    const badType = await send(p, { method: "tools/call", params: { name: "manage_story", arguments: { action: "record", type: "not_a_type", entry: "x" } } });
    const badTypeText = (badType.result?.content ?? []).map((c: any) => c?.text ?? "").join("\n") || String(badType.error?.message ?? JSON.stringify(badType));
    assertContains(badTypeText, "expected one of", "T282 invalid type enumerates the valid types");
    assertContains(badTypeText, "consequence", "T282 invalid type list names a valid value");

    const recap = await call(p, "manage_context", { action: "recap" });
    assertContains(recap, "ferryman", "T282 recap carries the journal entry");

    const brief = await proto(p, "prompts/get", { name: "badge_briefing" });
    assertContains(brief, "ferryman", "T282 briefing story surface");

    const ended = await call(p, "manage_novel", { action: "end" });
    assertContains(ended, "[NEED_INPUT]", "T282 end requests confirmation");
    assertContains(await call(p, "respond_decision", { decision: "end_novel", option: "yes" }), "[OK]", "T282 end clears the Novel");
    await kill(p);
  });

  // ── §5.6 personality, signal, and citation remediation ──

  await test("T55/REQ-074: party://current and entities:// list the whole party and set_active switches", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create", name: "t55" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_character", { action: "create", name: "Alpha" });
    await call(p, "manage_character", { action: "create", name: "Beta" });
    const ents = JSON.parse(await proto(p, "resources/read", { uri: "entities://?format=json" }));
    assertContains(JSON.stringify(ents), "Alpha", "T55 entities:// lists Alpha");
    assertContains(JSON.stringify(ents), "Beta", "T55 entities:// lists Beta");
    const ids = Object.keys(ents);
    const party = JSON.parse(await proto(p, "resources/read", { uri: "party://current?format=json" }));
    assertContains(JSON.stringify(party), "Alpha", "T55 party://current lists Alpha");
    assertContains(JSON.stringify(party), "Beta", "T55 party://current lists Beta");
    await call(p, "manage_character", { action: "set_active", entity_id: ids[1] });
    const after = JSON.parse(await proto(p, "resources/read", { uri: "party://current?format=json" }));
    const active = after.find((e: any) => e.active === true);
    assertContains(JSON.stringify(active), "Beta", "T55 set_active targets the second entity");
    await kill(p);
  });

  await test("T58/REQ-077 + T65/REQ-126 + T167/REQ-167 + T202: personality resource shape", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create", name: "t58" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_character", { action: "create", name: "Drawl" });
    const ents = JSON.parse(await proto(p, "resources/read", { uri: "entities://?format=json" }));
    const id = Object.keys(ents)[0];
    await call(p, "manage_character", { action: "personality", entity_id: id, voice: "slow drawl, formal register", goals: "find the relic", persona: "patient, formal" });
    await call(p, "manage_character", { action: "voice", entity_id: id, examples: [
      { context: "greeting", dialogue: "Well met, traveller.", tag: "neutral" },
      { context: "oath", dialogue: "By my word.", tag: "neutral", source: "synthesis", source_url: "https://example.test/voice" },
    ] });
    const raw = await proto(p, "resources/read", { uri: `entity://${id}/personality?format=json` });
    const obj = JSON.parse(raw);
    assertContains(JSON.stringify(obj), id, "T167a resource carries entity_id");
    assertContains(JSON.stringify(obj), "Drawl", "T167a resource carries name");
    assertContains(JSON.stringify(obj), "slow drawl, formal register", "T167a resource carries voice");
    assertContains(JSON.stringify(obj), "find the relic", "T167a resource carries goals");
    assertContains(JSON.stringify(obj), "patient, formal", "T167d persona renders");
    assertContains(JSON.stringify(obj), "Well met, traveller.", "T167a resource carries voice_examples");
    if ("background" in obj) throw new Error("T167a unset background was present");
    assertContains(JSON.stringify(obj), "synthesis", "T65 synthesis source tag");
    assertContains(JSON.stringify(obj), "https://example.test/voice", "T65 synthesis source_url");
    await call(p, "set_badge", { badge: "player" });
    const playerRaw = await proto(p, "resources/read", { uri: `entity://${id}/personality` });
    assertContains(playerRaw, "slow drawl, formal register", "T167b Player reads entity personality");
    await kill(p);
  });

  await test("T129/REQ-122b: NPC narrative fields are GM-only to write and readable at the resource", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create", name: "t129" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_npc", { action: "create", name: "Innkeeper" });
    const npcs = JSON.parse(await proto(p, "resources/read", { uri: "npcs://?format=json" }));
    const id = Object.keys(npcs)[0];
    await call(p, "set_badge", { badge: "player" });
    const forbidden = await call(p, "manage_character", { action: "personality", entity_id: id, voice: "denied" });
    assertContains(forbidden, "[FORBIDDEN]", "T129 Player NPC personality write refused");
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_character", { action: "personality", entity_id: id, voice: "gruff, clipped sentences" });
    const raw = await proto(p, "resources/read", { uri: `npc://${id}/personality?format=json` });
    const obj = JSON.parse(raw);
    assertContains(JSON.stringify(obj), id, "T167a npc resource carries npc_id");
    assertContains(JSON.stringify(obj), "Innkeeper", "T167a npc resource carries name");
    assertContains(JSON.stringify(obj), "gruff, clipped sentences", "T129 npc resource carries voice");
    await kill(p);
  });

  await test("T132/REQ-076: the scene-history cap reports suppressed entries and keeps the audit", async () => {
    const p = await boot({ TTRPG_SCENE_HISTORY_MAX: "2" });
    await call(p, "manage_novel", { action: "create", name: "t132" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_scene", { action: "set", description: "one" });
    await call(p, "manage_scene", { action: "set", description: "two" });
    await call(p, "manage_scene", { action: "set", description: "three" });
    await call(p, "manage_scene", { action: "set", description: "four" });
    const history = JSON.parse(await proto(p, "resources/read", { uri: "scene://history?format=json" }));
    if (history.length !== 3) throw new Error(`T132 expected marker + 2 entries, got ${history.length}`);
    assertContains(JSON.stringify(history[0]), "[truncated]", "T132 truncation marker");
    if (history[0].suppressed !== 1) throw new Error(`T132 suppressed count ${history[0].suppressed}`);
    const audit = await proto(p, "resources/read", { uri: "audit://novel" });
    const sets = audit.split("\n").filter((line: string) => line.includes("set_scene")).length;
    if (sets !== 4) throw new Error(`T132 audit lost an entry: ${sets}`);
    await kill(p);
  });

  await test("T810/REQ-663 + REQ-665: the clock drives scene time and the scene resource", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create", name: "clock-output" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_world", { action: "advance_time", minutes: 240 });
    const scene = JSON.parse(await proto(p, "resources/read", { uri: "scene://current?format=json" }));
    if (scene.clock_minute !== 720 || scene.calendar_date !== "2000-01-01") {
      throw new Error(`T810 scene clock fields wrong: ${JSON.stringify(scene)}`);
    }
    await call(p, "manage_scene", { action: "set", description: "Noon Hall", time_of_day: "night" });
    const after = JSON.parse(await proto(p, "resources/read", { uri: "scene://current?format=json" }));
    if (after.time_of_day !== "afternoon") {
      throw new Error(`T810 authored time_of_day was not ignored: ${JSON.stringify(after)}`);
    }
    await kill(p);
  });

  await test("T812/REQ-666: a dated countdown keeps an immutable due stamp", async () => {
    const p = await boot();
    await call(p, "manage_novel", { action: "create", name: "dated-countdown" });
    await call(p, "set_badge", { badge: "game_master" });
    await call(p, "manage_countdown", { action: "set", name: "first", ticks: 3, type: "narrative", due_in_minutes: 90 });
    const first = JSON.parse(await call(p, "manage_countdown", { action: "list" })).find((r: any) => r.name === "first");
    if (first?.due_stamp !== "2000-01-01 09:30 morning") {
      throw new Error(`T812 due stamp missing or wrong: ${JSON.stringify(first)}`);
    }
    await call(p, "manage_countdown", { action: "set", name: "second", ticks: 2, type: "narrative", due_in_minutes: 30 });
    await call(p, "manage_world", { action: "advance_time", minutes: 600 });
    await call(p, "manage_countdown", { action: "remove", name: "second" });
    const after = JSON.parse(await call(p, "manage_countdown", { action: "list" })).find((r: any) => r.name === "first");
    if (after?.due_stamp !== "2000-01-01 09:30 morning" || after?.ticks !== 3) {
      throw new Error(`T812 due stamp moved or the clock ticked it: ${JSON.stringify(after)}`);
    }
    await kill(p);
  });

  harnessComplete();
  console.log(`\n${passed} passed, ${failed} failed`);
  rmSync(DATA_DIR, { recursive: true, force: true });
  if (failed > 0) process.exit(1);
}
main().catch((e) => { console.error("FATAL", e); process.exit(2); });