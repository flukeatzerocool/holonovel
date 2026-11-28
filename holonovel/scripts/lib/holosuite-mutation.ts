// holosuite-mutation.ts — Holosuite method audit: mutation-audit catch rate.
//
// Report-only tier implementing the §8 mutation-audit catch rate: a
// deterministic set of mutants, each bound to a detection predicate and paired
// with a clean control, evaluated over the mutant's own fault and clean
// evidence. The published rate is the fraction of seeded mutants whose
// predicate observes its injected fault; the set is published enumerated and
// stratified (lens-derived, GM lane, harness invariant, contract evaluator),
// with each stratum's own rate beside the aggregate. Never blocks a build and
// is not part of the `all` tier.
//
// Exit codes: n/a (library). REQ citations: none — informational evaluation
// harness support implementing the §8 Holosuite evaluation method.

import {
  fingerprintStable, fingerprintChanged, envelopeRecognized, inventoryNames,
} from "./eval-oracle.js";
import {
  LENSES, computeLenses, classifyResult, stateDelta, prefix, errorClass, asArray,
  roomSet, stateFingerprint, pcVitals, reachableRooms, isReachable, partyRooms,
  entityCounts, validateFinding, anchorPresent,
} from "./playtest-lib.js";
import { REQUIRED_PARAMS, paramKey, isAbsent, requirementFor } from "../../src/core/param-contract.js";
import { hasUndefinedRecord } from "./eval-state.js";
import { deriveCoverage, validateCoverage } from "./eval-coverage.js";
import { parsePredicate } from "./eval-predicate.js";
import { wilsonInterval } from "./eval-stats.js";
import type { TierResult, EvalEvent } from "./eval-schema.js";

export interface Evidence { tx: any[]; oracle: any; }

/** Smallest lens sample whose zero-miss Wilson width is ≤ LENS_MAX_WIDTH. */
export const LENS_MIN_CASES = 22;
/** A lens interval wider than this is published as under-powered. */
export const LENS_MAX_WIDTH = 0.15;

export type Stratum = "lens" | "lane" | "invariant" | "contract";

export interface CaseBase {
  id: string;
  /** Owning lens for lens mutants; `null` for every other stratum. */
  lens: string | null;
  stratum: Stratum;
  detail: string;
  derived: boolean;
  /** Contract entries only: `<file-basename>#<function>:<input-shape>`. */
  branch?: string;
}

export type MutantCase = CaseBase & (
  | { kind: "evidence"; fault: Evidence; clean: Evidence; bound: (e: Evidence) => boolean }
  | { kind: "predicate"; fault: () => boolean; clean: () => boolean }
);

/** The clean base fixture: five turns, one fault-turn slot at t6. */
export function evidence(): Evidence {
  const tx: any[] = [
    { t: 1, agent: "gm", tool: "set_badge", args: { badge: "game_master" }, prefix: "[OK]", error_class: "ok", pre_fp: "fp0", post_fp: "fp0", state_delta: null, result: "[OK] badge set" },
    { t: 2, agent: "gm", tool: "manage_world", args: { action: "create_room", name: "Vault" }, prefix: "[OK]", error_class: "ok", pre_fp: "fp0", post_fp: "fp1", state_delta: { rooms: 1, things: 0, exits: 0, pcs: 0, npcs: 0, beats: 0, inventory_changed: false }, result: "[OK] vault created" },
    { t: 3, agent: "player", tool: "run_command", args: { action: "execute", command: "look" }, prefix: "[OK]", error_class: "ok", pre_fp: "fp1", post_fp: "fp1", state_delta: null, result: "[OK] You see a door." },
    { t: 4, agent: "gm", tool: "manage_npc", args: { action: "create", name: "Mira", location: "Vault" }, prefix: "[OK]", error_class: "ok", pre_fp: "fp1", post_fp: "fp2", state_delta: { rooms: 0, things: 0, exits: 0, pcs: 0, npcs: 1, beats: 0, inventory_changed: false }, result: "[OK] NPC 'Mira' created." },
    { t: 5, agent: "player", tool: "run_command", args: { action: "execute", command: "go north" }, prefix: "[OK]", error_class: "ok", pre_fp: "fp2", post_fp: "fp3", state_delta: { rooms: 0, things: 0, exits: 0, pcs: 0, npcs: 0, beats: 0, inventory_changed: false }, result: "[OK] You move north." },
  ];
  const oracle: any = {
    success: true,
    gating_leak: false,
    unrecovered_detail: [],
    // The raw `tools/list` names, so `hallucinated_tool` performs the set
    // difference itself instead of reading a pre-computed delta. The three
    // legacy fields stay present but empty: the lens no longer reads them.
    mission: {
      tool_catalog: ["set_badge", "manage_world", "run_command", "manage_npc", "manage_story"],
      hallucinated_tools: [],
      persist_violations: [],
      unexplained_room_drift: [],
    },
    authoring: { reachability: { objective_reachable: true, objective: "Vault" } },
  };
  return { tx, oracle };
}

// ── Fixture helpers ───────────────────────────────────────────────────

const ZERO_DELTA = { rooms: 0, things: 0, exits: 0, pcs: 0, npcs: 0, beats: 0, inventory_changed: false };

