# Ruleset fixture emitter — Tin Lanterns, the `TTRPG_RULESET` correction, and a narrowed remainder

**Status:** plan, awaiting review
**Date:** 2026-11-28
**Card:** AIP task 38, "Ruleset fixture emitters, X.3, and the TTRPG_RULESET consumer (P2)"
**Roadmap:** retires `## Ruleset fixture emitters, X.3, and the TTRPG_RULESET consumer (P2)` and opens
`## Ruleset-defined creation workflow and the remaining fixture packages (P2)`
**Register:** resolves F-BNX-3; narrows F-BNX-1 and F-BNX-2 with new predicates
**Base:** `b00808db6b88b89b9fd9bfcd004537efbb8c40b5`
**Gate:** `npm run check:fast` (measured green at base: 50 passed, 0 failed)

## Context

The 2026-11-27 golden-replay increment built `holonovel/scripts/test-golden-replay.ts` and
dispositioned everything it could not replay. At base it reports, measured this session:

- Appendix B: 17 replayed, 8 `[ruleset-package]`, 1 `[ruleset-vocabulary]`.
- Appendix N: 21 replayed, 6 `[ruleset-package]`, 1 `[ruleset-vocabulary]`.
- Appendix X: no `### X.3` transcript at all.

Three findings were scheduled on that evidence (`spec/audit/review-register.md:3162-3182`):

1. **F-BNX-1** — no fixture emitter exists for B, N, or X. `scripts/ruleset-builds/` holds only
   `fixture/build-package.mjs`; the three slugs the card names do not exist.
2. **F-BNX-2** — Appendix X ends at X.2; REQ-277 cites X.3 prospectively.
3. **F-BNX-3** — `TTRPG_RULESET` is normative in §7.6 (`spec/04-runtime.md:132`) and named by
   B.1 (`spec/appendices-fixtures.md:140`) and N.1 (`:429`), but
   `grep -rn "process.env.TTRPG_RULESET\b" holonovel/src holonovel/scripts scripts` is empty. The
   runtime reads `TTRPG_RULESETS` (installed slugs, `holonovel/src/index.ts:2238`); the build reads
   `build-ruleset <slug>=<path>` (`scripts/build-ruleset.ts:150-200`).

Two facts decide the shape of this increment, and both were verified in the tree at base:

- **The `ruleset` records are replayable once a package exists.** B.3's three `ruleset` records are
  a GM-scoped table roll, a search, and a shared table roll. `manage_ruleset (action: roll)`
  enforces `badge_scope` and returns `[ERROR] [FORBIDDEN]` for a player on a GM table
  (`holonovel/src/index.ts:11498-11509`), and `resolve_mechanic (action: roll)` forwards to it
  (`:8753`). `manage_ruleset (action: search)` needs only an installed package and a query hit.
- **The creation chains are not replayable.** `create_delver` / `create_hero` / `create_courtier`
  and `roll_move` / `roll_heroic_feat` / `roll_gambit` cannot be expressed by a package: a
  ruleset-derived tool's `kind` is one of `lookup | search | roll | table | info`
  (`holonovel/src/rulesets.ts:86`), and the interactive creation workflow is host-hardcoded to the
  `character_creation` decision and the name/species/classes/ability_scores/skills/equipment steps
  (`holonovel/src/index.ts:4611-4640`, `:5287-5295`). No package can declare `create_delver`.
  This is a missing capability, not missing content, and it is scheduled by this plan rather than
  smuggled into a fixture-emitter card.

So this increment lands the first fixture package and makes its records replay, closes the
`TTRPG_RULESET` finding outright, and re-dispositions the creation-chain remainder against the
capability that actually blocks it.

## What changes

- One new covered ruleset package — `tin-lanterns`, the synthetic Appendix B fixture — has a
  committed deterministic emitter and committed durable parts, so a fresh clone re-emits it
  byte-identically (REQ-563) and `check-fixture-emitter` verifies it.
- The B.3 golden transcript replays three more records: its two table rolls and its search. The
  search record's rendered `[OK] 1 result` line is corrected to the payload the server actually
  emits (REQ-277). B.3 bumps to version 3 with a changelog naming REQ-032 and REQ-277.
