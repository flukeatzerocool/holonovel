# AAR — increment retention

**Status:** complete — increment F of `docs/plans/2026-12-10-infobroker-lessons-programme.md`.
**Review cap:** 2 passes; used 1 (self).
**Rollback:** 2 for the one-time trim (the archive is recoverable from git); the local store is removable.

## What was supposed to happen

New increment records move to a local store, the historical archive stays
tracked and gated, and a 30-day pruner refuses cited records and missing
CHANGELOG headings.

## What happened

- Added `plansDirs(root)` in `scripts/lib/loop-artifacts.ts`: the local store
  `.holonovel-state/plans/` first (overridable with `HOLONOVEL_PLANS_DIR`), then
  the tracked `docs/plans/` archive. `listIncrements` de-duplicates by name;
  the local record wins.
- Updated the six readers: `check-loop-artifacts`, `session-close`,
  `loop-audit`, `check-plan-blast-radius`, and `check-aar-performance`.
  `session-close` now resolves the AAR from `target.dir` instead of the archive
  constant; `aarDate` now reads the date from any path segment.
- Added `scripts/lib/plan-prune.ts` (pure 31/29-day, cited, and CHANGELOG
  decisions), `scripts/plan-prune.ts` (dry run default, `--apply`, a seven-day
  trash, 30 days from the directory date), and `scripts/test-plan-prune.ts`
  (nine cases).
- Moved **132 uncited cold artifacts** (32 `plan.cold/` directories and 12
  `evidence.json` files) to `.holonovel-state/archive/` and removed them from
  git. The tracked archive keeps `plan.md`, `tasks.md`, `aar.md`, and the review
  verdicts the register cites.
- Updated `docs/plans/README.md`, `docs/workflow-cadence.md`, and the `AGENTS.md`
  layer map. `test:plan-prune` is a fast gate.

## Findings

| Finding | Disposition |
|---|---|
| F1: `session-close` built the AAR path from the archive constant | Resolved: `target.dir` |
| F2: `aarDate` matched only `docs/plans` | Resolved: any path segment |
| F3: `loop-audit` had its own directory scan | Resolved: uses `listIncrements` |
| F4: 132 cold artifacts had no external references | Resolved: moved to the ignored archive; `git rm` staged |
| F5: the archive must stay gated in CI | Resolved: the dual-store resolver always reads it |
| F6: a pruner could delete a cited record | Resolved: scans `spec/`, `AGENTS.md`, `README.md`; refuses |

## Verification

- `npm run test:plan-prune` → 9 passed, 0 failed.
- `npx tsx scripts/check-loop-artifacts.ts` → 0 errors, 24 pre-existing warnings.
- `npm run check-registers:strict` → PASS.
- `npm run check-anchors` → predicates current.
- `npm run lint:ts` → green (190 files).
- `npm run check-script-quality` → PASS (162 scripts, 0 hard).
- `npx tsx scripts/plan-prune.ts --today 2026-12-10` → 0 eligible of 0 local records (the local store is new).
- `npm run check:fast` and `npm run check` → run at close.

## Session performance

- **Outcome vs done bar.** Met: the dual store, the pruner, the trim, and the
  docs are in place; the archive still validates.
- **Scope adherence.** Increment F only; the 132 moved files are the one-time
  trim the plan named.
- **Verification quality.** The pruner's nine cases, the loop gate, the
  register gate, the anchor gate, lint, and quality ran.
- **Rework.** Three reader fixes (AAR path, date parser, audit scan).
- **Cost and effort.** One session; five readers, one pruner, one test, 132
  moved files.
- **Planning-phase intervention.** The programme cold pass (increment A);
  increment F is a self pass.
- **User intervention.** One: "continue."

## Changelog entry

**Title:** Increment retention

**Summary:** New increment records now live in a local, ignored store and are pruned after 30 days; the historical archive stays tracked and gated. A pruner refuses cited records and missing changelog headings, and 132 uncited cold artifacts left git.

- Adds `plansDirs` and a dual-store `listIncrements`; `HOLONOVEL_PLANS_DIR` overrides the local root.
- Updates the six readers to resolve records from either store; the archive still validates in CI.
- Adds `plan-prune`: 30-day dry run by default, `--apply`, a seven-day trash, and refusals for cited records and missing changelog headings.
- Moves 32 `plan.cold` directories and 12 `evidence.json` files (132 files) to the ignored archive.
- Adds `test:plan-prune` as a fast gate and updates the retention docs and layer map.

LOOP PAUSED
