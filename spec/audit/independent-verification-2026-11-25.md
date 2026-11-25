# Independent Verification — 2026-11-25

Operator record of the §10 independent verification. The verifier's report is preserved byte for byte
beside this file as `spec/audit/independent-verification-2026-11-25-verifier.md` (sha256
`fd57c99de1b8ee1c58ad99c87d2732347402b77dec057d24593c5dca3903164a`).

## Provenance

| Field | Value |
|---|---|
| Builder | `opencode-go/deepseek-v4.1-flash` |
| Verifier | `opencode-go/glm-5.3` (REQ-276 compliant via the architecture-family branch) |
| Kit manifest | `docs/plans/2026-11-25-verifier-kit/kit-manifest.md`, sha256 `b2cabf76…` |
| Commitment (REQ-275) | `be5d55e7327d8572b676ff4e4c068051c4a720553bdb47138b47d519c997561c` — matched by the supplied copy |
| Kit copy | `$HOME/holonovel-verifier-kit-2026-11-25/report.md`, final sha256 `fd57c99d…` |
| Phase 2 commit | `opencode run --session ses_deb7aed46ffef6ErM0xfpizqJl --model opencode-go/glm-5.3` |

The Phase 1 receipt at `docs/plans/2026-11-25-verifier-kit/report-phase1.md` is preserved unedited; it
carries the pre-correction text. The final report supersedes it.

## 1. Per-workflow verdict

G0a PASS (ruleset-free skipped). G0b **FAIL** — 9 scored Appendix D conformance failures, led by the
three `listChanged` advertisements. G2 **FAIL (reproduction failure)** — 19 scored failures plus one
unscored wording row, four root causes; §8 stops the line. G3 PASS with findings. G4 PASS with findings
(cold-install form; no shipped harness). G5 PASS — all 12 blocking sub-workflows. G6 **FAIL** — revert
erases the vendor Ruleset Wisdom tier. G7 PASS with findings — all three attestation points structural.
G8 skipped (ruleset-free, Standing Rule 9).

H1–H18: H2 **FAIL** (no §9(3) traceability table; 1201 of 1329 Appendix E REQs without a row), H8
**FAIL** (unknown decision id executes a pending `end_novel` workflow), H10/H13 fail on the same
conjuncts as the builder, H12 **FAIL** (the cold replay is the evidence and it failed), H14–H18
disagree with the builder's literal fails because the verifier scored the ruleset-free form (H14's
construction check is not a behavioural comparison; AAR F6). The rest pass.

## 2. Documentation gaps

The verifier's cold-start gaps are recorded in report §2: no ruleset, no `scripts/` harness in the
package, no version-comment line, and the §9(3) table absent. These are build/handoff findings, not
verification defects.

## 3. Waiver audit

One waiver row is visible; the verifier records its REQ-013 fields as partial (no waived-test
cross-reference table). No waiver is treated as satisfied on the record alone.

## 4. Handoff results

The builder's unredacted item (6) holds 13 records (G7, G0a, G4, G5, H5, H10, H13, H14–H18) and is
missing the §9-mandated `evidence-g0b/g2/g3/g6`, the audit and task-list sections, and 10 of 18 H-step
records including H12. Where both records exist the agreement is strong: G0a exact; G5 structural on
all 12 blocking verdicts; G7 structural on all three points; H5 match; H10/H13 outcome matches.

## 5. Evidence comparison

Report §6 is the field-by-field comparison. One systemic pin drift: builder pinned protocol
`2024-11-05`, verifier negotiated `2025-06-18`; Node, OS, and spec hash match. The drift is confirmed
and weighted 0.2. H14–H18 are classification conflicts (builder's literal fail vs the verifier's
ruleset-free pass), recorded as unscored H-step narrative. G4's builder record exists but enumerates no
test IDs; the operator classifies its outcome as a structural match (both parties pass), with the
enumeration gap carried as a completeness finding.

## 6. Confidence score (REQ-274)

