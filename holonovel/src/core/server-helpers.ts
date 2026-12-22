// Server helper pool — non-tool helpers extracted from src/index.ts (entry-point split L4).

import { type EngineToolMeta } from "../index.js";
import { GM_ONLY_TOOLS, NARRATION_CONTRACT, PLAYER_ONLY_TOOLS, SCENE_TONE, SPEC_HASH, TOOL_ANNOTATIONS, __dirname, __filename, __set_cacheHits, __set_cacheMisses, __set_discoveryPendingCall, __set_metadataCache, __set_narrativeCoherenceCache, __set_recordedLoreBudget, __set_surfaceMeasurementCache, __set_surfaceOverrideCount, __set_surfaceRegistryCache, __set_tdqsHealthCache, __set_visibilityModeWarned, cacheHits, cacheMisses, detailLevel, discoveryPendingCall, eventHub, knowledgeTools, liveToolCache, metadataCache, narrativeCoherenceCache, pacingSessions, packagePrompts, playerRegister, rulesets, selectionTelemetry, server, state, surfaceMeasurementCache, surfaceOverrideCount, surfaceRegistryCache, tdqsHealthCache, toolRegistry, turnHandles, visibilityModeWarned, worldReactivityOverride } from "../index.js";
import { type GuardRefusal } from "../tools/combat-states.js";
import { PERSISTENCE_CATEGORY_TOKENS, advanceFactionClock, antiSlopFor, applyPromptBudget, audit, availableActionsSection, badgeLabel, capGuard, capacityRefusalFor, composeCampaignMemorySection, composeNpcMemorySection, composeSubjectiveMemorySection, countdownDisplay, dispatcherRefusal, entityHp, err, guidanceProfile, hasFactionClock, npcDepthMarker, ok, outputReadable, outputStore, packagePromptList, packageSlugForTool, packageToolVisible, raiseWorkflow, recordNpcAppearance, relationshipMarkerLines, rosterListingFields } from "../tools/combat-states.js";
import { REQ022_URI_CATALOG, briefingConsistency } from "../tools/diagnostics.js";
import { appendsAuditEntry } from "./audit-gate.js";
import { badgeRefusalFor, toolObserverVisible } from "./badge-gate.js";
import { stripCofConsent } from "./cof.js";
import { configBool, configInt, configEnum, configLocale } from "./config.js";
import { allocateContextBudget, buildContextLedger } from "./context-ledger.js";
import { compileKernel, renderWhoTheyAre } from "./identity.js";
import { evaluateLoreCondition } from "./lore-condition.js";
import { deriveRecentTier } from "./memory.js";
import { validateParams } from "./param-contract.js";
import { avoidLine, hasPersonalityData, npcRole, personalityFieldsFor, renderPersonalityBlock, voiceExamplesFor } from "./personality.js";
import { type PromptInputs, type ToolCategory } from "./prompt-composition.js";
import { composeBadgeOrientation, composeIntro, composeNarrativeTone, composeNovelSetup, composeRunWorkflow, composeSessionZero, languageDirective } from "./prompt-composition.js";
import { dedupeRelationships, isRelationshipInvolving, relationshipEndpoints, secretRelationshipRecommendations } from "./relationships.js";
import { type Rng } from "./rng.js";
import { rollNotationWithRng } from "./rng.js";
import { isPresent, presentEntityIds } from "./scene-ledger.js";
import { getBadge } from "./server.js";
import { Badge, LoreEntry, NovelState } from "./state.js";
import { disclosureScanTargets } from "./subjective.js";
import { hiddenAliasNames, retiredAliasRefusal } from "./surface-aliases.js";
import { SURFACE_GLOBALS, projectToolList as projectSurfaceTools, toolGroups as surfaceToolGroups } from "./surface-projection.js";
import { SYNTHESIS_MODULES } from "./synthesis.js";
import { type ToolDefinition } from "./tdqs.js";
import { conformanceReport } from "./tdqs.js";
import { DEFAULT_WISDOM, withWisdomKeys } from "./wisdom.js";
import { ATTESTATION_RECORDED, ATTESTED_PARENTS, SPEC_HASH as G7_SPEC_HASH } from "../generated/g7-attestation.js";
import { type NarrativeCoherenceReport, type Section512Req } from "../narrative-coherence.js";
import { narrativeCoherence, parseSection512 } from "../narrative-coherence.js";
import { RulesetCreationDeclaration, RulesetCreationWorkflowState, RulesetPrompt, RulesetToolSchema } from "../rulesets.js";
import { type RegisteredTool } from "../tool-registry.js";
import { renderDeclaredCreateReply } from "../tools/ruleset-surface.js";
import { type GeneratedSecret, type GeneratedWitness, type WorldGenRole, type WorldGenRoll, type WorldGenTable } from "../world/generation-types.js";
import { WorldKind, WorldModel, WorldRoom, WorldThing, formatClock } from "../world/model.js";
import { isAudibleFrom, thingRoom } from "../world/parser.js";
import { McpError } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import * as crypto from "crypto";
import * as fs from "fs";
import * as path from "path";

