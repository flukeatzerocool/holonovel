# Stage 2 — Comprehension

Reviewer: review (fresh context)
Plan sha256: 6208b7ea9e44ac2cc4bd347cfd1be3ddea07406e376ed207ced81dc780c0931d
Reads: 2 of 2

## Stage 2 paraphrase

1. **What is built, and why.** A Vikunja board becomes the execution queue for
   Holonovel's roadmap by adding a profile layer to the existing Agent Increment
   Pipeline harness, rather than a custom runner whose cold pass found five
   blockers (plan extract, "Why the pivot").
2. **Ordered steps.** Baseline; profile loader plus `infobroker` default and
   `holonovel` profile; shared roadmap parser and JSON export; human board setup;
   importer and sync check; two agents, two prompts, verifier registry; dry-run
   dispatcher plus runbook; verification, AAR, schedule the successor increment.
3. **Done.** Listed artifacts exist; harness tests and `check:fast` pass; five
   cards mirror the roadmap with hashes; the sync check passes and fails on
   drift; the dry run selects the B/N/X card and refuses a stale hash; no live
   agent runs; AAR ends `LOOP PAUSED`. Verification is those commands plus a
   human CP-0 checklist.
4. **Undetermined.** What "B/N/X" denotes; the other four roadmap sections (only
   one title appears); total cost of the board step; whether one session
   suffices.

## Comparison findings

**[Blocker][clarity]** "Tokens stay in the environment" (plan.md:11) and "tokens
are environment-only" (plan.md:22) conflict with "`state/tokens.env` holds their
tokens at mode 0600" (plan.md:22, 296-298), which writes that file. The approver
reads "no file"; the plan creates a secrets file.

**[Major][clarity]** "The task board becomes the execution queue" (plan.md:7) is
delivered only as a dry run; plan.md:95-98 puts every live implementer/verifier
run, timer, and loop out of scope.

**[Major][clarity]** "It does not … change a roadmap item" (plan.md:9) vs
plan.md:384, 403 — `ROADMAP.md` is edited to schedule A2.

**[Major][clarity]** `Changes how the software behaves: no` (plan.md:1) vs
plan.md:381-384 — new `roadmap:export`, a `test:roadmap-export` manifest gate,
and AGENTS.md gate-table/layer-map edits.

**[Major][clarity]** §2 (plan.md:7-11) and §5 cost (plan.md:34-37) never say a
second repository is modified; plan.md:387-389 places the harness at
`/home/fluke/Vikunja/harness`, covering 19 of 26 Files-expected rows
(plan.md:359-373).

**[Major][clarity]** §2 omits the user's own CP-0 labor — stack start,
project/buckets/labels in the UI, two bot users, token and project-ID files
(plan.md:92, 289-298, 333-335); it appears only in §3/§6.

**[Major][clarity]** Superseding `docs/plans/2026-11-27-roadmap-automation`
(plan.md:53, 70-80); refactoring `scripts/check-roadmap.ts` onto the shared
parser (plan.md:329, 375); new runbook `docs/roadmap-automation.md`
(plan.md:348, 380); `harness/profiles/infobroker.json` (plan.md:361), which
touches the "unchanged" pilot.

**[Nit][clarity]** §1 "You chose the task-board route" (plan.md:4) presents the
pivot as a fresh choice, not a replacement of a prior increment after a
five-blocker cold pass.

**[Major][clarity]** §3 line 22 carries `CP-0`, `state/tokens.env`, `mode 0600`;
line 18 carries `AIP_PROFILE=holonovel`; line 19 "roadmap gate"/CHANGELOG; line
16 "claims, leases, STOP … artifact bundles, plan hashes"; §2 line 7
`ROADMAP.md`.

**[Major][design]** §5 "One to two sessions" (plan.md:34) contradicts the stage
assumption that the A1 done bar fits one session; the plan carries seven phases
(plan.md:319-353), 26 file rows across two repos, a human board step, and a
docker dependency.

**[Nit][design]** §4 has six risk bullets (plan.md:26-31); the Risks table has
eight rows (plan.md:417-424) — line 30 merges two agent risks, rows 423/424
split board upkeep from the case-against. Each §4 bullet does hold the
`You would notice … Guard: … Likelihood:` shape.

**[Nit][clarity]** §4 "the harness already redacts" (plan.md:28) is an unverified
capability; plan.md:419 lists no redaction guard.

**[Nit][clarity]** §6 defaults are re-opened as questions: bot users (plan.md:41
vs 451-452), project name (plan.md:40 vs 450).

## Unknowns

- R1–R11 and the §4 template in `references/decision-brief.md` were not read
  (budget 2/2), so template/sizing verdicts rest only on the shape quoted in the
  stage prompt and the header line.
- Target files were deliberately unread, so no claim about
  `/home/fluke/Vikunja/harness` existence, tracking, or actual code was settled.
- Whether A1 is one session or two cannot be settled from the document; the brief
  itself says one to two (plan.md:34).

## Disposition

Clarity Blocker on the token claim, plus a scope/session contradiction. The
artifact needs a revision that (a) states the token file accurately, (b) splits
A1 into a one-session profile+export increment and a separate board/import
increment, and (c) stops claiming the board is live before A2.
