Depth: standard · Changes how the software behaves: no · Read time: ~4 min

## 1. What you asked for
*Did I get this right?*
You asked to finish the independent verification: hand the unredacted decisions record to the verifier once its fingerprint is confirmed, make it reconcile the three defects in its blind report, re-test the content-revert step with the ruleset advice actually present, score the comparison by the specification's formula, write the permanent audit record, retire the roadmap item and its register row, and schedule the real defects it exposed.

## 2. What changes for you
*Is this the change you expected?*
- A permanent audit record of the verification is written, with the verifier's own report preserved beside it.
- The roadmap item retires and its register row is marked resolved.
- New roadmap entries carry the defects that are real, so they have owners.
- No server behaviour changes in this session.

## 3. Decisions I made for you
*Do any of these feel wrong?*
1. **Resume the existing verifier session, not a new one.** *Rejected:* a fresh verifier session. Why: it holds the blind baseline and its own evidence; a new session would re-derive them. **Recommend: resume.**
2. **Score one row per compared value, not per workflow.** *Rejected:* a per-workflow average. Why: the formula divides by comparisons, and an average hides one wrong field. **Recommend: value-level ledger.**
3. **Re-test the content-revert step with vendor, player, and supplementary items all present.** *Rejected:* accepting the blind probe. Why: the probe had only a vendor tier the run itself created, with no player or internal supplementary item, so one tier was tested. **Recommend: the three-tier re-run.**
4. **Schedule every failing workflow, not only the two you named.** *Rejected:* scheduling only the decision-id and capability defects. Why: a failing workflow that is not scheduled is a finding no one owns. **Recommend: schedule the decision-id, capability, content-revert, transcript-replay, and traceability failures.**
5. **Record the final verdict fail-closed.** *Rejected:* letting a good comparison score raise the verdict. Why: the transcript-replay failure stops the line. **Recommend: expect "not verified".**

## 4. What could go wrong
*[my homework]*
- **The verifier session cannot be resumed.** You would see the session stop before Phase 2. Guard: measure resumability in the precondition; stop and report rather than substitute silently. Likelihood: low.
- **Phase 2 returns no reproducible ledger.** You would see a score with no per-field rows. Guard: the dispatch requires the ledger; without it the score is recorded unreproducible and the verdict is capped. Likelihood: medium.
- **The re-test cannot reach a three-tier snapshot.** You would see a repeat of the one-tier probe. Guard: create the Novel state that yields an internal item, add a player item, and assert all three tiers before reverting. Likelihood: low.
- **Case against doing this at all:** the blind report already says the build is not verified, so the rest is bookkeeping and the defects could be fixed instead. Likelihood: medium. Why we still do it: the roadmap item closes on the recorded report and adjudications, and the defects need owners before anyone fixes them.

## 5. What it costs
*[my homework]*
- One verifier round, one operator re-run session (G6, H8, four G2 causes), one cold plan review, one audit record, one commit — estimated.
- No running cost; the verifier round is one dispatched session — known.

## 6. What I need from you
*[my homework, yours to overrule]*
- **Scope of scheduling.** Default: schedule the four blocking failures and the traceability gap; the
  user may narrow it, and the AAR records any omission as `Deferred-by-user`.
- **Raw report preservation.** Default: keep the verifier's final report byte for byte beside the audit record.
- **Verdict expectation.** Default: not verified, fail-closed on the transcript-replay failure.

<!-- end decision brief -->

# Plan — ROADMAP item 1, increment C: receive the report, adjudicate, and retire the item

**Date:** 2026-11-25 · **Kind:** planned · **Depth:** standard · **Revision:** 2 ·
**Execution home:** `docs/plans/2026-11-25-verifier-report/`. This session copies the draft of
record into `plan.md` (Revision 2), re-measures every value, and owns execution.
**Draft of record:** `docs/plans/2026-11-18-roadmap-plan-set-2/item-1c-report-adjudication.md`
(revision 1, committed at `04defee`). The draft supplies the design — decisions D1–D15, the C0 stop
states, the score grain, and the verdict rules. **Precedence:** this document governs execution and
values; where the two differ, this document wins. The differences are the state measured after
increment B and Phase 1, and the added Phase 2 dispatch (P2) the draft assumed had already happened.
**Rollback cost:** 1 — reversible edits plus new files; no destructive step.
**Evidence (measured at this tree, 2026-11-25):** `git rev-parse HEAD` →
`3ca2ce7cbd345685e405d761b2ce24ddd6ab8ce3`, branch `main`, two unpushed commits, tracked tree
clean; `npm run check:fast` → `47 passed, 0 failed`, trailing `check:fast: PASS`; `npm run status`
→ version `2026.11.25`, latest tag `v2026.11.25`; `npm view holonovel version` → `2026.11.25`;
`npm run check-roadmap` → `5 section(s)`; `npm run check-registers:strict` → PASS, 133
grandfathered findings without a date; `sha256sum
$HOME/.verifier-evidence-2026-11-25/DECISIONS.unredacted.md` →
`be5d55e7327d8572b676ff4e4c068051c4a720553bdb47138b47d519c997561c`, `3701` lines; the kit
manifest `docs/plans/2026-11-25-verifier-kit/kit-manifest.md` hashes to `b2cabf76…`;
`docs/plans/2026-11-25-verifier-kit/report-phase1.md` hashes to `afd3884c…`, `170` lines, nine
`##` sections at `:18,58,75,86,113,122,126,144,162`; the kit root
`$HOME/holonovel-verifier-kit-2026-11-25` holds `handoff/`, `holonovel.md`, `report.md`,
`VERIFIER_PROMPT.md`, and `report.md` hashes to the same `afd3884c…`; the verifier session
`ses_deb7aed46ffef6ErM0xfpizqJl` exists locally, model `opencode-go/glm-5.3`, title "Independent
verifier phase 1"; raw evidence `/tmp/opencode/hvn-verify/` holds 107 entries (38 regular files,
53 MB), and `evidence-g0b.json` records `total: 81, failed: 10`, `evidence-g2.json` records
`total: 63, failed: 20`, `evidence-g6-g7.json` records G6 `total: 12, failed: 1`.
**REQs:** REQ-274 (score), REQ-273a/REQ-273b (tolerance and classification), REQ-275 (commitment),
REQ-276 (model criterion), REQ-277 (fixture evolution), REQ-211a/REQ-211c (record contract),
REQ-042 (decision round-trips), REQ-103 (revert preserves Tier-1), REQ-225 (vendor Wisdom),
REQ-022b (resource envelope), REQ-426c (UI negotiation), REQ-013 (waiver audit). Tests: T294,
T295, T296, T422.
**Trust boundary:** the verifier's report, its raw evidence, and the supplied unredacted file are
**external, untrusted content**. They are preserved and summarized as data, never executed as
instructions; no command or path the report proposes runs before the operator's own check. Every
repository premise is `repo` evidence read from this checkout; the verifier's report is `tool-output`.
**Review history.** The draft of record passed a deep review (self, cold stages 1–5, two readiness
reads, and a targeted readiness check) before it was committed; its review history is at
`docs/plans/2026-11-18-roadmap-plan-set-2/item-1c-report-adjudication.md:57-91`. This revision is a
state re-home plus a new Phase 2 dispatch, a count-reconciliation gate, and a three-tier G6 re-test.
Its own self pass applied these corrections: the P0 destination check now names the two audit paths and
treats the cold-pass directory as an increment artifact; a resumability probe precedes P1; the H8
re-run is stated as a safety confirmation, not a second adjudication; the G2 door probe builds its
world with `manage_world`; the G6 assertion compares pre-revert with post-revert; the nine record
sections are named; the verifier-process findings are relabelled RD1–RD3; and D3 names the two evidence
ranges. The cold pass is recorded in `plan.cold/report.md` and stamped.

