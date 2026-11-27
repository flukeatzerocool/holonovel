# Stage 3 — design critic

Reviewer: review (fresh context)
Reads: 6 of 6

## Findings

1. **[Blocker][design]** `phaseProjects=[3..9]` conflated the dispatcher's
   default selection (`[7,8]`) with the allowlist, so the default profile would
   scan seven projects. *Disposition:* split `defaultProjects` (selection) from
   `phaseProjects` (allowlist); Infobroker `defaultProjects=[7,8]`.
2. **[Blocker][design]** The A1a gate asserted five live sections, then T4 adds
   a sixth before the gate reruns. *Disposition:* exact counts use a fixture;
   the live parity test reads the parser's count.
3. **[Blocker][design]** Sync compared against a hand-made export; A2 removes a
   section and never re-exports, so sync could not pass. *Disposition:* T17
   re-exports after the Done move, then syncs.
4. **[Major][design]** Token-to-bot-id mapping was unstated; `expectedAuthors`
   depends on it. *Disposition:* T9 records numeric ids from `GET /api/v2/user`
   and requires `AIP_TOKEN_IMPL` to be `impl[0]`.
5. **[Major][design]** A2's expected-file set omitted the replay `aar.md`.
   *Disposition:* added to the plan's A2 files and T15.
6. **[Major][design]** The probe could be re-claimed from Ready.
   *Disposition:* move it to Intake, then mark it done.
7. **[Major][design]** STOP is profile-local and does not interrupt a running
   worker. *Disposition:* documented `state/holonovel/STOP`, new-claims-only,
   and the process-kill backout.
8. **[Major][design]** The worker ran from the Vikunja host, not the target
   repo. *Disposition:* Holonovel `agentHost=/home/fluke/Holonovel`, with the
   two agent files copied there.
9. **[Major][design]** A partial import could strand a card outside a bucket.
   *Disposition:* create-then-move with an error report; sync checks bucket.
10. **[Major][design]** `--project abc` passed the non-empty check as `NaN`.
    *Disposition:* positive-integer validation in `resolveProjectIds`.
11. **[Nit][clarity]** `holonovel.json` omitted `baseUrl`. *Disposition:* added.
12. **[Nit][design]** Rollback needed a delete the client refuses.
    *Disposition:* UI deletion named; no client delete call.
13. **[Nit][design]** `v-tests` entry unused by the pilot. *Disposition:* kept
    for later cards, documented as unused.

## Unknowns

- `preflight` readiness details for an imported card.
- Vikunja v2 project/bucket/label/member endpoints; a new project's kanban view.
- `opencode` agent/config resolution and write scope outside cwd.
