// Ruleset surface — the generic ruleset-derived tool handlers and the
// per-package tool/resource registration, moved out of `index.ts` during
// stage 6 of its split (2026-11-28). REQ-042g, REQ-210c/REQ-210d, REQ-379,
// REQ-389, REQ-389b/REQ-389c, REQ-430, REQ-445, REQ-450, REQ-558, REQ-588.
//
// The handlers and registration bodies are unchanged. `index.ts` keeps the
// `rulesets` manager, the shared `registeredPackageSlugs` visibility registry,
// and the response envelope; they cross as ports. The module owns the surface's
// own bookkeeping: the package resource maps and the load-error list that
// `spec_health` reports through `loadErrors`.

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getBadge } from "../core/server.js";
import { createRng, sessionRoll } from "../core/rng.js";
import type { Badge } from "../core/state.js";
import {
  computeToolDigest, sourceAnchorMatches,
  rollDice,
  rulesetAnnotations,
  type RulesetCreationDeclaration,
  type RulesetCreationWorkflowState,
  type RulesetIndexEntry,
  type RulesetManager,
  type RulesetToolSchema,
} from "../rulesets.js";
import { RULESET_DRAIN_CLAIM, claimClassForRulesetKind, type ClaimClass } from "../core/claim-classes.js";

/**
 * Everything the surface needs from the entry point. Managers, maps, and the
 * slug registry cross by reference; the envelope helpers cross by value.
 */
export interface RulesetSurfacePorts {
  rulesets: RulesetManager;
  /** REQ-389c — shared with `packageSlugForTool`/`packageToolVisible` in `index.ts`. */
  registeredPackageSlugs: Set<string>;
  ok(text: string): any;
  err(code: string, msg: string, correctiveAction?: string): any;
  raw(text: string): any;
  normId(value: any): string;
  closestMatch(input: string, values: string[]): string | null;
  sourceAnchor(entry: any): Record<string, any>;
  sourceBlock(entry: any): string;
  discoverCrossRefs(pkg: any, entry: any, idxEntry: any): Record<string, unknown>;
  countReport(returned: number, total: number): string;
  seedWarningSuffix(seed: unknown): string;
  withSeedWarning<T extends { content: Array<{ type: "text"; text: string }>; structuredContent?: any }>(result: T, seed: unknown): T;
  declaredCreateWorkflow(slug: string, schema: RulesetToolSchema, pkg: any, args: any): any;
}

/** REQ-672 — deterministic reload response returned by `manage_ruleset (action: reload)`. */
export interface RulesetReloadResponse {
  added: string[];
  re_added: string[];
  changed: string[];
  unchanged: string[];
  removed: string[];
  errors: Array<{ slug: string; reason: string }>;
  restart_required: Array<{
    slug: string;
    reason: string;
    previous_tool_digest: string;
    current_tool_digest: string;
  }>;
}

/** The ruleset-derived tool/resource surface, as `index.ts` uses it. */
export interface RulesetSurface {
  registerPackageTools(slug: string): void;
  registerPackageResources(slug: string): void;
  deregisterPackageResources(slug: string): void;
  /** REQ-672 — rescan the install directory and apply the reload classification. */
  reloadPackages(): RulesetReloadResponse;
  registerInstalledPackages(): void;
  isPackageResourceUri(uri: string): boolean;
  packageResourceMime(uri: string): string | undefined;
  searchIndexVisible(slug: string, query: string, maxResults: number, badge: Badge): RulesetIndexEntry[];
  /** REQ-674 — one-pass ranked search returning hits and badge-filtered total. */
  searchIndexVisibleWithTotal(
    slug: string,
    query: string,
    maxResults: number,
    badge: Badge,
  ): { hits: RulesetIndexEntry[]; total: number };
  /** REQ-210d — the shared composed visibility test for indexed entries. */
  visibleIndexEntry(entry: any, badge: Badge): boolean;
  /** REQ-389b — packages rejected at registration; `spec_health` reads this. */
  loadErrors: ReadonlyArray<{ slug: string; reason: string }>;
  /** REQ-673 — clear a slug's registration load errors on removal/reload. */
  clearPackageLoadErrors(slug: string): void;
  /** REQ-196h — a package tool's claim class, derived from its schema kind. */
  packageToolClaimClass(kind: string): ClaimClass | null;
  /** REQ-196h/C-1 — the drain's separate Novel claim. */
  packageDrainClaimClass(): ClaimClass;
}

