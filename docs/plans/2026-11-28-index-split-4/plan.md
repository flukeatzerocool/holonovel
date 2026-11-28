# Plan — Split `index.ts`, stage 4: the synthesis router leaves the entry point

**Date:** 2026-11-28 · **Kind:** planned · **Depth:** standard · **Revision:** 3 ·
**Increment:** `docs/plans/2026-11-28-index-split-4` · **Rollback cost:** 1 (reversible edit: one
file added, one slice replaced by a call, one gate source list extended, anchors repaired, docs
updated) ·
**Evidence:** git HEAD `040ed19144491479090f6b8252d8b9b5a5a10241`; `holonovel/src/index.ts` is
16,730 lines; `npm run check:fast` exits 0 (`50 passed, 0 failed`); `npm run check-anchors` exits 0
(`predicates current`); `npm run check-context-audit` exits 0 (177 observed keys, 186 call sites,
192 rows); `npm --prefix holonovel run test:all` exits 0 (`60 passed, 0 failed`); a live
`tools/list` capture returns 37 names including one `manage_synthesis`.
**Trust boundary:** every premise is `repo` evidence read from this checkout at the stated HEAD.

**Revision history.** Revision 1 was stamped (PLAN comment 407) and blocked by plan review
(comment 410) for its own artifact list and a `## Done-bar` without a `**Done bar:**` line.
Revision 2 was stamped and blocked by two further reviews: the review read a tree where another
session's uncommitted `spec/` hunks made `check:fast` red and the file list/rollback named those
foreign paths, and it found that `holonovel/scripts/check-context-audit.ts` hardcodes the
tool-surface file list, so a verbatim move would fail `check-context-audit` on 13 stale
`manage_synthesis` rows. At the current HEAD the working tree has no modified tracked files, the
baseline gate is green, and revision 3 adds the audit source list to `## Files expected` and to the
steps. The reviewed seam is unchanged. One directory holds the increment because it does not exist
until the close, and a second directory for the same date would leave an orphan increment the strict
close must reject; the dispatcher re-reads the PLAN stamp, which revision 3 re-posts with the new
hash.

## Context

ROADMAP item 4 (`ROADMAP.md:52-63`; trigger at `:65-66`) has landed three stages: the knowledge
cluster (`docs/plans/2026-11-17-index-split-1`), the `manage_world` CRUD surface
(`2026-11-18-index-split-2`), and the `run_command` world-model surface
(`2026-11-18-index-split-3`). It names three remaining targets: dispatch, the ruleset surface, and
the synthesis router. This is stage 4, and it extracts the synthesis router.

The router is the `manage_synthesis` registration. It is one contiguous block,
`holonovel/src/index.ts:14539-14926` (388 lines): eight comment lines, `PLAYER_SYNTH_MODULES`
(`:14543`), and `server.registerTool("manage_synthesis", …)` (`:14548`) whose `switch` closes at
`:14925` and `});` at `:14926`. It is the only top-level declaration in the block besides the const.

The block is not a leaf in the dependency sense: it reads 12 `index.ts` top-level helpers and six
`ToolContext` members, registers through the patched `server.registerTool`, and owns one const
(`PLAYER_SYNTH_MODULES`). It is the smallest remaining slice with no private-SDK handle lifecycle:
dispatch patches `_requestHandlers` for `tools/list`, `prompts/list`, `resources/list`,
`templates/list`, and `resources/read`; the ruleset surface owns
`registerPackageTools`/`registerPackageResources` and their install/remove rollback. Those are
stages 5 and 6. This stage proves the factory-plus-ports idiom once more on a pure state router
before the adapter surface is touched.

The read-time effective-view resolver (`isModuleEnabled`, `isWisdomItemActive`,
`effectiveWisdomItems`, `moduleItemKeys`, `synthesisCitationItems`, `rulingConfidence`,
`nextRulingId`, `rulingCap`, `provenanceTag`, `synthesisModuleCounts`) stays in `index.ts`. It is
read before the router can be constructed: the `worldModelPorts` literal at `:5723` passes
`effectiveWisdomItems` and `badgeCanSeeWisdom`, and the health and resource surfaces call the rest
at their own positions. Moving it would require a state-injection seam (`state` is created once in
`index.ts` at `:180`) and is a separate later stage; moving only the router keeps this increment
bounded and one commit.

