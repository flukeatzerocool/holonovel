// Combat, condition, countdown, faction, vow, and relationship registrations and state helpers (entry-point split L4).

import { type RelationshipMarker } from "../core/server-helpers.js";
import { DEFAULT_BEAT, classifyStatus, climaxAcceleration, currentBeat, emitEvent, factionAutonomyInterval, groupDirectory, guardToolCall, notifyForBadge, registeredToolMap, surfaceRegistry, systemError, toolGroupSet, worldReactivityOn, zodToJsonSchema } from "../core/server-helpers.js";
import { DATA_DIR, __dirname, __set_adventureDriftCache, __set_adventureIndexCache, __set_narrationRejectionCount, __set_outputCounter, adventureDriftCache, adventureIndexCache, declaredFormats, detailLevel, knowledgeTools, narrationRejectionCount, outputCounter, pacingSessions, packagePromptErrors, packagePrompts, registeredPackageSlugs, relationshipLorePrompts, relationshipMarkers, roomDescriptionMode, rulesets, server, state, toolRegistry, worldModelTools } from "../index.js";
import { stateDriftBeatLines } from "./diagnostics.js";
import { parseAdventureProvenance } from "../core/adventure-provenance.js";
import { type AdventureStructure } from "../core/adventure.js";
import { adventureKey, extractAdventureStructure } from "../core/adventure.js";
import { deriveAnchor } from "../core/anchors.js";
import { AUDIT_APPEND_HEADROOM, AUDIT_CAP_EXEMPT_ACTIONS, appendsAuditEntry, capacityRefusal } from "../core/audit-gate.js";
import { actionKey } from "../core/badge-gate.js";
import { CharacterBuildInput, CharacterRules, ClassLevel, EquipmentItem, abilityNames, computeDerived, startingEquipmentFor } from "../core/character-creation.js";
import { fmtCofMetadata } from "../core/cof.js";
import { configBool, configInt } from "../core/config.js";
import { descriptorFor } from "../core/context-audit.js";
import { type ContextRequest, type ResolvedContext } from "../core/context.js";
import { resolveContext } from "../core/context.js";
import { type DivergenceResult } from "../core/divergence.js";
import { buildAliases, checkRecord, projectTruthFacts } from "../core/divergence.js";
import { summaryEntries } from "../core/enumeration.js";
import { type EventSource } from "../core/event-log.js";
import { appendEvent, evictToCap } from "../core/event-log.js";
import { compileKernel, renderWhoTheyAre } from "../core/identity.js";
import { capRefusal } from "../core/limits.js";
import { expandMacros } from "../core/macros.js";
import { type PerceptionKind, type PerceptionRecord, type PerceptionSense, type WitnessKind } from "../core/perception.js";
import { nextPerceptionId } from "../core/perception.js";
import { personalityFieldsFor, renderVoiceExample, voiceExamplesFor } from "../core/personality.js";
import { relationshipEdgesFor, relationshipEndpoints, relationshipPairKey, relationshipTokenPairKey, resolveRelationshipParty } from "../core/relationships.js";
import { seedConflictWarning } from "../core/rng.js";
import { presentEntityIds, presentIdsForLedger as presentIdsForLedgerDerivation, sessionsSince } from "../core/scene-ledger.js";
import { getBadge, novelSnapshot, requireGM, requireNovel } from "../core/server.js";
import { STATE_HASH_PROJECTION_VERSION } from "../core/state-hash.js";
import { AUDIT_CAP_CORRECTIVE, Badge, Countdown, DIFFICULTY_TRACKS, LoreEntry, NovelEntity, NovelState, NpcState, Relationship, WorldChange, appendStoryMoment, applyNovelState, exportNovelJSON, importNovelJSON } from "../core/state.js";
import { type ReinforcementEntry, type SubjectiveMemoryRecord, type ValidityWindow } from "../core/subjective.js";
import { assembleMemorySection, claimChainKey, deriveValidityWindows, eventState, playerProjection, selectForBriefing } from "../core/subjective.js";
import { surfaceAliasList } from "../core/surface-aliases.js";
import { RulesetPrompt, rollDice } from "../rulesets.js";
import { type AnnotationDirective } from "../world/model.js";
import { Direction, ROOM_DIRECTIONS, WorldModel, WorldRoom, annotationName, formatClock, oppositeDirection } from "../world/model.js";
import { isAudibleFrom, roomIsLit } from "../world/parser.js";
import { CallToolRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import * as crypto from "crypto";
import * as fs from "fs";
import * as path from "path";
import type { RegisterTool } from "./context.js";

export function registerCombatStatesTool(register: RegisterTool, name: string): void {
  if (name === "manage_combat") {
    register("manage_combat", {
    title: "Combat Encounter Management",
    description: "Manage combat encounters in the active Novel — encounter turn order, participants, and lifecycle, not per-entity conditions. damage resolves a weapon hit against an entity or NPC health stat with a transparent roll, applying the ruleset's zero-health condition. Mutating actions persist to the Novel and are audited; status does not mutate state. Revert the most recent mutation with manage_history (action: undo). init's seed only reorders the danger set; participants keep their given order. Use when: starting, advancing, ending a fight, changing its participants, or resolving damage. Do NOT use when: applying a status effect — use manage_condition (action: apply).",
    inputSchema: {
      action: z.enum(["init", "advance", "end", "add_participant", "remove_participant", "damage", "status"]).describe("init, advance, end, add_participant, remove_participant, damage, or status."),
      participants: z.array(z.string()).optional().describe("Entity identifiers participating (init)."),
      dangers: z.array(z.object({ name: z.string(), ac: z.number().optional(), hp: z.number().optional(), initiative_bonus: z.number().optional() })).optional().describe("Optional non-entity combatants (init)."),
      seed: z.string().optional().describe("Optional deterministic seed (init/damage)."),
      outcome: z.string().optional().describe("Optional text describing how combat ended (end)."),
      participant_id: z.string().optional().describe("Entity identifier (add_participant/remove_participant)."),
      target_id: z.string().optional().describe("Entity or NPC identifier to damage (damage)."),
      attacker_id: z.string().optional().describe("Entity or NPC identifier dealing the damage (damage)."),
      weapon: z.string().optional().describe("Weapon name reported in the result and audit entry (damage)."),
      dice: z.string().optional().describe("Damage dice notation without a modifier, e.g. 1d8 (damage)."),
      amount: z.number().optional().describe("Flat non-negative damage modifier; with no dice, the whole damage (damage)."),
      damage_type: z.string().optional().describe("Free-text damage type recorded in the audit entry (damage)."),
    },
  }, async (args: any) => {
    switch (args.action) {
      case "init": {
        requireGM();
        const novel = requireNovel();
        novelSnapshot();
        if (novel.combat && novel.combat.active) {
          return err("STATE_CONFLICT", "Combat already active — call `manage_combat (action: end)` first.");
        }
        const valid = new Set([...novel.entities.keys(), ...novel.npcs.keys()]);
        const unresolved = (args.participants ?? []).filter((p: string) => !valid.has(p));
        if (unresolved.length > 0) {
          return err("NOT_FOUND", `Participants not found: ${unresolved.join(", ")}. Valid entity/NPC IDs: ${[...valid].join(", ") || "(none)"}.`);
        }
        const combat = state.initCombat(novel, args.participants ?? [], args.dangers ?? [], args.seed);
        state.saveNovel(novel);
        return ok(`Combat started. Round ${combat.round}, ${combat.turn_order.length} participants. Turn: ${combat.turn_order[0]} (auto-advance mode).${seedWarningSuffix(args.seed)}`);
      }
      case "advance": {
        requireGM();
        const novel = requireNovel();
        novelSnapshot();
        const before = novel.combat;
        const resolved = before?.active ? before.turn_order[before.current_turn] : undefined;
        const resolvedRound = before?.round ?? 0;
        const resolvedTurn = (before?.current_turn ?? 0) + 1;
        const resolvedTotal = before?.turn_order.length ?? 0;
        const auditStart = state.combatTurnBoundary(novel);
        const auditEnd = novel.audit_log.length;
        const beforeRound = resolvedRound;
        const combat = state.advanceCombat(novel);
        if ((combat.round ?? 0) > beforeRound) novel.scene_tick += 1;
        const currentName = combat.turn_order[combat.current_turn];
        if (novel.npcs.has(currentName)) {
          const active = state.getActiveEntity();
          recordNpcInteraction(novel, currentName, active?.name ?? "the party", `engaged in combat (round ${combat.round})`, "hostile");
          recordCampaignMemory(novel, "npcs", `${currentName} engaged in combat (round ${combat.round})`);
        }
        state.saveNovel(novel);
        if (!resolved) return ok("Combat advanced.");
        return ok(state.combatTurnReport(novel, resolved, auditStart, auditEnd, resolvedTurn, resolvedRound, resolvedTotal));
      }
      case "end": {
        requireGM();
        const novel = requireNovel();
        novelSnapshot();
        const rounds = novel.combat?.round ?? 0;
        state.endCombat(novel, args.outcome ?? "Combat ended.");
        state.saveNovel(novel);
        return ok(`Combat ended after ${rounds} rounds${args.outcome ? `. Outcome: ${args.outcome}` : "."}`);
      }
      case "add_participant": {
        requireGM();
        const novel = requireNovel();
        novelSnapshot();
        const _combat = state.addCombatParticipant(novel, args.participant_id);
        state.saveNovel(novel);
        return ok(`'${args.participant_id}' added to combat.`);
      }
      case "remove_participant": {
        requireGM();
        const novel = requireNovel();
        novelSnapshot();
        const result = state.removeCombatParticipant(novel, args.participant_id);
        state.saveNovel(novel);
        if (result.ended) return ok("Combat ended — all participants removed.");
        return ok(`'${args.participant_id}' removed from combat.`);
      }
      case "damage": {
        requireGM();
        const novel = requireNovel();
        const targetId = args.target_id;
        const attackerId = args.attacker_id;
        if (!targetId) return err("INVALID_INPUT", "target_id is required for damage. Corrective action: pass an entity or NPC identifier.");
        if (!attackerId) return err("INVALID_INPUT", "attacker_id is required for damage. Corrective action: pass the attacking entity or NPC identifier.");
        const target: any = novel.entities.get(targetId) ?? novel.npcs.get(targetId);
        if (!target) {
          const valid = [...novel.entities.keys(), ...novel.npcs.keys()];
          return err("NOT_FOUND", `Target '${targetId}' not found. Valid entity/NPC IDs: ${valid.join(", ") || "(none)"}.`);
        }
        const stats = (target.stats ?? {}) as Record<string, any>;
        const healthKeys = ["hp", "current_hp", "hit_points"].filter((key) => typeof stats[key] === "number");
        if (healthKeys.length === 0) {
          return err("INVALID_INPUT", `Target '${targetId}' has no numeric health stat (hp, current_hp, or hit_points). Corrective action: bind a package with a stat block via ruleset_reference, or set the stat through the owning tool.`);
        }
        const rawDice = typeof args.dice === "string" ? args.dice.trim() : "";
        const hasDice = rawDice.length > 0;
        const hasAmount = typeof args.amount === "number";
        if (!hasDice && !hasAmount) {
          return err("INVALID_INPUT", "damage requires dice and/or amount. Corrective action: pass dice notation (e.g. 1d8), a positive amount, or both.");
        }
        if (hasAmount && (!Number.isInteger(args.amount) || args.amount < 0)) {
          return err("INVALID_INPUT", `amount must be a non-negative integer; got ${args.amount}.`);
        }
        if (hasDice && /[+-]/.test(rawDice.slice(1))) {
          return err("INVALID_INPUT", `dice '${rawDice}' must be a pure dice expression; pass modifiers as amount.`);
        }
        let diceTotal = 0;
        let diceRolls: number[] = [];
        let notation: string | undefined;
        if (hasDice) {
          try {
            const rolled = rollDice(rawDice, args.seed);
            diceTotal = rolled.total;
            diceRolls = rolled.dice;
            notation = rolled.notation;
          } catch (e: any) {
            return err("INVALID_INPUT", e.message);
          }
        }
        const modifier = hasAmount ? args.amount : 0;
        const total = diceTotal + modifier;
        if (!(total >= 1)) {
          return err("INVALID_INPUT", "Damage total must be at least 1. Corrective action: raise amount or supply dice.");
        }
        const primaryKey = healthKeys[0];
        const hpBefore = stats[primaryKey] as number;
        novelSnapshot();
        for (const key of healthKeys) stats[key] = Math.max(0, (stats[key] as number) - total);
        target.stats = stats;
        const primaryAfter = stats[primaryKey] as number;
        const lowest = Math.min(...healthKeys.map((key) => stats[key] as number));
        let condition: string | undefined;
        if (lowest <= 0) {
          condition = rulesetIncapacitationCondition(novel);
          if (!Array.isArray(target.conditions)) target.conditions = [];
          if (!target.condition_rounds) target.condition_rounds = {};
          if (!target.conditions.includes(condition)) target.conditions.push(condition);
        }
        const safetyTier = novel.autonomy?.safety ?? "safe";
        const deathCondition = rulesetDeathCondition(novel);
        const overkill = total > hpBefore;
        let deathApplied = false;
        let deathUnavailable = false;
        if (lowest <= 0 && safetyTier !== "safe") {
          const wantsDeath = safetyTier === "hardcore" || (safetyTier === "moderate" && overkill);
          if (wantsDeath && deathCondition) {
            if (!target.conditions.includes(deathCondition)) target.conditions.push(deathCondition);
            deathApplied = true;
          } else if (wantsDeath) {
            deathUnavailable = true;
          }
        }
        state.recordMutation(novel, "roll_weapon_damage", novel.npcs.has(targetId) ? "npc" : "entity");
        audit("roll_weapon_damage", {
          attacker: attackerId,
          target_id: targetId,
          ...(args.weapon ? { weapon: args.weapon } : {}),
          ...(notation ? { dice: notation, rolls: diceRolls } : {}),
          amount: modifier,
          total,
          hp_before: hpBefore,
          hp_after: primaryAfter,
          updated_keys: healthKeys,
          ...(args.damage_type ? { damage_type: args.damage_type } : {}),
          ...(condition ? { condition } : {}),
          safety_tier: safetyTier,
          overkill,
          death_applied: deathApplied,
          death_unavailable: deathUnavailable,
        });
        state.saveNovel(novel);
        const parts = [args.weapon ? `${args.weapon}` : "unarmed"];
        if (notation) parts.push(`${notation} (${diceRolls.join(", ")})${modifier > 0 ? ` + ${modifier}` : ""}`);
        else parts.push("flat");
        parts.push(`= ${total} damage`);
        const typeSuffix = args.damage_type ? ` [${args.damage_type}]` : "";
        const conditionSuffix = condition ? ` Incapacitated: ${condition}.` : "";
        let safetySuffix = "";
        if (lowest <= 0) {
          if (safetyTier === "safe") {
            safetySuffix = " Safety (safe): no permanent death — the target is incapacitated.";
          } else if (deathApplied) {
            safetySuffix = safetyTier === "moderate"
              ? ` Safety (moderate): killing blow — death condition '${deathCondition}' applied.`
              : ` Safety (hardcore): death condition '${deathCondition}' applied.`;
          } else if (deathUnavailable) {
            safetySuffix = ` Safety (${safetyTier}): death condition unavailable (no ruleset declaration).`;
          } else {
            safetySuffix = ` Safety (${safetyTier}): incapacitated; a killing blow would be fatal.`;
          }
        }
        return ok(`${parts.join(": ")} to '${target.name ?? targetId}' (${targetId})${typeSuffix}. HP ${hpBefore} → ${primaryAfter}.${conditionSuffix}${safetySuffix}`);
      }
      case "status": {
        const novel = requireNovel();
        return raw(JSON.stringify(novel.combat ?? { active: false }, null, 2));
      }
      default:
        return err("INVALID_INPUT", `Unknown combat action '${args.action}'. Valid actions: init, advance, end, add_participant, remove_participant, status.`);
    }
  });
  } else if (name === "manage_countdown") {
    register("manage_countdown", {
    title: "Countdown Manager",
    description: "Manage countdown timers in the active Novel. set accepts a starting tick count and optional total; advance fires the configured world_effect when the countdown reaches its threshold, and on_scene_transition advances it automatically; advancing a faction clock's countdown advances that faction instead. direction shifts NPC dispositions only when scope is also set. remove is GM-only and deletes the timer without firing its world_effect. Mutating actions persist to the Novel and are audited; list is read-only. Use when: starting, advancing, removing, or listing clocks. Do NOT use when: tracking a vow's progress — use manage_vow (action: milestone). Revert with manage_history (action: undo).",
    inputSchema: {
      action: z.enum(["set", "advance", "remove", "list"]).describe("set, advance, remove, or list."),
      name: z.string().optional().describe("Countdown name (set/advance/remove)."),
      ticks: z.number().min(0).optional().describe("Starting ticks (set)."), due_in_minutes: z.number().int().min(1).optional().describe("Minutes from now for an immutable due stamp (set; REQ-666)."),
      total: z.number().min(1).optional().describe("Optional capacity for decrement refills (set; defaults to ticks)."),
      type: z.enum(["round", "narrative"]).optional().describe("round or narrative (set)."),
      clock_type: z.enum(["danger", "racing", "linked", "tug_of_war", "faction", "mission"]).optional().describe("Interaction model (set): danger (default), racing, linked, tug_of_war, faction, or mission."),
      opposes: z.string().optional().describe("Opposing clock name for a racing pair (set)."),
      link_countdown: z.object({
        parent_name: z.string().describe("The clock whose completion unlocks the child."),
        child_name: z.string().describe("The clock to lock until the parent completes."),
      }).optional().describe("Link two existing clocks (set): the child stays locked until the parent fires."),
      retreat_countdown: z.number().int().min(0).optional().describe("Ticks to retreat on a tug_of_war clock (advance)."),
      scope: z.string().optional().describe("Optional scope name (set)."),
      badge_scope: z.enum(["game_master", "shared"]).optional().describe("Clock visibility (set): game_master hides the clock from the Player badge; shared (default) shows it (REQ-073)."),
      direction: z.string().optional().describe("Optional direction: increment or decrement (set)."),
      on_scene_transition: z.boolean().optional().describe("When true, advance on each scene transition (set)."),
      triggers: z.array(z.string()).optional().describe("Optional world-model triggers (set)."),
      world_effect: z.object({
        type: z.enum(["describe", "property", "exit"]).describe("The effect kind."),
        target: z.string().describe("The effect target."),
        direction: z.string().optional().describe("Optional direction (for exits)."),
        destination: z.string().optional().describe("Optional destination (for exits)."),
        property: z.string().optional().describe("Optional property (for property effects)."),
        value: z.string().optional().describe("Optional value (for property effects)."),
      }).optional().describe("Optional world-model effect applied when the countdown fires (set)."),
      survival: z.object({
        bundle_increment: z.number().min(0).optional().describe("Ticks a bundle adds when taken (REQ-622c)."),
        per_use_decrement: z.number().min(0).optional().describe("Ticks one scene-transition use subtracts (REQ-622c)."),
        last_light_ticks: z.number().min(1).optional().describe("Length of the last-light countdown (REQ-622c)."),
        light_thing: z.string().optional().describe("Thing whose lit state is the resource's light (REQ-622c)."),
        unit_countdown: z.string().optional().describe("Countdown spent per relight (REQ-622c)."),
      }).optional().describe("Survival-resource parameters applied when a room hazard names this countdown (set; REQ-622c)."),
    },
  }, async (args: any) => {
    switch (args.action) {
      case "set": {
        requireGM();
        const novel = requireNovel();
        novelSnapshot();
        if (args.link_countdown) {
          const { parent_name: parentName, child_name: childName } = args.link_countdown;
          const parent = novel.countdowns.get(parentName);
          const child = novel.countdowns.get(childName);
          if (!parent || !child) {
            return err("NOT_FOUND", `link_countdown requires two active countdowns. Valid: ${[...novel.countdowns.keys()].join(", ") || "(none)"}.`);
          }
          if (parentName === childName) return err("INVALID_INPUT", "link_countdown parent and child must differ.");
          if (child.linked_parent) return err("INVALID_INPUT", `Countdown '${childName}' is already linked to '${child.linked_parent}'.`);
          let cursor: typeof parent | undefined = parent;
          for (let i = 0; cursor && i < 32; i++) {
            if (cursor.linked_parent === childName) return err("INVALID_INPUT", "link_countdown would create a cycle.");
            cursor = cursor.linked_parent ? novel.countdowns.get(cursor.linked_parent) : undefined;
          }
          child.linked_parent = parentName;
          if (parent.clock_type !== "linked") parent.clock_type = "linked";
          if (child.clock_type !== "linked") child.clock_type = "linked";
          state.saveNovel(novel);
          audit("link_countdown", { parent: parentName, child: childName });
          return ok(`Countdown '${childName}' linked to '${parentName}' — it stays locked until the parent completes.`);
        }
        const { name, ticks, total, type, scope, direction, on_scene_transition, triggers, world_effect, survival, clock_type, opposes, badge_scope, due_in_minutes } = args;
        if (opposes !== undefined) {
          if (opposes === name) return err("INVALID_INPUT", "A clock cannot oppose itself.");
          if (!novel.countdowns.has(opposes)) {
            return err("NOT_FOUND", `Opposing clock '${opposes}' not found. Valid clocks: ${[...novel.countdowns.keys()].join(", ") || "(none)"}.`);
          }
        }
        if (!novel.countdowns.has(name)) {
          const cdRefusal = capGuard("countdowns", novel.countdowns.size);
          if (cdRefusal) return cdRefusal;
        }
        const existingCd = novel.countdowns.get(name);
        const nextTicks = ticks ?? existingCd?.ticks ?? existingCd?.total ?? 1;
        novel.countdowns.set(name, {
          name,
          ticks: nextTicks,
          total: total ?? existingCd?.total ?? ticks ?? nextTicks,
          type: type ?? existingCd?.type ?? "narrative",
          clock_type: clock_type ?? existingCd?.clock_type,
          opposes: opposes ?? existingCd?.opposes,
          scope: scope ?? existingCd?.scope,
          badge_scope: badge_scope ?? existingCd?.badge_scope ?? "shared",
          direction: direction ?? existingCd?.direction,
          on_scene_transition: on_scene_transition ?? existingCd?.on_scene_transition,
          triggers: triggers ?? existingCd?.triggers,
          world_effect: world_effect ?? existingCd?.world_effect,
          survival: survival ?? existingCd?.survival,
          created_scene_index: existingCd?.created_scene_index ?? novel.scene_history.length, due_minute: existingCd?.due_minute ?? (due_in_minutes !== undefined ? novel.clock.minutes + due_in_minutes : undefined), due_stamp: existingCd?.due_stamp ?? (due_in_minutes !== undefined ? formatClock({ ...novel.clock, minutes: novel.clock.minutes + due_in_minutes }) : undefined),
        });
        if (opposes !== undefined) {
          const opponent = novel.countdowns.get(opposes)!;
          opponent.opposes = name;
        }
        state.recordMutation(novel, "set_countdown", "countdown");
        state.saveNovel(novel);
        audit("set_countdown", { name, ticks: nextTicks, total: total ?? existingCd?.total ?? nextTicks, type, on_scene_transition, triggers, world_effect: world_effect?.type });
        return ok(`Countdown '${name}' set (${nextTicks} ticks, ${type ?? existingCd?.type ?? "narrative"})${triggers && triggers.length > 0 ? `, ${triggers.length} world trigger${triggers.length === 1 ? "" : "s"}` : ""}.`);
      }
      case "advance": {
        requireGM();
        const novel = requireNovel();
        novelSnapshot();
        const cd = novel.countdowns.get(args.name);
        if (!cd) return err("NOT_FOUND", `Countdown '${args.name}' not found.`);
        if (cd.linked_parent) {
          const parent = novel.countdowns.get(cd.linked_parent);
          if (parent) {
            return err("STATE_CONFLICT", `Countdown '${cd.name}' is locked until '${parent.name}' completes.`);
          }
          cd.linked_parent = undefined;
        }
        if (args.retreat_countdown !== undefined) {
          if (cd.clock_type !== "tug_of_war") {
            return err("INVALID_INPUT", `retreat_countdown requires a tug_of_war clock; '${cd.name}' is ${cd.clock_type ?? "danger"}.`);
          }
          const amount = Math.max(0, Math.floor(Number(args.retreat_countdown)));
          cd.ticks = Math.max(0, cd.ticks - amount);
          state.saveNovel(novel);
          audit("retreat_countdown", { name: cd.name, retreat: amount, remaining: cd.ticks });
          return ok(`Countdown ${cd.name} retreated ${amount} tick${amount === 1 ? "" : "s"} to ${cd.ticks}.`);
        }
        const faction = factionForCountdown(novel, cd);
        if (faction) {
          advanceFactionClock(novel, faction, 1);
          state.saveNovel(novel);
          return ok(`Faction clock '${cd.name}' advanced to ${faction.clock ?? 0}/${faction.clock_max} (${faction.status}).`);
        }
        const dir = cd.direction === "increment" ? 1 : -1;
        cd.ticks = Math.max(0, Math.min(cd.total, cd.ticks + dir));
        if ((dir > 0 && cd.ticks >= cd.total) || (dir < 0 && cd.ticks <= 0)) {
          if (worldModelTools.expireSurvivalWithUnit(novel, args.name, cd)) {
            state.saveNovel(novel);
            return ok(`Countdown '${args.name}' extended by last light.`);
          }
          const modelNotes = applyClockModelOnFire(novel, args.name, cd);
          novel.countdowns.delete(args.name);
          if ((cd as any).world_effect) {
            const eff = (cd as any).world_effect;
            const applied = applyWorldEffect(novel, eff);
            audit("countdown_effect", { countdown: args.name, effect: eff, applied: applied?.applied ?? false, warning: applied?.warning ?? null }, applied?.warning ? "[WARNING]" : undefined);
          }
          const direction = cd.direction?.toLowerCase() ?? "";
          const toward = direction.includes("hostile") ? "hostile" : direction.includes("benign") ? "friendly" : null;
          if (toward && cd.scope) {
            for (const [, npc] of novel.npcs) {
              if (npc.location && npc.location.toLowerCase() === cd.scope!.toLowerCase()) {
                const prev = npc.disposition ?? "neutral";
                npc.disposition = shiftDisposition(prev, toward);
                audit("countdown-disposition", { npc: npc.id, countdown: args.name, from: prev, to: npc.disposition });
              }
            }
          }
          audit("countdown_expired", { name: args.name });
          emitEvent("countdown_fire", { name: args.name, ticks: 0 });
          state.saveNovel(novel);
          return ok(`Countdown '${args.name}' expired. Recorded in audit log.${modelNotes.length ? "\n" + modelNotes.join("\n") : ""}`);
        }
        state.saveNovel(novel);
        audit("advance_countdown", { name: args.name, remaining: cd.ticks });
        return ok(`Countdown ${args.name}: ${cd.ticks} ticks remaining.`);
      }
      case "remove": {
        requireGM();
        const novel = requireNovel();
        novelSnapshot();
        if (!novel.countdowns.has(args.name)) return err("NOT_FOUND", `Countdown '${args.name}' not found.`);
        novel.countdowns.delete(args.name);
        state.saveNovel(novel);
        audit("remove_countdown", { name: args.name });
        return ok(`Countdown '${args.name}' removed.`);
      }
      case "list": {
        const novel = requireNovel();
        const badge = getBadge();
        const isGM = badge === "game_master" || badge === "none";
        const rows = [...novel.countdowns.entries()].map(([name, cd]) => ({ name, ticks: cd.ticks, type: cd.type, ...(isGM ? { total: cd.total, scope: cd.scope, direction: cd.direction, due_stamp: cd.due_stamp ?? null, due_minute: cd.due_minute ?? null } : {}) }));
        return raw(JSON.stringify(rows, null, 2));
      }
      default:
        return err("INVALID_INPUT", `Unknown countdown action '${args.action}'. Valid actions: set, advance, remove, list.`);
    }
  });
  } else if (name === "manage_condition") {
    register("manage_condition", {
    title: "Condition Management",
    description: "Manage mechanical or narrative conditions on entities. apply attaches a named condition to one entity; rounds is a positive round count, and omitting it (or passing 0) leaves the condition without an expiry. Re-applying an active condition warns instead of duplicating it, and remove deletes the condition and its round counter. The GM or Editor may act on any entity or NPC; the Player may apply or remove on their own active entity only and is refused on any other. Mutations persist to the Novel, are audited, and are undoable via manage_history (action: undo); list is read-only. Use when: applying, removing, or listing conditions. Do NOT use when: recording damage or combat state — use manage_combat (action: init/advance/damage).",
    inputSchema: {
      action: z.enum(["apply", "remove", "list"]).describe("apply, remove, or list."),
      entity_id: z.string().optional().describe("The entity to affect (apply/remove)."),
      condition: z.string().optional().describe("The condition name (apply/remove)."),
      rounds: z.number().optional().describe("Optional duration in rounds (apply)."),
    },
  }, async (args: any) => {
    switch (args.action) {
      case "apply": {
        const novel = requireNovel();
        const conditionRefusal = conditionAccessRefusal(args.entity_id);
        if (conditionRefusal) return conditionRefusal;
        novelSnapshot();
        const entity = novel.entities.get(args.entity_id) ?? novel.npcs.get(args.entity_id);
        if (!entity) return err("NOT_FOUND", `Entity '${args.entity_id}' not found.`);
        const { list: catalogue, validate } = conditionCatalogue(novel);
        if (validate && !catalogue.includes(args.condition)) {
          return err("INVALID_INPUT", `Unknown condition '${args.condition}'. Valid conditions: ${catalogue.join(", ")}.`);
        }
        if (!entity.conditions) entity.conditions = [];
        if (!entity.condition_rounds) entity.condition_rounds = {};
        if (entity.conditions.includes(args.condition)) {
          return warn("Condition already active.");
        }
        entity.conditions.push(args.condition);
        if (args.rounds) entity.condition_rounds[args.condition] = args.rounds;
        audit("apply_condition", { entity_id: args.entity_id, condition: args.condition, ...(args.rounds ? { rounds: args.rounds } : {}) }, "[OK]");
        state.saveNovel(novel);
        return ok(`'${args.condition}' applied to '${args.entity_id}'${args.rounds ? ` for ${args.rounds} rounds` : ""}.`);
      }
      case "remove": {
        const novel = requireNovel();
        const conditionRefusal = conditionAccessRefusal(args.entity_id);
        if (conditionRefusal) return conditionRefusal;
        novelSnapshot();
        const entity = novel.entities.get(args.entity_id) ?? novel.npcs.get(args.entity_id);
        if (!entity) return err("NOT_FOUND", `Entity '${args.entity_id}' not found.`);
        if (!entity.conditions) return warn("Condition not present.");
        if (!entity.conditions.includes(args.condition)) return warn("Condition not present.");
        entity.conditions = entity.conditions.filter((c: string) => c !== args.condition);
        delete entity.condition_rounds[args.condition];
        audit("remove_condition", { entity_id: args.entity_id, condition: args.condition }, "[OK]");
        state.saveNovel(novel);
        return ok(`'${args.condition}' removed from '${args.entity_id}'.`);
      }
      case "list": {
        const novel = requireNovel();
        const badge = getBadge();
        const isGM = badge === "game_master" || badge === "none";
        const rows: any[] = [];
        for (const [id, e] of novel.entities) if ((e as any).conditions?.length) rows.push({ entity_id: id, conditions: (e as any).conditions, ...(isGM ? { rounds: (e as any).condition_rounds } : {}) });
        for (const [id, n] of novel.npcs) if ((n as any).conditions?.length) rows.push({ entity_id: id, conditions: (n as any).conditions, ...(isGM ? { rounds: (n as any).condition_rounds } : {}) });
        return raw(JSON.stringify(rows, null, 2));
      }
      default:
        return err("INVALID_INPUT", `Unknown condition action '${args.action}'. Valid actions: apply, remove, list.`);
    }
  });
  } else if (name === "manage_faction") {
    register("manage_faction", {
    title: "Faction Management",
    description: "Manage organizations in the active Novel: create, update, remove, or list factions, each carrying a name, description, goals, resources, optional territory room names, and an optional progress clock. name is required to create and faction_id targets an existing faction; the progress clock is Novel-internal and not set directly, and a faction without one carries goals and resources only. create with goals also creates a Game Master-only countdown mirroring the clock; create, update, and remove require the GM or Editor badge and persist to the Novel; remove deletes the faction and that countdown, so both are undoable via manage_history (action: undo); list is read-only and returns a GM-filtered projection to a Player. Use when: creating, revising, removing, or listing factions. Do NOT use when: tracking a faction's territory rooms — use manage_world (action: create_room).",
    inputSchema: {
      action: z.enum(["create", "update", "remove", "list"]).describe("create, update, remove, or list."),
      detail: z.boolean().optional().describe("Return full faction records instead of summary entries (list)."),
      name: z.string().optional().describe("Faction name (create)."),
      faction_id: z.string().optional().describe("Faction identifier (update/remove)."),
      description: z.string().optional().describe("Optional description."),
      goals: z.array(z.string()).optional().describe("Optional goals."),
      resources: z.string().optional().describe("Optional resources."),
      territory: z.array(z.string()).optional().describe("Optional territory names."),
    },
  }, async (args: any) => {
    switch (args.action) {
      case "create": {
        requireGM();
        const novel = requireNovel();
        const { name, description, goals, resources, territory } = args;
        if (novel.factions.some(f => f.name === name)) return err("STATE_CONFLICT", `Faction '${name}' already exists.`);
        novelSnapshot();
        const faction = {
          id: `faction_${Date.now().toString(36)}`,
          name, description: description ?? "", goals: goals ?? [], resources: resources ?? "", clock: 0, clock_max: 10, status: "neutral",
          territory: territory ?? undefined,
        };
        novel.factions.push(faction);
        createFactionClockMirror(novel, faction);
        state.saveNovel(novel);
        audit("create_faction", { name, description, goals, territory });
        return ok(`Faction '${name}' created (${faction.id}).`);
      }
      case "update": {
        requireGM();
        const novel = requireNovel();
        const { faction_id, action: _action, ...fields } = args;
        const faction = novel.factions.find(f => f.id === faction_id);
        if (!faction) return err("NOT_FOUND", `Faction '${faction_id}' not found.`);
        novelSnapshot();
        Object.assign(faction, fields);
        if (fields.goals) {
          const goals: string[] = faction.goals ?? [];
          if (goals.length > 0 && !goals.includes(faction.status)) faction.status = goals[0];
        }
        if (hasFactionClock(faction)) {
          if ((faction.clock ?? 0) > (faction.clock_max ?? 0)) faction.clock = faction.clock_max;
          if (novel.countdowns.has(faction.name)) syncFactionClock(novel, faction);
          else createFactionClockMirror(novel, faction);
        }
        state.saveNovel(novel);
        return ok(`Faction '${faction.name}' updated.`);
      }
      case "remove": {
        requireGM();
        const novel = requireNovel();
        const idx = novel.factions.findIndex(f => f.id === args.faction_id);
        if (idx === -1) return err("NOT_FOUND", `Faction '${args.faction_id}' not found.`);
        const name = novel.factions[idx].name;
        novelSnapshot();
        const mirror = novel.countdowns.get(name);
        if (mirror?.clock_type === "faction") novel.countdowns.delete(name);
        novel.factions.splice(idx, 1);
        state.saveNovel(novel);
        audit("remove_faction", { faction_id: args.faction_id });
        return ok(`Faction '${name}' removed.`);
      }
      case "list": {
        const novel = requireNovel();
        const badge = getBadge();
        const isGM = badge === "game_master" || badge === "none";
        const rows = isGM ? novel.factions : novel.factions.map(factionProjection);
        if (wantsDetail(args.detail)) {
          return raw(JSON.stringify(rows, null, 2));
        }
        return raw(JSON.stringify(summaryEntries("faction", rows), null, 2));
      }
      default:
        return err("INVALID_INPUT", `Unknown faction action '${args.action}'. Valid actions: create, update, remove, list.`);
    }
  });
  } else if (name === "manage_relationship") {
    register("manage_relationship", {
    title: "Relationship Management",
    description: "Manage directed relationships between entities, NPCs, or factions. set is keyed by the ordered (entity_a, entity_b) pair and updates type, value, or description in place rather than duplicating; type is one of ally, rival, hostile, neutral, mentor, dependent, or suspicious, and value is an optional numeric strength. A flip to rival or hostile also shifts each involved NPC's disposition one step toward the new type; a flip away does not soften it. get returns outgoing and incoming edges separately. set requires the GM or Editor badge, persists to the Novel, and is undoable via manage_history (action: undo); get is read-only. Use when: setting or reading how two parties relate. Do NOT use when: tracking faction standing or progress — use manage_faction (action: update).",
    inputSchema: {
      action: z.enum(["set", "get"]).describe("set or get."),
      entity_a: z.string().optional().describe("The source entity (set)."),
      entity_b: z.string().optional().describe("The target entity (set)."),
      type: z.enum(["ally", "rival", "hostile", "neutral", "mentor", "dependent", "suspicious"]).optional().describe("Relationship type (set)."),
      value: z.number().optional().describe("Optional relationship strength (set)."),
      description: z.string().optional().describe("Optional description (set)."),
      entity_id: z.string().optional().describe("Entity whose relationships to list (get)."),
    },
  }, async (args: any) => {
    switch (args.action) {
      case "set": {
        requireGM();
        const novel = requireNovel();
        novelSnapshot();
        const pairKey = relationshipTokenPairKey(novel, args.entity_a, args.entity_b);
        const idx = novel.relationships.findIndex(r => relationshipPairKey(novel, r) === pairKey);
        const previousType = idx >= 0 ? novel.relationships[idx].type : "neutral";
        let row: Relationship;
        if (idx >= 0) {
          row = novel.relationships[idx];
          if (args.type !== undefined) row.type = args.type;
          if (args.value !== undefined) row.value = args.value;
          if (args.description !== undefined) row.description = args.description;
        } else {
          row = { entity_a: args.entity_a, entity_b: args.entity_b, type: args.type, value: args.value, description: args.description };
          novel.relationships.push(row);
        }
        const effType = row.type;
        if (shouldMarkRelationshipChange(previousType, effType)) {
          recordRelationshipMarker(novel, row, effType ?? "", previousType);
        }
        const shifted = previousType !== effType && (effType === "rival" || effType === "hostile");
        if (shifted) {
          shiftRelationshipDispositions(novel, row);
        }
        state.saveNovel(novel);
        audit("relationship_set", {
          entity_a: row.entity_a,
          entity_b: row.entity_b,
          type: effType,
          previous: previousType,
        });
        return ok(`Relationship set: ${args.entity_a} -> ${args.entity_b} (${effType}).${shifted ? ` Both NPCs' dispositions shifted one step toward ${effType}.` : ""}`);
      }
      case "get": {
        requireGM();
        const novel = requireNovel();
        const { outgoing, incoming } = relationshipEdgesFor(novel, args.entity_id);
        return raw(JSON.stringify({ outgoing, incoming }, null, 2));
      }
      default:
        return err("INVALID_INPUT", `Unknown relationship action '${args.action}'. Valid actions: set, get.`);
    }
  });
  } else if (name === "manage_vow") {
    register("manage_vow", {
    title: "Vow Management",
    description: "Track narrative vows, quests, and obligations with milestones. set creates a vow and suggests a linked mission countdown whose total follows the difficulty track (troublesome 10, dangerous 20, formidable 30, extreme 40, epic 50; scope defaults to shared); accept the suggestion in the briefing to create it empty, and each milestone advances it one tick. resolve requires the rank track complete or the linked clock filled, records consequences as a story-journal entry, and removes the linked clock; forsake abandons the vow and removes the clock. set identifies the vow with name; milestone, resolve, and forsake use vow_name. Mutations require the GM or Editor badge, persist to the Novel, are audited, and are undoable via manage_history (action: undo); resolve and forsake are terminal in the forward direction. Use when: setting, advancing, resolving, forsaking, or listing vows. Do NOT use when: starting a clock timer — use manage_countdown (action: set).",
    inputSchema: {
      action: z.enum(["set", "milestone", "resolve", "forsake", "list"]).describe("set, milestone, resolve, forsake, or list."),
      name: z.string().optional().describe("Vow name (set)."),
      vow_name: z.string().optional().describe("Vow name (milestone/resolve/forsake)."),
      description: z.string().optional().describe("Vow description (set)."),
      parties: z.array(z.string()).optional().describe("Parties bound by the vow (set)."),
      difficulty: z.enum(["troublesome", "dangerous", "formidable", "extreme", "epic"]).optional().describe("troublesome, dangerous, formidable, extreme, or epic (set)."),
      scope: z.enum(["game_master", "shared", "faction", "party"]).optional().describe("game_master, shared, faction, or party (set)."),
      outcome: z.string().optional().describe("The resolution outcome (resolve)."),
      consequences: z.string().optional().describe("Optional consequences (resolve)."),
      reason: z.string().optional().describe("The reason for abandoning (forsake)."),
    },
  }, async (args: any) => {
    switch (args.action) {
      case "set": {
        requireGM();
        const novel = requireNovel();
        const { name, description, parties, difficulty, scope } = args;
        const existingVow = novel.vows.find(v => v.name === name);
        novelSnapshot();
        if (existingVow) {
          const difficultyChanged = difficulty !== undefined && difficulty !== existingVow.difficulty;
          if (description !== undefined) existingVow.description = description;
          if (parties !== undefined) existingVow.parties = parties;
          if (difficultyChanged) {
            existingVow.difficulty = difficulty as any;
            existingVow.rank_track = DIFFICULTY_TRACKS[difficulty] ?? existingVow.rank_track;
          }
          if (scope !== undefined) existingVow.scope = scope;
          state.recordMutation(novel, "set_vow", "vow");
          audit("set_vow", { name, description, parties, scope, difficulty, updated: true }, "[OK]");
          state.saveNovel(novel);
          return ok(`Vow '${name}' updated.`);
        }
        novel.vows.push({
          name, description, parties, difficulty: difficulty as any, scope: scope ?? "shared",
          milestones: 0, rank_track: DIFFICULTY_TRACKS[difficulty] ?? 10, state: "active",
        });
        if (!novel.countdowns.has(`vow:${name}`)) {
          novel.pending_vow_countdown_suggestion = {
            vow_name: name,
            countdown_name: `vow:${name}`,
            tick_count: DIFFICULTY_TRACKS[difficulty] ?? 10,
            scope: scope ?? "shared",
          };
        }
        state.recordMutation(novel, "set_vow", "vow");
        audit("set_vow", { name, description, parties, difficulty, scope, updated: false }, "[OK]");
        state.saveNovel(novel);
        return ok(`Vow '${name}' set (${difficulty}, ${DIFFICULTY_TRACKS[difficulty]} milestones). A linked countdown suggestion is available in badge_briefing — respond \`accept\` to create it.`);
      }
      case "milestone": {
        requireGM();
        const novel = requireNovel();
        const vow = novel.vows.find(v => v.name === args.vow_name);
        if (!vow) return err("NOT_FOUND", `Vow '${args.vow_name}' not found.`);
        novelSnapshot();
        vow.milestones++;
        const linked = novel.countdowns.get(`vow:${args.vow_name}`);
        if (linked) {
          const wasFull = linked.ticks >= linked.total;
          linked.ticks = Math.min(linked.ticks + 1, linked.total);
          if (!wasFull && linked.ticks >= linked.total) {
            audit("vow_countdown_filled", { vow_name: args.vow_name, countdown: `vow:${args.vow_name}` }, "[OK]");
          }
        }
        audit("advance_vow", { vow_name: args.vow_name, milestones: vow.milestones, rank_track: vow.rank_track }, "[OK]");
        state.saveNovel(novel);
        return ok(`Vow '${args.vow_name}' progress: ${vow.milestones}/${vow.rank_track} milestones.${linked ? ` Linked countdown at ${linked.ticks}/${linked.total}.` : ""}`);
      }
      case "resolve": {
        requireGM();
        const novel = requireNovel();
        const vow = novel.vows.find(v => v.name === args.vow_name);
        if (!vow) return err("NOT_FOUND", `Vow '${args.vow_name}' not found.`);
        const linked = novel.countdowns.get(`vow:${args.vow_name}`);
        const clockFull = !!linked && linked.ticks >= linked.total;
        if (vow.milestones < vow.rank_track && !clockFull) {
          return err("STATE_CONFLICT", `Vow '${args.vow_name}' is not complete (${vow.milestones}/${vow.rank_track} milestones${linked ? `, countdown ${linked.ticks}/${linked.total}` : ""}).`);
        }
        const consequence = typeof args.consequences === "string" ? args.consequences.trim() : "";
        if (consequence) {
          const capRefusal = capGuard("story", novel.story_journal.length);
          if (capRefusal) return capRefusal;
        }
        novelSnapshot();
        vow.state = "resolved";
        vow.outcome = args.outcome;
        vow.consequences = args.consequences;
        if (consequence) {
          novel.story_journal.push({
            index: novel.story_journal.length,
            type: "consequence",
            entry: consequence,
            scene_anchor: `vow:${vow.name}`,
            entity_ids: (vow.parties ?? []).filter((id: string) => novel.entities.has(id)),
            timestamp: new Date().toISOString(),
          });
        }
        if (linked) novel.countdowns.delete(`vow:${args.vow_name}`);
        audit("resolve_vow", { vow_name: args.vow_name, outcome: args.outcome, consequences: args.consequences }, "[OK]");
        if (linked) audit("vow_countdown_removed", { vow_name: args.vow_name, countdown: `vow:${args.vow_name}` }, "[OK]");
        state.saveNovel(novel);
        return ok(`Vow '${args.vow_name}' resolved.`);
      }
      case "forsake": {
        requireGM();
        const novel = requireNovel();
        const vow = novel.vows.find(v => v.name === args.vow_name);
        if (!vow) return err("NOT_FOUND", `Vow '${args.vow_name}' not found.`);
        const linked = novel.countdowns.get(`vow:${args.vow_name}`);
        novelSnapshot();
        vow.state = "forsaken";
        vow.reason = args.reason;
        if (linked) novel.countdowns.delete(`vow:${args.vow_name}`);
        audit("forsake_vow", { vow_name: args.vow_name, reason: args.reason }, "[OK]");
        if (linked) audit("vow_countdown_removed", { vow_name: args.vow_name, countdown: `vow:${args.vow_name}` }, "[OK]");
        state.saveNovel(novel);
        return ok(`Vow '${args.vow_name}' forsaken.`);
      }
      case "list": {
        const novel = requireNovel();
        const badge = getBadge();
        const isGM = badge === "game_master" || badge === "none";
        const rows = novel.vows.map((v) => isGM ? v : { name: v.name, state: v.state, milestones: v.milestones });
        return raw(JSON.stringify(rows, null, 2));
      }
      default:
        return err("INVALID_INPUT", `Unknown vow action '${args.action}'. Valid actions: set, milestone, resolve, forsake, list.`);
    }
  });
  }
}
export const DISPOSITION_SCALE = ["hostile", "suspicious", "neutral", "friendly"];
export function shiftDisposition(current: string, toward: "hostile" | "friendly"): string {
  const idx = DISPOSITION_SCALE.indexOf(current);
  const base = idx === -1 ? DISPOSITION_SCALE.indexOf("neutral") : idx;
  if (toward === "hostile") return DISPOSITION_SCALE[Math.max(0, base - 1)];
  return DISPOSITION_SCALE[Math.min(DISPOSITION_SCALE.length - 1, base + 1)];
}
export function shiftDispositionToward(current: string, target: "hostile" | "suspicious"): string {
  const idx = DISPOSITION_SCALE.indexOf(current);
  const targetIdx = DISPOSITION_SCALE.indexOf(target);
  const base = idx === -1 ? DISPOSITION_SCALE.indexOf("neutral") : idx;
  if (base <= targetIdx) return DISPOSITION_SCALE[base];
  return DISPOSITION_SCALE[base - 1];
}
export function shouldMarkRelationshipChange(previous: string | undefined, next: string | undefined): boolean {
  if (!next || previous === next) return false;
  if (!previous || previous === "neutral" || next === "neutral") return true;
  if (previous === "hostile" || next === "hostile") return true;
  const pair = [previous, next].sort().join("|");
  return pair === "ally|rival" || pair === "ally|suspicious" || pair === "rival|suspicious";
}
export function recordRelationshipMarker(novel: NovelState, row: Relationship, type: string, previousType?: string): void {
  const { a, b } = relationshipEndpoints(novel, row);
  const text = `Relationship changed: ${a.name} and ${b.name} are now ${type}.`;
  const list = relationshipMarkers.get(novel.slug) ?? [];
  if (!list.some((marker) => marker.text === text)) {
    list.push({ text, entity_ids: [a.id, b.id] });
    relationshipMarkers.set(novel.slug, list);
  }
  recordCampaignMemory(novel, "threads", `${b.name} now regards ${a.name} as ${type}.`, "game_master");
  enqueueWorldChange(novel, "relationship", `Relationship shift: ${a.name} and ${b.name} are now ${type}.`, [a.id, b.id]);
  const pair = [previousType ?? "neutral", type].sort().join("|");
  if (pair === "ally|rival" || previousType === "hostile" || type === "hostile") {
    const promptText = `Consider recording a lore entry for the shift between ${a.name} and ${b.name}.`;
    const prompts = relationshipLorePrompts.get(novel.slug) ?? [];
    if (!prompts.some((p) => p.text === promptText)) {
      prompts.push({ text: promptText, entity_ids: [a.id, b.id] });
      relationshipLorePrompts.set(novel.slug, prompts);
    }
  }
}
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
export function shiftRelationshipDispositions(novel: NovelState, row: Relationship): void {
  const target = row.type === "hostile" ? "hostile" : "suspicious";
  for (const token of [row.entity_a, row.entity_b]) {
    const party = resolveRelationshipParty(novel, token);
    if (!party) continue;
    const npc = novel.npcs.get(party.id);
    if (!npc) continue;
    const previous = npc.disposition ?? "neutral";
    const next = shiftDispositionToward(previous, target);
    if (next === previous) continue;
    npc.disposition = next;
    audit("relationship_disposition", {
      npc: npc.id,
      relationship: `${row.entity_a} -> ${row.entity_b}`,
      from: previous,
      to: next,
    });
  }
}
export interface TurnHandle { intent: string; created: number; }
export type GuardRefusal = { content: { type: "text"; text: string }[]; isError: true; structuredContent: Record<string, any> };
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
export function withCapacityAbort(handler: any, name: string) {
  return async (...handlerArgs: any[]) => {
    const novel = state.activeNovel;
    const args = handlerArgs[0] ?? {};
    const cap = state.auditLogCapacity();
    const nearCap = novel && cap > 0 && cap - novel.audit_log.length <= AUDIT_APPEND_HEADROOM;
    const capture = nearCap && appendsAuditEntry(surfaceRegistry(), name, args, toolRegistry.get(name)?.config.annotations)
      ? JSON.stringify(exportNovelJSON(novel))
      : null;
    try {
      return await handler(...handlerArgs);
    } catch (e: any) {
      if (!novel || !capture || !/Audit log at capacity/.test(String(e?.message ?? ""))) throw e;
      const restored = importNovelJSON(JSON.parse(capture));
      applyNovelState(novel, restored, "replace");
      novel.undo_stacks = restored.undo_stacks;
      novel.redo_stacks = restored.redo_stacks;
      state.saveNovel(novel);
      throw e;
    }
  };
}
export function installSurfaceGuards(): void {
  const low = (server as unknown as { server?: any }).server;
  const original = low?._requestHandlers?.get?.("tools/call");
  if (typeof original !== "function") {
    process.stderr.write("[holonovel] surface guards unavailable; serving unguarded calls\n");
    return;
  }
  low.setRequestHandler(CallToolRequestSchema, async (req: any, extra: any) => {
    const refusal = guardToolCall(req?.params?.name, req?.params?.arguments ?? {});
    if (refusal) return refusal;
    try {
      return await original(req, extra);
    } catch (e) {
      return systemError(req?.params?.name ?? "unknown", e);
    }
  });
}
export function effectiveRoomDescriptionMode(): "brief" | "verbose" | "normal" {
  if (detailLevel === "terse") return "brief";
  if (detailLevel === "rich") return "verbose";
  return roomDescriptionMode;
}
export function terseMode(terse?: boolean): boolean {
  return terse === true || detailLevel === "terse";
}
export function _terseOutput(_tool: string, args: any, normal: string, terse: string): any {
  return terseMode(args?.terse) ? raw(terse) : ok(normal);
}
export const _detailZod = { detail: z.boolean().optional().describe("When true, return full schema and description instead of a summary.") };
export function wantsDetail(detail?: boolean): boolean {
  return detail === true;
}
export function packageSlugForTool(name: string): string | undefined {
  for (const slug of registeredPackageSlugs) {
    if (name.startsWith(`${slug}_`)) return slug;
  }
  return undefined;
}
export function packageToolVisible(name: string): boolean {
  const slug = packageSlugForTool(name);
  return slug === undefined || rulesets.isInstalled(slug);
}
export function annotateRulesetScope<T extends { name: string; _meta?: Record<string, any> }>(tools: T[], all: boolean): T[] {
  const active = state.activeNovel?.ruleset ?? null;
  return tools.map((tool) => {
    const slug = packageSlugForTool(tool.name) ?? null;
    const meta: Record<string, any> = { ...(tool._meta ?? {}), ruleset: slug };
    if (all && slug !== null && active !== null && slug !== active) meta.inapplicable = true;
    return { ...tool, _meta: meta };
  });
}
export function reloadPackagePrompts(): void {
  packagePrompts.clear();
  packagePromptErrors.length = 0;
  const hostPrompts = new Set(Object.keys((server as any)._registeredPrompts ?? {}));
  for (const slug of [...rulesets.installedSlugs()].sort()) {
    let declarations: RulesetPrompt[];
    try {
      declarations = rulesets.promptDeclarations(slug);
    } catch (e: any) {
      packagePromptErrors.push({ slug, reason: e?.message ?? String(e) });
      continue;
    }
    for (const prompt of declarations) {
      const name = typeof prompt?.name === "string" ? prompt.name.trim() : "";
      const text = typeof prompt?.text === "string" ? prompt.text : "";
      if (!name || !text.trim()) {
        packagePromptErrors.push({ slug, reason: `prompt '${name || "(unnamed)"}' needs a non-empty name and text` });
        continue;
      }
      if (hostPrompts.has(name)) {
        packagePromptErrors.push({ slug, reason: `prompt '${name}' collides with a host prompt` });
        continue;
      }
      if (packagePrompts.has(name)) {
        packagePromptErrors.push({ slug, reason: `prompt '${name}' collides with package '${packagePrompts.get(name)!.slug}'` });
        continue;
      }
      packagePrompts.set(name, { slug, prompt });
    }
  }
  for (const error of packagePromptErrors) {
    process.stderr.write(`[holonovel] package prompt skipped (${error.slug}): ${error.reason}\n`);
  }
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
export function recordCampaignMemory(novel: NovelState, category: "npcs" | "threads" | "locations", text: string, badge_scope: "game_master" | "shared" | "discovered" = "game_master"): void {
  novel.campaign_memory = novel.campaign_memory ?? [];
  novel.campaign_memory.push({ category, text, at: new Date().toISOString(), badge_scope, scene: novel.scene_description?.substring(0, 60) ?? "" });
  if (novel.campaign_memory.length > 200) novel.campaign_memory.shift();
}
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
export function runWorldReactivityCycle(novel: NovelState, markers: RelationshipMarker[]): void {
  if (!worldReactivityOn()) return;
  for (const marker of markers) {
    enqueueWorldChange(novel, "relationship", marker.text.replace(/^Relationship changed:\s*/, "Relationship shift: "), marker.entity_ids);
  }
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
export function boundaryCollisionWarning(novel: NovelState, text: string): string | null {
  const boundary = novel.player_signals?.boundary?.value;
  if (!boundary) return null;
  const t = text.toLowerCase();
  if (t.includes(boundary.toLowerCase())) {
    return `Boundary collision: input contains the boundary value '${boundary}'. Advisory — do not narrate content evoking this topic.`;
  }
  return null;
}
export function appendBoundaryWarning(output: string, novel: NovelState, texts: Array<string | undefined>): string {
  const seen = new Set<string>();
  const warnings: string[] = [];
  for (const text of texts) {
    if (!text) continue;
    const warning = boundaryCollisionWarning(novel, text);
    if (warning && !seen.has(warning)) { seen.add(warning); warnings.push(warning); }
  }
  return warnings.length > 0 ? `${output}\n\n[WARNING] ${warnings.join("\n[WARNING] ")}` : output;
}
export function audit(tool: string, args: any, prefix?: string): void {
  const novel = state.activeNovel;
  if (novel) state.audit(novel, getBadge(), tool, args, prefix);
  const badge = getBadge();
  notifyForBadge("audit_delta", { tool, prefix: prefix ?? null }, badge, badge === "game_master" || badge === "none");
}
export function recordEvent(kind: string, text: string, source?: EventSource): void {
  const novel = state.activeNovel;
  if (!novel) return;
  const badge = getBadge();
  const resolved: EventSource = source ?? (badge === "player" ? "player" : badge === "game_master" ? "game_master" : "system");
  const entry = appendEvent(novel.event_log, resolved, kind, text, new Date().toISOString());
  const cap = parseInt(process.env.TTRPG_EVENT_LOG_MAX_ENTRIES ?? "50000", 10);
  if (cap > 0 && novel.event_log.length > cap) novel.event_log = evictToCap(novel.event_log, cap);
  deriveWitnessPerceptions(novel, kind, text, entry.ordinal);
  entry.state_hash = state.stateDigest(novel);
  entry.state_hash_projection = STATE_HASH_PROJECTION_VERSION;
}
export function appendPerceptionRecord(novel: NovelState, fields: Omit<PerceptionRecord, "id" | "at">): PerceptionRecord {
  const record: PerceptionRecord = { id: nextPerceptionId(novel.perception_ledger), at: new Date().toISOString(), ...fields };
  novel.perception_ledger.push(record);
  const cap = parseInt(process.env.TTRPG_PERCEPTION_MAX_ENTRIES ?? "20000", 10);
  if (cap > 0 && novel.perception_ledger.length > cap) novel.perception_ledger = novel.perception_ledger.slice(novel.perception_ledger.length - cap);
  return record;
}
export function deriveWitnessPerceptions(novel: NovelState, kind: string, text: string, ordinal: number): void {
  if (!novel.world || novel.world.rooms.size === 0) return;
  const active = state.getActiveEntity();
  const sourceRoom = active?.current_room ?? novel.scene_location ?? null;
  if (!sourceRoom) return;
  const perceptionKind: PerceptionKind = kind === "scene" ? "scene" : "observation";
  const lit = roomIsLit(novel.world, sourceRoom);
  const candidates: Array<{ id: string; room: string | null }> = [];
  for (const entity of novel.entities.values()) candidates.push({ id: entity.id, room: entity.current_room });
  for (const npc of novel.npcs.values()) candidates.push({ id: npc.id, room: npc.room_id ?? npc.location ?? null });
  for (const candidate of candidates) {
    if (!candidate.room) continue;
    if (active && candidate.id === active.id) continue;
    let witness: WitnessKind | null = null;
    let sense: PerceptionSense = null;
    let confidence = 0;
    if (candidate.room.toLowerCase() === sourceRoom.toLowerCase() && lit) {
      witness = "saw"; sense = "sight"; confidence = 1;
    } else if (isAudibleFrom(novel.world, sourceRoom, candidate.room)) {
      witness = "heard"; sense = "sound"; confidence = 0.6;
    }
    if (!witness) continue;
    const duplicate = novel.perception_ledger.some((p) =>
      p.event_ordinal === ordinal && p.entity_id === candidate.id && p.source_entity === (active?.id ?? null));
    if (duplicate) continue;
    appendPerceptionRecord(novel, {
      entity_id: candidate.id,
      event_ordinal: ordinal,
      kind: perceptionKind,
      summary: text,
      witness,
      sense,
      source_entity: active?.id ?? null,
      room_id: sourceRoom,
      confidence,
    });
  }
}
export function adventureDirs(): string[] {
  const configured = process.env.TTRPG_ADVENTURE_DIR ?? path.join(__dirname, "..", "adventures");
  const installed = path.join(DATA_DIR, "adventures");
  return configured === installed ? [installed] : [installed, configured];
}
export function adventureFiles(): { slug: string; file: string; dir: string }[] {
  const seen = new Set<string>();
  const out: { slug: string; file: string; dir: string }[] = [];
  for (const dir of adventureDirs()) {
    let files: string[];
    try { files = fs.readdirSync(dir).filter((f) => f.endsWith(".md")).sort(); } catch { continue; }
    for (const file of files) {
      const slug = file.replace(/\.md$/, "");
      if (seen.has(slug)) continue;
      seen.add(slug);
      out.push({ slug, file, dir });
    }
  }
  for (const { slug, file } of adventureExplicitFiles()) {
    if (seen.has(slug)) continue;
    seen.add(slug);
    out.push({ slug, file, dir: path.dirname(file) });
  }
  return out;
}
export function findAdventureFile(slug: string): string | null {
  const match = adventureFiles().find((entry) => entry.slug === slug);
  return match ? path.join(match.dir, match.file) : null;
}
export function countAdventureModules(): number {
  return adventureFiles().length;
}
export function adventureExplicitFiles(): { slug: string; file: string }[] {
  return (process.env.TTRPG_ADVENTURE ?? "")
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean)
    .map((file) => ({ slug: path.basename(file).replace(/\.md$/i, ""), file }));
}
export interface AdventureIndexEntry {
  title: string;
  content_hash: string;
  player_visible: boolean;
  source: string;
  malformed: Array<{ flag: string; convention: string; disposition: "skipped" | "partial" }>;
}
export function readAdventureIndex(dir: string): Record<string, AdventureIndexEntry> | null {
  try {
    const parsed = JSON.parse(fs.readFileSync(path.join(dir, "index.json"), "utf-8"));
    return parsed?.modules && typeof parsed.modules === "object" ? parsed.modules as Record<string, AdventureIndexEntry> : null;
  } catch {
    return null;
  }
}
export function _adventureIndexEntryFor(slug: string, dir: string): AdventureIndexEntry | null {
  return readAdventureIndex(dir)?.[slug] ?? null;
}
export function adventureIndexSnapshot(): Record<string, AdventureIndexEntry> {
  if (adventureIndexCache) return adventureIndexCache;
  const out: Record<string, AdventureIndexEntry> = {};
  const addInstalled = (slug: string, file: string) => {
    if (out[slug]) return;
    try {
      const content = fs.readFileSync(file, "utf-8");
      const structure = extractAdventureStructure(content, slug);
      out[slug] = {
        title: structure.title,
        content_hash: crypto.createHash("sha256").update(content).digest("hex"),
        player_visible: structure.player_visible,
        source: "installed",
        malformed: structure.malformed.map((m) => ({ flag: "[malformed-adventure]", ...m })),
      };
    } catch {
    }
  };
  for (const dir of adventureDirs()) {
    const index = readAdventureIndex(dir);
    let files: string[] = [];
    try { files = fs.readdirSync(dir).filter((f) => f.endsWith(".md")).sort(); } catch { continue; }
    for (const file of files) {
      const slug = file.replace(/\.md$/i, "");
      const entry = index?.[slug];
      if (entry) { if (!out[slug]) out[slug] = entry; } else addInstalled(slug, path.join(dir, file));
    }
  }
  for (const { slug, file } of adventureExplicitFiles()) addInstalled(slug, file);
  __set_adventureIndexCache(out);
  return out;
}
export function skippedAdventureSlugs(): Set<string> {
  const out = new Set<string>();
  for (const [slug, entry] of Object.entries(adventureIndexSnapshot())) {
    if ((entry.malformed ?? []).some((m) => m.disposition === "skipped")) out.add(slug);
  }
  return out;
}
export function warmAdventureIndex(): void {
  __set_adventureIndexCache(null);
  const drift: typeof adventureDriftCache = [];
  for (const dir of adventureDirs()) {
    const index = readAdventureIndex(dir);
    if (!index) continue;
    for (const [slug, entry] of Object.entries(index)) {
      const file = path.join(dir, `${slug}.md`);
      if (!fs.existsSync(file)) continue;
      let current = "";
      try { current = crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex"); } catch { continue; }
      if (current === entry.content_hash) continue;
      const record = { flag: "[adventure-drift]", slug, stored_hash: entry.content_hash, current_hash: current, detected_at: new Date().toISOString() };
      drift.push(record);
      process.stderr.write(`[holonovel] [adventure-drift] ${slug}: build hash ${entry.content_hash.slice(0, 12)} != current ${current.slice(0, 12)}\n`);
    }
  }
  __set_adventureDriftCache(drift);
  adventureIndexSnapshot();
}
export function adventureStructureFor(slug: string): { structure: AdventureStructure; content: string; filePath: string } | null {
  const filePath = findAdventureFile(slug);
  if (!filePath) return null;
  const content = fs.readFileSync(filePath, "utf-8");
  const { body } = parseAdventureProvenance(content);
  return { structure: extractAdventureStructure(body, slug), content, filePath };
}
export function prepopulateAdventure(novel: NovelState, structure: AdventureStructure, slug: string): { npcs: number; lore: number; factions: number; notes: string[]; suggestions: string[] } {
  const notes: string[] = [];
  const suggestions: string[] = [];
  let npcs = 0;
  let lore = 0;
  let factions = 0;
  const takenNpc = new Set([...novel.npcs.values()].map((n) => n.name.toLowerCase()));
  for (const entity of novel.entities.values()) takenNpc.add(entity.name.toLowerCase());
  const sceneLocation = structure.locations[0]?.name ?? novel.scene_location ?? undefined;
  for (const npc of structure.npcs) {
    const key = npc.name.toLowerCase();
    if (takenNpc.has(key)) { notes.push(`Skipped duplicate NPC '${npc.name}'.`); continue; }
    if (capGuard("npcs", novel.npcs.size)) { notes.push(`Skipped NPC '${npc.name}' — NPC limit reached.`); continue; }
    takenNpc.add(key);
    const id = `npc_${slug.replace(/[^a-z0-9]+/g, "_")}_${npcs + 1}`;
    novel.npcs.set(id, {
      id, name: npc.name, description: npc.description ?? npc.role ?? "",
      disposition: "neutral", location: sceneLocation, conditions: [], condition_rounds: {},
    } as any);
    npcs++;
    const rulesetSlug = novel.ruleset ?? null;
    if (rulesetSlug && rulesets.isInstalled(rulesetSlug)) {
      const normalize = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      const hit = rulesets.search(rulesetSlug, npc.name, 5)
        .find((h) => normalize(h.id ?? "").includes(normalize(npc.name)) || (h.content ?? "").toLowerCase().includes(npc.name.toLowerCase()));
      if (hit) suggestions.push(`NPC '${npc.name}' may match ruleset entry '${hit.id || hit.anchor}'. Confirm to populate stats.`);
    }
  }
  for (const loc of structure.locations) {
    const key = adventureKey(loc.name);
    if (!key) continue;
    if (novel.lore.has(key)) { notes.push(`Skipped duplicate lore entry '${key}'.`); continue; }
    if (capGuard("lore", novel.lore.size)) { notes.push(`Skipped lore '${key}' — lore limit reached.`); continue; }
    novel.lore.set(key, {
      key, content: loc.description, triggers: [loc.name], badge_scope: loc.gm_only ? "game_master" : "shared",
      priority: 0, sticky: 0, sticky_remaining: 0, enabled: true, visibility: loc.gm_only ? "gm_only" : "shared", known_by: [],
    } as any);
    lore++;
  }
  const takenFaction = new Set(novel.factions.map((f) => f.name.toLowerCase()));
  for (const faction of structure.factions) {
    const key = faction.name.toLowerCase();
    if (takenFaction.has(key)) { notes.push(`Skipped duplicate faction '${faction.name}'.`); continue; }
    takenFaction.add(key);
    novel.factions.push({
      id: `faction_${slug.replace(/[^a-z0-9]+/g, "_")}_${factions + 1}`,
      name: faction.name,
      description: faction.description ?? "",
      goals: faction.goals ? [faction.goals] : [],
      resources: "",
      clock: 0,
      clock_max: 4,
      status: "active",
    } as any);
    factions++;
  }
  return { npcs, lore, factions, notes, suggestions };
}
export function removeRoomsByName(novel: NovelState, names: string[]): void {
  const norm = new Set(names.map((n) => n.toLowerCase()));
  if (norm.size === 0) return;
  for (const [id, room] of [...novel.world.rooms]) {
    if (norm.has(room.name.toLowerCase())) novel.world.rooms.delete(id);
  }
  for (const room of novel.world.rooms.values()) {
    for (const [dir, dest] of [...room.exits]) {
      if (norm.has(String(dest).toLowerCase())) room.exits.delete(dir);
    }
  }
  for (const [id, thing] of [...novel.world.things]) {
    if (norm.has(String((thing as any).location ?? "").toLowerCase())) novel.world.things.delete(id);
  }
}
export function adventureSynthesisMatches(structure: AdventureStructure): { voice: number; lore: number; community: number } {
  const manifest: any = state.wisdomManifest ?? {};
  const locationTerms = structure.locations.map((l) => l.name.toLowerCase());
  const loreTerms = structure.sections.flatMap((sec) =>
    [...sec.body.matchAll(/@lore\(([^)]+)\)/g)].map((m) => m[1].trim().toLowerCase()));
  const npcTerms = structure.npcs.map((n) => n.name.toLowerCase()).filter((n) => n.length > 2);
  const premiseTerms = structure.premise.toLowerCase().split(/\W+/).filter((w) => w.length > 4);
  const patternTerms = structure.sections.filter((sec) => /^encounters?$/i.test(sec.heading))
    .flatMap((sec) => sec.body.toLowerCase().split(/\W+/)).filter((w) => w.length > 4);
  const hit = (hay: string, terms: string[]) => terms.some((t) => t.length > 2 && hay.includes(t));
  const playerVoice = (state.activeNovel?.player_synthesis?.voice_examples ?? []) as any[];
  const playerLore = (state.activeNovel?.player_synthesis?.lore_templates ?? []) as any[];
  const voiceItems = [...((manifest.voice_examples ?? []) as any[]), ...playerVoice];
  const loreItems = [...((manifest.lore_templates ?? []) as any[]), ...playerLore];
  const actionItems = (manifest.action_patterns ?? []) as any[];
  const adviceItems = (manifest.adventure_advice?.templates ?? []) as any[];
  const voiceMatched = voiceItems.filter((v) => hit(`${v.content ?? ""} ${v.context ?? ""} ${v.dialogue ?? ""} ${v.entity_name ?? ""} ${v.name ?? ""}`.toLowerCase(), npcTerms));
  const loreMatched = loreItems.filter((l) => hit(`${l.content ?? ""} ${l.keyword ?? ""} ${l.key ?? ""} ${l.category ?? ""}`.toLowerCase(), [...locationTerms, ...loreTerms]));
  const _actionMatched = actionItems.filter((a) => hit(`${a.content ?? ""} ${a.category ?? ""}`.toLowerCase(), patternTerms));
  const _adviceMatched = adviceItems.filter((a) => hit(`${a.content ?? ""} ${a.title ?? ""}`.toLowerCase(), [...premiseTerms, ...locationTerms]));
  const community = [...voiceItems, ...loreItems, ...actionItems, ...adviceItems]
    .filter((m) => String(m?.tag ?? "") === "supplementary").length;
  return { voice: voiceMatched.length, lore: loreMatched.length, community };
}
export function adventureAugmentation(structure: AdventureStructure): string {
  const m = adventureSynthesisMatches(structure);
  const parts: string[] = [];
  if (m.voice > 0 || m.lore > 0) {
    parts.push(`Synthesis found ${m.voice} voice examples for adventure NPCs, ${m.lore} lore templates for adventure locations. Review at \`synthesis://status\`.`);
  }
  if (m.community > 0) {
    parts.push(`Synthesis ${m.community} items found. Review at \`synthesis://status\` and activate individually.`);
  }
  return parts.length > 0 ? `\n\n${parts.join(" ")}` : "";
}
export function _getActiveEntity() {
  return state.getActiveEntity();
}
export function resolveEntity(id?: string) {
  return state.resolveEntity(id);
}
export function resolveEntityOrNpc(id?: string): any {
  const novel = state.activeNovel;
  if (!novel) return undefined;
  if (id && novel.npcs.has(id)) return novel.npcs.get(id);
  if (id && novel.entities.has(id)) return novel.entities.get(id);
  return state.resolveEntity(id);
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
export function contextFor(tool: string, action: string, extra: Partial<ContextRequest> = {}): ResolvedContext | null {
  const descriptor = descriptorFor(tool, action);
  return resolveContext({
    activeNovelSlug: state.activeNovelId ?? null,
    scope: descriptor.scope,
    novelCapable: descriptor.novelCapable,
    ...extra,
  });
}
export function structured(status: string, text: string, extra?: Record<string, any>) {
  const fields: Record<string, any> = { status, text, ...(extra ?? {}) };
  const g = groundingSet();
  if (g) fields.grounding = g;
  return fields;
}
export function kebabOptionValue(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[`*_]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
export function clampOptionLabel(raw: string): string {
  const label = raw.replace(/[`*_]/g, "").replace(/[.\s]+$/, "").trim();
  return label.length > 60 ? `${label.slice(0, 57)}...` : label;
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
export function ok(text: string) {
  const expanded = expandMacros(text, buildMacroContext());
  return { content: [{ type: "text" as const, text: `[OK] ${expanded}` }], structuredContent: structured("OK", expanded) };
}
export function okWith(text: string, fields: Record<string, any>) {
  const expanded = expandMacros(text, buildMacroContext());
  return { content: [{ type: "text" as const, text: `[OK] ${expanded}` }], structuredContent: structured("OK", expanded, fields) };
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
export function parseValidValues(text: string): string[] | null {
  const match = text.match(/Valid values:\s*([^\n]+)/);
  if (!match) return null;
  const rawList = match[1].replace(/\.\s*$/, "").trim();
  if (!rawList) return null;
  const values = rawList.split(",").map((value) => value.trim().replace(/…$/, "").trim()).filter(Boolean);
  return values.length > 0 ? values : null;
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
export function annotationKey(name: string): string {
  return annotationName(name).replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "annotation";
}
export function annotationNpcId(novel: NovelState, name: string): string {
  const base = `npc_${annotationKey(name)}`;
  if (!novel.npcs.has(base)) return base;
  for (let suffix = 2; ; suffix++) {
    const candidate = `${base}_${suffix}`;
    if (!novel.npcs.has(candidate)) return candidate;
  }
}
export function materializeAnnotations(
  novel: NovelState,
  directives: AnnotationDirective[],
  slug: string | null,
): { counts: { npcs: number; lore: number }; warnings: string[] } {
  const counts = { npcs: 0, lore: 0 };
  const warnings: string[] = [];
  for (const directive of directives) {
    if (directive.category === "npc") {
      const comma = directive.target.indexOf(",");
      const name = directive.target.slice(0, comma).trim();
      const roomName = directive.target.slice(comma + 1).trim();
      const duplicate = [...novel.npcs.values()].some((npc) => annotationName(npc.name) === annotationName(name));
      if (duplicate) {
        warnings.push(`@npc(${directive.target}) skipped (duplicate) — a Novel NPC named '${name}' already exists.`);
        continue;
      }
      const cap = capRefusal("npcs", novel.npcs.size);
      if (cap) {
        warnings.push(`@npc(${directive.target}) skipped — npcs at maximum (${cap.current}/${cap.max}).`);
        continue;
      }
      const wanted = annotationName(roomName);
      const roomEntry = [...novel.world.rooms.entries()].find(([, room]) => annotationName(room.name) === wanted);
      const id = annotationNpcId(novel, name);
      const npc: NpcState = {
        id,
        name,
        ...(directive.content ? { description: directive.content } : {}),
        location: roomEntry ? roomEntry[1].name : roomName,
        ...(roomEntry ? { room_id: roomEntry[0] } : {}),
        ...(slug ? { provenance: { source: `loaded:${slug}` } } : {}),
        conditions: [],
        condition_rounds: {},
      };
      novel.npcs.set(id, npc);
      if (roomEntry) roomEntry[1].annotations.npc = name;
      counts.npcs += 1;
      continue;
    }
    const key = annotationKey(directive.target);
    if (novel.lore.has(key)) {
      warnings.push(`@lore(${directive.target}) skipped (duplicate) — lore entry '${key}' already exists.`);
      continue;
    }
    const cap = capRefusal("lore", novel.lore.size);
    if (cap) {
      warnings.push(`@lore(${directive.target}) skipped — lore at maximum (${cap.current}/${cap.max}).`);
      continue;
    }
    const wanted = annotationName(directive.target);
    const roomEntry = [...novel.world.rooms.entries()].find(([, room]) => annotationName(room.name) === wanted);
    const thingEntry = [...novel.world.things.entries()].find(([, thing]) => annotationName(thing.name) === wanted);
    const worldTarget = roomEntry?.[0] ?? thingEntry?.[0];
    if (!worldTarget) {
      warnings.push(`@lore(${directive.target}) target is not in the world model — entry created without a world_target.`);
    }
    const entry: LoreEntry = {
      key,
      content: directive.content,
      triggers: [wanted],
      badge_scope: "shared",
      visibility: "shared",
      known_by: [],
      priority: 0,
      sticky: 0,
      sticky_remaining: 0,
      enabled: true,
      ...(worldTarget ? { world_target: worldTarget } : {}),
    };
    novel.lore.set(key, entry);
    if (roomEntry) roomEntry[1].annotations.lore = key;
    counts.lore += 1;
  }
  return { counts, warnings };
}
export function narrationValidationOn(): boolean { return configBool("TTRPG_NARRATION_VALIDATION", false); }
export function guidanceProfile(): "full" | "lean" { return (process.env.TTRPG_GUIDANCE_PROFILE ?? "full") === "lean" ? "lean" : "full"; }
export function _validateNarration(claim: string, novel: NovelState): string | null {
  if (!narrationValidationOn()) return null;
  const t = claim.toLowerCase();
  for (const [, npc] of novel.npcs) {
    const hp = (npc as any).stats?.hp ?? (npc as any).stats?.current_hp;
    if (hp !== undefined && Number(hp) <= 0 && t.includes(npc.name.toLowerCase())) {
      __set_narrationRejectionCount(narrationRejectionCount + 1);
      return `[REJECTED] ${npc.name} is incapacitated (HP ${hp}) and cannot act or speak.`;
    }
  }
  if (/(casts|cast)\s+\w+/.test(t) && !/(spell slot|mana|focus)/.test(t)) {
    __set_narrationRejectionCount(narrationRejectionCount + 1);
    return "[REJECTED] Casting requires a spell resource the entity may not possess.";
  }
  return null;
}
export function raw(text: string) {
  const expanded = expandMacros(text, buildMacroContext());
  const status = classifyStatus(expanded);
  return {
    content: [{ type: "text" as const, text: expanded }],
    ...(status === "ERROR" ? { isError: true as const } : {}),
    structuredContent: structured(status, expanded),
  };
}
export function warn(text: string) {
  const expanded = expandMacros(text, buildMacroContext());
  return { content: [{ type: "text" as const, text: `[WARNING] ${expanded}` }], structuredContent: structured("WARNING", expanded) };
}
export function needInput(text: string) {
  const expanded = expandMacros(text, buildMacroContext());
  return { content: [{ type: "text" as const, text: `[NEED_INPUT] ${expanded}` }], structuredContent: structured("NEED_INPUT", expanded, { options: parseDecisionOptions(expanded) }) };
}
export function seedWarningSuffix(seed: unknown): string {
  const warning = seedConflictWarning(seed);
  return warning ? `\n${warning}` : "";
}
export function withSeedWarning<T extends { content: Array<{ type: "text"; text: string }>; structuredContent?: any }>(result: T, seed: unknown): T {
  const warning = seedConflictWarning(seed);
  if (!warning) return result;
  result.content = [...result.content, { type: "text" as const, text: warning }];
  if (result.structuredContent) result.structuredContent.warnings = [...(result.structuredContent.warnings ?? []), warning];
  return result;
}
export const outputLimit = (): number => configInt("TTRPG_OUTPUT_LIMIT", 32000);
export const outputSessionLimit = (): number => configInt("TTRPG_OUTPUT_SESSION_LIMIT", 20);
export interface OutputPayload { text: string; pointer: string; badge: Badge }
export const outputStore: Map<string, OutputPayload> = new Map();
export function outputReadable(payload: OutputPayload): boolean {
  const badge = getBadge();
  return badge === "none" || badge === payload.badge;
}
export const OUTPUT_NOT_FOUND = "[ERROR] [NOT_FOUND] No output payload resolves for this pointer under the active badge; it may have been evicted. Corrective action: switch badges with set_badge to the badge that produced it, or re-run the tool.";
export function storeOutput(tool: string, text: string): { key: string; pointer: string } {
  const key = `${tool}/${__set_outputCounter(outputCounter + 1)}`;
  const pointer = `… [truncated — full content: output://${key}]`;
  outputStore.set(key, { text, pointer, badge: getBadge() });
  while (outputStore.size > outputSessionLimit()) {
    const oldest = outputStore.keys().next().value;
    if (oldest === undefined) break;
    outputStore.delete(oldest);
  }
  return { key, pointer };
}
export function truncateResult(tool: string, result: any): any {
  if (!result || typeof result !== "object" || !Array.isArray(result.content)) return result;
  const joined = result.content
    .filter((c: any) => typeof c?.text === "string")
    .map((c: any) => c.text)
    .join("\n");
  if (Buffer.byteLength(joined, "utf8") <= outputLimit()) return result;
  try {
    JSON.parse(joined.trim());
    return result;
  } catch { /* not one JSON document — fall through to truncation */ }
  const { pointer } = storeOutput(tool, joined);
  const nonText = result.content.filter((c: any) => typeof c?.text !== "string");
  result.content = [{ type: "text", text: pointer }, ...nonText];
  const structured = result.structuredContent;
  if (structured && typeof structured === "object" && typeof structured.text === "string") {
    result.structuredContent = { ...structured, text: pointer };
  }
  return result;
}
export function truncateHandler(tool: string, handler: any) {
  return async (...args: any[]) => truncateResult(tool, await handler(...args));
}
export function sourceAnchor(entry: any): Record<string, any> {
  const f = entry?.source_file ?? null;
  const raw = entry?.anchor ?? entry?.id ?? null;
  const a = raw !== null ? deriveAnchor(String(raw)) : null;
  if (f || a) return { source_anchor: { file: f, heading: a, line_range: entry?.line_range ?? null } };
  return { source_anchor: entry?.source_anchor ?? null };
}
export function normId(s: any): string {
  return String(s ?? "").trim().toLowerCase().replace(/[\s_]+/g, "-");
}
export function sourceBlock(entry: any): string {
  const f = entry?.source_file;
  const raw = entry?.anchor ?? entry?.id;
  const a = raw !== null && raw !== undefined ? deriveAnchor(String(raw)) : null;
  if (!f && !a) return "";
  const label = f && a ? `${f}#${a}` : (f ?? a);
  const excerpt = entry?.content ?? "";
  return `\n---\n${label}\n${excerpt.split("\n").slice(0, 3).join("\n")}`;
}
export function countReport(returned: number, total: number): string {
  if (total <= returned) return "";
  return `\n[${returned} of ${total} results]`;
}
export function discoverCrossRefs(pkg: any, entry: any, idxEntry: any): Record<string, unknown> {
  const text = `${entry?.content ?? ""} ${entry?.description ?? ""} ${idxEntry?.content ?? ""}`.toLowerCase();
  const pointers: Array<{ anchor: string; description: string }> = [];
  for (const i of pkg.index ?? []) {
    const anchor = i?.anchor ?? i?.id;
    if (!anchor) continue;
    const needle = String(anchor).toLowerCase();
    if (text.includes(needle) && needle.length > 4) {
      pointers.push({ anchor: deriveAnchor(String(anchor)), description: (i?.content ?? "").slice(0, 80) });
    }
  }
  return pointers.length > 0 ? { cross_references: pointers } : {};
}
export function closestMatch(input: string, values: string[]): string | null {
  let best: string | null = null;
  let bestDist = 4;
  for (const v of values) {
    const d = levenshtein(input, v.toLowerCase());
    if (d < bestDist) { bestDist = d; best = v; }
  }
  return best;
}
export function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
  }
  return dp[a.length][b.length];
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
export function antiSlopFor(badge: string): string {
  const rows = APPENDIX_J_ANTI_SLOP.filter((r) => r.scope === "Both" || r.scope === (badge === "game_master" ? "GM" : "Player"));
  if (rows.length === 0) return "";
  return rows.map((r) => `- [anti-slop] [${r.severity}] ${r.pattern}: ${r.forbidden} → ${r.correct}`).join("\n");
}
export const briefingBudget = (): number =>
  configInt("TTRPG_MAX_BRIEFING_TOKENS", configInt("TTRPG_PROMPT_BUDGET", 16000));
export const NEVER_TRUNCATED = new Set(["badge boundary", "turn handoff", "play loop", "state persistence", "state_ledger", "persistence tools", "player signals"]);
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
export function worldSnapshot(): void {
  novelSnapshot();
}
export const BUILDER_CATEGORIES: Record<string, string[]> = {
  "Badge & Workflow": ["set_badge", "respond_decision", "manage_history"],
  "Characters": ["manage_character"],
  "World Model": ["run_command", "manage_world", "manage_causality"],
  "Lookups": ["manage_ruleset"],
  "Combat": ["manage_combat"],
  "Conditions": ["manage_condition"],
  "Narrative": ["manage_scene", "manage_staging"],
  "NPCs": ["manage_npc"],
  "Factions": ["manage_faction"],
  "Secrets": ["manage_lore"],
  "Relationships": ["manage_relationship"],
  "Vows": ["manage_vow"],
  "Countdowns": ["manage_countdown"],
  "Base Capabilities": ["resolve_mechanic"],
  "Lore": ["manage_lore", "manage_corpus"],
  "Story Journal": ["manage_story"],
  "Notes": ["manage_note"],
  "Codex": ["manage_codex"],
  "Adventure": ["manage_adventure"],
  "Session": ["manage_context", "manage_diagnostics", "open_session", "close_session", "take_turn"],
  "Novel Lifecycle": ["manage_novel", "manage_archive", "manage_artifact"],
  "Synthesis": ["manage_synthesis"],
  "Belief & Evidence": ["manage_belief"],
  "Identity": ["manage_identity"],
  "Derived Knowledge": ["manage_knowledge"],
  "Agent Tasks": ["manage_agent"],
};
export const GMToolsSet = new Set([
  "manage_scene", "manage_combat", "manage_condition", "manage_npc", "manage_faction", "manage_relationship", "manage_vow",
  "manage_countdown", "manage_causality", "manage_lore", "manage_story", "manage_note", "manage_world", "manage_adventure", "manage_novel",
  "manage_synthesis", "manage_codex", "manage_ruleset", "manage_context", "resolve_fate", "resolve_ironsworn", "resolve_forged", "resolve_mechanic",
  "manage_belief", "manage_identity", "manage_agent",
]);
export function isGMTool(name: string): boolean {
  return GMToolsSet.has(name);
}
export function mergeScopedArgs(args: Record<string, any>, prefix: string): Record<string, any> {
  const out: Record<string, any> = {};
  const p = `${prefix}_`;
  for (const [k, v] of Object.entries(args)) {
    if (k === "action") continue;
    if (k.startsWith(p)) out[k.slice(p.length)] = v;
  }
  out.action = String(args.action).slice(p.length);
  return out;
}
export function buildExampleInvocation(name: string, schema: any): string {
  if (!schema || typeof schema !== "object") return `${name}()`;
  const props = schema.properties
    ?? (schema._def?.typeName === "ZodObject" ? schema._def.shape() : null);
  if (!props || typeof props !== "object") return `${name}()`;
  const requiredKeys = Array.isArray(schema.required)
    ? (schema.required as string[]).filter((k) => k in props)
    : Object.entries(props).filter(([, v]) => isRequiredField(v)).map(([k]) => k);
  const keys = requiredKeys.length > 0 ? requiredKeys : Object.keys(props).slice(0, 1);
  if (keys.length === 0) return `${name}()`;
  const args = keys.map((k) => `${k}: ${illustrate(k, (props as any)[k])}`).join(", ");
  return `${name}({ ${args} })`;
}
export function isRequiredField(v: any): boolean {
  if (!v || typeof v !== "object") return false;
  if (typeof v.isOptional === "function") return !v.isOptional();
  const tn = v._def?.typeName ?? "";
  return !tn.startsWith("ZodOptional");
}
export function illustrate(key: string, schema: any): string {
  if (!schema || typeof schema !== "object") return `"<${key}>"`;
  if (Array.isArray(schema.enum) && schema.enum.length > 0) return JSON.stringify(schema.enum[0]);
  switch (schema.type) {
    case "string": return key === "name" ? '"example"' : `"<${key}>"`;
    case "number":
    case "integer": return "1";
    case "boolean": return "true";
    case "array": return "[]";
    case "object": return "{}";
  }
  const typeName = schema._def?.typeName ?? "";
  if (typeName === "ZodString") return key === "name" ? '"example"' : `"<${key}>"`;
  if (typeName === "ZodNumber") return "1";
  if (typeName === "ZodBoolean") return "true";
  if (typeName === "ZodEnum") {
    const values = schema._def?.values ?? [];
    if (values.length > 0) return `"${values[0]}"`;
    return `"<${key}>"`;
  }
  if (typeName === "ZodArray") return "[]";
  return `"<${key}>"`;
}
export function fmtEntitySheet(entity: any): string {
  const fields = personalityFieldsFor(entity);
  const examples = voiceExamplesFor(entity, []);
  let sheet = `## ${entity.name}\n`;
  if (entity.inventory?.length > 0) {
    sheet += `**Inventory:** ${entity.inventory.join(", ")}\n`;
  }
  if (entity.current_room) {
    sheet += `**Location:** ${entity.current_room}\n`;
  }
  if (entity.stats) {
    sheet += `\n### Mechanical Stats\n${fmtStats(entity.stats)}\n`;
  }
  const known = knownInformationFor(entity.id ?? entity.name ?? "");
  if (known.length > 0) {
    sheet += `\n### Known Information\n${known.map((row) => `- [${row.kind}] ${row.key} — ${row.content}`).join("\n")}\n`;
  }
  if (Object.keys(fields).length > 0 || examples.length > 0) {
    sheet += `\n### Personality\n`;
    for (const ex of examples) sheet += `${renderVoiceExample(ex)}\n`;
    if (fields.description) sheet += `**Description:** ${fields.description}\n`;
    if (fields.voice) sheet += `**Voice:** ${fields.voice}\n`;
    if (fields.background) sheet += `**Background:** ${fields.background}\n`;
    if (fields.goals) sheet += `**Goals:** ${fields.goals}\n`;
    if (fields.persona) sheet += `**Persona:** ${fields.persona}\n`;
  }
  if (!entity.stats) {
    sheet += `\n_World-model only — no mechanical stats._`;
  }
  return sheet + fmtCofMetadata(entity.import_metadata);
}
export function fmtStats(stats: any): string {
  const lines: string[] = [];
  if (stats.class) lines.push(`**Class:** ${stats.class}`);
  if (stats.level != null) lines.push(`**Level:** ${stats.level}`);
  if (stats.species) lines.push(`**Species:** ${stats.species}`);
  if (stats.abilityScores) {
    const ab = stats.abilityScores;
    const mod = (s: number) => (Math.floor((s - 10) / 2) >= 0 ? `+${Math.floor((s - 10) / 2)}` : `${Math.floor((s - 10) / 2)}`);
    const entries = Object.keys(ab).map((k) => `${k} ${ab[k]} (${mod(ab[k])})`);
    lines.push(`**Abilities:** ${entries.join(" · ")}`);
  }
  const derivedLabels: Record<string, string> = (stats._derived_labels?.labels as Record<string, string>) ?? {};
  const derivedOrder: string[] = (stats._derived_labels?.order as string[]) ?? [];
  const rendered = new Set<string>();
  for (const key of derivedOrder) {
    const label = derivedLabels[key] ?? key;
    if (stats[label] == null) continue;
    rendered.add(label);
    lines.push(`**${label}:** ${stats[label]}`);
  }
  for (const [k, v] of Object.entries(stats)) {
    if (k.startsWith("_") || ["class", "level", "species", "abilityScores", "statMethod", "trainedSkills", "feats", "talents", "equipment"].includes(k)) continue;
    if (typeof v !== "number") continue;
    if (rendered.has(k)) continue;
    lines.push(`**${k}:** ${v}`);
  }
  if (stats.trainedSkills?.length) lines.push(`**Trained Skills:** ${stats.trainedSkills.join(", ")}`);
  if (stats.feats?.length) lines.push(`**Feats:** ${stats.feats.join(", ")}`);
  if (stats.talents?.length) lines.push(`**Talents:** ${stats.talents.join(", ")}`);
  if (stats.equipment?.length) {
    const eq = stats.equipment.map((e: any) => (typeof e === "string" ? e : `${e.name}${e.quantity && e.quantity !== 1 ? ` ×${e.quantity}` : ""}`)).join(", ");
    lines.push(`**Equipment:** ${eq}`);
  }
  return lines.join("\n");
}
export function _formatNpcSheet(npc: any): string {
  let s = `## ${npc.name}\n`;
  if (npc.description) s += `*${npc.description}*\n`;
  if (npc.disposition) s += `**Disposition:** ${npc.disposition}\n`;
  if (npc.location) s += `**Location:** ${npc.location}\n`;
  return s;
}
export const UNIVERSAL_FORMATS = ["markdown", "json", "html"] as const;
export const STATBLOCK_FORMATS = ["markdown", "json", "html", "ascii"] as const;
export const SESSION_FORMATS = ["markdown", "lonelog"] as const;
export const INTERCHANGE_FORMATS = ["json", "markdown"] as const;
export function _registerDeclaredFormat(name: string): void { declaredFormats.add(name); }
export function supportedFormats(surface: readonly string[]): string[] {
  return [...new Set([...surface, ...declaredFormats])];
}
export function resolveFormat(format: string | undefined, surface: readonly string[]): string | { content: { type: "text"; text: string }[] } {
  const fmt = format ?? "markdown";
  if (!supportedFormats(surface).includes(fmt)) {
    const list = supportedFormats(surface).join(", ");
    return err("INVALID_INPUT", `Unsupported format '${fmt}'. Supported formats: ${list}.`);
  }
  return fmt;
}
export function htmlEscape(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
export function toHtml(markdown: string): string {
  const body = markdown
    .split("\n")
    .map((line) => {
      const heading = line.match(/^(#{1,3})\s+(.+)$/);
      if (heading) {
        const level = heading[1].length;
        const text = htmlEscape(heading[2].replace(/\*\*(.+?)\*\*/g, "$1").replace(/\*(.+?)\*/g, "$1"));
        return `<h${level}>${text}</h${level}>`;
      }
      let l = htmlEscape(line);
      l = l.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*(.+?)\*/g, "<i>$1</i>");
      return l;
    })
    .join("<br>\n");
  return `<!DOCTYPE html>\n<html><body><article>${body}</article></body></html>\n`;
}
export function uiResourceMeta(): { csp: { connectDomains: string[]; resourceDomains: string[]; frameDomains: string[] } } {
  return { csp: { connectDomains: [], resourceDomains: [], frameDomains: [] } };
}
export function appsNegotiated(): boolean {
  const ext = server.server.getClientCapabilities()?.extensions;
  return !!ext && "io.modelcontextprotocol/ui" in ext;
}
export function entitySheetJson(entity: any): object {
  return {
    id: entity.id ?? null,
    name: entity.name ?? null,
    stats: entity.stats ?? null,
    personality: entity.personality ?? {},
    inventory: entity.inventory ?? [],
    current_room: entity.current_room ?? null,
    conditions: entity.conditions ?? [],
    known_information: knownInformationFor(entity.id ?? entity.name ?? ""),
  };
}
export function knownInformationFor(entityId: string): Array<{ kind: string; key: string; content: string }> {
  const novel = state.activeNovel;
  if (!novel || !entityId) return [];
  const rows: Array<{ kind: string; key: string; content: string }> = [];
  for (const secret of novel.secrets) {
    if (secret.known_by?.includes(entityId)) rows.push({ kind: "secret", key: secret.key, content: secret.content });
  }
  for (const entry of novel.lore.values()) {
    if (entry.visibility === "player_discovered" && entry.known_by?.includes(entityId)) {
      rows.push({ kind: "lore", key: entry.key, content: entry.content });
    }
  }
  return rows;
}
export function codexEntryMarkdown(entry: any): string {
  let md = `## ${entry.name}\n`;
  if (entry.kind) md += `**Kind:** ${entry.kind}\n`;
  if (entry.description) md += `*${entry.description}*\n`;
  if (entry.content) md += `\n${JSON.stringify(entry.content, null, 2)}\n`;
  return md;
}
export function uiResourceResult(uri: string, html: string, negotiated: boolean): any {
  if (!negotiated) {
    return { contents: [{ uri, text: `[STATE_CONFLICT] ui:// resources require the MCP Apps extension (io.modelcontextprotocol/ui).`, mimeType: "text/plain" }] };
  }
  return { contents: [{ uri, text: html, mimeType: "text/html;profile=mcp-app", _meta: { ui: uiResourceMeta() } }] };
}
export function withUiLinkage(result: any, resourceUri: string): any {
  if (!appsNegotiated()) return result;
  const content = (result.content ?? []).map((c: any) => ({ ...c, _meta: { ui: { resourceUri } } }));
  return { ...result, content };
}
export function resourceFormat(uri: URL): string {
  return uri.searchParams.get("format") ?? "markdown";
}
export function resourceKey(uri: URL): string {
  const raw = uri.href.split("?")[0].split("/").filter(Boolean).pop() ?? "";
  return decodeURIComponent(raw);
}
export function badgeLabel(badge: Badge): string {
  if (badge === "none") return "Editor";
  return badge;
}
export function badgeDisplayLabel(badge: Badge): string {
  if (badge === "player") return "Player";
  if (badge === "game_master") return "Game Master";
  if (badge === "observer") return "Observer";
  return "Editor";
}
export function canon(text: string): string {
  return text.replace(/\s+/g, " ").trim();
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
export function kwMatch(canonicalDecision: string, keywords: string[]): boolean {
  const tokens = canonicalDecision.toLowerCase().split(/\s+/);
  return keywords.some((kw) => tokens.includes(kw.toLowerCase()));
}
export async function toolDiscovery(query?: string, detail: "summary" | "schema" = "summary") {
  const badge = getBadge();
  const novel = state.activeNovel;
  const isGM = badge === "game_master";
  if (query) {
    const q = query.toLowerCase();
    const registeredTools: Record<string, any> = registeredToolMap();
    const toolNames = Object.keys(registeredTools).filter(t => {
      if (t === "set_badge" || t === "respond_decision" || t === "manage_history") return true;
      if (!isGM && isGMTool(t)) return false;
      if (!isGM && t === "run_command" && novel?.ruleset) return false;
      return true;
    });
    const matched: { name: string; description: string; example: string; relevance: number }[] = [];
    for (const name of toolNames) {
      const def = registeredTools[name];
      if (!def) continue;
      const desc = typeof def.description === "string" ? def.description : "";
      const title = typeof def.title === "string" ? def.title : "";
      let score = 0;
      if (name.toLowerCase().includes(q)) score += 3;
      if (desc.toLowerCase().includes(q)) score += 2;
      if (title.toLowerCase().includes(q)) score += 1;
      if (score === 0) continue;
      const firstSentence = desc.split(".")[0] + (desc.includes(".") ? "." : "");
      const example = buildExampleInvocation(name, def.inputSchema);
      matched.push({ name, description: firstSentence, example, relevance: score, schema: zodToJsonSchema(def.inputSchema) } as any);
    }
    if (q.includes("intro") || q.includes("start") || q.includes("begin")) {
      matched.push({ name: "intro", description: "Connection introduction and getting started.", example: "Use the intro prompt", relevance: 3 });
    }
    if (q.includes("brief") || q.includes("badge") || q.includes("state")) {
      matched.push({ name: "badge_briefing", description: "Per-badge guidance, state, and tool recommendations.", example: "Use the badge_briefing prompt", relevance: 2 });
    }
    matched.sort((a, b) => b.relevance - a.relevance);
    const top = matched.slice(0, 5);
    if (top.length === 0) return ok("No tools match. Try `run_command(\"look\")` for world description.");
    if (detail === "schema") {
      return raw(JSON.stringify({
        detail: "schema",
        matches: top.map((m: any) => ({ name: m.name, description: m.description, input_schema: m.schema })),
      }, null, 2));
    }
    return raw(top.map(m => `**${m.name}** — ${m.description}\nExample: ${m.example}`).join("\n\n"));
  }
  const builderCategories = BUILDER_CATEGORIES;
  const overrides: Record<string, string> = novel?.help_category_overrides ?? {};
  const overriddenTools = new Set(Object.keys(overrides));
  const registeredTools: Record<string, any> = registeredToolMap();
  let result = "## Holonovel MCP Server\n\n### Tool Categories\n\n";
  for (const [cat, tools] of Object.entries(builderCategories)) {
    let displayTools = [...tools];
    if (isGM) {
      displayTools = displayTools.filter(t => !overriddenTools.has(t));
    } else {
      displayTools = displayTools.filter(t => !GMToolsSet.has(t) && !(t === "run_command" && novel?.ruleset));
    }
    if (displayTools.length > 0) {
      const leadGroup = [...toolGroupSet(displayTools[0])][0];
      result += `**${cat}:** ${displayTools.join(", ")}${leadGroup ? ` [group: ${leadGroup}]` : ""}\n`;
      const leadDef = registeredTools[displayTools[0]];
      if (leadDef) result += `Example: ${buildExampleInvocation(displayTools[0], leadDef.inputSchema)}\n`;
    }
  }
  if (isGM) {
    const userCategories = new Map<string, string[]>();
    for (const [tool, cat] of Object.entries(overrides)) {
      if (!userCategories.has(cat)) userCategories.set(cat, []);
      userCategories.get(cat)!.push(tool);
    }
    for (const [cat, tools] of userCategories) {
      result += `**${cat}:** ${tools.join(", ")}\n`;
    }
  }
  const groups = groupDirectory();
  if (groups.length > 0) {
    result += "\n### Intent Groups\n\n";
    for (const group of groups) {
      result += `- **${group.group}** — entry: \`${group.entry}\` (${group.tools.length} tools)\n`;
    }
  }
  const aliases = surfaceAliasList(surfaceRegistry());
  if (aliases.length > 0) {
    result += "\n### Compatibility Aliases\n\n";
    for (const alias of aliases) {
      result += `- \`${alias.name}\` → \`${alias.replacement}\`${alias.retired ? " [retired]" : ""}\n`;
    }
  }
  result += "\nUse the intro prompt to get started, or badge_briefing for current badge guidance.";
  if (novel && novel.world.rooms.size > 0) {
    result += `\n\nWorld-model populated: ${novel.world.rooms.size} rooms, ${novel.world.things.size} things. Try \`run_command("look")\`.`;
  } else {
    result += "\n\nNo world model — use manage_world (action: convert) or the manage_adventure tool to populate.";
  }
  return raw(result);
}
export function parseClassLevels(raw: string | any[]): ClassLevel[] {
  if (Array.isArray(raw)) {
    return raw.map((c) => {
      const name = String(c?.class ?? c?.className ?? c?.name ?? "").trim();
      const levels = Number(c?.levels ?? c?.level ?? 1) || 1;
      return { className: name, levels };
    }).filter((c) => c.className);
  }
  const out: ClassLevel[] = [];
  const parts = String(raw).split("/");
  for (const part of parts) {
    const m = part.trim().match(/^(.+?)\s+(\d+)$/);
    if (m) {
      out.push({ className: m[1].trim(), levels: parseInt(m[2], 10) });
    }
  }
  return out;
}
export function parseAbilityScores(raw: string | number[], rules?: CharacterRules): Record<string, number> {
  const names = abilityNames(rules);
  const values = typeof raw === "string"
    ? String(raw).trim().split(/[\s,]+/).map(Number)
    : Array.isArray(raw) ? raw.map(Number) : [];
  const out: Record<string, number> = {};
  for (let i = 0; i < names.length; i++) {
    out[names[i]] = Number.isFinite(values[i]) ? values[i] : 10;
  }
  return out;
}
export function getCharacterRulesForSlug(slug: string | null): CharacterRules | null {
  if (!slug) return null;
  try {
    const model = rulesets.hydrate(slug).model;
    const rules = (model as any)?.character_creation;
    return rules && typeof rules === "object" ? (rules as CharacterRules) : null;
  } catch {
    return null;
  }
}
export function getCharacterRules(novel: NovelState | null): CharacterRules | null {
  return getCharacterRulesForSlug(novel?.ruleset ?? null);
}
export function creationError(e: any, rulesetSlug: string | null) {
  const message = String(e?.message ?? e).replace(/^\[[A-Z_]+\]\s*/, "");
  const key = /Derived statistic '([^']+)'/.exec(message)?.[1] ?? "the declared statistic";
  return err(
    "INVALID_INPUT",
    `Character creation failed: ${message}`,
    `fix the derived_stats formula for '${key}' in ruleset '${rulesetSlug ?? "(unbound)"}' and reinstall it, or rebind the Novel to a ruleset whose package defines valid formulas.`,
  );
}
export function buildCharacterStats(build: CharacterBuildInput, rules: CharacterRules, rulesetSlug: string): Record<string, any> {
  const derived = computeDerived(build, rules);
  const classLabel = build.classLevels.map((c) => `${c.className} ${c.levels}`).join(" / ");
  const equipment: EquipmentItem[] = build.equipment?.length
    ? build.equipment.map((n) => ({ name: n, quantity: 1, source: rulesetSlug }))
    : startingEquipmentFor(build.classLevels, rules).map((item) => ({ ...item, source: item.source ?? rulesetSlug }));
  const stats: Record<string, any> = {
    class: classLabel,
    species: build.species,
    abilityScores: build.abilityScores,
    level: derived.values.level ?? undefined,
    statMethod: build.statMethod,
    trainedSkills: build.trainedSkills,
    feats: build.feats,
    talents: build.talents,
  };
  if (equipment.length > 0) stats.equipment = equipment;
  for (const key of derived.order) stats[derived.labels[key] ?? key] = derived.values[key];
  stats._derived_labels = { order: derived.order, labels: derived.labels, sections: derived.sections };
  return stats;
}
export function _npcDescription(npc: NpcState): string | undefined {
  const value = npc.personality?.description ?? npc.description;
  return value === "" ? undefined : value;
}
export function setNpcDescription(npc: NpcState, value: string): void {
  npc.description = value;
  npc.personality = { ...(npc.personality ?? {}), description: value };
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
export function removeEntity(novel: NovelState, entityId: string): NovelEntity | null {
  const entity = novel.entities.get(entityId);
  if (!entity) return null;
  novelSnapshot();
  novel.entities.delete(entityId);
  if (novel.active_entity_id === entityId) novel.active_entity_id = null;
  if (novel.entities.size === 0) novel.characters_present_ids = null;
  else if (Array.isArray(novel.characters_present_ids)) {
    novel.characters_present_ids = novel.characters_present_ids.filter((id) => id !== entityId);
  }
  try {
    state.recordMutation(novel, "remove_character", "character");
  } catch {
  }
  state.saveNovel(novel);
  audit("remove_character", { entity_id: entityId, name: entity.name });
  return entity;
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
export function recordNpcInteraction(novel: NovelState, npcId: string, entityName: string, summary: string, dispositionShift?: "hostile" | "friendly"): void {
  const npc = novel.npcs.get(npcId);
  if (!npc) return;
  const now = new Date().toISOString();
  npc.memory = npc.memory ?? { witnessed_events: [], contacts: {}, stress_markers: [], last_3_interactions: [] };
  const m = npc.memory;
  m.witnessed_events.push({ event: summary, at: now });
  if (m.witnessed_events.length > 100) m.witnessed_events.shift();
  const contact = m.contacts[entityName] ?? { encounters: 0, first_contact: now, last_contact: now, last_disposition: npc.disposition ?? "neutral", prior_dispositions: [] };
  const actor = [...novel.entities.values()].find((e) => e.name === entityName);
  if (actor) {
    const capabilities = new Set<string>([
      ...Object.keys(actor.stats ?? {}).filter((k) => !k.startsWith("_")),
      ...(actor.conditions ?? []),
    ]);
    (contact as any).apparent_capabilities = [...capabilities].slice(0, 12);
  }
  contact.encounters++;
  contact.last_contact = now;
  if (dispositionShift) {
    const prev = npc.disposition ?? "neutral";
    if (prev !== dispositionShift) contact.prior_dispositions.push(prev);
    npc.disposition = shiftDisposition(prev, dispositionShift);
    contact.last_disposition = npc.disposition;
    if (dispositionShift === "hostile") {
      m.stress_markers.push(`hostile toward ${entityName} (${now})`);
      if (m.stress_markers.length > 20) m.stress_markers.shift();
    }
  }
  (contact as any).relationship = npc.disposition ?? "neutral";
  m.contacts[entityName] = contact;
  m.last_3_interactions.push({ entity: entityName, summary, at: now });
  if (m.last_3_interactions.length > 3) m.last_3_interactions.shift();
  state.saveNovel(novel);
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
export function visibleConstraintOverrides(novel: NovelState) {
  const overrides = novel.constraint_overrides ?? [];
  if (getBadge() !== "player") return overrides;
  const entityId = state.getActiveEntity()?.id;
  return overrides.filter((o: any) =>
    o.match_all === true || (Array.isArray(o.entities) && !!entityId && o.entities.includes(entityId)));
}
export function doorOverrideHints(novel: NovelState): string[] {
  const hints: string[] = [];
  for (const o of visibleConstraintOverrides(novel)) {
    if (o.type !== "door") continue;
    const mechanic = String(o.name ?? o.source ?? "An override");
    const slots = typeof o.slots_remaining === "number"
      ? ` (${o.slots_remaining} slot${o.slots_remaining === 1 ? "" : "s"} remaining)`
      : "";
    hints.push(`${mechanic}${slots} can open it.`);
  }
  return hints;
}
export function resolveIntentWorld(intent: string, novel: NovelState): Record<string, unknown> {
  const world = novel.world;
  if (world.rooms.size === 0) {
    return { status: "no_world_model" };
  }
  const entity = state.getActiveEntity();
  let currentRoom = entity?.current_room ?? null;
  if (!currentRoom) currentRoom = [...world.rooms.keys()][0];
  const tokens = intent.trim().toLowerCase().split(/\s+/);
  const verb = tokens[0];
  const isNav = ["go", "walk", "move", "north", "south", "east", "west", "northeast", "northwest", "southeast", "southwest", "up", "down", "in", "out"].includes(verb);
  const isLook = verb === "look" || verb === "examine" || verb === "search" || verb === "inspect";
  const room = world.rooms.get(currentRoom.toLowerCase());
  if (isNav) {
    if (!room) return { status: "blocked", constraint: "room", reason: `Current room '${currentRoom}' not found.` };
    let dir = tokens[0] === "go" || tokens[0] === "walk" || tokens[0] === "move" ? tokens[1] : verb;
    if (!dir || !ROOM_DIRECTIONS.includes(dir as any)) {
      return { status: "blocked", constraint: "direction", reason: `Direction '${dir ?? ""}' is not valid.`, available: [...room.exits.keys()] };
    }
    const direction = dir as Direction;
    const doorName = room.doorRefs.get(direction);
    if (doorName) {
      const door = world.things.get(doorName.toLowerCase());
      if (door && !door.open) {
        const constraint = door.locked ? "locked" : "closed_door";
        const hints = doorOverrideHints(novel);
        return {
          status: "blocked",
          constraint,
          reason: `The ${door.name} is ${constraint === "locked" ? "locked" : "closed"}.`,
          ...(hints.length > 0 ? { override_hints: hints } : {}),
        };
      }
    }
    const target = room.exits.get(direction);
    if (!target) {
      return { status: "blocked", constraint: "exit", reason: `No ${direction} exit from '${currentRoom}'.`, available: [...room.exits.keys()] };
    }
    const targetRoom = world.rooms.get(target.toLowerCase());
    if (!targetRoom) return { status: "blocked", constraint: "room", reason: `Destination '${target}' not found.` };
    return {
      status: "resolved",
      room_context: composeRoomContext(targetRoom, novel, world),
    };
  }
  if (isLook) {
    if (!room) return { status: "blocked", constraint: "room", reason: `Current room '${currentRoom}' not found.` };
    return { status: "resolved", room_context: composeRoomContext(room, novel, world) };
  }
  if (!room) return { status: "blocked", constraint: "room", reason: "No current room." };
  return { status: "resolved", room_context: composeRoomContext(room, novel, world) };
}
export function composeRoomContext(room: WorldRoom, novel: NovelState, world: WorldModel): Record<string, unknown> {
  const visibleThings: string[] = [];
  const rl = room.name.toLowerCase();
  for (const [, t] of world.things) {
    if (!t.location) continue;
    if (t.location.toLowerCase() === rl && t.locationType === "room") visibleThings.push(t.name);
  }
  const presentNpcs: string[] = [];
  for (const [, npc] of novel.npcs) {
    if (npc.location && npc.location.toLowerCase() === rl) presentNpcs.push(npc.name);
  }
  return {
    name: room.name,
    description: room.description || "",
    exits: [...room.exits.entries()].map(([d, t]) => ({ direction: d, target: t })),
    things: visibleThings,
    present_npcs: presentNpcs,
  };
}
export const MANAGE_WORLD_SCHEMA_ACTIONS = ["causal_propose", "causal_admit", "causal_reject", "causal_list", "causal_state", "causal_ingress"] as const;
export function deriveSceneDescription(location: string | undefined, novel: NovelState): string | null {
  if (!location) return null;
  const room = [...novel.world.rooms.entries()].find(([, r]) =>
    location.toLowerCase().startsWith(r.name.toLowerCase()) || r.name.toLowerCase().startsWith(location.toLowerCase()));
  if (!room) return null;
  const r = room[1];
  return r.description || r.name;
}
export function firstSentence(text: string): string {
  const trimmed = (text ?? "").trim();
  const match = trimmed.match(/^[\s\S]*?[.!?](?=\s|$)/);
  return (match ? match[0] : trimmed).trim();
}
export function recordBeatTransition(novel: NovelState, newBeat: string, scenePreview: string): void {
  const effective = newBeat || DEFAULT_BEAT;
  const prev = currentBeat(novel);
  if (prev !== effective) {
    novel.story_beats = novel.story_beats.filter(
      (b) => !(b.beat === effective && b.source === "adventure-scaffold"),
    );
    novel.story_beats.push({ beat: effective, scene_preview: scenePreview, source: "gm" });
  }
}
export function resetPacing(novel: NovelState): void {
  novel.pacing_counter = 0;
  novel.pacing_autonomy_fired = false;
  pacingSessions.delete(novel.slug);
}
export function factionAutonomousAdvance(novel: NovelState): void {
  const interval = factionAutonomyInterval();
  if (interval <= 0) return;
  novel.scene_transition_count++;
  if (novel.scene_transition_count % interval !== 0) return;
  for (const f of novel.factions) {
    if (!hasFactionClock(f)) continue;
    advanceFactionClock(novel, f, 1);
    novel.faction_autonomous_ticks[f.id] = (novel.faction_autonomous_ticks[f.id] ?? 0) + 1;
    audit("faction_autonomous_advance", { faction: f.id, clock: f.clock });
  }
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
export const factionFillNotices = new Map<string, string[]>();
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
export function advanceFactionClocksOnTransition(novel: NovelState): void {
  for (const f of novel.factions) advanceFactionClock(novel, f, 1);
}
export function factionProjection(f: FactionRecord): Record<string, unknown> {
  return { id: f.id, name: f.name, description: f.description };
}
export function createFactionClockMirror(novel: NovelState, f: FactionRecord): void {
  if (!hasFactionClock(f) || (f.goals ?? []).length === 0) return;
  if (novel.countdowns.has(f.name)) return;
  novel.countdowns.set(f.name, {
    name: f.name,
    ticks: f.clock_max ?? 0,
    total: f.clock_max ?? 0,
    type: "narrative",
    scope: `faction:${f.id}`,
    direction: "decrement",
    clock_type: "faction",
    on_scene_transition: false,
    badge_scope: "game_master",
  });
}
export function factionForCountdown(novel: NovelState, cd: Countdown): FactionRecord | undefined {
  if (cd.clock_type !== "faction") return undefined;
  const id = (cd.scope ?? "").replace(/^faction:/, "");
  return novel.factions.find((f) => f.id === id || f.name === cd.name);
}
export function normalizePlace(value: string): string {
  return value.toLowerCase().replace(/^the\s+/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
export function presentIdsForLedger(novel: NovelState, extra: string[] = []): string[] {
  return presentIdsForLedgerDerivation(novel, extra);
}
export function absentSinceCreation(novel: NovelState, startIndex: number): Set<string> {
  return absentInWindow(novel, startIndex, novel.scene_history.length);
}
export function absentInWindow(novel: NovelState, startIndex: number, endIndex: number): Set<string> {
  const presentEver = new Set<string>();
  for (const entry of novel.scene_history.slice(Math.max(0, startIndex), Math.max(0, endIndex))) {
    for (const id of entry.characters_present_ids ?? []) presentEver.add(id);
  }
  return new Set([...novel.entities.keys()].filter((id) => !presentEver.has(id)));
}
export function applyClockModelOnFire(novel: NovelState, name: string, cd: { clock_type?: string; opposes?: string; linked_parent?: string; direction?: string; total: number }, depth = 0): string[] {
  if (!cd || depth > 8) return [];
  const notes: string[] = [];
  if (cd.clock_type === "racing" && cd.opposes) {
    const opponent = novel.countdowns.get(cd.opposes);
    const opponentFull = opponent
      ? (opponent.direction === "increment" ? opponent.ticks >= opponent.total : opponent.ticks <= 0)
      : false;
    if (opponent && opponentFull) {
      novel.countdowns.delete(opponent.name);
      audit("countdown_race", { winner: null, tie: true, clocks: [name, opponent.name] });
      notes.push(`Racing clocks '${name}' and '${opponent.name}' completed together — tie.`);
    } else {
      if (opponent) novel.countdowns.delete(opponent.name);
      audit("countdown_race", { winner: name, loser: opponent?.name ?? null, tie: false });
      notes.push(`Racing clock '${name}' won${opponent ? `; '${opponent.name}' removed` : ""}.`);
    }
  }
  for (const [, child] of [...novel.countdowns.entries()]) {
    if (child.linked_parent !== name) continue;
    child.linked_parent = undefined;
    const dir = child.direction === "increment" ? 1 : -1;
    child.ticks = Math.max(0, Math.min(child.total, child.ticks + dir));
    audit("countdown_chain", { parent: name, child: child.name, ticks: child.ticks });
    notes.push(`Linked clock '${child.name}' unlocked and advanced to ${child.ticks}.`);
    if ((dir > 0 && child.ticks >= child.total) || (dir < 0 && child.ticks <= 0)) {
      worldModelTools.expireCountdown(novel, child.name, child);
    }
  }
  return notes;
}
export function fireCountdown(novel: NovelState, name: string, cd: { name: string; ticks: number; total: number; direction?: string; clock_type?: string; opposes?: string; linked_parent?: string; world_effect?: any; scope?: string; created_scene_index?: number }): void {
  const presentIds = new Set(presentEntityIds(novel) ?? novel.entities.keys());
  const activeId = novel.active_entity_id;
  const absent = activeId && !presentIds.has(activeId);
  const createdIndex = cd.created_scene_index ?? 0;
  const absentSince = absentSinceCreation(novel, createdIndex);
  const discoverers = absent
    ? [...absentSince].filter((id) => !presentIds.has(id))
    : [];
  applyClockModelOnFire(novel, name, cd);
  novel.countdowns.delete(name);
  if (cd.world_effect) {
    const eff = cd.world_effect;
    const applied = applyWorldEffect(novel, eff);
    audit("countdown_effect", { countdown: name, effect: eff, applied: applied?.applied ?? false, warning: applied?.warning ?? null }, applied?.warning ? "[WARNING]" : undefined);
  }
  const entry: any = {
    index: novel.story_journal.length,
    type: "consequence",
    entry: `Countdown "${name}" fired: ${cd.direction ?? "consequence reached"}.`,
    scene_anchor: novel.scene_description?.substring(0, 80) ?? "",
    entity_ids: discoverers,
    timestamp: new Date().toISOString(),
    countdown_name: name,
  };
  if (discoverers.length > 0) {
    if (cd.scope) {
      entry.discovered = false;
      entry.pending_discovery = true;
      entry.discovery_scope = cd.scope;
      entry.created_scene_index = createdIndex;
      entry.fire_scene_index = novel.scene_history.length;
      entry.fire_present_ids = [...presentIds];
      entry.fired_at = entry.timestamp;
      entry.entity_ids = [];
    } else {
      entry.discovered = true;
    }
  }
  novel.story_journal.push(entry);
  audit("countdown_expired", { name, discovered: entry.discovered === true, pending_discovery: entry.pending_discovery === true });
}
export function resolvePendingDiscoveries(novel: NovelState): void {
  const pending = novel.story_journal.filter((s) => s.type === "consequence" && s.pending_discovery);
  if (pending.length === 0) return;
  const activeId = novel.active_entity_id;
  const activeRoom = activeId ? novel.entities.get(activeId)?.current_room : null;
  const places = new Set([novel.scene_location, activeRoom].filter((p): p is string => !!p).map(normalizePlace));
  if (places.size === 0) return;
  const present = new Set(presentEntityIds(novel) ?? novel.entities.keys());
  if (present.size === 0 && activeId) present.add(activeId);
  for (const entry of pending) {
    if (!entry.discovery_scope || !places.has(normalizePlace(entry.discovery_scope))) continue;
    const eligible = entry.created_scene_index !== undefined
      ? absentInWindow(novel, entry.created_scene_index, entry.fire_scene_index ?? novel.scene_history.length)
      : new Set(entry.eligible_entity_ids ?? [...novel.entities.keys()]);
    if (entry.fire_present_ids) {
      for (const id of entry.fire_present_ids) eligible.delete(id);
    }
    const discoverers = [...present].filter((id) => eligible.has(id));
    if (discoverers.length === 0) continue;
    entry.discovered = true;
    entry.pending_discovery = false;
    entry.entity_ids = discoverers;
    entry.timestamp = new Date().toISOString();
    entry.scene_anchor = novel.scene_description?.substring(0, 80) ?? "";
    audit("discovery_resolved", { countdown: entry.countdown_name, entities: discoverers, location: novel.scene_location });
  }
}
export function applyWorldEffect(novel: NovelState, eff: any): { applied: boolean; warning?: string } {
  if (eff.type === "describe") {
    const room = [...novel.world.rooms.values()].find((r) => r.name.toLowerCase() === String(eff.target).toLowerCase());
    if (!room) return { applied: false, warning: `target missing — effect not applied (${eff.target})` };
    novelSnapshot();
    room.description = String(eff.value ?? "");
    return { applied: true };
  }
  if (eff.type === "property") {
    const thing = novel.world.things.get(String(eff.target).toLowerCase());
    if (!thing) return { applied: false, warning: `target missing — effect not applied (${eff.target})` };
    novelSnapshot();
    (thing as any)[String(eff.property)] = eff.value;
    return { applied: true };
  }
  if (eff.type === "exit") {
    const roomA = [...novel.world.rooms.values()].find((r) => r.name.toLowerCase() === String(eff.target).toLowerCase());
    if (!roomA) return { applied: false, warning: `target missing — effect not applied (${eff.target})` };
    if (!eff.destination) {
      const dir = String(eff.direction);
      const targetName = roomA.exits.get(dir as Direction);
      if (!targetName) return { applied: false, warning: `exit missing — effect not applied (${eff.target} ${dir})` };
      novelSnapshot();
      roomA.exits.delete(dir as Direction);
      const roomB = [...novel.world.rooms.values()].find((r) => r.name.toLowerCase() === String(targetName).toLowerCase());
      const back = oppositeDirection(dir as Direction);
      if (roomB?.exits.get(back) === roomA.name) roomB.exits.delete(back);
      return { applied: true };
    }
    const roomB = [...novel.world.rooms.values()].find((r) => r.name.toLowerCase() === String(eff.destination).toLowerCase());
    if (!roomB) return { applied: false, warning: `target missing — effect not applied (${eff.target})` };
    novelSnapshot();
    roomA.exits.set(String(eff.direction), roomB.name);
    roomB.exits.set(oppositeDirection(String(eff.direction) as Direction), roomA.name);
    return { applied: true };
  }
  return { applied: false };
}
export function recordStoryMoment(novel: NovelState, scene: string, location: string | null): void {
  appendStoryMoment(novel, `Scene transition: ${scene}`, scene, location);
  audit("auto-moment", { scene: scene.substring(0, 80), location });
}
export function advanceSceneTransitionCountdowns(novel: NovelState): void {
  const accel = currentBeat(novel) === "climax" ? climaxAcceleration() : 1;
  const effective = accel <= 0 ? 1 : accel;
  for (const [name, cd] of [...novel.countdowns.entries()]) {
    if (cd.type === "round") continue;
    if (!cd.on_scene_transition) continue;
    const perUse = Math.max(0, cd.survival?.per_use_decrement ?? 1);
    cd.ticks -= effective * perUse;
    if (cd.ticks <= 0) worldModelTools.expireCountdown(novel, name, cd);
  }
  advanceFactionClocksOnTransition(novel);
}
export function resolvedSceneTypes(novel: NovelState): string[] {
  const base = ["social", "exploration", "neutral", "combat"];
  const model: any = novel.ruleset ? rulesets.hydrate(novel.ruleset)?.model : null;
  const extra = Array.isArray(model?.scene_types) ? model.scene_types.map((t: any) => String(t)) : [];
  return [...new Set([...base, ...extra])];
}
export function resolveSecretHolder(novel: NovelState, id: string): { id: string; kind: "entity" | "faction" } | null {
  if (novel.entities.has(id)) return { id, kind: "entity" };
  const faction = novel.factions.find((f) => f.id === id);
  return faction ? { id: faction.id, kind: "faction" } : null;
}
export function conditionAccessRefusal(entityId: string): ReturnType<typeof err> | null {
  const badge = getBadge();
  if (badge === "game_master" || badge === "none") return null;
  const novel = state.activeNovel;
  if (badge === "player" && novel && entityId === novel.active_entity_id) return null;
  if (badge === "player") {
    return err("FORBIDDEN", `Player may not change conditions on '${entityId}'.`);
  }
  return err("FORBIDDEN", `Badge '${badge}' is read-only for conditions.`);
}
export const BASE_CONDITIONS = ["blinded", "charmed", "deafened", "frightened", "grappled", "incapacitated", "invisible", "paralyzed", "petrified", "poisoned", "prone", "restrained", "stunned", "unconscious"];
export function conditionCatalogue(novel: NovelState): { list: string[]; validate: boolean } {
  const slug = novel?.ruleset ?? null;
  if (slug && rulesets.isInstalled(slug)) {
    const model = rulesets.hydrate(slug).model as any;
    const c = (model.conditions ?? model.concepts_conditions) ?? {};
    if (typeof c === "object" && Object.keys(c).length > 0) return { list: Object.keys(c), validate: true };
    return { list: [], validate: false };
  }
  return { list: BASE_CONDITIONS, validate: true };
}
export function rulesetIncapacitationCondition(novel: NovelState): string {
  const slug = novel?.ruleset ?? null;
  if (!slug || !rulesets.isInstalled(slug)) return "incapacitated";
  try {
    const model = rulesets.hydrate(slug).model as any;
    const declared = model?.incapacitation_condition;
    return typeof declared === "string" && declared.trim().length > 0 ? declared.trim() : "incapacitated";
  } catch {
    return "incapacitated"; // an unreadable package model falls back to the base condition
  }
}
export function rulesetDeathCondition(novel: NovelState): string | null {
  const slug = novel?.ruleset ?? null;
  if (!slug || !rulesets.isInstalled(slug)) return null;
  try {
    const model = rulesets.hydrate(slug).model as any;
    const declared = model?.death_condition ?? model?.concepts_death_condition;
    return typeof declared === "string" && declared.trim().length > 0 ? declared.trim() : null;
  } catch {
    return null; // an unreadable package model declares no death condition
  }
}
export function stateDriftWarning(novel: NovelState): string {
  const savedAt = novel.gm_context?.saved_at;
  const beats = stateDriftBeatLines(novel);
  const beatList = beats.length > 0 ? ` Uncommitted beats: ${beats.join("; ")}.` : "";
  return `[state-drift] context saved at ${savedAt ?? "(unknown)"}; no story-state mutation since.${beatList} Commit each narrated beat with its state tool (manage_context (action: recap) lists them), then retry.`;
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
