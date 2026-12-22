// Lore, corpus, story, notes, and codex tool registrations — extracted verbatim
// from `src/index.ts` (entry-point split stage 10 / L3). Host helpers arrive
// through the shared `ToolContext`; each registration is called from its
// original index.ts site in original order.

import { z } from "zod";
import { withContext } from "../core/context.js";
import { withNoResultsReason } from "../core/empty-result.js";
import { summaryEntries } from "../core/enumeration.js";
import { formatEndingFindings, validateEndingNotes } from "../core/endings.js";
import { parseLoreCondition } from "../core/lore-condition.js";
import { getBadge, novelSnapshot, requireGM, requireNotObserver, requireNovel } from "../core/server.js";
import type { LoreEntry } from "../core/state.js";
import type { RegisterTool, ToolContext } from "./context.js";

const MANAGE_LORE_SCHEMA = {
    action: z.enum(["set", "update", "remove", "toggle", "group", "suggest", "list", "get", "export", "import", "set_secret", "reveal", "secret_list", "knowledge"]).describe("set, update, remove, toggle, group, suggest, list, get, export, import, set_secret, reveal, secret_list, or knowledge."),
    key: z.string().optional().describe("Lore key (set/update/remove/toggle/group/get)."),
    detail: z.boolean().optional().describe("Return full lore entries instead of summary entries (list)."),
    content: z.string().optional().describe("Lore content (set/update)."),
    triggers: z.array(z.string()).optional().describe("Optional recall triggers (set/update)."),
    badge_scope: z.enum(["game_master", "shared"]).optional().describe("game_master or shared (set/update)."),
    visibility: z.enum(["gm_only", "shared", "player_discovered"]).optional().describe("gm_only (default), shared, or player_discovered — Player read access (set/update; reveal sets player_discovered)."),
    priority: z.number().optional().describe("Optional priority (set/update)."),
    sticky: z.number().optional().describe("Optional sticky weight (set/update)."),
    group: z.string().nullable().optional().describe("Group name, or null to clear (set/update/group)."),
    world_target: z.string().optional().describe("Optional world-model target reference (set/set_secret)."),
    condition: z.string().optional().describe("Activation predicate: one comparison 'path op literal' over a closed scalar path — party.size, world.room, world.room_count, world.thing_count, countdown.<name>.remaining, countdown.<name>.total. Ordering is numeric-only and world.room is equality-only (case-insensitive). An unknown root, malformed path, or room ordering returns [INVALID_INPUT] listing the valid paths (set/update)."),
    constant: z.boolean().optional().describe("Always active regardless of triggers, sticky counter, world target, and condition; visibility, presence, and TTRPG_MAX_LORE_TOKENS still apply (set/update; default false)."),
    known_by: z.array(z.string()).optional().describe("Entity or faction ids that already know the secret (set_secret)."),
    entity_id: z.string().optional().describe("Entity or faction id to reveal to / whose knowledge to read (reveal/knowledge)."),
    format: z.string().optional().describe("Optional output format (export)."),
    data: z.string().optional().describe("JSON or Markdown lorebook data (import)."),
    mode: z.enum(["dry-run", "merge", "replace"]).optional().describe("dry-run, merge, or replace (import)."),
  };

// REQ-581 — the corpus_* actions were split to manage_corpus and their
// manage_lore tombstones are retired. The params live with the replacement tool.
const CORPUS_PARAMS = {
    corpus_title: z.string().optional().describe("Document title (corpus_register)."),
    corpus_body: z.string().optional().describe("Document reference text (corpus_register)."),
    corpus_domain: z.string().optional().describe("Knowledge domain (corpus_register/corpus_route/corpus_list)."),
    corpus_source_profile: z.string().optional().describe("Trusted source profile the domain is routed from (corpus_register; default manual)."),
    corpus_access_public: z.boolean().optional().describe("Whether every entity may consume it (corpus_register; default false)."),
    corpus_access_domains: z.array(z.string()).optional().describe("Knowledge domains granted access (corpus_register)."),
    corpus_grants: z.array(z.string()).optional().describe("Entity ids explicitly granted access (corpus_register)."),
    corpus_denies: z.array(z.string()).optional().describe("Entity ids explicitly denied access (corpus_register)."),
    corpus_document_id: z.string().optional().describe("Corpus document id (corpus_get/corpus_route/corpus_grant/corpus_deny/corpus_consume)."),
    corpus_entity_id: z.string().optional().describe("Entity acquiring or inspected (corpus_consume/corpus_acquisitions/corpus_access/corpus_grant/corpus_deny)."),
    corpus_mode: z.enum(["read", "research", "taught", "import"]).optional().describe("read, research, taught, or import (corpus_consume; default read)."),
    corpus_domains: z.array(z.string()).optional().describe("Knowledge domains the entity may access (corpus_access)."),
  };

// REQ-413 / REQ-581 — split the manage_lore surface. The original name remains
// callable for one minor version; this tool exposes the named subset.
const MANAGE_LORE_SCHEMA_ACTIONS = ["corpus_register", "corpus_list", "corpus_get", "corpus_route", "corpus_grant", "corpus_deny", "corpus_access", "corpus_consume", "corpus_acquisitions"] as const;

