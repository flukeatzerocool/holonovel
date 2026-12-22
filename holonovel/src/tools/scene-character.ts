// Scene, staging, character, and NPC tool registrations — extracted verbatim
// from `src/index.ts` (entry-point split stage 8 / L1). The host helpers the
// handlers call arrive through the shared `ToolContext`, so this module holds no
// module-global state and registers each tool at its original index.ts site.

import * as fs from "fs";
import { z } from "zod";
import type { CharacterBuildInput, CreationWorkflowState, StatMethod } from "../core/character-creation.js";
import { abilityNames, applySpeciesAdjustments, creationStepPrompt, generateAbilityScores, getClassData } from "../core/character-creation.js";
import { parseCof } from "../core/cof.js";
import { withContext } from "../core/context.js";
import { withNoResultsReason } from "../core/empty-result.js";
import { summaryEntries } from "../core/enumeration.js";
import { normalizeVoiceExamples } from "../core/personality.js";
import { relationshipLines } from "../core/relationships.js";
import { createRng, sessionRoll } from "../core/rng.js";
import { applySceneTransition, buildSceneTransitionPlan, renderSceneTransition } from "../core/scene-transition.js";
import { loreContradictionWarning, presentEntityIds } from "../core/scene-ledger.js";
import { getBadge, novelSnapshot, requireGM, requireNotObserver, requireNovel, requirePlayer } from "../core/server.js";
import type { NpcState } from "../core/state.js";
import { nextSubjectiveId } from "../core/subjective.js";
import { deriveClock } from "../world/model.js";
import type { RegisterTool, ToolContext } from "./context.js";


// REQ-335 — fixed beat vocabulary; the six values are the only valid beats.
const BEAT_VALUES = ["setup", "escalation", "turning_point", "climax", "resolution", "denouement"] as const;

// Scene (REQ-076, REQ-081, REQ-087, REQ-125, REQ-155, REQ-191, REQ-250, REQ-252, REQ-291, REQ-306, REQ-307, REQ-326, REQ-335, REQ-342, REQ-353, REQ-405) —
// consolidated scene-state/directive/presence/autonomy/choices/oracle surface.
const MANAGE_SCENE_STAGING_PARAMS = new Set(["entity_ids", "strategy", "select", "mute", "unmute", "force", "order", "after_user", "level", "confirmation", "safety", "creativity"]);

const MANAGE_SCENE_SCHEMA = {
    action: z.enum(["set", "directive", "presence", "autonomy", "choices", "oracle"]).describe("set, directive, presence, autonomy, choices, or oracle."),
    description: z.string().optional().describe("Scene description (set)."),
    location: z.string().optional().describe("Scene location (set; presence records it with the declaration)."),
    time_of_day: z.string().optional().describe("Ignored; derived from the Novel clock (set)."),
    atmosphere: z.string().optional().describe("Atmosphere (set)."),
    scene_type: z.union([z.string(), z.array(z.string())]).optional().describe("Scene-type tag or array (set). Valid values are the default catalog (social, exploration, neutral, combat) plus any ruleset-extracted scene types."),
    beat: z.enum(BEAT_VALUES).optional().describe(`Story-beat tag (set): ${BEAT_VALUES.join(", ")}.`),
    skip_transition_hook: z.boolean().optional().describe("Skip the scene-transition hook (set)."),
    adventure_scene: z.string().nullable().optional().describe("Adventure-scene waypoint anchor; empty or null clears (set)."),
    fast_forward: z.object({
      interval: z.string().describe("The time interval to skip."),
      changes: z.array(z.object({ npc_id: z.string(), location: z.string().optional(), disposition: z.string().optional(), condition: z.string().optional() })).optional().describe("NPC changes during the skip."),
      skip_countdowns: z.boolean().optional().describe("Do not advance countdowns during the skip."),
    }).optional().describe("Narrative fast-forward (set)."),
    directive: z.string().optional().describe("Narrative directive (directive)."),
    entity_ids: z.array(z.string()).optional().describe("Entities present (presence; omit to declare all present, [] to declare none)."),
    strategy: z.enum(["manual", "natural", "list", "pooled"]).optional().describe("Speaker-selection strategy (cast)."),
    select: z.string().optional().describe("NPC selected as the manual speaker (cast/next_speaker)."),
    mute: z.string().optional().describe("NPC muted from speaker selection (cast)."),
    unmute: z.string().optional().describe("NPC restored to speaker selection (cast)."),
    force: z.string().optional().describe("NPC forced as the next speaker (cast/next_speaker)."),
    order: z.array(z.string()).optional().describe("GM speaker order of NPC ids (cast; the list strategy follows it)."),
    after_user: z.boolean().optional().describe("Reset the pooled spoken-set for a new user turn (next_speaker)."),
    level: z.enum(["full", "mechanical_prompt", "manual"]).optional().describe("Autonomy level (autonomy)."),
    confirmation: z.enum(["auto", "confirm", "prompt"]).optional().describe("Confirmation mode (autonomy)."),
    safety: z.enum(["safe", "moderate", "hardcore"]).optional().describe("Safety tier (autonomy)."),
    creativity: z.enum(["predictable", "standard", "chaotic"]).optional().describe("Creativity (autonomy)."),
    prompt: z.string().optional().describe("Choice prompt (choices)."),
    choices: z.array(z.object({ id: z.string(), label: z.string(), description: z.string().optional() })).optional().describe("List of choices (choices)."),
    allow_freeform: z.boolean().optional().describe("Allow free-form response (choices)."),
    context: z.record(z.string(), z.any()).optional().describe("Context for the choice (choices)."),
    question: z.string().optional().describe("Question to resolve (oracle)."),
    likelihood: z.enum(["almost_certain", "likely", "50_50", "unlikely", "small_chance"]).optional().describe("Likelihood tier (oracle)."),
    seed: z.string().optional().describe("Deterministic seed (oracle)."),
  };

// REQ-413 / REQ-581 — split the manage_scene surface. The original name remains
// callable for one minor version; this tool exposes the named subset.
const MANAGE_SCENE_SCHEMA_ACTIONS = ["presence", "autonomy", "cast", "next_speaker"] as const;

