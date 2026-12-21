# Roadmap automation

Operator runbook for the AIP/Vikunja program. This file holds operator steps;
the harness internals live in `/home/fluke/Vikunja/harness/README.md`.

## A1a — Roadmap export

```sh
npm run roadmap:export                 # schema-1 JSON to stdout (dry run)
npm run roadmap:export -- --out .holonovel-state/roadmap-export.json
```

- The output is `.holonovel-state/roadmap-export.json`, which is git-ignored.
  Do not track it.
- One entry per `##` section except `## Non-goals`. `key` is the heading
  without the trailing priority suffix; `sha256` covers the raw section,
  including comments, fences, and subheadings.
- Two runs are byte-identical. Any in-section edit changes the hash; a comment
  above the first section does not.
- `npm run test:roadmap-export` is the gate.

## A1b — Profile layer

`AIP_PROFILE` selects a profile under `/home/fluke/Vikunja/harness/profiles/`.
The `infobroker` profile is the default and reproduces the pilot's paths and
`[7, 8]` default projects; `holonovel` points at this repository and has no
default projects until the board exists. An empty project list and an invalid
`--project` are refusals (exit 2), not fallbacks.

## A1c — Board and import

```sh
# Start the local stack (podman; the compose healthcheck can stay "unhealthy"
# under rootless crun, so start the app directly if compose blocks):
cd /home/fluke/Vikunja && podman compose up -d
podman start vikunja
curl -fsS http://127.0.0.1:3456/api/v1/info

# Provision the project, buckets, labels, and private state:
cd /home/fluke/Vikunja/harness
export VIKUNJA_TOKEN=...            # operator token, environment only
AIP_PROFILE=holonovel node src/provision-board.ts

# Export, import, sync:
cd /home/fluke/Holonovel
npm run roadmap:export -- --out .holonovel-state/roadmap-export.json
cd /home/fluke/Vikunja/harness
AIP_PROFILE=holonovel npm run roadmap-import -- --export /home/fluke/Holonovel/.holonovel-state/roadmap-export.json
AIP_PROFILE=holonovel npm run roadmap-sync -- --export /home/fluke/Holonovel/.holonovel-state/roadmap-export.json
```

- One card per section in `Intake`; every card carries `A2-review`, `v-manual`,
  and `blast-med`, so no card can auto-accept.
- A create-then-move failure exits 1; re-running the import heals it by moving
  the card back to `Intake`. Sync stays red only when no card was created.
- STOP is `/home/fluke/Vikunja/harness/state/holonovel/STOP`; it stops new
  claims, not a running worker.
- The dry run selects a seeded `Ready` card and launches nothing. A probe card
  is ignored by sync (`key=probe-…`).

## Files-expected check

```sh
npm run check-plan-blast-radius -- --plan docs/plans/<date>-<slug>/plan.md
npm run check-plan-blast-radius -- --all --since 2026-11-28
```

The checker refuses a plan that names a trigger path but omits the derived
surfaces it rewrites: a spec edit requires the assembled and generated
surfaces, a version bump requires the version surfaces, and an `index.ts` line
shift with a structural edit requires the four holosuite anchor libraries. The
planner runs it before posting PLAN; the reviewer refuses a plan when it
reports a finding. `## Files excluded` suppresses a surface with a reason.

## Run ledger

Each live dispatcher cycle appends one JSONL record to
`state/<profile>/runs.jsonl`. A record carries the phase, start/end timestamps,
duration, counts, failures, and notes; it never carries prompts, comments,
tokens, or card text. The schema is enforced by `scripts/lib/aip-ledger.ts` and
`npm run test:aip-ledger`.

```sh
cd /home/fluke/Vikunja/harness
AIP_PROFILE=holonovel npm run report
# or: node src/report.ts /home/fluke/Vikunja/harness/state/holonovel
```

The 2026-11-28 run predates the ledger; its reconstructed record is
`docs/plans/2026-11-29-unpushed-delta-review-i7/performance.md`. A dry-run cycle
does not write a ledger record.

## Auto-accept policy

The dispatcher's predicate is `autoAcceptAllowed`: a card is eligible only when
it carries `v-tests`, `v-register`, or `v-build`, carries `blast-low` or
`blast-med`, and carries no `cp-` label. `v-manual`, `blast-high`, a missing
blast label, or any checkpoint label keeps the human acceptance path.

The 2026-11-28 batch applied `v-manual` to every import, so no card
auto-accepted. A pilot keeps that default and relabels **one** eligible card
after import, runs the dispatcher in dry-run first, and records a sampled audit
of the accepted card. Relabeling it `v-manual` is the rollback; existing Done
cards are not changed.

## Current state

The 2026-11-28 supervised batch completed: six cards became nine increments,
each with a PLAN review, a HANDOFF, operator acceptance, and an AAR. The bot
identities and role tokens are provisioned; the dispatcher claims as
`bot-impl-1` and the `v-manual` path is resolved.

`ROADMAP.md` is empty after the batch. Add a dated `##` section (1–3 bullets
and a `**Trigger:**`) before the next export/import; an empty roadmap imports
zero cards.

Every imported card still defaults to `A2-review`, `v-manual`, and `blast-med`.
To use the design's auto-accept path, relabel one eligible card after import as
`v-build` or `v-tests` with `blast-low` or `blast-med` and no `cp-` label, then
run the dispatcher in dry-run first. The harness README carries the exact
predicate; the v-manual path remains the default.

If a session crosses midnight, run `session:close --increment <name>` so the
close does not have to fall back to the newest directory by mtime.

## Verifier coverage runbook

1. Relabel one eligible card (verifier label `v-tests`, `v-register`, or
   `v-build` with `blast-low`/`blast-med` and no `cp-*` label).
2. Dry-run the dispatcher (`AIP_PROFILE=holonovel npm run dispatch -- --dry-run`)
   and confirm it plans a verifier claim for that card.
3. Run one live verifier pass (supervised) and confirm a `VERDICT pass` comment
   is posted with raw gate output and the approved plan hash.
4. Record the audit in the run ledger; `npm run report` shows the per-program
   and per-card verifier row (the ledger stores numeric counts only, never
   prompts, comments, or tokens).
