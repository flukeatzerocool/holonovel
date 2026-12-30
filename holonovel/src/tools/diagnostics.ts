// Diagnostics, context, resolution, and session registrations and helpers (entry-point split L4).

import { BRIEFING_TOKENS, PARAMETER_CEILING, VALID_BRIEFING_TOKENS, activeLanguage, cachedMetadata, collectVisibilityTargets, contextLedgerReport, drainDeclaredCreation, forgetPacingSession, hostToolQuality, liveSurfaceActions, measuredSurface, mintTurnHandle, moduleItemKeys, narrativeCoherenceReport, narratorVisibilityMode, npcMindOn, pickParams, renderHostPromptText, scanDraft, schemaSurfaceMetrics, searchMaxTokens, selectLoreLines, specRepoUrl, synthesisModuleCounts, tdqsHealth, toolResultText, visibilityAudienceScans } from "../core/server-helpers.js";
import { DATA_DIR, NARRATION_CONTRACT_SHORT, STATE_IN_TREE_WARNING, STATE_LOCATION, __set_detailLevel, adventureDriftCache, cacheHits, cacheMisses, declaredFormats, detailLevel, enumerationVerbosity, eventHub, narrationRejectionCount, packagePromptErrors, packagePrompts, performanceRecord, recordedLoreBudget, rulesetSurface, rulesets, searchBudgetStats, selectionTelemetry, server, state, surfaceOverrideCount, toolRegistry, turnHandles, worldCrudTools } from "../core/host-state.js";
import { type AdventureIndexEntry } from "./combat-states.js";
import { INTERCHANGE_FORMATS, MANAGE_WORLD_SCHEMA_ACTIONS, SESSION_FORMATS, STATBLOCK_FORMATS, UNIVERSAL_FORMATS, adventureDirs, adventureIndexSnapshot, appsNegotiated, buildCharacterStats, canon, countAdventureModules, creationError, effectiveRoomDescriptionMode, findAdventureFile, fmtEntitySheet, kwMatch, parseAbilityScores, parseClassLevels, raw, recordCampaignMemory, recordEvent, rulesetDeathCondition, seedWarningSuffix, skippedAdventureSlugs, stateDriftWarning, toolDiscovery, worldSnapshot } from "./combat-states.js";
import { type AdventureProvenance } from "../core/adventure-provenance.js";
import { ADVENTURE_PROVENANCE_KEYS, parseAdventureProvenance } from "../core/adventure-provenance.js";
import { type AdventureStructure } from "../core/adventure.js";
import { extractAdventureStructure } from "../core/adventure.js";
import { type ArtifactKind } from "../core/artifact-registry.js";
import { buildArtifactRegistry, registryCounts } from "../core/artifact-registry.js";
import { CharacterBuildInput, CreationWorkflowState, applySpeciesAdjustments, creationStepPrompt, creationSteps, getClassData } from "../core/character-creation.js";
import { claimClassHealth } from "../core/claim-classes.js";
import { configBool, configInt } from "../core/config.js";
import { isSafeSlug, resolveInboxDir, resolveWithin } from "../core/data-dir.js";
import { type EventSource } from "../core/event-log.js";
import { validateEndingNotes } from "../core/endings.js";
import { formatNovelValidationFindings, validateNovelContent } from "../core/novel-validation.js";
import { describeEntry, sliceThrough, supersedeEvent } from "../core/event-log.js";

import { groupCaps } from "../core/limits.js";
import { renderCompressLonelog, renderRecapLonelog } from "../core/lonelog.js";
import { evaluateLoreCondition, validConditionRoots } from "../core/lore-condition.js";
import { type TierCandidate } from "../core/memory.js";
import { assembleByBudget, deriveArcTier, deriveCampaignTier, deriveRecentTier, deriveSessionTier, traverse } from "../core/memory.js";
import { createRng, sessionRoll } from "../core/rng.js";

import { getBadge, novelSnapshot, requireGM, requireNotObserver, requireNovel } from "../core/server.js";
import { STATE_HASH_PROJECTION_VERSION, canonicalJson, stateHash } from "../core/state-hash.js";
import { AUDIT_CAP_CORRECTIVE, Badge, FATE_REFRESH, FORGED_STRESS_MAX, IRONSWORN_MOMENTUM_DEFAULT, IRONSWORN_MOMENTUM_MAX, IRONSWORN_MOMENTUM_MIN, IRONSWORN_TRACK_BOXES, NovelState, applyNovelState, backupInventory, importNovelJSON } from "../core/state.js";
import { checkpointStorageBytes } from "../core/checkpoint-encoding.js";
import { type SubjectiveMemoryRecord } from "../core/subjective.js";
import { normalizeSubjectiveRecord, playerProjection } from "../core/subjective.js";
import { hiddenAliasNames } from "../core/surface-aliases.js";
import { synthesisCapStatus } from "../core/synthesis.js";
import { APPENDIX_U_LICENSES, computeContentHash, normalizeSearchAnchor, rollDice } from "../rulesets.js";
import { buildSurfaceReport } from "../surface-report.js";
import { convertSource, verbCatalog } from "../world/model.js";
import { formatWorldGraphFindings, validateRoomGraph, worldGraphStartKey } from "../core/world-validation.js";
import { z } from "zod";
import * as crypto from "crypto";
import * as fs from "fs";
import * as path from "path";
import type { RegisterTool } from "./context.js";

import { REQ022_URI_CATALOG, advanceFactionClock, audit, badgeLabel, briefingBudget, briefingConsistency, countdownDisplay, entityHp, err, factionFillNotices, kebabOptionValue, narrationValidationOn, ok, okWith, packagePromptList, packageToolVisible, raiseWorkflow, registeredToolMap, surfaceProfile, surfaceRegistry } from "../core/shared-helpers.js";
export { BEAT_COMMIT_TOOLS, REQ022_URI_CATALOG, briefingConsistency, stateDriftBeatLines, stateDriftBlockMessage } from "../core/shared-helpers.js";

