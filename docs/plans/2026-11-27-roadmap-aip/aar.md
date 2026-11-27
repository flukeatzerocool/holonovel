# AAR — Roadmap automation AIP/Vikunja program

**Session:** 2026-11-27 · **Plan:** `docs/plans/2026-11-27-roadmap-aip/plan.md` (sha256 `c302b2bf…`)

## What was supposed to happen

Four phases: A1a a shared roadmap parser and JSON export with a test gate;
A1b an AIP profile layer; A1c a local board, importer, and sync check with a
dry run; A2 one supervised B/N/X card after the user's plan approval and
acceptance.

## What happened

- **A1a — done.** `scripts/lib/roadmap.ts` is the shared boundary parser;
  `scripts/roadmap-export.ts` emits schema 1; `scripts/test-roadmap-export.ts`
  proves 26 cases including five hash mutations and gate/export parity. The
  gate is wired as `test:roadmap-export`; the AGENTS table and layer map are
  regenerated; the A1b schedule was added and later removed when A1b shipped.
- **A1b — done.** `harness/src/profile.ts` plus `profiles/infobroker.json` and
  `profiles/holonovel.json`. `defaultProjects` is separate from the
  `phaseProjects` allowlist, so Infobroker still defaults to 7 and 8. The
  dispatcher refuses an empty list and an invalid `--project` before any board
  call, and the launcher takes `agentHost` and the profile's agent names.
  Harness suite: 98/98; typecheck clean. No commit: `/home/fluke/Vikunja` is not
  a git repository; a tar snapshot is the backout.
- **A1c — done live.** Project 16 (`Holonovel — Roadmap`), nine buckets, the
  full label set, and the operator as the only member. Five cards imported with
  key/hash markers; sync is clean; a seeded Ready probe is selected by the dry
  run and then closed; no live agent ran.
- **A2 — not started.** It waits for the user's plan approval. A precondition
  surfaced during A1c: the pilot's five bot users are absent from the restored
  database and their old role tokens return HTTP 401.

## What went right

- The parser's gate/export parity test caught the boundary rule early; the
  fixture-based count kept the gate green when the corpus grew.
- The profile refactor preserved the Infobroker defaults, proved by the
  original 77 tests plus 21 new ones.
- The live board and sync proved the export/import seam, not just the fixtures.

## What went wrong

1. **Bot identities are missing.** `GET /users?q=bot` returns zero users; all
   five role tokens return 401. The board reuses the operator id (2). A2 cannot
   use bot-authored PLAN/HANDOFF comments until the users exist.
   *Disposition:* scheduled on `ROADMAP.md` (`AIP bot identity and token
   provisioning`, 2026-11-27).
2. **Podman compose blocked on the db healthcheck.** Rootless crun cannot exec
   the healthcheck (`oom_score_adj` permission denied), so the db stays
   "unhealthy" while accepting connections; `podman start vikunja` starts the
   app. *Disposition:* recorded in the runbook (record-and-close).
3. **Vikunja's idempotency answers.** An unchanged PATCH returns 304 and a
   duplicate label returns 400/8001; the client treated both as failures.
   *Disposition:* fixed in `vikunja.ts`; re-import is now a clean update and sync
   stays clean.

## Verification

| Check | Result |
|---|---|
| `npm run test:roadmap-export` | 26 passed, 0 failed |
| `npm run check:fast` (Holonovel) | PASS, 49 gates |
| Harness `npm test` | 98 passed, 0 failed |
| Harness `npm run typecheck` | exit 0 |
| `roadmap:export` count | 5 sections |
| `roadmap-sync` (live) | clean, 5 sections / 5 cards |
| Dry run | selected probe #35 |
| Bot tokens | 401 (scheduled) |

## A2 status

The replay plan is not drafted yet; it will be presented for approval as its
own increment. Its card needs bot-authored comments, so the provisioning
roadmap item is a precondition, not a finding against this increment.

## Changelog entry

**Title:** Roadmap automation: shared parser, JSON export, and local board

**Summary:** A1a adds the shared ROADMAP.md parser and a schema-1 JSON export
with a hash-stability gate; A1b adds the AIP profile layer and the empty-project
refusal; A1c provisions the local Vikunja board, imports one card per roadmap
section, and proves the sync check and dry run. A2 remains at its user gates.

- Add `scripts/lib/roadmap.ts`, `scripts/roadmap-export.ts`, and their gate
- Wire `test:roadmap-export` into the manifest and the AGENTS table
- Add the `AIP_PROFILE` layer with `infobroker` and `holonovel` profiles
- Refuse an empty project list and an invalid `--project` before any board call
- Import five roadmap cards with key/hash markers and safety labels
- Record the board runbook and the bot-provisioning precondition

LOOP PAUSED
