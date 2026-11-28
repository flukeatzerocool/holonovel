# Ruleset-declared creation workflows, the remaining fixture packages, and X.3/X.4

**Status:** plan, revision 3 (replaces `2026-11-28-ruleset-creation-workflow-v2`, refused for a
REQ-length contract that the step's own command could not satisfy)
**Date:** 2026-11-28
**Card:** AIP task 41, "Ruleset-defined creation workflow and the remaining fixture packages (P2)"
**Base:** `7abc12acc53845c2b18b9a7c0d0e799d6f179c78` (the card's `base_sha`)
**Gate:** `npm run check:fast` (measured green at this base: `50 passed, 0 failed` and
`check:fast: PASS`; golden replay B 20/5/1, N 21/6/1, X dispositioned)
**Roadmap:** retires `## Ruleset-defined creation workflow and the remaining fixture packages (P2)`
**Register:** resolves F-BNX-1 and F-BNX-2

## Context

The card's closing condition is a change to the ruleset tool-kind taxonomy (REQ-379) or
to a fixture transcript. Both are still open. Today:

- A ruleset-derived tool's `kind` is one of `lookup | search | roll | table | info`
  (`holonovel/src/rulesets.ts:86`). The interactive creation workflow is host-side and
  hardcoded to the `character_creation` decision id and the fixed step list
  (`holonovel/src/index.ts:4613-4640`, `:5286-5292`;
  `holonovel/src/core/character-creation.ts:418-459`). A package therefore cannot declare
  `create_delver`, `create_hero`, or `create_courtier`; the B.3/N.3 creation chains and
  roster imports stay `[ruleset-package]` skips, and Appendix X has no X.3 at all
  (`holonovel/scripts/test-golden-replay.ts`).
- Only two fixture packages exist — `fixture` and `tin-lanterns`
  (`holonovel/testdata/rulesets/`, `scripts/ruleset-builds/`), and
  `check-fixture-emitter` reports `PASS: 2 emitted package(s) current`. `captain-proton`
  (Appendix N) and `court-intrigue` (Appendix X) have no committed emitter or durable
  parts, so F-BNX-1 is `Scheduled-roadmap`.
- `F-BNX-2` records that Appendix X ends at X.2 (`grep -n "### X.3"
  spec/appendices-fixtures.md` is empty), and `REQ-277` cites `X.3` prospectively.
- `check-fixture-emitter` requires a bijection between `scripts/ruleset-builds/<slug>/`
  and `holonovel/testdata/rulesets/<slug>/` (`scripts/check-fixture-emitter.ts`).
- The golden replay reports B 20/5/1, N 21/6/1, and disposition-lines X
  (`holonovel/scripts/test-golden-replay.ts`).
- `B.3` and `N.3` already publish the exact creation completion lines the declared
  surface must produce — `[OK] Delver created: Moss (roster://delver_01). Grit +2,
  Nerve +1, Wits +0. Harm 0/6. Knack: Quiet Step.` and `[OK] Hero created: Buster
  Kincaid (roster://hero_01). Might +4, Genius +1, Nerve +3, Dash +2. Peril 0/8. Boon:
  Ace Pilot.` — so the render is a recorded witness, not a new invention.

The card is the follow-through on the v3 fixture emitter. Its two halves are one
increment because the creation surface is unproven without a fixture that replays a
declared chain, and the two packages are unusable without that surface.

**What revision 3 corrects.** Revision 2 was refused for one finding: its `REQ-042g`
draft measured 807 bytes (808 with the blank line before the next header) against the
800-character cap in `scripts/validate.ts:203-205`, while the plan claimed 775, so the
step's own command could not pass. Revision 3 replaces the draft with a compressed body
that measures **767** bytes at the insertion step 14 specifies — measured with
`extractReqBodies` from `scripts/lib/parse-spec.ts`, the same function `validate.ts`
calls — and rewrites step 14's verify as an executable `npx tsx -e` command (revision
2's `node -e` form called `require` inside an ES-module import chain and could not run).
Revision 3 also makes step 5 clear `pending_workflow` explicitly (REQ-190) and makes
T801 assert it, and updates the base to the card's `base_sha`. Revision 2's lazy
fixture-block fix (the finding that refused revision 1) is unchanged in steps 13-16.

## What changes

- A ruleset package can declare one interactive creation workflow per creation tool under
  a new model key `creation`. The host registers each declaration as a
  `<slug>_create_*` tool of a new `create` kind, raises the declared step ids as
  `[NEED_INPUT]` decisions, drains them through `respond_decision`, and creates a
  roster entry whose id carries the package's prefix (`delver_01`, `hero_01`,
  `courtier_01`) and whose stats are the merged option grants plus the declared static
  stats. Creation requires an active Novel and refuses without one (REQ-042g; REQ-558's
  Novel-independent tool list enumerates search/lookup/roll/table/info, so creation is a
  Novel-dependent feature, not an exception to that clause).
- B.3, N.3, and a newly authored X.3 replay their creation chains and roster imports.
  B.3 keeps only `roll_move` dispositioned; N.3 replays its creation chain, import, and
  both `ruleset` records; X.3 replays its creation chain, gambit roll, table roll,
  search, and infrastructure records, with one `[ruleset-vocabulary]` condition.
- Two new committed fixture packages — `captain-proton` (Appendix N) and
  `court-intrigue` (Appendix X) — ship deterministic emitters and durable parts.
  `check-fixture-emitter` reports four packages current.
- The spec gains `REQ-042g` and test `T801`; the B/N/X fixtures bump to v4/v3/v2 with
  changelog lines naming `REQ-042g` and `REQ-277`.
- The ROADMAP section retires, F-BNX-1 and F-BNX-2 move to `Resolved`, and DECISIONS
  records the four covered packages and the new replay counts.

No fingerprint-bearing section (`§5.16`, `§5.17`, `§6.3`, `§6.4.2`) is edited, so
`PACKAGE_FORMAT`, `DATA_FORMAT`, and the committed `fixture`/`tin-lanterns` manifests
keep their identity; the two new packages adopt the current value.

## Files expected

Plan artifacts:

- `docs/plans/2026-11-28-ruleset-creation-workflow-v3/plan.md`
- `docs/plans/2026-11-28-ruleset-creation-workflow-v3/tasks.md`
- `docs/plans/2026-11-28-ruleset-creation-workflow-v3/evidence.json`
- `docs/plans/2026-11-28-ruleset-creation-workflow-v3/aar.md`

Runtime and gates:

- `holonovel/src/rulesets.ts`
- `holonovel/src/index.ts`
- `holonovel/src/core/state.ts`
- `holonovel/scripts/test-workflow.ts`
- `holonovel/scripts/test-golden-replay.ts`
- `holonovel/scripts/test-ruleset-nonovel.ts`
- `holonovel/scripts/test-ruleset-gates.ts`
- `scripts/check-ruleset-model.ts`
- `scripts/lib/ruleset-build-kit.mjs`
- `scripts/check-reference-server-cleanliness.ts`
- `scripts/version-bump.ts`
- `.gitignore`
- `holonovel/AGENTS.md`

Fixture packages and emitters (the tin-lanterns files are rewritten by its emitter; only
`model.json` and `tools.json` change):

- `scripts/ruleset-builds/captain-proton/build-package.mjs`
- `scripts/ruleset-builds/court-intrigue/build-package.mjs`
- `holonovel/testdata/rulesets/tin-lanterns/manifest.json`
- `holonovel/testdata/rulesets/tin-lanterns/index.json`
- `holonovel/testdata/rulesets/tin-lanterns/model.json`
- `holonovel/testdata/rulesets/tin-lanterns/tools.json`
- `holonovel/testdata/rulesets/tin-lanterns/resources.json`
- `holonovel/testdata/rulesets/tin-lanterns/prompts.json`
- `holonovel/testdata/rulesets/captain-proton/manifest.json`
- `holonovel/testdata/rulesets/captain-proton/index.json`
- `holonovel/testdata/rulesets/captain-proton/model.json`
- `holonovel/testdata/rulesets/captain-proton/tools.json`
- `holonovel/testdata/rulesets/captain-proton/resources.json`
- `holonovel/testdata/rulesets/captain-proton/prompts.json`
- `holonovel/testdata/rulesets/court-intrigue/manifest.json`
- `holonovel/testdata/rulesets/court-intrigue/index.json`
- `holonovel/testdata/rulesets/court-intrigue/model.json`
- `holonovel/testdata/rulesets/court-intrigue/tools.json`
- `holonovel/testdata/rulesets/court-intrigue/resources.json`
- `holonovel/testdata/rulesets/court-intrigue/prompts.json`

Spec and tracking:

- `spec/02-requirements.md`
- `spec/appendices-reference.md`
- `spec/appendices-fixtures.md`
- `holonovel/DECISIONS.md`
- `ROADMAP.md`
- `spec/audit/review-register.md`
- `CHANGELOG.md`
- `README.md`
- `spec/audit/req-coverage.md`
- `spec/audit/evidence-linkage-baseline.json` (only if the linkage check reports a new
  unbaselined row for `REQ-042g`; otherwise untouched)

Generated surfaces (a step regenerates each):

- `holonovel.md` — written by `npm run assemble`.
- `spec/build-phase-map.md` — written by `npm run assemble` (spec-content hash).
- `holonovel/holonovel.md` — written by `npm run spec-propagate` (ignored package copy).
- `holonovel/src/generated/g7-attestation.ts` — written by the g7 generator.
- `holonovel/DECISIONS.md` §5.12 table — written by the same g7 generator (the file is
  already named above).

No other path is in scope. If a regeneration command reports a different generated file,
stop and report it rather than editing outside this list.

## Steps

Each step names one verification command and its expected result. Run in order.

**1. Record the baseline.** The base is green; record it before editing.
*Verify:* `npm run check:fast 2>&1 | tail -3` → `50 passed, 0 failed` and
`check:fast: PASS` (measured at `7abc12ac`; the trailing line is the contract, the count
is the base measurement).

**2. Red test — one host must serve two different declaration shapes.** Add a `T801`
case to `holonovel/scripts/test-workflow.ts`. It creates its own temp data directory
(`mkdtempSync`) with a self-contained package under `rulesets/t801/` (write the six
files with a local `installDeclaredPackage` helper built on `computeContentHash` from
`../src/rulesets.js` and `PACKAGE_FORMAT` from `../src/generated/contract-fingerprints.js`;
the helper name must differ from `test-ruleset-nonovel.ts`'s `installFixture` so
`check-script-quality` C2 sees no duplicate). The package declares two creation tools
with different decision ids: `create_hero` with steps `stat-array` then `boon`, and
`create_courtier` with steps `stat-array` then `faction` (different second id and
different options). Boot the server with `TTRPG_DATA_DIR` set to that directory and
`TTRPG_STARTER_NOVEL: "off"` (the harness `boot(env)` already merges env over the shared
`DATA_DIR`), create a Novel, call the registered `t801_create_hero {name:"Buster"}`,
assert the first `[NEED_INPUT]` names `stat-array`, answer both steps, assert the
completion text contains `roster://hero_01`, the granted `Might +4` and `Nerve +3`, the
static `Peril 0/8`, and `Boon: Ace Pilot`; assert `respond_decision` immediately after
completion returns `[ERROR] [STATE_CONFLICT]` (REQ-190: the drain cleared the pending
workflow); start the second workflow in a second Novel and assert `Decision: faction`;
then start a third workflow, respond `cancel`, and assert `manage_character
{action:"roster_list"}` is byte-identical to its pre-cancel output; finally end the
active Novel (`manage_novel {action:"end"}` then `respond_decision {decision:"end_novel",
option:"yes"}`) and assert `t801_create_hero` returns `[ERROR] [STATE_CONFLICT]`. This is
the red test for the creation chain with different objects: a chain keyed on the object
would make the second declaration unreachable.
*Verify:* `npx tsx holonovel/scripts/test-workflow.ts 2>&1 | tail -8` → FAIL, with T801
reporting `[ERROR] [UNIMPLEMENTED]` for the `create` kind. Record the failure; do not
change the test to match the old surface.

**3. Add the `create` kind and its declaration contract.** In
`holonovel/src/rulesets.ts`: add `"create"` to `RulesetToolSchema["kind"]`; add
`RulesetCreationStep` (`id`, `question`, `options[]` with `value`, `label`, optional
`grant`) and `RulesetCreationDeclaration` (`entity`, optional `id_prefix`, `steps[]`,
optional `stats`) interfaces, and document that the host reads them from
`model.creation[tool.name]` (the `model` record type is unchanged). `rulesetAnnotations`
returns `readOnlyHint: false, destructiveHint: false, idempotentHint: false,
openWorldHint: false` for `create`; `lookup/search/info` stay idempotent and
`roll/table` non-idempotent. Widen the `pending_workflow` creation payload in
`holonovel/src/core/state.ts` (currently `creation?: CreationWorkflowState`) to admit the
declared variant, so step 4's `raiseWorkflow` call is typed rather than `any`. Rewrite the
doc comment on `rulesetAnnotations` and the
stale comment in `holonovel/src/index.ts` that says `none mutates Novel state` so both
name the mutating kind. Cite `REQ-042g` and `REQ-450`.
*Verify:* `npm run typecheck` → exit 0.

**4. Raise the declared workflow from the tool handler.** In `holonovel/src/index.ts`,
add `case "create"` to `gatedRulesetTool`: require `state.activeNovel`
(`[ERROR] [STATE_CONFLICT]` naming the missing active Novel), refuse while a workflow is
pending (`[STATE_CONFLICT]`), read `pkg.model.creation?.[schema.name]`, and raise the
first step through `raiseWorkflow` with `decision: step.id`, a question body of
`Decision: <id>\nQuestion: <question>\nOptions: <values>, cancel`, `options` = the
declared values plus `cancel`, and `creation: { kind: "ruleset_creation", slug,
tool: schema.name, name: String(args.name ?? entity), stepIndex: 0, answers: [] }`. A
missing declaration or an empty step list returns `[ERROR] [UNIMPLEMENTED]` naming the
model key. Cite `REQ-042g`.
*Verify:* `npx tsx holonovel/scripts/test-workflow.ts 2>&1 | tail -8` → T801 now reaches
`[NEED_INPUT]` for `stat-array` and fails later at the drain, not at registration.

**5. Drain the declared workflow and create the roster entry.** In the
`respond_decision` handler, immediately before the `character_creation` branch (the
`kind === "character_creation" || kwMatch(dec, ["character creation"])` line), add a
branch for `(pw.creation as any)?.kind === "ruleset_creation"`: re-hydrate the package
by `pw.creation.slug`, find the current step by `stepIndex`, resolve the chosen option by
`value`, record its `label` and `grant` in `answers`, advance `stepIndex`, and re-raise
the next step with the same `snapshot`. On the last step, merge grants in step order,
overlay the declaration's static `stats`, allocate the roster id with the declaration's
`id_prefix` (default: the tool name after `create_`, else `character`) through a new
optional `idPrefix = "character"` argument on `StateManager.createRosterEntity`
(`holonovel/src/core/state.ts`) whose scan matches `^<prefix>_(\d+)$`, audit
`create_character`, set `novel.pending_workflow = null` (REQ-190), save the Novel, and
return `[OK] <entity> created: <name> (roster://<id>). <grants joined ", " with a
leading +N>. <static stats joined ", ">. <Step id title-cased>: <label>.` — one
`Step: Label` tail for each answered step whose chosen option carries **no** `grant`
(a granting step is already rendered as the merged stats). This render reproduces the
already-published B.3 and N.3 lines quoted in Context exactly (both show only the
`Knack:`/`Boon:` tail, never a stat-array tail). A missing package or declaration
returns `[ERROR] [STATE_CONFLICT]`.
*Verify:* `npx tsx holonovel/scripts/test-workflow.ts 2>&1 | tail -12` → `T801/REQ-042g`
PASS (both declarations, the post-drain refusal, cancel, and the no-Novel refusal).

**6. Gate the declaration in the package model check.** In `scripts/check-ruleset-model.ts`,
add clause (g): every `create` tool has a `model.creation[tool.name]` entry; each entry
has a non-empty `entity`, at least one step, unique non-empty step ids, and at least one
option per step with non-empty `value` and `label`; every `grant` is an object with
non-empty keys; and an optional `id_prefix` matches `^[a-z][a-z0-9-]*$`. Add the matching
good/bad cases to the `T652/REQ-559` self-tests in
`holonovel/scripts/test-ruleset-gates.ts`.
*Verify:* `npx tsx holonovel/scripts/test-ruleset-gates.ts` → PASS, including the new
create cases.

**7. Teach the no-Novel replay that creation is Novel-dependent.** In
`holonovel/scripts/test-ruleset-nonovel.ts`, in both replay loops (the synthetic T651
loop and the external `--package` T653 loop), when `tool.kind === "create"` assert the
call returns `[ERROR] [STATE_CONFLICT]` (not `[NOT_FOUND]`, not a silent pass) and count
it as answered; every other kind keeps the current no-error assertion. Update the file
header to name the Novel-dependent kind.
*Verify:* `npx tsx holonovel/scripts/test-ruleset-nonovel.ts` → PASS.

**8. Declare `create_delver` on the Tin Lanterns package.** Add
`creation.create_delver` to `holonovel/testdata/rulesets/tin-lanterns/model.json` (id
prefix `delver`, step `stat-array` with `grit-forward`/`nerve-forward`/`wits-forward`
grants, step `knack` with the six Knacks options, static `Harm: "0/6"`) and a
`create_delver` tool of kind `create` with `inputSchema.required: ["name"]` to
`tools.json` (no `user_goal`; the description carries "Use when"/"Do NOT use" and does
not claim read-only). In `scripts/lib/ruleset-build-kit.mjs`, make `surfaceFor` map
`kind: "create"` to group `author` with phases `["none","setup","scene","closed"]`
before the roll/lookup fallback. Re-emit the package.
*Verify:* `node scripts/ruleset-builds/tin-lanterns/build-package.mjs --out
holonovel/testdata/rulesets/tin-lanterns --no-backup && node
scripts/ruleset-builds/tin-lanterns/build-package.mjs --check` → `Wrote 6 files`, then
`PASS: tin-lanterns package is current (6 files)`, with no `package gates failed` block.

**9. Author the captain-proton package.** Create
`holonovel/testdata/rulesets/captain-proton/` from Appendix N.1: an index whose
`ion storms` search target resolves to `captain_proton_foes.md#static-prison-hazards`;
a model with the N.2 concepts, conditions, Peril, gadgets, Boons, Minions, Hazards, a
`generation_tables` entry `static-prison-foes` with `badge_scope: "game_master"`, and a
`creation.create_hero` block (id prefix `hero`, step `stat-array` with
`might-forward` granting `Might 4, Genius 1, Nerve 3, Dash 2`, step `boon` with the six
Boons, static `Peril: "0/8"`); and tools `create_hero` (kind `create`, group `author`,
`inputSchema.required: ["name"]`), `roll_heroic_feat` (kind `roll`,
`defaultDice: "1d20"`), `search_rules` (kind `search`), `boons_table` (kind `table`),
`gadget_table` (kind `table`), and `static_prison_foes_table` (kind `table`). Add
`scripts/ruleset-builds/captain-proton/build-package.mjs` with the tin-lanterns header,
`slug: "captain-proton"`, `baselineDir` = the committed package directory, and
`builtAt: "2026-11-28T00:00:00.000Z"`.
*Verify:* `node scripts/ruleset-builds/captain-proton/build-package.mjs --out
holonovel/testdata/rulesets/captain-proton --no-backup` → `Wrote 6 files` and no
`package gates failed` block (the three package gates pass, including the no-Novel
create refusal asserted by `test-ruleset-nonovel.ts --package`).

**10. Author the court-intrigue package.** Create
`holonovel/testdata/rulesets/court-intrigue/` from Appendix X.1: an index over
`court_intrigue.md`; a model with Charm/Insight/Presence, Standing, Disgraced, Indebted,
Gambits, factions, and a `tables` entry `court-boons` (rows 3 and 5 carry a name but no
mechanical text, per X.2 defect 2); a `creation.create_courtier` block (id prefix
`courtier`, step `stat-array` with `charm-forward`/`insight-forward`/`presence-forward`,
a `boon` step with the six Boons, static `Standing: "0"`); and tools `create_courtier`
(kind `create`, group `author`, `inputSchema.required: ["name"]`), `roll_gambit` (kind
`roll`, `defaultDice: "2d6"`), `search_rules` (kind `search`), and `court_boons_table`
(kind `table`). Add `scripts/ruleset-builds/court-intrigue/build-package.mjs` with the
same header shape, `baselineDir` = the committed package directory, and the same
`builtAt`.
*Verify:* `node scripts/ruleset-builds/court-intrigue/build-package.mjs --out
holonovel/testdata/rulesets/court-intrigue --no-backup` → `Wrote 6 files` and no
`package gates failed` block.

**11. Sanction the two build assets.** Add both prefixes to
`SANCTIONED_BUILD_PREFIXES` in `scripts/check-reference-server-cleanliness.ts`, both
negations in `.gitignore` (after the `scripts/ruleset-builds/*` line), and both slugs to
the re-emit list in `scripts/version-bump.ts` (after `tin-lanterns`).
*Verify:* `npm run check-reference-server-cleanliness && git check-ignore -q
scripts/ruleset-builds/captain-proton/build-package.mjs; echo "ignore=$?"` →
`PASS: reference server carries no unsanctioned ruleset content` and `ignore=1` (not
ignored).

**12. Red test — freshness is per package, not a constant.** Tamper the emitted
`captain-proton/manifest.json` content hash and then `court-intrigue/manifest.json`, and
confirm each `--check` reports staleness and exits 1; restore and confirm PASS. This
exercises the shared `--check` chain on two objects other than the `tin-lanterns`
baseline.
*Verify:* for each slug, `cp holonovel/testdata/rulesets/<slug>/manifest.json
/tmp/<slug>.bak`, replace `content_hash` with 64 zeros, run `node
scripts/ruleset-builds/<slug>/build-package.mjs --check; echo "check=$?"`, then restore
and re-run. Expected: first `check=1` with `committed package is stale: manifest.json`;
restored `PASS: <slug> package is current (6 files)`.

**13. Extend the replay harness without reading an unauthored block.** In
`holonovel/scripts/test-golden-replay.ts`: replace `Fixture.block: string` with
`heading: string`; in `main()`, resolve each selected fixture's block lazily with
`specText.includes(f.heading) ? fencedBlockAfter(specText, f.heading, LABEL) : null`
and pass the resolved block into `replayFixture`; a null block for an explicitly
selected fixture prints `FATAL: <key>: <heading> not authored` and increments `failed`
(so the run ends `golden replay: FAIL` with exit code 1 — a check failure, never the
module-load `fatal()` exit 2). Extend `Fixture.key` to `"b" | "n" | "x"` and `--fixture`
to `b|n|x`; add the per-package declared tool-name set read from each package's
`tools.json`; add the X fixture entry (`heading: "### X.3"`, novel `Court Intrigue
Replay`, character `Lady Vesper`, package `court-intrigue`); make `classify` replay
`create_*`/`roll_gambit`/`roll_heroic_feat` only when the package declares that tool, and
`respond` and `character {action:"import"}` when a package is installed — applying these
rules **before** the `[ruleset-package]` marker override, so a marker still forces the
skip until step 16; keep `roll_move` skipped because no package declares it; add
`mapCall` cases for `create_*` → `<slug>_<token>`, `respond` → `respond_decision`, and
`roll_gambit`/`roll_heroic_feat` → `<slug>_<token>` with a string seed; keep the dynamic
NPC map and drop the `delver_01|hero_01` rewrite (the declared prefixes produce those
ids). Remove the trailing "no X.3" branch; the per-fixture loop reports a null block
instead. **Do not add a package declaration for N yet** and **do not remove any B.3/N.3
marker** — those are step 16, so the measured baseline stays stable here.
*Verify:* `npm --prefix holonovel run test:golden-replay -- --fixture b` → B `20/5/1`
PASS; `--fixture n` → N `21/6/1` PASS; `--fixture x` → exit 1 with
`FATAL: x: ### X.3 not authored`.

**14. Add `REQ-042g` and its test row.** In `spec/02-requirements.md`, insert this block
immediately before the `**REQ-190 — Respond drain result.**` header, with exactly one
blank line between `_Check:_ T801.` and that header:

```markdown
**REQ-042g — Ruleset-declared creation workflows.**
A package MAY declare a creation workflow per creation tool under its model's
`creation` key: an entity name, ordered steps, and optional static starting stats.
Each step carries a stable id, a question, and options pairing a kebab-cased value,
a label, and an optional stat grant. The host SHALL register each as a `create` kind
tool, raise the first step as `[NEED_INPUT]` whose `Decision:` equals the step id, and
drain later steps through `respond_decision` (REQ-042a to REQ-042f), merging grants
into the roster entry the final response creates. Creation requires an active Novel.
*Acceptance criterion:* a declared chain yields a roster entry with merged grants and
static stats; cancel leaves none; no active Novel returns `[STATE_CONFLICT]`.
_Check:_ T801.
```

That block measures **767** bytes as the inserted body (header boundary to the next REQ
header, inclusive of the blank line the instruction places between `_Check:_ T801.` and
`**REQ-190`; 766 without that blank line), under the 800-character cap in
`scripts/validate.ts:203-205`. Both numbers were measured by inserting exactly this
block into a copy of `spec/02-requirements.md` before `**REQ-190` and running step 14's
verify command; re-run it after insertion and expect `body=767`.

Add `| REQ-042g | Ruleset-declared creation workflows | 2026-11-28 |` to Appendix E
after `REQ-042f`, and the T801 row after `T800` in Appendix F: `| T801 | Automated |
Ruleset-declared creation: call a package's declared `create` tool, answer each declared
step with `respond_decision`, assert the roster entry carries the merged grants and
static stats, assert the post-drain `respond_decision` returns `[STATE_CONFLICT]`,
assert `cancel` leaves no new roster entry, and assert a call with no active Novel
returns `[ERROR] [STATE_CONFLICT]`. | REQ-042g |` (keep `|` out of every cell). Run
`npm run assemble` so `holonovel.md` carries the new REQ.
*Verify:* `npx tsx -e "import { readFileSync } from 'node:fs'; import {
extractReqBodies } from './scripts/lib/parse-spec.ts'; const b =
extractReqBodies(readFileSync('spec/02-requirements.md','utf8')).get('REQ-042g'); const n =
(readFileSync('holonovel.md','utf8').match(/REQ-042g — Ruleset-declared creation
workflows/g) ?? []).length; console.log('body=' + (b ? b.body.length : 'MISSING') +
' assembled=' + n);"` → `body=767 assembled=1`. The full `validate` run is step 18's
gate; the coverage register is stale until then.

**15. Author X.3, capture it, and replay it.** Append `### X.3 Golden transcript` after
X.2 in `spec/appendices-fixtures.md` with the request sequence and no response bodies
yet: novel create (`Court Intrigue Replay`), character create (`Lady Vesper`),
`set_badge player`, `create_courtier {name:"Lady Vesper"}`, `respond
{decision:"stat-array", option:"charm-forward"}`, `respond {decision:"boon",
option:"silver-tongue"}`, `character {action:"import", roster_id:"courtier_01"}`,
`set_badge game_master`, `ruleset {action:"roll", table:"court-boons", seed:42}`,
`ruleset {action:"search", query:"factions"}`, scene set, npc create, countdown set,
`condition {action:"apply", entity_id:"courtier_01", condition:"disgraced"}` preceded by
the `# [ruleset-vocabulary]` marker, `roll_gambit {modifier:2, seed:42}`, undo, context
recap, diagnostics health, and `character {action:"sheet", entity_id:"courtier_01"}`.
Then run `npm --prefix holonovel run test:golden-replay -- --fixture x --capture`, paste
each captured response under its request (preserving narrative `# ---` comments), and
replay. Add `### X.4 RNG witness values` with the 2d6 witness table for seeds 42 and 7
computed from B.4's LCG (`state ← (state × 1664525 + 1013904223) mod 2³²`, d6 face
`⌊next() × 6⌋ + 1`) and a reference to B.4.
*Verify:* `npm --prefix holonovel run test:golden-replay -- --fixture x` → X `18/0/1`
PASS (19 records, the one `[ruleset-vocabulary]` condition skipped).

