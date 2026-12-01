# Tasks — Lore activation predicates (`condition`, `constant`)

Session 2026-11-30. Plan: `plan.md`. Ordered by dependency; each item is
checked only when the named command or assertion proved it.

## Baseline (before the first edit)

- [x] `git status --short` → only untracked plan directories.
- [x] `npm run status` → version 2026.11.30; 59 unpushed; 2 open roadmap items;
      HEAD `9e0f729` (World clock landed).
- [x] `npm run check:fast` → 53 passed, 0 failed, `check:fast: PASS` (exit 0).
- [x] Test-ID probe → spec uses T810–T812 (World clock); T813 free.
- [x] Save-format probe → `NOVEL_FORMAT_VERSION = 3` (`state.ts:45`).

## P1 — Red test (plan §Phases 1, D2)

- [x] Add T813 to `holonovel/scripts/test-briefing.ts`:
      condition false/true; condition-only entry; unknown root refused;
      ordering on the room path refused; removed countdown inert and
      reported; constant entry with no triggers; constant hidden from Player;
      `lore_constants` count and tokens; a budget too tight for any entry
      (section omitted, `lore_budget` zero, `has_content` false).
- [x] `npm --prefix holonovel run test:briefing` → fails on the new assertions
      only.

## P2 — Condition module (D1, D3, D5)

- [x] `holonovel/src/core/lore-condition.ts`: `parseLoreCondition`,
      `evaluateLoreCondition`, `validConditionRoots`.
- [x] Table assertions: numeric ordering, string equality, case-insensitive
      compare, unknown root, type mismatch, unresolved path.
- [x] `npm run typecheck` → exit 0.

## P3 — State shape (D6)

- [x] `LoreEntry` gains `condition?: string` and `constant?: boolean`.
- [x] `migrateNovelData` normalizes both.
- [x] Legacy probe: a save without either field loads; keywords still activate.

## P4 — Lifecycle (D4)

- [x] `MANAGE_LORE_SCHEMA` gains `condition` and `constant`.
- [x] `set` defaults/preserves; `update` assigns.
- [x] `list`, `get`, `export`, `import` carry both; `import` validates each
      condition and warns while importing the entry without an invalid one.
- [x] Parameter descriptions state the grammar and the refusal.
- [x] `npx tsc --noEmit` → exit 0.

## P5 — Activation and health (D2, D7)

- [x] `loreActiveForSection`: constant short-circuit; condition signal.
- [x] `spec_health.lore_conditions_unresolved` computed from stored entries.
- [x] `spec_health.lore_constants` reports count and tokens.
- [x] `spec_health.lore_condition_paths` enumerates the valid roots.
- [x] `npm --prefix holonovel run test:briefing` → T813 passes.

## P6 — Section parity (D8)

- [x] `selectLoreLines(novel, badge)` applies activation and the token budget.
- [x] `composeLoreSection` formats its lines and records the budget counts.
- [x] Lore registry `hasContent` is `.lines.length > 0`.
- [x] `recordedLoreBudget = null` before the composition loop.
- [x] `npm --prefix holonovel run test:narrative` → T83 passes with the zero case.
- [x] `npm --prefix holonovel run test:output-contracts` → T225 passes.

## P7 — Spec

- [x] REQ-083g and REQ-083h added under §5.8, each ≤8 sentences and ≤800
      characters.
- [x] REQ-186a amended: "renderable content" plus the budget clause.
- [x] T813 row added to Appendix E; T83 and T225 rows extended.
- [x] Appendix L lists `condition` and `constant`.
- [x] `npm run assemble` → exit 0; build-phase-map hash refreshed.

## P8 — Regeneration and records

- [x] `npm --prefix holonovel run build` (or the documented regenerate step) →
      `holonovel/tool-definitions.json` current.
- [x] `npm run surface-budget -- --write` (only if the footprint moved).
- [x] `npm run surface-replay`; re-record
      `spec/audit/tool-surface-replay.json` only on a reported drift.
- [x] `npm run validate`; regenerate
      `spec/audit/evidence-linkage-baseline.json` only if it reports
      unclassified linkage rows.
- [x] DECISIONS action and token counts refreshed; `build-order` regenerates
      the contract fingerprints and G7 attestation.
- [x] `npm run validate -- --write-register` → REQ-083g/h rows bound to T813.
- [x] `npm run check-req-index` (regenerate form per the script's help) →
      DECISIONS index covers the two new parts.
- [x] DECISIONS: data-format note (optional fields, no bump), condition
      grammar, `has_content` interpretation.
- [x] ROADMAP section removed; CHANGELOG block authored.

## P9 — Verify and close

- [x] `npm run check-anchors`; on drift `npm run fix-anchors`, then
      `npm run fix-anchors -- --offset <delta> --path holonovel/src/<file>.ts`
      if it refuses; `npm run test:anchor-tooling`.
- [x] `npm run assemble && npm run check:fast` → `check:fast: PASS` (un-piped).
- [x] `npm run build-order` → exit 0, 0 errors.
- [x] `npm run check` (full) → `check: PASS`; proofreading warnings unchanged
      except new prose.
- [x] `aar.md` ends with a terminal LOOP token.
- [x] `npm run session:close` (one atomic increment; no push).

## Plan delta (amendment)

- [x] **Save format.** `plan.md:118` says "stays `2`"; D6 and the user's instruction say
      `3`. Implemented as 3 (`NOVEL_FORMAT_VERSION` unchanged).
- [x] **Over-tight budget.** With the section omitted, `omitted_entries` is unobservable;
      T813 asserts `lore_budget.used_tokens === 0` plus section omission and
      `has_content: false`.
- [x] **Build-order ordering.** The AAR is written before the final `build-order` pass
      because the strict loop gate requires it.
- [x] **Anchors.** Bulk offsets (state `+10`, index `+51`) plus six hand-repaths for
      symbols the offset could not disambiguate; `check-anchors` re-run to current.
- [x] **Anchor carrier.** `holonovel/scripts/lib/holosuite-differential.ts` also carried a
      `state.ts` anchor and was repathed by the bulk offset; the plan's Files expected named only
      the other four holosuite libraries.