export function registerManageLoreTool(register: RegisterTool, ctx: ToolContext): void {
  const {
    INTERCHANGE_FORMATS, appendBoundaryWarning, appendPerceptionRecord, badgeCanSeeWisdom, capGuard, effectiveWisdomItems, emitEvent, enqueueWorldChange, loreVisible, resolveSecretHolder, mergeScopedArgs, wantsDetail, audit, ok, err, raw, state,
  } = ctx;

register("manage_lore", {
  title: "Lore Management (set/update/remove/list/import, secrets)",
  description: "Manage canonical shared world facts and secrets — not beliefs, external documents, or scratch notes. set upserts a keyed entry, merging supplied fields into an existing key; update requires an existing key and changes only supplied fields; set_secret, reveal, secret_list, and knowledge control Player-visible facts. import defaults to dry-run; merge overwrites colliding keys and keeps entries not in the import; replace clears first. Triggers fire on scene-text match; sticky counts scenes an entry stays active after its last match. visibility gates Player read access (gm_only default, shared, player_discovered). Mutations require GM/Editor, persist to the Novel, and are undoable; reads are read-only. Use when: creating, revising, removing, toggling, grouping, suggesting, listing, exporting, importing, or controlling knowledge. Do NOT use when: recording one entity's beliefs or perceptions — use manage_belief; storing scratch notes — use manage_note.",
  inputSchema: MANAGE_LORE_SCHEMA,
}, async (args: any) => {
  // REQ-581 — retired on manage_lore, but manage_corpus delegates to this
  // handler, so the dispatch stays for the replacement tool.
  if (typeof args.action === "string" && args.action.startsWith("corpus_")) return ctx.knowledgeTools().handleCorpusActions(mergeScopedArgs(args, "corpus"));
  switch (args.action) {
    case "set": {
      requireGM();
      const novel = requireNovel();
      novelSnapshot();
      const { key, content, triggers, badge_scope, priority, sticky, group, world_target, visibility, condition, constant } = args;
      if (condition !== undefined && String(condition).trim()) {
        const parsed = parseLoreCondition(String(condition));
        if ("error" in parsed) return err("INVALID_INPUT", parsed.error);
      }
      const existingLore = novel.lore.get(key);
      const entry: LoreEntry = {
        key,
        content: content ?? existingLore?.content,
        triggers: triggers ?? existingLore?.triggers ?? [],
        badge_scope: badge_scope ?? existingLore?.badge_scope ?? "game_master",
        priority: priority ?? existingLore?.priority ?? 0,
        sticky: sticky ?? existingLore?.sticky ?? 0,
        sticky_remaining: sticky ?? existingLore?.sticky_remaining ?? existingLore?.sticky ?? 0,
        enabled: existingLore?.enabled ?? true,
        group: group ?? existingLore?.group,
        world_target: world_target ?? existingLore?.world_target,
        // REQ-083d — a new entry without visibility defaults to gm_only.
        visibility: visibility ?? existingLore?.visibility ?? "gm_only",
        known_by: existingLore?.known_by ?? [],
        // REQ-083g/083h — both optional; an omitted update preserves the stored
        // value, and a new entry without either carries neither signal.
        condition: condition !== undefined
          ? (String(condition).trim() || undefined)
          : existingLore?.condition,
        constant: constant ?? existingLore?.constant ?? false,
      };
      // REQ-129b1 — lore cardinality applies to new entries; updates upsert.
      if (!novel.lore.has(key)) {
        const loreRefusal = capGuard("lore", novel.lore.size);
        if (loreRefusal) return loreRefusal;
      }
      novel.lore.set(key, entry);
      state.saveNovel(novel);
      audit("set_lore_entry", { key });
      emitEvent("lore_trigger", { key, active: true });
      return ok(appendBoundaryWarning(`Lore entry '${key}' created.`, novel, [content]));
    }
    case "update": {
      requireGM();
      const novel = requireNovel();
      novelSnapshot();
      const { key, content, triggers, badge_scope, priority, sticky, group, visibility, condition, constant } = args;
      const entry = novel.lore.get(key);
      if (!entry) return err("NOT_FOUND", `Lore entry '${key}' not found.`);
      if (condition !== undefined) {
        const text = String(condition).trim();
        if (text) {
          const parsed = parseLoreCondition(text);
          if ("error" in parsed) return err("INVALID_INPUT", parsed.error);
          entry.condition = text;
        } else {
          delete entry.condition;
        }
      }
      if (constant !== undefined) entry.constant = constant === true;
      if (content !== undefined) entry.content = content;
      if (triggers !== undefined) entry.triggers = triggers;
      if (badge_scope !== undefined) entry.badge_scope = badge_scope;
      if (visibility !== undefined) entry.visibility = visibility;
      if (priority !== undefined) entry.priority = priority;
      if (sticky !== undefined) { entry.sticky = sticky; entry.sticky_remaining = sticky; }
      if (group !== undefined) { if (group === null) delete entry.group; else entry.group = group; }
      state.saveNovel(novel);
      return ok(appendBoundaryWarning(`Lore entry '${key}' updated.`, novel, [content]));
    }
    case "remove": {
      requireGM();
      const novel = requireNovel();
      novelSnapshot();
      if (!novel.lore.has(args.key)) return err("NOT_FOUND", `Lore entry '${args.key}' not found.`);
      novel.lore.delete(args.key);
      state.saveNovel(novel);
      return ok(`Lore entry '${args.key}' removed.`);
    }
    case "toggle": {
      requireGM();
      const novel = requireNovel();
      novelSnapshot();
      const entry = novel.lore.get(args.key);
      if (!entry) return err("NOT_FOUND", `Lore entry '${args.key}' not found.`);
      entry.enabled = !entry.enabled;
      state.saveNovel(novel);
      return ok(`Lore entry '${args.key}' ${entry.enabled ? "enabled" : "disabled"}.`);
    }
    case "group": {
      requireGM();
      const novel = requireNovel();
      novelSnapshot();
      const entry = novel.lore.get(args.key);
      if (!entry) return err("NOT_FOUND", `Lore entry '${args.key}' not found.`);
      if (args.group === null || args.group === undefined) delete entry.group;
      else entry.group = args.group;
      state.saveNovel(novel);
      return ok(`Lore entry '${args.key}' group ${args.group ? `set to '${args.group}'` : "removed"}.`);
    }
    case "suggest": {
      requireNovel();
      const novel = requireNovel();
      // REQ-231/REQ-260 — only active, enabled lore templates are suggested.
      // REQ-083b — the GM sees every badge_scope; the Player excludes entries
      // scoped to the game_master badge. Rows carry the provenance fields the
      // REQ names (key, preview, triggers, confidence, source_url, scope).
      const isGM = getBadge() === "game_master" || getBadge() === "none";
      const templates = effectiveWisdomItems("lore_templates")
        .filter(badgeCanSeeWisdom)
        .filter((t: any) => isGM || (t.badge_scope ?? "shared") !== "game_master");
      const rows: Array<Record<string, unknown>> = templates.map((t: any) => ({
        key: t.key ?? null,
        content: String(t.content ?? "").slice(0, 120),
        triggers: t.triggers ?? [],
        confidence: t.confidence ?? "HIGH",
        source_url: t.source_url ?? "",
        badge_scope: t.badge_scope ?? "shared",
      }));
      // REQ-328a — world-targeted entries reachable from the current scene.
      const activeId = novel.active_entity_id;
      const actor: any = activeId ? (novel.entities.get(activeId) ?? novel.npcs.get(activeId)) : null;
      const room = String(actor?.current_room ?? novel.scene_location ?? "").toLowerCase();
      if (room) {
        for (const entry of novel.lore.values()) {
          if (!entry.world_target) continue;
          if (!loreVisible(entry, getBadge())) continue;
          const target = String(entry.world_target).toLowerCase();
          const reachable = room === target || room.includes(target) || target.includes(room);
          if (!reachable) continue;
          rows.push({ key: entry.key, content: entry.content.slice(0, 120), triggers: entry.triggers, confidence: "HIGH", source_url: `novel://lore/${entry.key}`, badge_scope: entry.badge_scope });
        }
      }
      if (rows.length === 0) return ok("No lore templates available (Ruleset Wisdom not loaded or module inactive).");
      return raw(JSON.stringify(rows.slice(0, 5), null, 2));
    }
    case "list": {
      const novel = requireNovel();
      const badge = getBadge();
      const isGM = badge === "game_master" || badge === "none";
      // REQ-445/REQ-083d — read access follows visibility; a GM-only entry is
      // invisible to the Player/observer badge and the listing carries no
      // GM-only content.
      const visible = [...novel.lore.values()].filter((e) => loreVisible(e, badge));
      if (visible.length === 0) {
        const reason = novel.lore.size > 0 ? "filtered_by_badge" : "empty_store";
        return withNoResultsReason(ok(novel.lore.size > 0 ? "No lore entries visible to this badge." : "No lore entries recorded."), "manage_lore.list", reason);
      }
      if (wantsDetail(args.detail)) {
        const rows = visible.map((e) => isGM ? e : { key: e.key, content: e.content, badge_scope: e.badge_scope, visibility: e.visibility, enabled: e.enabled });
        return raw(JSON.stringify(rows, null, 2));
      }
      return raw(JSON.stringify(summaryEntries("lore", visible), null, 2));
    }
    case "get": {
      const novel = requireNovel();
      const entry = novel.lore.get(args.key);
      // REQ-445/REQ-083d — an unreadable entry is indistinguishable from an
      // absent one under the Player/observer badge: the miss reveals no
      // existence.
      const badge = getBadge();
      if (!entry || !loreVisible(entry, badge)) {
        return err("NOT_FOUND", `Lore entry '${args.key}' not found.`);
      }
      return raw(JSON.stringify(entry, null, 2));
    }
    case "export": {
      requireGM();
      const novel = requireNovel();
      if (args.format && !INTERCHANGE_FORMATS.includes(args.format)) {
        return err("INVALID_INPUT", `Unsupported format '${args.format}'. Supported formats: ${INTERCHANGE_FORMATS.join(", ")}.`);
      }
      const entries = [...novel.lore.values()];
      if (args.format === "markdown") {
        let md = "# Lorebook\n\n";
        for (const e of entries) {
          md += `## ${e.key}\n${e.content}\n_triggers: ${e.triggers.join(", ")}_\n\n`;
        }
        return raw(md);
      }
      return raw(JSON.stringify(entries.map(e => ({
        key: e.key, content: e.content, triggers: e.triggers,
        badge_scope: e.badge_scope, visibility: e.visibility, known_by: e.known_by,
        priority: e.priority, sticky: e.sticky,
        enabled: e.enabled, group: e.group,
        condition: e.condition, constant: e.constant ?? false,
      })), null, 2));
    }
    case "import": {
      requireGM();
      const novel = requireNovel();
      const m = args.mode ?? "dry-run";
      try {
        const parsed = JSON.parse(args.data);
        if (!Array.isArray(parsed)) return err("INVALID_INPUT", "Expected an array of lore entries.");
        if (m === "dry-run") {
          return ok(`Dry-run: ${parsed.length} lore entries would be imported.`);
        }
        if (m === "replace") novel.lore.clear();
        const invalidConditions: string[] = [];
        for (const e of parsed) {
          // REQ-083g/D4 — an invalid condition imports with a warning and is
          // dropped; the entry itself still imports.
          let condition: string | undefined;
          if (typeof e.condition === "string" && e.condition.trim()) {
            if ("error" in parseLoreCondition(e.condition)) invalidConditions.push(String(e.key));
            else condition = e.condition.trim();
          }
          novel.lore.set(e.key, {
            key: e.key, content: e.content, triggers: e.triggers ?? [],
            badge_scope: e.badge_scope ?? "game_master",
            // REQ-083d/083f — an imported entry without visibility is gm_only.
            visibility: e.visibility ?? "gm_only",
            known_by: Array.isArray(e.known_by) ? e.known_by : [],
            priority: e.priority ?? 0,
            sticky: e.sticky ?? 0, sticky_remaining: e.sticky ?? 0,
            enabled: e.enabled ?? true, group: e.group,
            condition,
            constant: e.constant === true,
          });
        }
        state.saveNovel(novel);
        const warning = invalidConditions.length > 0
          ? `\n[WARNING] Invalid condition dropped on imported entries: ${invalidConditions.join(", ")}.`
          : "";
        return ok(`Imported ${parsed.length} lore entries (${m} mode).${warning}`);
      } catch {
        return err("INVALID_INPUT", "Could not parse lorebook data. Provide valid JSON array.");
      }
    }
    case "set_secret": {
      requireGM();
      const novel = requireNovel();
      if (novel.secrets.some(s => s.key === args.key)) return err("STATE_CONFLICT", `Secret '${args.key}' already exists.`);
      // REQ-234e — the secret may open with holders already recorded, so the
      // §11.2 rule 6 shared-secret case is authorable in one call.
      const holders: string[] = [];
      for (const holderId of args.known_by ?? []) {
        const holder = resolveSecretHolder(novel, holderId);
        if (!holder) return err("NOT_FOUND", `Secret holder '${holderId}' is not a registered entity or faction.`);
        if (!holders.includes(holder.id)) holders.push(holder.id);
      }
      novel.secrets.push({ key: args.key, content: args.content, triggers: args.triggers ?? [], badge_scope: args.badge_scope ?? "game_master", known_by: holders, world_target: args.world_target });
      state.saveNovel(novel);
      return ok(`Secret '${args.key}' created.`);
    }
    case "reveal": {
      requireGM();
      const novel = requireNovel();
      const secret = novel.secrets.find(s => s.key === args.key);
      if (!secret) {
        // REQ-083d/083f — reveal on a lore key marks the entry player-discovered
        // and records the recipient as a knower for the presence gate. The lore
        // branch stays entity-scoped: a lore entry's player discovery is bound to
        // a character, not to a faction.
        const loreEntry = novel.lore.get(args.key);
        if (!loreEntry) return err("NOT_FOUND", `Secret or lore entry '${args.key}' not found.`);
        if (!novel.entities.has(args.entity_id)) return err("NOT_FOUND", `Entity '${args.entity_id}' not found.`);
        loreEntry.visibility = "player_discovered";
        if (!loreEntry.known_by.includes(args.entity_id)) loreEntry.known_by.push(args.entity_id);
        state.saveNovel(novel);
        return ok(`Lore entry '${args.key}' revealed to '${args.entity_id}'.`);
      }
      // REQ-234c — the secret's target may be an entity or a faction.
      const holder = resolveSecretHolder(novel, args.entity_id);
      if (!holder) return err("NOT_FOUND", `Entity or faction '${args.entity_id}' not found.`);
      if (!secret.known_by.includes(holder.id)) secret.known_by.push(holder.id);
      // REQ-233a1 — a secret revelation is a connected change.
      enqueueWorldChange(novel, "secret", `Secret '${secret.key}' revealed to '${holder.id}'.`, [holder.id]);
      // REQ-595 — an explicit reveal is a `told` perception for the recipient.
      // The perception ledger is entity-scoped, so a faction holder records the
      // world change only: a faction has no perception stream to write to.
      if (holder.kind === "entity") {
        const recipient = novel.entities.get(holder.id);
        const summary = `Secret '${secret.key}' revealed`;
        if (!novel.perception_ledger.some((p) => p.entity_id === holder.id && p.witness === "told" && p.summary === summary)) {
          appendPerceptionRecord(novel, {
            entity_id: holder.id,
            event_ordinal: novel.event_log.length ? novel.event_log[novel.event_log.length - 1].ordinal : null,
            kind: "message",
            summary,
            witness: "told",
            sense: "telling",
            source_entity: "game_master",
            room_id: recipient?.current_room ?? null,
            confidence: 0.8,
          });
        }
      }
      state.saveNovel(novel);
      return ok(`Secret '${args.key}' revealed to '${holder.id}'.`);
    }
    case "secret_list": {
      requireGM();
      const novel = requireNovel();
      if (novel.secrets.length === 0) return withNoResultsReason(ok("No secrets recorded."), "manage_lore.secret_list", "empty_store");
      return raw(JSON.stringify(novel.secrets.map(s => ({ key: s.key, content: s.content, known_by: s.known_by, badge_scope: s.badge_scope })), null, 2));
    }
    case "knowledge": {
      requireGM();
      const novel = requireNovel();
      // REQ-234c — faction ids are accepted alongside entity ids.
      const holder = resolveSecretHolder(novel, args.entity_id);
      if (!holder) return err("NOT_FOUND", `Entity or faction '${args.entity_id}' not found.`);
      const known = novel.secrets.filter(s => s.known_by.includes(holder.id));
      if (args.key) {
        const s = known.find(s => s.key === args.key);
        return raw(JSON.stringify(s ?? { key: args.key, known: false }));
      }
      return raw(JSON.stringify(known.map(s => ({ key: s.key, content: s.content }))));
    }
    default:
      return err("INVALID_INPUT", `Unknown lore action '${args.action}'. Valid actions: set, update, remove, toggle, group, suggest, list, get, export, import, set_secret, reveal, secret_list, knowledge.`);
  }
});
}

