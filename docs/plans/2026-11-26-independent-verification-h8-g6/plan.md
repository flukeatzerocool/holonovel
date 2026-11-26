Depth: standard · Changes how the software behaves: yes · Read time: ~5 min

## 1. What you asked for
*Did I get this right?*
You pointed at the roadmap's "Independent verification follow-ups" item and asked for a
plan, reviewed until complete. The item carries four unrelated findings. After reading
the verifier's evidence I asked how to stage them; you chose to fix the two workflow-safety
defects now and schedule the rest. This plan is that first increment.

## 2. What changes for you
*Is this the change you expected?*
- A workflow can no longer be ended or advanced by a made-up decision name. The server
  checks the answer against the decision it actually asked and names the valid options
  when the answer is wrong.
- Reverting synthesis no longer erases the built-in ruleset advice. That tier survives
  the revert and survives a restart.
- The three remaining findings keep dated roadmap entries carrying the approach you
  chose for each, so the scope is not lost when this session closes.

## 3. Decisions I made for you
*Do any of these feel wrong?*
Standing rulings applied: one increment per session; fix a red baseline first (the
baseline is green); schedule the remainder on the roadmap in the same increment.

1. **Canonical decision naming.** *Rejected:* keeping a hidden alias list of accepted
   names. Why: an alias list is how the defect hid, and tests would keep exercising a
   name the server never emitted. **Recommend:** every pending decision emits a stable
   `Decision:` name; the server accepts that name or the exact emitted prompt text,
   whitespace-insensitive.
2. **Revert is a reset, not a deletion.** *Rejected:* leaving the advice tier empty and
   waiting for the next synthesis run. Why: the specification says that tier is always
   present and never removed by a revert. **Recommend:** the revert records that
   synthesis was reverted and rebuilds the built-in tier immediately and on restart.
3. **One increment, two defects.** *Rejected:* bundling the interface-conformance pass
   into this session. Why: it is a separate, much wider blast radius. **Recommend:**
   ship the two safety fixes; schedule the rest.
4. **The golden transcript is updated, not treated as a regression.** *Rejected:*
   changing the server to preserve a transcript that contradicts the current decision
   text. Why: the fixture contract says a transcript that fails replay is a fixture
   defect. **Recommend:** the transcript is reconciled in the scheduled replay increment.

## 4. What could go wrong
*[my homework]*
- **Strict matching breaks a caller that used a shortcut name.** You would notice a
  harness failing with the server naming the decision it expects. Guard: every call site
  is updated, and the full 57-command suite is the done-bar. Likelihood: medium.
- **The built-in advice tier returns with duplicate or stale keys.** You would notice
  duplicate advice after a revert. Guard: rebuild from the same keyed baseline and
  assert counts and uniqueness before and after a restart. Likelihood: low.
- **The revert marker changes exported or checkpointed state.** You would notice an
  archive, checkpoint, or import test differing. Guard: run those harnesses explicitly.
  Likelihood: low.
- **Case against doing this at all:** it closes two findings while the next independent
  verification still fails until the other three ship, so the roadmap item stays open.
  Likelihood: certain — and that is what staging means.

## 5. What it costs
*[my homework]*
- Two source clusters, roughly a dozen harness files, one appendix row, two registers;
  one session, estimated.
- Full server suite about three minutes plus the fast gate; no new dependency; no data
  migration — Novels without the new fields read exactly as before, estimated.
- Rollback: a single revert of the commit; no published artifact or schema migration.

## 6. What I need from you
*[my homework, yours to overrule]*
- **Scope and approach.** Already ruled: two fixes now, full resource conformance later,
  generated table with a gate later. Default: proceed on those rulings.
- **Canonical decision naming.** Default: emit the stable name and accept it or the
  emitted prompt. If you prefer a different naming shape, say so before execution.

<!-- end decision brief -->

# Independent verification follow-ups — H8 and G6

**Status:** plan, awaiting ruling
**Date:** 2026-11-26
**Roadmap:** `ROADMAP.md:15-30` — "Independent verification follow-ups — 2026-11-25 (P1)"
**Resolves (this increment):** F-IV-1 (H8), F-IV-3 (G6)
**Schedules (same increment):** F-IV-2 (G0b), F-IV-4 (G2), F-IV-5 (H2)