export function computeSpecHash(): string {
  try {
    const specPath = path.join(__dirname, "..", "holonovel.md");
    if (!fs.existsSync(specPath)) return "unknown";
    return crypto.createHash("sha256").update(fs.readFileSync(specPath)).digest("hex");
  } catch { return "unknown"; }
}
export type ToolAnnotation = { readOnlyHint: boolean; destructiveHint: boolean; idempotentHint: boolean; openWorldHint: boolean };
export const READ_ONLY: ToolAnnotation = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
export const MUTATING: ToolAnnotation = { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false };
export const DECLARED_STATUSES = ["OK", "NEED_INPUT", "WARNING", "PARTIAL", "ERROR"] as const;
export type DeclaredStatus = (typeof DECLARED_STATUSES)[number];
export function classifyStatus(text: string): DeclaredStatus {
  const first = text.split("\n").find((line) => line.trim().length > 0) ?? "";
  for (const status of ["WARNING", "PARTIAL", "NEED_INPUT", "ERROR"] as const) {
    if (first.trimStart().startsWith(`[${status}]`)) return status;
  }
  return "OK";
}
export function ensureStructured(handler: any) {
  return async (...args: any[]) => {
    const result = await handler(...args);
    if (result && typeof result === "object" && Array.isArray(result.content) && result.structuredContent === undefined) {
      const text = result.content.map((c: any) => c?.text ?? "").join("\n");
      result.structuredContent = { status: classifyStatus(text), text };
    }
    return result;
  };
}
export function normalizeRefusal(handler: any) {
  return async (...args: any[]) => {
    try {
      return await handler(...args);
    } catch (e: any) {
      const message = String(e?.message ?? "");
      const match = message.match(/^\[(?:ERROR\]\s*\[)?([A-Z_]+)\]\s*([\s\S]*)$/);
      if (!match) throw e;
      const [, code, rest] = match;
      const parts = rest.split(/\s*Corrective action:\s*/);
      const body = parts[0].trim();
      const action = parts.length > 1 ? parts[parts.length - 1].trim() : undefined;
      return err(code, body, action);
    }
  };
}
export function normalizeToolSchema(schema: any): any {
  if (!schema || typeof schema !== "object" || "_zod" in schema || "_def" in schema) return schema;
  const looksJsonSchema = typeof schema.$schema === "string"
    || typeof schema.type === "string"
    || (schema.properties && typeof schema.properties === "object" && !("_def" in schema.properties));
  if (looksJsonSchema) {
    throw new Error("Tool schema must be a Zod raw shape or Zod schema; a JSON Schema object is not supported.");
  }
  return z.object(schema);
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
export function narrativeCoherenceReport(): NarrativeCoherenceReport {
  if (narrativeCoherenceCache) return narrativeCoherenceCache;
  let reqs: Section512Req[] = [];
  try {
    const specPath = path.join(__dirname, "..", "holonovel.md");
    if (fs.existsSync(specPath)) reqs = parseSection512(fs.readFileSync(specPath, "utf-8"));
  } catch { /* unreadable spec — REQ-346b reports `fail` below */ }
  __set_narrativeCoherenceCache(narrativeCoherence(reqs, ATTESTED_PARENTS, {
    recorded: ATTESTATION_RECORDED,
    specCurrent: SPEC_HASH === G7_SPEC_HASH,
  }));
  return narrativeCoherenceCache!;
}
export const PLAYER_READONLY_VERBS = new Set(["look", "examine", "x", "search", "inventory", "i"]);
export const DEFAULT_BEAT = "mid_scene";
export function pickParams<T extends Record<string, unknown>>(schema: T, keys: readonly string[]): Partial<T> {
  const picked: Record<string, unknown> = {};
  for (const key of keys) {
    if (key in schema) picked[key] = schema[key];
  }
  return picked as Partial<T>;
}
export function specRepoUrl(): string {
  return process.env.TTRPG_SPEC_REPO_URL ?? "https://git.gay/flukeatzerocool/Holonovel";
}
export function pacingWindow(): number { return configInt("TTRPG_PACING_WINDOW", 21); }
export function climaxAcceleration(): number { return configInt("TTRPG_CLIMAX_ACCELERATION", 2); }
export function factionAutonomyInterval(): number { return configInt("TTRPG_FACTION_AUTONOMY_INTERVAL", 0); }
export function npcAutonomyOn(): boolean { return configBool("TTRPG_NPC_AUTONOMY", false); }
export function npcMindOn(): boolean { return configBool("TTRPG_NPC_MIND", false); }
export function npcProactiveBoundaryOn(): boolean { return configBool("TTRPG_NPC_PROACTIVE_BOUNDARY", false); }
export function npcTalkativeness(npc: any): number {
  const value = Number(npc?.talkativeness);
  return Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 50;
}
export function worldReactivityOn(): boolean {
  if (worldReactivityOverride !== null) return worldReactivityOverride;
  return configBool("TTRPG_WORLD_REACTIVITY", true);
}
export function worldGenMaxRooms(): number { return configInt("TTRPG_WORLD_GEN_MAX_ROOMS", 20); }
export const WORLD_GEN_ROLES: WorldGenRole[] = ["room", "objects", "persons", "hazards", "secrets"];
export const WORLD_GEN_ROLE_TOKENS: Record<WorldGenRole, string[]> = {
  room: ["dungeon", "room", "chamber", "site", "location", "crypt", "hall"],
  objects: ["treasure", "trinket", "loot", "item", "equipment", "container", "supporter", "vehicle"],
  persons: ["encounter", "npc", "monster", "inhabitant", "creature", "person"],
  hazards: ["trap", "hazard", "quirk"],
  secrets: ["secret", "rumor", "clue", "mystery"],
};
export const GENERATION_KIND_TOKENS: Array<{ kind: WorldKind; tokens: string[] }> = [
  { kind: "vehicle", tokens: ["wagon", "cart", "boat", "ship", "carriage"] },
  { kind: "container", tokens: ["chest", "box", "crate", "coffer", "barrel", "urn", "pouch", "bag", "case"] },
  { kind: "supporter", tokens: ["table", "altar", "shelf", "rack", "pedestal", "bench", "desk"] },
  { kind: "door", tokens: ["door", "gate", "portal"] },
];
export function generationObjectKind(result: string, title: string): WorldKind {
  const hay = `${result} ${title}`.toLowerCase();
  for (const { kind, tokens } of GENERATION_KIND_TOKENS) {
    if (tokens.some((token) => new RegExp(`\\b${token}s?\\b`).test(hay))) return kind;
  }
  return "thing";
}
export function validateGeneratedWorld(
  world: WorldModel,
  secrets: GeneratedSecret[],
  witness: GeneratedWitness | null,
  personTablePresent: boolean,
): string[] {
  const failures: string[] = [];
  const roomKeys = [...world.rooms.keys()];
  if (roomKeys.length === 0) return ["no rooms generated"];
  const visited = new Set<string>();
  const queue: string[] = [roomKeys[0]];
  visited.add(roomKeys[0]);
  while (queue.length > 0) {
    const key = queue.shift()!;
    const room = world.rooms.get(key)!;
    for (const [, dest] of room.exits) {
      const destKey = dest.toLowerCase();
      if (!world.rooms.has(destKey)) { failures.push(`exit from '${room.name}' targets missing room '${dest}'`); continue; }
      if (!visited.has(destKey)) { visited.add(destKey); queue.push(destKey); }
    }
  }
  for (const key of roomKeys) {
    if (!visited.has(key)) failures.push(`room '${world.rooms.get(key)!.name}' is unreachable`);
  }
  for (const key of roomKeys) {
    const room = world.rooms.get(key)!;
    for (const [dir, dest] of room.exits) {
      const destRoom = world.rooms.get(dest.toLowerCase());
      if (!destRoom) continue;
      const reciprocal = [...destRoom.exits.values()].some((back) => back.toLowerCase() === key);
      if (!reciprocal) failures.push(`exit ${dir} of '${room.name}' has no reverse exit`);
    }
  }
  for (const thing of world.things.values()) {
    if (!thing.location) continue;
    const loc = thing.location.toLowerCase();
    if (world.rooms.has(loc) || world.things.has(loc)) continue;
    failures.push(`thing '${thing.name}' is placed in missing location '${thing.location}'`);
  }
  for (const secret of secrets) {
    const targetKey = secret.world_target.toLowerCase();
    if (!world.rooms.has(targetKey)) { failures.push(`secret '${secret.key}' targets missing room '${secret.world_target}'`); continue; }
    if (!visited.has(targetKey)) failures.push(`secret '${secret.key}' targets unreachable room '${secret.world_target}'`);
    const clue = world.things.get(secret.clue.toLowerCase());
    if (!clue) { failures.push(`secret '${secret.key}' clue '${secret.clue}' was not placed`); continue; }
    if ((thingRoom(world, clue) ?? "").toLowerCase() !== targetKey) failures.push(`secret '${secret.key}' clue is not in '${secret.world_target}'`);
    if (!clue.readable) failures.push(`secret '${secret.key}' clue has no readable discovery path`);
    const container = world.things.get(secret.container.toLowerCase());
    if (!container) { failures.push(`secret '${secret.key}' container '${secret.container}' was not placed`); continue; }
    if (container.locked) failures.push(`secret '${secret.key}' container is locked`);
  }
  if (secrets.length > 0 && personTablePresent) {
    if (!witness) failures.push("secret placed but no witness was generated");
    else if (!isAudibleFrom(world, secrets[0].world_target, witness.room)) failures.push(`witness '${witness.name}' cannot perceive the secret room`);
  }
  return failures;
}
export function worldGenRoleOf(key: string, title: string): WorldGenRole | null {
  const hay = `${key} ${title}`.toLowerCase();
  for (const role of WORLD_GEN_ROLES) {
    if (WORLD_GEN_ROLE_TOKENS[role].some((token) => new RegExp(`\\b${token}s?\\b`).test(hay))) return role;
  }
  return null;
}
export function sanitizeGenerationText(value: unknown): string {
  return String(value ?? "")
    .replace(/["\u201c\u201d]/g, "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 240)
    .trim();
}
export function sanitizeGenerationName(value: unknown): string {
  const text = sanitizeGenerationText(value).split(/\.\s+/)[0].replace(/\.+$/, "").trim();
  return text.replace(/\s+is\s+(?:in|on)\s+/gi, " near ").slice(0, 60).trim();
}
export function rollGenerationTable(rng: Rng, table: WorldGenTable): WorldGenRoll | null {
  const expr = table.dice_expression;
  let die: number;
  if (/^\d+d\d+([+-]\d+)?$/i.test(expr)) {
    die = rollNotationWithRng(rng, expr).total;
  } else if (/^d\d+$/i.test(expr)) {
    die = rng.roll(parseInt(expr.slice(1), 10));
  } else {
    die = rng.roll(100);
  }
  const range = table.ranges.find((r) => die >= r.min && die <= r.max);
  if (!range) return null;
  const result = sanitizeGenerationText(range.result);
  if (!result) return null;
  return { table: table.title, die: String(die), range: `${range.min}-${range.max}`, result };
}
export function maxVoiceCorrections(): number { return configInt("TTRPG_MAX_VOICE_CORRECTIONS_PER_SESSION", 3); }
export function vowSuggestionMinChars(): number { return configInt("TTRPG_VOW_SUGGESTION_GOAL_MIN_CHARS", 20); }
export type EventListener = (topic: string, payload: Record<string, unknown>) => void;
export function emitEvent(topic: string, payload: Record<string, unknown>): void {
  eventHub.dispatch(topic, payload);
}
export function notifyForBadge(topic: string, payload: Record<string, unknown>, badge: Badge | undefined, gmOnly: boolean): void {
  if (gmOnly && badge !== "game_master" && badge !== "none") return;
  emitEvent(topic, payload);
}
export function sanitizeNpcForBadge(npc: any, isGM: boolean): any {
  if (isGM) return npc;
  const { mind, talkativeness, ...rest } = npc;
  return stripCofConsent(rest);
}
export function currentBeat(novel: NovelState): string {
  return novel.scene_beat || DEFAULT_BEAT;
}
export interface PacingSession { count: number; fired: boolean }
export interface RelationshipMarker { text: string; entity_ids: string[] }
export function pacingSession(novel: NovelState): PacingSession {
  let session = pacingSessions.get(novel.slug);
  if (!session) {
    session = { count: novel.pacing_counter, fired: novel.pacing_autonomy_fired };
    pacingSessions.set(novel.slug, session);
  }
  return session;
}
export function bumpPacing(novel: NovelState): void {
  pacingSession(novel).count++;
}
export function forgetPacingSession(slug: string): void {
  pacingSessions.delete(slug);
}
export function renamePacingSession(oldSlug: string, newSlug: string): void {
  const session = pacingSessions.get(oldSlug);
  if (!session) return;
  pacingSessions.delete(oldSlug);
  pacingSessions.set(newSlug, session);
}
export function pacingSignalText(novel: NovelState): string | null {
  const window = pacingWindow();
  if (window <= 0) return null;
  const count = pacingSession(novel).count;
  return count > window ? `[pacing] Scene stabilized — ${count} actions since last transition.` : null;
}
export interface PacingAutonomyPlan {
  count: number;
  factionIds: string[];
  suggestions: Array<{ npcId: string; name: string; goal: string }>;
  suppressed: Array<{ npcId: string; goal: string }>;
}
export function triggerPacingAutonomy(novel: NovelState): PacingAutonomyPlan | null {
  if (pacingSignalText(novel) === null) return null;
  const session = pacingSession(novel);
  if (session.fired) return null;
  const factionIds: string[] = [];
  for (const f of novel.factions) {
    if (hasFactionClock(f)) factionIds.push(f.id);
  }
  const suggestions: PacingAutonomyPlan["suggestions"] = [];
  const suppressed: PacingAutonomyPlan["suppressed"] = [];
  for (const [, npc] of novel.npcs) {
    const goal = npc.personality?.goals;
    if (!goal) continue;
    if (novel.factions.some((f) => goalsOverlap(f.goals, goal))) {
      suppressed.push({ npcId: npc.id, goal });
      continue;
    }
    suggestions.push({ npcId: npc.id, name: npc.name, goal });
  }
  return { count: session.count, factionIds, suggestions, suppressed };
}
export function commitPacingAutonomy(novel: NovelState, plan: PacingAutonomyPlan): void {
  const session = pacingSession(novel);
  session.fired = true;
  novel.pacing_autonomy_fired = true;
  novel.pacing_counter = plan.count;
  const affectedFactions: string[] = [];
  for (const id of plan.factionIds) {
    const f = novel.factions.find((x) => x.id === id);
    if (!f) continue;
    advanceFactionClock(novel, f, 1);
    affectedFactions.push(f.id);
  }
  for (const s of plan.suppressed) {
    audit("faction-npc-coordination", { npc: s.npcId, goal: s.goal, factions: novel.factions.map((f) => f.id) });
  }
  const affectedNpcs: string[] = [];
  for (const s of plan.suggestions) {
    ensureGoalSuggestion(novel, s.npcId, s.name, s.goal);
    affectedNpcs.push(s.npcId);
  }
  audit("pacing-autonomy", { factions: affectedFactions, npcs: affectedNpcs });
}
export function goalsOverlap(factionGoals: string[], npcGoal: string): boolean {
  const tokens = npcGoal.toLowerCase().split(/\s+/).filter((t) => t.length > 3);
  return factionGoals.some((g) => {
    const gt = g.toLowerCase();
    return tokens.some((t) => gt.includes(t) || gt.split(/\s+/).includes(t));
  });
}
export function ensureGoalSuggestion(novel: NovelState, npcId: string, name: string, goal: string): void {
  const existing = novel.npc_goal_suggestions.find((s) => s.npc_id === npcId);
  if (existing) return;
  novel.npc_goal_suggestions.push({ npc_id: npcId, text: `${name} pursues "${goal}" off-screen`, state: "pending" });
}
export function boundaryBeatFiredThisSession(novel: NovelState): boolean {
  let boundary = -1;
  let beat = -1;
  for (let i = 0; i < novel.audit_log.length; i++) {
    const tool = novel.audit_log[i].tool;
    if (tool === "[session-boundary]") boundary = i;
    else if (tool === "npc-boundary-beat") beat = i;
  }
  return boundary >= 0 && beat > boundary;
}
export function collectCouplingAdvisories(novel: NovelState, _entity: any): string[] {
  const out: string[] = [];
  const sceneLoc = (novel.scene_location ?? "").toLowerCase();
  for (const s of novel.secrets) {
    if (!s.known_by.length) continue;
    for (const [name, cd] of novel.countdowns) {
      const hay = `${cd.scope ?? ""} ${cd.direction ?? ""}`.toLowerCase();
      if (hay.includes(s.key.toLowerCase())) {
        out.push(`Countdown-advancement advisory: secret "${s.key}" relates to countdown "${name}" — advance or ignore.`);
      }
    }
  }
  for (const v of novel.vows) {
    if (v.state !== "active") continue;
    for (const [, entry] of novel.lore) {
      const _hay = `${entry.triggers.join(" ")} ${entry.key}`.toLowerCase();
      const vowText = `${v.name} ${v.description}`.toLowerCase();
      if (entry.triggers.some((t) => vowText.includes(t.toLowerCase())) || vowText.includes(entry.key.toLowerCase())) {
        out.push(`[vow-relevant] ${entry.key}`);
      }
    }
  }
  for (const s of novel.story_journal) {
    if (s.type !== "consequence" && s.type !== "moment") continue;
    for (const f of novel.factions) {
      for (const g of f.goals) {
        const gTokens = g.toLowerCase().split(/\s+/).filter((t) => t.length > 3);
        if (gTokens.some((t) => s.entry.toLowerCase().includes(t))) {
          out.push(`Faction-clock-advancement advisory: ${f.name} (goal "${g}") — advance or ignore.`);
        }
      }
    }
  }
  for (const [name, cd] of novel.countdowns) {
    const hay = `${cd.scope ?? ""} ${cd.direction ?? ""}`.toLowerCase();
    if (hay.length < 3) continue;
    for (const r of novel.relationships) {
      if (r.type === "rival" || (r.type as string) === "hostile") {
        if (hay.includes(r.entity_a.toLowerCase()) || hay.includes(r.entity_b.toLowerCase())) {
          out.push(`Relationship-countdown advisory: ${r.entity_a} -> ${r.entity_b} (${r.type}) relates to countdown "${name}".`);
        }
      }
    }
  }
  const urgencyWords = ["imminent", "approaching", "deadline", "ticking", "countdown"];
  for (const [, entry] of novel.lore) {
    if (!entry.enabled) continue;
    const matches = entry.triggers.filter((t) => urgencyWords.includes(t.toLowerCase()));
    if (!matches.length) continue;
    const existing = [...novel.countdowns.keys()].some((n) => n.toLowerCase().includes(entry.key.toLowerCase()) || (entry.key && n.toLowerCase().includes(entry.key.toLowerCase())));
    if (!existing) out.push(`Countdown-creation advisory: lore "${entry.key}" mentions urgency ("${matches.join(", ")}") — create a countdown or ignore.`);
  }
  for (const [, npc] of novel.npcs) {
    const goal = npc.personality?.goals;
    if (!goal || goal.length < vowSuggestionMinChars()) continue;
    const alreadyVowed = novel.vows.some((v) => v.state === "active" && (v.description ?? "").toLowerCase().includes(goal.toLowerCase()));
    if (!alreadyVowed) out.push(`Vow-creation suggestion: ${npc.name} seeks "${goal}" — create a vow via manage_vow (action: set) or ignore.`);
  }
  const urgencyThreshold = configInt("TTRPG_NPC_URGENCY_THRESHOLD", 40);
  const currentSceneLoc = (novel.scene_location ?? "").toLowerCase();
  for (const [, npc] of novel.npcs) {
    const goal = npc.personality?.goals;
    if (!goal || goal.length < urgencyThreshold) continue;
    const inScene = !currentSceneLoc || (npc.location ?? "").toLowerCase() === currentSceneLoc || (npc.room_id ?? "") === currentSceneLoc;
    if (!inScene) continue;
    out.push(`Countdown-advancement advisory: ${npc.name}'s urgent goal "${goal}" — advance a countdown or ignore.`);
  }
  for (const f of novel.factions) {
    for (const g of f.goals) {
      const knownText = `${[...novel.lore.values()].map((l) => l.content).join(" ")} ${novel.story_journal.map((s) => s.entry).join(" ")}`.toLowerCase();
      const gTokens = g.toLowerCase().split(/\s+/).filter((t) => t.length > 3);
      const intersects = gTokens.some((t) => knownText.includes(t));
      if (!intersects) continue;
      const alreadyVowed = novel.vows.some((v) => v.state === "active" && (v.description ?? "").toLowerCase().includes(g.toLowerCase()));
      if (!alreadyVowed) out.push(`Faction-vow suggestion: ${f.name} seeks "${g}" — create a vow or ignore.`);
    }
  }
  for (const s of novel.secrets) {
    if (!s.world_target) continue;
    const targetRoom = [...novel.world.rooms.keys()].find((k) => k.toLowerCase() === s.world_target!.toLowerCase());
    if (targetRoom && sceneLoc && sceneLoc.startsWith(targetRoom.toLowerCase())) {
      out.push(`[world-linked] ${s.key}`);
    }
  }
  for (const f of novel.factions) {
    if (!f.territory?.length) continue;
    for (const t of f.territory) {
      if (sceneLoc && sceneLoc.startsWith(t.toLowerCase())) {
        out.push(hasFactionClock(f) ? `[territorial] ${f.name} (clock ${f.clock ?? 0}/${f.clock_max})` : `[territorial] ${f.name}`);
      }
    }
  }
  return out;
}
export function loreVisible(entry: LoreEntry, badge: Badge): boolean {
  if (badge === "game_master" || badge === "none") return true;
  return entry.visibility === "shared" || entry.visibility === "player_discovered";
}
export function lorePresenceSatisfied(novel: NovelState, entry: LoreEntry, badge: Badge): boolean {
  if (badge === "game_master" || badge === "none") return true;
  if (entry.visibility === "shared") return true;
  return (entry.known_by ?? []).some((id) => isPresent(novel, id));
}
export function loreActiveForSection(novel: NovelState, entry: LoreEntry): boolean {
  if (!entry.enabled) return false;
  if (entry.constant === true) return true;
  const scene = (novel.scene_description ?? "").toLowerCase();
  if ((entry.triggers ?? []).some((t: string) => scene.includes(String(t).toLowerCase()))) return true;
  if ((entry as any).sticky_remaining > 0) return true;
  if ((entry as any).world_target) {
    const target = String((entry as any).world_target).toLowerCase();
    const activeId = novel.active_entity_id;
    const actor: any = activeId ? (novel.entities.get(activeId) ?? novel.npcs.get(activeId)) : null;
    const room = String(actor?.current_room ?? novel.scene_location ?? "").toLowerCase();
    if (target && room && (room === target || room.includes(target) || target.includes(room))) return true;
    for (const thing of novel.world.things.values()) {
      const names = [String((thing as any).name ?? ""), String((thing as any).id ?? "")].map((s) => s.toLowerCase());
      if (names.includes(target) && String((thing as any).location ?? "").toLowerCase() === room) return true;
    }
  }
  if (entry.condition) return evaluateLoreCondition(entry.condition, novel).ok;
  return false;
}
export type LoreLine = { key: string; text: string; constant: boolean };
export function selectLoreLines(novel: NovelState, badge: Badge): { lines: LoreLine[]; usedChars: number; omitted: number } {
  const active = [...novel.lore.values()]
    .filter((e) => loreVisible(e, badge) && lorePresenceSatisfied(novel, e, badge) && loreActiveForSection(novel, e))
    .sort((a, b) => ((b as any).priority ?? 0) - ((a as any).priority ?? 0) || a.key.localeCompare(b.key));
  const budget = state.maxLoreTokens;
  const lines: LoreLine[] = [];
  let usedChars = 0;
  let omitted = 0;
  for (const entry of active) {
    const world = (entry as any).world_target ? ` [world] ${(entry as any).world_target}` : "";
    const text = `- [${entry.key}]${world} ${entry.content}`;
    if (budget !== null && Math.ceil((usedChars + text.length) / 4) > budget) { omitted++; continue; }
    usedChars += text.length;
    lines.push({ key: entry.key, text, constant: entry.constant === true });
  }
  return { lines, usedChars, omitted };
}
export function composeLoreSection(novel: NovelState, badge: Badge): string {
  const { lines, usedChars, omitted } = selectLoreLines(novel, badge);
  __set_recordedLoreBudget({ max_tokens: state.maxLoreTokens, used_tokens: Math.ceil(usedChars / 4), omitted_entries: omitted });
  if (lines.length === 0) return "";
  return `\n\n### Lore\n${lines.map((l) => l.text).join("\n")}`;
}
export function activeLoreKeys(novel: NovelState): Set<string> {
  const badge = getBadge();
  const keys = new Set<string>();
  for (const entry of novel.lore.values()) {
    if (loreVisible(entry, badge) && loreActiveForSection(novel, entry) && lorePresenceSatisfied(novel, entry, badge)) keys.add(entry.key);
  }
  return keys;
}
export function composeKnowledgeState(novel: NovelState, entity: any, _badge: Badge): string {
  let section = "";
  if (!entity) {
    section += `\n\n### Knowledge state\n[No active entity — knowledge state unavailable.]`;
    return section;
  }
  const activeId = entity.id;
  const present = isPresent(novel, activeId);
  const lines: string[] = [];
  const knownSecrets = novel.secrets.filter((s) => s.known_by.includes(activeId));
  for (const s of knownSecrets) lines.push(`Secret: ${s.key} — ${s.content}`);
  const rels = dedupeRelationships(novel).filter((r) => isRelationshipInvolving(novel, r, activeId));
  for (const r of rels) {
    const { a, b } = relationshipEndpoints(novel, r);
    lines.push(`Relationship: ${a.name} -> ${b.name} (${r.type})`);
  }
  for (const [, entry] of novel.lore) {
    if (!entry.enabled || entry.visibility !== "shared") continue;
    const triggered = entry.triggers.some((t) => novel.scene_description.toLowerCase().includes(t.toLowerCase()));
    if (triggered && present) lines.push(`Lore: [${entry.key}] ${entry.content}`);
  }
  for (const [, entry] of novel.lore) {
    if (!entry.enabled || entry.visibility !== "player_discovered") continue;
    if (!(entry.known_by ?? []).includes(activeId)) continue;
    const triggered = entry.triggers.some((t) => novel.scene_description.toLowerCase().includes(t.toLowerCase()));
    if (triggered && present) lines.push(`Lore: [${entry.key}] ${entry.content}`);
  }
  const discovered = novel.story_journal.filter((s) =>
    s.type === "consequence" && s.discovered && Array.isArray(s.entity_ids) && s.entity_ids.includes(activeId));
  for (const s of discovered) {
    const source = s.countdown_name
      ? ` (source: discovered_consequence, countdown: ${s.countdown_name})`
      : ` (source: discovered_consequence)`;
    lines.push(`[discovered] ${s.entry}${source}`);
  }
  const background = entity.personality?.background;
  if (background) {
    lines.push(`Background knowledge: ${background} — the character may know things their background implies (regional geography, academic knowledge, underworld contacts) without having witnessed them in a scene.`);
    const bgTokens = background.toLowerCase().split(/\s+/).filter((t: string) => t.length > 3);
    for (const [, entry] of novel.lore) {
      if (!entry.enabled || entry.visibility !== "shared") continue;
      const matched = entry.triggers.find((t: string) => bgTokens.some((bt: string) => bt.includes(t.toLowerCase()) || t.toLowerCase().includes(bt)));
      if (matched) lines.push(`[background-relevant] ${entry.key} (matched "${matched}")`);
    }
  }
  const explored = (entity.knowledge?.explored ?? []) as Array<{ type: string; name: string; at: string }>;
  if (explored.length > 0) {
    const rooms = explored.filter((e) => e.type === "room").map((e) => e.name);
    const things = explored.filter((e) => e.type === "thing").map((e) => e.name);
    const exploredLines = [`Explored: ${rooms.join(", ") || "(none)"}`];
    if (things.length > 0) exploredLines.push(`Seen things: ${things.join(", ")}`);
    lines.push(exploredLines.join(" | "));
  }
  const perceptions = novel.perception_ledger.filter((p) => p.entity_id === activeId).slice(-10);
  for (const p of perceptions) {
    const ordinal = p.event_ordinal !== null ? ` [#${p.event_ordinal}]` : "";
    lines.push(`Perceived (${p.witness}${p.sense ? `/${p.sense}` : ""}): ${p.summary}${ordinal}`);
  }
  section += `\n\n### Knowledge state`;
  if (!present) section += `\n[Entity not present in this scene]`;
  if (lines.length === 0) {
    section += `\n[No known information.]`;
  } else {
    section += `\n${lines.join("\n")}`;
  }
  return section;
}
export function composeNotesSection(novel: NovelState, badge: Badge): string {
  const allScopes = badge === "game_master" || badge === "none";
  const visible = novel.notes.filter((n) => allScopes || n.badge_scope !== "game_master");
  if (visible.length === 0) return "";
  const lines = visible.map((n) => `- ${n.key} [${n.badge_scope}]: ${n.content.length > 100 ? n.content.slice(0, 100) + "…" : n.content}`);
  return `\n\n### Notes (notes)\n${lines.join("\n")}`;
}
export type NarrativeRole = "game_master" | "player";
export function narrativeRole(novel: NovelState): NarrativeRole | null {
  const setting = (process.env.TTRPG_AI_ROLE ?? "counterpart").toLowerCase();
  if (setting === "game_master" || setting === "player") return setting;
  if (novel.badge === "none") return null;
  return novel.badge === "game_master" ? "player" : "game_master";
}
export function narratorVisibilityMode(): "strict" | "advisory" {
  const raw = (process.env.TTRPG_NARRATOR_VISIBILITY ?? "advisory").toLowerCase();
  if (raw === "strict" || raw === "advisory") return raw;
  if (!visibilityModeWarned) {
    __set_visibilityModeWarned(true);
    process.stderr.write(`[holonovel] unknown TTRPG_NARRATOR_VISIBILITY '${raw}'; using advisory\n`);
  }
  return "advisory";
}
export interface ClearedFacts {
  role: NarrativeRole;
  audience: Badge;
  pov: { entity_id: string | null; entity_name: string | null; mode: "character" | "omniscient" };
  scene: string;
  knowledge: string;
  npcs: Array<Record<string, any>>;
  gm_only: string[];
}
export function composeClearedFacts(novel: NovelState, role: NarrativeRole): ClearedFacts {
  const entity = state.getActiveEntity();
  const isGM = role === "game_master";
  const knowledge = composeKnowledgeState(novel, entity, isGM ? "game_master" : "player");
  const npcs = [...novel.npcs.values()].map((npc) => sanitizeNpcForBadge(npc, isGM));
  const gm_only: string[] = [];
  if (isGM) {
    for (const s of novel.secrets) gm_only.push(`Secret: ${s.key} — ${s.content}`);
    for (const [, entry] of novel.lore) {
      if (entry.enabled && entry.visibility !== "shared") gm_only.push(`Lore: [${entry.key}] ${entry.content}`);
    }
    for (const note of novel.notes) {
      if (note.badge_scope === "game_master") gm_only.push(`Note: [${note.key}] ${note.content}`);
    }
    for (const [, npc] of novel.npcs) {
      if (npc.mind) gm_only.push(`NPC mind (${npc.name}): ${JSON.stringify(npc.mind)}`);
    }
  }
  return {
    role,
    audience: novel.badge,
    pov: { entity_id: entity?.id ?? null, entity_name: entity?.name ?? null, mode: novel.pov_mode },
    scene: novel.scene_description ?? "",
    knowledge,
    npcs,
    gm_only,
  };
}
export function sceneToneLines(sceneTypes: readonly string[] | undefined): string[] {
  const active = (sceneTypes ?? []).map((t) => String(t).toLowerCase());
  const directives = active
    .map((t) => SCENE_TONE[t])
    .filter((d): d is string => Boolean(d));
  const chosen = directives.length > 0 ? directives : [SCENE_TONE.neutral];
  return [`### Scene tone`, ...chosen.map((d) => `- ${d}`)];
}
export function composeNarrationClearance(novel: NovelState, role: NarrativeRole): string {
  const facts = composeClearedFacts(novel, role);
  const lines: string[] = [
    `## Narration clearance`,
    `**Narrative role:** ${role === "game_master" ? "Game Master" : "Player"}`,
    `**Audience:** ${badgeLabel(facts.audience)}`,
    `**Scene:** ${facts.scene || "[no scene set]"}`,
    ...sceneToneLines(novel.scene_type),
    `### Point of view`,
    facts.pov.mode === "character" && facts.pov.entity_name
      ? `Describe the scene through ${facts.pov.entity_name}'s eyes — what they see, hear, and feel.`
      : "POV: none — narration is omniscient.",
    `### Cleared knowledge`,
    facts.knowledge.trim() || "[No known information.]",
  ];
  if (facts.npcs.length > 0) {
    lines.push(`### Present characters`);
    for (const npc of facts.npcs) {
      const desc = npc.description ? ` — ${npc.description}` : "";
      lines.push(`- ${npc.name}${npc.disposition ? ` (${npc.disposition})` : ""}${desc}`);
    }
  }
  if (role === "game_master" && facts.gm_only.length > 0) {
    lines.push(`### GM-only facts`);
    lines.push(...facts.gm_only);
  }
  if (facts.npcs.length > 0) {
    const cast = novel.social_cast;
    const selected = cast.selected ? facts.npcs.find((n: any) => n.id === cast.selected) : undefined;
    const unspoken = facts.npcs.find((n: any) => !cast.spoken.includes(n.id));
    const speaker = selected ?? unspoken ?? facts.npcs[0];
    lines.push(`### Speaker this turn`);
    lines.push(`- ${speaker.name}${selected ? " (manual selection)" : ""}.`);
    if (role === "game_master" && facts.npcs.length >= 2) {
      const ordered = [...facts.npcs].sort((a: any, b: any) => (Number(b.talkativeness) || 50) - (Number(a.talkativeness) || 50));
      lines.push(`- Talkativeness order: ${ordered.map((n: any) => `${n.name} ${Number(n.talkativeness) || 50}`).join(", ")}.`);
    }
  }
  if (facts.npcs.length >= 2) {
    lines.push(`### Cast direction`);
    lines.push(`- Name the speaker for this turn before their dialogue.`);
    lines.push(`- Never speak for the player character or decide the player's actions.`);
    lines.push(`- Render each NPC from its voice and voice examples; keep voices distinct.`);
  }
  lines.push(`### Narration contract`);
  lines.push(NARRATION_CONTRACT);
  if (novel.narrative_directive) {
    lines.push(`### Narrative directive`);
    lines.push(novel.narrative_directive);
  }
  const voiceProfiles = effectiveWisdomItems("narrative_voices").filter(badgeCanSeeWisdom);
  if (voiceProfiles.length > 0) {
    lines.push(`### Narrative voices`);
    for (const v of voiceProfiles.slice(0, 3)) {
      lines.push(`- ${v.name}${v.description ? ` — ${String(v.description).slice(0, 320)}` : ""}`);
    }
  }
  lines.push(`### Narration instruction`);
  lines.push(`Narrate only from the cleared facts above. Do not state, hint at, or imply anything absent from them. Before emitting prose for a Player or Observer audience, call manage_diagnostics (action: visibility_check, text: "<draft>") and use the returned text.`);
  return applyPromptBudget(lines.join("\n"));
}
export const VISIBILITY_KEY_ALLOWLIST = new Set([
  "trap", "door", "key", "secret", "treasure", "gold", "map", "clue",
  "tower", "dragon", "murder", "room", "chest", "guard", "king", "queen",
]);
export function escapeRegExpLiteral(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
export function visibilityAudienceScans(audience: Badge): boolean {
  return audience === "player" || audience === "observer";
}
export interface VisibilityTarget { kind: string; phrase: string; key: boolean }
export function collectVisibilityTargets(novel: NovelState): VisibilityTarget[] {
  const targets: VisibilityTarget[] = [];
  const activeId = state.getActiveEntity()?.id;
  for (const s of novel.secrets) {
    if (s.badge_scope !== "game_master") continue;
    if (activeId && s.known_by.includes(activeId)) continue;
    targets.push({ kind: "secret key", phrase: s.key, key: true });
    targets.push({ kind: "secret content", phrase: s.content, key: false });
  }
  for (const [, entry] of novel.lore) {
    if (!entry.enabled) continue;
    const gmOnly = entry.visibility === "gm_only";
    const undiscovered = entry.visibility === "player_discovered" && !(activeId && entry.known_by.includes(activeId));
    if (!gmOnly && !undiscovered) continue;
    const kind = gmOnly ? "GM-only lore" : "undiscovered lore";
    targets.push({ kind: `${kind} key`, phrase: entry.key, key: true });
    targets.push({ kind: `${kind} content`, phrase: entry.content, key: false });
  }
  for (const note of novel.notes) {
    if (note.badge_scope !== "game_master") continue;
    targets.push({ kind: "GM-only note key", phrase: note.key, key: true });
    targets.push({ kind: "GM-only note content", phrase: note.content, key: false });
  }
  for (const [, npc] of novel.npcs) {
    const directive = (npc as any)?.mind?.directive;
    if (typeof directive === "string" && directive.length > 0) targets.push({ kind: "NPC mind directive", phrase: directive, key: false });
  }
  for (const r of novel.subjective_memory ?? []) {
    targets.push(...disclosureScanTargets(r, activeId ?? null));
  }
  return targets;
}
export function scanDraft(draft: string, targets: VisibilityTarget[]): { text: string; kinds: string[] } {
  let text = draft;
  const kinds: string[] = [];
  for (const target of targets) {
    const phrase = (target.phrase ?? "").trim();
    if (phrase.length < 4) continue;
    if (target.key && VISIBILITY_KEY_ALLOWLIST.has(phrase.toLowerCase())) continue;
    if (!target.key && phrase.length < 12) continue;
    const escaped = escapeRegExpLiteral(phrase);
    const pattern = target.key
      ? new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "giu")
      : new RegExp(escaped, "gi");
    if (!pattern.test(text)) continue;
    pattern.lastIndex = 0;
    kinds.push(target.kind);
    text = text.replace(pattern, "[redacted]");
  }
  return { text, kinds };
}
export const PARAMETER_CEILING = 8;
export interface MetadataCache {
  fingerprint: string;
  toolsListBytes: number;
  toolParameterCounts: Record<string, number>;
  toolRequiredParamCounts: Record<string, number>;
  actionToolNames: Set<string>;
  promptBytes: number;
}
export interface PackagePromptEntry { slug: string; prompt: RulesetPrompt }
export function registrationFingerprint(): string {
  const tools = registeredToolMap();
  const prompts = (server as any)._registeredPrompts ?? {};
  return crypto.createHash("sha1")
    .update([...Object.keys(tools)].sort().join(","))
    .update("|")
    .update([...Object.keys(prompts)].sort().join(","))
    .update("|")
    .update([...packagePrompts.keys()].sort().join(","))
    .update("|")
    .update([...rulesets.installedSlugs()].sort().join(","))
    .digest("hex");
}
export function isOptionalShape(schema: any, key: string): boolean {
  const field = schema?.shape?.[key];
  if (!field) return true;
  const def = field._def ?? field._zod?.def ?? {};
  const typeName = def.typeName ?? field.constructor?.name ?? "";
  if (typeName === "ZodOptional") return true;
  return !!def.innerType || !!field.isOptional?.();
}
export function computeToolMetrics() {
  const tools: Record<string, any> = registeredToolMap();
  let bytes = 0;
  const counts: Record<string, number> = {};
  const requiredCounts: Record<string, number> = {};
  const actionToolNames = new Set<string>();
  for (const [name, tool] of Object.entries(tools)) {
    const desc = (tool?.description ?? "");
    const schema = tool?.inputSchema;
    const shape = (schema && (schema as any).shape) ? Object.keys((schema as any).shape) : [];
    counts[name] = shape.length;
    let required = 0;
    for (const key of shape) {
      if (!isOptionalShape(schema, key)) required++;
    }
    requiredCounts[name] = required;
    if (shape.includes("action")) actionToolNames.add(name);
    bytes += Buffer.byteLength(desc, "utf-8") + 64; // name overhead + description
    for (const key of shape) bytes += Buffer.byteLength(key, "utf-8") + 16;
  }
  return { bytes, counts, requiredCounts, actionToolNames };
}
export function schemaSurfaceMetrics() {
  const tools: Record<string, any> = registeredToolMap();
  const nestedCount: Record<string, number> = {};
  const discriminators: Record<string, { param: string; type: string }> = {};
  for (const [name, tool] of Object.entries(tools)) {
    const schema = tool?.inputSchema;
    const shape = (schema && (schema as any).shape) ? Object.keys((schema as any).shape) : [];
    const nested = shape.filter((k: string) => {
      const t = (schema as any).shape[k];
      return t && ["ZodUnion", "ZodArray", "ZodObject"].some((s) => t._zod?.constructor?.name === s || t.constructor?.name === s);
    });
    if (nested.length > 0) nestedCount[name] = nested.length;
    for (const d of ["action", "mode", "kind"]) {
      if (shape.includes(d)) {
        discriminators[name] = { param: d, type: String((schema as any).shape[d]?.constructor?.name ?? "enum") };
        break;
      }
    }
  }
  return { nested_input_counts: nestedCount, action_discriminators: discriminators };
}
export function hostToolQuality() {
  const tools: Record<string, any> = registeredToolMap();
  const hostNames = Object.keys(TOOL_ANNOTATIONS).filter((n) => n in tools);
  const names = new Set(hostNames);
  const defects: Record<string, string[]> = {};
  for (const name of hostNames) {
    const tool = tools[name];
    const desc = typeof tool?.description === "string" ? tool.description : "";
    const lower = desc.toLowerCase();
    const list: string[] = [];
    if (!lower.includes("use when") || !lower.includes("do not use when")) list.push("missing three-clause structure");
    const title = typeof tool?.title === "string" ? tool.title : "";
    if (title.length < name.length) list.push("title shorter than name");
    const notIdx = lower.indexOf("do not use when");
    if (notIdx !== -1) {
      const clause = desc.slice(notIdx);
      if (![...names].some((n) => n !== name && clause.includes(n))) list.push("no sibling tool named in Do-NOT clause");
    }
    if (list.length > 0) defects[name] = list;
  }
  return { checked: hostNames.length, defective: Object.keys(defects).length, defects };
}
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
export function registeredToolDefinitions(): ToolDefinition[] {
  const tools: Record<string, any> = registeredToolMap();
  const hidden = hiddenAliasNames(surfaceRegistry());
  return Object.entries(tools).filter(([name]) => !hidden.has(name) && packageToolVisible(name)).map(([name, tool]) => ({
    name,
    title: typeof tool?.title === "string" ? tool.title : "",
    description: typeof tool?.description === "string" ? tool.description : "",
    inputSchema: zodToJsonSchema(tool?.inputSchema),
    outputSchema: tool?.outputSchema ?? null,
    annotations: tool?.annotations ?? null,
    _meta: { ruleset: packageSlugForTool(name) ?? null },
  }));
}
export interface CatalogSize { bytes: number; tokens: number; }
export interface MeasuredSurface { full: CatalogSize; standard: CatalogSize; small: CatalogSize; active: CatalogSize; }
export function scopedCatalog<T extends { name: string }>(tools: T[], all = false): T[] {
  if (all) return tools;
  const slugs = rulesets.installedSlugs();
  if (slugs.length === 0) return tools;
  const active = state.activeNovel?.ruleset;
  return tools.filter((tool) => {
    const pkg = slugs.find((slug) => tool.name.startsWith(`${slug}_`));
    return pkg === undefined || pkg === active;
  });
}
export function catalogSize(tools: unknown[]): CatalogSize {
  const bytes = Buffer.byteLength(JSON.stringify(tools), "utf-8");
  return { bytes, tokens: Math.ceil(bytes / 4) };
}
export function measuredSurface(): MeasuredSurface {
  const fingerprint = registrationFingerprint();
  const activeGroup = activeSurfaceGroup();
  const activeSlug = state.activeNovel?.ruleset ?? "";
  if (surfaceMeasurementCache
    && surfaceMeasurementCache.fingerprint === fingerprint
    && surfaceMeasurementCache.activeGroup === activeGroup
    && surfaceMeasurementCache.activeSlug === activeSlug) {
    return surfaceMeasurementCache.result;
  }
  const registry = surfaceRegistry();
  const definitions = scopedCatalog((liveToolCache ?? registeredToolDefinitions()) as any[]);
  const sizeFor = (profile: "full" | "standard" | "small", group: string | null = null): CatalogSize =>
    catalogSize(projectSurfaceTools(definitions as any, { profile, group, activeGroup, registry }) as unknown[]);
  const full = sizeFor("full");
  const standard = sizeFor("standard");
  let small: CatalogSize = { bytes: 0, tokens: 0 };
  for (const group of registry?.taxonomy.groups ?? []) {
    const measured = sizeFor("small", group);
    if (measured.bytes > small.bytes) small = measured;
  }
  const result = { full, standard, small, active: { full, standard, small }[surfaceProfile()] };
  __set_surfaceMeasurementCache({ fingerprint, activeGroup, activeSlug, result });
  return result;
}
export function activeCatalogText(): string {
  const registry = surfaceRegistry();
  const definitions = scopedCatalog((liveToolCache ?? registeredToolDefinitions()) as any[]);
  return JSON.stringify(
    projectSurfaceTools(definitions as any, {
      profile: surfaceProfile(),
      group: null,
      activeGroup: activeSurfaceGroup(),
      registry,
    }) as unknown[],
  );
}
export function contextSectionTexts(): Record<string, string> {
  const novel = state.activeNovel;
  const isGM = getBadge() === "game_master" || getBadge() === "none";
  const prompts: Record<string, any> = (server as any)._registeredPrompts ?? {};
  const promptText = Object.entries(prompts)
    .map(([name, prompt]) => `${name} ${prompt?.description ?? ""}`.trim())
    .sort()
    .join("\n");
  const resourceText = REQ022_URI_CATALOG.map(({ template, title }) => `${template} ${title}`).join("\n");
  const sceneText = novel
    ? JSON.stringify({
      location: novel.scene_location ?? null,
      description: novel.scene_description ?? "",
      entities: novel.entities.size,
      npcs: novel.npcs.size,
    })
    : "";
  const memoryText = novel
    ? deriveRecentTier(
      isGM ? novel.event_log : novel.event_log.filter((e) => e.source !== "game_master"),
      configInt("TTRPG_MEMORY_RECENT_EVENTS", 10),
    ).text
    : "";
  let lastOutputKey: string | undefined;
  for (const [key, payload] of outputStore) if (outputReadable(payload)) lastOutputKey = key;
  return {
    tool_catalog: activeCatalogText(),
    registered_prompts: promptText,
    resource_directory: resourceText,
    scene_state: sceneText,
    memory_tiers: memoryText,
    last_tool_output: lastOutputKey ? outputStore.get(lastOutputKey)!.pointer : "",
  };
}
export function contextLedgerReport(budgetTokens?: number) {
  const report = buildContextLedger({ profile: surfaceProfile(), sections: contextSectionTexts() });
  if (budgetTokens === undefined) return report;
  return { ...report, allocation: allocateContextBudget(report, budgetTokens) };
}
export function hostToolDefinitions(): ToolDefinition[] {
  const slugs = rulesets.installedSlugs();
  return registeredToolDefinitions().filter(
    (d) => !slugs.some((slug) => d.name.startsWith(`${slug}_`)),
  );
}
export function recordedDisambiguationAxes(): Record<string, string[]> | undefined {
  try {
    const data = JSON.parse(fs.readFileSync(path.join(path.dirname(__filename), "..", "tool-disambiguation.json"), "utf-8"));
    const axes: Record<string, string[]> = {};
    for (const [name, entry] of Object.entries(data.axes ?? {})) {
      axes[name] = Array.isArray((entry as any)?.resolves) ? (entry as any).resolves : [];
    }
    return axes;
  } catch {
    return undefined;
  }
}
export function computeTdqsHealth() {
  const report = conformanceReport(hostToolDefinitions(), undefined, recordedDisambiguationAxes());
  return {
    scope: "host" as const,
    tool_count: report.toolCount,
    mean_tdqs: report.meanTdqs,
    min_tdqs: report.minTdqs,
    description_quality: report.descriptionQuality,
    description_quality_tier: report.descriptionQualityTier,
    below_passing: report.belowPassing,
    hard_gate_defects: report.hardGateDefects,
    coherence: report.coherence,
    shadowing_risks: report.shadowingRisks,
  };
}
export function tdqsHealth() {
  const fingerprint = registrationFingerprint();
  if (tdqsHealthCache?.fingerprint === fingerprint) return tdqsHealthCache.result;
  const result = computeTdqsHealth();
  __set_tdqsHealthCache({ fingerprint, result });
  return result;
}
export function promptScaffoldBytes() {
  const prompts: any[] = (server as any)._registeredPrompts ? Object.values((server as any)._registeredPrompts) : [];
  const hostBytes = prompts.reduce((n, p) => n + Buffer.byteLength(p?.description ?? "", "utf-8") + Buffer.byteLength(p?.name ?? "", "utf-8") + 32, 0);
  const packageBytes = packagePromptList().reduce((n, p) => n + Buffer.byteLength(p.description, "utf-8") + Buffer.byteLength(p.name, "utf-8") + 32, 0);
  return hostBytes + packageBytes;
}
export function cachedMetadata(): MetadataCache {
  const fp = registrationFingerprint();
  if (metadataCache && metadataCache.fingerprint === fp) {
    __set_cacheHits(cacheHits + 1);
    return metadataCache;
  }
  __set_cacheMisses(cacheMisses + 1);
  const { bytes, counts, requiredCounts, actionToolNames } = computeToolMetrics();
  __set_metadataCache({
    fingerprint: fp,
    toolsListBytes: bytes,
    toolParameterCounts: counts,
    toolRequiredParamCounts: requiredCounts,
    actionToolNames,
    promptBytes: promptScaffoldBytes(),
  });
  return metadataCache!;
}
export interface SurfaceDeclaration {
  group: string;
  phases: string[];
  entry: boolean;
  mutation_class: string;
  ruleset: string | null;
  preconditions: string[];
  successors: string[];
  edges: string[];
  compatibility?: { replacement: string; retired?: boolean };
}
export interface SurfaceRegistry {
  schema_version: number;
  taxonomy: { groups: string[]; phases: string[]; mutation_classes: string[] };
  actions: Record<string, SurfaceDeclaration>;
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
export function searchMaxTokens(): number {
  const raw = process.env.TTRPG_SEARCH_MAX_TOKENS;
  const n = raw === undefined ? NaN : Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 20000;
}
export function mintTurnHandle(intent: string): string {
  const id = crypto.randomUUID();
  turnHandles.set(id, { intent, created: Date.now() });
  while (turnHandles.size > 64) {
    const oldest = turnHandles.keys().next().value;
    if (oldest) turnHandles.delete(oldest);
  }
  return id;
}
export function toolResultText(result: any): string {
  return (result?.content ?? []).map((part: any) => part?.text ?? "").join("\n");
}
export function surfaceProfile(): "full" | "standard" | "small" {
  return configEnum<"full" | "standard" | "small">("TTRPG_SURFACE_PROFILE", ["full", "standard", "small"], "full");
}
// REQ-669 — output language governs narrative and prompt prose only.
export function activeLanguage(): string {
  return configLocale("TTRPG_LANGUAGE", "en-US");
}
export function activeSurfaceGroup(): string {
  const novel = state.activeNovel;
  if (!novel) return "table";
  if (novel.combat?.active) return "resolve";
  return "explore";
}
export function toolGroupSet(name: string): Set<string> {
  return surfaceToolGroups(surfaceRegistry(), name);
}
export function projectToolList<T extends { name: string }>(
  tools: T[],
  group?: string,
  profile?: string,
): T[] {
  const requested =
    profile === "full" || profile === "standard" || profile === "small" ? profile : surfaceProfile();
  return projectSurfaceTools(tools as any, {
    profile: requested,
    group: group ?? null,
    activeGroup: activeSurfaceGroup(),
    registry: surfaceRegistry(),
  }) as T[];
}
export interface GroupDirectoryEntry {
  group: string;
  entry: string | null;
  tools: string[];
  actions: number;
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
export function liveSurfaceActions(): Set<string> {
  const live = new Set<string>();
  for (const [name, tool] of Object.entries(registeredToolMap())) {
    const action = (tool as { inputSchema?: { shape?: Record<string, any> } })?.inputSchema?.shape?.action;
    const values =
      action?._def?.values ?? action?._def?.innerType?._def?.values ?? action?._def?.type?._def?.values;
    if (Array.isArray(values) && values.length) {
      for (const value of values) live.add(`${name}.${String(value)}`);
    } else {
      live.add(name);
    }
  }
  return live;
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
export function uriSegment(id: string | number): string {
  return encodeURIComponent(String(id));
}
export function auditArgsForBadge(entry: any, isGM: boolean): string {
  const raw = entry?.args;
  if (isGM) return typeof raw === "string" ? raw : (raw == null ? "" : JSON.stringify(raw));
  const strip = (value: any): any => {
    if (!value || typeof value !== "object") return value;
    const { session_id: _sessionId, ...rest } = value as Record<string, any>;
    return rest;
  };
  let parsed: any;
  try {
    parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {
    parsed = undefined;
  }
  if (parsed && typeof parsed === "object") {
    if (entry?.tool === "[session-boundary]") {
      const { started_at, ended_at } = parsed as any;
      return JSON.stringify({ started_at, ended_at });
    }
    return JSON.stringify(strip(parsed));
  }
  return String(raw ?? "")
    .replace(/"session_id"\s*:\s*"[^"]*"/g, '"session_id":"[redacted]"')
    .replace(/session_id\s*[:=]\s*\S+/g, "session_id:[redacted]");
}
export function roomVisibleThings(world: WorldModel, room: WorldRoom): Array<{ id: string; thing: WorldThing }> {
  const surface = new Set<string>();
  const direct: Array<{ id: string; thing: WorldThing }> = [];
  for (const [id, thing] of world.things) {
    if (thing.locationType !== "room" || thing.location?.toLowerCase() !== room.name.toLowerCase()) continue;
    direct.push({ id, thing });
    const kind = thing.kind;
    if (kind === "supporter" || (kind === "container" && (!thing.openable || thing.open))) {
      surface.add(thing.name.toLowerCase());
    }
  }
  const nested: Array<{ id: string; thing: WorldThing }> = [];
  for (const [id, thing] of world.things) {
    if (thing.locationType === "room") continue;
    if (thing.location && surface.has(thing.location.toLowerCase())) nested.push({ id, thing });
  }
  return [...direct, ...nested];
}
export function buildNovelGraph(novel: NovelState, projection: string | undefined): Record<string, unknown> {
  const isGM = novel.badge === "game_master" || novel.badge === "none";
  const revealedSecrets = novel.secrets.filter(s => s.known_by.length > 0 || isGM);
  if (projection === "political") {
    return {
      projection: "political",
      factions: novel.factions.map(f => ({ id: f.id, name: f.name, goals: f.goals ?? [] })),
      npcs: [...novel.npcs.values()].map(n => ({ id: n.id, name: n.name, disposition: n.disposition, location: n.location })),
      relationships: dedupeRelationships(novel).map((r) => {
        const { a, b } = relationshipEndpoints(novel, r);
        return { entity_a: a.name, entity_b: b.name, type: r.type, value: r.value, description: r.description };
      }),
    };
  }
  if (projection === "timeline") {
    const recent = novel.story_journal.slice(-10).map(s => ({ type: s.type, entry: s.entry, timestamp: s.timestamp ?? null }));
    return {
      projection: "timeline",
      entities: [...novel.entities.values()].map(e => ({ id: e.id, name: e.name })),
      npcs: [...novel.npcs.values()].map(n => ({ id: n.id, name: n.name })),
      story: recent,
    };
  }
  if (projection === "geography") {
    return {
      projection: "geography",
      rooms: [...novel.world.rooms.entries()].map(([name, room]) => {
        const locatedNpcs = [...novel.npcs.values()].filter(n => (n.location ?? "").toLowerCase() === name.toLowerCase()).map(n => n.name);
        const things = [...novel.world.things.values()].filter(t => (t.location ?? "").toLowerCase() === name.toLowerCase() && t.locationType === "room").map(t => t.name);
        const exits = [...room.exits.entries()].map(([dir, target]) => ({ direction: dir, target }));
        return { name, npcs: locatedNpcs, things, exits };
      }),
    };
  }
  return {
    entities: [...novel.entities.values()].map(e => ({ id: e.id, name: e.name })),
    npcs: [...novel.npcs.values()].map(n => ({ id: n.id, name: n.name, disposition: n.disposition, location: n.location })),
    lore_connections: [...novel.lore.values()].filter(l => l.enabled && loreVisible(l, novel.badge)).map(l => ({ key: l.key })),
    secrets: revealedSecrets.map(s => ({ key: s.key, known_by: s.known_by })),
    factions: novel.factions.map(f => ({ id: f.id, name: f.name })),
  };
}
export function rosterTypeGroups(type: "class" | "race"): string {
  const groups = new Map<string, Array<{ id: string; name: string }>>();
  for (const [id, entry] of state.roster) {
    const fields = rosterListingFields(entry);
    const value = type === "class" ? fields.class : fields.race;
    const key = typeof value === "string" ? value : "(undefined)";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push({ id, name: entry.name });
  }
  return JSON.stringify({
    type,
    reserved_token: true,
    groups: [...groups.entries()].map(([value, entries]) => ({ value, entries })),
  }, null, 2);
}
export function _adventureSynthesisLines(): string {
  const manifest: any = state.wisdomManifest;
  if (!manifest) return "";
  const tier1 = (list: any[]): number => (list ?? []).filter((i: any) => ["vendor", "ruleset"].includes(String(i?.tag ?? ""))).length;
  const inert = (list: any[]): number => (list ?? []).filter((i: any) => ["supplementary", "player"].includes(String(i?.tag ?? ""))).length;
  const active = tier1(manifest.voice_examples) + tier1(manifest.lore_templates);
  const inertCount = inert(manifest.voice_examples) + inert(manifest.lore_templates);
  const parts: string[] = [];
  if (active > 0) parts.push(`Synthesis: ${active} item(s) active for this adventure. Review at \`synthesis://status\`.`);
  if (inertCount > 0) parts.push(`Community synthesis items: ${inertCount} inert — activate with manage_synthesis (action: activate).`);
  return parts.length > 0 ? `\n\n${parts.join(" ")}` : "";
}
export function isModuleEnabled(module: string): boolean {
  return state.activeNovel?.synthesis_module_enabled?.[module] !== false;
}
export function isWisdomItemActive(module: string, item: any): boolean {
  if (!isModuleEnabled(module)) return false;
  const key = String(item?.key ?? "");
  if (!key) return false;
  const novel = state.activeNovel;
  if ((novel?.synthesis_deactivated?.[module] ?? []).includes(key)) return false;
  if (module === "action_patterns") return true;
  const tag = String(item?.tag ?? "");
  if (tag === "vendor" || tag === "ruleset" || tag === "player") return true;
  return (novel?.synthesis_activated?.[module] ?? []).includes(key);
}
export function effectiveWisdomItems(module: string): any[] {
  const manifest: any = state.wisdomManifest;
  if (!manifest) return [];
  if (module === "briefing_order") {
    const bo: any = manifest.briefing_order;
    if (!bo) return [];
    return isWisdomItemActive(module, { ...bo, key: bo.key ?? "briefing-order", tag: bo.tag ?? "vendor" }) ? [bo] : [];
  }
  let items: any[];
  if (module === "adventure_advice") {
    const adv = manifest.adventure_advice ?? {};
    items = [...(adv.templates ?? []), ...(adv.scenario_starters ?? []), ...(adv.table_expansions ?? [])];
  } else {
    items = manifest[module] ?? [];
  }
  return (Array.isArray(items) ? items : []).filter((i) => isWisdomItemActive(module, i));
}
export function moduleItemKeys(module: string): string[] {
  const manifest: any = state.wisdomManifest;
  const novel = state.activeNovel;
  const keys: string[] = [];
  if (manifest) {
    if (module === "briefing_order") keys.push("briefing-order");
    else if (module === "adventure_advice") {
      const adv = manifest.adventure_advice ?? {};
      [...(adv.templates ?? []), ...(adv.scenario_starters ?? []), ...(adv.table_expansions ?? [])].forEach((i: any) => { if (i?.key) keys.push(i.key); });
    } else {
      (manifest[module] ?? []).forEach((i: any) => { if (i?.key) keys.push(i.key); });
    }
  }
  (novel?.player_synthesis?.[module] ?? []).forEach((i: any) => { if (i?.key) keys.push(i.key); });
  return keys;
}
export function synthesisCitationItems(): Array<{ module: string; key: string | number; claim: string; item: any }> {
  const manifest: any = state.wisdomManifest;
  const out: Array<{ module: string; key: string | number; claim: string; item: any }> = [];
  const push = (module: string, key: string | number, claim: string, item: any): void => {
    out.push({ module, key: key ?? "", claim, item });
  };
  if (manifest) {
    (manifest.voice_examples ?? []).forEach((i: any) => { push("voice_examples", i.key, i.content ?? "", i); });
    (manifest.lore_templates ?? []).forEach((i: any) => { push("lore_templates", i.key, i.content ?? "", i); });
    (manifest.action_patterns ?? []).forEach((i: any) => { push("action_patterns", i.key, i.intent ?? "", i); });
    (manifest.supplementary_guidance ?? []).forEach((i: any) => { push("supplementary_guidance", i.key, i.content ?? "", i); });
    (manifest.narrative_voices ?? []).forEach((i: any) => { push("narrative_voices", i.key, i.description ?? "", i); });
    if (manifest.briefing_order) {
      push("briefing_order", "briefing-order", manifest.briefing_order.reason ?? "", manifest.briefing_order);
    }
    const adv = manifest.adventure_advice ?? {};
    [...(adv.templates ?? []), ...(adv.scenario_starters ?? []), ...(adv.table_expansions ?? [])]
      .forEach((i: any) => { push("adventure_advice", i.key, i.content ?? "", i); });
  }
  for (const s of state.activeNovel?.supplementary_rulesets ?? []) {
    for (const w of (s as any).wisdom ?? []) {
      push((w as any).module ?? "supplementary_guidance", (w as any).key, (w as any).content ?? "", { ...(w as any), source_url: (w as any).source_url ?? `supplementary://${(s as any).slug}` });
    }
  }
  return out;
}
export function rulingConfidence(values: Array<string | undefined>): "HIGH" | "MEDIUM" | "LOW" {
  const rank: Record<string, number> = { HIGH: 3, MEDIUM: 2, LOW: 1 };
  let lowest = "HIGH";
  for (const v of values) {
    const key = String(v ?? "LOW").toUpperCase();
    const normalized = rank[key] ? key : "LOW";
    if ((rank[normalized] ?? 0) < (rank[lowest] ?? 0)) lowest = normalized;
  }
  return lowest as "HIGH" | "MEDIUM" | "LOW";
}
export function nextRulingId(entries: Array<{ id: string }>): string {
  const used = new Set<number>();
  for (const e of entries) {
    const m = /^ruling_(\d+)$/.exec(e.id);
    if (m) used.add(parseInt(m[1], 10));
  }
  let n = 1;
  while (used.has(n)) n++;
  return `ruling_${n}`;
}
export function rulingCap(): number {
  return Math.max(0, configInt("TTRPG_MAX_RULING_ENTRIES", 500));
}
export function badgeCanSeeWisdom(item: any): boolean {
  const badge = getBadge();
  if (badge === "game_master" || badge === "none") return true;
  return item?.badge_scope !== "game_master";
}
export interface GuidanceItemBase {
  badge_scope?: string;
  provenance: string;
  confidence: "HIGH" | "MEDIUM" | "LOW";
}
export interface GuidanceVoiceItem extends GuidanceItemBase {
  key: string;
  name: string;
  media_title: string;
  media_type: string;
  source: string;
  description: string;
}
export interface GuidanceToneItem extends GuidanceItemBase {
  text: string;
  anchor: string | null;
}
export const GUIDANCE_CONFIDENCE_RANK: Record<string, number> = { HIGH: 0, MEDIUM: 1, LOW: 2 };
export function guidanceConfidence(item: any): "HIGH" | "MEDIUM" | "LOW" {
  const c = String(item?.confidence ?? "").toUpperCase();
  return c === "MEDIUM" || c === "LOW" ? (c as "MEDIUM" | "LOW") : "HIGH";
}
export function canSeeGuidanceItem(item: { badge_scope?: string }, callerBadge: string): boolean {
  if (callerBadge === "game_master" || callerBadge === "none") return true;
  return item?.badge_scope !== "game_master";
}
export function guidanceRank(a: GuidanceItemBase, b: GuidanceItemBase): number {
  return (GUIDANCE_CONFIDENCE_RANK[a.confidence] ?? 0) - (GUIDANCE_CONFIDENCE_RANK[b.confidence] ?? 0);
}
export function guidanceVoiceItems(viewBadge: string): GuidanceVoiceItem[] {
  const source = state.wisdomManifest
    ? effectiveWisdomItems("narrative_voices")
    : withWisdomKeys(DEFAULT_WISDOM).narrative_voices;
  return (Array.isArray(source) ? source : [])
    .filter((i: any) => i?.badge_scope === viewBadge || i?.badge_scope === "shared")
    .map((i: any) => ({
      badge_scope: i?.badge_scope,
      key: String(i?.key ?? ""),
      name: String(i?.name ?? ""),
      media_title: String(i?.media_title ?? ""),
      media_type: String(i?.media_type ?? ""),
      source: String(i?.source ?? ""),
      description: String(i?.description ?? ""),
      confidence: guidanceConfidence(i),
      provenance: provenanceTag(i),
    }))
    .sort((a, b) => guidanceRank(a, b) || a.name.localeCompare(b.name) || a.key.localeCompare(b.key));
}
export function guidanceToneItems(viewBadge: string): { ruleset: GuidanceToneItem[]; synthesis: GuidanceToneItem[] } {
  const ruleset = composeNarrativeTone(promptInputsFor(state.activeNovel))
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("[narrative-tone]"))
    .map((text) => ({
      badge_scope: "shared",
      text,
      anchor: null,
      confidence: "HIGH" as const,
      provenance: provenanceTag({ tag: "ruleset" }),
    }));
  const synthesis = effectiveWisdomItems("supplementary_guidance")
    .filter((i: any) => i?.category === "narrative-tone")
    .filter((i: any) => i?.badge_scope === viewBadge || i?.badge_scope === "shared")
    .map((i: any) => ({
      badge_scope: i?.badge_scope,
      text: `[narrative-tone] ${String(i?.content ?? i?.text ?? "")}`,
      anchor: typeof i?.anchor === "string" && i.anchor ? String(i.anchor) : null,
      confidence: guidanceConfidence(i),
      provenance: provenanceTag(i),
    }))
    .sort((a, b) => guidanceRank(a, b) || a.text.localeCompare(b.text));
  return { ruleset, synthesis };
}
export function renderGuidanceVoice(badgeLabel: string, items: GuidanceVoiceItem[]): string {
  const body = items.length === 0
    ? "(no voice profiles — module empty)"
    : items.map((i) => {
      const heading = [i.name, i.media_title, i.media_type ? `(${i.media_type})` : ""].filter(Boolean).join(" — ");
      const source = i.source ? `\n\nsource: ${i.source}` : "";
      return `## ${i.provenance} ${heading}\n${i.description}${source}\n\nconfidence: ${i.confidence}`;
    }).join("\n\n");
  return `# ${badgeLabel} Voice Guidance\n\n## Ruleset Wisdom\n${body}`;
}
export function renderGuidanceTone(badgeLabel: string, payload: { ruleset: GuidanceToneItem[]; synthesis: GuidanceToneItem[] }): string {
  const section = (items: GuidanceToneItem[], empty: string): string => items.length === 0
    ? empty
    : items.map((i) => `${i.text}\n\nprovenance: ${i.provenance}\nconfidence: ${i.confidence}${i.anchor ? `\nanchor: ${i.anchor}` : ""}`).join("\n\n");
  return `# ${badgeLabel} Tone Guidance\n\n## Ruleset Wisdom\n${section(payload.ruleset, "(no tone items — module empty)")}\n\n## Synthesis\n${section(payload.synthesis, "(no tone items — module empty)")}`;
}
export function provenanceTag(item: any): string {
  const t = String(item?.tag ?? "");
  const base = t === "vendor" ? "[vendor]" : t === "ruleset" ? "[ruleset]" : t === "player" ? "[player]" : "[supplementary]";
  return String(item?.confidence ?? "").toUpperCase() === "LOW" ? `${base} [LOW]` : base;
}
export function guidanceViewText(badgeLabel: string, viewBadge: string, kind: "voice" | "tone"): string {
  const caller = getBadge();
  if (kind === "voice") {
    return renderGuidanceVoice(badgeLabel, guidanceVoiceItems(viewBadge).filter((i) => canSeeGuidanceItem(i, caller)));
  }
  const payload = guidanceToneItems(viewBadge);
  return renderGuidanceTone(badgeLabel, {
    ruleset: payload.ruleset.filter((i) => canSeeGuidanceItem(i, caller)),
    synthesis: payload.synthesis.filter((i) => canSeeGuidanceItem(i, caller)),
  });
}
export function synthesisModuleCounts(): Record<string, { total: number; activated: number }> {
  const manifest = state.wisdomManifest;
  const out: Record<string, { total: number; activated: number }> = {};
  for (const m of SYNTHESIS_MODULES) out[m] = { total: 0, activated: 0 };
  if (!manifest) return out;
  if (manifest.voice_examples) out.voice_examples.total = manifest.voice_examples.length;
  if (manifest.lore_templates) out.lore_templates.total = manifest.lore_templates.length;
  if (manifest.action_patterns) out.action_patterns.total = manifest.action_patterns.length;
  if (manifest.supplementary_guidance) out.supplementary_guidance.total = manifest.supplementary_guidance.length;
  if (manifest.adventure_advice) out.adventure_advice.total = (manifest.adventure_advice.templates?.length ?? 0) + (manifest.adventure_advice.scenario_starters?.length ?? 0) + (manifest.adventure_advice.table_expansions?.length ?? 0);
  if (manifest.narrative_voices) out.narrative_voices.total = manifest.narrative_voices.length;
  for (const m of SYNTHESIS_MODULES) out[m].activated = effectiveWisdomItems(m).length;
  return out;
}
export function codexSlug(s: string): string {
  return String(s).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
}
export function materializeCodexEntry(
  novel: any,
  entry: any,
  provenance: { id: string; kind: string; imported_at: string; codex_modified_at: string },
): string {
  const content = (entry.content ?? {}) as any;
  const kind = entry.kind;
  const findInPlace = (pool: Map<string, any>): [string, any] | undefined =>
    [...pool.entries()].find(([, a]) => a.codex_source?.id === entry.id);
  switch (kind) {
    case "npc": {
      const existing = findInPlace(novel.npcs);
      if (existing) {
        const npc = existing[1];
        if (content.name !== undefined) npc.name = content.name;
        if (content.description !== undefined) npc.description = content.description;
        if (content.disposition !== undefined) npc.disposition = content.disposition;
        if (content.location !== undefined) npc.location = content.location;
        if (content.goals !== undefined) npc.personality = { ...(npc.personality ?? {}), goals: content.goals };
        npc.codex_source = provenance;
        return existing[0];
      }
      const id = `npc_${Date.now().toString(36)}_${codexSlug(entry.name ?? content.name ?? "entry")}`;
      const npc: any = {
        id, name: content.name ?? entry.name, description: content.description,
        disposition: content.disposition, location: content.location,
        conditions: [], condition_rounds: {},
        personality: content.personality ?? (content.goals ? { goals: content.goals } : undefined),
        codex_source: provenance,
      };
      novel.npcs.set(id, npc);
      const roomMatch = [...novel.world.rooms.values()].find((r: any) => npc.location && r.name.toLowerCase() === String(npc.location).toLowerCase());
      if (roomMatch) npc.room_id = roomMatch.name.toLowerCase();
      return id;
    }
    case "character": {
      const existing = findInPlace(novel.entities);
      if (existing) {
        const ent = existing[1];
        if (content.personality) ent.personality = { ...(ent.personality ?? {}), ...content.personality };
        if (content.stats) ent.stats = { ...(ent.stats ?? {}), ...content.stats };
        if (content.voice_examples) ent.voice_examples = content.voice_examples;
        if (content.conditions) ent.conditions = content.conditions;
        if (content.inventory) ent.inventory = content.inventory;
        ent.codex_source = provenance;
        return existing[0];
      }
      const id = `character_${codexSlug(entry.name ?? content.name ?? "entry")}`;
      state.addEntity(novel, {
        id, name: content.name ?? entry.name,
        personality: content.personality,
        voice_examples: content.voice_examples,
        inventory: content.inventory ?? [],
        current_room: content.current_room ?? null,
        conditions: content.conditions ?? [],
        condition_rounds: content.condition_rounds ?? {},
        stats: content.stats,
        codex_source: provenance,
      } as any);
      return id;
    }
    case "scene": {
      if (content.description !== undefined) novel.scene_description = content.description;
      if (content.location !== undefined) novel.scene_location = content.location;
      if (content.time_of_day !== undefined) novel.scene_time_of_day = content.time_of_day;
      if (content.atmosphere !== undefined) novel.scene_atmosphere = content.atmosphere;
      if (content.beat !== undefined) novel.scene_beat = content.beat;
      if (content.type !== undefined) novel.scene_type = content.type;
      return "scene";
    }
    case "encounter": {
      novel.combat = { ...(content.combat ?? content), codex_source: provenance };
      return "combat";
    }
    case "lore_entry": {
      const key = content.key ?? codexSlug(entry.name ?? "lore");
      novel.lore.set(key, {
        key, content: content.content ?? "", triggers: content.triggers ?? [],
        badge_scope: content.badge_scope ?? "game_master",
        visibility: content.visibility ?? "gm_only",
        known_by: Array.isArray(content.known_by) ? content.known_by : [],
        priority: content.priority ?? 0, sticky: 0, sticky_remaining: 0,
        enabled: true, codex_source: provenance,
      });
      return key;
    }
    case "faction": {
      const faction = { ...(content as any), name: content.name ?? entry.name, codex_source: provenance };
      novel.factions.push(faction);
      return faction.name;
    }
    case "countdown": {
      const name = content.name ?? entry.name;
      novel.countdowns.set(name, {
        name, ticks: content.ticks ?? content.total ?? 0,
        total: content.total ?? content.ticks ?? 0, type: content.type ?? "narrative",
        scope: content.scope, direction: content.direction,
        on_scene_transition: content.on_scene_transition ?? ((content.type ?? "narrative") === "narrative"),
        triggers: content.triggers,
        world_effect: content.world_effect, codex_source: provenance,
        survival: content.survival,
      });
      return name;
    }
    case "room": {
      const lower = String(content.name ?? entry.name).toLowerCase();
      novel.world.rooms.set(lower, {
        name: content.name ?? entry.name, description: content.description ?? "",
        exits: new Map(), doorRefs: new Map(), annotations: content.annotations ?? {},
        codex_source: provenance,
      });
      return lower;
    }
    case "thing": {
      const lower = String(content.name ?? entry.name).toLowerCase();
      novel.world.things.set(lower, {
        ...(content as any), name: content.name ?? entry.name,
        kind: content.kind ?? "thing", codex_source: provenance,
      });
      return lower;
    }
    case "equipment_template": {
      const target = novel.entities.get(content.entity_id) ?? novel.npcs.get(content.entity_id);
      target.inventory = target.inventory ?? [];
      if (content.item) target.inventory.push(String(content.item).toLowerCase());
      return String(content.item ?? entry.name);
    }
    case "spell_template": {
      const target = novel.entities.get(content.entity_id) ?? novel.npcs.get(content.entity_id);
      if (!Array.isArray(target.spells)) target.spells = [];
      target.spells.push(content.name ?? entry.name);
      return String(content.name ?? entry.name);
    }
    case "relationship_template": {
      novel.relationships.push({
        entity_a: content.entity_a, entity_b: content.entity_b,
        type: content.type, value: content.value, description: content.description,
      });
      return `${content.entity_a}:${content.entity_b}`;
    }
    case "voice_profile": {
      const name = String(entry.name ?? "").toLowerCase();
      const targetId = [...novel.entities.keys()].find((id) => id.includes(name) || (novel.entities.get(id)!.name ?? "").toLowerCase() === name)
        ?? [...novel.entities.keys()].find((id) => id.includes(name.replace("voice_profile_", "")));
      const target = targetId ? novel.entities.get(targetId)! : undefined;
      if (!target) return "";
      if (!target.voice_examples) target.voice_examples = [];
      for (const v of content.corrected_text ?? []) {
        target.voice_examples.push({ context: v.context ?? "codex import", dialogue: v.corrected_text, tag: "codex-corrected" });
      }
      target.codex_source = provenance;
      return targetId!;
    }
    case "adventure": {
      const suggested = content.suggested_beats;
      if (Array.isArray(suggested)) {
        novel.story_beats.push(...suggested.map((sb: any) => ({ beat: sb.beat, scene_preview: sb.scene_preview, source: "adventure-scaffold" as const, codex_source: provenance })));
        novel.adventure_set = true;
      }
      return `adventure_${entry.id}`;
    }
    default:
      return "";
  }
}
export function codexImportPrecheck(novel: any, entry: any): string | null {
  if (entry.ruleset && novel.ruleset && entry.ruleset !== novel.ruleset) {
    return `entry ruleset '${entry.ruleset}' does not match the Novel's ruleset '${novel.ruleset}'.`;
  }
  const supported = ["npc", "character", "scene", "encounter", "lore_entry", "faction", "countdown", "room", "thing", "equipment_template", "spell_template", "relationship_template", "voice_profile", "adventure"];
  if (!supported.includes(entry.kind)) return `kind '${entry.kind}' is not supported for import.`;
  const content = (entry.content ?? {}) as any;
  if (entry.kind === "npc" && ![...novel.npcs.values()].some((n: any) => n.codex_source?.id === entry.id) && capGuard("npcs", novel.npcs.size)) {
    return "NPC cardinality cap reached.";
  }
  if (entry.kind === "character" && ![...novel.entities.values()].some((e: any) => e.codex_source?.id === entry.id) && capGuard("entities", novel.entities.size)) {
    return "entity cardinality cap reached.";
  }
  if (entry.kind === "equipment_template" || entry.kind === "spell_template") {
    if (!novel.entities.has(content.entity_id) && !novel.npcs.has(content.entity_id)) {
      return `target entity '${content.entity_id}' not found for ${entry.kind}.`;
    }
  }
  if (entry.kind === "voice_profile") {
    const name = String(entry.name ?? "").toLowerCase();
    const match = [...novel.entities.keys()].some((id) => id.includes(name) || (novel.entities.get(id)!.name ?? "").toLowerCase() === name);
    if (!match) return `no matching entity for voice_profile '${entry.name}'.`;
  }
  return null;
}
export function codexEntryId(kind: string, name: string): string {
  return `${kind.toLowerCase()}_${name.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`;
}
export function putCodexEntry(entry: any): string {
  state.codex.set(entry.id, entry);
  state.saveCodex();
  return entry.id;
}
export function promptInputsFor(novel: NovelState | null | undefined): PromptInputs | null {
  if (!novel?.ruleset) return null;
  try {
    const model = rulesets.hydrate(novel.ruleset).model as any;
    const inputs = model?.prompt_inputs;
    return inputs && typeof inputs === "object" ? inputs as PromptInputs : null;
  } catch {
    return null;
  }
}
export function runWorkflowCategories(toolNames: string[]): ToolCategory[] {
  const registry = surfaceRegistry();
  if (!registry) return [];
  const hidden = hiddenAliasNames(registry);
  const byGroup = new Map<string, string[]>();
  for (const [key, decl] of Object.entries(registry.actions)) {
    if (decl.compatibility) continue;
    const tool = key.includes(".") ? key.slice(0, key.indexOf(".")) : key;
    if (!toolNames.includes(tool) || hidden.has(tool)) continue;
    const tools = byGroup.get(decl.group) ?? [];
    if (!tools.includes(tool)) tools.push(tool);
    byGroup.set(decl.group, tools);
  }
  return [...byGroup.entries()]
    .map(([category, tools]) => ({ category, tools: tools.sort() }))
    .sort((a, b) => a.category.localeCompare(b.category));
}
export function gmContextSummary(novel: NovelState | null | undefined): string | undefined {
  const ctx = novel?.gm_context;
  if (!ctx) return undefined;
  const lines: string[] = [];
  const scalar: Array<[keyof typeof ctx, string]> = [
    ["current_scene", "Scene"],
    ["immediate_situation", "Situation"],
    ["pending_player_action", "Pending action"],
    ["short_term_plans", "Short-term plans"],
    ["long_term_plans", "Long-term plans"],
    ["player_goals", "Player goals"],
  ];
  for (const [key, label] of scalar) {
    const value = (ctx as any)[key];
    if (typeof value === "string" && value.trim().length > 0) lines.push(`- ${label}: ${value}`);
  }
  const story = Array.isArray((ctx as any).story_context) ? (ctx as any).story_context : [];
  for (const entry of story.slice(-3)) lines.push(`- Recent beat: ${entry}`);
  const vows = Array.isArray((ctx as any).active_vows) ? (ctx as any).active_vows : [];
  for (const vow of vows) lines.push(`- Vow: ${vow.name} (${vow.difficulty}, ${vow.milestone_count} milestones)`);
  return lines.length > 0 ? lines.join("\n") : undefined;
}
export interface HostPromptRender { source: string; served: string }
export function promptMessage(text: string) {
  return { messages: [{ role: "user" as const, content: { type: "text" as const, text } }] };
}
export function renderIntroPrompt(): HostPromptRender {
  const previewChars = configInt("TTRPG_NOVEL_PREVIEW_CHARS", 120);
  const previewOf = (d: string): string => {
    const firstSentence = (d || "").trim().split(/(?<=[.!?])\s/)[0] ?? "";
    const base = firstSentence || (d || "").trim();
    return base.length > previewChars ? base.slice(0, previewChars) + "…" : base;
  };
  const synthesisStatus = (n: NovelState): string => {
    const activated = Object.values(n.synthesis_activated ?? {}).reduce<number>((a, b) => a + (Array.isArray(b) ? b.length : 0), 0);
    const player = Object.values(n.player_synthesis ?? {}).reduce<number>((a, b) => a + (Array.isArray(b) ? b.length : 0), 0);
    return `synthesis ${activated} activated, ${player} player`;
  };
  const novels = [...state.novels.entries()].map(([slug, n]) => ({ slug, name: n.name, description: n.description, modified: n.metadata.modified, sessions: n.metadata.session_count, synthesis: synthesisStatus(n) }));
  const libraryLines = novels.length > 0
    ? novels.map((n) => `- ${n.name} — ${previewOf(n.description) || "no description yet"} (sessions ${n.sessions}, last played ${n.modified}, ${n.synthesis})`).join("\n")
    : "";
  const library = novels.length > 0
    ? `\n## Your worlds\n${libraryLines}\n\nYou have ${novels.length} ${novels.length === 1 ? "world" : "worlds"}. Which would you like to resume, or create a new one?`
    : `\n## Your worlds\nThere are no worlds yet. Create your first one — a named, persistent campaign that holds your scenes, characters, and world.`;
  const source = composeIntro({
    inputs: promptInputsFor(state.activeNovel),
    library,
    specRepoUrl: specRepoUrl(),
    gmContext: gmContextSummary(state.activeNovel),
    language: activeLanguage(),
  });
  return { source, served: applyPromptBudget(source) };
}
export function renderBadgeBriefingPrompt(mutate: boolean): HostPromptRender {
  const text = composeBadgeBriefing(state.activeNovel, { mutate });
  return { source: text, served: text };
}
export function renderNarratePrompt(): HostPromptRender {
  const novel = state.activeNovel;
  let text: string;
  if (!novel) {
    text = "## Narration clearance\nNo active Novel — create or resume one before narrating.";
  } else {
    const role = narrativeRole(novel);
    text = role
      ? composeNarrationClearance(novel, role)
      : "## Narration clearance\nUnder the Editor badge there is no narrative role. Switch to the Player, Game Master, or Observer badge to narrate.";
  }
  const withLanguage = text + languageDirective(activeLanguage());
  return { source: withLanguage, served: withLanguage };
}
export function renderSessionZeroPrompt(): HostPromptRender {
  const novel = state.activeNovel;
  const index = novel?.adventure_index;
  const source = composeSessionZero({
    inputs: promptInputsFor(novel),
    rosterCount: state.roster.size,
    language: activeLanguage(),
    adventure: index
      ? {
          premise: index.premise,
          factions: (index.factions ?? []).map((f) => `${f.name}${f.goals ? ` (${f.goals})` : ""}`),
          npcs: (index.npcs ?? []).map((n) => n.name),
          opening: index.locations?.[0]?.description,
        }
      : null,
  });
  return { source, served: applyPromptBudget(source) };
}
export function renderNovelSetupPrompt(): HostPromptRender {
  const novel = state.activeNovel;
  const marc = (done: boolean) => (done ? "[✓]" : "[→]");
  const steps = novel
    ? {
        adventure: marc(novel.adventure_set),
        characters: marc(novel.characters_present),
        sessionZero: marc(novel.session_zero_completed),
        rosterCount: state.roster.size,
      }
    : { adventure: "[→]", characters: "[→]", sessionZero: "[→]", rosterCount: state.roster.size };
  const authoring = "[→]";
  const source = composeNovelSetup({
    inputs: promptInputsFor(novel),
    steps,
    authoring,
    language: activeLanguage(),
  });
  return { source, served: applyPromptBudget(source) };
}
export const WORKFLOW_PROBE_INTENT = "look around the room";
export function renderRunWorkflowPrompt(intent: string = WORKFLOW_PROBE_INTENT): HostPromptRender {
  const registeredTools: Record<string, any> = registeredToolMap();
  const badge = getBadge();
  const toolNames = Object.keys(registeredTools)
    .filter((name) => toolsVisibleToBadge(name, badge, registeredTools[name]?.annotations))
    .sort();
  const novel = state.activeNovel;
  const rulesetBound = !!novel?.ruleset;
  const source = composeRunWorkflow({
    inputs: promptInputsFor(novel),
    rulesetBound,
    toolNames,
    categories: runWorkflowCategories(toolNames),
    intent,
    language: activeLanguage(),
  });
  return { source, served: applyPromptBudget(source) };
}
export function renderHostPromptText(name: string, opts: { mutate?: boolean; intent?: string } = {}): HostPromptRender | null {
  switch (name) {
    case "intro": return renderIntroPrompt();
    case "badge_briefing": return renderBadgeBriefingPrompt(opts.mutate === true);
    case "narrate": return renderNarratePrompt();
    case "session_zero": return renderSessionZeroPrompt();
    case "novel_setup": return renderNovelSetupPrompt();
    case "run_workflow": return renderRunWorkflowPrompt(opts.intent);
    default: return null;
  }
}
export function composePersonalityGroup(novel: NovelState, badge: string): string {
  const isGM = badge === "game_master" || badge === "none" || badge === "observer";
  const blocks: string[] = [];
  const activeTypes = novel.scene_type ?? [];
  for (const entity of novel.entities.values()) {
    if (!hasPersonalityData(entity)) continue;
    blocks.push(renderPersonalityBlock(entity.name, personalityFieldsFor(entity), voiceExamplesFor(entity, activeTypes)));
  }
  const sceneLoc = novel.scene_location?.toLowerCase();
  for (const npc of novel.npcs.values()) {
    if (!isGM && npc.scope !== "shared") continue;
    if (!hasPersonalityData(npc)) continue;
    blocks.push(renderPersonalityBlock(npc.name, personalityFieldsFor(npc), voiceExamplesFor(npc, activeTypes), { npc: true }));
    const examples = voiceExamplesFor(npc, activeTypes);
    const present = !sceneLoc || (!!npc.location && npc.location.toLowerCase() === sceneLoc);
    if (present && examples.length > 0) {
      const voice = npc.personality?.voice ?? "";
      const snippet = examples.slice(0, 2).map((ex) => `Example: "${ex.dialogue}"`).join(" ");
      blocks.push(`Voice directive (${npc.name}, ${npcRole(npc)}): ${voice || "unvoiced"}.\n${snippet}\n${avoidLine(voice)}`);
    }
  }
  if (blocks.length === 0) blocks.push("[No entity personality data recorded.]");
  return `\n\n### Personality\n${blocks.join("\n\n")}`;
}
export type BriefingCtx = {
  novel: NovelState;
  badge: any;
  entity: any;
  mutate: boolean;
  orientation: string;
  orientationBadge: string;
  includeCountdowns: boolean;
};
export type BriefingSection = {
  token: string;
  group: string;
  layer: "critical" | "supplementary";
  badges?: string[];
  empty: "marker" | "omit";
  hasContent: (ctx: BriefingCtx) => boolean;
  render: (ctx: BriefingCtx) => string;
};
export const GM_OR_OBSERVER = ["game_master", "observer"];
export const GM_ONLY = ["game_master"];
export const BRIEFING_SECTIONS: BriefingSection[] = [
  {
    token: "scene_state",
    group: "current scene state",
    layer: "critical",
    empty: "marker",
    hasContent: (c) => !!c.novel.scene_description,
    render: (c) => `${c.novel.scene_description ? `\n**Scene:** ${c.novel.scene_description} (${c.novel.scene_type.join(", ")})` : ""}
**Player-Detail:** ${detailLevel}
**Player-Register:** ${playerRegister}
**Beat:** ${currentBeat(c.novel)}`,
  },
  {
    token: "point_of_view",
    group: "narrative POV directive",
    layer: "critical",
    badges: ["game_master", "player"],
    empty: "marker",
    hasContent: (c) => !!c.novel.pov_mode,
    render: (c) => {
      if (c.novel.pov_mode === "character" && c.entity) {
        return `\n\n### Point of view\nDescribe the scene through ${c.entity.name}'s eyes — what they see, hear, and feel.`;
      }
      return "\n\n### Point of view\nPOV: none — narration is omniscient.";
    },
  },
  {
    token: "entities",
    group: "active entities",
    layer: "critical",
    empty: "omit",
    hasContent: (c) => c.novel.entities.size > 0 || !!c.entity,
    render: (c) => {
      let out = "";
      if (c.novel.entities.size > 0) {
        const ids = presentEntityIds(c.novel);
        const lines = [...c.novel.entities.values()].map((e: any) => {
          const present = ids === null || ids.has(e.id);
          const hp = entityHp(e);
          const bits: string[] = [e.id === c.novel.active_entity_id ? `**${e.name}** (active)` : e.name];
          if (hp.hp !== undefined) bits.push(hp.max_hp !== undefined ? `HP ${hp.hp}/${hp.max_hp}` : `HP ${hp.hp}`);
          if ((e.conditions ?? []).length > 0) bits.push(e.conditions.join(", "));
          if (!present) bits.push(`[not present]${e.current_room ? ` (last seen: ${e.current_room})` : ""}`);
          else if (e.current_room) bits.push(`at ${e.current_room}`);
          return `- ${bits.join(" — ")}`;
        });
        out += `\n\n### Party\n${lines.join("\n")}`;
      }
      if (c.entity && c.badge !== "game_master") {
        out += `\n**Active entity:** ${c.entity.name}`;
        if (c.entity.current_room) out += ` — ${c.entity.current_room}`;
        if (c.entity.inventory.length > 0) out += ` — holding: ${c.entity.inventory.join(", ")}`;
      }
      return out;
    },
  },
  {
    token: "narrative_threads",
    group: "narrative threads",
    layer: "critical",
    badges: ["game_master", "observer", "player"],
    empty: "marker",
    hasContent: () => true,
    render: (c) => {
      const threadLines: string[] = [];
      const player = c.badge === "player";
      const pacing = pacingSignalText(c.novel);
      if (pacing) threadLines.push(pacing);
      threadLines.push(...relationshipMarkerLines(c.novel, c.badge, c.entity?.id));
      if (c.badge === "game_master") {
        for (const rec of secretRelationshipRecommendations(c.novel)) {
          threadLines.push(`Relationship suggestion: consider a ${rec.type} relationship between ${rec.holder_name} and ${rec.target_name} (implicated by secret '${rec.secret_key}').`);
        }
      }
      if (!player) {
        const unresolvedDecisions = c.novel.story_journal.filter((s: any) => s.type === "decision" && !c.novel.story_journal.some((x: any) => x.type === "consequence" && x.scene_anchor === s.scene_anchor));
        for (const s of unresolvedDecisions.slice(-3)) threadLines.push(`Unresolved: ${s.entry}`);
      }
      const openBonds = c.novel.story_journal.filter((s: any) => s.type === "bond" && !c.novel.story_journal.some((x: any) => x.type === "consequence" && x.entry === s.entry))
        .filter((s: any) => !player || (!!c.entity && (s.entity_ids ?? []).includes(c.entity.id)));
      for (const s of openBonds.slice(-3)) threadLines.push(`Promise: ${s.entry}`);
      for (const v of c.novel.vows) {
        if (player && v.scope !== "shared" && v.scope !== "party") continue;
        if (v.state === "active") {
          const description = v.description ? ` — ${v.description}` : "";
          const parties = (v.parties ?? []).length > 0 ? ` (parties: ${v.parties.join(", ")})` : "";
          threadLines.push(`Vow: ${v.name}${description}${parties} (${v.difficulty}, ${v.milestones}/${v.rank_track} milestones)`);
        }
      }
      if (c.includeCountdowns) {
        const clockLines: string[] = [];
        const visibleClock = (cd: any) => !player || cd.badge_scope !== "game_master";
        for (const [name, cd] of c.novel.countdowns) {
          if (cd.linked_parent) continue;
          if ((cd.ticks > 0 || cd.clock_type === "mission") && visibleClock(cd)) clockLines.push(`Countdown: ${name} (${countdownDisplay(cd)})`);
          for (const [childName, child] of c.novel.countdowns) {
            if (child.linked_parent !== name) continue;
            if (!visibleClock(child)) continue;
            clockLines.push(`  Countdown: ${childName} (${countdownDisplay(child)})`);
          }
        }
        threadLines.push(...clockLines);
      }
      if (c.badge === "game_master") {
        for (const [, npc] of c.novel.npcs) {
          if (npc.disposition && npc.disposition !== "neutral") threadLines.push(`${npc.name} (${npc.disposition})`);
        }
      }
      if (!player) {
        threadLines.push(...collectCouplingAdvisories(c.novel, c.entity));
        if (c.novel.pending_vow_countdown_suggestion) {
          const s = c.novel.pending_vow_countdown_suggestion;
          threadLines.push(`Vow countdown suggestion: create '${s.countdown_name}' (${s.tick_count} ticks, mission) tied to vow '${s.vow_name}' — respond \`accept\` or \`decline\`.`);
        }
      }
      return threadLines.length > 0
        ? `\n\n### Narrative threads\n${threadLines.join("\n")}`
        : "\n\n### Narrative threads\n[No unresolved threads.]";
    },
  },
  {
    token: "combat_state",
    group: "active combat state",
    layer: "critical",
    empty: "omit",
    hasContent: (c) => !!c.novel.combat?.active,
    render: (c) => c.novel.combat?.active ? `\n\n### Combat\n${state.combatReport(c.novel, c.badge).trim()}` : "",
  },
  {
    token: "npcs",
    group: "active NPCs",
    layer: "critical",
    badges: GM_OR_OBSERVER,
    empty: "omit",
    hasContent: (c) => c.novel.npcs.size > 0,
    render: (c) => {
      if (c.novel.npcs.size === 0) return "";
      const sceneLoc = c.novel.scene_location?.toLowerCase();
      const lines: string[] = [];
      for (const [, npc] of c.novel.npcs) {
        const inScene = !sceneLoc || (npc.location && npc.location.toLowerCase() === sceneLoc);
        if (c.mutate && inScene) recordNpcAppearance(c.novel, npc);
        const bits: string[] = [npc.name];
        const facts: string[] = [];
        if (npc.disposition) facts.push(npc.disposition);
        if (npc.location) facts.push(`at ${npc.location}`);
        if (!inScene) facts.push("[not present]");
        if (facts.length > 0) bits.push(facts.join(", "));
        lines.push(`- ${bits.join(" — ")}${npcDepthMarker(c.novel, npc)}`);
      }
      return `\n\n### NPCs (depth)\n${lines.join("\n")}`;
    },
  },
  {
    token: "lore",
    group: "active lore entries",
    layer: "critical",
    empty: "omit",
    hasContent: (c) => selectLoreLines(c.novel, c.badge).lines.length > 0,
    render: (c) => composeLoreSection(c.novel, c.badge),
  },
  {
    token: "campaign_memory",
    group: "campaign memory",
    layer: "critical",
    empty: "omit",
    hasContent: (c) => (c.novel.campaign_memory ?? []).length > 0,
    render: (c) => composeCampaignMemorySection(c.novel, c.badge),
  },
  {
    token: "subjective_memory",
    group: "subjective memory",
    layer: "critical",
    empty: "omit",
    hasContent: (c) => !!c.novel.subjective_memory && Object.keys(c.novel.subjective_memory).length > 0,
    render: (c) => composeSubjectiveMemorySection(c.novel, c.badge),
  },
  {
    token: "knowledge_state",
    group: "knowledge state",
    layer: "critical",
    empty: "marker",
    hasContent: (c) => !!c.entity,
    render: (c) => composeKnowledgeState(c.novel, c.entity, c.badge),
  },
  {
    token: "state_persistence",
    group: "state persistence directive",
    layer: "critical",
    badges: GM_ONLY,
    empty: "omit",
    hasContent: () => true,
    render: () => {
      const categoryTokens = PERSISTENCE_CATEGORY_TOKENS
        .map((row) => `${row.category} (${row.directive})`)
        .join(", ");
      return `\n\n### State persistence
Commit every narratable change to state in the same turn you narrate it — scene changes (scene, action: set), mechanical outcomes (countdown, condition), disposition shifts (npc, action: update), story beats (story, action: record), base-capability outcomes (fate, ironsworn, forged), and the remaining state categories: ${categoryTokens}.`;
    },
  },
  {
    token: "state_ledger",
    group: "state ledger",
    layer: "critical",
    badges: GM_ONLY,
    empty: "omit",
    hasContent: () => true,
    render: (c) => {
      const ledgerLines = [
        `Last state mutation: ${c.novel.last_mutation_at ? new Date(c.novel.last_mutation_at).toISOString() : "none this session"}`,
      ];
      for (const [group, count] of Object.entries(c.novel.mutation_counts_by_group)) {
        if (count > 0) ledgerLines.push(`  ${group}: ${count}`);
      }
      if (state.stateDriftActive(c.novel)) ledgerLines.push(`  [state-drift] GM context saved after last mutation — narration may be uncommitted.`);
      if (c.novel.state_regression) ledgerLines.push(`  [state-regression] restored from backup (audit gap ${c.novel.state_regression.audit_gap}).`);
      return `\n\n### state_ledger\n${ledgerLines.join("\n")}`;
    },
  },
  {
    token: "world_in_motion",
    group: "world in motion",
    layer: "critical",
    badges: GM_ONLY,
    empty: "omit",
    hasContent: () => worldReactivityOn(),
    render: (c) => {
      if (!worldReactivityOn()) return "";
      if (c.mutate && npcAutonomyOn()) {
        for (const [, npc] of c.novel.npcs) {
          const goal = npc.personality?.goals;
          if (!goal) continue;
          const prevSuggestion = c.novel.npc_goal_suggestions.find((s: any) => s.npc_id === npc.id);
          if (prevSuggestion?.state === "dismissed" || prevSuggestion?.state === "accepted") continue;
          ensureGoalSuggestion(c.novel, npc.id, npc.name, goal);
        }
      }
      if (c.mutate && npcAutonomyOn() && npcProactiveBoundaryOn() && !boundaryBeatFiredThisSession(c.novel)) {
        const surfaced: string[] = [];
        for (const [, npc] of c.novel.npcs) {
          const goal = npc.personality?.goals;
          if (!goal) continue;
          const prev = c.novel.npc_goal_suggestions.find((s: any) => s.npc_id === npc.id);
          if (prev?.state === "dismissed" || prev?.state === "accepted") continue;
          ensureGoalSuggestion(c.novel, npc.id, npc.name, goal);
          surfaced.push(npc.id);
        }
        if (surfaced.length > 0) audit("npc-boundary-beat", { npcs: surfaced });
      }
      const active = c.novel.npc_goal_suggestions.filter((s: any) => s.state !== "dismissed" && s.state !== "accepted");
      const npcLines = active.map((s: any) => {
        const npc = c.novel.npcs.get(s.npc_id);
        const choices = npcMindOn() && npc?.mind?.directive
          ? "`accept`, `defer`, `dismiss`, or `auto-apply`"
          : "`accept`, `defer`, or `dismiss`";
        return `${s.text}\n   — respond ${choices} (suggestion ${s.npc_id})`;
      });
      const changeLines = c.novel.world_in_motion
        .filter((ch: any) => ch.state === "pending" || ch.state === "deferred")
        .map((ch: any) => {
          const affects = ch.targets.length > 0 ? `; affects: ${ch.targets.join(", ")}` : "";
          return `${ch.summary}\n   — source: ${ch.source}${affects}; respond \`accept\`, \`modify\`, or \`defer\` (change ${ch.id})`;
        });
      const wimLines = [...npcLines, ...changeLines];
      if (wimLines.length === 0) return "";
      if (c.mutate) state.saveNovel(c.novel);
      return `\n\n## World in Motion\n${wimLines.join("\n")}`;
    },
  },
  {
    token: "available_actions",
    group: "proactive available actions",
    layer: "critical",
    empty: "omit",
    hasContent: (c) => availableActionsSection(c.novel).length > 0,
    render: (c) => {
      const actions = availableActionsSection(c.novel);
      return actions.length > 0 ? `\n\n### Available Actions (available_actions)\n${actions.map((a: string) => `- ${a}`).join("\n")}` : "";
    },
  },
  {
    token: "story_journal",
    group: "story journal",
    layer: "critical",
    badges: GM_ONLY,
    empty: "omit",
    hasContent: (c) => c.novel.story_journal.length > 0,
    render: (c) => {
      const storyItems = c.novel.story_journal.slice(-3).map((s: any) => `${s.discovered ? "[discovered] " : ""}[${s.type}] ${s.entry}`).join("\n");
      return storyItems ? `\n\n### Story journal\n${storyItems}` : "";
    },
  },
  {
    token: "who_they_are",
    group: "who-they-are identity summary",
    layer: "supplementary",
    badges: ["game_master", "player"],
    empty: "omit",
    hasContent: (c) => !!(c.novel.active_entity_id && knowledgeTools.identityFor(c.novel.active_entity_id)),
    render: (c) => {
      if (!c.novel.active_entity_id) return "";
      const identity = knowledgeTools.identityFor(c.novel.active_entity_id);
      if (!identity) return "";
      const log = c.novel.event_log ?? [];
      const at = log.length > 0 ? log[log.length - 1].at : null;
      const body = renderWhoTheyAre(compileKernel(identity), { badge: c.badge === "player" ? "player" : "game_master", at });
      return `\n\n### Who They Are\n${body}`;
    },
  },
  {
    token: "play_loop",
    group: "badge foundations",
    layer: "supplementary",
    empty: "omit",
    hasContent: () => true,
    render: (c) => `\n\n### Play loop\n${c.orientation}`,
  },
  {
    token: "anti_slop",
    group: "anti-slop guidance",
    layer: "supplementary",
    empty: "omit",
    hasContent: (c) => !!antiSlopFor(c.orientationBadge),
    render: (c) => {
      const antiSlop = antiSlopFor(c.orientationBadge);
      return antiSlop ? `\n\n### Anti-slop guidance\n${antiSlop}` : "";
    },
  },
  {
    token: "narrative_tone",
    group: "narrative tone samples",
    layer: "supplementary",
    empty: "omit",
    hasContent: () => true,
    render: (c) => `\n\n### Narrative tone\n${composeNarrativeTone(promptInputsFor(c.novel))}`,
  },
  {
    token: "badge_boundary",
    group: "badge behavioral boundary directive",
    layer: "supplementary",
    empty: "omit",
    hasContent: () => true,
    render: () => `\n\n### Badge boundary
You are in the story. Confine tool use and responses to the current Novel. To step away from the table, call set_badge("none").`,
  },
  {
    token: "personality",
    group: "entity personality fields",
    layer: "supplementary",
    empty: "marker",
    hasContent: (c) => c.novel.entities.size > 0 || c.novel.npcs.size > 0,
    render: (c) => composePersonalityGroup(c.novel, c.badge),
  },
  {
    token: "narrative_directive",
    group: "narrative directive",
    layer: "supplementary",
    empty: "omit",
    hasContent: (c) => c.orientationBadge === "game_master" && !!c.novel.narrative_directive,
    render: (c) => c.orientationBadge === "game_master" && c.novel.narrative_directive ? `\n\n### Narrative directive\n${c.novel.narrative_directive}` : "",
  },
  {
    token: "narration_contract",
    group: "narration contract",
    layer: "supplementary",
    empty: "omit",
    hasContent: (c) => c.orientationBadge === "game_master",
    render: (c) => c.orientationBadge === "game_master" ? `\n\n### Narration contract\n${NARRATION_CONTRACT}` : "",
  },
  {
    token: "adventure",
    group: "active adventure content",
    layer: "supplementary",
    empty: "omit",
    hasContent: (c) => !!(c.novel.adventure_set || c.novel.generated_adventure),
    render: (c) => {
      let out = "";
      if (c.novel.adventure_scene_waypoint) {
        const wp = c.novel.adventure_scene_waypoint;
        const idx = c.novel.adventure_index;
        const scenes = (idx?.locations ?? []).map((l: any) => l.name);
        const i = scenes.indexOf(wp);
        const nearby = [i > 0 ? `prev: ${scenes[i - 1]}` : "", i < scenes.length - 1 ? `next: ${scenes[i + 1]}` : ""].filter(Boolean).join(", ");
        out += `\nAdventure Scene (${c.novel.adventure_slug ?? "generated"} § ${wp}): ${idx?.locations?.find((l: any) => l.name === wp)?.description ?? ""}${nearby ? ` — nearby: ${nearby}` : ""}`;
      }
      if (c.novel.adventure_set) {
        const adventureGM = c.badge === "game_master" || c.badge === "none";
        const idx = c.novel.adventure_index;
        if (idx && c.novel.adventure_slug) {
          const hook = idx.hooks?.[0] ?? "";
          if (hook || adventureGM) {
            const location = c.novel.adventure_scene_waypoint ?? c.novel.scene_location ?? "";
            out += `\n\n## Adventure\n**Adventure:** ${c.novel.adventure_slug}`;
            out += hook ? `\n**Hook:** ${hook}` : `\n**Overview:** ${idx.premise}`;
            out += `\n**Current location:** ${location || "(none)"}`;
            const room = location
              ? [...c.novel.world.rooms.values()].find((r: any) => r.name.toLowerCase() === location.toLowerCase())
              : undefined;
            if (room) {
              const things = [...c.novel.world.things.values()]
                .filter((t: any) => String(t.location ?? "").toLowerCase() === room.name.toLowerCase())
                .map((t: any) => t.name);
              out += `\n**Room:** ${room.name}${things.length > 0 ? ` — ${things.join(", ")}` : ""}`;
            }
          }
        }
        const generated: any = c.novel.generated_adventure;
        if (generated) {
          out += `\n\n## Generated Adventure\n**Adventure:** generated`;
          if (generated.hook) out += `\n**Hook:** ${generated.hook}`;
          const generatedLocations = ((generated.locations ?? []) as any[]).map((l: any) => l.heading).filter(Boolean);
          if (generatedLocations.length > 0) out += `\n**Locations:** ${generatedLocations.join(", ")}`;
        }
      }
      return out;
    },
  },
  {
    token: "player_tools",
    group: "registered tools",
    layer: "supplementary",
    badges: ["player"],
    empty: "omit",
    hasContent: () => true,
    render: (c) => `\n\n### Player Tools
${c.novel.ruleset
  ? "Declare your character's actions in narrative — the GM/narrator resolves them through the world parser."
  : "You run the parser directly (ruleset-free Novel). Use run_command (action: execute, \"<command>\") to look, go, examine, take, open, unlock."}
Player-callable tools:
- run_command (action: suggest, "<intent>") — map an intent to tool calls
- resolve_mechanic — Fate, Ironsworn, Forged, and table resolution
- manage_ruleset (action: search) and lookup tools — rules lookups
- manage_character (action: sheet) — your character sheet
- manage_character (action: signal) — pacing, tone, or boundary feedback
- manage_history (action: undo) — undo your last mutation
- manage_context (action: discover) — discover tools
- set_badge — switch badges`,
  },
  {
    token: "gm_state",
    group: "GM state and navigation",
    layer: "supplementary",
    badges: GM_OR_OBSERVER,
    empty: "omit",
    hasContent: () => true,
    render: (c) => {
      let out = `\n\n### GM State
**World model:** ${c.novel.world.rooms.size} rooms, ${c.novel.world.things.size} things
**NPCs:** ${c.novel.npcs.size} | **Lore entries:** ${c.novel.lore.size} | **Countdowns:** ${c.novel.countdowns.size}
**Scene tick:** ${c.novel.scene_tick} (GM only — resets on a scene transition, advances on a full combat round)`;
      if (c.badge === "game_master" && c.novel.npcs.size > 0) {
        const sceneLoc = c.novel.scene_location?.toLowerCase();
        for (const [, npc] of c.novel.npcs) {
          const npcPresent = !sceneLoc || (npc.location && npc.location.toLowerCase() === sceneLoc);
          const hasIdentity = (knowledgeTools.identityFor(npc.id)?.facets.length ?? 0) > 0;
          if (npcPresent && (npc.memory || npc.mind?.identity_core || npc.mind?.shared_notes || hasIdentity)) out += composeNpcMemorySection(c.novel, npc);
        }
      }
      if (c.badge === "observer") {
        out += `\n\n### Observer Mode
You are both Game Master and Player. The human is observing. Narrate scenes, make decisions for all player characters, advance combat, play the Novel. Narrate from an omniscient perspective — you see all entity percepts, presence markers, and knowledge, but never GM-only surfaces (secrets, faction clocks, countdown positions, GM context).`;
      }
      return out;
    },
  },
  {
    token: "persistence_tools",
    group: "persistence tools",
    layer: "supplementary",
    badges: GM_ONLY,
    empty: "omit",
    hasContent: () => true,
    render: () => `\n\n### Persistence tools\nmanage_scene (set) · manage_story (record) · manage_countdown (set) · manage_note (set) · manage_character (personality) · manage_npc (create) · manage_vow (set) · ${[...new Set(PERSISTENCE_CATEGORY_TOKENS.map((row) => row.tool))].join(" · ")} · manage_knowledge (index_build/graph_build) · resolve_mechanic (fate_aspect) · resolve_mechanic (ironsworn_momentum) · resolve_mechanic (forged_stress)`,
  },
  {
    token: "world_state",
    group: "world-model room context",
    layer: "supplementary",
    badges: ["player"],
    empty: "marker",
    hasContent: (c) => c.novel.world.rooms.size > 0,
    render: (c) => {
      if (c.novel.world.rooms.size === 0) {
        return "\n\n### Surroundings\n[No world model — surroundings are as described by the GM.]";
      }
      const bare = (s: string) => s.toLowerCase().replace(/^the\s+/, "");
      const room =
        (c.entity?.current_room
          ? [...c.novel.world.rooms.values()].find((r: any) => r.name.toLowerCase() === c.entity.current_room!.toLowerCase())
          : undefined) ??
        (c.novel.scene_location
          ? [...c.novel.world.rooms.values()].find((r: any) => bare(r.name) === bare(c.novel.scene_location!))
          : undefined) ??
        [...c.novel.world.rooms.values()][0];
      const exitDirs = [...room.exits.keys()];
      const things = [...c.novel.world.things.values()].filter((t: any) => t.location && t.location.toLowerCase() === room.name.toLowerCase() && t.locationType === "room");
      return `\n\n### Surroundings
Room: ${room.name}
Exits: ${exitDirs.length ? exitDirs.join(", ") : "none"}
Visible: ${things.length ? things.map((t: any) => t.name).join(", ") : "nothing of note"}`;
    },
  },
  {
    token: "vehicle",
    group: "vehicle traversal",
    layer: "supplementary",
    empty: "omit",
    hasContent: (c) => {
      const aboard = c.entity?.in_vehicle ? String(c.entity.in_vehicle) : null;
      return !!aboard || c.novel.story_journal.some((s: any) => typeof s.entry === "string" && (s.entry.startsWith("[vehicle-entry]") || s.entry.startsWith("[vehicle-exit]")));
    },
    render: (c) => {
      const aboardName = c.entity?.in_vehicle ? String(c.entity.in_vehicle) : null;
      const vehicleMoments = c.novel.story_journal
        .filter((s: any) => typeof s.entry === "string" && (s.entry.startsWith("[vehicle-entry]") || s.entry.startsWith("[vehicle-exit]")))
        .slice(-5);
      if (!aboardName && vehicleMoments.length === 0) return "";
      const lines: string[] = [];
      if (aboardName) {
        const aboard = c.novel.world.things.get(aboardName.toLowerCase());
        if (aboard) lines.push(`- Aboard: ${aboard.name} (parked in ${aboard.location ?? "unknown"}) — ${aboard.vehicleInterior || aboard.description || "no interior description"}`);
      }
      for (const m of vehicleMoments) lines.push(`- ${m.entry}`);
      return lines.length > 0 ? `\n\n### Vehicle\n${lines.join("\n")}` : "";
    },
  },
  {
    token: "player_signals",
    group: "player signals",
    layer: "supplementary",
    badges: GM_ONLY,
    empty: "marker",
    hasContent: (c) => Object.keys(c.novel.player_signals ?? {}).length > 0,
    render: (c) => {
      const signals = Object.entries(c.novel.player_signals ?? {}) as Array<[string, any]>;
      if (signals.length === 0) return "\n\n### Player signals\n[No player signals set.]";
      const age = (entry: any): string => {
        if (typeof entry?.connection_counter !== "number") return "unknown";
        const delta = (c.novel.connection_counter ?? 0) - entry.connection_counter;
        if (delta <= 0) return "set this connection";
        return delta === 1 ? "set 1 connection ago" : `set ${delta} connections ago`;
      };
      return `\n\n### Player signals\n${signals.map(([k, entry]) => `${k}: ${entry.value} (${age(entry)})`).join("\n")}`;
    },
  },
  {
    token: "boundaries",
    group: "player boundaries",
    layer: "supplementary",
    badges: GM_ONLY,
    empty: "omit",
    hasContent: (c) => !!c.novel.player_signals.boundary?.value,
    render: (c) => {
      const boundary = c.novel.player_signals.boundary?.value;
      if (!boundary) return "";
      return `\n\n### Boundaries
The player has set these topics as off-limits for the entire story:
- ${boundary}
Do not narrate, imply, or introduce content that evokes these topics. They are
kept out of every scene, every scene description, and every choice.`;
    },
  },
  {
    token: "autonomy",
    group: "autonomy state",
    layer: "supplementary",
    badges: GM_ONLY,
    empty: "omit",
    hasContent: () => true,
    render: (c) => {
      const a = c.novel.autonomy;
      let out = `\n\n### Autonomy
Level: ${a.level} | Confirmation: ${a.confirmation} | Safety: ${a.safety} | Creativity: ${a.creativity}`;
      if (a.level === "mechanical_prompt") {
        out += `\nMechanical decisions pause: before resolving a ruleset-derived mechanic, call manage_scene (action: choices) with [NEED_INPUT] and act on the human's respond_decision answer.`;
      }
      return out;
    },
  },
  {
    token: "novel_setup",
    group: "Novel setup metadata",
    layer: "supplementary",
    empty: "omit",
    hasContent: () => true,
    render: (c) => {
      const setupMark = (done: boolean) => (done ? "[✓]" : "[ ]");
      let out = `\n\n### Novel Setup
Characters: ${setupMark(c.novel.characters_present)} | Story source: ${setupMark(c.novel.adventure_set)} | Session zero: ${setupMark(c.novel.session_zero_completed)}`;
      if (!c.novel.session_zero_completed) {
        out += `\nA session zero has not been completed yet — run the session zero guide before play begins.`;
      }
      return out;
    },
  },
  {
    token: "player_intent",
    group: "player intent",
    layer: "supplementary",
    badges: GM_ONLY,
    empty: "omit",
    hasContent: (c) => !!(c.novel as any).player_intents?.length,
    render: (c) => {
      const intents = (c.novel as any).player_intents;
      if (!intents?.length) return "";
      const recent = intents.slice(-5).map((p: any) => `${p.warning ? "[WARNING]" : "[OK]"} ${p.intent}`);
      return `\n\n### Player Intent\n${recent.join("\n")}`;
    },
  },
  {
    token: "story_beats",
    group: "story beats",
    layer: "supplementary",
    badges: GM_OR_OBSERVER,
    empty: "marker",
    hasContent: (c) => c.novel.story_beats.length > 0,
    render: (c) => {
      if (c.novel.story_beats.length === 0) return "\n\n### Story beats\n[No beats completed.]";
      const window = configInt("TTRPG_STORY_BEAT_WINDOW", 10);
      const recent = c.novel.story_beats.slice(-window);
      const beatLine = recent.map((b: any) => `${b.beat} ("${b.scene_preview}")${b.source === "adventure-scaffold" ? " [adventure-scaffold]" : ""}`).join(" -> ");
      return `\n\n### Story beats\n${beatLine}`;
    },
  },
  {
    token: "synthesis",
    group: "synthesis and Ruleset Wisdom",
    layer: "supplementary",
    empty: "omit",
    hasContent: (c) => {
      const anyActive = (mod: string) => effectiveWisdomItems(mod).filter(badgeCanSeeWisdom).length > 0;
      return SYNTHESIS_MODULES.some((mod) => isModuleEnabled(mod) && anyActive(mod))
        || (c.novel.supplementary_rulesets ?? []).some((s: any) => (s.wisdom ?? []).length > 0)
        || Object.keys(c.novel.player_synthesis ?? {}).length > 0;
    },
    render: (c) => {
      const synthLines: string[] = [];
      const renderItems = (label: string, items: any[], pick: (i: any) => string): void => {
        if (items.length === 0) return;
        synthLines.push(`${label}:`);
        const rank = (i: any): number => (i?.confidence === "LOW" ? 2 : i?.confidence === "MEDIUM" ? 1 : 0);
        [...items].sort((a, b) => rank(a) - rank(b)).slice(0, 5).forEach((i: any) => {
          const conf = i.confidence && String(i.confidence).toUpperCase() !== "LOW" ? ` [${i.confidence}]` : "";
          const src = i.source_url ? ` (${i.source_url})` : "";
          synthLines.push(`- ${provenanceTag(i)}${conf} ${pick(i)}${src}`);
        });
      };
      renderItems("Supplementary guidance", effectiveWisdomItems("supplementary_guidance").filter(badgeCanSeeWisdom), (i) => i.content);
      renderItems("Lore templates", effectiveWisdomItems("lore_templates").filter(badgeCanSeeWisdom), (i) => i.content);
      renderItems("Voice examples", effectiveWisdomItems("voice_examples").filter(badgeCanSeeWisdom), (i) => i.content);
      renderItems("Narrative voices", effectiveWisdomItems("narrative_voices").filter(badgeCanSeeWisdom), (i) => i.description ? `${i.name} — ${String(i.description).slice(0, 240)}` : i.name);
      renderItems("Action patterns", effectiveWisdomItems("action_patterns").filter(badgeCanSeeWisdom), (i) => i.intent);
      if (c.novel.adventure_set || c.novel.adventure_slug) {
        renderItems("Adventure advice", effectiveWisdomItems("adventure_advice").filter(badgeCanSeeWisdom), (i) => i.content);
      }
      const imported = (c.novel.supplementary_rulesets ?? [])
        .flatMap((s: any) => (s.wisdom ?? []).map((w: any) => ({ ...w, tag: "supplementary" })))
        .filter((i: any) => isModuleEnabled(i.module) && badgeCanSeeWisdom(i));
      renderItems("Imported Wisdom", imported, (i) => i.content);
      const playerItems = Object.entries(c.novel.player_synthesis ?? {}).flatMap(([m, items]) =>
        (items as any[])
          .filter((i: any) => i.active !== false && isModuleEnabled(m) && badgeCanSeeWisdom(i))
          .map((i: any) => `- [player] ${m}: ${i.key}`));
      synthLines.push(...playerItems);
      return synthLines.length > 0 ? `\n\n### Synthesis\n${synthLines.join("\n")}` : "";
    },
  },
  {
    token: "server_guidance",
    group: "server guidance notes",
    layer: "supplementary",
    badges: ["game_master", "none"],
    empty: "omit",
    hasContent: () => [...state.serverNotes.values()].some((note: any) => !!note.narrative_tag && !!note.content),
    render: () => {
      const noteLines = [...state.serverNotes.entries()]
        .filter(([, note]) => !!note.narrative_tag && !!note.content)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([, note]) => `- [${String(note.narrative_tag).replace(/_/g, "-")}] ${note.content}`);
      return noteLines.length > 0 ? `\n\n### Server guidance\n${noteLines.join("\n")}` : "";
    },
  },
  {
    token: "notes",
    group: "Novel notes",
    layer: "supplementary",
    empty: "omit",
    hasContent: (c) => c.novel.notes.length > 0,
    render: (c) => composeNotesSection(c.novel, c.badge),
  },
  {
    token: "turn_handoff",
    group: "turn handoff directive",
    layer: "supplementary",
    empty: "omit",
    hasContent: (c) => c.badge !== "none" && (narrativeRole(c.novel) === "player" || (narrativeRole(c.novel) === "game_master" && (c.badge === "player" || c.badge === "observer"))),
    render: (c) => {
      if (c.badge === "none") return "";
      const handoffRole = narrativeRole(c.novel);
      if (handoffRole === "game_master" && (c.badge === "player" || c.badge === "observer")) {
        return `\n\n### Turn handoff
Close each narrated turn by inviting the player's next action — ask what they do, where they look, or what they say next. Never end a turn with a tool signature or a parameter list; use a plain-English question or prompt to act.`;
      }
      if (handoffRole === "player") {
        return `\n\n### Turn handoff
You inhabit a player character. Close each in-character turn with an offer that hands initiative back to the human Game Master to describe the outcome or advance the scene.`;
      }
      return "";
    },
  },
];
export const BRIEFING_VIEW_TOKENS: Array<{ token: string; group: string; hasContent: (novel: NovelState) => boolean }> = [
  { token: "countdowns", group: "active countdowns", hasContent: (novel) => novel.countdowns.size > 0 },
];
export const BRIEFING_BY_TOKEN = new Map<string, BriefingSection>(BRIEFING_SECTIONS.map((s) => [s.token, s]));
export const BRIEFING_TOKENS: Array<{ token: string; group: string; hasContent: (novel: NovelState) => boolean }> = (() => {
  const rows: Array<{ token: string; group: string; hasContent: (novel: NovelState) => boolean }> = [];
  for (const section of BRIEFING_SECTIONS) {
    rows.push({ token: section.token, group: section.group, hasContent: (novel) => section.hasContent(briefingCtxFor(novel)) });
    if (section.token === "narrative_threads") rows.push(...BRIEFING_VIEW_TOKENS);
  }
  return rows;
})();
export const VALID_BRIEFING_TOKENS = BRIEFING_TOKENS.map((row) => row.token);
export function briefingSectionOrder(novel: NovelState): { tokens: string[]; overridden: boolean } {
  const saved = novel.briefing_order ?? [];
  if (saved.length === 0) return { tokens: BRIEFING_SECTIONS.map((s) => s.token), overridden: false };
  return { tokens: saved.filter((token) => BRIEFING_BY_TOKEN.has(token)), overridden: true };
}
export function briefingCtxFor(novel: NovelState): BriefingCtx {
  const aiRole = process.env.TTRPG_AI_ROLE ?? "counterpart";
  const role = aiRole === "counterpart" ? (novel.badge === "game_master" ? "player" : "game_master") : aiRole;
  return {
    novel,
    badge: novel.badge,
    entity: state.getActiveEntity(),
    mutate: false,
    orientation: "",
    orientationBadge: role === "player" ? "player" : role === "game_master" ? "game_master" : "none",
    includeCountdowns: true,
  };
}
export function composeBadgeBriefing(novel: NovelState | null | undefined, opts: { mutate: boolean }): string {
  if (!novel) {
    const novels = [...state.novels.entries()].map(([slug, n]) => `- ${n.name} (${slug})`);
    const list = novels.length > 0 ? `\nAvailable Novels:\n${novels.join("\n")}` : "\nNo Novels yet — create one to begin.";
    return `## Editor Briefing${list}\n\nUse the intro prompt to get started, or manage_novel (action: create) to set up a new campaign.${languageDirective(activeLanguage())}`;
  }
  const badge = novel.badge;
  const loopRole = narrativeRole(novel) ?? "game_master";
  const profile = guidanceProfile();
  const orientation = composeBadgeOrientation(profile, loopRole);
  if (opts.mutate) {
    const plan = triggerPacingAutonomy(novel);
    if (plan) {
      commitPacingAutonomy(novel, plan);
      state.saveNovel(novel);
    }
  }
  const aiRole = process.env.TTRPG_AI_ROLE ?? "counterpart";
  const orientationRole = aiRole === "counterpart"
    ? (badge === "game_master" ? "player" : "game_master")
    : aiRole;
  const orientationBadge = orientationRole === "player" ? "player" : orientationRole === "game_master" ? "game_master" : "none";
  const order = briefingSectionOrder(novel);
  const ctx: BriefingCtx = {
    novel,
    badge,
    entity: state.getActiveEntity(),
    mutate: opts.mutate,
    orientation,
    orientationBadge,
    includeCountdowns: !order.overridden || order.tokens.includes("countdowns") || !order.tokens.includes("narrative_threads"),
  };
  let briefing = `## Badge Briefing — ${badgeLabel(badge).toUpperCase()}
**Novel:** ${novel.name} (${novel.slug})
**Time:** ${formatClock(novel.clock)}`;
  __set_recordedLoreBudget(null);
  for (const token of order.tokens) {
    const section = BRIEFING_BY_TOKEN.get(token);
    if (!section) continue;
    if (section.badges && !section.badges.includes(badge)) continue;
    const has = section.hasContent(ctx);
    if (!has && section.empty === "omit") continue;
    const body = section.render(ctx);
    if (body) briefing += body;
  }
  briefing += languageDirective(activeLanguage());
  briefing = applyPromptBudget(briefing);
  briefing += `\n\nUse the intro prompt to get started, or badge_briefing for current badge guidance.`;
  const bc = briefingConsistency();
  briefing += `\n\n**Briefing consistency:** events through #${bc.through_ordinal}; index ${bc.index}; graph ${bc.graph}.${bc.advisory ? ` ${bc.advisory}` : ""}`;
  return briefing;
}
export function engineToolMeta(tool: RegisteredTool): EngineToolMeta {
  return {
    name: tool.name,
    title: tool.config.title,
    description: tool.config.description,
    inputSchema: tool.config.inputSchema,
    outputSchema: tool.config.outputSchema,
    annotations: tool.config.annotations,
  };
}
export function systemError(toolName: string, e: unknown) {
  const detail = e instanceof Error ? (e.stack ?? e.message) : String(e);
  try {
    console.error(`[holonovel] tool '${toolName}' threw: ${detail}`);
  } catch {
  }
  return err("SYSTEM", `Internal error while running '${toolName}'. The failure was recorded to stderr.`);
}
export function withSystemEnvelope(handler: any, name: string) {
  return async (...handlerArgs: any[]) => {
    try {
      return await handler(...handlerArgs);
    } catch (e) {
      if (e instanceof McpError) throw e;
      const message = e instanceof Error ? e.message : String(e);
      if (/\[[A-Z][A-Z_]+\]/.test(message)) throw e;
      return systemError(name, e);
    }
  };
}
export function declaredCreateWorkflow(
  slug: string,
  schema: RulesetToolSchema,
  pkg: ReturnType<typeof rulesets.hydrate>,
  args: any,
) {
  const novel = state.activeNovel;
  if (!novel) {
    return err("STATE_CONFLICT", `Creation with ruleset '${slug}' requires an active Novel.`, "Create or resume a Novel first with manage_novel (action: create or resume).");
  }
  if (novel.pending_workflow) {
    return err("STATE_CONFLICT", "A workflow decision is pending. Resolve it with respond before starting a new one.");
  }
  const model = pkg.model as any;
  const declaration: RulesetCreationDeclaration | undefined = model?.creation?.[schema.name];
  if (!declaration || !Array.isArray(declaration.steps) || declaration.steps.length === 0) {
    return err("UNIMPLEMENTED", `Ruleset '${slug}' declares no 'creation.${schema.name}' workflow in its model.`);
  }
  const stepIds = declaration.steps.map((entry: any) => String(entry?.id ?? "").trim());
  const malformed = stepIds.some((id) => !id)
    || new Set(stepIds).size !== stepIds.length
    || declaration.steps.some((entry: any) => !Array.isArray(entry?.options) || entry.options.length === 0
      || entry.options.some((option: any) => !option?.value || !option?.label));
  if (malformed) {
    return err("UNIMPLEMENTED", `Ruleset '${slug}' declares a malformed 'creation.${schema.name}' workflow.`);
  }
  const requestedName = typeof args?.name === "string" ? args.name.trim() : "";
  if (!requestedName) {
    return err("MISSING_PARAM", `Ruleset '${slug}' creation tool '${schema.name}' requires 'name' (a non-empty name).`, "Supply 'name' and retry.");
  }
  const step = declaration.steps[0]!;
  const values = (step.options ?? []).map((o) => String(o.value));
  const question = `Decision: ${step.id}\nQuestion: ${step.question}\nOptions: ${[...values, "cancel"].join(", ")}`;
  return raiseWorkflow(novel, {
    decision: step.id,
    question,
    options: [...values, "cancel"],
    creation: {
      kind: "ruleset_creation",
      slug,
      tool: schema.name,
      name: requestedName,
      stepIndex: 0,
      answers: [],
    },
  });
}
export function drainDeclaredCreation(novel: NovelState, pw: any, opt: string, option: string) {
  const wf = pw.creation as RulesetCreationWorkflowState;
  let pkg: ReturnType<typeof rulesets.hydrate>;
  try {
    pkg = rulesets.hydrate(wf.slug);
  } catch {
    return err("STATE_CONFLICT", `Creation workflow '${wf.tool}' lost its ruleset '${wf.slug}'; reinstall it and restart the workflow.`);
  }
  const declaration: RulesetCreationDeclaration | undefined = (pkg.model as any)?.creation?.[wf.tool];
  const step = declaration?.steps?.[wf.stepIndex];
  if (!declaration || !step) {
    return err("STATE_CONFLICT", `Creation workflow '${wf.tool}' has no declaration step ${wf.stepIndex}; start the workflow again.`);
  }
  const chosen = (step.options ?? []).find((o) => o.value === opt);
  if (!chosen) {
    return err("NOT_FOUND", `Option '${option}' is not valid for this decision. Valid values: ${(step.options ?? []).map((o) => o.value).join(", ")}.`);
  }
  wf.answers.push({
    stepId: step.id,
    value: chosen.value,
    label: chosen.label,
    ...(chosen.grant ? { grant: chosen.grant } : {}),
  });
  wf.stepIndex++;
  if (wf.stepIndex < declaration.steps.length) {
    const next = declaration.steps[wf.stepIndex]!;
    const values = (next.options ?? []).map((o) => String(o.value));
    const question = `Decision: ${next.id}\nQuestion: ${next.question}\nOptions: ${[...values, "cancel"].join(", ")}`;
    return raiseWorkflow(novel, {
      decision: next.id,
      question,
      options: [...values, "cancel"],
      snapshot: pw.snapshot,
      creation: wf,
    });
  }
  const grants: Record<string, number | string> = {};
  const choices: Record<string, string> = {};
  for (const answer of wf.answers) {
    if (answer.grant) {
      for (const [key, value] of Object.entries(answer.grant)) grants[key] = value;
    } else {
      const key = answer.stepId.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
      choices[key] = answer.label;
    }
  }
  const stats: Record<string, number | string> = { ...grants, ...choices, ...(declaration.stats ?? {}) };
  const prefix = declaration.id_prefix ?? /^create_(.+)$/.exec(wf.tool)?.[1] ?? "character";
  const id = state.createRosterEntity(wf.name, undefined, stats, wf.slug, getBadge(), prefix);
  audit("create_character", { entity_id: id, name: wf.name, store: "roster", ruleset: wf.slug });
  novel.pending_workflow = null;
  state.saveNovel(novel);
  const created = state.getRosterEntry(id) ?? { id };
  return ok(renderDeclaredCreateReply(declaration, wf, created));
}
