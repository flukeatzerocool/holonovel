# Lint phase 1 — the project's scripts

**Done bar:** `npm run lint:ts` is green over `scripts/`; the fixture fails the
rule set by name; the gate is wired fast; `check-gate-table` and `check:fast`
pass; the fixture config's rules equal the gate's.
**Review cap:** 2 passes; used 1 (self).
**Rollback cost:** 1.

## Scope

Increment B of `docs/plans/2026-12-10-infobroker-lessons-programme.md`. Add a
curated Biome correctness/suspicious check over the root scripts, fix the 35
findings, and prove the rule set can fail.

## Files

- `package.json`, `package-lock.json` — `@biomejs/biome@2.6.10`, `lint:ts`.
- `biome.json` — explicit rule set, formatting off, fixture path excluded.
- `scripts/**/*.ts` — 35 findings across 15 files.
- `scripts/fixtures/lint/unused.ts`, `scripts/fixtures/lint/lint-fixture.json`
  — the deliberate-failure fixture and its matching rule set.
- `scripts/test-script-tooling.ts` — the fixture runner.
- `scripts/lib/gate-manifest.ts`, `AGENTS.md` — the fast gate and its table.
- `spec/audit/script-quality-baseline.json` — the C1 disposition for the fixture.
- `CHANGELOG.md` — dated entry.

## Steps

1. Discovery: no existing type-aware unused/assignment check.
2. Add Biome and the explicit rule set; exclude `scripts/fixtures/lint/**`.
3. Classify the 35 findings; fix them.
4. Add the fixture and its matching config; run it explicitly.
5. Add the runner to `test-script-tooling`; assert the rule sets match and the
   gate passes with the fixture present.
6. Wire `lint:ts` fast; regenerate the `AGENTS.md` table.
7. Add the C1 disposition; close the AAR.

## Red test

The fixture config, with the same rules as the gate, exits 1 on
`unused.ts` and names `noUnusedVariables`; the gate over `scripts` exits 0.

## Acceptance

`npm run lint:ts`, `npm run test:script-tooling`, `npm run check-gate-table`,
and `npm run check:fast` pass; the fixture is ignored by the gate and rejected
by its own config.