## 1. Questions

The user asked for a plan for the roadmap item at `ROADMAP.md:15-30`. The item names four
findings of very different size. The user ruled:

1. Fix H8 and G6 this session; schedule G0b, G2, and H2.
2. When G0b runs, apply full REQ-022b conformance (every resource read returns Markdown
   with a source header; every resource declares a media type).
3. When H2 runs, generate the §9(3) table and gate its freshness.

This plan therefore scopes to H8 and G6 and carries the ruled approaches into the
scheduled roadmap entries.

## 2. Evidence

Verifier record: `spec/audit/independent-verification-2026-11-25.md`; verifier report:
`spec/audit/independent-verification-2026-11-25-verifier.md`; register:
`spec/audit/review-register.md:3101-3117`; roadmap: `ROADMAP.md:15-30`.

| Finding | Predicate (evidence class: repo) | Verifier result |
|---|---|---|
| H8 | `holonovel/src/index.ts:4462-4464` — the `end_novel` branch keys on `kind.includes("end_novel")` and `kwMatch(dec, …)`, never comparing `dec` to the pending decision. A bogus id with `option: "yes"` executes the disposal. | `respond_decision({decision:"totally-bogus",option:"yes"})` ended the Novel; operator confirmed. |
| H8 options | Every workflow kind treats any non-`yes` option as cancel (`index.ts:4464`) or returns its own error; no kind enumerates valid options per REQ-042b. | "bogus option silently cancels" recorded in the verifier report. |
| G6 | `holonovel/src/index.ts:14518` sets `state.wisdomManifest = null`; hydration (`holonovel/src/core/state.ts:1236`, `holonovel/src/core/synthesis.ts:553-571`) rebuilds only from `novel.synthesis`, which the same handler sets to `null` (`index.ts:14519`). | Vendor counts 1,6,8,8,8,3 before revert → 0 after; operator confirmed. |

Supporting spec text:

- REQ-042a (`holonovel.md:1665`): a `decision` that differs in non-whitespace characters
  returns `[ERROR] [NOT_FOUND]` with the canonical text.
- REQ-042b (`holonovel.md:1668`): an unrecognized decision or option returns
  `[ERROR] [NOT_FOUND]` with valid values.
- REQ-103 / §11.3 (`spec/08-synthesis.md:263-267`): reversion removes external and
  internal synthesis items; "Ruleset Wisdom persists".
- REQ-227 (`holonovel/src/core/wisdom.ts:1-4`): Tier 1 (ruleset-native + vendor) is never
  removed by synthesis revert.
- T94 (`spec/appendices-reference.md:1577`) currently asserts all synthesis resource URIs
  are "empty or absent" after revert, which contradicts REQ-227 for the vendor tier.

### Baseline

`npm run status`: 3 unpushed commits, open roadmap 4 items. `npm run check:fast`:
**PASS**, 47 passed / 0 failed. No red baseline to fix first.

## 3. Scope

### In scope

1. **H8 — decision identity and option validation.**
   - Record the exact emitted prompt and the valid option set on every pending workflow.
   - Reject a decision that matches neither the stable name nor the emitted prompt text
     (whitespace-insensitive) with `[ERROR] [NOT_FOUND]` naming the canonical value,
     except when the caller cancels (`option: "cancel"`, or the enumerated empty string):
     that path restores the snapshot and never applies an answer.
   - Reject an option outside the pending workflow's set with `[ERROR] [NOT_FOUND]` naming
     the valid values. `cancel` stays available on every workflow; the listed empty string
     is free text on a freeform workflow and an explicit cancel on an enumerated one.
   - Make every workflow-raising `[NEED_INPUT]` emit a `Decision:` line carrying the
     stable name.
   - Update every harness call site that used a non-emitted shortcut.