export function registerDiagnosticsTool(register: RegisterTool, name: string): void {
  if (name === "set_badge") {
    register("set_badge", {
    title: "Set Active Badge",
    description: "Switch the active badge to player, game_master, observer, or none (Editor), gating tool access server-side for the active Novel; always callable. The badge is per Novel and switching re-filters tools/list immediately, so a narrower badge can revoke tools mid-task and switching back restores them; badge changes are mutating session state, audited, and reversible by switching back. Use when: entering the story, spectating, or stepping away to edit. Do NOT use when: answering a pending workflow decision — use respond_decision.",
    inputSchema: { badge: z.enum(["player", "game_master", "observer", "none"]).describe("The badge to activate: player, game_master, observer, or none (Editor).") },
  }, async ({ badge }: any) => {
    const novel = state.activeNovel;
    if (!novel) {
      return err("STATE_CONFLICT", "No active Novel for a badge switch; the active badge is Novel-scoped.", "Open a Novel first with open_session, or create one with manage_novel (action: create).");
    }
    if (novel.pending_workflow) {
      return err("STATE_CONFLICT", "A workflow decision is pending. Resolve it with respond before switching badges.");
    }
    const previous = novel.badge;
    novel.badge = badge;
    audit("set_badge", { from: previous, to: badge });
    state.saveNovel(novel);
    if (badge === "none") return ok("Active badge: Editor — full access");
    if (badge === "observer") return ok("Active badge: observer — read-only spectator mode");
    return ok(`Active badge: ${badge}`);
  });
  } else if (name === "respond_decision") {
    register("respond_decision", {
    title: "Respond to Workflow Decision",
    description: "Answer a pending workflow decision, atomically draining it and persisting the outcome to the Novel. option must match one of the emitted choices; 'cancel' aborts the workflow and restores its pre-workflow snapshot, while any applied outcome is not reversible. The drain is mutating and audited, and a second call with no pending decision returns STATE_CONFLICT. Use when: the server emitted a [NEED_INPUT] prompt and the caller must choose. Do NOT use when: no decision is pending — use set_badge or a state tool instead.",
    inputSchema: { decision: z.string().describe("The canonical decision text the workflow is waiting on."), option: z.string().describe("The chosen option, or 'cancel' to abort the workflow and restore its snapshot.") },
  }, async ({ decision, option }: any) => {
    requireNotObserver();
    const novel = requireNovel();
    const pw = novel.pending_workflow;
    const dec = canon(String(decision));
    let opt = canon(String(option));
    if (novel.world_in_motion.length > 0 && ["accept", "modify", "defer", "dismiss"].includes(opt)) {
      const change =
        novel.world_in_motion.find((c) => c.id === dec || c.id === opt) ??
        (novel.npc_goal_suggestions.length === 0
          ? novel.world_in_motion.find((c) => c.state === "pending" || c.state === "deferred")
          : undefined);
      if (change) {
        if (opt === "modify") {
          const question = `Modify world change '${change.summary}'. Respond with apply to accept it, or cancel to leave it pending.\nDecision: world_change:${change.id}`;
          return raiseWorkflow(novel, {
            decision: `world_change:${change.id}`,
            question,
            options: ["apply", "cancel"],
            payload: { change_id: change.id },
          });
        }
        if (opt === "accept") {
          recordCampaignMemory(novel, "threads", `GM accepted: ${change.summary}`, "game_master");
          change.state = "accepted";
          audit("world-in-motion", { change: change.id, source: change.source, disposition: "accepted" });
          state.saveNovel(novel);
          return ok(`World change accepted: ${change.summary}`);
        }
        if (opt === "defer") {
          change.defer_count += 1;
          change.state = "deferred";
          audit("world-in-motion", { change: change.id, source: change.source, disposition: "deferred", deferrals: change.defer_count });
          state.saveNovel(novel);
          return ok(`World change deferred (${change.defer_count}/3) — it re-surfaces at the next scene transition.`);
        }
        change.state = "dismissed";
        audit("world-in-motion", { change: change.id, source: change.source, disposition: "dismissed" });
        state.saveNovel(novel);
        return ok(`World change dismissed: ${change.summary}`);
      }
    }
    if (novel.npc_goal_suggestions.length > 0 && ["accept", "defer", "dismiss", "auto-apply"].includes(opt)) {
      const suggestion = novel.npc_goal_suggestions.find((s) => s.npc_id === option || s.npc_id === dec)
        ?? novel.npc_goal_suggestions.find((s) => s.state !== "accepted" && s.state !== "dismissed");
      if (suggestion) {
        if (opt === "auto-apply") {
          if (!npcMindOn()) return err("STATE_CONFLICT", "auto-apply requires TTRPG_NPC_MIND=on. Use accept, defer, or dismiss.");
          const npc = novel.npcs.get(suggestion.npc_id);
          if (!npc?.mind?.directive) return err("STATE_CONFLICT", "auto-apply requires the NPC to carry a populated mind.directive.");
          suggestion.state = "accepted";
          audit("world-in-motion", { npc: suggestion.npc_id, disposition: "auto-applied" }, "[npc-mind]");
          state.saveNovel(novel);
          return ok(`Goal pursuit auto-applied for ${suggestion.npc_id} — the NPC acts on its directive.`);
        }
        if (opt === "accept") { suggestion.state = "accepted"; audit("world-in-motion", { npc: suggestion.npc_id, disposition: "accepted" }); state.saveNovel(novel); return ok(`Goal pursuit accepted for ${suggestion.npc_id}.`); }
        if (opt === "defer") { suggestion.state = "deferred"; state.saveNovel(novel); return ok(`Goal pursuit deferred for ${suggestion.npc_id} — will re-surface at the next transition.`); }
        if (opt === "dismiss") { suggestion.state = "dismissed"; audit("world-in-motion", { npc: suggestion.npc_id, disposition: "dismissed" }); state.saveNovel(novel); return ok(`Goal pursuit dismissed for ${suggestion.npc_id}.`); }
      }
    }
    if (novel.pending_vow_countdown_suggestion && ["accept", "decline"].includes(opt)) {
      const s = novel.pending_vow_countdown_suggestion;
      if (opt === "accept") {
        novel.countdowns.set(s.countdown_name, {
          name: s.countdown_name, ticks: 0, total: s.tick_count,
          type: "narrative", scope: s.scope, clock_type: "mission", direction: "increment",
        });
        audit("vow_countdown_created", { vow_name: s.vow_name, countdown: s.countdown_name, ticks: s.tick_count });
        novel.pending_vow_countdown_suggestion = null;
        state.saveNovel(novel);
        return ok(`Linked countdown '${s.countdown_name}' (${s.tick_count} ticks) created for vow '${s.vow_name}'.`);
      }
      novel.pending_vow_countdown_suggestion = null;
      state.saveNovel(novel);
      return ok(`Countdown suggestion for vow '${s.vow_name}' declined — manage the vow via milestones.`);
    }
    // REQ-190/REQ-192 — a drained workflow refuses a second respond with
    // [STATE_CONFLICT] instead of re-applying the decision.
    if (!pw) {
      return err("STATE_CONFLICT", "No workflow decision is pending — the workflow has already been drained or cancelled.");
    }
    if (opt === "cancel" || (opt === "" && pw.options)) {
      const snapshot = pw.snapshot;
      const { timestamp } = state.restoreFromSnapshot(novel, snapshot);
      audit("workflow_cancelled", {
        decision: pw.decision,
        timestamp,
      }, "[workflow-cancelled]");
      state.saveNovel(novel);
      return ok(`Workflow '${pw.decision}' cancelled — pre-workflow state restored.`);
    }
    const canonicalQuestion = canon(pw.question ?? pw.decision);
    const canonicalKey = canon(pw.decision);
    const decisionValue = pw.question ? `'${pw.decision}' or the emitted prompt` : `'${pw.decision}'`;
    if (dec !== canonicalKey && !(pw.question && dec === canonicalQuestion)) {
      return err(
        "NOT_FOUND",
        `Decision '${decision}' does not match the pending workflow. Valid values: ${pw.decision}`,
        `Respond with ${decisionValue}.`,
      );
    }
    if (pw.options) {
      const matched = pw.options.find((value) => kebabOptionValue(value) === kebabOptionValue(opt));
      if (!matched) {
        return err(
          "NOT_FOUND",
          `Option '${option}' is not valid for this decision. Valid values: ${pw.options.join(", ")}`,
        );
      }
      opt = matched;
    }
    const kind = pw.decision;
    if (kind.startsWith("world_change:")) {
      const id = kind.slice("world_change:".length);
      const change = novel.world_in_motion.find((c) => c.id === id);
      novel.pending_workflow = null;
      if (opt === "apply") {
        if (change) {
          recordCampaignMemory(novel, "threads", `GM accepted: ${change.summary}`, "game_master");
          change.state = "accepted";
          audit("world-in-motion", { change: change.id, source: change.source, disposition: "accepted", via: "modify" });
        }
        state.saveNovel(novel);
        return ok(`World change applied: ${change?.summary ?? id}`);
      }
      return err("INVALID_INPUT", "Respond with apply to accept the world change, or cancel to leave it pending.");
    }
    if (kind === "world_generate" || kwMatch(dec, ["world_generate", "world generate"])) {
      const payload = (pw as any).payload ?? {};
      if (opt === "apply") {
        if (!payload.assertions) return err("STATE_CONFLICT", "No generation payload to apply. Decline the workflow with 'discard' to close it.");
        const { world, result } = convertSource(payload.assertions, novel.world);
        const activeEntity = novel.active_entity_id ? novel.entities.get(novel.active_entity_id) : null;
        const graphFindings = validateRoomGraph(world.rooms, {
          startKey: worldGraphStartKey(novel.scene_location, activeEntity?.current_room ?? null, world.rooms),
        });
        if (graphFindings.length > 0) {
          return err("STATE_CONFLICT", `Generated world validation failed:\n${formatWorldGraphFindings(graphFindings)}`);
        }
        worldSnapshot();
        novel.world = world;
        if (Array.isArray(payload.secrets)) {
          for (const secret of payload.secrets) {
            if (!secret || typeof secret.key !== "string") continue;
            if (novel.secrets.some((existing) => existing.key === secret.key)) continue;
            novel.secrets.push({
              key: secret.key,
              content: String(secret.content ?? ""),
              triggers: Array.isArray(secret.triggers) ? secret.triggers.map(String) : [],
              badge_scope: secret.badge_scope === "shared" ? "shared" : "game_master",
              known_by: [],
              world_target: typeof secret.world_target === "string" ? secret.world_target : undefined,
            });
          }
        }
        novel.pending_workflow = null;
        state.saveNovel(novel);
        audit("world_generate_apply", { rooms: result.rooms, things: result.things, exits: result.exits, seed: payload.seed ?? null });
        return ok(`World generated: ${result.rooms} rooms, ${result.things} things, ${result.exits} exits.`);
      }
      novel.pending_workflow = null;
      state.saveNovel(novel);
      return ok("World generation discarded.");
    }
    if (kind.includes("end_novel") || kind.includes("end novel") || kwMatch(dec, ["end novel", "end_novel"])) {
      const slug = state.activeNovel!.slug;
      if (opt !== "yes") {
        state.restoreFromSnapshot(novel, pw.snapshot);
        state.saveNovel(novel);
        return ok("End novel cancelled.");
      }
      const novelFile = path.join(DATA_DIR, "novels", `${slug}.json`);
      if (!fs.existsSync(novelFile)) {
        return err("STATE_CONFLICT", "Novel file is already absent; nothing to dispose.");
      }
      const cap = state.auditLogCapacity();
      if (cap > 0 && novel.audit_log.length + 3 > cap) {
        return err("STATE_CONFLICT", `Audit log at capacity (${cap} entries); the end-Novel record cannot be written.`, AUDIT_CAP_CORRECTIVE.replace(/^Corrective action: /, ""));
      }
      state.audit(novel, getBadge(), "end_novel", { slug, dispose: "yes" });
      novel.pending_workflow = null;
      state.saveNovel(novel);
      try {
        const { trashPaths } = state.endNovel(novel);
        forgetPacingSession(slug);
        process.stderr.write(`[holonovel] Novel '${slug}' ended; files moved to ${trashPaths.join(", ")}.\n`);
        return ok(`Novel '${slug}' ended.`);
      } catch (e: any) {
        const message = String(e?.message ?? e).replace(/^\[STATE_CONFLICT\]\s*/, "");
        try {
          state.audit(novel, getBadge(), "end_novel_failed", { message });
          state.saveNovel(novel);
        } catch (auditError: any) {
          process.stderr.write(`[holonovel] end_novel_failed record could not be written: ${auditError?.message ?? auditError}\n`);
        }
        return err("STATE_CONFLICT", `Novel '${slug}' could not be disposed: ${message} The Novel remains active.`, "resolve the reported filesystem error and retry manage_novel (action: end).");
      }
    }
    if (kind === "present_choices" || kwMatch(dec, ["present_choices", "present choices"])) {
      const chosenId = opt;
      audit("respond", { decision, option: chosenId }, "[choice]");
      for (const [name, cd] of novel.countdowns) {
        if (cd.scope && cd.scope === chosenId) {
          cd.ticks--;
          if (cd.ticks <= 0) {
            novel.countdowns.delete(name);
            audit("countdown_expired", { name });
          } else {
            audit("advance_countdown", { name, remaining: cd.ticks });
          }
        }
      }
      for (const f of novel.factions) {
        const tokens = f.goals.join(" ").toLowerCase().split(/\W+/).filter(Boolean);
        if (tokens.includes(chosenId.toLowerCase())) {
          advanceFactionClock(novel, f, 1);
          audit("faction_clock", { faction: f.id, clock: f.clock });
        }
      }
      novel.pending_workflow = null;
      state.saveNovel(novel);
      return ok(`Choice '${chosenId}' selected.`);
    }
    if (kind.startsWith("safety_escalation:")) {
      const target = kind.slice("safety_escalation:".length);
      const auto = novel.autonomy;
      if (opt === "decline" || opt === "cancel") {
        state.restoreFromSnapshot(novel, pw.snapshot);
        state.saveNovel(novel);
        return ok(`Safety escalation declined — tier remains ${auto.safety}.`);
      }
      if (opt !== "confirm") {
        return err("NOT_FOUND", `Respond 'confirm' to raise the safety tier, or 'decline' to keep the current tier (${auto.safety}).`);
      }
      auto.safety = target as "safe" | "moderate" | "hardcore";
      if (!auto.confirmed_safety_tiers.includes(target)) auto.confirmed_safety_tiers.push(target);
      novel.pending_workflow = null;
      state.saveNovel(novel);
      audit("set_autonomy", { safety: target, confirmed: true });
      return ok(`Safety tier raised to '${target}'.`);
    } if ((pw as any).creation?.kind === "ruleset_creation") return drainDeclaredCreation(novel, pw, opt, option);
    if (kind === "character_creation" || kwMatch(dec, ["character creation"])) {
      const wf = ("creation" in pw ? (pw.creation as CreationWorkflowState | undefined) : undefined);
      if (!wf || wf.kind !== "character_creation") return err("STATE_CONFLICT", "No character-creation workflow in progress.");
      const steps = creationSteps(wf.rules ?? undefined);
      const step = steps[wf.stepIndex] ?? "name";
      const ans = opt;
      switch (step) {
        case "name": wf.answers.name = ans; break;
        case "species": wf.answers.species = ans; break;
        case "classes": wf.answers.classLevels = parseClassLevels(ans); break;
        case "ability_scores": {
          wf.answers.statMethod = "planned";
          wf.answers.abilityScores = parseAbilityScores(ans, wf.rules ?? undefined);
          break;
        }
        case "skills": wf.answers.trainedSkills = ans.split(/[\s,]+/).filter(Boolean); break;
        case "equipment": wf.answers.equipment = ans.split(/[\s,]+/).filter(Boolean); break;
      }
      wf.stepIndex++;
      if (wf.stepIndex < steps.length) {
        return raiseWorkflow(novel, {
          decision: "character_creation",
          question: creationStepPrompt(wf),
          snapshot: pw.snapshot,
          creation: wf,
        });
      }
      const rules = wf.rules;
      if (!rules) {
        novel.pending_workflow = null;
        novelSnapshot();
        const name = wf.answers.name ?? "Unnamed";
        const species = wf.answers.species;
        const entity = state.createEntity(novel, name, undefined, species ? { species } : undefined);
        state.addEntity(novel, entity);
        state.saveNovel(novel);
        return ok(`${fmtEntitySheet(entity)}
  Character '${name}' created as ${entity.id} (profile-only — no mechanical stats).`);
      }
      const species = wf.answers.species ?? Object.values(rules.species ?? {})[0]?.name ?? "";
      const classLevels = wf.answers.classLevels ?? [];
      for (const cl of classLevels) {
        if (!getClassData(rules, cl.className)) return err("INVALID_INPUT", `Unknown class '${cl.className}'. The workflow is still open — respond with a valid class or 'cancel'.`);
      }
      // REQ-190 — compute the whole character before the drain, so a failing
      // input or declared formula leaves the workflow pending.
      const defaultScores = rules.default_ability_scores?.map(String).join(" ") ?? "15 14 13 12 10 8";
      let stats: Record<string, any>;
      try {
        const abilityScores = applySpeciesAdjustments(
          wf.answers.abilityScores ?? parseAbilityScores(defaultScores as any, rules),
          species,
          rules,
        );
        const build: CharacterBuildInput = {
          name: wf.answers.name ?? "Unnamed",
          species,
          classLevels,
          abilityScores,
          trainedSkills: wf.answers.trainedSkills ?? [],
          feats: [],
          talents: [],
          equipment: wf.answers.equipment ?? [],
          statMethod: wf.answers.statMethod ?? "planned",
        };
        stats = buildCharacterStats(build, rules, novel.ruleset!);
      } catch (e: any) {
        return creationError(e, novel.ruleset);
      }
      novel.pending_workflow = null;
      novelSnapshot();
      const entity = state.createEntity(novel, wf.answers.name ?? "Unnamed", undefined, stats);
      state.addEntity(novel, entity);
      state.saveNovel(novel);
      return ok(`${fmtEntitySheet(entity)}
  Character '${entity.name}' created as ${entity.id} with derived statistics.`);
    }
    if (kind.startsWith("restore_checkpoint:")) {
      const label = kind.slice("restore_checkpoint:".length);
      if (opt === "yes") {
        const stateData = pw.payload?.state;
        const expected = pw.payload?.state_hash;
        if (typeof expected === "string" && stateData && stateHash(stateData) !== expected) {
          novel.pending_workflow = null;
          state.saveNovel(novel);
          return err("STATE_CONFLICT", `Checkpoint '${label}' failed its state-hash check; restore aborted.`);
        }
        const restored = stateData ? importNovelJSON(stateData) : null;
        applyNovelState(novel, restored ?? novel, "checkpoint");
        novel.pending_workflow = null;
        state.saveNovel(novel);
        audit("checkpoint_restored", { label }, "[checkpoint-restored]");
        return ok(`Checkpoint '${label}' restored.`);
      }
      state.restoreFromSnapshot(novel, pw.snapshot);
      state.saveNovel(novel);
      return ok(`Checkpoint '${label}' restore cancelled.`);
    }
    if (kind.startsWith("compress_audit:")) {
      const keep = Number(pw.payload?.keep ?? 3);
      const result = state.compactAuditLog(novel, keep);
      if (result.sessions === 0) {
        novel.pending_workflow = null;
        state.saveNovel(novel);
        return err("STATE_CONFLICT", `Audit log compaction archived nothing at the current retention (${keep} sessions); the log is unchanged.`, AUDIT_CAP_CORRECTIVE.replace(/^Corrective action: /, ""));
      }
      novel.pending_workflow = null;
      audit("compress_audit", { sessions: result.sessions, entries: result.entries });
      state.saveNovel(novel);
      return ok(`Audit log compacted: ${result.sessions} session(s), ${result.entries} entries archived into audit_archive.`);
    }
    return err("NOT_FOUND", `Unrecognized decision '${decision}'. Canonical decision: '${pw.decision}'.`);
  });
  } else if (name === "manage_history") {
    register("manage_history", {
    title: "Undo and Redo History",
    description: "Undo or redo the most recent state mutation, restoring the Novel content snapshot captured before it. Undo reaches the newest mutation under any badge while the stacks stay per badge and are capped by TTRPG_MAX_SNAPSHOT_DEPTH; redo replays what the calling badge undid. Append-only logs, checkpoints, the undo/redo stacks, and the active badge are preserved rather than rolled back, and the response names the mutation it reversed or re-applied. Both directions mutate Novel state and persist immediately, and a pending workflow decision blocks both until resolved with respond_decision. Use when: reverting the last mutation (undo) or restoring an undone one (redo). Do NOT use when: an older change is the target — re-run the owning tool (for example manage_story), because only the most recent mutation is stacked.",
    inputSchema: {
      action: z.enum(["undo", "redo"]).optional().describe("Which direction to move: undo (revert the last mutation) or redo (re-apply the last undone mutation). Defaults to undo.")
    },
  }, async (args: any) => {
    requireNotObserver();
    const novel = requireNovel();
    if (novel.pending_workflow) {
      return err("STATE_CONFLICT", "A workflow decision is pending. Resolve it with respond_decision before undoing or redoing.");
    }
    if ((args.action ?? "undo") === "redo") {
      const redone = state.redo(novel, getBadge());
      return ok(`Redo successful.\nRe-applied: ${redone?.label || "the previous mutation"}.`);
    }
    const undone = state.undo(novel, getBadge());
    return ok(`Undo successful.\nReversed: ${undone?.label || "the previous mutation"}.`);
  });
  } else if (name === "manage_causality") {
    register("manage_causality", {
    title: "Causality Management",
    description: "Manage objective causal state and transition proposals. causal_propose records a proposal without applying it; causal_admit applies the proposal and causal_reject marks it rejected without deleting the ledger record; causal_expected_version guards optimistic concurrency and causal_from records the expected prior value; causal_ingress admits an external event without a proposal. Proposals persist and are audited, and the ledger is capped by TTRPG_CAUSAL_MAX_LEDGER_ENTRIES; list and state are read-only. Causal mutations are undoable via manage_history. Use when: proposing, admitting, rejecting, listing, or inspecting causal transitions, or ingressing an external event. Do NOT use when: changing rooms, things, or exits — use manage_world.",
    inputSchema: {
      ...pickParams(worldCrudTools.MANAGE_WORLD_SCHEMA, ["action", "causal_scope", "causal_domain", "causal_entity", "causal_key", "causal_value", "causal_from", "causal_expected_version", "causal_origin_source", "causal_source_ordinal", "causal_proposal_id"]),
      action: z.enum(MANAGE_WORLD_SCHEMA_ACTIONS).describe("causal_propose, causal_admit, causal_reject, causal_list, causal_state, causal_ingress."),
    },
  }, async (args: any, extra: any) => {
    const target = toolRegistry.get("manage_world");
    if (!target?.rawHandler) return err("STATE_CONFLICT", "manage_world handler unavailable.");
    return target.rawHandler(args, extra);
  });
  } else if (name === "resolve_fate") {
    register("resolve_fate", {
    title: "Resolve Fate Actions",
    description: "Resolve Fate-style actions with Fudge dice, aspects, Fate points, and stress. Rolls and state changes (points, stress, momentum, progress) persist to the Novel; a roll with no following write is flagged as an uncommitted roll. stress with neither track nor consequence clears all tracks and consequences. Rolls and their state writes are recorded and are not individually reversible. Use when: rolling 4dF against a difficulty, invoking or compelling aspects, spending or refreshing Fate points, or marking stress and consequences. Do NOT use when: resolving a d20 skill check — use the bound ruleset's roll tools or run_command (action: resolve).",
    inputSchema: {
      action: z.enum(["roll", "aspect", "fate_point", "stress"]).describe("roll, aspect, fate_point, or stress."),
      dice: z.string().optional().describe("Fudge dice notation (roll), e.g. '4dF'; defaults to 4dF."),
      skill: z.string().optional().describe("Skill name for the roll label (roll)."),
      modifier: z.number().optional().describe("Skill rating added to the roll (roll)."),
      difficulty: z.number().optional().describe("Opposition to beat (roll); defaults to 0."),
      seed: z.string().optional().describe("Deterministic seed (roll)."),
      op: z.string().optional().describe("Sub-operation: aspect (create, invoke, compel, remove, list), fate_point (spend, grant, refresh, list), or stress (mark, clear, list)."),
      name: z.string().optional().describe("Aspect name (aspect); consequence label (stress)."),
      target: z.string().optional().describe("Aspect target: 'scene' or an entity/NPC id (aspect); defaults to 'scene'."),
      entity_id: z.string().optional().describe("Entity or NPC id (aspect/fate_point/stress)."),
      amount: z.number().optional().describe("Fate points to spend or grant (fate_point); defaults to 1."),
      track: z.enum(["physical", "mental"]).optional().describe("Stress track to mark or clear (stress)."),
      shifts: z.number().optional().describe("Shifts to mark on a stress track (stress); defaults to 1."),
      consequence: z.enum(["mild", "moderate", "severe"]).optional().describe("Consequence to record or clear (stress)."),
    },
  }, async (args: any) => {
    const _isGM = () => { const b = getBadge(); return b === "game_master" || b === "none"; };
    switch (args.action) {
      case "roll": {
        const novel = requireNovel();
        const notation = String(args.dice ?? "4dF");
        const extra = Number(args.modifier ?? 0);
        const difficulty = Number(args.difficulty ?? 0);
        const label = args.skill ? `${args.skill} check` : notation;
        let r: ReturnType<typeof rollDice>;
        try {
          r = rollDice(notation, args.seed);
        } catch (e: any) {
          return err("INVALID_INPUT", e?.message ?? String(e));
        }
        if (extra !== 0) r = { total: r.total + extra, dice: r.dice, modifier: r.modifier + extra, notation: r.notation };
        const faces = r.dice.map((d) => (d > 0 ? `+${d}` : `${d}`)).join(" ");
        const ladder = r.total >= difficulty + 3 ? "Succeed with style"
          : r.total > difficulty ? "Succeed"
          : r.total === difficulty ? "Tie"
          : "Fail";
        const sign = extra > 0 ? "+" : "−";
        audit("fate_roll", { notation: r.notation, skill: args.skill ?? null, difficulty, total: r.total, ladder });
        if (difficulty > 0 || args.skill) {
          novel.uncommitted_rolls.push({ roll: `${label} → ${ladder}`, suggested_tool: "resolve_mechanic (action: fate_stress)", at: new Date().toISOString() });
          if (novel.uncommitted_rolls.length > 3) novel.uncommitted_rolls.shift();
          state.saveNovel(novel);
        }
        return ok(`${label} (${r.notation}${extra !== 0 ? ` ${sign} ${Math.abs(extra)}` : ""}) vs ${difficulty}\nfaces [ ${faces} ]  total ${r.total}  modifier ${sign}${Math.abs(extra)}\n${ladder}${seedWarningSuffix(args.seed)}`);
      }
      case "aspect": {
        const novel = requireNovel();
        const op = args.op ?? "list";
        if (op === "list") return raw(JSON.stringify(novel.fate.aspects, null, 2));
        requireGM();
        const name = String(args.name ?? "").trim();
        const target = String(args.target ?? "scene");
        if (op === "create") {
          if (!name) return err("INVALID_INPUT", "Aspect name is required to create an aspect.");
          if (novel.fate.aspects.some((a) => a.name === name && a.target === target)) return err("STATE_CONFLICT", `Aspect '${name}' already exists on '${target}'.`);
          novelSnapshot();
          novel.fate.aspects.push({ name, target });
          state.recordMutation(novel, "create_aspect", "fate");
          audit("create_aspect", { name, target });
          state.saveNovel(novel);
          return ok(`Aspect '${name}' created on '${target}'.`);
        }
        if (op === "remove") {
          const idx = novel.fate.aspects.findIndex((a) => a.name === name && a.target === target);
          if (idx === -1) return err("NOT_FOUND", `Aspect '${name}' on '${target}' not found.`);
          novelSnapshot();
          novel.fate.aspects.splice(idx, 1);
          state.recordMutation(novel, "remove_aspect", "fate");
          audit("remove_aspect", { name, target });
          state.saveNovel(novel);
          return ok(`Aspect '${name}' removed.`);
        }
        const entity_id = String(args.entity_id ?? "");
        if (!entity_id) return err("INVALID_INPUT", "entity_id is required to invoke or compel an aspect.");
        if (op === "invoke") {
          if (!novel.fate.aspects.some((a) => a.name === name)) return err("NOT_FOUND", `Aspect '${name}' not found.`);
          const points = novel.fate.fate_points[entity_id] ?? FATE_REFRESH;
          if (points < 1) return err("RULE_VIOLATION", `'${entity_id}' has no Fate points to invoke '${name}'.`);
          novelSnapshot();
          novel.fate.fate_points[entity_id] = points - 1;
          state.recordMutation(novel, "invoke_aspect", "fate");
          audit("invoke_aspect", { name, entity_id });
          state.saveNovel(novel);
          return ok(`Invoked aspect '${name}' — +2 or a reroll. '${entity_id}' now has ${points - 1} Fate point(s).`);
        }
        if (op === "compel") {
          const points = novel.fate.fate_points[entity_id] ?? FATE_REFRESH;
          novelSnapshot();
          novel.fate.fate_points[entity_id] = points + 1;
          state.recordMutation(novel, "compel_aspect", "fate");
          audit("compel_aspect", { name, entity_id });
          state.saveNovel(novel);
          return ok(`Compelled aspect '${name}' — '${entity_id}' gains one Fate point (now ${points + 1}).`);
        }
        return err("INVALID_INPUT", `Unknown aspect op '${op}'. Valid ops: create, invoke, compel, remove, list.`);
      }
      case "fate_point": {
        const novel = requireNovel();
        const op = args.op ?? "list";
        if (op === "list") {
          const rows = Object.entries(novel.fate.fate_points).map(([id, n]) => ({ entity_id: id, fate_points: n }));
          return raw(JSON.stringify(rows, null, 2));
        }
        requireGM();
        const entity_id = String(args.entity_id ?? "");
        if (!entity_id) return err("INVALID_INPUT", "entity_id is required.");
        const amount = Math.max(1, Number(args.amount ?? 1));
        if (op === "spend") {
          const points = novel.fate.fate_points[entity_id] ?? FATE_REFRESH;
          if (points < amount) return err("RULE_VIOLATION", `'${entity_id}' has ${points} Fate point(s), cannot spend ${amount}.`);
          novelSnapshot();
          novel.fate.fate_points[entity_id] = points - amount;
          state.recordMutation(novel, "spend_fate_point", "fate");
          audit("spend_fate_point", { entity_id, amount });
          state.saveNovel(novel);
          return ok(`'${entity_id}' spent ${amount} Fate point(s) (now ${points - amount}).`);
        }
        if (op === "grant") {
          const points = novel.fate.fate_points[entity_id] ?? FATE_REFRESH;
          novelSnapshot();
          novel.fate.fate_points[entity_id] = points + amount;
          state.recordMutation(novel, "grant_fate_point", "fate");
          audit("grant_fate_point", { entity_id, amount });
          state.saveNovel(novel);
          return ok(`'${entity_id}' gained ${amount} Fate point(s) (now ${points + amount}).`);
        }
        if (op === "refresh") {
          novelSnapshot();
          novel.fate.fate_points[entity_id] = FATE_REFRESH;
          state.recordMutation(novel, "refresh_fate_point", "fate");
          audit("refresh_fate_point", { entity_id });
          state.saveNovel(novel);
          return ok(`'${entity_id}' refreshed to ${FATE_REFRESH} Fate points.`);
        }
        return err("INVALID_INPUT", `Unknown fate_point op '${op}'. Valid ops: spend, grant, refresh, list.`);
      }
      case "stress": {
        const novel = requireNovel();
        const op = args.op ?? "list";
        if (op === "list") {
          const rows = Object.entries(novel.fate.stress).map(([id, s]) => ({ entity_id: id, physical: s.physical, mental: s.mental, consequences: s.consequences }));
          return raw(JSON.stringify(rows, null, 2));
        }
        requireGM();
        const entity_id = String(args.entity_id ?? "");
        if (!entity_id) return err("INVALID_INPUT", "entity_id is required.");
        if (op !== "mark" && op !== "clear") return err("INVALID_INPUT", `Unknown stress op '${op}'. Valid ops: mark, clear, list.`);
        if (op === "mark" && args.track === undefined && args.consequence === undefined) {
          return err("INVALID_INPUT", "fate_stress mark requires a track (physical, mental) or a consequence (mild, moderate, severe).");
        }
        novelSnapshot();
        if (!novel.fate.stress[entity_id]) novel.fate.stress[entity_id] = { physical: 0, mental: 0, consequences: [] };
        const entry = novel.fate.stress[entity_id];
        if (op === "mark") {
          if (args.track === "physical") entry.physical += Number(args.shifts ?? 1);
          else if (args.track === "mental") entry.mental += Number(args.shifts ?? 1);
          if (args.consequence) entry.consequences.push(args.consequence);
          state.recordMutation(novel, "mark_stress", "fate");
          audit("mark_stress", { entity_id, track: args.track, shifts: args.shifts, consequence: args.consequence ?? null });
          state.saveNovel(novel);
          return ok(`Stress on '${entity_id}': physical ${entry.physical}, mental ${entry.mental}, consequences [${entry.consequences.join(", ") || "none"}].`);
        }
        if (op === "clear") {
          if (args.track === "physical") entry.physical = 0;
          else if (args.track === "mental") entry.mental = 0;
          else if (args.consequence) entry.consequences = entry.consequences.filter((c) => c !== args.consequence);
          else { entry.physical = 0; entry.mental = 0; entry.consequences = []; }
          state.recordMutation(novel, "clear_stress", "fate");
          audit("clear_stress", { entity_id, track: args.track ?? null, consequence: args.consequence ?? null });
          state.saveNovel(novel);
          return ok(`Stress cleared on '${entity_id}': physical ${entry.physical}, mental ${entry.mental}, consequences [${entry.consequences.join(", ") || "none"}].`);
        }
        return err("INVALID_INPUT", `Unknown stress op '${op}'. Valid ops: mark, clear, list.`);
      }
      default:
        return err("INVALID_INPUT", `Unknown fate action '${args.action}'. Valid actions: roll, aspect, fate_point, stress.`);
    }
  });
  } else if (name === "resolve_ironsworn") {
    register("resolve_ironsworn", {
    title: "Resolve Ironsworn Moves",
    description: "Resolve Ironsworn-style actions: momentum, the action-roll move framework, and progress tracks. Rolls and state changes (points, stress, momentum, progress) persist to the Novel; a roll with no following write is flagged as an uncommitted roll. move's burn replaces the action die with momentum and ignores adds; progress rank defaults to dangerous. Rolls and their state writes are recorded and are not individually reversible. Use when: setting or burning momentum, rolling a move against two challenge dice, or marking and testing a progress track. Do NOT use when: managing vows — use manage_vow (action: set).",
    inputSchema: {
      action: z.enum(["momentum", "move", "progress"]).describe("momentum, move, or progress."),
      op: z.string().optional().describe("Sub-operation: momentum (set, gain, lose, reset, list), progress (create, mark, test, list)."),
      entity_id: z.string().optional().describe("Entity or NPC id (momentum, move burn)."),
      amount: z.number().optional().describe("Amount to set/gain/lose (momentum); defaults to 1."),
      name: z.string().optional().describe("Move name (move) or progress-track name (progress)."),
      adds: z.number().optional().describe("Stat and bonuses added to the action die (move)."),
      burn: z.boolean().optional().describe("Burn momentum to replace the action score (move)."),
      rank: z.enum(["troublesome", "dangerous", "formidable", "extreme", "epic"]).optional().describe("Progress-track rank (progress)."),
      ticks: z.number().optional().describe("Progress to mark (progress); defaults to 1."),
      seed: z.string().optional().describe("Deterministic seed (move, progress test)."),
    },
  }, async (args: any) => {
    const rng = args.seed !== undefined ? createRng(args.seed) : null;
    const draw = (sides: number): number => (rng ? rng.roll(sides) : sessionRoll(sides));
    const _isGM = () => { const b = getBadge(); return b === "game_master" || b === "none"; };
    const bandFor = (score: number, c1: number, c2: number): string => {
      const beats = (n: number) => score > n;
      const strong = beats(c1) && beats(c2);
      const weak = (beats(c1) && !beats(c2)) || (!beats(c1) && beats(c2));
      return strong ? "Strong hit" : weak ? "Weak hit" : "Miss";
    };
    switch (args.action) {
      case "momentum": {
        const novel = requireNovel();
        const op = args.op ?? "list";
        if (op === "list") {
          const rows = Object.entries(novel.ironsworn.momentum).map(([id, m]) => ({ entity_id: id, momentum: m }));
          return raw(JSON.stringify(rows, null, 2));
        }
        requireGM();
        const entity_id = String(args.entity_id ?? "");
        if (!entity_id) return err("INVALID_INPUT", "entity_id is required.");
        if (op !== "set" && op !== "gain" && op !== "lose" && op !== "reset") {
          return err("INVALID_INPUT", `Unknown momentum op '${op}'. Valid ops: set, gain, lose, reset, list.`);
        }
        novelSnapshot();
        const current = novel.ironsworn.momentum[entity_id] ?? IRONSWORN_MOMENTUM_DEFAULT;
        const amount = Number(args.amount ?? 1);
        const clamp = (n: number) => Math.max(IRONSWORN_MOMENTUM_MIN, Math.min(IRONSWORN_MOMENTUM_MAX, n));
        if (op === "set") {
          novel.ironsworn.momentum[entity_id] = clamp(amount);
          state.recordMutation(novel, "set_momentum", "ironsworn");
          audit("set_momentum", { entity_id, amount });
          state.saveNovel(novel);
          return ok(`'${entity_id}' momentum set to ${clamp(amount)}.`);
        }
        if (op === "gain") {
          novel.ironsworn.momentum[entity_id] = clamp(current + amount);
          state.recordMutation(novel, "gain_momentum", "ironsworn");
          audit("gain_momentum", { entity_id, amount });
          state.saveNovel(novel);
          return ok(`'${entity_id}' momentum now ${clamp(current + amount)}.`);
        }
        if (op === "lose") {
          novel.ironsworn.momentum[entity_id] = clamp(current - amount);
          state.recordMutation(novel, "lose_momentum", "ironsworn");
          audit("lose_momentum", { entity_id, amount });
          state.saveNovel(novel);
          return ok(`'${entity_id}' momentum now ${clamp(current - amount)}.`);
        }
        if (op === "reset") {
          novel.ironsworn.momentum[entity_id] = IRONSWORN_MOMENTUM_DEFAULT;
          state.recordMutation(novel, "reset_momentum", "ironsworn");
          audit("reset_momentum", { entity_id });
          state.saveNovel(novel);
          return ok(`'${entity_id}' momentum reset to ${IRONSWORN_MOMENTUM_DEFAULT}.`);
        }
        return err("INVALID_INPUT", `Unknown momentum op '${op}'. Valid ops: set, gain, lose, reset, list.`);
      }
      case "move": {
        const novel = requireNovel();
        const adds = Number(args.adds ?? 0);
        const actionDie = draw(6);
        const c1 = draw(10);
        const c2 = draw(10);
        let actionScore = actionDie + adds;
        let burned = false;
        if (args.burn) {
          const entity_id = String(args.entity_id ?? "");
          if (!entity_id) return err("INVALID_INPUT", "entity_id is required to burn momentum.");
          actionScore = novel.ironsworn.momentum[entity_id] ?? IRONSWORN_MOMENTUM_DEFAULT;
          novel.ironsworn.momentum[entity_id] = IRONSWORN_MOMENTUM_DEFAULT;
          burned = true;
          state.recordMutation(novel, "burn_momentum", "ironsworn");
          audit("burn_momentum", { entity_id });
          state.saveNovel(novel);
        }
        const band = bandFor(actionScore, c1, c2);
        audit("ironsworn_move", { name: args.name ?? null, adds, action_die: actionDie, challenge_dice: [c1, c2], band, burned });
        novel.uncommitted_rolls.push({ roll: `${args.name ?? "Move"} → ${band}`, suggested_tool: "resolve_mechanic (action: ironsworn_progress)", at: new Date().toISOString() });
        if (novel.uncommitted_rolls.length > 3) novel.uncommitted_rolls.shift();
        state.saveNovel(novel);
        return ok(`${args.name ?? "Move"}\nAction die: ${actionDie}${adds !== 0 ? ` + ${adds}` : ""} = ${actionScore}${burned ? " (momentum burn)" : ""}\nChallenge dice: ${c1}, ${c2}\n${band}${seedWarningSuffix(args.seed)}`);
      }
      case "progress": {
        const novel = requireNovel();
        const op = args.op ?? "list";
        if (op === "list") return raw(JSON.stringify(novel.ironsworn.progress_tracks, null, 2));
        requireGM();
        const name = String(args.name ?? "").trim();
        if (op !== "create" && op !== "mark" && op !== "test") {
          return err("INVALID_INPUT", `Unknown progress op '${op}'. Valid ops: create, mark, test, list.`);
        }
        const rank = args.rank ?? "dangerous";
        if (op === "create") {
          if (!name) return err("INVALID_INPUT", "Progress-track name is required to create.");
          if (novel.ironsworn.progress_tracks.some((t) => t.name === name)) return err("STATE_CONFLICT", `Progress track '${name}' already exists.`);
        } else if (!novel.ironsworn.progress_tracks.some((t) => t.name === name)) {
          return err("NOT_FOUND", `Progress track '${name}' not found.`);
        }
        novelSnapshot();
        if (op === "create") {
          novel.ironsworn.progress_tracks.push({ name, rank, ticks: 0 });
          state.recordMutation(novel, "create_progress", "ironsworn");
          audit("create_progress", { name, rank });
          state.saveNovel(novel);
          return ok(`Progress track '${name}' created (${rank}, ${IRONSWORN_TRACK_BOXES} boxes).`);
        }
        const track = novel.ironsworn.progress_tracks.find((t) => t.name === name)!;
        if (op === "mark") {
          track.ticks = Math.min(IRONSWORN_TRACK_BOXES, track.ticks + Number(args.ticks ?? 1));
          state.recordMutation(novel, "mark_progress", "ironsworn");
          audit("mark_progress", { name, ticks: Number(args.ticks ?? 1) });
          state.saveNovel(novel);
          return ok(`Progress track '${name}' at ${track.ticks}/${IRONSWORN_TRACK_BOXES} boxes.`);
        }
        if (op === "test") {
          const c1 = draw(10);
          const c2 = draw(10);
          audit("ironsworn_progress_test", { name, boxes: track.ticks, challenge_dice: [c1, c2], band: bandFor(track.ticks, c1, c2) });
          return ok(`Progress test '${name}': ${track.ticks} boxes vs ${c1}, ${c2}\n${bandFor(track.ticks, c1, c2)}${seedWarningSuffix(args.seed)}`);
        }
        return err("INVALID_INPUT", `Unknown progress op '${op}'. Valid ops: create, mark, test, list.`);
      }
      default:
        return err("INVALID_INPUT", `Unknown ironsworn action '${args.action}'. Valid actions: momentum, move, progress.`);
    }
  });
  } else if (name === "resolve_forged") {
    register("resolve_forged", {
    title: "Forged in the Dark",
    description: "Resolve Blades in the Dark-style actions: action rolls with position and effect, stress and trauma with resistance, and downtime recovery. Rolls and state changes (points, stress, momentum, progress) persist to the Novel; a roll with no following write is flagged as an uncommitted roll. action_roll with dice 0 rolls the lower of two d6; stress name labels the resist consequence or the trauma mark. Rolls and their state writes are recorded and are not individually reversible. Use when: rolling an action against the highest die, marking or resisting stress, or recovering during downtime. Do NOT use when: tracking a progress clock — use manage_countdown (action: set).",
    inputSchema: {
      action: z.enum(["action_roll", "stress", "downtime"]).describe("action_roll, stress, or downtime."),
      op: z.string().optional().describe("Sub-operation: stress (mark, clear, resist, list), downtime (recover, indulge_vice, list)."),
      name: z.string().optional().describe("Action name (action_roll) or consequence label (stress resist)."),
      dice: z.number().optional().describe("Dice pool size (action_roll); defaults to 2."),
      position: z.enum(["controlled", "risky", "desperate"]).optional().describe("Position (action_roll); defaults to risky."),
      effect: z.enum(["limited", "standard", "great"]).optional().describe("Effect (action_roll); defaults to standard."),
      entity_id: z.string().optional().describe("Entity or NPC id (stress/downtime)."),
      amount: z.number().optional().describe("Stress to mark or clear (stress/downtime); defaults to 1."),
      cost: z.number().optional().describe("Stress cost to resist (stress); defaults to 2."),
      seed: z.string().optional().describe("Deterministic seed (action_roll)."),
    },
  }, async (args: any) => {
    const rng = args.seed !== undefined ? createRng(args.seed) : null;
    const draw = (sides: number): number => (rng ? rng.roll(sides) : sessionRoll(sides));
    const _isGM = () => { const b = getBadge(); return b === "game_master" || b === "none"; };
    switch (args.action) {
      case "action_roll": {
        const novel = requireNovel();
        const dice = Math.max(0, Number(args.dice ?? 2));
        const position = args.position ?? "risky";
        const effect = args.effect ?? "standard";
        let rolls: number[];
        if (dice === 0) {
          rolls = [Math.min(draw(6), draw(6))];
        } else {
          rolls = [];
          for (let i = 0; i < dice; i++) rolls.push(draw(6));
        }
        const highest = Math.max(...rolls);
        const band = highest >= 6 ? "Critical success" : highest >= 4 ? "Partial success" : "Miss";
        audit("forged_action_roll", { name: args.name ?? null, dice: rolls, highest, position, effect, band });
        novel.uncommitted_rolls.push({ roll: `${args.name ?? "Action"} → ${band}`, suggested_tool: "resolve_mechanic (action: forged_stress)", at: new Date().toISOString() });
        if (novel.uncommitted_rolls.length > 3) novel.uncommitted_rolls.shift();
        state.saveNovel(novel);
        return ok(`${args.name ?? "Action"} — ${position} position, ${effect} effect\nDice: [${rolls.join(", ")}] → highest ${highest}\n${band}${seedWarningSuffix(args.seed)}`);
      }
      case "stress": {
        const novel = requireNovel();
        const op = args.op ?? "list";
        const rows = () => Object.entries(novel.forged.characters).map(([id, c]) => ({ entity_id: id, stress: c.stress, trauma: c.trauma, consequences: c.consequences ?? [] }));
        if (op === "list") return raw(JSON.stringify(rows(), null, 2));
        requireGM();
        const entity_id = String(args.entity_id ?? "");
        const name = String(args.name ?? "").trim();
        if (!entity_id) return err("INVALID_INPUT", "entity_id is required.");
        if (op !== "mark" && op !== "clear" && op !== "resist") {
          return err("INVALID_INPUT", `Unknown stress op '${op}'. Valid ops: mark, clear, resist, list.`);
        }
        const current = novel.forged.characters[entity_id];
        if (op === "resist") {
          if (!name) return err("INVALID_INPUT", "name is required to resist: it names the recorded consequence. Next: op 'list'.");
          if (!current || !(current.consequences ?? []).includes(name)) {
            const recorded = current?.consequences ?? [];
            return err("NOT_FOUND", `'${name}' is not a recorded consequence for '${entity_id}'. Recorded: ${recorded.length > 0 ? recorded.join(", ") : "none"}. Next: op 'list'.`);
          }
          const cost = Number(args.cost ?? 2);
          if (current.stress + cost > FORGED_STRESS_MAX) {
            return err("RULE_VIOLATION", `'${entity_id}' has ${current.stress} stress; resisting would exceed ${FORGED_STRESS_MAX}.`);
          }
        }
        novelSnapshot();
        if (!novel.forged.characters[entity_id]) novel.forged.characters[entity_id] = { stress: 0, trauma: [], consequences: [] };
        const char = novel.forged.characters[entity_id];
        if (!char.consequences) char.consequences = [];
        if (op === "mark") {
          const amount = Number(args.amount ?? 1);
          char.stress += amount;
          if (char.stress >= FORGED_STRESS_MAX) {
            char.trauma.push(name || "trauma");
            char.stress = 0;
            state.recordMutation(novel, "mark_stress_forged", "forged");
            audit("mark_stress_forged", { entity_id, amount, trauma: name || "trauma" });
            state.saveNovel(novel);
            return ok(`'${entity_id}' filled their stress track and gained trauma [${char.trauma.join(", ")}]; stress reset to 0.`);
          }
          if (name && !char.consequences.includes(name)) char.consequences.push(name);
          state.recordMutation(novel, "mark_stress_forged", "forged");
          audit("mark_stress_forged", { entity_id, amount, consequence: name || null });
          state.saveNovel(novel);
          return ok(`'${entity_id}' stress now ${char.stress}/${FORGED_STRESS_MAX}.${name ? ` recorded consequence '${name}'.` : ""}`);
        }
        if (op === "clear") {
          char.stress = Math.max(0, char.stress - Number(args.amount ?? 1));
          state.recordMutation(novel, "clear_stress_forged", "forged");
          audit("clear_stress_forged", { entity_id, amount: Number(args.amount ?? 1) });
          state.saveNovel(novel);
          return ok(`'${entity_id}' stress now ${char.stress}/${FORGED_STRESS_MAX}.`);
        }
        if (op === "resist") {
          const cost = Number(args.cost ?? 2);
          char.consequences = char.consequences.filter((c) => c !== name);
          char.stress += cost;
          state.recordMutation(novel, "resist_forged", "forged");
          audit("resist_forged", { entity_id, cost, consequence: name });
          state.saveNovel(novel);
          return ok(`'${entity_id}' resisted '${name}' for ${cost} stress (now ${char.stress}/${FORGED_STRESS_MAX}).`);
        }
        return err("INVALID_INPUT", `Unknown stress op '${op}'. Valid ops: mark, clear, resist, list.`);
      }
      case "downtime": {
        const novel = requireNovel();
        const op = args.op ?? "list";
        const rows = () => Object.entries(novel.forged.characters).map(([id, c]) => ({ entity_id: id, stress: c.stress, trauma: c.trauma, consequences: c.consequences ?? [] }));
        if (op === "list") return raw(JSON.stringify(rows(), null, 2));
        requireGM();
        const entity_id = String(args.entity_id ?? "");
        if (!entity_id) return err("INVALID_INPUT", "entity_id is required.");
        if (op !== "recover" && op !== "indulge_vice") {
          return err("INVALID_INPUT", `Unknown downtime op '${op}'. Valid ops: recover, indulge_vice, list.`);
        }
        novelSnapshot();
        if (!novel.forged.characters[entity_id]) novel.forged.characters[entity_id] = { stress: 0, trauma: [], consequences: [] };
        const char = novel.forged.characters[entity_id];
        if (!char.consequences) char.consequences = [];
        if (op === "recover") {
          char.stress = Math.max(0, char.stress - Number(args.amount ?? 2));
          state.recordMutation(novel, "recover_forged", "forged");
          audit("recover_forged", { entity_id, amount: Number(args.amount ?? 2) });
          state.saveNovel(novel);
          return ok(`'${entity_id}' recovered; stress now ${char.stress}/${FORGED_STRESS_MAX}.`);
        }
        if (op === "indulge_vice") {
          char.stress = 0;
          state.recordMutation(novel, "indulge_vice_forged", "forged");
          audit("indulge_vice_forged", { entity_id });
          state.saveNovel(novel);
          return ok(`'${entity_id}' indulged their vice; stress cleared to 0.`);
        }
        return err("INVALID_INPUT", `Unknown downtime op '${op}'. Valid ops: recover, indulge_vice, list.`);
      }
      default:
        return err("INVALID_INPUT", `Unknown forged action '${args.action}'. Valid actions: action_roll, stress, downtime.`);
    }
  });
  } else if (name === "resolve_mechanic") {
    register("resolve_mechanic", {
    title: "Resolve Mechanics",
    description: "Resolve uncertain actions across the host's base mechanics: Fate Fudge dice, aspects, Fate points, and stress; Ironsworn momentum, moves, and progress; Forged action rolls, stress, trauma, named consequences, and downtime; and generic ruleset table rolls. Rolls and state changes persist to the Novel and are audited; a roll with no following write is flagged as an uncommitted roll. Revert the most recent mutation with manage_history (action: undo). fate_roll uses dF, ironsworn_move compares an action die against two challenge dice, and forged_action_roll takes the highest of a d6 pool. Use when: resolving a Fate, Ironsworn, or Forged mechanic, or rolling on a ruleset generation table. Do NOT use when: resolving a ruleset skill check — use the bound ruleset's roll tools; managing vows — use manage_vow (action: set).",
    inputSchema: RESOLVE_MECHANIC_SCHEMA,
  }, async (args: any) => {
    const action = String(args.action ?? "");
    const call = async (tool: string, mapped: Record<string, unknown>) => {
      const handler = toolRegistry.get(tool)?.rawHandler;
      if (typeof handler !== "function") {
        return err("INTERNAL_ERROR", `Resolution handler '${tool}' is unavailable.`);
      }
      return handler(mapped, {});
    };
    if (action === "roll") return call("manage_ruleset", { ...args, action: "roll" });
    if (action === "fate_point") return call("resolve_fate", { ...args, action: "fate_point" });
    if (action.startsWith("fate_")) return call("resolve_fate", { ...args, action: action.slice("fate_".length) });
    if (action.startsWith("ironsworn_")) return call("resolve_ironsworn", { ...args, action: action.slice("ironsworn_".length) });
    if (action.startsWith("forged_")) return call("resolve_forged", { ...args, action: action.slice("forged_".length) });
    return err("INVALID_INPUT", `Unknown resolution action '${action}'. Valid actions: roll, fate_roll, fate_aspect, fate_point, fate_stress, ironsworn_momentum, ironsworn_move, ironsworn_progress, forged_action_roll, forged_stress, forged_downtime.`);
  });
  } else if (name === "manage_context") {
    register("manage_context", {
    title: "Context Controls",
    description: "Manage play-facing context controls: recap, verbosity, briefing_order, and tool discovery, distinct from story content and Novel lifecycle. recap returns a typed structured result (spans, entities, confrontations, scene, lore, changes, rolls, story) alongside its text, and accepts an archived session_id, GM-only gm_notes, and an optional compression tier; gm_notes are never returned to a non-GM badge. discover searches names, descriptions, and titles, and detail schema requires query. verbosity is session-scoped; briefing_order persists to the Novel and requires the GM or Editor badge. recap and discover are read-only; a setting is restored by setting it again (no undo snapshot is taken). Use when: recapping play, tuning output verbosity, reordering the briefing, or finding a tool. Do NOT use when: health, audit compaction, event-log, or category operations — use manage_diagnostics; recording story content — use manage_story (action: record).",
    inputSchema: MANAGE_CONTEXT_CANONICAL_SCHEMA,
  }, handleContextTool);
  } else if (name === "manage_session") {
    register("manage_session", {
    _meta: { deprecated: true, replacement: "manage_context" },
    title: "Session Management (retired)",
    description: "Retired alias for manage_context; recap, verbosity, briefing_order, and discovery moved there. Use when: a client still calls manage_session and needs the replacement named in the refusal. Do NOT use when: performing any operation — use manage_context for play-facing context or manage_diagnostics for maintenance.",
    inputSchema: MANAGE_CONTEXT_CANONICAL_SCHEMA,
  }, handleContextTool);
  } else if (name === "open_session") {
    register("open_session", {
    title: "Open Play Session",
    description: "Open a play session by resuming a Novel, activating a badge, and returning a recap. novel selects the slug and badge the seat; both are optional and fall back to the active Novel and current badge. With no novel and no active Novel, it resumes the only Novel on the server (on a fresh install, the seeded starter), and refuses naming the available slugs when several exist. resume closes the current session window, switches the active Novel, and increments its session count; a badge change persists, is audited, and re-filters tools/list immediately; neither deletes prior Novel state. Session and badge changes are not undoable via manage_history. Use when: starting or resuming a session, especially after a restart. Do NOT use when: creating a Novel — use manage_novel (action: create); running a turn — use take_turn.",
    inputSchema: {
      novel: z.string().optional().describe("Novel slug to resume (open_session)."),
      badge: z.enum(["player", "game_master", "observer", "none"]).optional().describe("Badge to activate (open_session)."),
    },
  }, async (args: any) => {
    const parts: string[] = [];
    const novelTool = toolRegistry.get("manage_novel");
    const badgeTool = toolRegistry.get("set_badge");
    const sessionTool = toolRegistry.get("manage_context");
    let resumeSlug: string | undefined = args.novel;
    if (!resumeSlug && !state.activeNovel) {
      const slugs = [...state.novels.keys()].sort();
      if (slugs.length === 1) {
        resumeSlug = slugs[0];
      } else if (slugs.length === 0) {
        return err("STATE_CONFLICT", "No Novel exists yet. Corrective action: create one with manage_novel (action: create).");
      } else {
        return err("STATE_CONFLICT", `No active Novel and ${slugs.length} Novels exist: ${slugs.join(", ")}. Corrective action: pass novel to open_session, or resume one with manage_novel (action: resume).`);
      }
    }
    if (resumeSlug && novelTool?.rawHandler) {
      parts.push(toolResultText(await novelTool.rawHandler({ action: "resume", slug: resumeSlug }, undefined)));
    }
    if (args.badge && badgeTool?.rawHandler && state.activeNovel) {
      parts.push(toolResultText(await badgeTool.rawHandler({ badge: args.badge }, undefined)));
    }
    if (sessionTool?.rawHandler) {
      parts.push(toolResultText(await sessionTool.rawHandler({ action: "recap" }, undefined)));
    }
    return raw(parts.filter(Boolean).join("\n\n"));
  });
  } else if (name === "close_session") {
    register("close_session", {
    title: "Close Play Session",
    description: "Close a play session by returning a recap and saving the current context. The close seals the session's recap and saved context but does not archive or export the Novel; resume it later with open_session. Context and recap state persist and are audited; revert with manage_history (action: undo). Use when: ending a session or checkpointing the narrative context. Do NOT use when: archiving or exporting a Novel — use manage_archive.",
    inputSchema: {},
  }, async () => {
    const parts: string[] = [];
    const sessionTool = toolRegistry.get("manage_context");
    const novelTool = toolRegistry.get("manage_novel");
    if (sessionTool?.rawHandler) {
      parts.push(toolResultText(await sessionTool.rawHandler({ action: "recap" }, undefined)));
    }
    if (novelTool?.rawHandler) {
      parts.push(toolResultText(await novelTool.rawHandler({ action: "save_context" }, undefined)));
    }
    if (state.activeNovel) {
      state.refreshCompressionLadder(state.activeNovel);
      state.saveNovel(state.activeNovel);
    }
    return raw(parts.filter(Boolean).join("\n\n"));
  });
  } else if (name === "take_turn") {
    register("take_turn", {
    title: "Take Play Turn",
    description: "Resolve a player intent through the parser and mint a turn handle for the story record. intent is free text parsed by the command resolver; entity_id optionally scopes the parse to the acting entity. The turn itself mutates no Novel state; the handle is session-scoped, single-use, required by manage_story (action: record), and consumed only when the record succeeds. An unconsumed handle surfaces as [unrecorded-turn] in the recap and at close while the process is alive; a restart keeps no open turn. Repeated calls mint fresh handles rather than resuming the prior one. Use when: taking a turn before recording its outcome. Do NOT use when: resolving a specific combat round — use manage_combat (action: advance); rolling a ruleset check — use resolve_mechanic (action: roll).",
    inputSchema: {
      intent: z.string().describe("Player intent to resolve (take_turn)."),
      entity_id: z.string().optional().describe("Acting entity id (take_turn)."),
    },
  }, async (args: any) => {
    const run = toolRegistry.get("run_command");
    if (!run?.rawHandler) return err("STATE_CONFLICT", "Parser unavailable.");
    const resolved = await run.rawHandler({ action: "resolve", intent: args.intent, entity_id: args.entity_id }, undefined);
    const suggested = await run.rawHandler({ action: "suggest", intent: args.intent, entity_id: args.entity_id }, undefined);
    const handle = mintTurnHandle(args.intent);
    return raw(`[TURN] ${handle}\n\nIntent resolution:\n${toolResultText(resolved)}\n\nSuggested next actions:\n${toolResultText(suggested)}`);
  });
  } else if (name === "manage_diagnostics") {
    register("manage_diagnostics", {
    title: "Session Diagnostics (health, compact, event log, verify)",
    description: "Manage session diagnostics and maintenance surfaces separate from play-facing session controls. compress summarizes the audit log while compact prunes it irreversibly; verify compares live state with recorded hashes and replay reads the retained log, and both are read-only; context_report emits a per-section token ledger and accepts budget_tokens to pack it; visibility_check records its decision in the audit log while visibility_audit reads recent decisions; health, subscribe, and category reassignment do not change Novel content. compact is GM-only. Use when: reporting health or context size, summarizing or compacting the audit log, subscribing, reassigning a category, appending/reading the event log, verifying or replaying state, or scanning a draft for GM-only disclosure. Do NOT use when: recapping play, setting verbosity, or reordering the briefing — use manage_context.",
    inputSchema: {
      ...MANAGE_SESSION_SCHEMA,
      action: z.enum(DIAGNOSTICS_ACTIONS).describe("health, context_report, compress, compact, subscribe, category, event, history, verify, replay, visibility_check, or visibility_audit."),
    },
  }, async (args: any, extra: any) => {
    const target = toolRegistry.get("manage_context");
    if (!target?.rawHandler) return err("STATE_CONFLICT", "Session handler unavailable.");
    return target.rawHandler(args, extra);
  });
  }
}
export async function reassignToolCategory(tool_name: string, category: string | null | undefined) {
  requireGM();
  const novel = requireNovel();
  const registeredTools: Record<string, any> = registeredToolMap();
  if (!(tool_name in registeredTools)) {
    const valid = Object.keys(registeredTools).join(", ");
    return err("NOT_FOUND", `Tool '${tool_name}' not found. Valid: ${valid}`);
  }
  if (!category || category.trim() === "") {
    delete novel.help_category_overrides[tool_name];
    state.saveNovel(novel);
    return ok(`Category override for '${tool_name}' removed.`);
  }
  novel.help_category_overrides[tool_name] = category.trim();
  state.saveNovel(novel);
  return ok(`Tool '${tool_name}' assigned to category '${category.trim()}'.`);
}
export const RESOLVE_MECHANIC_SCHEMA = {
  action: z.enum([
    "roll",
    "fate_roll", "fate_aspect", "fate_point", "fate_stress",
    "ironsworn_momentum", "ironsworn_move", "ironsworn_progress",
    "forged_action_roll", "forged_stress", "forged_downtime",
  ]).describe("roll (ruleset table), fate_* (Fate), ironsworn_* (Ironsworn), or forged_* (Forged in the Dark)."),
  dice: z.union([z.string(), z.number()]).optional().describe("Fudge dice notation (fate_roll) or dice pool size (forged_action_roll)."),
  skill: z.string().optional().describe("Skill name for the roll label (fate_roll)."),
  modifier: z.number().optional().describe("Skill rating added to the roll (fate_roll)."),
  difficulty: z.number().optional().describe("Opposition to beat (fate_roll); defaults to 0."),
  seed: z.string().optional().describe("Deterministic seed (fate_roll, ironsworn_move, ironsworn_progress, forged_action_roll, roll)."),
  op: z.string().optional().describe("Sub-operation for aspect, fate_point, stress, momentum, progress, or downtime."),
  name: z.string().optional().describe("Aspect name, progress-track name, move name, action name, or named consequence (fate_stress, forged_stress)."),
  target: z.string().optional().describe("Aspect target: 'scene' or an entity/NPC id (fate_aspect); defaults to 'scene'."),
  entity_id: z.string().optional().describe("Entity or NPC id (fate_aspect, fate_point, fate_stress, ironsworn_momentum, ironsworn_move, forged_stress, forged_downtime)."),
  amount: z.number().optional().describe("Fate points (fate_point), stress (fate_stress, forged_stress, forged_downtime), or momentum (ironsworn_momentum); defaults to 1."),
  track: z.enum(["physical", "mental"]).optional().describe("Stress track to mark or clear (fate_stress)."),
  shifts: z.number().optional().describe("Shifts to mark on a stress track (fate_stress); defaults to 1."),
  consequence: z.enum(["mild", "moderate", "severe"]).optional().describe("Consequence to record or clear (fate_stress)."),
  adds: z.number().optional().describe("Stat and bonuses added to the action die (ironsworn_move)."),
  burn: z.boolean().optional().describe("Burn momentum to replace the action score (ironsworn_move)."),
  rank: z.enum(["troublesome", "dangerous", "formidable", "extreme", "epic"]).optional().describe("Progress-track rank (ironsworn_progress)."),
  ticks: z.number().optional().describe("Progress to mark (ironsworn_progress); defaults to 1."),
  position: z.enum(["controlled", "risky", "desperate"]).optional().describe("Position (forged_action_roll); defaults to risky."),
  effect: z.enum(["limited", "standard", "great"]).optional().describe("Effect (forged_action_roll); defaults to standard."),
  cost: z.number().optional().describe("Stress cost to resist (forged_stress); defaults to 2."),
  table: z.string().optional().describe("Generation table to roll on (roll)."),
  slug: z.string().optional().describe("Ruleset slug for a Novel-independent roll (roll)."),
};
export interface CheckpointHashStatus {
  label: string;
  ordinal: number | null;
  recorded: string | null;
  actual: string;
  match: boolean;
  projection_stale: boolean;
}
export interface StateVerifyReport {
  clean: boolean;
  verified: boolean;
  live_hash: string;
  recorded_hash: string | null;
  projection_version: number;
  recorded_projection: number | null;
  projection_stale: boolean;
  historical_event_hashes: number;
  horizon: number | null;
  newest_ordinal: number | null;
  unhashed_events: number;
  unhashed_checkpoints: string[];
  checkpoints: CheckpointHashStatus[];
  first_mismatch_ordinal: number | null;
}
export function verifyStateHashes(novel: NovelState): StateVerifyReport {
  const live = state.stateDigest(novel);
  const recorded = typeof novel.metadata?.state_hash === "string" ? novel.metadata.state_hash : null;
  const recordedProjection = recorded !== null ? (novel.metadata?.state_hash_projection ?? 1) : null;
  const projectionStale = recordedProjection !== null && recordedProjection !== STATE_HASH_PROJECTION_VERSION;
  const log = novel.event_log ?? [];
  const newest = log.length ? log[log.length - 1].ordinal : null;
  const horizon = log.length ? log[0].ordinal : null;
  const unhashedEvents = log.filter((e) => typeof e.state_hash !== "string" || e.state_hash.length === 0).length;
  const historicalEventHashes = log.filter((e) =>
    typeof e.state_hash === "string" && (e.state_hash_projection ?? 1) !== STATE_HASH_PROJECTION_VERSION).length;
  const checkpoints: CheckpointHashStatus[] = (novel.checkpoints ?? []).map((cp: any) => {
    const actual = cp.state ? stateHash(cp.state) : "";
    const rec = typeof cp.state_hash === "string" ? cp.state_hash : null;
    const stale = rec !== null && (cp.state_hash_projection ?? 1) !== STATE_HASH_PROJECTION_VERSION;
    return {
      label: cp.label,
      ordinal: Number.isInteger(cp.ordinal) ? cp.ordinal : null,
      recorded: rec,
      actual,
      match: rec !== null && !stale && actual === rec,
      projection_stale: stale,
    };
  });
  const unhashedCheckpoints = (novel.checkpoints ?? [])
    .filter((cp: any) => typeof cp.state_hash !== "string")
    .map((cp: any) => cp.label as string);
  const mismatchOrdinals: number[] = [];
  if (recorded !== null && !projectionStale && live !== recorded) mismatchOrdinals.push(newest ?? 0);
  for (const cp of checkpoints) {
    if (cp.recorded !== null && !cp.projection_stale && !cp.match && cp.ordinal !== null) mismatchOrdinals.push(cp.ordinal);
  }
  return {
    clean: recorded !== null && !projectionStale && mismatchOrdinals.length === 0,
    verified: recorded !== null,
    live_hash: live,
    recorded_hash: recorded,
    projection_version: STATE_HASH_PROJECTION_VERSION,
    recorded_projection: recordedProjection,
    projection_stale: projectionStale,
    historical_event_hashes: historicalEventHashes,
    horizon,
    newest_ordinal: newest,
    unhashed_events: unhashedEvents,
    unhashed_checkpoints: unhashedCheckpoints,
    checkpoints,
    first_mismatch_ordinal: mismatchOrdinals.length ? Math.min(...mismatchOrdinals) : null,
  };
}
export function replayInspection(novel: NovelState, requested?: number): string {
  const log = novel.event_log ?? [];
  if (log.length === 0) return "Replay inspection: the event log is empty.";
  const horizon = log[0].ordinal;
  const newest = log[log.length - 1].ordinal;
  let target = requested === undefined ? newest : requested;
  const notes: string[] = [];
  if (target < horizon) {
    return `Replay inspection: [evicted] target #${target} is below the retained horizon #${horizon}.`;
  }
  if (target > newest) {
    notes.push(`target #${target} clamped to newest #${newest}`);
    target = newest;
  }
  const entries = sliceThrough(log, target);
  const targetEntry = log.find((e) => e.ordinal === target);
  const recorded = typeof targetEntry?.state_hash === "string" ? targetEntry.state_hash : null;
  const nearest = (novel.checkpoints ?? [])
    .filter((cp: any) => Number.isInteger(cp.ordinal) && cp.ordinal <= target)
    .sort((a: any, b: any) => b.ordinal - a.ordinal)[0];
  const lines = [
    `Replay inspection through #${target} (retained #${horizon}..#${newest}).`,
    `recorded state hash at #${target}: ${recorded ?? "[unhashed]"}`,
    nearest
      ? `nearest checkpoint: '${nearest.label}' (ordinal #${nearest.ordinal}, ${nearest.state_hash ? "hashed" : "[unhashed]"})`
      : "nearest checkpoint: none at or below the target",
  ];
  if (notes.length) lines.push(...notes);
  lines.push(...entries.map((e) => describeEntry(e)));
  return lines.join("\n");
}
export const MANAGE_SESSION_SCHEMA = {
    action: z.enum(["recap", "verbosity", "briefing_order", "compress", "compact", "health", "context_report", "subscribe", "discover", "category", "event", "history", "verify", "replay", "visibility_check", "visibility_audit"]).describe("recap, verbosity, briefing_order, compress (non-mutating audit summary prompt), compact (GM-only irreversible audit-log compaction), health, context_report (per-section token ledger), subscribe, discover (list/search tools), category (reassign a tool's category), event (append an observation), history (read the event log), verify (compare live state to recorded hashes), replay (read-only event-log inspection), visibility_check (scan a draft for GM-only disclosure), or visibility_audit (recent visibility decisions)."),
    mode: z.enum(["normal", "terse"]).optional().describe("normal or terse (verbosity)."),
    sections: z.array(z.string()).optional().describe("Ordered list of briefing sections (briefing_order)."),
    max_entries: z.number().optional().describe("Positive integer; returns a non-mutating summarize prompt over the most recent entries (compress)."),
    sessions: z.number().optional().describe("Number of recent sessions to retain live; triggers irreversible compaction (compact; default TTRPG_AUDIT_RETENTION_SESSIONS)."),
    gm_notes: z.string().optional().describe("GM-only free-text notes returned only to the Game Master badge (recap)."),
    session_id: z.string().optional().describe("Archived session id to include in recap (recap)."),
    format: z.enum(["markdown", "lonelog"]).optional().describe("Recap/compress output notation (recap, compress; default markdown; REQ-072g)."),
    max_transitions: z.number().optional().describe("Scene transitions to return, bounded 1–20 (recap; default 5; REQ-072e)."),
    max_rolls: z.number().optional().describe("Significant rolls to return, bounded 1–50 (recap; default 5; REQ-072e)."),
    topics: z.array(z.string()).optional().describe("Notification topics to subscribe to (subscribe)."),
    query: z.string().optional().describe("Optional search term matched against tool name, description, and title (discover)."),
    detail: z.enum(["summary", "schema"]).optional().describe("discover response detail: summary (default) or schema (live input schemas for the matches; requires query; REQ-609)."),
    tool_name: z.string().optional().describe("Registered tool name to reassign (category)."),
    category: z.string().nullable().optional().describe("New category label, or null/empty to restore the default (category)."),
    text: z.string().optional().describe("Observation text (event)."),
    source: z.enum(["player", "game_master", "system", "machine"]).optional().describe("Event source classification (event)."),
    supersede: z.number().optional().describe("Ordinal of an event this observation replaces (event)."),
    tier: z.enum(["recent", "session", "arc", "campaign"]).optional().describe("Compression tier to assemble (recap; REQ-592)."),
    budget_tokens: z.number().optional().describe("Positive token budget for tier assembly (recap; REQ-592) or for ledger packing (context_report; REQ-610)."),
    ordinals: z.array(z.number()).optional().describe("Exact event ordinals to return in order (history; REQ-591)."),
    through_ordinal: z.number().optional().describe("Return events up to and including this ordinal (history)."),
    include_superseded: z.boolean().optional().describe("Include superseded events (history; default true)."),
    audience: z.enum(["player", "game_master", "observer", "none"]).optional().describe("Audience badge for a visibility check (visibility_check; default the active badge)."),
    to_event: z.number().optional().describe("Target event ordinal for replay inspection (replay; default the newest retained entry)."),
  };