export function registerManageCharacterTool(register: RegisterTool, ctx: ToolContext): void {
  const {
    STATBLOCK_FORMATS, buildCharacterStats, capGuard, contextFor, creationError, getCharacterRules, getCharacterRulesForSlug, maxVoiceCorrections, parseAbilityScores, fmtEntitySheet, entitySheetJson, rosterListingFields, seedWarningSuffix, parseClassLevels, raiseWorkflow, removeEntity, resolveEntity, resolveEntityOrNpc, resolveFormat, setNpcDescription, toHtml, warn, withUiLinkage, state, audit, ok, err, raw, rulesets,
  } = ctx;

register("manage_character", {
  title: "Player Character Management (create/import, sheet, update)",
  description: "Manage player characters (PCs): create, import, stage, activate, edit, signal, remove, or list the roster. stage adds an existing entity to the roster; set_active chooses which Novel entity play acts through and optionally sets pov; import requires roster_id and copies that roster character into the Novel. sheet and roster_list are read-only; Novel mutations persist, are audited, and are undoable via manage_history (action: undo). update merges provided fields (stats shallow-merge; omitted preserved); personality{} aliases description/voice/background/goals; details{} aliases ability_scores/skills/feats/talents/equipment; a top-level value overrides its alias. stage and roster_remove are inverses. With no active Novel, create writes the roster (profile-only unless `ruleset` is named); an explicit `context` wins over an active Novel. Use when: creating, importing, staging, activating, or editing a PC, or handling player feedback. Do NOT use when: managing an NPC — use manage_npc.",
  inputSchema: {
    action: z.enum(["create", "stage", "import", "sheet", "set_active", "personality", "voice", "signal", "update", "remove", "roster_remove", "roster_list"]).describe("create, stage, import, sheet, set_active, personality, voice, signal, update, remove, roster_remove, or roster_list."),
    name: z.string().optional().describe("Character name; omit (create) to begin step-by-step while a Novel is active."),
    species: z.string().optional().describe("Species (create)."),
    classes: z.union([z.string(), z.array(z.object({ className: z.string(), levels: z.number().optional() }))]).optional().describe("Class levels (create)."),
    stat_method: z.string().optional().describe("Stat-generation method (create)."),
    seed: z.string().optional().describe("Deterministic seed (create)."),
    context: z.enum(["novel", "codex", "roster", "reference"]).optional().describe("Which store to act on: novel, codex, roster, or reference. Explicit wins over the active Novel; with no value, an open Novel answers novel-capable actions and a create with no Novel goes to the roster."),
    ruleset: z.string().optional().describe("Installed ruleset slug for a create with no active Novel (profile-only when omitted and several are installed)."),
    stage_to_roster: z.boolean().optional().describe("Also stage into the roster (create)."),
    personality: z.object({ description: z.string().optional(), voice: z.string().optional(), background: z.string().optional(), goals: z.string().optional(), persona: z.string().optional() }).optional().describe("Grouped personality fields (create)."),
    persona: z.string().optional().describe("Values, traits, and mannerisms (create/personality)."),
    details: z.object({ ability_scores: z.union([z.string(), z.array(z.number())]).optional(), skills: z.union([z.string(), z.array(z.string())]).optional(), feats: z.union([z.string(), z.array(z.string())]).optional(), talents: z.union([z.string(), z.array(z.string())]).optional(), equipment: z.union([z.string(), z.array(z.string())]).optional() }).optional().describe("Grouped mechanical details (create)."),
    description: z.string().optional().describe("Narrative description (create/personality)."),
    voice: z.string().optional().describe("Voice and speech pattern (create/personality)."),
    background: z.string().optional().describe("Backstory (create/personality)."),
    goals: z.string().optional().describe("Character goals (create/personality)."),
    ability_scores: z.union([z.string(), z.array(z.number())]).optional().describe("Ability scores (create)."),
    skills: z.union([z.string(), z.array(z.string())]).optional().describe("Trained skills (create)."),
    feats: z.union([z.string(), z.array(z.string())]).optional().describe("Feats (create)."),
    talents: z.union([z.string(), z.array(z.string())]).optional().describe("Talents (create)."),
    equipment: z.union([z.string(), z.array(z.string())]).optional().describe("Starting equipment (create)."),
    entity_id: z.string().optional().describe("Entity identifier (stage/sheet/set_active/personality/voice/remove)."),
    roster_id: z.string().optional().describe("Roster identifier (import/roster_remove)."),
    format: z.string().optional().describe("Output format (sheet)."),
    pov: z.enum(["character", "omniscient"]).optional().describe("Point-of-view mode (set_active)."),
    examples: z.array(z.object({ context: z.string(), dialogue: z.string(), tag: z.string().optional(), source: z.enum(["synthesis", "codex", "player-corrected"]).optional(), source_url: z.string().optional() })).optional().describe("Voice examples (voice); at most 5; source tags synthesis examples for the [supplementary] annotation."),
    signal: z.enum(["pace", "difficulty", "tone", "focus", "boundary", "detail", "voice_feedback", "register"]).optional().describe("Feedback category (signal); detail carries terse|normal|rich; register carries character|meta."),
    value: z.string().optional().describe("Feedback text (signal)."),
    stats: z.record(z.string(), z.any()).optional().describe("Mechanical stat keys to shallow-merge into the entity's stats (update)."),
    spells: z.array(z.union([z.string(), z.object({ name: z.string(), level: z.number().optional() })])).optional().describe("Known spells (update); entries may be bare names or {name, level} objects."),
    inventory: z.array(z.string()).optional().describe("Replace the entity's inventory (update)."),
  },
}, async (args: any) => {
  switch (args.action) {
    case "create": {
      const { name, species, classes, stat_method, seed, stage_to_roster, personality: personalityObj, details, description, voice, background, goals, persona, ability_scores, skills, feats, talents, equipment } = args;
      const p = personalityObj ?? {};
      const d = details ?? {};
      const effDescription = description ?? p.description;
      const effVoice = voice ?? p.voice;
      const effBackground = background ?? p.background;
      const effGoals = goals ?? p.goals;
      const effPersona = persona ?? p.persona;
      const effAbilityScores = ability_scores ?? d.ability_scores;
      const effSkills = skills ?? d.skills;
      const effFeats = feats ?? d.feats;
      const effTalents = talents ?? d.talents;
      const effEquipment = equipment ?? d.equipment;
      requireNotObserver();

      // REQ-088e / REQ-661 — with no Novel the roster is the store. The
      // step-by-step workflow lives on a Novel, so a name is required here;
      // profile-only unless a ruleset is named (or exactly one is installed).
      const requestedContext = typeof args.context === "string" ? args.context : null;
      if (requestedContext === "novel" && !state.activeNovel) {
        return err("STATE_CONFLICT", "No active Novel to create into.", "resume or create a Novel, pass context: 'roster' to author on the roster, or omit context to default to the roster");
      }
      if (requestedContext === "codex") {
        return err("INVALID_INPUT", "Player characters live on the roster or in a Novel.", "pass context: 'roster', or store a reusable character template with manage_codex (action: set, kind: character)");
      }
      const forceRoster = requestedContext === "roster";
      if (!state.activeNovel || forceRoster) {
        const personality = { description: effDescription, voice: effVoice, background: effBackground, goals: effGoals, persona: effPersona };
        const hasPersonality = effDescription || effVoice || effBackground || effGoals || effPersona;
        if (!name) {
          return err(
            "INVALID_INPUT",
            "name is required when no Novel is active — the step-by-step creation workflow lives on a Novel.",
            "pass name, and species/classes or a ruleset for a mechanical build; omit the mechanical fields for a profile-only roster character",
          );
        }
        const namedRuleset = typeof args.ruleset === "string" && args.ruleset.length > 0 ? args.ruleset : null;
        const installed = rulesets.installedSlugs();
        if (namedRuleset && !rulesets.isInstalled(namedRuleset)) {
          return err("NOT_FOUND", `Ruleset '${namedRuleset}' is not installed.`, `use one of: ${installed.join(", ") || "(none installed)"}`);
        }
        if (!namedRuleset && installed.length > 1 && (classes || effAbilityScores || stat_method)) {
          return err(
            "INVALID_INPUT",
            `Several rulesets are installed (${installed.join(", ")}).`,
            "pass ruleset to choose one, or omit classes and stats for a profile-only roster character",
          );
        }
        const slug = namedRuleset ?? (installed.length === 1 ? installed[0] : null);
        const rosterRefusal = capGuard("roster", state.roster.size);
        if (rosterRefusal) return rosterRefusal;
        const rosterRules = getCharacterRulesForSlug(slug);
        if (!rosterRules) {
          if (classes || effAbilityScores || stat_method) {
            return err(
              "INVALID_INPUT",
              "No character-creation rules are available for this roster character.",
              "pass ruleset naming an installed package, or omit classes and stats for a profile-only character",
            );
          }
          const profileStats = species && !hasPersonality ? { species } : undefined;
          const id = state.createRosterEntity(name, hasPersonality ? personality : undefined, profileStats, slug, getBadge());
          audit("create_character", { entity_id: id, name, store: "roster" });
          return withContext(
            ok(`Character '${name}' created on the roster as ${id} (profile-only — no mechanical stats).`),
            { kind: "roster", id, source: "subject" },
          );
        }
        if (!species || !classes) {
          return err("INVALID_INPUT", "Quick-create requires 'species' and 'classes'. Supply both, or omit the mechanical fields for a profile-only roster character.");
        }
        const classLevels = parseClassLevels(classes);
        if (classLevels.length === 0) return err("INVALID_INPUT", "Could not parse 'classes'. Use format 'Class 5 / Other 2'.");
        for (const cl of classLevels) {
          if (!getClassData(rosterRules, cl.className)) return err("INVALID_INPUT", `Unknown class '${cl.className}'.`);
        }
        const speciesData = rosterRules.species?.[species.trim().toLowerCase()];
        if (rosterRules.species && !speciesData) return err("INVALID_INPUT", `Unknown species '${species}'.`);
        const method: StatMethod = stat_method ?? Object.keys(rosterRules.stat_methods ?? {})[0] ?? "planned";
        const rawScores = effAbilityScores
          ? parseAbilityScores(effAbilityScores, rosterRules)
          : (() => {
              const gen = generateAbilityScores(method, rosterRules, seed);
              const names = abilityNames(rosterRules);
              const out: Record<string, number> = {};
              for (let i = 0; i < names.length; i++) out[names[i]] = gen[i] ?? 10;
              return out;
            })();
        const abilityScores = applySpeciesAdjustments(rawScores, species, rosterRules);
        const toList = (v: any): string[] => {
          if (!v) return [];
          if (Array.isArray(v)) return v.map(String);
          return String(v).split(/[\s,]+/).map((s: string) => s.trim()).filter(Boolean);
        };
        const build: CharacterBuildInput = {
          name, species, classLevels, abilityScores,
          trainedSkills: toList(effSkills), feats: toList(effFeats), talents: toList(effTalents),
          statMethod: method, seed, equipment: toList(effEquipment),
        };
        let stats: Record<string, any>;
        try {
          stats = buildCharacterStats(build, rosterRules, slug!);
        } catch (e: any) {
          return creationError(e, slug);
        }
        const id = state.createRosterEntity(name, hasPersonality ? personality : undefined, stats, slug, getBadge());
        audit("create_character", { entity_id: id, name, store: "roster" });
        return withContext(
          ok(`Character '${name}' created on the roster as ${id} (ruleset: ${slug}).`),
          { kind: "roster", id, source: "subject" },
        );
      }

      const novel = requireNovel();
      const rules = getCharacterRules(novel);
      const personality = { description: effDescription, voice: effVoice, background: effBackground, goals: effGoals, persona: effPersona };
      const hasPersonality = effDescription || effVoice || effBackground || effGoals || effPersona;

      if (!name) {
        if (novel.pending_workflow) return err("STATE_CONFLICT", "A workflow decision is pending. Resolve it with respond before starting a new one.");
        const workflow: CreationWorkflowState = { kind: "character_creation", stepIndex: 0, rules, answers: {} };
        return raiseWorkflow(novel, {
          decision: "character_creation",
          question: creationStepPrompt(workflow),
          creation: workflow,
        });
      }

      // REQ-129b2 — entity cardinality, and roster cardinality when staging,
      // are checked before any state mutation.
      const entityRefusal = capGuard("entities", novel.entities.size);
      if (entityRefusal) return entityRefusal;
      if (stage_to_roster) {
        const rosterRefusal = capGuard("roster", state.roster.size);
        if (rosterRefusal) return rosterRefusal;
      }

      if (!rules) {
        if (classes || effAbilityScores || stat_method) {
          return err("INVALID_INPUT", "This Novel has no character-creation rules. Bind a ruleset whose package defines character creation to use classes or mechanical stats.");
        }
        const profileStats = species && !hasPersonality ? { species } : undefined;
        novelSnapshot();
        const entity = state.createEntity(novel, name, hasPersonality ? personality : undefined, profileStats);
        state.addEntity(novel, entity);
        if (stage_to_roster) state.addToRoster(entity, novel.ruleset ?? null);
        // REQ-040a / REQ-072c2 — roster_changes derives created rows from here.
        audit("create_character", { entity_id: entity.id, name: entity.name });
        state.saveNovel(novel);
        return withContext(ok(`${fmtEntitySheet(entity)}

Character '${name}' created (profile-only — no mechanical stats).${stage_to_roster ? ` Staged to roster as ${entity.id}.` : ` Entity id ${entity.id}.`}`), contextFor("manage_character", "create"));
      }

      if (!species || !classes) {
        return err("INVALID_INPUT", "Quick-create requires 'species' and 'classes'. Omit 'name' to start step-by-step, or provide all creation fields.");
      }
      const classLevels = parseClassLevels(classes);
      if (classLevels.length === 0) return err("INVALID_INPUT", "Could not parse 'classes'. Use format 'Class 5 / Other 2'.");
      for (const cl of classLevels) {
        if (!getClassData(rules, cl.className)) return err("INVALID_INPUT", `Unknown class '${cl.className}'.`);
      }
      const speciesData = rules.species?.[species.trim().toLowerCase()];
      if (rules.species && !speciesData) return err("INVALID_INPUT", `Unknown species '${species}'.`);

      const method: StatMethod = stat_method ?? Object.keys(rules.stat_methods ?? {})[0] ?? "planned";
      const rawScores = effAbilityScores
        ? parseAbilityScores(effAbilityScores, rules)
        : (() => {
            const gen = generateAbilityScores(method, rules, seed);
            const names = abilityNames(rules);
            const out: Record<string, number> = {};
            for (let i = 0; i < names.length; i++) out[names[i]] = gen[i] ?? 10;
            return out;
          })();
      const abilityScores = applySpeciesAdjustments(rawScores, species, rules);

      const toList = (v: any): string[] => {
        if (!v) return [];
        if (Array.isArray(v)) return v.map(String);
        return String(v).split(/[\s,]+/).map((s: string) => s.trim()).filter(Boolean);
      };

      const build: CharacterBuildInput = {
        name, species, classLevels, abilityScores,
        trainedSkills: toList(effSkills), feats: toList(effFeats), talents: toList(effTalents),
        statMethod: method, seed, equipment: toList(effEquipment),
      };
      let stats: Record<string, any>;
      try {
        stats = buildCharacterStats(build, rules, novel.ruleset!);
      } catch (e: any) {
        return creationError(e, novel.ruleset);
      }
      novelSnapshot();
      const entity = state.createEntity(novel, name, hasPersonality ? personality : undefined, stats);
      state.addEntity(novel, entity);
      if (stage_to_roster) state.addToRoster(entity, novel.ruleset ?? null);
      // REQ-040a / REQ-072c2 — roster_changes derives created rows from here.
      audit("create_character", { entity_id: entity.id, name: entity.name });
      state.saveNovel(novel);

      const inputs = [`name=${name}`, `species=${species}`, `classes=${classLevels.map((c) => `${c.className} ${c.levels}`).join("/")}`, `stat_method=${method}`];
      const derived = Object.entries(stats)
        .filter(([k, v]) => k !== "class" && k !== "species" && k !== "abilityScores" && k !== "statMethod" && k !== "trainedSkills" && k !== "feats" && k !== "talents" && k !== "equipment" && k !== "level" && !k.startsWith("_") && typeof v === "number")
        .map(([k, v]) => `${k}=${v}`);
      return withContext(ok(`${fmtEntitySheet(entity)}

Created (inputs): ${inputs.join(" · ")}
Derived: ${derived.join(" · ")}
${stage_to_roster ? `Staged to roster as ${entity.id}.` : `Character '${name}' created as ${entity.id}.`}${seedWarningSuffix(effAbilityScores ? undefined : seed)}`), contextFor("manage_character", "create"));
    }
    case "stage": {
      requireNotObserver();
      const novel = requireNovel();
      const entity = resolveEntity(args.entity_id);
      if (!entity) return err("NOT_FOUND", "No entity to stage.");
      // REQ-129b2 — roster cardinality.
      const rosterRefusal = capGuard("roster", state.roster.size);
      if (rosterRefusal) return rosterRefusal;
      const id = state.addToRoster(entity, novel.ruleset ?? null);
      state.saveNovel(novel);
      return ok(`Character '${entity.name}' staged to roster as ${id}.`);
    }
    case "import": {
      requireNotObserver();
      const novel = requireNovel();
      const rosterEntity = state.roster.get(args.roster_id);
      if (!rosterEntity) return err("NOT_FOUND", `Roster entity '${args.roster_id}' not found.`);
      // REQ-386a/REQ-386b — a roster character carries the ruleset it was
      // staged under; a mismatch with the Novel's scope is a STATE_CONFLICT
      // naming both. An untagged entry (null) imports into any scope.
      if (rosterEntity.ruleset && novel.ruleset && rosterEntity.ruleset !== novel.ruleset) {
        return err("STATE_CONFLICT", `Roster character '${rosterEntity.name}' is bound to ruleset '${rosterEntity.ruleset}', but the active Novel uses '${novel.ruleset}'. Corrective action: import it into a '${rosterEntity.ruleset}' Novel, or create the character under '${novel.ruleset}'.`);
      }
      // REQ-074c — a roster character already imported into this Novel is a
      // per-Novel STATE_CONFLICT. Matched by roster source id, with an
      // entity-id fallback so Novels saved before the field existed still
      // detect their own duplicates.
      const existingCopy = [...novel.entities.values()].find(
        (e) => e.roster_source_id === args.roster_id || (e.roster_source_id === undefined && e.id === args.roster_id),
      );
      if (existingCopy) {
        return err("STATE_CONFLICT", `Entity already imported as '${existingCopy.name}' (${existingCopy.id}). Corrective action: edit the existing entity, or remove it first (manage_character, action: remove).`);
      }
      // REQ-129b2 — entity cardinality.
      const importRefusal = capGuard("entities", novel.entities.size);
      if (importRefusal) return importRefusal;
      novelSnapshot();
      const importedEntity = { ...rosterEntity, roster_source_id: args.roster_id, current_room: rosterEntity.current_room ?? null, inventory: rosterEntity.inventory ?? [] };
      state.addEntity(novel, importedEntity);
      // REQ-040a / REQ-072c2 — roster_changes derives created rows from here.
      audit("import_character", { entity_id: importedEntity.id, name: importedEntity.name, roster_id: args.roster_id });
      state.saveNovel(novel);
      return ok(`Character '${rosterEntity.name}' imported.`);
    }
    case "sheet": {
      const entity = resolveEntityOrNpc(args.entity_id);
      if (!entity) return err("NOT_FOUND", `Entity or NPC '${args.entity_id || "none"}' not found. Corrective action: list entities with party://current or NPCs with npcs://.`);
      const novel = requireNovel();
      const fmt = resolveFormat(args.format, STATBLOCK_FORMATS);
      if (typeof fmt !== "string") return fmt;
      const relationLines = relationshipLines(novel, entity.id ?? entity.name);
      const relationSection = relationLines.length > 0
        ? `\n### Relationships\n${relationLines.map((line) => `- ${line}`).join("\n")}\n`
        : "";
      let result: any;
      if (fmt === "ascii") result = raw(`[OK] ${entity.name}  Room: ${entity.current_room || "(none)"}  Held: ${entity.inventory?.length || 0}  Relations: ${relationLines.length}`);
      else if (fmt === "json") result = raw(JSON.stringify({ ...entitySheetJson(entity), relationships: relationLines }, null, 2));
      else if (fmt === "html") result = raw(toHtml(`${fmtEntitySheet(entity)}${relationSection}`));
      else result = ok(`${fmtEntitySheet(entity)}${relationSection}`);
      return withUiLinkage(result, `ui://character-sheet/${entity.id}`);
    }
    case "set_active": {
      requireNotObserver();
      const novel = requireNovel();
      if (!novel.entities.has(args.entity_id)) return err("NOT_FOUND", `Entity '${args.entity_id}' not found.`);
      novelSnapshot();
      novel.active_entity_id = args.entity_id;
      if (args.pov !== undefined) novel.pov_mode = args.pov;
      state.saveNovel(novel);
      audit("set_active_entity", { entity_id: args.entity_id, pov: novel.pov_mode });
      const mode = novel.pov_mode;
      return ok(`Active entity set to '${args.entity_id}'${mode === "omniscient" ? " (omniscient POV)" : ""}.`);
    }
    case "personality": {
      requireNotObserver();
      const novel = requireNovel();
      let target = novel.entities.get(args.entity_id) ?? novel.npcs.get(args.entity_id);
      if (!target) return err("NOT_FOUND", `Entity or NPC '${args.entity_id}' not found.`);
      // REQ-077b/REQ-122b — setting NPC narrative fields is Game Master only.
      if (novel.npcs.has(args.entity_id) && getBadge() === "player") {
        return err("FORBIDDEN", `NPC personality fields are Game Master only. Corrective action: switch badges with set_badge, or edit your own entity.`);
      }
      novelSnapshot();
      if (!target.personality) target.personality = {};
      if (args.description !== undefined) {
        target.personality.description = args.description;
        if (novel.npcs.has(args.entity_id)) (target as any).description = args.description;
      }
      if (args.voice !== undefined) target.personality.voice = args.voice;
      if (args.background !== undefined) target.personality.background = args.background;
      if (args.goals !== undefined) target.personality.goals = args.goals;
      if (args.persona !== undefined) target.personality.persona = args.persona;
      state.recordMutation(novel, "set_personality", "personality");
      state.saveNovel(novel);
      const setFields = [args.description !== undefined, args.voice !== undefined, args.background !== undefined, args.goals !== undefined, args.persona !== undefined].filter(Boolean).length;
      audit("set_personality", { entity_id: args.entity_id, fields: setFields });
      return ok(`Personality set for '${args.entity_id}'.`);
    }
    case "voice": {
      requireNotObserver();
      const novel = requireNovel();
      let target = novel.entities.get(args.entity_id) ?? novel.npcs.get(args.entity_id);
      if (!target) return err("NOT_FOUND", `Entity or NPC '${args.entity_id}' not found.`);
      if (novel.npcs.has(args.entity_id) && getBadge() === "player") {
        return err("FORBIDDEN", `NPC voice examples are Game Master only. Corrective action: switch badges with set_badge, or edit your own entity.`);
      }
      const normalized = normalizeVoiceExamples(args.examples);
      if (!normalized.ok) return err("INVALID_INPUT", normalized.error);
      novelSnapshot();
      target.voice_examples = normalized.examples;
      state.recordMutation(novel, "set_voice_examples", "personality");
      state.saveNovel(novel);
      audit("set_voice_examples", { entity_id: args.entity_id, count: normalized.examples.length });
      return ok(`Voice examples set for '${args.entity_id}' (${normalized.examples.length} examples).`);
    }
    case "signal": {
      requirePlayer();
      const novel = requireNovel();
      const recordSignal = (key: string, value: string): string => {
        if (value === "") {
          delete novel.player_signals[key];
          return `Signal '${key}' removed.`;
        }
        novel.player_signals[key] = {
          value,
          connection_counter: novel.connection_counter ?? 0,
          last_updated: new Date().toISOString(),
        };
        return `Signal '${key}' recorded.`;
      };
      // REQ-197c — the detail signal selects the session detail level; it is
      // an override, so the chosen room mode is not mutated.
      if (args.signal === "detail") {
        const level = String(args.value ?? "").toLowerCase();
        if (!["terse", "normal", "rich"].includes(level)) {
          return err("INVALID_INPUT", "detail must be 'terse', 'normal', or 'rich'.");
        }
        novelSnapshot();
        ctx.setDetailLevel(level as "terse" | "normal" | "rich");
        const prefix = recordSignal(args.signal, level);
        state.saveNovel(novel);
        audit("manage_character (action: signal)", { signal: args.signal, value: level }, prefix);
        return ok(`${prefix} detail → ${level}`);
      }
      // REQ-064c/d/f — the register is session presentation state, not Novel
      // state: it bypasses recordSignal (which writes player_signals) so it is
      // discarded on connection close and never survives a restart. An empty
      // value resets to the default.
      if (args.signal === "register") {
        const wanted = String(args.value ?? "").trim().toLowerCase();
        if (wanted === "" || wanted === "character") {
          ctx.setPlayerRegister("character");
          audit("player_register", { register: "character", reset: wanted === "" });
          return ok(wanted === "" ? "Player register reset to character (default)." : "Player register: character.");
        }
        if (wanted === "meta") {
          ctx.setPlayerRegister("meta");
          audit("player_register", { register: "meta", reset: false });
          return ok("Player register: meta.");
        }
        return err("INVALID_INPUT", `register must be 'character' or 'meta'; got '${args.value}'.`);
      }
      if (args.signal === "voice_feedback") {
        const entity = state.getActiveEntity();
        if (!entity) return err("INVALID_INPUT", "No active entity to correct. Corrective action: set an active entity first.");
        const limit = maxVoiceCorrections();
        if (novel.voice_corrections_this_session >= limit) {
          return warn("Voice correction limit reached for this session.");
        }
        novelSnapshot();
        if (!entity.voice_examples) entity.voice_examples = [];
        entity.voice_examples.push({ context: "player correction", dialogue: args.value, tag: "player-corrected", source: "player-corrected" });
        novel.voice_corrections_this_session++;
        state.saveNovel(novel);
        audit("voice-feedback", { corrected: args.value, count: novel.voice_corrections_this_session });
        return ok(`Voice correction captured (${novel.voice_corrections_this_session}/${limit}).`);
      }
      novelSnapshot();
      const prefix = recordSignal(args.signal, String(args.value ?? ""));
      state.saveNovel(novel);
      audit("manage_character (action: signal)", { signal: args.signal, value: args.value }, prefix);
      return ok(prefix);
    }
    case "update": {
      requireNotObserver();
      const novel = requireNovel();
      const target: any = novel.entities.get(args.entity_id) ?? novel.npcs.get(args.entity_id);
      if (!target) return err("NOT_FOUND", `Entity or NPC '${args.entity_id}' not found.`);
      novelSnapshot();
      if (args.stats && typeof args.stats === "object") target.stats = { ...(target.stats ?? {}), ...args.stats };
      if (args.inventory !== undefined) target.inventory = args.inventory;
      if (args.spells !== undefined) target.spells = args.spells;
      if (args.description !== undefined || args.voice !== undefined || args.background !== undefined || args.goals !== undefined) {
        if (!target.personality) target.personality = {};
        if (args.description !== undefined) { target.personality.description = args.description; if (novel.npcs.has(args.entity_id)) setNpcDescription(target as NpcState, args.description); }
        if (args.voice !== undefined) target.personality.voice = args.voice;
        if (args.background !== undefined) target.personality.background = args.background;
        if (args.goals !== undefined) target.personality.goals = args.goals;
      }
      state.recordMutation(novel, "update_character", "character");
      state.saveNovel(novel);
      audit("update_character", { entity_id: args.entity_id, stats_keys: args.stats ? Object.keys(args.stats).length : 0 });
      return ok(`Character '${args.entity_id}' updated.`);
    }
    case "remove": {
      requireGM();
      const novel = requireNovel();
      const removed = removeEntity(novel, args.entity_id);
      if (!removed) return err("NOT_FOUND", `Entity '${args.entity_id}' not found.`);
      return ok(`Entity '${removed.name}' removed.`);
    }
    case "roster_remove": {
      requireGM();
      if (!state.roster.has(args.roster_id)) {
        const valid = [...state.roster.keys()];
        return err("NOT_FOUND", `Roster character '${args.roster_id}' not found. Valid roster IDs: ${valid.length > 0 ? valid.join(", ") : "(none)"}.`);
      }
      const name = state.roster.get(args.roster_id)?.name ?? args.roster_id;
      state.roster.delete(args.roster_id);
      state.saveRoster();
      // REQ-040a — roster mutations are audited. With no active Novel the audit
      // helper is a no-op, which is expected for a Novel-independent roster.
      audit("roster_remove", { roster_id: args.roster_id, name });
      return withContext(ok(`Roster character '${args.roster_id}' removed.`), contextFor("manage_character", "roster_remove"));
    }
    case "roster_list": {
      const chars = [...state.roster.entries()].map(([id, e]) => ({ id, name: e.name, ...rosterListingFields(e) }));
      if (chars.length === 0) return withContext(withNoResultsReason(ok("Roster is empty — no characters staged yet."), "manage_character.roster_list", "empty_store"), contextFor("manage_character", "roster_list"), { textBlock: false });
      return withContext(raw(JSON.stringify(chars, null, 2)), contextFor("manage_character", "roster_list"), { textBlock: false });
    }
    default:
      return err("INVALID_INPUT", `Unknown character action '${args.action}'.`);
  }
});
}