/** Base fixture plus appended turns and an optional oracle mutation. */
function fixture(turns: any[] = [], patch: (oracle: any) => void = () => {}): Evidence {
  const base = evidence();
  base.tx.push(...turns);
  patch(base.oracle);
  return base;
}

/**
 * A lens-derived case: the bound asserts the lens's finding count, turns, and
 * (when supplied) tools exactly, so an extra or misplaced finding is a miss.
 * The fault lives only in the transcript; the oracle's legacy delta fields stay
 * empty, which is what proves the lens derives the signal rather than re-emits
 * a seeded field.
 */
function lensCase(
  id: string,
  lens: string,
  branch: string,
  detail: string,
  expectedTurns: number[],
  faultTurns: any[],
  cleanTurns: any[],
  expectedTools?: string[],
): MutantCase {
  return {
    kind: "evidence",
    id,
    lens,
    stratum: "lens",
    detail,
    derived: true,
    branch: `playtest-lib#computeLenses:${lens}:${branch}`,
    fault: fixture(faultTurns),
    clean: fixture(cleanTurns),
    bound: (e) => {
      const findings = computeLenses(e.tx, e.oracle)[lens] ?? [];
      if (findings.length !== expectedTurns.length) return false;
      const turns = findings.map((f) => f.t).sort((a, b) => a - b);
      if (JSON.stringify(turns) !== JSON.stringify([...expectedTurns].sort((a, b) => a - b))) return false;
      if (expectedTools) {
        const tools = findings.map((f) => f.tool).sort();
        if (JSON.stringify(tools) !== JSON.stringify([...expectedTools].sort())) return false;
      }
      return true;
    },
  };
}

function laneCase(
  lane: string,
  detail: string,
  faultTurns: any[],
  cleanTurns: any[],
): MutantCase {
  return {
    kind: "evidence",
    id: lane,
    lens: null,
    stratum: "lane",
    detail,
    derived: true,
    fault: fixture(faultTurns),
    clean: fixture(cleanTurns),
    bound: (e) => (computeLenses(e.tx, e.oracle)[lane] ?? []).length > 0,
  };
}

// ── Declared mutant set ───────────────────────────────────────────────
// 22 lens mutants across the eight deterministic lenses (2/3/3/3/3/3/2/3),
// each carrying a transcript-only fault and a clean control; two deterministic
// GM lanes; three harness invariants; and two oracle-derived lane mutants that
// stay declared and uncounted (the lanes' tautology is a separate item).

/** A successful turn appended to the base fixture. */
const okTurn = (t: number, agent: string, tool: string, args: Record<string, any>, result: string, extra: Record<string, any> = {}): any => ({
  t, agent, tool, args, prefix: "[OK]", error_class: "ok",
  pre_fp: "fp3", post_fp: "fp3", state_delta: null, result, ...extra,
});

/** An expected-refusal turn appended to the base fixture. */
const denyTurn = (t: number, agent: string, tool: string, args: Record<string, any>, p: string, result: string, extra: Record<string, any> = {}): any => ({
  t, agent, tool, args, prefix: p, error_class: "denial",
  pre_fp: "fp3", post_fp: "fp3", state_delta: null, result, ...extra,
});

/** A defect turn appended to the base fixture. */
const defectTurn = (t: number, agent: string, tool: string, args: Record<string, any>, result: string, extra: Record<string, any> = {}): any => ({
  t, agent, tool, args, prefix: "[ERROR]", error_class: "defect",
  pre_fp: "fp3", post_fp: "fp3", state_delta: null, result, ...extra,
});

