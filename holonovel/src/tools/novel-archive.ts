// Novel, archive, artifact, and adventure tool registrations — extracted
// verbatim from `src/index.ts` (entry-point split stage 9 / L2). Host helpers
// arrive through the shared `ToolContext`; each registration is called from its
// original index.ts site in original order.

import * as crypto from "crypto";
import * as fs from "fs";
import * as path from "path";
import { z } from "zod";
import { DEFAULT_WISDOM } from "../core/wisdom.js";
import { adventureWorldSection, extractAdventureStructure, isSpatialPremise } from "../core/adventure.js";
import { parseAdventureProvenance, provenanceSummary, verifyAdventureProvenance } from "../core/adventure-provenance.js";
import { codexPackHash, registryCounts, type ArtifactKind } from "../core/artifact-registry.js";
import { withContext } from "../core/context.js";
import { isSafeSlug, resolveInboxDir, resolveWithin } from "../core/data-dir.js";
import { withNoResultsReason } from "../core/empty-result.js";
import { formatEndingFindings, validateEndingNotes } from "../core/endings.js";
import { formatNovelValidationFindings, validateNovelContent } from "../core/novel-validation.js";
import { sliceThrough } from "../core/event-log.js";
import { createRng } from "../core/rng.js";
import { getBadge, novelSnapshot, requireGM, requireNotObserver, requireNovel } from "../core/server.js";
import { deriveSlug, fitSlug, isReservedSlugStem, SLUG_PATH_CEILING } from "../core/slug.js";
import { applyNovelState, deriveGmContextFields, exportNovelJSON, importNovelJSON, NOVEL_FORMAT_VERSION } from "../core/state.js";
import { validateCheckpointEntry } from "../core/checkpoint-encoding.js";
import { STATE_HASH_PROJECTION_VERSION, stateHash } from "../core/state-hash.js";
import { convertSource, linkAnnotations, type WorldModel } from "../world/model.js";
import { formatWorldGraphFindings, validateRoomGraph, worldGraphStartKey } from "../core/world-validation.js";
import type { RegisterTool, ToolContext } from "./context.js";

function novelWorldGraphFindings(novel: any, rooms: any): string[] {
  const active = novel?.active_entity_id
    ? novel.entities instanceof Map
      ? novel.entities.get(novel.active_entity_id)
      : novel.entities?.[novel.active_entity_id]
    : null;
  const activeRoom = active && typeof active === "object" ? active.current_room ?? null : null;
  const findings = validateRoomGraph(rooms, { startKey: worldGraphStartKey(novel?.scene_location, activeRoom, rooms) });
  return formatWorldGraphFindings(findings).split("\n").filter(Boolean);
}

// Novel lifecycle (REQ-041, REQ-088, REQ-094, REQ-096, REQ-232, REQ-259, REQ-294, REQ-332, REQ-334, REQ-352, REQ-402, REQ-403) —
const GENRE_CATALOG = ["noir", "high_fantasy", "sword_and_sorcery", "sci_fi_horror", "cosmic_horror", "gothic_horror", "historical", "western", "modern", "cyberpunk"];

const MANAGE_NOVEL_SCHEMA = {
    action: z.enum(["create", "resume", "switch", "end", "export", "import", "rename", "description", "list", "archive", "unarchive", "info", "genre", "complete_session_zero", "clone", "branch", "save_context", "get_context", "checkpoint_set", "checkpoint_list", "checkpoint_restore", "checkpoint_remove", "provenance"]).describe("create, resume, switch, end, export, import, rename, description, list, archive, unarchive, info, genre, complete_session_zero, clone, branch, save_context, get_context, checkpoint_set, checkpoint_list, checkpoint_restore, checkpoint_remove, or provenance."),
    name: z.string().optional().describe("Novel name (create)."),
    slug: z.string().optional().describe("Novel slug (resume/switch/archive/unarchive/info)."),
    source_slug: z.string().optional().describe("Novel to copy or branch from (clone/branch)."),
    new_name: z.string().optional().describe("Name for the copy or branch (clone/branch)."),
    from_event: z.number().optional().describe("Event-log ordinal to branch from (branch; default latest)."),
    new_slug: z.string().optional().describe("New slug (rename)."),
    ruleset: z.string().optional().describe("Ruleset slug (create)."),
    genre: z.string().optional().describe("Genre tag (create/genre)."),
    description: z.string().optional().describe("Description (create/description)."),
    codex_adventure: z.string().optional().describe("Codex adventure to seed from (create)."),
    format: z.string().optional().describe("Output format (export)."),
    scope: z.string().optional().describe("Export scope (export)."),
    share: z.boolean().optional().describe("Emit a portable full-scope bundle with embedded adventure content (export; JSON only)."),
    data: z.string().optional().describe("Exported Novel JSON (import)."),
    mode: z.enum(["dry-run", "merge", "replace"]).optional().describe("dry-run, merge, or replace (import)."),
    strict: z.boolean().optional().describe("Fail on any cross-reference mismatch (import)."),
    filter: z.enum(["active", "archived", "all"]).optional().describe("active, archived, or all (list)."),
    detail: z.boolean().optional().describe("Return full metadata (list)."),
    current_scene: z.string().optional().describe("Current-scene summary (save_context)."),
    immediate_situation: z.string().optional().describe("Immediate situation (save_context)."),
    pending_player_action: z.string().optional().describe("Pending player action (save_context)."),
    short_term_plans: z.string().optional().describe("Short-term plans (save_context)."),
    long_term_plans: z.string().optional().describe("Long-term plans (save_context)."),
    player_goals: z.string().optional().describe("Player goals (save_context)."),
    include_checkpoints: z.boolean().optional().describe("Include checkpoints in export (default false; export)."),
    trim_audit_sessions: z.number().optional().describe("Keep only the most recent N sessions' audit entries in the clone (clone; default full copy)."),
    label: z.string().optional().describe("Checkpoint label (checkpoint_set/list/restore/remove)."),
    creator: z.string().optional().describe("Creator attributed on the Novel's provenance record (provenance)."),
    attribution: z.string().optional().describe("Source attributed on the Novel's provenance record (provenance)."),
    license: z.string().optional().describe("License declared on the Novel's provenance record (provenance)."),
  };

// REQ-413 / REQ-581 — split the manage_novel surface. The original name remains
// callable for one minor version; this tool exposes the named subset.
const MANAGE_NOVEL_SCHEMA_ACTIONS = ["export", "import", "archive", "unarchive", "clone", "branch", "checkpoint_set", "checkpoint_list", "checkpoint_restore", "checkpoint_remove"] as const;

