#!/usr/bin/env node
// Holonovel MCP Server — Ruleset-Free Holonovel Build
// REQ-001, REQ-020, REQ-022, REQ-023, REQ-195 through REQ-202, REQ-218, REQ-219
// §5.8 scene-transition hook (REQ-125); §5.12 narrative architecture:
// REQ-335, REQ-336, REQ-337, REQ-338, REQ-339, REQ-340, REQ-341, REQ-342,
// REQ-343, REQ-344, REQ-345, REQ-347, REQ-348, REQ-349, REQ-350, REQ-351,
// REQ-352, REQ-353, REQ-355, REQ-356, REQ-357, REQ-358, REQ-359, REQ-360,
// REQ-361, REQ-362, REQ-363, REQ-364, REQ-365, REQ-366

import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import * as fs from "fs";
import * as path from "path";
import { surfaceAliasList } from "./core/surface-aliases.js";
import { configInt } from "./core/config.js";
import { StateManager, resolveDataDir, locateStateDir, reconcileUserData, autoMigrateEnabled } from "./core/state.js";
import { personalityFieldsFor, voiceExamplesFor, } from "./core/personality.js";
import { isPresent, } from "./core/scene-ledger.js";
import { EventHub } from "./core/event-hub.js";
import { compileKernel, playerIdentityProjection, } from "./core/identity.js";
import {
  initServer, getBadge, 
  withForbiddenAudit, 
} from "./core/server.js";
import {
  SYNTHESIS_MODULES,
  synthesisCapStatus,
} from "./core/synthesis.js";
import {worldMap, worldKinds, containmentChain, deriveClock, 
} from "./world/model.js";
import { createParserState, type ParserState, type ToolContext } from "./tools/context.js";
import { registerWorldCrudTools } from "./tools/world-crud.js";
import { registerWorldModelTools, type WorldModelPorts } from "./tools/world-model.js";
import { registerSynthesisTools, type SynthesisPorts } from "./tools/synthesis.js";
import { createTransportSurface, type TransportPorts } from "./tools/transport.js";
import { createRulesetSurface, } from "./tools/ruleset-surface.js";
import { registerRulesetPackageTool } from "./tools/ruleset-packages.js";
import { bareName } from "./world/parser.js";
import {
  RulesetManager, 
} from "./rulesets.js";
import { ToolRegistry, bindMcp, type ToolAnnotations } from "./tool-registry.js";
import { registerKnowledgeTools } from "./tools/knowledge.js";
import {
  registerManageCharacterTool,
  registerManageNpcTool,
  registerManageSceneTool,
  registerManageStagingTool,
} from "./tools/scene-character.js";
import {
  registerManageAdventureTool,
  registerManageArchiveTool,
  registerManageArtifactTool,
  registerManageNovelTool,
} from "./tools/novel-archive.js";
import {
  registerManageCodexTool,
  registerManageCorpusTool,
  registerManageLoreTool,
  registerManageNoteTool,
  registerManageStoryTool,
} from "./tools/lore-codex.js";
import { extractAdventureStructure, } from "./core/adventure.js";
import { parseAdventureProvenance, type AdventureProvenance } from "./core/adventure-provenance.js";
import { deriveSlug, fitSlug, } from "./core/slug.js";
import { type NarrativeCoherenceReport, } from "./narrative-coherence.js";

import { type AdventureIndexEntry, type TurnHandle } from "./tools/combat-states.js";
import { INTERCHANGE_FORMATS, OUTPUT_NOT_FOUND, STATBLOCK_FORMATS, advanceSceneTransitionCountdowns, adventureAugmentation, adventureFiles, adventureIndexSnapshot, adventureStructureFor, annotateRulesetScope, antiSlopFor, appendBoundaryWarning, appendPerceptionRecord, applyPromptBudget, appsNegotiated, audit, badgeDisplayLabel, buildCharacterStats, capGuard, closestMatch, codexEntryMarkdown, contextFor, countReport, creationError, deriveSceneDescription, discoverCrossRefs, effectiveRoomDescriptionMode, enqueueWorldChange, entityHp, entitySheetJson, err, factionAutonomousAdvance, factionProjection, findAdventureFile, fireCountdown, firstSentence, fmtEntitySheet, getCharacterRules, getCharacterRulesForSlug, installSurfaceGuards, materializeAnnotations, memoryScoreInputs, mergeScopedArgs, needInput, normId, npcIdentitySummary, ok, outputReadable, outputStore, packagePromptList, packageSlugForTool, packageToolVisible, parseAbilityScores, parseClassLevels, prepopulateAdventure, presentIdsForLedger, raiseWorkflow, raw, recordBeatTransition, recordCampaignMemory, recordEvent, recordNpcAppearance, recordNpcInteraction, recordStoryMoment, reloadPackagePrompts, removeEntity, removeRoomsByName, resetPacing, resolveEntity, resolveEntityOrNpc, resolveFormat, resolveIntentWorld, resolvePendingDiscoveries, resolveSecretHolder, resolvedSceneTypes, resourceFormat, resourceKey, rosterListingFields, runWorldReactivityCycle, seedWarningSuffix, setNpcDescription, skippedAdventureSlugs, sourceAnchor, sourceBlock, stateDriftWarning, toHtml, truncateHandler, uiResourceResult, visibleConstraintOverrides, wantsDetail, warmAdventureIndex, warn, windowAwareVerdict, withCapacityAbort, withSeedWarning, withUiLinkage, worldSnapshot } from "./tools/combat-states.js";
import { adventureIsActive, adventureStructureBySlug, artifactDependencyError, artifactRegistry, assessGenerationGuard, bundleHashes, computeBundleIntegrity, embeddedAdventureContent, generatedAdventureStructure, inboxSourcePath, isGmView, materializeEmbeddedAdventure, populatedPropertyGroups, redactNovelForPlayer, renderAdventureHit, searchAdventureProse, shareLicenseRefusal, slugifyPremise, stateDriftBlockMessage } from "./tools/diagnostics.js";
import { type EventListener, type MeasuredSurface, type MetadataCache, type PacingSession, type PackagePromptEntry, type RelationshipMarker, type SurfaceRegistry, type ToolAnnotation } from "./core/server-helpers.js";
import { MUTATING, PLAYER_READONLY_VERBS, READ_ONLY, WORLD_GEN_ROLES, activeLoreKeys, auditArgsForBadge, badgeCanSeeWisdom, buildNovelGraph, bumpPacing, cachedMetadata, codexEntryId, codexImportPrecheck, composeBadgeBriefing, computeSpecHash, computeTdqsHealth, currentBeat, declaredCreateWorkflow, effectiveWisdomItems, emitEvent, engineToolMeta, ensureStructured, escapeRegExpLiteral, forgetPacingSession, generationObjectKind, groupDirectory, guardToolCall, guidanceViewText, isModuleEnabled, isWisdomItemActive, loreVisible, materializeCodexEntry, maxVoiceCorrections, moduleItemKeys, nextRulingId, normalizeRefusal, normalizeToolSchema, npcAutonomyOn, npcProactiveBoundaryOn, npcTalkativeness, pickParams, projectToolList, promptMessage, provenanceTag, putCodexEntry, renamePacingSession, renderHostPromptText, rollGenerationTable, roomVisibleThings, rosterTypeGroups, rulingCap, rulingConfidence, sanitizeGenerationName, sanitizeGenerationText, sanitizeNpcForBadge, scopedCatalog, searchMaxTokens, surfaceProfile, surfaceRegistry, synthesisCitationItems, synthesisModuleCounts, systemError, toolsVisibleToBadge, uriSegment, validateGeneratedWorld, withSystemEnvelope, worldGenMaxRooms, worldGenRoleOf } from "./core/server-helpers.js";
import { registerCombatStatesTool } from "./tools/combat-states.js";
import { registerDiagnosticsTool } from "./tools/diagnostics.js";

// ── Constants ──────────────────────────────────────────────────────
//
// REQ-051 — no runtime network access: the server performs no outbound network
// calls; all content is drawn from indexed ruleset data and vendor Ruleset Wisdom.

export const __filename = import.meta.filename;
export const __dirname = path.dirname(__filename);

// REQ-052 — path containment: all filesystem access resolves under the data
// dir or the server's own install dir, never an arbitrary caller-supplied path.
export const DATA_DIR = resolveDataDir(path.join(__dirname, ".."));

// REQ-397 — state placed inside a git work tree survives an ordinary run, but a
// `git clean -fdx` or `git reset --hard` can delete it. The warning is
// informational and never blocks startup; `spec_health.state_location` carries
// the same fact for the GM.
export const STATE_LOCATION = locateStateDir(path.join(__dirname, ".."));
export const STATE_IN_TREE_WARNING = STATE_LOCATION.inGitWorkTree
  ? `[state-in-tree] state directory ${STATE_LOCATION.dir} is inside git work tree ${STATE_LOCATION.workTreeRoot}; git clean or reset can delete it (REQ-397)`
  : null;
if (STATE_IN_TREE_WARNING) process.stderr.write(`[holonovel] ${STATE_IN_TREE_WARNING}\n`);


export const SPEC_HASH = computeSpecHash();

// REQ-586 — an installed pipeline performance record is reported by
// spec_health as the most recent measurement. A malformed record is treated as
// absent rather than failing startup.
export let performanceRecord: Record<string, any> | null = null;
try {
  const recordPath = path.join(DATA_DIR, "performance-record.json");
  if (fs.existsSync(recordPath)) performanceRecord = JSON.parse(fs.readFileSync(recordPath, "utf-8"));
} catch {
  // malformed or unreadable record: report as absent
}

const RULESET_DIR = process.env.TTRPG_RULESET_DIRS ?? path.join(DATA_DIR, "rulesets");

// ── State ──────────────────────────────────────────────────────────

// REQ-651 — reconcile persisted artifacts written under a prior data format
// before hydration, so the in-memory load sees current files. Disabled by
// TTRPG_AUTO_MIGRATE=off; a failed artifact keeps its advisory flag.
let startupReconcile: ReturnType<typeof reconcileUserData> = [];
if (autoMigrateEnabled()) {
  try {
    startupReconcile = reconcileUserData(DATA_DIR, { apply: true });
  } catch (e) {
    process.stderr.write(`[holonovel] [data-stale] reconciliation skipped: ${(e as Error).message}\n`);
  }
}

export const state = new StateManager(DATA_DIR);
state.loadRoster();
state.loadServerNotes();
state.seedStarterNovel();
state.hydrateNovelsFromDisk();
state.buildFingerprint.specHash = SPEC_HASH;
state.buildFingerprint.lastSpecReview = new Date().toISOString();

// ── Server ─────────────────────────────────────────────────────────

export const server = new McpServer({
  name: "holonovel",
  version: "2026.12.22",
}, {
  // REQ-577 — the handshake carries the session-start path: a client that never
  // opens a prompt still learns the first call. Tool names only; no paths,
  // counters, or parameters beyond the action needed to start.
  instructions: "Holonovel runs a persistent tabletop world: scenes, characters, and objects live on the server and survive restarts. Start with the intro prompt, then call open_session — with no arguments it resumes the only Novel on the server, which on a fresh install is the seeded tutorial. Play with take_turn. End with close_session. Tools are grouped by category; manage_context (action: discover) lists them.",
});

// REQ-426c — MCP Apps capability negotiation: the server declares the
// `io.modelcontextprotocol/ui` extension in its capabilities; a client that
// does not negotiate the extension sees no `ui://` surface (see
// appsNegotiated() below). REQ-426a — UI resources are served under the
// `ui://` scheme as `text/html;profile=mcp-app`.
server.server.registerCapabilities({ extensions: { "io.modelcontextprotocol/ui": {} } });

// REQ-133 — forbidden-call audit: every tool handler is wrapped so that a
// thrown `[FORBIDDEN]` records the call (badge, tool name, arguments,
// violation_type: boundary) in the Novel audit log before propagating.
// REQ-429 — server-wide action-discriminator surface: one tool per persisted
// entity type within the DECISIONS.md recorded tool budget; every persisted
// type has a list/get/info/status/knowledge action; uniform verb-noun naming.
// REQ-450 — TDQS-conformant tool definitions: every registered tool carries
// all four MCP mutation-class hints (readOnlyHint, destructiveHint,
// idempotentHint, openWorldHint) as explicit booleans matching the tool's
// mutation class. The server makes no network calls (REQ-051), so openWorldHint
// is false for every tool. Action-discriminator tools take the highest-impact
// class across their actions (command overrides state-reading, hybrid overrides
// generation): only `help` is read-only — every other tool has at least one
// mutating action and is classified command/hybrid.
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
const _registerTool = server.registerTool.bind(server);
// The tool registry is the definition site; MCP is one adapter over it.
const toolRegistry = new ToolRegistry();
// REQ-548b — every registered tool declares an output schema in `tools/list`
// describing its structured result. The shared schema is permissive so
// ruleset-derived result fields remain unconstrained. REQ-548a — a handler that
// returns text only is given a structured result derived from that text.
const OUTPUT_SCHEMA = z.looseObject({
  status: z.string().describe("Machine-readable result status: OK, NEED_INPUT, WARNING, PARTIAL, or ERROR; an error's Appendix O.2 category rides in `category` (REQ-002, REQ-548c)."),
  text: z.string().optional().describe("Human-readable text envelope mirroring the structured result (REQ-001, REQ-548a)."),
  no_results_reason: z.string().optional().describe("Structured reason a successful empty list or search is empty (REQ-668)."),
});
// REQ-548a/REQ-548c — the declared status vocabulary. A machine-readable body
// (Appendix T.1 `json`) keeps its text verbatim and reports its status here
// instead of in a text prefix (REQ-001).
// REQ-001/REQ-002b1/REQ-548c — a handler that throws a categorical refusal is
// converted into the standard envelope: `[ERROR] [CODE]`, a standalone
// `Corrective action:` line, `isError: true`, and a structured result. The
// StateManager gates throw one canonical shape; any other error propagates
// unchanged and keeps the SDK's tool-result shape.
// The SDK normalizes a raw parameter shape into a Zod object at registration.
// The registry stores the same normalized form so introspection over the
// registry matches what the MCP adapter advertises.
server.registerTool = ((name: string, config: any, handler: any) => {
  const annotations = config.annotations ?? TOOL_ANNOTATIONS[name];
  if (!annotations) throw new Error(`Tool '${name}' has no REQ-450 mutation-class annotation; add it to TOOL_ANNOTATIONS.`);
  const audited = withForbiddenAudit(normalizeRefusal(withCapacityAbort(ensureStructured(truncateHandler(name, withSystemEnvelope(handler, name))), name)), name) as any;
  // REQ-336 — every completed tool call advances the session pacing counter,
  // mutating or not. A refusal envelope still completes; a thrown error does
  // not. A converted refusal keeps that parity: `isError` results are the
  // refusals the SDK used to throw, so they do not advance the counter.
  // The count is not persisted per call; only a firing autonomy cycle writes
  // it (see triggerPacingAutonomy).
  const paced = async (args: any, ctx: any) => {
    const result = await audited(args, ctx);
    const novel = state.activeNovel;
    if (novel && !(result && result.isError)) bumpPacing(novel);
    return result;
  };
  toolRegistry.define(name, {
    ...config,
    annotations,
    inputSchema: normalizeToolSchema(config.inputSchema),
    outputSchema: normalizeToolSchema(config.outputSchema ?? OUTPUT_SCHEMA),
  }, paced as any, handler as any);
}) as unknown as typeof server.registerTool;

// Registry view in the shape the MCP SDK exposes, so introspection and
// cross-tool dispatch read one source rather than the SDK's private map.

// REQ-137a/REQ-137b — gate classification. The DECISIONS.md gate table records
// un-gated / GM-only / Player for every registered tool; these sets mirror it
// and drive badge-filtered tools/list. T151 asserts the two agree.
export const GM_ONLY_TOOLS = new Set(["manage_world", "manage_causality", "manage_relationship", "manage_story"]);
export const PLAYER_ONLY_TOOLS = new Set<string>([]);
// REQ-137b/REQ-032c — Game Master and no-badge see every tool; Player sees
// un-gated and Player-only tools, never GM-only tools; Observer sees only tools
// holding at least one state-reading action (REQ-032c, `badge-gate.ts`).

// ── §5.12 Narrative Architecture helpers (REQ-335 through REQ-366) ──

// REQ-346b — the narrative_coherence disposition is derived, not asserted: the
// §5.12 bodies come from the shipped spec and the attested parents from the
// generated attestation data (coverage register at build time). A spec the
// attestation was not generated against reports `stale`, so `pass` is
// unreachable when the two disagree. See `narrative-coherence.ts`.
export let narrativeCoherenceCache: NarrativeCoherenceReport | null = null;

// REQ-335 — fixed beat vocabulary; the six values are the only valid beats.
// REQ-309h — read-only parser commands the Player badge MAY issue on a
// ruleset-bound Novel; navigation and mutating commands stay Game Master only.
// The set mirrors the parser's read-only dispatch (src/world/parser.ts):
// `look`, `inventory` (alias `i`), and `examine` (aliases `x`, `search`).

// §7.6 / REQ-336/338/339/344/353 — behavioral TTRPG_* readers live in
// `core/config.ts`; the locals below keep the call sites readable.

// Schema-object subset helper. The parent schemas are plain validator maps, so
// split tools select only the parameters their actions use.

// REQ-106 — spec repository URL: recorded at intake, surfaced in spec_health
// (`spec_repo_url`) and the intro prompt. Informational — the embedded spec
// copy (REQ-105) is authoritative.
// REQ-339e — session-boundary proactive NPC beats (default off).
if (npcProactiveBoundaryOn() && !npcAutonomyOn()) {
  process.stderr.write("[holonovel] TTRPG_NPC_PROACTIVE_BOUNDARY=on has no effect unless TTRPG_NPC_AUTONOMY=on (REQ-339e)\n");
}
// REQ-075g — talkativeness defaults to the neutral midpoint when unset.
// REQ-233a — World in Motion reactivity master switch (default active). A
// narrative directive carrying reactivity keywords overrides it for the
// session (P46: "the world reacts" enables, "freeze the world" disables).
export let worldReactivityOverride: boolean | null = null;

// REQ-431 — generation tables carry no role marker. Roles come from an explicit
// options.roles override, else from documented name/title tokens. Unmatched
// tables are ignored rather than repurposed, so generation never fabricates a
// mechanic the ruleset did not define (REQ-431b).

// REQ-431d — object draws resolve to a kind from the rolled text or table
// title, so containment follows the kind contracts (REQ-200). Unmatched draws
// stay plain things.


// REQ-431d — a generated secret carries its discovery path and the room it
// links to (REQ-363).


// REQ-431d — validate the batch before offering it: connectivity, reciprocal
// exits, containment references, secret reachability/discovery, and witness
// perceivability. A failure refuses the batch rather than offering a broken
// world for apply.






