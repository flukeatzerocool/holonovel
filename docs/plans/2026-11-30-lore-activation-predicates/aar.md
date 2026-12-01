# After-action report — lore activation predicates

AAR: SUCCESS — a lore entry can carry one state comparison (`condition`) that activates it by
itself and an always-on `constant` flag, both optional and normalized on read at save format 3. The
briefing lore section and its `has_content` predicate now share one selector, so a section that
renders nothing reports no content and a zero budget. No new tool, no new configuration variable.

## 1. What was supposed to happen

Plan `docs/plans/2026-11-30-lore-activation-predicates/plan.md` (sha256 `fb7b0c9c…`, standard
depth, sections 1–3 accepted unchanged, risk accepted: no cold pass, authorized 2026-11-30). One
increment, one commit, no push: REQ-083g/083h, an amended REQ-186a, T813 plus T83/T225 extensions,
regenerated artifacts, and the ROADMAP item retired.

## 2. What happened

| Phase | Evidence |
|---|---|
| Baseline | `npm run status` → 2026.11.30, 59 unpushed, 2 roadmap items; `npm run check:fast` → 53 passed, 0 failed, `check:fast: PASS` (exit 0) at HEAD `9e0f729` |
| P1 Red | T813 added to `test-briefing.ts`; `test:briefing` → 27 passed, 6 failed, all six T813 cases |
| P2 Module | `src/core/lore-condition.ts` parser/evaluator/root catalog; table probe → `TABLE OK`; `tsc --noEmit` exit 0 |
| P3 State | `LoreEntry.condition`/`constant`, `migrateNovelData` normalization; legacy probe (scratch data dir, restart, resume, save) → keyword activation preserved, `condition` absent, `constant: false` |
| P4 Lifecycle | schema params and descriptions, `set`/`update` validation, export/import carry both, invalid import warns and drops |
| P5 Health | constant short-circuit and condition signal in `loreActiveForSection`; `lore_conditions_unresolved`, `lore_constants`, `lore_condition_paths`; `test:briefing` → 33 passed, 0 failed |
| P6 Parity | `selectLoreLines`, `composeLoreSection` records its counts, registry predicate uses `.lines.length > 0`, budget reset at the composition loop; T83 → 88/88, T225 → 598/598 |
| P7 Spec | REQ-083g/083h added, REQ-186a amended, T813 row plus T83/T225 extensions, Appendix L fields, Appendix E rows; `assemble` exit 0 |
| P8 Records | tool definitions regenerated (37 tools), surface baseline rewritten, replay exit 0 (no re-record), coverage register and requirement index rewritten, DECISIONS budgets/notes, ROADMAP removed, CHANGELOG added |
| P9 Verify | anchors repaired (state `+10`, index `+51`, six hand-repaths), `check-anchors` → `predicates current`; `test:adventure` 27/27; `test:security` 14/14; G7 attestation regenerated; `check:fast` re-run green |

Gate evidence at close: `check:fast` → 53/53 PASS · `validate` → 0 errors · `build-order` →
0 errors, complete · `check-anchors` → predicates current · `test:briefing` 33/33 ·
`test:narrative` 88/88 · `test:output-contracts` 598/598 · `test:adventure` 27/27 ·
`test:security` 14/14.

## 3. What went right

- The red-first order was honest: all six T813 cases failed before the module existed, and each
  failed for the expected reason (condition ignored, unknown root accepted, budget stale).
- One selector (`selectLoreLines`) now feeds both `hasContent` and the renderer, so the parity
  defect cannot reappear by editing one surface.
- The legacy probe exercised a real restart, a hand-edited save, resume, and a re-save; the
  checksum-mismatch fallback was observed and worked around by treating the edited payload as a
  legacy write, which is the supported absent-checksum path.
- The anchor repair used the tool's declared offsets for the bulk move and hand-repath only for
  the six ambiguous symbols, keeping every carrier verified.

## 4. What went wrong

- **Plan wording on the save format.** `plan.md:118` says "The save format stays `2`", while D6
  and the user's instruction say the format stays `3`. Implemented as 3; recorded as a delta.
- **Over-tight budget assertion.** With the section omitted, `composeLoreSection` never runs, so
  `omitted_entries` is not recorded. T813 asserts `lore_budget.used_tokens === 0` (the plan's
  "lore_budget zero") instead of an omitted count; the section-omitted and `has_content: false`
  assertions still hold.
