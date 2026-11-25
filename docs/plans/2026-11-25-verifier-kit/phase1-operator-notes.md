# Operator notes — Phase 1 receipt (increment B follow-up, 2026-11-25)

The verifier returned Phase 1 on 2026-11-25T21:5xZ. Its report is copied verbatim at
`report-phase1.md` in this directory (sha256 `afd3884c…`), and its raw evidence sits outside the tree
at `/tmp/opencode/hvn-verify/` (107 artifacts: per-workflow `evidence-*.json`, per-run server data
directories, the adversarial selection record, and the driver scripts). Verifier session
`ses_deb7aed46ffef6ErM0xfpizqJl`, model `opencode-go/glm-5.3`.

**Phase 1 verdict as returned: `NOT VERIFIED`.** This note records what the operator checked before
increment C scores it, because three parts of the report do not survive inspection.

## Report defects found on receipt

| # | Defect | Evidence |
|---|---|---|
| D1 | **Counts disagree with the report's own evidence.** G0b is reported as "7 hard failures of 81 checks"; `evidence-g0b.json` records `total: 81, failed: 10`. G2 is reported as "19 of 63 checks failed"; `evidence-g2.json` records `total: 63, failed: 20`. The report's own item 7 is labelled "observation, not scored", which explains at most one of the three G0b points — not three | `/tmp/opencode/hvn-verify/evidence-g0b.json`, `evidence-g2.json` |
| D2 | **The REQ-275 commitment is transcribed with one wrong hex digit** — `be5d55e7329d…` in the report (twice) against the true `be5d55e7327d…` in both withheld markers and in the unredacted copy | report lines 15 and 170; `kit-manifest.md` |
| D3 | **The execution-provenance paragraph misattributes the run.** The report says the first (timed-out) run executed Phase 1 fully and the resume "re-validated" it. Every evidence artifact is timestamped 21:13Z or later, after the resume; the first run produced nothing on disk, and the kit was unchanged when the operator inspected it | `ls -la /tmp/opencode/hvn-verify/` (earliest `data-g0b` 21:13Z); operator inspection at 21:07Z |

D1 and D3 do not change what was tested; they mean the report's self-description cannot be taken at
face value, and its numbers must be reconciled against `evidence-*.json` before scoring.

## Soundness of the verdicts (operator spot-checks)

| Verdict | Operator finding |
|---|---|
| **G0b FAIL** | **Genuine.** Appendix D says "none of `tools`, `resources`, or `prompts` advertises `listChanged`" (`spec/appendices-reference.md:59`), and the operator's own cold probe of the published package returned `resources.listChanged: true`, `prompts.listChanged: true`, `tools.listChanged: true`. The other G0b items (resources without media types, JSON bodies without source headers, `run_workflow` without a declared `intent`) are objective listing/payload facts in the evidence. |
| **G2 FAIL** | **Plausible; needs adjudication in C.** The four root causes are recorded with probes (no active entity → `You are nowhere`; the hard-wrapped W.1 fixture defeating `convert`; the door not blocking; space-containing `room://` URIs returning `-32603`). Whether the fix belongs to fixture or server is REQ-277's maintainer call, exactly as the report says. |
| **G6 FAIL** | **Unsound as executed — the criterion was untestable in that probe.** §8 G6 asks that `revert` remove `[supplementary]` items "while preserving Ruleset Wisdom and `[player]` items" (`spec/05-verification.md:127`). The probe's own first check is labelled "vendor Wisdom populated" but its detail reads `Ruleset Wisdom: 0` for every module; the synthesized item was itself tagged `vendor`, taking the count 0 → 1, and revert returned it to the baseline 0. With no imported Wisdom at baseline, "preserved" is vacuous and a return to 0 is what a correct revert to the pre-synthesis baseline produces. C must re-probe with an imported supplementary item present before recording this as a failure. |
| **H8 FAIL** | **Genuine and the most serious finding.** S22 requires an unknown decision or option to return `[NOT_FOUND]` with enumeration (`spec/03-build.md:1150`). The evidence records a bogus id producing `[OK] Novel 'h8-probe' ended.` — an invalid decision id completes a destructive pending workflow. |
| **T29 / H2 FAIL** | **Consistent with a known gap.** Increment A recorded that no §9 (3) traceability table exists (`docs/plans/2026-11-18-handoff-evidence/presence-matrix.md:47-48`). The verifier independently reproduced it: 151 visible rows against Appendix E's 1329 REQs. |
| Adversarial set | Reproducible by construction: mechanism, pool weights, category repairs and per-item seeds are recorded in `adversarial-selection.json`. The 3× prior-failure weight was correctly reported as unappliable blind (it reads the withheld section). |

## What increment C needs

1. Supply `$HOME/.verifier-evidence-2026-11-25/DECISIONS.unredacted.md` (mode 0600) to the verifier
   session, after confirming its SHA-256 is `be5d55e7327d8572b676ff4e4c068051c4a720553bdb47138b47d519c997561c`
   (REQ-275). **The report's quoted commitment is wrong in one digit — correct it explicitly rather
   than letting the verifier treat a genuine match as a mismatch.**
2. Require the count reconciliation of D1 before any comparison field is scored.
3. Adjudicate G6 with a populated vendor tier, and record the outcome as the operator's binding
   re-run if it is `DISPUTED` (§10 step 5, REQ-273b).
4. Score per REQ-274 across compared workflows; write the report at
   `spec/audit/independent-verification-2026-11-25.md`; retire the roadmap item and close register
   row F10.
5. Carry D1–D3 into the report as findings against the *verifier*, distinct from findings against
   the build — they are process evidence about the verification, not about the server.
