# Plan — Split `index.ts`, stage 6: the ruleset surface leaves the entry point

**Date:** 2026-11-28 · **Kind:** planned · **Depth:** standard · **Revision:** 1 ·
**Increment:** `docs/plans/2026-11-28-index-split-6` ·
**Rollback cost:** 1 (reversible edit: one module added, one 360-line slice replaced by a 13-line
ports literal, nine call-site edits, 18 anchor literals shifted by one measured declaration and 14 by
a second, one anchor repathed, docs updated) ·
**Evidence:** git HEAD `8ecddb993ca305d87253037f92c7c238f5eb9b3c`; `wc -l < holonovel/src/index.ts`
prints `16107`; `npm run check:fast` prints `50 passed, 0 failed` / `check:fast: PASS`;
`npm --prefix holonovel run test:all` prints `60 passed, 0 failed`; `npm run check-context-audit`
prints `177 observed keys, 186 call sites, 192 rows` / `context audit: PASS`; `npm run check-anchors`
prints `predicates current` with 19 `index.ts` anchors, the highest at `14749`.
**Trust boundary:** a `repo` premise is read from this checkout at the stated HEAD; a `recipe`
premise is the printed output of the same commands run once against a detached worktree of that
same commit (`git worktree add --detach /tmp/opencode/split6wt 8ecddb9...`) with this plan's edits
applied in the stated order. Both are stated as such below.

**Relation to prior reviews.** This is a new stage, not a revision of a refused plan. The two
refusals in this card's history are answered rather than inherited:

- The stage-4 plan was refused for leaving `holonovel/scripts/check-context-audit.ts` out of its
  `Files expected` while moving 13 `requireNovel()` sites into `src/tools/synthesis.ts`. This slice
  contains **zero** `requireNovel()` sites (P1 prints `0`), so the gate's hardcoded list and its
  177/186/192 multiset are unaffected; the gate is deliberately not edited and P6 re-asserts the
  unchanged counts.
- The stage-5 v1 plan was refused for a stale baseline (measured at `adafd51` / 16,349 while the
  card was based on `5b6570ea` / 16,454). Every number below is measured at `8ecddb9`, and the
  post-move count is the value the recipe printed (`15763`), not a projection.
- The refused `docs/plans/2026-11-28-index-split-5/` no longer exists in the tree; stage 5 v2 passed
  review and landed as `8ecddb9`.

## Context

ROADMAP section `## Split \`index.ts\` (P2)` (`ROADMAP.md:15-31`) records five landed stages —
knowledge (`2026-11-17-index-split-1`), world CRUD (`2026-11-18-index-split-2`), world-model
(`2026-11-18-index-split-3`), the synthesis router (`2026-11-28-index-split-4`), and the MCP
request-handler wrappers (`2026-11-28-index-split-5-v2`) — and names the ruleset surface as the
remaining target. This is stage 6: the ruleset-derived tool/resource surface.

The slice is one contiguous block, `holonovel/src/index.ts:2334-2693`, **360 lines measured** by
`sed -n '2334,2693p' holonovel/src/index.ts | wc -l`:

- `jsonSchemaToZod` — the JSON-Schema→Zod raw-shape converter a package's `tools.json` is registered
  with (REQ-389, schemas-as-data);
- `rulesetEntryVisible`, `visibleRulesetCollection`, `visibleIndexEntry`, `searchIndexVisible` — the
  badge-scope floor for extracted entries and index hits (REQ-210c, REQ-210d, REQ-002c1, REQ-445);
- `gatedRulesetTool` — the generic `lookup` / `search` / `roll` / `table` / `info` / `create`
  dispatch over a hydrated package (REQ-057–REQ-061, REQ-112/REQ-113, REQ-389, REQ-558, REQ-558a–c);
- `rulesetLoadErrors`, `registerPackageTools` — per-package derived-tool registration and lazy
  hydration (REQ-379, REQ-389b, REQ-430, REQ-450, REQ-558);
- the four package-resource maps, `isPackageResourceUri`, `packageResourceMime`,
  `registerPackageResources`, `deregisterPackageResources`, and the startup loop over
  `rulesets.installedSlugs()` (REQ-389c);
- `REQ-042g` enters only as the `case "create"` delegation to `declaredCreateWorkflow`, which stays
  in `index.ts`.