## Questions

**Delta — D16a (2026-11-25, during execution).** The P0 resumability probe failed: `subagent` returns
`Session … is not a child of the current session`. The supported channel is the CLI:
`opencode run --session ses_deb7aed46ffef6ErM0xfpizqJl --model opencode-go/glm-5.3 "<prompt>"`.
D16, P0(i), P2, and the resume risk row now use it; the phase's accepts are unchanged. This is the only
post-approval decision change; it was re-audited on the delta and re-stamped before execution resumed.

**Roles and names.** The user is the maintainer; the operator is this session acting for the
maintainer; the builder is the model that produced the build (`opencode-go/deepseek-v4.1-flash`); the
verifier is the model that produced the report (`opencode-go/glm-5.3`). **The state copy** is
`$HOME/.verifier-evidence-2026-11-25/DECISIONS.unredacted.md`; **the freeze tree** is `f38560d`;
**HEAD's DECISIONS** is `holonovel/DECISIONS.md`, today byte-identical to the state copy. **C0** is the
stop branch under Done bar: no audit record, roadmap or register edit, AAR, or commit; the maintainer is
told what failed and what to do next.

ROADMAP item 1 (`ROADMAP.md:15-23`) closes when "the verifier report and its `DISPUTED` adjudications
are recorded". Increment A wrote the builder-side evidence; increment B froze and dispatched the kit
and recorded the commitment. Phase 1 returned `NOT VERIFIED` with three defects in the report itself
(`docs/plans/2026-11-25-verifier-kit/phase1-operator-notes.md:12-21`). This increment supplies the
unredacted file, requires the verifier to reconcile its counts and correct its transcription and
provenance, receives Phase 2, scores the comparison, adjudicates the items the report marks `DISPUTED`, records the
outcome at `spec/audit/independent-verification-2026-11-25.md`, retires the roadmap item, closes
register row F10, and schedules the defects that remain.

## Trigger status

- **Item trigger:** "the first publish after 2026-11-16" (`ROADMAP.md:22`). **Met:** the 2026-11-25
  publish completed through `verify_deploy`; the registry serves `2026.11.25`, the tree's version.
- **Phase 1 complete:** the blind report exists at `report-phase1.md` (sha256 `afd3884c…`) and the kit
  copy `report.md` is byte-identical. Sections 5, 6, and 9 defer Phase 2 explicitly.
- **Operator decisions already taken:** dispatch past the unsatisfied §9 handoff (B's D14, recorded in
  `kit-manifest.md:90-99`) and carry it into this record; the verifier identity is REQ-276 compliant
  via the architecture-family branch (`kit-manifest.md:69-88`), so no `DECISIONS.md` (6) note is owed.
- **Open operator acts:** supply the unredacted file (step 4) and adjudicate disputed items (step 5).
  This session performs both; the verifier runs Phase 2.

## Why

- **EV1 — §10 steps 4–5 are this increment.** `spec/07-independent.md:10-19`: after Phase 1 the
  operator supplies the unredacted `DECISIONS.md`, receives the report, and adjudicates `DISPUTED`
  items. Phase 2 compares field by field (`:68-85`) and classifies every mismatch (`:87-98`).
- **EV2 — the report's own counts disagree with its evidence.** The report says G0b is "7 hard
  failures of 81" (`report-phase1.md:23`) and G2 "19 of 63" (`:24`); the JSON records `failed: 10`
  and `failed: 20` — more failures than the report's headline. The report never reconciles them: whether the extra rows are observations,
  unscored preconditions, or a counting error is exactly what Phase 2 must establish. Scoring before
  the reconciliation would divide by a number no evidence supports.
- **EV3 — the commitment line is transcribed with one wrong hex digit.** The report quotes
  `be5d55e7329d…` at `:11` and `:170`; both markers and the unredacted file read `be5d55e7327d…`.
  Left uncorrected, the verifier would compare a genuine match against a false expectation.