// Convert a JSON-Schema-style inputSchema (as shipped by a package's tools.json)
// into a Zod raw shape registerTool accepts (REQ-389 — schemas-as-data).
export function jsonSchemaToZod(schema: any): any {
  if (!schema || typeof schema !== "object") return z.any();
  const t = schema.type;
  if (t === "string") {
    if (Array.isArray(schema.enum)) return z.enum(schema.enum as any);
    return z.string();
  }
  if (t === "number" || t === "integer") return z.number();
  if (t === "boolean") return z.boolean();
  if (t === "array") return z.array(jsonSchemaToZod(schema.items ?? {}));
  if (t === "object") {
    const shape: Record<string, any> = {};
    const requiredSet = new Set<string>(
      Array.isArray(schema.required) ? schema.required : []
    );
    for (const [k, v] of Object.entries(schema.properties ?? {}) as Array<[string, any]>) {
      let zs = jsonSchemaToZod(v);
      const required = requiredSet.has(k);
      if (required) {
        if (zs && typeof zs === "object" && zs._def?.typeName === "ZodOptional") {
          zs = zs.unwrap();
        }
      } else if (!zs || typeof zs !== "object" || zs._def?.typeName !== "ZodOptional") {
        zs = zs.optional();
      }
      // REQ-427 — a declared default applies at parse time, and only to an
      // optional property: a required property keeps its required-ness.
      if (!required && v && v.default !== undefined && typeof zs?.default === "function") {
        try {
          zs = zs.default(v.default);
        } catch {
          // A default the property schema rejects leaves the property optional.
        }
      }
      // REQ-427 — carry the parameter guidance the package declared. Applied
      // after the optional wrap so the description survives the wrapper.
      if (v && typeof v.description === "string" && v.description.trim() !== "" && typeof zs?.describe === "function") {
        zs = zs.describe(v.description);
      }
      shape[k] = zs;
    }
    return z.object(shape);
  }
  if (schema.anyOf) {
    const nonNull = schema.anyOf.filter((s: any) => s?.type !== "null");
    if (nonNull.length === 1) return jsonSchemaToZod(nonNull[0]).optional();
    return z.any();
  }
  return z.any();
}

// REQ-196h — a ruleset-derived tool's claim class follows its declared
// `schema.kind`: the five read kinds claim nothing, and `create` writes the
// roster (`server`). The drain's Novel write is a separate claim (C-1).
export function packageToolClaimClass(kind: string): ClaimClass | null {
  return claimClassForRulesetKind(kind);
}

/** REQ-196h/C-1 — the drain's Novel claim, never folded into `create`. */
export function packageDrainClaimClass(): ClaimClass {
  return RULESET_DRAIN_CLAIM;
}

/**
 * REQ-196h — render a declared-create completion line from the committed roster
 * entry, never from the step inputs. A static declaration default that overlays
 * a grant is therefore reported once, at its stored value; a grant key keeps its
 * `+` form and a label-only choice reads `<Step>: <label>`.
 */
export function renderDeclaredCreateReply(
  declaration: RulesetCreationDeclaration,
  wf: RulesetCreationWorkflowState,
  entry: { id: string; stats?: Record<string, number | string> },
): string {
  const title = (s: string) => s.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  const staticKeys = new Set(Object.keys(declaration.stats ?? {}));
  const choiceKeys = new Set(wf.answers.filter((a) => !a.grant).map((a) => title(a.stepId)));
  const parts: string[] = [];
  for (const [key, value] of Object.entries(entry.stats ?? {})) {
    if (choiceKeys.has(key)) parts.push(`${key}: ${value}`);
    else if (staticKeys.has(key)) parts.push(`${key} ${value}`);
    else parts.push(`${key} +${value}`);
  }
  const line = [`${declaration.entity} created: ${wf.name} (roster://${entry.id}).`];
  if (parts.length > 0) line.push(`${parts.join(", ")}.`);
  return line.join(" ");
}