// Rolls the table's dice expression and returns the matched row. A roll outside
// every defined range yields null so the caller can fall back to the table's
// title, never to an invented result.

// REQ-433 — event notification surface: a session-scoped subscription set. The
// server emits read-only echoes of already-recorded audit events as
// server-to-client notifications; subscriptions are dropped on connection
// close and never persist across restart. REQ-030 is unchanged — this is a
// single-connection push channel, not multi-connection badge synchronization.
// REQ-433 — per-consumer event subscriptions. The MCP notification channel and
// each in-process façade hold their own topic set, so subscribing or closing
// one consumer never clears another's subscriptions.
export const eventHub = new EventHub();
let transportConnected = false;
let engineSequence = 0;
eventHub.add("mcp", [], (topic, payload) => {
  if (!transportConnected) return;
  try {
    void (server.server as any).notification({ method: "notifications/holonovel/event", params: { topic, ...payload } });
  } catch { /* notification delivery is best-effort — never affects tool results */ }
});

// REQ-075f — NPC mind content is GM-only: every Player-badge surface strips the
// `mind` object before serialization. GM surfaces include it verbatim.



// P48 — shift one step toward a target disposition. An NPC already at or
// beyond the target is not softened.

// The pacing counter increments on every read of a scene-affecting surface;
// the transition hook (REQ-125, REQ-336) resets it. Counted in badge_briefing.

// REQ-336 — the pacing counter counts tool calls, not briefing renders. It is
// session-scoped in memory: incrementing a persisted Novel field on every
// read-only call would change the live state hash (REQ-601) and make
// `manage_diagnostics (action: verify)` report divergence (REQ-605).
export const pacingSessions = new Map<string, PacingSession>();

// REQ-236b — scene-scoped relationship-change markers. The list lives for the
// current scene and is cleared on the next scene transition, matching the
// pacing session. It is deliberately in memory: a persisted Novel field would
// need a §7.7 class contract for a transient briefing line.
export const relationshipMarkers = new Map<string, RelationshipMarker[]>();

// REQ-236a — an ally↔rival flip prompts the GM to consider a lore entry. Like
// the marker list, the prompt lives for the current scene and is deliberately
// in memory (a persisted Novel field would need a §7.7 class contract).
export const relationshipLorePrompts = new Map<string, RelationshipMarker[]>();


// Called by the tool-registry wrapper after every completed tool call.

// Drop the in-memory pacing session when a Novel leaves its slug: end,
// archive, or artifact removal. Prevents a stale counter from being inherited
// by a later Novel that reuses the slug.

// Rename keeps the same Novel, so its pacing session moves with it; only the
// stale map key is dropped.

// REQ-336 — pacing signal fires when the tool-call counter exceeds the window.
// Called by badge_briefing (a read surface); the counter increments in the
// tool-registry wrapper.

// REQ-351 — the whole transition a firing pacing window performs: the faction
// clocks to advance and the goal suggestions to add. Built before anything is
// mutated so the caller can commit, audit, and save it before rendering.

// REQ-351 — build the once-per-window autonomy plan. Returns null when the
// pacing signal is quiet or the window already fired; mutates nothing.
// REQ-348 — faction-NPC coordination suppresses a suggestion whose goal
// overlaps the faction's advanced goal; the suppression is recorded in the plan
// so the commit can audit it before the save.

// REQ-351 — commit a built plan, audit it, then persist. The caller saves before
// the briefing renders so the response reports clocks and suggestions that are
// already stored, and a restart sees the fired marker and stays quiet.

// DISPOSITION / goal-overlap helpers shared by REQ-348 / REQ-338 / REQ-339.

// REQ-339 — generate/fetch a goal-pursuit suggestion for a goal-carrying NPC.

// REQ-339e — a session-boundary beat fires once per session. Prior surfacing
// is derived from the audit log rather than a new persisted marker.

// REQ-355 through REQ-365 — navigational coupling advisories surfaced in
// narrative_threads. Each is advisory: the server suggests; the GM decides.

// REQ-083d/083e — `visibility` gates lore read access; `badge_scope` remains
// the briefing presentation priority. The GM and Editor badges see every
// entry; Player and Observer see shared and player-discovered entries
// (REQ-366 keeps Observer out of GM-only surfaces).

// REQ-083f — gm_only/player_discovered entries fire only when a knowing entity
// attends the scene; shared entries fire on keyword match regardless.

// REQ-083a/REQ-083g/REQ-083h/REQ-155a/REQ-328a — activation for the briefing
// lore section, in order: enabled, constant, keyword, sticky, world target,
// then the state condition (a positive signal; OR, not a keyword gate).

// REQ-083a/REQ-328b — rendered budget accounting, read by spec_health.
export let recordedLoreBudget: { max_tokens: number | null; used_tokens: number; omitted_entries: number } | null = null;


// REQ-083a/REQ-083f/REQ-083g/REQ-083h/REQ-186a/REQ-328b — the single pure
// selector behind both the rendered lore section and its `has_content`
// predicate: visibility, presence, activation, then the token budget.

// REQ-083a/REQ-083f/REQ-155a/REQ-328b — triggered lore section. Entries render
// in priority order (key breaks ties), world-targeted rows carry `[world]
// <target>`, and TTRPG_MAX_LORE_TOKENS caps the rendered set.

// REQ-197c — the set of lore entries active for the current badge; `rich`
// detail reports newly active keys by diffing this set around a command.

// REQ-286 — knowledge_state section: revealed secrets, participant relationships,
// presence-scoped lore, background knowledge, discovered consequences. Badge-filtered.

// REQ-242b — notes reach badge_briefing under the `notes` token: the Game
// Master (and the Editor) see every scope; the Player and Observer see only
// `player` and `shared` entries. Empty notes render no section.

// REQ-236b — the transition set: ally ↔ rival, ally ↔ suspicious,
// rival ↔ suspicious, and any change involving neutral. A new row's previous
// type reads as neutral.



// P48 — each involved NPC shifts one step toward the new type on a rival or
// hostile flip. Characters and factions are skipped; a more-hostile NPC is not
// softened.

// REQ-598 — narrator clearance follows the AI's narrative role (REQ-304), not
// the human's badge. Under the counterpart setting the two diverge: the human
// may wear the Game Master badge while the AI inhabits a Player character, and
// the reverse. Clearance keyed to the badge would leak GM-only facts into the
// Player-role narrator's context.


// REQ-599 — visibility mode. An unknown value falls back to advisory once.
export let visibilityModeWarned = false;


// REQ-598 — derive narration facts from the existing knowledge-state composer
// (REQ-286) and NPC mind stripper (REQ-075f). Only the role gate is new; no
// parallel knowledge system is introduced.

// REQ-598 — narrator-facing contract. The tool surface hands the host raw
// state (counters, exits, inventory); this contract keeps that state out of
// the prose and out of unvisited-place spoilers.
export const NARRATION_CONTRACT_SHORT =
  "Prose only: never state counters, dials, resource numbers, dispositions, inventory or exit lists, or tool output in the narration; name no floor, room, or destination the character has not entered or been told about, and no authorial theme; keep any permitted numeric status on a separate line after the prose.";
export const NARRATION_CONTRACT =
  `${NARRATION_CONTRACT_SHORT} Tool output lines beginning "You can see:" and "Exits:" are UI state, not narration.`;

// REQ-598 — the narrator prompt. `badge_briefing` stays the human-badge
// briefing (REQ-220/286); this surface is role-scoped.
// REQ-598a — scene-type anchoring (§7.3a). The narrator receives a tone
// directive per active scene type; because the tags are Novel state re-read on
// every render, the directive persists for the scene's duration without a
// second stored surface. Scene types outside this table (ruleset-extracted
// tags) contribute no directive of their own.
export const SCENE_TONE: Record<string, string> = {
  combat: "danger and momentum — short sentences, physical stakes, no comic relief",
  social: "interpersonal tension — subtext, posture, and what characters avoid saying",
  exploration: "discovery — unfamiliar detail, distance, and the cost of moving",
  neutral: "observational — steady pacing, no dramatic emphasis",
};



// REQ-599 — verbatim visibility scan. Only exact key or content disclosure is
// matched; paraphrase and implication are out of scope. Common-noun keys are
// suppressed so a generic key such as "trap" does not redact ordinary prose.






// ── Helpers ────────────────────────────────────────────────────────
// Badge gating and snapshot helpers provided by core/server.ts

initServer(state);

// ── Performance / token-efficiency contracts (REQ-408, REQ-409, REQ-410, REQ-411) ──

// REQ-408 — tool parameter ceiling, recorded at build time. The reference host
// computes the ceiling from its own registrations rather than hardcoding a
// blind cap: the ceiling is the maximum parameter count any single tool exposes.
// REQ-408 (amended, REQ-413): for an action-discriminator tool, the ceiling is
// evaluated per action — against the tool's *required* parameters (the action
// discriminator plus any required fields of a single operation), not the union
// of every optional field the tool may accept across actions.

// REQ-411 — stable-metadata caching. Rendered listings (tool schemas, prompt
// scaffolding) are derived from live registrations and re-render only when the
// registration set changes (registration fingerprint). Cache entries hold the
// rendered bytes plus the fingerprint they were rendered from.
export const packagePrompts = new Map<string, PackagePromptEntry>();
export const packagePromptErrors: Array<{ slug: string; reason: string }> = [];

export let metadataCache: MetadataCache | null = null;
export let cacheHits = 0;
export let cacheMisses = 0;

// REQ-392 — tool-description budget: descriptions fit a recorded budget;
  // spec_health reports `tools_list_bytes` (aggregate default tools/list size).

// REQ-414 — schema-surface economy: count advertised inputs using nested
// structural form (union/array/object) vs. compact scalar form. REQ-413 —
// action-discriminator surface: tools that carry an `action`/`mode`/`kind`
// discriminator parameter are reported with their per-action contracts.

// REQ-025/REQ-450 — deterministic host-tool quality signals (report-only):
// three-clause structure, non-tautological opening, sibling disambiguation, and
// title length. Mirrors scripts/tool-definitions-lint.ts so definition drift is
// visible at runtime as well as at build time.

// REQ-552/REQ-553/REQ-554/REQ-555 — deterministic TDQS conformance report over
// the live registered surface. The graded TDQS is external; this reports the
// build-contract proxies: hard gates, dimension proxies, coherence, shadowing.


// REQ-391a/REQ-391c — the default listing is scoped to infrastructure plus the
// active Novel's ruleset. Package tools are slug-namespaced (REQ-430). With no
// Novel active, no package tools appear, so the default size does not grow with
// the installed-package count.
export let surfaceMeasurementCache: { fingerprint: string; activeGroup: string; activeSlug: string; result: MeasuredSurface } | null = null;
export let liveToolCache: any[] | null = null;

// REQ-606, REQ-607 — the serialized active catalog is the stable naming surface
// the ledger hashes. It uses the same projection as measuredSurface so the
// prefix and the reported catalog size cannot describe different payloads.

// REQ-606 — side-effect-free section text. `badge_briefing` is deliberately not
// rendered here: it advances the pacing counter (REQ-336/351), and a read-only
// ledger must not mutate Novel state.

// REQ-606, REQ-607, REQ-610 — the ledger shared by `context_report` and
// `spec_health`; an optional budget adds the allocator's packing decision.

// REQ-554 — the coherence proxies bind the host tool surface. Ruleset-derived
// tools are namespaced per package and governed by REQ-430 (reported under
// ruleset_tool_quality), so they are excluded here rather than blended into the
// host's verb_noun and tool-count proxies.

export let tdqsHealthCache: { fingerprint: string; result: ReturnType<typeof computeTdqsHealth> } | null = null;



// Return cached metadata when registrations are unchanged; recompute otherwise.
// ── Tool Surface Contract (REQ-567, REQ-568, REQ-570, REQ-571, REQ-572, REQ-580) ──
export let surfaceRegistryCache: SurfaceRegistry | null | undefined;
export let surfaceOverrideCount = 0;

// REQ-583 — observed selection signals, accumulated since startup from the
// refusal and dispatch paths. Reported in spec_health beside the static surface
// report; no outbound inference is involved.
export const selectionTelemetry = {
  projection_refusals: 0,
  undeclared_cross_group_calls: 0,
  unknown_tool_calls: 0,
  discovery_to_call: 0,
};
export let discoveryPendingCall = false;

// REQ-588 — search result budget. Presentation-only: bounds the context one
// search call returns; excess results are suppressed and counted.
export let searchBudgetStats = { max_tokens: searchMaxTokens(), last_returned: 0, last_suppressed: 0 };

// REQ-574/577 — composite turn handles. A handle is minted by `take_turn` and
// consumed by `manage_story (action: record)`; it is session-scoped, bounded,
// and never persisted.
export const turnHandles = new Map<string, TurnHandle>();

// REQ-573/575 — mechanical refusal before a tool handler runs. Returns a
// refusal envelope or null. The Editor bypass lives in surfaceGuard.

// REQ-576 — only a refusal that the Editor badge actually bypasses is counted
// and audited; ordinary Editor calls do not inflate the override surface.


// REQ-548c — a dispatcher refusal keeps its exact text and gains a structured
// result: the category, plus the corrective action its text already names
// (`Next: …`, a closing `Use …` sentence, or the category default).

// REQ-573/575/576/581 — one refusal path shared by the MCP request handler and
// the in-process façade. Returns a refusal envelope or null to proceed.

// REQ-447/REQ-040a — audit durability: a call that cannot record its audit
// entry must not run. At capacity the dispatcher refuses an audit-appending
// call before the handler mutates; the compaction path is exempt because it is
// the corrective action and appends nothing before freeing space.

// REQ-447/REQ-040a — a call can still cross the cap mid-handler (a first call
// also writes the REQ-237 session-boundary marker; a confirmation workflow
// appends several entries). The pre-call capture is restored so a refusal
// never leaves a persisted mutation behind.


// REQ-409 — enumeration verbosity, session-scoped. Lean (summary) is the
// default; a per-call `detail: true` requests full entries for a single call.
export let enumerationVerbosity: "summary" | "detail" = "summary";

// REQ-197c/d — session detail level. `normal` is the default; `terse` and
// `rich` are evaluation-time overrides over the player's chosen room mode
// (`roomDescriptionMode`, set only by brief/verbose/normal), so leaving an
// override always falls back to what the player actually chose.
export let detailLevel: "terse" | "normal" | "rich" = "normal";
// REQ-064c/d/f — the player register is session presentation state: it is
// discarded on connection close and does NOT survive a restart, so it lives
// beside detailLevel rather than in Novel state.
export let playerRegister: "character" | "meta" = "character";
// REQ-197 — room description mode, session-scoped (brief/verbose/normal).
export let roomDescriptionMode: "brief" | "verbose" | "normal" = "normal";
// REQ-197b / REQ-319 / REQ-196e — session-local command-parser state, shared
// with the world-model tool module by reference (one object, not five `let`s).
const parserState: ParserState = createParserState();

// REQ-409 — normalize the per-call detail request: absent → summary (lean
// default); explicit `true` → full entries; explicit `false` → summary.
// REQ-427 — every advertised input parameter carries a JSON Schema description
// (verified by T509); REQ-024 — three-clause tool descriptions ("Use when" /
// "Do NOT use when").

// ── Ruleset packages (REQ-389, REQ-390, REQ-379) ───────────────────

export const rulesets = new RulesetManager(RULESET_DIR);
// REQ-389c — package tools registered at startup remain in the SDK registry
// after removal (the SDK has no unregister), so visibility is filtered by this
// set plus the current install set.
export const registeredPackageSlugs = new Set<string>();

// Prime the metadata cache once the install set is known, so the first
// tools/list read is warm without the fingerprint touching `rulesets` in TDZ.
cachedMetadata();

// REQ-379b/REQ-379c/REQ-381b — every listed tool reports its ruleset scope in
// the MCP extension slot (`_meta.ruleset`, a slug or null). Under
// `tools/list(scope=all)` a tool whose scope differs from the active Novel's
// is annotated `_meta.inapplicable: true` rather than filtered, so discovery
// survives (REQ-381b). No active Novel means no marks.
const scanErrors = rulesets.scan();
// REQ-420 — incompatible packages are held inactive and surfaced on stderr and
// in spec_health.ruleset_package_alerts, never silently dropped (REQ-393).
for (const e of scanErrors) {
  if (e.includes("[package-incompatible]")) console.error(`holonovel: ${e}`);
}