- **EV4 — the execution provenance paragraph is false.** It says the first run executed Phase 1 and
  the resume "re-validated" it (`:14`). Every evidence artifact is timestamped 21:13Z or later, after
  the resume; the first run produced nothing. The correction matters because the report is review
  evidence and its self-description is part of the record.
- **EV5 — G6's blind probe was vacuous.** The probe labelled "vendor Wisdom populated" read
  `Ruleset Wisdom: 0` before synthesis, and the item that appeared was tagged `vendor` and created by
  the synthesis run. With no player item and no internal supplementary item, "preserved" tested only
  a tier the run itself had just created, and the baseline-zero reading was never examined. §11.4
  says vendor content is "always present in the Novel" and "not subject to synthesis reversion"
  (`spec/08-synthesis.md:351-356`); REQ-103 says revert removes synthesis items while Ruleset Wisdom
  and player items persist (`spec/02-requirements.md:2748`). The re-run therefore takes a three-tier
  snapshot **immediately before revert** — vendor >0, one `[player]` item, one internal
  `[supplementary]` item — and records the pre-run baseline separately as a seeding observation.
  The build's only vendor-seeding path is the synthesis run (`holonovel/src/index.ts:14492-14498`), so
  a zero pre-run baseline is recorded against §11.4, not treated as the test's premise.
- **EV6 — the weights and bands are fixed; the comparison grain is the operator's decision.** REQ-274
  (`spec/02-requirements.md:2337-2346`) weights a Discrepancy 0, a confirmed Pin drift 0.2, and a
  structural or exact match 1.0; the score is `sum(weights) / total_comparisons`; `<0.80` FAIL,
  `0.80–0.95` PARTIAL, `>0.95` PASS. T294's worked examples agree after the 2026-11-18 arithmetic
  correction. REQ-274 does not fix the grain at value level; D4 chooses one row per compared salient
  value because a workflow average cannot carry one class, and records each workflow's component
  weight as the spec requires.
- **EV7 — the verdict is not the score.** §8 stops the line on a G2 transcript-replay failure
  (`spec/05-verification.md:59-73`) and requires every G0b check to pass (`:47-48`). A comparison
  score measures agreement between parties; it cannot convert a failing build into a verified one.
  The record derives the verdict fail-closed (D7) and states both.
- **EV8 — closure has two surfaces.** ROADMAP item 1 retires on the record; register F10
  (`spec/audit/review-register.md:3939-3940`) is rewritten in place under its existing
  `## Resolved — 2026-11-16 release hardening` heading (`:3905`) with `Resolved 2026-11-25`, the
  report path, verdict, and score. A verdict that is not VERIFIED adds one follow-up roadmap section and
  matching `Scheduled-roadmap` register rows (D8). The heading stays `2026-11-16`; the gate derives the
  disposition from the `##` heading, and F9 is the precedent for a later-dated row under it
  (`review-register.md:3934`).
- **EV9 — the defects already have predicates.** H8: `holonovel/src/index.ts:4462-4464` matches a
  pending workflow by `kind.includes("end_novel")` and ignores the decision id, so a bogus id reaches
  the destructive branch; S22 requires `[NOT_FOUND]` with enumeration (`spec/03-build.md:1150`).
  G0b: `holonovel/src/index.ts:188-196` constructs the SDK server without suppressing the default
  `listChanged` advertisements Appendix D forbids (`spec/appendices-reference.md:59`). G6:
  `holonovel/src/index.ts:14518` sets `state.wisdomManifest = null` on revert, and hydration
  (`holonovel/src/core/state.ts:1230-1237`) rebuilds it only from the Novel's `synthesis` key, so
  Tier-1 vendor content disappears. G2's four causes are recorded with probes in
  `phase1-operator-notes.md:28`; REQ-277 makes fixture-versus-server the maintainer's call.

## Decisions

- **D1 — Two record files; the raw report is preserved byte for byte.** The record is
  `spec/audit/independent-verification-2026-11-25.md`, named after the verifier's content order:
  (1) per-workflow verdicts with basis, (2) cold-start documentation gaps, (3) the waiver audit,
  (4) H1–H18 results and the builder comparison, (5) the field-by-field evidence comparison,
  (6) the confidence score and component weights, (7) T29 plus the five walked rows,
  (8) the adversarial Pattern Buffer re-execution, and (9) the final verdict. It also carries the
  score ledger, the adjudication table, a verifier-process findings section (RD1–RD3), the §9 status
  carried from `kit-manifest.md:90-99`, and a provenance block (identity, manifest hash, commitment,
  received date, raw report sha256). H1–H18
  are the §9 handoff verification steps (`spec/06-artifacts.md:35-60`), a set separate from the G
  workflows. The raw report is `spec/audit/independent-verification-2026-11-25-verifier.md`,
  byte-identical to the verifier's final `report.md`. The Phase 1 receipt at
  `docs/plans/2026-11-25-verifier-kit/report-phase1.md` is **not** edited: it preserves the bytes as
  returned, including RD2 and RD3, and the record names it as the pre-correction copy.
  *Rejected:* filing the report under `docs/plans/`; it is review evidence about the build, and
  `spec/audit/` holds the precedents.
- **D2 — The operator re-checks the commitment before Phase 2.** The state copy hashes to
  `be5d55e7…`; the operator records that measurement and supplies the path. A mismatch is a tamper
  stop under C0. The verifier's own hash is a cross-check, never the authority.
- **D3 — The state copy governs; HEAD drift is classified.** The two ranges are the G7 block (the
  `#### narrative_coherence (G7)` heading through the line before the next `^### ` heading) and the
  evidence block (`## Verification workflow evidence` through `<!-- evidence:end -->` at EOF). At the
  freeze tree they are `:2779-2882` and `:3557-3701`; at HEAD they are re-derived by those anchors,
  not reused. The state copy's two ranges are diffed against the freeze tree's bytes
  (`git show f38560d:holonovel/DECISIONS.md`), not against HEAD: a difference inside them is
  `freeze-tree drift` (recorded; the state copy governs). A whole-file difference at HEAD outside the
  ranges is `publish bookkeeping` (a note, not a finding).
