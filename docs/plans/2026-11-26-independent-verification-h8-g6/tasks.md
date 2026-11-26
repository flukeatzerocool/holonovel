# Tasks — Independent verification follow-ups (H8 + G6)

Dependency-ordered. Each task names its verification. Do not start Phase 2 before
Phase 1's type and guard settle; Phases 2 and 3 are otherwise independent.

## Phase 0 — Preconditions

- [ ] `npm run status` — record unpushed count and roadmap count.
- [ ] `npm run check:fast` — must be PASS before any edit.
- [ ] `npm run test:all` — record the baseline count (plan assumes 57/57).

## Phase 1 — H8 shape and guard

- [ ] `holonovel/src/core/state.ts`: add `question?: string` and `options?: string[]`
  to both `pending_workflow` variants. Verify: `npm run typecheck`.
- [ ] `holonovel/src/index.ts`: add `raiseWorkflow`; add the decision + option guard
  immediately after the `!pw` conflict and before the generic `cancel` branch.
  Verify: typecheck; a manual bogus-id call returns `[NOT_FOUND]`.
- [ ] `holonovel/src/core/character-creation.ts`: append
  `Decision: character_creation` to `creationStepPrompt`.
- [ ] `holonovel/src/index.ts`: convert the world-change, creation-start,
  creation-continuation, safety-escalation, present-choices, audit-compaction,
  end-Novel, and checkpoint-restore raise sites to `raiseWorkflow` with the table in
  plan §5.2. `present_choices` omits `options` when `allow_freeform` is true and stores
  the choice ids plus `cancel` otherwise.
- [ ] `holonovel/src/index.ts`: extend the generic cancel condition to
  `opt === "cancel" || (opt === "" && pw.options)` so the advertised empty string cancels
  explicitly on an enumerated workflow.
- [ ] `holonovel/src/tools/world-crud.ts`: convert the world-generation raise site;
  append `Decision: world_generate`; options `apply`, `discard`.
- [ ] Verify exhaustiveness:
  `grep -rn "pending_workflow = {" holonovel/src` returns zero un-converted sites.

## Phase 2 — H8 harness reconciliation

- [ ] `test-workflow.ts`: add the H8 regression block (bogus id, bogus non-empty option,
  empty string on an enumerated workflow → explicit cancel, freeform empty string,
  whitespace tolerance, advertised kebab value, second workflow kind).
- [ ] `test-backfill.ts`: add the legacy-load check (pending workflow without
  `question`/`options`, restart, stable key drains, bogus id refused).
- [ ] Update shortcut tokens: `test-workflow.ts` (`character creation`,
  `present choices`, `-present_choices-`), `test-security.ts` (`compact audit log`),
  `test-persistence.ts` (7 `end novel`), `test-artifact-registry.ts` (1),
  `run_pattern_buffer.ts` (1), `run_ruleset_pattern_buffer.ts` (6),
  `test-output-contracts.ts` (`-end_novel-confirm`), and the four `take_stair` option
  sites (`test-artifact-registry.ts`, `test-engine-facade.ts` ×2,
  `lib/holosuite-novel.ts`) to the advertised `takestair`.
- [ ] Preserve and test `{decision: "cancel", option: "cancel"}` — the guard stays after
  the generic cancel branch because a cancel never applies an answer.
- [ ] Run each touched harness; every failure must name the expected token.

## Phase 3 — G6

- [ ] `holonovel/src/core/synthesis.ts`: add `revertedSynthesisStore()` and
  `isEmptySynthesisStore()`; `hydrateSynthesisManifest` builds the vendor tier for any
  stored object and derives `enriched` from `collected_at`/persisted items.
- [ ] `holonovel/src/core/state.ts`: the export projection maps a cleared store to
  `null`, preserving the pre-fix interchange shape.
- [ ] `holonovel/src/index.ts`: revert sets `enriched = false`,
  `wisdomManifest = withWisdomKeys(DEFAULT_WISDOM)`, and the cleared store.
- [ ] `test-backfill.ts`: T94/T324 assert supplementary removal and Tier-1 preservation;
  capture counts before revert, compare after revert and after restart; assert the export
  still carries `synthesis: null`; re-run synthesis and assert repopulation.
- [ ] `test-narrative.ts`: T82 post-revert assertion checks the synthesis-derived template
  is absent, not the whole catalogue.
- [ ] `test-supplementary.ts`: whole-synthesis revert still leaves the ruling ledger.
- [ ] `spec/appendices-reference.md`: T94 row updated to the Tier-1-preserving contract.

## Phase 4 — Scheduling and registers

- [ ] `ROADMAP.md`: rewrite the 2026-11-25 section to G0b, G2, H2 (3 bullets + one
  Trigger), carrying the ruled approaches from plan §8.
- [ ] `spec/audit/review-register.md`: move F-IV-1 and F-IV-3 to Resolved with the new
  predicate and a link to this plan; keep F-IV-2/4/5 under Scheduled-roadmap.
- [ ] `holonovel/AGENTS.md`: one line recording that revert rebuilds the Tier-1 tier.
- [ ] `npm run check-registers -- --strict` — clean.

## Phase 5 — Verification and close

- [ ] `npm run assemble`.
- [ ] `cd holonovel && npm run typecheck`.
- [ ] Touched harnesses (plan §6 Phase 5 list), then `npm run test:all` 57/57.
- [ ] `npm run check:fast` — PASS (capture the trailing line, not a piped tail).
- [ ] Write `aar.md` with a `## Changelog entry` block; run `after-action-report`;
  `npm run session:close`.

## Out of scope — do not start

- G0b resource/capability conformance.
- G2 fixture/transcript/URI replay.
- H2 traceability generation and gate.