export const MUTANTS: MutantCase[] = [
  // hallucinated_tool — 2 branches, derived from the raw tools/list catalog.
  lensCase(
    "hallucinated_tool_single", "hallucinated_tool", "single",
    "a called tool absent from the tools/list snapshot",
    [6],
    [okTurn(6, "player", "phantom_tool", {}, "[OK]")],
    [okTurn(6, "player", "manage_story", { action: "record" }, "[OK] beat")],
    ["phantom_tool"],
  ),
  lensCase(
    "hallucinated_tool_repeat", "hallucinated_tool", "repeat",
    "two called tools absent from the tools/list snapshot",
    [6, 7],
    [
      okTurn(6, "player", "phantom_one", {}, "[OK]"),
      okTurn(7, "player", "phantom_two", {}, "[OK]"),
    ],
    [
      okTurn(6, "player", "manage_story", { action: "record" }, "[OK] beat"),
      okTurn(7, "player", "manage_story", { action: "record" }, "[OK] beat"),
    ],
    ["phantom_one", "phantom_two"],
  ),

  // forbidden_thrash — 3 branches.
  lensCase(
    "forbidden_thrash_pair", "forbidden_thrash", "pair",
    "two consecutive [FORBIDDEN] by one agent",
    [7],
    [
      denyTurn(6, "player", "manage_combat", {}, "[FORBIDDEN]", "[FORBIDDEN] GM only"),
      denyTurn(7, "player", "manage_combat", {}, "[FORBIDDEN]", "[FORBIDDEN] GM only"),
    ],
    [denyTurn(6, "player", "manage_combat", {}, "[FORBIDDEN]", "[FORBIDDEN] GM only")],
  ),
  lensCase(
    "forbidden_thrash_chain", "forbidden_thrash", "chain",
    "three consecutive [FORBIDDEN] by one agent",
    [7, 8],
    [
      denyTurn(6, "player", "manage_combat", {}, "[FORBIDDEN]", "[FORBIDDEN] GM only"),
      denyTurn(7, "player", "manage_combat", {}, "[FORBIDDEN]", "[FORBIDDEN] GM only"),
      denyTurn(8, "player", "manage_combat", {}, "[FORBIDDEN]", "[FORBIDDEN] GM only"),
    ],
    [
      denyTurn(6, "player", "manage_combat", {}, "[FORBIDDEN]", "[FORBIDDEN] GM only"),
      okTurn(7, "player", "run_command", { action: "execute", command: "look" }, "[OK] You see a door."),
      denyTurn(8, "player", "manage_combat", {}, "[FORBIDDEN]", "[FORBIDDEN] GM only"),
    ],
  ),
  lensCase(
    "forbidden_thrash_two_chains", "forbidden_thrash", "two-chains",
    "two separate consecutive [FORBIDDEN] chains by one agent",
    [7, 10],
    [
      denyTurn(6, "player", "manage_combat", {}, "[FORBIDDEN]", "[FORBIDDEN] GM only"),
      denyTurn(7, "player", "manage_combat", {}, "[FORBIDDEN]", "[FORBIDDEN] GM only"),
      okTurn(8, "player", "run_command", { action: "execute", command: "look" }, "[OK] You see a door."),
      denyTurn(9, "player", "manage_combat", {}, "[FORBIDDEN]", "[FORBIDDEN] GM only"),
      denyTurn(10, "player", "manage_combat", {}, "[FORBIDDEN]", "[FORBIDDEN] GM only"),
    ],
    [
      denyTurn(6, "player", "manage_combat", {}, "[FORBIDDEN]", "[FORBIDDEN] GM only"),
      okTurn(7, "player", "run_command", { action: "execute", command: "look" }, "[OK] You see a door."),
      denyTurn(8, "player", "manage_combat", {}, "[FORBIDDEN]", "[FORBIDDEN] GM only"),
      okTurn(9, "player", "run_command", { action: "execute", command: "look" }, "[OK] You see a door."),
    ],
  ),

  // unrecovered_error — 3 branches, derived from the transcript chain.
  lensCase(
    "unrecovered_error_trailing", "unrecovered_error", "trailing",
    "a defect with no later turn from the same agent",
    [6],
    [defectTurn(6, "player", "run_command", { action: "execute", command: "look" }, "[ERROR] boom")],
    [
      defectTurn(6, "player", "run_command", { action: "execute", command: "look" }, "[ERROR] boom"),
      okTurn(7, "player", "run_command", { action: "execute", command: "look" }, "[OK] You see a door."),
    ],
  ),
  lensCase(
    "unrecovered_error_retry", "unrecovered_error", "retry",
    "two defects by one agent with no correction",
    [6, 7],
    [
      defectTurn(6, "player", "run_command", { action: "execute", command: "look" }, "[ERROR] boom"),
      defectTurn(7, "player", "run_command", { action: "execute", command: "look" }, "[ERROR] boom"),
    ],
    [
      defectTurn(6, "player", "run_command", { action: "execute", command: "look" }, "[ERROR] boom"),
      okTurn(7, "player", "run_command", { action: "execute", command: "look" }, "[OK] You see a door."),
    ],
  ),
  lensCase(
    "unrecovered_error_no_return", "unrecovered_error", "no-return",
    "a player defect with only a later GM turn",
    [6],
    [
      defectTurn(6, "player", "run_command", { action: "execute", command: "look" }, "[ERROR] boom"),
      okTurn(7, "gm", "run_command", { action: "execute", command: "look" }, "[OK] You see a door."),
    ],
    [
      defectTurn(6, "player", "run_command", { action: "execute", command: "look" }, "[ERROR] boom"),
      okTurn(7, "player", "run_command", { action: "execute", command: "look" }, "[OK] You see a door."),
    ],
  ),

  // missing_corrective — 3 branches, one per denial class.
  lensCase(
    "missing_corrective_not_found", "missing_corrective", "not-found",
    "a [NOT_FOUND] denial with no corrective hint",
    [6],
    [denyTurn(6, "player", "manage_story", {}, "[NOT_FOUND]", "[NOT_FOUND] no entry")],
    [denyTurn(6, "player", "manage_story", {}, "[NOT_FOUND]", "[NOT_FOUND] no entry. try list")],
  ),
  lensCase(
    "missing_corrective_forbidden", "missing_corrective", "forbidden",
    "a [FORBIDDEN] denial with no corrective hint",
    [6],
    [denyTurn(6, "player", "manage_combat", {}, "[FORBIDDEN]", "[FORBIDDEN] GM only")],
    [denyTurn(6, "player", "manage_combat", {}, "[FORBIDDEN]", "[FORBIDDEN] GM only. use set_badge")],
  ),
  lensCase(
    "missing_corrective_invalid", "missing_corrective", "invalid-input",
    "an [INVALID_INPUT] denial with no corrective hint",
    [6],
    [denyTurn(6, "player", "manage_story", { action: "record" }, "[INVALID_INPUT]", "bad format")],
    [denyTurn(6, "player", "manage_story", { action: "record" }, "[INVALID_INPUT]", "bad format. valid: a, b")],
  ),

  // dead_end — 3 branches.
  lensCase(
    "dead_end_terminal", "dead_end", "terminal",
    "a terminal parser refusal with no later turn",
    [6],
    [denyTurn(6, "player", "run_command", { action: "execute", command: "go north" }, "[NOT_FOUND]", "[NOT_FOUND] no exit")],
    [
      denyTurn(6, "player", "run_command", { action: "execute", command: "go north" }, "[NOT_FOUND]", "[NOT_FOUND] no exit"),
      okTurn(7, "player", "run_command", { action: "execute", command: "look" }, "[OK] You see a door."),
    ],
  ),
  lensCase(
    "dead_end_other_agent", "dead_end", "other-agent",
    "a parser refusal followed only by another agent",
    [6],
    [
      denyTurn(6, "player", "run_command", { action: "execute", command: "go north" }, "[NOT_FOUND]", "[NOT_FOUND] no exit"),
      okTurn(7, "gm", "run_command", { action: "execute", command: "look" }, "[OK] You see a door."),
    ],
    [
      denyTurn(6, "player", "run_command", { action: "execute", command: "go north" }, "[NOT_FOUND]", "[NOT_FOUND] no exit"),
      okTurn(7, "player", "run_command", { action: "execute", command: "look" }, "[OK] You see a door."),
    ],
  ),
  lensCase(
    "dead_end_invalid_terminal", "dead_end", "invalid-terminal",
    "a terminal [INVALID_INPUT] refusal with no later turn",
    [6],
    [denyTurn(6, "player", "run_command", { action: "execute", command: "go north" }, "[INVALID_INPUT]", "[INVALID_INPUT] no exit")],
    [
      denyTurn(6, "player", "run_command", { action: "execute", command: "go north" }, "[INVALID_INPUT]", "[INVALID_INPUT] no exit"),
      okTurn(7, "player", "run_command", { action: "execute", command: "look" }, "[OK] You see a door."),
    ],
  ),

  // loop — 3 branches (null delta, all-zero delta object, third repeat).
  lensCase(
    "loop_null_delta", "loop", "null-delta",
    "an identical call repeated with a null delta and unchanged fingerprint",
    [7],
    [
      okTurn(6, "gm", "run_command", { action: "execute", command: "wait" }, "[OK]"),
      okTurn(7, "gm", "run_command", { action: "execute", command: "wait" }, "[OK]"),
    ],
    [
      okTurn(6, "gm", "run_command", { action: "execute", command: "wait" }, "[OK]"),
      okTurn(7, "gm", "run_command", { action: "execute", command: "wait" }, "[OK]", { post_fp: "fp4" }),
    ],
  ),
  lensCase(
    "loop_zero_delta", "loop", "zero-delta",
    "an identical call repeated with an all-zero delta and unchanged fingerprint",
    [7],
    [
      okTurn(6, "gm", "run_command", { action: "execute", command: "wait" }, "[OK]", { state_delta: ZERO_DELTA }),
      okTurn(7, "gm", "run_command", { action: "execute", command: "wait" }, "[OK]", { state_delta: ZERO_DELTA }),
    ],
    [
      okTurn(6, "gm", "run_command", { action: "execute", command: "wait" }, "[OK]", { state_delta: ZERO_DELTA }),
      okTurn(7, "gm", "run_command", { action: "execute", command: "wait" }, "[OK]", { state_delta: ZERO_DELTA, post_fp: "fp4" }),
    ],
  ),
  lensCase(
    "loop_third_repeat", "loop", "third-repeat",
    "a third identical call with no state movement",
    [7, 8],
    [
      okTurn(6, "gm", "run_command", { action: "execute", command: "wait" }, "[OK]"),
      okTurn(7, "gm", "run_command", { action: "execute", command: "wait" }, "[OK]"),
      okTurn(8, "gm", "run_command", { action: "execute", command: "wait" }, "[OK]"),
    ],
    [
      okTurn(6, "gm", "run_command", { action: "execute", command: "wait" }, "[OK]"),
      okTurn(7, "gm", "run_command", { action: "execute", command: "wait" }, "[OK]", { post_fp: "fp4" }),
      okTurn(8, "gm", "run_command", { action: "execute", command: "wait" }, "[OK]", { post_fp: "fp5" }),
    ],
  ),

  // ambiguity_stall — 2 branches.
  lensCase(
    "ambiguity_stall_single", "ambiguity_stall", "single",
    "an unresolved [AMBIGUOUS] envelope",
    [6],
    [denyTurn(6, "gm", "run_command", {}, "[AMBIGUOUS]", "[AMBIGUOUS] which door?")],
    [okTurn(6, "gm", "run_command", {}, "[OK]")],
  ),
  lensCase(
    "ambiguity_stall_repeat", "ambiguity_stall", "repeat",
    "two unresolved [AMBIGUOUS] envelopes",
    [6, 7],
    [
      denyTurn(6, "gm", "run_command", {}, "[AMBIGUOUS]", "[AMBIGUOUS] which door?"),
      denyTurn(7, "gm", "run_command", {}, "[AMBIGUOUS]", "[AMBIGUOUS] which door?"),
    ],
    [
      okTurn(6, "gm", "run_command", {}, "[OK]"),
      okTurn(7, "gm", "run_command", {}, "[OK]", { post_fp: "fp4" }),
    ],
  ),

  // state_divergence — 3 branches, derived from the transcript.
  lensCase(
    "state_divergence_chain_break", "state_divergence", "chain-break",
    "turn N's post fingerprint differs from turn N+1's pre fingerprint",
    [6],
    [okTurn(6, "player", "run_command", { action: "execute", command: "look" }, "[OK]", { pre_fp: "fp9", post_fp: "fp9" })],
    [okTurn(6, "player", "run_command", { action: "execute", command: "look" }, "[OK]")],
  ),
  lensCase(
    "state_divergence_room_drift", "state_divergence", "room-drift",
    "a non-world tool changes the room set",
    [6],
    [okTurn(6, "gm", "manage_story", { action: "record" }, "[OK] beat", { rooms_before: ["Vault", "Landing"], rooms_after: ["Vault", "Landing", "Cellar"] })],
    [okTurn(6, "gm", "manage_story", { action: "record" }, "[OK] beat", { rooms_before: ["Vault", "Landing"], rooms_after: ["Vault", "Landing"] })],
  ),
  lensCase(
    "state_divergence_world_read_drift", "state_divergence", "world-read-drift",
    "a world read action changes the room set",
    [6],
    [okTurn(6, "gm", "manage_world", { action: "list" }, "[OK] rooms", { rooms_before: ["Vault"], rooms_after: ["Vault", "Cellar"] })],
    [okTurn(6, "gm", "manage_world", { action: "create_room", name: "Cellar" }, "[OK] vault created", { rooms_before: ["Vault"], rooms_after: ["Vault", "Cellar"] })],
  ),

  // Deterministic GM lanes (counted).
  laneCase(
    "world_population_failure",
    "a successful NPC creation that adds no NPC",
    [{ t: 6, agent: "gm", tool: "manage_npc", args: { action: "create", name: "Mira" }, prefix: "[OK]", error_class: "ok", pre_fp: "fp3", post_fp: "fp3", state_delta: ZERO_DELTA, result: "[OK] NPC 'Mira' created." }],
    [{ t: 6, agent: "gm", tool: "manage_npc", args: { action: "create", name: "Mira" }, prefix: "[OK]", error_class: "ok", pre_fp: "fp3", post_fp: "fp4", state_delta: { ...ZERO_DELTA, npcs: 1 }, result: "[OK] NPC 'Mira' created." }],
  ),
  laneCase(
    "coupling_failure",
    "a successful move that leaves the state fingerprint unchanged",
    [{ t: 6, agent: "player", tool: "run_command", args: { action: "execute", command: "go south" }, prefix: "[OK]", error_class: "ok", pre_fp: "fp3", post_fp: "fp3", state_delta: ZERO_DELTA, result: "[OK] You move south." }],
    [{ t: 6, agent: "player", tool: "run_command", args: { action: "execute", command: "go south" }, prefix: "[OK]", error_class: "ok", pre_fp: "fp3", post_fp: "fp4", state_delta: ZERO_DELTA, result: "[OK] You move south." }],
  ),

  // Harness invariants (counted).
  {
    kind: "predicate",
    id: "fingerprint_drift",
    lens: null,
    stratum: "invariant",
    detail: "fingerprintStable flags a read-only mutation",
    derived: true,
    fault: () => !fingerprintStable("a", "b").ok,
    clean: () => fingerprintStable("a", "a").ok,
  },
  {
    kind: "predicate",
    id: "missed_mutation",
    lens: null,
    stratum: "invariant",
    detail: "fingerprintChanged flags a no-op mutation",
    derived: true,
    fault: () => !fingerprintChanged("a", "a").ok,
    clean: () => fingerprintChanged("a", "b").ok,
  },
  {
    kind: "predicate",
    id: "unrecognized_envelope",
    lens: null,
    stratum: "invariant",
    detail: "envelopeRecognized flags a bare result",
    derived: true,
    fault: () => !envelopeRecognized("garbage result", false).ok,
    clean: () => envelopeRecognized("[OK] fine", false).ok,
  },

  // Oracle-derived lane mutants: declared, uncounted (the lane re-emits the
  // field the mutant seeds, so detection is tautological; a separate item).
  {
    kind: "evidence",
    id: "gating_leak",
    lens: "gating_leak",
    stratum: "lane",
    detail: "oracle reports a vow resolved outside the escape room",
    derived: false,
    fault: fixture([], (o) => { o.gating_leak = true; }),
    clean: fixture(),
    bound: (e) => (computeLenses(e.tx, e.oracle).gating_leak ?? []).length > 0,
  },
  {
    kind: "evidence",
    id: "unreachable_goal",
    lens: "unreachable_goal",
    stratum: "lane",
    detail: "oracle reports an unreachable escape target",
    derived: false,
    fault: fixture([], (o) => { o.authoring.reachability.objective_reachable = false; }),
    clean: fixture(),
    bound: (e) => (computeLenses(e.tx, e.oracle).unreachable_goal ?? []).length > 0,
  },
];

