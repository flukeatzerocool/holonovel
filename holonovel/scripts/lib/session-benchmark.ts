// session-benchmark.ts — pure per-turn instrumentation for the session benchmark.
//
// Parses the `audit://novel` resource, verifies the chained audit hashes,
// extracts observable state effects, classifies which server lanes fired, and
// derives per-turn correctness anomalies. No I/O, no server calls, no clock;
// the driver supplies the observations and owns timing. Exit codes: n/a.
//
// REQ citations: none — informational benchmark support.

import { createHash } from "node:crypto";
import { pcAlive } from "./playtest-lib.js";

export type MutationClass = "read" | "write" | "unknown";

export interface AuditRow {
  timestamp: string;
  badge: string;
  tool: string;
  outputPrefix: string;
  hash: string;
  args: string;
  securityEvent: boolean;
}

export interface AuditChainResult {
  ok: boolean;
  anomalies: string[];
  lastHash: string;
}

const AUDIT_ROW_RE = /^(\S+) \| ([^|]*) \| ([^|]*) \| ([^|]*) \| ([0-9a-f]{8}) \| (.*)$/;

/** Parse the markdown table emitted by `audit://novel` (GM view — raw args). */
export function parseAuditLog(text: string): AuditRow[] {
  const rows: AuditRow[] = [];
  for (const line of text.split("\n")) {
    const trimmed = line.trimEnd();
    if (!trimmed || trimmed.startsWith(">")) continue;
    const m = AUDIT_ROW_RE.exec(trimmed);
    if (!m) continue;
    let args = m[6]!;
    let securityEvent = false;
    const suffix = " | security_event";
    if (args.endsWith(suffix)) {
      args = args.slice(0, -suffix.length);
      securityEvent = true;
    }
    rows.push({
      timestamp: m[1]!,
      badge: m[2]!.trim(),
      tool: m[3]!.trim(),
      outputPrefix: m[4]!.trim() === "-" ? "" : m[4]!.trim(),
      hash: m[5]!,
      args,
      securityEvent,
    });
  }
  return rows;
}

/** The chained hash formula `StateManager.appendAuditEntry` writes. */
export function auditHash(previousHash: string, tool: string, args: string): string {
  return createHash("sha256").update(previousHash + tool + args).digest("hex").substring(0, 8);
}

/** Verify one contiguous run of appended rows starting at `previousHash`. */
export function verifyAuditChain(rows: AuditRow[], previousHash: string): AuditChainResult {
  const anomalies: string[] = [];
  let prev = previousHash;
  for (const row of rows) {
    const expected = auditHash(prev, row.tool, row.args);
    if (expected !== row.hash) {
      anomalies.push(`entry '${row.tool}' has hash ${row.hash}, expected ${expected}`);
      return { ok: false, anomalies, lastHash: expected };
    }
    prev = expected;
  }
  return { ok: anomalies.length === 0, anomalies, lastHash: prev };
}

export function actionKey(tool: string, args: Record<string, unknown>): string {
  return typeof args.action === "string" && args.action.length > 0 ? `${tool}.${args.action}` : tool;
}

/** Parser verbs that are read-only inside `run_command (action: execute)`. */
export const READ_ONLY_PARSER_VERBS: ReadonlySet<string> = new Set([
  "look", "l", "examine", "x", "inventory", "i", "status", "search", "read", "help", "verbs", "commands",
]);

export function parserVerb(tool: string, args: Record<string, unknown>): string | null {
  if (tool !== "run_command" || (args.action ?? "execute") !== "execute") return null;
  const command = typeof args.command === "string" ? args.command.trim() : "";
  if (!command) return null;
  return command.split(/\s+/)[0]!.toLowerCase();
}

export function isReadOnlyParserCommand(tool: string, args: Record<string, unknown>): boolean {
  const verb = parserVerb(tool, args);
  return verb !== null && READ_ONLY_PARSER_VERBS.has(verb);
}

/** Mirror the dispatcher's audit expectation for a call. */
export function expectedAudit(tool: string, args: Record<string, unknown>, mutationClass: MutationClass): boolean {
  if (isReadOnlyParserCommand(tool, args)) return false;
  return mutationClass !== "read";
}

