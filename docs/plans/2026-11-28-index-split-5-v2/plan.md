# Plan — Split `index.ts`, stage 5: the MCP request-handler surface leaves the entry point

**Date:** 2026-11-28 · **Kind:** planned · **Depth:** standard · **Revision:** 1 ·
**Increment:** `docs/plans/2026-11-28-index-split-5-v2` ·
**Rollback cost:** 1 (reversible edit: one module added, one 358-line slice replaced by a 16-line
ports literal, five import hunks, 18 anchor literals shifted, docs updated) ·
**Evidence:** git HEAD `5b6570ea14913d34f4fab0dcf948e648c2ee51a3`; `wc -l < holonovel/src/index.ts`
prints `16454`; `npm run check:fast` prints `50 passed, 0 failed` / `check:fast: PASS`;
`npm --prefix holonovel run test:all` prints `60 passed, 0 failed`; `npm run check-context-audit`
prints `177 observed keys, 186 call sites, 192 rows` / `context audit: PASS`;
`npm run check-anchors` prints `predicates current`.
**Trust boundary:** a `repo` premise is read from this checkout at the stated HEAD; a `recipe`
premise is the printed output of the same commands run once against a detached worktree of that
same commit (`git worktree add --detach /tmp/opencode/split5wt 5b6570ea`) with this plan's edits
applied. Both are stated as such below.

**Relation to prior reviews.** The PLAN-TARGET stamp this plan supersedes is
`docs/plans/2026-11-28-index-split-5/plan.md` (sha256 `035806a2…`), which plan review refused with
one blocking and one non-blocking finding. Both are addressed here, and this is a new directory
because that plan is immutable once stamped.

- **F1 (blocking, stale baseline).** That plan measured at HEAD `adafd51` and 16,349 lines; the card
  is based on `5b6570ea` where `index.ts` is `16454` lines because commit `5b6570ea` added the
  `declaredCreateWorkflow`/`drainDeclaredCreation` block at `index.ts:16351-16454`, below the slice.
  Its P0 expectation (`16349`) and its done-bar (`≤16,050`) were therefore unattainable. This plan
  re-measures every number at `5b6570ea` and states the post-move count as measured, not projected:
  `16454 − 358 + 16 − 1 − 5 + 1 = 16107`, and that exact recipe was executed once and printed
  `16107`.
- **F2 (non-blocking, evidence drift).** That plan cited four helper lines that had moved
  (`installBadgeFilteredToolList`, `installPackagePromptSurface`, `CONFORMANT_*`, and
  `installConformantResourceRead`). This plan cites only the block bounds and symbol names, and its
  P1 re-prints the bounds and the 35-name sweep before any edit, so a stale citation cannot survive
  the first step.
