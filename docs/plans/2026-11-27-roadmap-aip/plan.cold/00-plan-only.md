# Roadmap automation — AIP/Vikunja program

**Status:** cold-passed plan; this session executes all four, with A2 stopping at its approval and acceptance gates · **Date:** 2026-11-27
**Kind:** planned · **Depth:** standard · **Change class:** tooling, pipeline configuration, local board; the server is untouched · **Rollback cost:** 1 for A1a/A1b, 2 for A1c, 0 for A2 (0 add, 1 reversible, 2 destructive)
**Increment:** `docs/plans/2026-11-27-roadmap-aip` (one program AAR for A1a–A1c; A2's replay carries its own)
**Supersedes:** the custom-runner plan at `docs/plans/2026-11-27-roadmap-automation` (its AAR records the supersession)
**Evidence:** `ROADMAP.md`; `docs/plans/README.md`; `scripts/check-roadmap.ts`; `scripts/lib/gate-manifest.ts`; `package.json`; `AGENTS.md`; `.gitignore`; the AIP design at `/home/fluke/Vikunja/design/agent-increment-pipeline.md`; the harness sources and `README.md`; the cold report at `plan.cold/report.md`.

## Program map

| Increment | Repository | Deliverable | Done bar |
|---|---|---|---|
| **A1a** | Holonovel | Shared parser, export, test gate, runbook | Export stable and hash-sensitive; `check:fast` green; A1b scheduled |
| **A1b** | AIP harness | Profile layer for Holonovel | 77+ tests green; Holonovel profile loads; empty project list refuses; no board call |
| **A1c** | Both | Board, importer, sync, dry run | Board mirrors the roadmap; drift cases are unit tests; dry run selects a seeded Ready card; no live agent |
| **A2** | Both | Supervised B/N/X card | Card Done after your acceptance; section removed; sync passes; no push |

## A1a — Roadmap export

**Scope and contract.** `scripts/lib/roadmap.ts` is the shared parser;
`scripts/roadmap-export.ts` and `scripts/test-roadmap-export.ts` are the CLI and
test gate; `docs/roadmap-automation.md` is the runbook; edits touch
`scripts/check-roadmap.ts`, `package.json`, `scripts/lib/gate-manifest.ts`,
`AGENTS.md`, `ROADMAP.md`, and the superseded plan's `aar.md`. Schema 1 emits `title`, `key` (heading without
the trailing `(P0)`–`(P3)`), `priority`, `prioritySource`, `trigger`, `bullets`,
`sha256`; unmarked means `P2`/`default`. The hash covers the raw section from
`##` to the line before the next `##`, LF-normalized, trailing blanks stripped,
one newline appended; `## Non-goals` is parsed but excluded. The trigger runs to
a blank line, bullet, or heading. stdout is the default and `--out` writes the
same bytes. `check-roadmap.ts` imports the shared gate view unchanged; exact
rules and hash mutations are in `tasks.md`.

**Done bar:** `npm run test:roadmap-export` and `npm run check:fast` pass; the
export is byte-stable and hash-sensitive; the five-section check runs before
the A1b schedule; A1b is scheduled; no harness, board, or token is touched.

## A1b — Pipeline profile

**Scope.** A profile loader with `infobroker` (default, today's constants) and
`holonovel` (`agentHost` and `targetRepo` Holonovel, `plansDir` `docs/plans`,
state under `harness/state/holonovel`, no default projects until A1c). Selection is
`AIP_PROFILE`. `--project` wins, else `defaultProjects`; `phaseProjects` stays
the allowlist, so Infobroker still defaults to 7 and 8 (not all of 3–9). Both
empty refuses fatally before any board client. Registry path and packet come
from the profile. Files: `harness/src/profile.ts`, `profiles/{infobroker,holonovel}.json`,
`test/profile.test.ts`; edits to `config.ts`, `artifact.ts`, `preflight.ts`,
`dispatch.ts`, `provision-bots.ts`, `vikunja.ts`, `verify-registry.ts`,
`README.md`, and `ROADMAP.md` (remove the A1b section). Take a tar snapshot
under `harness/state/` first; no VCS, so record that in the AAR.

**Done bar:** `npm test` (77+ green) and `npm run typecheck` pass; the
Infobroker profile reproduces current behavior; the Holonovel profile loads; a
dispatcher run with an empty project list refuses; no board call is made.

## A1c — Board and import

**Scope.** Start the stack under podman; create the project, nine buckets,
labels, and private state (`state/holonovel/`, `tokens.env` at 0600); reuse the
five existing bots; import one card per section with key, hash, closing
condition, numeric priority, and safety labels; add sync and a dry run. Every
card carries `A2-review`, `v-manual`, `blast-med`; none can auto-accept. Cards
land in Intake; the pilot moves to Ready only after you approve its plan. If the
stack or token fails, stop and record the blocker; A2 does not start. Files:
`harness/src/{provision-board,roadmap-import,roadmap-sync}.ts`,
`profiles/holonovel-verifiers.json`, three tests; edits to `vikunja.ts`,
`types.ts`, `holonovel.json`, `prompts/implementer.md` (target-repo commit
rule, never push), `README.md`, and the runbook; plus
`.opencode/agents/{aip-implementer,aip-verifier}.md` (tracked) so the worker
runs in the target repo. The private state is `harness/state/holonovel/` at 0600; STOP is
`harness/state/holonovel/STOP` and halts new claims, not a running worker.

**Done bar:** the board mirrors the roadmap with hashes; sync passes and fails
on each seeded drift; a dry run selects a seeded Ready card and refuses a stale
hash; the pilot card is marked for human acceptance; no live agent runs.

## A2 — Supervised live card

**Steps.** 1. The agent writes `docs/plans/<date>-golden-replay/plan.md` with
`## Files expected` and a `tasks.md`; record its hash. 2. You approve it and
move the card to Ready. 3. One dispatcher cycle claims it; the implementer
posts PLAN/STEP/HANDOFF, executes, removes the roadmap section, writes the
replay AAR, and closes locally — no push; the dispatcher moves Agent → Verify.
4. `v-manual` moves Verify → Acceptance; you run `npm run check:fast`, check
hash, orphans, AAR, and upstream, then move it to Done. 5. Re-export, run sync, install no timer. Its files are the replay
plan, `tasks.md`, its `aar.md`, the fixtures it names, `CHANGELOG.md`, and the
roadmap section removal.

**Done bar:** one card reaches Done after your acceptance, the section is
removed, sync passes, no push occurred, and no timer is installed.

## Rollback

A1a: delete the new files; revert the package scripts, manifest row, AGENTS
table, and roadmap schedule. A1b: restore the tar snapshot, delete `profiles/`,
and restore `ROADMAP.md`; Infobroker is still the default. A1c: delete the
project and cards in the UI, delete `.opencode/agents/aip-*`, restore the A1c
snapshot, and remove `harness/state/holonovel/`. A2: no push, so a local revert
is the backout.

## Handoff

1. Read this plan, `tasks.md`, `docs/plans/README.md`, and `AGENTS.md`.
2. Run `npm run check:fast`; a red baseline is fixed first as its own commit.
3. Execute A1a → A1b → A1c from `tasks.md`; gate between phases.
4. Write the program AAR and close (two commits); then draft the A2 plan and
   stop for approval. After approval, run the cycle and stop for acceptance.
5. If approval is withheld, A2 remains scheduled on the roadmap and the card stays unclaimed.

## Open questions
None. Defaults: profile `holonovel`; export at `.holonovel-state/roadmap-export.json`; pilot verifier `v-manual`; no timer.