export function registerManageCorpusTool(register: RegisterTool, ctx: ToolContext): void {
  const {
    pickParams, toolRegistry, err,
  } = ctx;

register("manage_corpus", {
  title: "Knowledge Corpus",
  description: "Manage external documents and their access state — not Novel lore, beliefs, or derived indexes. corpus_register indexes a document with optional access_public, access_domains, grants, and denies; route derives its domain from a trusted source profile; grant and deny add per-entity decisions, and an explicit deny overrides public, grant, and domain access; access sets an entity's domain profile; consume records a read. Mutating actions persist access state and are audited; list, get, and acquisitions are read-only. Corpus access mutations are undoable; consumption records are append-only. Use when: registering, listing, reading, routing, granting/denying access, consuming, or inspecting acquisitions of corpus documents. Do NOT use when: writing Novel lore entries or secrets — use manage_lore; ranking derived text or traversing the knowledge graph — use manage_knowledge.",
  inputSchema: {
    ...pickParams(MANAGE_LORE_SCHEMA, ["action"]),
    ...CORPUS_PARAMS,
    action: z.enum(MANAGE_LORE_SCHEMA_ACTIONS).describe("corpus_register, corpus_list, corpus_get, corpus_route, corpus_grant, corpus_deny, corpus_access, corpus_consume, corpus_acquisitions."),
  },
}, async (args: any, extra: any) => {
  const target = toolRegistry.get("manage_lore");
  if (!target?.rawHandler) return err("STATE_CONFLICT", "manage_lore handler unavailable.");
  return target.rawHandler(args, extra);
});
}