/** Write calls must persist; read calls, including read-only parser verbs, must not. */
export function expectsPersistence(tool: string, args: Record<string, unknown>, mutationClass: MutationClass): boolean {
  if (mutationClass === "unknown") return false;
  if (isReadOnlyParserCommand(tool, args)) return false;
  return mutationClass === "write";
}

export interface NovelFeatures {
  activeRoom: string | null;
  sceneLocation: string | null;
  inventoryDigest: string;
  inventoryItems: number;
  openThings: string[];
  lockedThings: string[];
  stateDigest: string;
}

function thingsList(novel: any): any[] {
  const raw = novel?.world?.things;
  if (!raw) return [];
  return Array.isArray(raw) ? raw : Object.values(raw);
}

export function extractFeatures(novel: any): NovelFeatures {
  const entities = Object.entries(novel?.entities ?? {}).map(([id, e]: [string, any]) => {
    const items = (e?.inventory ?? []).map((i: any) => String(i?.name ?? i)).sort();
    return [id, items] as const;
  });
  entities.sort((a, b) => a[0].localeCompare(b[0]));
  const inventoryDigest = createHash("sha1").update(JSON.stringify(entities)).digest("hex");
  const inventoryItems = entities.reduce((sum, entry) => sum + entry[1].length, 0);
  const things = thingsList(novel);
  const openThings = things.filter((t) => t?.open === true).map((t) => String(t?.name ?? "")).sort();
  const lockedThings = things.filter((t) => t?.locked === true).map((t) => String(t?.name ?? "")).sort();
  const activeId = novel?.active_entity_id ?? null;
  const active = activeId ? novel?.entities?.[activeId] : undefined;
  const features = {
    activeRoom: active?.current_room ?? null,
    sceneLocation: novel?.scene_location ?? null,
    inventoryDigest,
    inventoryItems,
    openThings,
    lockedThings,
  };
  return {
    ...features,
    stateDigest: createHash("sha1").update(JSON.stringify(features)).digest("hex"),
  };
}

export interface TurnEffects {
  activeRoom: string | null;
  roomChanged: boolean;
  inventoryChanged: boolean;
  lockedDecreased: boolean;
  openedIncreased: boolean;
  doorsChanged: boolean;
  persistedChanged: boolean;
  stateChanged: boolean;
}

export function diffEffects(before: NovelFeatures, after: NovelFeatures, persistedChanged: boolean): TurnEffects {
  return {
    activeRoom: after.activeRoom,
    roomChanged:
      before.activeRoom !== after.activeRoom ||
      (before.activeRoom === null && before.sceneLocation !== after.sceneLocation),
    inventoryChanged: before.inventoryDigest !== after.inventoryDigest,
    lockedDecreased: after.lockedThings.length < before.lockedThings.length,
    openedIncreased: after.openThings.length > before.openThings.length,
    doorsChanged:
      JSON.stringify(before.openThings) !== JSON.stringify(after.openThings) ||
      JSON.stringify(before.lockedThings) !== JSON.stringify(after.lockedThings),
    persistedChanged,
    stateChanged: before.stateDigest !== after.stateDigest,
  };
}

const MOVEMENT_VERBS = new Set([
  "go", "walk", "move", "north", "south", "east", "west", "n", "s", "e", "w", "up", "down", "u", "d",
  "northeast", "northwest", "southeast", "southwest", "ne", "nw", "se", "sw", "enter", "exit", "out",
]);

export interface EffectExpectation {
  code: string;
  ok: (effects: TurnEffects) => boolean;
}