2. **G6 — revert preserves the Tier-1 vendor manifest.**
   - Revert writes a cleared synthesis store (not `null`) so the reverted state persists.
   - Hydration rebuilds the build-time tier whenever a store exists; `enriched` is false
     for a cleared store.
   - `state.wisdomManifest` is rebuilt from the keyed vendor baseline at revert, so the
     tier is present immediately and after restart.
   - Update T94 and T324's harness assertions from "the resource is empty" to "no
     supplementary items remain; Tier-1 vendor items are unchanged".
3. **Scheduling.** Rewrite the roadmap section to the three remaining findings with the
   ruled approaches; resolve F-IV-1 and F-IV-3 in the review register.

### Out of scope (scheduled, not dropped)

- **G0b** — capabilities (`listChanged`, `ui://` negotiation), one `intent` argument for
  `run_workflow`, media types, and full Markdown + source-header conformance for every
  resource read. Ruled: full conformance.
- **G2** — hard-wrapped fixture conversion, obsidian-door binding, percent-encoded
  `room://` list URIs, the no-active-entity transcript setup, the stale end-Novel
  decision token in W.3, and an automated Appendix W replay harness.
- **H2** — a generated `<!-- @section traceability -->` block (1,329 rows) in
  `holonovel/DECISIONS.md` plus a freshness gate. Ruled: generate + gate.

## 4. Blast radius

| File | Change | Size |
|---|---|---|
| `holonovel/src/core/state.ts` | `pending_workflow` type gains `question?: string` and `options?: string[]`; export projection maps a cleared synthesis store to `null`. | S |
| `holonovel/src/index.ts` | Respond guard (decision + option) before cancel/dispatch; eight raise sites emit `Decision:` and store `question`/`options`; revert handler rebuilds the vendor tier. | M |
| `holonovel/src/core/character-creation.ts` | `creationStepPrompt` appends `Decision: character_creation`. | S |
| `holonovel/src/tools/world-crud.ts` | `world_generate` prompt appends `Decision: world_generate`; stores `question`/`options`. | S |
| `holonovel/src/core/synthesis.ts` | `hydrateSynthesisManifest` builds the vendor tier for any stored object and derives `enriched`; add a cleared-store helper. | S |
| `holonovel/scripts/test-workflow.ts` | New H8 regression block; `character creation`, `present choices`, and `-present_choices-` tokens updated. | M |
| `holonovel/scripts/test-backfill.ts` | T94/T324 rewired to the Tier-1 contract; vendor counts before/after revert and restart; legacy pending-workflow load check. | M |
| `holonovel/scripts/test-narrative.ts` | T82's post-revert assertion checks the synthesis-derived template is gone, not that the catalogue is empty. | S |
| `holonovel/scripts/test-output-contracts.ts` | T282 decision token. | S |
| `holonovel/scripts/test-engine-facade.ts` | `take_stair` → advertised `takestair` (2 sites). | S |
| `holonovel/scripts/lib/holosuite-novel.ts` | `take_stair` → advertised `takestair`; anchor repath. | S |
| `holonovel/scripts/lib/holosuite-conformance.ts` | Anchor repath after the `index.ts` line shift. | S |
| `holonovel/scripts/lib/holosuite-invariants.ts` | Anchor repath after the `index.ts` line shift. | S |
| `holonovel/scripts/lib/holosuite-adversarial.ts` | Anchor repath after the `index.ts` line shift. | S |
| `holonovel/scripts/test-security.ts` | `compact audit log` → emitted `compress_audit:<n>`. | S |
| `holonovel/scripts/test-persistence.ts` | `end novel` → `end_novel` (7 sites). | S |
| `holonovel/scripts/test-artifact-registry.ts` | `end novel` → `end_novel`; `take_stair` → `takestair`. | S |
| `holonovel/scripts/run_pattern_buffer.ts` | `end novel confirm` → `end_novel`. | S |
| `holonovel/scripts/run_ruleset_pattern_buffer.ts` | `end novel` → `end_novel` (6 sites). | S |
| `holonovel/scripts/test-character-creation.ts` | Verify tokens already emitted; update only if the guard rejects. | S |
| `holonovel/scripts/test-limits.ts`, `test-memory-recall.ts`, `test-belief.ts`, `test-competitive-gaps.ts` | Verify `compress_audit:<n>` / `restore_checkpoint:<label>` become emitted values; update only if needed. | S |
| `spec/appendices-reference.md` | T94 row: assert supplementary removal and Tier-1 preservation. | S |
| `ROADMAP.md` | Replace the section with G0b/G2/H2, each carrying the ruled approach. | S |
| `spec/audit/review-register.md` | Move F-IV-1/F-IV-3 to Resolved with predicate + plan link; keep F-IV-2/4/5. | S |
| `holonovel/AGENTS.md` | One line: revert rebuilds the Tier-1 tier (documentation only). | S |
| `holonovel.md` | Regenerated by `npm run assemble` after the T94 edit. | S |
| `spec/build-phase-map.md` | Content hash refreshed by `assemble`. | S |
| `holonovel/src/generated/g7-attestation.ts` | Regenerated after the `index.ts` predicate shift. | S |
| `docs/plans/2026-11-26-independent-verification-h8-g6/plan.md`, `tasks.md` | This plan and its task list. | S |
| `CHANGELOG.md` | Rendered from the AAR by `session:close`. | S |

