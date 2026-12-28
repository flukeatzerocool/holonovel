// shared-helpers.ts — host helpers shared across core and tool modules.
//
// Functions used by both core/server-helpers.ts and the split tool modules live
// here so neither side imports the other (cycle removal, G). Pure or host-state
// backed: this module never imports index.ts, server-helpers.ts, or a tool
// module.

import * as fs from "fs";
import * as path from "path";
import { __dirname, __set_discoveryPendingCall, __set_surfaceOverrideCount, __set_surfaceRegistryCache, discoveryPendingCall, eventHub, GM_ONLY_TOOLS, knowledgeTools, packagePrompts, PLAYER_ONLY_TOOLS, registeredPackageSlugs, relationshipLorePrompts, relationshipMarkers, rulesets, selectionTelemetry, state, surfaceOverrideCount, surfaceRegistryCache, SurfaceRegistry, toolRegistry, worldReactivityOverride } from "./host-state.js";
import { configBool, configEnum, configInt } from "./config.js";
import { getBadge } from "./server.js";
import { AUDIT_CAP_CORRECTIVE, type Badge, type NovelEntity, type NovelState, type NpcState, type WorldChange } from "./state.js";
import { SURFACE_GLOBALS, toolGroups as surfaceToolGroups } from "./surface-projection.js";
import { retiredAliasRefusal } from "./surface-aliases.js";
import { validateParams } from "./param-contract.js";
import { badgeRefusalFor, toolObserverVisible, actionKey } from "./badge-gate.js";
import { appendsAuditEntry, capacityRefusal, AUDIT_CAP_EXEMPT_ACTIONS } from "./audit-gate.js";
import { expandMacros } from "./macros.js";
import { capRefusal } from "./limits.js";
import { assembleMemorySection, claimChainKey, deriveValidityWindows, eventState, playerProjection, selectForBriefing, type ReinforcementEntry, type SubjectiveMemoryRecord, type ValidityWindow } from "./subjective.js";
import { buildAliases, checkRecord, projectTruthFacts, type DivergenceResult } from "./divergence.js";
import { compileKernel, renderWhoTheyAre } from "./identity.js";
import { presentEntityIds, sessionsSince } from "./scene-ledger.js";
import { fingerprintItems } from "./semantic.js";
import { fingerprintGraph } from "./graph.js";


export type DeclaredStatus = (typeof DECLARED_STATUSES)[number];

export const DECLARED_STATUSES = ["OK", "NEED_INPUT", "WARNING", "PARTIAL", "ERROR"] as const;

export function classifyStatus(text: string): DeclaredStatus {
  const first = text.split("\n").find((line) => line.trim().length > 0) ?? "";
  for (const status of ["WARNING", "PARTIAL", "NEED_INPUT", "ERROR"] as const) {
    if (first.trimStart().startsWith(`[${status}]`)) return status;
  }
  return "OK";
}

export type GuardRefusal = { content: { type: "text"; text: string }[]; isError: true; structuredContent: Record<string, any> }

export function dispatcherRefusal(code: string, text: string): GuardRefusal {
  const action = text.match(/Next:\s*(.+)$/i)?.[1]?.trim()
    ?? text.match(/(Use .+)$/)?.[1]?.trim()
    ?? CORRECTIVE_ACTIONS[code]
    ?? null;
  const body = text.replace(/^\s*\[ERROR\]\s*\[[A-Z_]+\]\s*/, "").trim();
  return {
    content: [{ type: "text", text }],
    isError: true,
    structuredContent: structured("ERROR", body, { category: code, corrective_action: action }),
  };
}

export function capacityRefusalFor(name: string, args: Record<string, any>): string | null {
  const novel = state.activeNovel;
  if (!novel || !state.auditLogAtCapacity(novel)) return null;
  const annotations = toolRegistry.get(name)?.config.annotations;
  if (!appendsAuditEntry(surfaceRegistry(), name, args, annotations)) return null;
  if (AUDIT_CAP_EXEMPT_ACTIONS.has(actionKey(name, args))) return null;
  if (name === "respond_decision" && (novel.pending_workflow?.decision ?? "").startsWith("compress_audit:")) return null;
  return capacityRefusal(state.auditLogCapacity(), AUDIT_CAP_CORRECTIVE);
}

export function packageSlugForTool(name: string): string | undefined {
  for (const slug of registeredPackageSlugs) {
    if (name.startsWith(`${slug}_`)) return slug;
  }
  return undefined;
}

export function packageToolVisible(name: string): boolean {
  const slug = packageSlugForTool(name);
  return slug === undefined
    || (rulesets.isInstalled(slug) && !rulesets.toolsHiddenPendingRestart(slug));
}

