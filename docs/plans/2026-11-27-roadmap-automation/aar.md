# AAR — custom runner (superseded)

**Status:** superseded 2026-11-27 by `docs/plans/2026-11-27-roadmap-aip`.

## What happened

This increment proposed a bespoke runner for the roadmap: a parser, a state
machine, four command-line helpers, and a fixture-only core. Its cold pass
(`plan.cold/report.md`) found that the integration surface was too large to
review safely and that the machine duplicated claims, leases, STOP, and
verifier independence the Agent Increment Pipeline already owns.

## Disposition

- The custom-runner scope is **abandoned**; the AIP/Vikunja program plan
  supersedes it and records the reused pipeline instead.
- The shared roadmap parser survives as A1a in the successor plan.
- The cold-pass finding is record-and-closed: the user chose the task-board
  route on 2026-11-27, and the successor plan records the pivot.
- No files from this plan were committed.

LOOP PAUSED
