// host-state.ts — shared host constants and live mutable state for the server.
//
// Entry-point cleanup (G): index.ts, core helpers, and tool modules read this
// module instead of importing the entry point, removing the runtime import
// cycle. Typed setters keep index.ts as the initialization owner for values it
// creates after module load (the MCP server, tool surfaces, caches).

import * as fs from "fs";
import * as path from "path";
import * as crypto from "crypto";
import { resolveDataDir, locateStateDir } from "./data-dir.js";
import { StateManager } from "./state.js";
import { EventHub } from "./event-hub.js";
import { RulesetManager } from "../rulesets.js";
import { ToolRegistry, type ToolAnnotations } from "../tool-registry.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { RulesetPrompt } from "../rulesets.js";
import type { NarrativeCoherenceReport } from "../narrative-coherence.js";

export interface ToolAnnotation {
  readOnlyHint: boolean;
  destructiveHint: boolean;
  idempotentHint: boolean;
  openWorldHint: boolean;
}
export const READ_ONLY: ToolAnnotation = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
export const MUTATING: ToolAnnotation = { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false };

const CORE_DIR = path.dirname(import.meta.filename);
export const __dirname = path.join(CORE_DIR, "..");
export const __filename = path.join(__dirname, "index.ts");
export const DATA_DIR = resolveDataDir(path.join(__dirname, ".."));
export const STATE_LOCATION = locateStateDir(path.join(__dirname, ".."));
export const STATE_IN_TREE_WARNING = STATE_LOCATION.inGitWorkTree
  ? `[state-in-tree] state directory ${STATE_LOCATION.dir} is inside git work tree ${STATE_LOCATION.workTreeRoot}; git clean or reset can delete it (REQ-397)`
  : null;
if (STATE_IN_TREE_WARNING) process.stderr.write(`[holonovel] ${STATE_IN_TREE_WARNING}\n`);

function specHashFromFile(): string {
  try {
    const specPath = path.join(__dirname, "..", "holonovel.md");
    if (!fs.existsSync(specPath)) return "unknown";
    return crypto.createHash("sha256").update(fs.readFileSync(specPath)).digest("hex");
  } catch {
    return "unknown";
  }
}
export const SPEC_HASH = specHashFromFile();

export let performanceRecord: Record<string, any> | null = null;
try {
  const recordPath = path.join(DATA_DIR, "performance-record.json");
  if (fs.existsSync(recordPath)) performanceRecord = JSON.parse(fs.readFileSync(recordPath, "utf-8"));
} catch {
  // malformed or unreadable record: report as absent
}

const RULESET_DIR = process.env.TTRPG_RULESET_DIRS ?? path.join(DATA_DIR, "rulesets");
export const state = new StateManager(DATA_DIR);
export let server: McpServer = null as unknown as McpServer;
export const eventHub = new EventHub();
export const rulesets = new RulesetManager(RULESET_DIR);
export const toolRegistry = new ToolRegistry();

export const NARRATION_CONTRACT_SHORT =
  "Prose only: never state counters, dials, resource numbers, dispositions, inventory or exit lists, or tool output in the narration; name no floor, room, or destination the character has not entered or been told about, and no authorial theme; keep any permitted numeric status on a separate line after the prose.";
export const NARRATION_CONTRACT =
  `${NARRATION_CONTRACT_SHORT} Tool output lines beginning "You can see:" and "Exits:" are UI state, not narration.`;