- **Build-order ordering.** `build-order`'s full check requires `aar.md` under the strict loop
  gate, so the AAR was written before the final `build-order` pass. Recorded in `tasks.md`.
- **Anchor hints under-reported.** The tool hinted two offsets but six symbols needed hand
  repathing after the bulk shift; `check-anchors` was re-run to confirm each fix.
- **G7 attestation stale.** Regenerating the spec bodies marked `g7-attestation.ts` stale;
  `generate-g7-attestation.ts` rewrote it and `--check` confirmed current.

## 5. Session performance

- **Outcome vs done bar.** A condition entry is inactive when false and active when true in the
  briefing; a constant entry renders with no triggers; `manage_lore` returns `INVALID_INPUT` for
  an unknown root, malformed path, room ordering, and literal type mismatch; `spec_health`
  reports unresolved paths, the constant count/tokens, and the valid roots; `lore_budget` resets
  to zero when nothing renders; `section_tokens` lore `has_content` agrees with the rendered
  section under fitting and over-tight budgets; T813/T83/T225 cover it; the ROADMAP item is
  removed; CHANGELOG, DECISIONS, and regenerated artifacts are in one untracked pending commit.
- **Scope adherence.** Every edited path is in the plan's `## Files expected` except
  `holonovel/scripts/lib/holosuite-differential.ts`, which the anchor bulk offset repathed for
  its `state.ts` carrier; the plan's blast-radius row already names `holosuite-*.ts` generically.
  No new tool, no new harness script, no new configuration variable. `holonovel/AGENTS.md` and
  the action-conflict baseline were untouched as excluded.
- **Verification quality.** T813 discriminates each branch (condition false/true, unresolved
  countdown, constant visibility leak, over-tight budget); T225's parity check uses both a fitting
  and an over-tight process; the legacy probe is cross-process rather than an in-memory
  round-trip.
- **Rework.** Three harness iterations: the over-tight `omitted_entries` assertion, the T83
  zero-reset extension, and the legacy probe's checksum fallback.
- **Cost and effort.** Roughly 70 tool calls; `check:fast` twice, `build-order` once before the
  AAR and once after, targeted harnesses once each.
- **Planning-phase intervention.** None: the brief was accepted unchanged and the plan was
  stamped at standard depth with the user's written risk acceptance for the omitted cold pass.
- **User intervention.** One: the initial acceptance and instruction set; no mid-flight decision
  was required.

## 6. Findings

- **F-A (recorded, closed).** `plan.md` contains one stale "stays `2`" sentence that contradicts
  D6's "stays `3`". P3: prose defect in the plan artifact, resolved by implementing the stated
  contract (3); no product action.
- **F-B (recorded, closed).** The plan's over-tight-budget assertion named an omitted-entry count
  that is unobservable when the section is omitted. P3: test-shape adjustment, resolved by
  asserting `used_tokens === 0`; no product action.
- No open action items.

## 7. Invocation audit

Expected: `programming-orchestrator` → Planned Change, `plan-review` (stamped), `build-review`,
`after-action-report`. Loaded: `programming-orchestrator`, `build-review`, and the plan/tasks
artifacts; the plan was stamped with the accepted ruling before the first edit. Misses: none
material.

## Changelog entry

**Title:** Lore activation predicates

**Summary:** A lore entry can now carry a single state comparison that activates it by itself,
and an always-on flag, so a core fact no longer needs a fake keyword planted in the scene text.
The briefing lore section and its `has_content` predicate now share one selector, so a section
that renders nothing no longer reports content or a stale token figure.

- Adds `condition` as a fourth positive activation signal, validated at write and reported when
  unresolved (REQ-083g).
- Adds `constant` for always-on entries, bounded by visibility, presence, and the lore budget
  (REQ-083h).
- Unifies the lore registry predicate and renderer; `has_content` is true only when a line
  survives the budget, and the recorded budget resets each composition (REQ-186a).
- Adds T813, extends T83 and T225, adds Appendix L fields, and regenerates the derived artifacts.
- Retires the ROADMAP P2 entry; no save-format bump (the format stays 3).

LOOP PAUSED
