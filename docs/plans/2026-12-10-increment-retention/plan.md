# Increment retention

**Done bar:** new records use `.holonovel-state/plans/`; the tracked `docs/plans`
archive stays gated; `HOLONOVEL_PLANS_DIR` overrides the local root; `plan-prune`
is a 30-day dry run by default, refuses cited records and missing CHANGELOG
headings, and moves to a seven-day trash on `--apply`; the 132 uncited cold
artifacts are out of git; `check:fast` and the full check pass.
**Review cap:** 2 passes; used 1 (self).
**Rollback cost:** 2 for the one-time trim (git-revertible).

## Scope

Increment F of `docs/plans/2026-12-10-infobroker-lessons-programme.md`. Land the
dual store, the retention pruner, and the one-time cold-artifact trim.

## Files

- `scripts/lib/loop-artifacts.ts` — `plansDirs`, dual-store `listIncrements`.
- `scripts/check-loop-artifacts.ts`, `scripts/session-close.ts`,
  `scripts/loop-audit.ts`, `scripts/check-plan-blast-radius.ts`,
  `scripts/check-aar-performance.ts` — the five other readers.
- `scripts/lib/aar-performance.ts` — date from any path segment.
- `scripts/lib/plan-prune.ts`, `scripts/plan-prune.ts`,
  `scripts/test-plan-prune.ts` — the pruner and its test.
- `package.json`, `scripts/lib/gate-manifest.ts`, `AGENTS.md` — the gate.
- `docs/plans/README.md`, `docs/workflow-cadence.md` — the retention contract.
- 132 `plan.cold/` / `evidence.json` files — moved to
  `.holonovel-state/archive/` and removed from git.
- `CHANGELOG.md` — dated entry.

## Steps

1. Add the dual-store resolver; update the six readers.
2. Add the pruner, the pure decision, and the red test.
3. Move the uncited cold artifacts; update the docs.
4. Close the AAR; run the fast and full gates.

## Red test

A 31-day uncited record with a dated CHANGELOG heading is eligible; a 29-day
record, a cited record, an undated record, and a record with no dated heading
are kept.

## Acceptance

`npm run test:plan-prune`, `check-loop-artifacts`, `check-registers:strict`,
`check-anchors`, `check:fast`, and `npm run check` pass; the archive still
validates; `plan-prune` is empty on the current local store.