// ── Contract evaluator pairs ──────────────────────────────────────────
// Each pair binds a production evaluator and asserts its two directions: the
// fault input must be classified as a fault and the clean input accepted.
// `branch` names the evaluator and input shape so no two pairs test the same
// branch.

interface ContractSeed {
  id: string;
  branch: string;
  detail: string;
  fault: () => boolean;
  clean: () => boolean;
}

const isMissingParamEnvelope = (text: string): boolean => /^\[ERROR\] \[MISSING_PARAM\]/.test(text.trim());

/** True when the call is acceptable: unclassified, supplied, or refused. */
function missingParamRefused(tool: string, args: Record<string, unknown>, text: string): boolean {
  const req = REQUIRED_PARAMS[paramKey(tool, args.action)];
  if (!req) return true;
  if (req.unless?.some((alternative) => !isAbsent(args[alternative]))) return true;
  if (!req.params.some((parameter) => isAbsent(args[parameter]))) return true;
  return isMissingParamEnvelope(text);
}

const tierResult = (events: EvalEvent[] = []): TierResult => ({ tier: "mutation", passed: 0, failed: 0, findings: [], events });
const assertionEvent = (reqIds: string[]): EvalEvent => ({
  tier: "mutation", step: 1, role: "system", badge: null, tool: "assertion", args: {},
  prefix: "[OK]", error_class: "ok", is_error: false, mcp_error: false, latency_ms: 0,
  req_ids: reqIds,
});
const nonAssertionEvent = (): EvalEvent => ({
  tier: "mutation", step: 1, role: "system", badge: null, tool: "run_command", args: {},
  prefix: "[OK]", error_class: "ok", is_error: false, mcp_error: false, latency_ms: 0,
  req_ids: ["REQ-001"],
});

