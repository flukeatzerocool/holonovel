# Tasks — state-claim fidelity

Dependency-ordered. `[I0]` … `[I8]` is the increment that owns the task. A task is done when its
verification line is green; an increment is done when every task in it is done.

## Preflight (before I0)

- T1 — Read the project decision record (`AGENTS.md`, `docs/plans/README.md`,
  `holonovel/DECISIONS.md` status sections) and confirm the standing rulings named in the plan's
  Decision Brief still hold. Record any that changed in the AAR stub.
  Verify: the rulings list in the plan matches the decision record; a changed ruling is recorded.
- T2 — Record the increment-zero baseline: `npm run status`, `npm run check:fast`,
  `npm run test:all`. Capture the pass counts.
  Verify: three commands exit 0; the counts are pasted into the AAR stub's Session performance
  section. A red baseline is fixed first as its own commit, never folded into I0.

## I0 — Contract and baseline (spec only)

- T3 — Draft REQ-196h after REQ-196g in `spec/02-requirements.md`. Measure the body: under 800
  characters, at most 8 sentences, one paragraph, ends `_Check:_ T802.` Record the measured count.
  Add the *claim class* terminology row to `spec/01a-constitution.md`.
  Verify: `npm run validate:sdd` accepts the shape; the measured count is written in the AAR.
- T4 — Add the REQ-196h row to Appendix E and T802 to Appendix T in
  `spec/appendices-reference.md`. Confirm the §5.10 section-map row needs no change (196h falls
  inside 195–202); update it only if `validate:sdd` asks.
  Verify: `npm run check-req-index` passes without `--write` after regeneration.
- T5 — Widen F9 in `spec/01-foundations.md:306` to cover mutate-then-refuse and a read surface
  reporting an unpersisted change; cite REQ-196h, W.6–W.8, T802.
  Verify: the fault-tree entry and the table row agree; `validate` finds no dead citation.
- T6 — Regenerate the bookkeeping: `npm run assemble`, `npm run validate -- --write-register`,
  `npm run check-req-index -- --write`, the G7 attestation generator, and `npm run build-order`
  if a fingerprint section moved. Add the temporary REQ-196h/T802 `server-drill` row to
  `spec/audit/evidence-linkage-baseline.json`, with evidence naming the I1 scene test and the I2
  claim-class test.
  Verify: `npm run check:fast` prints `check:fast: PASS`; the G7 gate is green; the spec copy is
  current; `validate` reports zero errors.
- T7 — Create `docs/plans/2026-11-29-state-claim-fidelity/aar.md` with a `LOOP OPEN` banner and
  the required Session performance heading; do not claim an outcome.
  Verify: `scripts/check-loop-artifacts.ts --lenient` reports no error for this increment.
- T8 — Commit I0: spec, registers, plan, tasks, AAR stub, `CHANGELOG.md` heading. Run
  `npm run assemble && npm run check:fast` immediately before the commit.
  Verify: the commit contains only the paths in `## Files expected`; `check:fast: PASS`.

## I1 — Scene transition plan

- T9 — Red test first: add `holonovel/scripts/test-scene-transition.ts` asserting that an invalid
  scene type and an invalid waypoint leave description, history, location, and appearances
  unchanged after the next save, that a valid set persists every panel, and that the audit entry
  is present after re-reading the save. The script carries the `#!/usr/bin/env npx tsx` shebang
  and a `[gate]` header. Run it on the pre-fix tree; it must fail by name.
  Verify: the harness prints the failing predicate; the output is quoted in the AAR.
- T10 — Add `holonovel/src/core/scene-transition.ts` with `buildSceneTransitionPlan`,
  `applySceneTransition`, `renderSceneTransition`, and the plan type. All validation lives in
  `build`; `apply` mutates the scene panels only and takes no ports. The transition side effects
  stay in `holonovel/src/index.ts` after apply, in the existing order (countdowns, reactivity,
  discoveries, faction autonomy, pacing reset, social-cast clear, story moment, relationship
  marker maps).
  Verify: `npm run typecheck`; the module imports no tool handler and no index-local state.
- T11 — Rewrite the `set` case in `holonovel/src/index.ts` to build → validate → snapshot → apply
  → `recordMutation` → `recordEvent` → `audit` → `saveNovel` → render → `ok`. The audit entry
  must be in the saved Novel before the reply is built.
  Verify: the red test passes; `test:workflow` and `test:narrative` pass.
