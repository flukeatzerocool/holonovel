# Ruleset fixture emitter — Tin Lanterns and the generated-surface close-out (v3)

**Status:** plan, awaiting review
**Date:** 2026-11-28
**Card:** AIP task 38, "Ruleset fixture emitters, X.3, and the TTRPG_RULESET consumer (P2)"
**Supersedes:** v1
`docs/plans/2026-11-28-ruleset-fixture-emitter-tin-lanterns/plan.md` (sha256
`55042ae069762ba6b21560e8864200390d6527b0f5eb8540494317fb9f863cb8`) and v2
`docs/plans/2026-11-28-ruleset-fixture-emitter-tin-lanterns-v2/plan.md` (sha256
`a6bd37040280f49ee61100ee4e305ff7b5ebcbc7dccfcee4233c2c8d39c96f50`). Both are stamped and
stay immutable; this is a new directory because the artifact list changes (see Context), not
because the technical plan changes.
**Roadmap:** retires `## Ruleset fixture emitters, X.3, and the TTRPG_RULESET consumer (P2)`
and opens `## Ruleset-defined creation workflow and the remaining fixture packages (P2)`
**Register:** resolves F-BNX-3; narrows F-BNX-1 and F-BNX-2 with new predicates
**Base:** `51da2a90fa1c4015cdaf96060d7899b6a8b359a2`
**Gate:** `npm run check:fast` (measured green at base this session: 50 passed, 0 failed)

## Context

The v1 plan was accepted and implemented through its first twelve steps twice. Both attempts
stopped at the close-out gate, and the blocked work is now stashed (`stash@{0}`); the tree is
back at the base commit. The two causes are the reason for this replan:

1. `npm run assemble` rewrites `spec/build-phase-map.md` with the new spec-content hash. The
   v1 `## Files expected` did not name that file, so the dispatcher classified the write as
   an orphan edit.
2. The spec edits change the assembled spec hash. `check-g7-attestation` compares
   `holonovel/src/generated/g7-attestation.ts` against a fresh render from
   `holonovel/holonovel.md`; the committed artifact still carried the base hash, so the gate
   failed with `stale: holonovel/src/generated/g7-attestation.ts` (49 passed, 1 failed).

The v2 plan runs the same increment but names every generated surface and fixes the
regeneration order. It also corrects two defects found while re-reading the tree:

- B.3's search query is `"pushing"`, so the `tin-lanterns-pushing` index entry is the search
  target — not the first index entry, as v1's step 3 said.
- Two v1 index anchors (`The Delver`, `The Lantern Keeper`) are not B.1 headings. B.1 has
  `## Delvers` and `## Roles`; the durable parts must use the headings that exist.

The v2 plan was stamped (PLAN comment 378), but the planning transition was rejected
(comment 379) with `orphan edits: docs/plans/.../tin-lanterns/{plan.md,tasks.md,evidence.json}`.
The dispatcher's artifact check read the stale v1 implementation HANDOFF (comment 374), whose
file list names the v1 plan artifacts; the v2 `## Files expected` did not name those
pre-existing files, so they looked like edits outside the plan. v3 changes only the artifact
framing: it names the three v1 plan-artifact paths in `## Files expected` so the stale handoff
cannot produce an orphan finding, and it stamps the current base. The technical plan is
unchanged. HEAD differs from the v2 base only in `.opencode/agents/*`, none of which is in
scope; the facts below were re-verified at HEAD, including the Appendix B 17/8/1 and
Appendix N 21/6/1 replay counts.

The underlying facts from v1 still hold and were re-verified at base:

- The golden harness reports Appendix B 17 replayed, 8 `[ruleset-package]`, 1
  `[ruleset-vocabulary]`; Appendix N 21/6/1; Appendix X has no `### X.3`
  (`holonovel/scripts/test-golden-replay.ts:55-70`, `:402-408`).
- B.3 has eight `[ruleset-package]` records. Only the three `ruleset` records — a GM-only
  table roll, a search, and a shared table roll — are expressible by a package. The creation
  chain (`create_delver`/`respond`), its roster import, and `roll_move` are not: a
  ruleset-derived tool's `kind` is one of `lookup | search | roll | table | info`
  (`holonovel/src/rulesets.ts:86`), and the interactive creation workflow is hardcoded to
  the `character_creation` decision and its steps (`holonovel/src/index.ts:4611-4640`,
  `:5287-5295`).
