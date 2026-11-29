# Plan — I1: specification and drift review

**Status:** executing · **Date:** 2026-11-29 · **Kind:** review · **Depth:** standard
**Program:** `../2026-11-29-unpushed-delta-review-i0/program.md` (I1 slice)
**Rollback cost:** 0 (read-only review; no source edit)

**Done bar:** all seven C1 paths are reviewed in delta mode, the eight
spec-review dimensions are scored, every finding has a stable `F-UD-S<n>` /
`SR-<n>` ID and a `spec:line` predicate, the drift report covers the changed
claims against `holonovel/src`, `holonovel/scripts`, and `holonovel/testdata`,
and no source file changes.

## Context

The unpushed delta changes seven specification surfaces: F9 in
`01-foundations.md`, REQ-040a and the new REQ-042g/REQ-196g in
`02-requirements.md`, the `TTRPG_RULESET` row removal in `04-runtime.md`, the
REQ/test index rows in `appendices-reference.md`, the B/N/X/W transcripts in
`appendices-fixtures.md`, the phase-map hash, and the assembled `holonovel.md`.
The review record is the input to I5's remediation manifest; it does not fix
anything.

## Steps

1. Run `spec-review` in delta mode over the seven C1 paths. Score all eight
   dimensions; every finding gets `F-UD-S<n>` (alias `SR-<n>`), a `spec:line`,
   a severity, and a standard criterion.
2. Run `drift-report` over the changed claims against `holonovel/src`,
   `holonovel/scripts`, and `holonovel/testdata`; record `doc:line → code:line`
   rows and a class per claim.
3. Run `npm run validate:sdd`, `npm run check-req-index`, and
   `npm run check-anchors`; record the tokens and warning counts.
4. Check the two new REQ bodies against the 800-byte cap with
   `extractReqBodies`; record the byte counts.
5. Check the bare `TTRPG_RULESET` variable is absent (word boundary); record
   the command and result.
6. Write `review.md` with the spec-review report, the drift table, the focused
   gate results, and the finding index.
7. Write `aar.md`; end `LOOP OPEN` until I5 disposes the findings.
8. Commit the review artifacts with a scoped path list; do not use
   `session:close` while the AAR is `LOOP OPEN`.

## Files expected

- `docs/plans/2026-11-29-unpushed-delta-review-i1/plan.md`
- `docs/plans/2026-11-29-unpushed-delta-review-i1/tasks.md`
- `docs/plans/2026-11-29-unpushed-delta-review-i1/review.md`
- `docs/plans/2026-11-29-unpushed-delta-review-i1/aar.md`

## Verification

| Step | Command | Expected |
|---|---|---|
| 1 | spec-review delta report | 8/8 dimensions scored; 0 Critical |
| 2 | drift-report | every changed claim classified |
| 3 | `npm run validate:sdd` | 0 errors; warnings recorded |
| 3 | `npm run check-req-index` | rows current |
| 3 | `npm run check-anchors` | predicates current |
| 4 | `extractReqBodies` | each new body ≤800 bytes |
| 5 | `grep -rn 'TTRPG_RULESET\b' spec holonovel.md` | no match |
| 6 | `review.md` | every finding has a predicate |
| 8 | scoped `git commit` | review artifacts only |

## Risks and rollback

- **Review scope creep.** Guard: only the seven C1 paths; code findings go to
  I2, not I1. Rollback: none; read-only.
- **False-positive findings.** Guard: every finding cites a spec line and a
  code/test predicate; unresolved claims are `unverifiable`. Rollback: edit
  `review.md` before I4 consolidates it.
- **Gate false negative.** Guard: prefer the script result; record a
  discrepancy as Info. Rollback: none.

## Decisions

1. **Review the delta, not the whole corpus.** *Rejected:* full spec review.
   Why: the program scope is the unpushed delta. **Chosen: delta mode.**
2. **Record findings without disposing them.** *Rejected:* fix in I1. Why:
   review and remediation are separate increments. **Chosen: review only.**
3. **Manual scoped commit.** *Rejected:* `session:close` with `LOOP OPEN`.
   Why: the close refuses an open AAR. **Chosen: scoped commit, AAR open.**
