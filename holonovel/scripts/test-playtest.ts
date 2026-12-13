#!/usr/bin/env node
// playtest harness self-tests — metric helpers used by playtest.ts. [gate]
// REQ citations: none — guards the informational harness's measurement layer
// against regression (envelope parsing, error classification, state
// fingerprint stability, Mothership Health/Wounds reading).

import { installHarnessGuard, harnessComplete } from "./lib/harness-guard.js";
import { prefix, errorClass, classifyResult, roomSet, stateFingerprint, pcVitals, pcAlive, anchorPresent, runPhase, reachableRooms, isReachable, authoredAdventureHash, partyRooms, entityCounts, stateDelta, validateFinding, REGISTER_DISPOSITIONS, LENSES, GM_LANES, toEvalEvents, computeLenses, observedSurface, resolveInitConfig, towerSheet, runSheet, survivorSheet, probeAnswers, probeSample, hazardAudit } from "./lib/playtest-lib.js";
import { readFileSync } from "node:fs";
import { join } from "node:path";

installHarnessGuard();

let passed = 0;
let failed = 0;
function test(name: string, fn: () => void): void {
  try { fn(); passed++; console.log(`PASS ${name}`); }
  catch (e: any) { failed++; console.error(`FAIL ${name}: ${e?.message ?? e}`); }
}
function assert(c: any, m: string): void { if (!c) throw new Error(m); }
function eq(a: any, b: any, m: string): void { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m}: got ${JSON.stringify(a)} want ${JSON.stringify(b)}`); }

// --- envelope parsing -------------------------------------------------------
test("prefix: first-line envelope wins", () => {
  eq(prefix("[OK] The Landing Zone\nExits: north."), "[OK]", "ok token");
  eq(prefix("[NEED_INPUT] choose"), "[NEED_INPUT]", "need-input token");
});
test("prefix: compound envelope keys on the specific code", () => {
  eq(prefix("[ERROR] [STATE_CONFLICT] nope"), "[STATE_CONFLICT]", "state conflict");
  eq(prefix("[ERROR] [NOT_FOUND] No 'panic' found. Did you mean?"), "[NOT_FOUND]", "not found is a corrective");
  eq(prefix("[ERROR] [INVALID_INPUT] bad format"), "[INVALID_INPUT]", "invalid input");
});
test("prefix: leading blank line skipped", () => {
  eq(prefix("\n[WARNING] soft"), "[WARNING]", "warning after blank");
});
test("prefix: bare JSON lookup has no envelope", () => {
  eq(prefix('{ "name": "Teamster" }'), "[?]", "json fallback");
});

// --- error classification ---------------------------------------------------
test("errorClass: defects vs denials vs ok", () => {
  eq(errorClass("[ERROR]"), "defect", "error");
  eq(errorClass("[RULE_VIOLATION]"), "defect", "rule violation");
  eq(errorClass("[STATE_CONFLICT]"), "defect", "state conflict");
  eq(errorClass("[FORBIDDEN]"), "denial", "forbidden");
  eq(errorClass("[NEED_INPUT]"), "denial", "need input");
  eq(errorClass("[OK]"), "ok", "ok");
});

// --- MCP tool-error classification (D4) -------------------------------------
test("classifyResult: isError validation result is a denial, not ok", () => {
  const r = classifyResult("MCP error -32602: Input validation error: Invalid arguments for tool manage_story: Invalid option", true);
  eq(r.error_class, "denial", "validation is a denial");
  eq(r.prefix, "[INVALID_INPUT]", "validation prefix");
  assert(r.mcp_error, "flags mcp_error");
});
test("classifyResult: non-validation isError is a defect", () => {
  const r = classifyResult("MCP error -32603: boom", true);
  eq(r.error_class, "defect", "internal error is a defect");
});
test("classifyResult: a refusal envelope in an isError result is a denial", () => {
  const r = classifyResult("[FORBIDDEN] This tool is Game Master only.", true);
  eq(r.prefix, "[FORBIDDEN]", "forbidden prefix");
  eq(r.error_class, "denial", "badge gating is an expected refusal");
  assert(r.mcp_error, "still flagged as an MCP error");
});
test("classifyResult: normal result parses its envelope", () => {
  const r = classifyResult("[OK] done", false);
  eq(r.error_class, "ok", "ok");
  eq(r.mcp_error, false, "no mcp_error");
});

// --- state fingerprint ------------------------------------------------------
const baseNovel = () => ({
  world: { rooms: { "the Landing Zone": {}, "the Main Gate": {} } },
  entities: { c1: { current_room: "the Main Gate", inventory: [{ name: "Pulse Rifle" }] } },
  vows: [{ name: "get off world", state: "active", milestones: 1 }],
  story_beats: [{ beat: "setup" }],
  countdowns: { storm: { name: "storm", metrics: {}, ticks: 6 } },
});
test("stateFingerprint: stable across key reordering", () => {
  const a = baseNovel();
  const b = { ...baseNovel(), world: { rooms: { "the Main Gate": {}, "the Landing Zone": {} } } };
  eq(stateFingerprint(a), stateFingerprint(b), "reorder-stable");
});
test("stateFingerprint: changes when a room is added", () => {
  const a = baseNovel();
  const b = baseNovel();
  b.world.rooms["the Medbay"] = {};
  assert(stateFingerprint(a) !== stateFingerprint(b), "room add should change fingerprint");
});
test("stateFingerprint: tolerates object countdowns and numeric milestones", () => {
  assert(stateFingerprint(baseNovel()).length === 40, "sha1 hex length");
});
test("roomSet: sorted room names", () => {
  eq(roomSet(baseNovel()), ["the Landing Zone", "the Main Gate"], "sorted rooms");
});

// --- Mothership vitals ------------------------------------------------------
test("pcVitals: death condition marks dead", () => {
  assert(!pcAlive({ conditions: ["Dead"] }), "dead condition");
  const v = pcVitals({ conditions: ["wounded"] });
  assert(v.dead === false && v.conditions.includes("wounded"), "wounded is not dead");
});
test("pcVitals: three Wounds is death; Health/Wounds read from stats", () => {
  const v = pcVitals({ stats: { Health: 4, Wounds: 3 } });
  assert(v.hp === 4 && v.wounds === 3 && v.dead, "wounds>=3 dead");
  assert(pcAlive({ stats: { Health: 4, Wounds: 1 } }), "one wound alive");
});
test("pcAlive: sheets without Health/Wounds default alive", () => {
  assert(pcAlive({ stats: { Stress: 2 }, conditions: [] }), "no vitals alive");
});

// --- anchor provenance ------------------------------------------------------
test("anchorPresent: null anchor key does not count", () => {
  assert(!anchorPresent('{"name":"Stress","source_anchor":null}'), "null anchor");
  assert(anchorPresent('{"name":"Stress","source_anchor":"Mothership p.12"}'), "real anchor");
  assert(anchorPresent('{"a":{"source_file":"rules/combat.md"}}'), "nested source_file");
  assert(!anchorPresent('{"cross_references":[{"anchor":"other"}]}'), "cross-ref anchor not a citation");
  assert(!anchorPresent("plain prose with no citation"), "prose");
});

// --- phase boundary ---------------------------------------------------------
test("runPhase: from-scratch without a vow is authoring; target set is playtest", () => {
  eq(runPhase({ from_scratch: true, central_vow: null }), "authoring", "no target");
  eq(runPhase({ from_scratch: true, central_vow: "Get out" }), "playtest", "target set");
  eq(runPhase({ from_scratch: false, central_vow: null }), "playtest", "supplied module is playtest");
});

// --- reachability & structure ----------------------------------------------
const worldNovel = () => ({
  world: {
    rooms: {
      "landing zone": { name: "Landing Zone", exits: { north: "Main Gate" } },
      "main gate": { name: "Main Gate", exits: { south: "Landing Zone", up: "Bridge" } },
      bridge: { name: "Bridge", exits: { down: "Main Gate" } },
      vault: { name: "Vault", exits: {} },
    },
    things: { keycard: { name: "Keycard" } },
  },
  entities: { c1: { name: "A", current_room: "Landing Zone", inventory: [] }, c2: { name: "B", current_room: "Bridge", inventory: [{ name: "Rifle" }] } },
  npcs: { n1: { name: "Guard" } },
  story_beats: [{ beat: "setup" }],
});
test("reachableRooms/isReachable: BFS over exits, article-insensitive", () => {
  eq(reachableRooms(worldNovel(), "the Landing Zone"), ["Bridge", "Landing Zone", "Main Gate"], "reachable set");
  assert(isReachable(worldNovel(), "Landing Zone", "bridge"), "bridge reachable");
  assert(!isReachable(worldNovel(), "Landing Zone", "Vault"), "vault unreachable");
});
test("entityCounts: pcs, npcs, rooms, things, exits", () => {
  eq(entityCounts(worldNovel()), { pcs: 2, npcs: 1, rooms: 4, things: 1, exits: 4 }, "counts");
});
test("partyRooms: per-PC room map", () => {
  eq(partyRooms(worldNovel()), { c1: "Landing Zone", c2: "Bridge" }, "party rooms");
});
test("stateDelta: detects room and inventory changes", () => {
  const before = worldNovel(); const after = worldNovel();
  after.world.rooms.vault.exits = { east: "Bridge" };
  after.entities.c1.current_room = "Main Gate";
  after.entities.c1.inventory = [{ name: "Blaster" }];
  const d = stateDelta(before, after);
  assert(d.rooms === 0 && d.exits === 1 && d.inventory_changed, `delta ${JSON.stringify(d)}`);
});

// --- authored adventure hash ------------------------------------------------
test("authoredAdventureHash: stable and content-sensitive", () => {
  const a = { generated_adventure: { title: "X", locations: [] }, adventure_index: { premise: "p" } };
  const b = { generated_adventure: { title: "X", locations: [] }, adventure_index: { premise: "p" } };
  const c = { generated_adventure: { title: "Y", locations: [] } };
  eq(authoredAdventureHash(a), authoredAdventureHash(b), "stable");
  assert(authoredAdventureHash(a) !== authoredAdventureHash(c), "content-sensitive");
});

// --- Reference-package vitals -----------------------------------------------
test("pcVitals: reads reference-package label keys and stat_keys", () => {
  const v = pcVitals({ stats: { "Reflex Defense": 16, "Fortitude Defense": 15, "Will Defense": 12, level: 5 } });
  assert(v.defenses.reflex === 16 && v.defenses.fortitude === 15 && v.defenses.will === 12, "defenses");
  assert(v.hp === null && v.damage_threshold === null && v.force_points === null, "absent fields null");
  assert(v.stat_keys.includes("Reflex Defense") && v.dead === false, "keys + alive");
});
test("pcVitals: raw reference-package keys also resolve", () => {
  const v = pcVitals({ stats: { hit_points: 30, damage_threshold: 18, force_points: 5, reflex_defense: 15 } });
  assert(v.hp === 30 && v.damage_threshold === 18 && v.force_points === 5 && v.defenses.reflex === 15, "raw keys");
});

// --- findings schema --------------------------------------------------------
test("validateFinding: accepts a predicate-bearing finding", () => {
  const r = validateFinding({
    class: "cross_ruleset_condition", predicate: "holonovel/src/index.ts:4107",
    evidence: { run: "gm_fair-completionist", turns: [12, 40] }, severity: "P0", target: "REQ-067d", repro: ["condition apply"],
  });
  assert(r.ok, `valid finding rejected: ${r.errors.join("; ")}`);
});
test("validateFinding: rejects a message-only finding (no file:line)", () => {
  const r = validateFinding({ class: "boom", predicate: "[ERROR] something broke", evidence: { run: "r", turns: [1, 2] }, severity: "P0", target: "x" });
  assert(!r.ok && r.errors.some((e) => /file:line/.test(e)), "should reject non file:line predicate");
});
test("validateFinding: rejects bad severity and missing evidence", () => {
  const r = validateFinding({ class: "x", predicate: "a.ts:1", severity: "P9", target: "t" });
  assert(!r.ok && r.errors.some((e) => /P0-P3/.test(e)) && r.errors.some((e) => /evidence/.test(e)), "severity+evidence");
});
test("REGISTER_DISPOSITIONS: matches the review register tokens", () => {
  eq([...REGISTER_DISPOSITIONS].sort(), ["Closed-P3", "Deferred-by-user", "Resolved", "Scheduled-roadmap"], "tokens");
});

// --- Holosuite unified schema + nine lenses (§8) ---------------------------
test("toEvalEvents: maps a transcript record onto the shared EvalEvent shape", () => {
  const [ev] = toEvalEvents([{ t: 3, agent: "gm", badge: "game_master", tool: "run_command", args: { action: "execute" }, prefix: "[ERROR]", error_class: "defect", mcp_error: false, ms: 12, intent: "look" }]);
  eq(ev.tier, "understudies", "tier");
  eq(ev.step, 3, "step");
  eq(ev.role, "gm", "role");
  eq(ev.error_class, "defect", "error class");
  eq(ev.is_error, true, "is_error");
  eq(ev.latency_ms, 12, "latency");
  eq(ev.detail, "look", "intent detail");
});
test("computeLenses: emits every lens section including empty ones", () => {
  const lenses = computeLenses([], { mission: {} });
  eq([...LENSES].every((l) => Array.isArray(lenses[l])), true, "all nine lenses present");
  eq([...GM_LANES].every((l) => Array.isArray(lenses[l])), true, "all gm lanes present");
});
test("computeLenses: consecutive FORBIDDEN by one agent is forbidden_thrash", () => {
  const tx = [
    { t: 1, agent: "player", tool: "manage_combat", prefix: "[FORBIDDEN]", error_class: "denial" },
    { t: 2, agent: "player", tool: "manage_combat", prefix: "[FORBIDDEN]", error_class: "denial" },
  ];
  const l = computeLenses(tx, { mission: {} });
  eq(l.forbidden_thrash!.length, 1, "one thrash finding");
  eq(l.forbidden_thrash![0]!.t, 2, "second turn");
});
test("computeLenses: a transcript fingerprint break maps to state_divergence", () => {
  const tx = [
    { t: 1, agent: "player", tool: "run_command", args: {}, prefix: "[OK]", error_class: "ok", pre_fp: "aaaaaaaa", post_fp: "aaaaaaaa" },
    { t: 2, agent: "player", tool: "run_command", args: {}, prefix: "[OK]", error_class: "ok", pre_fp: "bbbbbbbb", post_fp: "bbbbbbbb" },
  ];
  const l = computeLenses(tx, { mission: { persist_violations: [{ between: 1, prev: "aaaaaaaa", next: "bbbbbbbb" }] } });
  eq(l.state_divergence!.length, 1, "one divergence derived from the transcript, not the seeded field");
  eq(l.state_divergence![0]!.t, 2, "reports the turn whose pre fingerprint breaks the chain");
});
test("computeLenses: a tool absent from the raw catalog is hallucinated_tool", () => {
  const tx = [{ t: 1, agent: "player", tool: "phantom_tool", args: {}, prefix: "[OK]", error_class: "ok" }];
  const l = computeLenses(tx, { mission: { tool_catalog: ["run_command"], hallucinated_tools: [] } });
  eq(l.hallucinated_tool!.length, 1, "catalog set difference finds the phantom");
  eq(l.hallucinated_tool![0]!.tool, "phantom_tool", "names the phantom");
  assert(computeLenses(tx, { mission: { hallucinated_tools: ["phantom_tool"] } }).hallucinated_tool!.length === 0, "a seeded delta alone is not a signal");
});
test("computeLenses: a trailing defect is unrecovered_error from the transcript", () => {
  const tx = [{ t: 1, agent: "player", tool: "run_command", args: {}, prefix: "[ERROR]", error_class: "defect" }];
  const l = computeLenses(tx, { unrecovered_detail: [] });
  eq(l.unrecovered_error!.length, 1, "trailing defect is unrecovered");
  eq(l.unrecovered_error![0]!.t, 1, "carries the defect turn");
  assert(computeLenses([...tx, { t: 2, agent: "player", tool: "run_command", args: {}, prefix: "[OK]", error_class: "ok" }], { unrecovered_detail: [{ t: 1 }] }).unrecovered_error!.length === 0, "a seeded detail without a transcript defect is not a signal");
});
test("computeLenses: repeat with unchanged fingerprint and no delta is loop", () => {
  const tx = [
    { t: 1, agent: "gm", tool: "run_command", args: { action: "execute", command: "look" }, prefix: "[OK]", error_class: "ok", post_fp: "fp", state_delta: null },
    { t: 2, agent: "gm", tool: "run_command", args: { action: "execute", command: "look" }, prefix: "[OK]", error_class: "ok", post_fp: "fp", state_delta: null },
  ];
  const l = computeLenses(tx, { mission: {} });
  eq(l.loop!.length, 1, "one loop finding");
  eq(l.loop![0]!.t, 2, "second turn");
});
test("computeLenses: an all-zero delta repeat is a loop", () => {
  const zero = { rooms: 0, things: 0, exits: 0, pcs: 0, npcs: 0, beats: 0, inventory_changed: false };
  const tx = [
    { t: 1, agent: "gm", tool: "run_command", args: { action: "execute", command: "wait" }, prefix: "[OK]", error_class: "ok", post_fp: "fp", state_delta: zero },
    { t: 2, agent: "gm", tool: "run_command", args: { action: "execute", command: "wait" }, prefix: "[OK]", error_class: "ok", post_fp: "fp", state_delta: zero },
  ];
  const l = computeLenses(tx, { mission: {} });
  eq(l.loop!.length, 1, "an all-zero delta with an unchanged fingerprint is a loop");
});
test("computeLenses: room drift is derived from the transcript, not the oracle field", () => {
  const tx = [{ t: 1, agent: "gm", tool: "manage_story", args: { action: "record" }, prefix: "[OK]", error_class: "ok", rooms_before: ["a"], rooms_after: ["a", "b"] }];
  const l = computeLenses(tx, { mission: { unexplained_room_drift: [] } });
  eq(l.state_divergence!.length, 1, "a non-world room change is drift");
  const legit = computeLenses([{ ...tx[0], tool: "manage_world", args: { action: "create_room" } }], { mission: {} });
  eq(legit.state_divergence!.length, 0, "a create_room room change is not drift");
});

test("observedSurface: unique sorted tools/actions, prefix histogram, defect count", () => {
  const records = [
    { tool: "run_command", args: { action: "execute" }, prefix: "[OK]", error_class: "ok" },
    { tool: "manage_novel", args: { action: "resume" }, prefix: "[OK]", error_class: "ok" },
    { tool: "run_command", args: { action: "execute" }, prefix: "[OK]", error_class: "ok" },
    { tool: "manage_artifact", args: { action: "install" }, prefix: "[ERROR]", error_class: "defect" },
    { tool: "manage_diagnostics", args: {}, prefix: "[OK]", error_class: "ok" },
    { tool: "manage_diagnostics", args: { action: "verify" }, prefix: "[FORBIDDEN]", error_class: "denial" },
  ];
  const surface = observedSurface(records);
  eq(surface.tools, ["manage_artifact", "manage_diagnostics", "manage_novel", "run_command"], "tools");
  eq(surface.actions, ["manage_artifact:install", "manage_diagnostics:verify", "manage_novel:resume", "run_command:execute"], "actions");
  eq(surface.prefixes, { "[OK]": 4, "[ERROR]": 1, "[FORBIDDEN]": 1 }, "prefix histogram");
  eq(surface.defect_count, 1, "defect count");
});

// --- tower and run sheets ----------------------------------------------------
test("resolveInitConfig: module branch keeps its slug, novel-only derives the vow", () => {
  const novel = { vows: [{ name: "Escape Torre Nosferatu", state: "active" }] };
  const mod = resolveInitConfig({ module: "/tmp/fixture-adventure.md", novel });
  assert(mod.ok, "module branch resolves");
  if (!mod.ok) return;
  eq(mod.value.branch, "module", "module branch");
  eq(mod.value.adventure_slug, "fixture-adventure", "adventure slug from the file name");
  eq(mod.value.central_vow, "Complete the adventure and get the party out alive", "module default vow");

  const solo = resolveInitConfig({ novel });
  assert(solo.ok, "novel-only branch resolves");
  if (!solo.ok) return;
  eq(solo.value.branch, "novel-only", "novel-only branch");
  eq(solo.value.adventure_slug, null, "no adventure slug");
  eq(solo.value.central_vow, "Escape Torre Nosferatu", "vow from the Novel");

  const empty = resolveInitConfig({ novel: { vows: [] } });
  assert(!empty.ok, "an unresolvable vow is refused");
});

test("towerSheet: the packaged starter's sheet is internally consistent", () => {
  const novel = JSON.parse(readFileSync(join(import.meta.dirname, "..", "content", "torre-nosferatu.json"), "utf-8"));
  const manifest = JSON.parse(readFileSync(join(import.meta.dirname, "..", "content", "torre-nosferatu.manifest.json"), "utf-8"));
  const rooms = Object.keys(novel.world.rooms);
  const sheet = towerSheet(novel, manifest.starter.start, manifest.starter.goal);
  eq(sheet.rooms, rooms.length, "every room is counted");
  eq(Object.values(sheet.exit_degree).reduce((a, b) => a + b, 0), rooms.length, "exit degree covers every room");
  assert(sheet.things === Object.keys(novel.world.things).length, "every thing is counted");
  assert(sheet.shortest_path !== null && sheet.shortest_path <= sheet.rooms, "shortest path is bounded by the room count");
  // Budget arithmetic, recomputed here as the oracle: start ticks plus one
  // bundle increment per bundle-of-candle thing.
  const cd = novel.countdowns["The Candle"];
  const bundles = Object.values<any>(novel.world.things).filter((t) => t?.annotations?.bundle_of === "The Candle").length;
  eq(sheet.candle_budget, Number(cd.ticks) + bundles * Number(cd.survival.bundle_increment), "candle budget");
  assert(sheet.repeated_stations.length === 0, "the new tower has no repeated station labels");
  assert(sheet.duplicate_annotations.length > 0, "byte-identical annotations are detected");
});

test("towerSheet: an unknown endpoint is refused", () => {
  const novel = { world: { rooms: { "a — b": { name: "A — B", exits: {} } }, things: {} }, countdowns: {} };
  let threw = false;
  try { towerSheet(novel, "A — B", "Nowhere"); } catch { threw = true; }
  assert(threw, "a missing --to refuses");
});

test("runSheet: transitions, probes, wax, and defects from a transcript", () => {
  const tx = [
    { t: 1, tool: "run_command", args: { command: "look" }, prefix: "[OK]", error_class: "ok", active_room: "Spire", countdowns_after: { "The Candle": 30 } },
    { t: 2, tool: "run_command", args: { command: "examine portrait" }, prefix: "[OK]", error_class: "ok", active_room: "Spire", countdowns_after: { "The Candle": 30 } },
    { t: 3, tool: "run_command", args: { command: "go south" }, prefix: "[OK]", error_class: "ok", active_room: "Connector 1", countdowns_after: { "The Candle": 29 } },
  ];
  const sheet = runSheet(tx, ["spire", "connector 1", "other"]);
  eq(sheet.turns, 3, "turns");
  eq(sheet.transitions, 1, "transitions");
  eq(sheet.rooms_visited, 2, "rooms visited");
  eq(sheet.rooms_unvisited, 1, "rooms unvisited");
  eq(sheet.probes, { attempted: 1, answered: 1, missed: 0, distinct_answers: null, unique_answers: null, kit_answers: null, unique_rate: null, answer_rate: null, by_prefix: { "[OK]": 1 } }, "probes");
  eq(sheet.wax, { start: 30, end: 29, min: 29, gained: 0, burned: 1 }, "wax");
  eq(sheet.survivors, { changes: 0, player_driven_changes: 0, reserve_fires: 0, by_survivor: {}, per_ten_measured_turns: 0 }, "survivors");
  eq(sheet.defects, 0, "defects");
});

// --- corrected probes and survivor metric -----------------------------------
const probeNovel = () => ({
  world: {
    things: {
      key: { name: "Seventh Floor Key", location: "Spire", locationType: "room", description: "The seventh-floor key, iron and cold." },
      candle: { name: "Your Candle", location: "Spire", locationType: "room", description: "A candle in a brass dish." },
      door: { name: "Seventh Floor Stair Door", location: "Grand Stair", locationType: "room", description: "The seventh-floor stair door is iron-bound, locked, and cold to the touch." },
      carried: { name: "Tower Key", location: "Nowhere", locationType: "room", description: "A key." },
    },
  },
  entities: { c1: { inventory: [] } },
});

test("probeAnswers: an inventory echo counts zero and one object counts once", () => {
  const tx = [
    { tool: "run_command", args: { command: "examine floor" }, prefix: "[OK]", error_class: "ok", active_room: "Spire" },
    { tool: "run_command", args: { command: "examine key" }, prefix: "[OK]", error_class: "ok", active_room: "Spire" },
    { tool: "run_command", args: { command: "examine portrait" }, prefix: "[NOT_FOUND]", error_class: "ok", active_room: "Spire" },
    { tool: "run_command", args: { command: "examine stair" }, prefix: "[OK]", error_class: "ok", active_room: "Grand Stair" },
    { tool: "run_command", args: { command: "examine wall" }, prefix: "[OK]", error_class: "ok", active_room: "Empty Room" },
  ];
  const p = probeAnswers(tx, probeNovel());
  eq(p.attempted, 5, "five probes attempted");
  eq(p.answered, 3, "floor and key resolve the one room-owned key; stair resolves the door; the wall echo does not count");
  eq(p.missed, 1, "one NOT_FOUND");
  eq(p.distinct_answers, 2, "the key answers two nouns but counts once");
  eq(p.unique_answers, 2, "the key and the door carry unique descriptions");
  eq(p.kit_answers, 0, "neither answer is an annotated kit object");
  eq(p.unique_rate, 0.4, "two unique answers over five probes");
  eq(p.answer_rate, 0.4, "two distinct answers over five probes");
  eq(p.by_prefix, { "[NOT_FOUND]": 1, "[OK]": 4 }, "raw prefix window preserved");
});

test("probeAnswers: an annotated kit object answers but is not unique detail", () => {
  const novel = probeNovel();
  novel.world.things.door.annotations = { kit: true } as any;
  const tx = [
    { tool: "run_command", args: { command: "examine stair" }, prefix: "[OK]", error_class: "ok", active_room: "Grand Stair" },
  ];
  const p = probeAnswers(tx, novel);
  eq(p.distinct_answers, 1, "the kit door is a distinct answer");
  eq(p.unique_answers, 0, "the kit door is not unique detail");
  eq(p.kit_answers, 1, "the kit door is counted separately");
});

test("probeSample: filters the transcript to the named rooms", () => {
  const tx = [
    { tool: "run_command", args: { command: "examine key" }, prefix: "[OK]", error_class: "ok", active_room: "Spire" },
    { tool: "run_command", args: { command: "examine key" }, prefix: "[OK]", error_class: "ok", active_room: "Other" },
  ];
  const sample = probeSample(tx, probeNovel(), ["Spire"]);
  eq(sample.attempted, 1, "one probe is inside the sample");
  eq(sample.unique_answers, 1, "the sample key is unique");
});

test("hazardAudit: a full increment snuff clock is reported", () => {
  const novel = {
    world: {
      rooms: {
        a: { name: "A", annotations: { trap: { resource: "The Candle", snuff: "Dread" } } },
      },
    },
    countdowns: {
      "The Candle": { ticks: 21, total: 42, direction: "decrement" },
      Dread: { ticks: 8, total: 8, direction: "increment" },
    },
  };
  const audit = hazardAudit(novel);
  eq(audit.hazards, 1, "one hazard");
  assert(audit.findings.some((finding) => finding.includes("starts full")), "the full snuff clock is reported");
});

test("survivorSheet: 0 visible changes on a transcript whose only event is a reserve fire", () => {
  const tx = [
    { tool: "run_command", args: { command: "go north" }, prefix: "[OK]", error_class: "ok", active_room: "A", countdowns_after: { "Rival: Nadja — wax": 8 }, dispositions_after: { Nadja: "wary", Ilona: "wary" } },
    { tool: "run_command", args: { command: "go south" }, prefix: "[OK]", error_class: "ok", active_room: "B", countdowns_after: { "Rival: Nadja — wax": 0 }, dispositions_after: { Nadja: "wary", Ilona: "wary" } },
  ];
  const s = survivorSheet(tx);
  eq(s.changes, 0, "a clock fire alone is not a visible change");
  eq(s.player_driven_changes, 0, "no player-driven change");
  eq(s.reserve_fires, 1, "the reserve fire is reported separately");
  eq(s.by_survivor.Nadja, { changes: 0, player_driven: 0, reserve_fires: 1 }, "attributed to Nadja");
  eq(s.per_ten_measured_turns, 0, "no measured-turn rate");
});

test("survivorSheet: a social retreat after a social command is player-driven", () => {
  const tx = [
    { t: 1, tool: "run_command", args: { command: "tell Nadja I will take the key" }, prefix: "[OK]", error_class: "ok", active_room: "A", dispositions_after: { Nadja: "wary" } },
    { t: 2, tool: "manage_countdown", args: { action: "advance", name: "Rival: Nadja — cache", retreat_countdown: 2 }, prefix: "[OK]", error_class: "ok", active_room: "A", dispositions_after: { Nadja: "wary" } },
  ];
  const s = survivorSheet(tx);
  eq(s.changes, 1, "one visible change");
  eq(s.player_driven_changes, 1, "the retreat is player-driven");
  eq(s.by_survivor.Nadja, { changes: 1, player_driven: 1, reserve_fires: 0 }, "attributed to Nadja");
  eq(s.per_ten_measured_turns, 10, "one player-driven change in one measured turn");
});

harnessComplete();
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