/** Scenario effect oracle for parser verbs; null when the verb has no specific claim. */
export function expectedEffect(tool: string, args: Record<string, unknown>): EffectExpectation | null {
  const verb = parserVerb(tool, args);
  if (!verb) return null;
  if (READ_ONLY_PARSER_VERBS.has(verb)) return { code: "read_only_unchanged", ok: (e) => !e.persistedChanged };
  if (verb === "take" || verb === "get") return { code: "inventory", ok: (e) => e.inventoryChanged };
  if (MOVEMENT_VERBS.has(verb)) return { code: "movement", ok: (e) => e.roomChanged };
  if (verb === "unlock") return { code: "unlock", ok: (e) => e.lockedDecreased };
  if (verb === "open") return { code: "open", ok: (e) => e.openedIncreased };
  return null;
}

/** Audit entries the engine appends as bookkeeping, not call mutation records. */
export const BOOKKEEPING_AUDIT_TOOLS: ReadonlySet<string> = new Set(["[snapshot-truncated]"]);

export interface LaneInput {
  tool: string;
  args: Record<string, unknown>;
  effects: TurnEffects;
  markers: string[];
  auditDelta: number;
}

export interface Lane {
  id: string;
  label: string;
  /** True when the bundled winning-route scenario is expected to exercise it. */
  scenario: boolean;
  fires: (input: LaneInput) => boolean;
}

const RESOURCE_MARKERS = new Set(["bundle_advance", "unit_spend", "resource_relight", "last_light_start"]);
const AUTHORING_TOOLS = new Set([
  "manage_world", "manage_adventure", "manage_artifact", "manage_archive", "manage_codex",
  "manage_character", "manage_npc", "manage_faction", "manage_relationship", "manage_scene",
  "manage_vow", "manage_lore", "manage_synthesis", "manage_identity", "manage_agent",
  "manage_note", "manage_story", "manage_corpus", "manage_staging",
]);
const SESSION_TOOLS = new Set([
  "set_badge", "respond_decision", "manage_session", "manage_novel", "manage_history",
  "open_session", "close_session", "take_turn",
]);

/** Ordered lanes; every audit marker is still exposed separately, so none are hidden. */
export const LANES: readonly Lane[] = [
  { id: "parser", label: "Parser / run_command", scenario: true, fires: (t) => t.tool === "run_command" || t.markers.includes("command") },
  { id: "movement", label: "Scene movement", scenario: true, fires: (t) => t.effects.roomChanged },
  { id: "inventory", label: "Inventory / take", scenario: true, fires: (t) => t.effects.inventoryChanged },
  { id: "doors", label: "Doors / locks", scenario: true, fires: (t) => t.effects.doorsChanged },
  { id: "hazards", label: "Hazard annotations", scenario: true, fires: (t) => t.markers.some((m) => m.startsWith("hazard_")) },
  { id: "resources", label: "Survival resources / bundles", scenario: true, fires: (t) => t.markers.some((m) => RESOURCE_MARKERS.has(m)) },
  { id: "countdowns", label: "Countdown triggers / expiry", scenario: true, fires: (t) => t.tool === "manage_countdown" || t.markers.some((m) => m.startsWith("countdown_")) },
  { id: "persistence", label: "State persistence", scenario: true, fires: (t) => t.effects.persistedChanged },
  { id: "audit", label: "Audit chain", scenario: true, fires: (t) => t.auditDelta > 0 },
  { id: "combat", label: "Combat", scenario: false, fires: (t) => t.tool === "manage_combat" || t.markers.some((m) => /^(combat|roll_|damage|apply_condition|remove_condition)/.test(m)) },
  { id: "ruleset", label: "Ruleset lookup / mechanics", scenario: false, fires: (t) => t.tool === "manage_ruleset" || t.tool === "roll_dice" || t.tool === "search_rules" || t.tool === "core_mechanic" || t.tool.startsWith("lookup_") || /_roll_dice$|_search_rules$|_core_mechanic$|_lookup_/.test(t.tool) || /^resolve_/.test(t.tool) || t.markers.some((m) => m.startsWith("rule")) },
  { id: "belief", label: "Belief / evidence", scenario: false, fires: (t) => t.tool === "manage_belief" || t.markers.some((m) => /belief|evidence|verdict|divergence|world-in-motion|visib/.test(m)) },
  { id: "knowledge", label: "Knowledge index", scenario: false, fires: (t) => t.tool === "manage_knowledge" || t.markers.some((m) => /knowledge|explor/.test(m)) },
  { id: "authoring", label: "World / story authoring", scenario: false, fires: (t) => AUTHORING_TOOLS.has(t.tool) },
  { id: "diagnostics", label: "Diagnostics / verify", scenario: false, fires: (t) => t.tool === "manage_diagnostics" },
  { id: "session", label: "Session / badge / lifecycle", scenario: false, fires: (t) => SESSION_TOOLS.has(t.tool) },
];