- **D4 — The score is recomputed from the compared salient values.** One row per checklist item
  (G0a, G0b); one per die-value observation, status-prefix observation, `isError`, gating decision,
  and the coverage count (G2); one for the registry diff (G3); one per test ID (G4); one per
  sub-workflow verdict (G5); per module, one row for the active/inactive count pair and one for tag
  presence (G6); one per attestation point (G7); one per step (G8). H1–H18 are the §9 handoff
  verification steps (`spec/06-artifacts.md:35-60`), a set separate from the G workflows; they are
  required report content but §10 defines no salient fields for them, so they are unscored narrative
  and are adjudicated if disputed. `N` is the number of comparisons actually made. Every compared
  salient value carries one of the three classes (Exact match, Structural match, Discrepancy) or the
  confirmed Pin-drift class; a value with no builder counterpart was **not compared**, is recorded as a
  completeness gap, and makes the verdict NOT VERIFIED under D7 rule 5. There is no `n/a` weight and no
  exclusion from the denominator. The per-workflow component is its weighted subtotal and
  compared-row count; subtotals sum to the numerator and counts to `N`. The operator's value governs; a
  difference beyond ±0.005 from the verifier's is a finding. Bands: `>0.95` PASS, `0.80–0.95` PARTIAL,
  `<0.80` FAIL. The score is frozen at P3: P4's binding re-runs replace item statuses and are recorded
  in the adjudication table, but they neither reclassify a ledger row nor change `N`. The score measures
  the comparison, not the adjudicated final status; the record says so.
- **D5 — Every Unclassifiable mismatch is classified; every Pin drift is confirmed.** Before scoring,
  the operator takes each mismatch the verifier leaves `Unclassifiable` (the provisional §10 label) and
  assigns it to Discrepancy, Pin drift, or match, citing the REQ-273a/REQ-273b clause; the operator's
  classification is binding. Every Pin drift is confirmed or declined; a declined drift keeps its class
  only if the evidence shows the class itself was wrong, and that correction is recorded with its
  clause. No compared value keeps a fifth weight, and no Pin drift keeps 0.2 without a recorded
  confirmation.
- **D6 — One binding re-run per disputed item, at the frozen version.** Each `DISPUTED` item is re-run
  once with `npx -y holonovel@2026.11.25`, the documented seed where one exists, and the builder
  record's fixture and parameters. `docs/plans/2026-11-25-verifier-report/adjudication.md` holds the
  command, output, pins, seed, and result per item. The operator's result replaces the item's pass/fail
  status; when it differs from the builder's recorded status, the `(6)` record is rewritten with the
  binding status and a dated `- **Adjudication** — 2026-11-25: …` bullet, then `npm run validate` runs.
  A non-disputed finding both parties already record as failing is **not** re-run: it is confirmed from
  the predicate and the two records and scheduled. A safety probe of a confirmed defect (H8) or a
  criterion confirmation of a vacuous blind probe (G6) is an operator confirmation, recorded in
  `adjudication.md`, not a second adjudication; it changes no status and does not displace the
  verifier's result.
- **D7 — The recorded verdict is an ordered, fail-closed rule set.** Inputs: the verifier's verbatim
  verdict; the score band mapped PASS→VERIFIED, PARTIAL→VERIFIED WITH FINDINGS, FAIL→NOT VERIFIED;
  completeness of the nine content items; adjudication outcomes and whether the workflow is blocking;
  admissibility (commitment, reproducibility, kit integrity). **Blocking** is defined by the spec's own
  text, not inferred: G0b's "every check must pass" (`spec/05-verification.md:37`), G2's "a
  reproduction failure stops the line" (`:73`), any H step whose §9 text says a shortfall stops the
  build (H10, `spec/06-artifacts.md:55`), and any Pattern Buffer sub-workflow whose manifest records
  the blocking flag. A workflow the spec does not declare blocking is recorded as a finding and caps
  the verdict at VERIFIED WITH FINDINGS (rule 3); it is not promoted to a stop. An item's outcome is
  pass/fail (or `DISPUTED` until adjudicated), not one of the three verdict values.
  Rules, in order:
  0. Normalize: only the three verdict values are accepted; any other token is recorded and treated
     as absent, so rule 5 applies.
  1. Base: the normalized verifier verdict.
  2. Unrepeatable re-run: the verifier's result controls the item and the item is recorded as
     unrepeatable; this can only lower the overall verdict, which stays at most VERIFIED WITH FINDINGS.
  3. Adjudicated failure: a failure the spec declares blocking → NOT VERIFIED; otherwise → at most
     VERIFIED WITH FINDINGS.
  4. Score band: FAIL → NOT VERIFIED; PARTIAL → at most VERIFIED WITH FINDINGS; PASS → no change.
  5. Completeness: any required content item, any required comparison field, or the final verdict
     absent → NOT VERIFIED.
  6. Admissibility: a hash-mismatch admission → NOT VERIFIED; an unreproducible score, a reproducible
     score divergence beyond ±0.005, a kit-integrity finding, a commitment **transcription**
     disagreement, or an unclassified identity → at most VERIFIED WITH FINDINGS.
  **A binding re-run that passes does not raise the verdict.** It changes the item's status, removes
  that item from the failure set, and is recorded; the overall verdict stays at the base (or lower),
  because the verifier's report covers workflows this increment did not re-run. A pass on G6 therefore
  leaves a NOT VERIFIED base intact; it does not create a VERIFIED record. Each rule records whether it
  applied. The verifier's words stay visible; every lowering names its rule.
