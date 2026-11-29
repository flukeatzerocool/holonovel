# Plan — I2: server code review

**Status:** executing · **Date:** 2026-11-29 · **Kind:** review · **Depth:** standard
**Program:** `../2026-11-29-unpushed-delta-review-i0/program.md` (I2 slice)
**Rollback cost:** 0 (read-only review; no source edit)

**Done bar:** all 36 C2 paths are reviewed in diff mode, every finding has a
`CR-<n>` ID and a `file:line` predicate, the focused probes are recorded, the
baseline CalVer failure is fixed and recorded, and no source file is changed by
the review itself.

## Context

The server delta adds MCP resource rendering, the ruleset `create` kind and its
drain, campaign-less provenance, command-effect writing, and four extracted
tool modules. The review focuses on the new creation path, the store it writes,
the effect writer, and the conformance surface. The pinned review set is
`origin/main..7d9e66a`; the I2 review artifacts are outside it.

## Steps

1. Run `code-review` in diff mode over the 17 `holonovel/src/**` and 19
   `holonovel/testdata/**` paths.
2. Trace the declared-creation path: `declaredCreateWorkflow` →
   `drainDeclaredCreation` → `createRosterEntity`; check the store, grants,
   label-only answers, id allocation, audit, and undo.
3. Run the focused probes: `test:conformance`, `test:output-contracts`,
   `test:context`, `test:appendix-w`, `test:golden-replay`, `test-workflow`,
   `test-ruleset-gates`, `test-ruleset-nonovel`, and `test:all`.
4. Record the baseline failure (`test:all` T493/REQ-107a after the I0
   CHANGELOG entry) and its fix (`npm run version-bump` + `refresh-properties`,
   commit `8f9dc1c`).
5. Write `review.md` with the findings and probe results.
6. Write `aar.md`; end `LOOP OPEN` until I5 disposes the findings.
7. Commit the review artifacts with a scoped path list.

## Files expected

- `docs/plans/2026-11-29-unpushed-delta-review-i2/plan.md`
- `docs/plans/2026-11-29-unpushed-delta-review-i2/tasks.md`
- `docs/plans/2026-11-29-unpushed-delta-review-i2/review.md`
- `docs/plans/2026-11-29-unpushed-delta-review-i2/aar.md`

## Verification

| Step | Command | Expected |
|---|---|---|
| 1 | code-review report | 36/36 paths; every finding has `file:line` |
| 3 | `test:conformance` | 12/12 |
| 3 | `test:output-contracts` | 596/596 |
| 3 | `test:context` | 26/26 |
| 3 | `test:appendix-w` | 17/17 |
| 3 | `test:golden-replay` | B 24/1/1, N 27/0/1, X 18/0/1 |
| 3 | `test-workflow` | 28/28 |
| 3 | `test-ruleset-gates` / `test-ruleset-nonovel` | 29/29 / 11/11 |
| 3 | `test:all` | 60/60 after the CalVer fix |
| 4 | `npm run check:fast` | PASS after the marker refresh |
| 7 | scoped `git commit` | review artifacts only |

## Risks and rollback

- **Review scope creep.** Guard: only C2; spec gaps stay in I1. Rollback: none.
- **Large diff masking a behavior change.** Guard: trace the new creation path
  and the effect writer, not the moved modules line by line. Rollback: none.
- **Baseline red.** Guard: fix it as its own commit before the review commit.
  Rollback: `git revert 8f9dc1c`.

## Decisions

1. **Review the diff, not the moved code.** *Rejected:* line-review the four
   extracted modules. Why: the captures are byte-identical and `test:all`
   covers them. **Chosen: high-risk path review.**
2. **Fix the CalVer baseline before the review commit.** *Rejected:* leave it
   for I5. Why: a red baseline invalidates every later probe. **Chosen: its own
   commit.**
3. **Manual scoped commit.** *Rejected:* `session:close` with `LOOP OPEN`.
   **Chosen: scoped commit, AAR open.**
