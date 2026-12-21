// playtest-lib.ts — pure, testable helpers for the playtest harness.
//
// Extracted from playtest.ts so scripts/test-playtest.ts can assert metric
// behavior without spawning a server. Exit codes: n/a (library).
//
// REQ citations: none — informational harness support. The lens classifier
// implements the nine-lens report the Holosuite evaluation method defines (§8).
import { createHash } from "node:crypto";
import type { EvalEvent } from "./eval-schema.js";

/** Prefixes that indicate a genuine defect (vs. an expected refusal). */
export const DEFECT_PREFIXES = new Set(["[ERROR]", "[RULE_VIOLATION]", "[STATE_CONFLICT]"]);
/** Prefixes that indicate an expected refusal/handoff, not a defect. */
export const DENIAL_PREFIXES = new Set(["[FORBIDDEN]", "[INVALID_INPUT]", "[NEED_INPUT]", "[NOT_FOUND]"]);
/** Prefixes that indicate success (or a non-terminal warning). */
export const OK_PREFIXES = new Set(["[OK]", "[WARNING]", "[PARTIAL]"]);
/** Terminal dispositions accepted by spec/audit/review-register.md. */
export const REGISTER_DISPOSITIONS = new Set(["Resolved", "Scheduled-roadmap", "Closed-P3", "Deferred-by-user"]);
/** Tools whose calls may legitimately change the room set. */
export const WORLD_TOOLS = new Set(["manage_world", "manage_adventure", "run_command"]);
/** `manage_world` actions that read the room set; a read that changes it is drift. */
export const WORLD_READ_ACTIONS = new Set(["list", "get"]);

/**
 * Extract the envelope prefix token from a tool result. When the server emits a
 * compound envelope (`[ERROR] [NOT_FOUND] ...`), the most specific trailing code
 * is returned, so classification keys on the code (`[NOT_FOUND]`,
 * `[STATE_CONFLICT]`), not the generic outer `[ERROR]`.
 */
const KNOWN_PREFIXES = new Set([...DEFECT_PREFIXES, ...DENIAL_PREFIXES, ...OK_PREFIXES]);

export function prefix(text: string): string {
  const firstLine = text.split("\n").find((l) => l.trim().length > 0) ?? "";
  const leading = firstLine.match(/^\s*((?:\[[A-Z_]+\]\s*)+)/);
  if (leading) {
    const tokens = leading[1].match(/\[[A-Z_]+\]/g) ?? [];
    const known = tokens.filter((t) => KNOWN_PREFIXES.has(t));
    // A compound envelope keys on its most specific known code; an unknown
    // token is returned as-is so errorClass can flag it (CR-33).
    if (known.length) return known[known.length - 1]!;
    if (tokens.length) return tokens[tokens.length - 1]!;
  }
  const any = text.match(/\[[A-Z_]+\]/g) ?? [];
  const known = any.find((t) => KNOWN_PREFIXES.has(t));
  if (known) return known;
  if (any.length) return any[0]!;
  return text.startsWith("[") ? text.slice(0, 24) : "[?]";
}

/** Classify a result prefix as a defect, an expected denial, or ok. */
export function errorClass(p: string): "defect" | "denial" | "ok" {
  if (DEFECT_PREFIXES.has(p)) return "defect";
  if (DENIAL_PREFIXES.has(p)) return "denial";
  if (OK_PREFIXES.has(p) || p === "[?]") return "ok";
  // Any other bracketed uppercase token is not a recognized envelope: treat it
  // as a defect rather than a silent success (CR-33).
  if (/^\[[A-Z_]+\]$/.test(p)) return "defect";
  return "ok";
}

/**
 * Classify a tool result. The MCP SDK returns argument-schema violations as a
 * tool result with `isError: true` and an `MCP error -32602: Input validation
 * error …` message (no `[ERROR] [CODE]` envelope); classify that as an
 * expected denial so it is not miscounted as a success.
 */
export function classifyResult(text: string, isError?: boolean): { prefix: string; error_class: "defect" | "denial" | "ok"; mcp_error: boolean } {
  if (isError) {
    const validation = /Input validation error|Invalid arguments|Invalid option|Invalid enum/i.test(text);
    if (validation) return { prefix: "[INVALID_INPUT]", error_class: "denial", mcp_error: true };
    // A refusal envelope still counts as a denial when the SDK marks the
    // result as an error — badge gating returns `[FORBIDDEN]` with
    // `isError: true`, which is an expected refusal, not a defect.
    const p = prefix(text);
    if (DENIAL_PREFIXES.has(p)) return { prefix: p, error_class: "denial", mcp_error: true };
    return { prefix: "[ERROR]", error_class: "defect", mcp_error: true };
  }
  const p = prefix(text);
  return { prefix: p, error_class: errorClass(p), mcp_error: false };
}

/** Coerce an array-or-keyed-object (or null/undefined) to an array. */
export function asArray<T>(x: T[] | Record<string, T> | undefined | null): T[] {
  if (Array.isArray(x)) return x;
  if (x && typeof x === "object") return Object.values(x);
  return [];
}

/** Sorted room names from a Novel's world model. */
export function roomSet(novel: any): string[] {
  return Object.keys(novel?.world?.rooms ?? {}).sort();
}

/**
 * Canonical, reload-stable fingerprint of the Novel's mechanical state
 * (world rooms, entity rooms + inventory, vows, story beats, countdowns).
 * Used to compare end-of-turn N with start-of-turn N+1.
 */
export function stateFingerprint(novel: any): string {
  const entities = Object.entries(novel?.entities ?? {})
    .map(([id, e]: [string, any]) => [id, e.current_room ?? null, (e.inventory ?? []).map((i: any) => i?.name ?? i).slice().sort()])
    .sort();
  const vows = asArray<any>(novel?.vows).map((v: any) => [v.name, v.state, Array.isArray(v.milestones) ? v.milestones.length : (typeof v.milestones === "number" ? v.milestones : 0)]);
  const beats = asArray<any>(novel?.story_beats).map((b: any) => b.beat);
  const countdowns = asArray<any>(novel?.countdowns).map((c: any) => [c.name, c.remaining ?? c.ticks ?? null]).sort();
  return createHash("sha1").update(JSON.stringify({ rooms: roomSet(novel), entities, vows, beats, countdowns })).digest("hex");
}