- T12 — Add W.6 to `spec/appendices-fixtures.md` (six rows) and extend
  `holonovel/scripts/test-appendix-w.ts` with the shared six-cell row reader (the existing W.5
  five-cell shape stays valid) and the W.6 replay. Increment the fixture changelog.
  Verify: `npm --prefix holonovel run test:appendix-w` prints the W.6 row count; all rows green.
- T13 — Mutation checks: swap apply before validate, and move audit after save, each in a scratch
  copy; confirm W.6 fails by name; restore.
  Verify: each failure names the row and predicate; the restored tree is green.
- T14 — Register the new harness in `holonovel/scripts/run-test-suite.ts` and
  `holonovel/package.json`; run `test:all`. Remove the temporary REQ-196h/T802 linkage-baseline
  row now that the scene test carries T802.
  Verify: 58+ commands pass; the new harness appears in the suite list; `validate` stays green.
- T15 — Commit I1 with its `CHANGELOG.md` heading.
  Verify: `check:fast: PASS`; `test:all` green; reverted anchors repaired if `check-anchors`
  reports a move.

## I2 — Claim classes and base capabilities

- T16 — Existing-check discovery: grep for a checker over the claim-class finding class
  (`action-conflicts.ts`, `check-traceability`, `test-appendix-w`, `test-tool-surface`). Record
  the result; extend an existing checker if one covers it.
  Verify: the search result is recorded in the AAR; no duplicate gate is added.
- T17 — Dry run: enumerate every host action from the live schemas and classify it in the code
  declaration. The declaration is authoritative; `spec/audit/claim-class-baseline.json` holds
  exceptions only, each with a reason. Stop and ask if the list exceeds 120 entries.
  Verify: no exception lacks a reason; the count is recorded.
- T18 — Add `holonovel/src/core/claim-classes.ts` with the declaration, `claimClassFor`, and the
  ruleset kind derivation. Add `spec_health.claim_classes` to the health handler in
  `holonovel/src/index.ts` with `{novel, server, session, none, unclassified}`.
  Verify: `manage_diagnostics (action: health)` reports the five counts; `test:tool-surface`
  passes.
- T19 — Add `holonovel/scripts/test-claim-classes.ts`: enumerate actions from live schemas,
  assert every action is declared, and assert the package kind derivation. The script carries the
  shebang and `[gate]` header. Wire it into the suite.
  Verify: removing one declaration fails by name; adding a simulated action fails; the green run
  prints the counts.
- T20 — Fix `fate_stress (op: mark)` to refuse a mark with no track and no consequence *before*
  the zero-entry is created at `holonovel/src/index.ts:8051`, naming the valid tracks. Add the row
  to `holonovel/scripts/test-fate.ts`, asserting the entity's stress entry is absent after the
  refusal.
  Verify: the refusal is `[ERROR] [INVALID_INPUT]` with a corrective action; the pre-fix tree
  returned `[OK]`.
- T21 — Add W.7 (eight to ten rows across Fate, Ironsworn, Forged) and replay it in
  `holonovel/scripts/test-appendix-w.ts`.
  Verify: W.7 green; the mutation check (report the input value instead of the stored value)
  fails by name.
- T22 — Commit I2 with its `CHANGELOG.md` heading. Run the tool-definition sequence when a
  description changed: `check-tool-definitions-sync` (regenerate on drift) → `surface-budget
  --write` if the footprint moved → refresh the DECISIONS action/token counts.
  Verify: `check:fast: PASS`; `test:all` green; `check-tool-definitions-sync` green.

## I3 — Narrative-intent verbs

- T23 — Add a `NarrativeIntent` type and `resolveNarrativeIntent` / `applyNarrativeIntent` /
  `renderNarrativeIntent` beside `handleNarrativeVerb` in `holonovel/src/tools/world-model.ts`.
  The resolver has the Novel, entity, and room, and returns the resolved actor, target, thing, and
  topic. Do not edit `holonovel/src/world/parser.ts`; it has no NPC or entity surface and the
  verbs are intercepted before dispatch at `world-model.ts:559`.
- T24 — Rewrite `handleNarrativeVerb` to apply the resolved intent and render from the resolved
  objects; `give` to an absent NPC does not transfer or claim a transfer.
  Verify: `test:narrative` rows for the five verbs, including the absent-NPC case.
- T25 — Add the five W.6 rows and replay them; extend `test:narrative` with the red case first.
  Verify: the pre-fix absent-NPC row fails; the post-fix row passes; W.6 green.
- T26 — Commit I3 with its `CHANGELOG.md` heading.
  Verify: `check:fast: PASS`; `test:all` green.

## I4 — Turn and story-record coupling