export const SCENE_TONE: Record<string, string> = {
  combat: "danger and momentum — short sentences, physical stakes, no comic relief",
  social: "interpersonal tension — subtext, posture, and what characters avoid saying",
  exploration: "discovery — unfamiliar detail, distance, and the cost of moving",
  neutral: "observational — steady pacing, no dramatic emphasis",
};
export const GM_ONLY_TOOLS = new Set(["manage_world", "manage_causality", "manage_relationship", "manage_story"]);
export const PLAYER_ONLY_TOOLS = new Set<string>([]);
export const TOOL_ANNOTATIONS: Record<string, ToolAnnotation> = {
  set_badge: MUTATING,
  respond_decision: MUTATING,
  manage_history: MUTATING,
  manage_character: MUTATING,
  manage_npc: MUTATING,
  manage_world: MUTATING,
  manage_causality: MUTATING,
  run_command: MUTATING,
  manage_combat: MUTATING,
  manage_scene: MUTATING,
  manage_staging: MUTATING,
  manage_countdown: MUTATING,
  manage_lore: MUTATING,
  manage_corpus: MUTATING,
  manage_condition: MUTATING,
  manage_faction: MUTATING,
  manage_relationship: MUTATING,
  manage_vow: MUTATING,
  resolve_fate: MUTATING,
  resolve_ironsworn: MUTATING,
  resolve_forged: MUTATING,
  resolve_mechanic: MUTATING,
  manage_story: MUTATING,
  manage_note: MUTATING,
  manage_context: MUTATING,
  manage_session: MUTATING,
  manage_diagnostics: MUTATING,
  open_session: MUTATING,
  close_session: MUTATING,
  take_turn: READ_ONLY,
  manage_adventure: MUTATING,
  manage_novel: MUTATING,
  manage_archive: MUTATING,
  manage_artifact: MUTATING,
  manage_ruleset: MUTATING,
  manage_codex: MUTATING,
  manage_synthesis: MUTATING,
  manage_belief: MUTATING,
  manage_identity: MUTATING,
  manage_knowledge: MUTATING,
  manage_agent: MUTATING,
};

export let narrativeCoherenceCache: NarrativeCoherenceReport | null = null;
export let worldReactivityOverride: boolean | null = null;
export const pacingSessions = new Map<string, PacingSession>();
export const relationshipMarkers = new Map<string, RelationshipMarker[]>();
export const relationshipLorePrompts = new Map<string, RelationshipMarker[]>();
export let recordedLoreBudget: { max_tokens: number | null; used_tokens: number; omitted_entries: number } | null = null;
export let visibilityModeWarned = false;

export interface PacingSession { count: number; fired: boolean }
export interface RelationshipMarker { text: string; entity_ids: string[] }
export interface MetadataCache {
  fingerprint: string;
  toolsListBytes: number;
  toolParameterCounts: Record<string, number>;
  toolRequiredParamCounts: Record<string, number>;
  actionToolNames: Set<string>;
  promptBytes: number;
}
export interface PackagePromptEntry { slug: string; prompt: RulesetPrompt }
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
export interface CatalogSize { bytes: number; tokens: number }
export interface MeasuredSurface { full: CatalogSize; standard: CatalogSize; small: CatalogSize; active: CatalogSize }
export interface EngineToolMeta {
  name: string;
  title?: string;
  description?: string;
  inputSchema?: unknown;
  outputSchema?: unknown;
  annotations: ToolAnnotations;
}

export const packagePrompts = new Map<string, PackagePromptEntry>();
export const packagePromptErrors: Array<{ slug: string; reason: string }> = [];
export let metadataCache: MetadataCache | null = null;
export let cacheHits = 0;
export let cacheMisses = 0;
export let surfaceMeasurementCache: { fingerprint: string; activeGroup: string; activeSlug: string; result: MeasuredSurface } | null = null;
export let liveToolCache: any[] | null = null;
export let tdqsHealthCache: { fingerprint: string; result: ReturnType<typeof computedTdqsHealthShape> } | null = null;
function computedTdqsHealthShape(): unknown { return null; }
export let surfaceRegistryCache: SurfaceRegistry | null | undefined;
export let surfaceOverrideCount = 0;
export const selectionTelemetry = {
  projection_refusals: 0,
  undeclared_cross_group_calls: 0,
  unknown_tool_calls: 0,
  discovery_to_call: 0,
};
export let discoveryPendingCall = false;
function initialSearchBudget(): { max_tokens: number; last_returned: number; last_suppressed: number } {
  const raw = process.env.TTRPG_SEARCH_MAX_TOKENS;
  const n = raw === undefined ? NaN : Number(raw);
  return { max_tokens: Number.isFinite(n) && n > 0 ? Math.floor(n) : 20000, last_returned: 0, last_suppressed: 0 };
}
export let searchBudgetStats = initialSearchBudget();
export const turnHandles = new Map<string, { intent: string; created: number }>();
export let enumerationVerbosity: "summary" | "detail" = "summary";
export let detailLevel: "terse" | "normal" | "rich" = "normal";
export let playerRegister: "character" | "meta" = "character";
export let roomDescriptionMode: "brief" | "verbose" | "normal" = "normal";
export const registeredPackageSlugs = new Set<string>();
export let adventureIndexCache: Record<string, any> | null = null;
export let adventureDriftCache: Array<{ flag: string; slug: string; stored_hash: string; current_hash: string; detected_at: string }> = [];
export let narrationRejectionCount = 0;
export let outputCounter = 0;
export const declaredFormats = new Set<string>([]);

