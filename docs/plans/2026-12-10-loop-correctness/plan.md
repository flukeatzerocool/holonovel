# Loop correctness and open-set drain

**Done bar:** the terminal token is the last standalone token; the parser has
five regression tests; the 16 non-conforming AARs carry a standalone token; the
14 open increments are classified with terminal dispositions; `status` prints
the open count; `check-registers:strict`, `check:fast`, and
`test:loop-artifacts` pass.
**Review cap:** 2 passes; used 1 (self).
**Rollback cost:** 1.

## Scope

Increment A of `docs/plans/2026-12-10-infobroker-lessons-programme.md`. Fix the
first-match token parser, normalise the AARs, drain the open set, and report the
count.

## Files

- `scripts/lib/loop-artifacts.ts` — terminal-token predicate and fallback.
- `scripts/test-loop-artifacts.ts` — five regression cases.
- `scripts/loop-audit.ts` — open count and names.
- `scripts/status.ts` — open count line.
- `docs/plans/README.md` — "last standalone line" contract.
- 16 `docs/plans/*/aar.md` — terminal token; 9 dispositions.
- `ROADMAP.md` — social-graph F1 item.
- `spec/audit/review-register.md` — Scheduled-roadmap row if present.
- `~/.config/opencode/state/skill-findings.md` — SK-45 (uncommitted).
- `CHANGELOG.md` — dated entry.

## Steps

1. Dry-run the new predicate over all 170 records; record the table.
2. Implement the predicate and the warning fallback.
3. Add the five tests.
4. Normalise the 16 AARs by classified disposition.
5. Write the nine dispositions; schedule social-graph; add SK-45.
6. Add the open count to `loop-audit` and `status`.
7. Update the README contract; add the CHANGELOG entry; close the AAR.

## Red test

An AAR with `LOOP OPEN` in prose and `LOOP PAUSED` as the last standalone line
must read PAUSED (it reads OPEN today).

## Acceptance

`npm run test:loop-artifacts`, `npm run check-registers:strict`, and
`npm run check:fast` pass; `status` prints `open increments: 5`.