- `manage_ruleset (action: roll)` enforces `badge_scope` and returns
  `[ERROR] [FORBIDDEN]` for a player on a GM table (`holonovel/src/index.ts:11498-11509`);
  `resolve_mechanic (action: roll)` forwards to it (`:8753`). `manage_ruleset (action:
  search)` needs only an installed package and a query hit (`:11341-11379`).
- `TTRPG_RULESET` is normative in §7.6 (`spec/04-runtime.md:132`) and named by B.1
  (`spec/appendices-fixtures.md:140`) and N.1 (`:429`), but no runtime code reads it. The
  runtime reads `TTRPG_RULESETS` (installed slugs, `holonovel/src/index.ts:2238`); the build
  reads `build-ruleset <slug>=<path>` (`scripts/build-ruleset.ts:150-200`).

So this increment lands the first fixture package and makes its records replay, closes the
`TTRPG_RULESET` finding outright, and re-dispositions the creation-chain remainder against
the capability that actually blocks it.

## What changes

- One new covered ruleset package — `tin-lanterns`, the synthetic Appendix B fixture — has a
  committed deterministic emitter and committed durable parts, so a fresh clone re-emits it
  byte-identically (REQ-563) and `check-fixture-emitter` verifies it.
- The B.3 golden transcript replays three more records: its two table rolls and its search.
  The three stale responses are replaced with captured output; the search render becomes the
  JSON payload the server actually emits (REQ-277). B.3 bumps to version 3 with a changelog
  naming REQ-032 and REQ-277.
- `TTRPG_RULESET` stops existing. §7.6 loses the row, B.1 and N.1 name `build-ruleset` as the
  build intake, and the runtime-never-reads-Markdown statement is explicit (REQ-389a,
  REQ-390).
- The Appendix X.3 transcript is not authored, and the captain-proton/court-intrigue emitters
  are not authored. Both are re-dispositioned onto a new ROADMAP item that names the missing
  ruleset-defined creation workflow, because inventing those transcripts would assert
  responses no surface can produce.
- The reference-server content boundary and the "exactly one covered package" decision are
  amended, once, to admit this one additional synthetic fixture.
- The generated surfaces are regenerated in dependency order: `holonovel.md` and
  `spec/build-phase-map.md` (assemble), `spec/audit/req-coverage.md` (register write),
  `holonovel/src/generated/g7-attestation.ts` and the generated §5.12 table in
  `holonovel/DECISIONS.md` (g7 generator), and the ignored package copy
  `holonovel/holonovel.md` (assemble/spec-propagate).

## Files expected

Plan artifacts:

- `docs/plans/2026-11-28-ruleset-fixture-emitter-tin-lanterns-v3/plan.md`
- `docs/plans/2026-11-28-ruleset-fixture-emitter-tin-lanterns-v3/tasks.md`
- `docs/plans/2026-11-28-ruleset-fixture-emitter-tin-lanterns-v3/evidence.json`
- `docs/plans/2026-11-28-ruleset-fixture-emitter-tin-lanterns-v3/aar.md`
- `docs/plans/2026-11-28-ruleset-fixture-emitter-tin-lanterns/aar.md` (superseded v1 close record)

The three superseded v1 plan artifacts are named so the stale v1 HANDOFF cannot report them
as orphan edits; the increment does not modify them:

- `docs/plans/2026-11-28-ruleset-fixture-emitter-tin-lanterns/plan.md`
- `docs/plans/2026-11-28-ruleset-fixture-emitter-tin-lanterns/tasks.md`
- `docs/plans/2026-11-28-ruleset-fixture-emitter-tin-lanterns/evidence.json`

Implementation and fixtures:

- `scripts/lib/ruleset-build-kit.mjs`
- `scripts/ruleset-builds/fixture/build-package.mjs`
- `scripts/ruleset-builds/tin-lanterns/build-package.mjs`
- `scripts/check-fixture-emitter.ts`
- `scripts/check-reference-server-cleanliness.ts`
- `scripts/version-bump.ts`
- `.gitignore`
- `holonovel/testdata/rulesets/tin-lanterns/manifest.json`
- `holonovel/testdata/rulesets/tin-lanterns/index.json`
- `holonovel/testdata/rulesets/tin-lanterns/model.json`
- `holonovel/testdata/rulesets/tin-lanterns/tools.json`
- `holonovel/testdata/rulesets/tin-lanterns/resources.json`
- `holonovel/testdata/rulesets/tin-lanterns/prompts.json`
- `holonovel/scripts/test-golden-replay.ts`

