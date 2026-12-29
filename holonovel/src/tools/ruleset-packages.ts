// Ruleset package management — the consolidated `manage_ruleset` surface
// (search, install, remove, list, bind, roll, reload, import_supplementary,
// remove_supplementary) and the supplementary-Wisdom extractor it owns, moved
// out of `index.ts` during stage 7 of its split (2026-11-28). REQ-057–REQ-059,
// REQ-216, REQ-218, REQ-372, REQ-379, REQ-389, REQ-390, REQ-446/REQ-448,
// REQ-558, REQ-588, REQ-618, REQ-672.
//
// The handler bodies are unchanged. `index.ts` keeps the `rulesets` manager,
// the response envelope, the audit writer, and the package prompt lifecycle;
// those cross through the shared `toolCtx` plus the ports below. The startup
// scan and eager hydration stay in `index.ts`: they interleave with the
// REQ-652 staleness report and the metadata-fingerprint priming order.

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import * as crypto from "crypto";
import * as fs from "fs";
import { z } from "zod";
import { withContext, type ContextRequest, type ResolvedContext } from "../core/context.js";
import { createRng, sessionRoll } from "../core/rng.js";
import { withNoResultsReason } from "../core/empty-result.js";
import { getBadge, requireGM, requireNovel } from "../core/server.js";
import { rollDice } from "../rulesets.js";
import type { ToolContext } from "./context.js";
import type { RulesetSurface } from "./ruleset-surface.js";

/** One adventure-prose hit, structurally the entry point's `AdventureSearchHit`. */
export interface AdventureHit {
  slug: string;
  anchor: string;
  heading: string;
  snippet: string;
  confidence: "HIGH" | "MEDIUM";
  generated: boolean;
  source_anchor: { file: string | null; heading: string; lines: string };
}

/**
 * Everything the surface needs from `index.ts` beyond the shared `toolCtx`.
 * Helpers cross by value; the search-budget record crosses as a setter because
 * `index.ts` holds the binding `spec_health` reads.
 */
export interface RulesetPackagePorts {
  /** Stage 6's runtime surface — install/remove drive it (REQ-389c, REQ-558). */
  rulesetSurface: RulesetSurface;
  contextFor(tool: string, action: string, extra?: Partial<ContextRequest>): ResolvedContext | null;
  /** REQ-113 — the `[N of M results]` trailer. */
  countReport(returned: number, total: number): string;
  /** Normalize an index id or lookup key for joining. */
  normId(value: any): string;
  /** REQ-194 — the derived source anchor, when the entry lacks one. */
  sourceAnchor(entry: any): Record<string, any>;
  sourceBlock(entry: any): string;
  /** The `[WARNING]` envelope (status WARNING, macro-expanded). */
  warn(text: string): any;
  /** REQ-588 — the context budget one search may return. */
  searchMaxTokens(): number;
  setSearchBudgetStats(stats: { max_tokens: number; last_returned: number; last_suppressed: number }): void;
  /** REQ-079e/REQ-132c — the active adventure's prose joins every search. */
  searchAdventureProse(query: string, max: number): AdventureHit[];
  renderAdventureHit(hit: AdventureHit): string;
  /** REQ-023a/REQ-389c — rebuild the host-served package prompt map. */
  reloadPackagePrompts(): void;
}