export function registerManageStoryTool(register: RegisterTool, ctx: ToolContext): void {
  const {
    capGuard, turnHandles, recordEvent, wantsDetail, audit, ok, err, raw, state,
  } = ctx;

register("manage_story", {
  title: "Story Journal Management",
  description: "Manage the story journal — typed narrative memories (decision, moment, revelation, bond, consequence). record requires the turn_handle minted by take_turn, appends an entry, and consumes the handle on success; update edits a mutable entry; decision and consequence entries are immutable and refuse update or promotion; remove deletes an entry by index; promote copies an entry into lore under a derived or supplied key. list filters by type and paginates with offset and limit, returning previews unless detail is set. Mutations require the GM or Editor badge, persist to the Novel, and are undoable via manage_history (action: undo); list is read-only. Use when: recording, editing, removing, listing, or promoting story beats. Do NOT use when: recording a durable world fact — use manage_lore (action: set).",
  inputSchema: {
    action: z.enum(["record", "update", "remove", "list", "promote"]).describe("record, update, remove, list, or promote."),
    type: z.enum(["decision", "moment", "revelation", "bond", "consequence"]).optional().describe("Story entry type (record/update)."),
    entry: z.string().optional().describe("Story entry text (record/update)."),
    index: z.number().min(0).optional().describe("Story entry index (update/remove/promote)."),
    filter: z.enum(["decision", "moment", "revelation", "bond", "consequence"]).optional().describe("Optional type filter (list)."),
    offset: z.number().min(0).optional().describe("Optional pagination offset (list)."),
    limit: z.number().min(0).optional().describe("Optional page size (list)."),
    key: z.string().optional().describe("Optional lore key (promote)."),
    detail: z.boolean().optional().describe("Return full entries instead of previews (list)."),
    turn_handle: z.string().optional().describe("Turn handle minted by take_turn (required for record); consumed on success."),
  },
}, async (args: any) => {
  switch (args.action) {
    case "record": {
      requireGM();
      const novel = requireNovel();
      // REQ-574 — a story record is coupled to a taken turn: the handle is
      // required, single-use, and consumed only after the record commits.
      if (typeof args.turn_handle !== "string" || args.turn_handle.length === 0) {
        return err("STATE_CONFLICT", "manage_story (action: record) requires the turn_handle minted by take_turn. Next: take_turn.");
      }
      if (!turnHandles.has(args.turn_handle)) {
        return err("STATE_CONFLICT", "Unknown or expired turn_handle. Next: take_turn.");
      }
      const { type, entry } = args;
      // REQ-129b1 — story journal cardinality refusal.
      const storyRefusal = capGuard("story", novel.story_journal.length);
      if (storyRefusal) return storyRefusal;
      novelSnapshot();
      const index = novel.story_journal.length;
      // REQ-331 — story journal-world coupling. Prefer the active entity's
      // actual room; an empty location must not match the first room (the
      // `includes("")` trap).
      const activeId = novel.active_entity_id;
      const activeRoom = (activeId ? novel.entities.get(activeId)?.current_room : null) ?? novel.scene_location ?? "";
      const sceneLoc = String(activeRoom).trim();
      const matchRoom = sceneLoc
        ? [...novel.world.rooms.values()].find((r) => sceneLoc.toLowerCase().includes(r.name.toLowerCase()) || r.name.toLowerCase().includes(sceneLoc.toLowerCase()))
        : undefined;
      const roomId = matchRoom ? matchRoom.name.toLowerCase() : undefined;
      novel.story_journal.push({
        index, type, entry,
        scene_anchor: novel.scene_description?.substring(0, 80) ?? "",
        entity_ids: activeId ? [activeId] : [...(novel.characters_present_ids ?? [])],
        timestamp: new Date().toISOString(),
        room_id: roomId,
      });
      state.recordMutation(novel, "record_story", "journal");
      // REQ-455 — a journal moment is an observation that enters play.
      recordEvent("story", `${type}: ${entry}`, "game_master");
      state.saveNovel(novel);
      turnHandles.delete(args.turn_handle);
      return ok(`Story entry #${index} recorded (${type}).`);
    }
    case "update": {
      requireGM();
      const novel = requireNovel();
      const { index, type, entry } = args;
      if (index >= novel.story_journal.length) return err("NOT_FOUND", `Story entry #${index} not found.`);
      const story = novel.story_journal[index];
      if (story.type === "decision" || story.type === "consequence") return err("STATE_CONFLICT", `${story.type} entries are immutable.`);
      novelSnapshot();
      if (type) story.type = type;
      if (entry) story.entry = entry;
      state.saveNovel(novel);
      return ok(`Story entry #${index} updated.`);
    }
    case "remove": {
      requireGM();
      const novel = requireNovel();
      if (args.index >= novel.story_journal.length) return err("NOT_FOUND", `Story entry #${args.index} not found.`);
      novelSnapshot();
      novel.story_journal.splice(args.index, 1);
      state.saveNovel(novel);
      return ok(`Story entry #${args.index} removed.`);
    }
    case "list": {
      requireGM();
      const novel = requireNovel();
      let entries = [...novel.story_journal];
      if (args.filter) entries = entries.filter(e => e.type === args.filter);
      if (args.offset) entries = entries.slice(args.offset);
      if (args.limit) entries = entries.slice(0, args.limit);
      if (entries.length === 0) return withNoResultsReason(ok("No story journal entries found."), "manage_story.list", "empty_store");
      // REQ-246a / §7.6 — TTRPG_STORY_JOURNAL_DISPLAY=full forces the full view.
      if (wantsDetail(args.detail) || (process.env.TTRPG_STORY_JOURNAL_DISPLAY ?? "summary") === "full") {
        return raw(JSON.stringify(entries, null, 2));
      }
      return raw(JSON.stringify(entries.map(e => ({ type: e.type, timestamp: e.timestamp, room: (e as any).room_id ?? null, preview: (e.entry ?? "").substring(0, 120) })), null, 2));
    }
    case "promote": {
      requireGM();
      const novel = requireNovel();
      const entry = novel.story_journal[args.index];
      if (!entry) return err("NOT_FOUND", `Story journal entry ${args.index} not found.`);
      if (entry.type === "decision" || entry.type === "consequence") {
        return err("RULE_VIOLATION", `A ${entry.type} entry is immutable and cannot be promoted.`);
      }
      const derivedKey = entry.entry.toLowerCase().split(/\s+/).slice(0, 6).join("-").replace(/[^a-z0-9-]/g, "").replace(/-+/g, "-").replace(/^-+|-+$/g, "");
      const targetKey = args.key ?? (derivedKey || "promoted");
      if (novel.lore.has(targetKey)) {
        return err("STATE_CONFLICT", `Lore entry '${targetKey}' already exists. Corrective action: supply a distinct key parameter.`);
      }
      novelSnapshot();
      novel.lore.set(targetKey, {
        key: targetKey, content: entry.entry,
        triggers: (entry.entry.match(/[A-Z][a-z]+/g) ?? []).slice(0, 5).map((w: string) => w.toLowerCase()),
        badge_scope: "game_master", priority: 0, sticky: 0, sticky_remaining: 0, enabled: true,
        visibility: "gm_only", known_by: [],
        source: `story_journal:${args.index}`,
      });
      state.recordMutation(novel, "promote_story_to_lore", "journal");
      state.saveNovel(novel);
      audit("promote_story_to_lore", { index: args.index, key: targetKey, type: entry.type });
      return ok(`Story journal entry ${args.index} promoted to lore entry '${targetKey}'.`);
    }
    default:
      return err("INVALID_INPUT", `Unknown story action '${args.action}'. Valid actions: record, update, remove, list, promote.`);
  }
});
}