export function createRulesetSurface(server: McpServer, p: RulesetSurfacePorts): RulesetSurface {
  const {
    rulesets, registeredPackageSlugs, ok, err, raw, normId, closestMatch,
    sourceAnchor, sourceBlock, discoverCrossRefs, countReport,
    seedWarningSuffix, withSeedWarning, declaredCreateWorkflow,
  } = p;


// REQ-210c/REQ-002c1/REQ-445 — extracted catalogue entries carry a declared
// `badge_scope` (absent means `shared`). The Game Master and Editor badges see
// every entry; Player and Observer treat a `game_master` entry as absent, so it
// cannot be resolved, enumerated, hinted at, or read through an info tool.
function rulesetEntryVisible(entry: any, badge: Badge): boolean {
  if (badge === "game_master" || badge === "none") return true;
  return entry?.badge_scope !== "game_master";
}

function visibleRulesetCollection(raw: unknown, badge: Badge): Record<string, any> {
  const out: Record<string, any> = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [key, entry] of Object.entries(raw as Record<string, any>)) {
    if (rulesetEntryVisible(entry, badge)) out[key] = entry;
  }
  return out;
}

// REQ-210d — a search-index entry carries the same declared `badge_scope` as
// the model entry it indexes, and the legacy `category` refusal (REQ-381b) is
// preserved as a second signal so a package built before the field existed
// never widens its visibility. The composed rule is a floor: an entry is
// visible only when both signals admit it.
function visibleIndexEntry(entry: any, badge: Badge): boolean {
  if (!rulesetEntryVisible(entry, badge)) return false;
  if (badge === "game_master" || badge === "none") return true;
  return !["gm", "game_master"].includes(String(entry?.category ?? "").toLowerCase());
}

// REQ-210d/REQ-002c1/REQ-445 — every host search surface goes through this
// helper: hits and the reported match total are both post-filter, and an
// all-invisible result set is indistinguishable from no match.
function searchIndexVisibleWithTotal(
  slug: string,
  query: string,
  maxResults: number,
  badge: Badge,
): { hits: RulesetIndexEntry[]; total: number } {
  return rulesets.searchWithTotal(slug, query, maxResults, (entry) => visibleIndexEntry(entry, badge));
}

function searchIndexVisible(slug: string, query: string, maxResults: number, badge: Badge): RulesetIndexEntry[] {
  return searchIndexVisibleWithTotal(slug, query, maxResults, badge).hits;
}