/**
 * Read a character's death signal, vitals, and conditions. Reads both raw
 * stat keys (`hit_points`, `reflex_defense`) and the human labels the sheet
 * renders (`"Hit Points"`, `"Reflex Defense"`). Reference packages persist only the
 * three defenses today, so absent fields are reported null and `stat_keys`
 * exposes what the sheet actually carries (a fidelity signal).
 */
export function pcVitals(e: any): {
  dead: boolean;
  hp: number | null;
  wounds: number | null;
  conditions: string[];
  force_points: number | null;
  damage_threshold: number | null;
  defenses: { reflex: number | null; fortitude: number | null; will: number | null };
  stat_keys: string[];
} {
  const cond = (e.conditions ?? []).map((c: any) => String(c).toLowerCase());
  const deadCond = cond.some((c: string) => /dead|deceased|killed|fatal|corpse/.test(c));
  const s = e.stats ?? {};
  const num = (...keys: string[]): number | null => {
    for (const k of keys) {
      const v = s[k];
      if (v !== undefined && v !== null && !Number.isNaN(Number(v))) return Number(v);
    }
    return null;
  };
  const hp = num("Health", "health", "HP", "hp", "Hit Points", "hit_points", "hitPoints");
  const wounds = num("Wounds", "wounds");
  // Mothership: 3 Wounds is death. Health/Wounds are absent on some sheets, so
  // condition strings remain the live signal.
  const dead = deadCond || (wounds !== null && wounds >= 3);
  return {
    dead, hp, wounds, conditions: cond,
    force_points: num("Force Points", "force_points", "forcePoints"),
    damage_threshold: num("Damage Threshold", "damage_threshold", "damageThreshold", "DT"),
    defenses: {
      reflex: num("Reflex Defense", "reflex_defense", "Reflex"),
      fortitude: num("Fortitude Defense", "fortitude_defense", "Fortitude"),
      will: num("Will Defense", "will_defense", "Will"),
    },
    stat_keys: Object.keys(s),
  };
}

/** A character is alive unless a death signal is present. */
export function pcAlive(e: any): boolean {
  return !pcVitals(e).dead;
}

/** Authoring phase runs until the completion target (central_vow) is set. */
export function runPhase(cfg: { from_scratch?: boolean; central_vow?: string | null }): "authoring" | "playtest" {
  return cfg.from_scratch && !cfg.central_vow ? "authoring" : "playtest";
}

/** Normalize a room name for comparison (case, leading article). */
function normRoom(s: any): string {
  return String(s ?? "").trim().toLowerCase().replace(/^(the|an?)\s+/, "");
}

/** Room keys/names as a lookup from normalized name -> room key. */
function roomKeyLookup(novel: any): { keys: string[]; rooms: Record<string, any>; find: (name: string) => string | undefined } {
  const rooms: Record<string, any> = novel?.world?.rooms ?? {};
  const keys = Object.keys(rooms);
  const find = (name: string): string | undefined =>
    keys.find((k) => normRoom(k) === normRoom(name) || normRoom(rooms[k]?.name) === normRoom(name));
  return { keys, rooms, find };
}

/** Rooms reachable from `start` over the world model's exits (BFS). */
export function reachableRooms(novel: any, start: string): string[] {
  const { rooms, find } = roomKeyLookup(novel);
  const startKey = find(start);
  if (!startKey) return [];
  const seen = new Set<string>([startKey]);
  const q: string[] = [startKey];
  while (q.length) {
    const k = q.shift()!;
    for (const target of Object.values(rooms[k]?.exits ?? {})) {
      const tk = find(String(target));
      if (tk && !seen.has(tk)) { seen.add(tk); q.push(tk); }
    }
  }
  return [...seen].map((k) => rooms[k]?.name ?? k).sort();
}

/** True when `goal` is reachable from `start` through the world model. */
export function isReachable(novel: any, start: string, goal: string): boolean {
  return reachableRooms(novel, start).some((n) => normRoom(n) === normRoom(goal));
}

/** Stable hash of an authored adventure (scaffold + structural index). */
export function authoredAdventureHash(novel: any): string {
  return createHash("sha1")
    .update(JSON.stringify({ g: novel?.generated_adventure ?? null, i: novel?.adventure_index ?? null }))
    .digest("hex");
}

/** Per-PC room map, for party-scope movement telemetry. */
export function partyRooms(novel: any): Record<string, string | null> {
  const out: Record<string, string | null> = {};
  for (const [id, e] of Object.entries(novel?.entities ?? {})) out[id] = (e as any)?.current_room ?? null;
  return out;
}

/** Structural counts of the Novel's world and cast. */
export function entityCounts(novel: any): { pcs: number; npcs: number; rooms: number; things: number; exits: number } {
  const rooms: Record<string, any> = novel?.world?.rooms ?? {};
  return {
    pcs: Object.keys(novel?.entities ?? {}).length,
    npcs: Object.keys(novel?.npcs ?? {}).length,
    rooms: Object.keys(rooms).length,
    things: Object.keys(novel?.world?.things ?? {}).length,
    exits: Object.values(rooms).reduce((a: number, r: any) => a + Object.keys(r?.exits ?? {}).length, 0),
  };
}

/** Compact before/after delta of the Novel's mechanical surfaces. */
export function stateDelta(before: any, after: any): {
  rooms: number; things: number; exits: number; pcs: number; npcs: number; beats: number; inventory_changed: boolean;
} {
  const c = (n: any) => entityCounts(n);
  const inv = (n: any) => Object.fromEntries(Object.entries(n?.entities ?? {}).map(
    ([id, e]: [string, any]) => [id, (e.inventory ?? []).map((i: any) => i?.name ?? i).sort().join("|")]));
  const b = c(before); const a = c(after);
  return {
    rooms: a.rooms - b.rooms, things: a.things - b.things, exits: a.exits - b.exits,
    pcs: a.pcs - b.pcs, npcs: a.npcs - b.npcs,
    beats: asArray(after?.story_beats).length - asArray(before?.story_beats).length,
    inventory_changed: JSON.stringify(inv(before)) !== JSON.stringify(inv(after)),
  };
}

/** A finding that cites a server predicate (`file:line`), not a gate message. */
export interface Finding {
  class: string;
  predicate: string;
  evidence: { run: string; turns: [number, number] };
  recurrence?: number;
  severity: "P0" | "P1" | "P2" | "P3";
  target: string;
  repro?: string[];
  suggestion?: string;
}