export function registerManageSceneTool(register: RegisterTool, ctx: ToolContext): void {
  const {
    escapeRegExpLiteral, seedWarningSuffix, raiseWorkflow, advanceSceneTransitionCountdowns, appendBoundaryWarning, currentBeat, deriveSceneDescription, emitEvent, factionAutonomousAdvance, firstSentence, npcTalkativeness, pickParams, presentIdsForLedger, recordBeatTransition, recordEvent, recordNpcAppearance, recordStoryMoment, relationshipLorePrompts, relationshipMarkers, resetPacing, resolvePendingDiscoveries, resolvedSceneTypes, runWorldReactivityCycle, state, audit, ok, err, raw,
  } = ctx;

register("manage_scene", {
  title: "Scene Management",
  description: "Manage the active scene and its narrative framing — scene description, directive, choices, and oracle rolls. set overwrites the scene's description and metadata, derives the description from location only when description is omitted, and accepts fast_forward to skip an interval: changes applies NPC moves, conditions, or dispositions and skip_countdowns preserves narrative countdowns. directive replaces the active directive; choices replaces the offered options; oracle resolves a chance question and records the roll, so repeated calls are additive rather than idempotent. set and directive require the GM or Editor badge, persist to the Novel, are audited, and are undoable. Use when: setting scene state, issuing a directive, offering choices, consulting the oracle, or skipping time. Do NOT use when: recording a story beat — use manage_story (action: record); changing the spatial model — use manage_world.",
  inputSchema: pickParams(MANAGE_SCENE_SCHEMA, Object.keys(MANAGE_SCENE_SCHEMA).filter((key) => !MANAGE_SCENE_STAGING_PARAMS.has(key))),
}, async (args: any) => {
  switch (args.action) {
    case "set": {
      requireGM();
      const novel = requireNovel();
      const { description, location, atmosphere, scene_type, beat, skip_transition_hook, adventure_scene, fast_forward } = args;
      const derived = description === undefined && location !== undefined ? deriveSceneDescription(location, novel) : null;
      // REQ-196h — build and validate the whole transition before the
      // snapshot, so a refusal cannot leave a half-applied scene behind.
      const build = buildSceneTransitionPlan({
        args: { description, location, atmosphere, scene_type, beat, adventure_scene, fast_forward },
        current: {
          description: novel.scene_description,
          location: novel.scene_location,
          time_of_day: novel.scene_time_of_day,
          atmosphere: novel.scene_atmosphere,
          scene_type: [...novel.scene_type],
          beat: currentBeat(novel),
          adventure_scene: novel.adventure_scene_waypoint ?? null,
        },
        derivedDescription: derived,
        sceneTypes: resolvedSceneTypes(novel),
        adventureScenes: (novel.adventure_index?.locations ?? []).map((l: any) => l.name),
        lore: [...novel.lore.values()].map((e) => ({ key: e.key, enabled: e.enabled, triggers: e.triggers ?? [], sticky: e.sticky, sticky_remaining: e.sticky_remaining })),
        countdowns: [...novel.countdowns.values()].map((cd) => ({ name: cd.name, type: cd.type, clock_type: cd.clock_type, ticks: cd.ticks })),
        npcs: [...novel.npcs.entries()].map(([id, npc]) => ({ id, location: npc.location, disposition: npc.disposition, conditions: npc.conditions ?? [] })),
        presentIds: presentIdsForLedger(novel),
        now: new Date().toISOString(),
      });
      if (!build.ok) return err(build.code, build.message, build.correctiveAction);
      const plan = build.plan;
      novelSnapshot();
      // REQ-335/REQ-337 — record the beat transition before apply sets the new
      // beat, so the previous beat still reads as the transition source.
      if (plan.beat !== undefined) recordBeatTransition(novel, plan.beat, firstSentence(plan.panels.description));
      // apply writes the validated scene panels only.
      applySceneTransition(novel, plan); novel.scene_time_of_day = deriveClock(novel.clock).period;
      // REQ-126 — lore stickiness follows the accepted description.
      for (const update of plan.loreUpdates) {
        const entry = novel.lore.get(update.key);
        if (entry) entry.sticky_remaining = update.sticky_remaining;
      }
      // REQ-252a — fast-forward applies its countdown and NPC movement.
      if (plan.fastForward) {
        for (const write of plan.fastForward.countdownWrites) {
          const cd = novel.countdowns.get(write.name);
          if (cd) cd.ticks = write.ticks;
        }
        for (const name of plan.fastForward.countdownRemovals) novel.countdowns.delete(name);
        for (const write of plan.fastForward.npcWrites) {
          const npc = novel.npcs.get(write.npc_id);
          if (!npc) continue;
          if (write.location !== undefined) npc.location = write.location;
          if (write.disposition !== undefined) npc.disposition = write.disposition;
          if (write.condition !== undefined && !npc.conditions.includes(write.condition)) npc.conditions.push(write.condition);
        }
        audit("fast-forward", plan.fastForward.auditArgs, "[fast-forward]");
      }
      // REQ-075c/d — an NPC whose location matches the new scene has appeared
      // in it; the appearance is deduped by scene description.
      for (const [, npc] of novel.npcs) {
        if (npc.location && novel.scene_location && npc.location.toLowerCase() === novel.scene_location.toLowerCase()) {
          recordNpcAppearance(novel, npc);
        }
      }
      // REQ-326a / REQ-076b1 — place the party only when the call provides an
      // explicit location; a repeat set that omits location preserves the
      // stored scene location and party placement.
      if (location) {
        const sceneRoomName = location;
        const bareRoomName = (s: string) => s.toLowerCase().replace(/^the\s+/, "");
        const wanted = sceneRoomName.toLowerCase();
        // REQ-326a — case-insensitive substring match; when several rooms match,
        // the closest by name length wins (a stand-in for word edit distance).
        const candidates = [...novel.world.rooms.entries()].filter(([, r]) =>
          r.name.toLowerCase().includes(wanted)
          || wanted.includes(r.name.toLowerCase())
          || bareRoomName(sceneRoomName) === bareRoomName(r.name));
        const matchRoom = candidates.sort((a, b) =>
          Math.abs(a[1].name.length - sceneRoomName.length) - Math.abs(b[1].name.length - sceneRoomName.length))[0];
        if (matchRoom) {
          // REQ-307/REQ-074 — place the whole present party, not only the
          // active entity, so a scene-location set co-locates the party (the
          // parser `go` path moves the same set).
          for (const id of presentEntityIds(novel) ?? novel.entities.keys()) {
            const m = novel.entities.get(id) ?? novel.npcs.get(id);
            if (m && "current_room" in m) (m as any).current_room = matchRoom[1].name;
          }
          const entity = state.getActiveEntity();
          if (entity) entity.current_room = matchRoom[1].name;
        }
      }
      // REQ-233a1 — capture the closing scene's markers before the clear so the
      // reactivity cycle can enqueue their pending changes.
      const transitionMarkers = plan.isTransition ? [...(relationshipMarkers.get(novel.slug) ?? [])] : [];
      // REQ-076b3 — the pacing tick resets on every scene transition, including
      // a waypoint-only change.
      if (plan.isTransition) novel.scene_tick = 0;
      if (plan.isTransition) {
        relationshipMarkers.delete(novel.slug);
        relationshipLorePrompts.delete(novel.slug);
      }
      if (plan.isTransition && !skip_transition_hook) {
        // REQ-449 — a scene transition closes the current turn: the excessive-
        // agency mutation counter resets for the next turn.
        state.resetAiMutationTurn();
        audit("scene-transition", {
          ...(plan.descriptionChanged ? { from: novel.scene_history.slice(-1)[0]?.description } : {}),
          to: plan.panels.description,
          ...(plan.waypointChanged ? { adventure_scene: novel.adventure_scene_waypoint } : {}),
        });
        advanceSceneTransitionCountdowns(novel);
        runWorldReactivityCycle(novel, transitionMarkers);
        resolvePendingDiscoveries(novel);
        factionAutonomousAdvance(novel);
        resetPacing(novel);
        // REQ-611/612 — a new scene clears the social-cast spoken set and any
        // manual selection so speaker rotation restarts.
        novel.social_cast.spoken = [];
        novel.social_cast.selected = null;
        if (novel.auto_record) recordStoryMoment(novel, plan.panels.description, location ?? null);
      }
      // REQ-611/612 — a scene set that starts or changes the scene clears the
      // social-cast spoken set and manual selection so rotation restarts.
      if (!plan.hadScene || plan.isTransition) {
        novel.social_cast.spoken = [];
        novel.social_cast.selected = null;
      }
      // REQ-196h — the mutation, event, and audit entry are committed before
      // the reply is emitted; save happens after the audit, never before it.
      state.recordMutation(novel, "set_scene_state", "scene");
      // REQ-455 — the scene description is an observation that enters play.
      recordEvent("scene", plan.panels.description, "game_master");
      audit("set_scene_state", { description: plan.panels.description, location, time_of_day: novel.scene_time_of_day, atmosphere, beat });
      state.saveNovel(novel);
      emitEvent("scene_transition", { location: location ?? null });
      // REQ-076b5/b6/b7 — advisory lore/disposition contradiction check. It
      // never blocks the scene change; it surfaces the conflict for the GM.
      const contradiction = loreContradictionWarning(novel, location ?? novel.scene_location, plan.panels.description);
      let sceneOutput = renderSceneTransition(plan, { contradiction });
      sceneOutput = appendBoundaryWarning(sceneOutput, novel, [plan.panels.description]);
      return ok(sceneOutput);
    }
    case "directive": {
      requireGM();
      const novel = requireNovel();
      novelSnapshot();
      novel.narrative_directive = args.directive;
      // REQ-081 / P46 — reactivity keywords toggle the World in Motion cycle.
      const directiveText = String(args.directive ?? "").toLowerCase();
      if (directiveText.includes("the world reacts") || directiveText.includes("living world")) ctx.setWorldReactivityOverride(true);
      if (directiveText.includes("freeze the world") || directiveText.includes("stop the world reacting") || directiveText.includes("world is still")) ctx.setWorldReactivityOverride(false);
      state.saveNovel(novel);
      return ok(appendBoundaryWarning(`Narrative directive set.`, novel, [args.directive]));
    }
    case "presence": {
      requireGM();
      const novel = requireNovel();
      const ids = args.entity_ids;
      if (!Array.isArray(ids)) {
        novel.characters_present_ids = null;
        state.saveNovel(novel);
        audit("set_presence", { entity_ids: null });
        return ok("Party presence declared: all entities present.");
      }
      const unknown = ids.filter((id) => !novel.entities.has(id));
      if (unknown.length > 0) {
        return err("NOT_FOUND", `Unknown entity ID(s): ${unknown.join(", ")}. Valid entity IDs: ${[...novel.entities.keys()].join(", ") || "(none)"}.`);
      }
      novel.characters_present_ids = ids;
      if (args.location !== undefined) {
        novel.scene_location = args.location;
        for (const id of ids) {
          const entity = novel.entities.get(id);
          if (entity) entity.current_room = args.location;
        }
      }
      state.saveNovel(novel);
      audit("set_presence", { entity_ids: ids, location: args.location ?? null });
      return ok(`Party presence set: ${ids.join(", ") || "(none)"}${args.location ? ` at ${args.location}` : ""}.`);
    }
    case "autonomy": {
      requireGM();
      const novel = requireNovel();
      const auto = novel.autonomy;
      const { level, confirmation, safety, creativity } = args;
      if (safety && safety !== "safe" && safety !== auto.safety && !auto.confirmed_safety_tiers.includes(safety)) {
        const severity = safety === "hardcore"
          ? "warning: disengaging safety protocols permits permanent character death with no warnings"
          : "caution: raising safety to 'moderate' permits character death with warnings";
        const question = `Safety escalation advisory — ${severity}. Respond with 'confirm' to raise the safety tier, or 'decline' to leave the current tier (${auto.safety}).\nDecision: safety_escalation:${safety}`;
        return raiseWorkflow(novel, {
          decision: `safety_escalation:${safety}`,
          question,
          options: ["confirm", "decline", "cancel"],
        });
      }
      if (level) auto.level = level;
      if (confirmation) auto.confirmation = confirmation;
      if (creativity) auto.creativity = creativity;
      if (safety) { auto.safety = safety; if (!auto.confirmed_safety_tiers.includes(safety)) auto.confirmed_safety_tiers.push(safety); }
      state.saveNovel(novel);
      audit("set_autonomy", { level, confirmation, safety, creativity });
      const a = novel.autonomy;
      return ok(`Autonomy set — level: ${a.level}, confirmation: ${a.confirmation}, safety: ${a.safety}, creativity: ${a.creativity}`);
    }
    case "cast": {
      // REQ-611 — social-scene speaker strategy and mute/force controls.
      requireGM();
      const novel = requireNovel();
      novelSnapshot();
      const cast = novel.social_cast;
      if (args.strategy) cast.strategy = args.strategy;
      if (args.select !== undefined) { cast.selected = args.select; cast.strategy = "manual"; }
      if (args.mute && !cast.muted.includes(args.mute)) cast.muted.push(args.mute);
      if (args.unmute) cast.muted = cast.muted.filter((id: string) => id !== args.unmute);
      if (args.force) cast.selected = args.force;
      // REQ-611/612 — the GM speaker order the `list` strategy follows.
      if (args.order !== undefined) cast.order = args.order;
      state.recordMutation(novel, "set_scene_cast", "scene");
      state.saveNovel(novel);
      audit("set_scene_cast", { strategy: cast.strategy, muted: cast.muted, selected: cast.selected, order: cast.order });
      return ok(`Cast strategy: ${cast.strategy}${cast.muted.length ? `; muted: ${cast.muted.join(", ")}` : ""}.`);
    }
    case "next_speaker": {
      // REQ-612 — deterministic speaker selection for social scenes.
      requireGM();
      const novel = requireNovel();
      const cast = novel.social_cast;
      if (args.after_user) cast.spoken = [];
      if (args.select) { cast.selected = args.select; cast.strategy = "manual"; }
      const present = [...novel.npcs.values()].filter((n: any) => !cast.muted.includes(n.id));
      if (present.length === 0) return err("STATE_CONFLICT", "No eligible NPC is present for speaker selection.");
      // REQ-612 — force overrides mute, so resolve it from all NPCs.
      const forced = args.force ? [...novel.npcs.values()].find((n: any) => n.id === args.force) : undefined;
      if (args.force && !forced) return err("NOT_FOUND", `NPC '${args.force}' is not an eligible speaker.`);
      let pick: any;
      let reason: string;
      if (forced) { pick = forced; reason = "forced"; }
      else if (cast.strategy === "manual") { pick = present.find((n: any) => n.id === cast.selected) ?? present[0]; reason = "manual"; }
      else if (cast.strategy === "list") {
        // REQ-612 — `list` follows the GM order set by cast. An id that names
        // no present NPC is ignored; present NPCs outside the order keep the
        // map's insertion order after the declared prefix. Mute already
        // excluded and force was resolved above.
        const order = cast.order ?? [];
        const rank = (id: string): number => {
          const i = order.indexOf(id);
          return i < 0 ? Number.MAX_SAFE_INTEGER : i;
        };
        const ordered = present
          .map((n: any, i: number) => ({ n, i }))
          .sort((a: any, b: any) => rank(a.n.id) - rank(b.n.id) || a.i - b.i)
          .map((x: any) => x.n);
        pick = ordered.find((n: any) => !cast.spoken.includes(n.id)) ?? ordered[0];
        reason = "list";
      }
      else if (cast.strategy === "pooled") {
        const unspoken = present.filter((n: any) => !cast.spoken.includes(n.id));
        const pool = unspoken.length > 0 ? unspoken : present;
        pick = pool[sessionRoll(pool.length) - 1];
        reason = unspoken.length > 0 ? "pooled" : "pooled-wrap";
      } else {
        const mention = present.find((n: any) => new RegExp(`\\b${escapeRegExpLiteral(n.name)}\\b`, "i").test(novel.scene_description ?? ""));
        if (mention) { pick = mention; reason = "mentioned"; }
        else {
          const total = present.reduce((sum: number, n: any) => sum + npcTalkativeness(n), 0);
          pick = present[0];
          if (total > 0) {
            let roll = sessionRoll(total);
            for (const n of present) { roll -= npcTalkativeness(n); if (roll <= 0) { pick = n; break; } }
          }
          reason = "talkativeness";
        }
      }
      if (!cast.spoken.includes(pick.id)) cast.spoken.push(pick.id);
      state.saveNovel(novel);
      return raw(JSON.stringify({ npc_id: pick.id, name: pick.name, reason }, null, 2));
    }
    case "choices": {
      requireGM();
      const novel = requireNovel();
      if (novel.pending_workflow) return err("STATE_CONFLICT", "A workflow decision is pending. Resolve it with respond before starting a new one.");
      const opts = args.choices.map((c: any) => `  **${c.id}** — ${c.label}${c.description ? `: ${c.description}` : ""}`).join("\n");
      const question = `Decision: present_choices\nQuestion: ${args.prompt}\n\nOptions:\n${opts}${args.allow_freeform ? "\n\nYou may also respond with a freeform answer." : ""}`;
      return raiseWorkflow(novel, {
        decision: "present_choices",
        question,
        options: args.allow_freeform
          ? undefined
          : [...args.choices.map((c: any) => String(c.id)), "cancel"],
        payload: { prompt: args.prompt, choices: args.choices, allow_freeform: args.allow_freeform, context: args.context },
      });
    }
    case "oracle": {
      requireNotObserver();
      const novel = requireNovel();
      const thresholds: Record<string, number> = { almost_certain: 11, likely: 26, "50_50": 51, unlikely: 76, small_chance: 91 };
      const band = args.likelihood ?? "50_50";
      const target = thresholds[band] ?? 51;
      const roll = args.seed ? createRng(args.seed).roll(100) : sessionRoll(100);
      const yes = roll >= target;
      const isDoubles = roll % 11 === 0;
      const marker = isDoubles ? (yes ? "[EXCEPTIONAL_YES]" : "[EXCEPTIONAL_NO]") : (yes ? "[YES]" : "[NO]");
      audit("ask_oracle", { question: args.question, likelihood: band, seed: args.seed });
      novel.uncommitted_rolls.push({ roll: `${roll}/100 → ${marker}`, suggested_tool: "manage_story (action: record)", at: new Date().toISOString() });
      if (novel.uncommitted_rolls.length > 3) novel.uncommitted_rolls.shift();
      state.saveNovel(novel);
      let flavor = "";
      if (!isDoubles && Math.abs(target - roll) <= 5) flavor = " (barely)";
      else if (!isDoubles && Math.abs(target - roll) >= 30) flavor = " (decisively)";
      return ok(`Question: "${args.question}"\nLikelihood: ${band} (roll ≥ ${target})\nRoll: ${roll}/100 → ${marker}${flavor}${seedWarningSuffix(args.seed)}`);
    }
    default:
      return err("INVALID_INPUT", `Unknown scene action '${args.action}'. Valid actions: set, directive, presence, autonomy, choices, oracle.`);
  }
});
}

