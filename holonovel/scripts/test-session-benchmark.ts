#!/usr/bin/env npx tsx
/**
 * test-session-benchmark.ts — self-tests for the per-turn session benchmark helpers. [gate]
 *
 * Exercises the pure instrumentation: audit-resource parsing and hash-chain
 * verification, state-effect extraction, audit/persistence expectations,
 * lane classification, per-turn anomaly detection, and latency/lane summaries.
 * No server is spawned.
 *
 * Exit codes: 0 = all tests pass, 1 = assertion failure, 2 = fatal.
 */
import {
  actionKey,
  analyzeTurn,
  auditHash,
  diffEffects,
  expectedAudit,
  expectedEffect,
  expectsPersistence,
  extractFeatures,
  parseAuditLog,
  parseScenarioFile,
  summarizeLanes,
  summarizeLatency,
  verifyAuditChain,
  evaluateWin,
  type AnalyzeInput,
  type AuditRow,
} from "./lib/session-benchmark.js";

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`PASS ${name}`);
  } catch (error) {
    failed++;
    console.error(`FAIL ${name}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function assert(condition: unknown, message: string): void {
  if (!condition) throw new Error(message);
}

function row(tool: string, args: string, previousHash: string, outputPrefix = "", badge = "game_master"): AuditRow {
  return {
    timestamp: "2026-12-22T00:00:00.000Z",
    badge,
    tool,
    outputPrefix,
    hash: auditHash(previousHash, tool, args),
    args,
    securityEvent: false,
  };
}

function baseNovel(): any {
  return {
    scene_location: "Hall",
    active_entity_id: "pc1",
    entities: { pc1: { current_room: "Hall", inventory: [] } },
    world: {
      things: [
        { name: "North Door", locked: true, open: false },
        { name: "Loose Key", locked: false, open: false },
      ],
    },
  };
}

function cleanGoInput(): AnalyzeInput {
  const beforeNovel = baseNovel();
  const afterNovel = baseNovel();
  afterNovel.entities.pc1.current_room = "Kitchen";
  afterNovel.scene_location = "Kitchen";
  const before = extractFeatures(beforeNovel);
  const after = extractFeatures(afterNovel);
  return {
    kind: "game",
    turn: 1,
    tool: "run_command",
    args: { action: "execute", command: "go east" },
    ms: 12.34,
    prefix: "[OK]",
    errorClass: "ok",
    mcpError: false,
    before,
    after,
    persistedChanged: true,
    auditEntries: [row("command", '{"command":"go east","moved_to":"Kitchen"}', "00000000")],
    chainAnomalies: [],
    mutationClass: "write",
    room: "Kitchen",
    persistedBytes: 1024,
  };
}

test("parseAuditLog reads GM rows, normalizes '-' prefix, and strips security_event", () => {
  const text = [
    "> **Source:** `audit://novel`",
    "",
    "2026-12-22T16:26:38.443Z | game_master | [session-boundary] | [session-boundary] | ba2b6bee | {\"session_id\":\"session-1\"}",
    "2026-12-22T16:26:38.474Z | game_master | set_badge | - | 30cfcbb0 | {\"from\":\"none\",\"to\":\"game_master\"} | security_event",
    "not an audit row",
  ].join("\n");
  const rows = parseAuditLog(text);
  assert(rows.length === 2, `expected 2 rows, got ${rows.length}`);
  assert(rows[0]!.tool === "[session-boundary]", "first tool mismatch");
  assert(rows[1]!.outputPrefix === "", "dash prefix should normalize to empty");
  assert(rows[1]!.securityEvent, "security_event flag should parse");
  assert(rows[1]!.args === '{"from":"none","to":"game_master"}', "security suffix must not stay in args");
});

test("audit chain hash matches a known row and verifies appended rows", () => {
  const args = '{"session_id":"session-1","started_at":"2026-12-22T16:26:38.443Z","ended_at":null}';
  assert(auditHash("00000000", "[session-boundary]", args) === "ba2b6bee", "hash formula drifted from StateManager");
  const first = row("[session-boundary]", args, "00000000", "[session-boundary]", "none");
  const second = row("command", '{"command":"take Key","took":"Key"}', first.hash);
  const check = verifyAuditChain([first, second], "00000000");
  assert(check.ok, `expected valid chain: ${check.anomalies.join("; ")}`);
  assert(check.lastHash === second.hash, "last hash mismatch");
});