// REQ-652 — one plain-English startup line when anything is stale or deferred.
// No artifact content is included.
{
  const deferred = startupReconcile.filter((item) => item.outcome === "deferred").length;
  const stale = state.staleData.size + rulesets.incompatibleSlugs().length + deferred;
  if (stale > 0) {
    process.stderr.write(
      `[holonovel] ${stale} item(s) predate the current format; run \`holonovel update\` to reconcile (a writable state directory re-stamps automatically at startup).\n`,
    );
  }
}
const eagerSlugs = (process.env.TTRPG_RULESETS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
for (const slug of eagerSlugs) {
  if (rulesets.isInstalled(slug)) {
    try { rulesets.hydrate(slug); } catch { /* hydration failures surfaced at call time */ }
  }
}

// REQ-023a/REQ-389c — package prompts are host-served at runtime. The map is
// rebuilt from installed packages so install/remove and name collisions resolve
// deterministically without restarting the server.

// ── REQ-065a / REQ-187a — build-fingerprint persistence and drift ───
// Persist the build fingerprint into the state directory at first start, then
// reload it on subsequent starts and compare field-by-field (REQ-065b). Drift
// is diagnostic: it never blocks startup (REQ-065f) and is surfaced on stderr
// and in spec_health.
state.loadBuildFingerprint({
  ...state.buildFingerprint,
  specHash: SPEC_HASH,
  rulesetHash: rulesets.contentHashDigest(),
});
for (const warning of state.buildDrift) process.stderr.write(`[holonovel] ${warning}\n`);

// ── REQ-088 — TTRPG_NOVEL startup auto-load ────────────────────────
// Activate (resume-or-create) the named Novel before any tool call is
// serviced. Resolution is by *internal slug* against the hydrated registry
// (REQ-065), so a save file whose name diverges from its internal slug is
// still auto-loadable. On a corrupt or otherwise failed activation, report to
// stderr and spec_health (via corruptData) and proceed with no Novel active —
// never silently swallow, and never overwrite an existing (possibly corrupt)
// save.
const startupNovel = process.env.TTRPG_NOVEL;
if (startupNovel) {
  // REQ-659 / §7.1a — the startup name is a derivation site.
  const slug = fitSlug(deriveSlug(startupNovel), DATA_DIR);
  try {
    if (state.novels.has(slug)) {
      const novel = state.activateHydratedNovel(slug);
      if (novel.ruleset) {
        if (!rulesets.isInstalled(novel.ruleset)) {
          throw new Error(`Novel '${slug}' is bound to ruleset '${novel.ruleset}', which is not installed.`);
        }
        rulesets.hydrate(novel.ruleset);
      }
    } else if (fs.existsSync(path.join(DATA_DIR, "novels", `${slug}.json`))) {
      // A save file exists but did not hydrate under this slug — corrupt, or
      // its internal slug diverges from the filename. Refuse to activate or
      // overwrite (REQ-088h1).
      throw new Error(`save file '${slug}.json' exists but did not hydrate under slug '${slug}' (corrupt or mismatched internal slug).`);
    } else {
      state.createNovel(startupNovel);
    }
  } catch (e) {
    state.markCorrupt(slug, `TTRPG_NOVEL activation failed: ${(e as Error).message}`);
  }
}

// ── Ruleset surface (REQ-210c/REQ-210d, REQ-379, REQ-389, REQ-430, REQ-445, REQ-558) ──

// REQ-389/REQ-389c — the generic ruleset tool handlers and the per-package
// tool/resource registration live in `tools/ruleset-surface.ts`. `index.ts`
// keeps the manager and the shared slug registry; the surface owns the package
// resource maps and the load-error list it exposes to spec_health.
export const rulesetSurface = createRulesetSurface(server, {
  rulesets, registeredPackageSlugs,
  ok, err, raw, normId, closestMatch, sourceAnchor, sourceBlock,
  discoverCrossRefs, countReport, seedWarningSuffix, withSeedWarning,
  declaredCreateWorkflow,
});
rulesetSurface.registerInstalledPackages();

// REQ-310 — campaign memory: engine-recorded facts derived from state-changing
// tool calls, per-NPC/thread/location, prioritized by scene relevance in
// badge_briefing; per-category counts in spec_health.

// REQ-233a1 — a connected change traces one hop through the relationship
// graph. Targets are the relationship endpoints other than the change's own
// seeds; unknown ids pass through as tokens (the relationship store accepts
// ids and display names alike).

// REQ-233a2 — enqueue a pending world change. Suppressed entirely while world
// reactivity is off (REQ-233a3); a non-terminal duplicate is not re-enqueued.

// REQ-233a1/a2 — the transition-time reactivity cycle. Relationship markers
// accumulated during the closing scene become GM-facing pending changes. Defer
// re-surfacing is handled by rendering deferred entries; the cap is derived in
// spec_health, so no second persisted counter exists.

// REQ-084a1/a2 — proactive Available Actions: mechanically legal actions for
// the active entity from scene type, capabilities, and active countdowns,
// capped at TTRPG_MAX_AVAILABLE_ACTIONS (default 8) and badge-filtered.


// REQ-626/REQ-634/REQ-644–REQ-648 — subjective-memory briefing section.
// Selection is deterministic (REQ-644), bounded by the record cap or the token
// budget (REQ-645), and reports both an evicted source and the omitted count.
// REQ-648 probes this render at declared budgets.
// The Game Master sees every present entity's records, non-`open` ones tagged
// with their disclosure level; the Player sees only the active entity's visible
// records, with `guarded` rendered as gist. The Observer badge never sees it.

// REQ-656 — a closed window whose successor disagrees overrides the base
// verdict with displaced; an agreeing successor leaves the verdict untouched.


// REQ-255b — boundary signal propagation: when free-text input contains a
// substring matching an active boundary value, return [WARNING] identifying the
// match without suppressing the operation (advisory collision check).

// REQ-255b — append one advisory warning per matched boundary to an already
// successful tool result. The operation is never suppressed.


// REQ-455 — append an observation to the Novel event log, capped by config.
// REQ-456 — the entry preserves source, ordinal, and time independently of any
// semantic interpretation. Callers persist the Novel after recording.

// REQ-594 — append a perception with its witness provenance, honoring the cap.

// REQ-595 — derive witnesses for an appended event: entities sharing the
// event's lit room see it, entities one open exit away hear it. The acting
// entity is the source and is not given a record for its own event.

// REQ-620 — adventure discovery scans the data-directory install target first,
// then the configured/build directory, so an installed module is visible to
// every adventure surface. A slug present in both resolves to the installed
// copy (first directory wins).



// REQ-292 — count adventure modules on disk (empty → 0).

// REQ-079g — optional comma-separated adventure Markdown files pre-loaded at
// startup, in addition to the directory scan.

// REQ-170/171b/172 — the build-time index lives beside the modules it describes.
// Resolution is per directory so an installed index cannot shadow a configured
// one (and vice versa).



export let adventureIndexCache: Record<string, AdventureIndexEntry> | null = null;
export let adventureDriftCache: Array<{ flag: string; slug: string; stored_hash: string; current_hash: string; detected_at: string }> = [];



// REQ-172 — compare each indexed module's build hash against the file on disk.


// REQ-079c/d — pre-populate Novel state from the structural extraction. Skips
// duplicate names with a note; creates skeletal NPCs (name + prose only).

// REQ-132e — generated world-model objects are Novel-scoped and removed when
// the generated adventure is replaced.

// REQ-229a-d — one synthesis renderer for every load branch. An empty term
// never matches (the previous implementation counted every item because
// `includes("")` is always true).




// REQ-120 — NPC rendering: an NPC identifier produces a stat block via the same
// mechanism as entity character sheets; an ID resolving to neither returns
// [NOT_FOUND]. Player badge sees only fields visible in badge_briefing.

// REQ-548a — structured tool-result payload: every response carries a
// machine-readable result alongside its text envelope. REQ-312e — narration
// grounding set: with validation enabled, the result names the entities,
// values, and conditions it establishes. REQ-548d — enumerable decisions carry
// a machine-readable option set.
// REQ-661 — resolve the store for one tool action from the audit descriptor.
// Play-scoped actions with no Novel return null, and the handler keeps its own
// refusal; nothing is silently redirected.

// REQ-042b / REQ-191 / REQ-548d — every [NEED_INPUT] decision carries a
// machine-readable option set as kebab `value` + human `label` pairs, capped at
// 25 entries, with an empty-string (free-text) option and `cancel` always last.

// REQ-548a — an OK envelope that also carries a typed payload. `structured`
// merges the fields and appends `grounding`, so the recap cannot drop it.

// REQ-002 — error taxonomy: every failure surfaces [ERROR] [CODE] + corrective
// action; REQ-001 — response contract (OK/raw/err) and REQ-032 server-side
// gating via requireGM/requirePlayer.


// REQ-548c — the valid-value enumeration the text already carries, as a
// structured array. One source, so the two cannot disagree; badge filtering of
// that source is the caller's responsibility (REQ-002c).

// REQ-001/REQ-548c — every error envelope that reaches a caller whose former
// SDK path threw now flows through `err()`, which carries `isError: true`
// (REQ-001b1) alongside the structured result.

// REQ-129a/c — cardinality refusal naming the affected group and the current
// and maximum counts; a configured maximum of zero disables the group.

// REQ-322c — a mission clock reads as a progress fraction and is "filled" at
// total; a decrement clock keeps its remaining count until then.

// REQ-079a — `@npc`/`@lore` materialization. The world layer parses the
// directives because it owns room/thing resolution; this adapter layer owns
// the Novel writes. A duplicate skips with a note (REQ-079d) and a group at
// its maximum skips with a warning (REQ-129b1) — an annotation never blocks a
// load, and the enclosing handler owns persistence and audit.



// REQ-054 — input safety: all tool inputs are validated server-side (Zod);
// adversarial free-text is stored and echoed verbatim as inert data with no
// behavior change. The server trusts nothing client-supplied.
export let narrationRejectionCount = 0;
// REQ-312 — pre-narration validation gate: TTRPG_NARRATION_VALIDATION (on|off)
// controls mechanical-claim validation of AI narration; rejected proposals
// increment narration_rejection_count and surface a [REJECTED] corrective.
// REQ-388 / REQ-412a — guidance profile: `full` (default) or `lean`. `lean`
// tightens briefing scaffolding for constrained narrators.




// REQ-050a — seed conflict. A caller-supplied per-call seed while TTRPG_SEED is
// set appends one advisory line; the tool's own status is unchanged (the draw
// completed, and the per-call seed won).

// REQ-050a — a JSON-bodied result stays parseable: the conflict line rides as a
// second content block plus a `warnings` field, never inside the JSON text.

// ── §5.1 Output and Error Contracts ────────────────────────────────
//
// REQ-004 — truncation: tool output longer than a configurable limit is
// truncated with `… [truncated — full content: output://<tool>/<counter>]`.
// The full payload is stored in `outputStore` (session-local, badge-filtered
// on read via REQ-179/REQ-179c); the store evicts the oldest entry past the
// session limit, after which the pointer resolves to `[ERROR] [NOT_FOUND]`.
// REQ-180b — the limit is measured in UTF-8 bytes of the joined text content.
export let outputCounter = 0;
// REQ-179c — a payload records the badge that produced it; only that badge (or
// the Editor badge) may read it, through any reader.
// REQ-004 — the single channel every tool result passes through (host and
// package tools alike). A result over the byte limit becomes a pointer in its
// text content and in its structured `text` mirror; other structured fields
// survive.

// REQ-194 — anchor derivation (implemented in core/anchors.ts; used by the
// §5.3 lookup tools and source-anchor citation below). When an index entry
// lacks an explicit anchor, the heading path is derived deterministically.

// Normalize an index id or a lookup key for joining: index ids are hyphenated
// (`stat-checks`, `gain-stress`) while model/lookup keys are underscored
// (`stat_check`, `stress`).

// REQ-113 — result count reporting: a collection-returning tool reports both
// the returned count and the total match count.

// REQ-112 — cross-reference discovery: when a canonical entry's text names
// another indexed section by its anchor or heading, return a non-recursive
// pointer (anchor + one-line description). No cross-references → no pointers.

// "Did you mean?" hint: closest valid value by Levenshtein distance (≤3 edits).

// REQ-070 / REQ-184 — Appendix J anti-slop synopsis (badge-filtered).

// REQ-118 — prompt length budget. When a constructed prompt exceeds its budget,
// low-priority sections are replaced with `[truncated]` markers plus a pointer
// to the matching guidance resource. Section headers survive; required contract
// elements (badge boundary REQ-064, intro pointer REQ-063) are never truncated.
// REQ-135 — badge briefing size budget: same truncation discipline, never
// touching badge foundations and the intro pointer; REQ-180 — byte-UTF-8
// thresholds (characters ≈ bytes for UTF-8 Markdown here).
// REQ-135 — the briefing budget is the spec-declared
// `TTRPG_MAX_BRIEFING_TOKENS` (04-runtime.md config table); the historical
// `TTRPG_PROMPT_BUDGET` remains a fallback so existing callers keep working.
// REQ-135 — sections that always render in full. REQ-400 (State-Persistence
// Directive), REQ-401 (state_ledger token), and REQ-407 (Persistence tools)
// each name the never-truncated tier explicitly. The intro pointer (REQ-063)
// and the consistency footer are appended after the budget pass, so they need
// no member here.
// REQ-118 — every prompts/get result stays within the per-prompt budget.
// Sections are truncated lowest-priority first, preserving headers and the
// never-truncated contract elements. Prefer the deepest heading level present
// (badge_briefing's ### sections) so existing truncation is unchanged; fall
// back to ## sections, then to a structure-less prefix for prompts with no
// headings.



// ── Help Categories ─────────────────────────────────────────────────




// REQ-413/REQ-429 — a merged action-discriminator dispatches a prefixed action
// (e.g. perception_record) to the absorbed handler, stripping the scope prefix
// from the action and from every parameter so absorbed schemas stay collision-free.







// ── Output Format Catalog (REQ-425) ────────────────────────────────
//
// REQ-425a — every user-requestable artifact surface accepts an optional
// `format` selector drawn from this catalog; the default is `markdown`.
// REQ-425b — an unsupported format returns `[INVALID_INPUT]` enumerating the
// surface's supported set, derived at call time (REQ-059). REQ-425c — the
// same artifact in the same format renders byte-identically across surfaces
// (tools and resources share the same render functions). REQ-425d — ruleset
// packages may declare additional formats via the registry below.


// Ruleset-declared formats (REQ-425d). Packages register additional format
// identifiers here at load time; they are surfaced in spec_health and in the
// `[INVALID_INPUT]` enumeration of every surface.
export const declaredFormats = new Set<string>([]);


// REQ-425b — validate a requested format against a surface's supported set;
// returns the normalized format or an `[INVALID_INPUT]` result.

// REQ-425c / REQ-426a — a presentational HTML render of a Markdown artifact.
// Self-contained (no external origins) per REQ-426d. Minimal Markdown→HTML:
// headings, bold, italics, and line breaks; everything else is escaped.

// REQ-426d — UI resource CSP metadata: no external network origins.

// REQ-426c — a negotiating client declares `io.modelcontextprotocol/ui` in its
// capabilities.extensions. Non-negotiating clients fall back to text surfaces.

// REQ-425c — the structured (`json`) render of a stat block, shared by the
// character_sheet tool and the entity/npc resources so both agree byte-for-byte.

// REQ-234a/REQ-234b — secrets and discovered lore this entity knows. Shared by
// the Markdown sheet (fmtEntitySheet) and the JSON sheet (entitySheetJson).

// REQ-425c — a Markdown render of a codex entry, shared by the codex://
// resource and its `ui://` HTML view.

// REQ-426a/c — build a `ui://` resource result. A negotiating client receives
// `text/html;profile=mcp-app` with restrictive CSP metadata (REQ-426d); a
// non-negotiating client receives a plain-text fallback (REQ-426c).

// REQ-426b — attach `ui://` linkage metadata to a tool result when a client has
// negotiated the MCP Apps extension; non-negotiating clients get the bare result.

// REQ-425a — read the `format` query parameter from a resource URI (default
// markdown) and extract the resource id/key, excluding the query string.

// ── Tools ──────────────────────────────────────────────────────────

// --- Badge & Workflow ---


// REQ-055b — the resume notice names the active badge in display form
// ("Player badge active."). badgeLabel is a raw token renderer used in other
// prose and is not reworded.

// REQ-066 — set_badge switches the active badge (player/game_master/observer/none).
// REQ-031 — badge activation: set_badge activates the badge and its gating
// context; REQ-305 — observer mode: read-only spectator, AI plays both roles.
registerDiagnosticsTool(server.registerTool, "set_badge");

// REQ-042a — canonicalization: leading/trailing whitespace stripped, internal
// whitespace collapsed to single spaces, so a decision that differs from the
// emitted text only in whitespace still matches.

// REQ-042a/b — build a pending workflow from one shape so every raise site
// records the exact emitted prompt and its valid option set. The emitted text
// and the stored question are the same value, so the guard can accept either.

registerDiagnosticsTool(server.registerTool, "respond_decision");

// REQ-042a helper: whole-token keyword match on canonicalized decision text.

registerDiagnosticsTool(server.registerTool, "manage_history");

// REQ-067 — Help and tool discovery: badge-filtered categorized task map with
// query search and Novel-scoped category reassignment (T62/T118).


// --- Characters (ruleset-free, REQ-219; ruleset-driven REQ-104/151/152/181) ---

// Parse a class-levels spec like "Noble 5 / Jedi 2 / Crime Lord 2" or an
// array of { className, levels } objects.


// Resolve the active Novel's character-creation rules, or null if the Novel is
// ruleset-free or the bound package carries no character-creation data
// (REQ-219, REQ-399c).


// REQ-399b — a failing declared formula is a named creation error, not an
// uncaught tool failure. The message names the statistic and the package.


// REQ-156 — one description property with one reader and one writer.
// `npc.description` and `npc.personality.description` are the same property; the
// reader prefers the personality copy (written by the newest path) and the
// writer keeps both synchronized so Novels saved before this build stay coherent.


// REQ-075c/d — NPC depth metadata maintenance. One appearance per NPC per
// scene: the scene description is the dedup key, so a scene-set that places the
// NPC and a later briefing render of the same scene count once.

// REQ-075c/d — the depth signal for one NPC. Under 3 appearances the NPC shows
// name and description only; 3+ carries [recurring] with the count, 10+
// [campaign], and 5+ sessions unseen [distant]. With no session data the
// [distant] marker is suppressed rather than guessed (REQ-173b's rule).

// REQ-176/REQ-307 — entity removal is one path: it snapshots, deletes, clears
// the active field when it named the removed entity, drops the entity from the
// presence list, and records the audit entry. Removing the LAST entity clears
// the presence field to null rather than an empty array, because REQ-307a makes
// an absent list mean "all present" while `[]` means "none present" — an empty
// array would leave a later import invisible.

// REQ-074b/REQ-178a — roster listing fields derive from the ruleset-defined
// stats bag; RosterEntity extends NovelEntity and stores no race/class/level of
// its own, so each field is omitted when the ruleset defines none.


// REQ-074b — party HP is a derived read: NovelEntity stores no hp field, so the
// value comes from the ruleset-derived stats bag and is omitted entirely when
// the ruleset defines none.

// Tool context — one literal for every tool module, so a module that needs a
// host helper receives it by value instead of importing the entry point.
const toolCtx: ToolContext = {
  state, configInt, wantsDetail, memoryScoreInputs, windowAwareVerdict,
  audit, ok, err, raw, mergeScopedArgs,
  sanitizeGenerationName, worldSnapshot, rulesets, pickParams, worldGenMaxRooms,
  WORLD_GEN_ROLES, generationObjectKind, validateGeneratedWorld, worldGenRoleOf,
  sanitizeGenerationText, rollGenerationTable, materializeAnnotations, needInput,
  seedWarningSuffix,
  knowledgeTools: () => knowledgeTools,
  STATBLOCK_FORMATS, buildCharacterStats, capGuard, contextFor, creationError,
  getCharacterRules, getCharacterRulesForSlug, maxVoiceCorrections, parseAbilityScores, fmtEntitySheet, entitySheetJson, rosterListingFields, escapeRegExpLiteral,
  parseClassLevels, raiseWorkflow, removeEntity, resolveEntity, resolveEntityOrNpc,
  resolveFormat, setNpcDescription, toHtml, warn, withUiLinkage,
  advanceSceneTransitionCountdowns, appendBoundaryWarning, currentBeat,
  deriveSceneDescription, emitEvent, factionAutonomousAdvance, firstSentence,
  npcTalkativeness, presentIdsForLedger, recordBeatTransition, recordEvent,
  recordNpcAppearance, recordStoryMoment, relationshipLorePrompts, relationshipMarkers,
  resetPacing, resolvePendingDiscoveries, resolvedSceneTypes, runWorldReactivityCycle,
  codexEntryId, npcIdentitySummary, putCodexEntry, recordCampaignMemory,
  recordNpcInteraction, sanitizeNpcForBadge, toolRegistry,
  getDetailLevel: () => detailLevel,
  setDetailLevel: (level) => { detailLevel = level; },
  getPlayerRegister: () => playerRegister,
  setPlayerRegister: (register) => { playerRegister = register; },
  getWorldReactivityOverride: () => worldReactivityOverride,
  setWorldReactivityOverride: (value) => { worldReactivityOverride = value; },
  DATA_DIR, INTERCHANGE_FORMATS, adventureAugmentation, adventureFiles, adventureIndexSnapshot,
  adventureStructureFor, assessGenerationGuard, findAdventureFile, prepopulateAdventure,
  removeRoomsByName, skippedAdventureSlugs, slugifyPremise, badgeDisplayLabel,
  composeBadgeBriefing, computeBundleIntegrity, embeddedAdventureContent, forgetPacingSession,
  materializeEmbeddedAdventure, populatedPropertyGroups, redactNovelForPlayer, renamePacingSession,
  shareLicenseRefusal, stateDriftBlockMessage, stateDriftWarning, artifactDependencyError,
  artifactRegistry, bundleHashes, inboxSourcePath, isGmView, reloadPackagePrompts,
  rulesetSurface,
  get worldModelTools() { return worldModelTools; },
  server,
  appendPerceptionRecord, badgeCanSeeWisdom, effectiveWisdomItems, enqueueWorldChange,
  loreVisible, resolveSecretHolder, turnHandles, codexImportPrecheck, materializeCodexEntry,
};

// Character (REQ-069, REQ-104, REQ-120, REQ-124, REQ-126, REQ-127, REQ-129, REQ-151, REQ-152, REQ-165, REQ-166, REQ-176, REQ-177, REQ-178, REQ-181, REQ-219, REQ-399) —
// consolidated create/stage/import/sheet/set_active/personality/voice/signal/
// remove/roster_remove/roster_list surface.
registerManageCharacterTool(server.registerTool, toolCtx);

// ── Autonomy (REQ-306) ────────────────────────────────────────────

// REQ-311 — NPC memory model: automatically update an NPC's memory and
// disposition when a player entity interacts with it (combat, social, or
// mechanical outcome) — no GM tool call required. The GM may override via
// update_npc. Memory persists with the Novel.

// REQ-311d — surface NPC memory in badge_briefing when the NPC is present in
// the current scene: one-sentence emotional state, last 3 interactions, goals.
// REQ-649 — compiled identity summary for an NPC, Game Master only. Returns
// null when the NPC has no current facets (or only secret/out-of-window ones),
// so both the tool read and the briefing omit the key entirely.



const worldModelPorts: WorldModelPorts = {
  resolveIntentWorld, presentIdsForLedger, fireCountdown, resolvePendingDiscoveries,
  advanceSceneTransitionCountdowns, effectiveWisdomItems, badgeCanSeeWisdom,
  currentBeat, activeLoreKeys, effectiveRoomDescriptionMode, runWorldReactivityCycle,
  relationshipMarkers,
  playerReadonlyVerbs: PLAYER_READONLY_VERBS,
  parserState,
  detailLevel: () => detailLevel,
  playerRegister: () => playerRegister,
  roomDescriptionMode: () => roomDescriptionMode,
  setRoomDescriptionMode: (mode) => { roomDescriptionMode = mode; },
};
export const worldModelTools = registerWorldModelTools(server.registerTool, toolCtx, worldModelPorts);

export const worldCrudTools = registerWorldCrudTools(server.registerTool, toolCtx);
// --- resolve_intent (REQ-323, §5.12) ---
// Resolves a spatial intent against the world model without mutating state.
// Three phases: constraint check → override check → scene composition.
// Callable by the AI narrator, Game Master, and Observer badges; Player [FORBIDDEN].

// REQ-325a/c — the constraint-override catalog as one visibility rule, shared
// by the `constraints://active` resource and the resolve hint scan: the Player
// badge sees only the active entity's attributed entries plus `match_all`;
// every other badge sees all. (REQ-325c's GM clause requires the wider view.)

// REQ-325b/c — hints name the mechanic that can bypass the blocked constraint.
// A catalog entry's `type` is the constraint class ("door" covers both the
// locked and closed-door blocks); `name` is the mechanic to cite, never a key
// into the door. Breadth follows REQ-325c (GM errors enumerate all known
// overrides). Hints are sourced at call time and are never hardcoded.



// --- Combat (GM, auto-advance in ruleset-free mode) ---

// Combat (REQ-203, REQ-204, REQ-311) — consolidated init/advance/end/participant/status surface.
registerCombatStatesTool(server.registerTool, "manage_combat");

// REQ-413 / REQ-581 — split the manage_world surface. The original name remains
// callable for one minor version; this tool exposes the named subset.
registerDiagnosticsTool(server.registerTool, "manage_causality");

// --- Narrative (GM) ---

// REQ-326 — derive a prose scene description from world-model state when
// `location` resolves to a room and no explicit description is supplied.
// Present entities and exits stay structured state (surfaced by `look` and
// the briefing); appending an item catalog to the description makes the
// narrator read the catalog aloud.

// REQ-337a — the story-beat surface lists the first sentence of the scene
// description that produced the beat. Split on a terminator followed by
// whitespace or end of text, so an ellipsis or a mid-word cut never ends the
// preview; a description with no terminator is carried whole.

// REQ-335/337 — record a beat transition into story_beats when the beat changes.

// REQ-336/351 — reset pacing state on a scene transition.

// REQ-338 — faction autonomous advancement: one tick per interval, [autonomous].

// REQ-233b1 — a faction's progress clock is optional: an authored faction
// without one (the descriptive case) is skipped by every clock path.


// REQ-233b2 — the auto-created countdown mirrors the faction clock; this is the
// only writer, so the two stores cannot drift.

// REQ-233b1 — a filled clock advances the faction to its next goal and starts a
// new clock. The notice is session-scoped (the relationship-marker precedent):
// no persisted field, so §7.7 and the clone/checkpoint enumerations are
// unchanged; a restart drops it.


// REQ-233b2 / REQ-235 / REQ-338 / REQ-351 — one writer for every clock path.

// REQ-233b2 — every faction with a clock advances one tick per scene transition.

// REQ-233b1 — the Player sees a GM-filtered faction projection on every read
// surface: identity and flavor text, never the clock, goals, resources, or the
// fill-rotated status (which names a goal).

// REQ-233b2 — create-time clock: the faction's own clock is mirrored by a
// countdown so countdown surfaces report it. A name collision leaves the GM's
// existing countdown in place; the faction clock still advances.

// REQ-233b2 — `manage_countdown (action: advance)` on a faction clock updates
// the faction itself; the mirror is a display of that clock, never its source.

// REQ-340a — compare a countdown scope to a scene location by normalizing case,
// a leading article, and punctuation ("guard-room" matches "Guard Room").

// REQ-340a — presence snapshot for the scene ledger. Callers supply parser
// movers explicitly; otherwise the configured party-presence list is recorded.

// REQ-340a — entities that appear in no scene-ledger entry at or after the
// countdown's creation index. Legacy entries without a snapshot contribute no
// presence information (they cannot prove attendance).

// REQ-340a — the absence window is countdown creation through the fire
// transition; later movement does not retroactively disqualify discovery.


// REQ-340 — when an on_scene_transition countdown fires while the active entity
// is absent from all scenes since its creation, produce a [discovered] entry.
// REQ-073a2 — a firing clock's interaction model resolves here: a racing pair
// declares its winner (or a tie when the opponent is already at its threshold)
// and removes the loser; a linked parent unlocks and ticks each child.


// REQ-340a/349b — resolve pending discoveries when the party enters the
// countdown's linked location. Only entities present at that transition learn
// the consequence; later arrivals do not.

// REQ-368 — apply a countdown world_effect (describe/property/exit) with undo
// snapshots; missing targets record a warning without blocking the fire.

// REQ-405 — auto-record a story-journal moment entry on scene transition.

// REQ-353 — countdowns with on_scene_transition decrement on transition; climax
// accelerates the decrement by TTRPG_CLIMAX_ACCELERATION.

// Scene (REQ-076, REQ-081, REQ-087, REQ-125, REQ-155, REQ-191, REQ-250, REQ-252, REQ-291, REQ-306, REQ-307, REQ-326, REQ-335, REQ-342, REQ-353, REQ-405) —
// consolidated scene-state/directive/presence/autonomy/choices/oracle surface.
// REQ-087a — the resolved scene-type catalog: the default four plus any types
// the bound ruleset model declares. Unknown values are refused with the list.


registerManageSceneTool(server.registerTool, toolCtx);

// --- NPCs (GM) ---

// NPC (REQ-119, REQ-122, REQ-123, REQ-124, REQ-156, REQ-327) — consolidated create/update/remove/list/get surface.
// REQ-075g/075h/075i — talkativeness, card import, and card export.
registerManageNpcTool(server.registerTool, toolCtx);

// REQ-413 / REQ-581 — split the manage_scene surface. The original name remains
// callable for one minor version; this tool exposes the named subset.
registerManageStagingTool(server.registerTool, toolCtx);

// --- Countdowns (GM) ---

// Countdown (REQ-329, REQ-358, REQ-368) — consolidated set/advance/remove/list surface.
registerCombatStatesTool(server.registerTool, "manage_countdown");

// --- Lore (GM) ---

// Lore (REQ-083, REQ-094, REQ-234, REQ-328) — consolidated CRUD + list/get + interchange surface.
// REQ-234c/REQ-234e — a secret holder may be an entity or a faction (REQ-233).
// §11.2 rule 6 keys its shared-secret tension branch on faction ids, and
// REQ-234c requires reveal and knowledge to accept them, so both kinds resolve
// here; entities win an id collision, which leaves entity behaviour unchanged.


// REQ-581 — the corpus_* actions were split to manage_corpus and their
// manage_lore tombstones are retired. The params live with the replacement tool.

registerManageLoreTool(server.registerTool, toolCtx);

// --- Conditions (GM) ---

// REQ-217b — condition authorization: the GM/Editor may act on any entity or
// NPC; the Player may act only on their own active entity; Observer is
// read-only. One predicate serves apply and remove so they cannot drift.

// REQ-217 — condition tools: condition names validate against the ruleset's
// indexed condition list when bound. A ruleset-free Novel falls back to the
// ruleset-agnostic base catalogue; a bound ruleset with no condition list
// accepts free-form narrative conditions rather than leaking another ruleset's
// vocabulary (F8).
// REQ-124a — the ruleset's zero-health convention. A package may declare an
// optional `incapacitation_condition` model key; otherwise the base condition
// applies. The key is advisory model data and does not change the package
// format (§6.4.2).
// Condition (REQ-217) — consolidated apply/remove/list surface.
registerCombatStatesTool(server.registerTool, "manage_condition");

// REQ-413 / REQ-581 — split the manage_lore surface. The original name remains
// callable for one minor version; this tool exposes the named subset.
registerManageCorpusTool(server.registerTool, toolCtx);

// --- Factions (GM) ---

// Faction (REQ-338, REQ-364) — consolidated create/update/remove/list surface.
registerCombatStatesTool(server.registerTool, "manage_faction");

// Relationship (REQ-236) — consolidated set/get surface.
registerCombatStatesTool(server.registerTool, "manage_relationship");

// Vow (REQ-322, REQ-358) — consolidated set/milestone/resolve/forsake/list surface.
registerCombatStatesTool(server.registerTool, "manage_vow");

// Fate (REQ-434 through REQ-437) — consolidated roll/aspect/fate_point/stress
// surface. Base capability: Fudge dice, aspects, Fate points, and stress are
// Holonovel infrastructure (ruleset: null), never contingent on a bound package.
registerDiagnosticsTool(server.registerTool, "resolve_fate");

// Ironsworn (REQ-438 through REQ-440) — momentum, the action-roll move
// framework, and progress tracks. Base capability, ruleset: null.
registerDiagnosticsTool(server.registerTool, "resolve_ironsworn");

// Forged in the Dark (REQ-441 through REQ-443) — action rolls with position
// and effect, stress/trauma with resistance, and downtime. Base capability.
registerDiagnosticsTool(server.registerTool, "resolve_forged");

// REQ-413/REQ-581 — consolidated resolution surface. The three legacy
// base-capability tools stay registered as hidden compatibility aliases; this
// entry tool is the canonical dispatcher and the resolve-group entry.
registerDiagnosticsTool(server.registerTool, "resolve_mechanic");

// Story journal (REQ-246, REQ-331, REQ-333) — consolidated record/update/remove/list/promote surface.
registerManageStoryTool(server.registerTool, toolCtx);

// --- Notes ---

// Note (REQ-242, REQ-285) — consolidated set/remove/list surface.
registerManageNoteTool(server.registerTool, toolCtx);

// --- Special tools ---

// --- Guidance (GM) ---

// Session (REQ-025, REQ-072, REQ-082, REQ-086, REQ-173, REQ-174, REQ-175, REQ-186, REQ-253, REQ-279) — consolidated recap/verbosity/
// briefing_order/compress/compact/health surface.
export const knowledgeTools = registerKnowledgeTools(server.registerTool, toolCtx);

// REQ-603 — divergence verification: compare live state to the save-time
// digest, and each checkpoint snapshot to its recorded digest.



// REQ-604 — read-only replay inspection: the retained events through a target
// ordinal, the digest recorded there, and the nearest checkpoint at or below it.


// REQ-237b1 — the audit range for a live session: from its [session-boundary]
// marker to the next marker (or the end of the log). Returns null when the id
// names no live marker, so the caller can fall through to the archive path.

// REQ-072 — typed recap payload. The text envelope remains the human render
// (REQ-072g's markdown/lonelog notation, REQ-279b's prose orientation); the
// machine-readable structure REQ-072b requires is the structured result
// (REQ-548a), built from the same live state.

// REQ-072a1 — "dead" requires the ruleset's declared death condition; a ruleset
// (or ruleset-free Novel) that declares none reports alive/incapacitated.


// REQ-072c2 / REQ-174 — the significant-roll predicates shared by the text
// renderer and the payload so the two cannot drift.

// REQ-175a/b — pair init/advance/end audit entries in log order. The round count
// is the value the end entry recorded; the published advance formula is the
// fallback for an entry that lacks it.

// REQ-072c2 — the audit arguments are not the declared field shape, so each
// roster/condition row is mapped explicitly (create_npc's `id` and remove_npc's
// `npc_id` both become entity_id; condition_expired removes by name).


// REQ-072d — the archived-session payload is the typed-empty shape: the raw
// rows are gone, so only the summary's timespans, the Novel-lifetime round
// total, and the orientation are derivable.

// REQ-413 / REQ-581 — one handler backs the canonical `manage_context` tool and
// its retired `manage_session` tombstone, so the two cannot drift.

registerDiagnosticsTool(server.registerTool, "manage_context");

// REQ-581 — retired whole-tool alias. Calls reach the guard, which refuses and
// names the replacement; the registration keeps the name resolvable so the
// refusal is a tombstone rather than an unknown-tool error.
registerDiagnosticsTool(server.registerTool, "manage_session");

// REQ-413 / REQ-581 — split the maintenance actions out of the play-facing tool.
// The original name stays callable for one minor version (REQ-581); the split
// tool exposes only the diagnostics subset and delegates to the same handler.
registerDiagnosticsTool(server.registerTool, "manage_diagnostics");

// Slug-ify a free-text premise into a stable identifier for adventure storage
// (REQ-090: title is slug-ified from the premise).

// REQ-251 — generation intent guard assessment: returns a concern string or null.
// Detects direct/implied harm, power-inversion requests, and mechanics-fabrication.

// REQ-090 — generate_adventure(premise, target?). Produces a real adventure
// scaffold: title, GM-only Overview, player-visible Hook, 2–6 locations with
// table-rolled flavor, NPC name suggestions, and encounter-table seeds — drawn
// from Synthesis adventure_advice templates / scenario_starters / table
// expansions. `target` selects novel (default when a Novel is active), codex
// (default otherwise), or both. No Novel is required for the codex target.
// Adventure (REQ-090, REQ-091, REQ-132, REQ-229, REQ-247, REQ-251, REQ-292, REQ-295) — consolidated generate/generate_encounter/load/list surface.
registerManageAdventureTool(server.registerTool, toolCtx);

// REQ-079b/e, REQ-132c — adventure prose search. HIGH when a query token
// appears in a section heading, MEDIUM when only the body matches.



// REQ-170 — adventure discovery surface: adventures:// lists indexed adventure
// slugs with titles and badge-filtered hooks.
server.registerResource("adventures", "adventures://", { title: "Adventure Catalog" }, async () => {
  const files = adventureFiles().filter((f) => !skippedAdventureSlugs().has(f.slug));
  const badge = getBadge();
  const isGM = badge === "game_master" || badge === "none";
  const entries = files.map(({ slug, file, dir }) => {
    const rawContent = fs.readFileSync(path.join(dir, file), "utf-8");
    const { body, provenance } = parseAdventureProvenance(rawContent);
    const structure = extractAdventureStructure(body, slug);
    // REQ-292b — Player-visible means a player_visible marker or a shared hook.
    if (!isGM && !structure.player_visible) return null;
    return { slug, title: structure.title, hook: structure.hooks[0] ?? "", provenance: provenance ?? null };
  }).filter((e): e is { slug: string; title: string; hook: string; provenance: AdventureProvenance | null } => e !== null);
  return { contents: [{ uri: "adventures://", text: JSON.stringify(entries, null, 2), mimeType: "application/json" }] };
});

// REQ-132a — a generated adventure has no source file; its structure comes from
// the persisted scaffold so overview, navigation, and anchors share one shape.

// REQ-248/249 — resolve the requested adventure: `generated`, or an indexed
// module by slug. Returns null when neither exists.


// REQ-248 — adventure overview resource: premise, key NPCs with roles, major
// locations with descriptions, factions, and scene count; badge-filtered.
server.registerResource("adventure-overview", new ResourceTemplate("adventure://{slug}/overview", { list: undefined }), { title: "Adventure Overview" }, async (uri) => {
  const novel = state.activeNovel;
  if (!novel || !adventureIsActive()) return { contents: [{ uri: uri.href, text: "[ERROR] [STATE_CONFLICT] No active adventure — load an adventure first.", mimeType: "text/plain" }] };
  const slug = uri.href.split("/")[2] ?? "";
  const structure = adventureStructureBySlug(slug);
  if (!structure) return { contents: [{ uri: uri.href, text: `[WARNING] No structured overview available for '${slug}'.`, mimeType: "text/plain" }] };
  const isGM = getBadge() === "game_master" || getBadge() === "none";
  const rows = (list: Array<{ name: string; detail?: string; gm_only?: boolean }>) =>
    list.filter((r) => isGM || !r.gm_only).map((r) => `- ${r.name}${r.detail ? ` — ${r.detail}` : ""}`).join("\n");
  const npcRows = rows(structure.npcs.map((n) => ({ name: n.name, detail: n.role ?? n.description, gm_only: n.gm_only })));
  const locationRows = rows(structure.locations.map((l) => ({ name: l.name, detail: l.description, gm_only: l.gm_only })));
  const factionRows = rows(structure.factions.map((f) => ({ name: f.name, detail: f.description ?? f.goals, gm_only: f.gm_only })));
  const text = [
    `## ${slug} Overview`,
    "",
    `**Premise:** ${structure.premise}`,
    "",
    "**NPCs:**",
    npcRows || "- (none)",
    "",
    "**Locations:**",
    locationRows || "- (none)",
    "",
    ...(factionRows ? ["**Factions:**", factionRows, ""] : []),
    `**Scenes:** ${structure.locations.length}`,
  ].join("\n");
  return { contents: [{ uri: uri.href, text, mimeType: "text/markdown" }] };
});

// REQ-249 — adventure navigation resource: the structural index as navigable
// Markdown with heading anchors and the current waypoint marked.
server.registerResource("adventure-navigation", new ResourceTemplate("adventure://{slug}/navigation", { list: undefined }), { title: "Adventure Navigation" }, async (uri) => {
  const novel = state.activeNovel;
  if (!novel || !adventureIsActive()) return { contents: [{ uri: uri.href, text: "[ERROR] [STATE_CONFLICT] No active adventure — load an adventure first.", mimeType: "text/plain" }] };
  const slug = uri.href.split("/")[2] ?? "";
  const structure = adventureStructureBySlug(slug);
  if (!structure) return { contents: [{ uri: uri.href, text: "[WARNING] No navigation index available.", mimeType: "text/plain" }] };
  const isGM = getBadge() === "game_master" || getBadge() === "none";
  const scenes = structure.locations.filter((l) => isGM || !l.gm_only);
  if (scenes.length === 0) return { contents: [{ uri: uri.href, text: "[WARNING] No navigation index available.", mimeType: "text/plain" }] };
  const waypoint = novel.adventure_scene_waypoint ?? "";
  const lines = scenes.map((s, i) => {
    const marker = s.name === waypoint ? "[→] " : "";
    const prev = i > 0 ? ` (prev: ${scenes[i - 1].name})` : "";
    const next = i < scenes.length - 1 ? ` (next: ${scenes[i + 1].name})` : "";
    return `- ${marker}[${s.name}](#${s.anchor})${prev}${next}`;
  });
  return { contents: [{ uri: uri.href, text: `## ${slug} Navigation\n\n${lines.join("\n")}`, mimeType: "text/markdown" }] };
});

// REQ-079e — per-anchor adventure prose. Registered after the two specific
// templates: the SDK matches templates in registration order, so `/overview`
// and `/navigation` keep their handlers.
server.registerResource("adventure-anchor", new ResourceTemplate("adventure://{slug}/{anchor}", { list: undefined }), { title: "Adventure Prose" }, async (uri) => {
  const novel = state.activeNovel;
  if (!novel || !adventureIsActive()) return { contents: [{ uri: uri.href, text: "[ERROR] [STATE_CONFLICT] No active adventure — load an adventure first.", mimeType: "text/plain" }] };
  const slug = uri.href.split("/")[2] ?? "";
  const anchor = uri.href.split("/")[3] ?? "";
  const structure = adventureStructureBySlug(slug);
  if (!structure) return { contents: [{ uri: uri.href, text: `[ERROR] [STATE_CONFLICT] No adventure '${slug}' is active.`, mimeType: "text/plain" }] };
  const section = structure.sections.find((x) => x.anchor === anchor);
  if (!section) {
    const anchors = structure.toc.map((x) => x.anchor).join(", ") || "(none)";
    return { contents: [{ uri: uri.href, text: `[WARNING] No section '${anchor}' in '${slug}'. Available anchors: ${anchors}.`, mimeType: "text/plain" }] };
  }
  const isGM = getBadge() === "game_master" || getBadge() === "none";
  if (section.gm_only && !isGM) {
    return { contents: [{ uri: uri.href, text: `[ERROR] [FORBIDDEN] Section '${anchor}' in '${slug}' is Game Master only.`, mimeType: "text/plain" }] };
  }
  return { contents: [{ uri: uri.href, text: `## ${section.heading}\n\n${section.body.trim()}`, mimeType: "text/markdown" }] };
});

// --- Session ---

// --- Novel Lifecycle ---

// Novel lifecycle (REQ-041, REQ-088, REQ-094, REQ-096, REQ-232, REQ-259, REQ-294, REQ-332, REQ-334, REQ-352, REQ-402, REQ-403) — consolidated
// create/resume/switch/end/export/import/rename/description/list/archive/
// unarchive/info/genre/clone surface.

// REQ-096h/i1 — embed loaded adventure module content inline on export when
// TTRPG_EXPORT_EMBED_ADVENTURES is true (default false) or the request sets
// REQ-096m `share: true`. Generated adventures live only in the Novel; indexed
// modules re-read their Markdown source.

// REQ-096m — a share redistributes the Novel's loaded module, so the license
// gate follows the loaded module, not whichever payload happens to be embedded.
// A generated adventure carries no provenance and is never a redistributed
// module, so it neither refuses nor warns.

// REQ-096m — serialize a module's provenance block from untrusted bundle data.
// Only known fields survive; every value must be a non-empty single-line string
// so a crafted value cannot break the fenced block.

// REQ-096m/REQ-621a — materialize an adventure block carried by a shared Novel
// bundle so the recipient can load it. Verifies the embedded content hash,
// writes into the data-directory adventure install target (the first directory
// `adventureDirs()` scans), and returns the slug the Novel should bind to.
// A slug already occupied by identical content is reused; a different module
// under the same slug is namespaced with a short content hash.

// REQ-096g/j — portable bundle integrity. Hashes are computed over a freshly
// constructed payload so key order is deterministic per build; the import
// side recomputes from the parsed bundle, not the raw argument string.


// REQ-096 — report the populated payload groups rather than a hand-maintained
// fixed list, so new §7.7 groups appear without a second edit.


// REQ-096b — player scope. Omit GM-only tiers, then redact GM-only fields from
// the tiers a player may see. The live Novel is never mutated (deep copy).



registerManageNovelTool(server.registerTool, toolCtx);

// --- Anchor-only tools (ruleset-free, REQ-218) ---

// ── Ruleset package management (REQ-057–REQ-059, REQ-216, REQ-218, REQ-372, REQ-389, REQ-446/REQ-448, REQ-558, REQ-588, REQ-618) ──

// REQ-379/REQ-390/REQ-391 — the consolidated search/install/remove/list/bind
// surface lives in `tools/ruleset-packages.ts`. Install and remove drive the
// ruleset surface's registration, the prompt reload, and the state audit; those
// cross as ports, and the handler bodies are unchanged.
registerRulesetPackageTool(server, toolCtx, {
  rulesetSurface,
  contextFor, countReport, normId, sourceAnchor, sourceBlock, warn,
  searchMaxTokens, setSearchBudgetStats: (stats) => { searchBudgetStats = stats; },
  searchAdventureProse, renderAdventureHit, reloadPackagePrompts,
});

// REQ-413 / REQ-581 — split the manage_novel surface. The original name remains
// callable for one minor version; this tool exposes the named subset.
registerManageArchiveTool(server.registerTool, toolCtx);

// REQ-620 — registry sources. The registry is scan-derived; package hashes are
// recomputed from the five payload files only when the registry is built.

// REQ-621 — resolve a source under the exchange inbox, rejecting traversal and
// absolute paths (REQ-052).

// REQ-032 — GM/Editor-only view predicate for surfaces that expose internal
// filesystem layout (the artifact catalog's absolute `location`).


registerManageArtifactTool(server.registerTool, toolCtx);

// REQ-022 resource URI catalog — presence is reported against this fixed list.

// REQ-025 — spec health reports build health, indexed counts, and URI completeness.
// Extracted as a named function so the consolidated `session` tool's `health`
// action reuses it directly.
// REQ-515, REQ-516, REQ-517, REQ-518, REQ-519, REQ-520, REQ-521 — briefing
// consistency: the event-log cursor the briefing reflects and the freshness of
// its derived advisory surfaces. Read-only; staleness is an advisory, never a block.

// §7.6 / REQ-388 — the Holodeck behavioral-configuration catalog. Every entry
// carries a §7.7.1a coupling row; `tunable` entries (annotated plain
// `Behavioral`) additionally carry a natural-language access path.

// REQ-388a–d — behavioral-configuration coverage. Every catalog entry has a
// §7.7.1a coupling row, so behavioral_coupled equals behavioral_total and
// uncoupled is empty; natural_language_paths covers the tunable class only.

// REQ-097a1 — storage-cap utilization for the maintenance surface. A count at
// or above 80% of its configured cap is reported as a warning; 0 = unlimited.

// REQ-403b — operator-facing drift advice. The commit route is the state tool
// for each narrated beat; `save_context` records context and cannot clear drift.
// The beats are the context keys supplied by the saves since the last mutation
// (REQ-403a), each paired with the tool that commits it.




// REQ-400/REQ-407 — one source for the persistence categories the directive
// names and the tool tokens the Persistence-tools list renders, so the two
// never-truncated surfaces cannot drift. `base-capability` is rendered in the
// directive's own sentence, not here.

// REQ-383a — per-ruleset health, computed from each installed package's
// metadata and index WITHOUT hydrating it (REQ-390b). Fields a package does
// not declare report `not-declared` rather than a fabricated value.

// ── REQ-138a / REQ-139 — prompt references and live resource presence ──

// A tool reference is a name on the host verb grammar (or a live package tool
// name); a bare snake_case state field (`max_hp`), a badge value
// (`game_master`), or prose must not be treated as one.



// REQ-139 — every drawn URI with its live presence: the REQ-022 catalog, the
// installed packages' declared resources, and the live registrations. Ordered
// catalog-first, then lexicographic. `presence` is derived from the live maps
// only; no state survives a call.

// The active Novel's user-authored strings. A candidate reference that occurs
// inside this text is Novel data (a name, a description, a journal entry), not
// a prompt reference.


// REQ-138a — tool or resource names in a prompt that no live registration
// carries. Registered-but-hidden REQ-581 tombstones count as present.


// ── Resources ──────────────────────────────────────────────────────

// Novel resources
// REQ-572 — group directory: the same intent groups the projection uses.
// REQ-012/REQ-214a — a ruleset resource resolves an indexed section by id or
// anchor. `manage_ruleset (action: search)` points truncation carets here.
server.registerResource("ruleset-entry", new ResourceTemplate("ruleset://{slug}/{anchor}", { list: undefined }), { title: "Ruleset Entry" }, async (uri) => {
  const slug = uri.href.split("/")[2] ?? "";
  const anchor = decodeURIComponent(uri.href.split("/").slice(3).join("/"));
  const plain = (text: string) => ({ contents: [{ uri: uri.href, text, mimeType: "text/plain" }] });
  if (!rulesets.isInstalled(slug)) return plain(`[ERROR] [NOT_FOUND] Ruleset '${slug}' is not installed.`);
  const entries = rulesets.indexForReport(slug) as any[];
  // REQ-210d/REQ-381b — the resource applies the same composed visibility test
  // as search, and filters *before* the anchor lookup so a shared sibling still
  // resolves when a badge-invisible entry shares its anchor case-insensitively.
  const visible = entries.filter((e) => rulesetSurface.visibleIndexEntry(e, getBadge()));
  const hit = visible.find((e) => e.id === anchor || e.anchor === anchor)
    ?? visible.find((e) => String(e.id ?? "").toLowerCase() === anchor.toLowerCase()
      || String(e.anchor ?? "").toLowerCase() === anchor.toLowerCase());
  // REQ-445 — a badge-invisible entry is indistinguishable from an absent one:
  // the reply names neither the entry nor its scope.
  if (!hit) return plain(`[ERROR] [NOT_FOUND] No ruleset entry '${anchor}' in '${slug}'.`);
  return { contents: [{ uri: uri.href, text: JSON.stringify(hit, null, 2), mimeType: "application/json" }] };
});

server.registerResource("tool-groups", "holonovel://tool-groups", { title: "Tool Groups", mimeType: "application/json" }, async () => ({
  contents: [{
    uri: "holonovel://tool-groups",
    mimeType: "application/json",
    text: JSON.stringify({ profile: surfaceProfile(), groups: groupDirectory(), aliases: surfaceAliasList(surfaceRegistry()) }, null, 2),
  }],
}));

server.registerResource("novel-current", "novel://current", { title: "Active Novel" }, async () => {
  const novel = state.activeNovel;
  if (!novel) return { contents: [{ uri: "novel://current", text: JSON.stringify({ error: "no active novel" }), mimeType: "application/json" }] };
  return { contents: [{ uri: "novel://current", text: JSON.stringify({ slug: novel.slug, name: novel.name, badge: novel.badge, entities: novel.entities.size }), mimeType: "application/json" }] };
});

server.registerResource("novel-setup", "novel://setup", { title: "Novel Setup" }, async () => {
  const novel = state.activeNovel;
  if (!novel) return { contents: [{ uri: "novel://setup", text: JSON.stringify({ error: "no active novel" }), mimeType: "application/json" }] };
  return { contents: [{ uri: "novel://setup", text: JSON.stringify({ slug: novel.slug, name: novel.name }), mimeType: "application/json" }] };
});

// Entity resource
server.registerResource("entity-current", "entity://current", { title: "Active Entity" }, async () => {
  const entity = state.getActiveEntity();
  if (!entity) return { contents: [{ uri: "entity://current", text: "No active entity.", mimeType: "text/plain" }] };
  return { contents: [{ uri: "entity://current", text: JSON.stringify({ id: entity.id, name: entity.name, personality: entity.personality, current_room: entity.current_room, inventory: entity.inventory }), mimeType: "application/json" }] };
});

server.registerResource("entity-personality", new ResourceTemplate("entity://{id}/personality", { list: undefined }), { title: "Entity Personality" }, async (uri) => {
  const novel = state.activeNovel;
  if (!novel) return { contents: [{ uri: uri.href, text: JSON.stringify({ error: "no active novel" }), mimeType: "application/json" }] };
  const id = uri.href.split("/")[2] ?? "";
  const entity = novel.entities.get(id);
  if (!entity) return { contents: [{ uri: uri.href, text: JSON.stringify({ error: "[NOT_FOUND]", entity_id: id, corrective_action: "List entities with entities:// or party://current." }), mimeType: "application/json" }] };
  const payload: Record<string, unknown> = { entity_id: entity.id, name: entity.name, ...personalityFieldsFor(entity) };
  const examples = voiceExamplesFor(entity, novel.scene_type ?? []);
  if (examples.length > 0) payload.voice_examples = examples;
  return { contents: [{ uri: uri.href, text: JSON.stringify(payload), mimeType: "application/json" }] };
});

server.registerResource("entity-voice", new ResourceTemplate("entity://{id}/voice_examples", { list: undefined }), { title: "Entity Voice Examples" }, async (uri) => {
  const novel = state.activeNovel;
  if (!novel) return { contents: [{ uri: uri.href, text: JSON.stringify({ error: "no active novel" }), mimeType: "application/json" }] };
  const id = uri.href.split("/")[2] ?? "";
  const entity = novel.entities.get(id);
  if (!entity) return { contents: [{ uri: uri.href, text: JSON.stringify({ error: "not found" }), mimeType: "application/json" }] };
  return { contents: [{ uri: uri.href, text: JSON.stringify(entity.voice_examples ?? []), mimeType: "application/json" }] };
});

server.registerResource("roster", "roster://current", { title: "Character Roster" }, async () => {
  return { contents: [{ uri: "roster://current", text: JSON.stringify(Object.fromEntries(state.roster)), mimeType: "application/json" }] };
});

// Scene resources
server.registerResource("scene-current", "scene://current", { title: "Current Scene" }, async () => {
  const novel = state.activeNovel;
  if (!novel) return { contents: [{ uri: "scene://current", text: JSON.stringify({ error: "no active novel" }), mimeType: "application/json" }] };
  // REQ-326b — carry the resolved room identity when the scene location names
  // a world-model room, so consumers need not re-resolve it.
  const bare = (s: string) => s.toLowerCase().replace(/^the\s+/, "");
  const sceneRoom = novel.scene_location
    ? [...novel.world.rooms.values()].find((r) => r.name.toLowerCase() === novel.scene_location!.toLowerCase() || bare(r.name) === bare(novel.scene_location!))
      ?? [...novel.world.rooms.values()].find((r) => r.name.toLowerCase().includes(novel.scene_location!.toLowerCase()))
      ?? null
    : null;
  return { contents: [{ uri: "scene://current", text: JSON.stringify({ description: novel.scene_description, location: novel.scene_location, room_id: sceneRoom?.name.toLowerCase() ?? null, room_name: sceneRoom?.name ?? null, time_of_day: novel.scene_time_of_day, calendar_date: deriveClock(novel.clock).date, clock_minute: deriveClock(novel.clock).minute, atmosphere: novel.scene_atmosphere, type: novel.scene_type }), mimeType: "application/json" }] };
});

server.registerResource("scene-history", "scene://history", { title: "Scene History" }, async () => {
  const novel = state.activeNovel;
  if (!novel) return { contents: [{ uri: "scene://history", text: "[]", mimeType: "application/json" }] };
  // REQ-032 — attendance snapshots are GM-only; strip them for other badges.
  const badge = getBadge();
  const filtered = badge === "game_master" || badge === "none"
    ? novel.scene_history
    : novel.scene_history.map(({ characters_present_ids: _presence, ...entry }) => entry);
  // REQ-076b2 — a configurable maximum of the most recent entries, with the
  // suppressed count and a [truncated] marker. The cap applies at read time
  // only; the audit log remains the unbounded record.
  const cap = (() => {
    const raw = Number(process.env.TTRPG_SCENE_HISTORY_MAX ?? 50);
    return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 50;
  })();
  let history: any[] = filtered;
  if (filtered.length > cap) {
    const suppressed = filtered.length - cap;
    history = [{ suppressed, truncated: true, marker: "[truncated]" }, ...filtered.slice(-cap)];
  }
  return { contents: [{ uri: "scene://history", text: JSON.stringify(history), mimeType: "application/json" }] };
});

// Identity resource (REQ-476/REQ-480/REQ-481/REQ-643) — the compiled identity
// kernel for a roster character. Secret-perspective facets are excluded from
// the kernel; a Player badge reads only the active character, projected.
// REQ-022b — an advertised resource address must be a valid URI. Ids and keys
// contain spaces (room and thing keys are lowercased names; lore and note keys
// are caller-supplied), and a space is invalid in the authority position, so
// every interpolated segment is percent-encoded here. Read handlers already
// decode the segment, so `room://the%20entrance%20chamber` resolves.

server.registerResource("identity-kernel", new ResourceTemplate("identity://{id}", { list: () => {
  const badge = getBadge();
  const novel = state.activeNovel;
  const active = novel?.active_entity_id;
  const ids = [...new Set([
    ...state.roster.keys(),
    ...(novel ? [...novel.entities.keys(), ...novel.npcs.keys()] : []),
  ])].filter((id) => badge !== "player" || id === active);
  return { resources: ids.map(id => ({ uri: `identity://${uriSegment(id)}`, name: id })) };
} }), { title: "Identity Kernel" }, async (uri) => {
  const id = resourceKey(uri);
  const badge = getBadge();
  if (badge === "player" && id !== state.activeNovel?.active_entity_id) {
    return { contents: [{ uri: uri.href, text: JSON.stringify({ error: "FORBIDDEN", message: "Player badge reads only the active character's identity. Corrective action: set_badge to the Game Master badge to read others." }), mimeType: "application/json" }] };
  }
  const identity = knowledgeTools.identityFor(id);
  if (!identity) return { contents: [{ uri: uri.href, text: JSON.stringify({ error: "not found" }), mimeType: "application/json" }] };
  const kernel = compileKernel(identity);
  return { contents: [{ uri: uri.href, text: JSON.stringify(badge === "player" ? playerIdentityProjection(kernel) : kernel, null, 2), mimeType: "application/json" }] };
});

// Causal state resource (REQ-494) — admitted objective state for the active Novel.
server.registerResource("causal-state", "causal://state", { title: "Causal State" }, async () => {
  const novel = state.activeNovel;
  const text = novel ? JSON.stringify(novel.causal_slots, null, 2) : "[]";
  return { contents: [{ uri: "causal://state", text, mimeType: "application/json" }] };
});

// Countdown resource
server.registerResource("countdown-active", "countdown://active", { title: "Active Countdowns" }, async () => {
  const novel = state.activeNovel;
  if (!novel) return { contents: [{ uri: "countdown://active", text: "{}", mimeType: "application/json" }] };
  const isGM = getBadge() === "game_master" || getBadge() === "none";
  // REQ-073 — active countdowns are badge-filtered by scope; a faction clock's
  // mirror is Game Master only. REQ-073a1 — a linked child renders under its
  // parent via `linked_children`, and a locked child carries `locked`.
  const active: Record<string, any> = {};
  for (const [name, cd] of novel.countdowns) {
    if (!(cd.ticks > 0 && (isGM || cd.badge_scope !== "game_master"))) continue;
    const children = [...novel.countdowns.values()].filter((c) => c.linked_parent === name).map((c) => c.name);
    active[name] = {
      ...cd,
      locked: cd.linked_parent ? true : undefined,
      linked_children: children.length > 0 ? children : undefined,
    };
  }
  return { contents: [{ uri: "countdown://active", text: JSON.stringify(active), mimeType: "application/json" }] };
});

// NPC resources
server.registerResource("npc-single", new ResourceTemplate("npc://{id}", { list: () => {
  const novel = state.activeNovel;
  if (!novel) return { resources: [] };
  return { resources: [...novel.npcs.keys()].map(id => ({ uri: `npc://${uriSegment(id)}`, name: id })) };
} }), { title: "NPC Record" }, async (uri) => {
  const novel = state.activeNovel;
  const id = resourceKey(uri);
  if (!novel) return { contents: [{ uri: uri.href, text: JSON.stringify({ error: "no active novel" }), mimeType: "application/json" }] };
  const npc = novel.npcs.get(id);
  if (!npc) return { contents: [{ uri: uri.href, text: JSON.stringify({ error: "not found" }), mimeType: "application/json" }] };
  // REQ-425a/c — the NPC stat block honors the output format catalog; the
  // markdown render is byte-identical to character_sheet(npc_id) via the same
  // fmtEntitySheet renderer. REQ-075f — the mind object is stripped for the
  // Player badge.
  const isGM = getBadge() === "game_master" || getBadge() === "none";
  const npcView = sanitizeNpcForBadge(npc, isGM);
  const fmt = resourceFormat(uri);
  if (fmt === "json") return { contents: [{ uri: uri.href, text: JSON.stringify(npcView, null, 2), mimeType: "application/json" }] };
  const md = fmtEntitySheet(npcView);
  if (fmt === "html") return { contents: [{ uri: uri.href, text: toHtml(md), mimeType: "text/html" }] };
  return { contents: [{ uri: uri.href, text: md, mimeType: "text/markdown" }] };
});

server.registerResource("npcs", "npcs://", { title: "All NPCs" }, async () => {
  // REQ-121 — NPC resource URIs: npcs:// lists all active NPCs with summary
  // fields, badge-filtered (GM sees all, Player sees summaries).
  const novel = state.activeNovel;
  if (!novel) return { contents: [{ uri: "npcs://", text: "{}", mimeType: "application/json" }] };
  const badge = getBadge();
  const isGM = badge === "game_master" || badge === "none";
  const entries = Object.fromEntries([...novel.npcs.entries()].map(([id, n]) => {
    const summary: any = { id, name: n.name, disposition: n.disposition ?? "neutral", location: n.location ?? null };
    return [id, isGM ? n : summary];
  }));
  return { contents: [{ uri: "npcs://", text: JSON.stringify(entries), mimeType: "application/json" }] };
});

// REQ-122b / REQ-167 — NPC personality and voice-example resource URIs.
server.registerResource("npc-personality", new ResourceTemplate("npc://{id}/personality", { list: undefined }), { title: "NPC Personality" }, async (uri) => {
  const novel = state.activeNovel;
  if (!novel) return { contents: [{ uri: uri.href, text: JSON.stringify({ error: "no active novel" }), mimeType: "application/json" }] };
  const id = uri.href.split("/")[2] ?? "";
  const npc = novel.npcs.get(id);
  if (!npc) return { contents: [{ uri: uri.href, text: JSON.stringify({ error: "[NOT_FOUND]", npc_id: id, corrective_action: "List NPCs with npcs://." }), mimeType: "application/json" }] };
  const badge = getBadge();
  const isGM = badge === "game_master" || badge === "none" || badge === "observer";
  // REQ-167b — Player badge sees NPC personality only for shared-scope NPCs.
  if (!isGM && npc.scope !== "shared") {
    return { contents: [{ uri: uri.href, text: JSON.stringify({ error: "[FORBIDDEN]", npc_id: id, corrective_action: "This NPC is Game Master only; switch badges with set_badge." }), mimeType: "application/json" }] };
  }
  const payload: Record<string, unknown> = { npc_id: npc.id, name: npc.name, ...personalityFieldsFor(npc) };
  const examples = voiceExamplesFor(npc, novel.scene_type ?? []);
  if (examples.length > 0) payload.voice_examples = examples;
  return { contents: [{ uri: uri.href, text: JSON.stringify(payload), mimeType: "application/json" }] };
});

server.registerResource("npc-voice", new ResourceTemplate("npc://{id}/voice_examples", { list: undefined }), { title: "NPC Voice Examples" }, async (uri) => {
  const novel = state.activeNovel;
  if (!novel) return { contents: [{ uri: uri.href, text: JSON.stringify({ error: "no active novel" }), mimeType: "application/json" }] };
  const id = uri.href.split("/")[2] ?? "";
  const npc = novel.npcs.get(id);
  if (!npc) return { contents: [{ uri: uri.href, text: JSON.stringify({ error: "not found" }), mimeType: "application/json" }] };
  return { contents: [{ uri: uri.href, text: JSON.stringify(npc.voice_examples ?? []), mimeType: "application/json" }] };
});

// Lore resources
server.registerResource("lore-active", "lore://active", { title: "Active Lore" }, async () => {
  const novel = state.activeNovel;
  if (!novel) return { contents: [{ uri: "lore://active", text: "{}", mimeType: "application/json" }] };
  // REQ-083d — active lore honors the badge read gate.
  const badge = getBadge();
  const active = Object.fromEntries([...novel.lore.entries()].filter(([, l]) => l.enabled && loreVisible(l, badge)));
  return { contents: [{ uri: "lore://active", text: JSON.stringify(active), mimeType: "application/json" }] };
});

server.registerResource("lore-single", new ResourceTemplate("lore://{key}", { list: () => {
  const novel = state.activeNovel;
  if (!novel) return { resources: [] };
  // REQ-083d — the resource list does not reveal unreadable keys.
  const badge = getBadge();
  return { resources: [...novel.lore.entries()].filter(([, l]) => loreVisible(l, badge)).map(([k]) => ({ uri: `lore://${uriSegment(k)}`, name: String(k) })) };
} }), { title: "Lore Entry" }, async (uri) => {
  const novel = state.activeNovel;
  const key = resourceKey(uri);
  if (!novel) return { contents: [{ uri: uri.href, text: JSON.stringify({ error: "no active novel" }), mimeType: "application/json" }] };
  const entry = novel.lore.get(key);
  // REQ-083d — an unreadable entry is indistinguishable from an absent one.
  if (!entry || !loreVisible(entry, getBadge())) return { contents: [{ uri: uri.href, text: JSON.stringify({ error: "not found" }), mimeType: "application/json" }] };
  // REQ-425a/c — the lore entry honors the output format catalog (markdown
  // default, json, html).
  const fmt = resourceFormat(uri);
  if (fmt === "json") return { contents: [{ uri: uri.href, text: JSON.stringify(entry, null, 2), mimeType: "application/json" }] };
  const md = `## ${entry.key}\n\n${entry.content}`;
  if (fmt === "html") return { contents: [{ uri: uri.href, text: toHtml(md), mimeType: "text/html" }] };
  return { contents: [{ uri: uri.href, text: md, mimeType: "text/markdown" }] };
});

// Audit resource
// REQ-237b1 — non-GM audit rendering: the Player and Observer see a
// [session-boundary] marker as a timespan without the session_id, and any
// other entry's args have a session_id key removed (JSON when parseable,
// textual removal otherwise). The GM sees the raw entry; the chain hash is
// never recomputed.

server.registerResource("audit-novel", "audit://novel", { title: "Audit Log" }, async () => {
  // REQ-168a/b — the audit resource renders the full chained log as Markdown,
  // one entry per line, badge-filtered (Player/Observer see own-badge entries
  // and entries affecting their active entity; GM sees all).
  const novel = state.activeNovel;
  if (!novel) {
    return { contents: [{ uri: "audit://novel", text: "[ERROR] [STATE_CONFLICT] No active Novel.\nCorrective action: create or resume a Novel with manage_novel.", mimeType: "text/markdown" }] };
  }
  const badge = getBadge();
  const isGM = badge === "game_master" || badge === "none";
  const activeId = novel.active_entity_id;
  const visible = isGM
    ? novel.audit_log
    : novel.audit_log.filter((e: any) =>
        e.tool === "[session-boundary]" ||
        e.badge === badge ||
        (activeId && typeof e.args === "string" && e.args.includes(activeId)));
  const text = visible
    .map((e: any) => [e.timestamp, e.badge, e.tool, e.output_prefix || "-", e.hash, auditArgsForBadge(e, isGM), e.security_event ? "security_event" : ""].filter((part, i) => i < 6 || part).join(" | "))
    .join("\n");
  return { contents: [{ uri: "audit://novel", text, mimeType: "text/markdown" }] };
});

// REQ-239b — compacted per-session summaries, retrievable as structured objects.
server.registerResource("audit-novel-archive", "audit://novel/archive", { title: "Audit Archive" }, async () => {
  const novel = state.activeNovel;
  if (!novel) return { contents: [{ uri: "audit://novel/archive", text: "[]", mimeType: "application/json" }] };
  return { contents: [{ uri: "audit://novel/archive", text: JSON.stringify(novel.audit_archive ?? [], null, 2), mimeType: "application/json" }] };
});

// Guidance resources
server.registerResource("guidance-player", "guidance://player", { title: "Player Guidance" }, async () => ({
  contents: [{ uri: "guidance://player", text: "## Player Guidance\n\nDescribe what your character does; the GM/narrator resolves declared actions through the world parser. Use run_command (action: suggest, \"<intent>\") to map an intent to tool calls, and player-callable tools such as manage_character (action: sheet), resolve_mechanic (action: fate_roll), and manage_ruleset (action: search) for your own rolls and lookups.", mimeType: "text/markdown" }],
}));

server.registerResource("guidance-gm", "guidance://game_master", { title: "GM Guidance" }, async () => ({
  contents: [{ uri: "guidance://game_master", text: "## Game Master Guidance\n\nPopulate the world model with convert_source or adventure modules. Set scenes, NPCs, lore, and countdowns.", mimeType: "text/markdown" }],
}));

server.registerResource("guidance-player-anti-slop", "guidance://player/anti-slop", { title: "Player Anti-Slop" }, async () => ({
  contents: [{ uri: "guidance://player/anti-slop", text: antiSlopFor("player"), mimeType: "text/markdown" }],
}));

server.registerResource("guidance-gm-anti-slop", "guidance://game_master/anti-slop", { title: "GM Anti-Slop" }, async () => ({
  contents: [{ uri: "guidance://game_master/anti-slop", text: antiSlopFor("game_master"), mimeType: "text/markdown" }],
}));

server.registerResource("guidance-badge-switch", "guidance://shared/badge-switch", { title: "Badge Switch Guidance" }, async () => ({
  contents: [{ uri: "guidance://shared/badge-switch", text: "Use set_badge to switch between player and game_master badges. Player: describe actions. GM: describe situations.", mimeType: "text/markdown" }],
}));

// World-model resources (REQ-202)

// REQ-202a/b — rooms list direct occupants, a supporter's surface, and the
// contents of open containers; a closed container hides its contents
// (REQ-200 visibility). Returns ids so the GM view can name them.

server.registerResource("room-single", new ResourceTemplate("room://{id}", { list: () => {
  const novel = state.activeNovel;
  if (!novel) return { resources: [] };
  return { resources: [...novel.world.rooms.keys()].map(id => ({ uri: `room://${uriSegment(id)}`, name: novel.world.rooms.get(id)?.name ?? id })) };
} }), { title: "Room" }, async (uri) => {
  const novel = state.activeNovel;
  const id = decodeURIComponent(uri.href.split("/").pop() ?? "");
  if (!novel) return { contents: [{ uri: uri.href, text: JSON.stringify({ error: "no active novel" }), mimeType: "application/json" }] };
  const room = novel.world.rooms.get(id.toLowerCase());
  if (!room) return { contents: [{ uri: uri.href, text: JSON.stringify({ error: "not found" }), mimeType: "application/json" }] };
  const badge = getBadge();
  // REQ-305/REQ-366b — the observer reads at the unfiltered Game Master depth,
  // matching world://map and world://kinds below.
  const isGM = badge === "game_master" || badge === "none" || badge === "observer";
  let info = `## ${room.name}\n${room.description || "No description."}`;

  const visible = roomVisibleThings(novel.world, room);
  if (visible.length > 0) {
    const rendered = visible.map(({ id: thingId, thing }) =>
      isGM
        ? `${thing.name} (${thingId}, ${thing.kind})`
        : `${bareName(thing.name)}${thing.portable ? "" : " (fixed)"}`);
    info += `\n\n**You can see:** ${rendered.join(", ")}.`;
  }

  if (isGM) {
    info += `\n\n**Exits:** ${[...room.exits.entries()].map(([d, t]) => `${d} → ${t}`).join(", ") || "none"}`;
    const a: any = room.annotations ?? {};
    const parts: string[] = [];
    if (a.encounter) parts.push(`encounter spill=${a.encounter.spill} resource=${a.encounter.resource}`);
    if (a.trap) parts.push(`trap snuff=${a.trap.snuff} faces=${a.trap.faces} resource=${a.trap.resource}`);
    if (a.npc) parts.push(`npc ${a.npc}`);
    if (a.lore) parts.push(`lore ${a.lore}`);
    if (parts.length > 0) info += `\n\n**Annotations:** ${parts.join("; ")}`;
  } else {
    const exits = [...room.exits.keys()].join(", ");
    if (exits) info += `\n\n**Exits:** ${exits}`;
  }
  return { contents: [{ uri: uri.href, text: info, mimeType: "text/markdown" }] };
});

server.registerResource("thing-single", new ResourceTemplate("thing://{id}", { list: () => {
  const novel = state.activeNovel;
  if (!novel) return { resources: [] };
  return { resources: [...novel.world.things.keys()].map(id => ({ uri: `thing://${uriSegment(id)}`, name: novel.world.things.get(id)?.name ?? id })) };
} }), { title: "Thing" }, async (uri) => {
  const novel = state.activeNovel;
  const id = decodeURIComponent(uri.href.split("/").pop() ?? "");
  if (!novel) return { contents: [{ uri: uri.href, text: JSON.stringify({ error: "no active novel" }), mimeType: "application/json" }] };
  const thing = novel.world.things.get(id.toLowerCase());
  if (!thing) return { contents: [{ uri: uri.href, text: JSON.stringify({ error: "not found" }), mimeType: "application/json" }] };
  const badge = getBadge();
  // REQ-305/REQ-366b — the observer reads at the unfiltered Game Master depth.
  const isGM = badge === "game_master" || badge === "none" || badge === "observer";
  let info = `## ${thing.name}\n${thing.description || "No description."}`;
  if (isGM) {
    const chain = containmentChain(novel.world, thing);
    info += `\n\n**Kind:** ${thing.kind}`;
    info += `\n**Location:** ${thing.location || "(held/inventory)"}${chain.length > 1 ? ` (${chain.join(" → ")})` : ""}`;
    const props = [
      `portable=${thing.portable}`,
      `openable=${thing.openable}`, `open=${thing.open}`,
      `lockable=${thing.lockable}`, `locked=${thing.locked}`,
      `transparent=${(thing as any).transparent === true}`,
      `readable=${thing.readable}`,
    ];
    if (typeof thing.capacity === "number") props.push(`capacity=${thing.capacity}`);
    if (thing.key) props.push(`key=${thing.key}`);
    info += `\n**Properties:** ${props.join(", ")}`;
    if (thing.doorConnects) info += `\n**Connects:** ${thing.doorConnects.roomA} ↔ ${thing.doorConnects.roomB}`;
  } else if (thing.location && thing.locationType === "room") {
    info += `\n\n**Location:** ${thing.location}`;
  }
  return { contents: [{ uri: uri.href, text: info, mimeType: "text/markdown" }] };
});

server.registerResource("world-map", "world://map", { title: "World Map" }, async () => {
  const novel = state.activeNovel;
  if (!novel) return { contents: [{ uri: "world://map", text: "No active novel.", mimeType: "text/plain" }] };
  const badge = getBadge() === "player" ? "player" : "game_master";
  return { contents: [{ uri: "world://map", text: worldMap(novel.world, badge), mimeType: "text/markdown" }] };
});

server.registerResource("world-kinds", "world://kinds", { title: "World Kinds" }, async () => {
  const novel = state.activeNovel;
  const badge = getBadge() === "player" ? "player" : "game_master";
  return {
    contents: [{ uri: "world://kinds", text: worldKinds(
      badge,
      !!novel?.ruleset,
      rulesets.packageVerbAdmitted(),
      novel?.ruleset
        ? rulesets.packageVerbAdmitted().filter((d) => d.slug === novel.ruleset)
        : [],
    ), mimeType: "text/markdown" }],
  };
});

// ── Additional resources (REQ-022a) ───────────────────────────────

// Entity collection resource (REQ-074)
server.registerResource("entities-collection", "entities://", { title: "All Novel Entities" }, async () => {
  const novel = state.activeNovel;
  if (!novel) return { contents: [{ uri: "entities://", text: "{}", mimeType: "application/json" }] };
  return { contents: [{ uri: "entities://", text: JSON.stringify(Object.fromEntries(novel.entities)), mimeType: "application/json" }] };
});

// Party resource (REQ-074, REQ-307)
server.registerResource("party-current", "party://current", { title: "Current Party" }, async () => {
  const novel = state.activeNovel;
  if (!novel) return { contents: [{ uri: "party://current", text: "{}", mimeType: "application/json" }] };
  const party = [...novel.entities.values()].map(e => ({
    name: e.name,
    active: e.id === novel.active_entity_id,
    conditions: e.conditions ?? [],
    present: isPresent(novel, e.id),
    last_location: e.current_room ?? null,
    ...entityHp(e),
  }));
  return { contents: [{ uri: "party://current", text: JSON.stringify(party, null, 2), mimeType: "application/json" }] };
});

// Knowledge graph (REQ-296)
// REQ-296 — knowledge-graph resource: default adjacency list plus optional
// projection views (REQ-296c): political, timeline, geography. Badge filtering
// applies unchanged to every projection.

server.registerResource("graph-novel", "graph://novel", { title: "Novel Knowledge Graph" }, async () => {
  const novel = state.activeNovel;
  if (!novel) return { contents: [{ uri: "graph://novel", text: JSON.stringify({ error: "no active novel" }), mimeType: "application/json" }] };
  const graph = buildNovelGraph(novel, undefined);
  return { contents: [{ uri: "graph://novel", text: JSON.stringify(graph, null, 2), mimeType: "application/json" }] };
});

server.registerResource("graph-novel-projection", new ResourceTemplate("graph://novel/{projection}", { list: () => ({ resources: [] }) }), { title: "Novel Knowledge Graph (projection)" }, async (uri) => {
  const novel = state.activeNovel;
  if (!novel) return { contents: [{ uri: uri.href, text: JSON.stringify({ error: "no active novel" }), mimeType: "application/json" }] };
  const projection = uri.href.split("/").pop()?.toLowerCase();
  const graph = buildNovelGraph(novel, projection);
  return { contents: [{ uri: uri.href, text: JSON.stringify(graph, null, 2), mimeType: "application/json" }] };
});

// Spec resource (REQ-105)
server.registerResource("spec-build", "spec://build", { title: "Build Specification" }, async () => {
  const badge = getBadge();
  if (badge !== "game_master" && badge !== "none") {
    return { contents: [{ uri: "spec://build", text: "[FORBIDDEN] spec://build is Game Master only. Corrective action: switch badge with set_badge.", mimeType: "text/plain" }] };
  }
  try {
    const specPath = path.join(__dirname, "..", "holonovel.md");
    if (fs.existsSync(specPath)) {
      return { contents: [{ uri: "spec://build", text: fs.readFileSync(specPath, "utf-8"), mimeType: "text/markdown" }] };
    }
  } catch { /* fall through */ }
  return { contents: [{ uri: "spec://build", text: "Specification not embedded in this build.", mimeType: "text/plain" }] };
});

// Output pointer resource (REQ-179): output://{tool}/{counter}
server.registerResource("output-pointer", new ResourceTemplate("output://{tool}/{counter}", { list: undefined }), { title: "Tool Output" }, async (uri) => {
  const key = uri.href.replace("output://", "");
  const payload = outputStore.get(key);
  // REQ-179b/REQ-179c — evicted, absent, and badge-invisible pointers return
  // one non-disclosing body, so a read cannot confirm that another badge holds
  // a payload (REQ-445's convention).
  if (payload === undefined || !outputReadable(payload)) {
    return { contents: [{ uri: uri.href, text: OUTPUT_NOT_FOUND, mimeType: "text/markdown" }] };
  }
  return { contents: [{ uri: uri.href, text: payload.text, mimeType: "text/markdown" }] };
});

// Notes resource (REQ-242)
server.registerResource("notes-single", new ResourceTemplate("notes://{key}", { list: () => {
  const novel = state.activeNovel;
  if (!novel) return { resources: [] };
  return { resources: novel.notes.map(n => ({ uri: `notes://${uriSegment(n.key)}`, name: n.key })) };
} }), { title: "Note Management" }, async (uri) => {
  const novel = state.activeNovel;
  const key = decodeURIComponent(uri.href.split("/").pop() ?? "");
  if (!novel) return { contents: [{ uri: uri.href, text: JSON.stringify({ error: "no active novel" }), mimeType: "application/json" }] };
  const note = novel.notes.find(n => n.key === key);
  if (!note) return { contents: [{ uri: uri.href, text: JSON.stringify({ error: "not found" }), mimeType: "application/json" }] };
  if (note.badge_scope === "game_master" && novel.badge !== "game_master" && novel.badge !== "none") {
    return { contents: [{ uri: uri.href, text: "[FORBIDDEN] This note is Game Master scoped.", mimeType: "text/plain" }] };
  }
  return { contents: [{ uri: uri.href, text: note.content, mimeType: "text/markdown" }] };
});

// Server notes resource (REQ-285)
server.registerResource("server-notes-single", new ResourceTemplate("server-notes://{key}", { list: () => {
  return { resources: [...state.serverNotes.keys()].map(k => ({ uri: `server-notes://${uriSegment(k)}`, name: String(k) })) };
} }), { title: "Server Note" }, async (uri) => {
  if (getBadge() !== "game_master" && getBadge() !== "none") {
    return { contents: [{ uri: uri.href, text: "[FORBIDDEN] Server notes are Game Master only.", mimeType: "text/plain" }] };
  }
  const key = decodeURIComponent(uri.href.split("/").pop() ?? "");
  const entry = state.serverNotes.get(key);
  if (entry === undefined) return { contents: [{ uri: uri.href, text: JSON.stringify({ error: "not found" }), mimeType: "application/json" }] };
  return { contents: [{ uri: uri.href, text: entry.content, mimeType: "text/markdown" }] };
});

// Codex resource (REQ-321)
server.registerResource("codex-single", new ResourceTemplate("codex://{id}", { list: () => {
  return { resources: [...state.codex.keys()].map(id => ({ uri: `codex://${uriSegment(id)}`, name: state.codex.get(id)?.name ?? id })) };
} }), { title: "Codex Entry" }, async (uri) => {
  const id = resourceKey(uri);
  const entry = state.codex.get(id);
  if (!entry) return { contents: [{ uri: uri.href, text: JSON.stringify({ error: "not found" }), mimeType: "application/json" }] };
  const badge = getBadge();
  if (badge === "player" || badge === "observer") {
    return { contents: [{ uri: uri.href, text: "[FORBIDDEN] The codex is available only to the Editor and Game Master badges.", mimeType: "text/plain" }] };
  }
  // REQ-425a/c — the codex entry honors the output format catalog (markdown
  // default, json, html).
  const fmt = resourceFormat(uri);
  if (fmt === "json") return { contents: [{ uri: uri.href, text: JSON.stringify(entry, null, 2), mimeType: "application/json" }] };
  const md = codexEntryMarkdown(entry);
  if (fmt === "html") return { contents: [{ uri: uri.href, text: toHtml(md), mimeType: "text/html" }] };
  return { contents: [{ uri: uri.href, text: md, mimeType: "text/markdown" }] };
});

// Faction resources (REQ-233)
server.registerResource("factions-collection", "factions://", { title: "All Factions" }, async () => {
  const novel = state.activeNovel;
  if (!novel) return { contents: [{ uri: "factions://", text: "[]", mimeType: "application/json" }] };
  const isGM = getBadge() === "game_master" || getBadge() === "none";
  const rows = isGM ? novel.factions : novel.factions.map(factionProjection);
  return { contents: [{ uri: "factions://", text: JSON.stringify(rows, null, 2), mimeType: "application/json" }] };
});
server.registerResource("faction-single", new ResourceTemplate("faction://{id}", { list: () => {
  const novel = state.activeNovel;
  if (!novel) return { resources: [] };
  return { resources: novel.factions.map(f => ({ uri: `faction://${uriSegment(f.id)}`, name: f.name })) };
} }), { title: "Faction Management" }, async (uri) => {
  const novel = state.activeNovel;
  const id = decodeURIComponent(uri.href.split("/").pop() ?? "");
  if (!novel) return { contents: [{ uri: uri.href, text: JSON.stringify({ error: "no active novel" }), mimeType: "application/json" }] };
  const faction = novel.factions.find(f => f.id === id);
  if (!faction) return { contents: [{ uri: uri.href, text: JSON.stringify({ error: "not found" }), mimeType: "application/json" }] };
  const isGM = getBadge() === "game_master" || getBadge() === "none";
  // REQ-234c — faction-known secrets surface at `faction://<id>` for the GM
  // badge; the Player/Observer projection (REQ-233) is unchanged, so no secret
  // can leak through this resource.
  const body = isGM
    ? { ...faction, secrets: novel.secrets.filter(s => s.known_by.includes(faction.id)).map(s => ({ key: s.key, badge_scope: s.badge_scope, known_by: s.known_by })) }
    : factionProjection(faction);
  return { contents: [{ uri: uri.href, text: JSON.stringify(body, null, 2), mimeType: "application/json" }] };
});

// Secrets resource (REQ-234)
server.registerResource("secrets-active", "secrets://active", { title: "Active Secrets" }, async () => {
  const novel = state.activeNovel;
  if (getBadge() !== "game_master" && getBadge() !== "none") {
    return { contents: [{ uri: "secrets://active", text: "[FORBIDDEN] Secrets are Game Master only.", mimeType: "text/plain" }] };
  }
  if (!novel) return { contents: [{ uri: "secrets://active", text: "[]", mimeType: "application/json" }] };
  return { contents: [{ uri: "secrets://active", text: JSON.stringify(novel.secrets, null, 2), mimeType: "application/json" }] };
});

// Roster individual/type resources (REQ-022, REQ-074)
server.registerResource("roster-single", new ResourceTemplate("roster://{id}", { list: () => {
  return { resources: [...state.roster.keys()].map(id => ({ uri: `roster://${uriSegment(id)}`, name: state.roster.get(id)?.name ?? id })) };
} }), { title: "Roster Character" }, async (uri) => {
  const id = decodeURIComponent(uri.href.split("/").pop() ?? "");
  const entry = state.roster.get(id);
  if (!entry) return { contents: [{ uri: uri.href, text: JSON.stringify({ error: "not found" }), mimeType: "application/json" }] };
  return { contents: [{ uri: uri.href, text: JSON.stringify(entry, null, 2), mimeType: "application/json" }] };
});

// Roster type groupings (REQ-178b). These are concrete resources, not templates,
// so they resolve ahead of the `roster://{id}` template. `class` and `race` are
// reserved tokens: a roster entry whose literal ID is one of them stays
// reachable through `roster://current` and `manage_character (action:
// roster_list)`. Groups derive from the ruleset-defined stats (REQ-178a).

server.registerResource("roster-class", "roster://class", {
  title: "Roster Characters by Class",
  description: "Roster entries grouped by ruleset class. 'class' and 'race' are reserved tokens, so they shadow any roster ID of the same name; use roster://current for the full listing.",
}, async () => ({ contents: [{ uri: "roster://class", text: rosterTypeGroups("class"), mimeType: "application/json" }] }));

server.registerResource("roster-race", "roster://race", {
  title: "Roster Characters by Race",
  description: "Roster entries grouped by ruleset species/race. 'class' and 'race' are reserved tokens, so they shadow any roster ID of the same name; use roster://current for the full listing.",
}, async () => ({ contents: [{ uri: "roster://race", text: rosterTypeGroups("race"), mimeType: "application/json" }] }));

// Constraint overrides (REQ-325)
server.registerResource("constraints-active", "constraints://active", { title: "Constraint Overrides" }, async () => {
  const novel = state.activeNovel;
  if (!novel) return { contents: [{ uri: "constraints://active", text: "[]", mimeType: "application/json" }] };
  // REQ-325a — badge filtering lives in one predicate (REQ-325c).
  const overrides = visibleConstraintOverrides(novel);
  return { contents: [{ uri: "constraints://active", text: JSON.stringify(overrides, null, 2), mimeType: "application/json" }] };
});

// REQ-260/231/265 — single read-time resolver consulted by every synthesis
// surface: module toggle (REQ-231), per-item activation (REQ-260), and badge
// scope (REQ-265). This is the "effective view" the whole subsystem reads.
// §11.2 — `SYNTHESIS_MODULES` now lives beside the analysis that produces them
// (`core/synthesis.ts`) so the module list, the caps and the rules cannot drift.

// REQ-231b — modules default to enabled; only an explicit disable turns one off.
// REQ-266 — Novel-derived synthesis items: MEDIUM-confidence voice examples for
// entities/NPCs with an explicit personality voice or description, and one
// LOW-confidence theme item when the story journal is non-empty. Deterministic
// (sorted ids), additive only, and never touches mechanics (REQ-080).
// REQ-080g2/T288 — synthesis status appended to an adventure load response.

// §11.2/§11.3 — Novel-derived synthesis now lives in `core/synthesis.ts`
// (`synthesizeFromNovel`): all eight category rules, the per-pass and total
// caps, the fingerprint and the per-module hashes. This file only wires it to
// state, the Novel and the read surfaces.


// REQ-260/265 — an item is active when it is not explicitly deactivated and it
// either defaults active (Tier-1 ruleset/vendor, player-authored) or was
// explicitly activated (Tier-2 supplementary, inert by default).

// Flattened, activation- and module-gated item view. `briefing_order` is a
// single object, not an array, and carries its own synthetic key.

// Every addressable key in a module (manifest items plus player-authored items),
// used for bulk activation (REQ-260a) and for list/detail output.

// REQ-080h — every stored synthesis item carrying a claim, with the text its
// citation is verified against. Player-authored items are excluded: they cite
// nothing. Supplementary imports cite their ruleset slug.


// REQ-589 — deterministic id: the smallest unused positive integer suffix.


// REQ-265a — GM sees every item; Player/observer badges see non-GM-scoped items.

// REQ-022a/REQ-071a + §11.3 — badge guidance views that draw from the Novel's
// live synthesis state. `viewBadge` selects the view (the badge named by the
// URI); the caller's badge is a separate content filter (`canSeeGuidanceItem`),
// so a Player caller never receives a GM-scoped item through the GM view.





// Parameterised mirror of `badgeCanSeeWisdom`: the caller badge is an argument,
// never read from global state, so view selection and content filtering cannot
// be confused (REQ-032a).


// Ruleset Wisdom is always present (§11.3): before synthesis has run there is no
// manifest, so the shipped vendor profiles stand in for it. `withWisdomKeys`
// normalises their keys so the payload is stable and addressable.

// REQ-071a — `[narrative-tone]` samples: the ruleset composer's lines (always
// present, no anchor) plus synthesis items filed under the narrative-tone
// category. The tag survives rendering so the resource is the same retrievable
// artifact the briefing composes.



// Provenance tag rendered in the briefing (§11.3, REQ-159) and in synthesis
// resource output. Unknown tags are Tier-2 supplementary. §11.3 LOW-confidence
// presentation (REQ-264a) — a LOW item carries the visible `[LOW]` marker with
// its provenance tag so the pair reads `[supplementary] [LOW]` on every view.

// Lore groups (REQ-083a, REQ-083b) — grouped entries keyed by group name.
server.registerResource("lore-groups", "lore://groups", { title: "Lore Groups" }, async () => {
  const novel = state.activeNovel;
  const groups: Record<string, string[]> = {};
  if (novel) {
    for (const entry of [...novel.lore.values()].filter((e) => e.group && loreVisible(e, getBadge()))) {
      const group = String(entry.group);
      groups[group] ??= [];
      groups[group].push(entry.key);
    }
  }
  return { contents: [{ uri: "lore://groups", text: JSON.stringify(groups), mimeType: "application/json" }] };
});

// Lore templates (REQ-159, REQ-231, REQ-265)
server.registerResource("lore-templates", "lore://templates", { title: "Lore Templates" }, async () => {
  const templates = effectiveWisdomItems("lore_templates").filter(badgeCanSeeWisdom);
  return { contents: [{ uri: "lore://templates", text: JSON.stringify(templates, null, 2), mimeType: "application/json" }] };
});

// Guidance foundations resources (REQ-062)
server.registerResource("guidance-player-foundations", "guidance://player/foundations", { title: "Player Foundations" }, async () => ({
  contents: [{ uri: "guidance://player/foundations", text: "Describe what your character does in the fiction. Do not prescribe world facts or other characters' actions. Surface your intent; the narrative resolves it.", mimeType: "text/markdown" }],
}));
server.registerResource("guidance-gm-foundations", "guidance://game_master/foundations", { title: "GM Foundations" }, async () => ({
  contents: [{ uri: "guidance://game_master/foundations", text: "Describe situations and surface information. Never take action or make decisions on behalf of the player. Separate mechanics from fiction.", mimeType: "text/markdown" }],
}));

// REQ-022a/REQ-071a + §11.3 — badge guidance views rendered from the Novel's
// live synthesis state. The URI badge selects the view; the caller's badge
// filters content (`canSeeGuidanceItem`), so both roles stay explicit.

server.registerResource("guidance-player-voice", "guidance://player/voice", { title: "Player Voice Guidance" }, async () => ({
  contents: [{ uri: "guidance://player/voice", text: guidanceViewText("Player", "player", "voice"), mimeType: "text/markdown" }],
}));
server.registerResource("guidance-gm-voice", "guidance://game_master/voice", { title: "GM Voice Guidance" }, async () => ({
  contents: [{ uri: "guidance://game_master/voice", text: guidanceViewText("Game Master", "game_master", "voice"), mimeType: "text/markdown" }],
}));
server.registerResource("guidance-player-tone", "guidance://player/tone", { title: "Player Tone Guidance" }, async () => ({
  contents: [{ uri: "guidance://player/tone", text: guidanceViewText("Player", "player", "tone"), mimeType: "text/markdown" }],
}));
server.registerResource("guidance-gm-tone", "guidance://game_master/tone", { title: "GM Tone Guidance" }, async () => ({
  contents: [{ uri: "guidance://game_master/tone", text: guidanceViewText("Game Master", "game_master", "tone"), mimeType: "text/markdown" }],
}));

// Synthesis status + per-module resources (REQ-230, REQ-160)
// total = full module size; activated = items the effective view exposes.

// REQ-226 — narrative voice profiles: media-cited narrative voice profiles
// stored at synthesis://narrative_voices; ruleset-free/vendor-absent → empty.
server.registerResource("synthesis-narrative-voices", "synthesis://narrative_voices", { title: "Narrative Voice Profiles" }, async () => {
  const profiles = effectiveWisdomItems("narrative_voices").filter(badgeCanSeeWisdom);
  const list = (Array.isArray(profiles) ? profiles : []).map((p: any) => `## ${provenanceTag(p)} ${p?.name ?? "voice"}\n${p?.description ?? ""}`).join("\n\n");
  return { contents: [{ uri: "synthesis://narrative_voices", text: `# Narrative Voice Profiles\n\n${list || "(no profiles — module empty)"}`, mimeType: "text/markdown" }] };
});

// REQ-231b / §11.3 — per-module synthesis resource family, gated by module
// toggle, per-item activation, and badge scope. narrative_voices is registered
// above with its own Markdown rendering.
for (const module of SYNTHESIS_MODULES.filter((m) => m !== "narrative_voices")) {
  server.registerResource(
    `synthesis-${module}`,
    `synthesis://${module}`,
    { title: `Synthesis ${module}` },
    async () => {
      const manifest: any = state.wisdomManifest;
      const rank = (i: any): number => (i?.confidence === "LOW" ? 2 : i?.confidence === "MEDIUM" ? 1 : 0);
      const items = effectiveWisdomItems(module)
        .filter(badgeCanSeeWisdom)
        .map((i: any) => ({ ...i, provenance: provenanceTag(i), confidence: i?.confidence ?? "HIGH", collected_at: manifest?.collected_at ?? i?.collected_at ?? null }))
        .sort((a: any, b: any) => rank(a) - rank(b));
      return { contents: [{ uri: `synthesis://${module}`, text: JSON.stringify(items, null, 2), mimeType: "application/json" }] };
    },
  );
}

server.registerResource("synthesis-status", "synthesis://status", { title: "Synthesis Status" }, async () => {
  const counts = synthesisModuleCounts();
  const active = state.enriched;
  const caps = synthesisCapStatus(state.wisdomManifest);
  let md = "Synthesis Status\n";
  for (const [m, c] of Object.entries(counts)) {
    const lowItems: any[] = state.wisdomManifest
      ? (m === "adventure_advice"
        ? [...(state.wisdomManifest.adventure_advice?.templates ?? []), ...(state.wisdomManifest.adventure_advice?.scenario_starters ?? []), ...(state.wisdomManifest.adventure_advice?.table_expansions ?? [])]
        : (Array.isArray(state.wisdomManifest[m]) ? state.wisdomManifest[m] : []))
      : [];
    const low = lowItems.filter((i: any) => String(i?.confidence ?? "").toUpperCase() === "LOW").length;
    md += `## ${m}\nRuleset Wisdom: ${active ? c.total : 0}\nSynthesis activated/total: ${c.activated}/${active ? c.total : 0}\nLOW confidence: ${low}\nCap: ${caps.modules[m]?.count ?? 0}/${caps.modules[m]?.max ?? 0}${caps.modules[m]?.overflow ? " [OVERFLOW]" : ""}\n`;
  }
  const empties = Object.entries((state.wisdomManifest?._empty ?? {}) as Record<string, string>);
  if (empties.length > 0) md += `Empty modules: ${empties.map(([m, why]) => `${m} [empty — ${why}]`).join(", ")}\n`;
  if (state.wisdomManifest?._fingerprint) md += `Fingerprint: ${state.wisdomManifest._fingerprint}\n`;
  return { contents: [{ uri: "synthesis://status", text: md, mimeType: "text/markdown" }] };
});

// ── MCP Apps UI resources (REQ-426) ────────────────────────────────
//
// REQ-426a — interactive HTML views of user-requestable artifacts under the
// `ui://` scheme, served `text/html;profile=mcp-app` with restrictive CSP
// metadata (REQ-426d). REQ-426c — the view is gated on extension negotiation.

server.registerResource("ui-character-sheet", new ResourceTemplate("ui://character-sheet/{id}", { list: () => {
  const novel = state.activeNovel;
  if (!novel) return { resources: [] };
  return { resources: [...novel.entities.keys(), ...novel.npcs.keys()].map(id => ({ uri: `ui://character-sheet/${uriSegment(id)}`, name: id })) };
} }), { title: "Character Sheet (UI)" }, async (uri) => {
  const id = resourceKey(uri);
  const entity = resolveEntityOrNpc(id);
  if (!entity) return { contents: [{ uri: uri.href, text: JSON.stringify({ error: "not found" }), mimeType: "application/json" }] };
  return uiResourceResult(uri.href, toHtml(fmtEntitySheet(entity)), appsNegotiated());
});

server.registerResource("ui-codex", new ResourceTemplate("ui://codex/{id}", { list: () => {
  return { resources: [...state.codex.keys()].map(id => ({ uri: `ui://codex/${uriSegment(id)}`, name: state.codex.get(id)?.name ?? id })) };
} }), { title: "Codex Entry (UI)" }, async (uri) => {
  const entry = state.codex.get(resourceKey(uri));
  if (!entry) return { contents: [{ uri: uri.href, text: JSON.stringify({ error: "not found" }), mimeType: "application/json" }] };
  const badge = getBadge();
  if (badge === "player" || badge === "observer") {
    return { contents: [{ uri: uri.href, text: "[FORBIDDEN] The codex is available only to the Editor and Game Master badges.", mimeType: "text/plain" }] };
  }
  return uiResourceResult(uri.href, toHtml(codexEntryMarkdown(entry)), appsNegotiated());
});

server.registerResource("ui-lore", new ResourceTemplate("ui://lore/{key}", { list: () => {
  const novel = state.activeNovel;
  if (!novel) return { resources: [] };
  return { resources: [...novel.lore.keys()].map(k => ({ uri: `ui://lore/${uriSegment(k)}`, name: String(k) })) };
} }), { title: "Lore Entry (UI)" }, async (uri) => {
  const novel = state.activeNovel;
  const key = resourceKey(uri);
  const entry = novel?.lore.get(key);
  if (!entry) return { contents: [{ uri: uri.href, text: JSON.stringify({ error: "not found" }), mimeType: "application/json" }] };
  return uiResourceResult(uri.href, toHtml(`## ${entry.key}\n\n${entry.content}`), appsNegotiated());
});

server.registerResource("ui-novel", "ui://novel/current", { title: "Active Novel (UI)" }, async () => {
  const novel = state.activeNovel;
  if (!novel) return { contents: [{ uri: "ui://novel/current", text: JSON.stringify({ error: "no active novel" }), mimeType: "application/json" }] };
  const md = `## ${novel.name}\n\n${novel.description ?? ""}\n`;
  return uiResourceResult("ui://novel/current", toHtml(md), appsNegotiated());
});

// ── Additional tools (REQ-307, REQ-213/214, REQ-321, REQ-103, REQ-239) ──

// REQ-321d — resolve a Codex entry into the active Novel. Returns the
// materialized artifact's id, or null when the kind cannot be materialized
// (pre-checked before any mutation, so import stays atomic).


// REQ-321c/d/k — validate a Codex import before any mutation so a partial
// failure leaves novel state untouched. Returns an error message, or null.

// REQ-212/213 — generation-table rolling against the bound ruleset's weighted tables.
// Codex (REQ-321, REQ-332, REQ-347, REQ-352) — consolidated tool with an `action` discriminator covering
// the full persisted-object lifecycle: set (create/update), list, get, capture,
// import, and delete. Replaces the former codex_set/codex_list/codex_capture/
// codex_import tools and adds the spec-required codex_info/codex_delete surface
// (REQ-321 completeness; previously a gap flagged by the coverage audit).
// REQ-661 — one codex writer. manage_codex (action: set) and a campaign-less
// manage_npc (action: create) both go through it, so id derivation, scope
// defaulting, and persistence cannot drift apart.


registerManageCodexTool(server.registerTool, toolCtx);

const synthesisPorts: SynthesisPorts = {
  capGuard, generatedAdventureStructure, adventureStructureBySlug,
  isModuleEnabled, isWisdomItemActive, moduleItemKeys, synthesisCitationItems,
  rulingConfidence, nextRulingId, rulingCap, provenanceTag, synthesisModuleCounts,
};
registerSynthesisTools(server.registerTool, toolCtx, synthesisPorts);


// ── Prompts ────────────────────────────────────────────────────────

// REQ-078a/§6.4.1 — build-time prompt inputs travel in the package model.
// A ruleset-free Novel or a package without the field yields null, and the
// composer returns the ruleset-free body.

// REQ-023a — intent categories come from the live surface registry's action
// classifications, not a maintained keyword list.


// REQ-232c — the intro prompt includes the persisted gm_context summary on
// resume. Only populated fields are listed; an empty context yields no block.

// REQ-138a — one rendering path for the six host prompts. The wrapper owns the
// per-prompt input assembly and is the only caller of applyPromptBudget on the
// prompt path, so health measures the served text and scans the source text
// without a second, divergent composition.







// REQ-015/T155 — the intent prompt maps the caller's own words to the live
// registry. The fixed probe intent keeps `spec_health.prompt_health` stable
// when the health read measures the prompt without a caller intent (REQ-138).


server.prompt("intro", "Introduction and Getting Started", async () => {
  return promptMessage(renderHostPromptText("intro")!.served);
});

server.prompt("badge_briefing", "Current Badge Briefing", async () => {
  return promptMessage(renderHostPromptText("badge_briefing", { mutate: true })!.served);
});

server.prompt("narrate", "Narration Clearance", async () => {
  return promptMessage(renderHostPromptText("narrate")!.served);
});

server.prompt("session_zero", "Session Zero Setup", async () => {
  return promptMessage(renderHostPromptText("session_zero")!.served);
});

server.prompt("novel_setup", "Novel Setup Guidance", async () => {
  return promptMessage(renderHostPromptText("novel_setup")!.served);
});

server.prompt("run_workflow", "Map Intent to Tools", { intent: z.string().describe("Natural-language player intent to map to registered tools.") }, async ({ intent }) => {
  return promptMessage(renderHostPromptText("run_workflow", { intent })!.served);
});

// REQ-166/REQ-282 — the entity personality group. Entity blocks render for
// every badge; NPC blocks are badge-filtered by scope (REQ-282a: GM sees all,
// Player sees shared-scope NPCs). The voice directive follows its NPC's block.

// ── Badge-briefing section registry ────────────────────────────────────
// REQ-082a/REQ-109d/REQ-109e — one ordered registry drives composition,
// `manage_context (action: briefing_order)` ordering and inclusion, and
// `spec_health.section_tokens`, so the token set cannot drift from the
// rendered set. REQ-185a — every REQ-109 group with a runtime representation
// carries a stable snake_case token; the token-to-group mapping is recorded in
// DECISIONS.md (REQ-082b).



// REQ-109e — resolved default order: the decision-critical layer first
// (REQ-109d places the enumeration order inside each layer; REQ-281b fixes
// narrative threads after entities and before combat state), then the
// supplementary layer headed by the who-they-are summary (REQ-109c2).

// REQ-185b — the countdown group has no section of its own: REQ-281c renders
// countdowns inside narrative threads, so the token selects that sub-block.


// REQ-186a/REQ-186b — the valid token set: registry tokens in default order,
// with the view token placed beside the section that renders it.


// REQ-082a — an empty array (or no value) restores the builder default; a
// non-empty array orders and filters the registry.


// REQ-577 — deterministic session and turn composites. Each bundles the
// constituent tool calls and returns one result; session composites are audited
// as one workflow, and take_turn mints the REQ-574 handle consumed by
// manage_story (action: record).
registerDiagnosticsTool(server.registerTool, "open_session");

registerDiagnosticsTool(server.registerTool, "close_session");

registerDiagnosticsTool(server.registerTool, "take_turn");

// Bind the tool registry to the MCP adapter. Every tool above is defined; this
// registers them with the SDK in insertion order, before the transport starts.
bindMcp(server, toolRegistry, _registerTool);
export { toolRegistry };

// ── In-process engine façade ───────────────────────────────────────
// REQ-032/REQ-040a/REQ-054 — the façade drives the same registered handlers
// through the same guard path as the MCP adapter. It adds no state authority
// and no transport; resources, prompts, and `tools/list` stay adapter concerns.

export interface EngineToolMeta {
  name: string;
  title?: string;
  description?: string;
  inputSchema?: unknown;
  outputSchema?: unknown;
  annotations: ToolAnnotations;
}

export type EngineEventListener = (event: { topic: string; [key: string]: unknown }) => void;

export interface Engine {
  tools: {
    list(): EngineToolMeta[];
    get(name: string): EngineToolMeta | undefined;
    call(name: string, args?: Record<string, unknown>): Promise<any>;
  };
  events: {
    subscribe(topics: string[], listener?: EngineEventListener): void;
    unsubscribe(topics?: string[]): void;
  };
  close(): void;
}


/** One engine per process. `close()` clears this façade's subscriptions only;
 *  the shared Novel state and the MCP adapter stay live. */
export function createEngine(): Engine {
  const listeners = new Set<EngineEventListener>();
  const engineId = `engine-${++engineSequence}`;
  const dispatch: EventListener = (topic, payload) => {
    for (const listener of listeners) {
      try {
        listener({ topic, ...payload });
      } catch { /* a listener error never affects a tool result */ }
    }
  };
  eventHub.add(engineId, [], dispatch);
  return {
    tools: {
      list: () => toolRegistry.list().filter((tool) => packageToolVisible(tool.name)).map(engineToolMeta),
      get: (name: string) => {
        const tool = toolRegistry.get(name);
        return tool ? engineToolMeta(tool) : undefined;
      },
      call: async (name: string, args: Record<string, unknown> = {}) => {
        const refusal = guardToolCall(name, args);
        if (refusal) return refusal;
        const tool = toolRegistry.get(name);
        if (!tool) {
          return { content: [{ type: "text", text: `[ERROR] [INTERNAL_ERROR] Tool '${name}' is not registered.` }], isError: true };
        }
        try {
          return await tool.handler(args, { badge: getBadge() });
        } catch (e) {
          // The MCP seam and the façade return one envelope contract; the
          // detail goes to stderr, never into the result (D1).
          return systemError(name, e);
        }
      },
    },
    events: {
      subscribe(topics: string[], listener?: EngineEventListener) {
        eventHub.subscribe(engineId, topics);
        if (listener) listeners.add(listener);
      },
      unsubscribe(topics?: string[]) {
        if (!topics) {
          listeners.clear();
          eventHub.unsubscribe(engineId);
          return;
        }
        eventHub.unsubscribe(engineId, topics);
      },
    },
    close() {
      listeners.clear();
      eventHub.remove(engineId);
    },
  };
}

// ── Transport ──────────────────────────────────────────────────────

// REQ-022b/REQ-023a/REQ-137b/REQ-214c/REQ-389c/REQ-391a–c/REQ-426a/c/
// REQ-570/REQ-580/REQ-581 — the MCP request-handler wrappers live in
// `tools/transport.ts`. The measurement caches stay here, so they cross the
// seam as a setter and an invalidator; the active Novel crosses as an accessor.
const transportPorts: TransportPorts = {
  activeNovel: () => state.activeNovel,
  setLiveCatalog: (tools) => { liveToolCache = tools; },
  invalidateSurfaceMeasurement: () => { surfaceMeasurementCache = null; },
  surfaceRegistry, toolRegistry, toolsVisibleToBadge, annotateRulesetScope,
  packageToolVisible, packageSlugForTool, rulesets, scopedCatalog,
  projectToolList, packagePrompts, packagePromptList, applyPromptBudget,
  appsNegotiated, toHtml,
  packageResourceMime: rulesetSurface.packageResourceMime,
  isPackageResourceUri: rulesetSurface.isPackageResourceUri,
};
const mcpSurface = createTransportSurface(server, transportPorts);

async function main() {
  const transport = new StdioServerTransport();
  reloadPackagePrompts();
  mcpSurface.installBadgeFilteredToolList();
  installSurfaceGuards();
  mcpSurface.installPackagePromptSurface();
  mcpSurface.installBadgeFilteredResourceList();
  mcpSurface.installConformantResourceTemplates();
  mcpSurface.installConformantResourceRead();
  mcpSurface.installConformantCapabilities();
  await server.connect(transport);
  transportConnected = true;
  await mcpSurface.warmCatalogCache();
  warmAdventureIndex();
}

// The executable entry and every harness keep autostart. The library façade
// (`engine.ts`) sets HOLONOVEL_NO_AUTOSTART before importing this module.
if (process.env.HOLONOVEL_NO_AUTOSTART !== "1") {
  main().catch((e) => {
    console.error("Fatal error:", e);
    process.exit(1);
  });
}

// ── Dispatch error envelope (REQ-001/REQ-002, D1) ─────────────────────
// Declared at the end of the module so the two helpers do not shift the line
// numbers the Holosuite anchor literals record. Function declarations hoist, so
// the registration wrapper above and the MCP seam can call them.

// An unexpected handler throw becomes the `[SYSTEM]` envelope. The exception
// detail goes to stderr and never into the tool result, so a caller sees one
// contract and no internal text.

// A handler that throws an unexpected error returns the `[SYSTEM]` envelope
// instead of leaking the exception text. A thrown McpError is a deliberate
// protocol contract (e.g. -32602) and passes through unchanged.

// REQ-042g — start a ruleset-declared creation workflow. Creation is
// Novel-dependent: it writes a pending workflow to the active Novel and the
// final drain writes a roster entry, so REQ-558's Novel-independent list
// (search/lookup/roll/table/info) excludes it by design. Kept at the end of the
// entry point so the ruleset dispatch stays one line and the holosuite evidence
// anchors that pin mid-file lines keep their positions.

// REQ-042g — drain one step of a ruleset-declared creation workflow. The
// declaration is re-hydrated per step so a reinstalled package cannot leave a
// half-typed chain pointing at options the caller can no longer see.

export function __set_adventureDriftCache(value: any): any { adventureDriftCache = value; return value; }
export function __set_adventureIndexCache(value: any): any { adventureIndexCache = value; return value; }
export function __set_cacheHits(value: any): any { cacheHits = value; return value; }
export function __set_cacheMisses(value: any): any { cacheMisses = value; return value; }
export function __set_detailLevel(value: any): any { detailLevel = value; return value; }
export function __set_discoveryPendingCall(value: any): any { discoveryPendingCall = value; return value; }
export function __set_metadataCache(value: any): any { metadataCache = value; return value; }
export function __set_narrationRejectionCount(value: any): any { narrationRejectionCount = value; return value; }
export function __set_narrativeCoherenceCache(value: any): any { narrativeCoherenceCache = value; return value; }
export function __set_outputCounter(value: any): any { outputCounter = value; return value; }
export function __set_recordedLoreBudget(value: any): any { recordedLoreBudget = value; return value; }
export function __set_surfaceMeasurementCache(value: any): any { surfaceMeasurementCache = value; return value; }
export function __set_surfaceOverrideCount(value: any): any { surfaceOverrideCount = value; return value; }
export function __set_surfaceRegistryCache(value: any): any { surfaceRegistryCache = value; return value; }
export function __set_tdqsHealthCache(value: any): any { tdqsHealthCache = value; return value; }
export function __set_visibilityModeWarned(value: any): any { visibilityModeWarned = value; return value; }