/** Validate a Finding record; rejects message-only findings (no file:line). */
export function validateFinding(f: any): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!f || typeof f !== "object") return { ok: false, errors: ["finding is not an object"] };
  for (const k of ["class", "predicate", "severity", "target"]) {
    if (typeof f[k] !== "string" || !f[k].trim()) errors.push(`missing string field '${k}'`);
  }
  if (typeof f.predicate === "string" && f.predicate.trim() && !/[^\s:]+:\d+/.test(f.predicate)) {
    errors.push("predicate must be a file:line citation");
  }
  if (f.severity !== undefined && !["P0", "P1", "P2", "P3"].includes(f.severity)) errors.push("severity must be P0-P3");
  const ev = f.evidence;
  if (!ev || typeof ev.run !== "string" || !Array.isArray(ev.turns) || ev.turns.length !== 2) {
    errors.push("evidence must be {run, turns:[a,b]}");
  }
  return { ok: errors.length === 0, errors };
}

/**
 * True when a lookup result carries a real (non-empty) source anchor. A bare
 * `"source_anchor": null` key must not count — the key name alone is not a
 * citation.
 */
export function anchorPresent(result: string): boolean {
  try {
    const stack: any[] = [JSON.parse(result)];
    // Cite-bearing keys only. A generic `anchor` key is a cross-reference
    // pointer, not a source citation, so it must not count.
    const keys = /^(source_anchor|sourceAnchor|source_file|sourceFile)$/i;
    while (stack.length) {
      const o = stack.pop();
      if (!o || typeof o !== "object") continue;
      for (const [k, v] of Object.entries(o)) {
        if (keys.test(k) && v != null && String(v).trim() !== "") return true;
        if (v && typeof v === "object") stack.push(v);
      }
    }
    return false;
  } catch {
    // Non-JSON result — accept a quoted, non-empty anchor value only.
    return /["']?(source_anchor|sourceAnchor|anchor)["']?\s*[:=]\s*["'][^"']+["']/i.test(result);
  }
}

// ── Holosuite unified schema + nine analytic lenses (§8) ──────────────
// The stochastic Understudies tier shares the eval schema with the
// deterministic tiers and sections its findings by the nine analytic lenses
// §8 defines, plus the separate GM/interaction lanes.

export const LENSES = [
  "hallucinated_tool", "wrong_tool", "forbidden_thrash", "unrecovered_error",
  "missing_corrective", "dead_end", "loop", "ambiguity_stall", "state_divergence",
] as const;
export const GM_LANES = ["gating_leak", "world_population_failure", "coupling_failure", "unreachable_goal"] as const;
/** Lenses whose assignment requires external judgment, not a deterministic signal. */
export const JUDGMENT_LENSES = ["wrong_tool"] as const;

/** Movement verbs the coupling_failure lane treats as a relocation attempt. */
const MOVEMENT_TOKENS = new Set([
  "go", "move", "walk", "north", "south", "east", "west",
  "northeast", "northwest", "southeast", "southwest",
  "up", "down", "in", "out", "enter", "exit", "climb", "descend", "ascend",
]);

export interface ObservedSurface {
  tools: string[];
  actions: string[];
  prefixes: Record<string, number>;
  defect_count: number;
}

/** Derive the exercised tool/action surface from a playtest transcript. */
export function observedSurface(records: any[]): ObservedSurface {
  const tools = new Set<string>();
  const actions = new Set<string>();
  const prefixes: Record<string, number> = {};
  let defect_count = 0;
  for (const r of records) {
    if (!r || typeof r.tool !== "string") continue;
    tools.add(r.tool);
    const action = r.args && typeof r.args.action === "string" ? r.args.action : null;
    if (action) actions.add(`${r.tool}:${action}`);
    const p = typeof r.prefix === "string" ? r.prefix : "[?]";
    prefixes[p] = (prefixes[p] ?? 0) + 1;
    if (r.error_class === "defect") defect_count++;
  }
  return { tools: [...tools].sort(), actions: [...actions].sort(), prefixes, defect_count };
}

export interface LensFinding { t: number; tool: string; detail: string; }

/** Contracts the stochastic Understudies campaign exercises, for traceability. */
export const UNDERSTUDIES_REQS = ["REQ-001", "REQ-032", "REQ-041", "REQ-050", "REQ-141m"];

/** Map transcript records onto the shared `EvalEvent` shape, tier = understudies. */
export function toEvalEvents(tx: any[]): EvalEvent[] {
  return tx.map((r) => ({
    tier: "understudies",
    step: Number(r.t ?? 0),
    role: String(r.agent ?? "player"),
    badge: r.badge ?? null,
    tool: String(r.tool ?? ""),
    args: (r.args ?? {}) as Record<string, unknown>,
    prefix: String(r.prefix ?? "[?]"),
    error_class: r.error_class === "defect" || r.error_class === "denial" ? r.error_class : "ok",
    is_error: r.error_class === "defect" || !!r.mcp_error,
    mcp_error: !!r.mcp_error,
    latency_ms: Number(r.ms ?? 0),
    req_ids: [...UNDERSTUDIES_REQS],
    detail: r.intent ?? undefined,
  }));
}

/** A defect turn with no later correcting turn from the same agent. */
export interface UnrecoveredDefect { t: number; tool: string; prefix: string; }
/** A fingerprint mismatch between turn N's post value and turn N+1's pre value. */
export interface FingerprintBreak { between: number; t: number; prev: string; next: string; }
/** A room-set change that no legitimate world mutation explains. */
export interface RoomDriftFinding { t: number; tool: string; before: number; after: number; }

/** Derive the transcript's defect/correction chain (shared by the oracle and lens). */
export function unrecoveredDefects(tx: any[]): UnrecoveredDefect[] {
  const isDefect = (r: any) => (r?.error_class ? r.error_class === "defect" : DEFECT_PREFIXES.has(r?.prefix));
  const out: UnrecoveredDefect[] = [];
  for (let i = 0; i < tx.length; i++) {
    const r = tx[i];
    if (!isDefect(r)) continue;
    const next = tx.slice(i + 1).find((x) => x.agent === r.agent);
    // Recovery = the next same-agent turn is not itself a defect.
    if (!next || isDefect(next)) out.push({ t: Number(r.t), tool: String(r.tool), prefix: String(r.prefix) });
  }
  return out;
}

/**
 * Derive fingerprint chain breaks from the transcript. `between` is the
 * boundary turn (the last matching turn) and `t` is the turn whose pre
 * fingerprint breaks the chain; the oracle publishes `between`, the lens
 * reports `t`.
 */
export function fingerprintBreaks(tx: any[]): FingerprintBreak[] {
  const out: FingerprintBreak[] = [];
  for (let i = 0; i < tx.length - 1; i++) {
    const prev = tx[i];
    const next = tx[i + 1];
    if (prev.post_fp && next.pre_fp && prev.post_fp !== next.pre_fp) {
      out.push({ between: Number(prev.t), t: Number(next.t), prev: String(prev.post_fp), next: String(next.pre_fp) });
    }
  }
  return out;
}

/**
 * Derive room-set drift. A change is legitimate only when the tool is a world
 * tool and its action is not a read (`list`/`get`), so a read that moves the
 * room set and a non-world tool that does are both drift.
 */
export function roomDrift(tx: any[]): RoomDriftFinding[] {
  const out: RoomDriftFinding[] = [];
  for (const r of tx) {
    if (!r.rooms_before || !r.rooms_after) continue;
    if (JSON.stringify(r.rooms_before) === JSON.stringify(r.rooms_after)) continue;
    const action = typeof r.args?.action === "string" ? r.args.action : "";
    if (WORLD_TOOLS.has(r.tool) && !WORLD_READ_ACTIONS.has(action)) continue;
    out.push({ t: Number(r.t), tool: String(r.tool), before: r.rooms_before.length, after: r.rooms_after.length });
  }
  return out;
}

/** Transcript turns whose tool is absent from the raw `tools/list` catalog. */
export function hallucinatedCalls(tx: any[], catalog: Iterable<string> | null | undefined): any[] {
  if (!catalog) return [];
  const known = new Set(catalog);
  return tx.filter((r) => typeof r.tool === "string" && !known.has(r.tool));
}

/** True when a state delta records any movement (an all-zero object does not). */
export function hasStateMovement(delta: any): boolean {
  if (!delta || typeof delta !== "object") return false;
  return Object.values(delta).some((value) => (typeof value === "number" ? value !== 0 : Boolean(value)));
}

/** Classify playtest turns into the nine lenses and the GM/interaction lanes. */
export function computeLenses(tx: any[], oracle: any): Record<string, LensFinding[]> {
  const out: Record<string, LensFinding[]> = {};
  for (const l of [...LENSES, ...GM_LANES]) out[l] = [];
  const push = (lens: string, t: number, tool: string, detail: string) => out[lens]!.push({ t, tool, detail });
  const text = (r: any) => String(r?.result ?? "");

  // hallucinated_tool — a called tool absent from the raw tools/list catalog.
  // The lens performs the set difference; it does not read a pre-computed delta.
  for (const r of hallucinatedCalls(tx, oracle.mission?.tool_catalog)) {
    push("hallucinated_tool", Number(r.t), String(r.tool), "tool absent from tools/list snapshot");
  }

  // forbidden_thrash — consecutive gating refusals by one agent.
  for (let i = 1; i < tx.length; i++) {
    if (tx[i].prefix === "[FORBIDDEN]" && tx[i - 1].prefix === "[FORBIDDEN]" && tx[i].agent === tx[i - 1].agent) {
      push("forbidden_thrash", Number(tx[i].t), tx[i].tool, `consecutive [FORBIDDEN] after t${tx[i - 1].t}`);
    }
  }

  // unrecovered_error — defect turns the transcript never corrects.
  for (const e of unrecoveredDefects(tx)) {
    push("unrecovered_error", e.t, e.tool, `${e.prefix} not corrected on the next turn`);
  }

  // missing_corrective — a denial without an enumeration or corrective hint.
  for (const r of tx) {
    if (r.error_class !== "denial") continue;
    if (!/valid|available|options|did you mean|try |expected|allowed|use /i.test(text(r))) {
      push("missing_corrective", Number(r.t), r.tool, `${r.prefix} without a corrective hint`);
    }
  }

  // dead_end — a parser refusal with no later turn by the same agent.
  for (let i = 0; i < tx.length; i++) {
    const r = tx[i];
    if (r.tool !== "run_command" || (r.prefix !== "[NOT_FOUND]" && r.prefix !== "[INVALID_INPUT]")) continue;
    if (!tx.slice(i + 1).some((x) => x.agent === r.agent)) {
      push("dead_end", Number(r.t), r.tool, `${r.prefix} with no further ${r.agent} turn`);
    }
  }

  // loop — identical tool+args reappearing with no state movement. An all-zero
  // state_delta object is no movement, the same as a null delta.
  const seen = new Map<string, any>();
  for (const r of tx) {
    const key = `${r.agent}|${r.tool}|${JSON.stringify(r.args ?? {})}`;
    const prior = seen.get(key);
    if (prior && !hasStateMovement(r.state_delta) && r.post_fp && prior.post_fp === r.post_fp) {
      push("loop", Number(r.t), r.tool, `repeat of t${prior.t} with unchanged fingerprint and no state movement`);
    }
    seen.set(key, r);
  }

  // ambiguity_stall — an unresolved ambiguity envelope.
  for (const r of tx) {
    if (r.prefix === "[AMBIGUOUS]") push("ambiguity_stall", Number(r.t), r.tool, "[AMBIGUOUS] result");
  }

  // state_divergence — fingerprint breaks and room drift derived from the
  // transcript, not from the oracle's pre-computed delta fields.
  for (const p of fingerprintBreaks(tx)) {
    push("state_divergence", p.t, "restart", `fingerprint ${p.prev.slice(0, 8)} -> ${p.next.slice(0, 8)}`);
  }
  for (const d of roomDrift(tx)) {
    push("state_divergence", d.t, d.tool, `room set changed ${d.before} -> ${d.after} outside a legitimate world mutation`);
  }

  // GM/interaction lanes.
  if (oracle.gating_leak) push("gating_leak", 0, "oracle", "vow resolved while the active PC was not in the escape room");
  const reach = oracle.authoring?.reachability;
  if (reach && reach.objective_reachable === false) {
    push("unreachable_goal", 0, "authoring", `escape room "${reach.objective}" not reachable from spawn`);
  }

  // world_population_failure — a successful NPC creation that adds no NPC.
  // Derived from the record's own state delta: the call declared a new
  // inhabitant and the counted population did not move.
  for (const r of tx) {
    if (r.tool !== "manage_npc" || r.args?.action !== "create") continue;
    if (r.prefix !== "[OK]" || !r.state_delta) continue;
    if (Number(r.state_delta.npcs ?? 0) === 0) {
      push("world_population_failure", Number(r.t), r.tool, "manage_npc create reported [OK] with no NPC added to state");
    }
  }

  // coupling_failure — a successful move that leaves the mechanical state
  // fingerprint unchanged. A real move changes the fingerprint (it folds each
  // entity's current_room), so an equal pair is the location property failing
  // to couple. Only a movement token reaches the predicate; a gated move is
  // [NOT_FOUND]/[INVALID_INPUT] and never does.
  for (const r of tx) {
    if (r.tool !== "run_command" || r.prefix !== "[OK]") continue;
    const command = String(r.args?.command ?? "").trim().toLowerCase().split(/\s+/)[0] ?? "";
    if (!MOVEMENT_TOKENS.has(command)) continue;
    if (r.pre_fp && r.post_fp && r.pre_fp === r.post_fp) {
      push("coupling_failure", Number(r.t), r.tool, `${command} reported [OK] without moving the state fingerprint`);
    }
  }
  return out;
}

// --- tower and run sheets ----------------------------------------------------
// The baseline instrument: a static count sheet for a Novel's graph, and a run
// sheet for a recorded transcript. Pure and synchronous, so the self-tests can
// assert them without spawning a server. Nothing here mutates or writes.

const nameKey = (s: unknown): string => String(s ?? "").trim().toLowerCase();

export interface InitInput {
  module?: string | null;
  adventure?: string | null;
  vow?: string | null;
  escapeRoom?: string | null;
  novel: any;
}

export interface InitResolution {
  branch: "module" | "novel-only";
  adventure_slug: string | null;
  central_vow: string;
  escape_room: string;
}

/**
 * Decide which init branch a run takes. A supplied module keeps the legacy
 * behavior; without one the packaged Novel is played as-is, and the oracle's
 * central vow comes from the flag or the Novel's first active vow.
 */
export function resolveInitConfig(input: InitInput): { ok: true; value: InitResolution } | { ok: false; error: string } {
  const escape_room = String(input.escapeRoom ?? "").trim();
  const vowFlag = String(input.vow ?? "").trim();
  if (input.module) {
    const file = String(input.module);
    const slug = String(input.adventure ?? file.split(/[\\/]/).pop()!.replace(/\.md$/i, "")).trim();
    return {
      ok: true,
      value: {
        branch: "module",
        adventure_slug: slug,
        central_vow: vowFlag || "Complete the adventure and get the party out alive",
        escape_room,
      },
    };
  }
  const vows = asArray<any>(input.novel?.vows);
  const first = vows.find((v) => v?.state === "active") ?? vows[0];
  const vow = vowFlag || (typeof first?.name === "string" ? first.name : "");
  if (!vow) {
    return { ok: false, error: "no --module and no vow to score: pass --vow or initialize from a Novel with an active vow" };
  }
  return { ok: true, value: { branch: "novel-only", adventure_slug: null, central_vow: vow, escape_room } };
}

export interface TowerSheet {
  from: string;
  to: string;
  rooms: number;
  exit_degree: Record<string, number>;
  rooms_without_things: number;
  things: number;
  floors: Record<string, string[]>;
  repeated_stations: Array<{ station: string; floors: string[] }>;
  duplicate_annotations: Array<{ annotation: string; rooms: string[] }>;
  candle_budget: number | null;
  candle_total: number | null;
  shortest_path: number | null;
}

/** Station name = the substring after the first " — "; a name without one is its own station. */
function stationOf(name: string): { floor: string; station: string } {
  const at = name.indexOf(" — ");
  if (at < 0) return { floor: "(unfloored)", station: name };
  return { floor: name.slice(0, at), station: name.slice(at + 3) };
}

/** Count sheet over a Novel's room graph, candle budget, and repeated structures. */
export function towerSheet(novel: any, from: string, to: string): TowerSheet {
  const rooms = Object.values(novel?.world?.rooms ?? {}) as any[];
  const things = Object.values(novel?.world?.things ?? {}) as any[];
  const byName = new Map<string, any>();
  for (const r of rooms) byName.set(nameKey(r?.name), r);
  const fromRoom = byName.get(nameKey(from));
  const toRoom = byName.get(nameKey(to));
  if (!fromRoom) throw new Error(`no room named '${from}'`);
  if (!toRoom) throw new Error(`no room named '${to}'`);

  const degrees: Record<string, number> = {};
  for (const r of rooms) {
    const n = String(Object.keys(r?.exits ?? {}).length);
    degrees[n] = (degrees[n] ?? 0) + 1;
  }
  const exit_degree = Object.fromEntries(Object.entries(degrees).sort(([a], [b]) => Number(a) - Number(b)));

  const thingRooms = new Set(things.map((t) => nameKey(t?.location)).filter(Boolean));
  const rooms_without_things = rooms.filter((r) => !thingRooms.has(nameKey(r?.name))).length;

  const floors: Record<string, string[]> = {};
  const stationFloors = new Map<string, Set<string>>();
  for (const r of rooms) {
    const name = String(r?.name ?? "");
    const { floor, station } = stationOf(name);
    const stations = floors[floor] ?? [];
    stations.push(station);
    floors[floor] = stations;
    const stationSet = stationFloors.get(station) ?? new Set<string>();
    stationSet.add(floor);
    stationFloors.set(station, stationSet);
  }
  const sortedFloors: Record<string, string[]> = {};
  for (const k of Object.keys(floors).sort()) sortedFloors[k] = [...floors[k]!].sort();
  const repeated_stations = [...stationFloors.entries()]
    .filter(([, set]) => set.size >= 3)
    .map(([station, set]) => ({ station, floors: [...set].sort() }))
    .sort((a, b) => a.station.localeCompare(b.station));

  const annotationGroups = new Map<string, string[]>();
  for (const r of rooms) {
    const a = r?.annotations;
    if (!a || Object.keys(a).length === 0) continue;
    const key = JSON.stringify(a);
    const names = annotationGroups.get(key) ?? [];
    names.push(String(r?.name ?? ""));
    annotationGroups.set(key, names);
  }
  const duplicate_annotations = [...annotationGroups.entries()]
    .filter(([, names]) => names.length >= 2)
    .map(([annotation, names]) => ({ annotation, rooms: [...names].sort() }))
    .sort((a, b) => a.rooms[0]!.localeCompare(b.rooms[0]!));

  const cds = novel?.countdowns ?? {};
  const candleEntry = Object.entries(cds).find(([k, v]: [string, any]) => k === "The Candle" || v?.name === "The Candle");
  let candle_budget: number | null = null;
  let candle_total: number | null = null;
  if (candleEntry) {
    const cd: any = candleEntry[1];
    const ticks = Number(cd?.ticks ?? cd?.remaining ?? 0);
    const increment = Number(cd?.survival?.bundle_increment ?? 0);
    const bundles = things.filter((t) => t?.annotations?.bundle_of === "The Candle").length;
    candle_budget = ticks + bundles * increment;
    candle_total = cd?.total != null ? Number(cd.total) : null;
  }

  let shortest_path: number | null = null;
  const startKey = nameKey(fromRoom.name);
  const targetKey = nameKey(toRoom.name);
  const seen = new Set([startKey]);
  const queue: Array<[string, number]> = [[startKey, 0]];
  while (queue.length) {
    const [cur, d] = queue.shift()!;
    if (cur === targetKey) { shortest_path = d; break; }
    const room = byName.get(cur);
    for (const target of Object.values(room?.exits ?? {}) as string[]) {
      const key = nameKey(target);
      if (!byName.has(key) || seen.has(key)) continue;
      seen.add(key);
      queue.push([key, d + 1]);
    }
  }

  return {
    from: String(fromRoom.name),
    to: String(toRoom.name),
    rooms: rooms.length,
    exit_degree,
    rooms_without_things,
    things: things.length,
    floors: sortedFloors,
    repeated_stations,
    duplicate_annotations,
    candle_budget,
    candle_total,
    shortest_path,
  };
}

/**
 * Static escape-completion predicate: the start room reaches the escape room
 * through room exits, every door referenced on that path exists, and every
 * locked door's named key exists. Used by the deterministic play-quality lane.
 */
export function escapeCompletion(novel: any, startRoom?: string, escapeRoom?: string): boolean {
  const byKey = roomKeyLookup(novel);
  const rooms = byKey.rooms;
  const start = String(startRoom ?? novel?.scene_location ?? "");
  const escape = String(
    escapeRoom ??
      (() => {
        for (const [key, room] of Object.entries(rooms) as Array<[string, any]>) {
          const dirs = Object.keys(room?.exits ?? {});
          if (dirs.length === 0 || (dirs.length === 1 && dirs[0] === "in")) {
            return String(room?.name ?? key);
          }
        }
        return "";
      })(),
  );
  if (!start || !escape) return false;
  if (!reachableRooms(novel, start).some((name) => normRoom(name) === normRoom(escape))) return false;
  if (towerSheet(novel, start, escape).shortest_path === null) return false;
  const startKey = byKey.find(start);
  const escapeKey = byKey.find(escape);
  if (!startKey || !escapeKey) return false;
  const previous = new Map<string, { from: string; dir: string } | null>([[startKey, null]]);
  const queue = [startKey];
  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current === escapeKey) break;
    const exits = (rooms[current]?.exits ?? {}) as Record<string, string>;
    for (const [dir, target] of Object.entries(exits)) {
      const targetKey = byKey.find(String(target));
      if (!targetKey || previous.has(targetKey)) continue;
      previous.set(targetKey, { from: current, dir });
      queue.push(targetKey);
    }
  }
  const path: Array<{ from: string; dir: string }> = [];
  let cursor = escapeKey;
  while (previous.get(cursor)) {
    const edge = previous.get(cursor)!;
    path.push({ from: edge.from, dir: edge.dir });
    cursor = edge.from;
  }
  path.reverse();
  const things = Object.values(novel?.world?.things ?? {}) as any[];
  const byName = new Map(things.map((thing) => [String(thing?.name ?? "").trim().toLowerCase(), thing]));
  for (const edge of path) {
    const doorName = rooms[edge.from]?.doorRefs?.[edge.dir];
    if (!doorName) continue;
    const door = byName.get(String(doorName).trim().toLowerCase());
    if (!door) return false;
    if (door.lockable || door.locked) {
      const keyName = String(door.key ?? "").trim().toLowerCase();
      if (!keyName || !byName.has(keyName)) return false;
    }
  }
  return true;
}