Spec and tracking:

- `spec/04-runtime.md`
- `spec/appendices-fixtures.md`
- `spec/audit/review-register.md`
- `holonovel/DECISIONS.md`
- `ROADMAP.md`
- `CHANGELOG.md`
- `README.md`

Generated surfaces (named because a step regenerates each; the producing command follows in
plain text so this section stays a pure path list):

- `holonovel.md` — written by the assemble step.
- `spec/build-phase-map.md` — written by the assemble step (spec-content hash).
- `holonovel/holonovel.md` — written by assemble and spec-propagate (ignored copy).
- `spec/audit/req-coverage.md` — written by the register step.
- `holonovel/src/generated/g7-attestation.ts` — written by the g7 generator.

No other path is in scope. If a regeneration command reports a different generated file, stop
and report it rather than editing outside this list.

## Steps

Each step names one verification command and its expected result. Run the steps in order:
steps 2–9 are one concern (the covered package); steps 10–14 are the spec and tracking
close-out, with the generated surfaces regenerated in dependency order.

**1. Record the baseline.** The base is green; record it before editing.
*Verify:* `npm run check:fast 2>&1 | tail -3` → the trailing line is `50 passed, 0 failed`
and `check:fast: PASS`; `npm --prefix holonovel run test:golden-replay` → B
`replayed 17, [ruleset-package] 8, [ruleset-vocabulary] 1`, N `replayed 21,
[ruleset-package] 6, [ruleset-vocabulary] 1`, `golden replay: PASS`.

**2. Move the emitter CLI into the shared kit.** Add
`runEmitterCli({ slug, name, repoRoot, baselineDir, builtAt, argv })` to
`scripts/lib/ruleset-build-kit.mjs`. It owns `--help` (usage to stdout, exit 0), `--check`
(emit into a `mkdtemp` dir, compare all six `PACKAGE_FILES` with `baselineDir`, print
`PASS: <slug> package is current (6 files)` or the drifted file names plus the remedy line,
exit 1 on drift), and the emit path (`HOLONOVEL_BUILD_TIMESTAMP ??= builtAt`, then
`emitFromBaseline`). Keep exit codes 0/1/2 and reject unknown flags through
`parseBuildArgs`. Rewrite `scripts/ruleset-builds/fixture/build-package.mjs` as a header plus
a `process.exit(runEmitterCli({...}))` call; its byte output must not change.
*Verify:* `node scripts/ruleset-builds/fixture/build-package.mjs --check && git diff --exit-code -- holonovel/testdata/rulesets/fixture`
→ prints `PASS: fixture package is current (6 files)` and exits 0.

**3. Author the Tin Lanterns durable parts.** Create the five parts under
`holonovel/testdata/rulesets/tin-lanterns/` from the B.1 source block, recording B.2's defect
notes where B.2 names them (the Pushing contradiction; the missing Knacks descriptions).

- `index.json` — nine entries, every `source_file` `"tin_lanterns.md"`, with anchors that are
  actual B.1 headings: `tin-lanterns-dice` (`Dice`, `concepts`, HIGH),
  `tin-lanterns-delvers` (`Delvers`, `concepts`, HIGH; Name/Grit/Nerve/Wits/Harm/Conditions),
  `tin-lanterns-knacks` (`Knacks`, `tables`, HIGH),
  `tin-lanterns-undermarsh-encounters` (`Undermarsh Encounters`, `tables`,
  `badge_scope: "game_master"`), `tin-lanterns-pushing` (`Pushing`, `concepts`, confidence
  `LOW`, content opening `Pushing: a delver may push a failed roll…` and recording the
  contradiction with `Dice`), `tin-lanterns-conditions` (`Conditions`),
  `tin-lanterns-dangers` (`Dangers`), `tin-lanterns-confrontations` (`Confrontations`),
  `tin-lanterns-roles` (`Roles`, `roles`; the Lantern Keeper text). The `Pushing` entry is
  the target of B.3's `query: "pushing"`.