export interface TurnAnomaly {
  code: string;
  detail: string;
}

export interface TurnChecks {
  result_ok: boolean;
  audit_expected: boolean;
  audit_ok: boolean;
  chain_ok: boolean;
  persistence_ok: boolean;
  effect_ok: boolean;
}

export interface TurnRecord {
  kind: "game" | "verification";
  turn: number;
  tool: string;
  action: string | null;
  args: Record<string, unknown>;
  label: string;
  ms: number;
  prefix: string;
  error_class: "ok" | "defect" | "denial";
  mcp_error: boolean;
  room: string | null;
  persisted_bytes: number;
  effects: TurnEffects;
  audit_delta: number;
  audit_entries: Array<{ tool: string; output_prefix: string; hash: string }>;
  markers: string[];
  fired: string[];
  idle: string[];
  checks: TurnChecks;
  anomalies: TurnAnomaly[];
}

export interface AnalyzeInput {
  kind: "game" | "verification";
  turn: number;
  tool: string;
  args: Record<string, unknown>;
  ms: number;
  prefix: string;
  errorClass: "ok" | "defect" | "denial";
  mcpError: boolean;
  before: NovelFeatures;
  after: NovelFeatures;
  persistedChanged: boolean;
  auditEntries: AuditRow[];
  chainAnomalies: string[];
  mutationClass: MutationClass;
  room: string | null;
  persistedBytes: number;
}

function displayLabel(tool: string, args: Record<string, unknown>): string {
  if (tool === "run_command" && typeof args.command === "string") return `${tool} "${args.command}"`;
  const action = typeof args.action === "string" ? args.action : null;
  return action ? `${tool} (${action})` : tool;
}