The block is not a leaf. The identifier sweep over `2334-2693` intersects the entry point's
top-level declarations in **33 names measured**, classified exhaustively in P1: 16 declarations that
move with the slice, 14 ports, 1 registration receiver (`server`), 1 type dropped by inference
(`ToolAnnotation`), and 1 prose-only false positive (`canon` inside `parameter-canon`).

**Baseline at the stated HEAD.** `git status --porcelain` shows no modified tracked path and two
untracked plan directories belonging to other sessions:
`docs/plans/2026-11-28-ruleset-creation-workflow/` and
`docs/plans/2026-11-28-ruleset-creation-workflow-v2/`. Neither may be staged or discarded; the
strict close moves them aside and restores them. `check:fast` is green at 50/50, `test:all` at
60/60, the context audit at 177/186/192, and `check-anchors` reports `predicates current` with 19
`index.ts` anchors, the highest at `14749`.

**Trigger status.** The ROADMAP trigger is "the next increment that moves more than 50 anchors, or a
week with more than 100 reads of one file" (`ROADMAP.md:31-32`). **Not met:** this stage touches 19
distinct `index.ts` anchors (33 literal rewrites: 18 by the import declaration, 14 by the slice
declaration, 1 repathed), below 50, and no committed artifact measures file reads. Execution is the
dispatcher's selection of the open ROADMAP item, recorded rather than dressed up as a trigger.

**Derived-chain check.** Not applicable, and the reason is stated rather than assumed: this stage
adds no derived chain and no validity window, and changes neither. The two derived values in the
slice — the badge-visible projection of a package collection and the post-filter match total — keep
their computation and their single predicate (`visibleIndexEntry`). The two mutable collections that
outlive a call (`registeredPackageSlugs`, `rulesetLoadErrors`) keep their identity and lifetime:
the slug set stays in `index.ts` and crosses by reference; the error list moves with the module and
crosses back as `loadErrors`. No key is introduced that a supersession test could get wrong. The
install/remove path is still exercised by `test:all` (`test:pattern-buffer-ruleset` and
`test:ruleset-surface-remediation` are in its command list, and the six holosuite tiers run after
them).

## What changes

For a reader, `index.ts` stops owning the ruleset-derived tool/resource surface. The new
`holonovel/src/tools/ruleset-surface.ts` (**442 lines measured**) exports
`createRulesetSurface(server, ports)`, which returns the generic handlers' registration functions,
the package resource registration/deregistration functions, the shared `searchIndexVisible` /
`visibleIndexEntry` predicates, and `loadErrors` for `spec_health`. `index.ts` keeps the `rulesets`
manager, the shared `registeredPackageSlugs` registry, the response envelope, and
`declaredCreateWorkflow`, and calls `registerInstalledPackages()` at the same position as the old
top-level loop.

The served surface does not move: an installed package's derived tools register under the same
names, in the same order, with the same schemas and annotations; the `ruleset://` resource applies
the same visibility floor; `spec_health.ruleset_package_alerts` still names rejected packages. A
before/after capture of the three list surfaces is byte-identical (37 tools, 6 prompts, 46
resources — measured on this checkout).

`index.ts` drops from `16107` to **`15763` lines measured** (the recipe printed `15763`), keeps a
13-line replacement block, and changes nine call sites. `ROADMAP.md` records stage 6 and names the
package-manager/startup block as what remains in the ruleset area; `holonovel/AGENTS.md` gains the
module and the measured count; `holonovel/DECISIONS.md` records the seam and amends the stage-5 note
that claimed `packageResourceMime`/`isPackageResourceUri` stay in `index.ts`.

Deliberately **not** in the list below, so the dispatcher's orphan check stays strict:

- `holonovel/scripts/check-context-audit.ts` — the slice holds **zero** `requireNovel()` sites (P1
  asserts the measured zero), and its one `server.registerTool(` call passes a variable name the
  gate's literal regex does not key on. Adding the file to the gate's `FILES` list would change
  neither the table nor the page; the stage-4 finding does not apply to a slice with no context
  sites.
- `docs/authoring-surfaces/context-audit.md` — the audit counts do not change; regenerating it would
  hide a move error.