**Baseline at the stated HEAD.** `npm run check:fast` is green (50 passed, 0 failed) and
`npm --prefix holonovel run test:all` is green (60 passed, 0 failed), so the precondition the
prior reviews could not confirm now holds. `git status --porcelain` shows two untracked plan
directories and no modified tracked path: this increment's own directory, and
`docs/plans/2026-11-28-ruleset-fixture-emitter-tin-lanterns-v2/`, another session's in-flight work
that this increment must neither stage nor discard. The gate that the review found would break —
`check-context-audit` — walks a hardcoded file list (`holonovel/scripts/check-context-audit.ts:31-36`)
and compares 13 `manage_synthesis` rows (`holonovel/src/core/context-audit.ts:189-201`, each
`sites: 1`) with the observed `requireNovel()` call sites. A verbatim move takes those sites out of
`src/index.ts`, so the list must gain `src/tools/synthesis.ts` in the same increment.

**Trigger status.** The ROADMAP trigger is "the next increment that moves more than 50 anchors, or
a week with more than 100 reads of one file" (`ROADMAP.md:65-66`). **Not met:** this stage moves one
anchor (`holosuite-conformance.ts:37#prompt`, from `15135` to its post-move line) and shifts the
other 18 anchor calls by the import hunk's delta; no committed artifact measures file reads.
Execution is the dispatcher's selection of the open ROADMAP item, recorded rather than dressed up
as a trigger.

## What changes

After this stage the `manage_synthesis` router is its own module, `src/tools/synthesis.ts`. The
entry point keeps one registration call at the router's original position, so `tools/list` order
and every tool definition are unchanged. The entry point loses 388 lines and gains a single import,
a ports literal, and one call; no handler, schema, message, default, audit entry, or state mutation
changes. The context audit still observes the same 177 keys and 186 `requireNovel()` call sites
because the new module joins its source list.

The read-time resolver remains in `index.ts` for this stage. A later "synthesis view" extraction
can move it once a shared state-injection seam exists; this plan deliberately does not invent one
inside a router move.

Red test for a derived chain or validity window: **not applicable.** This stage adds no derived
chain and no validity window; it moves an existing registration, its immutable schema, and its
`isStaleItem`/`synthesisStaleCutoff` reads verbatim. Supersession behavior is unchanged, so there
is no new chain whose key the test could get wrong; the staleness window stays exercised through
the existing synthesis cases in `test:all`.

## Files expected