Rollback cost: **1** (reversible edit, one commit).

Verification-only (run, no edit expected): `holonovel/scripts/test-supplementary.ts`
(the ruling ledger survives a whole-synthesis revert) and the Pattern Buffer harnesses.

## 5. Design

### 5.1 Pending workflow shape

```ts
pending_workflow:
  | {
      decision: string;            // stable dispatch key, e.g. "end_novel"
      question?: string;           // exact emitted [NEED_INPUT] body
      options?: string[];          // valid option values; omitted = freeform
      snapshot: WorkflowSnapshot | null;
      payload?: any;
    }
  | { … creation?: CreationWorkflowState; … }
  | null;
```

`question` and `options` are optional so existing persisted Novels load unchanged. A
Novel saved before this change has neither; the guard falls back to `decision` only,
which still rejects a bogus id but cannot accept the emitted prompt for that legacy
workflow. That is acceptable: the pending workflow is transient and a restart re-emits
the prompt on the next query only for workflows that support it; the guard never widens.
A legacy workflow with no `options` is also treated as freeform for the empty-string
rule, so `option: ""` on a pre-upgrade enumerated workflow can still reach its old
fallback until that workflow is drained or restarted. The window is upgrade-only and the
legacy-load task covers the drain-by-key path, not the empty-string edge.

### 5.2 Raise sites

A local helper builds the shared shape:

```ts
function raiseWorkflow(novel, spec: {
  decision: string; question: string; options?: string[];
  snapshot?: WorkflowSnapshot | null; payload?: any; creation?: CreationWorkflowState;
}) { /* assigns pending_workflow, saves, returns needInput(spec.question) */ }
```

| Site | Stable name | Options | Prompt change |
|---|---|---|---|
| `index.ts` world change modify | `world_change:<id>` | apply, cancel | append `Decision: world_change:<id>` |
| `index.ts` creation start + continuation | `character_creation` | freeform | `creationStepPrompt` appends `Decision: character_creation` |
| `index.ts` safety escalation | `safety_escalation:<tier>` | confirm, decline, cancel | append a `Decision:` line |
| `index.ts` present choices | `present_choices` | choice ids + cancel when `allow_freeform` is false; `options` omitted when true | change `-present_choices-` to `present_choices` |
| `index.ts` audit compaction | `compress_audit:<keep>` | yes, cancel | change `-compact audit log-` to `compress_audit:<keep>` |
| `index.ts` end Novel | `end_novel` | yes, cancel | change `-end_novel-confirm` to `end_novel` |
| `index.ts` checkpoint restore | `restore_checkpoint:<label>` | yes, cancel | change `-restore_checkpoint-` to `restore_checkpoint:<label>` |
| `tools/world-crud.ts` world generation | `world_generate` | apply, discard | append `Decision: world_generate` |

The creation continuation reuses the existing snapshot; the helper accepts it. The string
stored as `question` is the exact string passed to `needInput`, including any suffix
(`seedWarningSuffix`, the end-Novel drift warning, the world-change summary) — build the
text once and pass the same value to both, so the accepted text and the emitted text
cannot diverge.

### 5.3 Respond guard

