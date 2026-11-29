# AAR — I8: AAR performance fields and P2 reclassification

**AAR: PASS** — new AARs must carry a `## Session performance` section and a
planning-phase intervention line; the ten 2026-11-28 files are backfilled from
the board record; the derived-surface class is reclassified P2 and linked to
I6. `check:fast` is 52/52.

## 1. What was supposed to happen

I8 made AAR performance measurement honest: a stable section, a planning-phase
intervention count, a baseline-aware checker, ten backfills, and the P2
register row for the repeated derived-surface omission.

Done bar: checker + self-test + gate; ten backfills; P2 row; full gate green.

## 2. What happened

| Step | Result |
|---|---|
| 1 | `scripts/lib/aar-performance.ts` + `scripts/check-aar-performance.ts`; default cutoff 2026-11-29 |
| 2 | Four-case self-test; `test:aar-performance` 4/4 |
| 3 | `check-aar-performance` wired fast/full; AGENTS table regenerated |
| 4 | Ten 2026-11-28 AAR files backfilled; counts: 0, 1, 0, 2, 1, 0, 0, 3, 1, 1 |
| 5 | P3→P2 derived-surface row added to the register, linked to I6 |
| 6 | `docs/plans/README.md` documents the fields |
| 7 | Checker PASS; self-test 4/4; registers PASS; `check:fast` 52/52; full check PASS |
| 8 | This AAR; close with `session:close --single` |

### Verification

| Check | Result |
|---|---|
| `check-aar-performance` | PASS (since 2026-11-29) |
| `test:aar-performance` | 4/4 |
| `check-registers` | PASS |
| `check-gate-table` | PASS |
| `check:fast` | 52/52 PASS |
| full `check` | 0 errors, 321 warnings; test:all 60/60 |

## 3. What went right

- The checker treats the section as the contract, not the prose, so AARs keep
  their own voice.
- The backfill uses the board timestamps: campaign-less 1, index-split 4: 2,
  index-split 5: 1, ruleset creation: 3, tin lanterns: 1, the rest 0.
- The P2 row states the recurrence and the I6 resolution rather than leaving the
  class as a P3 note.

## 4. What went wrong

- The first checker required the exact `## Session performance` heading and
  failed the earlier 2026-11-29 increments that use `## 5. Session performance`;
  the regex now accepts the optional number.
- The ten backfills needed individual insertion points because two AARs have no
  performance section and one is a short supersession record.

## 5. Session performance

- **Outcome vs done bar.** Met: checker, ten backfills, P2 row, 52/52.
- **Scope adherence.** AAR/docs/scripts/register only; no server or spec body
  change.
- **Verification quality.** The self-test covers the section/line; the corpus
  check runs the rule from the cutoff; the full gate is the aggregate.
- **Rework.** One regex relaxation after the first corpus run.
- **Cost.** Four script runs, `check:fast`, and the full check.
- **Planning-phase intervention.** None.
- **User intervention.** None during I8.

## 6. Findings

- A-3 is resolved: the performance section and planning count are gated for new
  AARs, and the 2026-11-28 files carry the board-derived counts.
- The derived-surface class is P2 and resolved by I6.
- A-2 (auto-accept policy) remains scheduled to I9.

## Changelog entry

**Title:** AAR performance fields and the P2 derived-surface classification

**Summary:** New AARs must report planning-phase intervention; the 2026-11-28
records are backfilled, and the repeated derived-surface gap is P2.

- Add the AAR performance rule, checker, and four-case self-test
- Wire `check-aar-performance` into the fast/full manifest
- Backfill ten 2026-11-28 AAR files with board-derived counts
- Record the derived-surface P3→P2 reclassification and the I6 resolution

LOOP PAUSED
