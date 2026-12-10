# AAR — gate red-proofs and the inert baseline

**Status:** complete — increment C of `docs/plans/2026-12-10-infobroker-lessons-programme.md`.
**Review cap:** 2 passes; used 1 (self).
**Rollback:** 1 (git revert).

## What was supposed to happen

Give four baseline-backed gates a deliberate-failure fixture, delete the unread
`claim-class` baseline, and record which fixture proves each baseline can fail.

## What happened

- The four gates were monolithic: their decisions were inline over fixed files,
  so a fixture could not reach them. Extracted the decisions into
  `scripts/lib/action-conflicts.ts`, `scripts/lib/surface-budget.ts`, and
  `scripts/lib/conformance-gate.ts`; the gates now call the same pure functions.
  `check-registers` already had pure exports.
- Added `scripts/test-gate-red-proofs.ts` with 13 cases: an unbaselined action
  group, a shared parameter that is not a conflict, an over-budget standard and
  small projection, an undispositioned register row, a `Scheduled-roadmap`
  finding with no roadmap entry, and the two conformance verdicts.
- Deleted `spec/audit/claim-class-baseline.json` (zero readers, zero entries).
- Added `spec/audit/baseline-tests.md`, mapping every committed baseline to its
  fixture, and wired `test:gate-red-proofs` as a fast gate.

## Findings

| Finding | Disposition |
|---|---|
| F1: the four gates exposed no seam for a fixture | Resolved: pure functions extracted; behaviour unchanged |
| F2: the plan said "stale conformance baseline"; the `--gate` reads a report count | Resolved: the verdict function is tested instead; recorded |
| F3: `claim-class-baseline.json` has no reader | Resolved: deleted |
| F4: the baseline→fixture map did not exist | Resolved: `spec/audit/baseline-tests.md` |
| F5: `action-conflicts` had no direct test | Resolved: four cases |

## Verification

- `npm run test:gate-red-proofs` → 13 passed, 0 failed.
- `npm run typecheck` → pass.
- `npm run lint:ts` → green (125 files).
- `npm run check-script-quality` → PASS (158 scripts, 0 hard).
- `npm run check-gate-table` → PASS.
- `npm run check:fast` → run at close.

## Session performance

- **Outcome vs done bar.** Met: four gates have a red fixture, the inert
  baseline is gone, and the map is written.
- **Scope adherence.** Increment C only; the three pure libs are the seam the
  fixtures need.
- **Verification quality.** The red-proof suite, typecheck, lint, quality, and
  the gate-table check ran.
- **Rework.** One extraction per gate; no behaviour change.
- **Cost and effort.** One session; three libs, one test file, one deleted
  baseline, one map.
- **Planning-phase intervention.** The programme cold pass (increment A);
  increment C is a self pass.
- **User intervention.** One: "execute plan."

## Changelog entry

**Title:** Gate red-proofs

**Summary:** Four baseline-backed gates now have deliberate-failure fixtures, and the unread claim-class baseline is gone. A baseline→fixture map records which test proves each safeguard can fail.

- Extracts the action-conflict, surface-budget, and conformance-gate decisions into pure functions; behaviour is unchanged.
- Adds 13 red-proof cases covering an unbaselined action group, an over-budget projection, an undispositioned register row, and a non-zero conformance count.
- Deletes `spec/audit/claim-class-baseline.json`; no code read it and it held no entries.
- Adds `spec/audit/baseline-tests.md`, mapping each committed baseline to its fixture.
- Wires `test:gate-red-proofs` as a fast gate and regenerates the `AGENTS.md` table.

LOOP PAUSED
