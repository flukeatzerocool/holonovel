# Plan — I9: auto-accept policy

**Status:** executing · **Date:** 2026-11-29 · **Kind:** planned · **Depth:** standard
**Program:** `../2026-11-29-unpushed-delta-review-i0/program.md` (I9 slice)
**Finding:** A-2 — the auto-accept path is undocumented and unexercised.
**Rollback cost:** 0 (docs + a harness test; no live card)

**Done bar:** the runbook states the exact eligibility predicate, the
manual-default policy, the single-card pilot, and the rollback; the harness has
a focused predicate test; no live board card changes; `check:fast` remains
52/52 and the harness suite is green.

## Context

The design already implements `autoAcceptAllowed` (`v-tests`/`v-register`/
`v-build` + `blast-low`/`blast-med` + no `cp-`), but the 2026-11-28 import
labelled every card `v-manual`, so the path never ran and the runbook never
told an operator how to opt in. I9 documents the policy and tests the
predicate; it does not flip the default or touch a live card.

## Steps

1. Add the auto-accept policy section to `docs/roadmap-automation.md`:
   predicate table, manual default, one-card pilot, sampled audit, rollback.
2. Add `test/auto-accept.test.ts` to the harness: 7 cases covering the three
   eligible verifier labels, `v-manual`, missing blast, `cp-`, and `blast-high`.
3. Run harness `npm test` and `npm run typecheck`.
4. Run `check:fast` (52/52); no live board card is created or changed.
5. Write `aar.md`; close with `session:close --single`.

## Files expected

- `docs/roadmap-automation.md`
- `/home/fluke/Vikunja/harness/test/auto-accept.test.ts` (new, external)
- `docs/plans/2026-11-29-unpushed-delta-review-i9/plan.md`
- `docs/plans/2026-11-29-unpushed-delta-review-i9/tasks.md`
- `docs/plans/2026-11-29-unpushed-delta-review-i9/aar.md`

## Verification

| Step | Command | Expected |
|---|---|---|
| 2 | harness `npm test` | 149/149 |
| 2 | harness `npm run typecheck` | exit 0 |
| 4 | `npm run check:fast` | 52/52 PASS |
| 4 | board state | no card created or changed |

## Risks and rollback

- **The policy is read as a blanket auto-accept.** Guard: the manual default is
  stated first; the pilot is one card; `v-manual` rollback is named.
- **A live card changes.** Guard: no board mutation in this increment; the test
  uses a synthetic task.
- **Predicate drift.** Guard: the test asserts every branch of
  `autoAcceptAllowed`.

## Decisions

1. **Keep manual acceptance as the default.** *Rejected:* flip the import to
   auto. Why: the 2026-11-28 batch was manual for a reason and the 70% target is
   a goal, not a mandate. **Chosen: manual default + one-card pilot.**
2. **Test the predicate, not a live card.** *Rejected:* create a board probe.
   Why: the policy can be proven with the synthetic task; no external state is
   needed. **Chosen: harness unit test.**
3. **Document the rollback as a label change.** *Rejected:* delete the card.
   Why: relabeling preserves the audit trail. **Chosen: `v-manual` rollback.**