- T27 — Red rows first in `holonovel/scripts/test-workflow.ts`: record without a handle refuses;
  record with a handle consumes it; an unrecorded turn surfaces at close; a reused handle refuses.
- T28 — Implement the open-turn marker in the existing session-scoped `turnHandles` map, require
  the handle in `manage_story (action: record)`, and surface `[unrecorded-turn]` in `recap` and
  `close_session` (warn by default). The marker is not persisted; after a restart there is no
  open turn, and the behavior is documented.
- T29 — Amend REQ-574 (`spec/02-requirements.md:1081`) so the handle is required and its
  acceptance criterion asserts the refusal, and amend T667
  (`spec/appendices-reference.md:2178`) to match. Update
  `holonovel/scripts/test-surface-guards.ts:138` to the new contract. Add the W.6 row.
  Verify: `test:workflow` rows green; T667 green; the close warning is asserted; no existing
  workflow row regresses.
- T30 — Commit I4 with its `CHANGELOG.md` heading. Run the tool-definition sequence for the
  `take_turn` and `manage_story` description edits.
  Verify: `check:fast: PASS`; `test:all` green; `check-tool-definitions-sync` green.

## I5 — Package claim class and committed-entity reporting

- T31 — Red row first in `holonovel/scripts/test-ruleset-gates.ts`: a declared create whose
  grant is clamped or defaulted must report the stored value, not the input.
- T32 — Make the created roster entry available to the caller in `holonovel/src/core/state.ts`
  (return the entry from `createRosterEntity` or add `getRosterEntry(id)`), then render the create
  reply from that entry in `holonovel/src/index.ts:15515`; keep the existing commit order.
- T33 — Derive the package class from `schema.kind` in `holonovel/src/tools/ruleset-surface.ts`
  (`lookup`/`search`/`info`/`table`/`roll` → `none`; `create` → `server`, plus `novel` on the
  drain) and add the package entries to the claim declaration.
- T34 — Add W.8 rows using the Tin Lanterns fixture and replay them.
  Verify: W.8 green; the class derivation test covers all five kinds; the red row is green.
- T35 — Commit I5 with its `CHANGELOG.md` heading. Run the tool-definition sequence if the create
  tool description changed.
  Verify: `check:fast: PASS`; `test:all` green.

## I6 — Temporal commit for pacing autonomy

- T36 — Red row first: force a firing pacing window, render the briefing, simulate a restart, and
  assert the advanced clocks and suggestions persist.
- T37 — Make `triggerPacingAutonomy` return a plan; commit and save it before the briefing
  renders; keep the once-per-window guard.
- T38 — Add the W.6 row; assert the restart does not re-fire the same window.
  Verify: the red row fails pre-fix and passes post-fix; W.6 green.
- T39 — Commit I6 with its `CHANGELOG.md` heading.
  Verify: `check:fast: PASS`; `test:all` green.

## I7 — Observability polish

- T40 — Red rows first: undo names the mutation reversed; the close lists uncommitted rolls.
- T41 — Implement both in `holonovel/src/index.ts`; choose the assertion home
  (`test-output-contracts.ts` or `test-workflow.ts`).
  Verify: both rows green; no output-contract row regresses.
- T42 — Commit I7 with its `CHANGELOG.md` heading.
  Verify: `check:fast: PASS`; `test:all` green.

## I8 — Extended-verb contract, deferred

- T43 — Add the roadmap bullet with the required contract (declared `stateClaiming`, effect-
  carrying verbs, W.5 completeness extended to package verbs). Cite REQ-196h and REQ-283b.
  Verify: `npm run check-roadmap` passes; `npm run check-gate-table` is unaffected.
- T44 — Commit I8 with its `CHANGELOG.md` heading.
  Verify: `check:fast: PASS`.

## Programme close

- T45 — Run the full `npm run check`, `npm run test:all`, and `npm run check-conformance`. Record
  the counts against the T2 baseline.
- T46 — Rewrite `aar.md` to `LOOP PAUSED` with every finding dispositioned; ensure exactly one
  terminal token remains; add the `## Changelog entry` block.
- T47 — Run `npm run session:close -- --increment 2026-11-29-state-claim-fidelity`. If the
  session crossed midnight, pass `--date` and `--increment` explicitly.
  Verify: the close commits the final increment; the fast gate is green; the commit subject
  matches the final `CHANGELOG.md` heading.

## Deferred, not tasks in this programme

- Building the extended verb tier (roadmap only).
- Prose/guidance agreement, a universal effect union, a server-wide `[OK]`-implies-delta oracle.
- Rewriting the base rulesets; they are gated, not converted.
