# Plan — I0: worklist, baseline, and harness snapshot

**Status:** draft, not executed · **Date:** 2026-11-29 · **Kind:** planned · **Depth:** standard
**Program:** `program.md` (the approved program; this file is its I0 slice)
**Rollback cost:** 0 (planning only; no source edit)

**Done bar:** the review set is pinned to `origin/main..7d9e66a`, `scope.json` records
the base, tip, 220-path count, and path-list SHA-256, `worklist.md` covers 220/220
paths with one chunk each, `npm run check:fast` and `npm run check` are green
un-piped, the harness snapshot excludes `state/`/`.env`/the database and its
SHA-256 is recorded, and no source file changes.

## Context

The 30-commit unpushed range contains 220 changed paths. The review and the
five process fixes are a program (`program.md`) split into eleven increments.
I0 establishes the falsifiable review set and the baseline the later increments
compare against. It does not review or fix anything.

## Steps

1. Pin the set: `BASE=$(git rev-parse origin/main)`, `TIP=7d9e66a`; run
   `git rev-list --count $BASE..$TIP`, `git diff --name-status $BASE..$TIP`, and
   `npm run status`; write `scope.json` with base, tip, 220 count, and the SHA-256
   of the sorted path list. Verify the count is 220 and the path-list hash is
   stable across two runs.
2. Baseline: `npm run assemble && npm run check:fast` and `npm run check`
   un-piped; record the exit codes, the per-gate PASS lines, and the trailing
   tokens. If the baseline is red, stop and fix it as its own commit before
   any review work.
3. Harness baseline: `cd /home/fluke/Vikunja/harness && npm test && npm run typecheck`;
   record the counts and exit codes.
4. Snapshot: `tar -C /home/fluke/Vikunja --exclude="harness/state" --exclude="harness/node_modules" --exclude="harness/.env" -czf /home/fluke/Vikunja/harness-snapshot-20261129.tar.gz harness`;
   `chmod 600` it; `tar -tzf` must show no `tokens.env`, `.env`, or `db`;
   record SHA-256 and size.
5. Generate `worklist.md` from `git diff --name-only $BASE..$TIP`: one row per
   path with path, change type, chunk (C1–C6), lens, source/generated class,
   and status. Assert 220 unique rows with `comm`.
6. Existing-check discovery: `npm run gates -- --list`; grep `scripts/` and
   `holonovel/scripts/` for `Files expected`, `derived`, `Session performance`,
   `performance`, `auto-accept`, and `label`; record why no existing check
   covers each planned addition.
7. Record decisions D1–D8 and the user's ruling; if a ruling changes scope,
   amend `program.md` before execution.

## Files expected

- `docs/plans/2026-11-29-unpushed-delta-review-i0/program.md`
- `docs/plans/2026-11-29-unpushed-delta-review-i0/plan.md`
- `docs/plans/2026-11-29-unpushed-delta-review-i0/tasks.md`
- `docs/plans/2026-11-29-unpushed-delta-review-i0/aar.md`
- `docs/plans/2026-11-29-unpushed-delta-review-i0/worklist.md` (planned output)
- `docs/plans/2026-11-29-unpushed-delta-review-i0/scope.json` (planned output)

No other path is an edit target.

## Verification

| Step | Command | Expected |
|---|---|---|
| 1 | `git rev-list --count origin/main..7d9e66a` | `30` |
| 1 | `git diff --name-only origin/main..7d9e66a \| wc -l` | `220` |
| 2 | `npm run check:fast` | `check:fast: PASS`, 50 baseline gates |
| 2 | `npm run check` | 0 errors, warning count recorded |
| 3 | harness `npm test` / `npm run typecheck` | green / exit 0 |
| 4 | `tar -tzf ... \| grep -E 'tokens.env\|\.env\|db'` | no match |
| 5 | `comm` path-list comparison | 220/220, no duplicates |
| 6 | `npm run gates -- --list` | manifest printed; no duplicate checker |

## Risks and rollback

- **Wrong pin.** A moving `HEAD` would change the set. Guard: the literal
  `7d9e66a` tip and the `scope.json` path-list hash. Rollback: delete the
  increment directory.
- **Credential leak in the snapshot.** Guard: exclude `harness/state`,
  `.env`, and the database; verify with `tar -tzf`; mode 0600. Rollback:
  delete the snapshot.
- **Baseline red.** Guard: stop I0 and fix the baseline as its own commit.
  Rollback: none; no source edit yet.

## Decisions

1. **Pin to a literal tip, not `HEAD`.** *Rejected:* `origin/main..HEAD`, which
   moves when I0 commits. Why: the review set must be stable. **Recommend: `7d9e66a`.**
2. **Snapshot source/config only.** *Rejected:* whole `harness/` including
   `state/`. Why: state holds live role tokens. **Recommend: exclude state,
   modules, and `.env`.**
3. **No source edits in I0.** *Rejected:* start the review early. Why: the
   worklist is the falsifiable record. **Recommend: planning only.**

## Changelog entry

**Title:** Unpushed-delta review program: worklist and baseline

**Summary:** Pin the 30-commit review set, record the 220-path worklist, and
snapshot the external harness before the review begins.

- Pin `origin/main..7d9e66a` and hash the path list
- Generate the 220-path review worklist
- Record baseline `check:fast`, `check`, and harness tests
- Snapshot the harness without state or credentials
