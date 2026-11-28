// Synthesis tools — the `manage_synthesis` router (REQ-080h, REQ-103, REQ-115,
// REQ-231, REQ-260–REQ-264, REQ-589) moved out of `index.ts` during stage 4 of
// its split (2026-11-28).
//
// The router's bodies are unchanged: the factory head destructures `ctx` and the
// ports object so every handler body reads exactly as it did, and the module
// keeps `PLAYER_SYNTH_MODULES` at module scope because it is a constant. The
// read-time effective-view resolver stays in `index.ts` for this stage; it is
// read before the router is constructed (the `worldModelPorts` literal).

import { z } from "zod";
import type { AdventureStructure } from "../core/adventure.js";
import { groupCaps } from "../core/limits.js";
import { getBadge, novelSnapshot, requireGM, requireNovel, requirePlayer } from "../core/server.js";
import { isStaleItem, synthesisStaleCutoff, type NovelState } from "../core/state.js";
import {
  SYNTHESIS_MODULES,
  isSynthesisModule,
  persistedSynthesis,
  revertedSynthesisStore,
  synthesizeFromNovel,
  synthesisCapStatus,
} from "../core/synthesis.js";
import { DEFAULT_WISDOM, verifyCitation, withWisdomKeys } from "../core/wisdom.js";
import type { RegisterTool, ToolContext } from "./context.js";

/**
 * Everything the router needs from the entry point. The entry point builds this
 * literal once, beside the factory call; every member is a `function`
 * declaration, so nothing here is a snapshot of mutable state.
 */
export interface SynthesisPorts {
  capGuard(group: string, current: number): any;
  generatedAdventureStructure(novel: NovelState): AdventureStructure;
  adventureStructureBySlug(slug: string): AdventureStructure | null;
  isModuleEnabled(module: string): boolean;
  isWisdomItemActive(module: string, item: any): boolean;
  moduleItemKeys(module: string): string[];
  synthesisCitationItems(): Array<{ module: string; key: string | number; claim: string; item: any }>;
  rulingConfidence(values: Array<string | undefined>): "HIGH" | "MEDIUM" | "LOW";
  nextRulingId(entries: Array<{ id: string }>): string;
  rulingCap(): number;
  provenanceTag(item: any): string;
  synthesisModuleCounts(): Record<string, { total: number; activated: number }>;
}

