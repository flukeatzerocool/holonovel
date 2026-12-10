# AAR — coverage lane

**Status:** complete — increment D of `docs/plans/2026-12-10-infobroker-lessons-programme.md`.
**Review cap:** 2 passes; used 1 (self).
**Rollback:** 1 (git revert; the baseline is additive).

## What was supposed to happen

Add a weekly, advisory coverage lane over a sampled harness set, with its own
measured baseline and a ratchet that can fail.

## What happened

- Added `c8@10.1.3`. The sample is six suites: `golden-replay`,
  `holosuite-novel`, `appendix-w`, `memory-recall`, `security`, and
  `persistence`, chosen across the parser, world model, knowledge, persistence,
  and security paths.
- Measured the sample: **statements 69.8%, branches 64.47%, functions 74.78%,
  lines 69.8%**. The floors are 67/62/72/67 — two points below.
- The full-suite reference is 94.65/80.42/97/94.65, but it needs 3.6 GB of raw
  data and an 8 GB heap. The sampled lane is the practical weekly lane, and the
  baseline is sample-specific; the full number is recorded only as a reference.
- Added `scripts/coverage.ts` (`--check` default, `--write`, `--full`, `--json`,
  `--keep`), `scripts/lib/coverage.ts` (pure floors/defects), and
  `scripts/test-coverage.ts` (the ratchet red test). The wrapper deletes
  `holonovel/coverage` after the report.
- `weekly.ts` runs the lane as advisory; `test:coverage` is a fast gate.

## Findings

| Finding | Disposition |
|---|---|
| F1: the full-suite number is not the sampled lane's number | Resolved: the sample is measured separately; 69.8/64.47/74.78/69.8 |
| F2: c8 needs a raised heap and several gigabytes of raw data | Resolved: 8 GB heap, sample by default, raw directory deleted after the report |
| F3: a coverage lane must be able to fail | Resolved: `test-coverage` asserts a one-point breach fails |
| F4: the raw directory could be committed | Resolved: `coverage/` ignored and cleaned |

## Verification

- `npm run coverage` → PASS, 51 harness assertions, metrics match the baseline,
  raw directory removed.
- `npm run test:coverage` → 5 passed, 0 failed.
- `npm run check-gate-table` → PASS.
- `npm run check:fast` → run at close.

## Session performance

- **Outcome vs done bar.** Met: the lane runs, the floors are recorded, and the
  ratchet's negative case is gated.
- **Scope adherence.** Increment D only.
- **Verification quality.** The lane ran end-to-end twice (measure and check);
  the ratchet self-test and the gate table ran.
- **Rework.** None; the sample measured consistently.
- **Cost and effort.** One session; two scripts, one lib, one test, one
  baseline, one weekly step.
- **Planning-phase intervention.** The programme cold pass (increment A);
  increment D is a self pass.
- **User intervention.** One: "continue."

## Changelog entry

**Title:** Coverage lane

**Summary:** A weekly, advisory coverage lane measures a six-suite sample of the server against committed floors. The sample baseline is separate from the full-suite reference, and a self-test proves a one-point breach fails.

- Adds `c8@10.1.3` and a sampled lane: 69.8% statements, 64.47% branches, 74.78% functions, 69.8% lines.
- Records floors two points below the sample: 67/62/72/67.
- Adds `test:coverage`, which proves a metric one point below its floor fails.
- Runs the lane in the weekly sweep as advisory; the full suite remains a manual reference.
- Ignores and deletes the raw coverage directory after the report.

LOOP PAUSED