test("verifyAuditChain reports a tampered entry", () => {
  const first = row("command", '{"command":"go east"}', "00000000");
  const tampered = { ...first, args: '{"command":"go west"}' };
  const check = verifyAuditChain([tampered], "00000000");
  assert(!check.ok, "tampered args should fail the chain");
  assert(check.anomalies[0]!.includes("expected"), "anomaly should name the expected hash");
});

test("audit/persistence expectations distinguish read, write, unknown, and read-only parser verbs", () => {
  assert(!expectedAudit("run_command", { action: "execute", command: "look" }, "write"), "look should not audit");
  assert(!expectsPersistence("run_command", { action: "execute", command: "look" }, "write"), "look should not persist");
  assert(expectedAudit("run_command", { action: "execute", command: "go east" }, "write"), "go should audit");
  assert(expectsPersistence("run_command", { action: "execute", command: "go east" }, "write"), "go should persist");
  assert(!expectedAudit("manage_diagnostics", { action: "verify" }, "read"), "read action should not audit");
  assert(!expectsPersistence("manage_diagnostics", { action: "verify" }, "read"), "read action should not persist");
  assert(expectedAudit("resolve_fate", { action: "roll" }, "write"), "mutating-read normalized to write should audit");
  assert(expectedAudit("mystery_tool", {}, "unknown"), "unknown surface should fail closed for audit");
  assert(!expectsPersistence("mystery_tool", {}, "unknown"), "unknown surface has no persistence expectation");
  assert(actionKey("run_command", { action: "execute" }) === "run_command.execute", "action key mismatch");
});

test("expectedEffect checks the command's claimed effect", () => {
  assert(expectedEffect("run_command", { action: "execute", command: "take Key" })?.code === "inventory", "take code");
  assert(expectedEffect("run_command", { action: "execute", command: "go east" })?.code === "movement", "go code");
  assert(expectedEffect("run_command", { action: "execute", command: "unlock Door with Key" })?.code === "unlock", "unlock code");
  assert(expectedEffect("run_command", { action: "execute", command: "open Door" })?.code === "open", "open code");
  assert(expectedEffect("run_command", { action: "execute", command: "look" })?.code === "read_only_unchanged", "look code");
  assert(expectedEffect("manage_diagnostics", { action: "verify" }) === null, "non-command should have no effect oracle");
});

test("diffEffects detects movement, inventory, doors, and persistence", () => {
  const before = extractFeatures(baseNovel());
  const moved = baseNovel();
  moved.entities.pc1.current_room = "Kitchen";
  moved.scene_location = "Kitchen";
  moved.entities.pc1.inventory.push({ name: "Loose Key" });
  moved.world.things[0].locked = false;
  const after = extractFeatures(moved);
  const effects = diffEffects(before, after, true);
  assert(effects.roomChanged, "room should change");
  assert(effects.inventoryChanged, "inventory should change");
  assert(effects.lockedDecreased, "locked count should decrease");
  assert(effects.doorsChanged, "door state should change");
  assert(effects.persistedChanged, "persistence should follow");
  assert(!effects.openedIncreased, "opened count did not increase");
});

test("analyzeTurn marks a clean movement turn with the expected lanes and checks", () => {
  const record = analyzeTurn(cleanGoInput());
  assert(record.anomalies.length === 0, `unexpected anomalies: ${JSON.stringify(record.anomalies)}`);
  for (const lane of ["parser", "movement", "persistence", "audit"]) {
    assert(record.fired.includes(lane), `missing fired lane ${lane}`);
  }
  for (const lane of ["combat", "ruleset", "diagnostics", "session"]) {
    assert(record.idle.includes(lane), `missing idle lane ${lane}`);
  }
  assert(record.checks.result_ok && record.checks.audit_ok && record.checks.chain_ok && record.checks.persistence_ok && record.checks.effect_ok, "all checks should pass");
  assert(record.markers.join(",") === "command", "marker mismatch");
  assert(record.ms === 12.3, `latency should round to 0.1ms, got ${record.ms}`);
});