- `model.json` — `info.core_mechanic` (name `Dice`, the 2d6+stat rule), `concepts` for
  Grit/Nerve/Wits, `conditions` for Shaken and Bleeding, `moves.delve`, the six `knacks`,
  `resolution`, `roles`, and `generation_tables` with `knacks` first:
  `knacks` = `{ name: "Knacks", dice_expression: "1d6", ranges: [1..6 → each knack, in B.1
  order] }`; `undermarsh-encounters` = `{ name: "Undermarsh Encounters", dice_expression:
  "2d6", ranges: 2 / 3-5 / 6-8 / 9-11 / 12 per B.1, badge_scope: "game_master" }`. Rows 3
  and 5 of Knacks have no description in B.1 (B.2 defect 1): give them the name only, not
  invented rules text. A `dice_expression` table with no matching range returns `[WARNING]`,
  not the `[OK]` the transcript asserts (`holonovel/src/index.ts:11510-11513`), so the ranges
  must cover the whole die.
- `tools.json` — three tools, already carrying the surfaces `surfaceFor` produces and with
  descriptions that do not contain the `sanitizeReadOnlyDescription` phrases:
  `core_mechanic` (kind `info`, group `table`, phases `none,setup,scene,closed`),
  `search_rules` (kind `search`, group `lookup`, all six phases, required `query`),
  `knacks_table` (kind `table`, `collection: "generation_tables"`, group `lookup`, all six
  phases). Descriptions follow the `goodParts` three-clause shape in
  `holonovel/scripts/test-ruleset-gates.ts:100-115`.
- `resources.json` and `prompts.json` — `[]`.

Add `scripts/ruleset-builds/tin-lanterns/build-package.mjs`: the same header discipline
(`[build tool]`, shebang, exit codes), `slug: "tin-lanterns"`, name
`"Tin Lanterns Fixture"`, `builtAt: "2026-11-28T00:00:00.000Z"`, and
`process.exit(runEmitterCli({...}))`.
*Verify:* `node scripts/ruleset-builds/tin-lanterns/build-package.mjs --out holonovel/testdata/rulesets/tin-lanterns --no-backup`
→ exits 0 with `Wrote 6 files` and no `package gates failed` block.

**4. Prove the emitter is deterministic.** Re-emit to a second directory and compare.
*Verify:* `node scripts/ruleset-builds/tin-lanterns/build-package.mjs --out /tmp/tin-a --no-backup >/dev/null && node scripts/ruleset-builds/tin-lanterns/build-package.mjs --out /tmp/tin-b --no-backup >/dev/null && diff -r /tmp/tin-a /tmp/tin-b`
→ no output, exit 0.

**5. Red test — the committed package cannot drift from its parts.** Tamper the emitted
manifest (not a part) and confirm the freshness check catches it, then restore. This
exercises the shared `--check` chain on a different object than the `fixture` package: the
per-slug baseline, not a global constant.
*Verify:* `cp holonovel/testdata/rulesets/tin-lanterns/manifest.json /tmp/tin-manifest.bak && node -e 'const f="holonovel/testdata/rulesets/tin-lanterns/manifest.json";const j=require("./"+f);j.content_hash="0".repeat(64);require("fs").writeFileSync(f,JSON.stringify(j,null,2)+"\n")' && node scripts/ruleset-builds/tin-lanterns/build-package.mjs --check; echo "check=$?"; cp /tmp/tin-manifest.bak holonovel/testdata/rulesets/tin-lanterns/manifest.json && node scripts/ruleset-builds/tin-lanterns/build-package.mjs --check`
→ the first check prints `check-fixture-emitter: committed package is stale: manifest.json`
and `check=1`; the restored check prints `PASS: tin-lanterns package is current (6 files)`.

**6. Generalize the freshness gate.** Rewrite `scripts/check-fixture-emitter.ts` to enumerate
every directory under `scripts/ruleset-builds/` that carries `build-package.mjs`, run
`--check` for each, and require a bijection with the directories under
`holonovel/testdata/rulesets/` (a package with no emitter, or an emitter with no package, is
an exit-1 finding). Keep the gate key and file name: "fixture" now denotes the Appendix B/N/X
fixtures, not one directory.
*Verify:* `npm run check-fixture-emitter` → one `PASS: <slug> package is current (6 files)`
per package and a trailing `PASS: 2 emitted package(s) current`.

**7. Sanction the one additional build asset.** In
`scripts/check-reference-server-cleanliness.ts` add `scripts/ruleset-builds/tin-lanterns/` to
`SANCTIONED_BUILD_PREFIXES` and update the header comment to say the sanctioned set is the
synthetic Appendix B/N/X fixtures. In `.gitignore` add
`!scripts/ruleset-builds/tin-lanterns/` after the fixture exception. In
`scripts/version-bump.ts` replace the single fixture re-emit with a loop over the same
emitter list, emitting each to `holonovel/testdata/rulesets/<slug>`.
*Verify:* `npm run check-reference-server-cleanliness && git check-ignore -q scripts/ruleset-builds/tin-lanterns/build-package.mjs; echo "ignore=$?"`
→ `PASS: reference server carries no unsanctioned ruleset content` and `ignore=1` (not
ignored).

