# Plan — I4: automation and plan-artifact review

**Status:** executing · **Date:** 2026-11-29 · **Kind:** review · **Depth:** standard
**Program:** `../2026-11-29-unpushed-delta-review-i0/program.md` (I4 slice)
**Rollback cost:** 0 (read-only review; no source edit)

**Done bar:** the 10 C4 paths are reviewed, all 95 `docs/plans` paths are
inventoried (19 increment directories gated, 9 evidence sidecars validated, 29
auxiliary paths classified), the 26 deep-read plan/AAR pairs are checked, the
six audit paths are checked for register integrity, every finding has an
`F-UD-A<n>` ID and a `file:line` predicate, and no source file changes.

## Context

I4 reviews the automation's operating surface: the four AIP agent prompts, the
operator runbook, the root docs, the plan/AAR artifacts, and the audit
registers. The goal is to find where the documented process and the observed
2026-11-28 run disagree, and to publish the consolidated `findings.md` that I5
consumes.

## Steps

1. Run `drift-report` over `docs/roadmap-automation.md`, the four
   `.opencode/agents/aip-*.md` prompts, `AGENTS.md`, `README.md`, `ROADMAP.md`,
   `CHANGELOG.md`, and `.gitignore` against the observed run.
2. Deep-read the 26 plan/AAR paths: G0b, campaign-less v7, lens breadth,
   index-split 4/5-v2/6/7, ruleset creation v3, tin-lanterns v3, the AIP
   program, golden-replay B/N/X, and the verifier kit/report.
3. Inventory all 95 `docs/plans` paths: run `check-loop-artifacts --json` on
   the 19 increment directories; hash/schema-check the nine `evidence.json`
   sidecars; classify the 29 `plan.cold`/report/note paths.
4. Check the six `spec/audit/**` paths with `check-registers`,
   `check-traceability`, `check-req-index`, and `check-anchors`.
5. Consolidate I1–I4 into `findings.md` with ID, severity, predicate, proposed
   disposition, and owner.
6. Write `review.md` and `aar.md`; end `LOOP OPEN` until I5.
7. Commit the review artifacts with a scoped path list.

## Files expected

- `docs/plans/2026-11-29-unpushed-delta-review-i4/plan.md`
- `docs/plans/2026-11-29-unpushed-delta-review-i4/tasks.md`
- `docs/plans/2026-11-29-unpushed-delta-review-i4/review.md`
- `docs/plans/2026-11-29-unpushed-delta-review-i4/findings.md`
- `docs/plans/2026-11-29-unpushed-delta-review-i4/aar.md`

## Verification

| Step | Command | Expected |
|---|---|---|
| 1 | drift report | each runbook/prompt claim verified or marked unverifiable |
| 2 | 26 deep reads | each plan/AAR pair checked for done-bar, token, performance, dispositions |
| 3 | `check-loop-artifacts --json` | 0 errors; warnings counted |
| 3 | evidence sidecars | 9 hashes/schemas valid |
| 4 | `check-registers` / `check-traceability` | PASS |
| 4 | `check-req-index` / `check-anchors` | current |
| 5 | `findings.md` | I1–I4 findings consolidated; every ID has a predicate |
| 7 | scoped `git commit` | review artifacts only |

## Risks and rollback

- **Unbounded plan review.** Guard: 26 deep reads; the other 69 are structural
  only; no full-file reads of `plan.cold`. Rollback: none.
- **Duplicating I1–I3 findings.** Guard: cross-reference the existing IDs and
  add only automation/artifact findings. Rollback: none.
- **Treating an AAR as authoritative.** Guard: compare each AAR claim to the
  board record. Rollback: none.

## Decisions

1. **Sample the plan artifacts, don't re-read the corpus.** *Rejected:*
   line-review 95 paths. Why: 26 high-risk pairs plus a structural sweep is the
   falsifiable scope. **Chosen: 26 deep, 69 structural.**
2. **Compare AAR claims to the board.** *Rejected:* trust the AAR prose. Why:
   the board is the timestamped record. **Chosen: board cross-check.**
3. **Manual scoped commit.** *Rejected:* `session:close` with `LOOP OPEN`.
   **Chosen: scoped commit, AAR open.**