export function registerManageNpcTool(register: RegisterTool, ctx: ToolContext): void {
  const {
    capGuard, setNpcDescription, appendBoundaryWarning, codexEntryId, npcIdentitySummary, putCodexEntry, recordCampaignMemory, recordNpcInteraction, sanitizeNpcForBadge, wantsDetail, state, audit, ok, err, raw, rulesets,
  } = ctx;

register("manage_npc", {
  title: "NPC Management",
  description: "Manage non-player characters in the active Novel. create requires a name; ruleset_reference links a stat block without copying it; mind is GM-only and never returned to the Player badge; remove deletes the NPC permanently. get returns the record plus a GM-only compiled identity summary when the NPC has accepted facets. create, update, and remove require the GM or Editor badge, persist to the Novel, are audited, and are undoable via manage_history (action: undo); list and get are read-only. With no Novel active, create writes a Codex entry of kind npc and `npcs://` lists Novel NPCs only. An explicit `context` wins over the active Novel. import_cof reads a COF container's rights, consent, and age as inert metadata and refuses a container whose declared rights contradict its content class. Use when: introducing, revising, removing, listing, or reading NPCs. Do NOT use when: managing player characters — use manage_character (action: create/import/sheet).",
  inputSchema: {
    action: z.enum(["create", "update", "remove", "list", "get", "import_card", "export_card", "import_cof"]).describe("create, update, remove, list, get, import_card, export_card, or import_cof."),
    context: z.enum(["novel", "codex", "roster", "reference"]).optional().describe("Which store to act on. An open Novel answers a create; with no Novel, create writes a Codex entry of kind npc."),
    detail: z.boolean().optional().describe("Return full NPC records instead of summary entries (list)."),
    name: z.string().optional().describe("NPC name (create)."),
    npc_id: z.string().optional().describe("NPC identifier (update/remove/get/export_card)."),
    description: z.string().optional().describe("Optional description."),
    disposition: z.string().optional().describe("Optional disposition."),
    location: z.string().optional().describe("Optional location."),
    goals: z.string().optional().describe("Optional goals."),
    persona: z.string().optional().describe("Optional values, traits, and mannerisms (create/update)."),
    talkativeness: z.number().min(0).max(100).optional().describe("Optional 0-100 social-scene speaking weight; default 50 (create/update)."),
    scope: z.enum(["game_master", "shared"]).optional().describe("Optional badge scope (create/update); the Player badge sees shared-scope NPC personality and voice directives. Default game_master."),
    role: z.string().optional().describe("Optional display role named in the voice directive (create/update); default NPC."),
    ruleset_reference: z.string().optional().describe("Optional ruleset stat-block reference (create)."),
    card: z.union([z.string(), z.record(z.string(), z.any())]).optional().describe("Character Card V3 JSON object or string (import_card)."),
    source: z.string().optional().describe("Import provenance URL or description (import_card)."),
    license: z.string().optional().describe("Import license attestation (import_card)."),
    confirm_lore: z.boolean().optional().describe("Import the card's character_book as lore entries (import_card)."),
    cof_path: z.string().optional().describe("Local path to a .cof container (import_cof)."),
    mind: z.object({
      private_journal: z.array(z.string()).optional().describe("Private journal entries (GM only)."),
      directive: z.string().optional().describe("Narrator-facing directive describing how to play this NPC (GM only)."),
      auto_play: z.boolean().optional().describe("When true, the narrator plays this NPC from the directive on initiative."),
      identity_core: z.array(z.string()).optional().describe("Stable values, bonds, and taboos (GM only)."),
      shared_notes: z.array(z.string()).optional().describe("Always-known facts (GM only)."),
    }).optional().describe("Optional GM-only NPC mind (create/update)."),
  },
}, async (args: any) => {
  switch (args.action) {
    case "create": {
      requireGM();

      // REQ-088e / REQ-661 — with no Novel the NPC is authored into the Codex
      // as an entry of kind `npc`; the Novel is untouched and `npcs://` stays empty.
      const requestedContext = typeof args.context === "string" ? args.context : null;
      if (requestedContext === "novel" && !state.activeNovel) {
        return err("STATE_CONFLICT", "No active Novel to create into.", "resume or create a Novel, pass context: 'codex' to author into the Codex, or omit context to default to the Codex");
      }
      if (requestedContext === "roster") {
        return err("INVALID_INPUT", "NPCs have no roster.", "pass context: 'novel' with a Novel active, or context: 'codex'");
      }
      const forceCodex = requestedContext === "codex";
      if (!state.activeNovel || forceCodex) {
        const { name, description, disposition, location, goals, ruleset_reference } = args;
        if (!name) return err("INVALID_INPUT", "name is required (create).");
        const npc: any = { name, disposition, location, conditions: [], condition_rounds: {} };
        if (description !== undefined) setNpcDescription(npc, description);
        if (args.persona !== undefined) npc.persona = args.persona;
        if (args.talkativeness !== undefined) npc.talkativeness = args.talkativeness;
        if (args.scope !== undefined) npc.scope = args.scope;
        if (args.role !== undefined) npc.role = args.role;
        if (goals) npc.personality = { goals };
        if (args.mind) npc.mind = args.mind;
        if (ruleset_reference) {
          const installed = rulesets.installedSlugs();
          if (installed.length !== 1) {
            return err(
              "INVALID_INPUT",
              `ruleset_reference needs exactly one installed ruleset with no active Novel; installed: ${installed.join(", ") || "(none)"}.`,
              "install or name a single ruleset, or omit ruleset_reference",
            );
          }
          const model = rulesets.hydrate(installed[0]).model as any;
          const pools = { ...(model.monsters ?? {}), ...(model.npcs ?? {}), ...(model.concepts ?? {}) };
          const hit = Object.values(pools).find((e: any) => (e.name ?? "").toLowerCase() === String(ruleset_reference).toLowerCase())
            ?? Object.values(pools).find((e: any) => e.id === String(ruleset_reference).toLowerCase());
          if (!hit) {
            const valid = Object.keys(pools);
            return err("NOT_FOUND", `Ruleset reference '${ruleset_reference}' not found. Valid references: ${valid.slice(0, 25).join(", ") || "(none)"}.`);
          }
          const { name: _n, ...stats } = hit as any;
          npc.stats = { ...stats };
          npc.ruleset_reference = ruleset_reference;
        }
        const now = new Date().toISOString();
        const id = putCodexEntry({
          id: codexEntryId("npc", String(name)),
          kind: "npc",
          name,
          content: npc,
          description,
          tags: [],
          imported_at: now,
          codex_modified_at: now,
          ruleset: null,
        });
        return withContext(
          ok(`NPC '${name}' created in the Codex as ${id} (no active Novel — read it with manage_codex (action: get); npcs:// lists Novel NPCs only).`),
          { kind: "codex", id, source: "authoring" },
        );
      }

      const novel = requireNovel();
      novelSnapshot();
      const { name, description, disposition, location, goals, ruleset_reference } = args;
      const id = `npc_${Date.now().toString(36)}`;
      const npc: any = { id, name, disposition, location, conditions: [], condition_rounds: {} };
      if (description !== undefined) setNpcDescription(npc, description);
      if (args.persona !== undefined) npc.persona = args.persona; // REQ-077a
      if (args.talkativeness !== undefined) npc.talkativeness = args.talkativeness;
      if (args.scope !== undefined) npc.scope = args.scope;
      if (args.role !== undefined) npc.role = args.role;
      // REQ-119 — NPC stat block reference.
      if (ruleset_reference) {
        const slug = novel.ruleset ?? null;
        if (slug && rulesets.isInstalled(slug)) {
          const model = rulesets.hydrate(slug).model as any;
          const pools = { ...(model.monsters ?? {}), ...(model.npcs ?? {}), ...(model.concepts ?? {}) };
          const hit = Object.values(pools).find((e: any) => (e.name ?? "").toLowerCase() === String(ruleset_reference).toLowerCase())
            ?? Object.values(pools).find((e: any) => e.id === String(ruleset_reference).toLowerCase());
          if (hit) {
            const { name: _n, ...stats } = hit as any;
            npc.stats = { ...stats };
            npc.ruleset_reference = ruleset_reference;
          } else {
            const valid = Object.keys(pools);
            return err("NOT_FOUND", `Ruleset reference '${ruleset_reference}' not found. Valid references: ${valid.slice(0, 25).join(", ") || "(none)"}.`);
          }
        } else {
          return err("NOT_FOUND", "No ruleset bound to the active Novel — ruleset_reference requires a bound ruleset.");
        }
      }
      if (goals) npc.personality = { goals };
      // REQ-075f — NPC mind (GM-only journal/directive/auto_play).
      if (args.mind) npc.mind = args.mind;
      // REQ-129b1 — NPC cardinality.
      const npcRefusal = capGuard("npcs", novel.npcs.size);
      if (npcRefusal) return npcRefusal;
      novel.npcs.set(id, npc);
      // REQ-327 — NPC-world coupling.
      const roomMatch = [...novel.world.rooms.values()].find((r) => location && r.name.toLowerCase() === location.toLowerCase());
      if (roomMatch) npc.room_id = roomMatch.name.toLowerCase();
      // REQ-310 — campaign memory.
      recordCampaignMemory(novel, "npcs", `NPC ${name} created (${id})`);
      state.recordMutation(novel, "create_npc", "npc");
      state.saveNovel(novel);
      audit("create_npc", { name, id, ruleset_reference });
      return ok(appendBoundaryWarning(`NPC '${name}' created (${id}).`, novel, [description, args.persona, goals]));
    }
    case "update": {
      requireGM();
      const novel = requireNovel();
      novelSnapshot();
      const { npc_id, name, description, disposition, location, goals } = args;
      const npc = novel.npcs.get(npc_id);
      if (!npc) return err("NOT_FOUND", `NPC '${npc_id}' not found.`);
      if (name !== undefined) npc.name = name;
      if (description !== undefined) setNpcDescription(npc, description);
      if (disposition !== undefined && disposition !== npc.disposition) {
        // REQ-311d — an explicit disposition change is an interaction outcome:
        // record it, and couple significant flips into campaign memory.
        const actor = state.getActiveEntity();
        recordNpcInteraction(novel, npc.id, actor?.name ?? "the party", `disposition set to ${disposition}`, disposition === "hostile" ? "hostile" : undefined);
        if (disposition === "hostile") recordCampaignMemory(novel, "npcs", `${npc.name} turned hostile`);
      }
      if (disposition !== undefined) npc.disposition = disposition;
      if (location !== undefined) {
        npc.location = location;
        // REQ-327a — re-register on update: clear the old room link and bind
        // the new one when the location matches a world-model room.
        delete npc.room_id;
        const roomMatch = [...novel.world.rooms.values()].find((r) => r.name.toLowerCase() === location.toLowerCase());
        if (roomMatch) npc.room_id = roomMatch.name.toLowerCase();
      }
      if (goals !== undefined) npc.personality = { ...(npc.personality ?? {}), goals };
      if (args.persona !== undefined) npc.persona = args.persona; // REQ-077a
      if (args.talkativeness !== undefined) npc.talkativeness = args.talkativeness;
      if (args.scope !== undefined) npc.scope = args.scope;
      if (args.role !== undefined) npc.role = args.role;
      if (args.mind !== undefined) npc.mind = { ...(npc.mind ?? {}), ...args.mind };
      state.saveNovel(novel);
      audit("update_npc", { npc_id });
      return ok(appendBoundaryWarning(`NPC '${npc_id}' updated.`, novel, [description, args.persona, goals]));
    }
    case "remove": {
      requireGM();
      const novel = requireNovel();
      novelSnapshot();
      if (!novel.npcs.has(args.npc_id)) return err("NOT_FOUND", `NPC '${args.npc_id}' not found.`);
      novel.npcs.delete(args.npc_id);
      state.saveNovel(novel);
      audit("remove_npc", { npc_id: args.npc_id });
      return ok(`NPC '${args.npc_id}' removed.`);
    }
    case "list": {
      const novel = requireNovel();
      const badge = getBadge();
      const isGM = badge === "game_master" || badge === "none";
      const npcs = [...novel.npcs.values()];
      if (!isGM) {
        const rows = npcs.map((n: any) => ({ id: n.id, name: n.name, disposition: n.disposition ?? "neutral", location: n.location ?? null }));
        return raw(JSON.stringify(rows, null, 2));
      }
      if (wantsDetail(args.detail)) return raw(JSON.stringify(npcs, null, 2));
      return raw(JSON.stringify(summaryEntries("npc", npcs), null, 2));
    }
    case "get": {
      const novel = requireNovel();
      const npc = novel.npcs.get(args.npc_id);
      if (!npc) return err("NOT_FOUND", `NPC '${args.npc_id}' not found.`);
      const isGM = getBadge() === "game_master" || getBadge() === "none";
      const record = sanitizeNpcForBadge(npc, isGM);
      // REQ-649 — the compiled identity summary is a Game Master read only.
      const identity = isGM ? npcIdentitySummary(novel, npc.id) : null;
      return raw(JSON.stringify(identity ? { ...record, identity } : record, null, 2));
    }
    // REQ-075h — Character Card V3 import.
    case "import_cof": {
      // REQ-075j — one-way COF import: personality to NPC fields, structured
      // memories to subjective records, media/psyche/files reported not imported.
      requireGM();
      const novel = requireNovel();
      const cofPath = args.cof_path;
      if (typeof cofPath !== "string" || cofPath.length === 0) {
        return err("INVALID_INPUT", "import_cof requires cof_path.");
      }
      let bytes: Buffer;
      try { bytes = fs.readFileSync(cofPath); }
      catch { return err("NOT_FOUND", `Cannot read COF container '${cofPath}'.`); }
      let parsed: ReturnType<typeof parseCof>;
      try { parsed = parseCof(bytes); }
      catch (e) { return err("INVALID_INPUT", `COF import failed: ${e instanceof Error ? e.message : String(e)}`); }
      novelSnapshot();
      const id = `npc_${Date.now().toString(36)}`;
      const npc: any = {
        id,
        name: parsed.name,
        description: parsed.description || undefined,
        persona: parsed.persona || undefined,
        conditions: [],
        condition_rounds: {},
        imported: true,
        provenance: {
          source: args.source ?? `cof:${cofPath}`,
          license: args.license ?? null,
          imported_at: new Date().toISOString(),
        },
      };
      npc.import_metadata = parsed.metadata; novel.npcs.set(id, npc);
      const at = new Date().toISOString();
      for (const memory of parsed.memories) {
        novel.subjective_memory.push({
          id: nextSubjectiveId(novel.subjective_memory),
          entity_id: id,
          event_ordinal: null,
          gist: memory.gist,
          claim: {
            subject: parsed.name,
            predicate: "remembers",
            object: memory.gist.slice(0, 80),
            polarity: "positive",
          },
          felt_then: memory.felt_then,
          salience: memory.salience,
          origin: memory.origin,
          disclosure: memory.disclosure,
          at,
        });
      }
      state.saveNovel(novel);
      audit("import_cof", { npc_id: id, memories: parsed.memories.length, unsupported: parsed.unsupported, content_class: parsed.metadata.content_class });
      const note = parsed.unsupported.length > 0 ? ` Unsupported: ${parsed.unsupported.join(", ")}.` : "";
      return ok(`Imported COF '${parsed.name}' as NPC ${id} with ${parsed.memories.length} memories.${note}`);
    }
    case "import_card": {
      requireGM();
      const novel = requireNovel();
      const rawCard = args.card;
      if (rawCard === undefined) return err("INVALID_INPUT", "import_card requires card (Character Card V3 JSON object or string).");
      const text = typeof rawCard === "string" ? rawCard : JSON.stringify(rawCard);
      if (Buffer.byteLength(text, "utf8") > 262144) return err("INVALID_INPUT", "Card exceeds the 256 KB import cap.");
      let card: any;
      try { card = typeof rawCard === "string" ? JSON.parse(rawCard) : rawCard; }
      catch { return err("INVALID_INPUT", "card is not valid JSON."); }
      const data = card?.data ?? card;
      if (!data || typeof data.name !== "string" || !data.name.trim()) return err("INVALID_INPUT", "card.data.name is required.");
      novelSnapshot();
      const id = `npc_${Date.now().toString(36)}`;
      const npc: any = {
        id, name: data.name.trim(),
        description: typeof data.description === "string" ? data.description : undefined,
        conditions: [], condition_rounds: {},
        imported: true,
        provenance: {
          source: args.source ?? (Array.isArray(data.source) ? data.source.join(", ") : data.source) ?? null,
          license: args.license ?? null,
          imported_at: new Date().toISOString(),
        },
      };
      if (typeof data.personality === "string" && data.personality.trim()) npc.persona = data.personality;
      if (typeof data.mes_example === "string" && data.mes_example.trim()) {
        const examples: any[] = [];
        for (const line of data.mes_example.split(/\r?\n/).map((l: string) => l.trim()).filter(Boolean)) {
          const m = line.match(/^\{\{char\}\}\s*:\s*(.+)$/i) ?? line.match(/^([^:]{1,40}):\s*(.+)$/);
          const dialogue = m ? (m[2] ?? m[1]) : line;
          examples.push({ context: "imported", dialogue: String(dialogue).replace(/\{\{char\}\}/gi, data.name).replace(/\{\{user\}\}/gi, "the player"), tag: "imported" });
          if (examples.length >= 5) break;
        }
        if (examples.length > 0) npc.voice_examples = examples;
      }
      const greetings = [data.first_mes, ...(Array.isArray(data.alternate_greetings) ? data.alternate_greetings : []), ...(Array.isArray(data.group_only_greetings) ? data.group_only_greetings : [])]
        .filter((g: any) => typeof g === "string" && g.trim());
      if (greetings.length > 0) npc.mind = { shared_notes: greetings.map((g: string) => `[greeting] ${g}`) };
      const unsupported: string[] = [];
      for (const field of ["system_prompt", "post_history_instructions", "assets", "extensions"]) {
        if (data[field] !== undefined) unsupported.push(field);
      }
      if (data.character_book !== undefined) {
        if (!args.confirm_lore) unsupported.push("character_book");
        else {
          const entries = Array.isArray(data.character_book.entries) ? data.character_book.entries : [];
          for (let i = 0; i < entries.length; i++) {
            const e = entries[i];
            if (!e || typeof e.content !== "string" || !e.content.trim()) continue;
            const keys = Array.isArray(e.keys) ? e.keys.filter((k: any) => typeof k === "string" && k.trim()) : [];
            const key = `imported:${data.name}:${i + 1}`;
            if (novel.lore.has(key)) continue;
            novel.lore.set(key, {
              key, content: e.content, triggers: keys, badge_scope: "game_master",
              visibility: "gm_only", known_by: [],
              priority: 0, sticky: 0, sticky_remaining: 0, enabled: true, group: `imported:${data.name}`,
            });
          }
        }
      }
      const npcRefusal = capGuard("npcs", novel.npcs.size);
      if (npcRefusal) return npcRefusal;
      novel.npcs.set(id, npc);
      recordCampaignMemory(novel, "npcs", `NPC ${npc.name} imported (${id})`);
      state.recordMutation(novel, "create_npc", "npc");
      state.saveNovel(novel);
      audit("import_npc_card", { name: npc.name, id, source: npc.provenance.source, license: npc.provenance.license });
      const note = unsupported.length > 0 ? ` Unsupported fields: ${unsupported.join(", ")}.` : "";
      return ok(`NPC '${npc.name}' imported (${id}) with provenance.${note}`);
    }
    // REQ-075i — Character Card V3 export.
    case "export_card": {
      const novel = requireNovel();
      const npc = novel.npcs.get(args.npc_id);
      if (!npc) return err("NOT_FOUND", `NPC '${args.npc_id}' not found.`);
      const isGM = getBadge() === "game_master" || getBadge() === "none";
      if (!isGM) return err("FORBIDDEN", "export_card is Game Master only.");
      const examples = Array.isArray((npc as any).voice_examples) ? (npc as any).voice_examples : [];
      const card = {
        spec: "chara_card_v3",
        spec_version: "3.0",
        data: {
          name: npc.name,
          description: npc.description ?? "",
          personality: (npc as any).persona ?? "",
          scenario: novel.scene_description ?? "",
          first_mes: "",
          mes_example: examples.map((e: any) => `{{char}}: ${e.dialogue ?? e}`).join("\n"),
          creator_notes: (npc as any).provenance?.source ?? "",
          system_prompt: "",
          post_history_instructions: "",
          alternate_greetings: [],
          group_only_greetings: [],
          creator: "Holonovel",
          character_version: "1",
          tags: [],
          extensions: {},
        },
      };
      return raw(JSON.stringify(card, null, 2));
    }
    default:
      return err("INVALID_INPUT", `Unknown npc action '${args.action}'. Valid actions: create, update, remove, list, get, import_card, export_card.`);
  }
});
}

