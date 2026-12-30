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
`[7, 8]` default projects; `holonovel` points at this repository and project
16 with `.holonovel-state/plans` as its local increment store. An empty project
list and an invalid `--project` are refusals (exit 2), not fallbacks.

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

## Protocol, roles, and modes

Every state transition is a job-board comment with a fixed prefix; comments
without a prefix are conversation and cannot gate. The reviewer and verifier
post stage-tagged verdicts, and each worker role may only post its own packet
class through `/home/fluke/Vikunja/harness/bin/aip comment`:

```
PLAN     path=<repo-relative> sha256=<hash> evidence=<path>
STEP     n=<i> files=<...> command=<...> result=<exit/fingerprint>
HANDOFF  gate=<command> exit=<code> files=<a,b,c> diff=<n,+x/-y>
         residual=<risk> rollback=<cost/method>
VERDICT  stage=plan pass|fail findings=<n> evidence=<raw>
VERDICT  stage=verify pass|fail findings=<n> evidence=<raw>
```

- Role binding (`AIP_WORKER_ROLE`): `planner` may post `PLAN` only;
  `plan-reviewer` may post `VERDICT stage=plan` only; `implementer` may post
  `STEP`/`HANDOFF` only; `verifier` may post `VERDICT stage=verify` only.
  Cross-role packets, unknown roles, and a worker marker (`INFOBROKER_AIP_WORKER=1`)
  without a role are refused. Operator/helper tooling without the marker stays
  permitted but stage validation still applies.
- A plan-review verdict never satisfies verification. Verification requires
  `VERDICT stage=verify` posted after the latest accepted implementer
  `HANDOFF`; a legacy unstaged verdict never advances `Verify -> Acceptance`.
  A passing post-HANDOFF stage=verify verdict may suppress a duplicate
  verifier launch; a conflicting or mismatched verdict never does.
- The launcher injects `AIP_WORKER_ROLE`, `INFOBROKER_AIP_WORKER=1`, the
  profile, and the role token. Ad-hoc `/tmp` verifier helpers and direct
  `opencode run` worker launches are retired; dispatch and `bin/aip` are the
  supported path.

### Full mode (default)

```sh
cd /home/fluke/Vikunja/harness
bin/aip programme-cards --manifest /path/to/programme.json --dry-run
bin/aip programme-cards --manifest /path/to/programme.json
bin/aip-loop.sh --drain
```

Full mode runs planner -> plan reviewer -> implementer -> verifier (or human
Acceptance for `v-manual`/`A2-review`). `--drain` continues through chained
increments until a clean cycle finds no planned/claimed/advanced work and no
failure, passing failed cycles until the cycle cap or STOP; it stops naturally
at a human Acceptance gate or Blocked card.

### Programme cards and label policy

The manifest is schema 1 with `programme: { title, slug }` and an ordered
`cards` list (`key`, `title`, `description`, optional `priority`, `labels`,
`autoAccept`, and preplanned `planPath`/`planSha256`/`evidencePath`). New
cards move to Intake, carry `<!-- programme:key=<key> -->`, get labels and
priority, and are chained with blocking relations between consecutive cards so
increments run in order. Reruns are idempotent by key; dry-run writes nothing;
invalid policy or labels absent from project state are refused before writes;
the token comes from the environment and is never printed.

Default labels are `A2-review`, `v-manual`, and `blast-med`, so cards are
human-reviewed. An auto-accept set (`v-tests`/`v-register`/`v-build` plus
`blast-low`/`blast-med`) requires explicit `autoAccept: true`; `A2-review`,
`v-manual`, `H-human`, `cp-*`, and `blast-high` veto auto-accept; a missing
verifier label refuses. Roadmap import uses the same shared policy predicate
and stays human-reviewed by default.

### Preplanned mode (opt-in)

```sh
cd /home/fluke/Vikunja/harness
bin/aip programme-cards --manifest /path/to/programme.json --approve
# writes state/holonovel/programme-approvals/<slug>.json (0600)
bin/aip-loop.sh --preplanned   --approval state/holonovel/programme-approvals/<slug>.json --drain
```

`--approve`/`approve-programme` is operator-only and verifies the programme
file hash, every plan under `plansDir` (sha256 match and a non-empty
`## Files expected`), and refuses missing paths/hashes or worker invocation.
The record is `{ schema: 1, programme: { path, sha256 }, cards: [{ key,
planPath, planSha256 }] }`. Preplanned mode disables planner and reviewer
launches; a Ready card is accepted only with a `PLAN` carrying `path`,
`sha256`, `source=preplanned`, `programme`, and `approval` matching the record
and current plan hash. Missing fields, stale hashes, or an unapproved
programme are refused before implementer claim. A fresh implementer and the
mandatory verifier/human-acceptance path remain. Full mode stays the default;
the fixture-level comparison is four worker launches (planner, reviewer,
implementer, verifier) in full mode versus two (implementer, verifier) in
preplanned mode, with human gates unchanged.

## Startup preflight and explicit fallback