The generic `option: "cancel"` branch stays **ahead** of the guard. Cancellation
restores the pre-workflow snapshot and never applies an answer, so a bogus decision
cannot execute anything through it; REQ-042b's "cancel is always available" governs, and
the existing `{decision: "cancel", option: "cancel"}` call site keeps working. The
guard goes immediately after that branch and before any dispatcher.

```ts
// `opt` is the existing declaration at index.ts:4293; change `const` to `let`
// in place. This block does not redeclare it.

const canonicalQuestion = canon(pw.question ?? pw.decision);
const canonicalKey = canon(pw.decision);
const decisionValue = pw.question
  ? `'${pw.decision}' or the emitted prompt`
  : `'${pw.decision}'`;
if (dec !== canonicalKey && !(pw.question && dec === canonicalQuestion)) {
  return err("NOT_FOUND",
    `Decision '${decision}' does not match the pending workflow. Valid values: ${pw.decision}`,
    `Respond with ${decisionValue}.`);
}
if (pw.options) {
  // Advertised values are kebab-cased (parseDecisionOptions, REQ-191); stored
  // ids may carry underscores. Accept either, then dispatch on the stored form.
  const matched = pw.options.find((v) => kebabOptionValue(v) === kebabOptionValue(opt));
  if (!matched) {
    return err("NOT_FOUND",
      `Option '${option}' is not valid for this decision. Valid values: ${pw.options.join(", ")}`);
  }
  opt = matched;
}
```

Decision strings are canonicalized for whitespace only: case and non-whitespace
differences in a `decision` fail. Option values are normalized with `kebabOptionValue`,
so `take_stair` (stored / existing harnesses) and `takestair` (advertised — the helper
strips underscores rather than converting them) both match, and the dispatcher receives
the stored id.

The empty string is handled explicitly, not by fall-through. `parseDecisionOptions`
always appends a free-text entry (`index.ts:3407`), so `""` is a listed value for every
workflow. For an enumerated workflow (`options` present) it is the "no free text" answer
and means **cancel**: add it to the cancel condition (`opt === "cancel" || (opt === "" &&
pw.options)`) so `{decision:"end_novel", option:""}` takes the generic cancel path — `[OK]`
with "Workflow 'end_novel' cancelled — pre-workflow state restored.", the snapshot
restored, and the `workflow_cancelled` audit entry — rather than reaching the branch's
"any non-`yes`" fallback (`index.ts:4464-4467`, the silent-cancel class this increment
closes). The plan does not pin the message beyond `[OK]`; the generic branch owns it. For
a freeform workflow (`options` omitted) `""` stays the step's answer — the creation
equipment step uses it for class defaults. The done bar and the regression test pin both
halves.

`options` is present iff the workflow is not freeform, and it always contains `cancel`,
so it is never an empty array. `present_choices` with `allow_freeform: true` omits
`options` entirely; with `allow_freeform` false it stores the choice ids plus `cancel`
(an empty choice list therefore stores `["cancel"]`, and every other answer is refused).
The guard and the empty-string condition can rely on `pw.options` being either absent
(freeform) or non-empty (enumerated).

The paths that resolve world-in-motion changes, goal suggestions, and vow countdown
suggestions run before this guard and do not consume `pending_workflow`. They are
outside H8's predicate (which is the pending `end_novel` workflow) and are left
unchanged; the plan records that boundary so it is not mistaken for full coverage.

### 5.4 Revert and hydration

- Add `revertedSynthesisStore()` in `core/synthesis.ts`:
  `{ fingerprint: null, module_hashes: {}, empty: {}, collected_at: null, modules: {} }`.
- Add `isEmptySynthesisStore(store)` in `core/synthesis.ts`: true when the store has no
  fingerprint, no `collected_at`, and no module items.
- **Correction from build (C-3):** `novelToJSON` (the on-disk serializer,
  `core/state.ts:3320`) must keep the cleared store so the marker survives a restart.
  The null mapping belongs in `exportNovelJSON` (`core/state.ts:3636`), which wraps
  `novelToJSON` for the interchange path: `if (isEmptySynthesisStore(out.synthesis))
  out.synthesis = null`. The originally named `state.ts:3377` is the persistence field
  list, not the export projection; applying the mapping there erased the marker on save.
  Appendix Q is untouched.