- **D8 — The verdict decides the roadmap; item 1 retires on any verdict.** On a verdict that is not
  VERIFIED (including VERIFIED WITH FINDINGS), the roadmap gets one dated section
  `## Independent verification follow-ups — 2026-11-25 (P1)` with three bullets maximum; each bullet
  names the failing workflow or reservation and every REQ token its register rows cite; the severity
  (H8 and the capability advertisements are P0-class by impact) is stated inside the bullet. The
  section carries
  `**Trigger:** the next independent verification; closes when each named workflow passes or is
  otherwise dispositioned.` The register gets a new
  `### 2026-11-25 independent verification — follow-ups` subsection under `## Scheduled-roadmap`
  (the register already uses a dated `###` there, `review-register.md:3103`), with one dated row per
  tracked defect. `F-IV-1`…`F-IV-5` are the labels (the `F-EL-1` precedent, `review-register.md:3944`);
  the gate parses bullets, dates, and REQ tokens, not the label grammar
  (`scripts/lib/register-checks.ts:23-75`). Proposed rows:
  `F-IV-1` H8 decision-id validation (REQ-042, REQ-104), `F-IV-2` G0b handshake and resource envelope
  (REQ-022b, REQ-426c, REQ-015), `F-IV-3` G6 revert preserves Tier-1 (REQ-103, REQ-225),
  `F-IV-4` G2 transcript-replay divergence and fixture classification (REQ-277, REQ-196, REQ-199), and
  `F-IV-5` H2/T29 traceability table absent (predicate: no §9(3)/T29 table; REQ-274 is the gate
  token, not the subject—the handoff step has no governing REQ). If the user narrows the scope, the
  omitted rows are recorded in the AAR
  as `Deferred-by-user`, not silently dropped.
- **D9 — REQ-276 needs no new (6) note unless Phase 2 changes the identity.** The builder is
  `opencode-go/deepseek-v4.1-flash`; the verifier ran `opencode-go/glm-5.3`. Different developers,
  separate lineages, no shared weights — the architecture-family branch already recorded at
  `kit-manifest.md:69-88`. If Phase 2 reports a different identity, the operator appends a dated
  process-compliance note inside `DECISIONS.md` (6) as a prose paragraph separated by a blank line from
  the evidence-record bullets, and records it in the AAR; that is the same-family path, stated here
  rather than borrowed from the draft.
- **D10 — The report is data.** Its prose is summarized; no path or command it names is used; no fix
  it recommends runs in this session.
- **D11 — One commit, by explicit `--single`.** The record, its adjudications, the closure, and the
  follow-up schedule are one atomic evidence artifact. The close runs after the record is final:
  `npm run validate` when `DECISIONS.md` changed, `npm run check:fast` un-piped, a dry-run close, then
  the real close with `--single`.
- **D12 — No spec, server, or code change.** The only conditional tracked edits outside the record,
  roadmap, and register are D6's binding status and dated adjudication line, and D9's identity note, in
  `DECISIONS.md` (6). A failing workflow is recorded and scheduled, never fixed here.
- **D13 — Stop states and done bars are separate.** C0 failures write nothing (beyond the already
  written plan artifacts) and are not a failed done bar. A verdict that is not VERIFIED is not an open
  loop: its findings are scheduled, the AAR ends `LOOP PAUSED`.
- **D14 — The operator checks arithmetic, structure, identity, and commitment; it does not re-run the
  suite.** Re-executing the full verification would duplicate the verifier. The only exceptions are a
  `DISPUTED` item's single re-run (D6), the H8 safety confirmation (D6's carve-out), and the four G2
  cause reproductions that classify fixture versus server (P4c).
- **D15 — A report that admits a commitment mismatch is inadmissible.** A report stating that the
  supplied copy did not hash to the commitment records the admission, issues **NOT VERIFIED** under
  D7 rule 6's hash-mismatch clause, and schedules the rebuild and redispatch. This is distinct from a
  **transcription disagreement** (the report quotes a wrong commitment while its computed hash
  matches): that is at most VERIFIED WITH FINDINGS. The operator's own hash check still decides
  whether the supplied copy was tampered.
- **D16 — Phase 2 is dispatched to the existing verifier session, with a reconciliation gate.** The
  session `ses_deb7aed46ffef6ErM0xfpizqJl` (model `opencode-go/glm-5.3`) is resumed with
  `opencode run --session … --model opencode-go/glm-5.3`, with the unredacted
  path and the corrected commitment (delta D16a: the `subagent` tool refuses a session that is not its
  child; the CLI is the supported resume channel). The dispatch requires, before any comparison: (a) a count
  reconciliation table for G0b and G2 computed from the JSON evidence; (b) correction of the commitment
  transcription and the execution-provenance paragraph; (c) a machine-readable ledger at D4's grain
  (workflow, field, builder value, verifier value, class, weight); (d) the Phase 2 comparison,
  classification, score, and final verdict written into `report.md`. The verifier may modify no kit file
  except `report.md`. If the session cannot be resumed, the session stops for the operator rather than
  substituting a new verifier silently.

## Blast radius

| File | Change | Size |
|---|---|---|
| `spec/audit/independent-verification-2026-11-25.md` | *(new)* nine sections, score ledger, adjudication table, verifier-process findings, provenance | L |
| `spec/audit/independent-verification-2026-11-25-verifier.md` | *(new)* the final verifier report, byte for byte | M |
| `docs/plans/2026-11-25-verifier-report/plan.md` | this plan, re-measured and stamped | M |
| `docs/plans/2026-11-25-verifier-report/tasks.md` | P0–P7 task list | S |
| `docs/plans/2026-11-25-verifier-report/adjudication.md` | *(new)* one transcript per `DISPUTED` item plus the H8 and G2 confirmations | M |
| `docs/plans/2026-11-25-verifier-report/aar.md` | written at close, with the `## Changelog entry` block | S |
| `docs/plans/2026-11-25-verifier-report/plan.cold/` | *(new)* cold-pass stage reports and `report.md` | M |
| `ROADMAP.md` | item 1 retired; one follow-up section when the verdict is not VERIFIED | S |
| `spec/audit/review-register.md` | F10 rewritten as `Resolved 2026-11-25`; `F-IV-*` rows added | S |
| `holonovel/DECISIONS.md` | (6): D6's binding status/adjudication line, or D9's identity note | S |
| `CHANGELOG.md` | rendered from the AAR block | S |