**8. Install the package into the replay harness.** In
`holonovel/scripts/test-golden-replay.ts`: add `package?: { slug: string; partsDir: string }`
to `Fixture`; set it for B only (`slug: "tin-lanterns"`, `partsDir` under
`holonovel/testdata/rulesets/`); add a helper that copies the six files into
`<dataDir>/rulesets/<slug>/` before boot (the layout
`holonovel/scripts/test-ruleset-nonovel.ts:115-120` uses); move the single boot into the
fixture loop so each fixture gets its own temp data dir and client; add
`classify(rec, hasPackage)` so a `ruleset` record with a declared package is replayable even
though it carries the `[ruleset-package]` marker (check the package override **after** the
marker override, and only for `rec.token === "ruleset"`, so `create_delver`, `respond`,
`roll_move`, and the roster import stay skipped); add `case "ruleset"` to `mapCall` —
`action: "roll"` → `resolve_mechanic` (forwarding `slug` from the fixture package),
`action: "search"` → `manage_ruleset` (forwarding `slug`), anything else throws; and assert
`res.isError === false` for a replayed record whose `expected` is `null` (the captured search
payload has no bracket prefix).
*Verify:* `npm --prefix holonovel run test:golden-replay -- --fixture n`
→ `Appendix N: replayed 21, [ruleset-package] 6, [ruleset-vocabulary] 1` and PASS (N has no
package; no regression).

**9. Capture and correct B.3.** Run
`npm --prefix holonovel run test:golden-replay -- --fixture b --capture` against the package
and paste the three `ruleset` responses into B.3. Replace the stale `[OK] 1 result` search
render with the captured JSON payload (the server returns the entry plus source block);
replace the GM-only roll with its captured `[ERROR] [FORBIDDEN]` output and the shared knacks
roll with its captured `[OK] Table:/Dice:/Roll:/Range:/Result:` output; delete the three
`# [ruleset-package] … REQ gap` comment lines for those records; update the B.3 preamble to
say which records replay and which remain dispositioned; add `<!-- fixture version 3 -->` and a
v3 changelog line beneath the existing v2 changelog at
`spec/appendices-fixtures.md:36-37` (keep the v2 history; name REQ-032 and REQ-277). Do not
change any other B record.
*Verify (red test, supersession with different objects):* first
`npm --prefix holonovel run test:golden-replay -- --fixture n` → N 21/6/1 PASS (no package);
then `npm --prefix holonovel run test:golden-replay -- --fixture b` → B
`replayed 20, [ruleset-package] 5, [ruleset-vocabulary] 1` and PASS. The same `ruleset` record
class is skipped without a declared package and replayed with one; that is the package
override's supersession test.