`dispatch`, `bin/aip-loop.sh`, and `bin/aip run-preflight` run startup checks
before acquiring a lock or launching a worker. Named failure classes:
`token-missing`, `board-unreachable`, `project-state-missing`, `agent-missing`,
`verifier-registry-missing`, and `verifier-registry-unapproved`. The token is
never printed; diagnostics redact the token and Bearer headers. A preflight
failure exits the loop with status 2 and claims nothing.

A board outage never triggers a silent bypass. If the operator explicitly
chooses direct execution, record it:

```sh
cd /home/fluke/Vikunja/harness
bin/aip fallback-record --programme holonovel --reason "board unreachable; operator chose direct execution"
```

This appends a ledger entry with `mode: "direct-fallback"` and a redacted
reason (no token or card comment text). Direct fallback bypasses the plan and
verification gates and is visible in the report; there is no automatic
fallback.

## Read-only worker surface

Reviewers and verifiers use the validated wrapper instead of compound shells:

```sh
/home/fluke/Vikunja/harness/bin/aip git status --short
/home/fluke/Vikunja/harness/bin/aip git diff --stat
/home/fluke/Vikunja/harness/bin/aip git log -n 5 --oneline
/home/fluke/Vikunja/harness/bin/aip git ls-files
/home/fluke/Vikunja/harness/bin/aip git check-ignore <path>
/home/fluke/Vikunja/harness/bin/aip git grep <pattern>
/home/fluke/Vikunja/harness/bin/aip git rev-parse HEAD
/home/fluke/Vikunja/harness/bin/aip git show HEAD:<path>
/home/fluke/Vikunja/harness/bin/aip hash <file>
```

The wrapper refuses mutating/unknown git subcommands and option injection
(`--output`, `--ext-diff`, `--textconv`, `--git-dir`, `--exec-path`, etc.) and
uses no shell interpolation. Worker `bin/aip` subcommands are `comment`, `card`,
`comments`, `plan-check`, `git`, and `hash`; operator commands
(`run-preflight`, `fallback-record`, `programme-cards`) are refused under a
worker marker or role. Single read-only commands (`npm test`, `npm run
check:fast`, `npm run test:<name>`, `git status`) remain allowed; writes,
installs, resets, pushes, redirects, compound commands, and `npx tsx scripts/*`
are refused. Known limits: live canaries (`C-canary`, `C-live-benchmark`) are
optional and operator-gated; no automatic fallback; historical cards are not
rewritten.

## Run ledger

Each live dispatcher cycle appends one JSONL record to
`state/<profile>/runs.jsonl`. A record carries the phase, start/end timestamps,
duration, mode (`full-aip`, `preplanned`, `direct-fallback`), failure classes,
counts (`verifier_runs`, `verifier_skipped`, `auto_accepted`, etc.), card
metric rows, failures, and notes; it never carries prompts, comments, tokens,
or card text. Usage fields are recorded only when the launcher emits a
step-finish usage event; otherwise wall duration stays and token/cost fields
stay absent rather than fabricated zeros. The schema is enforced by
`scripts/lib/aip-ledger.ts` and `npm run test:aip-ledger`.

```sh
cd /home/fluke/Vikunja/harness
AIP_PROFILE=holonovel npm run report
npm run report -- --gate
# or: node src/report.ts --gate /home/fluke/Vikunja/harness/state/holonovel
```

The summary aggregates mode, failure classes, verifier runs/skips, and
auto-accepts by program and card. `--gate` is an operator dashboard gate, not
a replacement for dispatch transitions: it exits 1 on a card with
`verifier_skipped > 0` and `verifier_runs == 0`, a card with
`auto_accepted > 0` and `verifier_runs == 0`, an unknown mode, or a preplanned
record with planning activity; it exits 0 on a clean ledger.

The 2026-11-28 run predates the ledger; its reconstructed record is
`docs/plans/2026-11-29-unpushed-delta-review-i7/performance.md`. A dry-run cycle
does not write a ledger record.

## Auto-accept policy

The dispatcher's predicate is `autoAcceptAllowed`: a card is eligible only when
it carries `v-tests`, `v-register`, or `v-build`, carries `blast-low` or
`blast-med`, carries no `A2-review`, `v-manual`, `H-human`, `blast-high`, or
`cp-*` veto label, and has a genuine post-HANDOFF `VERDICT stage=verify`
pass. `v-manual`, `blast-high`, a missing blast label, any checkpoint label,
or an `A2-review` card keeps the human acceptance path. Programme manifests
default to `A2-review` + `v-manual` + `blast-med`; auto-accept labels require
explicit `autoAccept: true`.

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
3. Run one live verifier pass (supervised) and confirm a `VERDICT stage=verify
   pass` comment is posted with raw gate output and the approved plan hash.
4. Record the audit in the run ledger; `npm run report -- --gate` shows the
   per-program and per-card verifier row, mode, failure classes, and anomalies
   (the ledger stores numeric counts/modes only, never prompts, comments, or
   tokens).