// Generic ruleset tool handlers. Tools are expressed as data (REQ-389); the
// host dispatches on the tool's `kind` so a package's tools serve without the
// host re-parsing source Markdown.
function gatedRulesetTool(slug: string, schema: RulesetToolSchema, _toolName: string) {
  return async (args: any) => {
    if (!rulesets.isInstalled(slug)) {
      return err("STATE_CONFLICT", `Ruleset '${slug}' is not installed.`);
    }
    // REQ-672 — a re-added package whose tool digest changed keeps its old
    // handlers hidden until a restart registers the fresh schemas.
    if (rulesets.toolsHiddenPendingRestart(slug)) {
      return err(
        "STATE_CONFLICT",
        `Ruleset '${slug}' tool schemas changed; a server restart is required before its tools can be called.`,
      );
    }
    // REQ-558 — ruleset content is host-level: an installed package serves its
    // tools whether or not a Novel is bound. Hydrate lazily on first use; a
    // hydration failure (content-hash mismatch, corrupt files) surfaces here.
    let pkg: ReturnType<typeof rulesets.hydrate>;
    try {
      pkg = rulesets.hydrate(slug);
    } catch (e: any) {
      // REQ-389b — record the failed load so spec_health surfaces the rejection.
  rulesets.recordLoadFailure(slug, e.message);
  return err("STATE_CONFLICT", `Ruleset '${slug}' failed to load: ${e.message}`);
    }
    switch (schema.kind) {
      case "lookup": {
        const collection = schema.collection ?? "concepts";
        const key = String(args.key ?? args.name ?? "").toLowerCase();
        // REQ-002c1/REQ-445/REQ-210c — an entry declared `game_master` is
        // absent for the Player and Observer badges: it neither resolves,
        // enumerates, nor hints.
        const coll = visibleRulesetCollection(pkg.model[collection], getBadge());
        // REQ-558b — resolve a lookup by exact key, then by the entry's canonical
        // `name`, then by any declared `alias`. Extraction keys are heading slugs
        // (e.g. `the-veritech-fighters-2`); callers use natural names (e.g.
        // `VF-1A Veritech Fighter`), so key-only resolution is not discoverable.
        const wantNorm = normId(key);
        let entry: any;
        let matchedKey = key;
        if (coll && key in coll) {
          entry = coll[key];
        } else {
          for (const [k, v] of Object.entries(coll ?? {})) {
            const cand = v as any;
            if (normId(k) === wantNorm || normId(cand?.name) === wantNorm
              || (Array.isArray(cand?.aliases) && cand.aliases.some((a: any) => normId(a) === wantNorm))) {
              entry = cand;
              matchedKey = k;
              break;
            }
          }
        }
        if (entry) {
          // REQ-060 — verbose output: full entry; REQ-061 source quoting;
          // REQ-280 source-anchor citation — source block and source_anchor
          // derived from the matching index entry. REQ-004 — truncate.
          // REQ-112 — cross-reference discovery: when the entry's content names
          // another indexed section by anchor, surface a non-recursive pointer.
          const idxEntry = pkg.index.find((i: any) => normId(i.id) === normId(matchedKey) || normId(i.key) === normId(matchedKey) || sourceAnchorMatches(String(i.anchor ?? i.id ?? ""), String(entry?.source_anchor ?? matchedKey)));
          const body = JSON.stringify({ ...entry, ...sourceAnchor(idxEntry ?? entry), ...discoverCrossRefs(pkg, entry, idxEntry) }, null, 2);
          const payload = body + sourceBlock(idxEntry ?? entry);
          return raw(payload);
        }
        // REQ-057 canonical lookup, REQ-059 parameter-canon validation, REQ-183
        // live-index enumerations: unknown names return [NOT_FOUND] with the
        // valid values enumerated from the visible collection (REQ-002c1) and
        // a "Did you mean?" hint when a close match exists.
        // REQ-058 — tool-result fidelity: no fabricated entries, no reading of
        // ruleset Markdown after startup; lookups use the loaded index/model.
        // REQ-558b — enumerate canonical names (falling back to keys) so the
        // hint names what a caller can actually ask for.
        const validValues = Object.entries(coll ?? {}).map(([k, v]: [string, any]) => v?.name ?? k);
        const hint = closestMatch(key, validValues);
        const enumList = validValues.length > 0 ? ` Valid values: ${validValues.slice(0, 25).join(", ")}${validValues.length > 25 ? "…" : ""}.` : "";
        const didYouMean = hint ? ` Did you mean '${hint}'?` : "";
        return err("NOT_FOUND", `No '${args.key}' found in ${collection}.${didYouMean}${enumList}`);
      }
      case "search": {
        const q = String(args.query ?? "");
        // REQ-210d — hits and the reported total are both badge-filtered; a
        // blank query takes the same filter.
        const { hits, total } = searchIndexVisibleWithTotal(slug, q, args.max_results ?? 10, getBadge());
        if (hits.length === 0) return err("NOT_FOUND", `No ruleset entry matches '${q}'.`);
        // REQ-674 — compact JSON and one scoring pass for hits and total.
        const body = hits.map((h: any) => JSON.stringify({ ...h, ...sourceAnchor(h) })).join("\n");
        // REQ-113 — total match count vs returned count.
        return raw(body + countReport(hits.length, total));
      }
      case "roll": {
        try {
          // REQ-558c — a roll tool may declare `defaultDice` when the notation is
          // fixed by the ruleset (e.g. a percentile skill check). Caller-supplied
          // dice/notation still override it.
          const fallback = schema.defaultDice ?? "1d20";
          const notation = String(args.dice ?? args.notation ?? fallback);
          const label = args.skill ? `${args.skill} check` : (args.notation ?? args.dice ?? fallback);
          let r = rollDice(notation, args.seed);
          const extra = Number(args.modifier ?? 0);
          if (extra !== 0) {
            r = { total: r.total + extra, dice: r.dice, modifier: r.modifier + extra, notation: r.notation };
          }
          // REQ-003 — roll transparency: notation, per-die results, modifiers,
          // total. The selected-faces contract (REQ-003b) is honored when the
          // dice breakdown is reported individually, as here. A zero modifier
          // is still reported so the modifier line is always present.
          const parts = [`${label} (${r.notation}${extra !== 0 ? ` ${extra > 0 ? "+" : "-"} ${Math.abs(extra)}` : ""})`];
          parts.push(`**${r.total}**`);
          if (r.dice.length > 1) parts.push(`(${r.dice.join(" + ")})`);
          if (extra !== 0) parts.push(`modifier ${extra > 0 ? "+" : "-"} ${Math.abs(extra)}`);
          else parts.push(`modifier +0`);
          return ok(parts.join(" → ") + seedWarningSuffix(args.seed));
        } catch (e: any) {
          return err("INVALID_INPUT", e.message);
        }
      }
      case "table": {
        const collection = schema.collection ?? "tables";
        // REQ-558b — a table tool resolves against its declared collection and,
        // when the caller names a generation table, against generation_tables too.
        const tables = { ...(pkg.model.generation_tables ?? {}), ...(pkg.model[collection] ?? {}) } as Record<string, any>;
        const name = String(args.table ?? args.name ?? "");
        // REQ-558b — resolve by exact key, then entry `name`, then `alias`.
        let table = name ? tables[name] ?? tables[name.toLowerCase()] : undefined;
        if (!table && name) {
          const wantNorm = normId(name);
          const hit = Object.entries(tables).find(([k, v]: [string, any]) =>
            normId(k) === wantNorm || normId(v?.name) === wantNorm
            || (Array.isArray(v?.aliases) && v.aliases.some((a: any) => normId(a) === wantNorm)));
          if (hit) table = hit[1];
        }
        if (!table) {
          const valid = Object.entries(tables).map(([k, v]: [string, any]) => v?.name ?? k);
          const hint = closestMatch(name, valid);
          const didYouMean = hint ? ` Did you mean '${hint}'?` : "";
          const enumList = valid.length > 0 ? ` Valid tables: ${valid.slice(0, 25).join(", ")}.` : "";
          return err("NOT_FOUND", `No table '${name}' found.${didYouMean}${enumList}`);
        }
        const rows = Array.isArray(table) ? table : (Array.isArray(table.rows) ? table.rows : null);
        if (rows) {
          const rng = args.seed ? createRng(args.seed) : null;
          const idx = rng ? rng.roll(rows.length) - 1 : sessionRoll(rows.length) - 1;
          const row = rows[Math.max(0, Math.min(idx, rows.length - 1))];
          return withSeedWarning(raw(JSON.stringify(row, null, 2)), args.seed);
        }
        return raw(JSON.stringify(table, null, 2));
      }
      case "info": {
        // REQ-389 — an info-kind tool (e.g. core_mechanic) returns the model
        // entry's content, not the tool's own description. REQ-558a — resolve
        // explicitly from model.info[toolName] first, then scan collections for a
        // key matching the tool name. REQ-210c — an entry declared
        // `game_master` is absent for the Player and Observer badges.
        const badge = getBadge();
        const want = normId(schema.name);
        const declared: any = (pkg.model as any).info?.[schema.name] ?? (pkg.model as any).info?.[want] ?? null;
        let infoEntry: any = declared && rulesetEntryVisible(declared, badge) ? declared : null;
        if (!infoEntry) {
          for (const coll of Object.values(pkg.model) as any[]) {
            if (!coll || typeof coll !== "object" || Array.isArray(coll)) continue;
            const hit = Object.keys(coll).find((k) => normId(k) === want);
            if (hit && rulesetEntryVisible(coll[hit], badge)) { infoEntry = coll[hit]; break; }
          }
        }
        if (infoEntry) {
          const text = typeof infoEntry.description === "string" ? infoEntry.description
            : typeof infoEntry.content === "string" ? infoEntry.content
            : typeof infoEntry.text === "string" ? infoEntry.text
            : JSON.stringify(infoEntry, null, 2);
          return ok(text + sourceBlock({ ...infoEntry, anchor: infoEntry.anchor ?? schema.name }));
        }
        // REQ-558a — an info tool with no backing model entry is an extraction
        // defect; return [NOT_FOUND] rather than echoing the tool description.
        return err("NOT_FOUND", `No model entry backs info tool '${schema.name}' in ruleset '${slug}'.`);
      }
      case "create": return declaredCreateWorkflow(slug, schema, pkg, args);
      default: return err("UNIMPLEMENTED", `Ruleset tool kind '${(schema as any).kind}' is not supported by this host.`);
    }
  };
}

