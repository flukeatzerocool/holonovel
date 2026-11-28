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