export function registerManageNoteTool(register: RegisterTool, ctx: ToolContext): void {
  const {
    wantsDetail, ok, err, raw, state,
  } = ctx;

register("manage_note", {
  title: "Note Management",
  description: "Manage Novel-scoped scratch notes — not durable lore, external documents, or derived indexes. Notes are badge-scoped to game_master (default), player, or shared; set replaces the note content; badge_scope defaults to game_master and controls which badge can read it; remove deletes one note, and the Player badge cannot remove a game_master note; list hides game_master notes from non-GM badges. set_server stores a GM-only server-level note with an optional narrative_tag; remove_server deletes it; list_server returns summaries unless detail is set. Novel note mutations persist, are audited, and are undoable; server-level notes are not covered by Novel undo. Use when: storing scratch state the caller will reuse. Do NOT use when: recording durable world facts — use manage_lore (action: set); handling external documents — use manage_corpus; ranking derived text — use manage_knowledge.",
  inputSchema: {
    action: z.enum(["set", "remove", "list", "set_server", "remove_server", "list_server"]).describe("set, remove, list, set_server, remove_server, or list_server."),
    detail: z.boolean().optional().describe("Return full server notes instead of summary entries (list_server)."),
    key: z.string().optional().describe("The note key (set/remove/set_server/remove_server)."),
    content: z.string().optional().describe("The note content (set/set_server)."),
    badge_scope: z.enum(["game_master", "player", "shared"]).optional().describe("game_master, player, or shared (set)."),
    narrative_tag: z.enum(["campaign_bible", "house_rules", "lore_seed", "session_reminder"]).optional().describe("Optional narrative tag (set_server)."),
  },
}, async (args: any) => {
  switch (args.action) {
    case "set": {
      requireNotObserver();
      const novel = requireNovel();
      const existing = novel.notes.find(n => n.key === args.key);
      const scope = args.badge_scope ?? existing?.badge_scope ?? "game_master";
      if (novel.badge === "player" && scope === "game_master") {
        return err("FORBIDDEN", "The Player badge cannot write a game_master-scoped note.");
      }
      if (existing) {
        if (novel.badge === "player" && existing.badge_scope === "game_master") {
          return err("FORBIDDEN", "The Player badge cannot modify a game_master-scoped note.");
        }
      }
      if (args.key === "endings" || args.key === "ending_contract") {
        const incoming = { key: args.key, content: args.content ?? existing?.content, badge_scope: scope };
        const prospective = novel.notes.map(n => ({ ...n }));
        const idx = prospective.findIndex(n => n.key === args.key);
        if (idx === -1) prospective.push(incoming);
        else prospective[idx] = incoming;
        const findings = validateEndingNotes(prospective);
        const invalid = findings.filter(f => f.class === "ending_declaration_invalid");
        if (invalid.length > 0) {
          return err("INVALID_INPUT", `Ending declaration validation failed:\n${formatEndingFindings(invalid)}`);
        }
        const unbacked = findings.filter(f => f.class === "ending_contract_unbacked");
        if (unbacked.length > 0) {
          return err("STATE_CONFLICT", `Ending contract validation failed:\n${formatEndingFindings(unbacked)}`);
        }
      }
      novelSnapshot();
      if (existing) {
        existing.content = args.content ?? existing.content;
        existing.badge_scope = scope;
      } else {
        novel.notes.push({ key: args.key, content: args.content, badge_scope: scope });
      }
      state.recordMutation(novel, "set_note", "note");
      state.saveNovel(novel);
      return ok(`Note '${args.key}' set.`);
    }
    case "remove": {
      requireNotObserver();
      const novel = requireNovel();
      const idx = novel.notes.findIndex(n => n.key === args.key);
      if (idx === -1) return err("NOT_FOUND", `Note '${args.key}' not found.`);
      const note = novel.notes[idx];
      if (novel.badge === "player" && note.badge_scope === "game_master") {
        return err("FORBIDDEN", "The Player badge cannot remove a game_master-scoped note.");
      }
      novelSnapshot();
      novel.notes.splice(idx, 1);
      state.recordMutation(novel, "remove_note", "note");
      state.saveNovel(novel);
      return ok(`Note '${args.key}' removed.`);
    }
    case "list": {
      const novel = requireNovel();
      const badge = novel.badge;
      const filtered = badge === "game_master" || badge === "none" ? novel.notes
        : novel.notes.filter(n => n.badge_scope !== "game_master");
      if (filtered.length === 0) return withNoResultsReason(ok("No notes found."), "manage_note.list", "empty_store");
      return raw(JSON.stringify(filtered.map(n => ({ key: n.key, badge_scope: n.badge_scope, preview: n.content.substring(0, 100) })), null, 2));
    }
    case "set_server": {
      requireGM();
      state.serverNotes.set(args.key, { content: args.content, narrative_tag: args.narrative_tag });
      state.saveServerNotes();
      return ok(`Server note '${args.key}' set.`);
    }
    case "remove_server": {
      requireGM();
      if (!state.serverNotes.has(args.key)) return err("NOT_FOUND", `Server note '${args.key}' not found.`);
      state.serverNotes.delete(args.key);
      state.saveServerNotes();
      return ok(`Server note '${args.key}' removed.`);
    }
    case "list_server": {
      requireGM();
      if (state.serverNotes.size === 0) return withNoResultsReason(ok("No server notes found."), "manage_note.list_server", "empty_store");
      if (wantsDetail(args.detail)) {
        const notes = Object.fromEntries(state.serverNotes);
        return raw(JSON.stringify(notes, null, 2));
      }
      const rows = [...state.serverNotes.entries()].map(([key, note]) => ({ key, ...note }));
      return raw(JSON.stringify(summaryEntries("server_note", rows), null, 2));
    }
    default:
      return err("INVALID_INPUT", `Unknown note action '${args.action}'. Valid actions: set, remove, list, set_server, remove_server, list_server.`);
  }
});
}

