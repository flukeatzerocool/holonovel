// Tool context — the host-side surface a tool module needs.
//
// `index.ts` owns the response envelope (OK / raw / error, with macro
// expansion), the audit writer, the behavioral config readers, and the
// StateManager singleton. A tool module receives exactly those by value, so it
// can be moved out of the entry point without importing it — and so the seam is
// explicit rather than a module cycle.
//
// `RegisterTool` is deliberately structural: the argument is the *patched*
// `server.registerTool` in `index.ts`, which enforces TOOL_ANNOTATIONS and
// applies the truncation, capacity-abort, refusal-normalization, structured-
// result, and forbidden-audit wrappers. Passing the unpatched SDK method would
// silently drop all of them.

import type { AdventureStructure } from "../core/adventure.js";
import type { ArtifactEntry } from "../core/artifact-registry.js";
import type { Badge, LoreEntry, NovelState, StateManager } from "../core/state.js";
import type { Rng } from "../core/rng.js";
import type { RulesetManager } from "../rulesets.js";
import type { WorldKind, WorldModel, AnnotationDirective } from "../world/model.js";
import type { WorldGenRole, GeneratedSecret, GeneratedWitness, WorldGenTable, WorldGenRoll } from "../world/generation-types.js";
import type { DivergenceResult } from "../core/divergence.js";
import type { ReinforcementEntry, SubjectiveMemoryRecord, ValidityWindow } from "../core/subjective.js";
import type { ToolRegistry } from "../tool-registry.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { KnowledgeHelpers } from "./knowledge.js";
import type { WorldModelTools } from "./world-model.js";

/** Session-local command-parser state, shared by reference with the world-model module.
 *
 *  One object rather than five module-level `let`s: the module must mutate the same
 *  state `index.ts` holds, and an object reference survives the module boundary where
 *  a destructured `let` would be captured by value (REQ-197b, REQ-319, REQ-196e).
 */
export interface ParserState {
  visitedRooms: Set<string>;
  visitedRoomNovel: string;
  lastCommand: string;
  lastReferencedThing: string | null;
  pendingAmbiguity: { command: string; target: string; matches: Array<{ name: string; location: string }> } | null;
}

export function createParserState(): ParserState {
  return {
    visitedRooms: new Set<string>(),
    visitedRoomNovel: "",
    lastCommand: "",
    lastReferencedThing: null,
    pendingAmbiguity: null,
  };
}

/** MCP registration entry point, as `index.ts` exposes it. */
export type RegisterTool = (name: string, config: any, handler: any) => void;

