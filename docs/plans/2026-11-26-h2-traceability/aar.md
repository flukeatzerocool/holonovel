AAR: SUCCESS — generated requirement index shipped with a protected freshness check; H2 retired.

## 1. What was supposed to happen

The user pointed at the roadmap's remaining verification follow-ups and, after a staging
choice, selected H2: generate the §9(3) traceability table from Appendix E and each REQ's
`_Check:` citations into `holonovel/DECISIONS.md`, with a freshness gate. The plan
(`docs/plans/2026-11-26-h2-traceability/plan.md`) was reviewed until a cold pass returned
READY, then approved.

Done bar: one row per Appendix E requirement exactly once inside `@section traceability`,
every cited test id resolves, the §5 and Appendix E id sets agree, the fast suite is green
with the new check wired in and protected, the roadmap and register reflect the closure, and
the increment is one commit.

## 2. What happened

- **Plan loop.** One planning session produced the artifact; the cold review ran stages 1–5
  plus a re-audit (both readiness passes NO-GO on specificity defects) and an authorized
  third readiness pass (READY). Thirteen blockers were raised across the loop and all were
  fixed in the text; the last seven were resolved after the cap and absorbed as conditions
  C-1/C-2.
- **Implementation.** `scripts/lib/parse-spec.ts` gained `ReqIndexDataError`,
  `extractAppendixERows`, and `extractAppendixFTestIds`; `scripts/lib/req-index.ts` builds,
  renders, and replaces the index; `scripts/check-req-index.ts` is the gate/emitter;
  `scripts/test-spec-tooling.ts` gained 26 invariant and golden-sample assertions.
- **Artifact.** `holonovel/DECISIONS.md` gained the marked region: 1,329 rows, 717 naming a
  test id, 4 a non-test surface, 608 none. It sits at the end of the record, so no existing
  line anchor moved.
- **Wiring.** One `gate-manifest.ts` entry (fast + full, `protected: true`), one
  `package.json` script, the regenerated AGENTS gate table, and three layer-map lines.
- **Bookkeeping.** H2 removed from `ROADMAP.md` (G0b and G2 remain), F-IV-5 moved to
  `## Resolved`, CHANGELOG entry written.
- **Verification.** Negative tests: a deleted row fails at the named drift; a deleted start
  marker fails as `marker pair incomplete (start 0, end 1)`; both restored. `--help` exits 0;
  an unknown flag exits 1. `check:fast` 48/48; `check-registers:strict`, `check-anchors`,
  `check-script-quality`, `check-traceability`, and `check-gate-table` clean.

**Loop closure.** plan-review passed (after the user's authorized extra pass) → build-review
passed → executed → gates green. No `spec-improved.` delta: this is a tooling increment, not
a spec revision.

**Gate outcomes.**

| Gate | Token | Verdict |
|------|-------|---------|
| plan-review | `plan-review passed.` | passed (after two cold NO-GO rounds and one authorized pass) |
| independent-review | `independent-review passed.` | passed (binding third readiness pass) |
| drift-report | not run | n/a — no documentation-drift task |
| build-review | `build-review passed.` | passed |
| spec-review | not run | n/a — no spec review requested |
| proofread | not run locally | deferred to CI (`npm run check`) |

## 3. What went right

- The cold pass earned its cost: it caught a false artifact-identity premise, a marker
  half-deletion that could duplicate 1,340 rows, wrong Appendix F counts from a naive
  regex (letter-suffixed ids), and an error protocol with no exit mapping. Each was a real
  defect, not a wording preference.
- The gate's own negative tests failed for the right reasons and named the cause.
- End placement was chosen on measured evidence (142 `DECISIONS.md:<line>` references) and
  `check-anchors` confirmed nothing moved.
- `check-script-quality` caught a second `readSpec()` call in the self-test; hoisting one
  module-level read fixed it before the full gate ran.
- The 1,329/717/4/608 figures in the plan matched the built artifact exactly on the first
  write, because the counts were measured with the repository's own parser before drafting.

## 4. What went wrong

- **The first plan draft asserted counts from an ad-hoc parser.** A single-line citation
  regex missed multiline `_Check:` clauses and letter-suffixed ids, so the first draft
  reported 773/746 instead of 778/751. The shared parser settled it; the plan now states the
  extraction rule and the id grammar.
- **Stage 5 failed twice on specificity** (error mapping, module cycle, resolution owner,
  comparison unit, classifier predicate, unconsumed findings, marker contract). These were
  avoidable in the first draft: the plan named functions without shaping them.
- **The re-review cap and the cold-pass read budget collide.** Two readiness failures plus
  the re-audit consumed the budget; the authorized third pass took the total to 43/40.
- **A pre-existing unpublished spec delta surfaced only at Phase 4.** `spec-update-record
  --check` already exited 1 because the previous increment's spec hash is unpublished; the
  plan dropped the step and recorded the condition. It belongs to the push pipeline.
- **The CHANGELOG was hand-written before `changelog-before-commit` loaded.** The skill
  loaded late, after the entry existed; its reader rules were applied when reviewing the
  entry, not when drafting it.

## 5. Session performance

- **Outcome vs done-bar.** Met: 1,329 rows exactly once, citations resolve, id sets agree,
  48/48 fast gate, roadmap and register closed, one commit (pending close). The honesty
  limit — 608 rows cite nothing — is stated in the artifact, not hidden.
- **Scope adherence.** No out-of-plan feature work. The plan's 12-file blast radius matched
  the edit set.
- **Verification quality.** The negative tests prove the gate can fail; the golden sample
  proves the parser reads specific cells correctly; the id-set equality and duplicate
  check prove the corpus invariants. The residual (a systematic misread outside the sample)
  is recorded, not papered over.
- **Rework.** One failed `check-script-quality` run (repeated `readSpec`) and one sloppy
  synthetic test cleaned up; the plan loop consumed most of the effort.
- **Cost.** Approximately 25 tool calls for execution, plus ~12 review dispatches. The plan
  review dominated the session; exact counts are not instrumented.
- **User intervention.** Two questions: which item to build, and how to resolve the review
  cap. The second was necessary because the skill caps a failing stage at two attempts.

## 6. Findings

**Project findings (all fixed in-session; zero action items).**

1. **P0 — the citation extraction needed the shared parser.** Fixed by using
   `extractReqBodies` and taking the clause to the first period; the counts were re-measured
   to 717/4/608 and pinned by a golden sample.
2. **P0 — Appendix F ids include letter suffixes.** `T39b`, `T74a`, `T84e`; the grammar is
   `\bT\d+[a-z]?\b` and Appendix F holds 778 ids, not 773.
3. **P1 — the review loop's cap/budget collision** (no project fix; the authorized pass is
   recorded and the residual is a skill finding).