export function analyzeTurn(input: AnalyzeInput): TurnRecord {
  const { tool, args, mutationClass } = input;
  const anomalies: TurnAnomaly[] = [];
  const effects = diffEffects(input.before, input.after, input.persistedChanged);
  const markers = [...new Set(input.auditEntries.map((e) => e.tool))];
  const auditDelta = input.auditEntries.length;
  const mutationAuditDelta = input.auditEntries.filter((entry) => !BOOKKEEPING_AUDIT_TOOLS.has(entry.tool)).length;

  const resultOk = input.errorClass === "ok" && !input.mcpError && (input.prefix === "[OK]" || input.prefix === "[?]");
  if (!resultOk) {
    anomalies.push({ code: "result_not_ok", detail: `expected [OK] or raw JSON, got ${input.prefix} (${input.errorClass}${input.mcpError ? ", mcp_error" : ""})` });
  }

  const auditExpected = expectedAudit(tool, args, mutationClass);
  const auditOk = auditExpected ? mutationAuditDelta >= 1 : mutationAuditDelta === 0;
  if (auditExpected && mutationAuditDelta === 0) {
    anomalies.push({ code: "audit_missing", detail: "mutating call appended no audit entry" });
  } else if (!auditExpected && mutationAuditDelta > 0) {
    anomalies.push({ code: "unexpected_audit", detail: `read-only call appended ${mutationAuditDelta} audit entr${mutationAuditDelta === 1 ? "y" : "ies"}` });
  }
  for (const entry of input.auditEntries) {
    if (entry.outputPrefix.includes("BOUNDARY_VIOLATION")) {
      anomalies.push({ code: "boundary_violation", detail: `audit entry '${entry.tool}' ${entry.hash} is a boundary violation` });
    }
  }

  const chainOk = input.chainAnomalies.length === 0;
  for (const detail of input.chainAnomalies) {
    anomalies.push({ code: "audit_chain_break", detail });
  }

  const persistenceExpected = expectsPersistence(tool, args, mutationClass);
  let persistenceOk = true;
  if (persistenceExpected && !input.persistedChanged) {
    persistenceOk = false;
    anomalies.push({ code: "write_not_persisted", detail: "mutating call returned without changing the persisted Novel" });
  } else if (!persistenceExpected && mutationClass !== "unknown" && input.persistedChanged) {
    persistenceOk = false;
    anomalies.push({ code: "read_only_changed_state", detail: "read-only call changed the persisted Novel" });
  }

  const expected = expectedEffect(tool, args);
  const effectOk = expected ? expected.ok(effects) : true;
  if (expected && !effectOk) {
    anomalies.push({ code: `effect_missing:${expected.code}`, detail: `expected ${expected.code} effect was not observed in persisted state` });
  }

  const laneInput: LaneInput = { tool, args, effects, markers, auditDelta: mutationAuditDelta };
  const fired = LANES.filter((lane) => lane.fires(laneInput)).map((lane) => lane.id);
  const idle = LANES.filter((lane) => !fired.includes(lane.id)).map((lane) => lane.id);
  const action = typeof args.action === "string" ? args.action : null;

  return {
    kind: input.kind,
    turn: input.turn,
    tool,
    action,
    args,
    label: displayLabel(tool, args),
    ms: round1(input.ms),
    prefix: input.prefix,
    error_class: input.errorClass,
    mcp_error: input.mcpError,
    room: input.room,
    persisted_bytes: input.persistedBytes,
    effects,
    audit_delta: auditDelta,
    audit_entries: input.auditEntries.map((e) => ({ tool: e.tool, output_prefix: e.outputPrefix, hash: e.hash })),
    markers,
    fired,
    idle,
    checks: {
      result_ok: resultOk,
      audit_expected: auditExpected,
      audit_ok: auditOk,
      chain_ok: chainOk,
      persistence_ok: persistenceOk,
      effect_ok: effectOk,
    },
    anomalies,
  };
}

export interface LatencySummary {
  count: number;
  total: number;
  mean: number;
  p50: number;
  p95: number;
  p99: number;
  max: number;
}

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Nearest-rank percentiles over caller-supplied millisecond samples. */
export function summarizeLatency(values: number[]): LatencySummary {
  if (values.length === 0) return { count: 0, total: 0, mean: 0, p50: 0, p95: 0, p99: 0, max: 0 };
  const sorted = [...values].sort((a, b) => a - b);
  const pick = (p: number): number => {
    const rank = Math.min(sorted.length, Math.max(1, Math.ceil((p / 100) * sorted.length)));
    return sorted[rank - 1]!;
  };
  const total = values.reduce((sum, v) => sum + v, 0);
  return {
    count: values.length,
    total: round1(total),
    mean: round1(total / values.length),
    p50: round1(pick(50)),
    p95: round1(pick(95)),
    p99: round1(pick(99)),
    max: round1(sorted[sorted.length - 1]!),
  };
}

export interface LaneSummary {
  id: string;
  label: string;
  scenario: boolean;
  calls: number;
  status: "called" | "not-called";
}

export function summarizeLanes(turns: Array<{ fired: string[] }>): LaneSummary[] {
  return LANES.map((lane) => {
    const calls = turns.filter((turn) => turn.fired.includes(lane.id)).length;
    return {
      id: lane.id,
      label: lane.label,
      scenario: lane.scenario,
      calls,
      status: calls > 0 ? "called" : "not-called",
    };
  });
}

export interface ScenarioStep {
  tool: string;
  args: Record<string, unknown>;
  label?: string;
}

export interface VowWinCheck {
  name: string;
  state?: string;
  outcome_contains?: string;
  consequences_contains?: string;
  milestones_at_least?: number;
}

export interface CountdownWinCheck {
  name: string;
  present?: boolean;
  min_ticks?: number;
  max_ticks?: number;
}