/** The host services a tool module destructures. */
export interface ToolContext {
  /** The single StateManager instance (`initServer` has already received it). */
  state: StateManager;
  /** Behavioral `TTRPG_*` integer reader with its default. */
  configInt(name: string, dflt: number): number;
  /** REQ-409 — normalize a per-call detail request (absent → summary). */
  wantsDetail(detail?: boolean): boolean;
  /** REQ-623–REQ-656 — the scoring inputs for one Novel's subjective memory. */
  memoryScoreInputs(novel: NovelState): {
    latestOrdinal: number;
    logLength: number;
    reinforcements: ReinforcementEntry[];
    decayHalfLife: number;
    reinforcementBonus: number;
    reinforcementMax: number;
  };
  /** REQ-656 — override a verdict with `displaced` when a closed window's successor disagrees. */
  windowAwareVerdict(
    novel: NovelState,
    record: SubjectiveMemoryRecord,
    result: DivergenceResult,
    windows: Map<string, ValidityWindow>,
  ): DivergenceResult;
  /** Append an audit entry for the active Novel and emit `audit_delta`. */
  audit(tool: string, args: any, prefix?: string): void;
  /** REQ-001 — the `[OK]` envelope with macro expansion. */
  ok(text: string): any;
  /** REQ-002 — the `[ERROR] [CODE]` envelope with a corrective action. */
  err(code: string, msg: string, correctiveAction?: string): any;
  /** REQ-001 — an unprefixed body result. */
  raw(text: string): any;
  /** REQ-413/REQ-429 — strip an absorbed action's scope prefix from args. */
  mergeScopedArgs(args: Record<string, any>, prefix: string): Record<string, any>;
  // ── World-model and generation surface (stage 2 of the entry-point split) ──
  /** The loaded-ruleset manager (`:2208` in `index.ts`). */
  rulesets: RulesetManager;
  /** Reduce a schema to the named keys the caller exposes. */
  pickParams<T extends Record<string, unknown>>(schema: T, keys: readonly string[]): Partial<T>;
  /** Emit the world snapshot resource after a world mutation. */
  worldSnapshot(): void;
  /** The world-generation room cap (`TTRPG_WORLD_GEN_MAX_ROOMS`). */
  worldGenMaxRooms(): number;
  /** The generation role order (`room`, `objects`, `persons`, `hazards`, `secrets`). */
  WORLD_GEN_ROLES: WorldGenRole[];
  /** Map a sanitized generation name to its role. */
  sanitizeGenerationName(value: unknown): string;
  /** Strip markup the world model cannot store from generated prose. */
  sanitizeGenerationText(value: unknown): string;
  /** Resolve a generation table key and title to its role. */
  worldGenRoleOf(key: string, title: string): WorldGenRole | null;
  /** Resolve the world kind a generated object belongs to. */
  generationObjectKind(result: string, title: string): WorldKind;
  /** The generation validator: returns one failure string per broken invariant. */
  validateGeneratedWorld(world: WorldModel, secrets: GeneratedSecret[], witness: GeneratedWitness | null, personTablePresent: boolean): string[];
  /** Roll one generation table row. */
  rollGenerationTable(rng: Rng, table: WorldGenTable): WorldGenRoll | null;
  /** Materialize an adventure's annotations into the live Novel. */
  materializeAnnotations(novel: NovelState, directives: AnnotationDirective[], slug: string | null): { counts: { npcs: number; lore: number }; warnings: string[] };
  /** The `[NEED_INPUT]` envelope, with its parsed decision options. */
  needInput(text: string): { content: Array<{ type: "text"; text: string }>; structuredContent: unknown };
  /** The `(seed n)` suffix for a generated proposal. */
  seedWarningSuffix(seed: unknown): string;
  /** The knowledge-tool helpers, resolved lazily because they are created after this literal. */
  knowledgeTools(): KnowledgeHelpers;

  // ── Scene, staging, character, and NPC surface (entry-point split L1) ──
  /** REQ-425a — statblock formats accepted by the character surface. */
  STATBLOCK_FORMATS: readonly string[];
  buildCharacterStats: (...args: any[]) => any;
  capGuard: (...args: any[]) => any;
  contextFor: (...args: any[]) => any;
  creationError: (...args: any[]) => any;
  getCharacterRules: (...args: any[]) => any;
  fmtEntitySheet: (...args: any[]) => any;
  entitySheetJson: (...args: any[]) => any;
  rosterListingFields: (...args: any[]) => any;
  escapeRegExpLiteral: (...args: any[]) => any;
  getCharacterRulesForSlug: (...args: any[]) => any;
  maxVoiceCorrections: (...args: any[]) => any;
  parseAbilityScores: (...args: any[]) => any;
  parseClassLevels: (raw: string | any[]) => Array<{ className: string; levels: number }>;
  raiseWorkflow: (...args: any[]) => any;
  removeEntity: (...args: any[]) => any;
  resolveEntity: (...args: any[]) => any;
  resolveEntityOrNpc: (...args: any[]) => any;
  resolveFormat: (...args: any[]) => any;
  setNpcDescription: (...args: any[]) => any;
  toHtml: (...args: any[]) => any;
  warn: (...args: any[]) => any;
  withUiLinkage: (...args: any[]) => any;
  advanceSceneTransitionCountdowns: (...args: any[]) => any;
  appendBoundaryWarning: (...args: any[]) => any;
  currentBeat: (...args: any[]) => any;
  deriveSceneDescription: (...args: any[]) => any;
  emitEvent: (...args: any[]) => any;
  factionAutonomousAdvance: (...args: any[]) => any;
  firstSentence: (...args: any[]) => any;
  npcTalkativeness: (...args: any[]) => any;
  presentIdsForLedger: (...args: any[]) => any;
  recordBeatTransition: (...args: any[]) => any;
  recordEvent: (...args: any[]) => any;
  recordNpcAppearance: (...args: any[]) => any;
  recordStoryMoment: (...args: any[]) => any;
  relationshipLorePrompts: Map<string, Array<{ text: string; entity_ids: string[] }>>;
  relationshipMarkers: Map<string, Array<{ text: string; entity_ids: string[] }>>;
  resetPacing: (...args: any[]) => any;
  resolvePendingDiscoveries: (...args: any[]) => any;
  resolvedSceneTypes: (...args: any[]) => any;
  runWorldReactivityCycle: (...args: any[]) => any;
  codexEntryId: (...args: any[]) => any;
  npcIdentitySummary: (...args: any[]) => any;
  putCodexEntry: (...args: any[]) => any;
  recordCampaignMemory: (...args: any[]) => any;
  recordNpcInteraction: (...args: any[]) => any;
  sanitizeNpcForBadge: (...args: any[]) => any;
  toolRegistry: ToolRegistry;
  getDetailLevel(): "terse" | "normal" | "rich";
  setDetailLevel(level: "terse" | "normal" | "rich"): void;
  getPlayerRegister(): "character" | "meta";
  setPlayerRegister(register: "character" | "meta"): void;
  getWorldReactivityOverride(): boolean | null;
  setWorldReactivityOverride(value: boolean | null): void;