test("analyzeTurn flags a failed envelope, missing audit, missing persistence, and missing effect", () => {
  const input = cleanGoInput();
  input.prefix = "[ERROR]";
  input.errorClass = "defect";
  input.persistedChanged = false;
  input.auditEntries = [];
  const after = extractFeatures(baseNovel()); // no movement
  input.after = after;
  input.room = "Hall";
  const record = analyzeTurn(input);
  const codes = record.anomalies.map((a) => a.code).sort();
  assert(codes.includes("result_not_ok"), "missing result_not_ok");
  assert(codes.includes("audit_missing"), "missing audit_missing");
  assert(codes.includes("write_not_persisted"), "missing write_not_persisted");
  assert(codes.includes("effect_missing:movement"), "missing effect_missing");
  assert(!record.checks.result_ok && !record.checks.audit_ok && !record.checks.persistence_ok && !record.checks.effect_ok, "failing checks should be false");
});

test("analyzeTurn flags read-only mutation and unexpected audit", () => {
  const beforeNovel = baseNovel();
  const afterNovel = baseNovel();
  afterNovel.entities.pc1.inventory.push({ name: "Loose Key" });
  const input: AnalyzeInput = {
    kind: "game",
    turn: 2,
    tool: "run_command",
    args: { action: "execute", command: "look" },
    ms: 1,
    prefix: "[OK]",
    errorClass: "ok",
    mcpError: false,
    before: extractFeatures(beforeNovel),
    after: extractFeatures(afterNovel),
    persistedChanged: true,
    auditEntries: [row("command", '{"command":"look"}', "00000000")],
    chainAnomalies: [],
    mutationClass: "write",
    room: "Hall",
    persistedBytes: 100,
  };
  const record = analyzeTurn(input);
  const codes = record.anomalies.map((a) => a.code).sort();
  assert(codes.includes("unexpected_audit"), "missing unexpected_audit");
  assert(codes.includes("read_only_changed_state"), "missing read_only_changed_state");
  assert(codes.includes("effect_missing:read_only_unchanged"), "missing read_only effect anomaly");
});

test("analyzeTurn propagates chain anomalies and boundary violations", () => {
  const input = cleanGoInput();
  input.chainAnomalies = ["entry 'command' has hash deadbeef, expected cafebabe"];
  input.auditEntries = [row("command", '{"command":"go east"}', "00000000", "[BOUNDARY_VIOLATION]")];
  const record = analyzeTurn(input);
  const codes = record.anomalies.map((a) => a.code);
  assert(codes.includes("audit_chain_break"), "missing audit_chain_break");
  assert(codes.includes("boundary_violation"), "missing boundary_violation");
  assert(!record.checks.chain_ok, "chain check should fail");
});

test("bookkeeping snapshot markers do not count as a read-only call's mutation audit", () => {
  const beforeNovel = baseNovel();
  const input: AnalyzeInput = {
    kind: "game",
    turn: 69,
    tool: "run_command",
    args: { action: "execute", command: "look" },
    ms: 3,
    prefix: "[OK]",
    errorClass: "ok",
    mcpError: false,
    before: extractFeatures(beforeNovel),
    after: extractFeatures(beforeNovel),
    persistedChanged: false,
    auditEntries: [row("[snapshot-truncated]", '{"badge":"game_master"}', "00000000", "[snapshot-truncated]")],
    chainAnomalies: [],
    mutationClass: "write",
    room: "Hall",
    persistedBytes: 100,
  };
  const record = analyzeTurn(input);
  assert(record.anomalies.length === 0, `unexpected anomalies: ${JSON.stringify(record.anomalies)}`);
  assert(record.checks.audit_ok, "bookkeeping marker must not fail the audit check");
  assert(record.markers.includes("[snapshot-truncated]"), "bookkeeping marker should stay visible");
  assert(!record.fired.includes("audit"), "bookkeeping marker alone must not fire the audit lane");
});

test("summarizeLatency uses nearest-rank percentiles and handles empty input", () => {
  const empty = summarizeLatency([]);
  assert(empty.count === 0 && empty.max === 0 && empty.p50 === 0, "empty summary mismatch");
  const summary = summarizeLatency([10, 20, 30, 40, 50, 60, 70, 80, 90, 100]);
  assert(summary.count === 10 && summary.total === 550 && summary.mean === 55, "totals mismatch");
  assert(summary.p50 === 50 && summary.p95 === 100 && summary.p99 === 100 && summary.max === 100, "percentiles mismatch");
});