- `TTRPG_RULESET` stops existing. §7.6 loses the row, B.1 and N.1 name `build-ruleset` as the
  build intake, and the runtime-never-reads-Markdown statement is explicit (REQ-389a, REQ-390).
- The Appendix X.3 transcript is not authored, and the captain-proton/court-intrigue emitters are
  not authored. Both are re-dispositioned onto a new ROADMAP item that names the missing
  ruleset-defined creation workflow, because inventing those transcripts would assert responses
  no surface can produce.
- The reference-server content boundary and the "exactly one covered package" decision are
  amended, once, to admit this one additional synthetic fixture.

## Files expected

- `docs/plans/2026-11-28-ruleset-fixture-emitter-tin-lanterns/plan.md`
- `docs/plans/2026-11-28-ruleset-fixture-emitter-tin-lanterns/tasks.md`
- `docs/plans/2026-11-28-ruleset-fixture-emitter-tin-lanterns/evidence.json`
- `docs/plans/2026-11-28-ruleset-fixture-emitter-tin-lanterns/aar.md`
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
- `spec/04-runtime.md`
- `spec/appendices-fixtures.md`
- `spec/audit/review-register.md`
- `holonovel/DECISIONS.md`
- `ROADMAP.md`
- `CHANGELOG.md`
- `holonovel.md`
- `README.md`
- `spec/audit/req-coverage.md`

## Steps

Each step names one verification command and its expected result. Steps 2–9 are one concern
(the covered package); steps 10–13 are the spec and tracking close-out. Run the steps in order.

**1. Record the baseline.** Already measured at base: `npm run check:fast` → `check:fast: PASS`
(50 passed, 0 failed), and `npm --prefix holonovel run test:golden-replay` → B 17/8/1, N 21/6/1,
`golden replay: PASS`.
*Verify:* `npm run check:fast 2>&1 | tail -3` → the trailing line is `check:fast: PASS`.

**2. Move the emitter CLI into the shared kit.** Add `runEmitterCli({ slug, name, repoRoot,
baselineDir, builtAt, argv })` to `scripts/lib/ruleset-build-kit.mjs`. It owns: `--help`
(usage to stdout, exit 0), `--check` (emit into a `mkdtemp` dir, compare all six `PACKAGE_FILES`
with `baselineDir`, print `PASS: <slug> package is current (6 files)` or the drifted file names +
the remedy line, exit 1 on drift), and the emit path (`HOLONOVEL_BUILD_TIMESTAMP ??= builtAt`, then
`emitFromBaseline`). It keeps exit codes 0/1/2 and rejects unknown flags through `parseBuildArgs`.
Rewrite `scripts/ruleset-builds/fixture/build-package.mjs` as a header + three-line call; behaviour
and byte output must not change.
*Verify:* `node scripts/ruleset-builds/fixture/build-package.mjs --check && git diff --exit-code -- holonovel/testdata/rulesets/fixture`
→ prints `PASS: fixture package is current (6 files)` and exits 0.

**3. Author the Tin Lanterns durable parts.** Create the five parts under
`holonovel/testdata/rulesets/tin-lanterns/` from the B.1 source block only. Required shape:

- `index.json` — nine entries, in this order, every `source_file` `"tin_lanterns.md"`:
  `tin-lanterns-dice` (anchor `Dice`, category `concepts`, HIGH), `tin-lanterns-delver`
  (`The Delver`), `tin-lanterns-knacks` (`Knacks`, category `tables`, HIGH),
  `tin-lanterns-undermarsh-encounters` (`Undermarsh Encounters`, category `tables`,
  `badge_scope: "game_master"`), `tin-lanterns-pushing` (`Pushing`, category `concepts`,
  confidence `LOW`, content that opens `Pushing: a delver may push a failed roll…` and records the
  contradiction with `Dice`), `tin-lanterns-conditions` (`Conditions`), `tin-lanterns-dangers`
  (`Dangers`), `tin-lanterns-confrontations` (`Confrontations`), `tin-lanterns-lantern-keeper`
  (`The Lantern Keeper`). Entry 1 must be the search target for the replay's derived argument.