4. **P2 — a pre-existing unpublished spec delta** is recorded as a baseline condition for
   the next publish; not this increment's work.

**Skill findings.** Two appended; see the register.

- `SK-40` (independent-review): a readiness re-audit returns READY, not the
  `independent-review passed.` token, so build-review §0 cannot consume it without the
  parent authoring the token line.
- `SK-41` (plan-review): the standard cold-pass read budget (40) is consumed by a five-stage
  pass plus a re-audit, leaving no room for the re-audit that a failing readiness stage
  requires; the cap and the budget collide.

**Recurrences, not duplicates.** `SK-22`/`SK-28` (the re-review cap cannot cover a fix that
is itself a design; a condition-only amendment leaves the stamp citing a pre-amendment
report) recurred. `SK-33` recurred: the gate refuses a self stamp at standard before the
cold pass, so preflight → cold → fresh stamp was the only workable order. `SK-18`/`SK-24`/
`SK-26` recurred: `changelog-before-commit` loaded after the entry was drafted.

Skill findings: 2 SK records appended. Run skill-improvement-loop to triage.

## 7. Auto-remediation loop

Not requested; the AAR reports only. Every project finding has a terminal disposition
(fixed in-session or recorded as a baseline condition). The residual review-process items
leave through the skill register.

## 8. Invocation audit

| Expected | Loaded | Verdict |
|---|---|---|
| `programming-orchestrator` | yes | routed |
| `plan-review` | yes | routed |
| `independent-review` (delegated) | yes | routed |
| `build-review` | yes | routed |
| `changelog-before-commit` | yes (late, after the entry) | routed |
| `after-action-report` | yes | routed |

Invocation: 6 expected, 6 routed (5 parent loads, 1 delegated), 0 misses.

## Changelog entry

**Title:** H2: generated requirement index with a freshness gate

**Summary:** `holonovel/DECISIONS.md` now carries the §9(3) traceability surface: one generated row for every Appendix E requirement, each showing that requirement's own `_Check:` citation. A protected fast gate keeps it byte-current.

- `holonovel/DECISIONS.md` gains `@section traceability`: 1,329 rows in appendix order (717 name a test id, 4 a non-test surface, 608 nothing); the older per-delta tables remain historical
- `check-req-index` (fast + full, protected) regenerates and verifies the span, rejecting drift, duplicate or missing ids, unresolvable test ids, and a missing, duplicated, or reversed marker pair (T29)
- `--write` replaces the marker-to-marker span deterministically at the end of the record; no existing line anchor moves
- H2 is retired from the roadmap and F-IV-5 is resolved; G0b and G2 remain scheduled
- `check:fast` 48/48; `check-registers:strict`, `check-anchors`, and `check-script-quality` clean

LOOP PAUSED