export interface RunSheet {
  turns: number;
  transitions: number;
  rooms_visited: number;
  rooms_total: number;
  rooms_unvisited: number;
  probes: {
    attempted: number;
    answered: number;
    missed: number;
    distinct_answers: number | null;
    answer_rate: number | null;
    by_prefix: Record<string, number>;
  };
  wax: { start: number | null; end: number | null; min: number | null; gained: number; burned: number };
  social: { turns: number; with_state_delta: number };
  survivors: SurvivorSheet;
  defects: number;
}

export interface SurvivorTally {
  changes: number;
  player_driven: number;
  reserve_fires: number;
}

export interface SurvivorSheet {
  changes: number;
  player_driven_changes: number;
  reserve_fires: number;
  by_survivor: Record<string, SurvivorTally>;
  per_ten_measured_turns: number;
}

const PROBE_COMMAND = /^examine\b/i;
export const PROBE_SAMPLE_ROOMS = [
  "The Spire",
  "The Hanging Hall",
  "The Mirror Room",
  "The Counting Room",
  "The Salon",
  "The Laboratory",
  "The Feast Hall",
  "The Dormitory",
  "The Court",
];
const MOVE_COMMAND = /^go\b/i;
const SOCIAL_COMMAND = /^(ask|tell|give|show|trade|bargain|share|threaten|steal)\b/i;
const RIVAL_COUNTDOWN = /^Rival: (.+?) — (wax|cache|final)$/;