- `model.json` — `info.core_mechanic` (name `Dice`, the 2d6+stat rule), `concepts` for Grit/Nerve/
  Wits, `conditions` for Shaken and Bleeding, `moves.delve`, the six `knacks`, `resolution`, `roles`,
  and `generation_tables` with **`knacks` first**:
  `knacks` = `{ name: "Knacks", dice_expression: "1d6", ranges: [1..6 → each knack, in B.1 order] }`;
  `undermarsh-encounters` = `{ name: "Undermarsh Encounters", dice_expression: "2d6",
  ranges: 2 / 3-5 / 6-8 / 9-11 / 12 per B.1, badge_scope: "game_master" }`. A `dice_expression`
  table with no matching range returns `[WARNING]`, not the `[OK]` the transcript asserts
  (`holonovel/src/index.ts:11510-11513`), so the ranges must cover the whole die.
- `tools.json` — three tools, already carrying the surfaces `surfaceFor` produces and with
  descriptions that do not contain the `sanitizeReadOnlyDescription` phrases:
  `core_mechanic` (kind `info`, group `table`, phases `none,setup,scene,closed`),
  `search_rules` (kind `search`, group `lookup`, all six phases, required `query`),
  `knacks_table` (kind `table`, `collection: "generation_tables"`, group `lookup`, all six phases).
  Descriptions follow the `goodParts` three-clause shape in
  `holonovel/scripts/test-ruleset-gates.ts:100-115`.
- `resources.json` and `prompts.json` — `[]`.

Add `scripts/ruleset-builds/tin-lanterns/build-package.mjs`: the same header discipline
(`[build tool]`, shebang, exit codes), `slug: "tin-lanterns"`, name
`"Tin Lanterns Fixture"`, `builtAt: "2026-11-28T00:00:00.000Z"`, and a call to `runEmitterCli`.
*Verify:* `node scripts/ruleset-builds/tin-lanterns/build-package.mjs --out holonovel/testdata/rulesets/tin-lanterns --no-backup`
→ exits 0 with `Wrote 6 files` and no `package gates failed` block.

**4. Prove the emitter is deterministic.** Re-emit to a second directory and compare.
*Verify:* `node scripts/ruleset-builds/tin-lanterns/build-package.mjs --out /tmp/tin-a --no-backup >/dev/null && node scripts/ruleset-builds/tin-lanterns/build-package.mjs --out /tmp/tin-b --no-backup >/dev/null && diff -r /tmp/tin-a /tmp/tin-b`
→ no output, exit 0.

**5. Red test — the committed package cannot drift from its parts.** Tamper the emitted manifest
(not a part) and confirm the freshness check catches it, then restore.
*Verify:* `cp holonovel/testdata/rulesets/tin-lanterns/manifest.json /tmp/tin-manifest.bak && node -e 'const f="holonovel/testdata/rulesets/tin-lanterns/manifest.json";const j=require("./"+f);j.content_hash="0".repeat(64);require("fs").writeFileSync(f,JSON.stringify(j,null,2)+"\n")' && node scripts/ruleset-builds/tin-lanterns/build-package.mjs --check; echo "check=$?"; cp /tmp/tin-manifest.bak holonovel/testdata/rulesets/tin-lanterns/manifest.json && node scripts/ruleset-builds/tin-lanterns/build-package.mjs --check`
→ the first check prints `check-fixture-emitter: committed package is stale: manifest.json` and
`check=1`; the restored check prints `PASS: tin-lanterns package is current (6 files)`.

**6. Generalize the freshness gate.** Rewrite `scripts/check-fixture-emitter.ts` to enumerate every
directory under `scripts/ruleset-builds/` that carries `build-package.mjs`, run `--check` for each,
and require a bijection with the directories under `holonovel/testdata/rulesets/` (a package with
no emitter, or an emitter with no package, is an exit-1 finding). Keep the gate key and file name:
"fixture" now denotes the Appendix B/N/X fixtures, not one directory.
*Verify:* `npm run check-fixture-emitter` → one `PASS: <slug> package is current (6 files)` per
package and a trailing `PASS: 2 emitted package(s) current`.