- The `check-context-audit` finding from the review of the stage-4 plan is also re-checked here, not
  inherited (see Decision D5 and P1's zero-hit assertion).

## Context

ROADMAP section `## Split \`index.ts\` (P2)` (`ROADMAP.md:15-28`) records four landed stages —
knowledge (`2026-11-17-index-split-1`), world CRUD (`2026-11-18-index-split-2`), world-model
(`2026-11-18-index-split-3`), and the synthesis router (`2026-11-28-index-split-4`) — and ends
"Extract next: dispatch and the ruleset surface." This is stage 5: the dispatch surface.

"Dispatch" here is the MCP request-handler wrapper cluster, not the `tools/call` guard. It is one
contiguous tail slice, `holonovel/src/index.ts:15931-16288`, **358 lines measured** by
`sed -n '15931,16288p' holonovel/src/index.ts | wc -l`:

- `stripHiddenCatalog`, the module-level `originalToolListHandler`, `canonicalToolCatalog`, and
  `warmCatalogCache` (REQ-581, REQ-389c, REQ-392/REQ-568);
- `installBadgeFilteredToolList` — the `tools/list` `_requestHandlers` patch: the REQ-137b badge
  filter, the REQ-570/REQ-580 group and profile projection, REQ-391a scope, REQ-391b/REQ-391c
  ruleset filter and byte-budget pagination, and the REQ-214c generation-table enum patch;
- `installPackagePromptSurface` — the `prompts/list` and `prompts/get` patches (REQ-023a,
  REQ-031a/REQ-032a);
- `CONFORMANT_MARKDOWN_MIME`, `CONFORMANT_UI_MIME`, `conformantResourceMime`,
  `installBadgeFilteredResourceList`, `installConformantResourceTemplates`, and
  `installConformantResourceRead` — the REQ-022b/REQ-426a/REQ-426c resource wrappers;
- `installConformantCapabilities` — the Appendix D capability override.

`main()`, the autostart guard, and the `[SYSTEM]` dispatch error envelope stay in `index.ts`: they
are entry-point lifecycle, and `main()` is where the install order is observable.

The slice is not a leaf. The identifier sweep over `15931-16288` intersects the entry point's
top-level declarations in **35 names measured**, classified exhaustively in P1: 13 declarations
inside the slice that move with it, 2 prose-only false positives (`resourceKey`, `structured`), 1
registration receiver (`server`), and 19 ports.

**Baseline at the stated HEAD.** `git status --porcelain` shows no modified tracked path and four
untracked plan directories: this increment's own (until P8 commits it), the refused
`2026-11-28-index-split-5/`, and two other sessions' in-flight
`2026-11-28-ruleset-creation-workflow/` and `2026-11-28-ruleset-creation-workflow-v2/`. None may be
staged or discarded. `check:fast` is green at 50/50, `test:all` at 60/60, the context audit at
177/186/192, and `check-anchors` reports `predicates current` with 19 `index.ts` anchors, the
highest at `14754`.

**Trigger status.** The ROADMAP trigger is "the next increment that moves more than 50 anchors, or a
week with more than 100 reads of one file" (`ROADMAP.md:30-31`). **Not met:** this stage shifts 18
anchors by one measured offset (below 50), and no committed artifact measures file reads. Execution
is the dispatcher's selection of the open ROADMAP item, recorded rather than dressed up as a trigger.

**Derived-chain check.** Not applicable, and the reason is stated rather than assumed: this stage
adds no derived chain and no validity window, and changes neither. The two derived values in the
slice — the canonical catalog (`stripHiddenCatalog` plus the installed-package filter) and the
measurement cache — keep their computation and their invalidation points; the cache's two `let`
bindings stay in `index.ts` and cross as a setter and an invalidator, so no key is introduced that a
supersession test could get wrong. The existing staleness projection caching is untouched.

## What changes

For a reader, `index.ts` stops owning the MCP request-handler wrappers. The new
`holonovel/src/tools/transport.ts` (450 lines measured in the validated recipe) exports
`createTransportSurface(server, ports)`, which returns the six `install*` methods and
`warmCatalogCache`. `main()` keeps its exact install order and asks the returned surface for each
step.

The served surface does not move: `tools/list`, `prompts/list`, `prompts/get`, `resources/list`,
`resources/templates/list`, and `resources/read` return the same payloads in the same order, and the
badge, group, profile, scope, ruleset, and pagination projections are the same code. A before/after
capture of all three list surfaces is byte-identical (37 tools, 6 prompts, 46 resources — measured).

`index.ts` drops from `16454` to **`16107` lines measured** and keeps a 16-line replacement block (the
ports literal plus the factory call). `ROADMAP.md` records stage 5 and leaves the ruleset surface as
the only named next target; `holonovel/AGENTS.md` gains the module, the measured count, and corrects
the stale `16,349` it still carries from stage 4 (the ruleset-creation commit grew the file without
updating it); `holonovel/DECISIONS.md` records the seam.

Deliberately **not** in the list below, so the dispatcher's orphan check stays strict:

- `holonovel/scripts/check-context-audit.ts` — the slice holds **zero** `requireNovel()` calls and
  **zero** `server.registerTool(` calls (P1 asserts both measured zero), so the gate's hardcoded
  `FILES` list and its observed multiset do not change. The stage-4 finding about this file does not
  apply to a slice with no registrations.
- `holonovel/holonovel.md` — generated and git-ignored; `npm run spec-propagate` refreshes it and it
  never appears in the commit.
- `docs/authoring-surfaces/context-audit.md` — the audit table count does not change; regenerating
  it would hide a move error.

## Files expected

- `holonovel/src/tools/transport.ts` *(new)*
- `holonovel/src/index.ts`
- `holonovel/scripts/lib/holosuite-adversarial.ts` (5 anchor literals shift; the line-12 anchor
  stays)
- `holonovel/scripts/lib/holosuite-conformance.ts` (5 anchor literals shift)
- `holonovel/scripts/lib/holosuite-invariants.ts` (4 anchor literals shift)
- `holonovel/scripts/lib/holosuite-novel.ts` (4 anchor literals shift)
- `holonovel/AGENTS.md` (layer map, module list sentence, measured line count)
- `holonovel/DECISIONS.md` (the transport seam decision and its verification)
- `ROADMAP.md` (stage 5 recorded; the ruleset surface is the remaining target)
- `CHANGELOG.md` (the close prepends the AAR's changelog block and cannot exclude this file)
- `holonovel/tool-definitions.json` (listed so a recovery regeneration is not refused; expected
  byte-identical because no tool, schema, or description changes)
- `docs/plans/2026-11-28-index-split-5-v2/plan.md` (this plan; written by the planner)
- `docs/plans/2026-11-28-index-split-5-v2/tasks.md` (written by the planner)
- `docs/plans/2026-11-28-index-split-5-v2/evidence.json` (written by the planner; committed
  unchanged)
- `docs/plans/2026-11-28-index-split-5-v2/aar.md` (written by the close step)

## Steps

### P0 — Confirm the baseline before touching anything

```sh
test "$(git status --porcelain | grep -c '^ M')" = 0 && wc -l < holonovel/src/index.ts && npm run check:fast
```

**Expected:** `0`, `16454`, then `50 passed, 0 failed` and `check:fast: PASS`. Four untracked plan
directories are expected and are not a failure. A modified tracked path or a red gate is a
precondition failure — stop and propose `Blocked`; do not fold a foreign fix into this increment.

### P1 — Re-measure the seam and capture the served surfaces

The slice bounds, the identifier sweep, and the two zero-hit facts, in one measurement:

```sh
printf '%s %s %s\n' \
  "$(sed -n '15931,16288p' holonovel/src/index.ts | wc -l)" \
  "$(sed -n '15931,16288p' holonovel/src/index.ts | grep -oE '\b[A-Za-z_$][A-Za-z0-9_$]*\b' | sort -u \
     | comm -12 - <(grep -oE '^(export )?(async )?(function|const|let|interface|type|class) [A-Za-z_$][A-Za-z0-9_$]*' \
       holonovel/src/index.ts | awk '{print $NF}' | sort -u) | wc -l)" \
  "$(sed -n '15931,16288p' holonovel/src/index.ts | grep -c 'server\.registerTool(\|requireNovel(')"
```

**Expected:** `358 35 0`.

The 35 names must be exactly these, with no thirty-sixth. If a different name appears, the slice is
not the block this plan measured — stop and re-plan; it is a port the plan does not name.

- **Moved with the slice (13):** `stripHiddenCatalog`, `originalToolListHandler`,
  `canonicalToolCatalog`, `warmCatalogCache`, `CONFORMANT_MARKDOWN_MIME`, `CONFORMANT_UI_MIME`,
  `conformantResourceMime`, `installBadgeFilteredToolList`, `installPackagePromptSurface`,
  `installBadgeFilteredResourceList`, `installConformantResourceTemplates`,
  `installConformantResourceRead`, `installConformantCapabilities`.
- **Prose-only false positives (2):** `resourceKey`, `structured` (they appear only inside the
  `resources/read` comment block).
- **Registration receiver (1):** `server`.
- **Ports (19):** `state` (crosses as `activeNovel()`), `liveToolCache` (`setLiveCatalog`),
  `surfaceMeasurementCache` (`invalidateSurfaceMeasurement`), `surfaceRegistry`, `toolRegistry`,
  `toolsVisibleToBadge`, `annotateRulesetScope`, `packageToolVisible`, `packageSlugForTool`,
  `rulesets`, `scopedCatalog`, `projectToolList`, `packagePrompts`, `packagePromptList`,
  `applyPromptBudget`, `appsNegotiated`, `toHtml`, `packageResourceMime`, `isPackageResourceUri`.

Capture the three served surfaces with a throwaway client (no repo file):

```sh
cd holonovel && npx tsx -e '
import { bootServer } from "./scripts/lib/mcp-client.ts";
(async () => {
  const c = await bootServer({ serverDir: process.cwd() });
  const { writeFileSync } = await import("node:fs");
  writeFileSync("/tmp/opencode/split5-tools-before.txt", (await c.listTools()).map((t: any) => t.name).join("\n") + "\n");
  writeFileSync("/tmp/opencode/split5-prompts-before.txt", (await c.listPrompts()).map((p: any) => p.name).join("\n") + "\n");
  writeFileSync("/tmp/opencode/split5-resources-before.txt", (await c.listResources()).map((r: any) => r.uri).join("\n") + "\n");
  await c.close();
})();
'
```

**Verification:** the `printf` above prints `358 35 0`, and
`wc -l /tmp/opencode/split5-{tools,prompts,resources}-before.txt` prints `37`, `6`, `46`.

### P2 — Create the module and rewire the entry point

Create `holonovel/src/tools/transport.ts` with this head verbatim, then the moved body, then the
return object:

```ts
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
```

Then the moved body: take `sed -n '15931,16288p' holonovel/src/index.ts`, delete its first two lines
(the `// ── Transport ──` rule and the blank line), and place the remaining 356 lines here
**unchanged**. Do **not** redeclare `originalToolListHandler` in the head — it is part of the moved
text. The only six body lines that change are:

| Old line | New line |
|---|---|
| `    liveToolCache = canonicalToolCatalog(full?.tools ?? []);` | `    setLiveCatalog(canonicalToolCatalog(full?.tools ?? []));` |
| `    surfaceMeasurementCache = null;` (in `warmCatalogCache`) | `    invalidateSurfaceMeasurement();` |
| `    liveToolCache = canonical as any[];` | `    setLiveCatalog(canonical as any[]);` |
| `    surfaceMeasurementCache = null;` (in `installBadgeFilteredToolList`) | `    invalidateSurfaceMeasurement();` |
| `    const activeNovel = state.activeNovel;` | `    const activeNovel = p.activeNovel();` |
| `    const active = state.activeNovel;` | `    const active = p.activeNovel();` |

Close the factory with:

```ts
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
```

`annotateRulesetScope` stays in `index.ts` and crosses as a port: it is a catalog projection helper
whose siblings (`projectToolList`, `scopedCatalog`, `packageSlugForTool`) also stay, and keeping it
there leaves every anchor above the slice with a single line offset (Decision D4).

In `index.ts`, apply these five import edits (they remove the names the module now owns and add the
module import):

1. Line 12 becomes
   `import { CallToolRequestSchema, McpError, ErrorCode } from "@modelcontextprotocol/sdk/types.js";`
2. Delete the line `import { insertSourceHeader, jsonToMarkdown } from "./core/resource-markdown.js";`
3. Line 24 becomes
   `import { hiddenAliasNames, retiredAliasRefusal, surfaceAliasList } from "./core/surface-aliases.js";`
4. The `./core/badge-gate.js` import collapses to
   `import {` / `  actionKey,` / `  badgeRefusalFor,` / `  toolObserverVisible,` /
   `} from "./core/badge-gate.js";`
5. After `import { registerSynthesisTools, type SynthesisPorts } from "./tools/synthesis.js";` add
   `import { createTransportSurface, type TransportPorts } from "./tools/transport.js";`

Replace `15931-16288` with exactly these 16 lines:

```ts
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
  appsNegotiated, toHtml, packageResourceMime, isPackageResourceUri,
};
const mcpSurface = createTransportSurface(server, transportPorts);
```

Rewire `main()` in place, changing line counts nowhere (`mcpSurface` avoids the `transport` local
already declared there):

```ts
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
```

Do not move `installSurfaceGuards`, `main()`, the autostart guard, or the error envelope. Do not
change any registration, schema, message, default, or handler body.

**Verification:**
`npm --prefix holonovel run typecheck && git diff -U0 -- holonovel/src/index.ts | grep '^@@' | awk '{print $2}' | tr '\n' ' '`
→ typecheck prints nothing (exit 0), then
`-12 -19 -24 -32,2 -36,3 -94,0 -15933,356 -16293 -16295,5 -16302 `. A hunk outside that set means
the edit is larger than this plan — stop and re-plan before repairing anchors.

### P3 — Prove the served surface and the seam did not move

Re-capture the three surfaces into `/tmp/opencode/split5-{tools,prompts,resources}-after.txt` with
the P1 client, then run the audit and the surface gates.

**Verification:**
`diff /tmp/opencode/split5-tools-before.txt /tmp/opencode/split5-tools-after.txt && diff /tmp/opencode/split5-prompts-before.txt /tmp/opencode/split5-prompts-after.txt && diff /tmp/opencode/split5-resources-before.txt /tmp/opencode/split5-resources-after.txt && npm run check-context-audit && npm run check-tool-surface && npm run surface-budget && npm run surface-replay`
→ three empty diffs, then `context audit: 177 observed keys, 186 call sites, 192 rows` and
`context audit: PASS`, `check-tool-surface: PASS — 300 actions, ~30265 catalog tokens`,
`surface-budget: PASS — full 30265 tokens; standard 26278/27239; small 1180/3027`, and
`surface-replay: 46 intents …` exit 0. A changed count is a move error, not a regenerated artifact.

### P4 — Repair the evidence anchors by the measured offset

All 19 anchors sit above the replaced slice. The only above-cut edits are the import block
(net `−6` lines) and the new module import (`+1`), so the net shift for every anchor below the
imports is **−5**, and the `index.ts:12` anchor is untouched because its line still carries
`CallToolRequestSchema`. Confirm from the diff, never predict:

```sh
git diff -U0 -- holonovel/src/index.ts | grep '^@@' | awk '{print $2}' | tr '\n' ' '
```

must print the P2 list; only then:

```sh
npx tsx scripts/refresh-predicates.ts --write --offset -5 --path holonovel/src/index.ts && npm run check-anchors
```

**Expected:** `18 drift(s), 0 unresolved`, then `predicates current`. The validated recipe rewrote
exactly 18 literals by `−5`: adversarial 5 of its 6 (the `index.ts:12` anchor stays), conformance 5,
invariants 4, novel 4. If the tool reports an ambiguity or an unresolved anchor, stop: the recorded
line no longer carries its symbol and the move changed more than the plan says.

### P5 — Run the server harness

```sh
npm --prefix holonovel run test:all
```

**Expected:** `60 passed, 0 failed` (the suite runs 60 commands; budget ~190 s).

### P6 — Update the docs, then run the fast gate

- `holonovel/AGENTS.md`: add a `src/tools/transport.ts` entry between `src/tools/knowledge.ts` and
  `src/index.ts` (the factory, the 19-member ports object, and that `main()` keeps the install
  order); extend the `src/index.ts` sentence that lists which modules register from where with "and
  the MCP request-handler wrappers from `src/tools/transport.ts`"; replace `16,349 lines after the
  stage-4 split` with `16,107 lines after the stage-5 split`.
- `holonovel/DECISIONS.md`: add `## MCP transport surface seam, 2026-11-28` immediately above
  `## Synthesis router module seam, 2026-11-28`, in that section's shape: factory not module scope;
  the 19-name ports object and why `state`, `liveToolCache`, and `surfaceMeasurementCache` cross as
  accessor/setter/invalidator; why `annotateRulesetScope`, `packageResourceMime`, and
  `isPackageResourceUri` stay; why `main()`, the autostart guard, and the error envelope stay; and
  the verification line (`check:fast` 50/50, `test:all` 60/60, identical captures).
- `ROADMAP.md`: rewrite the `Stages 2 and 3 landed` bullet to record stage 5 (`index.ts`
  16,454 → 16,107 lines, `src/tools/transport.ts`) and name the ruleset surface as the only
  remaining target; keep the section at three bullets and keep the `**Trigger:**` line.
- Run `npm run spec-propagate` (no spec file changed; it refreshes the ignored package copy so the
  full gate's `check-spec-copy` sees a present, identical copy).

**Verification:**
`npm run check-roadmap && npm run check-registers && npm run spec-propagate && npm run check:fast`
→ `OK  ROADMAP.md satisfies the admission rule (2 section(s))`,
`PASS: review and proofread registers are structurally clean`,
`Spec propagated to server.`, and `50 passed, 0 failed` / `check:fast: PASS`.

### P7 — Write the AAR

Write `docs/plans/2026-11-28-index-split-5-v2/aar.md` with the `## Changelog entry` block (title,
one-paragraph summary, bullets) that `session:close` renders into `CHANGELOG.md`, a terminal
`LOOP PAUSED`, and the measured values this run printed — including `wc -l` for both files, the
anchor count and offset, and the P6 gate result. If any measured value differs from this plan,
record both and the reason; do not restate the plan's number as the outcome.

**Verification:** `grep -c 'LOOP PAUSED' docs/plans/2026-11-28-index-split-5-v2/aar.md` → `1` and
`grep -c '^## Changelog entry' docs/plans/2026-11-28-index-split-5-v2/aar.md` → `1`.

### P8 — Close the increment

The strict close validates every increment under `docs/plans/` and stages with `git add -A`, so the
three untracked directories that have no `aar.md` must be outside the repository for the duration.
Restore the two that belong to other sessions; do **not** restore the refused
`2026-11-28-index-split-5/` (it is this card's superseded revision and has no AAR by design).

```sh
test ! -e /tmp/opencode/2026-11-28-index-split-5 && \
  test ! -e /tmp/opencode/2026-11-28-ruleset-creation-workflow && \
  test ! -e /tmp/opencode/2026-11-28-ruleset-creation-workflow-v2 && \
  mv docs/plans/2026-11-28-index-split-5 \
     docs/plans/2026-11-28-ruleset-creation-workflow \
     docs/plans/2026-11-28-ruleset-creation-workflow-v2 /tmp/opencode/
npm run session:close -- --increment 2026-11-28-index-split-5-v2 --single
mv /tmp/opencode/2026-11-28-ruleset-creation-workflow docs/plans/
mv /tmp/opencode/2026-11-28-ruleset-creation-workflow-v2 docs/plans/
```

If the close fails, restore the two foreign directories before doing anything else; each is another
session's only copy.

**Verification:**
`test "$(git status --porcelain | wc -l)" = 2 && git status --porcelain && git show --name-only --pretty=format: HEAD | sort`
→ exactly two status lines, both `?? docs/plans/2026-11-28-ruleset-creation-workflow-v2/` and
`?? docs/plans/2026-11-28-ruleset-creation-workflow/` in that order, and the commit names exactly
the changed subset of `## Files expected` (this increment's four artifacts included;
`holonovel/tool-definitions.json` absent because its bytes did not change; `holonovel/holonovel.md`
absent because it is ignored).

## Done-bar

**Done bar:** the MCP request-handler wrappers live in `holonovel/src/tools/transport.ts` behind
`createTransportSurface(server, ports)`, `index.ts` is ≤ 16,120 lines with an unchanged served
surface and green gates, and one commit contains only the planned paths.

- `holonovel/src/tools/transport.ts` holds the 13 moved declarations with exactly six body lines
  changed (the table in P2) and is under the card's 3,000-line ceiling — measured 450 in the
  validated recipe; the AAR records the value this run prints.
- `wc -l < holonovel/src/index.ts` prints a value ≤ `16120`. The arithmetic from measured terms is
  `16454 − 358 + 16 − 1 − 5 + 1 = 16107`; the thirteen-line allowance covers a formatting choice in
  the drafted head, and a higher count means the slice did not leave.
- `npm --prefix holonovel run typecheck` exits 0; `npm run check:fast` prints `50 passed, 0 failed`
  and `check:fast: PASS`; `npm --prefix holonovel run test:all` prints `60 passed, 0 failed`.
- The before/after captures of `tools/list` (37), `prompts/list` (6), and `resources/list` (46) are
  byte-identical; `check-tool-surface`, `surface-budget`, and `surface-replay` pass unchanged.
- `npm run check-context-audit` prints `177 observed keys, 186 call sites, 192 rows` and PASS.
- `npm run check-anchors` reports `predicates current` after one measured `−5` declaration covering
  18 literals, with the `index.ts:12` anchor untouched.
- `ROADMAP.md` records stage 5 in ≤3 bullets with its `**Trigger:**` line and names the ruleset
  surface as the remaining target; `holonovel/DECISIONS.md` and `holonovel/AGENTS.md` name the new
  module and the measured count; `check-roadmap` and `check-registers` pass.
- `aar.md` ends `LOOP PAUSED`, carries the changelog block, and `session:close` commits exactly the
  changed subset of `## Files expected`, leaving the two foreign increments restored and untracked
  and the refused plan outside the repository.

## Risks and case-against

| Risk | Mitigation | Status |
|---|---|---|
| A port is missed | P1's 35-name sweep is exhaustive for `index.ts` top-level declarations and every name is classified; `typecheck` fails on any unbound name | Validated: typecheck exits 0 |
| A body drifts during the move | The body is the slice minus two header lines with six named substitutions; the unchanged tool definitions and the harness exercise every wrapped surface | Validated: 6 differing lines measured |
| Registration/install order shifts | `main()` keeps its line-for-line order, including `installSurfaceGuards()` between the tool-list and prompt installers; no gate asserts order, so P3's capture is the proof | Validated: identical capture |
| Mutable state is frozen by the seam | `liveToolCache` and `surfaceMeasurementCache` cross as a setter and an invalidator; `state` crosses as an accessor; `rulesets`, `toolRegistry`, and the three maps cross by reference | Validated: surface trio and harness green |
| A stale anchor survives | The offset is measured from the hunk list and the tool re-verifies each rewritten line; the `index.ts:12` anchor is left alone because its line still carries its symbol | Validated: 18 drift(s), 0 unresolved |
| `check-context-audit` breaks on the move | The slice has zero `requireNovel()` and zero `server.registerTool(` calls (P1 prints `0`), so the hardcoded `FILES` list stays correct | Validated: 177/186/192 PASS |
| The baseline is red for a foreign reason | P0 runs the un-piped gate first; a red baseline stops the card as `Blocked` instead of absorbing another session's fix | — |
| Foreign untracked work is swept in or breaks the strict close | P8 moves it aside, runs the close with `--increment`, and restores it; a failed close restores it first | — |
| The refused plan directory is left as an orphan | P8 moves `2026-11-28-index-split-5/` aside and does not restore it; the AAR records that it is the superseded revision | — |

**Case against.** The slice is startup-only and the seam is wide: 19 ports for 358 moved lines,
where stage 4 needed 12 for 388. A reader can ask whether the abstraction earns its keep, or whether
the ruleset surface — larger, with real install/remove lifecycle — should go first. The counter is
recorded rather than hidden: this is the smaller remaining target, it puts the private
`_requestHandlers` access and the cache-invalidation points behind one file before the ruleset work
reads the same maps, and the factory-plus-ports idiom is already the house pattern. The 19th port
(`annotateRulesetScope`) is deliberately kept rather than moved so that the anchor shift stays a
single measured offset; moving it would save 15 lines in `index.ts` and split the anchor delta in
two. If the port count grows during P2, stop and re-plan rather than inventing a second seam.

**Rollback:** before the commit, `git checkout -- holonovel/src/index.ts
holonovel/scripts/lib/holosuite-adversarial.ts holonovel/scripts/lib/holosuite-conformance.ts
holonovel/scripts/lib/holosuite-invariants.ts holonovel/scripts/lib/holosuite-novel.ts
holonovel/AGENTS.md holonovel/DECISIONS.md ROADMAP.md CHANGELOG.md holonovel/tool-definitions.json`
and `rm -f holonovel/src/tools/transport.ts docs/plans/2026-11-28-index-split-5-v2/aar.md` returns
the tree to `5b6570ea`. After the commit, `git revert --no-edit <sha>` reverses it. No data
migration, no generated artifact records source positions except the anchor literals, which the
checkout restores; the plan artifacts stay as the record of the attempt.

## Decisions

- **D1 — Extract the request-handler surface, not the ruleset surface.** It is the smaller of the
  two remaining targets, it has no dynamic tool/resource registration or rollback, and it moves the
  private SDK access behind one module before the ruleset surface reads the same maps. *Proposed
  answer:* yes. *Reversibility:* the module is additive; one revert restores the block.
- **D2 — A factory with a 19-member ports object, not module-scope state.**
  `createTransportSurface(server, ports)` destructures the ports at the head so every installer body
  reads as it did; the `server` parameter keeps the seven code references (five
  `(server as any).server`, one `server as any`, one `server.server.registerCapabilities`) unchanged.
  *Proposed answer:* yes. *Reversibility:* the literal is one block in `index.ts`; the module never
  imports the entry point.
- **D3 — The two measurement caches and the active Novel cross as accessors.** `liveToolCache` and
  `surfaceMeasurementCache` are read by `measuredSurface()` and the group directory before `main()`
  runs, so they must stay `index.ts` bindings; `state.activeNovel` changes per call. *Proposed
  answer:* yes. *Reversibility:* three closures in the literal.
- **D4 — `annotateRulesetScope`, `packageResourceMime`, and `isPackageResourceUri` stay as ports.**
  The two resource helpers read `packageResourceMedia`, which the registration surface (stage 6)
  owns; keeping `annotateRulesetScope` in place leaves every above-cut anchor with one uniform
  offset. *Proposed answer:* yes. *Reversibility:* any of the three can move in a later stage
  without touching a handler body.
- **D5 — No `check-context-audit` source-list change.** Measured: zero `requireNovel()` and zero
  `server.registerTool(` in the slice, and the audit's observed multiset must stay 177/186/192.
  *Proposed answer:* correct; if P3 shows a different multiset, the move is wrong — fix the move,
  never regenerate the table. *Reversibility:* one array entry if a later stage needs it.
- **D6 — Import cleanup is part of the move.** The six request schemas, `insertSourceHeader`,
  `jsonToMarkdown`, `hiddenActionAliases`, `PROMPT_GATE`, `RESOURCE_GATE`, `promptAllowed`,
  `promptRefusalFor`, and `resourceAllowed` are used only by the moved slice, so leaving them would
  be dead imports. Line 12 keeps `CallToolRequestSchema` so its anchor still resolves. *Proposed
  answer:* yes. *Reversibility:* the checkout restores the import block.
- **D7 — `main()` keeps its shape; `mcpSurface` is the surface name.** `transport` is already the
  `StdioServerTransport` local, so the surface is `mcpSurface`. *Proposed answer:* yes.
  *Reversibility:* a rename of two identifiers.
- **D8 — One increment directory for this revision, and a new one.** The refused plan at
  `2026-11-28-index-split-5/` is immutable once stamped, so this revision lives in
  `2026-11-28-index-split-5-v2/`; P8 moves the refused directory outside the repository so the
  strict close does not treat it as an increment with a missing AAR. *Proposed answer:* yes.
  *Reversibility:* nothing is committed from it.
- **D9 — The measured count replaces the stale roadmap and AGENTS line counts.** Both still say
  16,349 after stage 4; the ruleset-creation commit grew the file to 16,454 without updating them.
  This increment writes 16,107 (measured) in both, so the drift closes with the stage that causes
  the next real change. *Proposed answer:* yes. *Reversibility:* a docs edit.