export function registerSynthesisTools(register: RegisterTool, ctx: ToolContext, p: SynthesisPorts): void {
const { state, audit, ok, err, raw, wantsDetail } = ctx;
const {
  capGuard, generatedAdventureStructure, adventureStructureBySlug,
  isModuleEnabled, isWisdomItemActive, moduleItemKeys, synthesisCitationItems,
  rulingConfidence, nextRulingId, rulingCap, provenanceTag, synthesisModuleCounts,
} = p;
// Synthesis tools (REQ-103, REQ-260-263)
// REQ-261 — player synthesis: player-authored [player]-tagged items in a
// player-facing module subset; active immediately; per-module cap of 15;
// private scope supported; GM cannot modify them.
const PLAYER_SYNTH_MODULES = ["voice_examples", "action_patterns", "supplementary_guidance", "narrative_voices", "lore_templates"];
// Synthesis (REQ-080h, REQ-103, REQ-115, REQ-231, REQ-260, REQ-261, REQ-262,
// REQ-263, REQ-264, REQ-589) — consolidated run/revert/list/activate/deactivate/
// toggle/player_add/player_remove/player_list/verify/record_ruling/revert_ruling
// surface.
register("manage_synthesis", {
  title: "Synthesis Management (run/revert, toggle, rulings)",
  description: "Manage generated synthesis content (voice examples, lore templates, action patterns) — not the stored codex library. Mutating actions (run, revert, activate, deactivate, toggle, toggle_action, player_add, player_remove, record_ruling, revert_ruling) persist to the Novel and are audited; read-only actions (list, player_list, verify) do not mutate state. verify checks each item's stored citation locally and reports pass/weak/unsupported; it never fetches and never changes state. record_ruling writes a ruling and its verified citations to the GM-only ruling ledger; revert_ruling marks a ledger entry reverted; ruling_list reads the ledger newest-first. Undo the latest mutation with manage_history. activate/deactivate with key omitted act on the whole module. Use when: running, reverting, listing, activating, deactivating, toggling, verifying, recording or reading rulings, or player-authoring items. Do NOT use when: browsing the codex — use manage_codex (action: list).",
  inputSchema: {
    action: z.enum(["run", "revert", "list", "activate", "deactivate", "toggle", "toggle_action", "player_add", "player_remove", "player_list", "verify", "record_ruling", "revert_ruling", "ruling_list"]).describe("run, revert, list, activate, deactivate, toggle, toggle_action, player_add, player_remove, player_list, verify, record_ruling, revert_ruling, or ruling_list."),
    module: z.string().optional().describe("Synthesis module (activate/deactivate/toggle/player_*/list/verify/record_ruling)."),
    key: z.union([z.string(), z.number()]).optional().describe("Item key (activate: number; player_add/player_remove/verify/record_ruling: string)."),
    content: z.string().optional().describe("Item content (player_add)."),
    triggers: z.array(z.string()).optional().describe("Recall triggers (player_add)."),
    badge_scope: z.enum(["shared", "player"]).optional().describe("shared or player (player_add)."),
    enabled: z.boolean().optional().describe("Enable or disable (toggle)."),
    force: z.boolean().optional().describe("Re-run even if unchanged (run)."),
    detail: z.boolean().optional().describe("Return full entries (list)."),
    query: z.string().optional().describe("Question the ruling answers (record_ruling)."),
    ruling: z.string().optional().describe("Ruling text to record (record_ruling)."),
    ruling_id: z.string().optional().describe("Ledger entry id (revert_ruling)."),
    include_reverted: z.boolean().optional().describe("Include reverted rulings (ruling_list; default false)."),
    max_entries: z.number().int().positive().optional().describe("Maximum rulings to return, newest first (ruling_list; default 20)."),
  },
}, async (args: any) => {
  switch (args.action) {
    case "run": {
      requireGM();
      const novel = requireNovel();
      // REQ-129c — a zero maximum disables the group: refuse before any work, so
      // the reply is the mandated conflict and never a stale "up to date".
      const storage = groupCaps().synthesis;
      if (storage.max <= 0) {
        const status = synthesisCapStatus(state.wisdomManifest);
        return err("STATE_CONFLICT", `Synthesis is disabled: ${status.count}/${storage.max} ${storage.group} (${storage.variable}=0).`);
      }
      const pass = synthesizeFromNovel(state.wisdomManifest ?? withWisdomKeys(DEFAULT_WISDOM), novel, {
        force: args.force === true,
        rulesetHash: state.buildFingerprint.rulesetHash,
      });
      // REQ-262b — an unchanged fingerprint is a no-op with the spec's message.
      if (pass.up_to_date) return ok(`Synthesis up to date — ${pass.manifest?.collected_at ?? "unknown"}`);
      state.wisdomManifest = pass.manifest;
      state.enriched = true;
      // §11.3 — persist the internal items and the hashes with the Novel.
      novel.synthesis = persistedSynthesis(pass.manifest);
      state.saveNovel(novel);
      const changed = pass.per_module.filter((m) => m.produced > 0 || m.replaced > 0).map((m) => m.module);
      audit("synthesis_run", { fingerprint: pass.fingerprint, modules: changed, overflow: pass.overflow });
      const counts = synthesisModuleCounts();
      const parts = [`Synthesis complete. Modules: ${Object.entries(counts).map(([m, c]) => `${m}=${c.total}`).join(", ")}.`];
      if (pass.overflow > 0) parts.push(`Overflow: ${pass.overflow} item(s) beyond the cap; deactivate items to make room.`);
      const empties = Object.entries(pass.empty);
      if (empties.length > 0) parts.push(`Empty: ${empties.map(([m, why]) => `${m} [empty — ${why}]`).join(", ")}.`);
      if (changed.length > 0) parts.push(`Refreshed: ${changed.join(", ")}.`);
      else if (pass.per_module.every((m) => m.preserved > 0)) parts.push("All modules unchanged; activated items preserved.");
      return ok(parts.join(" "));
    }
    case "revert": {
      requireGM();
      const novel = requireNovel();
      state.enriched = false;
      state.wisdomManifest = withWisdomKeys(DEFAULT_WISDOM);
      novel.synthesis = revertedSynthesisStore();
      state.saveNovel(novel);
      return ok("Synthesis state reverted. Server state restored to pre-synthesis baseline.");
    }
    case "list": {
      const novel = state.activeNovel;
      const manifest = state.wisdomManifest;
      // REQ-372 — supplementary imports surface as Wisdom even before synthesis runs.
      const supplementary = (novel?.supplementary_rulesets ?? []).flatMap((s) => s.wisdom.map((w) => ({ module: w.module, tag: `supplementary:${s.slug}`, content: w.content, badge_scope: "game_master", key: String(w.key) })));
      const hasPlayerItems = Object.keys(novel?.player_synthesis ?? {}).some((m) => ((novel?.player_synthesis ?? {})[m] as any[]).length > 0);
      if (!manifest && supplementary.length === 0 && !hasPlayerItems) return ok("No synthesis items (synthesis not run; no supplementary imports).");
      // REQ-160 — items past TTRPG_SYNTHESIS_STALE_DAYS carry the [stale] flag.
      const staleCutoff = synthesisStaleCutoff();
      const isStale = (item: any): boolean => isStaleItem(item, manifest, staleCutoff);
      // REQ-229b — adventure-linked items are tagged at read time: the tag is
      // derived from the active adventure, so ending the Novel removes it and
      // revert (which acts on supplementary items) leaves it untouched.
      const adventureSlug = novel?.adventure_slug ?? null;
      const adventureTerms: string[] = [];
      if (novel?.adventure_slug) {
        const st = adventureStructureBySlug(novel.adventure_slug);
        if (st) adventureTerms.push(...st.npcs.map((n) => n.name.toLowerCase()), ...st.locations.map((l) => l.name.toLowerCase()));
      }
      if (novel?.generated_adventure) {
        const st = generatedAdventureStructure(novel);
        adventureTerms.push(...st.npcs.map((n) => n.name.toLowerCase()), ...st.locations.map((l) => l.name.toLowerCase()));
      }
      const adventureTagFor = (content: string): string | undefined =>
        adventureSlug && adventureTerms.some((t) => t.length > 2 && content.toLowerCase().includes(t)) ? adventureSlug : undefined;
      const row = (module: string, item: any, content: string): any => ({
        module,
        key: item?.key,
        tag: item?.tag ?? "vendor",
        provenance: provenanceTag(item),
        badge_scope: item?.badge_scope,
        content,
        confidence: item?.confidence ?? "HIGH",
        collected_at: manifest?.collected_at ?? item?.collected_at ?? null,
        activated: isWisdomItemActive(module, item),
        module_enabled: isModuleEnabled(module),
        stale: isStale(item),
        ...(adventureTagFor(content) ? { adventure_slug: adventureTagFor(content) } : {}),
      });
      const adv = manifest?.adventure_advice ?? {};
      const playerRows = Object.entries(novel?.player_synthesis ?? {}).flatMap(([m, items]) => (items as any[]).map((i) => ({
        module: m, key: i.key, tag: "player", badge_scope: i.badge_scope, content: i.content,
        activated: i.active !== false, module_enabled: isModuleEnabled(m),
        ...(adventureTagFor(String(i.content ?? "")) ? { adventure_slug: adventureTagFor(String(i.content ?? "")) } : {}),
      })));
      const all = [
        ...(manifest?.voice_examples ?? []).map((i: any) => row("voice_examples", i, i.content)),
        ...(manifest?.lore_templates ?? []).map((i: any) => row("lore_templates", i, i.content)),
        ...(manifest?.action_patterns ?? []).map((i: any) => row("action_patterns", i, i.intent)),
        ...(manifest?.supplementary_guidance ?? []).map((i: any) => row("supplementary_guidance", i, i.content)),
        ...(manifest?.narrative_voices ?? []).map((i: any) => row("narrative_voices", i, i.name)),
        ...(manifest?.briefing_order ? [row("briefing_order", { key: "briefing-order", tag: "vendor" }, manifest.briefing_order.reason)] : []),
        ...((adv.templates ?? []).map((i: any) => row("adventure_advice", i, i.content))),
        ...((adv.scenario_starters ?? []).map((i: any) => row("adventure_advice", i, i.content))),
        ...supplementary.map((s: any) => ({ module: s.module, key: s.key, tag: s.tag, badge_scope: s.badge_scope, content: s.content, activated: (novel?.synthesis_activated?.[s.module] ?? []).includes(s.key), module_enabled: isModuleEnabled(s.module) })),
        ...playerRows,
      ];
      const filtered = args.module ? all.filter((i: any) => i.module === args.module) : all;
      if (wantsDetail(args.detail)) return raw(JSON.stringify(filtered, null, 2));
      const summary = filtered.map((i: any) => ({
        module: i.module, key: i.key, tag: i.tag, badge_scope: i.badge_scope,
        provenance: i.provenance ?? provenanceTag({ tag: i.tag, confidence: i.confidence }),
        confidence: i.confidence ?? "HIGH", collected_at: i.collected_at ?? null,
        activated: i.activated, module_enabled: i.module_enabled, stale: i.stale === true,
        ...(i.adventure_slug ? { adventure_slug: i.adventure_slug } : {}),
        preview: `${typeof i.content === "string" ? (i.content ?? "").slice(0, 80) : ""}`,
      }));
      return raw(JSON.stringify(summary, null, 2));
    }
    case "verify": {
      // REQ-080h — local, deterministic citation check. Read-only: no snapshot,
      // no save, no audit entry.
      requireGM();
      requireNovel();
      const moduleFilter = args.module ? String(args.module) : null;
      if (moduleFilter && !isSynthesisModule(moduleFilter)) {
        return err("INVALID_INPUT", `Unknown synthesis module '${moduleFilter}'. Valid modules: ${SYNTHESIS_MODULES.join(", ")}.`);
      }
      const keyFilter = args.key !== undefined ? String(args.key) : null;
      const candidates = synthesisCitationItems()
        .filter((c) => (!moduleFilter || c.module === moduleFilter) && (!keyFilter || String(c.key) === keyFilter));
      if (candidates.length === 0) {
        return raw(JSON.stringify({ checked: 0, verdicts: { pass: 0, weak: 0, unsupported: 0 }, items: [] }, null, 2));
      }
      const items = candidates.map((c) => {
        const check = verifyCitation(c.claim, c.item);
        return {
          module: c.module,
          key: c.key,
          source_url: c.item?.source_url ?? "",
          confidence: c.item?.confidence ?? "LOW",
          verdict: check.verdict,
          reason: check.reason,
          coverage: Number(check.coverage.toFixed(3)),
          conflicts_with: c.item?.conflicts_with,
        };
      });
      const verdicts = { pass: 0, weak: 0, unsupported: 0 } as Record<string, number>;
      for (const i of items) verdicts[i.verdict]++;
      return raw(JSON.stringify({ checked: items.length, verdicts, items }, null, 2));
    }
    case "ruling_list": {
      // REQ-589 — read the GM-only ruling ledger, newest first.
      requireGM();
      const novel = requireNovel();
      const limit = args.max_entries ?? 20;
      if (!Number.isInteger(limit) || limit <= 0) return err("INVALID_INPUT", "max_entries must be a positive integer.");
      const includeReverted = args.include_reverted === true;
      const entries = (novel.ruling_ledger ?? [])
        .filter((e) => includeReverted || !e.reverted)
        .slice(-limit)
        .reverse();
      return raw(JSON.stringify(entries, null, 2));
    }
    case "record_ruling": {
      // REQ-589 — verify the selected citations and append one ledger entry.
      // Mutating: snapshot, save, audit.
      requireGM();
      const novel = requireNovel();
      const query = String(args.query ?? "").trim();
      const ruling = String(args.ruling ?? "").trim();
      if (!query || !ruling) return err("INVALID_INPUT", "record_ruling requires non-empty query and ruling.");
      const moduleFilter = args.module ? String(args.module) : null;
      if (moduleFilter && !isSynthesisModule(moduleFilter)) {
        return err("INVALID_INPUT", `Unknown synthesis module '${moduleFilter}'. Valid modules: ${SYNTHESIS_MODULES.join(", ")}.`);
      }
      const keyFilter = args.key !== undefined ? String(args.key) : null;
      const candidates = synthesisCitationItems()
        .filter((c) => (!moduleFilter || c.module === moduleFilter) && (!keyFilter || String(c.key) === keyFilter));
      if (candidates.length === 0) {
        return err("STATE_CONFLICT", "No synthesis items match the requested module/key. Run manage_synthesis (action: run) or import supplementary Wisdom first.");
      }
      novelSnapshot();
      const citations = candidates.map((c) => {
        const check = verifyCitation(c.claim, c.item);
        return {
          module: c.module,
          key: c.key,
          source_url: String(c.item?.source_url ?? ""),
          quoted_excerpt: String(c.item?.quoted_excerpt ?? ""),
          confidence: String(c.item?.confidence ?? "LOW").toUpperCase() as "HIGH" | "MEDIUM" | "LOW",
          verdict: check.verdict,
        };
      });
      const entry = {
        id: nextRulingId(novel.ruling_ledger ?? []),
        query,
        ruling,
        citations,
        confidence: rulingConfidence(citations.map((c) => c.confidence)),
        created_at: new Date().toISOString(),
        reverted: false,
      };
      const ledger = novel.ruling_ledger ?? [];
      ledger.push(entry);
      const cap = rulingCap();
      if (cap > 0 && ledger.length > cap) {
        const evictable = ledger.findIndex((e) => !e.reverted);
        ledger.splice(evictable >= 0 ? evictable : 0, 1);
      }
      novel.ruling_ledger = ledger;
      state.saveNovel(novel);
      audit("synthesis_record_ruling", { ruling_id: entry.id, citations: citations.length, verdicts: citations.map((c) => c.verdict) });
      return raw(JSON.stringify(entry, null, 2));
    }
    case "revert_ruling": {
      // REQ-589 — mark a ledger entry reverted. Never deletes; never touches
      // synthesis items (REQ-103a remains the whole-synthesis revert).
      requireGM();
      const novel = requireNovel();
      const id = String(args.ruling_id ?? "").trim();
      if (!id) return err("INVALID_INPUT", "revert_ruling requires ruling_id.");
      const entry = (novel.ruling_ledger ?? []).find((e) => e.id === id);
      if (!entry) return err("NOT_FOUND", `Ruling '${id}' not found.`);
      if (entry.reverted) return ok(`Ruling '${id}' is already reverted.`);
      novelSnapshot();
      entry.reverted = true;
      state.saveNovel(novel);
      audit("synthesis_revert_ruling", { ruling_id: id });
      return ok(`Ruling '${id}' marked reverted.`);
    }
    case "activate": {
      const novel = requireNovel();
      const module = String(args.module ?? "");
      if (!isSynthesisModule(module)) return err("INVALID_INPUT", `Unknown synthesis module '${module}'. Valid modules: ${SYNTHESIS_MODULES.join(", ")}.`);
      const key = typeof args.key === "string" ? args.key : undefined;
      const playerKeys = (novel.player_synthesis?.[module] ?? []).map((i: any) => i.key);
      // REQ-260c — Player badge may activate only its own [player] items.
      if (getBadge() !== "game_master" && getBadge() !== "none") {
        if (!key || !playerKeys.includes(key)) return err("FORBIDDEN", "Player badge may activate only its own [player] items.");
        const item = (novel.player_synthesis?.[module] ?? []).find((i: any) => i.key === key);
        if (item) item.active = true;
        const d = novel.synthesis_deactivated ?? {};
        d[module] = (d[module] ?? []).filter((k) => k !== key);
        novel.synthesis_deactivated = d;
        state.saveNovel(novel);
        audit("synthesis_activate", { module, key });
        return ok(`Player synthesis item '${key}' activated.`);
      }
      requireGM();
      if (!state.enriched && !(novel.supplementary_rulesets?.length)) return err("STATE_CONFLICT", "Synthesis has not been run. Corrective action: run manage_synthesis (action: run) first.");
      const keys = key ? [key] : moduleItemKeys(module);
      const activated = novel.synthesis_activated ?? {};
      activated[module] = [...new Set([...(activated[module] ?? []), ...keys])];
      novel.synthesis_activated = activated;
      const d = novel.synthesis_deactivated ?? {};
      d[module] = (d[module] ?? []).filter((k) => !keys.includes(k));
      novel.synthesis_deactivated = d;
      state.saveNovel(novel);
      audit("synthesis_activate", { module, key: key ?? "(all)", count: keys.length });
      return ok(`Synthesis module '${module}' activated (${key ? `key ${key}` : `${keys.length} items`}).`);
    }
    case "deactivate": {
      const novel = requireNovel();
      const module = String(args.module ?? "");
      if (!isSynthesisModule(module)) return err("INVALID_INPUT", `Unknown synthesis module '${module}'. Valid modules: ${SYNTHESIS_MODULES.join(", ")}.`);
      const key = typeof args.key === "string" ? args.key : undefined;
      const playerKeys = (novel.player_synthesis?.[module] ?? []).map((i: any) => i.key);
      // REQ-260c — Player badge may deactivate only its own [player] items.
      if (getBadge() !== "game_master" && getBadge() !== "none") {
        if (!key || !playerKeys.includes(key)) return err("FORBIDDEN", "Player badge may deactivate only its own [player] items.");
        const item = (novel.player_synthesis?.[module] ?? []).find((i: any) => i.key === key);
        if (item) item.active = false;
        state.saveNovel(novel);
        audit("synthesis_deactivate", { module, key });
        return ok(`Player synthesis item '${key}' deactivated.`);
      }
      requireGM();
      if (key) {
        // Per-item deactivation: opt a default-active item out, or drop an
        // explicit activation (REQ-260a/265).
        const activated = novel.synthesis_activated ?? {};
        activated[module] = (activated[module] ?? []).filter((k) => k !== key);
        novel.synthesis_activated = activated;
        const d = novel.synthesis_deactivated ?? {};
        d[module] = [...new Set([...(d[module] ?? []), key])];
        novel.synthesis_deactivated = d;
        state.saveNovel(novel);
        audit("synthesis_deactivate", { module, key });
        return ok(`Synthesis item '${key}' in module '${module}' deactivated.`);
      }
      // Module-level deactivation: disable the module.
      const m = novel.synthesis_module_enabled ?? {};
      m[module] = false;
      novel.synthesis_module_enabled = m;
      state.saveNovel(novel);
      audit("synthesis_deactivate", { module, key: "(module)" });
      return ok(`Synthesis module '${module}' deactivated.`);
    }
    case "toggle": {
      requireGM();
      const novel = requireNovel();
      if (!isSynthesisModule(String(args.module ?? ""))) return err("INVALID_INPUT", `Unknown synthesis module '${args.module}'. Valid modules: ${SYNTHESIS_MODULES.join(", ")}.`);
      const m = novel.synthesis_module_enabled ?? {};
      m[args.module] = !!args.enabled;
      novel.synthesis_module_enabled = m;
      state.saveNovel(novel);
      audit("synthesis_toggle", { module: args.module, enabled: !!args.enabled });
      return ok(`Synthesis module '${args.module}' ${args.enabled ? "enabled" : "disabled"}.`);
    }
    case "player_add": {
      requirePlayer();
      const novel = requireNovel();
      if (!PLAYER_SYNTH_MODULES.includes(args.module)) return err("INVALID_INPUT", `Module '${args.module}' is not a player synthesis module. Valid: ${PLAYER_SYNTH_MODULES.join(", ")}.`);
      novel.player_synthesis = novel.player_synthesis ?? {};
      const items = novel.player_synthesis[args.module] ?? [];
      const existingItem = items.find((i: any) => i.key === args.key);
      if (existingItem) {
        if (args.content !== undefined) existingItem.content = args.content;
        if (args.triggers !== undefined) existingItem.triggers = args.triggers;
        if (args.badge_scope !== undefined) existingItem.badge_scope = args.badge_scope;
        novel.player_synthesis[args.module] = items;
        state.saveNovel(novel);
        audit("player_synthesize", { module: args.module, key: args.key, updated: true });
        return ok(`Player synthesis item '${args.key}' updated in '${args.module}'.`);
      }
      // REQ-129b1 — synthesis items per output module cardinality (new items only).
      const synthRefusal = capGuard("synthesis", items.length);
      if (synthRefusal) return synthRefusal;
      items.push({ key: args.key, content: args.content, triggers: args.triggers, badge_scope: args.badge_scope ?? "shared", created_at: new Date().toISOString(), active: true });
      novel.player_synthesis[args.module] = items;
      state.saveNovel(novel);
      audit("player_synthesize", { module: args.module, key: args.key });
      return ok(`Player synthesis item '${args.key}' created in '${args.module}' (active immediately).`);
    }
    case "player_remove": {
      requirePlayer();
      const novel = requireNovel();
      const items = (novel.player_synthesis ?? {})[args.module] ?? [];
      const idx = items.findIndex((i: any) => i.key === args.key);
      if (idx === -1) return err("RULE_VIOLATION", `Item '${args.key}' is not a player-authored item in '${args.module}'.`);
      items.splice(idx, 1);
      novel.player_synthesis[args.module] = items;
      state.saveNovel(novel);
      audit("player_synthesis_remove", { module: args.module, key: args.key });
      return ok(`Player synthesis item '${args.key}' removed.`);
    }
    case "player_list": {
      requirePlayer();
      const novel = requireNovel();
      const ps = novel.player_synthesis ?? {};
      const flat = Object.entries(ps).flatMap(([m, items]) => (args.module && m !== args.module ? [] : (items as any[]).map((i) => ({ module: m, key: i.key, preview: i.content.slice(0, 60), scope: i.badge_scope, activated: i.active !== false }))));
      if (flat.length === 0) return ok("[No player synthesis items.]");
      return raw(JSON.stringify(flat, null, 2));
    }
    case "toggle_action": {
      requireGM();
      const novel = requireNovel();
      novel.action_patterns_enabled = !novel.action_patterns_enabled;
      state.saveNovel(novel);
      audit("action_pattern_toggle", { enabled: novel.action_patterns_enabled });
      return ok(`Action patterns ${novel.action_patterns_enabled ? "enabled" : "disabled"}.`);
    }
    default:
      return err("INVALID_INPUT", `Unknown synthesis action '${args.action}'.`);
  }
});
}
