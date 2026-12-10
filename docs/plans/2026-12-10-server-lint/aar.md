# AAR — server lint phase 2

**Status:** complete — increment E of `docs/plans/2026-12-10-infobroker-lessons-programme.md`.
**Review cap:** 2 passes; used 1 (self).
**Rollback:** 1 (git revert).

## What was supposed to happen

Extend the curated lint gate to the server core and tools, excluding the large
entry point, and fix the findings.

## What happened

- Extended `biome.json` and `lint:ts` to `holonovel/src/core` and
  `holonovel/src/tools`. The entry point (`src/index.ts`) stays out of scope
  until its split.
- The run found **19 findings**: 8 unused variables, 4 unused function
  parameters, 3 unused imports, 2 assignment-in-expression, 1 global `isNaN`,
  and 1 `hasOwnProperty` call.
- Fixed all 19: removed dead imports/locals (including the unused
  `findThingByName` helper and three unused combat locals), used the `_`
  parameter prefix where the signature is part of a call contract, rewrote the
  two assignment expressions, used `Number.isNaN`, and used `Object.hasOwn`.
- The gate now covers 187 files. The `AGENTS.md` table description is updated.

## Findings

| Finding | Disposition |
|---|---|
| F1: unused parameters whose signatures are call contracts | Resolved: `_` prefix; callers unchanged |
| F2: dead locals and a dead helper | Resolved: removed; typecheck and tests pass |
| F3: two assignment expressions | Resolved: statement form |
| F4: `Object.prototype.hasOwnProperty.call` | Resolved: `Object.hasOwn` |
| F5: `src/index.ts` remains out of scope | Deferred to the entry-point split |
| F6: three holosuite `saveNovel` anchors shifted by −3 after the dead-line removal | Resolved: `refresh-predicates --offset -3` rewrote all three |

## Verification

- `npm run lint:ts` → green (187 files, 0 diagnostics).
- `npm run typecheck` (root) and `npm --prefix holonovel run typecheck` → pass.
- `npm run test:script-tooling` → 43 passed, 0 failed.
- `npm run check-script-quality` → PASS (160 scripts).
- `npm run check-gate-table` → PASS.
- `npm run check-anchors` → predicates current (three −3 rewrites).
- `npm run check:fast` → run at close.

## Session performance

- **Outcome vs done bar.** Met: the extended gate is green and the table is
  current.
- **Scope adherence.** Increment E only; `index.ts` stays deferred.
- **Verification quality.** Lint, both typechecks, the tooling test, and the
  quality gate ran.
- **Rework.** None; the underscore prefix resolved the call-contract parameters.
- **Cost and effort.** One session; 19 findings across 10 files.
- **Planning-phase intervention.** The programme cold pass (increment A);
  increment E is a self pass.
- **User intervention.** One: "continue."

## Changelog entry

**Title:** Server lint phase 2

**Summary:** The curated lint gate now covers the server core and tools, not only the root scripts. Nineteen findings were repaired; the large entry point stays out of scope until its split.

- Extends `lint:ts` to `holonovel/src/core` and `holonovel/src/tools`; `src/index.ts` remains deferred.
- Fixes 8 unused variables, 4 unused parameters, 3 unused imports, 2 assignment expressions, 1 global `isNaN`, and 1 prototype call.
- Removes the dead `findThingByName` helper and three unused combat locals.
- Uses the `_` parameter prefix where the signature is a call contract.
- Updates the gate description and the `AGENTS.md` table.

LOOP PAUSED
