# Coverage lane

**Done bar:** the sampled lane measures the server and passes against the
committed floors; `test:coverage` proves a metric one point below its floor
fails; the weekly sweep runs the lane as advisory; `coverage/` is ignored and
cleaned; `check:fast` passes.
**Review cap:** 2 passes; used 1 (self).
**Rollback cost:** 1.

## Scope

Increment D of `docs/plans/2026-12-10-infobroker-lessons-programme.md`. Add a
sampled weekly coverage lane with its own baseline and a ratchet that can fail.

## Files

- `package.json`, `package-lock.json` — `c8@10.1.3`, `coverage`, `test:coverage`.
- `scripts/lib/coverage.ts` (new) — floors and defects.
- `scripts/coverage.ts` (new) — the sampled/full lane and baseline.
- `scripts/test-coverage.ts` (new) — the ratchet red test.
- `spec/audit/coverage-baseline.json` (new) — sample, measured, floors.
- `scripts/weekly.ts` — advisory step.
- `.gitignore` — `coverage/`.
- `scripts/lib/gate-manifest.ts`, `AGENTS.md` — the `test:coverage` gate.
- `CHANGELOG.md` — dated entry.

## Steps

1. Measure the six-suite sample under c8 with a raised heap.
2. Record the sample baseline and floors two points below.
3. Add the wrapper, the ratchet, and the self-test.
4. Add the weekly step; ignore and clean the raw directory.
5. Close the AAR and run the fast gate.

## Red test

`coverageDefects` reports a metric one point below its floor and passes at the
floor.

## Acceptance

`npm run coverage` passes against the baseline; `npm run test:coverage` passes;
`check:fast` passes.
