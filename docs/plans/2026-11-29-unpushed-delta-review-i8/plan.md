# Plan — I8: AAR performance fields and P2 reclassification

**Status:** executing · **Date:** 2026-11-29 · **Kind:** planned · **Depth:** standard
**Program:** `../2026-11-29-unpushed-delta-review-i0/program.md` (I8 slice)
**Finding:** A-3 — AAR performance sections undercount planning-phase intervention.
**Rollback cost:** 1 (AAR/docs edits and one new gate)

**Done bar:** `check-aar-performance` requires the stable section and the
planning-phase line for AARs dated 2026-11-29+, the ten 2026-11-28 AAR files are
backfilled with board-derived counts, the derived-surface P3→P2 row is in the
register, `check:fast` is 52/52, and the full gate is green.

## Context

The 2026-11-28 AARs say "user intervention: none" while the board records
operator replans; two AARs have no performance section. I6 added the mechanical
plan check. I8 makes the AAR measurement honest and resolves the P2
classification of the repeated derived-surface gap.

## Steps

1. Add `scripts/lib/aar-performance.ts` and `scripts/check-aar-performance.ts`
   (`--since`, `--all`, `--json`, `--help`); the default cutoff is 2026-11-29.
2. Add `scripts/test-aar-performance.ts` (4 cases) and the package scripts.
3. Wire `check-aar-performance` into the fast/full manifest; regenerate the
   AGENTS table; run `check-gate-table`.
4. Backfill the ten 2026-11-28 AAR files with a `## Session performance`
   section and a `Planning-phase intervention` line; the counts come from the
   board record (campaign-less 1, index 4: 2, index 5: 1, ruleset creation: 3,
   tin lanterns: 1, the rest 0).
5. Add the P3→P2 derived-surface row to `spec/audit/review-register.md`; link
   it to I6.
6. Document the field in `docs/plans/README.md`.
7. Run `check-aar-performance`, `test:aar-performance`, `check-registers`,
   `check:fast` (52), and the full `check`.
8. Close with `session:close --single`.

## Files expected

- `scripts/lib/aar-performance.ts` (new)
- `scripts/check-aar-performance.ts` (new)
- `scripts/test-aar-performance.ts` (new)
- `scripts/lib/gate-manifest.ts`
- `package.json`
- `AGENTS.md`
- `docs/plans/README.md`
- `spec/audit/review-register.md`
- the ten `docs/plans/2026-11-28-*/aar.md` files
- `docs/plans/2026-11-29-unpushed-delta-review-i8/plan.md`
- `docs/plans/2026-11-29-unpushed-delta-review-i8/tasks.md`
- `docs/plans/2026-11-29-unpushed-delta-review-i8/aar.md`

## Verification

| Step | Command | Expected |
|---|---|---|
| 2 | `npm run test:aar-performance` | 4/4 |
| 3 | `check-gate-table` | PASS |
| 4 | `npm run check-aar-performance` | PASS |
| 5 | `check-registers` | PASS |
| 7 | `check:fast` | 52/52 |
| 7 | `npm run check` | 0 errors; test:all 60/60 |

## Risks and rollback

- **Legacy AARs fail retroactively.** Guard: default `--since 2026-11-29`; the
  ten 2026-11-28 files are backfilled but not required.
- **Backfill invents interventions.** Guard: counts come from the board
  timestamps; zero is written explicitly.
- **A new gate breaks the 52 count.** Guard: one gate only; self-test is a
  package script, not a manifest row.

## Decisions

1. **Gate the section, not the prose length.** *Rejected:* require every bullet
   verbatim. Why: AARs vary. **Chosen: section + planning line.**
2. **Backfill all ten, including the superseded v1.** *Rejected:* only the nine
   shipped. Why: the v1 record is an AAR too and its planning intervention is
   real. **Chosen: ten.**
3. **P2, not P3, for derived surfaces.** *Rejected:* keep the AAR P3. Why: the
   class recurred four times and caused a gate failure. **Chosen: P2 row.**