- `holonovel/src/tools/synthesis.ts` *(new)*
- `holonovel/src/index.ts`
- `holonovel/scripts/check-context-audit.ts` (add `src/tools/synthesis.ts` to `FILES`; update the
  header's "four tool-surface files" to five)
- `holonovel/scripts/lib/holosuite-adversarial.ts`
- `holonovel/scripts/lib/holosuite-conformance.ts`
- `holonovel/scripts/lib/holosuite-invariants.ts`
- `holonovel/scripts/lib/holosuite-novel.ts`
- `holonovel/AGENTS.md`
- `holonovel/DECISIONS.md`
- `ROADMAP.md`
- `CHANGELOG.md`
- `holonovel/tool-definitions.json` (listed so a recovery regeneration is not refused; expected
  byte-identical because the definition does not change and the artifact sorts by tool name)
- `docs/plans/2026-11-28-index-split-4/plan.md` (this plan; written by the planner)
- `docs/plans/2026-11-28-index-split-4/tasks.md` (written by the planner)
- `docs/plans/2026-11-28-index-split-4/evidence.json` (written by the planner; committed unchanged)
- `docs/plans/2026-11-28-index-split-4/aar.md` (written by the close step)

Not in this list, and not to be staged: the unrelated untracked increment
`docs/plans/2026-11-28-ruleset-fixture-emitter-tin-lanterns-v2/` is a different session's work, and
its missing `aar.md` also makes the strict close refuse unless it is moved outside the repository
for the duration of the close. Naming this increment's own four plan artifacts above keeps the
commit reviewable and makes the loop-artifact contract explicit.

## Steps

### P0 — Confirm the baseline before touching anything

**Verification:** `test "$(git status --porcelain | grep -c '^ M')" = 0 && npm run check:fast` →
only the two untracked plan directories (no modified tracked path) and `50 passed, 0 failed`,
`check:fast: PASS`. A red baseline is a precondition failure — stop and propose `Blocked`; do not
fold a foreign fix into this increment.

### P1 — Re-measure the seam and capture the pre-move order

Re-run the measured seam. The slice's index-local names are exactly the output of:

```sh
sed -n '14539,14926p' holonovel/src/index.ts \
  | grep -oE '\b[A-Za-z_$][A-Za-z0-9_$]*\b' | sort -u > /tmp/opencode/slice-ids.txt
grep -oE '^(export )?(async )?(function|const|let|interface|type|class) [A-Za-z_$][A-Za-z0-9_$]*' \
  holonovel/src/index.ts | awk '{print $NF}' | sort -u > /tmp/opencode/decls.txt
comm -12 /tmp/opencode/slice-ids.txt /tmp/opencode/decls.txt
```

The output must be these 20 names and no twenty-first: `adventureStructureBySlug`, `audit`,
`capGuard`, `err`, `generatedAdventureStructure`, `isModuleEnabled`, `isWisdomItemActive`,
`moduleItemKeys`, `nextRulingId`, `ok`, `PLAYER_SYNTH_MODULES`, `provenanceTag`, `raw`,
`rulingCap`, `rulingConfidence`, `server`, `state`, `synthesisCitationItems`,
`synthesisModuleCounts`, `wantsDetail`. If a different name appears, stop and re-plan: it is a
port the plan does not name. Of the 20, `server` is the registration receiver (rebound to
`register`) and `PLAYER_SYNTH_MODULES` moves with the block; the other 18 are the 12 ports and the
six `ToolContext` members below. Every one of the 12 ports is a `function` declaration
(`index.ts:3486`, `:10296`, `:10319`, `:13638`, `:13645`, `:13681`, `:13701`, `:13728`, `:13740`,
`:13751`, `:13880`, `:13943`), so passing them by value cannot freeze mutable state.

Capture the pre-move `tools/list` order with a throwaway client (not a repo file):

```sh
cd holonovel && npx tsx -e '
import { bootServer } from "./scripts/lib/mcp-client.ts";
(async () => {
  const c = await bootServer({ serverDir: process.cwd() });
  const names = (await c.listTools()).map((t) => t.name);
  console.log(names.join("\n"));
  await c.close();
})();
' > /tmp/opencode/tools-before.txt
```

**Verification:** `test "$(wc -l < /tmp/opencode/tools-before.txt)" = 37 &&
grep -q '^manage_synthesis$' /tmp/opencode/tools-before.txt && echo order-captured` →
`order-captured` (37 names, one `manage_synthesis`).

### P2 — Create the module and rewire the entry point

Create `holonovel/src/tools/synthesis.ts` with the header comment, the `SynthesisPorts`
interface, and `registerSynthesisTools(register: RegisterTool, ctx: ToolContext, p: SynthesisPorts): void`.
Move the block's bodies verbatim from `index.ts:14539-14926` into the factory body; the only edits
inside the text are `server.registerTool("manage_synthesis"` → `register("manage_synthesis"` and
keeping `PLAYER_SYNTH_MODULES` in the module. The factory head is:

```ts
export function registerSynthesisTools(register: RegisterTool, ctx: ToolContext, p: SynthesisPorts): void {
  const { state, audit, ok, err, raw, wantsDetail } = ctx;
  const {
    capGuard, generatedAdventureStructure, adventureStructureBySlug,
    isModuleEnabled, isWisdomItemActive, moduleItemKeys, synthesisCitationItems,
    rulingConfidence, nextRulingId, rulingCap, provenanceTag, synthesisModuleCounts,
  } = p;
  // … verbatim block, with `server.registerTool(` rebound to `register(`
}
```

Import directly in the module, following `world-model.ts`: `z` from `zod`; `getBadge`,
`requireGM`, `requireNovel`, `requirePlayer`, `novelSnapshot` from `../core/server.js`;
`groupCaps` from `../core/limits.js`; `SYNTHESIS_MODULES`, `isSynthesisModule`,
`synthesizeFromNovel`, `persistedSynthesis`, `revertedSynthesisStore`, `synthesisCapStatus` from
`../core/synthesis.js`; `withWisdomKeys`, `DEFAULT_WISDOM`, `verifyCitation` from
`../core/wisdom.js`; `synthesisStaleCutoff`, `isStaleItem`, `type NovelState` from
`../core/state.js`; `type AdventureStructure` from `../core/adventure.js`; `type RegisterTool`,
`type ToolContext` from `./context.js`.

The 12 ports, with the exact signatures the entry point already has:

| Port | Signature | Used by |
|---|---|---|
| `capGuard` | `(group: string, current: number) => any` | `player_add` |
| `generatedAdventureStructure` | `(novel: NovelState) => AdventureStructure` | `list` |
| `adventureStructureBySlug` | `(slug: string) => AdventureStructure \| null` | `list` |
| `isModuleEnabled` | `(module: string) => boolean` | `list` |
| `isWisdomItemActive` | `(module: string, item: any) => boolean` | `list` |
| `moduleItemKeys` | `(module: string) => string[]` | `activate` |
| `synthesisCitationItems` | `() => Array<{ module: string; key: string \| number; claim: string; item: any }>` | `verify`, `record_ruling` |
| `rulingConfidence` | `(values: Array<string \| undefined>) => "HIGH" \| "MEDIUM" \| "LOW"` | `record_ruling` |
| `nextRulingId` | `(entries: Array<{ id: string }>) => string` | `record_ruling` |
| `rulingCap` | `() => number` | `record_ruling` |
| `provenanceTag` | `(item: any) => string` | `list` |
| `synthesisModuleCounts` | `() => Record<string, { total: number; activated: number }>` | `run` |

In `index.ts`, add one import after the existing `./tools/*.js` imports (the
`registerWorldModelTools` import is at `:93`):

```ts
import { registerSynthesisTools, type SynthesisPorts } from "./tools/synthesis.js";
```

Replace `:14539-14926` with the ports literal and the call at the same position:

```ts
const synthesisPorts: SynthesisPorts = {
  capGuard, generatedAdventureStructure, adventureStructureBySlug,
  isModuleEnabled, isWisdomItemActive, moduleItemKeys, synthesisCitationItems,
  rulingConfidence, nextRulingId, rulingCap, provenanceTag, synthesisModuleCounts,
};
registerSynthesisTools(server.registerTool, toolCtx, synthesisPorts);
```

Do not move `toolCtx`, the resolver, or any other block. Do not change the registration name,
schema, or handler.

**Verification:** `npm --prefix holonovel run typecheck` → `0 errors`.

### P3 — Teach the context audit the new module

Add `"src/tools/synthesis.ts"` to the `FILES` array in
`holonovel/scripts/check-context-audit.ts` (after `"src/index.ts"`) and change the header's "the
four tool-surface files" to "the five tool-surface files". The moved `requireNovel()` calls keep
their tool and `case` attribution, so the observed multiset must not change: 177 keys and 186 call
sites, matching the 13 `manage_synthesis` rows already in `src/core/context-audit.ts`. Do not
regenerate `docs/authoring-surfaces/context-audit.md`; a different row count is a move error, not a
table update.

**Verification:** `npm run check-context-audit` → `context audit: 177 observed keys, 186 call
sites, 192 rows` and `context audit: PASS`.

### P4 — Prove the surface and the order

Capture the post-move order with the P1 client into `/tmp/opencode/tools-after.txt`.

**Verification:** `diff /tmp/opencode/tools-before.txt /tmp/opencode/tools-after.txt &&
npm run check-tool-surface && npm run surface-budget && npm run surface-replay` → empty diff and
exit 0, with the baseline counts unchanged (37 tools; the DECISIONS-recorded full footprint of
30,265 tokens, `holonovel/DECISIONS.md:9`).

### P5 — Run the server harness

**Verification:** `npm --prefix holonovel run test:all` → 60/60, `0 failed` (the suite has 60
commands; `holonovel/scripts/run-test-suite.ts:24-83`).

### P6 — Repair the evidence anchors by measured declarations

Only two deltas exist: the added import line above the below-cut anchor (`α`, measured from the
import hunk; one line as written), and the net change of replacing `14539-14926` with the
replacement block (`β`, measured from `git diff -U0`). All 19 `index.ts` anchors except
`holosuite-conformance.ts:37` (`15135#prompt`) sit above the cut at `14539`; of those, the anchor
at line 12 sits above the import insertion and its recorded line still carries its symbol, so the
offset pass leaves it alone, while the rest shift by `α`. The `15135` anchor is below the cut and
needs the total `α + β`. Run in this order:

1. `npx tsx scripts/refresh-predicates.ts --write --offset <α + β> --path holonovel/src/index.ts --from-line 14927`
   — rewrites `15135#prompt`; before running the second pass, confirm the new line is
   `server.prompt("intro", …)` (the symbol `prompt` is common, so a miss must stop the run).
2. `npx tsx scripts/refresh-predicates.ts --write --offset <α> --path holonovel/src/index.ts`
   — rewrites the other anchors; the repaired `15135` anchor short-circuits because its recorded
   line already carries `prompt` (`scripts/refresh-predicates.ts:262`).

Measure both deltas from `git diff -U0 -- holonovel/src/index.ts`, never predict them. If
`git diff` shows any hunk other than the import and the `14539-14926` replacement, stop: the edit
is larger than this plan.

**Verification:** `npm run check-anchors` → `predicates current`.

### P7 — Update the docs and write the AAR

Update `holonovel/AGENTS.md`: add `src/tools/synthesis.ts` to the layer map (beside
`src/tools/world-model.ts`), replace the stale `index.ts` line count at `:87` with the measured
post-move count and name stage 4, and add the synthesis router to the sentence that lists which
modules register from where. Add a `## Synthesis router module seam, 2026-11-28` section to
`holonovel/DECISIONS.md` beside the `## World-model tool module seam, 2026-11-18` entry (the
factory, the 12-member ports object, the resolver staying for this stage, the order proof, and the
verification). Rewrite the second ROADMAP bullet under `## Split index.ts` to record stage 4 and
leave dispatch and the ruleset surface as the next targets, and correct the third bullet's suite
count from `56/56` to the measured `60/60`; keep the section at 1–3 bullets. Write
`docs/plans/2026-11-28-index-split-4/aar.md`, ending `LOOP PAUSED`, with the `## Changelog entry`
block that the close renders into `CHANGELOG.md`. Run `npm run spec-propagate` (no spec file
changed, so it only refreshes the ignored `holonovel/holonovel.md`).

**Verification:** `npm run check-roadmap && npm run check-registers` → both exit 0 (`ROADMAP.md
satisfies the admission rule`; `PASS: review and proofread registers are structurally clean`).

### P8 — Close the increment

The strict close validates every increment under `docs/plans/` and stages with `git add -A`, so
move the unrelated in-flight directory outside the repository for the duration of the close, run
the close for this increment only (two increments share today's date, so `--increment` is
required), then restore it:

```sh
test ! -e /tmp/opencode/2026-11-28-ruleset-fixture-emitter-tin-lanterns-v2 && \
  mv docs/plans/2026-11-28-ruleset-fixture-emitter-tin-lanterns-v2 /tmp/opencode/
npm run session:close -- --increment 2026-11-28-index-split-4 --single
mv /tmp/opencode/2026-11-28-ruleset-fixture-emitter-tin-lanterns-v2 docs/plans/
```

If the close fails, restore the directory before doing anything else; it is another session's only
copy. `session:close` runs `fix-anchors`, then `check:fast`, then writes the CHANGELOG entry from
the AAR block and commits. Record in the AAR that the unrelated directory was moved aside and
restored.

**Verification:** `test "$(git status --porcelain)" = "?? docs/plans/2026-11-28-ruleset-fixture-emitter-tin-lanterns-v2/" &&
git show --name-only --pretty=format: HEAD | sort` → the only remaining status line is that
untracked directory, and the commit names exactly the changed subset of `## Files expected`
(this increment's `plan.md`, `tasks.md`, `evidence.json`, and `aar.md` included;
`holonovel/tool-definitions.json` does not appear because its bytes are unchanged).

## Done-bar

**Done bar:** `synthesis.ts` holds the `manage_synthesis` router with its bodies unchanged apart
from the `server.registerTool(` → `register(` rebind, behind `registerSynthesisTools(register, ctx,
ports)`; `index.ts` builds the 12-member ports literal and registers the router at its original
position; `holonovel/scripts/check-context-audit.ts` lists the new module and still reports 177
keys / 186 call sites; the `tools/list` order and every tool definition are identical before and
after; the surface trio and `test:all` (60/60) are green; `check-anchors` reports `predicates
current` after two measured declarations; `holonovel/AGENTS.md` carries the module and the measured
line count; `DECISIONS.md`, `ROADMAP.md`, and `CHANGELOG.md` record the stage; `check:fast` is green;
`aar.md` ends `LOOP PAUSED`; one commit contains only the planned paths, including this increment's
`plan.md`, `tasks.md`, `evidence.json`, and `aar.md`, and leaves the unrelated untracked increment
in place and untracked.

## Risks and case-against

| Risk | Mitigation |
|---|---|
| The baseline is red for a foreign reason | P0 runs the un-piped gate first; a red baseline stops the card as `Blocked` instead of absorbing another session's fix |
| `test:all` fails on an action the move did not touch | The baseline is 60/60 (Context); a failure outside the moved surface is a precondition failure — stop and report it, do not fold a fix into this increment |
| A port is missed | P1's 20-name comm scan is exhaustive for index top-level declarations; the table names every one and `typecheck` fails on any unbound name |
| A handler body drifts during the move | The bodies are moved verbatim; P5's harness exercises every action, and the unchanged `holonovel/tool-definitions.json` in the close proves the definition bytes did not move |
| `check-context-audit` fails on stale `manage_synthesis` rows | P3 adds the module to the gate's `FILES` before the gate runs; the observed count must stay 177/186 |
| Registration order shifts | The call stays at the block's first line; P4's before/after capture is the proof, because no gate asserts sequence |
| The `15135#prompt` anchor lands on the wrong line | The two-hunk sum is measured from the diff, the new line is inspected before the global pass, and `check-anchors` is the gate |
| The unrelated untracked increment is swept into the commit or breaks the strict close | P8 moves it outside the repository for the close, restores it after, and verifies the status line |
| `session:close` refuses because two increments share the date | P8 passes `--increment 2026-11-28-index-split-4` |
| The close step cannot commit the plan artifacts | They are in `## Files expected`; `git add -A` runs while only this increment's directory is untracked inside the repo |
| The stage is too small to justify a card | It removes 388 lines from a 16,730-line entry point, is independently green, and proves the ports idiom on a router before the two adapter-heavy stages; the remaining targets are recorded, not silently dropped |
| A later stage needs the resolver moved | This plan records the exact reason it stayed (the `worldModelPorts` read at `:5723` predates the factory) and the seam a later stage needs |

**Case against.** This stage leaves the read-time resolver, the largest synthesis surface, in
`index.ts`, so the module is a router rather than the whole synthesis subsystem; the entry point
still gains only 388 lines of relief. Doing both in one commit would require passing or
re-exporting `state` into a resolver module, which changes roughly twenty read call sites and
turns a mechanical move into a state-seam refactor. The alternative slices named by the roadmap
are larger but riskier: dispatch replaces private SDK request handlers and the ruleset surface
owns dynamic tool/resource registration and rollback. This is the smallest slice that is one
green commit and leaves the next stage with a proven pattern.

**Rollback:** before the commit, `git checkout -- holonovel/src/index.ts
holonovel/scripts/check-context-audit.ts holonovel/scripts/lib/holosuite-adversarial.ts
holonovel/scripts/lib/holosuite-conformance.ts holonovel/scripts/lib/holosuite-invariants.ts
holonovel/scripts/lib/holosuite-novel.ts holonovel/AGENTS.md holonovel/DECISIONS.md ROADMAP.md
CHANGELOG.md holonovel/tool-definitions.json` and
`rm -f holonovel/src/tools/synthesis.ts docs/plans/2026-11-28-index-split-4/aar.md` returns the
tree to `040ed19`. After the commit, `git revert --no-edit <sha>` reverses it. No generated
artifact records source positions except the anchor literals, which the checkout restores. The
plan artifacts themselves (`plan.md`, `tasks.md`, `evidence.json`) are the record of the attempt
and stay.

## Decisions

- **D1 — Extract the synthesis router, not dispatch or the ruleset surface.** It is the only
  remaining target that is one contiguous registration with no private-SDK handler installation
  and no package-registration rollback. Proposed answer: yes. Reversible: the module is additive;
  reverting the commit restores the block.
- **D2 — A factory with a 12-member ports object, not module-scope state.**
  `registerSynthesisTools(register, ctx, ports)` keeps every bare `state`/`audit`/`ok`/`err`/`raw`
  call bare through the head destructure, the `world-model.ts` idiom; all 12 ports are function
  declarations, so none is a mutable value that a literal would freeze. Proposed answer: yes.
  Reversible: the ports literal is one block in `index.ts`; the module does not import the entry
  point.
- **D3 — The read-time resolver stays in `index.ts` this stage.** It is read by the
  `worldModelPorts` literal at `:5723` and by resource/health surfaces at their own positions;
  moving it needs a state-injection seam, not a router move. Proposed answer: yes; schedule a
  later `synthesis-view` stage. Reversible: the resolver is untouched.
- **D4 — The context-audit source list grows with the module.** The gate parses a hardcoded list;
  adding the module there is the minimum change that keeps its 13 `manage_synthesis` rows true.
  Proposed answer: yes. Reversible: one array entry and one comment.
- **D5 — Registration position is preserved.** The call sits where `:14539` began, so
  `manage_synthesis` keeps its place in `tools/list`. No gate asserts order (verified in stage 3;
  `check-tool-surface` compares taxonomy, action sets, and counts), so P4 captures the order.
  Proposed answer: yes. Reversible: moving one call line restores any order.
- **D6 — One commit, planned paths only, including this increment's plan artifacts.** The move,
  the import, the call site, the audit list, the anchors, the docs, and the plan record are one
  mechanical change; splitting them leaves a tree where `check-anchors`,
  `check-context-audit`, or `typecheck` is red. The unrelated untracked increment is excluded by
  moving it outside the repository for the close. Proposed answer: yes. Reversible: one revert.
- **D7 — Anchors by two measured declarations, largest first.** The two-hunk sum for the single
  below-cut anchor, then the measured `α` for the rest; the offset pass leaves the anchor above the
  import insertion alone because its recorded line still carries its symbol. Proposed answer: yes.
  Reversible: `git checkout` the four anchor files.
- **D8 — The roadmap item stays open and its bullets are rewritten, not appended.** ROADMAP admits
  1–3 bullets per section and the section already has three; stage 4 replaces the stage-history
  bullet and corrects the suite count. Proposed answer: yes. Reversible: one docs edit.
- **D9 — Revision 3 is written in the same increment directory.** Revisions 1 and 2 were stamped
  and reviewed but never implemented; the operator directed a replan. Keeping one directory
  prevents an orphan untracked increment that the strict close would have to sweep or exclude.
  Proposed answer: yes. Reversible: the directory is untracked until the close.