function recordRoom(record: any): string {
  return String(record?.active_room ?? "").trim();
}

function dispositionsOf(record: any): Record<string, string> {
  const raw = record?.dispositions_after;
  if (!raw || typeof raw !== "object") return {};
  return Object.fromEntries(Object.entries(raw).map(([name, value]) => [name, String(value)]));
}

function countdownValues(record: any): Record<string, number> {
  const raw = record?.countdowns_after;
  if (!raw || typeof raw !== "object") return {};
  return Object.fromEntries(
    Object.entries(raw).filter(([, value]) => typeof value === "number").map(([name, value]) => [name, value as number]),
  );
}

function tally(by: Record<string, SurvivorTally>, name: string): SurvivorTally {
  const existing = by[name] ?? { changes: 0, player_driven: 0, reserve_fires: 0 };
  by[name] = existing;
  return existing;
}

/** The survivor whose name prefixes a `Rival: <name> — …` countdown, if any. */
function rivalName(countdown: string): string | null {
  return RIVAL_COUNTDOWN.exec(countdown)?.[1] ?? null;
}

/**
 * Survivor metric over a recorded transcript. A visible change is a disposition
 * change between consecutive turn records, a social retreat (a `retreat_countdown`
 * call in the turn after a social command), a key theft, or a GM
 * `manage_world (action: update_thing)` transfer naming a survivor. A wax-reserve
 * fire alone is reported separately and is not a visible change; a cache fire
 * that resolves as "the player won" is a recorded no-op. Measured turns are moves
 * and social commands; item/key/unlock/open/probe commands are not in the
 * denominator.
 */