export function packagePromptList(): Array<{ name: string; title: string; description: string }> {
  return [...packagePrompts.entries()]
    .map(([name, entry]) => ({
      name,
      title: entry.prompt.title ?? name,
      description: `Ruleset prompt from ${entry.slug}.`,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export const PERSISTENCE_CATEGORY_TOKENS: Array<{ category: string; directive: string; tool: string }> = [
  { category: "event-log", directive: "manage_diagnostics (action: event)", tool: "manage_diagnostics (event)" },
  { category: "belief/evidence", directive: "manage_belief (action: evidence)", tool: "manage_belief (admit/perception_record/subjective_record)" },
  { category: "identity", directive: "manage_identity (action: accept)", tool: "manage_identity (accept)" },
  { category: "causal-state", directive: "manage_causality (action: causal_propose)", tool: "manage_causality (causal_propose)" },
  { category: "corpus", directive: "manage_corpus (action: corpus_register)", tool: "manage_corpus (corpus_register)" },
  { category: "agent-task", directive: "manage_agent (action: create)", tool: "manage_agent (create)" },
  { category: "perception", directive: "manage_belief (action: perception_record)", tool: "manage_belief (admit/perception_record/subjective_record)" },
  { category: "subjective-memory", directive: "manage_belief (action: subjective_record)", tool: "manage_belief (admit/perception_record/subjective_record)" },
];

export interface OutputPayload { text: string; pointer: string; badge: Badge }

export const outputStore: Map<string, OutputPayload> = new Map();

export function outputReadable(payload: OutputPayload): boolean {
  const badge = getBadge();
  return badge === "none" || badge === payload.badge;
}

export const CORRECTIVE_ACTIONS: Record<string, string> = {
  NOT_FOUND: "Check the name or id for typos, or list valid values with help.",
  INVALID_INPUT: "Supply a valid value for every required parameter.",
  STATE_CONFLICT: "Resolve the conflicting state before retrying.",
  FORBIDDEN: "Switch badges with set_badge to gain access, or use a permitted tool.",
  RULE_VIOLATION: "Choose an action the rules permit.",
  AMBIGUOUS: "Disambiguate by supplying the full name.",
  UNIMPLEMENTED: "This operation is not supported by the current ruleset host.",
};

export function parseValidValues(text: string): string[] | null {
  const match = text.match(/Valid values:\s*([^\n]+)/);
  if (!match) return null;
  const rawList = match[1].replace(/\.\s*$/, "").trim();
  if (!rawList) return null;
  const values = rawList.split(",").map((value) => value.trim().replace(/…$/, "").trim()).filter(Boolean);
  return values.length > 0 ? values : null;
}

export function structured(status: string, text: string, extra?: Record<string, any>) {
  const fields: Record<string, any> = { status, text, ...(extra ?? {}) };
  const g = groundingSet();
  if (g) fields.grounding = g;
  return fields;
}

export function groundingSet(): Record<string, any> | undefined {
  if (!narrationValidationOn()) return undefined;
  const novel = state.activeNovel;
  if (!novel) return undefined;
  return {
    entities: [...novel.entities.keys()],
    npcs: [...novel.npcs.keys()],
    scene: novel.scene_description ?? null,
    rooms: novel.world.rooms.size,
    things: novel.world.things.size,
  };
}

export function clampOptionLabel(raw: string): string {
  const label = raw.replace(/[`*_]/g, "").replace(/[.\s]+$/, "").trim();
  return label.length > 60 ? `${label.slice(0, 57)}...` : label;
}

export function kebabOptionValue(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[`*_]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function parseDecisionOptions(text: string): Array<{ value: string; label: string }> {
  const parsed: Array<{ value: string; label: string }> = [];
  const seen = new Set<string>();
  const push = (value: string, label: string) => {
    const v = value.trim() === "" ? "" : kebabOptionValue(value);
    if (v === "" || v === "cancel" || seen.has(v)) return;
    seen.add(v);
    parsed.push({ value: v, label: clampOptionLabel(label) });
  };
  for (const m of text.matchAll(/\*\*([^*\n]+)\*\*\s*[—–-]\s*([^\n:]+)/g)) {
    push(m[1], m[2]);
  }
  const line = text.match(/(?:Options|Classes):\s*([^\n]+)/);
  if (line) {
    for (const raw of line[1].split(",").map((s) => s.trim()).filter(Boolean)) {
      const pair = raw.match(/^([^(]+?)\s*\((.+)\)\.?$/);
      push(pair ? pair[1] : raw, pair ? pair[2] : raw);
    }
  }
  const capped = parsed.slice(0, 23);
  capped.push({ value: "", label: "(free-text)" });
  capped.push({ value: "cancel", label: "Cancel" });
  return capped;
}

export function buildMacroContext() {
  const novel = state.activeNovel;
  const entity = state.getActiveEntity();
  const countdowns: Record<string, { remaining: number; total: number; scope?: string; direction?: string }> = {};
  if (novel) {
    for (const [name, cd] of novel.countdowns) {
      countdowns[name] = { remaining: cd.ticks, total: cd.total, scope: cd.scope, direction: cd.direction };
    }
  }
  return {
    entityName: entity?.name,
    sceneCurrent: novel?.scene_description,
    sceneLocation: novel?.scene_location,
    sceneTimeOfDay: novel?.scene_time_of_day,
    sceneAtmosphere: novel?.scene_atmosphere,
    sceneType: novel?.scene_type?.join(", "),
    countdowns,
    novelSlug: novel?.slug,
    badgeActive: novel?.badge ?? undefined,
    partySize: novel ? novel.entities.size : undefined,
    currentRoom: entity?.current_room ?? undefined,
    worldRoomCount: novel ? novel.world.rooms.size : undefined,
    worldThingCount: novel ? novel.world.things.size : undefined,
  };
}

export function needInput(text: string) {
  const expanded = expandMacros(text, buildMacroContext());
  return { content: [{ type: "text" as const, text: `[NEED_INPUT] ${expanded}` }], structuredContent: structured("NEED_INPUT", expanded, { options: parseDecisionOptions(expanded) }) };
}

export function ok(text: string) {
  const expanded = expandMacros(text, buildMacroContext());
  return { content: [{ type: "text" as const, text: `[OK] ${expanded}` }], structuredContent: structured("OK", expanded) };
}

export function okWith(text: string, fields: Record<string, any>) {
  const expanded = expandMacros(text, buildMacroContext());
  return { content: [{ type: "text" as const, text: `[OK] ${expanded}` }], structuredContent: structured("OK", expanded, fields) };
}

export function err(code: string, msg: string, correctiveAction?: string) {
  const expanded = expandMacros(msg, buildMacroContext());
  const action = correctiveAction ?? CORRECTIVE_ACTIONS[code];
  const text = action ? `[ERROR] [${code}] ${expanded}\nCorrective action: ${action}` : `[ERROR] [${code}] ${expanded}`;
  const values = parseValidValues(expanded);
  return {
    content: [{ type: "text" as const, text }],
    isError: true as const,
    structuredContent: structured("ERROR", expanded, { category: code, corrective_action: action ?? null, ...(values ? { values } : {}) }),
  };
}

export function capGuard(group: string, current: number) {
  const r = capRefusal(group, current);
  if (!r) return null;
  const detail = r.max === 0
    ? `${r.group} is disabled (configured maximum 0).`
    : `${r.group} at maximum (${r.current}/${r.max}).`;
  return err("STATE_CONFLICT", detail);
}

export function countdownDisplay(cd: { ticks: number; total?: number; clock_type?: string }): string {
  if (cd.clock_type === "mission") {
    if (cd.total && cd.ticks >= cd.total) return "filled";
    return `${cd.ticks}/${cd.total ?? "?"}`;
  }
  return `${cd.ticks} remaining`;
}

export function guidanceProfile(): "full" | "lean" { return (process.env.TTRPG_GUIDANCE_PROFILE ?? "full") === "lean" ? "lean" : "full"; }

export function antiSlopFor(badge: string): string {
  const rows = APPENDIX_J_ANTI_SLOP.filter((r) => r.scope === "Both" || r.scope === (badge === "game_master" ? "GM" : "Player"));
  if (rows.length === 0) return "";
  return rows.map((r) => `- [anti-slop] [${r.severity}] ${r.pattern}: ${r.forbidden} → ${r.correct}`).join("\n");
}

export const APPENDIX_J_ANTI_SLOP: Array<{ scope: string; severity: string; pattern: string; forbidden: string; correct: string }> = [
  { scope: "GM", severity: "Soft", pattern: "Purple prose", forbidden: "Over-ornamented description burying detail", correct: "Concrete, sensory, actionable — \"The hall is old. Cracked pillars.\"" },
  { scope: "GM", severity: "Soft", pattern: "Negation framing", forbidden: "Describing by what is absent (\"you don't see…\")", correct: "Describing what is present (\"The corridor is still. Dust settles.\")" },
  { scope: "GM", severity: "Soft", pattern: "Rushing to closure", forbidden: "Resolving all tension in one response", correct: "Ending on an image or choice, not a resolution" },
  { scope: "GM", severity: "Hard", pattern: "Declaring player actions", forbidden: "Narrating what a PC thinks, feels, or decides", correct: "Describing the world; letting the player react" },
  { scope: "Player", severity: "Hard", pattern: "Establishing world facts", forbidden: "Declaring what exists as established truth", correct: "Asking whether elements exist" },
  { scope: "Player", severity: "Hard", pattern: "Assuming outcomes", forbidden: "Narrating results before adjudication", correct: "Describing intent and attempt, waiting for resolution" },
  { scope: "Player", severity: "Hard", pattern: "Declaring NPC reactions", forbidden: "Stating how an NPC responds", correct: "Laying out reasoning, waiting for GM response" },
  { scope: "GM", severity: "Soft", pattern: "Echoing", forbidden: "Restating player action without adding new information", correct: "Advancing the scene with new sensory detail or consequence" },
  { scope: "GM", severity: "Soft", pattern: "Passive voice dominance", forbidden: "Describing events without engaging player agency", correct: "Centering the player's senses or actions" },
  { scope: "GM", severity: "Soft", pattern: "Motif repetition", forbidden: "Reusing the same adjective or descriptive template", correct: "Varying sensory register between responses" },
  { scope: "GM", severity: "Hard", pattern: "Constraint forgetting", forbidden: "Narrating in contradiction of established scene state", correct: "Checking active scene state and conditions before narrating" },
  { scope: "Both", severity: "Soft", pattern: "Meta-commentary leakage", forbidden: "Breaking character with out-of-character commentary", correct: "Staying in the narrative register; reserving OOC for explicit markers" },
  { scope: "GM", severity: "Hard", pattern: "State and counter leakage", forbidden: "Stating counters, dials, tick totals, resource numbers, dispositions, inventory lists, exit lists, or tool output in narrative prose", correct: "Rendering state as sensory consequence — the flame shortens, the cold deepens — and keeping any permitted numeric status on a separate line" },
  { scope: "GM", severity: "Hard", pattern: "Unrevealed place naming", forbidden: "Naming a floor, room, or destination the character has not entered or been told about", correct: "Describing only what the character can perceive or has learned; let the map reveal itself on arrival" },
  { scope: "GM", severity: "Hard", pattern: "Theme labeling", forbidden: "Naming an authorial theme or allegory (a sin, a virtue, an act label) in the fiction", correct: "Rendering the concrete detail and letting the reader infer the theme" },
  { scope: "GM", severity: "Soft", pattern: "Voice homogeneity", forbidden: "Giving every NPC the same clipped, aphoristic cadence", correct: "Distinguishing speakers by syntax, diction, and what each refuses to say" },
];

export function applyPromptBudget(text: string): string {
  const budget = briefingBudget();
  if (text.length <= budget) return text;
  const level = text.includes("\n### ") ? "###" : text.includes("\n## ") ? "##" : null;
  if (!level) {
    const marker = "\n\n[truncated — full content: guidance://current]";
    return text.slice(0, Math.max(0, budget - marker.length)) + marker;
  }
  const sections = text.split(new RegExp(`\\n(?=${level} )`));
  const headerRe = new RegExp(`^${level} ([^\\n]+)`);
  let kept = "";
  for (const section of sections) {
    const header = section.match(headerRe)?.[1]?.toLowerCase() ?? "";
    const required = [...NEVER_TRUNCATED].some((n) => header.includes(n));
    if (required || kept.length + section.length <= budget) {
      kept += kept ? "\n" : "";
      kept += section;
    } else {
      const slug = header.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
      kept += `\n${level} ${header.charAt(0).toUpperCase() + header.slice(1)} [truncated — full content: guidance://${slug || "current"}]`;
    }
  }
  return kept;
}

export const briefingBudget = (): number =>
  configInt("TTRPG_MAX_BRIEFING_TOKENS", configInt("TTRPG_PROMPT_BUDGET", 16000));

export const NEVER_TRUNCATED = new Set(["badge boundary", "turn handoff", "play loop", "state persistence", "state_ledger", "persistence tools", "player signals"]);

export function badgeLabel(badge: Badge): string {
  if (badge === "none") return "Editor";
  return badge;
}

export function raiseWorkflow(
  novel: any,
  spec: { decision: string; question: string; options?: string[]; snapshot?: any; payload?: any; creation?: any },
) {
  const pending: any = {
    decision: spec.decision,
    question: spec.question,
    snapshot: spec.snapshot === undefined ? state.captureWorkflowSnapshot(novel) : spec.snapshot,
  };
  if (spec.options) pending.options = spec.options;
  if (spec.payload !== undefined) pending.payload = spec.payload;
  if (spec.creation !== undefined) pending.creation = spec.creation;
  novel.pending_workflow = pending;
  state.saveNovel(novel);
  return needInput(spec.question);
}

export function recordNpcAppearance(novel: NovelState, npc: NpcState): boolean {
  const sceneKey = (novel.scene_description ?? "").trim().slice(0, 120) || "(no scene)";
  if (!npc.appearance_scenes) npc.appearance_scenes = [];
  const scenes = npc.appearance_scenes;
  if (scenes.includes(sceneKey)) return false;
  scenes.push(sceneKey);
  if (scenes.length > 50) scenes.shift();
  const now = new Date().toISOString();
  npc.appearance_count = (npc.appearance_count ?? 0) + 1;
  npc.first_seen = npc.first_seen ?? now;
  npc.last_seen = now;
  const sessionId = novel.active_session_id ?? `session-${novel.metadata.session_count || 1}`;
  if (!npc.appearance_sessions) npc.appearance_sessions = [];
  const sessions = npc.appearance_sessions;
  if (!sessions.includes(sessionId)) sessions.push(sessionId);
  if (sessions.length > 50) sessions.shift();
  return true;
}

export function npcDepthMarker(novel: NovelState, npc: NpcState): string {
  const count = npc.appearance_count ?? 0;
  const sessions = (npc.appearance_sessions ?? []).length;
  const gap = sessionsSince(novel, npc.last_seen);
  if (gap !== null && gap >= 5) return " [distant]";
  if (count >= 10) return ` [campaign] — ${count} appearances across ${sessions} session${sessions === 1 ? "" : "s"}`;
  if (count >= 3) return ` [recurring] — ${count} appearances across ${sessions} session${sessions === 1 ? "" : "s"}`;
  return "";
}

export function rosterListingFields(entry: { stats?: Record<string, any> }): Record<string, string | number> {
  const stats = entry.stats ?? {};
  const out: Record<string, string | number> = {};
  const race = stats.species ?? stats.race;
  if (typeof race === "string" && race) out.race = race;
  const klass = stats.class ?? stats.class_name;
  if (typeof klass === "string" && klass) out.class = klass;
  else if (Array.isArray(stats.classes) && stats.classes.length > 0) {
    const label = stats.classes.map((c: any) => (typeof c === "string" ? c : c?.name)).filter(Boolean).join(" / ");
    if (label) out.class = label;
  }
  const level = stats.level;
  if (typeof level === "number") out.level = level;
  return out;
}

export function entityHp(entity: NovelEntity): { hp?: number; max_hp?: number } {
  const stats = (entity.stats ?? {}) as Record<string, any>;
  const hp = [stats.hp, stats.current_hp, stats.hit_points].find((v) => typeof v === "number");
  const maxHp = [stats.max_hp, stats.hp_max, stats.max_hit_points].find((v) => typeof v === "number");
  const out: { hp?: number; max_hp?: number } = {};
  if (typeof hp === "number") out.hp = hp;
  if (typeof maxHp === "number") out.max_hp = maxHp;
  return out;
}

export function composeNpcMemorySection(novel: NovelState, npc: any): string {
  const m = npc.memory;
  const lines: string[] = ["## NPC Memory"];
  if (m) {
    const contactCount = Object.keys(m.contacts ?? {}).length;
    const stress = (m.stress_markers ?? []).length;
    lines.push(stress > 0
      ? `${npc.name} is on edge (${stress} stress mark${stress === 1 ? "" : "s"}, disposition ${npc.disposition ?? "neutral"}).`
      : `${npc.name} is currently ${npc.disposition ?? "neutral"} toward the party.`);
    if ((m.last_3_interactions ?? []).length > 0) {
      for (const i of m.last_3_interactions.slice(-3)) lines.push(`- ${i.summary} (with ${i.entity})`);
    } else if (contactCount === 0) {
      lines.push(`No prior contact — ${npc.name} has not met the party.`);
    }
    const known = Object.entries(m.contacts ?? {}).slice(0, 4) as Array<[string, any]>;
    for (const [entityName, contact] of known) {
      const caps = contact.apparent_capabilities ?? [];
      const relationship = contact.relationship ?? contact.last_disposition ?? "neutral";
      lines.push(`- ${entityName}: ${relationship}, ${contact.encounters} contact(s)${caps.length > 0 ? `; observed: ${caps.slice(0, 6).join(", ")}` : ""}`);
    }
    if ((m.goals ?? []).length > 0) lines.push(`Goals: ${m.goals.join("; ")}`);
  } else {
    lines.push(`${npc.name} has no recorded interactions.`);
  }
  const core = npc?.mind?.identity_core;
  if (Array.isArray(core) && core.length > 0) lines.push(`Identity core: ${core.join("; ")}`);
  const shared = npc?.mind?.shared_notes;
  if (Array.isArray(shared) && shared.length > 0) lines.push(`Shared notes: ${shared.join("; ")}`);
  const identity = npcIdentitySummary(novel, npc.id);
  if (identity) lines.push(`Identity (v${identity.version}):\n${identity.summary}`);
  return `\n\n${lines.join("\n")}`;
}

export function npcIdentitySummary(novel: NovelState, npcId: string): { version: number; summary: string } | null {
  const identity = knowledgeTools.identityFor(npcId);
  if (!identity || identity.facets.length === 0) return null;
  const kernel = compileKernel(identity);
  const log = novel.event_log ?? [];
  const at = log.length > 0 ? log[log.length - 1].at : null;
  const summary = renderWhoTheyAre(kernel, { badge: "game_master", at });
  if (summary === "[No identity facets to state.]") return null;
  return { version: kernel.identity_version, summary };
}

export function memoryScoreInputs(novel: NovelState): {
  latestOrdinal: number;
  logLength: number;
  reinforcements: ReinforcementEntry[];
  decayHalfLife: number;
  reinforcementBonus: number;
  reinforcementMax: number;
} {
  const log = novel.event_log ?? [];
  return {
    latestOrdinal: log.length > 0 ? log[log.length - 1].ordinal : 0,
    logLength: log.length,
    reinforcements: novel.subjective_reinforcement ?? [],
    decayHalfLife: configInt("TTRPG_SUBJECTIVE_MEMORY_DECAY_HALFLIFE", 200),
    reinforcementBonus: configInt("TTRPG_SUBJECTIVE_MEMORY_REINFORCEMENT_BONUS", 25),
    reinforcementMax: configInt("TTRPG_SUBJECTIVE_MEMORY_REINFORCEMENT_MAX", 6),
  };
}

export function windowAwareVerdict(
  novel: NovelState,
  record: SubjectiveMemoryRecord,
  result: DivergenceResult,
  windows: Map<string, ValidityWindow>,
): DivergenceResult {
  const window = windows.get(record.id);
  if (!window || window.valid_until === null) return result;
  const successor = (novel.subjective_memory ?? []).find(
    (r) => r.id !== record.id && r.event_ordinal === window.valid_until && claimChainKey(r) === claimChainKey(record),
  );
  if (!successor) return result;
  if (
    successor.claim.object !== record.claim.object &&
    (result.verdict === "confirmed" || result.verdict === "conflated")
  ) {
    return { ...result, verdict: "displaced", reason: "the derived validity window closed with a later disagreeing claim" };
  }
  return result;
}

export function composeSubjectiveMemorySection(novel: NovelState, badge: string): string {
  const isGM = badge === "game_master" || badge === "none";
  if (!isGM && badge !== "player") return "";
  const maxRecords = configInt("TTRPG_SUBJECTIVE_MEMORY_BRIEFING_MAX", 5);
  const budgetTokens = configInt("TTRPG_SUBJECTIVE_MEMORY_BRIEFING_TOKENS", 800);
  const inputs = memoryScoreInputs(novel);
  const retained = new Set((novel.event_log ?? []).map((e) => e.ordinal));
  const marker = (omitted: number) => `[truncated] ${omitted} memories omitted at budget`;
  const evictedTag = (r: SubjectiveMemoryRecord) =>
    eventState(r.event_ordinal, retained) === "evicted" ? ` [evicted #${r.event_ordinal}]` : "";
  if (badge === "player") {
    const activeId = state.getActiveEntity()?.id;
    if (!activeId) return "";
    const pool = selectForBriefing(novel.subjective_memory ?? [], new Set([activeId]), inputs)
      .filter((r) => r.disclosure !== "secret");
    const assembled = assembleMemorySection(
      pool,
      (r) => {
        const projected = playerProjection(r);
        if (!projected) return { text: "" };
        if (projected.disclosure === "open") {
          const claim = `${projected.claim.subject} ${projected.claim.predicate} ${projected.claim.object}`.trim();
          return {
            text: `- [${projected.origin}] ${projected.entity_id}: ${projected.gist}${claim ? ` (claims: ${claim})` : ""}${projected.felt_then ? ` (felt ${projected.felt_then})` : ""}`,
            suffix: evictedTag(projected),
          };
        }
        return { text: `- [guarded] ${projected.entity_id}: ${projected.gist}`, suffix: evictedTag(projected) };
      },
      { maxRecords, budgetTokens, marker },
    );
    if (assembled.lines.length === 0) return "";
    return `\n\n## Subjective Memory\n${assembled.lines.join("\n")}`;
  }
  const present = new Set<string>(presentEntityIds(novel) ?? novel.entities.keys());
  const sceneLoc = (novel.scene_location ?? "").toLowerCase();
  if (sceneLoc) {
    for (const npc of novel.npcs.values()) {
      if ((npc.room_id ?? "").toLowerCase() === sceneLoc || (npc.location ?? "").toLowerCase() === sceneLoc) {
        present.add(npc.id);
      }
    }
  }
  if (present.size === 0) return "";
  const pool = selectForBriefing(novel.subjective_memory ?? [], present, inputs);
  if (pool.length === 0) return "";
  const facts = projectTruthFacts(novel);
  const alias = buildAliases(novel);
  const windows = deriveValidityWindows(novel.subjective_memory ?? []);
  const assembled = assembleMemorySection(
    pool,
    (r) => {
      const tag = r.disclosure === "open" ? r.origin : `${r.origin}, ${r.disclosure}`;
      const text = `- [${tag}] ${r.entity_id}: ${r.gist}${r.felt_then ? ` (felt ${r.felt_then})` : ""}`;
      const result = windowAwareVerdict(novel, r, checkRecord(r, facts, novel, alias), windows);
      const divergence = result.verdict !== "confirmed" && result.verdict !== "unverifiable"
        ? ` [divergence: ${result.verdict.split("_").join(" ")}]`
        : "";
      return { text, suffix: divergence + evictedTag(r) };
    },
    { maxRecords, budgetTokens, marker },
  );
  return `\n\n## Subjective Memory\n${assembled.lines.join("\n")}`;
}

export function composeCampaignMemorySection(novel: NovelState, badge: string): string {
  const facts = novel.campaign_memory ?? [];
  const isGM = badge === "game_master" || badge === "none";
  const bible = isGM && (novel.compression_ladder?.campaign?.source_refs?.length ?? 0) > 0
    ? novel.compression_ladder!.campaign!.text
    : "";
  if (facts.length === 0 && !bible) return "";
  const maxFacts = configInt("TTRPG_CAMPAIGN_MEMORY_MAX_FACTS", 10);
  const visible = isGM ? facts : facts.filter((f) => (f.badge_scope === "shared" || f.badge_scope === "discovered"));
  const lines = visible.slice(-maxFacts).map((f) => {
    const tag = f.badge_scope === "discovered" ? " [discovered]" : "";
    return `- [${f.category}] ${f.text}${tag}`;
  });
  const blocks = [lines.join("\n"), bible].filter(Boolean);
  if (blocks.length === 0) return "";
  return `\n\n## Campaign Memory\n${blocks.join("\n")}`;
}

export function availableActionsSection(novel: NovelState): string[] {
  const entity = state.getActiveEntity();
  const badge = getBadge();
  const isGM = badge === "game_master" || badge === "none";
  const sceneTypes = novel.scene_type ?? [];
  const actions: string[] = [];
  if (novel.combat?.active || sceneTypes.includes("combat")) {
    if (isGM) actions.push("manage_combat (action: advance — resolve the round)");
    actions.push("resolve an attack or skill check for the active entity");
  }
  if (sceneTypes.includes("social")) {
    actions.push("resolve a persuasion, deception, or intimidation check with a present NPC");
    if (isGM) {
      actions.push("manage_staging (action: next_speaker — pick the next NPC speaker)");
      actions.push("manage_relationship (action: set — record a social outcome)");
    }
  }
  if (sceneTypes.includes("exploration") || (sceneTypes.length === 0 && !novel.combat?.active && (isGM || !novel.ruleset))) {
    actions.push("run_command (action: execute, \"look\")");
    actions.push("run_command (action: execute, \"go <direction>\")");
    actions.push("run_command (action: execute, \"examine <thing>\")");
    if (novel.world.things.size > 0) actions.push("run_command (action: execute, \"take <thing>\")");
    if (isGM) {
      actions.push("run_command (action: visibility — who can see this?)");
      actions.push("run_command (action: audibility — who can hear this?)");
    }
  }
  if (actions.length === 0 && !isGM && novel.ruleset) {
    actions.push("run_command (action: suggest, \"<what you want to do>\")");
  }
  const inv = entity?.inventory ?? [];
  if (inv.length > 0) actions.push(`manage_character (action: sheet — use held item: ${inv.slice(0, 3).join(", ")})`);
  const slots: any = (entity as any)?.stats?.spell_slots ?? {};
  for (const spell of ((entity as any)?.spells ?? [])) {
    const name = typeof spell === "string" ? spell : String(spell?.name ?? "");
    const level = typeof spell === "string" ? 0 : Number(spell?.level ?? 0);
    if (!name) continue;
    if (level > 0 && !(Number(slots[String(level)] ?? 0) > 0)) continue;
    actions.push(level > 0 ? `Cast ${name} (level ${level} slot)` : `Cast ${name}`);
  }
  if (isGM) {
    const activeCd = [...novel.countdowns.values()].filter((c) => c.ticks > 0);
    if (activeCd.length > 0) actions.push(`manage_countdown (action: advance — ${activeCd[0].name}, ${activeCd[0].ticks} ticks)`);
    actions.push("manage_story (action: record — commit a story beat)");
  }
  const cap = configInt("TTRPG_MAX_AVAILABLE_ACTIONS", 8);
  return actions.slice(0, Math.max(0, cap));
}

export function audit(tool: string, args: any, prefix?: string): void {
  const novel = state.activeNovel;
  if (novel) state.audit(novel, getBadge(), tool, args, prefix);
  const badge = getBadge();
  notifyForBadge("audit_delta", { tool, prefix: prefix ?? null }, badge, badge === "game_master" || badge === "none");
}

export type FactionRecord = NovelState["factions"][number];

export function hasFactionClock(f: FactionRecord): boolean {
  return typeof f.clock_max === "number" && f.clock_max > 0;
}

export function syncFactionClock(novel: NovelState, f: FactionRecord): void {
  if (!hasFactionClock(f)) return;
  const mirror = novel.countdowns.get(f.name);
  if (!mirror || mirror.clock_type !== "faction") return;
  mirror.ticks = Math.max(0, (f.clock_max ?? 0) - (f.clock ?? 0));
  mirror.total = f.clock_max ?? mirror.total;
}

export function fillFactionClock(novel: NovelState, f: FactionRecord): void {
  const goals = f.goals ?? [];
  if (goals.length > 0) {
    const idx = goals.indexOf(f.status);
    f.status = goals[(idx + 1) % goals.length] ?? goals[0];
  }
  f.clock = 0;
  syncFactionClock(novel, f);
  const notices = factionFillNotices.get(novel.slug) ?? [];
  notices.push(`Faction '${f.name}' clock filled — status advanced to '${f.status}'.`);
  enqueueWorldChange(novel, "faction", `Faction '${f.name}' completed a goal — status advanced to '${f.status}'.`, [f.id]);
  factionFillNotices.set(novel.slug, notices.slice(-5));
  audit("faction_clock_fill", { faction: f.id, status: f.status });
}

export function advanceFactionClock(novel: NovelState, f: FactionRecord, delta = 1): void {
  if (!hasFactionClock(f) || delta === 0) return;
  const max = f.clock_max ?? 0;
  const before = f.clock ?? 0;
  const next = Math.max(0, Math.min(max, before + delta));
  if (next >= max && before < max) {
    f.clock = next;
    fillFactionClock(novel, f);
    return;
  }
  f.clock = next;
  syncFactionClock(novel, f);
}

export const factionFillNotices = new Map<string, string[]>();

export function worldChangeTargets(novel: NovelState, seedIds: string[]): string[] {
  const seeds = new Set(seedIds.filter(Boolean));
  const out = new Set<string>();
  for (const row of novel.relationships) {
    if (seeds.has(row.entity_a)) out.add(row.entity_b);
    if (seeds.has(row.entity_b)) out.add(row.entity_a);
  }
  for (const seed of seeds) out.delete(seed);
  return [...out];
}

export function enqueueWorldChange(novel: NovelState, source: WorldChange["source"], summary: string, seedIds: string[]): void {
  if (!worldReactivityOn()) return;
  const duplicate = novel.world_in_motion.some((c) =>
    c.source === source && c.summary === summary && c.state !== "dismissed" && c.state !== "accepted");
  if (duplicate) return;
  novel.world_in_motion.push({
    id: `${source}_${novel.world_in_motion.length + 1}_${Date.now().toString(36)}`,
    source,
    summary,
    targets: worldChangeTargets(novel, seedIds),
    state: "pending",
    defer_count: 0,
    created_at: new Date().toISOString(),
  });
  while (novel.world_in_motion.length > 50) novel.world_in_motion.shift();
}

export function narrationValidationOn(): boolean { return configBool("TTRPG_NARRATION_VALIDATION", false); }

export function relationshipMarkerLines(novel: NovelState, badge: Badge, activeId?: string): string[] {
  const list = relationshipMarkers.get(novel.slug) ?? [];
  if (badge === "game_master" || badge === "none") {
    return [...list.map((marker) => marker.text), ...(relationshipLorePrompts.get(novel.slug) ?? []).map((p) => p.text)];
  }
  if (badge === "player" && activeId) {
    return list.filter((marker) => marker.entity_ids.includes(activeId)).map((marker) => marker.text);
  }
  return [];
}

export function registeredToolMap(): Record<string, any> {
  const out: Record<string, any> = {};
  for (const tool of toolRegistry.list()) {
    out[tool.name] = { ...tool.config, name: tool.name, handler: tool.handler };
  }
  return out;
}

export function toolGate(name: string): "un-gated" | "GM-only" | "Player" {
  if (GM_ONLY_TOOLS.has(name)) return "GM-only";
  if (PLAYER_ONLY_TOOLS.has(name)) return "Player";
  return "un-gated";
}

export function toolsVisibleToBadge(
  name: string,
  badge: Badge,
  annotations?: { readOnlyHint?: boolean },
): boolean {
  if (badge === "game_master" || badge === "none") return true;
  if (badge === "observer") return toolObserverVisible(surfaceRegistry(), name, annotations);
  return toolGate(name) !== "GM-only";
}

export const DEFAULT_BEAT = "mid_scene";

export function zodBaseType(value: any): any {
  let current = value;
  for (let i = 0; i < 4 && current; i++) {
    if (current.type === "optional" || current.type === "default" || current.type === "nullable") {
      current = current.unwrap?.() ?? current._def?.innerType ?? null;
      continue;
    }
    break;
  }
  return current;
}

export function isOptionalShape(schema: any, key: string): boolean {
  const field = schema?.shape?.[key];
  if (!field) return true;
  const def = field._def ?? field._zod?.def ?? {};
  const typeName = def.typeName ?? field.constructor?.name ?? "";
  if (typeName === "ZodOptional") return true;
  return !!def.innerType || !!field.isOptional?.();
}

export function zodToJsonSchema(schema: any, depth = 0): any {
  if (!schema || typeof schema !== "object" || depth > 4) return { type: "string" };
  const base = zodBaseType(schema);
  const description =
    typeof schema?.description === "string" ? schema.description
    : typeof base?.description === "string" ? base.description
    : undefined;
  const shape = base?.shape;
  if (shape && typeof shape === "object") {
    const properties: Record<string, any> = {};
    const required: string[] = [];
    for (const [key, value] of Object.entries(shape)) {
      if (!isOptionalShape(base, key)) required.push(key);
      properties[key] = zodToJsonSchema(value, depth + 1);
    }
    return { type: "object", properties, required, ...(description ? { description } : {}) };
  }
  if (base?.type === "array") {
    const element = base._def?.element ?? base.element;
    const items = element ? zodToJsonSchema(element, depth + 1) : { type: "string" };
    return { type: "array", items, ...(description ? { description } : {}) };
  }
  if (base?.type === "enum") {
    const values = base.options ?? Object.values(base.enum ?? {});
    return { type: "string", enum: [...values], ...(description ? { description } : {}) };
  }
  const type = base?.type === "number" || base?.type === "bigint" ? "number"
    : base?.type === "boolean" ? "boolean"
    : base?.type === "object" ? "object"
    : "string";
  return { type, ...(description ? { description } : {}) };
}

export function surfaceProfile(): "full" | "standard" | "small" {
  return configEnum<"full" | "standard" | "small">("TTRPG_SURFACE_PROFILE", ["full", "standard", "small"], "full");
}

export function activeSurfaceGroup(): string {
  const novel = state.activeNovel;
  if (!novel) return "table";
  if (novel.combat?.active) return "resolve";
  return "explore";
}

export function surfaceRegistry(): SurfaceRegistry | null {
  if (surfaceRegistryCache !== undefined) return surfaceRegistryCache;
  try {
    const file = path.join(__dirname, "..", "tool-surface-registry.json");
    __set_surfaceRegistryCache(JSON.parse(fs.readFileSync(file, "utf8")) as SurfaceRegistry);
  } catch {
    __set_surfaceRegistryCache(null);
  }
  return surfaceRegistryCache!;
}

export function surfaceRefusal(name: string, args: Record<string, unknown>): string | null {
  const reg = surfaceRegistry();
  if (!reg) return null;
  const action = typeof args?.action === "string" ? args.action : null;
  const key = action ? `${name}.${action}` : name;
  const decl = reg.actions[key] ?? reg.actions[name];
  if (!decl) return null;
  if (SURFACE_GLOBALS.has(name)) return null;
  for (const precondition of decl.preconditions ?? []) {
    if (precondition === "combat_active" && !state.activeNovel?.combat?.active) {
      selectionTelemetry.projection_refusals++;
      return `[ERROR] [STATE_CONFLICT] ${name} (${action}) requires an active combat. Next: manage_combat (action: init).`;
    }
  }
  if (surfaceProfile() !== "small") return null;
  const active = activeSurfaceGroup();
  if (decl.group === active) return null;
  if (decl.group === "lookup" || decl.group === "maintain") return null;
  if (decl.entry) return null;
  if ((decl.edges ?? []).includes(active)) return null;
  selectionTelemetry.projection_refusals++;
  selectionTelemetry.undeclared_cross_group_calls++;
  return `[ERROR] [STATE_CONFLICT] ${name} (${action}) belongs to group '${decl.group}'. Next: activate group '${decl.group}' or set TTRPG_SURFACE_PROFILE=full.`;
}

export function surfaceGuard(name: string, args: Record<string, unknown>): string | null {
  const refusal = surfaceRefusal(name, args);
  if (!refusal) return null;
  if (getBadge() === "none") {
    __set_surfaceOverrideCount(surfaceOverrideCount + 1);
    audit(
      "surface_override",
      { tool: name, action: args?.action ?? null, reason: "editor-badge" },
      "[override]",
    );
    return null;
  }
  return refusal;
}

export function toolGroupSet(name: string): Set<string> {
  return surfaceToolGroups(surfaceRegistry(), name);
}

export function guardToolCall(name: unknown, callArgs: Record<string, any>): GuardRefusal | null {
  const toolName = typeof name === "string" ? name : "";
  const registered = toolRegistry.names();
  if (toolName && registered.length > 0 && !registered.includes(toolName)) {
    selectionTelemetry.unknown_tool_calls++;
  }
  if (toolName === "manage_context" && callArgs?.action === "discover") {
    __set_discoveryPendingCall(true);
  } else if (discoveryPendingCall && toolName !== "manage_context") {
    selectionTelemetry.discovery_to_call++;
    __set_discoveryPendingCall(false);
  }
  const retired = retiredAliasRefusal(surfaceRegistry(), toolName, callArgs);
  if (retired) return dispatcherRefusal("NOT_FOUND", retired);
  const activeRuleset = state.activeNovel?.ruleset;
  if (toolName && activeRuleset) {
    const callee = packageSlugForTool(toolName);
    if (callee && callee !== activeRuleset) {
      return err(
        "INVALID_INPUT",
        `Tool '${toolName}' belongs to ruleset '${callee}'; the active Novel uses '${activeRuleset}'.`,
        `Call a '${activeRuleset}' tool, or create or switch to a Novel bound to '${callee}'.`,
      );
    }
  }
  const missingParam = validateParams(toolName, callArgs);
  if (missingParam) {
    return err(missingParam.category, missingParam.message, missingParam.correctiveAction);
  }
  const badgeDenial = registered.includes(toolName)
    ? badgeRefusalFor(
        getBadge(),
        toolName,
        callArgs,
        surfaceRegistry(),
        toolRegistry.get(toolName)?.config.annotations,
        toolGate(toolName) === "GM-only",
      )
    : null;
  if (badgeDenial) {
    state.auditForbidden(getBadge(), toolName, callArgs);
    return dispatcherRefusal("FORBIDDEN", badgeDenial);
  }
  const futureNovel = state.activeNovel;
  if (
    futureNovel &&
    state.formatFuture.has(futureNovel.slug) &&
    appendsAuditEntry(surfaceRegistry(), toolName, callArgs, toolRegistry.get(toolName)?.config.annotations)
  ) {
    return dispatcherRefusal("STATE_CONFLICT", state.formatFutureRefusal(futureNovel.slug));
  }
  const atCapacity = capacityRefusalFor(toolName, callArgs);
  if (atCapacity) return dispatcherRefusal("STATE_CONFLICT", atCapacity);
  const refusal = surfaceGuard(toolName, callArgs);
  if (refusal) return dispatcherRefusal("STATE_CONFLICT", refusal);
  return null;
}

export function groupDirectory(): GroupDirectoryEntry[] {
  const reg = surfaceRegistry();
  if (!reg) return [];
  const badge = getBadge();
  const out: GroupDirectoryEntry[] = [];
  for (const group of reg.taxonomy.groups) {
    const members = Object.entries(reg.actions).filter(([key, decl]) => {
      if (decl.compatibility) return false;
      if (decl.group !== group) return false;
      const tool = key.includes(".") ? key.slice(0, key.indexOf(".")) : key;
      return toolsVisibleToBadge(tool, badge, toolRegistry.get(tool)?.config.annotations);
    });
    if (members.length === 0) continue;
    const entry = members.find(([, decl]) => decl.entry)?.[0] ?? null;
    const tools = new Set(
      members.map(([key]) => (key.includes(".") ? key.slice(0, key.indexOf(".")) : key)),
    );
    out.push({ group, entry, tools: [...tools].sort(), actions: members.length });
  }
  return out;
}

export interface GroupDirectoryEntry {
  group: string;
  entry: string | null;
  tools: string[];
  actions: number;
}

export function climaxAcceleration(): number { return configInt("TTRPG_CLIMAX_ACCELERATION", 2); }

export function factionAutonomyInterval(): number { return configInt("TTRPG_FACTION_AUTONOMY_INTERVAL", 0); }

export function worldReactivityOn(): boolean {
  if (worldReactivityOverride !== null) return worldReactivityOverride;
  return configBool("TTRPG_WORLD_REACTIVITY", true);
}

export function emitEvent(topic: string, payload: Record<string, unknown>): void {
  eventHub.dispatch(topic, payload);
}

export function notifyForBadge(topic: string, payload: Record<string, unknown>, badge: Badge | undefined, gmOnly: boolean): void {
  if (gmOnly && badge !== "game_master" && badge !== "none") return;
  emitEvent(topic, payload);
}

export function currentBeat(novel: NovelState): string {
  return novel.scene_beat || DEFAULT_BEAT;
}

export function systemError(toolName: string, e: unknown) {
  const detail = e instanceof Error ? (e.stack ?? e.message) : String(e);
  try {
    console.error(`[holonovel] tool '${toolName}' threw: ${detail}`);
  } catch {
  }
  return err("SYSTEM", `Internal error while running '${toolName}'. The failure was recorded to stderr.`);
}

export const BEAT_COMMIT_TOOLS: Record<string, string> = {
  current_scene: "manage_scene (action: set)",
  immediate_situation: "manage_story (action: record)",
  pending_player_action: "manage_story (action: record)",
  short_term_plans: "manage_story (action: record)",
  long_term_plans: "manage_story (action: record)",
  player_goals: "manage_note (action: set)",
};

export function stateDriftBeatLines(novel: NovelState): string[] {
  const beats = novel.gm_context?.saved_beats ?? [];
  const lines: string[] = [];
  for (const key of beats) {
    const tool = BEAT_COMMIT_TOOLS[key];
    if (!tool) continue;
    const value = (novel.gm_context as any)?.[key];
    if (value === undefined || value === null || value === "") continue;
    const text = typeof value === "string" ? value : JSON.stringify(value);
    lines.push(`${key} ("${text.substring(0, 60)}") → ${tool}`);
    if (lines.length >= 5) break;
  }
  return lines;
}

export function stateDriftBlockMessage(novel: NovelState, when: string): string {
  const beats = stateDriftBeatLines(novel);
  const beatList = beats.length > 0 ? ` Uncommitted beats: ${beats.join("; ")}.` : "";
  return `[state-drift] uncommitted narration detected — commit the narrated state, then retry; manage_context (action: recap) lists the uncommitted beats.${beatList} (${when})`;
}

export const REQ022_URI_CATALOG: { template: string; title: string }[] = [
  { template: "novel://current", title: "Active Novel" },
  { template: "novel://setup", title: "Novel Setup" },
  { template: "entity://current", title: "Active Entity" },
  { template: "entity://{id}/personality", title: "Entity Personality" },
  { template: "entity://{id}/voice_examples", title: "Entity Voice Examples" },
  { template: "entities://", title: "All Novel Entities" },
  { template: "party://current", title: "Current Party" },
  { template: "roster://current", title: "Character Roster" },
  { template: "roster://{id}", title: "Roster Character" },
  { template: "scene://current", title: "Current Scene" },
  { template: "scene://history", title: "Scene History" },
  { template: "countdown://active", title: "Active Countdowns" },
  { template: "npc://{id}", title: "NPC Record" },
  { template: "npcs://", title: "All NPCs" },
  { template: "lore://active", title: "Active Lore" },
  { template: "lore://{key}", title: "Lore Entry" },
  { template: "lore://templates", title: "Lore Templates" },
  { template: "lore://groups", title: "Lore Groups" },
  { template: "audit://novel", title: "Audit Log" },
  { template: "audit://novel/archive", title: "Audit Archive" },
  { template: "guidance://player", title: "Player Guidance" },
  { template: "guidance://game_master", title: "GM Guidance" },
  { template: "guidance://{badge}/anti-slop", title: "Anti-Slop Guidance" },
  { template: "guidance://{badge}/foundations", title: "Badge Foundations" },
  { template: "guidance://{badge}/voice", title: "Badge Voice Guidance" },
  { template: "guidance://{badge}/tone", title: "Badge Tone Guidance" },
  { template: "guidance://shared/badge-switch", title: "Badge Switch Guidance" },
  { template: "room://{id}", title: "Room" },
  { template: "thing://{id}", title: "Thing" },
  { template: "world://map", title: "World Map" },
  { template: "world://kinds", title: "World Kinds" },
  { template: "graph://novel", title: "Knowledge Graph" },
  { template: "spec://build", title: "Build Specification" },
  { template: "output://{tool}/{counter}", title: "Tool Output" },
  { template: "notes://{key}", title: "Note Management" },
  { template: "server-notes://{key}", title: "Server Note" },
  { template: "codex://{id}", title: "Codex Entry" },
  { template: "faction://{id}", title: "Faction Management" },
  { template: "factions://", title: "All Factions" },
  { template: "secrets://active", title: "Active Secrets" },
  { template: "synthesis://status", title: "Synthesis Status" },
  { template: "synthesis://voice_examples", title: "Synthesis Voice Examples" },
  { template: "synthesis://briefing_order", title: "Synthesis Briefing Order" },
  { template: "synthesis://lore_templates", title: "Synthesis Lore Templates" },
  { template: "synthesis://action_patterns", title: "Synthesis Action Patterns" },
  { template: "synthesis://supplementary_guidance", title: "Synthesis Supplementary Guidance" },
  { template: "synthesis://adventure_advice", title: "Synthesis Adventure Advice" },
  { template: "synthesis://narrative_voices", title: "Synthesis Narrative Voices" },
  { template: "constraints://active", title: "Constraint Overrides" },
];

export function briefingConsistency(): Record<string, unknown> {
  const novel = state.activeNovel;
  if (!novel) return { available: false };
  const through_ordinal = novel.event_log.length ? novel.event_log[novel.event_log.length - 1].ordinal : 0;
  const index = !state.semanticIndex ? "unbuilt" : (fingerprintItems(knowledgeTools.gatherIndexSources(novel)) === state.semanticIndex.fingerprint ? "current" : "stale");
  const graph = !state.knowledgeGraph ? "unbuilt" : (fingerprintGraph(knowledgeTools.gatherGraphSources(novel)) === state.knowledgeGraph.fingerprint ? "current" : "stale");
  const advisory = index === "stale" || graph === "stale"
    ? "[stale-derived] rebuild with manage_knowledge (index_build/graph_build) for current advisory surfaces"
    : null;
  return { available: true, through_ordinal, index, graph, advisory };
}
