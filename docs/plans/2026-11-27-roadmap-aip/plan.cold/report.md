# Cold pass — Roadmap automation AIP/Vikunja program

Reviewer: review (fresh contexts; stage reports in this directory)
Plan sha256: c302b2bfca96a0b44b75e8a98ebe0f8d56652be797d6fbdfb9c9f36d1a287285
Artifact: /home/fluke/Holonovel/docs/plans/2026-11-27-roadmap-aip/plan.md
Plan-only extract: 00-plan-only.md · sha256 237d2408deeac62489d8420b87f5be937bd3627a7a141b0db10f8cbd772ed660

## Stage 1 — zoom out

Findings: the session model contradicted itself (all four vs A1a only), the
"seven buckets" claim contradicted the nine-bucket harness, the token rule
mixed env-only and a 0600 file, `/home/fluke/Vikunja` was said to have a commit
it cannot have, and the export example was not reproducible from the corpus.
Disposition: the plan was rewritten to four executable phases with A2 as its own
increment, nine buckets, a split token rule, no false commit, and the full
trigger text.

## Stage 2 — comprehension

The final paraphrase is faithful: A1a parses and exports the roadmap with a
gate, A1b adds the profile layer, A1c starts the board and imports cards, A2
waits at approval and acceptance. Earlier comparison findings (brief/body
session contradiction, commit count, missing supersession and bot steps) were
fixed; the final comparison raised only Majors/Nits, which were resolved before
Stage 3.

## Stage 3 — critics

Design: the profile conflated the default selection (`[7,8]`) with the
allowlist (`[3..9]`); the gate test asserted a live count it then invalidated;
sync compared against a stale export; the worker ran from the wrong repo; the
token/bot id mapping and the probe cleanup were unspecified. All were fixed
(`defaultProjects` split, fixture counts, re-export before sync, target-repo
`agentHost`, id verification, probe move).
Structural: the supersession AAR had no producer; A2 would dispatch on a dirty
tree; the drift proofs and rollback assumed a delete call; A1b never removed its
roadmap section. All were fixed (T4 producer, program close after A1c, unit-test
drift, UI rollback, T8 removal).
Style: section counts were ambiguous; `Verify`/`Acceptance` and `v-manual`
vocabulary were undefined; the class-label map was prose; close sequencing had
two readings. All were fixed.

## Stage 4 — re-zoom

No Blockers. Majors from the fixes were resolved: sync no longer flags
in-flight cards; the A2 flow names `Verify`; the stale-hash proof moved to the
sync rule; rollback covers the agent files; the state path is absolute.

## Stage 5 — readiness

The first readiness pass found fourteen interface gaps (signatures, diagnostics,
the `project.json` schema, the create-then-move path, the sync CLI, the
vernier registry, the commit disposition). The tasks file was rewritten with
typed signatures, named readers, explicit failure paths, and the provisioner
contract. Two targeted re-audits confirmed twenty items; the last one left one
sentence/rule contradiction (sync red after an unmoved card) and one unlisted
label-assignment call. Both were fixed: the runbook now distinguishes
create-failed from created-but-unmoved, and `addLabel` is named.

## Result

Blockers resolved: all. Majors resolved: all. Nits resolved or recorded.
Unknowns: the live Vikunja v2 endpoint shapes for project/view/bucket creation
are confirmed against the running instance in A1c, and an endpoint refusal stops
A1c rather than improvising. The Vikunja bot ids are read, never assumed.

Comprehension: faithful.
Stages: 5/5.
Reads: Stage 1 5, Stage 2 8, Stage 3 15, Stage 4 3, Stage 5 14 (including the
two targeted re-audits).

independent-review passed. plan.md — 5/5 stages

Cold pass: this directory · report sha256 recorded by the gate · stages 5/5
Target: plan.md · sha256 c302b2bfca96a0b44b75e8a98ebe0f8d56652be797d6fbdfb9c9f36d1a287285 · independence fresh
Blockers: 0 · Majors: 0 · Nits: 0