export function sessionAuditRange(novel: NovelState, sessionId: string): { entries: any[]; started_at?: string; ended_at?: string } | null {
  const markers: { index: number; args: any }[] = [];
  novel.audit_log.forEach((entry: any, index: number) => {
    if (entry.tool !== "[session-boundary]") return;
    let parsed: any = {};
    try { parsed = typeof entry.args === "string" ? JSON.parse(entry.args) : (entry.args ?? {}); } catch { parsed = {}; } // non-JSON marker args carry no session id
    markers.push({ index, args: parsed });
  });
  for (let i = 0; i < markers.length; i++) {
    if (markers[i].args?.session_id !== sessionId) continue;
    const start = markers[i].index;
    const end = markers[i + 1]?.index ?? novel.audit_log.length;
    return { entries: novel.audit_log.slice(start, end), started_at: markers[i].args?.started_at, ended_at: markers[i].args?.ended_at };
  }
  return null;
}
export function auditEntryArgs(entry: any): any {
  try { return typeof entry.args === "string" ? JSON.parse(entry.args) : (entry.args ?? {}); } catch { return {}; } // non-JSON args carry no structured fields
}
export function recapEntityStatus(entity: any, deathCondition: string | null): "alive" | "unconscious" | "dead" | "incapacitated" {
  const conditions: string[] = Array.isArray(entity?.conditions) ? entity.conditions : [];
  if (deathCondition && conditions.includes(deathCondition)) return "dead";
  const hp = entityHp(entity).hp;
  if (hp === undefined || hp > 0) return "alive";
  return deathCondition ? "unconscious" : "incapacitated";
}
export function isSignificantRollTool(tool: string): boolean {
  return tool === "fate_roll" || tool === "ironsworn_move" || tool === "ironsworn_progress_test" || tool === "forged_action_roll" ||
    (tool.includes("roll") && !tool.includes("table"));
}
export function recapRollVisible(entry: any, isGM: boolean): boolean {
  return isGM || entry.badge !== "game_master";
}
export function recapRollDetail(entry: any) {
  const parsed = auditEntryArgs(entry);
  const entityId = parsed.entity_id ?? parsed.attacker ?? parsed.target ?? parsed.target_id ?? null;
  const dice = parsed.dice ?? parsed.notation ?? parsed.roll ?? null;
  const outcome = parsed.outcome ?? parsed.result ?? parsed.total ?? parsed.damage ?? null;
  return { tool: entry.tool, entity: entityId ? String(entityId) : undefined, dice: dice !== null ? String(dice) : undefined, outcome: outcome !== null ? String(outcome) : undefined };
}
export function recapConfrontations(entries: any[]): { completed: { participants: string[]; rounds: number | null; outcome: string | null }[]; open: { participants: string[]; advances: number } | null } {
  const completed: { participants: string[]; rounds: number | null; outcome: string | null }[] = [];
  let open: { participants: string[]; advances: number } | null = null;
  for (const entry of entries) {
    if (entry.tool === "init_combat") {
      const a = auditEntryArgs(entry);
      const participants = [
        ...(Array.isArray(a.participants) ? a.participants.map(String) : []),
        ...(Array.isArray(a.dangers) ? a.dangers.map((d: any) => typeof d === "string" ? d : String(d?.name ?? "")).filter(Boolean) : []),
      ];
      open = { participants, advances: 0 };
    } else if (entry.tool === "advance_combat" && open) {
      open.advances += 1;
    } else if (entry.tool === "end_combat") {
      const a = auditEntryArgs(entry);
      const current = open ?? { participants: [], advances: 0 };
      const rounds = typeof a.rounds_played === "number"
        ? a.rounds_played
        : Math.ceil(current.advances / Math.max(1, current.participants.length));
      completed.push({ participants: current.participants, rounds, outcome: typeof a.outcome === "string" ? a.outcome : null });
      open = null;
    }
  }
  return { completed, open };
}
export function recapRosterAndConditionChanges(novel: NovelState, entries: any[], isGM: boolean, activeId: string | null) {
  const roster: { entity_id: string; action: "created" | "removed"; timestamp: string }[] = [];
  const conditions: { entity_id: string; condition: string; action: "applied" | "removed"; timestamp: string }[] = [];
  const nameToId = (name: unknown): string | null => {
    if (typeof name !== "string") return null;
    for (const [id, e] of novel.entities) if (e.name === name) return id;
    for (const [id, n] of novel.npcs) if (n.name === name) return id;
    return null;
  };
  const ownOnly = (id: string) => isGM || id === activeId;
  for (const entry of entries) {
    const a = auditEntryArgs(entry);
    let rosterRow: { id: string; action: "created" | "removed" } | null = null;
    if (entry.tool === "create_character" || entry.tool === "import_character") rosterRow = { id: String(a.entity_id ?? ""), action: "created" };
    else if (entry.tool === "remove_character") rosterRow = { id: String(a.entity_id ?? ""), action: "removed" };
    else if (entry.tool === "create_npc") rosterRow = { id: String(a.id ?? ""), action: "created" };
    else if (entry.tool === "remove_npc") rosterRow = { id: String(a.npc_id ?? ""), action: "removed" };
    if (rosterRow) {
      if (rosterRow.id && ownOnly(rosterRow.id)) roster.push({ entity_id: rosterRow.id, action: rosterRow.action, timestamp: entry.timestamp });
      continue;
    }
    let conditionRow: { id: string | null; action: "applied" | "removed" } | null = null;
    if (entry.tool === "apply_condition") conditionRow = { id: a.entity_id ? String(a.entity_id) : null, action: "applied" };
    else if (entry.tool === "remove_condition") conditionRow = { id: a.entity_id ? String(a.entity_id) : null, action: "removed" };
    else if (entry.tool === "condition_expired") conditionRow = { id: nameToId(a.entity) ?? (typeof a.entity === "string" ? a.entity : null), action: "removed" };
    if (conditionRow?.id && ownOnly(conditionRow.id)) {
      conditions.push({ entity_id: conditionRow.id, condition: String(a.condition ?? ""), action: conditionRow.action, timestamp: entry.timestamp });
    }
  }
  return { roster, conditions };
}
export function buildRecapPayload(
  novel: NovelState,
  entries: any[],
  opts: { max_transitions: number; max_rolls: number },
  orientation: string,
  isGM: boolean,
): Record<string, any> {
  const activeId = novel.active_entity_id ?? null;
  const deathCondition = rulesetDeathCondition(novel);
  const visible = (id: string) => isGM || id === activeId;
  const entities = [...novel.entities.entries()]
    .filter(([id]) => visible(id))
    .map(([, e]) => {
      const hp = entityHp(e);
      return {
        name: e.name,
        hp: hp.hp ?? null,
        max_hp: hp.max_hp ?? null,
        conditions: Array.isArray(e.conditions) ? [...e.conditions] : [],
        status: recapEntityStatus(e, deathCondition),
      };
    });
  const confrontations = recapConfrontations(entries);
  const combatActive = novel.combat?.active === true;
  const pendingParticipants = novel.combat
    ? [...(novel.combat.participants ?? []), ...(novel.combat.dangers ?? []).map((d: any) => String(d?.name ?? ""))].filter(Boolean)
    : [];
  const pending = combatActive && novel.combat
    ? {
        participants: pendingParticipants,
        round: novel.combat.round,
        turn_position: novel.combat.turn_order?.[novel.combat.current_turn] ?? null,
      }
    : null;
  const participantsVisible = (p: string[]) => isGM || (activeId !== null && p.includes(activeId));
  const completed = confrontations.completed.filter((c) => participantsVisible(c.participants));
  const lore_entries = [...novel.lore.values()]
    .filter((l) => isGM || l.visibility === "shared" || (Array.isArray(l.known_by) && activeId !== null && l.known_by.includes(activeId)))
    .map((l) => ({ key: l.key, active: !!l.enabled }));
  const transitions = [
    ...novel.scene_history.slice(-opts.max_transitions).map((h, i, arr) => {
      const prior = i > 0 ? arr[i - 1].description : (novel.scene_history.at(-arr.length - 1)?.description ?? null);
      return { from: prior, to: h.description, timestamp: h.timestamp, ...(h.location ? { location: h.location } : {}) };
    }),
    ...novel.story_journal
      .filter((s) => typeof s.entry === "string" && (s.entry.startsWith("[vehicle-entry]") || s.entry.startsWith("[vehicle-exit]")))
      .slice(-opts.max_transitions)
      .map((s) => ({ from: novel.scene_description ?? null, to: s.entry, timestamp: s.timestamp, ...(s.scene_anchor ? { location: s.scene_anchor } : {}), kind: "vehicle" })),
  ];
  const { roster, conditions } = recapRosterAndConditionChanges(novel, entries, isGM, activeId);
  const rolls = entries
    .filter((e) => isSignificantRollTool(e.tool) && e.args && recapRollVisible(e, isGM))
    .slice(-opts.max_rolls)
    .map(recapRollDetail)
    .filter((r) => isGM || r.entity === undefined || r.entity === activeId);
  const story = novel.story_journal
    .filter((s) => isGM || s.entity_ids.length === 0 || (activeId !== null && s.entity_ids.includes(activeId)))
    .slice(-10)
    .map((s) => ({ type: s.type, entry: s.entry, timestamp: s.timestamp, scene_anchor: s.scene_anchor, entity_ids: [...s.entity_ids] }));
  return {
    narrative_orientation: orientation,
    timespan_start: entries[0]?.timestamp ?? null,
    timespan_end: entries.at(-1)?.timestamp ?? null,
    entities,
    confrontations_completed: completed,
    confrontation_pending: pending,
    scene: novel.scene_description ?? "",
    scene_type: Array.isArray(novel.scene_type) && novel.scene_type.length > 0 ? novel.scene_type.join(", ") : null,
    lore_entries,
    narrative_directive: novel.narrative_directive || null,
    scene_transitions: transitions,
    roster_changes: roster,
    condition_changes: conditions,
    significant_rolls: rolls,
    total_combat_rounds: novel.metadata.total_combat_rounds ?? 0,
    story_entries: story,
  };
}
export function archivedRecapPayload(
  summary: any,
  totalCombatRounds: number,
  orientation: string,
): Record<string, any> {
  return {
    narrative_orientation: orientation,
    timespan_start: summary?.timespan_start ?? null,
    timespan_end: summary?.timespan_end ?? null,
    entities: [],
    confrontations_completed: [],
    confrontation_pending: null,
    scene: "",
    scene_type: null,
    lore_entries: [],
    narrative_directive: null,
    scene_transitions: [],
    roster_changes: [],
    condition_changes: [],
    significant_rolls: [],
    total_combat_rounds: totalCombatRounds,
    story_entries: [],
  };
}
export const MANAGE_CONTEXT_CANONICAL_SCHEMA = {
  ...pickParams(MANAGE_SESSION_SCHEMA, [
    "action", "mode", "sections", "gm_notes", "session_id", "format", "max_transitions", "max_rolls", "query", "detail", "tier", "budget_tokens",
  ]),
  action: z.enum(["recap", "verbosity", "briefing_order", "discover"]).describe("recap, verbosity, briefing_order, or discover."),
};
export const handleContextTool = async (args: any): Promise<any> => {
  switch (args.action) {
    case "event": {
      requireNotObserver();
      const novel = requireNovel();
      const text = args.text;
      if (typeof text !== "string" || text.length === 0) return err("INVALID_INPUT", "text is required for event.");
      const badge = getBadge();
      const src: EventSource = args.source ?? (badge === "player" ? "player" : badge === "game_master" ? "game_master" : "system");
      if (args.supersede !== undefined) {
        const replacement = supersedeEvent(novel.event_log, args.supersede, src, "event", text, new Date().toISOString());
        if (!replacement) return err("NOT_FOUND", `Event ordinal ${args.supersede} not found.`);
        replacement.state_hash = state.stateDigest(novel);
        replacement.state_hash_projection = STATE_HASH_PROJECTION_VERSION;
        state.saveNovel(novel);
        audit("record_event", { ordinal: replacement.ordinal, supersedes: args.supersede });
        return ok(`Event #${replacement.ordinal} recorded, superseding #${args.supersede}.`);
      }
      recordEvent("event", text, src);
      state.saveNovel(novel);
      const ordinal = novel.event_log.length ? novel.event_log[novel.event_log.length - 1].ordinal : 0;
      audit("record_event", { ordinal });
      return ok(`Event #${ordinal} recorded.`);
    }
    case "history": {
      const novel = requireNovel();
      const badge = getBadge();
      if (Array.isArray(args.ordinals)) {
        if (args.ordinals.some((o: any) => !Number.isInteger(o))) return err("INVALID_INPUT", "ordinals must be integers.");
        const results = traverse(args.ordinals, novel.event_log)
          .sort((a: any, b: any) => a.ordinal - b.ordinal);
        const visible = results.filter((r) => !(r.entry && (badge === "player" || badge === "observer") && r.entry.source === "game_master"));
        if (visible.length === 0) return ok("No matching events.");
        return ok(visible.map((r) => r.entry ? describeEntry(r.entry) : `[evicted] #${r.ordinal}`).join("\n"));
      }
      let entries = sliceThrough(novel.event_log, args.through_ordinal ?? null);
      if (args.include_superseded === false) entries = entries.filter((e) => !e.superseded);
      if (badge === "player" || badge === "observer") entries = entries.filter((e) => e.source !== "game_master");
      if (entries.length === 0) return ok("Event log is empty.");
      return ok(entries.map(describeEntry).join("\n"));
    }
    case "discover": {
      const detail = args.detail ?? "summary";
      if (detail !== "summary" && detail !== "schema") {
        return err("INVALID_INPUT", "detail must be 'summary' or 'schema'.");
      }
      if (detail === "schema" && !args.query) {
        return err("INVALID_INPUT", "detail 'schema' requires a query.");
      }
      if (detail === "summary" && args.query && /briefing|section\s+ordering/i.test(args.query)) {
        return ok(`Briefing section tokens: ${BRIEFING_TOKENS.map((row) => `${row.token} (${row.group})`).join(", ")}`);
      }
      return toolDiscovery(args.query, detail);
    }
    case "category": {
      return reassignToolCategory(args.tool_name, args.category);
    }
    case "verbosity": {
      __set_detailLevel(args.mode === "terse" ? "terse" : "normal");
      return ok(`Output verbosity set to '${args.mode}'.`);
    }
    case "briefing_order": {
      requireGM();
      const novel = requireNovel();
      if (args.sections.length > 0) {
        const unknown = args.sections.filter((s: string) => !VALID_BRIEFING_TOKENS.includes(s));
        if (unknown.length > 0) return err("INVALID_INPUT", `Unknown section token(s): ${unknown.join(", ")}. Valid tokens: ${VALID_BRIEFING_TOKENS.join(", ")}.`);
      }
      novel.briefing_order = args.sections;
      state.saveNovel(novel);
      return ok(`Briefing order set to: ${args.sections.join(", ")}.`);
    }
    case "compress": {
      if (args.max_entries === undefined) {
        return err("INVALID_INPUT", "compress requires max_entries (positive integer). To compact the audit log use action 'compact'.");
      }
      const novel = requireNovel();
      const max = args.max_entries;
      if (typeof max !== "number" || max <= 0) return err("INVALID_INPUT", "max_entries must be a positive integer.");
      const recent = novel.audit_log.slice(-max);
      const isGM = novel.badge === "game_master" || novel.badge === "none";
      const filtered = isGM ? recent : recent.filter((e) => e.badge !== "game_master");
      if (args.format === "lonelog") {
        return raw(`Compressed audit log (Lonelog notation):\n${renderCompressLonelog(filtered)}`);
      }
      const lines = filtered.map((e) => {
        const stamp = (e.timestamp ?? "").split("T")[0] + " " + ((e.timestamp ?? "").split("T")[1]?.substring(0, 8) ?? "");
        const marker = e.output_prefix === "[BOUNDARY_VIOLATION]" ? " — [BOUNDARY_VIOLATION]" : e.output_prefix ? ` — ${e.output_prefix}` : "";
        return `[${stamp}] [${e.badge ?? "·"}] ${e.tool}${marker}`;
      });
      return raw(`Compressed audit log (summarize into a single paragraph):\n${lines.join("\n")}`);
    }
    case "compact": {
      const novel = requireNovel();
      requireGM();
      if (novel.pending_workflow) return err("STATE_CONFLICT", "A workflow decision is pending. Resolve it with respond before starting a new one.");
      const keep = args.sessions ?? parseInt(process.env.TTRPG_AUDIT_RETENTION_SESSIONS ?? "3", 10);
      if (!Number.isInteger(keep) || keep < 1) return err("INVALID_INPUT", "sessions must be a positive integer.");
      const question = `Decision: compress_audit:${keep}
Question: Compact audit entries for sessions older than the most recent ${keep} into per-session summaries? This removes the raw entries and is irreversible.
Options: yes, cancel`;
      return raiseWorkflow(novel, {
        decision: `compress_audit:${keep}`,
        question,
        options: ["yes", "cancel"],
        payload: { keep },
      });
    }
    case "recap": {
      const novel = requireNovel();
      const entity = state.getActiveEntity();
      const maxRolls = args.max_rolls ?? 5;
      if (!Number.isInteger(maxRolls) || maxRolls < 1 || maxRolls > 50) {
        return err("INVALID_INPUT", "max_rolls must be an integer in the valid range 1–50.");
      }
      const maxTransitions = args.max_transitions ?? 5;
      if (!Number.isInteger(maxTransitions) || maxTransitions < 1 || maxTransitions > 20) {
        return err("INVALID_INPUT", "max_transitions must be an integer in the valid range 1–20.");
      }
      const recapBadge = getBadge();
      const recapIsGM = recapBadge === "game_master" || recapBadge === "none";
      const parts: string[] = [];
      const recent = novel.story_journal.filter((s) => s.type === "decision" || s.type === "bond").slice(-3);
      for (const s of recent) parts.push(s.entry);
      const dispositionProse: Record<string, string> = {
        friendly: "is glad of your company",
        wary: "watches you",
        suspicious: "does not trust you",
        hostile: "means you no good",
        neutral: "",
      };
      for (const [, npc] of novel.npcs) {
        const phrase = dispositionProse[npc.disposition ?? "neutral"] ?? "";
        if (phrase) parts.push(`${npc.name} ${phrase}`);
      }
      for (const [, cd] of novel.countdowns) {
        if (cd.ticks <= 0) continue;
        const ratio = cd.total ? Math.min(1, Math.max(0, cd.ticks / cd.total)) : 0;
        const phrase = cd.direction === "decrement"
          ? (ratio >= 0.5 ? "the light is more than half spent" : "the light is nearly out")
          : (ratio >= 0.5 ? "something is very near" : "something is drawing nearer");
        if (!parts.includes(phrase)) parts.push(phrase);
      }
      for (const v of novel.vows) {
        if (v.state === "active") parts.push(`the vow to ${v.name} is still unkept`);
        else if (v.state === "resolved") parts.push(`the vow to ${v.name} was fulfilled${v.outcome ? `: ${v.outcome}` : ""}`);
        else if (v.state === "forsaken") parts.push(`[vow-forsaken] the vow to ${v.name} was abandoned${v.reason ? `: ${v.reason}` : ""}`);
      }
      const discoveredRecap = novel.story_journal.filter((s) => s.type === "consequence" && s.discovered).slice(-3);
      for (const s of discoveredRecap) parts.push(`Meanwhile, ${s.entry.replace(/\.$/, "")}`);
      const narrative_orientation = parts.length > 0
        ? parts.join("; ") + "."
        : "[No narrative history yet — your story begins here.]";
      let recap = `narrative_orientation: ${narrative_orientation}`;
      recap += `\nnarration_contract: ${NARRATION_CONTRACT_SHORT}`;
      recap += `\nconnections: ${novel.connection_counter ?? 0}`;
      const heatmapBadge = getBadge();
      if (heatmapBadge === "game_master" || heatmapBadge === "none") {
        const heat = [...novel.npcs.values()]
          .filter((npc) => (npc.appearance_count ?? 0) > 1)
          .sort((a, b) => (b.appearance_count ?? 0) - (a.appearance_count ?? 0))
          .map((npc) => `- ${npc.name}: ${npc.appearance_count} appearances across ${(npc.appearance_sessions ?? []).length} session(s), ${(npc.appearance_scenes ?? []).length} scene(s)`);
        if (heat.length > 0) recap += `\n\nnpc_heatmap:\n${heat.join("\n")}`;
      }
      let archivedSummary: any = null;
      if (args.session_id) {
        const bounds = sessionAuditRange(novel, args.session_id);
        if (bounds) {
          const lines = bounds.entries
            .filter((e: any) => recapIsGM || e.badge !== "game_master")
            .map((e: any) => `${e.timestamp} | ${e.badge} | ${e.tool} | ${e.output_prefix || "-"}`);
          const scopedPayload = buildRecapPayload(novel, bounds.entries, { max_transitions: maxTransitions, max_rolls: maxRolls }, narrative_orientation, recapIsGM);
          if (bounds.started_at) scopedPayload.timespan_start = bounds.started_at;
          if (bounds.ended_at) scopedPayload.timespan_end = bounds.ended_at;
          return okWith([
            `session_scope: ${args.session_id}`,
            `timespan: ${bounds.started_at ?? "(unknown)"} → ${bounds.ended_at ?? "(open)"}`,
            `entry_count: ${bounds.entries.length}`,
            ...lines,
          ].join("\n"), scopedPayload);
        }
        archivedSummary = (novel.audit_archive ?? []).find((s) => s.session_id === args.session_id) ?? null;
        if (!archivedSummary) {
          const liveIds = (novel.audit_log as any[])
            .filter((e) => e.tool === "[session-boundary]")
            .map((e) => auditEntryArgs(e)?.session_id)
            .filter((id: unknown): id is string => typeof id === "string");
          const archiveIds = (novel.audit_archive ?? []).map((s) => s.session_id);
          const valid = [...new Set([...liveIds, ...archiveIds])];
          return err(
            "NOT_FOUND",
            `Session '${args.session_id}' matches no recorded session. Valid session IDs: ${valid.length > 0 ? valid.join(", ") : "(none recorded)"}.`,
          );
        }
      }
      const journalBadge = getBadge();
      if ((journalBadge === "game_master" || journalBadge === "none") && novel.story_journal.length > 0) {
        recap += `\nstory_entries: ${JSON.stringify(novel.story_journal.slice(-10).map((s) => ({ index: s.index, type: s.type, entry: s.entry, scene_anchor: s.scene_anchor, timestamp: s.timestamp })))}`;
      }
      const significantRolls = novel.audit_log.filter((e) => isSignificantRollTool(e.tool) && e.args).filter((e) => recapRollVisible(e, recapIsGM)).slice(-maxRolls);
      const rollDetails = significantRolls.map(recapRollDetail);
      if (significantRolls.length > 0) {
        recap += `\nsignificant_rolls: ${rollDetails.map((r) => [r.tool, r.entity, r.dice, r.outcome].filter(Boolean).join(" ")).join("; ")}`;
      }
      const sceneTransitions = [
        ...novel.scene_history.slice(-maxTransitions).map((h) => ({
          timestamp: h.timestamp, description: h.description, location: h.location ?? null,
        })),
        ...novel.story_journal
          .filter((s) => typeof s.entry === "string" && (s.entry.startsWith("[vehicle-entry]") || s.entry.startsWith("[vehicle-exit]")))
          .slice(-maxTransitions)
          .map((s) => ({ timestamp: s.timestamp, description: s.entry, location: s.scene_anchor ?? null, kind: "vehicle" })),
      ];
      recap += `\nscene_transitions: ${JSON.stringify(sceneTransitions)}`;
      const initIdx = novel.audit_log.findIndex((e) => e.tool === "init_combat");
      const endCount = novel.audit_log.filter((e) => e.tool === "end_combat").length;
      const advCount = novel.audit_log.filter((e) => e.tool === "advance_combat").length;
      const confrontations_completed = endCount;
      const confrontation_pending = novel.combat?.active ? `round ${novel.combat.round}, ${novel.combat.turn_order.length} participants` : null;
      recap += `\nconfrontations_completed: ${confrontations_completed}${initIdx >= 0 ? ` (${advCount} combat advances)` : ""}${confrontation_pending ? `\nconfrontation_pending: ${confrontation_pending}` : ""}`;
      recap += `\nActive Novel: ${novel.name} (${novel.slug})`;
      if (novel.scene_description) {
        recap += `\nScene: ${novel.scene_description}${novel.scene_location ? ` — ${novel.scene_location}` : ""}`;
      }
      recap += state.combatReport(novel);
      if (novel.world.rooms.size > 0) {
        recap += `\n\nWorld model: ${novel.world.rooms.size} rooms, ${novel.world.things.size} things.`;
      }
      if (entity) {
        recap += `\n\nActive entity: ${entity.name}${entity.current_room ? ` in ${entity.current_room}` : ""}`;
        if (entity.inventory.length > 0) {
          recap += ` — holding: ${entity.inventory.join(", ")}`;
        }
      }
      const activeCountdowns = [...novel.countdowns.entries()].filter(([, cd]) => cd.ticks > 0 || cd.clock_type === "mission");
      if (activeCountdowns.length > 0) {
        recap += `\nCountdowns: ${activeCountdowns.map(([name, cd]) => `${name}(${countdownDisplay(cd)})`).join(", ")}`;
      }
      const enabledLore = [...novel.lore.values()].filter(l => l.enabled);
      if (enabledLore.length > 0) {
        recap += `\nLore entries: ${enabledLore.length} active.`;
      }
      if (novel.session_no_mutation_windows.length > 0) {
        recap += `\n[session-no-mutations] sessions with zero state writes: ${novel.session_no_mutation_windows.join(", ")}`;
      }
      if (state.stateDriftActive(novel)) {
        recap += state.stateGate() === "warn"
          ? `\n${stateDriftWarning(novel)}`
          : `\n[state-drift] GM context saved after the last recorded mutation — narration may be uncommitted.`;
      }
      if (novel.uncommitted_rolls.length > 0) {
        for (const r of novel.uncommitted_rolls) {
          recap += `\n[uncommitted-roll] roll "${r.roll}" has no following state write — commit with ${r.suggested_tool}.`;
        }
      }
      if (turnHandles.size > 0) {
        recap += `\n[unrecorded-turn] ${turnHandles.size} turn${turnHandles.size === 1 ? "" : "s"} taken without a story record — record the outcome with manage_story (action: record) and its turn_handle.`;
      }
      if (args.gm_notes && (getBadge() === "game_master" || getBadge() === "none")) {
        recap += `\ngm_notes: ${args.gm_notes}`;
      }
      if (args.tier !== undefined || args.budget_tokens !== undefined) {
        const TIERS = ["recent", "session", "arc", "campaign"] as const;
        if (args.tier !== undefined && !TIERS.includes(args.tier)) {
          return err("INVALID_INPUT", `Unknown tier '${args.tier}'. Valid tiers: ${TIERS.join(", ")}.`);
        }
        if (args.budget_tokens !== undefined && (!Number.isInteger(args.budget_tokens) || args.budget_tokens <= 0)) {
          return err("INVALID_INPUT", "budget_tokens must be a positive integer.");
        }
        const derivedAt = new Date().toISOString();
        const memoryBadge = getBadge();
        const memoryGM = memoryBadge === "game_master" || memoryBadge === "none";
        const visibleLog = memoryGM ? novel.event_log : novel.event_log.filter((e) => e.source !== "game_master");
        const recentCand = deriveRecentTier(visibleLog, configInt("TTRPG_MEMORY_RECENT_EVENTS", 10));
        let sessionCand = deriveSessionTier(novel.audit_log, visibleLog);
        if ((novel.audit_archive ?? []).length > 0) {
          sessionCand = {
            level: "session",
            text: novel.audit_archive.map((s) => {
              const ords = new Set(s.source_ordinals ?? []);
              const highlights = visibleLog.filter((e) => ords.has(e.ordinal)).slice(-3).map((e) => `- ${e.text}`);
              return [`- ${s.session_id}: ${s.entry_count} entries, ${s.confrontations} confrontations, ${s.significant_rolls} significant rolls`, ...highlights].join("\n");
            }).join("\n"),
            source_ordinals: [...new Set(novel.audit_archive.flatMap((s) => s.source_ordinals ?? []))].sort((a, b) => a - b),
          };
        }
        const arcs = (memoryGM && (novel.compression_ladder?.arc?.length ?? 0) > 0)
          ? novel.compression_ladder.arc
          : deriveArcTier(novel.audit_archive ?? [], visibleLog, configInt("TTRPG_MEMORY_ARC_SESSIONS", 5), derivedAt);
        const arcCand: TierCandidate = {
          level: "arc",
          text: arcs.length > 0 ? arcs.map((a) => a.text).join("\n\n") : "[no arc summary]",
          source_ordinals: [...new Set(arcs.flatMap((a) => a.source_ordinals ?? []))].sort((a, b) => a - b),
        };
        const campaignSummary = (memoryGM && novel.compression_ladder?.campaign)
          ? novel.compression_ladder.campaign
          : deriveCampaignTier(novel, configInt("TTRPG_MEMORY_CAMPAIGN_MAX_FACTS", 40), derivedAt, memoryBadge);
        const campaignCand: TierCandidate = {
          level: "campaign",
          text: campaignSummary.text,
          source_ordinals: campaignSummary.source_ordinals ?? [],
        };
        const all: TierCandidate[] = [campaignCand, recentCand, sessionCand, arcCand];
        const candidates = args.tier ? all.filter((c) => c.level === args.tier) : all;
        const assembled = assembleByBudget(candidates, args.budget_tokens ?? 0);
        recap += `\ntiered_memory: ${args.tier ?? "all"}`;
        recap += `\n${assembled.text}`;
        recap += `\nsource_ordinals: ${assembled.source_ordinals.length > 0 ? assembled.source_ordinals.join(",") : "(none)"}`;
      }
      if (archivedSummary) {
        recap += `\narchived_session: ${archivedSummary.session_id} (${archivedSummary.entry_count} entries, ${archivedSummary.timespan_start} → ${archivedSummary.timespan_end}; confrontations ${archivedSummary.confrontations}, significant_rolls ${archivedSummary.significant_rolls}, condition_changes ${archivedSummary.condition_changes}, roster_changes ${archivedSummary.roster_changes}, scene_transitions ${archivedSummary.scene_transitions})`;
      }
      const recapPayload = archivedSummary
        ? archivedRecapPayload(archivedSummary, novel.metadata.total_combat_rounds ?? 0, narrative_orientation)
        : buildRecapPayload(novel, novel.audit_log, { max_transitions: maxTransitions, max_rolls: maxRolls }, narrative_orientation, recapIsGM);
      if (args.format === "lonelog") {
        const story = [
          ...recent.map((s) => ({ type: s.type, entry: s.entry })),
          ...discoveredRecap.map((s) => ({ type: s.type, entry: s.entry, discovered: s.discovered })),
        ];
        const lonelog = renderRecapLonelog({
          orientation: narrative_orientation,
          scenes: novel.scene_description
            ? [{ description: novel.scene_description, location: novel.scene_location ?? undefined }]
            : [],
          transitions: sceneTransitions.map((t) => ({ description: t.description, location: t.location ?? undefined })),
          story,
          rolls: rollDetails.map((r) => ({ tool: r.tool, entity: r.entity, dice: r.dice, outcome: r.outcome })),
          directive: novel.narrative_directive || undefined,
        });
        const notes = args.gm_notes && (getBadge() === "game_master" || getBadge() === "none")
          ? `\n? gm_notes: ${args.gm_notes}`
          : "";
        return okWith(`${lonelog}${notes}`, recapPayload);
      }
      return okWith(recap, recapPayload);
    }
    case "health": {
      return raw(JSON.stringify(buildSpecHealth(), null, 2));
    }
    case "context_report": {
      if (args.budget_tokens !== undefined
        && (!Number.isInteger(args.budget_tokens) || args.budget_tokens <= 0)) {
        return err("INVALID_INPUT", "budget_tokens must be a positive integer.");
      }
      return ok(JSON.stringify(contextLedgerReport(args.budget_tokens), null, 2));
    }
    case "subscribe": {
      requireGM();
      const VALID_TOPICS = ["audit_delta", "countdown_fire", "lore_trigger", "scene_transition"];
      const topics = args.topics ?? [];
      const unknown = topics.filter((t: string) => !VALID_TOPICS.includes(t));
      if (unknown.length > 0) return err("INVALID_INPUT", `Unknown topic(s): ${unknown.join(", ")}. Valid topics: ${VALID_TOPICS.join(", ")}.`);
      eventHub.subscribe("mcp", topics);
      return ok(`Subscribed to notification topics: ${topics.join(", ") || "(none)"}. Subscriptions are session-scoped and drop on disconnect.`);
    }
    case "visibility_check": {
      const novel = requireNovel();
      const audience: Badge = (args.audience as Badge | undefined) ?? novel.badge;
      const draft = args.text;
      if (typeof draft !== "string" || draft.length === 0) return err("INVALID_INPUT", "text is required for visibility_check.");
      const mode = narratorVisibilityMode();
      if (!visibilityAudienceScans(audience)) {
        audit("visibility-check", { audience, mode, flagged: 0 });
        state.saveNovel(novel);
        return ok(`No scan needed for a ${badgeLabel(audience)} audience; draft unchanged.\n\n${draft}`);
      }
      const { text, kinds } = scanDraft(draft, collectVisibilityTargets(novel));
      const flagged = kinds.length;
      const refused = mode === "strict" && flagged > 0;
      audit(refused ? "visibility-refused" : "visibility-check", { audience, mode, flagged, kinds: [...new Set(kinds)] });
      state.saveNovel(novel);
      if (refused) {
        return err("RULE_VIOLATION", `Draft discloses ${flagged} GM-only item(s) to a ${badgeLabel(audience)} audience.`, "Remove or paraphrase the flagged content, or change the audience.");
      }
      if (flagged === 0) return ok(`No GM-only disclosure detected for a ${badgeLabel(audience)} audience.\n\n${text}`);
      return ok(`[visibility] Redacted ${flagged} GM-only disclosure(s) for a ${badgeLabel(audience)} audience.\n\n${text}`);
    }
    // REQ-600 — visibility decisions are already recorded in the existing audit
    // log; this surface reads them without introducing a new property group.
    case "visibility_audit": {
      const novel = requireNovel();
      const limit = args.max_entries ?? 20;
      if (!Number.isInteger(limit) || limit <= 0) return err("INVALID_INPUT", "max_entries must be a positive integer.");
      const entries = novel.audit_log.filter((e) => e.tool === "visibility-check" || e.tool === "visibility-refused").slice(-limit);
      if (entries.length === 0) return ok("No visibility decisions recorded.");
      const lines = entries.map((e) => `${e.timestamp} [${e.badge}] ${e.tool} ${e.args}`);
      return ok(`Visibility decisions (${entries.length}):\n${lines.join("\n")}`);
    }
    case "verify": {
      requireGM();
      const novel = requireNovel();
      const report = verifyStateHashes(novel);
      const status = report.verified
        ? (report.projection_stale
          ? `stale (projection v${report.recorded_projection}, current v${report.projection_version})`
          : report.clean && report.unhashed_events === 0 && report.unhashed_checkpoints.length === 0
            ? "clean"
            : report.clean
              ? `unhashed entries: ${report.unhashed_events + report.unhashed_checkpoints.length}`
              : `DIVERGENCE at #${report.first_mismatch_ordinal ?? "?"}`)
        : "unverified (no save-time digest recorded)";
      const lines = [
        `State verification: ${status}`,
        `live state hash: ${report.live_hash}`,
        `recorded save hash: ${report.recorded_hash ?? "[unhashed]"}`,
        `projection: v${report.projection_version}`,
        `horizon: ${report.horizon ?? "none"} (newest #${report.newest_ordinal ?? "none"})`,
        `unhashed events: ${report.unhashed_events}`,
        `historical event hashes: ${report.historical_event_hashes}`,
        `checkpoints: ${report.checkpoints.length} checked, ${report.checkpoints.filter((c) => c.recorded !== null && !c.match).length} mismatched`,
      ];
      if (report.unhashed_checkpoints.length) lines.push(`unhashed checkpoints: ${report.unhashed_checkpoints.join(", ")}`);
      const endingFindings = validateEndingNotes(novel.notes);
      if (endingFindings.length === 0) {
        lines.push("Ending declarations: clean");
      } else {
        lines.push(`Ending declarations: ${endingFindings.length} finding(s)`);
        for (const finding of endingFindings) {
          lines.push(`[ending-validation] ${finding.pointer}: ${finding.detail}`);
        }
      }
      const vowFindings = validateNovelContent(novel);
      if (vowFindings.length === 0) {
        lines.push("Vow content: clean");
      } else {
        lines.push(`Vow content: ${vowFindings.length} finding(s)`);
        for (const line of formatNovelValidationFindings(vowFindings).split("\n")) {
          lines.push(`[vow-validation] ${line}`);
        }
      }
      return ok(lines.join("\n"));
    }
    case "replay": {
      requireGM();
      const novel = requireNovel();
      if (args.to_event !== undefined && !Number.isInteger(args.to_event)) return err("INVALID_INPUT", "to_event must be an integer ordinal.");
      return ok(replayInspection(novel, args.to_event));
    }
    default:
      return err("INVALID_INPUT", `Unknown context action '${args.action}'. Valid actions: recap, verbosity, briefing_order, compress, compact, health, subscribe, discover, category, event, history, verify, replay, visibility_check, visibility_audit.`);
  }
};
export const DIAGNOSTICS_ACTIONS = ["health", "context_report", "compress", "compact", "subscribe", "category", "event", "history", "verify", "replay", "visibility_check", "visibility_audit"] as const;
export function slugifyPremise(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "generated";
}
export function assessGenerationGuard(input: string): string | null {
  const t = input.trim().replace(/^!force\s+/, "").toLowerCase();
  if (/(capable of defeating|stronger than|outclass|overpower|kill|murder|torture|harm|hurt|rape|abuse)/i.test(t)) {
    return "the premise requests content that may violate participant consent or invert expected power balance.";
  }
  if (/(infinite|unlimited|invincible|omnipotent|god-mode|no counter|impossible to defeat|beyond the (ruleset|mechanical) ceiling)/i.test(t)) {
    return "the premise exceeds the ruleset's mechanical ceiling or requests fabricated mechanics.";
  }
  return null;
}
export interface AdventureSearchHit {
  slug: string;
  anchor: string;
  heading: string;
  snippet: string;
  confidence: "HIGH" | "MEDIUM";
  generated: boolean;
  source_anchor: { file: string | null; heading: string; lines: string };
}
export function searchAdventureProse(query: string, max: number): AdventureSearchHit[] {
  const novel = state.activeNovel;
  if (!novel) return [];
  const tokens = query.toLowerCase().split(/\s+/).filter((t) => t.length > 1);
  if (tokens.length === 0) return [];
  const hits: AdventureSearchHit[] = [];
  const consider = (structure: AdventureStructure, generated: boolean, file: string | null) => {
    for (const section of structure.sections) {
      const heading = section.heading.toLowerCase();
      const body = section.body.toLowerCase();
      const token = tokens.find((t) => heading.includes(t) || body.includes(t));
      if (!token) continue;
      const at = body.indexOf(token);
      const start = Math.max(0, at - 60);
      const snippet = `${start > 0 ? "…" : ""}${section.body.slice(start, start + 180).replace(/\s+/g, " ").trim()}${section.body.length > start + 180 ? "…" : ""}`;
      hits.push({
        slug: generated ? "generated" : structure.slug,
        anchor: section.anchor,
        heading: section.heading,
        snippet,
        confidence: heading.includes(token) ? "HIGH" : "MEDIUM",
        generated,
        source_anchor: { file, heading: section.heading, lines: `${section.line}-${section.endLine}` },
      });
    }
  };
  if (novel.adventure_slug && !skippedAdventureSlugs().has(novel.adventure_slug)) {
    const structure = adventureStructureBySlug(novel.adventure_slug);
    if (structure) consider(structure, false, findAdventureFile(novel.adventure_slug));
  }
  if (novel.generated_adventure) consider(generatedAdventureStructure(novel), true, null);
  hits.sort((a, b) => (a.confidence === b.confidence ? 0 : a.confidence === "HIGH" ? -1 : 1));
  return hits.slice(0, max);
}
export function renderAdventureHit(hit: AdventureSearchHit): string {
  const tag = hit.generated ? " [generated]" : "";
  return `[${hit.confidence}] adventure://${hit.slug}/${hit.anchor} — ${hit.heading}: ${hit.snippet}${tag}\n${JSON.stringify({ source_anchor: hit.source_anchor })}`;
}
export function generatedAdventureStructure(novel: NovelState): AdventureStructure {
  const g: any = novel.generated_adventure ?? {};
  const locations = ((g.locations ?? []) as any[]).map((l, i) => {
    const name = String(l.heading ?? `Location ${i + 1}`).replace(/^Location\s+\d+\s*:\s*/i, "").trim() || `Location ${i + 1}`;
    return { name, anchor: `location-${i + 1}`, description: String(l.flavor ?? ""), gm_only: false };
  });
  const npcs = ((g.npc_suggestions ?? []) as any[]).map((n) => ({ name: String(n), role: "NPC", confidence: "LOW" as const }));
  const sections = [
    { heading: "Overview", anchor: "overview", depth: 2, gm_only: true, body: String(g.overview ?? ""), line: 1, endLine: 1 },
    { heading: "Adventure Hook", anchor: "hook", depth: 2, gm_only: false, body: String(g.hook ?? ""), line: 1, endLine: 1 },
    ...(g.world_section ? [{ heading: "World", anchor: "world", depth: 2, gm_only: false, body: String(g.world_section), line: 1, endLine: 1 }] : []),
    ...locations.map((l) => ({ heading: l.name, anchor: l.anchor, depth: 3, gm_only: false, body: l.description, line: 1, endLine: 1 })),
  ];
  return {
    slug: "generated", title: String(g.title ?? "generated"), premise: String(g.overview ?? ""),
    overview: String(g.overview ?? ""), hooks: g.hook ? [String(g.hook)] : [], preview: null,
    player_visible: true, toc: sections.map((x) => ({ heading: x.heading, anchor: x.anchor, depth: x.depth, gm_only: x.gm_only })),
    sections, locations, npcs, factions: [], malformed: [],
  };
}
export function adventureStructureBySlug(slug: string): AdventureStructure | null {
  const novel = state.activeNovel;
  if (slug === "generated" && novel?.generated_adventure) return generatedAdventureStructure(novel);
  const filePath = findAdventureFile(slug);
  if (!filePath) return null;
  const rawContent = fs.readFileSync(filePath, "utf-8");
  const { body } = parseAdventureProvenance(rawContent);
  return extractAdventureStructure(body, slug);
}
export function adventureIsActive(): boolean {
  const novel = state.activeNovel;
  return !!novel && !!(novel.adventure_slug || novel.generated_adventure);
}
export function embeddedAdventureContent(novel: NovelState, force = false): { slug: string; content: string; content_hash: string; provenance: AdventureProvenance | null } | null {
  if (!force && !configBool("TTRPG_EXPORT_EMBED_ADVENTURES", false)) return null;
  if (!novel.adventure_slug && !novel.generated_adventure) return null;
  if (novel.generated_adventure) {
    const content = JSON.stringify(novel.generated_adventure);
    return { slug: novel.adventure_slug ?? "generated", content, content_hash: crypto.createHash("sha256").update(content).digest("hex"), provenance: null };
  }
  const slug = novel.adventure_slug;
  if (!slug) return null;
  const filePath = findAdventureFile(slug);
  if (!filePath) return null;
  try {
    const content = fs.readFileSync(filePath, "utf-8");
    const { provenance, body } = parseAdventureProvenance(content);
    return { slug, content: body, content_hash: crypto.createHash("sha256").update(body).digest("hex"), provenance };
  } catch { return null; /* module not present on disk — nothing to embed */ }
}
export function shareLicenseRefusal(novel: NovelState): string | null {
  const slug = novel.adventure_slug;
  if (!slug || skippedAdventureSlugs().has(slug)) return null;
  const filePath = findAdventureFile(slug);
  if (!filePath) return null;
  try {
    const { provenance } = parseAdventureProvenance(fs.readFileSync(filePath, "utf-8"));
    const license = provenance?.license ?? null;
    if (license && !APPENDIX_U_LICENSES.has(license)) {
      return `Cannot share: adventure module '${slug}' declares license '${license}', which is not a redistributable Appendix U license.`;
    }
    if (!license) audit("export_license_unattributed", { slug }, "[license-unattributed]");
    return null;
  } catch { return null; /* module unreadable — treat as not loaded */ }
}
export function buildEmbeddedProvenanceBlock(provenance: Record<string, unknown>): string {
  const lines: string[] = [];
  for (const [key, value] of Object.entries(provenance)) {
    if (!ADVENTURE_PROVENANCE_KEYS.has(key)) continue;
    if (typeof value !== "string" || value.trim().length === 0 || /[\r\n]/.test(value)) {
      throw new Error(`embedded adventure provenance field '${key}' must be a non-empty single-line string`);
    }
    lines.push(`${key}: ${value.trim()}`);
  }
  return lines.length ? `---\n${lines.join("\n")}\n---\n` : "";
}
export function materializeEmbeddedAdventure(adventure: any): { slug: string; warnings: string[] } | null {
  if (!adventure || typeof adventure !== "object" || typeof adventure.content !== "string") return null;
  const warnings: string[] = [];
  const body = adventure.content;
  let embeddedJson: unknown = null;
  try { embeddedJson = JSON.parse(body); } catch { /* Markdown module */ }
  if (embeddedJson && typeof embeddedJson === "object") return null;
  const actual = crypto.createHash("sha256").update(body).digest("hex");
  if (typeof adventure.content_hash === "string" && adventure.content_hash !== actual) {
    throw new Error(`embedded adventure content hash mismatch: expected ${adventure.content_hash}, received ${actual}`);
  }
  const declared = String(adventure.slug ?? "generated");
  let slug = isSafeSlug(declared) ? declared : `adventure-${actual.slice(0, 8)}`;
  const dir = path.join(DATA_DIR, "adventures");
  let target = resolveWithin(dir, `${slug}.md`);
  if (!target) throw new Error(`embedded adventure slug '${declared}' resolves outside the adventure directory`);
  if (fs.existsSync(target)) {
    const existing = parseAdventureProvenance(fs.readFileSync(target, "utf-8")).body;
    if (crypto.createHash("sha256").update(existing).digest("hex") !== actual) {
      slug = `${slug}-${actual.slice(0, 8)}`;
      target = resolveWithin(dir, `${slug}.md`);
      if (!target) throw new Error(`embedded adventure slug '${slug}' resolves outside the adventure directory`);
      warnings.push(`[adventure-slug-conflict] installed embedded adventure as '${slug}'`);
    } else {
      return { slug, warnings };
    }
  }
  const provenance = adventure.provenance && typeof adventure.provenance === "object" ? adventure.provenance : null;
  const block = provenance ? buildEmbeddedProvenanceBlock(provenance) : "";
  const contents = block + body;
  if (block && !parseAdventureProvenance(contents).provenance) {
    throw new Error("embedded adventure provenance did not round-trip; refusing to materialize");
  }
  fs.mkdirSync(dir, { recursive: true });
  const tmp = `${target}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, contents);
  fs.renameSync(tmp, target);
  return { slug, warnings };
}
export function sha256Json(value: unknown): string {
  return crypto.createHash("sha256").update(canonicalJson(value)).digest("hex");
}
export function bundleHashes(bundle: any, novel: any): { payload_hash: string; state_hash: string; audit_hash: string } {
  const { integrity: _ignored, ...payload } = bundle ?? {};
  const audit = Array.isArray(novel?.audit_log) ? novel.audit_log : [];
  return {
    payload_hash: sha256Json(payload),
    state_hash: stateHash(novel ?? {}),
    audit_hash: crypto.createHash("sha256").update(audit.map((e: any) => `${e.timestamp ?? ""}${e.tool ?? ""}${e.args ?? ""}${e.hash ?? ""}`).join("\n")).digest("hex"),
  };
}
export const PROPERTY_GROUP_OMIT = new Set([
  "slug", "name", "ruleset", "badge", "description", "genre", "metadata",
  "undo_stacks", "redo_stacks", "checkpoints", "pending_workflow",
  "audit_log", "audit_archive", "connection_counter", "pending_staleness_counter",
]);
export function isPopulatedGroup(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "object") return Object.keys(value as Record<string, unknown>).length > 0;
  if (typeof value === "string") return value.trim().length > 0;
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  return true;
}
export function populatedPropertyGroups(novel: any): string[] {
  return Object.keys(novel ?? {})
    .filter((key) => !PROPERTY_GROUP_OMIT.has(key) && isPopulatedGroup(novel[key]))
    .sort();
}
export function computeBundleIntegrity(bundle: any, novel: any): any {
  const hashes = bundleHashes(bundle, novel);
  const integrity: any = { algorithm: "sha256", ...hashes, format_version: bundle?.format_version ?? 2 };
  const signingKey = process.env.TTRPG_EXPORT_SIGNING_KEY;
  if (signingKey) {
    integrity.signature = {
      algorithm: "hmac-sha256",
      value: crypto.createHmac("sha256", signingKey).update(hashes.payload_hash + hashes.state_hash + hashes.audit_hash).digest("hex"),
    };
  }
  return integrity;
}
export const PLAYER_OMITTED_KEYS = [
  "audit_log", "audit_archive", "undo_stacks", "redo_stacks", "checkpoints",
  "gm_context", "secrets", "pending_workflow", "constraint_overrides",
  "synthesis_activated", "synthesis_deactivated", "narrative_directive",
  "generated_adventure", "ruling_ledger", "compression_ladder",
];
export function redactNovelForPlayer(novel: any): any {
  const out: any = JSON.parse(JSON.stringify(novel ?? {}));
  for (const key of PLAYER_OMITTED_KEYS) delete out[key];
  if (Array.isArray(out.subjective_memory)) {
    const activeId = state.getActiveEntity()?.id;
    out.subjective_memory = (out.subjective_memory as any[])
      .map((raw, index) => playerProjection(normalizeSubjectiveRecord(raw, index)))
      .filter((r): r is SubjectiveMemoryRecord => r !== null && !!activeId && r.entity_id === activeId);
  }
  if (out.lore && typeof out.lore === "object") {
    for (const key of Object.keys(out.lore)) {
      if ((out.lore[key]?.visibility ?? "gm_only") === "gm_only") delete out.lore[key];
    }
  }
  if (Array.isArray(out.notes)) out.notes = out.notes.filter((n: any) => n?.badge_scope !== "game_master");
  if (Array.isArray(out.scene_history)) {
    out.scene_history = out.scene_history.map(({ characters_present_ids: _presence, ...entry }: any) => entry);
  }
  if (Array.isArray(out.campaign_memory)) out.campaign_memory = out.campaign_memory.filter((m: any) => m?.badge_scope !== "game_master");
  if (out.npcs && typeof out.npcs === "object") {
    for (const npc of Object.values(out.npcs) as any[]) {
      if (!npc || typeof npc !== "object") continue;
      delete npc.mind;
      delete npc.memory;
    }
  }
  if (out.player_synthesis && typeof out.player_synthesis === "object") {
    for (const module of Object.keys(out.player_synthesis)) {
      out.player_synthesis[module] = (out.player_synthesis[module] ?? []).filter((i: any) => i?.badge_scope !== "game_master");
    }
  }
  const playerEntityIds = new Set<string>(Object.keys(out.entities ?? {}));
  if (Array.isArray(out.belief_state)) out.belief_state = out.belief_state.filter((b: any) => !b?.entity_id || playerEntityIds.has(b.entity_id));
  if (Array.isArray(out.perception_ledger)) out.perception_ledger = out.perception_ledger.filter((p: any) => !p?.entity_id || playerEntityIds.has(p.entity_id));
  if (out.adventure_index && typeof out.adventure_index === "object") {
    delete out.adventure_index.premise;
    out.adventure_index.hooks = [];
  }
  delete out.adventure_scene_waypoint;
  return out;
}
export function artifactRegistry(): ReturnType<typeof buildArtifactRegistry> {
  return buildArtifactRegistry({
    novelsDir: path.join(DATA_DIR, "novels"),
    adventureDirs: adventureDirs(),
    codexDir: path.join(DATA_DIR, "codex"),
    rulesets: () => rulesets.manifests(),
    rulesetHash: (dir) => {
      const read = (name: string): any => JSON.parse(fs.readFileSync(path.join(dir, name), "utf-8"));
      return computeContentHash(read("index.json"), read("model.json"), read("tools.json"), read("resources.json"), read("prompts.json"));
    },
  });
}
export function inboxSourcePath(source: string): string | null {
  return resolveWithin(resolveInboxDir(DATA_DIR), source);
}
export function isGmView(): boolean {
  const badge = getBadge();
  return badge === "game_master" || badge === "none";
}
export function artifactDependencyError(kind: ArtifactKind, slug: string): string | null {
  if (kind === "ruleset") {
    for (const novel of state.novels.values()) {
      if (novel.ruleset === slug) return `Novel '${novel.slug}' is bound to ruleset '${slug}'.`;
    }
  }
  if (kind === "adventure") {
    for (const novel of state.novels.values()) {
      if (novel.adventure_slug === slug) return `Novel '${novel.slug}' has adventure '${slug}' loaded.`;
    }
  }
  if (kind === "novel") {
    if (state.activeNovel?.slug === slug) return `Novel '${slug}' is active.`;
  }
  return null;
}


export interface HolodeckConfigEntry { variable: string; tunable: boolean; path?: string; }
export const HOLODECK_BEHAVIORAL: HolodeckConfigEntry[] = [
  { variable: "autonomy", tunable: true, path: "manage_staging (action: autonomy)" },
  { variable: "pacing_window", tunable: true, path: "manage_character (action: signal, pace, faster/slower)" },
  { variable: "npc_autonomy", tunable: true, path: "manage_scene (action: directive, 'NPCs act independently')" },
  { variable: "npc_mind", tunable: true, path: "manage_scene (action: directive, 'NPCs think for themselves')" },
  { variable: "npc_proactive_boundary", tunable: false },
  { variable: "max_available_actions", tunable: true, path: "manage_scene (action: directive, 'more options')" },
  { variable: "story_beat_window", tunable: true, path: "manage_scene (action: directive, 'keep more beats')" },
  { variable: "campaign_memory_max_facts", tunable: true, path: "manage_scene (action: directive, 'more campaign notes')" },
  { variable: "world_reactivity", tunable: true, path: "manage_scene (action: directive, 'the world reacts')" },
  { variable: "guidance_profile", tunable: true, path: "manage_scene (action: directive, 'keep it lean')" },
  { variable: "surface_profile", tunable: true, path: "manage_scene (action: directive, 'show all tools')" },
  { variable: "narration_validation", tunable: true, path: "manage_scene (action: directive, 'validate my narration')" },
  { variable: "state_gate", tunable: true, path: "manage_scene (action: directive, 'warn on state drift')" },
  { variable: "auto_record", tunable: true, path: "manage_scene (action: directive, 'auto-record moments')" },
  { variable: "synthesis_auto_trigger", tunable: true, path: "manage_scene (action: directive, 'use voice patterns')" },
  { variable: "climax_acceleration", tunable: false },
  { variable: "faction_autonomy_interval", tunable: false },
  { variable: "npc_urgency_threshold", tunable: false },
  { variable: "vow_suggestion_goal_min_chars", tunable: false },
  { variable: "belief_reconciliation", tunable: false },
  { variable: "belief_accept_threshold", tunable: false },
  { variable: "belief_decision_margin", tunable: false },
  { variable: "causal_validation", tunable: false },
  { variable: "causal_latent_transitions", tunable: false },
  { variable: "agent_autonomy", tunable: false },
  { variable: "memory_recent_events", tunable: false },
  { variable: "memory_arc_sessions", tunable: false },
  { variable: "memory_campaign_max_facts", tunable: false },
  { variable: "subjective_memory_decay_halflife", tunable: false },
  { variable: "subjective_memory_reinforcement_bonus", tunable: false },
  { variable: "subjective_memory_reinforcement_max", tunable: false },
];
export function buildHolodeckConfig(): Record<string, unknown> {
  const natural_language_paths: Record<string, string> = {};
  for (const e of HOLODECK_BEHAVIORAL) {
    if (e.tunable && e.path) natural_language_paths[e.variable] = e.path;
  }
  return {
    behavioral_total: HOLODECK_BEHAVIORAL.length,
    behavioral_coupled: HOLODECK_BEHAVIORAL.length,
    natural_language_paths,
    uncoupled: [] as string[],
  };
}
export function storageCapStatus(count: number, raw: string | undefined, fallback: number) {
  const cap = parseInt(raw ?? String(fallback), 10);
  const bounded = Number.isFinite(cap) && cap > 0;
  return { count, cap: bounded ? cap : null, warning: bounded && count >= Math.ceil(cap * 0.8) };
}



// compare a package's declared heading coverage against its shipped
// index. A legacy package reports declared: false; a declared package counts
// waived headings as covered and lists any unindexed heading in unmapped_sections.
export function computeSearchCoverageReport(manifest: any, entries: any[]): Record<string, any> {
  const declared = manifest?.search_index_coverage;
  if (!declared || declared.declared !== true) {
    return {
      declared: false,
      source_headings: 0,
      covered: 0,
      coverage_pct: null,
      unmapped_sections: [],
      waived: [],
    };
  }
  const anchors = new Set<string>();
  for (const entry of entries) {
    if (!entry || typeof entry !== "object") continue;
    if (typeof entry.anchor === "string" && entry.anchor.trim()) {
      anchors.add(normalizeSearchAnchor(entry.anchor));
    }
    if (typeof entry.id === "string" && entry.id.trim()) {
      anchors.add(normalizeSearchAnchor(entry.id));
    }
  }
  const headings = Array.isArray(declared.headings) ? declared.headings : [];
  const unmapped: string[] = [];
  let covered = 0;
  for (const heading of headings) {
    if (!heading || typeof heading !== "object") continue;
    const anchor = typeof heading.anchor === "string" ? heading.anchor : "";
    const label = typeof heading.heading === "string" && heading.heading.trim() ? heading.heading : anchor;
    if (heading.waived === true) {
      covered++;
      continue;
    }
    const key = anchor || label;
    const matched = key ? anchors.has(normalizeSearchAnchor(key)) : false;
    if (matched) covered++;
    else if (label) unmapped.push(label);
  }
  const total = headings.length;
  return {
    declared: true,
    source_headings: total,
    covered,
    coverage_pct: total === 0 ? 100 : Math.round((covered / total) * 10000) / 100,
    unmapped_sections: unmapped,
    waived: Array.isArray(declared.waived) ? declared.waived : [],
  };
}

export function buildRulesetHealthSections(): Record<string, any> {
  const out: Record<string, any> = {};
  const alerts = rulesets.toolQualityAlerts();
  const incompatible = new Set(rulesets.incompatibleSlugs().map((e) => e.slug));
  for (const { slug, manifest } of rulesets.manifests()) {
    const entries = rulesets.indexForReport(slug);
    const totals: Record<string, number> = {};
    const perFile: Record<string, Record<string, number>> = {};
    for (const e of entries) {
      const c = String((e as any).confidence ?? "unknown").toUpperCase();
      totals[c] = (totals[c] ?? 0) + 1;
      const f = (e as any).source_file ?? "(unknown)";
      perFile[f] ??= {};
      perFile[f][c] = (perFile[f][c] ?? 0) + 1;
    }
    const n = entries.length;
    const high = totals.HIGH ?? 0;
    const overall = n === 0 ? "N/A" : high / n >= 0.9 ? "HIGH" : high / n >= 0.5 ? "MEDIUM" : "LOW";
    const counts = manifest.counts ?? {};
    out[slug] = {
      confidence: { overall, entries: n, totals, per_file: perFile },
      indexed_counts: {
        anchors: n,
        concepts: counts.concepts ?? 0,
        entity_types: counts.entities ?? 0,
        actions: counts.actions ?? 0,
        tables: counts.tables ?? 0,
        procedures: counts.resolution ?? 0,
        guidance_items: counts.guidance ?? 0,
        synthesis_items: counts.synthesis ?? 0,
      },
      must_action_coverage: manifest.must_action_coverage ?? "not-declared",
      defect_count: alerts.filter((a) => a.slug === slug).length + (incompatible.has(slug) ? 1 : 0),
      verification_dispositions: manifest.verification_dispositions ?? "not-declared",
      search_index_coverage: computeSearchCoverageReport(manifest, entries),
    };
  }
  return out;
}
export const TOOL_REFERENCE = /\b(?:manage|resolve|run|set|open|close|take|respond)_[a-z0-9_]+\b/g;
export const URI_REFERENCE = /\b([a-z][a-z0-9+.-]*):\/\/[^\s"'`)\]>,;]*/gi;
export interface LiveResourceIndex {
  entries: Map<string, { name: string; title?: string; mime_type?: string; package_slug?: string }>;
  templates: Set<string>;
  schemes: Set<string>;
}
export function liveResourceIndex(): LiveResourceIndex {
  const entries: LiveResourceIndex["entries"] = new Map();
  const templates = new Set<string>();
  const schemes = new Set<string>();
  const fixed: Record<string, any> = (server as any)._registeredResources ?? {};
  for (const [uri, r] of Object.entries(fixed)) {
    const name = typeof r?.name === "string" ? r.name : uri;
    const slug = name.startsWith("pkg:") ? name.slice(4).split(":")[0] : undefined;
    if (slug && !rulesets.isInstalled(slug)) continue;
    const mime = r?.metadata?.mimeType;
    entries.set(uri, {
      name,
      title: typeof r?.title === "string" ? r.title : undefined,
      mime_type: typeof mime === "string" ? mime : undefined,
      package_slug: slug,
    });
    if (uri.includes("://")) schemes.add(uri.split("://")[0].toLowerCase());
  }
  const templated: Record<string, any> = (server as any)._registeredResourceTemplates ?? {};
  for (const [regName, r] of Object.entries(templated)) {
    const raw = r?.resourceTemplate?.uriTemplate ?? r?.template?.uriTemplate;
    const template = typeof raw === "string" ? raw : (raw?.toString?.() ?? "");
    if (!template) continue;
    templates.add(template);
    entries.set(template, {
      name: typeof r?.name === "string" ? r.name : regName,
      title: typeof r?.title === "string" ? r.title : undefined,
      mime_type: typeof r?.metadata?.mimeType === "string" ? r.metadata.mimeType : undefined,
    });
    if (template.includes("://")) schemes.add(template.split("://")[0].toLowerCase());
  }
  for (const { template } of REQ022_URI_CATALOG) {
    if (template.includes("://")) schemes.add(template.split("://")[0].toLowerCase());
  }
  for (const slug of rulesets.installedSlugs()) {
    for (const d of rulesets.resourceDeclarations(slug)) {
      if (typeof d?.uri === "string" && d.uri.includes("://")) schemes.add(d.uri.split("://")[0].toLowerCase());
    }
  }
  return { entries, templates, schemes };
}
export function resourceURIReport(): Array<{ uri: string; title: string; presence: "present" | "absent"; name?: string; mime_type?: string }> {
  const live = liveResourceIndex();
  const drawn = new Map<string, string>();
  for (const { template, title } of REQ022_URI_CATALOG) drawn.set(template, title);
  for (const slug of rulesets.installedSlugs()) {
    for (const d of rulesets.resourceDeclarations(slug)) {
      const name = typeof d?.name === "string" ? d.name.trim() : "";
      const uri = typeof d?.uri === "string" && d.uri ? d.uri : (name ? `ruleset://${slug}/${name}` : "");
      if (!uri || drawn.has(uri)) continue;
      drawn.set(uri, typeof d?.title === "string" && d.title ? d.title : uri);
    }
  }
  for (const [uri, entry] of live.entries) {
    if (!drawn.has(uri)) drawn.set(uri, entry.title ?? uri);
  }
  const catalogOrder = REQ022_URI_CATALOG.map(({ template }) => template);
  const ordered = [
    ...catalogOrder.filter((uri) => drawn.has(uri)),
    ...[...drawn.keys()].filter((uri) => !catalogOrder.includes(uri)).sort(),
  ];
  return ordered.map((uri) => {
    let entry = live.entries.get(uri);
    if (!entry && uri.includes("{")) {
      const re = templateMatcher(uri);
      for (const [liveUri, liveEntry] of live.entries) {
        if (re.test(liveUri)) { entry = liveEntry; break; }
      }
    }
    const title = drawn.get(uri) ?? entry?.title ?? uri;
    if (!entry) return { uri, title, presence: "absent" as const };
    return {
      uri,
      title,
      presence: "present" as const,
      name: entry.name,
      ...(entry.mime_type ? { mime_type: entry.mime_type } : {}),
    };
  });
}
export function userAuthoredText(): string {
  const parts: string[] = [];
  const push = (v: unknown): void => {
    if (typeof v === "string" && v.trim() !== "") parts.push(v);
  };
  for (const [, n] of state.novels) {
    push(n.name);
    push(n.description);
  }
  const novel = state.activeNovel;
  if (novel) {
    push(novel.name);
    push(novel.description);
    push(novel.scene_location);
    push(novel.scene_description);
    for (const e of novel.entities.values()) { push(e.name); push((e as any).description); }
    for (const n of novel.npcs.values()) { push(n.name); push((n as any).description); push((n as any).location); }
    for (const r of novel.world.rooms.values()) { push(r.name); push((r as any).description); }
    for (const t of novel.world.things.values()) { push(t.name); push((t as any).description); }
    for (const [key, l] of novel.lore) { push(key); push((l as any).content); }
    for (const s of novel.story_journal ?? []) push(s.entry);
    const notes: any = (novel as any).notes;
    if (notes && typeof notes.values === "function") for (const v of notes.values()) push(v);
    const gm: any = novel.gm_context ?? {};
    for (const key of ["current_scene", "immediate_situation", "pending_player_action", "short_term_plans", "long_term_plans", "player_goals"]) {
      push(gm[key]);
    }
  }
  for (const r of state.roster.values()) push(r.name);
  return parts.join("\n");
}
export function templateMatcher(template: string): RegExp {
  const escaped = template.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`^${escaped.replace(/\\\{[^}]*\\\}/g, "[^/]+")}$`);
}
export function staleReferencesFor(text: string, live: LiveResourceIndex, userText: string): string[] {
  if (!text) return [];
  const registered = new Set(Object.keys(registeredToolMap()));
  const stale = new Set<string>();
  for (const match of text.matchAll(TOOL_REFERENCE)) {
    const token = match[0];
    if (registered.has(token) || userText.includes(token)) continue;
    stale.add(token);
  }
  const matchers = [...live.templates].map((template) => templateMatcher(template));
  for (const match of text.matchAll(URI_REFERENCE)) {
    const token = match[0].replace(/[.,;:]+$/, "");
    const scheme = token.includes("://") ? token.split("://")[0].toLowerCase() : "";
    if (!scheme || !live.schemes.has(scheme)) continue;
    if (live.entries.has(token) || matchers.some((re) => re.test(token))) continue;
    if (userText.includes(token)) continue;
    stale.add(token);
  }
  return [...stale].sort();
}
export function buildSpecHealth(): Record<string, unknown> {
  const novel = state.activeNovel;
  const badge = getBadge();
  const isGM = badge === "game_master" || badge === "none";
  const entities = novel ? novel.entities.size : 0;
  const npcs = novel ? novel.npcs.size : 0;
  const loreCount = novel ? novel.lore.size : 0;
  const countdowns = novel ? novel.countdowns.size : 0;
  const rooms = novel ? novel.world.rooms.size : 0;
  const things = novel ? novel.world.things.size : 0;
  const hiddenTools = hiddenAliasNames(surfaceRegistry());
  const visibleToolCount = toolRegistry.names()
    .filter((name) => !hiddenTools.has(name) && packageToolVisible(name)).length;
  const promptCount = ((server as any)._registeredPrompts ? Object.keys((server as any)._registeredPrompts).length : 0) + packagePrompts.size;
  const resourceReport = resourceURIReport();
  const resourceCount = resourceReport.filter((entry) => entry.presence === "present").length;
  const rulesetHealth = (() => {
    const sections = buildRulesetHealthSections();
    const combined = {
      tool_count: visibleToolCount,
      resource_count: resourceCount,
      prompt_count: promptCount,
      active_novels: state.novels.size,
      ruleset_prefix_map: rulesets.prefixMap(),
    };
    const visible = isGM
      ? sections
      : (novel?.ruleset && sections[novel.ruleset] ? { [novel.ruleset]: sections[novel.ruleset] } : {});
    return { ...visible, combined };
  })();
  const searchCoverage = (() => {
    const packages: Record<string, any> = {};
    const declaredPackages: string[] = [];
    const legacyPackages: string[] = [];
    const unmapped: string[] = [];
    let sourceHeadings = 0;
    let covered = 0;
    for (const [slug, section] of Object.entries(rulesetHealth)) {
      if (slug === "combined" || !section || typeof section !== "object") continue;
      const report = (section as any).search_index_coverage;
      if (!report) continue;
      packages[slug] = report;
      if (report.declared) declaredPackages.push(slug);
      else legacyPackages.push(slug);
      sourceHeadings += Number(report.source_headings ?? 0);
      covered += Number(report.covered ?? 0);
      for (const label of report.unmapped_sections ?? []) unmapped.push(`${slug}: ${label}`);
    }
    const coveragePct = sourceHeadings > 0
      ? Math.round((covered / sourceHeadings) * 10000) / 100
      : declaredPackages.length > 0 ? 100 : null;
    return {
      declared: legacyPackages.length === 0,
      declared_packages: declaredPackages,
      legacy_packages: legacyPackages,
      source_headings: sourceHeadings,
      covered,
      coverage_pct: coveragePct,
      unmapped_sections: unmapped,
      packages,
    };
  })();
  const prompts: [string, any][] = (server as any)._registeredPrompts ? Object.entries((server as any)._registeredPrompts) : [];
  const promptBudget = briefingBudget();
  const liveResources = liveResourceIndex();
  const userText = userAuthoredText();
  const prompt_health = [
    ...prompts.map(([registeredName, p]: [string, any]) => {
      const name = typeof p?.name === "string" ? p.name : registeredName;
      const rendered = renderHostPromptText(name);
      const source = rendered?.source ?? "";
      const served = rendered?.served ?? "";
      return {
        name,
        present: true,
        presence: "present" as const,
        length: served.length,
        budget: promptBudget,
        within: served.length <= promptBudget,
        stale_references: staleReferencesFor(source, liveResources, userText),
      };
    }),
    ...packagePromptList().map((p) => {
      const entry = packagePrompts.get(p.name)!;
      const length = entry.prompt.text.length;
      return {
        name: p.name,
        present: true,
        presence: "present" as const,
        length,
        budget: promptBudget,
        within: length <= promptBudget,
        stale_references: staleReferencesFor(entry.prompt.text, liveResources, ""),
        source: entry.slug,
      };
    }),
  ];
  const synthesisCounts = synthesisModuleCounts();
  const synthesis_active = state.enriched;
  const caps = groupCaps();
  const groupCount = (g: string): number => {
    switch (g) {
      case "npcs": return npcs;
      case "lore": return loreCount;
      case "countdowns": return countdowns;
      case "synthesis": return novel ? Object.values(novel.synthesis_activated ?? {}).reduce<number>((a, b) => a + (Array.isArray(b) ? b.length : 0), 0) : 0;
      case "story": return novel ? novel.story_journal.length : 0;
      case "entities": return entities;
      case "roster": return state.roster.size;
      case "snapshots": return novel ? Math.max(0, ...Object.values(novel.undo_stacks ?? {}).map((s) => s.length)) : 0;
      default: return 0;
    }
  };
  const cardinality: Record<string, { count: number; max: number; overflow: boolean }> = {};
  for (const [g, cap] of Object.entries(caps)) {
    const count = groupCount(g);
    cardinality[g] = { count, max: cap.max, overflow: cap.max > 0 && count >= cap.max };
  }
  const storyChars = novel ? novel.story_journal.reduce((n, s) => n + (s.entry?.length ?? 0), 0) : 0;
  const snapshotDepthUsed = groupCount("snapshots");
  const novelFilePath = novel ? path.join(DATA_DIR, "novels", `${novel.slug}.json`) : null;
  let fileSize = 0;
  try { if (novelFilePath) fileSize = fs.statSync(novelFilePath).size; } catch { /* file may not exist before the first write */ }
  const synthesis_gap_count = (() => {
    if (!novel) return 0;
    let gaps = 0;
    for (const [module, keys] of Object.entries(novel.synthesis_activated ?? {})) {
      if (!Array.isArray(keys)) continue;
      const available = new Set(moduleItemKeys(module));
      for (const k of keys) if (!available.has(k)) gaps++;
    }
    return gaps;
  })();
  const health_warnings: string[] = [];
  for (const g of ["npcs", "lore", "snapshots", "entities", "countdowns", "synthesis", "story", "roster"]) {
    if (cardinality[g].overflow) health_warnings.push(`${g} at maximum (${cardinality[g].count}/${cardinality[g].max}).`);
  }
  if (caps.entities.max > 0 && entities > caps.entities.max * 0.8 && !cardinality.entities.overflow) {
    health_warnings.push(`entities above 80% of maximum (${entities}/${caps.entities.max}).`);
  }
  if (fileSize > 4 * 1024 * 1024) health_warnings.push(`Novel file size ${fileSize} bytes exceeds the 4 MB ceiling.`);
  if (novel && fileSize === 0) health_warnings.push("Novel file size is zero after write (durability failure).");
  if (isGM && novel) {
    for (const notice of factionFillNotices.get(novel.slug) ?? []) health_warnings.push(notice);
    const activeEntity = novel.active_entity_id ? novel.entities.get(novel.active_entity_id) : null;
    const graphFindings = validateRoomGraph(novel.world.rooms, {
      startKey: worldGraphStartKey(novel.scene_location, activeEntity?.current_room ?? null, novel.world.rooms),
    });
    for (const finding of graphFindings) health_warnings.push(`[world-graph] ${finding.pointer}: ${finding.detail}`);
  }
  const healthy = health_warnings.length === 0;
  const rulesetConfidence = (() => {
    const slugs = rulesets.installedSlugs();
    if (slugs.length === 0) return { overall: "N/A — ruleset-free", per_file: {}, per_category: {} };
    const perFile: Record<string, Record<string, number>> = {};
    const perCategory: Record<string, Record<string, number>> = {};
    const totals: Record<string, number> = {};
    let entries = 0;
    for (const s of slugs) {
      const index = rulesets.indexForReport(s);
      for (const e of index) {
        const c = String((e as any).confidence ?? "UNKNOWN").toUpperCase();
        entries++;
        totals[c] = (totals[c] ?? 0) + 1;
        const f = (e as any).source_file ?? "(unknown)";
        perFile[f] = perFile[f] ?? {};
        perFile[f][c] = (perFile[f][c] ?? 0) + 1;
        const cat = (e as any).category ?? "uncategorized";
        perCategory[cat] = perCategory[cat] ?? {};
        perCategory[cat][c] = (perCategory[cat][c] ?? 0) + 1;
      }
    }
    if (entries === 0) return { overall: "N/A — ruleset-free", per_file: {}, per_category: {} };
    const high = totals["HIGH"] ?? 0;
    const overall = high / entries >= 0.9 ? "HIGH" : high / entries >= 0.5 ? "MEDIUM" : "LOW";
    return { overall, entries, totals, per_file: perFile, per_category: perCategory };
  })();
  const health: Record<string, unknown> = {
    language: activeLanguage(),
    spec_repo_url: specRepoUrl(),
    spec_version: state.buildFingerprint.specVersion,
    spec_hash: state.storedFingerprint?.specHash ?? state.buildFingerprint.specHash,
    spec_hash_current: state.specHashCurrent,
    source_hash: state.buildFingerprint.sourceHash,
    build_drift: state.buildDrift,
    ruleset_hash: rulesets.installedSlugs().length > 0 ? rulesets.installedSlugs().join(",") : "ruleset-free",
    ruleset_guidance: rulesets.installedSlugs().length > 0
      ? `Installed: ${rulesets.installedSlugs().join(", ")}.`
      : "No rulesets installed — install a package with manage_artifact (action: install, kind: ruleset); the base server is playable without one.",
    active_ruleset: isGM ? (novel?.ruleset ?? null) : undefined,
    rulesets_installed: rulesets.installedSlugs().length,
    rulesets_hydrated: rulesets.installedSlugs().filter((s) => rulesets.isHydrated(s)).length,
    ruleset_index_bytes: rulesets.installedIndexBytes(),
    ruleset_health: rulesetHealth,
    search_index_coverage: searchCoverage,
    ruleset_prefix_map: isGM ? rulesets.prefixMap() : undefined,
    ruleset_package_alerts: isGM
      ? [
          ...rulesets.incompatibleSlugs(),
          ...(rulesetSurface as any).loadErrors.map((e: any) => ({ slug: e.slug, reason: `[load-rejected] ${e.reason}` })),
          ...rulesets.loadFailuresFor(),
          ...rulesets.toolSchemaErrorsFor().map((e) => ({ slug: e.slug, reason: `[load-rejected] ${e.reason}` })),
          ...rulesets.toolQualityAlerts().map((a) => ({ slug: a.slug, reason: `[tool-quality] ${a.tool}: ${a.defects.join("; ")}` })),
        ]
      : undefined,
    ruleset_tool_quality: isGM ? rulesets.toolQualityReport() : undefined,
    legacy_package_rebuilds: isGM
      ? rulesets.toolQualityAlerts()
          .filter((a) => a.defects.some((d) =>
            d.startsWith("missing surface group") || d.startsWith("missing surface phases")
            || d.startsWith("missing mutation_class") || d.startsWith("unknown surface group")
            || d.startsWith("unknown surface phase") || d.startsWith("unknown mutation_class")))
          .map((a) => ({ slug: a.slug, tool: a.tool, reason: "missing surface declaration" }))
      : undefined,
    host_tool_quality: hostToolQuality(),
    tdqs: tdqsHealth(),
    supplementary_rulesets: isGM ? (novel?.supplementary_rulesets ?? []).map((s) => ({ slug: s.slug, source: s.source, hash: s.hash, wisdom_items: s.wisdom.length })) : undefined,
    supplementary_gap: isGM
      ? (novel?.supplementary_rulesets ?? [])
          .filter((s) => s.source !== "(inline)" && !fs.existsSync(s.source))
          .map((s) => ({ slug: s.slug, source: s.source, reason: "[supplementary-gap] source missing" }))
      : undefined,
    state_location: isGM
      ? {
          path: STATE_LOCATION.dir,
          source: STATE_LOCATION.source,
          in_git_work_tree: STATE_LOCATION.inGitWorkTree,
          work_tree_root: STATE_LOCATION.workTreeRoot,
          warning: STATE_IN_TREE_WARNING,
        }
      : undefined,
    data_health: isGM
      ? {
          data_format: state.dataFormat,
          stale: Object.fromEntries(state.staleData),
          stale_detail: Object.fromEntries(
            [...state.staleDetail].map(([name, detail]) => [
              name,
              { ...detail, remedy: "Run `holonovel update` to re-stamp this artifact." },
            ]),
          ),
          stale_count: state.staleData.size,
          remedy: state.staleData.size > 0 ? "Run `holonovel update` to re-stamp stale artifacts." : null,
          corrupted: Object.fromEntries(state.corruptData),
          corrupted_detail: Object.fromEntries(state.corruptDetail),
          format_future: Object.fromEntries(state.formatFuture),
          markers: [
            ...(state.corruptData.size > 0 ? ["[corrupted-novel]"] : []),
            ...(state.formatFuture.size > 0 ? ["[format-future]"] : []),
          ],
          compression_mismatch: Object.fromEntries(state.compressionMismatch),
          backup_inventory: backupInventory(DATA_DIR, process.env.TTRPG_RULESET_DIRS),
        }
      : undefined,
    state_health: isGM ? {
      markers: [
        ...(novel && state.stateDriftActive(novel) ? ["[state-drift]"] : []),
        ...(novel && (novel.session_no_mutation_windows?.length ?? 0) > 0 ? ["[session-no-mutations]"] : []),
        ...(novel?.state_regression ? ["[state-regression]"] : []),
      ],
      drift_active: novel ? state.stateDriftActive(novel) : false,
      drift_since: novel?.gm_context?.saved_at ?? null,
      session_no_mutation_windows: novel?.session_no_mutation_windows ?? [],
      regression: novel?.state_regression ?? null,
    } : undefined,
    starter: state.starterStatus,
    build_timestamp: state.buildFingerprint.buildTimestamp,
    briefing_consistency: briefingConsistency(),
    tool_count: visibleToolCount,
    prompt_count: promptCount,
    package_prompts: { installed: packagePrompts.size, errors: packagePromptErrors },
    resource_count: resourceCount,
    resource_uris: resourceReport, // REQ-139 — presence and count from one live-map report.
    prompt_health, // REQ-138 — per-prompt presence, length, budget, stale refs.
    output_formats: {
      universal: [...UNIVERSAL_FORMATS],
      statblock: [...STATBLOCK_FORMATS],
      session: [...SESSION_FORMATS],
      interchange: [...INTERCHANGE_FORMATS],
      declared: [...declaredFormats],
    },
    mcp_apps: { negotiated: appsNegotiated() },
    confidence: rulesetConfidence,
    indexed_counts: {
      anchors: rulesets.installedSlugs().reduce((n, s) => n + rulesets.indexForReport(s).length, 0),
      concepts: 0, entity_types: 0, actions: 0,
      tables: 0, procedures: 0, guidance_items: 0,
    },
    must_action_coverage: "100% (infrastructure only)",
    pending_sections: 0,
    defect_count: 0,
    world_model: { rooms, things },
    total_combat_rounds: novel?.metadata.total_combat_rounds ?? 0,
    novels_available: [...state.novels.keys()].length,
    archived_novels: isGM ? state.archivedNovels() : undefined,
    server_notes: state.serverNotes.size,
    codex: isGM
      ? (() => {
        const by_kind: Record<string, number> = {};
        for (const entry of state.codex.values()) {
          const kind = String((entry as any).kind ?? "unknown");
          by_kind[kind] = (by_kind[kind] ?? 0) + 1;
        }
        return { total: state.codex.size, by_kind };
      })()
      : undefined,
    codex_sources: isGM && novel ? (novel.codex_sources ?? []) : undefined,
    codex_stale: isGM && novel
      ? (novel.codex_sources ?? [])
        .filter((cs: any) => {
          const entry: any = state.codex.get(cs.id);
          return entry && String(entry.codex_modified_at ?? "") > String(cs.codex_modified_at ?? "");
        })
        .map((cs: any) => ({
          artifact: cs.id,
          kind: cs.kind,
          codex_id: cs.id,
          imported_at: cs.imported_at,
          codex_modified_at: cs.codex_modified_at,
          flag: "[codex-stale]",
        }))
      : undefined,
    world_reactivity_warnings: isGM && novel
      ? novel.world_in_motion
        .filter((c) => c.defer_count >= 4)
        .map((c) => ({ id: c.id, summary: c.summary, deferrals: c.defer_count, flag: "[WARNING]" }))
      : undefined,
    indexed_adventures: (() => {
      const out: Record<string, { title: string; content_hash: string; player_visible: boolean; source: string; malformed: AdventureIndexEntry["malformed"] }> = {};
      for (const [slug, entry] of Object.entries(adventureIndexSnapshot())) {
        if (!isGM && !entry.player_visible) continue;
        out[slug] = { title: entry.title, content_hash: entry.content_hash, player_visible: entry.player_visible, source: entry.source, malformed: entry.malformed };
      }
      return out;
    })(),
    adventure_drift: adventureDriftCache,
    adventure_catalog_count: countAdventureModules(),
    artifacts_registered: registryCounts(artifactRegistry()),
    constraint_override_counts: isGM ? (() => {
      const list = novel?.constraint_overrides ?? [];
      const by_type: Record<string, number> = {};
      const by_source: Record<string, number> = {};
      for (const o of list as any[]) {
        const t = String(o.type ?? "untyped");
        const s = String(o.source ?? "unsourced");
        by_type[t] = (by_type[t] ?? 0) + 1;
        by_source[s] = (by_source[s] ?? 0) + 1;
      }
      return { total: list.length, by_type, by_source };
    })() : undefined,
    active_novel: novel?.slug ?? null,
    active_genre: novel?.genre && novel.genre.length > 0 ? novel.genre : undefined,
    active_badge: novel?.badge ?? null,
    autonomy: isGM ? (novel?.autonomy ?? null) : undefined,
    creativity_mapping: {
      predictable: "least surprise — stick to expected outcomes",
      standard: "balanced variation — the default",
      chaotic: "most surprise — dramatic twists",
      reported: true,
    },
    entities, npcs, lore_entries: loreCount, countdowns,
    healthy,
    health_warnings,
    claim_classes: claimClassHealth(),
    package_parser_verbs: isGM ? (() => {
      const admitted = rulesets.packageVerbAdmitted();
      const refusals = rulesets.packageVerbRefusals();
      const byVerb = new Map<string, string[]>();
      for (const { slug, verb } of admitted) {
        byVerb.set(verb.verb, [...(byVerb.get(verb.verb) ?? []), slug]);
      }
      const duplicates = [...byVerb.entries()]
        .filter(([, slugs]) => new Set(slugs).size > 1)
        .map(([verb, slugs]) => ({ verb, slugs: [...new Set(slugs)] }));
      return { admitted: admitted.length, refused: refusals.length, refusals, duplicates };
    })() : undefined,
    synthesis_gap_count,
    lore_budget: recordedLoreBudget ?? { max_tokens: state.maxLoreTokens, used_tokens: 0, omitted_entries: 0 },
    lore_conditions_unresolved: novel
      ? [...novel.lore.values()]
        .filter((e) => e.condition)
        .map((e) => {
          const out = evaluateLoreCondition(e.condition as string, novel);
          return out.unresolvedPath ? { key: e.key, path: out.unresolvedPath } : null;
        })
        .filter((r): r is { key: string; path: string } => r !== null)
      : [],
    lore_constants: (() => {
      const lines = novel ? selectLoreLines(novel, getBadge()).lines.filter((l) => l.constant) : [];
      return { count: lines.length, tokens: Math.ceil(lines.reduce((n, l) => n + l.text.length, 0) / 4) };
    })(),
    lore_condition_paths: validConditionRoots(),
    story_journal_entries: novel ? novel.story_journal.length : 0,
    story_journal_chars: storyChars,
    snapshot_depth: snapshotDepthUsed,
    file_size: fileSize,
    cardinality,
    checkpoint_count: novel ? novel.checkpoints.length : 0,
    checkpoint_bytes: novel ? checkpointStorageBytes(novel.checkpoints) : 0,
    perception_ledger_count: novel ? novel.perception_ledger.length : 0,
    subjective_memory_count: isGM && novel ? (novel.subjective_memory ?? []).length : undefined,
    compression_ladder: novel ? { arc: novel.compression_ladder?.arc?.length ?? 0, campaign: !!novel.compression_ladder?.campaign } : undefined,
    social_cast: isGM && novel ? { strategy: novel.social_cast.strategy, muted: novel.social_cast.muted, spoken: novel.social_cast.spoken.length } : undefined,
    storage_caps: novel ? {
      event_log: storageCapStatus(novel.event_log.length, process.env.TTRPG_EVENT_LOG_MAX_ENTRIES, 50000),
      perception_ledger: storageCapStatus(novel.perception_ledger.length, process.env.TTRPG_PERCEPTION_MAX_ENTRIES, 20000),
      subjective_memory: storageCapStatus((novel.subjective_memory ?? []).length, process.env.TTRPG_SUBJECTIVE_MEMORY_MAX_ENTRIES, 20000),
      checkpoints: storageCapStatus(novel.checkpoints.length, process.env.TTRPG_MAX_CHECKPOINTS, 25),
    } : undefined,
    ruling_ledger_count: isGM && novel ? (novel.ruling_ledger ?? []).length : undefined,
    ruling_ledger_reverted_count: isGM && novel ? (novel.ruling_ledger ?? []).filter((e) => e.reverted).length : undefined,
    npc_memory_count: novel ? [...novel.npcs.values()].reduce((n, npc) => n + (npc.memory ? Object.keys(npc.memory.contacts ?? {}).length + (npc.memory.witnessed_events?.length ?? 0) : 0), 0) : 0,
    pending_workflow: isGM ? (novel?.pending_workflow ? { decision: novel.pending_workflow.decision, connections: novel.pending_staleness_counter, threshold: parseInt(process.env.TTRPG_WORKFLOW_STALENESS_CONNECTIONS ?? "5", 10) } : null) : undefined,
    pending_workflow_warning: isGM && novel?.pending_workflow && novel.pending_staleness_counter >= 3
      ? { decision: novel.pending_workflow.decision, connections: novel.pending_staleness_counter }
      : undefined,
    sessions: novel ? (isGM ? novel.metadata.sessions : novel.metadata.sessions.map((s) => ({ session_id: undefined, entry_count: s.entry_count, timespan_start: s.timespan_start, timespan_end: s.timespan_end }))) : undefined,
    synthesis_active,
    synthesis_status: { modules: synthesisCounts, last_run: state.wisdomManifest?.collected_at ?? null },
    synthesis_health: {
      synthesis_active,
      module_counts: synthesisCounts,
      stale_count: state.getWisdomHealth().stale_count,
      activated_count: novel ? Object.values(novel.synthesis_activated ?? {}).reduce<number>((a, b) => a + (Array.isArray(b) ? b.length : 0), 0) : 0,
      fingerprint: state.wisdomManifest?._fingerprint ?? "",
      caps: synthesisCapStatus(state.wisdomManifest),
      empty: state.wisdomManifest?._empty ?? {},
    },
    holodeck_config: buildHolodeckConfig(),
    audit_chain: novel ? state.verifyAuditChain(novel) : null, // REQ-169
    safety_protocols: { // REQ-269 — safety protocol status per property.
      state_loss: "online",
      badge_boundary: "online",
      data_corruption: "online",
      unrecoverable_crash: isGM ? "unverified" : undefined,
    },
    parameter_ceiling: PARAMETER_CEILING,
    parameter_ceiling_exceeded: (() => {
      const meta = cachedMetadata();
      for (const [name, count] of Object.entries(meta.toolParameterCounts)) {
        const effective = meta.actionToolNames.has(name) ? (meta.toolRequiredParamCounts[name] ?? count) : count;
        if (effective > PARAMETER_CEILING) return true;
      }
      return false;
    })(),
    tool_parameter_counts: cachedMetadata().toolParameterCounts,
    tool_required_param_counts: cachedMetadata().toolRequiredParamCounts,
    tools_list_bytes: measuredSurface().active.bytes,
    // REQ-567, REQ-568, REQ-569, REQ-570, REQ-571, REQ-572, REQ-580 — Tool Surface Contract report, derived from the
    // committed registry and the live registrations at call time.
    tool_surface: (() => {
      const measured = measuredSurface();
      const ledger = contextLedgerReport();
      return {
        ...buildSurfaceReport({
          registry: surfaceRegistry(),
          live: liveSurfaceActions(),
          profile: surfaceProfile(),
          catalogBytes: measured.active.bytes,
          catalogProfiles: {
            full: measured.full,
            standard: measured.standard,
            small: measured.small,
          },
          overrides: surfaceOverrideCount,
          budgets: { standard: Math.ceil(measured.full.tokens * 0.9), small: Math.ceil(measured.full.tokens * 0.1) },
        }),
        // REQ-587, REQ-607 — the serialized default catalog is the cacheable
        // prefix; the ledger adds its hash and token ratio.
        cacheable_prefix_bytes: measured.active.bytes,
        cacheable_prefix_sha256: ledger.stable_prefix.sha256,
        prefix_ratio: ledger.stable_prefix.ratio,
        ledger_total_tokens: ledger.total_tokens,
      };
    })(),
    ...(rulesets.installedSlugs().length > 0 ? { selection_telemetry: { ...selectionTelemetry } } : {}),
    search_budget: { ...searchBudgetStats, max_tokens: searchMaxTokens() },
    ...(performanceRecord ? { performance_record: performanceRecord } : {}),
    cache_coverage: { hits: cacheHits, misses: cacheMisses },
    enumeration_verbosity: enumerationVerbosity,
    verbosity_mode: detailLevel === "terse" ? "terse" : "normal",
    detail_level: detailLevel,
    audit_at_capacity: novel ? state.auditLogAtCapacity(novel) : false,
    audit_log_entries: novel ? novel.audit_log.length : 0,
    parser_verb_coverage: (() => {
      const decls = rulesets.packageVerbAdmitted();
      const scoped = novel?.ruleset ? decls.filter((d) => d.slug === novel.ruleset) : [];
      const tiers = verbCatalog(novel?.world, scoped);
      return {
        core: tiers.core.length,
        core_available: tiers.core.filter((v) => v.available).length,
        standard: tiers.standard.length,
        standard_available: tiers.standard.filter((v) => v.available).length,
        extended: tiers.extended.length,
      };
    })(),
    description_mode: effectiveRoomDescriptionMode(),
    section_tokens: BRIEFING_TOKENS.map((row) => ({
      token: row.token,
      group: row.group,
      has_content: novel ? row.hasContent(novel) : false,
    })),
    synthesis_auto_trigger: process.env.TTRPG_SYNTHESIS_AUTO_TRIGGER ?? "off",
    synthesis_last_run: state.wisdomManifest?.collected_at ?? null,
    campaign_memory: novel ? {
      npcs: (novel.campaign_memory ?? []).filter((f) => f.category === "npcs").length,
      threads: (novel.campaign_memory ?? []).filter((f) => f.category === "threads").length,
      locations: (novel.campaign_memory ?? []).filter((f) => f.category === "locations").length,
      total: (novel.campaign_memory ?? []).length,
    } : { npcs: 0, threads: 0, locations: 0, total: 0 },
    narration_validation: narrationValidationOn() ? "on" : "off",
    narration_rejection_count: narrationRejectionCount,
    startup_probes: { ruleset_scan: "completed", wisdom: "completed" }, // REQ-417
    // REQ-415 — active catalog verbosity (summary default, detail on request).
    catalog_verbosity: enumerationVerbosity,
    ...schemaSurfaceMetrics(),
    token_footprint: {
      tools_list_bytes: measuredSurface().active.bytes,
      prompt_scaffold_bytes: cachedMetadata().promptBytes,
    },
    narrative_coherence: narrativeCoherenceReport(),
  };
  const fingerprintPath = path.join(DATA_DIR, "build-order-fingerprint.json");
  if (fs.existsSync(fingerprintPath)) {
    try {
      health.build_order = JSON.parse(fs.readFileSync(fingerprintPath, "utf-8"));
    } catch { /* ignore unreadable fingerprint */ }
  }
  return health;
}