export function registerManageStagingTool(register: RegisterTool, ctx: ToolContext): void {
  const {
    toolRegistry, err, pickParams,
  } = ctx;

register("manage_staging", {
  title: "Scene Staging Management",
  description: "Manage scene presence, autonomy, and social-cast staging. presence replaces the present set; cast sets the multi-NPC speaker strategy, the mute/unmute pool, and the GM speaker order that next_speaker follows under list; next_speaker runs manual, forced, or pooled selection, where force overrides select; autonomy changes apply to the current scene only. Presence, autonomy, and cast state persist to the Novel and are audited. Use when: setting who is present, adjusting scene autonomy, choosing a speaker strategy, or selecting the next speaker. Do NOT use when: setting the scene, issuing a directive, offering choices, or consulting the oracle — use manage_scene. Revert the most recent mutation with manage_history (action: undo).",
  inputSchema: {
    ...pickParams(MANAGE_SCENE_SCHEMA, ["action", "entity_ids", "location", "strategy", "select", "mute", "unmute", "force", "order", "after_user", "level", "confirmation", "safety", "creativity"]),
    action: z.enum(MANAGE_SCENE_SCHEMA_ACTIONS).describe("presence, autonomy, cast, or next_speaker."),
  },
}, async (args: any, extra: any) => {
  const target = toolRegistry.get("manage_scene");
  if (!target?.rawHandler) return err("STATE_CONFLICT", "manage_scene handler unavailable.");
  return target.rawHandler(args, extra);
});
}
