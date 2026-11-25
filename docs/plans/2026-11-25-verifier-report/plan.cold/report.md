# Cold pass — verifier report, adjudication, and retirement

Reviewer: independent-review
Plan sha256: 0fa1acf102f45b21021a5162fa2e70dcf525e847bebcd286312d90d785fe4780
Stages: 5/5
Independence: fresh (six separate reviewer contexts; no authoring history)

## Coverage

| Stage | Reviewer | Focus | Result |
|---|---|---|---|
| 1 | one reviewer | zoom-out: contradictions, unsupported claims, scope | findings applied |
| 2 | one reviewer | comprehension of the plan-only extract | faithful; gaps were target content outside the extract |
| 3 | three reviewers | design, structural, clarity | findings applied |
| 4 | one reviewer | re-zoom of the changed sections | findings applied |
| 5 | one reviewer | readiness / go-no-go | NOT GO twice on mechanical items; fixes applied; targeted final pass GO |

The plan-only extract was split at `<!-- end decision brief -->` and reviewed at the same hash.
Stage 5 was re-audited twice on mechanical corrections (rollback scope, V16 ownership, V3 measurement,
roadmap priority, the removed `n/a` class); the targeted final pass confirmed all five.

## Findings and dispositions

All Blockers and Majors were fixed in the artifact; no finding was knowingly left open.

- **G6 re-test vacuity (Blocker).** The blind probe tested one tier the run itself created. The plan now
  takes a three-tier pre-revert snapshot (vendor, player, internal supplementary), compares pre-revert
  to post-revert, and records the pre-run baseline as a seeding observation.
- **Re-run authority (Blocker).** D6/D14 now carve out the H8 safety confirmation and the G2 cause
  reproductions from the single-adjudication rule; every item the Phase 2 report marks `DISPUTED` still
  gets one binding re-run.
- **Scheduling conflict (Blocker).** The brief, D8, P6, and the open question now all schedule H8, G0b,
  G6, G2, and H2/T29; the AAR records any user narrowing as `Deferred-by-user`.
- **Score class set (Major).** The `n/a` fifth weight is removed: every compared value carries one of
  the three classes or a confirmed Pin drift, and an unmatched value is a completeness gap under D7
  rule 5. V4/V6/P3/tasks.md agree.
- **Blocking definition (Major).** Narrowed to the spec's own stop clauses (G0b every check, G2
  reproduction failure, H10, a Pattern Buffer sub-workflow flag); a workflow the spec does not declare
  blocking caps at VERIFIED WITH FINDINGS rather than promoting to NOT VERIFIED.
- **Phase 2 channel (Major).** The exact `subagent({ sessionID, agent: "general", prompt })` call is
  named, the reply is observed as a background result, the report is read and hashed, and a P0 probe
  tests resumability before any write.
- **Rollback / failure branch (Major).** Rollback keeps the reviewed plan artifacts and removes only
  the audit pair, `adjudication.md`, and `aar.md`; the failure branch names the same set.
- **Evidence ranges (Major).** D3 diffs the state copy's two ranges against `git show
  f38560d:holonovel/DECISIONS.md`, not against HEAD; HEAD differences outside the ranges are publish
  bookkeeping.
- **Record contract (Major).** The nine sections are named; the §9 status is in D1; RD1–RD3 replace the
  overloaded `D1–D3` labels; the raw report is preserved byte for byte.
- **V16 / V3 / V2 ownership (Major).** P0(k) owns the stamp check; P0(c) measures the seven kit files;
  P1 runs V2.
- **Roadmap/register shape (Major).** The follow-up section is `(P1)` with P0 severity in the bullets;
  rows sit in a dated `###` under `## Scheduled-roadmap`, matching the parser and the `F-EL-1`
  precedent.
- **D9/D12 (Major).** The identity note is in D12's closed list and the blast-radius row.
- **Nits.** Verdict terminology standardized (`not VERIFIED`, including VERIFIED WITH FINDINGS);
  `n/a` removed from tasks.md; H8 is a confirmation, not an expected `DISPUTED` item; F-IV-5 names its
  predicate and marks REQ-274 as the gate token.

## Delta D16a (post-approval)

Stages 1-5 reviewed plan sha `0ee1173a...`. During P0 the `subagent` probe returned "not a child of
the current session"; the approved delta moves Phase 2 to `opencode run --session ... --model
opencode-go/glm-5.3`. A fresh delta re-audit returned GO on plan sha `0fa1acf1...`; its report is
`plan.cold/delta-d16a.md`. The header records the final hash.

## Unknowns

- Whether the verifier session is resumable, and whether it can write the kit report from the parent's
  environment. P0(i) measures both sides before any write; a failure stops under C0.
- Whether the session store's `session_v2.model` is readable at the documented path. P0(d)/(i) measure
  it; a failure stops.
- The Phase 2 ledger's actual row count and score. They are measured in P2/P3, not asserted here.
- Whether the user narrows the scheduling scope. The plan defaults to all five rows and records any
  omission.

## Verdict

independent-review passed. plan.md — 6 reviewers across 5 stages, stage 5 re-audited twice on
mechanical fixes and confirmed by a targeted final pass.

Blockers: 0 · Majors: 0 · Nits: 0 open
Comprehension: faithful