export function registerRulesetPackageTool(server: McpServer, ctx: ToolContext, p: RulesetPackagePorts): void {
const { state, audit, ok, err, raw, rulesets, seedWarningSuffix } = ctx;
const {
  rulesetSurface, contextFor, countReport, normId, sourceAnchor, sourceBlock, warn,
  searchMaxTokens, setSearchBudgetStats, searchAdventureProse, renderAdventureHit,
  reloadPackagePrompts,
} = p;

// Ruleset (REQ-057, REQ-058, REQ-059, REQ-216, REQ-218, REQ-379, REQ-390, REQ-391) — consolidated search/install/
// remove/list/bind surface.
// REQ-372 — deterministic supplementary Wisdom extraction: each ATX heading
// under the level-1 title becomes a supplementary_guidance item; text with no
// headings becomes a single item. No network, no model.
function extractSupplementaryWisdom(raw: string): Array<{ module: string; key: string; content: string }> {
  const lines = raw.split("\n");
  const items: Array<{ module: string; key: string; content: string }> = [];
  let current: { key: string; buffer: string[] } | null = null;
  const flush = () => {
    if (current) {
      const content = current.buffer.join("\n").trim();
      if (content) items.push({ module: "supplementary_guidance", key: current.key, content });
    }
  };
  for (const line of lines) {
    const h = line.match(/^#{2,3}\s+(.+?)\s*$/);
    if (h) { flush(); current = { key: h[1].trim(), buffer: [] }; continue; }
    if (current) current.buffer.push(line);
  }
  flush();
  if (items.length === 0) {
    const body = raw.trim();
    if (body) items.push({ module: "supplementary_guidance", key: "supplementary", content: body.slice(0, 500) });
  }
  return items;
}

server.registerTool("manage_ruleset", {
  title: "Ruleset Package Management",
  description: "Manage ruleset packages: search the index, install/remove/list, bind a Novel, reload from disk without restart, or import/remove supplementary Wisdom. search accepts a slug and works with no active Novel; reload classifies added, re_added, changed, unchanged, removed, and errors, refreshing resources and warning restart_required when schemas change. Run reload after a rebuild; restart only if reload warns restart_required. Build/Convert commands run from the source repository, never the deployed copy; packages live in the deployed data directory. An existing slug conflicts on install; remove refuses a bound Novel. install, remove, reload, and supplementary import/remove mutate state, are audited and reversible. Table rolls use resolve_mechanic (action: roll). Use when: searching rules, managing packages, binding a Novel, reloading changed packages, or adding/removing supplementary Wisdom. Do NOT use when: the ruleset name is unknown — use manage_context (action: discover).",
  inputSchema: {
    action: z.enum(["search", "install", "remove", "list", "bind", "roll", "reload", "import_supplementary", "remove_supplementary"]).describe("search, install, remove, list, bind, reload, import_supplementary, or remove_supplementary."),
    context: z.enum(["novel", "codex", "roster", "reference"]).optional().describe("Which store to act on: a ruleset lookup resolves to reference; an explicit value wins over the active Novel."),
    query: z.string().optional().describe("Search query (search)."),
    max_results: z.number().optional().describe("Maximum results (search)."),
    slug: z.string().optional().describe("Ruleset slug (install/remove/bind/import_supplementary/remove_supplementary)."),
    manifest: z.any().optional().describe("Package manifest (install)."),
    index: z.any().optional().describe("Search index (install)."),
    model: z.any().optional().describe("Extraction model (install)."),
    tools: z.any().optional().describe("Tool schemas (install)."),
    resources: z.any().optional().describe("Resources (install)."),
    prompts: z.any().optional().describe("Prompts (install)."),
    table: z.string().optional().describe("Generation table to roll on (roll)."),
    seed: z.string().optional().describe("Deterministic seed (roll)."),
    source: z.string().optional().describe("Supplementary Markdown source path (import_supplementary)."),
    wisdom: z.array(z.object({ module: z.string().optional(), key: z.union([z.string(), z.number()]).optional(), content: z.string(), source_url: z.string().optional(), quoted_excerpt: z.string().optional(), source_snapshot: z.string().optional() })).optional().describe("Inline supplementary Wisdom items (import_supplementary)."),
  },
}, async (args: any) => {
  switch (args.action) {
    case "search": {
      const novel = state.activeNovel;
      // REQ-558 — an explicit slug makes search Novel-independent; otherwise use
      // the bound Novel's ruleset.
      const slug = (typeof args.slug === "string" && args.slug) ? args.slug : (novel?.ruleset ?? null);
      // REQ-079e/132c — the active adventure's prose joins every search; the
      // adventure set sorts first and the [generated] tag never affects order.
      const adventureHits = searchAdventureProse(String(args.query), args.max_results ?? 10);
      const adventureRendered = adventureHits.map(renderAdventureHit);
      const mergeAdventure = (body: string, returned: number, total: number): string => {
        const adventureBody = adventureRendered.length > 0 ? adventureRendered.join("\n") + "\n" : "";
        return adventureBody + body + countReport(returned + adventureRendered.length, total + adventureRendered.length);
      };
      if (slug && rulesets.isInstalled(slug)) {
        // REQ-210d/REQ-674 — hits and the reported total are both badge-filtered
        // and computed in one scoring pass; hit JSON is compact.
        const { hits, total } = rulesetSurface.searchIndexVisibleWithTotal(
          slug,
          String(args.query),
          args.max_results ?? 10,
          getBadge(),
        );
        if (hits.length === 0 && adventureRendered.length === 0) {
          return withNoResultsReason(
            withContext(ok(`No ruleset entry matches '${args.query}'.`), contextFor("manage_ruleset", "search"), { textBlock: false }),
            "manage_ruleset.search",
            "no_matches",
          );
        }
        // REQ-588 — bound the context one search returns; report suppressed
        // results and truncate an oversized passage with a resource pointer.
        const budget = searchMaxTokens();
        const perResultChars = Math.max(200, Math.floor((budget * 4) / Math.max(1, Math.min(hits.length, 10))));
        const rendered: string[] = [];
        let usedChars = 0;
        for (const h of hits) {
          const entry = JSON.stringify({ ...h, ...sourceAnchor(h) }) + sourceBlock(h);
          let text = entry;
          if (entry.length > perResultChars) {
            text = entry.slice(0, perResultChars) + `\n[truncated — read ruleset://${slug}/${h.id ?? h.anchor}]`;
          }
          if (rendered.length > 0 && usedChars + text.length > budget * 4) break;
          rendered.push(text);
          usedChars += text.length;
        }
        const suppressed = Math.max(0, total - rendered.length);
        setSearchBudgetStats({ max_tokens: budget, last_returned: rendered.length + adventureRendered.length, last_suppressed: suppressed });
        const body = rendered.join("\n");
        return withContext(raw(mergeAdventure(body, rendered.length, total)), contextFor("manage_ruleset", "search"), { textBlock: false });
      }
      if (rulesets.installedSlugs().length > 0) {
        if (adventureRendered.length > 0) return withContext(raw(mergeAdventure("", 0, 0)), contextFor("manage_ruleset", "search"), { textBlock: false });
        return withContext(withNoResultsReason(ok(`No ruleset selected. Installed rulesets: ${rulesets.installedSlugs().join(", ")}. Pass slug to search one directly (no Novel required), or bind one via manage_ruleset (action: bind).`), "manage_ruleset.search", "not_loaded"), contextFor("manage_ruleset", "search"), { textBlock: false });
      }
      if (adventureRendered.length > 0) return withContext(raw(mergeAdventure("", 0, 0)), contextFor("manage_ruleset", "search"), { textBlock: false });
      return withContext(withNoResultsReason(ok(`No ruleset indexed — this is a world-model-only server. Query was: "${args.query}". To add a ruleset, install a package with manage_artifact (action: install, kind: ruleset); builders working from the repository can emit one with build-ruleset (spec Appendix V).`), "manage_ruleset.search", "not_configured"), contextFor("manage_ruleset", "search"), { textBlock: false });
    }
    case "install": {
      requireGM();
      try {
        const pkg = rulesets.installPackage(args.slug, {
          manifest: args.manifest, index: args.index ?? [], model: args.model ?? {},
          tools: args.tools ?? [], resources: args.resources ?? [], prompts: args.prompts ?? [],
        });
        // REQ-446/448 — install provenance + security-event audit: the slug,
        // content hash, and source are recorded and tagged.
        audit("install_ruleset", {
          slug: pkg.slug,
          content_hash: pkg.manifest.content_hash ?? null,
          source: pkg.manifest.source_license ?? null,
          // REQ-618 — creator rights are part of the provenance record.
          creator: pkg.manifest.creator ?? null,
          attribution: pkg.manifest.attribution ?? null,
        });
        // REQ-558 — the installed package serves immediately; a registration
        // failure rolls the package back so it is never installed-but-inert.
        try {
          rulesetSurface.registerPackageTools(pkg.slug);
          rulesetSurface.registerPackageResources(pkg.slug);
        } catch (e: any) {
          rulesets.removePackage(pkg.slug);
          return err("STATE_CONFLICT", `Ruleset '${pkg.slug}' installed but could not be registered: ${e?.message ?? e}. The package was removed.`);
        }
        reloadPackagePrompts();
        return withContext(ok(`Ruleset '${pkg.slug}' installed and hydrated: ${pkg.index.length} index entries, ${pkg.tools.length} tools.`), contextFor("manage_ruleset", "install"));
      } catch (e: any) {
        return err("STATE_CONFLICT", e.message);
      }
    }
    case "remove": {
      requireGM();
      const novel = state.activeNovel;
      if (novel && novel.ruleset === args.slug) {
        return err("STATE_CONFLICT", `Cannot remove ruleset '${args.slug}' while Novel '${novel.slug}' is bound to it.`);
      }
      try {
        rulesets.removePackage(args.slug);
        // REQ-389c — deregister the package's resources, then tell clients the
        // tool and resource lists changed. REQ-673 — clear its load errors.
        rulesetSurface.deregisterPackageResources(String(args.slug));
        rulesetSurface.clearPackageLoadErrors(String(args.slug));
        reloadPackagePrompts();
        (server as any).sendPromptListChanged?.();
        (server as any).sendToolListChanged?.();
        audit("remove_ruleset", { slug: args.slug });
        return withContext(ok(`Ruleset '${args.slug}' removed.`), contextFor("manage_ruleset", "remove"));
      } catch (e: any) {
        return err("STATE_CONFLICT", e.message);
      }
    }
    case "list": {
      // REQ-389c — report installed-versus-loaded state WITHOUT hydrating: the
      // hydration state is read before any load, so an idle package reports
      // `installed` and this read-only action never inflates rulesets_hydrated.
      // REQ-432a — vendor license attribution; `licensed` requires a string.
      const list = rulesets.manifests().map(({ slug, manifest }) => ({
        slug,
        name: manifest.name,
        host_version: manifest.host_version,
        built_at: manifest.built_at,
        state: rulesets.isHydrated(slug) ? "loaded" : "installed",
        licensed: typeof manifest.source_license === "string",
        source_license: manifest.source_license ?? null,
        creator: manifest.creator ?? null,
        attribution: manifest.attribution ?? null,
      }));
      return withContext(raw(JSON.stringify(list, null, 2)), contextFor("manage_ruleset", "list"), { textBlock: false });
    }
    case "bind": {
      requireGM();
      if (!rulesets.isInstalled(args.slug)) {
        return err("INVALID_INPUT", `Ruleset '${args.slug}' is not installed. Valid rulesets: ${rulesets.installedSlugs().join(", ") || "(none)"}.`);
      }
      try {
        const novel = state.bindNovelRuleset(args.slug);
        rulesets.hydrate(args.slug);
        return withContext(ok(`Novel '${novel.slug}' bound to ruleset '${args.slug}'.`), contextFor("manage_ruleset", "bind"));
      } catch (e: any) {
        return err("STATE_CONFLICT", e.message);
      }
    }
    case "reload": {
      requireGM();
      // REQ-672 — rescan the install directory and apply the classification to
      // the live surface without restarting the process.
      const result = rulesetSurface.reloadPackages();
      reloadPackagePrompts();
      (server as any).sendPromptListChanged?.();
      (server as any).sendToolListChanged?.();
      (server as any).sendResourceListChanged?.();
      audit("reload_rulesets", {
        added: result.added,
        re_added: result.re_added,
        changed: result.changed,
        unchanged: result.unchanged,
        removed: result.removed,
        errors: result.errors.map((e) => e.slug),
        restart_required: result.restart_required.map((r) => r.slug),
      });
      return withContext(
        raw(JSON.stringify(result, null, 2)),
        contextFor("manage_ruleset", "reload"),
        { textBlock: false },
      );
    }
    case "roll": {
      const novel = state.activeNovel;
      // REQ-558 — an explicit slug makes table rolling Novel-independent.
      const slug = (typeof args.slug === "string" && args.slug) ? args.slug : (novel?.ruleset ?? null);
      if (!slug || !rulesets.isInstalled(slug)) {
        return err("NOT_FOUND", "No random generation tables in this ruleset (ruleset-free). Corrective action: pass slug, or bind a ruleset whose package defines generation tables.");
      }
      const model = rulesets.hydrate(slug).model as any;
      const tables = model.generation_tables ?? {};
      const key = Object.keys(tables).find(k => {
        const want = normId(String(args.table));
        return normId(k) === want || normId(tables[k]?.name) === want
          || (Array.isArray(tables[k]?.aliases) && tables[k].aliases.some((a: any) => normId(a) === want));
      });
      if (Object.keys(tables).length === 0) {
        return err("NOT_FOUND", "No random generation tables in this ruleset. Corrective action: bind a ruleset whose package defines generation tables, or use a lookup tool for reference data.");
      }
      if (!key) {
        const valid = Object.keys(tables);
        return err("NOT_FOUND", `Table '${args.table}' not found. Valid tables: ${valid.join(", ")}.`);
      }
      const entry = tables[key];
      if (entry?.badge_scope === "game_master" && getBadge() === "player") {
        return err("FORBIDDEN", `Table '${key}' is Game Master only. Corrective action: use badge_briefing to list tables your badge can access, or switch badges with set_badge.`);
      }
      const rng = args.seed ? createRng(args.seed) : createRng(String(sessionRoll(1000000000)));
      const roll = entry.dice_expression ? rollDice(entry.dice_expression, String(rng.roll(1000000000))).total : rng.roll(100);
      const range = (entry.ranges ?? []).find((r: any) => roll >= r.min && roll <= r.max);
      if (!range) {
        return warn(`Roll ${roll} on ${entry.dice_expression ?? "d100"} matched no range in table '${key}'.`);
      }
      return ok(`Table: ${key}\nDice: ${entry.dice_expression ?? "d100"}\nRoll: ${roll}\nRange: ${range.min}-${range.max}\nResult: ${range.result}${seedWarningSuffix(args.seed)}`);
    }
    case "import_supplementary": {
      requireGM();
      const novel = requireNovel();
      if (!args.slug) return err("INVALID_INPUT", "slug is required for import_supplementary.");
      let wisdom: Array<{ module: string; key: string; content: string }> = [];
      let hash = "";
      const source = args.source ?? "(inline)";
      if (Array.isArray(args.wisdom)) {
        wisdom = args.wisdom.map((w: any, i: number) => ({
          module: w.module ?? "supplementary_guidance",
          key: String(w.key ?? i + 1),
          content: String(w.content ?? ""),
          // REQ-080h — imported items may carry their own citation evidence.
          ...(w.source_url ? { source_url: String(w.source_url) } : {}),
          ...(w.quoted_excerpt ? { quoted_excerpt: String(w.quoted_excerpt) } : {}),
          ...(w.source_snapshot ? { source_snapshot: String(w.source_snapshot) } : {}),
        }));
        hash = crypto.createHash("sha256").update(JSON.stringify(wisdom)).digest("hex");
      } else if (typeof args.source === "string" && fs.existsSync(args.source)) {
        const raw = fs.readFileSync(args.source, "utf-8");
        hash = crypto.createHash("sha256").update(raw).digest("hex");
        wisdom = extractSupplementaryWisdom(raw);
      } else {
        return err("NOT_FOUND", `Supplementary source '${args.source ?? ""}' not found. Provide a readable source path or inline wisdom.`);
      }
      // REQ-372a — Novel-scoped; re-import replaces. REQ-372d/REQ-373 — the
      // reference stack registers tools statically, so the recorded waiver
      // limits import to Ruleset Wisdom (no dynamic tools).
      novel.supplementary_rulesets = novel.supplementary_rulesets.filter((s) => s.slug !== args.slug);
      novel.supplementary_rulesets.push({ slug: args.slug, source, hash, wisdom, imported_at: new Date().toISOString() });
      state.saveNovel(novel);
      audit("import_supplementary", { slug: args.slug, wisdom_items: wisdom.length, waiver: true });
      return withContext(ok(`Imported supplementary ruleset '${args.slug}' — ${wisdom.length} Wisdom item(s), Wisdom-only under the REQ-373 waiver; no new tools registered.`), contextFor("manage_ruleset", "import_supplementary"));
    }
    case "remove_supplementary": {
      requireGM();
      const novel = requireNovel();
      if (!args.slug) return err("INVALID_INPUT", "slug is required for remove_supplementary.");
      const before = novel.supplementary_rulesets.length;
      novel.supplementary_rulesets = novel.supplementary_rulesets.filter((s) => s.slug !== args.slug);
      if (novel.supplementary_rulesets.length === before) return err("NOT_FOUND", `Supplementary ruleset '${args.slug}' is not imported.`);
      state.saveNovel(novel);
      audit("remove_supplementary", { slug: args.slug });
      return withContext(ok(`Removed supplementary ruleset '${args.slug}'. State derived from it (NPCs, lore) persists.`), contextFor("manage_ruleset", "remove_supplementary"));
    }
    default:
      return err("INVALID_INPUT", `Unknown ruleset action '${args.action}'. Valid actions: search, install, remove, list, bind, roll, reload, import_supplementary, remove_supplementary.`);
  }
});
}