export function registerManageCodexTool(register: RegisterTool, ctx: ToolContext): void {
  const {
    codexEntryId, codexImportPrecheck, contextFor, materializeCodexEntry, putCodexEntry, audit, ok, err, raw, state,
  } = ctx;

register("manage_codex", {
  title: "Codex Library Management",
  description: "Manage the server-level library of reusable, cross-Novel content — stored entries, not generated synthesis or Novel-scoped lore. Entries cover NPCs, characters, scenes, encounters, lore, factions, rooms, things, templates, voice profiles, and adventures; they persist to `.holonovel-state/codex.json`, survive restarts; imports into an active Novel are audited. Requires the Editor or Game Master badge; reads are not badge-filtered. With no Novel active, the codex is the default store; `import`/`capture` need an active Novel. `set` needs `kind` + `name` (the id derives from them); merge=true shallow-merges content. `export` emits the library, or a `kind`/`id` selection, as one deterministic payload. Revert the most recent mutation with manage_history (action: undo). Use when: storing reusable content, enumerating/reading/deleting it, or taking the library with you. Do NOT use when: storing Novel-scoped content — use manage_lore (action: set) or manage_note (action: set).",
  inputSchema: {
    action: z.enum(["set", "list", "get", "capture", "import", "export", "delete"]).describe("set (create/update), list, get, capture (Novel artifact per kind), import (into active Novel), export (the library as one interchange payload), or delete."),
    context: z.enum(["novel", "codex", "roster", "reference"]).optional().describe("Which store to act on: the codex answers set/list/get/export/delete; capture and import need an active Novel."),
    kind: z.string().optional().describe("Entry kind (for set/list/capture)."),
    name: z.string().optional().describe("Entry name (for set)."),
    entry_id: z.string().optional().describe("Entry identifier (for get/import/delete); alias of `id`."),
    id: z.union([z.string(), z.array(z.string())]).optional().describe("Entry identifier or array of identifiers (for import/get/delete)."),
    content: z.any().optional().describe("Entry content (for set); when omitted on an existing entry, the stored content is preserved."),
    description: z.string().optional().describe("Optional description (for set)."),
    tags: z.array(z.string()).optional().describe("Optional tags (for set)."),
    merge: z.boolean().optional().describe("For set: when true and the entry exists, shallow-merge the provided content into the stored content instead of replacing it."),
    entity_id: z.string().optional().describe("Entity whose voice to capture (for capture, voice_profile kind)."),
    source_id: z.string().optional().describe("Novel artifact key/name/entity id to capture (for capture). Defaults per kind."),
    update_source: z.boolean().optional().describe("When true, update the source Codex entry in place (for capture)."),
    ruleset: z.string().optional().describe("Ruleset slug (for set/list); set defaults to the active Novel's scope, list returns matching plus untagged entries."),
  },
}, async (args: any) => {
  switch (args.action) {
    case "set": {
      requireGM();
      const { kind, name, content, description, tags, merge } = args;
      if (!kind || !name) return err("INVALID_INPUT", "manage_codex (action: set) requires kind and name; the entry id derives from them. Corrective action: supply both, or use action: get/import with an existing id.");
      const id = codexEntryId(String(kind), String(name));
      const now = new Date().toISOString();
      const existing = state.codex.get(id);
      const mergedContent = (merge && content && typeof content === "object" && existing?.content && typeof existing.content === "object")
        ? { ...existing.content, ...content }
        : (content ?? existing?.content);
      // REQ-387a — default the scope to the active Novel's ruleset (or null
      // when none is active); an explicit `ruleset` overrides.
      const entryRuleset = args.ruleset !== undefined
        ? args.ruleset
        : (existing?.ruleset ?? state.activeNovel?.ruleset ?? null);
      const entry: any = {
        id,
        kind,
        name,
        content: mergedContent,
        description: description ?? existing?.description,
        tags: tags ?? existing?.tags ?? [],
        imported_at: existing?.imported_at ?? now,
        codex_modified_at: now,
        ruleset: entryRuleset,
      };
      putCodexEntry(entry);
      return withContext(ok(`Codex entry '${id}' stored.`), contextFor("manage_codex", "set"));
    }
    case "list": {
      requireGM();
      let entries = [...state.codex.values()];
      if (args.kind) entries = entries.filter((e: any) => e.kind === args.kind);
      // REQ-387a — a ruleset filter returns matching entries plus untagged
      // (null) ones, so shared library content stays visible.
      if (args.ruleset) entries = entries.filter((e: any) => !e.ruleset || e.ruleset === args.ruleset);
      if (entries.length === 0) return withContext(withNoResultsReason(raw(JSON.stringify([])), "manage_codex.list", "empty_store"), contextFor("manage_codex", "list"), { textBlock: false });
      return withContext(raw(JSON.stringify(entries.map((e: any) => ({ id: e.id, kind: e.kind, name: e.name, tags: e.tags, ruleset: e.ruleset ?? null })), null, 2)), contextFor("manage_codex", "list"), { textBlock: false });
    }
    case "get": {
      requireGM();
      const entryId = args.id ?? args.entry_id;
      const entry = state.codex.get(entryId);
      if (!entry) return err("NOT_FOUND", `Codex entry '${entryId}' not found.`);
      return withContext(raw(JSON.stringify(entry, null, 2)), contextFor("manage_codex", "get"), { textBlock: false });
    }
    case "export": {
      // REQ-321o / REQ-660 — preparation leaves the server: the codex exports
      // as one deterministic interchange payload, with no Novel active.
      requireGM();
      const ids = args.id === undefined ? null : (Array.isArray(args.id) ? args.id : [args.id]);
      if (ids) {
        const missing = ids.filter((id: string) => !state.codex.has(id));
        if (missing.length > 0) {
          return err("NOT_FOUND", `Codex export found no entry for: ${missing.join(", ")}. Corrective action: call manage_codex (action: list) for available ids.`);
        }
      }
      let entries = [...state.codex.values()];
      if (args.kind) entries = entries.filter((e: any) => e.kind === args.kind);
      if (ids) entries = entries.filter((e: any) => ids.includes(e.id));
      entries.sort((a: any, b: any) => String(a.id).localeCompare(String(b.id)));
      return withContext(raw(JSON.stringify({ schema: "holonovel.codex/1", entries }, null, 2)), contextFor("manage_codex", "export"), { textBlock: false });
    }
    case "capture": {
      // REQ-321n — general capture: pull a Novel artifact into the Codex as an
      // entry of `kind`. `voice_profile` (REQ-347a) and `adventure` (REQ-321g)
      // are two of the supported kinds. When `update_source` is true the source
      // Codex entry (located via provenance, REQ-321h/i) is updated in place.
      requireGM();
      const novel = requireNovel();
      const kind = String(args.kind ?? "voice_profile");
      const sourceId = String(args.source_id ?? args.entity_id ?? "");
      const now = new Date().toISOString();
      const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
      const captured: { id: string; name: string; content: any; codexSource?: any } = { id: "", name: "", content: null };
      let found = false;

      switch (kind) {
        case "npc": {
          const hit = [...novel.npcs.entries()].find(([id, n]) => id.toLowerCase() === sourceId.toLowerCase() || n.name.toLowerCase() === sourceId.toLowerCase());
          if (hit) { captured.id = `npc_${slugify(hit[1].name)}`; captured.name = hit[1].name; captured.content = { ...hit[1] }; captured.codexSource = hit[1].codex_source; found = true; }
          break;
        }
        case "character": {
          const hit = [...novel.entities.entries()].find(([id, e]) => id.toLowerCase() === sourceId.toLowerCase() || e.name.toLowerCase() === sourceId.toLowerCase());
          if (hit) { captured.id = `character_${slugify(hit[1].name)}`; captured.name = hit[1].name; captured.content = { ...hit[1] }; captured.codexSource = hit[1].codex_source; found = true; }
          break;
        }
        case "scene": {
          captured.id = `scene_${slugify((novel.scene_description || "current").slice(0, 32))}`;
          captured.name = novel.scene_description.slice(0, 48) || "Current scene";
          captured.content = { description: novel.scene_description, location: novel.scene_location, time_of_day: novel.scene_time_of_day, atmosphere: novel.scene_atmosphere, beat: novel.scene_beat, type: novel.scene_type };
          found = true;
          break;
        }
        case "encounter": {
          if (novel.combat) { captured.id = `encounter_${slugify(novel.slug)}`; captured.name = `Encounter in ${novel.name}`; captured.content = { ...novel.combat }; found = true; }
          break;
        }
        case "lore_entry": {
          const hit = [...novel.lore.entries()].find(([k]) => k.toLowerCase() === sourceId.toLowerCase());
          if (hit) { captured.id = `lore_entry_${slugify(hit[0])}`; captured.name = hit[0]; captured.content = { ...hit[1] }; found = true; }
          break;
        }
        case "faction": {
          const f = novel.factions.find((x) => x.id.toLowerCase() === sourceId.toLowerCase() || x.name.toLowerCase() === sourceId.toLowerCase());
          if (f) { captured.id = `faction_${slugify(f.name)}`; captured.name = f.name; captured.content = { ...f }; found = true; }
          break;
        }
        case "countdown": {
          const hit = [...novel.countdowns.entries()].find(([k, c]) => k.toLowerCase() === sourceId.toLowerCase() || c.name.toLowerCase() === sourceId.toLowerCase());
          if (hit) { captured.id = `countdown_${slugify(hit[1].name)}`; captured.name = hit[1].name; captured.content = { ...hit[1] }; found = true; }
          break;
        }
        case "room": {
          const hit = [...novel.world.rooms.entries()].find(([k, r]) => k.toLowerCase() === sourceId.toLowerCase() || r.name.toLowerCase() === sourceId.toLowerCase());
          if (hit) { captured.id = `room_${slugify(hit[1].name)}`; captured.name = hit[1].name; captured.content = { name: hit[1].name, description: hit[1].description, exits: Object.fromEntries(hit[1].exits), annotations: hit[1].annotations }; found = true; }
          break;
        }
        case "thing": {
          const hit = [...novel.world.things.entries()].find(([k, t]) => k.toLowerCase() === sourceId.toLowerCase() || t.name.toLowerCase() === sourceId.toLowerCase());
          if (hit) { captured.id = `thing_${slugify(hit[1].name)}`; captured.name = hit[1].name; captured.content = { ...hit[1] }; found = true; }
          break;
        }
        case "relationship_template": {
          const rel = novel.relationships.find((r) => `${r.entity_a}:${r.entity_b}`.toLowerCase() === sourceId.toLowerCase() || r.entity_b.toLowerCase() === sourceId.toLowerCase());
          if (rel) { captured.id = `relationship_template_${slugify(`${rel.entity_a}_${rel.entity_b}`)}`; captured.name = `${rel.entity_a} → ${rel.entity_b}`; captured.content = { ...rel }; found = true; }
          break;
        }
        case "voice_profile": {
          const hit = [...novel.entities.entries()].find(([id, e]) => id.toLowerCase() === sourceId.toLowerCase() || e.name.toLowerCase() === sourceId.toLowerCase());
          if (hit) {
            const entity = hit[1];
            const corrected = (entity.voice_examples ?? []).filter((v: any) => v.tag === "player-corrected").map((v: any) => ({ corrected_text: v.dialogue, context: v.context }));
            captured.id = `voice_profile_${slugify(entity.name)}`;
            captured.name = entity.name;
            captured.content = { corrected_text: corrected, original_text: [], source_novel: novel.slug, background: entity.personality?.background };
            captured.codexSource = entity.codex_source;
            found = true;
          }
          break;
        }
        case "adventure": {
          if (!(novel.adventure_set || novel.adventure_index || novel.generated_adventure || novel.adventure_slug)) {
            return err("STATE_CONFLICT", "No adventure content in the active Novel. Load an adventure via manage_adventure (action: load) or generate one via manage_adventure (action: generate).");
          }
          const beats = novel.story_beats.map((b) => ({ beat: b.beat, scene_preview: b.scene_preview }));
          captured.id = `adventure_${slugify(novel.slug)}`;
          captured.name = `Adventure: ${novel.name}`;
          captured.content = { title: novel.adventure_index?.premise ?? novel.name, sections: {}, adventure_index: novel.adventure_index, suggested_beats: beats, adventure_slug: novel.adventure_slug };
          found = true;
          break;
        }
        default:
          return err("INVALID_INPUT", `Codex capture kind '${kind}' is not supported.`);
      }

      if (!found) return err("NOT_FOUND", `No ${kind} artifact '${sourceId}' in the active Novel. Corrective action: verify the source_id or list the artifact kind first.`);

      if (args.update_source) {
        if (!captured.codexSource) return err("STATE_CONFLICT", `Artifact '${sourceId}' has no Codex provenance. Corrective action: omit update_source to create a new entry.`);
        const existing = state.codex.get(captured.codexSource.id);
        if (!existing) return err("STATE_CONFLICT", `Source Codex entry '${captured.codexSource.id}' no longer exists. Corrective action: omit update_source to create a new entry.`);
        existing.name = captured.name;
        existing.content = captured.content;
        existing.source = `captured:${novel.slug}`;
        existing.source_novel = novel.slug;
        existing.codex_modified_at = now;
        state.codex.set(existing.id, existing);
        state.saveCodex();
        return ok(`Codex entry '${existing.id}' updated in place (kind: ${kind}).`);
      }

      const entry: any = {
        id: captured.id, kind, name: captured.name, content: captured.content,
        tags: [],
        source: `captured:${novel.slug}`, source_novel: novel.slug,
        // REQ-387a — a captured entry defaults to the source Novel's scope.
        ruleset: novel.ruleset ?? null,
        imported_at: now, codex_modified_at: now,
      };
      state.codex.set(entry.id, entry);
      state.saveCodex();
      return ok(`Codex entry '${entry.id}' captured (kind: ${kind}, source: captured:${novel.slug}).`);
    }
    case "import": {
      // REQ-321b/c/d/k — import one or more Codex entries into the active
      // Novel. Batch is atomic: precheck every entry, then apply as one undo
      // snapshot and one audit entry; a partial failure imports nothing.
      requireGM();
      const novel = requireNovel();
      const rawIds = args.id ?? args.entry_id;
      const ids: string[] = Array.isArray(rawIds) ? rawIds : [rawIds];
      if (ids.length === 0 || ids.some((x) => typeof x !== "string" || !x)) {
        return err("INVALID_INPUT", "import requires id (a string or an array of strings).");
      }
      const entries: any[] = [];
      for (let i = 0; i < ids.length; i++) {
        const entry = state.codex.get(ids[i]);
        if (!entry) return err("NOT_FOUND", `Codex entry '${ids[i]}' not found (index ${i}). Nothing was imported.`);
        const issue = codexImportPrecheck(novel, entry);
        if (issue) {
          return err("STATE_CONFLICT", `Import of '${ids[i]}' rejected (index ${i}): ${issue} Nothing was imported.`);
        }
        entries.push(entry);
      }
      novelSnapshot();
      const now = new Date().toISOString();
      const applied: string[] = [];
      for (const entry of entries) {
        // REQ-332 — codex provenance: id, import timestamp, and the entry's
        // codex_modified_at at import.
        const provenance = { id: entry.id, kind: entry.kind, imported_at: now, codex_modified_at: entry.codex_modified_at ?? now };
        materializeCodexEntry(novel, entry, provenance);
        if (!novel.codex_sources) novel.codex_sources = [];
        const existingIdx = novel.codex_sources.findIndex((s: any) => s.id === entry.id);
        if (existingIdx >= 0) novel.codex_sources[existingIdx] = provenance;
        else novel.codex_sources.push(provenance);
        applied.push(entry.id);
      }
      state.recordMutation(novel, "codex_import", "codex");
      state.saveNovel(novel);
      audit("codex_import", { ids: applied });
      return ok(`Imported ${applied.length} Codex entr${applied.length === 1 ? "y" : "ies"}: ${applied.join(", ")}.`);
    }
    case "delete": {
      // REQ-321 — codex_delete: remove a Codex entry (previously absent).
      requireGM();
      const delId = args.id ?? args.entry_id;
      if (!state.codex.has(delId)) return err("NOT_FOUND", `Codex entry '${delId}' not found.`);
      state.codex.delete(delId);
      state.saveCodex();
      return withContext(ok(`Codex entry '${delId}' deleted.`), contextFor("manage_codex", "delete"));
    }
    default:
      return err("INVALID_INPUT", `Unknown codex action '${args.action}'. Valid actions: set, list, get, capture, import, delete.`);
  }
});
}
