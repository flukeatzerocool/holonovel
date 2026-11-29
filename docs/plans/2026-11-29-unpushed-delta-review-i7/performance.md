# Performance — 2026-11-28 AIP run (reconstructed)

**Source:** Vikunja project 16 comments (CLAIM / PLAN / VERDICT / STEP /
HANDOFF / acceptance) and the 2026-11-28 AARs. The harness had no run ledger
during the run; this record is reconstructed from the timestamped board
comments, not from a persisted CycleReport.

**Scope:** six cards, nine shipped increments, 2026-11-28 17:13 UTC to
2026-11-29 01:16 UTC.

## Outcome

| Metric | Measured | Design target |
|---|---|---|
| Cards reaching Verify with no mid-flight operator decision | 2/6 (33%) | 70% |
| First-attempt implementation handoff exit 0 | 9/10 (90%) | 50% |
| First-attempt plan review clean | 4/9 (44%); 5/9 literal with the #38 pass | 50% |
| Rework after acceptance | 0/9 | ≤15% |
| Cross-card mutations | 0 observed | 0 |
| Unapproved Done moves | 0 observed | 0 |
| Mid-flight operator decisions | 8 across 6 cards | — |
| Human minutes per accepted card | not recorded | ≤10 |

## Phase time

Medians from the protocol comments; the acceptance batch at 22:39 UTC is
excluded, so these measure agent work rather than the operator's queue.

| Phase | Median | Range |
|---|---|---|
| Planner claim → PLAN | ~9 min | 4–15 min |
| Reviewer claim → VERDICT | ~5 min | 2–7 min |
| Implementer claim → HANDOFF | ~10 min | 6–43 min |
| Claim → green handoff | ~70 min | 19 min–2 h 01 min |

The 43-minute implementer outlier was G0b; the 2-hour end-to-end outlier was
the four-stage index split card.

## Review and AAR

- 19 verdicts: 11 pass, 8 fail; 16 findings across the failed reviews.
- 4 of 6 cards needed at least one replan; #30 and #33 passed clean.
- 9/9 shipped increments have an AAR; the superseded Tin Lanterns v1 record is
  the tenth AAR file. All ten end `LOOP PAUSED`.
- The AAR performance sections are qualitative and, in several cards, say
  "user intervention: none" because they scope to the implementer session. The
  board record shows the planning-phase replans.

## What the data cannot answer

- Token spend: the harness did not record it.
- Human minutes: the board records decisions, not durations.
- Exact phase time for the 2026-11-28 run: the comments carry timestamps, but
  the worker processes did not persist a CycleReport.

Future runs append `runs.jsonl` and the report command (`docs/roadmap-automation.md`)
produces the phase summary without reconstruction.