**10. Remove `TTRPG_RULESET`.** Delete its row from the §7.6 table in
`spec/04-runtime.md`. In `spec/appendices-fixtures.md`, replace B.1's `Both files are provided
via TTRPG_RULESET as comma-separated paths.` with: `G2 supplies both files as the build
intake — build-ruleset tin-lanterns=<dir> (REQ-395a) — and loads the emitted package; the
runtime host never reads ruleset Markdown (REQ-389a, REQ-390).` Replace N.1's `Each file is
provided via TTRPG_RULESET as comma-separated paths.` with the captain-proton equivalent.
Change nothing else. This step's assemble refresh writes `holonovel.md`,
`spec/build-phase-map.md`, and `holonovel/holonovel.md`.
*Verify:* `npm run assemble && ! grep -n "TTRPG_RULESET\b" spec/04-runtime.md spec/appendices-fixtures.md holonovel.md`
→ exits 0 with no output. The whole-spec grep waits for step 11, because the review register
still names the finding's predicate until then.

**11. Close the tracking surfaces.** In `holonovel/DECISIONS.md`: amend the
`### Covered reference package — 2026-11-10` decision to name two covered packages (the
`fixture` package and the synthetic Appendix B `tin-lanterns` package), and update the
`### G2 B/N/X replay readiness and coverage gaps — 2026-11-27` block to the measured counts
(B 20/5/1), the new spec hash printed by `npx tsx scripts/spec-hash.ts`, and the narrowed gap
statement. In `ROADMAP.md`, replace the whole `## Ruleset fixture emitters, X.3, and the
TTRPG_RULESET consumer (P2)` section with the two-bullet capability section given in
Decisions D1. In `spec/audit/review-register.md`: delete F-BNX-3 from `## Scheduled-roadmap`
and add a dated `## Resolved — 2026-11-28 ruleset fixture emitter` entry. Rewrite F-BNX-1 to:
the `fixture` and `tin-lanterns` emitters and parts exist, `captain-proton`/`court-intrigue` do
not, and `create_*`/`roll_*` cannot replay without a ruleset-defined creation surface. Rewrite
F-BNX-2 to: Appendix X ends at X.2, `### X.3` is absent, and X.3 needs the court-intrigue
package and its creation surface. Both point at the new ROADMAP title. The resolved F-BNX-3
entry's predicate is `grep -rn "TTRPG_RULE[S]ET\b" spec holonovel.md holonovel/src
holonovel/scripts scripts` is empty, while `holonovel/src/index.ts:2238` reads the
installed-slug list and `scripts/build-ruleset.ts:150-200` parses `<slug>=<path>`.
*Verify:* `npm run check-roadmap && npm run check-registers && npx tsx scripts/check-traceability.ts && ! grep -rn "TTRPG_RULESET\b" spec holonovel.md`
→ all exit 0 and the grep finds nothing.

**12. Refresh the derived markers.** Regenerate the README `@spec:` markers and the coverage
register, since the assembled spec changed. This may rewrite `README.md` and
`spec/audit/req-coverage.md`.
*Verify:* `npm run refresh-properties && npm run validate -- --write-register && npm run check-markers`
→ `check-markers` exits 0.

**13. Regenerate the g7 attestation.** The spec hash moved, so the committed attestation is
stale. Run the generator (it reads `holonovel/holonovel.md` and the freshly written
`spec/audit/req-coverage.md`, writes `holonovel/src/generated/g7-attestation.ts` and the
generated §5.12 table in `holonovel/DECISIONS.md`), then gate it.
*Verify:* `npx tsx holonovel/scripts/generate-g7-attestation.ts && npm run check-g7-attestation`
→ the generator prints a `wrote …/holonovel/src/generated/g7-attestation.ts` line and the gate
prints `g7 attestation current — §5.12 bodies …` and exits 0.

**14. Full close-out gate.** Add the `CHANGELOG.md` entry (date-stamped heading; bullets for
the package, the fixture correction, the environment-variable removal, and the disposition),
then run the assembly, propagation, card gate, and replay explicitly. The g7 gate is inside
`check:fast`; if it reports stale after this assemble, stop and rerun step 13 rather than
editing the generated file by hand.
*Verify:* `npm run assemble && npm run spec-propagate && npm run check:fast && npm --prefix holonovel run test:golden-replay`
→ `check:fast: PASS` (50 passed, 0 failed) and `golden replay: PASS` with the counts in the
Done-bar.

## Done-bar

**Done bar:** the checks below pass on one tree and the close items are recorded in the
register, the roadmap, and DECISIONS. The generated surfaces are part of that tree, not
deferred.

Must pass:

- `npm run check:fast` → `check:fast: PASS`, 50 passed, 0 failed.
- `npm --prefix holonovel run test:golden-replay` → B `replayed 20, [ruleset-package] 5,
  [ruleset-vocabulary] 1`; N `replayed 21, [ruleset-package] 6, [ruleset-vocabulary] 1`; PASS.
- `npm run check-fixture-emitter` → 2 packages current.
- `npm run check-g7-attestation` → `g7 attestation current`.
- `grep -rn "TTRPG_RULESET\b" spec holonovel.md` → no matches.
- `npm run check-roadmap`, `npm run check-registers`, `npm run check-anchors` → exit 0.
- `spec/build-phase-map.md` and `holonovel/src/generated/g7-attestation.ts` are present and
  current in the delivered tree (the v1 close failure cannot recur).

Must close:

- F-BNX-3 moves to `Resolved` with its grep predicate.
- F-BNX-1 and F-BNX-2 stay `Scheduled-roadmap` with predicates naming the missing creation
  workflow and the new ROADMAP title.
- The roadmap section is retired and the capability section replaces it.
- `docs/plans/2026-11-28-ruleset-fixture-emitter-tin-lanterns-v3/aar.md` exists with a
  `LOOP PAUSED` or `LOOP OPEN` terminal token; the superseded v1 directory carries a short
  `aar.md` recording the supersession so the full gate does not read it as an abandoned
  increment.

Out of scope for this card, and stated as such in the AAR: captain-proton and court-intrigue
emitters, and the X.3/X.4 transcript.

## Risks and case-against

- **The g7 order is inverted.** Regenerating before `validate -- --write-register` leaves the
  attestation stale again, because the generator reads the register. Guard: step 13 sits
  after step 12, and step 14 runs `check-g7-attestation` inside `check:fast`.
- **A generated surface is still unnamed.** The v1 failure was an omitted
  `spec/build-phase-map.md`; the Files expected section names every output of assemble, the
  register write, and the g7 generator. Guard: if a regeneration reports a file outside the
  list, stop and report rather than editing it.
- **The stale v1 HANDOFF is read again at the planning gate.** The v2 transition failed on
  exactly this: the artifact check compared the v1 HANDOFF file list against v2's Files
  expected and found the v1 plan artifacts missing. Guard: this plan names those three paths,
  so the same comparison has no orphan; the implementer's own HANDOFF replaces the stale one
  before any later transition.
- **A package gate refuses the new package.** `emitFromBaseline` runs `check-ruleset-package`,
  `check-ruleset-model`, and `test-ruleset-nonovel --package` before writing, so a malformed
  part fails loudly (the desired behaviour). Guard: author the parts to the `goodParts` shape
  and run the emitter at step 3 before wiring the harness; a refusal names the tool or entry.
- **The freshness red test is vacuous for parts.** `--check` re-emits from the same committed
  parts, so editing a part cannot drift; it catches a stale manifest (host version, package
  format, hand edit) and any change in emitter logic. That is exactly the class the fixture
  package already has, and step 5 exercises it on a different object.
- **The classification override over-reaches.** Applying the package override to every
  marked record would replay `create_delver` and fail. Guard: the override is conditioned on
  `rec.token === "ruleset"`, and step 8's N run plus step 9's B run are the two-object test.
- **The governance amendment is rejected.** The reference-server boundary deliberately allowed
  one package. If the operator rejects a second, the fallback is to drop steps 2–9 and land
  only the wording correction and the re-disposition; the card would then be Blocked on the
  emitter half rather than half-done. This is the one decision worth overruling early.
- **N regresses when B gains a package.** Guard: per-fixture data directories and step 8's
  `--fixture n` check; N has no package and its six records must stay skipped.
- **The corrected search record asserts little.** A JSON payload has no bracket prefix, so the
  record's only assertion is `isError === false`. That is weaker than the old (never-true)
  render, but honest; the dependency-failure guard still catches a `[NOT_FOUND]` body.
- **Spec edits shift anchors and markers.** Guard: `check-anchors` inside step 11/14,
  `fix-anchors` if it reports drift, and `check-markers` after step 12.
- **`check:fast` gets slower.** The second emitter runs three package gates including a short
  server boot; measured expectation is +10–15 s. No gate count changes.
- **Two same-date increments.** `session-close` refuses to infer one when two increments share
  the date; pass `--increment 2026-11-28-ruleset-fixture-emitter-tin-lanterns-v3`.
- **Case against doing this at all.** The card asks for three emitters; this plan lands one,
  and that one moves only the `[ruleset-package]` records the current surface can serve. The
  argument for it: it closes F-BNX-3 outright, proves the emitter pattern end-to-end (emitter,
  parts, freshness gate, governance, install, replay), corrects a stale fixture assertion, and
  turns the remaining work into a named capability instead of a repeat of "no emitter exists".

Rollback: revert the increment's single commit (`git revert <sha>`) and delete nothing by
hand; the package directory, emitter, gate allowance, fixture bump, generated surfaces, and
tracking edits are all in that one commit. The stashed blocked work can be dropped once the
new commit lands. Cost: 1 (fully reversible, no user data, no installed-package migration).

## Decisions

**D1 — Land `tin-lanterns` now; schedule the other two fixtures behind the capability.**
Proposed answer: land one package and replace the ROADMAP section with
`## Ruleset-defined creation workflow and the remaining fixture packages (P2)`, whose bullets
are (1) add a ruleset-declared interactive creation surface under REQ-042 so a package can
express `create_delver`/`create_hero`/`create_courtier` with its own decision ids, and (2)
then author the captain-proton and court-intrigue packages plus X.3/X.4 from the tin-lanterns
pattern, with `**Trigger:** the next change to the ruleset tool-kind taxonomy (REQ-379) or to
a fixture transcript`. Why: the creation chains and `roll_*` records cannot replay without
(1), so authoring the other two packages now would still leave every `create_*` record
skipped. Overrule: author all three in this increment, at a cost of two to three sessions.
Reversibility: a later package is additive; no migration.