- `revert`: `state.enriched = false; state.wisdomManifest = withWisdomKeys(DEFAULT_WISDOM);
  novel.synthesis = revertedSynthesisStore(); state.saveNovel(novel)`.
- `hydrateSynthesisManifest`: when `stored` is falsy, keep returning `null` (pre-synthesis
  state unchanged). When `stored` is truthy, build `withWisdomKeys(DEFAULT_WISDOM)`,
  merge persisted internal items, and set
  `enriched = !!stored.collected_at || any persisted module item`. A cleared store
  therefore yields the vendor tier with `enriched: false`.
- The `activeNovel` hydration signature already keys on
  `synthesis?.fingerprint`; a cleared store is `"none"`, so the manifest rebuilds on the
  first access after revert and after restart.

Alternative rejected: a new top-level `synthesis_reverted` field. It would be new
Novel-tier persisted state, requiring §7.7, clone/checkpoint/archive enumeration, and
fingerprint work. The cleared-store marker reuses the existing store; the export
projection normalizes it back to `null`, so no interchange schema changes.

## 6. Phases and tasks

### Phase 0 — Preconditions

- [ ] Confirm `npm run check:fast` is green (done: 47 passed / 0 failed).
- [ ] Create `docs/plans/2026-11-26-independent-verification-h8-g6/tasks.md`.

### Phase 1 — H8 shape and guard

- [ ] Extend the `pending_workflow` type (`state.ts`).
- [ ] Add `raiseWorkflow` and the decision/option guard (`index.ts`). Change the existing
  `opt` declaration at `index.ts:4293` from `const` to `let`; the guard block does not
  redeclare it. The decision guard runs after the cancel branch (see §5.3).
- [ ] Convert the eight raise-site shapes (nine code sites; creation raises twice); append
  a `Decision:` line to each emitted prompt. `present_choices` omits `options` when
  `allow_freeform` is true and stores the choice ids plus `cancel` otherwise.
- [ ] Extend the generic cancel condition to
  `opt === "cancel" || (opt === "" && pw.options)` so the advertised empty string cancels
  explicitly on an enumerated workflow.
- [ ] Add `Decision: character_creation` in `character-creation.ts`.
- [ ] Add `Decision: world_generate` and the question field in `world-crud.ts`.

### Phase 2 — H8 harness reconciliation

- [ ] Add the H8 regression block to `test-workflow.ts`: bogus id → `NOT_FOUND` and the
  Novel survives with the workflow still pending; bogus non-empty option → `NOT_FOUND`
  with `yes, cancel`; empty string on an enumerated workflow → explicit cancel `[OK]`;
  freeform `""` remains an answer; whitespace-padded correct decision → `[OK]`; the
  advertised kebab option value → `[OK]`; a second workflow kind (checkpoint restore or
  present choices) proves the guard is generic.
- [ ] Add the legacy-load check: seed a Novel JSON whose `pending_workflow` lacks
  `question`/`options`, restart, and assert the stable key still drains it while a bogus
  id is refused. This confirms the "existing Novels read unchanged" assumption.
- [ ] Update every shortcut token found by
  `grep -rn "respond_decision" holonovel/scripts` — `end novel`, `end novel confirm`,
  `character creation`, `present choices`, `-present_choices-`, `compact audit log`,
  `choices`, `compact` — and the four raw `take_stair` call sites across three files to
  the advertised `takestair`.
- [ ] Preserve the `{decision: "cancel", option: "cancel"}` affordance: assert it still
  restores the snapshot, and state in the test comment that a cancel never applies an
  answer.
- [ ] Sibling-contract check before editing: grep REQ-190, REQ-191, REQ-192, REQ-193a,
  and REQ-548d for any binding on how `decision` or `option` is matched. None overrides
  REQ-042a/b; REQ-190 governs the drain result, REQ-191 makes the option value
  kebab-cased, REQ-192 the drained second call, and REQ-548d the structured option set.
- [ ] Run the touched harnesses individually; fix only sites the guard rejects.

### Phase 3 — G6

