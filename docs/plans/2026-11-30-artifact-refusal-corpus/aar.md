# After-action report — artifact refusal corpus

AAR: SUCCESS — the four admitted artifact kinds now have a committed, spec-backed
refusal fixture and a conformant twin, and `test:artifact-registry` gates them in
`check:fast`. No server-runtime behavior changed.

## 1. What was supposed to happen

Plan `docs/plans/2026-11-30-artifact-refusal-corpus/plan.md` (sha256 `064fcb69…`,
standard depth). One increment: add REQ-662 and T808, publish the corpus in
Appendix W.9, write one malformed fixture and one conformant twin per admitted
kind, extend `holonovel/scripts/test-artifact-registry.ts` with nine T808 cases,
promote the harness to a `check:fast` gate, and prove the gate non-vacuous with a
mutation red test. Done bar: `check:fast` 53 passed, the harness 40 passed with
nine T808 cases, the mutation reddens and the restore greens it, and the
increment is one green commit.

## 2. What happened

| Step | Evidence |
|---|---|
| 1 Specification | REQ-662 inserted before §5.8; §5.7 map, 03-build S30 row, Appendix E row, Appendix F T808 row, Appendix W.9 corpus; `assemble` + `lint` clean. |
| 2 Harness and gate | Third isolated server C, W.9 reader, compile-time kind check, `copyIntoInbox`, nine T808 cases; REQ-662 citation comment; `test:artifact-registry` in the gate manifest; AGENTS table regenerated; `check-gate-table` PASS. |
| 3 Fixtures | Eighteen files under `holonovel/testdata/refusals/`; harness 40 passed, 0 failed. |
| 4 Mutation red test | Conformant Novel copied over the malformed one → exit 1 with `FAIL T808/REQ-662: a malformed Novel pack is refused`; restored → 40 passed, 0 failed. |
| 5 Cleanliness | `SANCTIONED_PACKAGE_PREFIXES` gains the narrow `holonovel/testdata/refusals/ruleset-` prefix; `check-reference-server-cleanliness` PASS. |
| 6 Coverage register | `validate -- --write-register`; `validate:fast` 0 errors, total 612, bucket C 495, REQ-662 bucket C with T808. |
| 7 Requirement index | `check-req-index -- --write`; PASS, REQ-662 present once. |
| 8 G7 attestation | Regenerated; `check-g7-attestation` current. |
| 9 Spec copy | `spec-propagate`; `check-spec-copy` current. |
| 10 Roadmap | Section retired; `check-roadmap` PASS. |

Fixture hashes were recomputed against the server's own helpers before writing:
ruleset `5eade42e…`, malformed Novel `2eb3578a…`, conformant Novel `b36738fa…`,
codex `e88cb63f…`, adventure `a75d0a0c…` — all matched the plan's embedded values.

## 3. What went right

- The corpus rows live in Appendix W.9, so the fixture path, expected error
  class, echoed identity, and reason token cannot drift from the gate.
- The positive twin is the hash proof: a malformed refusal cannot be a hash
  mismatch because the twin with the same payload hash is admitted.
- The compile-time `Exclude<ArtifactKind, …>` check means a fifth kind does not
  compile without a corpus row, and the runtime coverage case asserts set
  equality and directory-file equality.
- The mutation step is honest: replacing the malformed Novel with its conformant
  twin flips the T808 case red with the install line quoted in the failure.

## 4. What went wrong

- The plan's import list named `readdirSync` and `statSync` but omitted
  `readFileSync`, which the W.9 reader needs. Added to the same import line; no
  behavior consequence.
- Nothing else. The harness was red exactly where the plan predicted (fixtures
  absent until step 3), and every step's verify printed its expected result.

## 5. Session performance

- **Outcome vs done bar.** Met: `check:fast` 53 passed / 0 failed, harness 40
  passed with nine T808 cases, mutation red/green, REQ-662 in Appendix E,
  Appendix F (T808), the §5 map, and the DECISIONS index, coverage register
  bucket C 495, ROADMAP section retired.
- **Scope adherence.** Every changed path is in the plan's `## Files expected`.
  No server-runtime behavior change; the only source edit outside the harness is
  the two-line REQ-662 citation comment.
- **Verification quality.** The discriminating cases are the malformed-before-
  conformant ordering (the unchanged kind count runs against the pre-install
  state) and the mutation step (a gate that never refuses would pass otherwise).
- **Rework.** None beyond the missing `readFileSync` import; the mutation step
  ran twice as designed (red, then restored green).
- **Cost and effort.** One worker session; the harness costs roughly 2.6 s per
  run and ran three times (baseline, mutation, restore).
- **Planning-phase intervention.** None in this session: the approved plan
  arrived with a passing independent review and zero findings; the prior
  failure was a planner-attribution error, not a plan defect.
- **User intervention.** None during execution.

## 6. Findings

- **F-A (recorded, closed).** The plan's harness import list was incomplete
  (`readFileSync`). P3: a one-line correction inside the planned file; no action.
- No open action items.

## 7. Invocation audit

Expected: `programming-orchestrator` → Planned Change, `build-review`, and the
AIP implementer protocol. The approved plan and its passing review were supplied
by the card; execution followed the plan's steps and verify commands.

## 8. Build-order gate summary

`npm run build-order` (step 12) printed `Build order complete. Ready to commit.`
Assemble OK (`package_format a16b1e40d839…`, `data_format 61a33b721cf1…`), tool
definitions regenerated, full check `0 error(s), 333 warning(s)` (the standing
proofreading and cross-reference warning set), near-duplicate scan OK, spec
propagation OK, typecheck OK, version bump OK, spec markers refreshed, version
consistency OK.

## Changelog entry

**Title:** Artifact refusal corpus is spec-backed and gated in check:fast

**Summary:** One malformed fixture and one conformant twin now exist for each
admitted artifact kind, with their expected error class, echoed identity, and
reason declared in Appendix W.9. A new REQ-662 and test T808 make the corpus
normative, and `test:artifact-registry` runs in `check:fast` so a fixture that
stops being refused or a twin that stops admitting fails the build.

- Adds `holonovel/testdata/refusals/` with a malformed and a conformant fixture for the ruleset, adventure, Novel, and codex kinds.
- Adds REQ-662 and T808; updates the §5.7 map, the 03-build S30 row, and Appendix E/F.
- Publishes the corpus rows in Appendix W.9 so the fixture and its expected class cannot drift.
- Promotes `test:artifact-registry` into `check:fast` with nine T808 cases, a third isolated server, and compile-time kind coverage.
- Narrows the reference-server cleanliness allowlist to `holonovel/testdata/refusals/ruleset-` only.
- Retires the ROADMAP P2 entry; no server-runtime behavior, tool surfacing, or save format changes.

LOOP PAUSED