- `holonovel/holonovel.md` — generated and git-ignored; `npm run spec-propagate` refreshes it and it
  never appears in the commit.
- `package.json`, `package-lock.json`, `holonovel/package.json` — no dependency, version, or script
  changes.

## Files expected

- `holonovel/src/tools/ruleset-surface.ts` *(new)*
- `holonovel/src/index.ts`
- `holonovel/scripts/lib/holosuite-adversarial.ts` (6 anchor literals: the index.ts:12
  CallToolRequestSchema anchor stays, the other 5 shift by −347)
- `holonovel/scripts/lib/holosuite-conformance.ts` (5 anchor literals: 2 shift by +1, 2 by −347,
  and the registerResource anchor is repathed)
- `holonovel/scripts/lib/holosuite-invariants.ts` (4 anchor literals: 1 shifts by +1, 3 by −347)
- `holonovel/scripts/lib/holosuite-novel.ts` (4 anchor literals, all by −347; recap and
  context_report are cited twice)
- `holonovel/AGENTS.md` (layer map, module sentence, measured line count)
- `holonovel/DECISIONS.md` (the stage-6 seam entry and the stage-5 amendment)
- `ROADMAP.md` (stage 6 recorded; the remaining ruleset block named)
- `CHANGELOG.md` (the close prepends the AAR's changelog block and cannot exclude this file)
- `holonovel/tool-definitions.json` (listed so a recovery regeneration is not refused; expected
  byte-identical because no tool, schema, or description changes)
- `docs/plans/2026-11-28-index-split-6/plan.md` (this plan; written by the planner)
- `docs/plans/2026-11-28-index-split-6/tasks.md` (written by the planner)
- `docs/plans/2026-11-28-index-split-6/evidence.json` (written by the planner; committed unchanged)
- `docs/plans/2026-11-28-index-split-6/aar.md` (written by the close step)

## Steps

### P0 — Confirm the baseline before touching anything

```sh
test "$(git status --porcelain | grep -c '^ M')" = 0 && wc -l < holonovel/src/index.ts && npm run check:fast
```

**Expected:** `0`, `16107`, then `50 passed, 0 failed` and `check:fast: PASS`. Three untracked plan
directories are expected and are not a failure: this increment's own plus the two foreign ones. A
modified tracked path or a red gate is a precondition failure — stop and propose `Blocked`; do not
fold a foreign fix into this increment.

### P1 — Re-measure the seam and capture the served surfaces

The slice bounds, the identifier sweep, and the zero-hit fact, in one measurement:

```sh
printf '%s %s %s\n' \
  "$(sed -n '2334,2693p' holonovel/src/index.ts | wc -l)" \
  "$(sed -n '2334,2693p' holonovel/src/index.ts | grep -oE '\b[A-Za-z_$][A-Za-z0-9_$]*\b' | sort -u \
     | comm -12 - <(grep -oE '^(export )?(async )?(function|const|let|interface|type|class) [A-Za-z_$][A-Za-z0-9_$]*' \
       holonovel/src/index.ts | awk '{print $NF}' | sort -u) | wc -l)" \
  "$(sed -n '2334,2693p' holonovel/src/index.ts | grep -c 'server\.registerTool("\|requireNovel()')"
```

**Expected:** `360 33 0`.

The 33 names must be exactly these, with no thirty-fourth. If a different name appears, the slice is
not the block this plan measured — stop and re-plan.

- **Moved with the slice (16):** `jsonSchemaToZod`, `rulesetEntryVisible`,
  `visibleRulesetCollection`, `visibleIndexEntry`, `searchIndexVisible`, `gatedRulesetTool`,
  `rulesetLoadErrors`, `registerPackageTools`, `packageResourceKeys`, `packageResourceHandles`,
  `packageResourceMedia`, `packageResourceUrisBySlug`, `isPackageResourceUri`,
  `packageResourceMime`, `registerPackageResources`, `deregisterPackageResources`.
- **Ports (14):** `rulesets`, `registeredPackageSlugs`, `ok`, `err`, `raw`, `normId`,
  `closestMatch`, `sourceAnchor`, `sourceBlock`, `discoverCrossRefs`, `countReport`,
  `seedWarningSuffix`, `withSeedWarning`, `declaredCreateWorkflow`.
- **Receiver (1):** `server`.
- **Dropped by inference (1):** `ToolAnnotation` (the single annotation line loses its type
  annotation; `rulesetAnnotations`'s return type is inferred).
- **Prose-only false positive (1):** `canon` (inside `parameter-canon`).

Capture the three served surfaces with a throwaway client (no repo file):

```sh
cd holonovel && npx tsx -e '
import { bootServer } from "./scripts/lib/mcp-client.ts";
(async () => {
  const c = await bootServer({ serverDir: process.cwd() });
  const { writeFileSync } = await import("node:fs");
  writeFileSync("/tmp/opencode/split6-tools-before.txt", (await c.listTools()).map((t: any) => t.name).join("\n") + "\n");
  writeFileSync("/tmp/opencode/split6-prompts-before.txt", (await c.listPrompts()).map((p: any) => p.name).join("\n") + "\n");
  writeFileSync("/tmp/opencode/split6-resources-before.txt", (await c.listResources()).map((r: any) => r.uri).join("\n") + "\n");
  await c.close();
})();
'
```

**Verification:** the `printf` above prints `360 33 0`, and
`wc -l /tmp/opencode/split6-{tools,prompts,resources}-before.txt` prints `37`, `6`, `46`.

### P2 — Add the module import and repair the first anchor band

Add exactly one line to `index.ts` after
`import { createTransportSurface, type TransportPorts } from "./tools/transport.js";`:

```ts
import { createRulesetSurface, type RulesetSurfacePorts } from "./tools/ruleset-surface.js";
```

The module does not exist yet; that is expected. The tree does not typecheck between P2 and P3 and
no step typechecks until P3. This one-line insertion moves every anchor at or after line 90 by `+1`,
so declare it before the slice move — one declaration, one band, one green result:

```sh
npx tsx scripts/refresh-predicates.ts --write --offset 1 --path holonovel/src/index.ts --from-line 90 && npm run check-anchors
```

**Expected:** 18 `(written)` lines ending `18 drift(s), 0 unresolved`, then `predicates current`.
The `index.ts:12` anchor is untouched (it is above the insertion and still carries
`CallToolRequestSchema`); the in-slice `registerResource` anchor is now recorded at `2656`.

### P3 — Create the module and rewire the entry point

Create `holonovel/src/tools/ruleset-surface.ts` with this head verbatim:

```ts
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
  rollDice,
  rulesetAnnotations,
  type RulesetIndexEntry,
  type RulesetManager,
  type RulesetToolSchema,
} from "../rulesets.js";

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

/** The ruleset-derived tool/resource surface, as `index.ts` uses it. */
export interface RulesetSurface {
  registerPackageTools(slug: string): void;
  registerPackageResources(slug: string): void;
  deregisterPackageResources(slug: string): void;
  registerInstalledPackages(): void;
  isPackageResourceUri(uri: string): boolean;
  packageResourceMime(uri: string): string | undefined;
  searchIndexVisible(slug: string, query: string, maxResults: number, badge: Badge): RulesetIndexEntry[];
  /** REQ-210d — the shared composed visibility test for indexed entries. */
  visibleIndexEntry(entry: any, badge: Badge): boolean;
  /** REQ-389b — packages rejected at registration; `spec_health` reads this. */
  loadErrors: ReadonlyArray<{ slug: string; reason: string }>;
}

export function createRulesetSurface(server: McpServer, p: RulesetSurfacePorts): RulesetSurface {
  const {
    rulesets, registeredPackageSlugs, ok, err, raw, normId, closestMatch,
    sourceAnchor, sourceBlock, discoverCrossRefs, countReport,
    seedWarningSuffix, withSeedWarning, declaredCreateWorkflow,
  } = p;
```

Then the moved body: `sed -n '2335,2689p' holonovel/src/index.ts` (355 lines after P2's insertion)
placed here **unchanged**, with exactly one line changed:

| Old line | New line |
|---|---|
| `    const annotations: ToolAnnotation = rulesetAnnotations(schema.kind);` | `    const annotations = rulesetAnnotations(schema.kind);` |

Do **not** include lines 2690-2694 (the blank line and the four-line
`for (const slug of rulesets.installedSlugs())` loop). Close the factory with:

```ts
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
    registerInstalledPackages,
    isPackageResourceUri,
    packageResourceMime,
    searchIndexVisible,
    visibleIndexEntry,
    loadErrors: rulesetLoadErrors,
  };
}
```

In `index.ts`:

1. Replace `2335-2694` (the slice, post-P2 numbers) with exactly these 13 lines:

```ts
// ── Ruleset surface (REQ-210c/REQ-210d, REQ-379, REQ-389, REQ-430, REQ-445, REQ-558) ──

// REQ-389/REQ-389c — the generic ruleset tool handlers and the per-package
// tool/resource registration live in `tools/ruleset-surface.ts`. `index.ts`
// keeps the manager and the shared slug registry; the surface owns the package
// resource maps and the load-error list it exposes to spec_health.
const rulesetSurface = createRulesetSurface(server, {
  rulesets, registeredPackageSlugs,
  ok, err, raw, normId, closestMatch, sourceAnchor, sourceBlock,
  discoverCrossRefs, countReport, seedWarningSuffix, withSeedWarning,
  declaredCreateWorkflow,
});
rulesetSurface.registerInstalledPackages();
```

2. Prune the `./rulesets.js` import names the module now owns: remove `RulesetIndexEntry` and
   `rulesetAnnotations` from the second line of that import block (`RulesetToolSchema`,
   `RulesetPrompt`, `RulesetCreationDeclaration`, `RulesetCreationWorkflowState` stay).

3. Change these nine call sites (the left column is the text today; the right column is the text
   after the move). Do not change any surrounding statement:

| Today | After |
|---|---|
| `const hits = searchIndexVisible(slug, String(args.query), args.max_results ?? 10, getBadge());` | `const hits = rulesetSurface.searchIndexVisible(slug, String(args.query), args.max_results ?? 10, getBadge());` |
| `const total = hits.length === 0 ? 0 : searchIndexVisible(slug, String(args.query), 100000, getBadge()).length;` | `const total = hits.length === 0 ? 0 : rulesetSurface.searchIndexVisible(slug, String(args.query), 100000, getBadge()).length;` |
| `registerPackageTools(pkg.slug);` | `rulesetSurface.registerPackageTools(pkg.slug);` |
| `registerPackageResources(pkg.slug);` | `rulesetSurface.registerPackageResources(pkg.slug);` |
| `deregisterPackageResources(String(args.slug));` | `rulesetSurface.deregisterPackageResources(String(args.slug));` |
| `deregisterPackageResources(slug);` | `rulesetSurface.deregisterPackageResources(slug);` |
| `...rulesetLoadErrors.map((e) => ({ slug: e.slug, reason: \`[load-rejected] ${e.reason}\` })),` | `...rulesetSurface.loadErrors.map((e) => ({ slug: e.slug, reason: \`[load-rejected] ${e.reason}\` })),` |
| `const visible = entries.filter((e) => visibleIndexEntry(e, getBadge()));` | `const visible = entries.filter((e) => rulesetSurface.visibleIndexEntry(e, getBadge()));` |
| `  appsNegotiated, toHtml, packageResourceMime, isPackageResourceUri,` | `  appsNegotiated, toHtml,` / `  packageResourceMime: rulesetSurface.packageResourceMime,` / `  isPackageResourceUri: rulesetSurface.isPackageResourceUri,` |

4. Repoint the one anchor the tool cannot resolve mechanically. In
   `holonovel/scripts/lib/holosuite-conformance.ts`, change

```ts
const PREDICATE_RESOURCES = anchor("holonovel/src/index.ts", 2656, "registerResource");
```

   to

```ts
const PREDICATE_RESOURCES = anchor("holonovel/src/tools/ruleset-surface.ts", 390, "registerResource");
```

   Line `390` is the `server.registerResource(...)` line measured in the created module. After P2 this
   line reads `2656`; if it still reads `2655`, P2 did not run. This is the one deliberate hand edit;
   every other anchor is repaired by the tool, and `check-anchors` verifies this one by identity like
   any other.

**Verification:**
`npm --prefix holonovel run typecheck && git diff -U0 -- holonovel/src/index.ts | grep '^@@' | awk '{print $2}' | tr '\n' ' '`
→ typecheck prints nothing (exit 0), then
`-89,0 -94 -2334,248 -2583,111 -11352 -11354 -11403,2 -11425 -11868 -12494 -12895 -15939 `.
The two removal hunks are one contiguous slice split by the diff algorithm at a retained blank line;
a hunk outside that set means the edit is larger than this plan — stop and re-plan before repairing
anchors.

### P4 — Repair the second anchor band

All 14 remaining anchors sit below the replacement. The band's delta is **−347** (`13` inserted
− `360` removed), measured, not projected:

```sh
npx tsx scripts/refresh-predicates.ts --write --offset -347 --path holonovel/src/index.ts --from-line 2348 && npm run check-anchors
```

**Expected:** 14 `(written)` lines ending `14 drift(s), 0 unresolved`, then `predicates current`.
`--from-line 2348` is the first line after the replacement block; it excludes the four anchors
recorded above it (three above the slice plus the untouched `index.ts:12`) and the repathed
`ruleset-surface.ts:390` anchor. A different count, or an unresolved anchor, means the slice did not
land exactly as measured — stop.

### P5 — Confirm the size and the seam

```sh
wc -l < holonovel/src/index.ts && wc -l < holonovel/src/tools/ruleset-surface.ts
```

**Expected:** `15763` and `442` — the values the validated recipe printed. The arithmetic from
measured terms is `16107` (baseline) `+ 1` (the module import) `− 360` (the slice) `+ 13` (the ports
literal and call) `+ 2` (the three-line transport-ports edit replacing one line) `= 15763`. A higher
`index.ts` count means the slice did not leave; a module above 3,000 lines violates the card's
ceiling.

### P6 — Prove the served surface did not move

Re-capture the three surfaces into `/tmp/opencode/split6-{tools,prompts,resources}-after.txt` with
the P1 client, then run the audit and the surface gates.

**Verification:**
`diff /tmp/opencode/split6-tools-before.txt /tmp/opencode/split6-tools-after.txt && diff /tmp/opencode/split6-prompts-before.txt /tmp/opencode/split6-prompts-after.txt && diff /tmp/opencode/split6-resources-before.txt /tmp/opencode/split6-resources-after.txt && npm run check-context-audit && npm run check-tool-surface && npm run surface-budget && npm run surface-replay`
→ three empty diffs, then `context audit: 177 observed keys, 186 call sites, 192 rows` and
`context audit: PASS`, `check-tool-surface: PASS — 300 actions, ~30265 catalog tokens`,
`surface-budget: PASS — full 30265 tokens; standard 26278/27239; small 1180/3027`, and
`surface-replay: 46 intents …` exit 0. A changed count is a move error, not a regenerated artifact.

### P7 — Run the server harness

```sh
npm --prefix holonovel run test:all
```

**Expected:** `60 passed, 0 failed` (the suite runs 60 commands; budget ~190 s; the validated recipe
printed `60 passed, 0 failed (180.3s wall clock)`). This is the package-path proof: the suite's
command list includes `test:pattern-buffer-ruleset` and `test:ruleset-surface-remediation`, which
exercise package loading and the installed-versus-loaded surface the moved functions feed.

### P8 — Update the docs, then run the fast gate

- `holonovel/AGENTS.md`: add a `src/tools/ruleset-surface.ts` entry after `src/tools/transport.ts`
  (the factory, the 14-member ports object, `loadErrors`, and `visibleIndexEntry`); extend the
  `src/index.ts` sentence that lists which modules register from where with "and the ruleset-derived
  tool/resource surface from `src/tools/ruleset-surface.ts`"; replace `16,107 lines after the
  stage-5 split` with `15,763 lines after the stage-6 split`.
- `holonovel/DECISIONS.md`: add `## Ruleset surface seam, 2026-11-28` immediately above
  `## MCP transport surface seam, 2026-11-28`, in that section's shape: factory not module scope; the
  14-name ports object and why `rulesets`/`registeredPackageSlugs` cross by reference while
  `declaredCreateWorkflow` stays; the module owning `loadErrors` and the resource maps; why
  `visibleIndexEntry` is exported; the startup call's unchanged position; and the verification line.
  Amend the stage-5 bullet that says `packageResourceMime`/`isPackageResourceUri` stay in `index.ts`
  with "(stage 6 moved those accessors and the map with that surface)" so the record is not false.
- `ROADMAP.md`: extend the `Stages 2 and 3 landed` bullet to record stage 6 (`index.ts`
  16,107 → 15,763 lines, `src/tools/ruleset-surface.ts`) and name the package-manager/startup block
  as what remains in the ruleset area; keep the section at three bullets and keep `**Trigger:**`.
- Run `npm run spec-propagate` (no spec file changed; it refreshes the ignored package copy so the
  full gate's `check-spec-copy` sees a present, identical copy).

**Verification:**
`npm run check-roadmap && npm run check-registers && npm run spec-propagate && npm run check:fast`
→ `OK  ROADMAP.md satisfies the admission rule (2 section(s))`,
`PASS: review and proofread registers are structurally clean`, `Spec propagated to server.`, and
`50 passed, 0 failed` / `check:fast: PASS`.

### P9 — Write the AAR

Write `docs/plans/2026-11-28-index-split-6/aar.md` with the `## Changelog entry` block (title,
one-paragraph summary, bullets) that `session:close` renders into `CHANGELOG.md`, a terminal
`LOOP PAUSED`, and the measured values this run printed — including `wc -l` for both files, the two
anchor declarations and their counts, and the P8 gate result. If any measured value differs from
this plan, record both and the reason; do not restate the plan's number as the outcome.

**Verification:** `grep -c 'LOOP PAUSED' docs/plans/2026-11-28-index-split-6/aar.md` → `1` and
`grep -c '^## Changelog entry' docs/plans/2026-11-28-index-split-6/aar.md` → `1`.

### P10 — Close the increment

The strict close validates every increment under `docs/plans/` and stages with `git add -A`, so the
two untracked directories that have no `aar.md` must be outside the repository for the duration.
Both belong to other sessions; restore both afterwards.

```sh
test ! -e /tmp/opencode/2026-11-28-ruleset-creation-workflow && \
  test ! -e /tmp/opencode/2026-11-28-ruleset-creation-workflow-v2 && \
  mv docs/plans/2026-11-28-ruleset-creation-workflow \
     docs/plans/2026-11-28-ruleset-creation-workflow-v2 /tmp/opencode/
npm run session:close -- --increment 2026-11-28-index-split-6 --single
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

**Done bar:** the ruleset-derived tool/resource surface lives in
`holonovel/src/tools/ruleset-surface.ts` behind `createRulesetSurface(server, ports)`, `index.ts` is
≤ 15,800 lines with an unchanged served surface and green gates, and one commit contains only the
planned paths.

- `holonovel/src/tools/ruleset-surface.ts` holds the 16 moved declarations plus
  `registerInstalledPackages`, with exactly one moved line changed (the `ToolAnnotation` annotation)
  and is under the card's 3,000-line ceiling — measured `442`; the AAR records the value this run
  prints.
- `wc -l < holonovel/src/index.ts` prints a value ≤ `15800`. The validated recipe printed `15763`
  (`16107 + 1 − 360 + 13 + 2`). A higher count means the slice did not leave.
- `npm --prefix holonovel run typecheck` exits 0; `npm run check:fast` prints `50 passed, 0 failed`
  and `check:fast: PASS`; `npm --prefix holonovel run test:all` prints `60 passed, 0 failed`.
- The before/after captures of `tools/list` (37), `prompts/list` (6), and `resources/list` (46) are
  byte-identical; `check-tool-surface`, `surface-budget`, and `surface-replay` pass unchanged.
- `npm run check-context-audit` prints `177 observed keys, 186 call sites, 192 rows` and PASS.
- `npm run check-anchors` reports `predicates current` after one measured `+1` declaration covering
  18 literals, one measured `−347` declaration covering 14, and one hand repath to
  `ruleset-surface.ts:390`; the `index.ts:12` anchor is untouched.
- `ROADMAP.md` records stage 6 in ≤3 bullets with its `**Trigger:**` line and names what remains in
  the ruleset area; `holonovel/DECISIONS.md` and `holonovel/AGENTS.md` name the new module and the
  measured count; `check-roadmap` and `check-registers` pass.
- One commit contains only the paths in `## Files expected`; the two foreign untracked plan
  directories are restored afterwards.

## Risks and case-against

- **The two-phase anchor edit leaves a non-compiling intermediate.** P2's import refers to a module
  that P3 creates, so the tree does not typecheck between them. Accepted: both edits land in one
  working tree before the single commit, and P3's typecheck is the first compile. Rejected
  alternative: create a stub module at P2 so the tree compiles — it adds a step and a throwaway file
  for no behavioural value.
- **The hand repath is an exception to tool-only anchor repair.** The `registerResource` symbol is
  ambiguous in `index.ts` (60+ `server.registerResource(` lines), so `--repath` refuses it. The new
  path and line are measured in P3 and verified by `check-anchors` in P4. Rejected: changing the
  anchor's symbol to a unique token — the anchor's purpose is to name the registration line.
- **`registeredPackageSlugs` remains index-owned and module-mutated.** The seam is not a clean
  ownership boundary for that one set. Case against: moving `packageSlugForTool`/`packageToolVisible`
  too would grow the slice and touch six read sites in `index.ts`; keeping the set shared is the
  smaller, behaviour-preserving change. `test:all` covers the package surface.
- **The surface still reads twelve index-local helpers.** The case against extraction is real: the
  module is a 14-port seam, not a leaf. The case for it: the bodies are unchanged, the ports cross by
  value, and the served surface is proven identical by capture. If review rejects a 14-port seam,
  the fallback is to keep the handlers and extract only the registration maps — a smaller stage.
- **`loadErrors` moving changes a documented decision.** The stage-5 DECISIONS entry says the
  resource accessors stay in `index.ts`; that sentence becomes false unless amended, so P8 amends it
  in the same increment.
- **Rollback:** `git revert <commit>` restores the slice, the nine call sites, the anchors, and the
  docs in one operation; no data migration, dependency, version, or generated-spec change is
  involved. If a later gate fails mid-run, `git checkout -- holonovel/src/index.ts
  holonovel/src/tools/ruleset-surface.ts holonovel/scripts/lib/holosuite-*.ts` plus a re-run of P2
  and P4 is the local reset (and `check-anchors` proves the reset).

## Decisions

- **D1 — The module is `src/tools/ruleset-surface.ts`, not `rulesets.ts`.** Proposed answer:
  `rulesets.ts` already names the `RulesetManager` module (`src/rulesets.ts`); a same-named tool
  module would make every import ambiguous. Reversible before P3; renaming after the commit is a
  path change plus one anchor repath.
- **D2 — A factory with a 14-name ports object.** Proposed answer: `createRulesetSurface(server,
  ports)`; `declaredCreateWorkflow` stays in `index.ts` because it owns the pending-workflow state
  and the roster write. Reversible: any later stage can move the workflow once its state seam is
  declared.
- **D3 — The module owns `loadErrors` and the four resource maps; `visibleIndexEntry` is exported.**
  Proposed answer: the two structures move with the surface that writes them, and the `ruleset://`
  resource reads the same predicate through the surface. Reversible: expose them differently without
  touching the bodies.
- **D4 — Two anchor declarations in one commit, not two commits.** Proposed answer: insert the
  import, repair by `+1`, move the slice, repair by `−347`, then commit once. Each declaration is a
  single band, so each run is green; the card expects one commit per stage. Reversible: the edits are
  independent, so a reviewer who wants two commits can split P2/P3 without rework.
- **D5 — The `registerResource` anchor is repathed by hand.** Proposed answer: `tools/ruleset-surface.ts:390`.
  Reversible: any later move repaths it again with the same tool-or-hand rule.
- **D6 — `check-context-audit.ts` and its page are not edited.** Proposed answer: the slice has zero
  `requireNovel()` sites (measured `0`), so the gate's list and counts are unchanged; the check in P6
  proves it. Reversible: add the module to `FILES` later if a context site ever moves there.
- **D7 — The ROADMAP section stays, at three bullets, naming the package-manager/startup block.**
  Proposed answer: stage 6 removes the derived surface but not the manager; the item stays until the
  file is small enough to retire. Reversible: the bullet text is prose.
- **D8 — No `npm run assemble`; run `npm run spec-propagate`.** Proposed answer: no file under
  `spec/` changes, so the assembled `holonovel.md` and `spec/build-phase-map.md` must not move; the
  ignored package copy is refreshed for the full gate. Reversible.
