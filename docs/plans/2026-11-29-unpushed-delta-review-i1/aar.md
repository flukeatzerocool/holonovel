# AAR — I1: specification and drift review

**AAR: COMPLETE (review only)** — all seven C1 paths were reviewed, the eight
spec-review dimensions were scored, the drift report classifies 15 claims, and
the focused gates are green. Seven findings are open for I5; the AAR stays
`LOOP OPEN` until they are disposed.

## 1. What was supposed to happen

I1 was the specification and drift slice of the unpushed-delta review program:
run `spec-review` in delta mode over the seven changed specification surfaces,
run `drift-report` over the changed claims, run the focused gates, and write a
review record. No fix was in scope.

Done bar: 7/7 paths, 8/8 dimensions, every finding with a `spec:line` predicate,
and no source edit.

## 2. What happened

| Step | Result |
|---|---|
| 1 | `spec-review` delta over the seven surfaces; 0 Critical, 5 Major, 1 Minor, 1 Info; `spec-review passed.` (CONDITIONAL) |
| 2 | `drift-report` over 15 claims; 11 verified, 1 stale-doc, 3 unverifiable; `drift-report DRIFT 1.` |
| 3 | `validate:sdd` 0 errors / 321 warnings; `check-req-index` 1331 rows current; `check-anchors` current |
| 4 | REQ-040a 792 bytes, REQ-042g 767, REQ-196g 785 — all under 800 |
| 5 | No bare `TTRPG_RULESET`; `TTRPG_RULESETS` / `_DIRS` remain distinct |
| 6 | `review.md` written with the report, drift table, and finding index |
| 7 | This AAR; `LOOP OPEN` until I5 |

### Targeted evidence

| Check | Result |
|---|---|
| `test:golden-replay` | B 24/1/1, N 27/0/1, X 18/0/1, PASS |
| `test:appendix-w` | 17 passed, 0 failed; 12/12 contracts |
| `test-workflow` | 28 passed, 0 failed |
| `test-context` | 26 passed, 0 failed |
| `validate:sdd` | 0 errors, 321 warnings |

## 3. What went right

- The review found a real contract gap rather than restating the change: the
  creation model uses `id_prefix` and persists only stat grants, while
  REQ-042g does not describe either.
- The drift report separated a verifiable stale-doc finding from three
  ambiguity-driven unverifiable claims, so the Major findings are not inflated
  by speculation.
- The focused gates confirm the delta is structurally sound: index, anchors,
  coverage, and the published replay counts are current.
- The new REQ bodies are under the 800-byte cap and the TTRPG_RULESET removal
  has no dangling references.

## 4. What went wrong

- The new REQ-042g and REQ-196g headers have no blank line after the previous
  REQ body. The assembled document parses, but the convention is a blank line
  between REQ blocks.
- The test suite does not cover the two gaps the review found: a multi-step
  grant that touches the same stat, and a label-only option that should persist
  a non-stat outcome. T800 asserts `created_by === "none"` without the REQ
  naming that value.
- No Critical finding means the delta is committable as a review record, but
  the creation contract is not yet complete.

## 5. Session performance

- **Outcome vs done bar.** All seven items hold; the review is complete.
- **Scope adherence.** Only the four I1 artifacts were written; no source edit.
- **Verification quality.** The review cites a `spec:line` and a code/test
  predicate per finding; the drift report records its coverage.
- **Rework.** None.
- **Cost.** Two review passes, four focused test runs, three gate runs.
- **Planning-phase intervention.** None.
- **User intervention.** None during I1.

## 6. Findings

| ID | Severity | Summary | Disposition |
|---|---|---|---|
| F-UD-S1 | Major | REQ-042g omits `id_prefix` | Open — I5 |
| F-UD-S2 | Major | Grant shape and merge semantics undefined | Open — I5 |
| F-UD-S3 | Major | Label-only boon outcome not persisted | Open — I5 |
| F-UD-S4 | Major | `created_by` value unstated; T800 asserts `"none"` | Open — I5 |
| F-UD-S5 | Major | Malformed declaration refusal unspecified | Open — I5 |
| F-UD-S6 | Minor | Missing blank line before two new REQ headers | Open — I5 |
| F-UD-S7 | Info | X.3 captured `spec_hash` is historical | Record-and-close unless the replay asserts it |

`LOOP OPEN` — I5 owns the dispositions; I4 consolidates these into
`findings.md`.

## Loop disposition (2026-12-10)

Programme-pending: this increment closes with I5. The programme AAR owns the terminal disposition.

## Loop disposition (2026-12-22)

Closed: the programme closeout landed in I10, and the findings this review handed to I5 were fixed or disposed by I5 and the scheduled process increments I6, I8, and I9. All findings have terminal dispositions in I10's programme AAR and `spec/audit/review-register.md`; no open action remains.

LOOP PAUSED