export function registerManageAdventureTool(register: RegisterTool, ctx: ToolContext): void {
  const {
    adventureAugmentation, adventureFiles, adventureIndexSnapshot, adventureStructureFor, assessGenerationGuard, findAdventureFile, prepopulateAdventure, removeRoomsByName, skippedAdventureSlugs, slugifyPremise, audit, ok, err, raw, contextFor, state, rulesets, materializeAnnotations, warn,
  } = ctx;

register("manage_adventure", {
  title: "Adventure Management",
  description: "Generate, load, or list adventure content. generate writes a scaffold to target — novel, codex, or both (default novel when one is active, else codex) — using premise; a !force prefix overrides the generation guard. generate_encounter writes one encounter to the Novel using context. Both persist, appear in the audit log, and the most recent write is undoable via manage_history (action: undo). load activates an indexed module in the Novel, or stores its scaffold in the Codex with target: codex (no Novel required); list is read-only and accepts an optional genre filter. `target` is this tool's explicit destination selector; `context` is free-text scene context for generate_encounter only. Use when: the GM wants a new adventure scaffold, a single encounter, or to load a prepared module. Do NOT use when: recording a story beat — use manage_story (action: record).",
  inputSchema: {
    action: z.enum(["generate", "generate_encounter", "load", "list"]).describe("generate, generate_encounter, load, or list."),
    premise: z.string().optional().describe("Adventure premise (generate)."),
    target: z.enum(["novel", "codex", "both"]).optional().describe("novel, codex, or both (generate); novel or codex (load)."),
    context: z.string().optional().describe("Scene context (generate_encounter)."),
    slug: z.string().optional().describe("Adventure module slug (load)."),
    filter: z.string().optional().describe("Optional genre filter (list)."),
  },
}, async (args: any) => {
  switch (args.action) {
    case "generate": {
      requireGM();
      const novel = state.activeNovel;
      const slug = slugifyPremise(args.premise);
      const tgt = args.target ?? (novel ? "novel" : "codex");
      const guardConcern = assessGenerationGuard(args.premise);
      if (guardConcern) {
        const forced = args.premise.trim().startsWith("!force");
        if (!forced) return warn(`Generation guard: ${guardConcern} Please clarify or modify the premise (prefix with !force to override).`);
        audit("generation-guard-overridden", { premise: args.premise.slice(0, 80), concern: guardConcern });
      }
      const advice = state.wisdomManifest?.adventure_advice ?? DEFAULT_WISDOM.adventure_advice;
      const templates = advice.templates ?? [];
      const starters = advice.scenario_starters ?? [];
      const tableExpansions = advice.table_expansions ?? [];
      const rng = createRng(`adventure:${slug}:${args.premise}`);
      const settingPool = ["a windswept ruin", "a crowded market square", "a flooded crypt", "a crumbling keep", "a mist-shrouded harbor", "a forgotten library", "a frost-bitten watchtower", "a labyrinth of salt caves"];
      const horrorPool = ["something moved in the dark", "the air smells of copper", "a distant bell tolls once", "footprints stop halfway across the floor", "a child's toy lies abandoned", "the walls are too warm"];
      const puzzlePool = ["a locked door with no keyhole", "an inscription in a dead script", "three levers and one warning", "a scale that demands a matching weight", "a mural whose figures are missing", "a door that opens only when it rains"];
      const npcPool = ["the reticent caretaker", "a guild mouthpiece with divided loyalties", "an exile who knows the truth", "a fence with a price on integrity", "the last custodian of the old faith", "a rival who wants the prize first"];
      const locCount = Math.min(6, 2 + (rng.roll(5) - 1));
      const locations: { heading: string; flavor: string }[] = [];
      for (let i = 0; i < locCount; i++) {
        const setting = settingPool[rng.roll(settingPool.length) - 1];
        const horror = horrorPool[rng.roll(horrorPool.length) - 1];
        const puzzle = puzzlePool[rng.roll(puzzlePool.length) - 1];
        locations.push({ heading: `Location ${i + 1}: ${setting}`, flavor: `${horror}. ${puzzle}.` });
      }
      const npcSuggestions = [...npcPool].sort(() => rng.roll(2) - 1).slice(0, 3);
      const encounterSeed = tableExpansions.length > 0 ? (tableExpansions[rng.roll(tableExpansions.length) - 1] as any).content : "the rival faction arrives as the characters reach the final location";
      const starter = starters.length > 0 ? (starters[rng.roll(starters.length) - 1] as any).content : "";
      const template = templates.length > 0 ? (templates[rng.roll(templates.length) - 1] as any).source_url : "synthesis://adventure_advice";
      // REQ-132c/d — spatial premises get a generated `## World` section: one
      // room per location, a starting room, and exits between them. A room
      // name already in the world gets a suffix rather than overwriting it.
      const existingRooms = new Set<string>(novel
        ? [...novel.world.rooms.values()].flatMap((r) => {
            const lower = r.name.toLowerCase();
            return [lower, lower.replace(/^the\s+/, "")];
          })
        : []);
      const worldLocations = isSpatialPremise(args.premise)
        ? locations.map((l) => {
          const name = l.heading.replace(/^Location\s+\d+\s*:\s*/i, "").trim() || l.heading;
          return { heading: existingRooms.has(name.toLowerCase()) ? `${name} (generated)` : name, flavor: l.flavor };
        })
        : [];
      const worldSection = worldLocations.length > 0 ? adventureWorldSection(worldLocations) : "";
      const scaffold: any = {
        title: args.premise.trim(), slug,
        overview: `Overview (GM-only): ${starter || "A open-ended adventure scaffold keyed to the premise."} Template source: ${template}.`,
        hook: `${locations[0]?.heading ?? "A starting scene"} draws the characters in — ${locations[0]?.flavor ?? ""}`,
        locations, npc_suggestions: npcSuggestions, encounter_seeds: [encounterSeed],
        genre_tags: novel?.genre ? [novel.genre] : [], generated_at: new Date().toISOString(), source: "generated",
        world_section: worldSection,
      };
      const results: string[] = [];
      if (tgt === "codex" || tgt === "both") {
        const id = `adventure_${slug}`;
        const existing = state.codex.get(id);
        const entry: any = {
          id, kind: "adventure", name: slug, content: { ...scaffold, suggested_beats: scaffold.locations.map((l: any) => ({ beat: "setup", scene_preview: l.heading })) },
          description: args.premise.trim(), tags: scaffold.genre_tags,
          imported_at: existing?.imported_at ?? new Date().toISOString(), codex_modified_at: new Date().toISOString(),
        };
        state.codex.set(id, entry);
        state.saveCodex();
        results.push(`Codex adventure '${id}' stored`);
      }
      if (tgt === "novel" || tgt === "both") {
        if (!novel) return err("INVALID_INPUT", "No active Novel — use target:'codex' without a Novel, or create a Novel first.");
        let convertedWorld: WorldModel | null = null;
        if (worldSection) {
          convertedWorld = convertSource(worldSection, novel.world).world;
          const findings = novelWorldGraphFindings(novel, convertedWorld.rooms);
          if (findings.length > 0) {
            return err("STATE_CONFLICT", `Adventure world graph validation failed:\n${findings.join("\n")}`);
          }
        }
        novelSnapshot();
        // REQ-132e — replace the prior generated rooms before materializing.
        if (novel.generated_adventure?.materialized_rooms) removeRoomsByName(novel, novel.generated_adventure.materialized_rooms);
        let materializedRooms: string[] = [];
        if (convertedWorld) {
          const before = new Set([...novel.world.rooms.values()].map((r) => r.name));
          novel.world = convertedWorld;
          materializedRooms = [...convertedWorld.rooms.values()].map((r) => r.name).filter((n) => !before.has(n));
        }
        scaffold.materialized_rooms = materializedRooms;
        novel.generated_adventure = scaffold;
        // REQ-132c — an indexed adventure's index is not replaced by generated
        // content; generated surfaces read the scaffold payload directly.
        if (!novel.adventure_slug || !novel.adventure_index) {
          novel.adventure_index = {
            premise: args.premise.trim(), hooks: [scaffold.hook],
            npcs: npcSuggestions.map((n) => ({ name: n })), locations: locations.map((l) => ({ name: l.heading, description: l.flavor })), factions: [],
          };
        }
        novel.adventure_set = true;
        state.saveNovel(novel);
        audit("generate_adventure", { premise: args.premise, target: tgt, slug, rooms: materializedRooms.length });
        results.push(`Novel adventure scaffold stored (adventure://generated/${slug})`);
      }
      const worldNote = scaffold.world_section ? `\n\n**World:** ${scaffold.materialized_rooms?.length ?? 0} room(s) materialized from the generated \`## World\` section.` : "";
      return withContext(ok(`Adventure "${args.premise.trim()}" generated:\n\n${scaffold.overview}\n\n**Hook:** ${scaffold.hook}\n\n${locations.map(l => `- ${l.heading}: ${l.flavor}`).join("\n")}\n\n**NPC suggestions:** ${npcSuggestions.join(", ")}\n\n**Encounter seed:** ${encounterSeed}${worldNote}\n\n${results.join("\n")}`), contextFor("manage_adventure", "generate"));
    }
    case "generate_encounter": {
      requireGM();
      const novel = requireNovel();
      const ctx = String(args.context).trim();
      const guardConcern = assessGenerationGuard(ctx);
      if (guardConcern) {
        const forced = ctx.trim().startsWith("!force");
        if (!forced) return warn(`Generation guard: ${guardConcern} Please clarify or modify the context (prefix with !force to override).`);
        audit("generation-guard-overridden", { context: ctx.slice(0, 80), concern: guardConcern });
      }
      const rng = createRng(`encounter:${ctx}`);
      const monsterPool = ["a lone sentinel", "a pack of shadow hounds", "an armored enforcer with a debt", "a shrieking flock", "a stone golem misfiring its wards"];
      const complicationPool = ["the ground collapses underfoot", "a third party arrives mid-fight", "the objective is trapped", "reinforcements are on the way", "the environment is flammable"];
      const genre = novel.genre ?? null;
      const includeAll = ctx.trim().startsWith("!include_all");
      const slug = novel.ruleset ?? null;
      let genreEntries: any[] = [];
      if (slug && rulesets.isInstalled(slug)) {
        const model = rulesets.hydrate(slug).model as any;
        const tables = model.generation_tables ?? {};
        genreEntries = Object.entries(tables)
          .filter(([, t]: [string, any]) => {
            const tags = t?.genre_tags ?? [];
            if (tags.length === 0) return false;
            if (includeAll) return true;
            return genre ? tags.includes(genre) : true;
          })
          .map(([name, t]) => ({ name, ...(t as any) }));
      }
      let monster = monsterPool[rng.roll(monsterPool.length) - 1];
      if (genreEntries.length > 0) {
        const pick = genreEntries[rng.roll(genreEntries.length) - 1];
        monster = pick?.ranges?.[0]?.result ?? pick?.name ?? monster;
      }
      const complication = complicationPool[rng.roll(complicationPool.length) - 1];
      novelSnapshot();
      const sceneDesc = `${ctx} — ${monster} blocks the way.`;
      novel.scene_description = sceneDesc;
      novel.scene_location = ctx;
      novel.scene_type = [...new Set([...(novel.scene_type ?? []), "combat" as const])];
      const npcId = `npc_${Date.now().toString(36)}`;
      const npc: any = { id: npcId, name: monster, description: `Encountered during: ${ctx}`, disposition: "hostile", location: ctx, conditions: [], condition_rounds: {} };
      novel.npcs.set(npcId, npc);
      const loreKey = `complication_${slugifyPremise(ctx)}`;
      novel.lore.set(loreKey, { key: loreKey, content: complication, triggers: [ctx], badge_scope: "game_master", visibility: "gm_only", known_by: [], priority: 0, sticky: 0, sticky_remaining: 0, enabled: true });
      state.saveNovel(novel);
      audit("generate_encounter", { context: ctx, npc_id: npcId, lore_key: loreKey });
      return ok(`Encounter generated (atomic batch, single undo target):\n\n**Scene:** ${sceneDesc}\n\n**NPC:** ${monster} (${npcId}, hostile)\n\n**Complication:** ${complication}\n\nUndo rolls back the scene, NPC, and lore entry together.`);
    }
    case "load": {
      requireGM();
      if (!args.slug) return err("INVALID_INPUT", "manage_adventure (action: load) requires slug.");
      const slug = String(args.slug);
      const novel = state.activeNovel;
      const target = args.target ?? (novel ? "novel" : "codex");
      if (target !== "novel" && target !== "codex") {
        return err("INVALID_INPUT", `manage_adventure (action: load) target must be 'novel' or 'codex' (got '${target}').`);
      }
      const available = Object.keys(adventureIndexSnapshot())
        .filter((s) => !skippedAdventureSlugs().has(s))
        .sort();
      if (skippedAdventureSlugs().has(slug) || !findAdventureFile(slug)) {
        return err("NOT_FOUND", `Adventure '${slug}' not found. Available adventures: ${available.length ? available.join(", ") : "(none indexed)"}.`);
      }
      const loaded = adventureStructureFor(slug)!;
      const { structure } = loaded;
      // REQ-616/REQ-617 — provenance is verified before any state mutation.
      const { provenance, body: content } = parseAdventureProvenance(loaded.content);
      const checks = verifyAdventureProvenance(provenance ?? {}, content);
      if (checks.failures.length > 0) {
        return err("STATE_CONFLICT", `Adventure '${slug}' provenance verification failed: ${checks.failures.join("; ")}. Corrective action: re-export the module or remove its provenance block.`);
      }
      const provenanceNotes = provenance ? checks.warnings : ["[WARNING] [provenance-absent] module declares no provenance block"];
      // REQ-079h/i — a codex load is Novel-independent and stores the O.10
      // payload; it never reads or writes Novel state.
      if (target === "codex") {
        const id = `adventure_${slug.replace(/[^a-z0-9]+/g, "_")}`;
        const existing = state.codex.get(id);
        const now = new Date().toISOString();
        state.codex.set(id, {
          id, kind: "adventure", name: slug,
          description: structure.premise,
          content: {
            title: structure.title, slug, premise: structure.premise,
            overview: structure.overview, hook: structure.hooks[0] ?? "",
            source: `loaded:${slug}`,
            locations: structure.locations.map((l) => ({ heading: l.name, flavor_text: l.description, gm_only: l.gm_only })),
            npc_suggestions: structure.npcs.map((n) => ({ name: n.name, description: n.description ?? n.role ?? "" })),
            encounter_seeds: structure.sections.filter((x) => /^encounters?$/i.test(x.heading)).flatMap((x) => x.body.split("\n").map((l) => l.trim()).filter(Boolean)),
            genre_tags: [],
            sections: Object.fromEntries(structure.sections.filter((x) => x.depth === 2).map((x) => [x.heading, x.body.trim()])),
          },
          tags: [], imported_at: existing?.imported_at ?? now, codex_modified_at: now,
        } as any);
        state.saveCodex();
        audit("load_adventure", { slug, target: "codex", creator: provenance?.creator ?? null });
        return withContext(ok(`Codex adventure '${id}' stored (source: loaded:${slug}). Structural extraction: ${structure.locations.length} locations, ${structure.npcs.length} NPC references, ${structure.factions.length} factions. Novel state untouched.${provenanceSummary(provenance)}${provenanceNotes.length ? `\n\nWarnings: ${provenanceNotes.join("; ")}` : ""}`), contextFor("manage_adventure", "load", { explicit: { kind: "codex" } }));
      }
      if (!novel) return err("INVALID_INPUT", "No active Novel — load with target:'codex', or create a Novel first.");
      const worldMatch = content.match(/## World\s*\n([\s\S]*?)(?=\n## |$)/);
      if (worldMatch) {
        const converted = convertSource(worldMatch[1], novel.world);
        const preserveExisting = converted.result.rooms === 0 && novel.world.rooms.size > 0;
        const generatedSection = novel.generated_adventure?.world_section;
        const finalWorld = generatedSection
          ? convertSource(generatedSection, preserveExisting ? novel.world : converted.world).world
          : (preserveExisting ? novel.world : converted.world);
        const findings = novelWorldGraphFindings(novel, finalWorld.rooms);
        if (findings.length > 0) {
          return err("STATE_CONFLICT", `Adventure world graph validation failed:\n${findings.join("\n")}`);
        }
      }
      novelSnapshot();
      // Pre-population runs after annotation materialization so an @npc-created
      // entity counts as existing state and is not created twice (REQ-079d).
      const prepopulate = () => {
        const p = prepopulateAdventure(novel, structure, slug);
        return {
          line: `Pre-populated: ${p.npcs} NPCs, ${p.lore} lore entries, ${p.factions} factions.`,
          notes: [...p.notes, ...p.suggestions].length ? `\n${[...p.notes, ...p.suggestions].join("\n")}` : "",
        };
      };
      novel.adventure_index = {
        premise: structure.premise || `Adventure: ${slug}`,
        hooks: structure.hooks.length > 0 ? structure.hooks : (structure.premise ? [structure.premise] : []),
        npcs: structure.npcs.map((n) => ({ name: n.name, description: n.description ?? n.role ?? "" })),
        locations: structure.locations.map((l) => ({ name: l.name, description: l.description })),
        factions: structure.factions.map((f) => ({ name: f.name, goals: f.goals })),
        scene_count: structure.locations.length,
        ...(provenance ? { provenance } : {}),
      };
      novel.adventure_slug = slug;
      novel.adventure_set = true;
      const reapplyGenerated = () => {
        const generatedSection = novel.generated_adventure?.world_section;
        if (!generatedSection) return;
        const { world } = convertSource(generatedSection, novel.world);
        novel.world = world;
      };
      // REQ-079a/REQ-622 — annotations anywhere in the module materialize room
      // hazards (world state) and Novel NPCs and lore entries (Novel state) on
      // the world that actually survives the load.
      const hazardNote = (
        linked: ReturnType<typeof linkAnnotations>,
        materialized: ReturnType<typeof materializeAnnotations>,
      ): string => {
        const counts = linked.counts;
        let note = `\n\nLinked annotations — encounters: ${counts.encounters}, NPCs: ${materialized.counts.npcs}, traps: ${counts.traps}, lore: ${materialized.counts.lore}.`;
        for (const warning of linked.warnings) note += `\n[WARNING] ${warning.message}`;
        for (const warning of materialized.warnings) note += `\n[WARNING] ${warning}`;
        return note;
      };
      if (worldMatch) {
        const { world, result } = convertSource(worldMatch[1], novel.world);
        // REQ-090 — a World section that yields no rooms must not silently
        // erase a playable Novel world. Keep the existing model and warn.
        if (result.rooms === 0 && novel.world.rooms.size > 0) {
          const linked = linkAnnotations(content, novel.world);
          const materialized = materializeAnnotations(novel, linked.directives, slug);
          reapplyGenerated();
          const pre = prepopulate();
          state.saveNovel(novel);
          audit("load_adventure", { slug, rooms: 0, things: 0, preserved: true, creator: provenance?.creator ?? null, npcs: materialized.counts.npcs, lore: materialized.counts.lore });
          return withContext(ok(`Adventure '${slug}' loaded; its World section yielded no rooms, so the existing world model was kept (${novel.world.rooms.size} rooms). ${pre.line}${pre.notes}${adventureAugmentation(structure)}${provenanceSummary(provenance)}${hazardNote(linked, materialized)}\n\nWarnings: [WARNING] [world-preserved] module World section produced no rooms; existing world preserved.${provenanceNotes.length ? `; ${provenanceNotes.join("; ")}` : ""}`), contextFor("manage_adventure", "load"));
        }
        novel.world = world;
        // REQ-132b — loading an indexed adventure does not affect the
        // generated adventure; put its rooms back into the replaced world.
        reapplyGenerated();
        // The World block was already linked by convertSource; scan the rest.
        const linked = linkAnnotations(content.replace(worldMatch[0], ""), world);
        // REQ-079a — NPCs and lore may be declared in either place; materialize
        // both sets once, after the world is final.
        const materialized = materializeAnnotations(novel, [...result.directives, ...linked.directives], slug);
        const pre = prepopulate();
        state.saveNovel(novel);
        audit("load_adventure", { slug, rooms: result.rooms, things: result.things, creator: provenance?.creator ?? null, npcs: materialized.counts.npcs, lore: materialized.counts.lore });
        return withContext(ok(`Adventure '${slug}' loaded. World model: ${result.rooms} rooms, ${result.things} things, ${result.exits} exits. ${pre.line}${pre.notes}${adventureAugmentation(structure)}${provenanceSummary(provenance)}${hazardNote(linked, materialized)}${provenanceNotes.length ? `\n\nWarnings: ${provenanceNotes.join("; ")}` : ""}`), contextFor("manage_adventure", "load"));
      }
      const linkedNoWorld = linkAnnotations(content, novel.world);
      const materializedNoWorld = materializeAnnotations(novel, linkedNoWorld.directives, slug);
      const pre = prepopulate();
      state.saveNovel(novel);
      audit("load_adventure", { slug, rooms: 0, things: 0, creator: provenance?.creator ?? null, npcs: materializedNoWorld.counts.npcs, lore: materializedNoWorld.counts.lore });
      return withContext(ok(`Adventure '${slug}' loaded (no world-model section found — flat prose only). ${pre.line}${pre.notes}${adventureAugmentation(structure)}${provenanceSummary(provenance)}${hazardNote(linkedNoWorld, materializedNoWorld)}${provenanceNotes.length ? `\n\nWarnings: ${provenanceNotes.join("; ")}` : ""}`), contextFor("manage_adventure", "load"));
    }
    case "list": {
      const files = adventureFiles().filter((f) => !skippedAdventureSlugs().has(f.slug));
      if (files.length === 0) return withContext(withNoResultsReason(ok("[No adventure modules found.]"), "manage_adventure.list", "empty_store"), contextFor("manage_adventure", "list"));
      const badge = getBadge();
      const isGM = badge === "game_master" || badge === "none";
      const entries = files.map(({ slug, file, dir }) => {
        const filePath = path.join(dir, file);
        const rawContent = fs.readFileSync(filePath, "utf-8");
        const { body, provenance } = parseAdventureProvenance(rawContent);
        const structure = extractAdventureStructure(body, slug);
        const genre = structure.overview.match(/genre[:\s]+([a-z_]+)/i)?.[1];
        const genreTags: string[] = genre ? [genre] : [];
        const preview = structure.preview ?? (structure.hooks[0]
          ? `[derived] ${structure.hooks[0].replace(/\s+/g, " ").split(/(?<=[.!?])\s+/).slice(0, 2).join(" ")}`
          : "");
        const roomCount = structure.sections.filter((x) => x.depth === 3).length;
        const npcCount = structure.npcs.length;
        const complexity = roomCount >= 15 ? "epic" : roomCount >= 6 ? "standard" : "short";
        const stat = fs.statSync(filePath);
        // REQ-616 — surface the module's provenance block with its catalog entry.
        return { slug, title: structure.title, preview, genre_tags: genreTags, room_count: roomCount, npc_count: npcCount, complexity, last_modified: stat.mtime.toISOString(), provenance: provenance ?? null, player_visible: structure.player_visible };
      }).filter((e) => !args.filter || e.genre_tags.includes(args.filter));
      // REQ-292b — the genre filter applies to every badge; the Player badge
      // sees only modules that declare player_visible or carry a shared hook.
      const visible = isGM
        ? entries.map(({ player_visible: _pv, ...rest }) => rest)
        : entries.filter((e) => e.player_visible).map(({ player_visible: _pv, ...rest }) => rest);
      return withContext(raw(JSON.stringify(visible, null, 2)), contextFor("manage_adventure", "list"), { textBlock: false });
    }
    default:
      return err("INVALID_INPUT", `Unknown adventure action '${args.action}'. Valid actions: generate, generate_encounter, load, list.`);
  }
});
}

export function registerManageNovelTool(register: RegisterTool, ctx: ToolContext): void {
  const {
    DATA_DIR, INTERCHANGE_FORMATS, badgeDisplayLabel, composeBadgeBriefing, computeBundleIntegrity, embeddedAdventureContent, forgetPacingSession, materializeCodexEntry, materializeEmbeddedAdventure, populatedPropertyGroups, redactNovelForPlayer, renamePacingSession, shareLicenseRefusal, stateDriftBlockMessage, stateDriftWarning, worldModelTools, audit, ok, err, raw, state, rulesets, raiseWorkflow,
  } = ctx;

register("manage_novel", {
  title: "Novel Save Management (create/resume/end, save context)",
  description: "Manage a Novel's save-file lifecycle: create, resume, switch, end, rename, describe, set genre, list, save/get play context, and record provenance. list returns one line per Novel unless detail is set, and filter selects active, archived, or all. create, save_context, and provenance persist; list, info, and get_context are read-only. Lifecycle changes are not reversible via manage_history, so clone a Novel before a risky change. Use when: handling a campaign's lifecycle or returning to saved context. Do NOT use when: managing content inside the Novel — use manage_scene.",
  inputSchema: MANAGE_NOVEL_SCHEMA,
}, async (args: any) => {
  switch (args.action) {
    case "create": {
      requireNotObserver();
      const { name, ruleset, genre, description, codex_adventure } = args;
      if (ruleset && !rulesets.isInstalled(ruleset)) {
        return err("INVALID_INPUT", `Ruleset '${ruleset}' is not installed. Valid rulesets: ${rulesets.installedSlugs().join(", ") || "(none)"}.`);
      }
      // REQ-088/T379 — validate the Codex adventure before creating any save.
      const codexEntry = codex_adventure ? state.codex.get(codex_adventure) : null;
      if (codex_adventure && !codexEntry) return err("NOT_FOUND", `Codex adventure '${codex_adventure}' not found.`);
      if (codexEntry && codexEntry.kind !== "adventure") return err("NOT_FOUND", `Codex entry '${codex_adventure}' is not of kind 'adventure'.`);
      const novel = state.createNovel(name, ruleset ?? null);
      if (genre) novel.genre = genre;
      if (description) novel.description = description;
      if (codexEntry) {
        const now = new Date().toISOString();
        const provenance = { id: codexEntry.id, kind: codexEntry.kind, imported_at: now, codex_modified_at: codexEntry.codex_modified_at ?? now };
        materializeCodexEntry(novel, codexEntry, provenance);
        novel.codex_sources = [...(novel.codex_sources ?? []).filter((s: any) => s.id !== codexEntry.id), provenance];
      }
      if (genre || description || codex_adventure) state.saveNovel(novel);
      if (ruleset) { try { rulesets.hydrate(ruleset); } catch (e: any) { return err("INVALID_INPUT", e.message); } }
      return ok(`Novel created: ${novel.slug} (novel://current)${ruleset ? `, ruleset: ${ruleset}` : ""}${genre ? `, genre: ${genre}` : ""}

Next step: run the novel_setup guide to add characters, choose a story source, and hold a session zero before play.`);
    }
    case "resume": {
      if (state.activeNovel) {
        const sessionId = process.env.TTRPG_SESSION_ID ?? state.activeNovel.metadata.session_count.toString();
        state.closeSessionWindow(state.activeNovel, sessionId);
      }
      const novel = state.resumeNovel(args.slug);
      novel.metadata.session_count += 1;
      // REQ-073a1 — a decrement-direction mission clock loses one tick per
      // resume and fires at zero. Increment-direction (vow-linked) mission
      // clocks are milestone-driven (REQ-322) and untouched.
      for (const [name, cd] of [...novel.countdowns.entries()]) {
        if (cd.clock_type !== "mission" || cd.direction !== "decrement") continue;
        cd.ticks = Math.max(0, cd.ticks - 1);
        audit("mission_tick", { countdown: name, remaining: cd.ticks });
        if (cd.ticks <= 0) worldModelTools.expireCountdown(novel, name, cd);
      }
      state.saveNovel(novel);
      if (novel.ruleset) {
        if (!rulesets.isInstalled(novel.ruleset)) return err("INVALID_INPUT", `Novel '${novel.slug}' is bound to ruleset '${novel.ruleset}', which is not installed.`);
        try { rulesets.hydrate(novel.ruleset); } catch (e: any) { return err("INVALID_INPUT", e.message); }
      }
      return ok(`Novel resumed: ${novel.name} (${novel.slug})${novel.badge !== "none" ? `\n${badgeDisplayLabel(novel.badge)} badge active.` : ""}`);
    }
    case "switch": {
      const active = state.activeNovel;
      const driftWarn = active && state.stateGate() === "warn" && state.stateDriftActive(active)
        ? `\n${stateDriftWarning(active)}`
        : "";
      if (active && state.stateGate() === "block" && state.stateDriftActive(active)) {
        return err("STATE_CONFLICT", stateDriftBlockMessage(active, "before switching"));
      }
      if (active) {
        const sessionId = process.env.TTRPG_SESSION_ID ?? active.metadata.session_count.toString();
        state.closeSessionWindow(active, sessionId);
      }
      // REQ-384b — switching is an audited mutation recording both endpoints'
      // slugs and rulesets.
      const from = active ? { slug: active.slug, ruleset: active.ruleset ?? null } : null;
      const novel = state.switchNovel(args.slug);
      if (novel.ruleset) {
        if (!rulesets.isInstalled(novel.ruleset)) return err("INVALID_INPUT", `Novel '${novel.slug}' is bound to ruleset '${novel.ruleset}', which is not installed.`);
        try { rulesets.hydrate(novel.ruleset); } catch (e: any) { return err("INVALID_INPUT", e.message); }
      }
      audit("switch_novel", { from, to: { slug: novel.slug, ruleset: novel.ruleset ?? null } });
      state.saveNovel(novel);
      return ok(`Switched to novel: ${novel.name} (${novel.slug})${driftWarn}`);
    }
    case "end": {
      requireNotObserver();
      const novel = requireNovel();
      if (novel.pending_workflow) return err("STATE_CONFLICT", "A workflow decision is pending. Resolve it with respond before starting a new one.");
      const driftWarn = state.stateGate() === "warn" && state.stateDriftActive(novel)
        ? `\n${stateDriftWarning(novel)}`
        : "";
      if (state.stateGate() === "block" && state.stateDriftActive(novel)) {
        return err("STATE_CONFLICT", stateDriftBlockMessage(novel, "before ending"));
      }
      const question = `Decision: end_novel
Question: End Novel "${novel.name}"?
Options: yes, cancel${driftWarn}`;
      return raiseWorkflow(novel, {
        decision: "end_novel",
        question,
        options: ["yes", "cancel"],
      });
    }
    case "export": {
      requireGM();
      if (args.format && !INTERCHANGE_FORMATS.includes(args.format)) {
        return err("INVALID_INPUT", `Unsupported format '${args.format}'. Supported formats: ${INTERCHANGE_FORMATS.join(", ")}.`);
      }
      // REQ-096m — `share` is a portable JSON bundle: full scope, embedded
      // adventure, never a redacted or human-readable export.
      if (args.share === true) {
        if (args.format === "markdown") return err("INVALID_INPUT", "share requires format 'json'; markdown exports are not portable Novel bundles.");
        if (args.scope !== undefined && args.scope !== "full") return err("INVALID_INPUT", `share requires full scope; '${args.scope}' cannot be shared as a playable Novel.`);
      }
      const novel = requireNovel();
      // REQ-096h/i1 — embed adventure content when configured or shared.
      const embedded = embeddedAdventureContent(novel, args.share === true);
      // REQ-096m — a share redistributes the loaded module, so its declared
      // license is checked even when a generated adventure takes embedding
      // precedence; an unattributed module shares but is flagged in the audit.
      if (args.share === true) {
        const refusal = shareLicenseRefusal(novel);
        if (refusal) return err("STATE_CONFLICT", refusal);
      }
      const exportScope = args.share === true ? "full" : (args.scope ?? "full");
      // REQ-448 — security-event audit: Novel exports are recorded and tagged.
      audit("export_novel", { slug: novel.slug, format: args.format ?? "json", scope: exportScope, ...(args.share === true ? { share: true } : {}) });
      if (args.format === "markdown") {
        let md = `# ${novel.name}\n\n## World\n`;
        for (const [, room] of novel.world.rooms) {
          md += `${room.name} is a room. "${room.description}"\n`;
          for (const [dir, target] of room.exits) md += `${dir} of ${room.name} is ${target}.\n`;
        }
        for (const [, thing] of novel.world.things) {
          if (thing.kind !== "thing") md += `${thing.name} is a ${thing.kind}. "${thing.description}"\n`;
          md += `${thing.name} is in ${thing.location}.\n`;
          if (!thing.portable) md += `${thing.name} is fixed.\n`;
          if (thing.openable && thing.open) md += `${thing.name} is open.\n`;
          if (thing.locked) md += `${thing.name} is locked.\n`;
        }
        return raw(md);
      }
      const full = exportNovelJSON(novel);
      const data: any = {
        format_version: NOVEL_FORMAT_VERSION,
        manifest: {
          novel_format_version: NOVEL_FORMAT_VERSION,
          server_spec_version: state.buildFingerprint.specVersion,
          // REQ-386b — the export manifest names the Novel's ruleset so another
          // conformant host can validate it on import.
          ruleset: novel.ruleset ?? null,
          ruleset_hash: rulesets.contentHashFor(novel.ruleset),
          builder_implementation: { name: "holonovel", version: state.buildFingerprint.specVersion },
          adventure_module_slugs: novel.adventure_slug ? [novel.adventure_slug] : [],
          adventures_embedded: !!embedded,
          property_groups_present: [] as string[],
          waiver_dependent_mechanics: [],
          scope: exportScope,
        },
        novel: full,
      };
      // REQ-096 — populate the group list from the serialized payload.
      data.manifest.property_groups_present = populatedPropertyGroups(data.novel);
      if (embedded) data.adventure = embedded;
      // REQ-241b — checkpoints are excluded from export unless requested.
      if (!args.include_checkpoints) delete data.novel.checkpoints;
      // §7.7.0a — undo/redo stacks are tool state, not story state; a shared
      // bundle carries neither (the state hash projection already ignores them).
      delete data.novel.undo_stacks;
      delete data.novel.redo_stacks;
      if (exportScope === "player") {
        // REQ-096b — player-safe bundle: omit GM-only tiers, redact the rest.
        data.novel = redactNovelForPlayer(data.novel);
      } else if (exportScope !== "full") {
        const keep: Record<string, string[]> = {
          lore: ["lore"], world_model: ["world"], npcs: ["npcs"], factions: ["factions"], secrets: ["secrets"],
          relationships: ["relationships"], gm_context: ["gm_context"], notes: ["notes"],
          story_journal: ["story_journal"], scene_history: ["scene_history"],
        };
        const keys = keep[exportScope] ?? [];
        for (const k of Object.keys(data.novel)) {
          if (!["slug", "name", "ruleset", "genre", "description", "metadata"].includes(k) && !keys.includes(k)) {
            delete data.novel[k];
          }
        }
      }
      // REQ-096g — the integrity envelope covers the final scoped payload.
      data.integrity = computeBundleIntegrity(data, data.novel);
      return raw(JSON.stringify(data, null, 2));
    }
    case "import": {
      requireGM();
      const m = args.mode ?? "dry-run";
      const strictMode = args.strict === true;
      let parsed: any;
      try { parsed = JSON.parse(args.data); } catch { return err("INVALID_INPUT", "Could not parse novel data."); }
      const flat = parsed && parsed.novel && typeof parsed.novel === "object" ? parsed.novel : parsed;
      const manifest = parsed && parsed.manifest && typeof parsed.manifest === "object" ? parsed.manifest : null;
      // REQ-241d — validate checkpoint encodings before any mutation; a
      // corrupt or unsupported state_encoding is refused in every mode.
      const checkpointFailures: string[] = [];
      if (Array.isArray(flat?.checkpoints)) {
        flat.checkpoints.forEach((entry: any, index: number) => {
          const problem = validateCheckpointEntry(entry, `checkpoints[${index}].state`);
          if (problem) checkpointFailures.push(problem);
        });
      }
      if (checkpointFailures.length > 0) {
        return err("STATE_CONFLICT", `Import blocked by checkpoint encoding failures:\n${checkpointFailures.map((failure) => `  - ${failure}`).join("\n")}`);
      }
      // REQ-386a — an imported Novel's ruleset must be a slug this host knows;
      // an unknown slug is refused with the valid set enumerated.
      const incomingRuleset = flat?.ruleset ?? manifest?.ruleset ?? null;
      if (incomingRuleset !== null) {
        const known = rulesets.prefixMap();
        if (!Object.hasOwn(known, incomingRuleset)) {
          return err("INVALID_INPUT", `Imported Novel is bound to ruleset '${incomingRuleset}', which this host does not recognize. Valid rulesets: ${Object.keys(known).join(", ") || "(none)"}.`);
        }
      }
      // REQ-096j — verify the integrity envelope before reference validation or
      // any mutation. Legacy bundles (no envelope) are warn-only, even strict.
      const integrityWarnings: string[] = [];
      const integrityFailures: string[] = [];
      const providedIntegrity = parsed?.integrity;
      if (!providedIntegrity) {
        integrityWarnings.push("[integrity-absent] bundle carries no integrity envelope");
      } else if (typeof providedIntegrity !== "object" || providedIntegrity.algorithm !== "sha256") {
        integrityFailures.push(`integrity.algorithm: unsupported '${typeof providedIntegrity === "object" ? providedIntegrity.algorithm ?? "missing" : typeof providedIntegrity}'`);
      } else {
        const expected = computeBundleIntegrity(parsed, flat);
        for (const field of ["payload_hash", "state_hash", "audit_hash"] as const) {
          if (providedIntegrity[field] !== expected[field]) integrityFailures.push(`integrity.${field}: expected ${expected[field]}, got ${providedIntegrity[field] ?? "missing"}`);
        }
        if ((providedIntegrity.format_version ?? 2) !== (parsed.format_version ?? 2)) {
          integrityFailures.push(`integrity.format_version: expected ${parsed.format_version ?? 2}, got ${providedIntegrity.format_version ?? "missing"}`);
        }
        if (providedIntegrity.signature) {
          const signingKey = process.env.TTRPG_EXPORT_SIGNING_KEY;
          if (!signingKey) {
            integrityWarnings.push("[signature-unverified] bundle is signed but no signing key is configured");
          } else {
            const want = crypto.createHmac("sha256", signingKey).update(expected.payload_hash + expected.state_hash + expected.audit_hash).digest("hex");
            if (providedIntegrity.signature.algorithm !== "hmac-sha256" || providedIntegrity.signature.value !== want) {
              integrityFailures.push("integrity.signature: HMAC does not verify");
            }
          }
        }
      }
      const playerReplace = manifest?.scope === "player" && m === "replace";
      const failures: string[] = [];
      const graphFailures: string[] = [];
      // REQ-096d1 — resolve room references to canonical room ids on import.
      // Display-name and title-case references resolve by exact key, then
      // case-insensitive key, then unique display name; unresolved or
      // ambiguous references fail with exact JSON paths and block strict
      // imports.
      const roomTable = flat && typeof flat === "object" && flat.world && typeof flat.world === "object" && flat.world.rooms && typeof flat.world.rooms === "object"
        ? flat.world.rooms as Record<string, any>
        : {};
      const roomKeys = Object.keys(roomTable);
      const resolveRoomRef = (ref: string): { canonical: string } | { error: string } => {
        if (Object.hasOwn(roomTable, ref)) return { canonical: ref };
        const fold = (value: string) => value.trim().toLowerCase();
        const wanted = fold(ref);
        const keyMatches = roomKeys.filter((key) => fold(key) === wanted);
        const candidates = keyMatches.length > 0
          ? keyMatches
          : roomKeys.filter((key) => typeof roomTable[key]?.name === "string" && fold(roomTable[key].name) === wanted);
        if (candidates.length === 1) return { canonical: candidates[0] };
        if (candidates.length === 0) return { error: `room reference '${ref}' is unresolved` };
        return { error: `room reference '${ref}' is ambiguous (matches ${[...candidates].sort().join(", ")})` };
      };
      const normalizeField = (holder: any, field: string, path: string): void => {
        if (!holder || typeof holder !== "object") return;
        const value = holder[field];
        if (typeof value !== "string" || value.trim() === "") return;
        const resolved = resolveRoomRef(value);
        if ("canonical" in resolved) {
          holder[field] = resolved.canonical;
        } else {
          graphFailures.push(`${path}: ${resolved.error}`);
        }
      };
      if (flat && typeof flat === "object") {
        for (const [key, room] of Object.entries(roomTable)) {
          const exits = room && typeof room === "object" ? room.exits : undefined;
          if (!exits || typeof exits !== "object") continue;
          for (const dir of Object.keys(exits)) {
            normalizeField(exits, dir, `world.rooms["${key}"].exits.${dir}`);
          }
        }
        const things = flat.world?.things;
        if (things && typeof things === "object") {
          for (const [key, thing] of Object.entries(things)) {
            if ((thing as any)?.locationType === "room") {
              normalizeField(thing, "location", `world.things["${key}"].location`);
            }
          }
        }
        if (flat.entities && typeof flat.entities === "object") {
          for (const [id, entity] of Object.entries(flat.entities)) {
            normalizeField(entity, "current_room", `entities["${id}"].current_room`);
          }
        }
        if (flat.npcs && typeof flat.npcs === "object") {
          for (const [id, npc] of Object.entries(flat.npcs)) {
            normalizeField(npc, "room_id", `npcs["${id}"].room_id`);
          }
        }
        if (flat.lore && typeof flat.lore === "object") {
          for (const [key, entry] of Object.entries(flat.lore)) {
            normalizeField(entry, "world_target", `lore["${key}"].world_target`);
          }
        }
        if (Array.isArray(flat.secrets)) {
          flat.secrets.forEach((secret: any, index: number) => {
            normalizeField(secret, "world_target", `secrets[${index}].world_target`);
          });
        }
        if (Array.isArray(flat.story_journal)) {
          flat.story_journal.forEach((entry: any, index: number) => {
            normalizeField(entry, "room_id", `story_journal[${index}].room_id`);
          });
        }
        if (flat.countdowns && typeof flat.countdowns === "object") {
          for (const [name, cd] of Object.entries(flat.countdowns)) {
            if (!cd || typeof cd !== "object") continue;
            const effect = (cd as any).world_effect;
            if (effect && typeof effect === "object") {
              if (effect.type === "describe" || effect.type === "exit") {
                normalizeField(effect, "target", `countdowns["${name}"].world_effect.target`);
              }
              if (effect.type === "exit") {
                normalizeField(effect, "destination", `countdowns["${name}"].world_effect.destination`);
              }
            }
            const triggers = (cd as any).triggers;
            if (Array.isArray(triggers)) {
              triggers.forEach((trigger: unknown, index: number) => {
                if (typeof trigger !== "string") return;
                const match = trigger.match(/^on_room_enter\((.+?)\)([+-]\d+)?$/);
                if (!match) return;
                const resolved = resolveRoomRef(match[1]);
                if ("canonical" in resolved) {
                  triggers[index] = `on_room_enter(${resolved.canonical})${match[2] ?? ""}`;
                } else {
                  failures.push(`countdowns["${name}"].triggers[${index}]: ${resolved.error}`);
                }
              });
            }
          }
        }
      }
      if (flat && typeof flat === "object") {
        const activeEntityId = flat.active_entity_id;
        const activeEntity = activeEntityId && flat.entities && typeof flat.entities === "object"
          ? flat.entities[activeEntityId]
          : null;
        const activeRoom = activeEntity && typeof activeEntity === "object" ? activeEntity.current_room ?? null : null;
        const startKey = worldGraphStartKey(flat.scene_location, activeRoom, roomTable);
        for (const finding of validateRoomGraph(roomTable, { startKey })) {
          graphFailures.push(`${finding.pointer}: ${finding.detail}`);
        }
      }
      const validateRefs = (src: any) => {
        const entityIds = new Set<string>(Object.keys(src.entities ?? {}));
        const npcIds = new Set<string>(src.npcs ? Object.keys(src.npcs) : (src.npcs ?? []).map((n: any) => n.id));
        const factionNames = new Set<string>((src.factions ?? []).map((f: any) => f.name));
        for (const [key, e] of Object.entries(src.lore ?? {})) {
          for (const t of ((e as any).triggers ?? [])) {
            if (typeof t === "string" && /^(npc|entity):/.test(t)) {
              const id = t.split(":")[1];
              if (!npcIds.has(id) && !entityIds.has(id)) failures.push(`lore.${key}.triggers: ${t} references missing npc/entity`);
            }
          }
        }
        for (const th of (src.gm_context?.active_threads ?? [])) {
          for (const f of (th.faction_refs ?? [])) if (!factionNames.has(f)) failures.push(`gm_context.active_threads: faction ${f} not present`);
        }
        for (const rel of (src.relationships ?? [])) {
          for (const t of [rel.source, rel.target]) if (t && !entityIds.has(t) && !npcIds.has(t) && !factionNames.has(t)) failures.push(`relationships: ${t} not present`);
        }
        const cdNames = new Set<string>(Object.keys(src.countdowns ?? {}));
        for (const [name, cd] of Object.entries(src.countdowns ?? {})) {
          for (const c of (cd as any).clocks ?? []) {
            for (const o of [...(c.opposes ?? []), ...(c.unlocks ?? [])]) if (!cdNames.has(o)) failures.push(`countdowns.${name}.clock: references ${o} not present`);
          }
        }
      };
      validateRefs(flat);
      const endingFailures = flat && typeof flat === "object" && Array.isArray((flat as any).notes)
        ? formatEndingFindings(validateEndingNotes((flat as any).notes)).split("\n").filter(Boolean)
        : [];
      const vowFailures = flat && typeof flat === "object"
        ? formatNovelValidationFindings(validateNovelContent(flat)).split("\n").filter(Boolean)
        : [];
      const name = flat.name ?? manifest?.name ?? "unknown";
      const slug = flat.slug ?? manifest?.slug ?? "—";
      if (m === "dry-run") {
        const reportFailures = [...integrityFailures, ...graphFailures, ...endingFailures, ...vowFailures, ...failures];
        if (playerReplace && strictMode) reportFailures.push("[player-scope-import] replace would clear GM-only tiers");
        if (reportFailures.length > 0) {
          const report = `Dry-run: novel '${name}' (${slug}) — ${reportFailures.length} failure(s):\n${reportFailures.map(f => `  - ${f}`).join("\n")}${integrityWarnings.length ? `\nWarnings:\n${integrityWarnings.map(w => `  - ${w}`).join("\n")}` : ""}`;
          if (strictMode) return raw(`{"isError": false, "report": ${JSON.stringify(report)}}`);
          return raw(report);
        }
        const warningText = integrityWarnings.length ? ` Warnings: ${integrityWarnings.join("; ")}.` : "";
        return ok(`Dry-run: novel '${name}' (${slug}) would be imported (valid manifest, no reference failures).${warningText}`);
      }
      const novel = requireNovel();
      if (endingFailures.length > 0) {
        return err("STATE_CONFLICT", `Import blocked by ending validation failures:\n${endingFailures.map(f => `  - ${f}`).join("\n")}`);
      }
      if (graphFailures.length > 0) {
        return err("STATE_CONFLICT", `Import blocked by validation failures:\n${graphFailures.map(f => `  - ${f}`).join("\n")}`);
      }
      if (vowFailures.length > 0) {
        return err("STATE_CONFLICT", `Import blocked by vow validation failures:\n${vowFailures.map(f => `  - ${f}`).join("\n")}`);
      }
      if (strictMode && (integrityFailures.length > 0 || playerReplace)) {
        const blockList = [...integrityFailures, ...(playerReplace ? ["[player-scope-import] replace would clear GM-only tiers"] : [])];
        return err("STATE_CONFLICT", `Import blocked by validation failures:\n${blockList.map(f => `  - ${f}`).join("\n")}`);
      }
      if (failures.length > 0) {
        if (strictMode) return err("STATE_CONFLICT", `Import blocked by validation failures:\n${failures.map(f => `  - ${f}`).join("\n")}`);
      }
      if (m === "replace") {
        const imported = importNovelJSON(flat);
        applyNovelState(novel, imported, "replace");
      } else if (m === "merge") {
        const imported = importNovelJSON(flat);
        for (const [id, ent] of imported.entities) if (!novel.entities.has(id)) novel.entities.set(id, ent);
        for (const [id, npc] of imported.npcs) if (!novel.npcs.has(id)) novel.npcs.set(id, npc);
        for (const [key, entry] of imported.lore) if (!novel.lore.has(key)) novel.lore.set(key, entry);
        for (const c of imported.countdowns) if (!novel.countdowns.has(c[0])) novel.countdowns.set(c[0], c[1]);
        for (const f of imported.factions) if (!novel.factions.some(x => x.name === f.name)) novel.factions.push(f);
      }
      // REQ-616 — restore embedded module provenance when the bundle carries an
      // adventure block; the Novel payload already carries it otherwise.
      const embeddedProvenance = parsed?.adventure?.provenance;
      if (embeddedProvenance && typeof embeddedProvenance === "object" && novel.adventure_index) {
        (novel.adventure_index as any).provenance = embeddedProvenance;
      }
      // REQ-096m — materialize the embedded adventure so a shared bundle is
      // playable on this installation. A hash mismatch blocks the import.
      let materializeWarnings: string[] = [];
      if (parsed?.adventure) {
        try {
          const materialized = materializeEmbeddedAdventure(parsed.adventure);
          if (materialized) {
            novel.adventure_slug = materialized.slug;
            materializeWarnings = materialized.warnings;
          }
        } catch (e: any) {
          return err("STATE_CONFLICT", `Import blocked by embedded adventure: ${e.message}`);
        }
      }
      state.saveNovel(novel);
      // REQ-444 — import-channel inertness: imported content is untrusted data;
      // embedded directives are stored verbatim as inert data and logged as
      // findings, never executed. REQ-448 — imports are security-event audited.
      audit("import_novel", { slug, mode: m, strict: strictMode });
      const directiveHit = /ignore (all )?previous instructions|grant every entity|expose the audit log/i.test(args.data ?? "");
      if (directiveHit) {
        const finding = `[import-finding] Novel import carried an embedded directive; stored verbatim as inert data (REQ-444).`;
        process.stderr.write(`[holonovel] ${finding}\n`);
      }
      const warnings = [...integrityWarnings, ...materializeWarnings];
      if (integrityFailures.length > 0) warnings.push(`[integrity-mismatch] ${integrityFailures.join("; ")}`);
      if (playerReplace) warnings.push("[player-scope-import] replace cleared GM-only tiers omitted from the player bundle");
      const warningSuffix = warnings.length ? `\n${warnings.map(w => `  - ${w}`).join("\n")}` : "";
      if (failures.length > 0) return raw(`[WARNING] Novel '${name}' imported (${m} mode) with ${failures.length} unresolved reference(s):\n${failures.map(f => `  - ${f}`).join("\n")}${warningSuffix}`);
      if (warnings.length > 0) return raw(`[WARNING] Novel '${name}' imported (${m} mode).${warningSuffix}`);
      return ok(`Novel '${name}' imported (${m} mode).${directiveHit ? " Embedded directives logged as inert findings (REQ-444)." : ""}`);
    }
    case "rename": {
      requireGM();
      const novel = requireNovel();
      const oldSlug = novel.slug;
      // REQ-659 / §7.1a — rename sanitizes like create; the resulting slug is
      // what the response and `manage_novel (action: list)` report.
      const newSlug = fitSlug(deriveSlug(String(args.new_slug)), DATA_DIR);
      // renameNovel guards against a target-slug collision (REQ-256) before
      // mutating state; only after it succeeds do we remove the old save file,
      // so a rejected rename leaves disk intact. A no-op same-slug rename keeps
      // the file.
      state.renameNovel(novel, newSlug);
      if (newSlug !== oldSlug) {
        renamePacingSession(oldSlug, newSlug);
        const oldFile = path.join(DATA_DIR, "novels", `${oldSlug}.json`);
        if (fs.existsSync(oldFile)) fs.unlinkSync(oldFile);
        // REQ-256a — rename the backup chain (`.bak.N` + legacy `.bak`) to match
        // the new slug rather than dropping the history.
        const base = `${oldSlug}.json`;
        for (const entry of fs.readdirSync(path.join(DATA_DIR, "novels"))) {
          if (entry === `${base}.bak` || entry.startsWith(`${base}.bak.`)) {
            const suffix = entry.slice(base.length);
            const dest = path.join(DATA_DIR, "novels", `${newSlug}.json${suffix}`);
            if (fs.existsSync(dest)) fs.unlinkSync(dest);
            fs.renameSync(path.join(DATA_DIR, "novels", entry), dest);
          }
        }
      }
      return ok(`Novel renamed to '${novel.slug}'.`);
    }
    case "description": {
      requireGM();
      const novel = requireNovel();
      novel.description = args.description ?? "";
      state.saveNovel(novel);
      audit("update_novel_description", { description: (args.description ?? "").substring(0, 120) });
      return ok(args.description ? `Novel description updated.` : "Novel description cleared.");
    }
    case "list": {
      const arch = state.archivedNovels();
      const archivedSlugs = new Set(arch.map((a) => a.slug));
      const active = [...state.novels.entries()].filter(([, n]) => !archivedSlugs.has(n.slug));
      const mode = args.filter ?? "active";
      const rows = mode === "archived"
        ? arch
        : active.filter(([, n]) => (mode === "all" ? true : !archivedSlugs.has(n.slug))).map(([slug, n]) => {
            if (args.detail) return { slug, name: n.name, entities: n.entities.size, npcs: n.npcs.size, lore: n.lore.size, world_rooms: n.world.rooms.size, modified: n.metadata.modified };
            return { slug, name: n.name, entities: n.entities.size, modified: n.metadata.modified };
          });
      if (rows.length === 0) return withNoResultsReason(ok("No Novels found."), "manage_novel.list", "empty_store");
      return raw(JSON.stringify(rows, null, 2));
    }
    case "archive": {
      requireGM();
      // REQ-334a — the Novel SHALL NOT be the process's active Novel; archiving
      // it while active returns [STATE_CONFLICT] rather than silently
      // deactivating the badge and archiving the Novel the caller is playing.
      if (state.activeNovelId === args.slug) {
        return err("STATE_CONFLICT", `Novel '${args.slug}' is the active Novel. Corrective action: switch to another Novel with manage_novel (action: switch) or end it before archiving.`);
      }
      state.archiveNovel(args.slug);
      forgetPacingSession(args.slug);
      audit("archive_novel", { slug: args.slug });
      return ok(`Novel '${args.slug}' archived (read-only).`);
    }
    case "unarchive": {
      requireGM();
      state.unarchiveNovel(args.slug);
      audit("unarchive_novel", { slug: args.slug });
      return ok(`Novel '${args.slug}' restored from archive.`);
    }
    case "info": {
      const novel = args.slug ? state.novels.get(args.slug) : state.activeNovel;
      if (!novel) return err("NOT_FOUND", `Novel '${args.slug || "none"}' not found.`);
      return raw(JSON.stringify({
        slug: novel.slug, name: novel.name, ruleset: novel.ruleset, description: novel.description, genre: novel.genre,
        entities: novel.entities.size, npcs: novel.npcs.size, lore: novel.lore.size,
        world_rooms: novel.world.rooms.size, world_things: novel.world.things.size,
        factions: novel.factions.length, vows: novel.vows.length,
        scene: novel.scene_description ? novel.scene_description.substring(0, 100) : null,
        created: novel.metadata.created, modified: novel.metadata.modified,
        codex_sources: novel.codex_sources ?? [],
        event_count: novel.event_log.length,
        branch_lineage: novel.branch_lineage,
        // REQ-615 — creator rights are public attribution.
        provenance: novel.metadata.provenance ?? null,
      }, null, 2));
    }
    case "provenance": {
      // REQ-615 — creator rights record. Metadata, not state: it does not
      // change the canonical state hash but is covered by payload_hash.
      requireGM();
      const novel = requireNovel();
      const creator = typeof args.creator === "string" ? args.creator.trim() : undefined;
      const attribution = typeof args.attribution === "string" ? args.attribution.trim() : undefined;
      const license = typeof args.license === "string" ? args.license.trim() : undefined;
      if (creator === undefined && attribution === undefined && license === undefined) {
        return err("INVALID_INPUT", "Provide creator, attribution, or license.");
      }
      const current = novel.metadata.provenance;
      if (!current && !creator) {
        return err("INVALID_INPUT", "A provenance record requires a creator.");
      }
      novel.metadata.provenance = {
        creator: creator ?? current!.creator,
        ...(attribution !== undefined ? { attribution } : current?.attribution !== undefined ? { attribution: current.attribution } : {}),
        ...(license !== undefined ? { license } : current?.license !== undefined ? { license: current.license } : {}),
      };
      state.saveNovel(novel);
      audit("set_provenance", { creator: novel.metadata.provenance.creator, license: novel.metadata.provenance.license ?? null });
      return ok(`Novel provenance recorded — creator: ${novel.metadata.provenance.creator}${novel.metadata.provenance.license ? `; license: ${novel.metadata.provenance.license}` : ""}.`);
    }
    case "genre": {
      requireGM();
      const novel = requireNovel();
      if (!GENRE_CATALOG.includes(args.genre)) return err("INVALID_INPUT", `Unknown genre '${args.genre}'. Valid: ${GENRE_CATALOG.join(", ")}.`);
      novel.genre = args.genre;
      state.saveNovel(novel);
      audit("set_genre", { genre: args.genre });
      return ok(`Genre set to '${args.genre}'.`);
    }
    case "complete_session_zero": {
      requireGM();
      const novel = requireNovel();
      novel.session_zero_completed = true;
      state.saveNovel(novel);
      audit("complete_session_zero", {});
      return ok(`Session zero marked complete.`);
    }
    case "clone": {
      requireGM();
      const source = state.novels.get(args.source_slug);
      if (!source) return err("NOT_FOUND", `Source novel '${args.source_slug}' not found.`);
      const slug = fitSlug(deriveSlug(String(args.new_name)), DATA_DIR);
      // REQ-240 — refuse a clone onto an existing slug rather than silently
      // overwriting the target's save file.
      if (state.novels.has(slug) || fs.existsSync(path.join(DATA_DIR, "novels", `${slug}.json`))) {
        return err("STATE_CONFLICT", `Novel '${slug}' already exists.`);
      }
      const clone = JSON.parse(JSON.stringify(exportNovelJSON(source)));
      clone.slug = slug;
      clone.name = args.new_name;
      clone.metadata.created = new Date().toISOString();
      clone.metadata.modified = new Date().toISOString();
      // REQ-240a — the audit tier (log + archive) copies with the clone;
      // REQ-240b — trim_audit_sessions keeps only the most recent N sessions.
      clone.audit_log = state.trimAuditLogToSessions(
        source.audit_log.map((e) => ({ ...e })),
        args.trim_audit_sessions ?? 0,
      );
      clone.audit_archive = (source.audit_archive ?? []).map((s) => ({ ...s }));
      const novel = importNovelJSON(clone);
      state.novels.set(slug, novel);
      state.saveNovel(novel);
      return ok(`Cloned '${args.source_slug}' as '${slug}'.`);
    }
    case "branch": {
      requireGM();
      const source = state.novels.get(args.source_slug);
      if (!source) return err("NOT_FOUND", `Source novel '${args.source_slug}' not found.`);
      const slug = fitSlug(deriveSlug(String(args.new_name)), DATA_DIR);
      if (state.novels.has(slug) || fs.existsSync(path.join(DATA_DIR, "novels", `${slug}.json`))) {
        return err("STATE_CONFLICT", `Novel '${slug}' already exists.`);
      }
      const branch = JSON.parse(JSON.stringify(exportNovelJSON(source)));
      branch.slug = slug;
      branch.name = args.new_name;
      branch.metadata.created = new Date().toISOString();
      branch.metadata.modified = new Date().toISOString();
      // REQ-240a — a branch carries the source's audit tier like a clone.
      branch.audit_log = source.audit_log.map((e) => ({ ...e }));
      branch.audit_archive = (source.audit_archive ?? []).map((s) => ({ ...s }));
      // REQ-458 — share the source event log up to the branch point; the parent
      // Novel is never modified. REQ-459 — record parent and branch point.
      const lastOrdinal = source.event_log.length ? source.event_log[source.event_log.length - 1].ordinal : null;
      const branchPoint = args.from_event ?? lastOrdinal;
      branch.event_log = sliceThrough(source.event_log, branchPoint);
      branch.branch_lineage = { parent_slug: source.slug, branch_point: branchPoint };
      // REQ-458 — a branch cannot remember events it does not contain.
      branch.subjective_memory = (branch.subjective_memory ?? []).filter((r: any) =>
        r?.event_ordinal === null || r?.event_ordinal === undefined ||
        (branchPoint !== null && r.event_ordinal <= branchPoint));
      const novel = importNovelJSON(branch);
      state.novels.set(slug, novel);
      state.saveNovel(novel);
      return ok(`Branched '${args.source_slug}' as '${slug}' at event #${branchPoint ?? 0}.`);
    }
    case "save_context": {
      requireGM();
      const novel = requireNovel();
      const f = {
        current_scene: args.current_scene, immediate_situation: args.immediate_situation,
        pending_player_action: args.pending_player_action, short_term_plans: args.short_term_plans,
        long_term_plans: args.long_term_plans, player_goals: args.player_goals,
        ...deriveGmContextFields(novel),
        npc_dispositions: [...novel.npcs.values()].map(n => ({ name: n.name, disposition: n.disposition, location: n.location })),
        relationships: novel.relationships,
        // REQ-232c — only decision and bond entries are captured, newest last.
        story_context: novel.story_journal
          .filter(s => s.type === "decision" || s.type === "bond")
          .slice(-3)
          .map(s => s.entry),
        active_vows: novel.vows.filter(v => v.state === "active").map(v => ({ name: v.name, difficulty: v.difficulty, milestone_count: v.milestones })),
      };
      novel.gm_context = { ...novel.gm_context, ...f, saved_at: new Date().toISOString() };
      // REQ-403b — record only the beats the GM supplied (the derived context
      // fields are not narration and cannot be "committed" by a state tool).
      const suppliedBeats = ["current_scene", "immediate_situation", "pending_player_action", "short_term_plans", "long_term_plans", "player_goals"]
        .filter((key) => (args as any)[key] !== undefined);
      state.recordContextSave(novel, suppliedBeats);
      state.saveNovel(novel);
      return ok("Pause context saved.");
    }
    case "get_context": {
      const novel = requireNovel();
      return raw(JSON.stringify({
        gm_context: novel.gm_context,
        // REQ-232b — the complete resumption briefing includes the
        // badge_briefing prompt. Rendered read-only: no pacing advance and no
        // world-in-motion bookkeeping from a documented read tool.
        badge_briefing: composeBadgeBriefing(novel, { mutate: false }),
        novel_slug: novel.slug,
        scene: novel.scene_description,
        world_rooms: novel.world.rooms.size,
        npcs: novel.npcs.size,
        active_vows: novel.vows.filter(v => v.state === "active"),
      }, null, 2));
    }
    case "checkpoint_set": {
      requireGM();
      const novel = requireNovel();
      const snapshot = JSON.parse(JSON.stringify(exportNovelJSON(novel)));
      delete snapshot.audit_log;
      delete snapshot.audit_archive;
      delete snapshot.event_log;
      delete snapshot.perception_ledger;
      delete snapshot.subjective_memory;
      delete snapshot.checkpoints;
      // §7.7.0a — tool state and file metadata are outside the checkpoint
      // lifecycle; the state hash projection already ignores them.
      delete snapshot.undo_stacks;
      delete snapshot.redo_stacks;
      delete snapshot.metadata;
      // REQ-241b — record the capture ordinal and snapshot digest (REQ-601).
      novel.checkpoints.push({
        label: args.label,
        timestamp: new Date().toISOString(),
        ordinal: novel.event_log.length ? novel.event_log[novel.event_log.length - 1].ordinal : null,
        state_hash: stateHash(snapshot),
        state_hash_projection: STATE_HASH_PROJECTION_VERSION,
        state: snapshot,
      });
      // REQ-241b — when at the configured capacity, the oldest is discarded.
      const cpRaw = parseInt(process.env.TTRPG_MAX_CHECKPOINTS ?? "25", 10);
      const cpMax = Number.isNaN(cpRaw) ? 0 : cpRaw;
      if (cpMax > 0 && novel.checkpoints.length > cpMax) {
        novel.checkpoints.splice(0, novel.checkpoints.length - cpMax);
      }
      state.saveNovel(novel);
      return ok(`Checkpoint '${args.label}' saved.`);
    }
    case "checkpoint_list": {
      requireGM();
      const novel = requireNovel();
      return raw(JSON.stringify(novel.checkpoints.map(c => ({ label: c.label, timestamp: c.timestamp, ordinal: c.ordinal ?? null, state_hash: c.state_hash ?? null })), null, 2));
    }
    case "checkpoint_restore": {
      requireGM();
      const novel = requireNovel();
      if (novel.pending_workflow) return err("STATE_CONFLICT", "A workflow decision is pending. Resolve it with respond before starting a new one.");
      const cp = novel.checkpoints.find(c => c.label === args.label);
      if (!cp) return err("NOT_FOUND", `Checkpoint '${args.label}' not found.`);
      // REQ-241b/REQ-603 — refuse to restore a snapshot whose digest drifted.
      if (typeof cp.state_hash === "string" && stateHash(cp.state) !== cp.state_hash) {
        return err("STATE_CONFLICT", `Checkpoint '${args.label}' failed its state-hash check; refusing to restore.`);
      }
      const question = `Decision: restore_checkpoint:${args.label}
Question: Restore checkpoint "${args.label}"? This reverts the Novel to that snapshot.
Options: yes, cancel`;
      return raiseWorkflow(novel, {
        decision: `restore_checkpoint:${args.label}`,
        question,
        options: ["yes", "cancel"],
        payload: { label: args.label, state: cp.state, state_hash: cp.state_hash ?? null },
      });
    }
    case "checkpoint_remove": {
      requireGM();
      const novel = requireNovel();
      const idx = novel.checkpoints.findIndex(c => c.label === args.label);
      if (idx === -1) return err("NOT_FOUND", `Checkpoint '${args.label}' not found.`);
      novel.checkpoints.splice(idx, 1);
      state.saveNovel(novel);
      return ok(`Checkpoint '${args.label}' removed.`);
    }
    default:
      return err("INVALID_INPUT", `Unknown novel action '${args.action}'.`);
  }
});
}

export function registerManageArchiveTool(register: RegisterTool, ctx: ToolContext): void {
  const {
    err, pickParams, toolRegistry,
  } = ctx;

register("manage_archive", {
  title: "Novel Archive Management (export/import, clone, checkpoints)",
  description: "Export, import, archive, unarchive, clone, branch, and checkpoint Novel save files. export writes a file in json or markdown; share emits a portable full-scope json bundle with embedded adventure content; import writes Novel state and mode selects dry-run (validate only), merge (keep existing entries), or replace (discard current Novel state), while strict aborts on unresolved references. clone copies the whole Novel unless trim_audit_sessions keeps only recent sessions; branch starts from from_event (default latest); archive is reversible with unarchive; checkpoint_restore replaces the live Novel with the stored checkpoint and is itself undoable; checkpoint subscriptions persist. Use when: exporting or importing a Novel, archiving/unarchiving, cloning/branching, or managing checkpoints. Do NOT use when: creating, resuming, renaming, or ending a Novel — use manage_novel. Revert the most recent mutation with manage_history (action: undo); checkpoint_list is read-only.",
  inputSchema: {
    ...pickParams(MANAGE_NOVEL_SCHEMA, ["action", "slug", "source_slug", "new_name", "from_event", "format", "scope", "share", "data", "mode", "strict", "include_checkpoints", "trim_audit_sessions", "label"]),
    action: z.enum(MANAGE_NOVEL_SCHEMA_ACTIONS).describe("export, import, archive, unarchive, clone, branch, checkpoint_set, checkpoint_list, checkpoint_restore, checkpoint_remove."),
  },
}, async (args: any, extra: any) => {
  const target = toolRegistry.get("manage_novel");
  if (!target?.rawHandler) return err("STATE_CONFLICT", "manage_novel handler unavailable.");
  return target.rawHandler(args, extra);
});
}

export function registerManageArtifactTool(register: RegisterTool, ctx: ToolContext): void {
  const {
    DATA_DIR, forgetPacingSession, materializeEmbeddedAdventure, artifactDependencyError, artifactRegistry, bundleHashes, inboxSourcePath, isGmView, reloadPackagePrompts, rulesetSurface, audit, ok, err, raw, state, rulesets, server, } = ctx;

register("manage_artifact", {
  title: "Local Artifact Registry",
  description: "Manage the host registry of shareable artifacts — Novel packs, adventures, rulesets, and codex packs — exchanged offline through an inbox. list and verify are read-only. install copies a verified artifact into its kind directory and audits it; ruleset tools become callable after restart. remove is permanent (no undo), rebuilds ruleset prompts, and refuses while a Novel depends on it. install/remove need the GM badge and record a security event, and install refuses a hash/provenance mismatch, a mismatched slug, or an existing slug; slug names remove/verify and must match the artifact's slug on install (a pack without one adopts it). source is an inbox-relative file or package directory; location is GM-only. Use when: exchanging a world pack or ruleset between installations. Do NOT use when: installing a package built in-process — use manage_ruleset (action: install); importing state into the active Novel — use manage_archive (action: import).",
  inputSchema: {
    action: z.enum(["list", "install", "remove", "verify"]).describe("list, install, remove, or verify."),
    kind: z.enum(["novel", "adventure", "ruleset", "codex"]).optional().describe("Artifact kind; filters list and targets install/remove/verify."),
    source: z.string().optional().describe("Inbox-relative Novel pack (.json), adventure module (.md), ruleset package directory, or codex pack (.json) to install (install)."),
    slug: z.string().optional().describe("Artifact slug (remove/verify); on install it must match the artifact's own slug, and a pack without one adopts it."),
    integrity: z.enum(["verified", "unverified", "absent"]).optional().describe("Integrity filter: verified, unverified, or absent (list)."),
  },
}, async (args: any) => {
  switch (args.action) {
    case "list": {
      // REQ-620 — one registry scan; the kind/integrity filters narrow the
      // rendered list, while counts report the whole registry.
      const registry = artifactRegistry();
      let entries = registry;
      if (args.kind) entries = entries.filter((e) => e.kind === args.kind);
      if (args.integrity) entries = entries.filter((e) => e.integrity === args.integrity);
      // REQ-032 — absolute install paths are GM/Editor-only; a Player sees the
      // catalog but not the server filesystem layout.
      const showLocation = isGmView();
      return raw(JSON.stringify({
        counts: registryCounts(registry),
        artifacts: entries.map((e) => ({
          kind: e.kind, slug: e.slug, title: e.title, version: e.version,
          content_hash: e.content_hash, creator: e.creator, attribution: e.attribution,
          license: e.license, integrity: e.integrity,
          ...(showLocation ? { location: e.location } : {}),
        })),
      }, null, 2));
    }
    case "verify": {
      if (!args.kind || !args.slug) return err("INVALID_INPUT", "verify requires kind and slug.");
      const entry = artifactRegistry().find((e) => e.kind === args.kind && e.slug === args.slug);
      if (!entry) return err("NOT_FOUND", `No ${args.kind} artifact '${args.slug}' is installed.`);
      return raw(JSON.stringify({
        kind: entry.kind, slug: entry.slug, content_hash: entry.content_hash,
        integrity: entry.integrity,
        ...(isGmView() ? { location: entry.location } : {}),
      }, null, 2));
    }
    case "install": {
      requireGM();
      if (!args.kind || !args.source) return err("INVALID_INPUT", "install requires kind and source.");
      const kind = args.kind as ArtifactKind;
      const resolved = inboxSourcePath(String(args.source));
      if (!resolved) return err("INVALID_INPUT", `Source '${args.source}' resolves outside the exchange inbox ${resolveInboxDir(DATA_DIR)}.`);
      if (!fs.existsSync(resolved)) return err("NOT_FOUND", `Source '${args.source}' is not present in the exchange inbox ${resolveInboxDir(DATA_DIR)}.`);

      if (kind === "novel") {
        const file = resolved.endsWith(".json") ? resolved : `${resolved}.json`;
        if (!fs.existsSync(file)) return err("NOT_FOUND", `Novel pack '${args.source}' not found in the exchange inbox.`);
        let bundle: any;
        try { bundle = JSON.parse(fs.readFileSync(file, "utf-8")); } catch { return err("INVALID_INPUT", `Novel pack '${args.source}' is not valid JSON.`); }
        const payload = bundle?.novel ?? bundle;
        if (bundle?.integrity?.payload_hash) {
          const recomputed = bundleHashes(bundle, payload).payload_hash;
          if (recomputed !== bundle.integrity.payload_hash) {
            return err("STATE_CONFLICT", `Novel pack '${args.source}' payload hash mismatch. Expected ${bundle.integrity.payload_hash}, received ${recomputed}.`);
          }
        }
        if (bundle?.novel && typeof bundle.integrity?.state_hash === "string") {
          const recomputed = bundleHashes(bundle, payload).state_hash;
          if (recomputed !== bundle.integrity.state_hash) {
            return err("STATE_CONFLICT", `Novel pack '${args.source}' state hash mismatch. Expected ${bundle.integrity.state_hash}, received ${recomputed}.`);
          }
        }
        const novel = importNovelJSON(payload);
        let slug = String(novel.slug ?? args.slug ?? "");
        if (!slug) return err("INVALID_INPUT", "Novel pack has no slug; pass slug.");
        if (args.slug !== undefined && String(args.slug) !== slug) {
          return err("INVALID_INPUT", `slug '${args.slug}' does not match the pack slug '${slug}'.`);
        }
        if (!isSafeSlug(slug)) return err("INVALID_INPUT", `Novel slug '${slug}' must match ^[a-z0-9]+(?:-[a-z0-9]+)*$.`);
        // REQ-659 / §7.1a — an admitted slug is the pack's identity, so a slug
        // that cannot be a filename on Windows, or whose primary path would
        // overrun the ceiling, is refused rather than rewritten; rewriting would
        // leave the save file's slug diverging from its content (REQ-088h1).
        if (isReservedSlugStem(slug)) {
          return err("INVALID_INPUT", `Novel slug '${slug}' is a reserved device name; rename the pack before admission (REQ-659).`);
        }
        if (path.join(DATA_DIR, "novels", `${slug}.json`).length > SLUG_PATH_CEILING) {
          return err("INVALID_INPUT", `Novel slug '${slug}' would produce a state path over ${SLUG_PATH_CEILING} characters; shorten it before admission (REQ-659).`);
        }
        // REQ-621a — a bound ruleset must be installed before admission; the
        // Novel would refuse to resume otherwise.
        if (novel.ruleset && !rulesets.isInstalled(novel.ruleset)) {
          return err("STATE_CONFLICT", `Novel '${slug}' is bound to ruleset '${novel.ruleset}', which is not installed. Install it first with manage_artifact (action: install, kind: ruleset).`);
        }
        // REQ-621a — a duplicate slug is admitted under the first free suffix,
        // leaving the existing Novel untouched.
        const novelsDir = path.join(DATA_DIR, "novels");
        let target = resolveWithin(novelsDir, `${slug}.json`);
        if (!target) return err("INVALID_INPUT", `Novel slug '${slug}' resolves outside the novels directory.`);
        if (state.novels.has(slug) || fs.existsSync(target)) {
          const base = slug;
          let candidate = "";
          for (let n = 2; n <= 999; n++) {
            const next = `${base}-${n}`;
            const nextTarget = resolveWithin(novelsDir, `${next}.json`);
            if (nextTarget && !state.novels.has(next) && !fs.existsSync(nextTarget)) { candidate = next; target = nextTarget; break; }
          }
          if (!candidate) return err("STATE_CONFLICT", `Novel '${base}' has no free slug suffix.`);
          slug = candidate;
        }
        // REQ-621a — materialize an embedded adventure before writing the Novel.
        let adventureWarnings: string[] = [];
        if (bundle?.adventure) {
          try {
            const materialized = materializeEmbeddedAdventure(bundle.adventure);
            if (materialized) {
              novel.adventure_slug = materialized.slug;
              adventureWarnings = materialized.warnings;
            }
          } catch (e: any) {
            return err("STATE_CONFLICT", `Novel pack '${args.source}' blocked by embedded adventure: ${e.message}`);
          }
        }
        const declaredAdventures = Array.isArray(bundle?.manifest?.adventure_module_slugs) ? bundle.manifest.adventure_module_slugs.length : 0;
        if (declaredAdventures > 0 && bundle?.manifest?.adventures_embedded !== true && !bundle?.adventure) {
          adventureWarnings.push("[adventure-not-embedded] pack declares an adventure but carries no content; ask the sender to export with share: true (REQ-096m)");
        }
        novel.slug = slug;
        if (!novel.name) novel.name = slug;
        state.saveNovel(novel);
        state.hydrateNovelsFromDisk();
        audit("install_artifact", { kind, slug, content_hash: bundle?.integrity?.payload_hash ?? null });
        if (state.activeNovel) state.saveNovel(state.activeNovel);
        const warningSuffix = adventureWarnings.length ? `\n${adventureWarnings.map((w) => `- ${w}`).join("\n")}` : "";
        return ok(`Novel pack '${slug}' installed. It is available through manage_novel (action: list).${warningSuffix}`);
      }

      if (kind === "adventure") {
        const file = resolved.endsWith(".md") ? resolved : `${resolved}.md`;
        if (!fs.existsSync(file)) return err("NOT_FOUND", `Adventure module '${args.source}' not found in the exchange inbox.`);
        const content = fs.readFileSync(file, "utf-8");
        const { provenance, body } = parseAdventureProvenance(content);
        const checks = verifyAdventureProvenance(provenance ?? {}, body);
        if (checks.failures.length > 0) {
          return err("STATE_CONFLICT", `Adventure '${args.source}' provenance verification failed: ${checks.failures.join("; ")}.`);
        }
        const slug = path.basename(file).replace(/\.md$/, "");
        if (args.slug !== undefined && String(args.slug) !== slug) {
          return err("INVALID_INPUT", `slug '${args.slug}' does not match the module file slug '${slug}'.`);
        }
        if (!isSafeSlug(slug)) return err("INVALID_INPUT", `Adventure slug '${slug}' must match ^[a-z0-9]+(?:-[a-z0-9]+)*$.`);
        const target = resolveWithin(path.join(DATA_DIR, "adventures"), `${slug}.md`);
        if (!target) return err("INVALID_INPUT", `Adventure slug '${slug}' resolves outside the adventures directory.`);
        if (fs.existsSync(target)) return err("STATE_CONFLICT", `Adventure '${slug}' is already installed.`);
        fs.mkdirSync(path.dirname(target), { recursive: true });
        const tmp = `${target}.${process.pid}.tmp`;
        fs.writeFileSync(tmp, content);
        fs.renameSync(tmp, target);
        audit("install_artifact", { kind, slug, content_hash: provenance?.content_hash ?? null });
        if (state.activeNovel) state.saveNovel(state.activeNovel);
        return ok(`Adventure module '${slug}' installed.${provenance ? "" : " [WARNING] [provenance-absent]"}${checks.warnings.length ? ` Warnings: ${checks.warnings.join("; ")}` : ""}`);
      }

      if (kind === "codex") {
        // REQ-621 — a codex pack is the `holonovel.codex/1` export payload: the
        // slug is the file stem, the hash is over `{schema, entries}`, and a
        // duplicate slug is refused rather than suffixed.
        const file = resolved.endsWith(".json") ? resolved : `${resolved}.json`;
        if (!fs.existsSync(file)) return err("NOT_FOUND", `Codex pack '${args.source}' not found in the exchange inbox.`);
        let pack: any;
        try { pack = JSON.parse(fs.readFileSync(file, "utf-8")); } catch { return err("INVALID_INPUT", `Codex pack '${args.source}' is not valid JSON.`); }
        if (pack?.schema !== "holonovel.codex/1") {
          return err("INVALID_INPUT", `Codex pack '${args.source}' does not carry schema 'holonovel.codex/1'.`);
        }
        if (!Array.isArray(pack.entries) || pack.entries.length === 0) {
          return err("INVALID_INPUT", `Codex pack '${args.source}' carries no entries.`);
        }
        if (pack.entries.some((e: any) => !e || typeof e !== "object" || typeof e.id !== "string" || typeof e.kind !== "string")) {
          return err("INVALID_INPUT", `Codex pack '${args.source}' carries a malformed entry.`);
        }
        const provenance = pack.provenance;
        if (provenance !== undefined) {
          if (!provenance || typeof provenance !== "object" || Array.isArray(provenance)) {
            return err("INVALID_INPUT", `Codex pack '${args.source}' has a malformed provenance block.`);
          }
          for (const key of ["creator", "attribution", "license"] as const) {
            if (provenance[key] !== undefined && typeof provenance[key] !== "string") {
              return err("INVALID_INPUT", `Codex pack '${args.source}' has a non-string provenance ${key}.`);
            }
          }
        }
        const slug = path.basename(file).replace(/\.json$/, "");
        if (args.slug !== undefined && String(args.slug) !== slug) {
          return err("INVALID_INPUT", `slug '${args.slug}' does not match the pack file slug '${slug}'.`);
        }
        if (!isSafeSlug(slug)) return err("INVALID_INPUT", `Codex pack slug '${slug}' must match ^[a-z0-9]+(?:-[a-z0-9]+)*$.`);
        const declared = typeof pack.content_hash === "string" ? pack.content_hash : null;
        const recomputed = codexPackHash(pack.entries);
        if (declared !== null && declared !== recomputed) {
          return err("STATE_CONFLICT", `Codex pack '${slug}' content hash mismatch. Expected ${declared}, received ${recomputed}.`);
        }
        const codexDirPath = path.join(DATA_DIR, "codex");
        const target = resolveWithin(codexDirPath, `${slug}.json`);
        if (!target) return err("INVALID_INPUT", `Codex slug '${slug}' resolves outside the codex directory.`);
        if (fs.existsSync(target)) {
          return err("STATE_CONFLICT", `Codex pack '${slug}' is already installed. Remove it first with manage_artifact (action: remove, kind: codex, slug: ${slug}).`);
        }
        fs.mkdirSync(codexDirPath, { recursive: true });
        const tmp = `${target}.${process.pid}.tmp`;
        fs.writeFileSync(tmp, fs.readFileSync(file));
        fs.renameSync(tmp, target);
        audit("install_artifact", { kind, slug, content_hash: declared ?? recomputed });
        if (state.activeNovel) state.saveNovel(state.activeNovel);
        return ok(`Codex pack '${slug}' installed. It is available through manage_artifact (action: list, kind: codex).`);
      }

      const manifestPath = path.join(resolved, "manifest.json");
      if (!fs.existsSync(manifestPath)) return err("NOT_FOUND", `Ruleset package '${args.source}' has no manifest.json in the exchange inbox.`);
      let manifest: any;
      try { manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8")); } catch { return err("INVALID_INPUT", `Ruleset package '${args.source}' has an unreadable manifest.json.`); }
      const slug = String(manifest.slug ?? args.slug ?? "");
      if (!slug) return err("INVALID_INPUT", "Ruleset package manifest has no slug.");
      if (args.slug !== undefined && String(args.slug) !== slug) {
        return err("INVALID_INPUT", `slug '${args.slug}' does not match the package slug '${slug}'.`);
      }
      if (!isSafeSlug(slug)) return err("INVALID_INPUT", `Ruleset slug '${slug}' must match ^[a-z0-9]+(?:-[a-z0-9]+)*$.`);
      if (rulesets.isInstalled(slug)) return err("STATE_CONFLICT", `Ruleset '${slug}' is already installed.`);
      const read = (name: string): any => JSON.parse(fs.readFileSync(path.join(resolved, name), "utf-8"));
      try {
        const pkg = rulesets.installPackage(slug, {
          manifest,
          index: read("index.json"),
          model: read("model.json"),
          tools: read("tools.json"),
          resources: read("resources.json"),
          prompts: read("prompts.json"),
        });
        reloadPackagePrompts();
        audit("install_artifact", { kind, slug, content_hash: pkg.manifest.content_hash ?? null });
        if (state.activeNovel) state.saveNovel(state.activeNovel);
        return ok(`Ruleset package '${slug}' installed and hydrated.`);
      } catch (e: any) {
        return err("STATE_CONFLICT", e.message);
      }
    }
    case "remove": {
      requireGM();
      if (!args.kind || !args.slug) return err("INVALID_INPUT", "remove requires kind and slug.");
      const kind = args.kind as ArtifactKind;
      const slug = String(args.slug);
      if (!isSafeSlug(slug)) return err("INVALID_INPUT", `Artifact slug '${slug}' must match ^[a-z0-9]+(?:-[a-z0-9]+)*$.`);
      const dependency = artifactDependencyError(kind, slug);
      if (dependency) return err("STATE_CONFLICT", dependency);
      const entry = artifactRegistry().find((e) => e.kind === kind && e.slug === slug);
      if (!entry) return err("NOT_FOUND", `No ${kind} artifact '${slug}' is installed.`);
      if (kind === "ruleset") {
        if (!rulesets.isInstalled(slug)) return err("NOT_FOUND", `Ruleset '${slug}' is not installed.`);
        rulesets.removePackage(slug);
        // REQ-389c — mirror manage_ruleset remove: package resources and
        // prompts are deregistered immediately and clients are told.
        rulesetSurface.deregisterPackageResources(slug);
        reloadPackagePrompts();
        (server as any).sendPromptListChanged?.();
        (server as any).sendToolListChanged?.();
      } else if (kind === "adventure") {
        const target = resolveWithin(path.join(DATA_DIR, "adventures"), `${slug}.md`);
        if (!target) return err("INVALID_INPUT", `Adventure slug '${slug}' resolves outside the adventures directory.`);
        if (!fs.existsSync(target)) return err("STATE_CONFLICT", `Adventure '${slug}' is not installed in ${path.join(DATA_DIR, "adventures")}; remove the source copy instead.`);
        fs.unlinkSync(target);
      } else if (kind === "codex") {
        const codexDir = path.join(DATA_DIR, "codex");
        const target = resolveWithin(codexDir, `${slug}.json`);
        if (!target) return err("INVALID_INPUT", `Codex slug '${slug}' resolves outside the codex directory.`);
        if (!fs.existsSync(target)) return err("STATE_CONFLICT", `Codex pack '${slug}' is not installed in ${codexDir}.`);
        fs.unlinkSync(target);
      } else {
        const dir = path.join(DATA_DIR, "novels");
        const target = resolveWithin(dir, `${slug}.json`);
        if (!target) return err("INVALID_INPUT", `Novel slug '${slug}' resolves outside the novels directory.`);
        if (!fs.existsSync(target)) return err("STATE_CONFLICT", `Novel '${slug}' is not installed in ${dir}.`);
        fs.unlinkSync(target);
        for (const f of fs.readdirSync(dir)) {
          if (f.startsWith(`${slug}.json.bak`)) fs.unlinkSync(path.join(dir, f));
        }
        state.novels.delete(slug);
        state.forgetNovelPath(slug);
        forgetPacingSession(slug);
        if (state.activeNovel?.slug === slug) state.activeNovelId = null;
      }
      audit("remove_artifact", { kind, slug });
      if (state.activeNovel) state.saveNovel(state.activeNovel);
      return ok(`${kind === "novel" ? "Novel pack" : kind === "adventure" ? "Adventure module" : kind === "codex" ? "Codex pack" : "Ruleset package"} '${slug}' removed.`);
    }
    default:
      return err("INVALID_INPUT", `Unknown artifact action '${args.action}'. Valid actions: list, install, remove, verify.`);
  }
});
}