export interface ScenarioWinSpec {
  description: string;
  terminal_beats?: string[];
  vows?: VowWinCheck[];
  inventory_contains?: string[];
  inventory_absent?: string[];
  countdowns?: CountdownWinCheck[];
  all_pcs_alive?: boolean;
}

export interface ScenarioFile {
  schema_version: 1;
  name: string;
  slug?: string;
  setup?: ScenarioStep[];
  turns: ScenarioStep[];
  win: ScenarioWinSpec;
}

export interface WinCheck {
  id: string;
  ok: boolean;
  detail: string;
}

export interface WinResult {
  description: string;
  passed: boolean;
  checks: WinCheck[];
}

function asObject(value: unknown, where: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`${where} must be an object`);
  return value as Record<string, unknown>;
}

function parseStep(raw: unknown, where: string): ScenarioStep {
  const obj = asObject(raw, where);
  if (typeof obj.tool !== "string" || obj.tool.trim().length === 0) throw new Error(`${where}.tool must be a non-empty string`);
  const args = obj.args === undefined ? {} : asObject(obj.args, `${where}.args`);
  if (obj.label !== undefined && typeof obj.label !== "string") throw new Error(`${where}.label must be a string`);
  return { tool: obj.tool.trim(), args, ...(typeof obj.label === "string" ? { label: obj.label } : {}) };
}

/** Validate and normalize a declarative scenario file (no content files in-repo). */
export function parseScenarioFile(raw: unknown): ScenarioFile {
  const root = asObject(raw, "scenario");
  if (root.schema_version !== 1) throw new Error("scenario.schema_version must be 1");
  if (typeof root.name !== "string" || root.name.trim().length === 0) throw new Error("scenario.name must be a non-empty string");
  if (root.slug !== undefined && (typeof root.slug !== "string" || !root.slug.trim())) throw new Error("scenario.slug must be a non-empty string when present");
  const setup = root.setup === undefined ? [] : root.setup;
  if (!Array.isArray(setup)) throw new Error("scenario.setup must be an array");
  if (!Array.isArray(root.turns) || root.turns.length === 0) throw new Error("scenario.turns must be a non-empty array");
  const winObj = asObject(root.win, "scenario.win");
  if (typeof winObj.description !== "string" || !winObj.description.trim()) throw new Error("scenario.win.description must be a non-empty string");
  const win = winObj as unknown as ScenarioWinSpec;
  const hasCheck =
    (Array.isArray(win.terminal_beats) && win.terminal_beats.length > 0) ||
    (Array.isArray(win.vows) && win.vows.length > 0) ||
    (Array.isArray(win.inventory_contains) && win.inventory_contains.length > 0) ||
    (Array.isArray(win.inventory_absent) && win.inventory_absent.length > 0) ||
    (Array.isArray(win.countdowns) && win.countdowns.length > 0) ||
    win.all_pcs_alive === true;
  if (!hasCheck) throw new Error("scenario.win declares no checks");
  return {
    schema_version: 1,
    name: root.name.trim(),
    ...(typeof root.slug === "string" ? { slug: root.slug.trim() } : {}),
    setup: setup.map((step, i) => parseStep(step, `scenario.setup[${i}]`)),
    turns: root.turns.map((step, i) => parseStep(step, `scenario.turns[${i}]`)),
    win,
  };
}

function inventoryNames(novel: any): string[] {
  const names: string[] = [];
  for (const entity of Object.values(novel?.entities ?? {}) as any[]) {
    for (const item of entity?.inventory ?? []) names.push(String(item?.name ?? item).toLowerCase());
  }
  return names;
}

function listOf(value: unknown): any[] {
  if (Array.isArray(value)) return value;
  if (value && typeof value === "object") return Object.values(value);
  return [];
}

