# Stage 3 — style critic

Reviewer: review (fresh context)
Reads: 4 of 5

## Findings

1. **[Blocker][clarity]** Section counts were ambiguous: gate 6 (with
   Non-goals), export 5, then gate 7 after the A1b schedule. *Disposition:*
   every count is labelled gate vs export; 5→6 export and 6→7 gate.
2. **[Major][clarity]** `Verify`/`Acceptance` were joined and `Verify` was
   undefined. *Disposition:* the flow is Agent → Verify → Acceptance → Done;
   the `v-manual` path moves Verify to Acceptance.
3. **[Major][clarity]** `v-manual` was used as label, actor, and registry key.
   *Disposition:* label on the card; registry entry `manual-review`; the human
   is the actor; `v-manual` maps to no bot.
4. **[Major][clarity]** The class-label mapping was keyed on prose. *Disposition:*
   exact-key table plus a `core` default and a test.
5. **[Major][clarity]** Commit/close sequencing had two readings. *Disposition:*
   program close after A1c; A2 its own increment.
6. **[Major][clarity]** `state/holonovel` vs `harness/state/holonovel`.
   *Disposition:* the absolute form in runbook and rollback.
7. **[Major][design]** A1c rollback said "revert" with no snapshot. *Disposition:*
   A1c snapshot before edits.
8. **[Major][clarity]** Reprioritisation is both an update and a hash finding.
   *Disposition:* a priority edit is expected drift; re-import clears it.
9. **[Major][clarity]** Status claimed a decision §6 still asked for.
   *Disposition:* status says "plan"; §6 carries the start point.
10. **[Nit]** Brief omitted the standard-depth prompt lines and carried
    identifiers in §§1–3. *Disposition:* the identifiers are reduced; the
    brief's shape is accepted for this run.
11. **[Nit]** Probe labels omitted `A2-review`. *Disposition:* added.
12. **[Nit]** "77" was a baseline, floor, and symptom. *Disposition:* the §4
    symptom now says "its suite", not a count.
13. **[Nit]** Four names for the harness. *Disposition:* "AIP harness" is tied
    to `/home/fluke/Vikunja` in the evidence line.

## Unknowns

- Brief word caps (estimated compliant).
- Live ROADMAP headings vs the class table.
- Whether `plan.cold/` should be tracked (it is evidence; the parent keeps it).