export let rulesetSurface: any = null;
export let worldModelTools: any = null;
export let worldCrudTools: any = null;
export let knowledgeTools: any = null;

export function setServer(value: McpServer): McpServer { server = value; return value; }
export function setPerformanceRecord(value: Record<string, any> | null): Record<string, any> | null { performanceRecord = value; return value; }
export function setRulesetSurface(value: any): any { rulesetSurface = value; return value; }
export function setWorldModelTools(value: any): any { worldModelTools = value; return value; }
export function setWorldCrudTools(value: any): any { worldCrudTools = value; return value; }
export function setKnowledgeTools(value: any): any { knowledgeTools = value; return value; }
export function setNarrativeCoherenceCache(value: NarrativeCoherenceReport | null): any { narrativeCoherenceCache = value; return value; }
export function setWorldReactivityOverride(value: boolean | null): boolean | null { worldReactivityOverride = value; return value; }
export function setRecordedLoreBudget(value: { max_tokens: number | null; used_tokens: number; omitted_entries: number } | null): any { recordedLoreBudget = value; return value; }
export function setVisibilityModeWarned(value: boolean): boolean { visibilityModeWarned = value; return value; }
export function setMetadataCache(value: MetadataCache | null): MetadataCache | null { metadataCache = value; return value; }
export function setCacheHits(value: number): number { cacheHits = value; return value; }
export function setCacheMisses(value: number): number { cacheMisses = value; return value; }
export function setSurfaceMeasurementCache(value: { fingerprint: string; activeGroup: string; activeSlug: string; result: MeasuredSurface } | null): any { surfaceMeasurementCache = value; return value; }
export function setLiveToolCache(value: any[] | null): any[] | null { liveToolCache = value; return value; }
export function setTdqsHealthCache(value: any): any { tdqsHealthCache = value; return value; }
export function setSurfaceRegistryCache(value: SurfaceRegistry | null | undefined): any { surfaceRegistryCache = value; return value; }
export function setSurfaceOverrideCount(value: number): number { surfaceOverrideCount = value; return value; }
export function setDiscoveryPendingCall(value: boolean): boolean { discoveryPendingCall = value; return value; }
export function setSearchBudgetStats(value: { max_tokens: number; last_returned: number; last_suppressed: number }): any { searchBudgetStats = value; return value; }
export function setEnumerationVerbosity(value: "summary" | "detail"): any { enumerationVerbosity = value; return value; }
export function setDetailLevel(value: "terse" | "normal" | "rich"): any { detailLevel = value; return value; }
export function setPlayerRegister(value: "character" | "meta"): any { playerRegister = value; return value; }
export function setRoomDescriptionMode(value: "brief" | "verbose" | "normal"): any { roomDescriptionMode = value; return value; }
export function setAdventureIndexCache(value: any): any { adventureIndexCache = value; return value; }
export function setAdventureDriftCache(value: any): any { adventureDriftCache = value; return value; }
export function setNarrationRejectionCount(value: number): number { narrationRejectionCount = value; return value; }
export function setOutputCounter(value: number): number { outputCounter = value; return value; }

// Compatibility setter names used by the split tool/helper modules.
export const __set_adventureDriftCache = setAdventureDriftCache;
export const __set_adventureIndexCache = setAdventureIndexCache;
export const __set_cacheHits = setCacheHits;
export const __set_cacheMisses = setCacheMisses;
export const __set_detailLevel = setDetailLevel;
export const __set_discoveryPendingCall = setDiscoveryPendingCall;
export const __set_metadataCache = setMetadataCache;
export const __set_narrationRejectionCount = setNarrationRejectionCount;
export const __set_narrativeCoherenceCache = setNarrativeCoherenceCache;
export const __set_outputCounter = setOutputCounter;
export const __set_recordedLoreBudget = setRecordedLoreBudget;
export const __set_surfaceMeasurementCache = setSurfaceMeasurementCache;
export const __set_surfaceOverrideCount = setSurfaceOverrideCount;
export const __set_surfaceRegistryCache = setSurfaceRegistryCache;
export const __set_tdqsHealthCache = setTdqsHealthCache;
export const __set_visibilityModeWarned = setVisibilityModeWarned;