  // ── Novel, archive, artifact, and adventure surface (entry-point split L2) ──
  DATA_DIR: string;
  INTERCHANGE_FORMATS: readonly string[];
  adventureAugmentation: (...args: any[]) => any;
  adventureFiles: () => Array<{ slug: string; file: string; dir: string }>;
  adventureIndexSnapshot: () => Record<string, any>;
  adventureStructureFor: (slug: string) => { structure: AdventureStructure; content: string; filePath: string } | null;
  assessGenerationGuard: (...args: any[]) => any;
  findAdventureFile: (...args: any[]) => any;
  prepopulateAdventure: (...args: any[]) => any;
  removeRoomsByName: (...args: any[]) => any;
  skippedAdventureSlugs: () => Set<string>;
  slugifyPremise: (...args: any[]) => any;
  badgeDisplayLabel: (...args: any[]) => any;
  composeBadgeBriefing: (novel: NovelState | null | undefined, opts: { mutate: boolean }) => string;
  computeBundleIntegrity: (...args: any[]) => any;
  embeddedAdventureContent: (...args: any[]) => any;
  forgetPacingSession: (...args: any[]) => any;
  materializeEmbeddedAdventure: (...args: any[]) => any;
  populatedPropertyGroups: (...args: any[]) => any;
  redactNovelForPlayer: (...args: any[]) => any;
  renamePacingSession: (...args: any[]) => any;
  shareLicenseRefusal: (...args: any[]) => any;
  stateDriftBeatLines: (novel: NovelState) => string[];
  stateDriftBlockMessage: (novel: NovelState, when: string) => string;
  stateDriftWarning: (...args: any[]) => any;
  artifactDependencyError: (...args: any[]) => any;
  artifactRegistry: () => ArtifactEntry[];
  bundleHashes: (...args: any[]) => any;
  inboxSourcePath: (...args: any[]) => any;
  isGmView: (...args: any[]) => any;
  reloadPackagePrompts: (...args: any[]) => any;
  rulesetSurface: any;
  readonly worldModelTools: WorldModelTools;
  server: McpServer;

  // ── Lore, corpus, story, notes, and codex surface (entry-point split L3) ──
  appendPerceptionRecord: (...args: any[]) => any;
  badgeCanSeeWisdom: (item: any) => boolean;
  effectiveWisdomItems: (module: string) => any[];
  enqueueWorldChange: (...args: any[]) => any;
  loreVisible: (entry: LoreEntry, badge: Badge) => boolean;
  resolveSecretHolder: (novel: NovelState, id: string) => { id: string; kind: "entity" | "faction" } | null;
  turnHandles: Map<string, { intent: string; created: number }>;
  codexImportPrecheck: (...args: any[]) => any;
  materializeCodexEntry: (...args: any[]) => any;
}


/** Re-exported for module signatures that name the badge. */
export type { Badge, NovelState, StateManager };
