// MCP transport surface — the `tools/list`, `prompts/*`, `resources/*`, and
// capability wrappers, moved out of `index.ts` during stage 5 of its split
// (2026-11-28). REQ-022b, REQ-023a, REQ-031a/REQ-032a, REQ-137b, REQ-214c,
// REQ-389c, REQ-391a–REQ-391c, REQ-426a/REQ-426c, REQ-568, REQ-570, REQ-580,
// REQ-581.
//
// The installer bodies are unchanged: the factory head destructures the ports
// object so every body reads exactly as it did, except four lines that write the
// two measurement caches (now a setter and an invalidator, because `index.ts`
// still reads them) and two that read the active Novel through an accessor.
// `main()` in `index.ts` keeps its call order and asks the returned surface for
// each step.

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  ErrorCode,
  GetPromptRequestSchema,
  ListPromptsRequestSchema,
  ListResourceTemplatesRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  McpError,
  ReadResourceRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { PROMPT_GATE, RESOURCE_GATE, promptAllowed, promptRefusalFor, resourceAllowed } from "../core/badge-gate.js";
import { insertSourceHeader, jsonToMarkdown } from "../core/resource-markdown.js";
import { getBadge } from "../core/server.js";
import type { Badge, NovelState } from "../core/state.js";
import { hiddenActionAliases, hiddenAliasNames } from "../core/surface-aliases.js";
import type { RulesetManager, RulesetPrompt } from "../rulesets.js";
import type { SurfaceRegistry } from "../surface-report.js";
import type { ToolRegistry } from "../tool-registry.js";

/**
 * Everything the wrappers need from the entry point. Nothing here is a snapshot
 * of mutable state: the active Novel crosses as an accessor and the two
 * measurement caches cross as a setter and an invalidator. Maps and managers
 * cross by reference.
 */
export interface TransportPorts {
  /** The active Novel changes per call, so it cannot be captured by value. */
  activeNovel(): NovelState | undefined;
  /** REQ-392/REQ-568 — `liveToolCache` stays `index.ts`'s binding. */
  setLiveCatalog(tools: any[] | null): void;
  /** `surfaceMeasurementCache` stays `index.ts`'s binding. */
  invalidateSurfaceMeasurement(): void;
  surfaceRegistry(): SurfaceRegistry | null;
  toolRegistry: ToolRegistry;
  toolsVisibleToBadge(name: string, badge: Badge, annotations?: { readOnlyHint?: boolean }): boolean;
  annotateRulesetScope<T extends { name: string; _meta?: Record<string, any> }>(tools: T[], all: boolean): T[];
  packageToolVisible(name: string): boolean;
  packageSlugForTool(name: string): string | undefined;
  rulesets: RulesetManager;
  scopedCatalog<T extends { name: string }>(tools: T[], all?: boolean): T[];
  projectToolList<T extends { name: string }>(tools: T[], group?: string, profile?: string): T[];
  packagePrompts: ReadonlyMap<string, { slug: string; prompt: RulesetPrompt }>;
  packagePromptList(): Array<{ name: string; title: string; description: string }>;
  applyPromptBudget(text: string): string;
  appsNegotiated(): boolean;
  toHtml(markdown: string): string;
  packageResourceMime(uri: string): string | undefined;
  isPackageResourceUri(uri: string): boolean;
}

/** The steps `main()` calls, in the order it calls them. */
export interface TransportSurface {
  installBadgeFilteredToolList(): void;
  installPackagePromptSurface(): void;
  installBadgeFilteredResourceList(): void;
  installConformantResourceTemplates(): void;
  installConformantResourceRead(): void;
  installConformantCapabilities(): void;
  warmCatalogCache(): Promise<void>;
}