- [ ] Add `revertedSynthesisStore` and `isEmptySynthesisStore`; keep the cleared store in
  `novelToJSON`, map it to `null` only in `exportNovelJSON`; change revert; change
  hydration.
- [ ] Update T94/T324 in `test-backfill.ts`: after revert, no `[supplementary]` item
  remains and the Tier-1 vendor counts equal the pre-revert counts; export the Novel and
  assert `synthesis` is still `null`; restart and repeat.
- [ ] Update T82 in `test-narrative.ts`: the post-revert lore suggestion no longer proves
  emptiness; assert the synthesis-derived template is absent while Tier-1 templates
  remain.
- [ ] Update the T94 row in `spec/appendices-reference.md` to the Tier-1-preserving
  contract.

### Phase 4 — Scheduling and registers

- [ ] Rewrite `ROADMAP.md:15-30` to G0b, G2, H2 with the ruled approaches and one
  `**Trigger:**` line. Retain the REQ citations the Scheduled-roadmap findings rely on
  (`REQ-022b`, `REQ-426c`, `REQ-015`, `REQ-277`, `REQ-196`, `REQ-199`, `REQ-274`) — the
  register gate fails a Scheduled finding whose REQ is absent from the roadmap.
- [ ] Move F-IV-1/F-IV-3 to Resolved in `spec/audit/review-register.md` (predicate, fix,
  plan link); keep F-IV-2/4/5 Scheduled-roadmap.
- [ ] One line in `holonovel/AGENTS.md` recording that revert rebuilds the Tier-1 tier.

### Phase 5 — Verification and close

- [ ] `npm run assemble` (Appendix F edit).
- [ ] `npm run check-anchors` (run `npm run fix-anchors` first when the `index.ts` line
  shift invalidates a predicate; declare `--offset` only when the hint is unambiguous).
- [ ] `cd holonovel && npm run typecheck`.
- [ ] `npx tsx holonovel/scripts/test-workflow.ts`, `test-backfill.ts`,
  `test-narrative.ts`, `test-supplementary.ts`, `test-character-creation.ts`,
  `test-output-contracts.ts`, `test-persistence.ts`, `test-security.ts`,
  `test-limits.ts`, `test-memory-recall.ts`, `test-belief.ts`,
  `test-competitive-gaps.ts`, `test-artifact-registry.ts`, `test-engine-facade.ts`.
  `test:all` covers `lib/holosuite-novel.ts` through the holosuite novel tier.
- [ ] `npx tsx holonovel/scripts/run_pattern_buffer.ts` and
  `run_ruleset_pattern_buffer.ts` (ruleset-bound parts skip without a package).
- [ ] `npm run test:all` — 57/57.
- [ ] `npm run check:fast` — PASS; `npm run check-registers -- --strict` — clean.
- [ ] Write `aar.md`; run `after-action-report`; `npm run session:close`.

## 7. Verification and done bar

**Done bar:** buggy decision ids and options are refused, the vendor tier survives revert
and restart, the full 57-command server suite and the fast gate are green, and the three
remaining findings are scheduled with the ruled approaches — all in one commit.

The increment is done when all of the following hold in one commit:

1. A bogus decision id with `option: "yes"` returns `[ERROR] [NOT_FOUND]`, the Novel
   remains active, and the pending workflow is still pending (asserted by the new test);
   a cancel (`option: "cancel"`) still restores the snapshot even with a bogus decision,
   by design.
2. A bogus non-empty option returns `[ERROR] [NOT_FOUND]` naming the valid values, with
   the workflow still pending; the listed empty-string value on an enumerated workflow
   cancels explicitly (`[OK]`, snapshot restored), and freeform `""` remains an answer.
3. A whitespace-padded correct decision drains the workflow with `[OK]`; the advertised
   kebab option value also drains it.
4. Every workflow-raising `[NEED_INPUT]` emits a `Decision:` line; every non-freeform
   pending workflow stores its option set, and freeform workflows store the question
   only.