**7. Sanction the one additional build asset.** In `scripts/check-reference-server-cleanliness.ts`
add `scripts/ruleset-builds/tin-lanterns/` to `SANCTIONED_BUILD_PREFIXES` and update the header
comment to say the sanctioned set is the synthetic Appendix B/N/X fixtures. In `.gitignore` add
`!scripts/ruleset-builds/tin-lanterns/` after the fixture exception. In `scripts/version-bump.ts`
replace the single fixture re-emit with a loop over the same emitter list, emitting each to
`holonovel/testdata/rulesets/<slug>`.
*Verify:* `npm run check-reference-server-cleanliness && git check-ignore -q scripts/ruleset-builds/tin-lanterns/build-package.mjs; echo "ignore=$?"`
→ `PASS: reference server carries no unsanctioned ruleset content` and `ignore=1` (not ignored).

**8. Install the package into the replay harness.** In `holonovel/scripts/test-golden-replay.ts`:
add `package?: { slug: string; partsDir: string }` to `Fixture`; set it for B only
(`slug: "tin-lanterns"`, `partsDir` under `holonovel/testdata/rulesets/`); add a helper that copies
the six files into `<dataDir>/rulesets/<slug>/` before boot (the layout
`holonovel/scripts/test-ruleset-nonovel.ts:115-120` uses); move the single boot into the fixture
loop so each fixture gets its own temp data dir and client; add `classify(rec, hasPackage)` so a
`ruleset` record with a declared package is replayable even though it carries the
`[ruleset-package]` marker (check the package override **after** the marker override); add
`case "ruleset"` to `mapCall` — `action: "roll"` → `resolve_mechanic` (forwarding `slug`),
`action: "search"` → `manage_ruleset` (forwarding `slug`), anything else throws; and assert
`res.isError === false` for a replayed record whose `expected` is `null`.
*Verify:* `npm --prefix holonovel run test:golden-replay -- --fixture n`
→ `Appendix N: replayed 21, [ruleset-package] 6, [ruleset-vocabulary] 1` and PASS (no regression).

**9. Capture and correct B.3.** Run the capture pass and paste its real output over the three
`ruleset` records in B.3; delete their `# [ruleset-package] … REQ gap` comment lines; replace the
stale `[OK] 1 result` search render with the captured `manage_ruleset` payload; bump the B fixture
comment at `spec/appendices-fixtures.md:37` to version 3 with a changelog naming REQ-032 and
REQ-277; update the B.3 preamble sentence to say which records replay and which remain
dispositioned. Do not change any other B record.
*Verify:* `npm --prefix holonovel run test:golden-replay -- --fixture b`
→ `Appendix B: replayed 20, [ruleset-package] 5, [ruleset-vocabulary] 1` and PASS.

**10. Remove `TTRPG_RULESET`.** Delete its row from the §7.6 table in `spec/04-runtime.md`. In
`spec/appendices-fixtures.md`, replace B.1's `Both files are provided via TTRPG_RULESET as
comma-separated paths.` with: `G2 supplies both files as the build intake —
build-ruleset tin-lanterns=<dir> (REQ-395a) — and loads the emitted package; the runtime host
never reads ruleset Markdown (REQ-389a, REQ-390).` Replace N.1's `Each file is provided via
TTRPG_RULESET as comma-separated paths.` with the captain-proton equivalent. Change nothing else.
*Verify:* `npm run assemble && ! grep -rn "TTRPG_RULESET\b" spec holonovel.md`
→ exits 0 with no output (the remaining `TTRPG_RULESETS` and `TTRPG_RULESET_DIRS` do not match
`\b` after `TTRPG_RULESET`).

**11. Close the tracking surfaces.** In `holonovel/DECISIONS.md`: amend the
`### Covered reference package — 2026-11-10` decision to name two covered packages (the `fixture`
package and the synthetic Appendix B `tin-lanterns` package), and update the
`### G2 B/N/X replay readiness and coverage gaps — 2026-11-27` block to the measured counts
(B 20/5/1), the new spec hash from `npx tsx scripts/spec-hash.ts`, and the narrowed gap statement.
In `ROADMAP.md`, replace the whole `## Ruleset fixture emitters, X.3, and the TTRPG_RULESET
consumer (P2)` section with the two-bullet capability section given in Decisions D1. In
`spec/audit/review-register.md`: delete F-BNX-3 from `## Scheduled-roadmap` and add a dated
`## Resolved — 2026-11-28 ruleset fixture emitter` entry with its predicate; rewrite F-BNX-1 and
F-BNX-2 to the new predicates and point both at the new ROADMAP title.
*Verify:* `npm run check-roadmap && npm run check-registers && npx tsx scripts/check-traceability.ts`
→ all three exit 0.

