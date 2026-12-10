# AAR — lint phase 1

**Status:** complete — increment B of `docs/plans/2026-12-10-infobroker-lessons-programme.md`.
**Review cap:** 2 passes; used 1 (self).
**Rollback:** 1 (git revert).

## What was supposed to happen

Add a curated Biome correctness/suspicious check over the root `scripts/`, fix
the findings, and prove the rule set can fail with a deliberate fixture.

## What happened

- Added `@biomejs/biome@2.6.10` with an explicit rule set (no preset, formatting
  off): unused variables/imports/parameters, assignment-in-expression, global
  `isNaN`, prototype builtins, implicit `any` let, and iterable callback
  returns. `noShadow` and `noExplicitAny` stay deferred.
- The dry run found **35 findings across 15 files**, not the plan's 59: the 59
  included 24 `noShadow` findings, which this phase defers. Recorded as a
  deviation.
- Fixed all 35: unused imports/variables, `isNaN` → `Number.isNaN` (7), implicit
  `any` lets typed, a `forEach` return changed to a block, a cache helper
  rewritten from `??=`-in-return, and ten `while ((m = re.exec(...)))` loops
  rewritten to `matchAll`.
- The fixture needed two mechanical additions the plan did not name:
  `scripts/fixtures/lint/lint-fixture.json` (Biome treats a nested `biome.json`
  as a second root and refuses to run) and a C1 disposition in
  `spec/audit/script-quality-baseline.json` (the fixture is intentionally not
  reachable). Both are recorded as deviations.
- `lint:ts` is a fast gate; the `AGENTS.md` table is regenerated.

## Findings

| Finding | Disposition |
|---|---|
| F1: a nested `biome.json` fixture config is treated as a second root | Resolved: renamed to `lint-fixture.json` |
| F2: the main config's negation ignores an explicit fixture path | Resolved: the fixture config proves the rules; the gate run proves the exclusion |
| F3: the fixture is unreachable to C1 | Resolved: disposition added with a justification |
| F4: the plan's 59 count includes 24 deferred `noShadow` findings | Resolved: 35 enabled findings fixed; recorded |
| F5: ten `while` assignment loops | Resolved: rewritten to `matchAll`; tests pass |
| F6: `noGlobalIsNan` ×7 | Resolved: `Number.isNaN` |
| F7: increment A's rendered CHANGELOG dropped the continuation of wrapped bullets | Resolved: the parser joins continuation lines; a test covers it; A's entry repaired |

## Verification

- `npm run lint:ts` → green (121 files, 0 diagnostics).
- `npm run test:script-tooling` → 43 passed, 0 failed; the fixture fails the
  rule set by name and the gate passes with it present.
- `npm run check-script-quality` → PASS (157 scripts, 0 hard).
- `npm run check-script-discipline` → PASS.
- `npm run check-gate-table` → PASS.
- `npm run typecheck` → pass.
- `npm run test:commit-plan` → pass, including the wrapped-bullet case.

## Session performance

- **Outcome vs done bar.** Met: the gate is green, the fixture fails by rule
  name, the gate is wired fast, and the table matches.
- **Scope adherence.** Increment B only; the fixture config and the C1
  disposition are mechanical consequences.
- **Verification quality.** The gate, the fixture, the self-tests, the quality
  and discipline gates, and typecheck all ran.
- **Rework.** The fixture config name and the explicit-path proof needed one
  retry each.
- **Cost and effort.** One session; 35 findings across 15 files, two fixture
  files, one manifest entry.
- **Planning-phase intervention.** The programme cold pass (increment A);
  increment B is a self pass.
- **User intervention.** One: "execute plan."

## Changelog entry

**Title:** Tooling lint gate

**Summary:** The root scripts now run a curated Biome correctness and suspicious
check as a fast gate. Thirty-five findings were repaired, and a deliberate
fixture proves the rule set can fail without blocking the gate.

- Adds Biome 2.6.10 with formatting off and an explicit rule set; `noShadow` and `noExplicitAny` stay deferred.
- Fixes 35 findings: unused imports and variables, assignment-in-expression loops, global `isNaN`, implicit `any`, and a `forEach` return.
- Adds a deliberate-failure fixture and a matching-config runner; the gate ignores the fixture and the fixture fails by rule name.
- Wires `lint:ts` as a fast gate and regenerates the `AGENTS.md` table.
- Joins wrapped AAR changelog bullets so the rendered entry no longer drops a continuation line.
- Adds a script-quality disposition for the fixture.

LOOP PAUSED