// Register ruleset-prefixed tools for every installed package (REQ-379).
// REQ-389b/REQ-393 — a package that fails loading (e.g. content-hash mismatch)
// is recorded and skipped; the host boots and serves the other packages.
const rulesetLoadErrors: { slug: string; reason: string }[] = [];
function clearPackageLoadErrors(slug: string): void {
  for (let i = rulesetLoadErrors.length - 1; i >= 0; i--) {
    if (rulesetLoadErrors[i].slug === slug) rulesetLoadErrors.splice(i, 1);
  }
}
// REQ-672 — the tool digest recorded at handler registration, compared on a
// later reload to decide whether the existing handlers are still current.
const registeredToolDigests = new Map<string, string>();
// REQ-558 — register one installed package's derived tools. Extracted from the
// startup loop so `manage_ruleset (action: install)` serves a package
// immediately, without a restart.
function registerPackageTools(slug: string): void {
  if (registeredPackageSlugs.has(slug)) return;
  let schemas: ReturnType<typeof rulesets.toolSchemas>;
  try {
    schemas = rulesets.toolSchemas(slug);
  } catch (e: any) {
    rulesetLoadErrors.push({ slug, reason: e.message });
    return;
  }
  clearPackageLoadErrors(slug);
  registeredPackageSlugs.add(slug);
  registeredToolDigests.set(slug, computeToolDigest(schemas));
  rulesets.clearToolsHiddenPendingRestart(slug);
  // REQ-430 — flag non-conformant declared tools at load (no index hydration).
  rulesets.validateDeclaredToolSchemas(slug, schemas);
  for (const schema of schemas) {
    const toolName = `${slug}_${schema.name}`;
    // REQ-450/REQ-430 — ruleset-derived tools read indexed data
    // (lookup/search/info) or generate a roll/table result; `create` (REQ-042g)
    // is the one mutating kind (pending workflow + roster entry), so hints are kind-specific.
    const annotations = rulesetAnnotations(schema.kind);
    try {
      server.registerTool(toolName, {
        title: schema.title ?? schema.name,
        description: `${schema.description ?? ""} (ruleset: ${slug})`,
        inputSchema: jsonSchemaToZod(schema.inputSchema),
        annotations,
      }, gatedRulesetTool(slug, schema, toolName));
    } catch {
      // Tool name already registered or schema unrecoverable — skip.
    }
  }
}