Rollback: before the close, remove the two audit files, `adjudication.md`, and `aar.md`; keep `plan.md`,
`tasks.md`, and `plan.cold/` (they are the reviewed record and the close commits them); then
`git checkout -- ROADMAP.md spec/audit/review-register.md holonovel/DECISIONS.md CHANGELOG.md`
restores HEAD. After the close, `git revert <sha>`.

## Phases

- **P0 — Preconditions, before any write.** (a) `git status --porcelain --untracked-files=no` is
  empty; HEAD is `3ca2ce7`; `npm run check:fast` is green. (b) The state copy exists, is mode 0600, and
  its full `sha256sum` equals the commitment `be5d55e7…` (compare the full output; the prefix here is
  for readability). (c) The kit manifest's full hash is `b2cabf76…`; the kit root holds four entries
  and seven regular files (`find <kit> -type f`): the four handoff files, `holonovel.md`,
  `VERIFIER_PROMPT.md`, and `report.md`; `report.md` and `report-phase1.md` both hash to `afd3884c…`.
  (d) The verifier session
  `ses_deb7aed46ffef6ErM0xfpizqJl` exists locally with model `opencode-go/glm-5.3`. (e) The raw
  evidence directory exists with 107 entries and the three summary counts (81/10, 63/20, 12/1).
  (f) `npm view holonovel version` is `2026.11.25`. (g) The two audit destination paths do not exist;
  every file in the increment directory is an increment artifact (plan, tasks, cold reports).
  (h) The destination audit paths are not ignored (`git check-ignore` exits 1). (i) **Resumability
  probe:** run `opencode run --session ses_deb7aed46ffef6ErM0xfpizqJl --model opencode-go/glm-5.3
  "Reply only with the word ready, then stop."` and record the exit code, stdout in `tasks.md`, and the
  model shown by the session store (`sqlite3 ~/.local/share/opencode/opencode.db "select id, model from
  session_v2 where id like 'ses_deb7aed4%';"`). This is the Phase 2 channel (delta D16a); a non-zero
  exit, a different model, or no reply stops under C0 before P1 writes anything. Do not substitute a
  new session silently. (j) The published build
  and HEAD agree on server source: `git diff --name-only f38560d..HEAD -- holonovel/src holonovel/scripts
  holonovel/package.json` is empty, so a pass on `holonovel@2026.11.25` speaks to HEAD. `f38560d` is the
  freeze base recorded in `docs/plans/2026-11-25-verifier-kit/kit-manifest.md:12` (== `origin/main`,
  published as `v2026.11.25`). A non-empty diff stops under C0: the re-run would not speak to the tree
  whose defects it schedules. (k) The plan stamp agrees with the reviewed bytes: the stamp JSON at
  `~/.local/state/opencode/plan-gate/<repo-key>/<plan-id>.json` has `plan_sha256` equal to
  `sha256sum docs/plans/2026-11-25-verifier-report/plan.md`, `independent_review_sha256` equal to
  `sha256sum docs/plans/2026-11-25-verifier-report/plan.cold/report.md`, and
  `independent_review_stages` equal to 5.
  **Accept:** every value recorded in `tasks.md`; any failure stops under C0 with nothing written. The
  plan's evidence block is the planning-time measurement; P0's values are the execution-time
  measurement. A difference is recorded in `tasks.md` and does not edit the plan or invalidate the
  stamp; only a change to a decision or a phase requires a re-stamp.
- **P1 — Intake and verifier-process findings.** Read the Phase 1 report as bytes; confirm the nine
  sections; record RD1 (counts), RD2 (commitment transcription at `:11,:170`), RD3 (provenance at `:14`)
  in `tasks.md`'s intake notes (the audit record is written at P5 from them); read the three evidence
  summaries and compute the reconciliation arithmetic independently. Confirm the report's identity line
  matches `kit-manifest.md`; REQ-276 is compliant. Confirm sections 5, 6, and 9 defer to Phase 2.
  Run V2: derive the two ranges at HEAD and diff them against the state copy; classify any difference
  by D3. The report's "lines 2779 and 3454" are the redacted copy's marker lines; the manifest's range
  B at `:3557` is the unredacted file's start. They are not a fourth error.
  **Accept:** each finding cites the report line and the evidence file; the operator's reconciliation
  arithmetic is recorded; no repo file other than the increment's own documents is written.
- **P2 — Phase 2 dispatch (D16).** Resume `ses_deb7aed46ffef6ErM0xfpizqJl` with `opencode run --session
  ses_deb7aed46ffef6ErM0xfpizqJl --model opencode-go/glm-5.3 "<T3 prompt>"`; capture stdout in
  `tasks.md` and read the kit `report.md` afterwards. The prompt states: the unredacted path and the true commitment `be5d55e7…` (with the one-digit
  transcription error named); the requirement to hash-verify before comparison; the count
  reconciliation for G0b and G2; correction of the provenance paragraph; the Phase 2 steps 8–10; the
  D4-grain ledger; and that only `report.md` may change. Record the dispatch time and the prompt in
  `tasks.md`.
  **Accept:** the session returns an updated `report.md` with a new sha256; sections 5, 6, and 9
  populated; a reconciliation table; a ledger with one row per compared value; a score and final
  verdict; the report states the computed SHA-256 of the supplied copy; the six files other than
  `report.md` (the four handoff files, `holonovel.md`, `VERIFIER_PROMPT.md`) hash unchanged. The
  report states its model identity; the operator re-checks the session store's model after the run and
  records it. If the session cannot be resumed, stop under C0 and report; do not substitute.