test("parseScenarioFile accepts a valid scenario and rejects missing win checks", () => {
  const valid = parseScenarioFile({
    schema_version: 1,
    name: "synthetic ending",
    slug: "synthetic",
    setup: [{ tool: "manage_character", args: { action: "create", name: "Tester" } }],
    turns: [{ tool: "run_command", args: { action: "execute", command: "look" } }],
    win: { description: "reach resolution", terminal_beats: ["resolution"] },
  });
  assert(valid.name === "synthetic ending" && valid.slug === "synthetic", "name/slug mismatch");
  assert(valid.setup?.length === 1 && valid.turns.length === 1, "step count mismatch");
  assert(valid.win.terminal_beats?.[0] === "resolution", "win spec mismatch");
  let threw = false;
  try {
    parseScenarioFile({ schema_version: 1, name: "bad", turns: [{ tool: "x", args: {} }], win: { description: "nothing" } });
  } catch {
    threw = true;
  }
  assert(threw, "a win spec with no checks should be rejected");
  threw = false;
  try {
    parseScenarioFile({ schema_version: 1, name: "bad", turns: [], win: { description: "x", terminal_beats: ["resolution"] } });
  } catch {
    threw = true;
  }
  assert(threw, "empty turns should be rejected");
});

test("evaluateWin checks terminal beat, vow outcome, inventory, countdowns, and living PCs", () => {
  const novel = {
    story_beats: [{ beat: "setup" }, { beat: "resolution" }],
    vows: [{ name: "File the story", state: "resolved", milestones: 20, outcome: "e_publish", consequences: "filed with evidence" }],
    entities: { character_01: { name: "Reporter", inventory: ["Study vial", "Notebook"], conditions: [] } },
    countdowns: { "First light": { name: "First light", ticks: 4, total: 6 } },
  };
  const passed = evaluateWin(
    {
      description: "e_publish",
      terminal_beats: ["resolution", "denouement"],
      vows: [{ name: "File the story", outcome_contains: "e_publish", consequences_contains: "filed", milestones_at_least: 20 }],
      inventory_contains: ["Study vial"],
      inventory_absent: ["Station jeep"],
      countdowns: [{ name: "First light", min_ticks: 1, max_ticks: 6 }],
      all_pcs_alive: true,
    },
    novel,
  );
  assert(passed.passed, `expected pass: ${JSON.stringify(passed.checks)}`);
  assert(passed.checks.length === 6, `expected 6 checks, got ${passed.checks.length}`);
  const failed = evaluateWin(
    {
      description: "missing evidence",
      terminal_beats: ["denouement"],
      vows: [{ name: "File the story", outcome_contains: "e_leave" }],
      inventory_contains: ["Telex file"],
      inventory_absent: ["Study vial"],
      countdowns: [{ name: "First light", max_ticks: 1 }, { name: "File the story", present: false }],
    },
    novel,
  );
  assert(!failed.passed, "expected failure");
  assert(failed.checks.filter((check) => !check.ok).length >= 4, "expected multiple failed checks");
});

test("parseAuditLog + audit hash chain parse an escaped resource row and a read verb is read-only", () => {
  const text = "2026-12-22T00:00:00.000Z | game_master | command | - | " + auditHash("00000000", "command", '{"command":"read Telex file"}') + ' | {"command":"read Telex file"}';
  const rows = parseAuditLog(text);
  assert(rows.length === 1, "expected one row");
  assert(verifyAuditChain(rows, "00000000").ok, "resource row should verify");
  assert(!expectedAudit("run_command", { action: "execute", command: "read Telex file" }, "write"), "read should be read-only for audit");
  assert(!expectsPersistence("run_command", { action: "execute", command: "read Telex file" }, "write"), "read should not persist");
});

test("summarizeLanes reports called and uncalled lanes across turns", () => {
  const laneSummaries = summarizeLanes([{ fired: ["parser", "movement"] }, { fired: ["parser", "diagnostics"] }]);
  const parser = laneSummaries.find((lane) => lane.id === "parser");
  const combat = laneSummaries.find((lane) => lane.id === "combat");
  assert(parser?.calls === 2 && parser.status === "called", "parser lane should be called twice");
  assert(combat?.calls === 0 && combat.status === "not-called" && combat.scenario === false, "combat should be uncalled and outside scenario");
});

if (failed > 0) {
  console.error(`\n${passed} passed, ${failed} failed`);
  process.exit(1);
}
console.log(`\n${passed} passed, 0 failed`);