5. Tier-1 vendor counts are identical before revert, after revert, and after a restart;
   no `[supplementary]` item remains after revert; re-running synthesis repopulates;
   an export after revert still carries `synthesis: null`; the advertised kebab option
   value drains a `present_choices` workflow; `{decision: "cancel", option: "cancel"}`
   still restores the snapshot; a legacy pending workflow without `question`/`options`
   still drains by its stable key and refuses a bogus id.
6. `npm run test:all` 57/57; `npm run check:fast` PASS; `typecheck` PASS.
7. `ROADMAP.md` carries exactly G0b, G2, H2 with the ruled approaches; the review
   register resolves F-IV-1/F-IV-3 and leaves F-IV-2/4/5 scheduled;
   `check-registers --strict` is clean.
8. The AAR ends `LOOP PAUSED` and `session:close` produces one commit.

## 8. Scheduled remainder (written into ROADMAP.md this increment)

- **G0b.** Full REQ-022b/Appendix D conformance: stop advertising `listChanged` for
  tools/resources/prompts; hide `ui://` from `resources/list` and
  `resources/templates/list` until the extension is negotiated; declare `mimeType` on
  every resource; serve every read as Markdown with a source header (structured payloads
  as fenced JSON); give `run_workflow` a required `intent` argument with a description
  and consume it; relabel the structured free-text option where the workflow has no
  free-text branch (REQ-548d). Trigger: the next conformance pass or the next independent
  verification.
- **G2.** A scripted Appendix W replay: join hard-wrapped quoted statements in
  `splitStatements`; declare the obsidian door's two-way connection in W.1; percent-encode
  `room://`/`thing://` list URIs; add a ruleset-free active entity and reconcile W.3 with
  the emitted decision tokens and door messages; add the replay harness to the server
  suite (and update the 57-command count). Trigger: the next golden-transcript replay.
- **H2.** Generate the §9(3) traceability block from Appendix E plus each REQ's
  `_Check:` citations into `holonovel/DECISIONS.md` under
  `<!-- @section traceability -->`; add a deterministic freshness gate to
  `check:fast`; dry-run the gate against the current tree before promising green.
  Trigger: the next handoff or independent verification.

## 9. Risks and rollback

| Risk | Likelihood | Guard | Rollback |
|---|---|---|---|
| A harness uses a shortcut decision name not found by grep | Medium | Full suite; `NOT_FOUND` names the expected token | Edit the call site |
| A workflow raise site is missed | Low | Table in §5.2 is exhaustive against `grep -rn "pending_workflow = {"` (9 sites) | Add the missing site |
| Vendor tier duplicates or goes stale | Low | Keyed baseline; count and uniqueness assertions before/after restart | Revert hydration change |
| Export/checkpoint tests see the cleared store | Low | Export projection normalizes to `null`; run archive, checkpoint, persistence harnesses | Drop the projection and revert to `novel.synthesis = null` |
| T94 wording edits trip a validator | Low | `npm run assemble && npm run check:fast`; T94 is Appendix F, outside the fingerprinted sections | Revert the row |

One commit, one revert. No published artifact, no schema migration, no external state.

## 10. Open questions

None blocking. The cold pass and two focused re-reviews resolved the option vocabulary,
the empty-string semantics, and the enumerated/freeform boundary. The canonical-name
shape remains the only judgement call; the brief records the recommendation and the
rejected alternative.

## 11. Evidence

(Preflight sidecar is generated beside this artifact by the plan gate.)

## 12. Build deltas

- **C-2 — advertised option form.** `kebabOptionValue` strips underscores, so the
  advertised value for `take_stair` is `takestair`, not `take-stair`. The design
  (normalize both sides, dispatch on the stored id) is unchanged; the example and the
  four harness call sites were corrected.
- **C-3 — export projection location.** The cleared store must stay in `novelToJSON`
  (the on-disk serializer) so the reverted marker survives a restart. The null mapping
  moved to `exportNovelJSON`; `state.ts:3377` was the persistence field list, not the
  export projection. Caught by the T94 restart assertion.
- **C-4 — generated artifacts.** Editing `index.ts` shifted evidence anchors; the four
  holosuite predicate files were repathed by `fix-anchors`, and `g7-attestation.ts` plus
  `build-phase-map.md` were regenerated. These are build consequences, not design
  changes.