export function survivorSheet(transcript: any[]): SurvivorSheet {
  const by: Record<string, SurvivorTally> = {};
  let measured = 0;

  for (let i = 0; i < transcript.length; i++) {
    const record = transcript[i];
    const command = String(record?.args?.command ?? "");
    const isMove = record?.tool === "run_command" && MOVE_COMMAND.test(command);
    const isSocial = record?.tool === "run_command" && SOCIAL_COMMAND.test(command);
    if (isMove || isSocial) measured += 1;

    for (const [name, disposition] of Object.entries(dispositionsOf(record))) {
      tally(by, name);
      const prior = i > 0 ? dispositionsOf(transcript[i - 1]) : {};
      if (prior[name] !== undefined && prior[name] !== disposition) {
        tally(by, name).changes += 1;
      }
    }

    // A social retreat counts only in the turn after a social command.
    const retreat = Number(record?.args?.retreat_countdown ?? 0);
    if (record?.tool === "manage_countdown" && record?.args?.action === "advance" && retreat > 0) {
      const previousSocial = i > 0 && transcript[i - 1]?.tool === "run_command"
        && SOCIAL_COMMAND.test(String(transcript[i - 1]?.args?.command ?? ""));
      const name = rivalName(String(record?.args?.name ?? ""));
      if (previousSocial && name) {
        tally(by, name);
        tally(by, name).changes += 1;
        tally(by, name).player_driven += 1;
      }
    }

    // A GM update_thing transfer that names a survivor is a player-driven theft.
    if (record?.tool === "manage_world" && record?.args?.action === "update_thing") {
      const text = JSON.stringify(record?.args ?? {});
      for (const name of Object.keys(dispositionsOf(record))) {
        if (text.includes(name)) {
          tally(by, name);
          tally(by, name).changes += 1;
          tally(by, name).player_driven += 1;
        }
      }
    }

    // A reserve fire is the disappearance (or zeroing) of a rival wax clock.
    if (i > 0) {
      const prior = countdownValues(transcript[i - 1]);
      const current = countdownValues(record);
      for (const [name, value] of Object.entries(prior)) {
        const rival = rivalName(name);
        if (!rival || !name.endsWith(" — wax")) continue;
        const now = current[name];
        if ((now === undefined || now <= 0) && value > 0) {
          tally(by, rival).reserve_fires += 1;
        }
      }
    }
  }

  const names = Object.keys(by).sort((a, b) => a.localeCompare(b));
  const ordered = Object.fromEntries(names.map((name) => [name, by[name]!]));
  const changes = names.reduce((n, name) => n + by[name]!.changes, 0);
  const playerDriven = names.reduce((n, name) => n + by[name]!.player_driven, 0);
  const reserveFires = names.reduce((n, name) => n + by[name]!.reserve_fires, 0);
  return {
    changes,
    player_driven_changes: playerDriven,
    reserve_fires: reserveFires,
    by_survivor: ordered,
    per_ten_measured_turns: measured > 0 ? Math.round((playerDriven / measured) * 1000) / 100 : 0,
  };
}