// REQ-389c — register a package's declared resources and keep the SDK handle so
// removal can deregister them. The handle's remove() deletes the fixed or
// template registration and emits resources/list_changed. Tools have no
// equivalent in this host: ToolRegistry.define has no remove and a reinstall
// would collide, so tools stay filtered by the installed set.
const packageResourceKeys = new Set<string>();
const packageResourceHandles = new Map<string, Array<{ remove(): void }>>();
// REQ-389c — a package declares its resources' media type; the conformance
// wrappers keep that declaration instead of imposing the catalog default.
const packageResourceMedia = new Map<string, string>();
const packageResourceUrisBySlug = new Map<string, string[]>();
function isPackageResourceUri(uri: string): boolean {
  return packageResourceMedia.has(uri);
}
function packageResourceMime(uri: string): string | undefined {
  return packageResourceMedia.get(uri);
}
function registerPackageResources(slug: string): void {
  let declarations: any[];
  try {
    declarations = rulesets.resourceDeclarations(slug);
  } catch {
    // An unreadable resources.json contributes nothing; tools still serve.
    return;
  }
  for (const declaration of declarations) {
    const name = typeof declaration?.name === "string" ? declaration.name.trim() : "";
    if (!name) continue;
    const key = `pkg:${slug}:${name}`;
    if (packageResourceKeys.has(key)) continue;
    const uri = typeof declaration?.uri === "string" && declaration.uri ? declaration.uri : `ruleset://${slug}/${name}`;
    const mimeType = typeof declaration?.mimeType === "string" ? declaration.mimeType : "application/json";
    const text = typeof declaration?.text === "string" ? declaration.text : JSON.stringify(declaration?.content ?? null);
    try {
      const handle = server.registerResource(key, uri, { title: declaration?.title ?? name, mimeType }, async () => ({
        contents: rulesets.isInstalled(slug) ? [{ uri, text, mimeType }] : [],
      }));
      packageResourceKeys.add(key);
      const handles = packageResourceHandles.get(slug) ?? [];
      handles.push(handle as unknown as { remove(): void });
      packageResourceHandles.set(slug, handles);
      packageResourceMedia.set(uri, mimeType);
      const uris = packageResourceUrisBySlug.get(slug) ?? [];
      uris.push(uri);
      packageResourceUrisBySlug.set(slug, uris);
    } catch {
      // Duplicate URI/name: the first registration wins.
    }
  }
}