The verifier's machine-readable ledger is report §7 (37 rows; 27 scored-workflow rows plus 10 unscored
H rows). The verifier published 21.2/27 = **0.7852 FAIL** (absent and Unclassifiable rows at weight 0)
and 21.2/22 = **0.9636 PASS** (resolvable only). The operator applies D4/D5: a builder record that does
not exist was not compared and is a completeness gap, not a zero-weight comparison; G4's outcome is a
structural match. The operator's ledger is therefore **22.2 / 23 = 0.9652, PASS band** — 22 matches
(exact/structural), one confirmed pin drift (0.2), zero Discrepancies, and four completeness gaps
(G0b, G2, G3, G6) excluded from `N`.

Completeness gaps: four required workflow records, H12, and 10 of 18 H-step records. Under D7 rule 5 a
required comparison field is absent → **NOT VERIFIED**, regardless of the score band.

## 7. Traceability (T29)

The verifier re-ran T29: the visible artifact has 151 per-REQ rows against Appendix E's 1329 REQs; 1201
REQs have no row. Five sampled rows were walked end to end. **FAIL** — a known §9(3) gap carried from
increment A.

## 8. Adversarial Pattern Buffer

Five blocking sub-workflows were selected from the documented weighted pool with
`adversarial-selection.json`; the 3x prior-failure weight was unappliable blind (it reads the withheld
section). Seeds and category mapping are in report §9. No discrepancy was recorded as behaviour; the
run is reproducible by the documented seed and mechanism.

## 9. Final verdict

**NOT VERIFIED.** The G2 cold-replay reproduction failure stops the line (§8); G0b has nine scored
conformance failures; G6's revert criterion fails; H8 is a workflow-safety defect; H2/T29 is
structurally absent; and the §9 evidence set is incomplete. The score's PASS band measures agreement
where both parties recorded evidence; it cannot convert a failing build into a verified one.

## Adjudications

| Item | Operator result | Basis |
|---|---|---|
| G6 revert | **FAIL confirmed** | Verifier's populated-tier probe: vendor counts 1,6,8,8,8,3 before revert → 0 after; predicate `holonovel/src/index.ts:14518` sets `wisdomManifest = null`, and hydration rebuilds only from `novel.synthesis` (`state.ts:1230-1237`). Pre-run baseline 0 is a separate seeding observation against §11.4. The builder's G6 record is absent, so this is a confirmation, not a D6 status change. |
| H8 decision ids | **FAIL confirmed** | Verifier's evidence: `respond_decision({decision:"totally-bogus", option:"yes"})` ended the Novel; predicate `holonovel/src/index.ts:4462-4464` matches a pending workflow by `kind` and ignores the decision id. S22 requires `[NOT_FOUND]` with enumeration. Builder's H8 record is absent; confirmation only. |
| G2 causes | Fixture: W.1 hard-wrap and the no-active-entity setup (REQ-277). Server: closed door does not block (REQ-196) and space-containing `room://` URIs return `-32603`. | The operator is the maintainer for this increment; the classification is binding for scheduling, not a status change. |

## Verifier-process findings (RD1–RD3)

- **RD1 — counts.** Phase 1 said G0b "7 of 81" and G2 "19 of 63"; the JSON records 81/10 and 63/20. Phase 2
  reconciled: G0b 9 scored failures + 1 ruleset-free observation; G2 19 scored + 1 unscored wording row.
- **RD2 — commitment transcription.** Phase 1 quoted `…329d…`; the verifier verified its lines against the
  true `…327d…` in Phase 2 and records the match. The Phase 1 receipt is preserved unedited.
- **RD3 — provenance.** Phase 1 said the first run executed Phase 1; every evidence record is 21:13:40Z or
  later. Phase 2 corrects the paragraph: the first run produced nothing; the resume executed Phase 1.

## §9 status

The handoff workflow did not pass at freeze: 4 recorded passes (G0a, G4, G5, H5) plus the G7 attestation,
7 recorded fails (H10, H13, H14, H15–H18), and 15 workflows with no evidence (G0b, G2, G3, G6, G8; H1–H4;
H6–H9; H11, H12). This record does not claim §9 passed.

## Operator limitation

The operator did not re-execute the full verification suite (D14). It checked the arithmetic, structure,
identity, and commitment, and confirmed the G6/H8 predicates and the G2 causes. A binding re-run that
passes could not raise the verdict (D7).