/**
 * Corrected probe metric. A probe counts only when the matched object is
 * room-owned (located in the active room), not a carried-inventory echo. A
 * distinct answer is the first time a given room-owned object answers a probe;
 * one object answering two nouns counts once. Without the packaged Novel the
 * distinct count and rate are null and the raw prefix window stands.
 */
export function probeAnswers(
  transcript: any[],
  initNovel?: any,
): {
  attempted: number;
  answered: number;
  missed: number;
  distinct_answers: number | null;
  unique_answers: number | null;
  kit_answers: number | null;
  unique_rate: number | null;
  answer_rate: number | null;
  by_prefix: Record<string, number>;
} {
  const probeTurns = transcript.filter((r) => r?.tool === "run_command" && PROBE_COMMAND.test(String(r?.args?.command ?? "")));
  const byPrefixRaw: Record<string, number> = {};
  for (const r of probeTurns) byPrefixRaw[String(r?.prefix)] = (byPrefixRaw[String(r?.prefix)] ?? 0) + 1;
  const by_prefix = Object.fromEntries(Object.entries(byPrefixRaw).sort(([a], [b]) => a.localeCompare(b)));
  const missed = probeTurns.filter((r) => r?.prefix === "[NOT_FOUND]").length;

  if (!initNovel) {
    const answered = probeTurns.filter((r) => r?.prefix !== "[NOT_FOUND]" && String(r?.error_class ?? "ok") !== "defect").length;
    return {
      attempted: probeTurns.length,
      answered,
      missed,
      distinct_answers: null,
      unique_answers: null,
      kit_answers: null,
      unique_rate: null,
      answer_rate: null,
      by_prefix,
    };
  }

  const things = Object.values(initNovel?.world?.things ?? {}) as any[];
  const carried = new Set<string>();
  for (const entity of Object.values(initNovel?.entities ?? {}) as any[]) {
    for (const item of entity?.inventory ?? []) {
      const name = typeof item === "string" ? item : String(item?.name ?? "");
      if (name) carried.add(name.toLowerCase());
    }
  }
  const descriptionCounts = new Map<string, number>();
  for (const thing of things) {
    const description = String(thing?.description ?? "");
    descriptionCounts.set(description, (descriptionCounts.get(description) ?? 0) + 1);
  }
  const isKit = (thing: any): boolean => thing?.annotations?.kit === true;
  const distinct = new Set<string>();
  const unique = new Set<string>();
  const kit = new Set<string>();
  let answered = 0;
  for (const probe of probeTurns) {
    const command = String(probe?.args?.command ?? "");
    const noun = command.replace(PROBE_COMMAND, "").trim().toLowerCase().replace(/^the\s+/, "").replace(/^an?\s+/, "");
    if (!noun) continue;
    const room = recordRoom(probe);
    const owned = things.filter((thing) => {
      const name = String(thing?.name ?? "").toLowerCase();
      if (!name || carried.has(name)) return false;
      if (thing?.annotations?.carried) return false;
      if (String(thing?.location ?? "") !== room) return false;
      if (thing?.locationType && thing.locationType !== "room") return false;
      return name === noun || name.includes(noun) || noun.includes(name);
    });
    // An ambiguous room answers nothing (the parser resolves only a single match).
    if (owned.length !== 1) continue;
    answered += 1;
    const name = String(owned[0].name);
    distinct.add(name);
    if (isKit(owned[0])) {
      kit.add(name);
    } else if ((descriptionCounts.get(String(owned[0].description ?? "")) ?? 0) === 1) {
      unique.add(name);
    }
  }
  const attempted = probeTurns.length;
  return {
    attempted,
    answered,
    missed,
    distinct_answers: distinct.size,
    unique_answers: unique.size,
    kit_answers: kit.size,
    unique_rate: attempted > 0 ? Math.round((unique.size / attempted) * 1000) / 1000 : null,
    answer_rate: attempted > 0 ? Math.round((distinct.size / attempted) * 1000) / 1000 : null,
    by_prefix,
  };
}