**12. Refresh the derived markers.** Regenerate the README `@spec:` markers and the coverage
register, since the assembled spec changed.
*Verify:* `npm run refresh-properties && npm run validate -- --write-register && npm run check-markers`
→ `check-markers` exits 0.

**13. Full close-out gate.** Add the `CHANGELOG.md` entry (date-stamped heading; bullets for the
package, the fixture correction, the environment-variable removal, and the disposition), then run
the card gate and the replay explicitly.
*Verify:* `npm run assemble && npm run check:fast && npm --prefix holonovel run test:golden-replay`
→ `check:fast: PASS` and `golden replay: PASS` with the counts in the Done-bar.

## Done-bar

**Done bar:** the checks below pass on one tree and the three close items are recorded in the
register, the roadmap, and DECISIONS.

Must pass:

- `npm run check:fast` → `check:fast: PASS`, 50 passed, 0 failed.
- `npm --prefix holonovel run test:golden-replay` → B `replayed 20, [ruleset-package] 5,
  [ruleset-vocabulary] 1`; N `replayed 21, [ruleset-package] 6, [ruleset-vocabulary] 1`; PASS.
- `npm run check-fixture-emitter` → 2 packages current.
- `node scripts/ruleset-builds/tin-lanterns/build-package.mjs --check` → current.
- `grep -rn "TTRPG_RULESET\b" spec holonovel.md` → no matches.
- `npm run check-roadmap`, `npm run check-registers`, `npm run check-anchors` → exit 0.

Must close:

- F-BNX-3 moves to `Resolved` with its grep predicate.
- F-BNX-1 and F-BNX-2 stay `Scheduled-roadmap` with predicates naming the missing creation
  workflow and the new ROADMAP title.
- The roadmap section is retired and the capability section replaces it.
- `docs/plans/2026-11-28-ruleset-fixture-emitter-tin-lanterns/aar.md` exists with a
  `LOOP PAUSED` or `LOOP OPEN` terminal token.

Out of scope for this card, and stated as such in the AAR: captain-proton and court-intrigue
emitters, and the X.3/X.4 transcript.

## Risks and case-against

- **A package gate refuses the new package.** `emitFromBaseline` runs `check-ruleset-package`,
  `check-ruleset-model`, and `test-ruleset-nonovel --package` before writing, so a malformed part
  fails loudly (the desired behaviour). Guard: author the parts to the `goodParts` shape and run
  the emitter at step 3 before wiring the harness; a refusal names the tool or entry.
- **The freshness red test is vacuous for parts.** `--check` re-emits from the same committed
  parts, so editing a part cannot drift; it catches a stale manifest (host version, package format,
  hand edit) and any change in emitter logic. That is exactly the class the fixture package already
  has, and step 5 exercises it on a different object.
- **The governance amendment is rejected.** The reference-server boundary deliberately allowed one
  package. If the operator rejects a second, the fallback is to drop steps 2–9 and land only the
  wording correction and the re-disposition; the card would then be Blocked on the emitter half
  rather than half-done. This is the one decision worth overruling early.
- **N regresses when B gains a package.** Guard: per-fixture data directories and step 8's
  `--fixture n` check; N has no package and its six records must stay skipped.
- **The corrected search record asserts nothing.** A JSON payload has no bracket prefix, so the
  record's only assertion is `isError === false`. That is weaker than the old (never-true) render,
  but honest; the dependency-failure guard still catches a `[NOT_FOUND]` body.
- **Spec edits shift anchors and markers.** Guard: `check-anchors` after step 10, `fix-anchors` if
  it reports drift, and `check-markers` after step 12.
- **`check:fast` gets slower.** The second emitter runs three package gates including a short server
  boot; measured expectation is +10–15 s. No gate count changes.