/** Evaluate a scenario's declared win conditions against the persisted Novel. */
export function evaluateWin(spec: ScenarioWinSpec, novel: any): WinResult {
  const checks: WinCheck[] = [];
  if (spec.terminal_beats && spec.terminal_beats.length > 0) {
    const wanted = spec.terminal_beats.map((b) => b.toLowerCase());
    const beats = listOf(novel?.story_beats).map((b: any) => String(b?.beat ?? "").toLowerCase());
    const hit = beats.find((b) => wanted.includes(b));
    checks.push({
      id: "terminal_beat",
      ok: hit !== undefined,
      detail: hit ? `terminal beat '${hit}' recorded` : `story beats [${beats.join(", ") || "none"}] contain none of [${spec.terminal_beats.join(", ")}]`,
    });
  }
  for (const check of spec.vows ?? []) {
    const vow = listOf(novel?.vows).find((v: any) => String(v?.name ?? "").toLowerCase() === check.name.toLowerCase());
    const stateOk = vow !== undefined && String(vow.state ?? "") === (check.state ?? "resolved");
    const outcomeOk = check.outcome_contains === undefined || (vow !== undefined && String(vow.outcome ?? "").includes(check.outcome_contains));
    const consequenceOk =
      check.consequences_contains === undefined ||
      (vow !== undefined && String(vow.consequences ?? "").includes(check.consequences_contains));
    const milestoneOk = check.milestones_at_least === undefined || (vow !== undefined && Number(vow.milestones ?? 0) >= check.milestones_at_least);
    const ok = stateOk && outcomeOk && consequenceOk && milestoneOk;
    checks.push({
      id: `vow:${check.name}`,
      ok,
      detail: vow
        ? `state=${vow.state ?? "?"} milestones=${vow.milestones ?? 0} outcome=${JSON.stringify(vow.outcome ?? null)}`
        : `vow '${check.name}' not present`,
    });
  }
  if (spec.inventory_contains && spec.inventory_contains.length > 0) {
    const owned = inventoryNames(novel);
    const missing = spec.inventory_contains.filter((n) => !owned.includes(n.toLowerCase()));
    checks.push({
      id: "inventory_contains",
      ok: missing.length === 0,
      detail: missing.length === 0 ? `carrying [${spec.inventory_contains.join(", ")}]` : `missing [${missing.join(", ")}]; carrying [${owned.join(", ") || "none"}]`,
    });
  }
  if (spec.inventory_absent && spec.inventory_absent.length > 0) {
    const owned = inventoryNames(novel);
    const present = spec.inventory_absent.filter((n) => owned.includes(n.toLowerCase()));
    checks.push({
      id: "inventory_absent",
      ok: present.length === 0,
      detail: present.length === 0 ? `not carrying [${spec.inventory_absent.join(", ")}]` : `unexpectedly carrying [${present.join(", ")}]`,
    });
  }
  for (const check of spec.countdowns ?? []) {
    const cd = listOf(novel?.countdowns).find((c: any) => String(c?.name ?? c?.key ?? "").toLowerCase() === check.name.toLowerCase());
    let ok: boolean;
    let detail: string;
    if (check.present === false) {
      ok = cd === undefined;
      detail = cd ? `countdown '${check.name}' is still present at ${cd.ticks}/${cd.total}` : `countdown '${check.name}' is absent`;
    } else if (!cd) {
      ok = false;
      detail = `countdown '${check.name}' not present`;
    } else {
      const minOk = check.min_ticks === undefined || Number(cd.ticks) >= check.min_ticks;
      const maxOk = check.max_ticks === undefined || Number(cd.ticks) <= check.max_ticks;
      ok = minOk && maxOk;
      detail = `countdown '${check.name}' ticks=${cd.ticks}/${cd.total}`;
    }
    checks.push({ id: `countdown:${check.name}`, ok, detail });
  }
  if (spec.all_pcs_alive === true) {
    const pcs = Object.values(novel?.entities ?? {}) as any[];
    const dead = pcs.filter((e) => !pcAlive(e)).map((e) => String(e?.name ?? e?.id ?? "?"));
    checks.push({
      id: "all_pcs_alive",
      ok: pcs.length > 0 && dead.length === 0,
      detail: pcs.length === 0 ? "no entities present" : dead.length === 0 ? `${pcs.length} PC(s) alive` : `dead: ${dead.join(", ")}`,
    });
  }
  return { description: spec.description, passed: checks.every((c) => c.ok), checks };
}
