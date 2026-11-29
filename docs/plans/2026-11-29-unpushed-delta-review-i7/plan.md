# Plan — I7: run ledger and performance report

**Status:** executing · **Date:** 2026-11-29 · **Kind:** planned · **Depth:** standard
**Program:** `../2026-11-29-unpushed-delta-review-i0/program.md` (I7 slice)
**Finding:** the 2026-11-28 run left no persisted performance record.
**Rollback cost:** 1 (external harness snapshot `459e8290…`; repo files revert)

**Done bar:** the harness appends a valid JSONL cycle record, the report command
summarizes it, the repo schema test rejects bad/secret-bearing records, the
2026-11-28 performance record is committed, the runbook documents the ledger,
and the harness tests/typecheck plus `check:fast` are green.

## Context

The 2026-11-28 run had to be reconstructed from board comments because the
dispatcher persisted no cycle record. This increment adds a runtime ledger and
a report command, then writes the reconstructed record as a durable baseline.

## Steps

1. Add `src/report.ts` to the harness: `appendLedger`, `readLedger`,
   `summarize`, and a CLI.
2. Append one cycle record from `runCycle` in `src/dispatch.ts` (phase, start/end,
   duration, counts, failures, notes; no prompts or card text).
3. Add `test/report.test.ts`; run harness `npm test` and typecheck.
4. Add `scripts/lib/aip-ledger.ts` and `scripts/test-aip-ledger.ts`; add the
   `test:aip-ledger` package script.
5. Write `performance.md` from the board record; update the runbook.
6. Run `test:aip-ledger`, `check-script-discipline`, `check-script-quality`,
   and `check:fast` (51 gates).
7. Close with `session:close --single`; the harness backout is the I0 snapshot.

## Files expected

- `/home/fluke/Vikunja/harness/src/report.ts` (new, external)
- `/home/fluke/Vikunja/harness/src/dispatch.ts` (external)
- `/home/fluke/Vikunja/harness/test/report.test.ts` (new, external)
- `/home/fluke/Vikunja/harness/package.json` (external)
- `scripts/lib/aip-ledger.ts` (new)
- `scripts/test-aip-ledger.ts` (new)
- `package.json`
- `docs/roadmap-automation.md`
- `docs/plans/2026-11-29-unpushed-delta-review-i7/plan.md`
- `docs/plans/2026-11-29-unpushed-delta-review-i7/tasks.md`
- `docs/plans/2026-11-29-unpushed-delta-review-i7/performance.md`
- `docs/plans/2026-11-29-unpushed-delta-review-i7/aar.md`

## Verification

| Step | Command | Expected |
|---|---|---|
| 3 | harness `npm test` | 142/142 |
| 3 | harness `npm run typecheck` | exit 0 |
| 4 | `npm run test:aip-ledger` | 6/6 |
| 5 | `node src/report.ts <fixture>` | summary JSON |
| 6 | `check-script-discipline` / `check-script-quality` | PASS / 0 hard |
| 6 | `npm run check:fast` | 51/51 PASS |

## Risks and rollback

- **Ledger leaks a secret.** Guard: allowlisted keys; the repo validator rejects
  unexpected keys; no prompts/comments/tokens are written. Backout: restore the
  I0 harness snapshot.
- **Dispatch regression.** Guard: harness tests/typecheck; the append is
  best-effort at cycle end. Backout: restore the snapshot.
- **Reconstructed performance is mistaken for measured telemetry.** Guard: the
  record states its source and the missing fields.

## Decisions

1. **Cycle-level record first.** *Rejected:* a per-phase ledger on day one. Why:
   the cycle counts carry the same evidence without instrumenting every branch.
   **Chosen: one cycle record; phase fields are a future refinement.**
2. **No dry-run ledger write.** *Rejected:* write on dry-run. Why: dry-run must
   not mutate state. **Chosen: live cycles only; the fixture/report command
   exercises the format.**
3. **Reconstruct the 2026-11-28 record; do not backfill a fake ledger.** *Rejected:*
   synthesize JSONL from the board. Why: the ledger did not exist then. **Chosen:
   a clearly sourced `performance.md`.**