// REQ-389c — deregister a removed package's resources and reopen its keys so a
// reinstall can register the same URIs again.
function deregisterPackageResources(slug: string): void {
  for (const handle of packageResourceHandles.get(slug) ?? []) {
    try {
      handle.remove();
    } catch {
      // Already removed, or never registered; nothing left to deregister.
    }
  }
  packageResourceHandles.delete(slug);
  for (const uri of packageResourceUrisBySlug.get(slug) ?? []) packageResourceMedia.delete(uri);
  packageResourceUrisBySlug.delete(slug);
  for (const key of [...packageResourceKeys]) {
    if (key.startsWith(`pkg:${slug}:`)) packageResourceKeys.delete(key);
  }
}

// REQ-672 — refresh a package's resources by deregistering its prior fixed
// resources and re-registering the declarations currently on disk.
function refreshPackageResources(slug: string): void {
  deregisterPackageResources(slug);
  registerPackageResources(slug);
}

// REQ-672 — apply the manager's reload classification to the live surface.
// Handlers still in the transport stay registered; visibility and the
// hidden-pending-restart marker decide which of them the surface serves.
function reloadPackages(): RulesetReloadResponse {
  const classification = rulesets.reload({ previouslyRegistered: registeredPackageSlugs });
  const restart_required: RulesetReloadResponse["restart_required"] = [];
  const digestFor = (slug: string): string => computeToolDigest(rulesets.toolSchemas(slug));
  const restartEntry = (slug: string, previousDigest: string, currentDigest: string) => ({
    slug,
    reason: `Ruleset '${slug}' tool schemas changed (tool digest ${previousDigest} -> ${currentDigest}); restart the server to load the updated tools.`,
    previous_tool_digest: previousDigest,
    current_tool_digest: currentDigest,
  });

  for (const slug of classification.added) {
    rulesets.clearToolsHiddenPendingRestart(slug);
    registerPackageTools(slug);
    registerPackageResources(slug);
  }
  for (const slug of classification.re_added) {
    const previousDigest = registeredToolDigests.get(slug);
    const currentDigest = digestFor(slug);
    if (previousDigest !== undefined && previousDigest === currentDigest) {
      rulesets.clearToolsHiddenPendingRestart(slug);
      refreshPackageResources(slug);
    } else {
      rulesets.setToolsHiddenPendingRestart(slug);
      refreshPackageResources(slug);
      restart_required.push(restartEntry(slug, previousDigest ?? "", currentDigest));
    }
  }
  for (const slug of classification.changed) {
    refreshPackageResources(slug);
    const previousDigest = registeredToolDigests.get(slug);
    const currentDigest = digestFor(slug);
    if (previousDigest !== currentDigest) {
      restart_required.push(restartEntry(slug, previousDigest ?? "", currentDigest));
    }
  }
  for (const slug of classification.removed) {
    deregisterPackageResources(slug);
    rulesets.clearToolsHiddenPendingRestart(slug);
    clearPackageLoadErrors(slug);
  }
  for (const error of classification.errors) {
    deregisterPackageResources(error.slug);
    rulesets.clearToolsHiddenPendingRestart(error.slug);
    clearPackageLoadErrors(error.slug);
  }
  restart_required.sort((a, b) => a.slug.localeCompare(b.slug));
  return { ...classification, restart_required };
}
  function registerInstalledPackages(): void {
    for (const slug of rulesets.installedSlugs()) {
      registerPackageTools(slug);
      registerPackageResources(slug);
    }
  }

  return {
    registerPackageTools,
    registerPackageResources,
    deregisterPackageResources,
    reloadPackages,
    registerInstalledPackages,
    isPackageResourceUri,
    packageResourceMime,
    searchIndexVisible,
    searchIndexVisibleWithTotal,
    visibleIndexEntry,
    loadErrors: rulesetLoadErrors,
    clearPackageLoadErrors,
    packageToolClaimClass,
    packageDrainClaimClass,
  };
}