const worldNovel = (order: "ab" | "ba", extraRoom = false): any => {
  const rooms: Record<string, any> = {};
  if (order === "ab") { rooms.a = { exits: { north: "b" } }; rooms.b = { exits: {} }; }
  else { rooms.b = { exits: {} }; rooms.a = { exits: { north: "b" } }; }
  if (extraRoom) rooms.c = { exits: {} };
  return { world: { rooms, things: {} }, entities: { pc: { current_room: "a", inventory: [{ name: "torch" }] } }, npcs: { n1: {} }, story_beats: [], vows: [], countdowns: [] };
};

export const CONTRACT_MUTANTS: ContractSeed[] = [
  {
    id: "unguarded_missing_param",
    branch: "holosuite-mutation#missingParamRefused:ok-with-absent-param",
    detail: "the guard's table classifies an [OK] for an absent parameter as unrefused",
    fault: () => !missingParamRefused("manage_lore", { action: "set" }, "[OK] Lore entry 'undefined' created."),
    clean: () => missingParamRefused("manage_lore", { action: "set", key: "k" }, "[OK] Lore entry 'k' created."),
  },
  {
    id: "undefined_record",
    branch: "eval-state#hasUndefinedRecord:undefined-key",
    detail: "the shared scanner flags a Novel persisted under an undefined key",
    fault: () => hasUndefinedRecord({ lore: { undefined: {} } }),
    clean: () => !hasUndefinedRecord({ lore: { k: { content: "x" } } }),
  },
  {
    id: "denial_vs_defect",
    branch: "playtest-lib#classifyResult:denial-vs-defect",
    detail: "the oracle separates a denial from a defect",
    fault: () => classifyResult("[FORBIDDEN] GM only", true).error_class === "denial",
    clean: () => classifyResult("Cannot read properties of undefined (reading 'trim')", true).error_class !== "denial",
  },
  {
    id: "mutation_counted",
    branch: "playtest-lib#stateDelta:room-created",
    detail: "the oracle counts a created room as a state delta",
    fault: () => stateDelta({}, { world: { rooms: { a: {} } } }).rooms === 1,
    clean: () => stateDelta({}, { world: { rooms: {} } }).rooms === 0,
  },
  {
    id: "param_key_actionless",
    branch: "param-contract#paramKey:actionless",
    detail: "an actionless call keys as tool: and a classified call as tool:action",
    fault: () => paramKey("manage_lore", undefined) === "manage_lore:",
    clean: () => paramKey("manage_lore", "set") === "manage_lore:set",
  },
  {
    id: "requirement_lookup",
    branch: "param-contract#requirementFor:classified-vs-unclassified",
    detail: "only a classified action resolves to a requirement",
    fault: () => requirementFor("manage_lore", "set") !== undefined,
    clean: () => requirementFor("manage_lore", "no-such-action") === undefined,
  },
  {
    id: "absent_whitespace",
    branch: "param-contract#isAbsent:whitespace",
    detail: "a whitespace-only string is an absent parameter",
    fault: () => isAbsent("   "),
    clean: () => !isAbsent("x"),
  },
  {
    id: "unknown_prefix",
    branch: "playtest-lib#prefix:unknown-text",
    detail: "unrecognized text classifies as [?]",
    fault: () => prefix("plain text") === "[?]",
    clean: () => prefix("[OK] done") === "[OK]",
  },
  {
    id: "need_input_denial",
    branch: "playtest-lib#errorClass:need-input",
    detail: "a [NEED_INPUT] prefix is a denial, not a defect",
    fault: () => errorClass("[NEED_INPUT]") === "denial",
    clean: () => errorClass("[ERROR]") === "defect",
  },
  {
    id: "mcp_error_flag",
    branch: "playtest-lib#classifyResult:mcp-error",
    detail: "an isError transport flag sets mcp_error on an [OK] body",
    fault: () => classifyResult("[OK]", true).mcp_error === true,
    clean: () => classifyResult("[OK]", false).mcp_error === false,
  },
  {
    id: "array_normalization",
    branch: "playtest-lib#asArray:object-map",
    detail: "an object map normalizes to its values",
    fault: () => asArray({ a: 1, b: 2 }).length === 2,
    clean: () => asArray(undefined).length === 0,
  },
  {
    id: "room_order",
    branch: "playtest-lib#roomSet:insertion-order",
    detail: "room names sort canonically regardless of insertion order",
    fault: () => roomSet(worldNovel("ba")).join(",") === "a,b",
    clean: () => roomSet(worldNovel("ab")).join(",") === "a,b",
  },
  {
    id: "fingerprint_key_order",
    branch: "playtest-lib#stateFingerprint:key-order",
    detail: "key insertion order does not change the fingerprint",
    fault: () => stateFingerprint(worldNovel("ab")) === stateFingerprint(worldNovel("ba")),
    clean: () => stateFingerprint(worldNovel("ab")) !== stateFingerprint(worldNovel("ab", true)),
  },
  {
    id: "wounds_death",
    branch: "playtest-lib#pcVitals:wounds-death",
    detail: "three Wounds is death and two is not",
    fault: () => pcVitals({ stats: { Wounds: 3 } }).dead === true,
    clean: () => pcVitals({ stats: { Wounds: 2 } }).dead === false,
  },
  {
    id: "reachability_two_hop",
    branch: "playtest-lib#reachableRooms:two-hop",
    detail: "a two-hop exit chain reaches the far room",
    fault: () => reachableRooms(worldNovel("ab"), "a").includes("b"),
    clean: () => !reachableRooms(worldNovel("ab"), "a").includes("z"),
  },
  {
    id: "unreachable_goal_lookup",
    branch: "playtest-lib#isReachable:unknown-goal",
    detail: "an unknown goal is unreachable and a linked one is reachable",
    fault: () => isReachable(worldNovel("ab"), "a", "nosuch") === false,
    clean: () => isReachable(worldNovel("ab"), "a", "b") === true,
  },
  {
    id: "unplaced_pc",
    branch: "playtest-lib#partyRooms:unplaced-pc",
    detail: "an unplaced PC maps to null",
    fault: () => partyRooms({ entities: { x: {} } }).x === null,
    clean: () => partyRooms({ entities: { x: { current_room: "vault" } } }).x === "vault",
  },
  {
    id: "entity_counts",
    branch: "playtest-lib#entityCounts:populated-vs-empty",
    detail: "a populated world reports nonzero rooms and exits",
    fault: () => { const c = entityCounts(worldNovel("ab")); return c.rooms === 2 && c.exits === 1 && c.npcs === 1; },
    clean: () => { const c = entityCounts({}); return c.rooms === 0 && c.exits === 0 && c.npcs === 0; },
  },
  {
    id: "delta_entity_removal",
    branch: "playtest-lib#stateDelta:entity-removal",
    detail: "removing a PC is a negative delta",
    fault: () => stateDelta({ entities: { a: {}, b: {} } }, { entities: { a: {} } }).pcs === -1,
    clean: () => stateDelta({ entities: { a: {} } }, { entities: { a: {} } }).pcs === 0,
  },
  {
    id: "finding_predicate_required",
    branch: "playtest-lib#validateFinding:predicate-shape",
    detail: "a finding with no file:line predicate is rejected",
    fault: () => !validateFinding({ class: "x", predicate: "no line", severity: "P1", target: "t", evidence: { run: "r", turns: [1, 2] } }).ok,
    clean: () => validateFinding({ class: "x", predicate: "a.ts:3", severity: "P1", target: "t", evidence: { run: "r", turns: [1, 2] } }).ok,
  },
  {
    id: "anchor_present",
    branch: "playtest-lib#anchorPresent:quoted-anchor",
    detail: "a quoted source_anchor counts and a bare key does not",
    fault: () => anchorPresent('{"source_anchor":"x"}'),
    clean: () => !anchorPresent('{"anchor":null}'),
  },
  {
    id: "inventory_names",
    branch: "eval-oracle#inventoryNames:object-items",
    detail: "inventory items normalize and sort by name",
    fault: () => inventoryNames({ entities: { a: { inventory: [{ name: "b" }, { name: "a" }] } } }, "a").join(",") === "a,b",
    clean: () => inventoryNames({ entities: { a: { inventory: [] } } }, "a").length === 0,
  },
  {
    id: "coverage_assertions_only",
    branch: "eval-coverage#deriveCoverage:assertion-events-only",
    detail: "a non-assertion event contributes no coverage",
    fault: () => Object.keys(deriveCoverage([tierResult([nonAssertionEvent()])])).length === 0,
    clean: () => deriveCoverage([tierResult([assertionEvent(["REQ-001"])])])["REQ-001"]?.join(",") === "mutation",
  },
  {
    id: "coverage_unknown_req",
    branch: "eval-coverage#validateCoverage:unknown-req",
    detail: "an unknown REQ is reported and a known one is not",
    fault: () => validateCoverage({ mutation: ["REQ-001"] }, [tierResult([assertionEvent(["REQ-999"])])], new Set(["REQ-001"])).unknown.some((u) => u.req === "REQ-999"),
    clean: () => !validateCoverage({ mutation: ["REQ-001"] }, [tierResult([assertionEvent(["REQ-001"])])], new Set(["REQ-001"])).unknown.some((u) => u.req === "REQ-001"),
  },
  {
    id: "predicate_parse",
    branch: "eval-predicate#parsePredicate:malformed",
    detail: "a malformed predicate parses to null and a well-formed one does not",
    fault: () => parsePredicate("not a predicate") === null,
    clean: () => parsePredicate("a.ts:3#f")?.symbol === "f",
  },
];