**D2 — Correct the `TTRPG_RULESET` wording rather than give it a consumer.**
Proposed answer: delete the §7.6 row and rewrite B.1/N.1 to name `build-ruleset`. Why: a
consumer would contradict REQ-395a's "no-argument invocation prints usage", and no build path
wants a path-list variable when the intake is already `slug=path`. Reversibility: restore one
table row and two sentences; a documentation-only revert.

**D3 — Admit one more synthetic build asset across the content boundary.**
Proposed answer: yes — amend `SANCTIONED_BUILD_PREFIXES` and the DECISIONS "Covered reference
package" bullet to two packages. Why: the boundary exists to keep commercial per-book assets
out; the Tin Lanterns fixture is synthetic and authored in Appendix B of this specification.
Overrule: keep one package and stop after step 10. Reversibility: one revert; no user-facing
artefact.

**D4 — One server boot per fixture, each with its own data directory.**
Proposed answer: yes. Why: a package installed for B would otherwise be visible to N and
change what N's `ruleset` records resolve to; per-fixture isolation also makes the follow-up
packages a one-field change. Cost: a second short server start. Reversibility: revert to one
boot.

**D5 — Map the fixture's `ruleset` token to the forward surfaces.**
Proposed answer: `action: "roll"` → `resolve_mechanic` (which forwards to `manage_ruleset
roll`) and `action: "search"` → `manage_ruleset`. Why: the host description steers table rolls
to `resolve_mechanic`, and both accept `slug` for a Novel-independent call (REQ-558).
Reversibility: revert the two mapping branches.

