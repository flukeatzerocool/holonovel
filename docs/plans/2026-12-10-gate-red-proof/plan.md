# Gate red-proofs and the inert baseline

**Done bar:** four baseline-backed gates have a deliberate-failure fixture;
`test:gate-red-proofs` passes; `spec/audit/claim-class-baseline.json` is deleted;
`spec/audit/baseline-tests.md` maps every baseline to its fixture;
`check-gate-table` and `check:fast` pass.
**Review cap:** 2 passes; used 1 (self).
**Rollback cost:** 1.

## Scope

Increment C of `docs/plans/2026-12-10-infobroker-lessons-programme.md`. Prove
that `action-conflicts`, `surface-budget`, `check-registers`, and the
`compare-spec-code --gate` verdict can fail; remove the unread claim-class
baseline; record the baseline→fixture map.

## Files

- `scripts/lib/action-conflicts.ts` (new) — pure candidate grouping.
- `scripts/action-conflicts.ts` — uses the lib.
- `scripts/lib/surface-budget.ts` (new) — pure budget arithmetic.
- `scripts/surface-budget.ts` — uses the lib.
- `scripts/lib/conformance-gate.ts` (new) — pure gate verdicts.
- `scripts/compare-spec-code.ts` — uses the lib.
- `scripts/test-gate-red-proofs.ts` (new) — 13 deliberate-failure cases.
- `spec/audit/claim-class-baseline.json` (delete).
- `spec/audit/baseline-tests.md` (new) — baseline→fixture map.
- `package.json`, `scripts/lib/gate-manifest.ts`, `AGENTS.md` — the new gate.
- `CHANGELOG.md` — dated entry.

## Steps

1. Extract the four decisions into pure libs; no behaviour change.
2. Add the negative cases and the gate.
3. Delete the inert baseline.
4. Write the baseline→fixture map; regenerate the table.
5. Close the AAR and run the fast gate.

## Red test

Each case passes only because the gate rejects the negative input: an
unbaselined action group, an over-budget projection, an undispositioned register
row, and a non-zero gate count.

## Acceptance

`npm run test:gate-red-proofs` (13/13), `npm run check-gate-table`, and
`npm run check:fast` pass; `spec/audit/claim-class-baseline.json` is absent.