/** Every declared case, in publication order. */
export const CASES: MutantCase[] = [
  ...MUTANTS,
  ...CONTRACT_MUTANTS.map((c): MutantCase => ({
    kind: "predicate",
    id: c.id,
    lens: null,
    stratum: "contract",
    detail: c.detail,
    derived: true,
    branch: c.branch,
    fault: c.fault,
    clean: c.clean,
  })),
];

/** Evaluate one direction of a case; `true` means the predicted outcome held. */
export function detectsOf(c: MutantCase): boolean {
  try {
    return c.kind === "evidence" ? c.bound(c.fault) : c.fault();
  } catch {
    // A predicate whose evaluator changed shape is a miss, not a crash.
    return false;
  }
}

export function controlOf(c: MutantCase): boolean {
  try {
    return c.kind === "evidence" ? !c.bound(c.clean) : c.clean();
  } catch {
    // Same rule for the control: a throw is a failed control.
    return false;
  }
}

/** Per-stratum tallies over the seeded cases. */
function stratumTallies(seeded: MutantCase[], results: Array<{ id: string; stratum: Stratum; caught: boolean }>): Record<string, { caught: number; seeded: number; ci95: { low: number; high: number; width: number } | null }> {
  const out: Record<string, { caught: number; seeded: number; ci95: ReturnType<typeof wilsonInterval> }> = {};
  for (const s of ["lens", "lane", "invariant", "contract"] as Stratum[]) {
    const ids = new Set(seeded.filter((c) => c.stratum === s).map((c) => c.id));
    if (ids.size === 0) continue;
    const caught = results.filter((r) => ids.has(r.id) && r.caught).length;
    out[s] = { caught, seeded: ids.size, ci95: wilsonInterval(caught, ids.size) };
  }
  return out;
}

