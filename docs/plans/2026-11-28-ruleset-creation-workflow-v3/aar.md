# After-action report — ruleset-declared creation workflows (v3)

AAR: SUCCESS — REQ-042g and the `create` kind ship, four fixture packages emit
current, and B/N/X replay 24/1/1, 27/0/1, 18/0/1 on one tree.

## 1. What was supposed to happen

The plan (`plan.md`, revision 3, sha256 `890045ef…`) set a 19-step increment:
add a ruleset-declared creation workflow under REQ-042g, author the
`captain-proton` and `court-intrigue` packages, author X.3/X.4, rewrite B.3/N.3
and bump the fixture versions, retire the ROADMAP section, and resolve
F-BNX-1/F-BNX-2. The done-bar required `check:fast` PASS, the replay counts
above, `PASS: 4 emitted package(s) current`, T801 PASS, a 767-byte REQ body,
and a current requirement index, g7 attestation, coverage register, and
`check-loop-artifacts`.

The plan was approved by plan-review (revision 3, findings=0). The AIP card
supplied that approval; this session executed the plan, it did not re-review it.

## 2. What happened

All 19 steps ran in order. The two red tests behaved as designed: T801 failed
with `[ERROR] [UNIMPLEMENTED]` for the `create` kind before step 3, and both new
package `--check` runs reported `committed package is stale: manifest.json`
before restoration in step 12.

Three measured deviations from the plan's prose, each recorded here rather than
edited into the stamped plan:

1. **`court-boons` lives in `generation_tables`, not `tables`.** Step 10 said a
   `tables` entry, but `manage_ruleset (action: roll)` reads only
   `model.generation_tables` (index.ts roll case). X.3's table roll therefore
   returned `[NOT_FOUND]` until the table moved; the table tool still resolves
   it, and `check-ruleset-model` passes.
2. **The static-prison-hazards index entry is shared, not GM-only.** N.3's
   player-badge `ion storms` search must return the hazard (the published
   transcript shows it); an index `badge_scope: game_master` made the search
   `[NOT_FOUND]`, which the replay treats as a dependency failure. The
   generation table stays GM-only, which is what N.3's `[FORBIDDEN]` roll
   asserts.
3. **Line-count-neutral placement of the new runtime code.** The holosuite
   evidence anchors pin mid-file `index.ts` lines. Inline branches shifted 21
   anchors and reddened `check-anchors`; the fix keeps the two dispatch points
   at their original line counts (one one-line `case`, one one-line guard merged
   onto the preceding brace) and moves the bodies to two functions appended
   after the last anchor. No anchor file was edited, so no orphan edit was
   introduced.

### Gate outcomes

| Gate | Token | Verdict |
|------|-------|---------|
| plan-review (prior) | findings=0 on `890045ef…` | passed |
| independent-review | not run this session | n/a (harness verifier is the AIP substitute) |
| drift-report | not run | n/a |
| build-review | harness verifier (AIP substitute) | passed as the card's substitute |
| spec-review | not run | n/a |
| proofread | `validate` warnings only (0 errors) | passed (warnings) |

## 3. What went right

- The red tests from steps 2 and 12 were real: both failed for the intended
  reason before the implementation and passed afterwards.
- The render contract was measured against already-published text. B.3 and N.3
  creation lines came back byte-identical to the published witnesses, so the
  test-driven render was correct on the first drain implementation.
- Capture-first transcript edits produced the expected counts on the first
  replay: B `24/1/1`, N `27/0/1`, X `18/0/1`.
- REQ-042g measured 767 bytes with `extractReqBodies`, the same function
  `validate.ts` calls — the contract revision 3 promised.

## 4. What went wrong

- The plan's step 13 expected B `20/5/1`; moving the package-aware upgrades
  before the `[ruleset-package]` marker override (as written) also moved the
  `ruleset` upgrade and dropped B to `19/6/1`. Restoring the `ruleset` upgrade to
  its historical position after the marker override recovered `20/5/1` and kept
  the new rules marker-gated. The plan text and its stated count disagreed; the
  count won because the transcript is the contract.
- The plan's Files expected did not anticipate anchor drift. This was resolved
  without an orphan edit by making the code insertion line-count-neutral, which
  is cheaper than editing the anchor files but leaves two dense one-liners in
  `index.ts`.
- `npm run check:fast` was run before the anchor fix and failed 49/1; the
  failure was diagnosed from `check-anchors` output and the delta hints, then
  re-run green.

## 5. Session performance

- **Outcome vs done-bar.** Met: `check:fast` PASS (50/0); replay B 24/1/1,
  N 27/0/1, X 18/0/1; 4 packages current; T801 28/0; REQ body 767; index,
  g7, and coverage register current; `check-loop-artifacts` PASS.
- **Scope adherence.** Every changed tracked path is in the plan's Files
  expected. New files are the four planned directories plus this AAR. Three
  unrelated untracked plan directories from earlier sessions were left
  untracked and were not committed.
- **Verification quality.** The red tests, the two freshness tampering runs,
  and the capture-first transcript edits are checks that can fail; the final
  gate run is the aggregate.
- **Rework.** One refactor of the `index.ts` insertion (inline branches to
  line-neutral dispatch plus appended functions) after `check-anchors` failed.
  Necessary, not thrash.
- **Cost and effort.** Large single increment: 19 steps, two full gate runs,
  three transcript captures, and four emitter runs. Tool calls were dominated
  by reads and gate runs.
- **User intervention.** None inside the session; the AIP dispatcher supplied
  the approved plan and the harness verifier is the sanctioned build-review
  substitute.

- **Planning-phase intervention.** 3 — operator replans at 22:57, 23:13, and 23:25 UTC.

## 6. Findings

- **F1 (P3, record-and-close).** The plan's step 13 stated a replay count that
  contradicted its own classify instruction; the transcript count is the
  authority. No action: the next change to the taxonomy or a transcript
  re-measures.
- **F2 (P3, record-and-close).** Evidence anchors make mid-file insertion
  expensive in `index.ts`. The line-neutral workaround is documented here; a
  future split of the ruleset surface should move the anchors with
  `refresh-predicates --offset` as part of the move.
- **F3 (P3, record-and-close).** The plan's Files expected omitted the
  holosuite anchor files that `check-anchors` would normally require; no
  orphan edit was made, but the omission is the class of plan defect a future
  plan review should catch.

No project action items. No P0/P1/P2 findings.

Process failure: none. The pre-change baseline was recorded, the gate ran on
the final tree, and no write landed outside the plan's file list.

### Invocation audit

| Expected | Loaded | Verdict |
|---|---|---|
| build-review | no | n/a — the AIP prompt declares the harness verifier the sanctioned substitute |
| plan-review | no | n/a — the card carried the approved plan; this session executed it |
| changelog-before-commit | no | miss — the CHANGELOG entry was authored inline under the AIP card protocol |
| after-action-report | yes | routed |

Invocation: 4 expected, 1 loaded, 1 miss. The miss is the already-recorded
SK-18/SK-24/SK-26 routing gap; no new SK record was appended because the AIP
card restricts writes to the plan's file list.

## 7. Terminal

All done-bar checks pass on one tree. The increment commits as one change.

LOOP PAUSED