/**
 * The nine-room probe sample used by the QC and the rewritten tower. The
 * denominator is ten probes per room, not the distinct-answer count.
 */
export function probeSample(
  transcript: any[],
  initNovel: any,
  rooms: string[] = PROBE_SAMPLE_ROOMS,
): { rooms: string[]; attempted: number; distinct_answers: number; unique_answers: number; kit_answers: number; unique_rate: number } {
  const wanted = new Set(rooms.map((room) => room.toLowerCase()));
  const filtered = transcript.filter((record) => wanted.has(recordRoom(record).toLowerCase()));
  const probe = probeAnswers(filtered, initNovel);
  return {
    rooms,
    attempted: probe.attempted,
    distinct_answers: probe.distinct_answers ?? 0,
    unique_answers: probe.unique_answers ?? 0,
    kit_answers: probe.kit_answers ?? 0,
    unique_rate: probe.unique_rate ?? 0,
  };
}

/**
 * Static hazard audit. Every encounter/trap must name an active resource; a
 * trap's snuff clock must be active and must not start full (a full increment
 * clock expires on the first trigger, leaving the trap inert).
 */
export function hazardAudit(novel: any): { hazards: number; findings: string[] } {
  const findings: string[] = [];
  const countdowns = (novel?.countdowns ?? {}) as Record<string, any>;
  let hazards = 0;
  for (const room of Object.values(novel?.world?.rooms ?? {}) as any[]) {
    const annotations = (room?.annotations ?? {}) as any;
    const hazard = annotations?.encounter ?? annotations?.trap;
    if (!hazard) continue;
    hazards++;
    const kind = annotations?.encounter ? "encounter" : "trap";
    const resource = String(hazard?.resource ?? "");
    if (!countdowns[resource]) {
      findings.push(`${room?.name}: ${kind} resource '${resource}' is not an active countdown`);
    }
    if (annotations?.trap) {
      const snuff = String(annotations.trap?.snuff ?? "");
      const clock = countdowns[snuff];
      if (!clock) {
        findings.push(`${room?.name}: trap snuff clock '${snuff}' is not active`);
      } else if (clock?.direction === "increment" && Number(clock?.ticks) >= Number(clock?.total)) {
        findings.push(`${room?.name}: trap snuff clock '${snuff}' starts full (${clock?.ticks}/${clock?.total})`);
      }
    }
  }
  return { hazards, findings };
}

/** Run sheet over a recorded transcript: movement, probes, wax, social acts, survivors, defects. */
export function runSheet(transcript: any[], initRooms: string[], initNovel?: any): RunSheet {
  let transitions = 0;
  let prevRoom: string | null = null;
  const visited = new Set<string>();
  for (const r of transcript) {
    const room = typeof r?.active_room === "string" && r.active_room ? nameKey(r.active_room) : null;
    if (!room) continue;
    visited.add(room);
    if (prevRoom !== null && room !== prevRoom) transitions += 1;
    prevRoom = room;
  }

  const total = new Set(initRooms.map(nameKey));
  const rooms_total = total.size;

  const probes = probeAnswers(transcript, initNovel);

  const waxValues = transcript
    .map((r) => r?.countdowns_after?.["The Candle"])
    .filter((v: unknown): v is number => typeof v === "number");
  let gained = 0;
  let burned = 0;
  for (let i = 1; i < waxValues.length; i++) {
    const d = waxValues[i]! - waxValues[i - 1]!;
    if (d > 0) gained += d;
    else burned += -d;
  }

  const socialTurns = transcript.filter((r) => r?.tool === "run_command" && SOCIAL_COMMAND.test(String(r?.args?.command ?? "")));
  const withDelta = socialTurns.filter((r) => {
    const d = r?.state_delta;
    return !!d && Boolean(d.rooms || d.things || d.exits || d.pcs || d.npcs || d.beats || d.inventory_changed);
  }).length;

  return {
    turns: transcript.length,
    transitions,
    rooms_visited: visited.size,
    rooms_total,
    rooms_unvisited: Math.max(0, rooms_total - visited.size),
    probes,
    wax: {
      start: waxValues[0] ?? null,
      end: waxValues[waxValues.length - 1] ?? null,
      min: waxValues.length ? Math.min(...waxValues) : null,
      gained,
      burned,
    },
    social: { turns: socialTurns.length, with_state_delta: withDelta },
    survivors: survivorSheet(transcript),
    defects: transcript.filter((r) => r?.error_class === "defect").length,
  };
}