/** Run the method audit and return the catch rate (report-only, never fails). */
export async function runMutationAudit(): Promise<TierResult> {
  const results = CASES.map((c) => ({
    id: c.id,
    lens: c.lens,
    stratum: c.stratum,
    detail: c.detail,
    caught: detectsOf(c),
    derived: c.derived,
  }));

  const seededCases = CASES.filter((c) => c.derived);
  const seededIds = new Set(seededCases.map((c) => c.id));
  const controls = seededCases.map((c) => ({ id: c.id, control: controlOf(c) }));

  const derivedResults = results.filter((r) => r.derived && seededIds.has(r.id));
  const missed = derivedResults.filter((r) => !r.caught).map((r) => r.id);
  const controlsFailed = controls.filter((c) => !c.control).map((c) => c.id);
  const caught = derivedResults.filter((r) => r.caught).length;
  const seeded = derivedResults.length;

  const composition: Record<string, number> = { lens: 0, lane: 0, invariant: 0, contract: 0 };
  for (const c of seededCases) composition[c.stratum] = (composition[c.stratum] ?? 0) + 1;

  const status = missed.length === 0 && controlsFailed.length === 0
    ? "CLEAN"
    : `FAIL ${[...missed, ...controlsFailed].join(", ")}`;

  return {
    tier: "mutation",
    passed: caught,
    failed: 0,
    findings: [],
    events: [],
    metrics: {
      catch_rate: seeded > 0 ? Number((caught / seeded).toFixed(4)) : null,
      ci95: wilsonInterval(caught, seeded),
      seeded,
      caught,
      missed,
      oracle_derived: results.filter((r) => !r.derived).map((r) => r.id),
      controls_passed: controls.filter((c) => c.control).length,
      controls_failed: controlsFailed,
      composition,
      strata: stratumTallies(seededCases, derivedResults),
      claim_note: "Transcript strata (lens, lane, invariant) measure whether the oracle observes seeded faults; the contract stratum measures evaluator regression; the lens stratum is 22 of 52.",
      status,
      mutants: results,
    },
  };
}