**D6 — Correct the B.3 responses to captured output.**
Proposed answer: yes, and bump B to v3. Why: REQ-277 makes a transcript that fails under a
conformant server a spec defect; the rendered `[OK] 1 result` and the two roll lines are not
emitted by any current surface. Reversibility: revert the fixture hunk.

**D7 — Keep the `check-fixture-emitter` gate key and file name.**
Proposed answer: yes; extend it to every emitter and say "fixture" means the B/N/X fixtures.
Why: renaming would touch the gate manifest, the generated AGENTS.md table, and
`check-gate-table` for no behavioural gain. Reversibility: rename in a later increment if the
name still misleads.

**D8 — Do not author X.3 or X.4 in this increment.**
Proposed answer: no. Why: X.2's MUST actions are `create_courtier` and `roll_gambit`; with no
creation surface and no court-intrigue package, an X.3 would assert responses nothing
produces — the failure mode REQ-277 exists to prevent. It is carried by D1's second bullet.
Reversibility: author it as soon as the capability and package exist.

**D9 — Name and regenerate the generated surfaces in dependency order.**
Proposed answer: yes; `holonovel.md` and `spec/build-phase-map.md` after the spec edits,
`spec/audit/req-coverage.md` after the tracking edits, then
`holonovel/src/generated/g7-attestation.ts` and the generated DECISIONS table after both, then
the ignored `holonovel/holonovel.md` copy. Why: the v1 close failed precisely because the last
surface was omitted; naming the order is cheaper than rediscovering it at the gate.
Reversibility: the surfaces are generated; re-running the steps restores them.

**D10 — Use B.1's real headings as index anchors.**
Proposed answer: yes (`Delvers`, `Roles`), not v1's invented `The Delver` and `The Lantern
Keeper`. Why: the durable parts must be re-derivable from the source block, and B.2's defect
list already records what B.1 does and does not define. Reversibility: the index is a durable
part; re-emitting updates the manifest hash, and the B.3 search output changes only if the
Pushing entry changes.

**D11 — Re-stamp into a v3 directory rather than re-posting v2.**
Proposed answer: yes. Why: v2 is stamped and immutable, and the dispatcher compares the plan
hash at handoff; the blocking condition was the artifact list, not the technical plan. A new
directory whose `## Files expected` names the three superseded v1 plan artifacts is the
smallest change that satisfies the planning check without editing v2. Cost: one extra plan
directory (three files) and the superseded v2 directory staying in place; no runtime or spec
impact. Reversibility: a later replan can supersede v3 the same way; plan directories are
inert once the increment commits.