- **Case against doing this at all.** The card asks for three emitters; this plan lands one, and
  that one moves only the `[ruleset-package]` records the current surface can serve. The argument
  for it: it closes F-BNX-3 outright, proves the emitter pattern end-to-end (emitter, parts,
  freshness gate, governance, install, replay), corrects a stale fixture assertion, and turns the
  remaining work into a named capability instead of a repeat of "no emitter exists".

Rollback: revert the increment's single commit (`git revert <sha>`) and delete nothing by hand; the
package directory, emitter, gate allowance, fixture bump, and tracking edits are all in that one
commit. Cost: 1 (fully reversible, no user data, no installed-package migration).

## Decisions

**D1 — Land `tin-lanterns` now; schedule the other two fixtures behind the capability.**
Proposed answer: land one package and replace the ROADMAP section with
`## Ruleset-defined creation workflow and the remaining fixture packages (P2)`, whose bullets are
(1) add a ruleset-declared interactive creation surface under REQ-042 so a package can express
`create_delver`/`create_hero`/`create_courtier` with its own decision ids, and (2) then author the
captain-proton and court-intrigue packages plus X.3/X.4 from the tin-lanterns pattern, with
`**Trigger:** the next change to the ruleset tool-kind taxonomy (REQ-379) or to a fixture
transcript`. Why: the creation chains and `roll_*` records cannot replay without (1), so authoring
the other two packages now would still leave every `create_*` record skipped. Overrule: author all
three in this increment, at a cost of two to three sessions. Reversibility: a later package is
additive; no migration.

**D2 — Correct the `TTRPG_RULESET` wording rather than give it a consumer.**
Proposed answer: delete the §7.6 row and rewrite B.1/N.1 to name `build-ruleset`. Why: a consumer
would contradict REQ-395a's "no-argument invocation prints usage", and no build path wants a
path-list variable when the intake is already `slug=path`. Reversibility: restore one table row and
two sentences; a documentation-only revert.

**D3 — Admit one more synthetic build asset across the content boundary.**
Proposed answer: yes — amend `SANCTIONED_BUILD_PREFIXES` and the DECISIONS "Covered reference
package" bullet to two packages. Why: the boundary exists to keep commercial per-book assets out;
the Tin Lanterns fixture is synthetic and authored in Appendix B of this specification. Overrule:
keep one package and stop after step 10. Reversibility: one revert; no user-facing artefact.

**D4 — One server boot per fixture, each with its own data directory.**
Proposed answer: yes. Why: a package installed for B would otherwise be visible to N and change
what N's `ruleset` records resolve to; per-fixture isolation also makes the follow-up packages a
one-field change. Cost: a second short server start. Reversibility: revert to one boot.

**D5 — Map the fixture's `ruleset` token to the forward surfaces.**
Proposed answer: `action: "roll"` → `resolve_mechanic` (which forwards to `manage_ruleset roll`) and
`action: "search"` → `manage_ruleset`. Why: the host description steers table rolls to
`resolve_mechanic`, and both accept `slug` for a Novel-independent call (REQ-558). Reversibility:
revert the two mapping branches.

**D6 — Correct the B.3 search response to captured output.**
Proposed answer: yes, and bump B to v3. Why: REQ-277 makes a transcript that fails under a
conformant server a spec defect; the rendered `[OK] 1 result` line is not emitted by any current
surface. Reversibility: revert the fixture hunk.

**D7 — Keep the `check-fixture-emitter` gate key and file name.**
Proposed answer: yes; extend it to every emitter and say "fixture" means the B/N/X fixtures. Why:
renaming would touch the gate manifest, the generated AGENTS.md table, and `check-gate-table` for
no behavioural gain. Reversibility: rename in a later increment if the name still misleads.

**D8 — Do not author X.3 or X.4 in this increment.**
Proposed answer: no. Why: X.2's MUST actions are `create_courtier` and `roll_gambit`; with no
creation surface and no court-intrigue package, an X.3 would assert responses nothing produces —
the failure mode REQ-277 exists to prevent. It is carried by D1's second bullet. Reversibility:
author it as soon as the capability and package exist.