**16. Rewrite B.3 and N.3, bump the three fixtures, and install N's package.** In
`holonovel/scripts/test-golden-replay.ts`, add the N fixture package declaration
(`captain-proton`). In B.3 and N.3, delete every `# [ruleset-package]` comment (B keeps
only the `roll_move` record skipped by classification; N has none left). Run
`--fixture b --capture` and `--fixture n --capture`, paste the captured responses under
their requests (the published creation lines quoted in Context are the expected text; a
capture that differs means step 5's render is wrong), and keep the narrative `# ---`
comments. Add `<!-- fixture version 4 -->` and a v4 changelog line to B naming
`REQ-042g` and `REQ-277`; bump N to v3 and X to v2 with matching changelog lines (X also
names `REQ-043`). Update B.2/N.2/X.2's Actions lines to name the package-declared
`create` kind (`REQ-042g`).
*Verify:* `npm --prefix holonovel run test:golden-replay` → B `24/1/1`, N `27/0/1`,
X `18/0/1`, `golden replay: PASS`.

**17. Update the tracking surfaces.** In `holonovel/DECISIONS.md`: amend the "Covered
reference package — 2026-11-10" decision to four synthetic packages, update the
`### G2 B/N/X replay readiness and coverage gaps — 2026-11-27` block to the measured
counts and the new spec hash (`npx tsx scripts/spec-hash.ts`), remove the `REQ-042` and
X-transcript gaps, and keep the `REQ-043`/`REQ-050` gaps. In `ROADMAP.md`, delete the
`## Ruleset-defined creation workflow and the remaining fixture packages (P2)` section.
In `spec/audit/review-register.md`, delete F-BNX-1 and F-BNX-2 from
`## Scheduled-roadmap` and add a dated `## Resolved — 2026-11-28 ruleset creation
workflow and fixtures` entry whose predicates name the two new emitters/packages, the
non-empty `### X.3` grep, and the four-package `check-fixture-emitter` result. In
`holonovel/AGENTS.md`, replace the "all are read-only" annotation sentence with the
three-class statement (lookup/search/info idempotent; roll/table non-idempotent; create
mutating, `REQ-042g`). Add the CHANGELOG entry (date-headed) naming the creation
surface, the two packages, and the fixture bumps.
*Verify:* `npm run check-roadmap && npm run check-registers && npx tsx
scripts/check-traceability.ts` → all exit 0.

**18. Regenerate in dependency order and close the gate.** Run `npm run assemble`;
`npx tsx scripts/check-req-index.ts --write`; `npm run validate -- --write-register`;
`npm run spec-propagate`; `npm run refresh-properties`; `npx tsx
holonovel/scripts/generate-g7-attestation.ts`; then `npm run check:fast`; then
`npm --prefix holonovel run test:golden-replay`; then `npm run check-fixture-emitter`;
then `npx tsx holonovel/scripts/test-workflow.ts`.
*Verify:* `npm run check:fast 2>&1 | tail -3` → `check:fast: PASS`; `test:golden-replay`
→ the counts in the Done-bar; `check-fixture-emitter` → `PASS: 4 emitted package(s)
current`; `test-workflow` → PASS.

**19. Write the AAR and confirm the increment contract.** Write
`docs/plans/2026-11-28-ruleset-creation-workflow-v3/aar.md` against the skill, ending
with `LOOP PAUSED` or `LOOP OPEN` (use the after-action-report skill; the close step
commits it).
*Verify:* `npm run check-loop-artifacts` → PASS with no finding for this increment.

## Done-bar

**Done bar:** the checks below pass on one tree, and the close items are recorded. The
generated surfaces are part of that tree, not deferred.

Must pass:

- `npm run check:fast` → `check:fast: PASS` (50 passed, 0 failed at base).
- `npm --prefix holonovel run test:golden-replay` → B `24/1/1`, N `27/0/1`,
  X `18/0/1`, `golden replay: PASS`.
- `npm run check-fixture-emitter` → `PASS: 4 emitted package(s) current`.
- `npx tsx holonovel/scripts/test-workflow.ts` → `T801/REQ-042g` PASS.
- `npx tsx scripts/validate.ts` → 0 errors; the REQ-042g body measures 767 (≤ 800) and
  `T801` resolves.
- `npx tsx scripts/check-req-index.ts` → current (the DECISIONS §9(3) row exists).
- `npm run check-g7-attestation` → `g7 attestation current`.
- `npx tsx scripts/check-ruleset-model.ts holonovel/testdata/rulesets/captain-proton`
  and the same for `court-intrigue` → PASS.
- `npm run check-roadmap`, `npm run check-registers`, `npm run check-anchors` → exit 0.
- `spec/build-phase-map.md`, `holonovel/src/generated/g7-attestation.ts`, and
  `spec/audit/req-coverage.md` are present and current.
- `npm run check-loop-artifacts` → PASS.

Must close:

- `REQ-042g` exists in Appendix E, T801 in Appendix F, and the §9(3) index is current.
- F-BNX-1/F-BNX-2 move to `Resolved` with the predicates above; the ROADMAP section is
  removed.
- DECISIONS names four covered packages and records the new counts and spec hash.
- `docs/plans/2026-11-28-ruleset-creation-workflow-v3/aar.md` exists with a
  `LOOP PAUSED` or `LOOP OPEN` terminal token.

## Risks and case-against

- **A fixture block read at module load is a fatal.** This refused revision 1. Guard:
  step 13 moves every block read inside `main()` and gives an absent block a non-fatal
  exit-1 path; its verify command runs `--fixture b` *and* the unauthored `--fixture x`.
- **The REQ body length must be the measured value, not an estimate.** This refused
  revision 2 (draft measured 807-808; plan claimed 775). Guard: the draft above was
  inserted into a copy of `spec/02-requirements.md` and measured at **767** with the
  exact command step 14 runs; the plan quotes that command's output and no other number.
- **The declared creation chain is a state chain; a per-object key would make the second
  shape unreachable.** Guard: step 2's red test declares two different tools with
  different step ids and asserts both; step 16 replays tin-lanterns
  (`stat-array`/`knack`), captain-proton (`stat-array`/`boon`), and court-intrigue
  (`stat-array`/`boon`).
- **The roster id collides with the profile-only setup character.** The host allocates
  `delver_01`/`hero_01`/`courtier_01` from the declaration, not `character_01`, so the
  import target is distinct; step 16 captures the real ids and the transcript no longer
  rewrites them. If a package omits `id_prefix`, the fallback is the tool-name stem and
  then `character`.
- **The pending workflow outlives the completion.** Guard: step 5 nulls
  `pending_workflow` before saving (REQ-190) and T801's post-completion
  `respond_decision` assertion (step 2) fails if it does not.
- **The no-Novel replay fails on the new kind.** Guard: step 7 teaches both replay loops
  that a create tool returns `[STATE_CONFLICT]`; steps 9/10's emitter runs that gate
  before writing.
- **The mutating `create` kind contradicts the "all ruleset tools read-only"
  statement.** Guard: step 3 changes `rulesetAnnotations` and both stale comments, step
  17 updates `holonovel/AGENTS.md`, and the TDQS hard gate rejects a description that
  claims read-only for a mutating tool.
- **Fingerprint churn.** No `§5.16`/`§5.17`/`§6.3`/`§6.4.2` body is edited, so
  `PACKAGE_FORMAT`/`DATA_FORMAT` keep their values. If `check-fingerprint-sync` still
  fails, run `npm run build-order` and report the file it rewrites rather than editing a
  generated file by hand; `holonovel/src/generated/contract-fingerprints.ts` is not in
  this plan's list.
- **The g7 order is inverted.** The generator reads `holonovel/holonovel.md` and the
  freshly written register; step 18 runs assemble → req-index → register write →
  spec-propagate → refresh-properties → g7, then the gate.
- **A fixture transcript asserts text the host does not emit.** Every transcript edit is
  captured from the running server (steps 15/16); the replay compares the leading
  prefix and `isError`, and the published creation lines are the witness the render must
  reproduce.
- **`req-coverage` linkage flags REQ-042g.** It is cited in `rulesets.ts`/`index.ts` and
  exercised by `T801`; if the linkage check still reports it, add one reviewed baseline
  entry naming the test rather than weakening the gate.
- **Two same-date increments.** `session:close` refuses to infer one; pass
  `--increment 2026-11-28-ruleset-creation-workflow-v3`.
- **Size.** This is a large single increment. The case against splitting: the creation
  surface without a fixture is unproven, and the two packages without the surface repeat
  v3's disposition. The argument for it: one atomic change proves the kind, the
  declaration, the gates, the four packages, and all three transcripts together; the
  rollback is one revert.

Rollback: revert the increment's single commit (`git revert <sha>`); the creation kind,
the four packages, the emitters, the transcripts, the tracking edits, and the generated
surfaces are all in that one commit. No user data or installed-package migration is
involved (cost: 1, fully reversible).

## Decisions

**D1 — One new REQ (`REQ-042g`) rather than edits to REQ-558 or §6.4.2.**
Proposed answer: yes. Why: §5.4 is outside the package-format/data-format fingerprint
sets, so the new contract does not invalidate the four committed package manifests or
force a `contract-fingerprints.ts` rewrite; REQ-558 enumerates the Novel-independent
tools (search, lookups, rolls, tables, info) and scopes only Novel-dependent features to
a binding, which creation is. Overrule: put the contract in REQ-558 instead, at the cost
of a `PACKAGE_FORMAT` advance and re-emitting every package. Reversibility: a later
consolidation can fold 042g into 558.

**D2 — The declaration is data, and the host renders a fixed completion line.**
Proposed answer: steps carry `id`, `question`, and `options { value, label, grant? }`;
the host emits `Decision: <id>`, `Question:`, `Options:` and renders the fixed completion
line described in step 5 (merged grants, static stats, then one `Step: Label` for each
answered step with no grant), which is the line B.3/N.3 already publish. No template
mini-language. Why: the fixture needs a stable, inspectable output, and a template would
be a second language to validate. Reversibility: adding an optional `result` template
later is additive.

**D3 — `create` is a ruleset tool kind and is mutating.** Proposed answer: yes;
`readOnlyHint: false`, `destructiveHint: false`, `idempotentHint: false`. Why: calling
it writes the pending workflow to the Novel and the final drain writes a roster entry;
calling it read-only would be false. Reversibility: the annotation map is one function.

**D4 — Replay the creation chain and import; keep `roll_move` skipped.** Proposed
answer: yes. Why: tin-lanterns declares no `roll_move` tool and the card does not add
one; B.3's `roll_move` stays a `[ruleset-package]` skip. Reversibility: a later increment
can add the move tool and replay it.

**D5 — Author X.3 as a replayable subset with one vocabulary skip.** Proposed answer:
yes, mirroring B/N: infrastructure, creation chain, import, gambit, table, search, and
one `[ruleset-vocabulary]` condition. Why: a transcript that asserts a surface nothing
produces is the defect REQ-277 exists to prevent. Reversibility: X.3 is additive; the
condition skip can be replayed once condition vocabulary is package-scoped.

**D6 — Resolve F-BNX-1/F-BNX-2 and retire the ROADMAP section in the same increment.**
Proposed answer: yes. Why: the roadmap's own closing condition is this change; leaving
the section would make `check-roadmap` describe shipped work. Reversibility: restore the
section and the two register rows.

**D7 — Bump B to v4, N to v3, X to v2.** Proposed answer: yes. Why: every transcript
change is a fixture change under REQ-277; the changelog lines name `REQ-042g` and
`REQ-277` (and `REQ-043` for X). Reversibility: the fixture hunks are one revert.

**D8 — Use `T801` in `test-workflow.ts`, not a new harness file.** Proposed answer: yes.
Why: the existing harness already spawns a server, creates Novels, and drives
`[NEED_INPUT]` decisions; a new file would duplicate the client and the harness guard.
T801 uses its own temp data directory so the other workflow cases see no installed
package. Reversibility: extract later if the file grows past the session budget.

**D9 — Resolve fixture blocks lazily inside `main()`.** Proposed answer: yes. Why: the
module-load `fencedBlockAfter` call is the defect that refused revision 1; a lazy
resolution lets `--fixture b` and `--fixture n` run before `### X.3` exists and turns a
missing block into a named exit-1 failure instead of a fatal exit 2. Reversibility: one
function and one field.

**D10 — Keep the package emitters' fixed `built_at` at `2026-11-28T00:00:00.000Z`.**
Proposed answer: yes, matching tin-lanterns. Why: REQ-561 requires byte-identical
re-emission, and the timestamp is provenance, not a wall clock. Reversibility: the
constant is one line per emitter.

**D11 — Compress the REQ-042g body to fit the 800-character cap instead of splitting
it.** Proposed answer: yes, with the body at 767 measured bytes. Why: the full contract
is three sentences plus an acceptance criterion; the compression drops redundant
connectives ("under its model's `creation` key" keeps the key; "under REQ-042a through
REQ-042f" becomes the compact `(REQ-042a to REQ-042f)`; "an active Novel and refuses
without one" becomes "requires an active Novel", with the refusal restated in the
acceptance criterion), not any obligation. The alternative — a `REQ-042g`/`REQ-042h`
split — adds an ID, an Appendix E row, and a second test reference for no contract.
Reversibility: one incremental REQ later can add the explicit "refuses without one"
sentence back if headroom appears.