export function createTransportSurface(server: McpServer, p: TransportPorts): TransportSurface {
const {
  surfaceRegistry, toolRegistry, toolsVisibleToBadge, annotateRulesetScope,
  packageToolVisible, packageSlugForTool, rulesets, scopedCatalog,
  projectToolList, packagePrompts, packagePromptList, applyPromptBudget,
  appsNegotiated, toHtml, packageResourceMime, isPackageResourceUri,
  setLiveCatalog, invalidateSurfaceMeasurement,
} = p;
// REQ-581 — strip compatibility aliases from a tool list. Shared by the
// request handler and the startup warm-up so measurements never depend on the
// last caller's badge.
function stripHiddenCatalog(tools: any[]): any[] {
  const hiddenTools = hiddenAliasNames(surfaceRegistry());
  const hiddenActions = hiddenActionAliases(surfaceRegistry());
  return tools
    .filter((tool: any) => !hiddenTools.has(tool.name))
    .map((tool: any) => {
      const hidden = [...hiddenActions.keys()]
        .filter((key) => key.startsWith(`${tool.name}.`))
        .map((key) => key.slice(tool.name.length + 1));
      if (hidden.length === 0) return tool;
      const clone = structuredClone(tool);
      const actionSchema = clone?.inputSchema?.properties?.action;
      if (Array.isArray(actionSchema?.enum)) {
        actionSchema.enum = actionSchema.enum.filter((value: string) => !hidden.includes(value));
      }
      return clone;
    });
}
let originalToolListHandler: ((request: any, extra: any) => Promise<any>) | null = null;
// REQ-389c — the served catalog and the measured cache share one projection:
// hidden compatibility aliases out, uninstalled packages out.
function canonicalToolCatalog(tools: any[]): any[] {
  return stripHiddenCatalog(tools).filter((tool: any) => packageToolVisible(tool.name));
}
async function warmCatalogCache(): Promise<void> {
  if (!originalToolListHandler) return;
  try {
    const full = await originalToolListHandler({ method: "tools/list", params: { _meta: { profile: "full" } } }, {});
    setLiveCatalog(canonicalToolCatalog(full?.tools ?? []));
    invalidateSurfaceMeasurement();
  } catch {
    // Best-effort: the first tools/list request warms the cache instead.
  }
}

// REQ-137b — badge-filtered `tools/list`. The MCP SDK's high-level McpServer
// owns the ListTools handler; wrap it (reusing the SDK's tool serialization)
// so the active badge filters the returned catalog. Best-effort: if the handler
// is not reachable, the unfiltered catalog is served and a diagnostic is logged.
function installBadgeFilteredToolList(): void {
  const low = (server as any).server;
  const original = low?._requestHandlers?.get?.("tools/list");
  if (typeof original !== "function") {
    process.stderr.write("[holonovel] badge-filtered tools/list unavailable; serving unfiltered catalog\n");
    return;
  }
  originalToolListHandler = original;
  low.setRequestHandler(ListToolsRequestSchema, async (req: any, extra: any) => {
    const full = await original(req, extra);
    const badge = getBadge();
    const canonical = canonicalToolCatalog(full?.tools ?? []);
    // Cache the unfiltered canonical catalog so health measurements do not
    // depend on the last caller's badge (REQ-392, REQ-568).
    setLiveCatalog(canonical as any[]);
    invalidateSurfaceMeasurement();
    const visible = canonical.filter((tool: any) =>
      toolsVisibleToBadge(tool.name, badge, tool?.annotations ?? toolRegistry.get(tool.name)?.config.annotations));
    // REQ-570/580 — group and profile projection. The default profile is
    // `full`, so an unconfigured server serves the same catalog as before.
    // Group and profile are non-standard list parameters; MCP carries them in
    // `_meta`, which the request schema preserves. Direct handler calls may
    // still pass them at the top level.
    const params = req?.params ?? {};
    const meta = params._meta ?? {};
    const requestedGroup = typeof params.group === "string"
      ? params.group
      : typeof meta.group === "string" ? meta.group : undefined;
    const requestedProfile = typeof params.profile === "string"
      ? params.profile
      : typeof meta.profile === "string" ? meta.profile : undefined;
    const requestedScope = typeof params.scope === "string"
      ? params.scope
      : typeof meta.scope === "string" ? meta.scope : undefined;
    // REQ-391b — a single ruleset's tool set on demand, distinct from the
    // default listing. Ruleset identity comes from the registered catalog and
    // the install set, never from hydration (REQ-390a).
    const requestedRuleset = typeof params.ruleset === "string"
      ? params.ruleset
      : typeof meta.ruleset === "string" ? meta.ruleset : undefined;
    if (requestedGroup && !surfaceRegistry()?.taxonomy.groups.includes(requestedGroup)) {
      throw new McpError(ErrorCode.InvalidParams, `[INVALID_INPUT] unknown group: ${requestedGroup}`);
    }
    if (requestedRuleset !== undefined) {
      // REQ-391a/REQ-570 give `scope` and `group` their own meanings; combining
      // either with a ruleset filter is refused rather than given a precedence
      // the spec does not define.
      if (requestedScope !== undefined || requestedGroup !== undefined) {
        throw new McpError(ErrorCode.InvalidParams, "[INVALID_INPUT] conflicting filters: ruleset cannot be combined with scope or group");
      }
      if (!rulesets.installedSlugs().includes(requestedRuleset)) {
        throw new McpError(ErrorCode.InvalidParams, `[INVALID_INPUT] unknown ruleset: ${requestedRuleset}`);
      }
    }
    // REQ-391a — absent a filter, the default listing is infrastructure plus
    // the active Novel's ruleset; `scope=all` returns the full catalog. A
    // group selection is itself the filter, so it spans the full catalog.
    const base = requestedRuleset !== undefined
      ? visible.filter((tool: any) => packageSlugForTool(tool.name) === requestedRuleset)
      : requestedGroup
        ? visible
        : scopedCatalog(visible as Array<{ name: string }>, requestedScope === "all");
    const tools = annotateRulesetScope(
      projectToolList(base as Array<{ name: string }>, requestedGroup, requestedProfile) as any,
      requestedScope === "all",
    );
    // REQ-391c — paginate an oversized listing at a tool boundary. The cursor
    // binds to this request's scope/profile/group so a page cannot be resumed
    // under a different projection; the default scoped listing's size depends
    // on the active scope, never on the installed-package count.
    const pageSignature = `${requestedScope ?? "scoped"}|${requestedProfile ?? "full"}|${requestedGroup ?? ""}|${requestedRuleset ?? ""}`;
    const maxBytes = Number(process.env.TTRPG_TOOLS_LIST_MAX_BYTES ?? 262144);
    const cursor = typeof params.cursor === "string" ? params.cursor : undefined;
    let start = 0;
    if (cursor) {
      try {
        const decoded = JSON.parse(Buffer.from(cursor, "base64url").toString("utf-8"));
        if (decoded?.s !== pageSignature || !Number.isInteger(decoded?.o) || decoded.o < 0) throw new Error("cursor mismatch");
        start = decoded.o;
      } catch {
        throw new McpError(ErrorCode.InvalidParams, "[INVALID_INPUT] invalid tools/list cursor. Corrective action: restart the listing without a cursor.");
      }
    }
    const finish = (list: any[]): any => {
      const remaining = list.slice(start);
      if (!Number.isFinite(maxBytes) || maxBytes <= 0
        || Buffer.byteLength(JSON.stringify({ tools: remaining }), "utf-8") <= maxBytes) {
        return { ...full, tools: remaining };
      }
      let end = remaining.length;
      while (end > 1 && Buffer.byteLength(JSON.stringify({ tools: remaining.slice(0, end) }), "utf-8") > maxBytes) end--;
      const page = remaining.slice(0, end);
      const nextCursor = Buffer.from(JSON.stringify({ s: pageSignature, o: start + end }), "utf-8").toString("base64url");
      return { ...full, tools: page, nextCursor };
    };
    // REQ-214c — when the active Novel is bound to a ruleset, `resolve_mechanic`'s
    // `table` parameter advertises the generation-table domain from that
    // ruleset's model. A zero-table ruleset keeps the permissive string; the
    // call path returns the "no tables" message.
    const activeNovel = p.activeNovel();
    if (activeNovel?.ruleset && rulesets.isInstalled(activeNovel.ruleset)) {
      try {
        const model: any = rulesets.hydrate(activeNovel.ruleset).model;
        const names = Object.keys(model?.generation_tables ?? {});
        if (names.length > 0) {
          const patched = tools.map((tool: any) => {
            if (tool?.name !== "resolve_mechanic") return tool;
            const props = tool.inputSchema?.properties;
            if (!props?.table) return tool;
            return { ...tool, inputSchema: { ...tool.inputSchema, properties: { ...props, table: { ...props.table, enum: names } } } };
          });
          return finish(patched);
        }
      } catch { /* hydration failures surface at call time */ }
    }
    return finish(tools);
  });
}

// REQ-023a/REQ-389c — package prompts are advertised and served through a
// wrapper over the SDK's prompt handlers. The SDK has no prompt deregistration
// API, so the host-owned map is authoritative for the installed set.
function installPackagePromptSurface(): void {
  const low = (server as any).server;
  const originalList = low?._requestHandlers?.get?.("prompts/list");
  const originalGet = low?._requestHandlers?.get?.("prompts/get");
  if (typeof originalList !== "function" || typeof originalGet !== "function") {
    process.stderr.write("[holonovel] package prompt surface unavailable; serving host prompts only\n");
    return;
  }
  low.setRequestHandler(ListPromptsRequestSchema, async (req: any, extra: any) => {
    const result = await originalList(req, extra);
    // REQ-031a/REQ-032a — the prompt list is a badge-filtered surface. The
    // shipped host prompts all declare `shared`, so the filtered list equals
    // the full list today; a future GM-gated prompt is filtered here.
    const badge = getBadge();
    const prompts = [...(result?.prompts ?? []), ...packagePromptList()]
      .filter((prompt: any) => promptAllowed(PROMPT_GATE, badge, String(prompt?.name ?? "")));
    return { ...result, prompts };
  });
  low.setRequestHandler(GetPromptRequestSchema, async (req: any, extra: any) => {
    const name = req?.params?.name;
    const promptDenial = typeof name === "string" ? promptRefusalFor(PROMPT_GATE, getBadge(), name) : null;
    if (promptDenial) throw new McpError(ErrorCode.InvalidParams, promptDenial);
    const entry = packagePrompts.get(name);
    if (!entry) return originalGet(req, extra);
    const active = p.activeNovel();
    if (active?.ruleset && active.ruleset !== entry.slug) {
      throw new McpError(
        ErrorCode.InvalidParams,
        `[ERROR] [INVALID_INPUT] Prompt '${name}' belongs to ruleset '${entry.slug}'; active Novel uses '${active.ruleset}'.`,
      );
    }
    return {
      description: entry.prompt.title ?? name,
      messages: [{
        role: "user",
        content: { type: "text" as const, text: applyPromptBudget(entry.prompt.text) },
      }],
    };
  });
}

// REQ-022b/REQ-426c — every listed resource declares a title and media type;
// `ui://` entries are absent to a client that has not negotiated the MCP Apps
// extension. Package-declared resources keep the media type their manifest
// declares (REQ-389c). Badge gating (REQ-031a/REQ-032a/REQ-032c) stays first:
// the wrapper removes entries that are wholly GM-only for the Player badge.
const CONFORMANT_MARKDOWN_MIME = "text/markdown";
const CONFORMANT_UI_MIME = "text/html;profile=mcp-app";
function conformantResourceMime(uri: string): string {
  return packageResourceMime(uri) ?? (uri.startsWith("ui://") ? CONFORMANT_UI_MIME : CONFORMANT_MARKDOWN_MIME);
}
function installBadgeFilteredResourceList(): void {
  const low = (server as any).server;
  const original = low?._requestHandlers?.get?.("resources/list");
  if (typeof original !== "function") {
    process.stderr.write("[holonovel] badge-filtered resources/list unavailable; serving full list\n");
    return;
  }
  low.setRequestHandler(ListResourcesRequestSchema, async (req: any, extra: any) => {
    const result = await original(req, extra);
    const badge = getBadge();
    const negotiated = appsNegotiated();
    const resources = (result?.resources ?? [])
      .filter((resource: any) => !(String(resource?.uri ?? "").startsWith("ui://") && !negotiated))
      .filter((resource: any) => resourceAllowed(RESOURCE_GATE, badge, String(resource?.uri ?? "")))
      .map((resource: any) => {
        const uri = String(resource?.uri ?? "");
        return { ...resource, title: resource?.title ?? resource?.name ?? uri, mimeType: conformantResourceMime(uri) };
      });
    return { ...result, resources };
  });
}

// REQ-022b/REQ-426c — the template list follows the same two rules. Templates
// are not badge-filtered today; only the media type and the `ui://` gate apply.
function installConformantResourceTemplates(): void {
  const low = (server as any).server;
  const original = low?._requestHandlers?.get?.("resources/templates/list");
  if (typeof original !== "function") {
    process.stderr.write("[holonovel] resources/templates/list unavailable; serving full templates\n");
    return;
  }
  low.setRequestHandler(ListResourceTemplatesRequestSchema, async (req: any, extra: any) => {
    const result = await original(req, extra);
    const negotiated = appsNegotiated();
    const resourceTemplates = (result?.resourceTemplates ?? [])
      .filter((template: any) => !(String(template?.uriTemplate ?? "").startsWith("ui://") && !negotiated))
      .map((template: any) => {
        const uriTemplate = String(template?.uriTemplate ?? "");
        return {
          ...template,
          title: template?.title ?? template?.name ?? uriTemplate,
          mimeType: packageResourceMime(uriTemplate) ?? (uriTemplate.startsWith("ui://") ? CONFORMANT_UI_MIME : CONFORMANT_MARKDOWN_MIME),
        };
      });
    return { ...result, resourceTemplates };
  });
}

// REQ-022b — `resources/read` returns Markdown with a source header. The
// handler's own `?format=` handling is preserved: `json` passes a structured
// payload through byte-for-byte (REQ-425a), `html` keeps the HTML renderer, and
// the default renders Markdown. `ui://` and package-declared resources are
// exempt (REQ-426a/REQ-389c).
function installConformantResourceRead(): void {
  const low = (server as any).server;
  const original = low?._requestHandlers?.get?.("resources/read");
  if (typeof original !== "function") {
    process.stderr.write("[holonovel] resources/read unavailable; serving handler output unchanged\n");
    return;
  }
  low.setRequestHandler(ReadResourceRequestSchema, async (req: any, extra: any) => {
    const requested = String(req?.params?.uri ?? "");
    let url: URL;
    try {
      url = new URL(requested);
    } catch {
      return original(req, extra);
    }
    // The SDK matches fixed registrations on the exact string, and a template
    // with a literal suffix does not accept a query. A query therefore needs an
    // explicit dispatch: fixed registrations always get the query-free URI, and
    // a template gets it too unless the template is one of the three handlers
    // that read `?format=` itself (they key on `resourceKey`, which strips the
    // query). Every other template receives the query-free URI and the format
    // branch below applies the catalog.
    let dispatched = req;
    if (url.search !== "") {
      const bare = new URL(requested);
      bare.search = "";
      const bareString = bare.toString();
      const registrations = server as any;
      const templates: Record<string, any> = registrations._registeredResourceTemplates ?? {};
      const FORMAT_AWARE_TEMPLATES = new Set(["npc-single", "lore-single", "codex-single"]);
      const fixedBare = Boolean(registrations._registeredResources?.[bareString]);
      const formatAwareAsGiven = Object.entries(templates).some(([name, template]) =>
        FORMAT_AWARE_TEMPLATES.has(name) && template?.resourceTemplate?.uriTemplate?.match?.(requested));
      const templateBare = Object.values(templates).some((template) => template?.resourceTemplate?.uriTemplate?.match?.(bareString));
      // A fixed registration outranks a template that would also match the
      // query string; otherwise a format-aware template keeps the query.
      if (bareString !== requested && (fixedBare || (!formatAwareAsGiven && templateBare))) {
        dispatched = { ...req, params: { ...req.params, uri: bareString } };
      }
    }
    const result = await original(dispatched, extra);
    if (requested.startsWith("ui://") || isPackageResourceUri(requested)) return result;
    const format = url.searchParams.get("format") ?? "markdown";
    const contents = (result?.contents ?? []).map((content: any) => {
      const text = typeof content?.text === "string" ? content.text : "";
      const mime = String(content?.mimeType ?? "");
      if (format === "json") {
        if (mime.startsWith("application/json")) return content;
        return {
          ...content,
          text: `[ERROR] [INVALID_INPUT] Format 'json' is not supported for ${requested}. Supported: markdown, html.`,
          mimeType: CONFORMANT_MARKDOWN_MIME,
        };
      }
      if (format === "html") {
        if (mime.startsWith("text/html")) return content;
        return { ...content, text: toHtml(text), mimeType: "text/html" };
      }
      if (mime.startsWith("application/json")) {
        let rendered: string;
        try {
          rendered = jsonToMarkdown(JSON.parse(text));
        } catch {
          rendered = text;
        }
        return { ...content, text: insertSourceHeader(rendered, requested), mimeType: CONFORMANT_MARKDOWN_MIME };
      }
      if (mime.startsWith("text/markdown") || mime.startsWith("text/plain") || mime === "") {
        return { ...content, text: insertSourceHeader(text, requested), mimeType: CONFORMANT_MARKDOWN_MIME };
      }
      return content;
    });
    return { ...result, contents };
  });
}

// Appendix D — the advertised capability set names exactly the surfaces the
// server implements: no `listChanged` on tools, resources, or prompts and no
// `resources.subscribe`. The SDK sets `listChanged: true` at first registration;
// this merged override is the last word before the transport connects. The
// capability blocks remain, so list-change notifications stay legal.
function installConformantCapabilities(): void {
  server.server.registerCapabilities({
    tools: { listChanged: false },
    resources: { listChanged: false },
    prompts: { listChanged: false },
  });
}
return {
  installBadgeFilteredToolList,
  installPackagePromptSurface,
  installBadgeFilteredResourceList,
  installConformantResourceTemplates,
  installConformantResourceRead,
  installConformantCapabilities,
  warmCatalogCache,
};
}