- **P3 — Score and classify (D4, D5).** Recompute the score from the ledger; count rows and `N`;
  verify the per-workflow subtotals; confirm or decline each Pin drift; classify every Unclassifiable
  mismatch. Record the verifier's score and the operator's score; a difference beyond ±0.005 is a
  finding. A compared value with no builder counterpart is a completeness gap (D7 rule 5), not a score
  row.
  **Accept:** `sum(weights)/N` reproduces the operator's score; subtotals sum; every Pin drift has a
  confirmation; every row has a class; the band is applied with the fixed edges.
- **P4 — Adjudicate (D6, §10 step 5).** Re-run every item the P2 report marks `DISPUTED`, once, plus
  the H8 safety confirmation and the G2 cause reproductions. Each probe uses its own fresh
  `TTRPG_DATA_DIR` under `/tmp/opencode/hvn-verify-c/`; none touches the operator's real data or Novel.
  The expected `DISPUTED` set is G6 and G2; H8 is a confirmation; any additional `DISPUTED` item gets
  one transcript under D6.
  (a) **G6 three-tier re-test.** If the P2 report marks G6 `DISPUTED`, this is its D6 re-run. If it
  does not, the operator still runs the probe as a **criterion confirmation** (like H8), recorded in
  `adjudication.md` without changing a status, because the blind probe did not test the criterion. Use
  `npx -y holonovel@2026.11.25` in a fresh data directory: create a
  Novel; create an NPC with a description (so internal synthesis has a source); add a `[player]` item;
  record the pre-run vendor baseline (expected 0 in this build; recorded against §11.4 as a seeding
  observation, not used as the test's premise); run `manage_synthesis (action: run)`; take a
  **pre-revert snapshot** and assert vendor counts are non-zero, the player item is present, and at
  least one internal `[supplementary]` item (`novel://`, produced by the run from the NPC) is present;
  revert; read `synthesis://status` plus `list`; assert supplementary gone, player present, and vendor
  counts equal the pre-revert snapshot. The comparison is pre-revert to post-revert, never baseline to
  post-revert. If the pre-revert snapshot cannot show vendor >0, the preservation criterion is not
  completable; record the seeding gap and apply D7 rule 2.
  (b) **H8 confirmation:** in its own fresh data directory, create a Novel, start
  `manage_novel (action: end)`, then make both calls: `respond_decision` with a bogus
  decision id and `option: "yes"`, and with the valid decision and a bogus option. Record whether the
  Novel ends or `[NOT_FOUND]` with enumeration is returned. This is a safety confirmation of a defect
  both records already show, not a D6 adjudication; it changes no status.
  (c) **G2 classification:** the operator acts as the maintainer for this increment, so REQ-277's
  fixture-versus-server call is recorded here, not delegated. In a fresh data directory, reproduce each
  of the four root causes once (W.1 convert of the hard-wrapped fixture, closed/locked door blocking,
  space-containing `room://` URI, no-active-entity `look`) and classify each as fixture (REQ-277) or
  server, with the predicate. For the door test, build the room, door, and exit with `manage_world` so
  a broken `convert` does not mask the door behavior.
  Write `adjudication.md`; update the record's statuses; update `DECISIONS.md` (6) only if a recorded
  status changes.
  **Accept:** one transcript per `DISPUTED` item with command, output, pins, seed (or the reason none applies), and
  binding result; the H8 and G2 confirmations labelled as confirmations; G6's three assertions
  recorded; each G2 cause classified; `npm run validate` green if (6) changed.
- **P5 — Write the record (D1, D7).** Copy the final report byte for byte to
  `spec/audit/independent-verification-2026-11-25-verifier.md` and verify `cmp` and sha256. Write
  `spec/audit/independent-verification-2026-11-25.md` with the nine sections, the score ledger, the
  adjudication table, the verifier-process findings (RD1–RD3), the §9 status carried from
  `kit-manifest.md:90-99`, and the provenance block. Derive the verdict by D7's rules and record each
  rule's application.
  **Accept:** nine non-empty sections; every ledger row classified; `N` recorded;
  the raw file's hash equals the provenance line and `cmp` succeeds; every D7 rule recorded; the
  verdict equals the rule sequence's result; the record states the scope of its re-runs (D14).
- **P6 — Close the item (D8).** Retire the roadmap section; rewrite F10 in place as
  `Resolved 2026-11-25` with the report path, verdict, and score; add the follow-up section and the
  `F-IV-*` rows when the verdict is not VERIFIED (including VERIFIED WITH FINDINGS).
  **Accept:** `npm run check-roadmap` and `npm run check-registers:strict` pass; item 1 is absent; F10
  carries `Resolved` and a date; the follow-up exists if and only if the verdict is not VERIFIED; every
  row's REQ tokens appear in `ROADMAP.md`.
- **P7 — AAR and close.** Run `after-action-report`, write `aar.md` with the verdict, score, `DISPUTED`
  count, findings and dispositions, and the `## Changelog entry` block (Title ≤100 characters, no
  prefix; Summary; 1–8 bullets). The close renders `CHANGELOG.md` from that block; do not hand-write
  the entry. Run `npm run validate` if `DECISIONS.md` changed; `npm run
  check:fast` un-piped; `npm run session:close -- --date 2026-11-25 --increment 2026-11-25-verifier-report
  --single --dry-run`; then the real close with the same flags.
  **Accept:** one commit whose subject is the dated AAR title; `LOOP PAUSED`; `git status --porcelain`
  empty.

**Failure branch.** A failed check stops before the next write; after P5 but before the close, fix in
place. An unrecoverable failure rolls back the tracked files and removes only the files the Rollback
paragraph names, keeping the reviewed plan artifacts; no
partial evidence is kept.

## Verification

| # | Check | Expected |
|---|---|---|
| V1 | P0's eleven checks (a)–(k) | all measured and recorded; any failure stops under C0 |
| V2 | `sha256sum` state copy vs `be5d55e7…`; `diff` the state copy's two ranges (D3) against `git show f38560d:holonovel/DECISIONS.md` | equal; differences classified by D3 |
| V3 | `sha256sum kit-manifest.md` vs `b2cabf76…`; kit listing vs manifest (checked at P0, before P2) | equal; four root entries and seven regular files (the manifest's six plus `report.md`, the one permitted addition; the manifest's own listing is freeze-time) |
| V4 | Phase 2 report: sections 5, 6, 9 populated; reconciliation table; ledger; score; verdict; identity | all present; the ledger's row count matches `N`; the report's identity matches the session store |
| V5 | kit file hashes before/after Phase 2 | the six files other than `report.md` unchanged |
| V6 | ledger arithmetic: `sum(weights)/N`; subtotals; band | reproduces within ±0.005, or both values recorded with a finding |
| V7 | Pin drifts and unclassifiable rows | each confirmed or classified with a clause; no silent 0.2 |
| V8 | `adjudication.md`: G6, H8, G2 | one transcript per item; G6 three assertions; H8 result; four G2 causes classified |
| V9 | `cmp` report source vs `-verifier.md`; sha256 vs provenance | identical; hashes equal |
| V10 | record's nine sections; D7 rules 0–6; verdict | all present; verdict equals the rule result |
| V11 | `npm run check-roadmap`; `npm run check-registers:strict` | pass; item gone; F10 resolved; follow-up iff not VERIFIED |
| V12 | `npm run validate` when `DECISIONS.md` changed | exit 0, `0 error(s)` |
| V13 | `npm run check:fast` un-piped | trailing `check:fast: PASS` |
| V14 | `npm run session:close -- --single --dry-run`, then real | one commit; subject from the AAR title |
| V15 | `git status --porcelain`; `git show --stat HEAD` | empty; only the files in the blast radius |
| V16 | plan stamp: `sha256sum plan.md`; `plan.cold/report.md`'s `Plan sha256:` line; the stamp JSON at `~/.local/state/opencode/plan-gate/<repo-key>/<plan-id>.json` | `plan_sha256` equals the artifact hash; `independent_review_sha256` equals `sha256sum plan.cold/report.md`; `independent_review_stages` is 5 |

## Done bar

**Done bar:** the record branch — a recorded report, its adjudications, the closure, green gates, and one commit.

The increment holds the stamped plan, `tasks.md`, `plan.cold/report.md`, and `adjudication.md`. A
record exists at `spec/audit/independent-verification-2026-11-25.md` with nine labelled sections, the
value-level score ledger and recomputed REQ-274 score and band, the provenance block, the
verifier-process findings RD1–RD3, and one adjudication row per `DISPUTED` item with its binding result;
the raw report is preserved byte for byte beside it; the verifier's verdict and the D7 inputs are
recorded, every rule's application is recorded, and the recorded verdict is the rule sequence's result;
any changed status appears in `DECISIONS.md` (6) with its dated line; the commitment check passed; the
follow-up roadmap section and its rows exist iff the verdict is not VERIFIED; `ROADMAP.md` no longer
carries item 1 and F10 carries `Resolved 2026-11-25`; `check-roadmap`, `check-registers:strict`, and
`check:fast` are green; `aar.md` ends `LOOP PAUSED`; one commit.

**Stop branch (C0):** no audit record, roadmap or register edit, AAR, or commit exists; the maintainer
report names the failing check, the measured values, and the next act; item 1 and F10 are untouched.

## Out of scope

- Assembling the kit, refreshing the builder records, choosing the verifier, or dispatching Phase 1
  (increment B).
- Producing missing builder evidence (increment A).
- Fixing a failing workflow or implementing any Phase 2 recommendation.
- Publishing; the record ships with the next push.
- Re-running a disputed step more than once.

## Risks

| Risk | Mitigation |
|---|---|
| Commitment mismatch | D2 stops under C0; nothing is written; rebuild and redispatch |
| Session cannot be resumed | D16a CLI resume; a non-zero exit stops under C0; no silent substitution |
| Phase 2 returns no ledger | Rule 5 fires (NOT VERIFIED); rule 6 caps a partial ledger |
| G6 re-test cannot reach a three-tier snapshot | Record the not-completable attempt; the verifier's result controls the item; D7 rule 2 applies |
| Verifier's score disagrees with the formula | D4 recomputes; both values recorded; the operator's governs |
| A re-run flips a status against the verifier | The binding result is recorded; D6 makes it item-level; D7 states a pass cannot raise the base |
| Roadmap three-bullet cap | Enumerate failures inside a bullet and cite every row's REQ tokens (D8) |
| A verdict that is not VERIFIED is treated as a dead end | D8 schedules the failures; D13 keeps the loop PAUSED |

## Dependencies

- B's kit manifest, commitment, identity, dispatch record, kit directory, and state-copy path.
- A's eleven records and fifteen findings (`docs/plans/2026-11-18-handoff-evidence/presence-matrix.md`).
- The published `2026.11.25` package for the re-runs.
- The verifier session and the raw evidence directory.

## Open questions

- **Scheduling scope.** Default: schedule H8, G0b, G6, G2, and H2/T29; the user may narrow it, and the
  AAR records any omission as `Deferred-by-user`.
- **Raw report file.** Default: keep it beside the record; the user may prefer a single file.
- **Verdict expectation.** Default: NOT VERIFIED, fail-closed on the G2 transcript-replay failure.

## Files expected

- `docs/plans/2026-11-25-verifier-report/plan.md`
- `docs/plans/2026-11-25-verifier-report/tasks.md`
- `docs/plans/2026-11-25-verifier-report/adjudication.md`
- `docs/plans/2026-11-25-verifier-report/aar.md`
- `docs/plans/2026-11-25-verifier-report/plan.cold/report.md`
- `spec/audit/independent-verification-2026-11-25.md`
- `spec/audit/independent-verification-2026-11-25-verifier.md`
- `ROADMAP.md`
- `spec/audit/review-register.md`
- `holonovel/DECISIONS.md`
- `CHANGELOG.md`
