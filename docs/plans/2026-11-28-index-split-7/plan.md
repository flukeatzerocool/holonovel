# Plan — Split `index.ts`, stage 7: the package-management surface leaves the entry point

**Date:** 2026-11-28 · **Kind:** planned · **Depth:** standard · **Revision:** 1 ·
**Increment:** `docs/plans/2026-11-28-index-split-7` ·
**Rollback cost:** 1 (reversible edit: one module added, one 261-line slice replaced by a 12-line
call, one import line, 17 anchor literals shifted by one measured declaration and 3 of those by a
second, one gate file-list entry, docs updated) ·
**Evidence:** git HEAD `11373b03b9b1a1c79b1f8691445fe991dfc3f31f` (the card's base_sha);
`wc -l < holonovel/src/index.ts` prints `15763`; `npm run check:fast` prints `50 passed, 0 failed` /
`check:fast: PASS`; `npm --prefix holonovel run test:all` prints `60 passed, 0 failed`;
`npm run check-context-audit` prints `177 observed keys, 186 call sites, 192 rows` / PASS;
`npm run check-anchors` prints `predicates current`.
**Trust boundary:** a `repo` premise is read from this checkout at the stated HEAD. A `recipe`
premise is the printed output of the same commands run once against a detached worktree of that
same commit (`git worktree add --detach /tmp/opencode/split7wt 11373b0...`, with
`node_modules` symlinked and `npm run spec-propagate` run for the ignored spec copy) with this
plan's edits applied in the stated order. Both are stated as such below.

**Relation to prior reviews.** This is a new stage, not a revision of a refused plan. The four
failures in this card's history are answered rather than inherited:

- *"missing-file: Files expected omits `holonovel/scripts/check-context-audit.ts`"* (stage 4). This
  slice holds **two** `requireNovel()` sites (P1 prints `2`), both inside `manage_ruleset`. Moving
  them without listing the module in the gate's source list would leave two stale rows, so
  `holonovel/scripts/check-context-audit.ts` is in `## Files expected` and P6 is the check that the
  multiset is unchanged (measured `177/186/192` with the edit applied).
- *"stale-baseline: plan evidence is at `adafd51` / 16,349 lines but the card base_sha is
  `5b6570ea` / 16,454"* (stage 5 v1). Every number below is measured at `11373b0` in this session,
  and the post-move count is what the recipe printed (`15515`), not a projection.
- The two `action=blocked … the latest plan-review VERDICT did not pass` entries are the dispatcher
  cascade from those two proposal failures, not separate findings.
- Stage 6 (`docs/plans/2026-11-28-index-split-6`) passed review and landed as `11373b0`; this plan
  is the next stage and reuses its measured-baseline discipline.

## Context

ROADMAP section `## Split \`index.ts\` (P2)` (`ROADMAP.md:15-36`) records six landed stages —
knowledge (`2026-11-17-index-split-1`), world CRUD (`2026-11-18-index-split-2`), world-model
(`2026-11-18-index-split-3`), the synthesis router (`2026-11-28-index-split-4`), the MCP
request-handler wrappers (`2026-11-28-index-split-5-v2`), and the ruleset-derived surface
(`2026-11-28-index-split-6`) — and closes with: "Remaining in the ruleset area: the package-manager
install/remove block and its startup hydration path."

This is stage 7: the package-manager surface itself. The slice is one contiguous block,
`holonovel/src/index.ts:10941-11201`, **261 lines measured** by
`sed -n '10941,11201p' holonovel/src/index.ts | wc -l`:

- the doc comment for the consolidated ruleset surface (`10941-10945`);
- `extractSupplementaryWisdom` (REQ-372) — whose only caller is inside this slice, so it moves with
  it rather than crossing as a port (P1 measures the two references: declaration `10946`, call
  `11174`);
- `server.registerTool("manage_ruleset", …)` with its eight actions — `search`, `install`, `remove`,
  `list`, `bind`, `roll`, `import_supplementary`, `remove_supplementary` — covering package install
  and removal (REQ-389, REQ-446/REQ-448, REQ-558, REQ-618), badge-filtered index search with the
  context budget (REQ-210d, REQ-558, REQ-588), Novel binding, generation-table rolls, and the
  REQ-372a supplementary-Wisdom import.

**Scope reading, stated rather than assumed.** The card's sentence names two things. The
*install/remove block* and *its hydration path* — the runtime path an install drives: register the
package's tools and resources, reload the served prompt map, notify clients on removal — are both in
this slice and move together. The *startup* scan and eager hydration are **not** moved, and their
bounds are measured rather than described: `holonovel/src/index.ts:2217-2222` is `rulesets.scan()`
plus the incompatible-package warning (6 lines), `2224-2234` is the REQ-652 staleness report (11
lines, mixing `state.staleData` with `rulesets.incompatibleSlugs()` and `startupReconcile`, so it
belongs to neither module), and `2235-2240` is the `TTRPG_RULESETS` eager `hydrate` loop (6 lines).
The two ruleset fragments are therefore 12 lines split by a report that cannot join them, and both
run above `cachedMetadata()`/`registrationFingerprint()`, whose priming order a move would
reschedule. `ROADMAP.md` records that remainder by name, and D6 states the choice. Moving 12
interleaved lines across two fragments to satisfy a phrase would trade a bounded, provable edit for
an ordering change no gate in this card observes.

**The block is not a leaf.** The identifier sweep over `10941-11201` intersects the entry point's
top-level declarations in **21 names measured**, classified exhaustively in P1: 7 arrive already on
the shared `toolCtx` literal (`state`, `audit`, `ok`, `err`, `raw`, `rulesets`,
`seedWarningSuffix`), 12 are new ports, 1 is the registration receiver (`server`), and 1
(`extractSupplementaryWisdom`) moves with the slice.

**Baseline at the stated HEAD.** `git status --porcelain` shows no modified tracked path and three
untracked plan directories: this one plus the two foreign ones,
`docs/plans/2026-11-28-ruleset-creation-workflow/` and
`docs/plans/2026-11-28-ruleset-creation-workflow-v2/`. Neither may be staged or discarded; the
strict close moves them aside and restores them. `check:fast` is green at 50/50, `test:all` at
60/60, the context audit at 177/186/192, and `check-anchors` reports `predicates current`.

**Trigger status.** The ROADMAP trigger is "the next increment that moves more than 50 anchors, or a
week with more than 100 reads of one file" (`ROADMAP.md:34-35`). **Not met:** this stage touches 18
`index.ts` anchor literals (17 rewritten by one declaration, 3 of those by a second; 1 untouched),
below 50, and no committed artifact measures file reads. Execution is the dispatcher's selection of
the open ROADMAP item, recorded rather than dressed up as a trigger.

**Derived-chain check.** Not applicable, and the reason is stated rather than assumed: this stage
adds no derived chain and no validity window, and changes neither. No keyed relationship is created
that a supersession test could get wrong. The one **mutable binding** that crosses the seam is
`searchBudgetStats` (`index.ts:1857`, reassigned at `11026`, read at `12460`), and it crosses as a
setter so `index.ts` keeps the binding `spec_health` spreads; the behaviour is asserted by an
existing harness rather than by inspection — `holonovel/scripts/test-selection.ts:324-326` asserts,
after a budget-constrained search, `search_budget.max_tokens === 50`,
`search_budget.last_returned < 2`, and `search_budget.last_suppressed >= 1`, and that file is in
`test:all`'s 60-command list. If the setter were dropped or miswired, `last_returned` would stay
`0` and `last_suppressed` would stay `0`, failing that harness — a red test over the one changed
line.

## What changes

For a reader, `index.ts` stops owning the package manager. The new
`holonovel/src/tools/ruleset-packages.ts` (**333 lines measured**) exports
`registerRulesetPackageTool(server, ctx, ports)`, which registers `manage_ruleset` with all eight
actions and owns `extractSupplementaryWisdom`. `index.ts` keeps the `rulesets` manager, the
response envelope, the audit writer, and the package prompt lifecycle; the ports object names the
twelve new helpers, and the shared `toolCtx` literal supplies the seven it already carries.

The served surface does not move: `manage_ruleset` registers under the same name, at the same
position in the registry (between `manage_novel` and `manage_archive`), with the same schema,
annotations, and description. A before/after capture of `tools/list`, `prompts/list`, and
`resources/list` is byte-identical (measured: 4,772 / 33 / 280 lines of pretty-printed JSON;
37 tools, 6 prompts, 46 resources).

`index.ts` drops from `15763` to **`15515` lines measured** (the recipe printed `15515`), keeps a
12-line replacement block, adds one import line, and changes one line inside the moved body.
`ROADMAP.md` records stage 7 and names the startup scan/eager-hydration remainder;
`holonovel/AGENTS.md` gains the module and the measured count; `holonovel/DECISIONS.md` records the
seam; `holonovel/scripts/check-context-audit.ts` gains the module in its source list.

Deliberately **not** in the list below, so the dispatcher's orphan check stays strict:

- `docs/authoring-surfaces/context-audit.md` — the generated page carries counts, not file names
  (`renderPage` emits tool/action/class/sites only), so adding a file to `FILES` leaves it
  byte-identical; P6 asserts the page did not move rather than regenerating it.
- `holonovel/holonovel.md` — generated and git-ignored; `npm run spec-propagate` refreshes it and it
  never appears in the commit.
- `package.json`, `package-lock.json`, `holonovel/package.json` — no dependency, version, or script
  changes.
- `spec/**` — no REQ text changes, so no `npm run assemble` and no fingerprint regeneration.

## Files expected

- `holonovel/src/tools/ruleset-packages.ts` *(new; 333 lines)*
- `holonovel/src/index.ts` (one import line, one 12-line replacement, 261 lines removed)
- `holonovel/scripts/check-context-audit.ts` (the module added to `FILES`; the header's
  "five tool-surface files" becomes "six")
- `holonovel/scripts/lib/holosuite-adversarial.ts` (6 anchor literals: `P_PROTOCOL` at
  `index.ts:12` is untouched, the other 5 shift by `+1`, and two of those — `P_SHARE`,
  `P_ARTIFACT` — then by `−249`)
- `holonovel/scripts/lib/holosuite-conformance.ts` (all 4 anchor literals shift by `+1`; one of
  them, `PREDICATE_PROMPTS`, then by `−249`)
- `holonovel/scripts/lib/holosuite-invariants.ts` (all 4 anchor literals, by `+1`)
- `holonovel/scripts/lib/holosuite-novel.ts` (all 4 anchor literals, by `+1`)
- `holonovel/AGENTS.md` (layer map entry, the registration sentence, the measured line count)
- `holonovel/DECISIONS.md` (the stage-7 seam entry)
- `ROADMAP.md` (stage 7 recorded; the startup remainder named)
- `CHANGELOG.md` (the close prepends the AAR's changelog block and cannot exclude this file)
- `holonovel/tool-definitions.json` (listed so a recovery regeneration is not refused; expected
  byte-identical because the catalog has no `index.ts` reference and no tool, schema, or description
  changes)
- `docs/plans/2026-11-28-index-split-7/plan.md` (this plan; written by the planner)
- `docs/plans/2026-11-28-index-split-7/tasks.md` (written by the planner)
- `docs/plans/2026-11-28-index-split-7/evidence.json` (written by the planner; committed unchanged)
- `docs/plans/2026-11-28-index-split-7/aar.md` (written by the close step)

## Steps

### P0 — Confirm the baseline before touching anything

```sh
test "$(git status --porcelain | grep -c '^ M')" = 0 && wc -l < holonovel/src/index.ts && npm run check:fast
```

**Expected:** `0`, `15763`, then `50 passed, 0 failed` and `check:fast: PASS`. Three untracked plan
directories are expected and are not a failure: this increment's own plus the two foreign ones. A
modified tracked path or a red gate is a precondition failure — stop and propose `Blocked`; do not
fold a foreign fix into this increment.

### P1 — Re-measure the seam and capture the served surfaces

The slice bounds, the identifier sweep, and the three facts the gate edits depend on, in one
measurement:

```sh
printf '%s %s %s %s %s\n' \
  "$(sed -n '10941,11201p' holonovel/src/index.ts | wc -l)" \
  "$(sed -n '10941,11201p' holonovel/src/index.ts | grep -oE '\b[A-Za-z_$][A-Za-z0-9_$]*\b' | sort -u \
     | comm -12 - <(grep -oE '^(export )?(async )?(function|const|let|interface|type|class) [A-Za-z_$][A-Za-z0-9_$]*' \
       holonovel/src/index.ts | awk '{print $NF}' | sort -u) | wc -l)" \
  "$(sed -n '10941,11201p' holonovel/src/index.ts | grep -c 'requireNovel()')" \
  "$(sed -n '10941,11201p' holonovel/src/index.ts | grep -c 'server\.registerTool(')" \
  "$(sed -n '10941,11201p' holonovel/src/index.ts | grep -c 'searchBudgetStats =')"
```

**Expected:** `261 21 2 1 1`.

The 21 names must be exactly these, with no twenty-second. If a different name appears, the slice is
not the block this plan measured — stop and re-plan.

- **Moved with the slice (1):** `extractSupplementaryWisdom` (declared at `10946`, called at
  `11174`; no other reference in `holonovel/src` or `holonovel/scripts`).
- **Already on `toolCtx` (7):** `state`, `audit`, `ok`, `err`, `raw`, `rulesets`,
  `seedWarningSuffix`.
- **New ports (12):** `rulesetSurface`, `contextFor`, `countReport`, `normId`,
  `sourceAnchor`, `sourceBlock`, `warn`, `searchMaxTokens`, `searchAdventureProse`,
  `renderAdventureHit`, `reloadPackagePrompts`, and `searchBudgetStats` as **a setter**.
- **Receiver (1):** `server`.

Capture the three served surfaces with a throwaway client (no repo file):

```sh
cd holonovel && OUT=/tmp/opencode/split7-before npx tsx -e '
import { bootServer } from "./scripts/lib/mcp-client.ts";
import { writeFileSync } from "node:fs";
(async () => {
  const c = await bootServer({ serverDir: process.cwd() });
  writeFileSync(process.env.OUT + "-tools.json", JSON.stringify(await c.listTools(), null, 1) + "\n");
  writeFileSync(process.env.OUT + "-prompts.json", JSON.stringify(await c.listPrompts(), null, 1) + "\n");
  writeFileSync(process.env.OUT + "-resources.json", JSON.stringify(await c.listResources(), null, 1) + "\n");
  await c.close();
})();
'
```

**Verification:** the `printf` above prints `261 21 2 1 1`, and
`wc -l /tmp/opencode/split7-before-{tools,prompts,resources}.json` prints `4772`, `33`, `280`.

### P2 — Add the module import and repair the first anchor band

Add exactly one line to `index.ts` after
`import { createRulesetSurface, type RulesetSurfacePorts } from "./tools/ruleset-surface.js";`:

```ts
import { registerRulesetPackageTool } from "./tools/ruleset-packages.js";
```

The module does not exist yet; that is expected. The tree does not typecheck between P2 and P3 and
no step typechecks until P3. This one-line insertion moves every anchor at or after line 90 by `+1`,
so declare it before the slice move — one declaration, one band, one green result:

```sh
npx tsx scripts/refresh-predicates.ts --write --offset 1 --path holonovel/src/index.ts --from-line 90 && npm run check-anchors
```

**Expected:** 17 `(written)` lines ending `17 drift(s), 0 unresolved`, then `predicates current`.
The `index.ts:12` anchor is untouched (it is above the insertion and still carries
`CallToolRequestSchema`). The three below-slice anchors now read `11211#share`,
`11237#inboxSourcePath`, and `14404#prompt`; P4 moves them again.

### P3 — Create the module and rewire the entry point

Create `holonovel/src/tools/ruleset-packages.ts` with this head verbatim:

```ts
// Ruleset package management — the consolidated `manage_ruleset` surface
// (search, install, remove, list, bind, roll, import_supplementary,
// remove_supplementary) and the supplementary-Wisdom extractor it owns, moved
// out of `index.ts` during stage 7 of its split (2026-11-28). REQ-057–REQ-059,
// REQ-216, REQ-218, REQ-372, REQ-379, REQ-389, REQ-390, REQ-446/REQ-448,
// REQ-558, REQ-588, REQ-618.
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

```

Then the moved body, at column 0 as the other extracted modules keep it (this is what the
`world-model.ts` and `ruleset-surface.ts` heads do):

```sh
sed -n '10942,11202p' holonovel/src/index.ts        # 261 lines, post-P2 numbering
```

placed here **unchanged**, with exactly one line changed:

| Old line | New line |
|---|---|
| `        searchBudgetStats = { max_tokens: budget, last_returned: rendered.length + adventureRendered.length, last_suppressed: suppressed };` | `        setSearchBudgetStats({ max_tokens: budget, last_returned: rendered.length + adventureRendered.length, last_suppressed: suppressed });` |

Close the factory with one line:

```ts
}
```

In `index.ts`, replace `10942-11202` (the slice, post-P2 numbers) with exactly these 12 lines:

```ts
// ── Ruleset package management (REQ-057–REQ-059, REQ-216, REQ-218, REQ-372, REQ-389, REQ-446/REQ-448, REQ-558, REQ-588, REQ-618) ──

// REQ-379/REQ-390/REQ-391 — the consolidated search/install/remove/list/bind
// surface lives in `tools/ruleset-packages.ts`. Install and remove drive the
// ruleset surface's registration, the prompt reload, and the state audit; those
// cross as ports, and the handler bodies are unchanged.
registerRulesetPackageTool(server, toolCtx, {
  rulesetSurface,
  contextFor, countReport, normId, sourceAnchor, sourceBlock, warn,
  searchMaxTokens, setSearchBudgetStats: (stats) => { searchBudgetStats = stats; },
  searchAdventureProse, renderAdventureHit, reloadPackagePrompts,
});
```

`toolCtx` is declared at `index.ts:5363`, above this call, so the literal resolves. Do **not**
remove any import from `index.ts`: every name the slice used is still used elsewhere, measured on
the post-slice file by `sed '10941,11201d' holonovel/src/index.ts | grep -c` — `crypto` 14, `fs` 69,
`rollDice` 3, `createRng` 6, `sessionRoll` 6, `getBadge` 82, `requireGM` 94, `requireNovel` 115,
`withContext` 21. The slice's last line, `});`, is the one line the diff aligns with the
replacement's `});`; that is expected and changes nothing.

**Verification:**
`npm --prefix holonovel run typecheck && git diff -U0 -- holonovel/src/index.ts | grep '^@@' | awk '{print $2}' | tr '\n' ' '`
→ typecheck prints nothing (exit 0), then `-90,0 -10941,260 `.
Two hunks and no third: `-90,0` is the import insertion, `-10941,260 +10942,11` is the slice. A hunk
outside that set means the edit is larger than this plan — stop and re-plan before repairing anchors.

### P4 — Repair the second anchor band

The three anchors below the replacement sit at `11211`, `11237`, and `14404` after P2. The band's
delta is **−249**, arithmetic from measured terms: `12` inserted − `261` removed. Measured, not
projected — the recipe printed three `(written)` lines at this offset.

```sh
npx tsx scripts/refresh-predicates.ts --write --offset -249 --path holonovel/src/index.ts --from-line 10954 && npm run check-anchors
```

**Expected:** three `(written)` lines —
`11211#share -> 10962`, `11237#inboxSourcePath -> 10988`, `14404#prompt -> 14155` — ending
`3 drift(s), 0 unresolved`, then `predicates current`. `--from-line 10954` is the first line after
the 12-line replacement (built at `10942-10953`); it excludes the 17 literals P2 already repaired
above the slice. A different count, or an unresolved anchor, means the slice or the replacement did
not land exactly as measured — stop.

### P5 — Confirm the size and that the served surface did not move

```sh
wc -l < holonovel/src/index.ts && wc -l < holonovel/src/tools/ruleset-packages.ts
```

**Expected:** `15515` and `333` — the values the validated recipe printed. The arithmetic from
measured terms is `15763` (baseline) `+ 1` (the module import) `− 261` (the slice) `+ 12` (the
replacement) `= 15515`. A higher `index.ts` count means the slice did not leave; a module above
3,000 lines violates the card's ceiling.

Re-capture the three surfaces into `/tmp/opencode/split7-after-{tools,prompts,resources}.json` with
the P1 client (`OUT=/tmp/opencode/split7-after`), then run the surface gates.

**Verification:**
`diff /tmp/opencode/split7-before-tools.json /tmp/opencode/split7-after-tools.json && diff /tmp/opencode/split7-before-prompts.json /tmp/opencode/split7-after-prompts.json && diff /tmp/opencode/split7-before-resources.json /tmp/opencode/split7-after-resources.json && npm run check-tool-surface && npm run surface-budget && npm run surface-replay`
→ three empty diffs, then `check-tool-surface: PASS — 300 actions, ~30265 catalog tokens`,
`surface-budget: PASS — full 30265 tokens; standard 26278/27239; small 1180/3027`, and
`surface-replay: 46 intents …` exit 0. A changed count is a move error, not a regenerated artifact.

### P6 — Keep the context audit green

`manage_ruleset` carries two `requireNovel()` sites (`import_supplementary`,
`remove_supplementary`), so the new module must be in the gate's source list or those rows go stale.
In `holonovel/scripts/check-context-audit.ts`, add `"src/tools/ruleset-packages.ts",` to `FILES`
after `"src/tools/knowledge.ts",`, and change the header's "the five tool-surface files" to "the
six tool-surface files".

**Verification:**
`npm run check-context-audit && test -z "$(git status --porcelain docs/authoring-surfaces/context-audit.md)" && echo page-unchanged`
→ `context audit: 177 observed keys, 186 call sites, 192 rows`, `context audit: PASS`, then
`page-unchanged`. The counts are unchanged because attribution is by `(tool, action)` across files:
the two sites move, they do not multiply. The page asserts nothing about file names, so regenerating
it would only hide a move error.

### P7 — Run the server harness

```sh
npm --prefix holonovel run test:all
```

**Expected:** `60 passed, 0 failed (183.2s wall clock)` — the value the validated recipe printed (the
suite runs 60 commands). This is the package-path proof: the command list includes
`test:pattern-buffer-ruleset`, `test:ruleset-surface-remediation`, and `test:selection` — the last of
which is the assertion over the one changed line (`search_budget` returned/suppressed counts), and
the six holosuite tiers replay the anchors repaired in P2/P4.

### P8 — Update the docs, then run the fast gate

- `holonovel/AGENTS.md`: add a `src/tools/ruleset-packages.ts` entry after
  `src/tools/ruleset-surface.ts` (the `manage_ruleset` surface, the shared `toolCtx` plus the
  12-member ports object, the `searchBudgetStats` setter, and the moved
  `extractSupplementaryWisdom`); extend the `src/index.ts` sentence to "…, the ruleset-derived
  tool/resource surface from `src/tools/ruleset-surface.ts`, and the package-management surface from
  `src/tools/ruleset-packages.ts`"; replace `15,763 lines after the stage-6 split` with
  `15,515 lines after the stage-7 split`.
- `holonovel/DECISIONS.md`: add `## Ruleset package-management seam, 2026-11-28` immediately above
  `## Ruleset surface seam, 2026-11-28`, in that section's shape: registration function over a
  factory because the block is one tool; which seven names arrived on `toolCtx` and why the 12 ports
  are new; `searchBudgetStats` crossing as a setter because `spec_health` spreads the binding; why
  `extractSupplementaryWisdom` moves with its only caller; why the startup scan/eager-hydration
  remainder stays; the unchanged registration position; and the verification line.
- `ROADMAP.md`: extend the `Stages 2 and 3 landed` bullet to record stage 7 (`index.ts`
  15,763 → 15,515 lines, `src/tools/ruleset-packages.ts`) and name the remaining startup
  scan/eager-hydration path by line range; keep the section at three bullets and keep `**Trigger:**`.
- Run `npm run spec-propagate` (no spec file changed; it refreshes the ignored package copy so the
  full gate's `check-spec-copy` and `test:spec-tooling` see a present, identical copy).

**Verification:**
`npm run check-roadmap && npm run check-registers && npm run spec-propagate && npm run check:fast`
→ `OK  ROADMAP.md satisfies the admission rule (2 section(s))`,
`PASS: review and proofread registers are structurally clean`, `Spec propagated to server.`, and
`50 passed, 0 failed` / `check:fast: PASS`.

### P9 — Write the AAR

Write `docs/plans/2026-11-28-index-split-7/aar.md` with the `## Changelog entry` block (title,
one-paragraph summary, bullets) that `session:close` renders into `CHANGELOG.md`, a terminal
`LOOP PAUSED`, and the measured values this run printed — `wc -l` for both files, both anchor
declarations and their counts, and the P8 gate result. If any measured value differs from this plan,
record both and the reason; do not restate the plan's number as the outcome.

**Verification:** `grep -c 'LOOP PAUSED' docs/plans/2026-11-28-index-split-7/aar.md` → `1` and
`grep -c '^## Changelog entry' docs/plans/2026-11-28-index-split-7/aar.md` → `1`.

### P10 — Close the increment

The strict close validates every increment under `docs/plans/` and stages with `git add -A`, so the
two untracked directories that have no `aar.md` must be outside the repository for the duration.
Both belong to other sessions; restore both afterwards.

```sh
test ! -e /tmp/opencode/2026-11-28-ruleset-creation-workflow && \
  test ! -e /tmp/opencode/2026-11-28-ruleset-creation-workflow-v2 && \
  mv docs/plans/2026-11-28-ruleset-creation-workflow \
     docs/plans/2026-11-28-ruleset-creation-workflow-v2 /tmp/opencode/
npm run session:close -- --increment 2026-11-28-index-split-7 --single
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
`holonovel/tool-definitions.json` absent because its bytes did not change;
`holonovel/holonovel.md` absent because it is ignored).

## Done-bar

**Done bar:** the package-management surface lives in
`holonovel/src/tools/ruleset-packages.ts` behind `registerRulesetPackageTool(server, ctx, ports)`,
`index.ts` is ≤ 15,550 lines with an unchanged served surface and green gates, and one commit
contains only the planned paths.

- `holonovel/src/tools/ruleset-packages.ts` holds the 261-line block — `manage_ruleset` with its
  eight actions plus `extractSupplementaryWisdom` — with exactly one line changed inside the moved
  body (the `searchBudgetStats` setter), and is under the card's 3,000-line ceiling — measured
  `333`; the AAR records the value this run prints.
- `wc -l < holonovel/src/index.ts` prints a value ≤ `15550`. The validated recipe printed `15515`
  (`15763 + 1 − 261 + 12`). A higher count means the slice did not leave.
- `npm --prefix holonovel run typecheck` exits 0; `npm run check:fast` prints `50 passed, 0 failed`
  and `check:fast: PASS`; `npm --prefix holonovel run test:all` prints `60 passed, 0 failed`.
- The before/after captures of `tools/list`, `prompts/list`, and `resources/list` are byte-identical
  (37 tools, 6 prompts, 46 resources — measured 4,772 / 33 / 280 pretty-printed JSON lines);
  `check-tool-surface`, `surface-budget`, and `surface-replay` pass unchanged.
- `npm run check-context-audit` prints `177 observed keys, 186 call sites, 192 rows` and PASS with
  `src/tools/ruleset-packages.ts` in `FILES`, and `docs/authoring-surfaces/context-audit.md` is
  unmodified.
- `npm run check-anchors` reports `predicates current` after one measured `+1` declaration covering
  17 literals and one measured `−249` declaration covering 3 of them; the `index.ts:12` anchor is
  untouched.
- `ROADMAP.md` records stage 7 in ≤3 bullets with its `**Trigger:**` line and names the startup
  remainder; `holonovel/DECISIONS.md` and `holonovel/AGENTS.md` name the new module and the measured
  count; `check-roadmap` and `check-registers` pass.
- One commit contains only the paths in `## Files expected`; the two foreign untracked plan
  directories are restored afterwards.

## Risks and case-against

- **The two-phase anchor edit leaves a non-compiling intermediate.** P2's import refers to a module
  that P3 creates, so the tree does not typecheck between them. Accepted: both edits land in one
  working tree before the single commit, and P3's typecheck is the first compile. Rejected
  alternative: create a stub module at P2 so the tree compiles — it adds a step and a throwaway file
  for no behavioural value.
- **The `−249` band is sensitive to the replacement block's line count.** The offset is
  `12 − 261`, not a round number; if the replacement is written with one line more or less, every
  below-slice anchor misses. P3 states the block as exactly 12 lines and P4 names the three expected
  rewrites, so a mismatch is visible as an unresolved anchor rather than a silently wrong anchor.
- **`searchBudgetStats` is the one behavioural edit.** It is a mutable binding crossing the seam,
  and a setter is less obvious than a shared object. Case against: pass the record by reference and
  mutate its fields, which removes the port but rewrites three lines instead of one. Chosen: the
  setter, because it keeps the moved body byte-identical apart from one line and the existing
  `test-selection` assertions cover it. Reversible: change the port to an object at any time.
- **The surface still reads 12 index-local helpers.** The case against extraction is real: this is a
  12-port seam, not a leaf. The case for it: seven more names already arrive on `toolCtx`, the
  bodies are unchanged, and the served surface is proven identical by capture. If review rejects a
  12-port seam, the fallback is to stop after the import plus the `extractSupplementaryWisdom` move
  — a much smaller stage that removes 27 lines.
- **The startup hydration path stays, so the card does not retire.** Stated in Context and D6: 12
  code lines in two fragments (`2217-2222`, `2235-2240`) separated by the REQ-652 report, above the
  metadata-priming order. The ROADMAP bullet names them, so the next stage has a measured target
  rather than a phrase.
- **`manage_ruleset`'s `search` action reads `searchBudgetStats` only to write it.** The write is
  what `spec_health` reports, and P7's `test-selection` assertions are the proof; a miswired setter
  fails the suite rather than shipping silently.
- **Rollback:** `git revert <commit>` restores the slice, the import, the anchors, the gate `FILES`
  entry, and the docs in one operation; no data migration, dependency, version, or generated-spec
  change is involved. If a later gate fails mid-run, `git checkout -- holonovel/src/index.ts
  holonovel/src/tools/ruleset-packages.ts holonovel/scripts/lib/holosuite-*.ts
  holonovel/scripts/check-context-audit.ts` plus a re-run of P2–P4 is the local reset (and
  `check-anchors` proves the reset).

## Decisions

- **D1 — The module is `src/tools/ruleset-packages.ts`, not `ruleset-manage.ts` or `rulesets.ts`.**
  Proposed answer: `src/rulesets.ts` is the `RulesetManager`; `ruleset-surface.ts` is the derived
  tool/resource surface; "packages" is what this module manages (install, remove, bind, list,
  search, prompt reload). Reversible before P3; renaming after the commit is a path change plus one
  anchor repath.
- **D2 — A registration function reusing `toolCtx`, not a new factory.** Proposed answer:
  `registerRulesetPackageTool(server, ctx, ports)` registers exactly one tool, so a factory that
  returns handles has nothing to return; seven of the block's dependencies are already on
  `ToolContext`. Reversible: any later stage can widen it.
- **D3 — `server.registerTool` is passed through, not `register`/`toolRegistry`.** Proposed answer:
  the call site uses `server.registerTool` today and the other entry-point registrations
  (`manage_archive`, `manage_artifact`) still do; the tool-module `RegisterTool` alias exists for
  modules that carry many tools. Reversible.
- **D4 — `searchBudgetStats` crosses as a setter.** Proposed answer: `index.ts` owns the binding
  `spec_health` spreads at `12460`; a setter keeps the moved body to one changed line and is the
  same shape as `setRoomDescriptionMode` in the world-model ports. Reversible.
- **D5 — `extractSupplementaryWisdom` moves with the slice.** Proposed answer: its only reference
  outside the declaration is the call at `11174`, so leaving it behind would add a 13th port for 22
  lines of helper. Reversible.
- **D6 — The startup scan and eager hydration stay; ROADMAP names them.** Proposed answer:
  `index.ts:2217-2222` plus `2235-2240` is 12 code lines in two fragments separated by the REQ-652
  staleness report (`2224-2234`), and they sit above the metadata-priming order; moving them is an
  ordering change this card cannot observe. Reversible: the next stage can move them with an
  explicit order assertion.
- **D7 — `check-context-audit.ts` is edited, and its generated page is not.** Proposed answer: the
  slice carries two `requireNovel()` sites, so the module must be in `FILES`; the page renders no
  file names, so it stays byte-identical and P6 asserts that instead of regenerating it.
  Reversible.
- **D8 — No `npm run assemble`; run `npm run spec-propagate`.** Proposed answer: no file under
  `spec/` changes, so the assembled `holonovel.md` and `spec/build-phase-map.md` must not move; the
  ignored package copy is refreshed for the full gate. Reversible.
