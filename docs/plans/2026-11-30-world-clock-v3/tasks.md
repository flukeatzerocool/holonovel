# Tasks — World clock (program increment C)

- [x] 1. Baseline: `npm run check:fast` → `53 passed, 0 failed`, `check:fast: PASS`.
- [x] 2. Add the red tests T810/T811 to
      `holonovel/scripts/test-persistence-guardrails.ts` and T810/T812 to
      `holonovel/scripts/test-output-contracts.ts` (T811 builds a version-2
      payload from a current export by deleting `clock`, setting
      `novel_format_version: 2`, and keeping two audit entries); run
      `npm --prefix holonovel run test:persistence-guardrails` → FAIL naming
      the unknown `manage_world` action `time`; record the failure in the AAR.
- [x] 3. Append the clock model and pure derivation helpers to
      `holonovel/src/world/model.ts`; verify the default stamp with
      `npx tsx -e` → exit 0.
- [x] 4. Add the clock field, defaults, load, serialization, countdown fields,
      import names, and the `stored >= 2` migration branch to
      `holonovel/src/core/state.ts` with line-neutral edits; set
      `NOVEL_FORMAT_VERSION = 3`; `npm run typecheck` → exit 0.
- [x] 5. Add `time`/`advance_time` to `holonovel/src/tools/world-crud.ts`, the
      registry, claim classes, and context audit; keep the description at or
      under 1,000 bytes; `npm run typecheck` → exit 0.
- [x] 6. Make `time_of_day` derived and add countdown dating, the briefing
      line, and the scene-resource fields in `holonovel/src/index.ts` with
      in-place edits; `npm run typecheck` → exit 0.
- [x] 7. `npm run check-anchors` → `predicates current` (rewrite, do not
      declare an offset, if it drifts).
- [x] 8. `npm --prefix holonovel run test:persistence-guardrails` → exit 0,
      T810 and T811 pass.
- [x] 9. `npm --prefix holonovel run test:output-contracts` → exit 0, T810 and
      T812 pass.
- [x] 10. Update W6.1–W6.3 expectations to the derived `morning`;
      `npm --prefix holonovel run test:appendix-w` → exit 0.
- [x] 11. Write §5.36, the amendments, the property row and counts, the
      glossary, Appendix E/F, and the phase-map count; `npm run assemble` →
      exit 0.
- [x] 12. `npm run validate` → `0 error(s)`.
- [x] 13. `npm run validate -- --write-register`; `npm run validate` →
      `0 error(s)` (baseline any unbaselined linkage row with its test id).
- [x] 14. `npm run check-req-index -- --write`; `npm run check-req-index` →
      `req-index: 1344 rows current`.
- [x] 15. Regenerate tool definitions; `npm run check-tool-definitions-sync` →
      PASS; `npm run tool-definitions-lint` → PASS.
- [x] 16. `npm run surface-budget -- --write`; copy the printed tokens into
      `holonovel/DECISIONS.md:5`; `npm run surface-budget` → PASS.
- [x] 17. `npm run surface-replay -- --write`; `npm run surface-replay` →
      exit 0.
- [x] 18. `npx tsx holonovel/scripts/check-context-audit.ts --write`;
      `npm run check-context-audit` → PASS.
- [x] 19. Update the disambiguation axes and `holonovel/AGENTS.md:152`;
      `npm run check-tool-surface` → PASS.
- [x] 20. `npx tsx holonovel/scripts/generate-g7-attestation.ts`;
      `npm run check-g7-attestation` → PASS.
- [x] 21. Stamp the starter source at v3 with the night clock;
      `npm --prefix holonovel run build:starter-novel`;
      `npm run check-starter-freshness` → PASS.
- [x] 22. `npm run spec-propagate`; `npm run check-spec-copy` → PASS.
- [x] 23. Retire the World clock ROADMAP section, add the CHANGELOG heading;
      `npm run check-roadmap` → PASS.
- [x] 24. `npm run build-order` → exit 0,
      `Build order complete. Ready to commit.`
- [x] 25. `npm run check:fast` → `53 passed, 0 failed`, `check:fast: PASS`.
- [x] 26. `npm --prefix holonovel run test:all` → exit 0.
- [x] 27. `npm run check-plan-blast-radius -- --plan
      docs/plans/2026-11-30-world-clock-v3/plan.md` → PASS.
- [x] 28. Write `aar.md` (Session performance, planning intervention,
      CHANGELOG entry, `LOOP PAUSED`); `npm run check-loop-artifacts` → PASS;
      `npm run session:close` → one commit, clean tree.


## Plan delta (amendment)

- Step 5: the advance parameter ships as `minutes` (REQ-664), not
  `clock_minutes`; `worldSnapshot()` substitutes for the `novelSnapshot()`
  the tool context does not expose.
- Step 6: the scene-set handler refreshes `scene_time_of_day` on the same line
  as `applySceneTransition`, so the stored period satisfies REQ-665 without an
  anchor shift.
- Steps 8-9: archive actions are called on `manage_archive`; the
  `manage_novel` export/checkpoint aliases are retired at runtime.
- Step 24: `aar.md` was written before `build-order` because strict
  `check-loop-artifacts` requires it. `build-order` regenerated the
  fingerprints and ran the full check; every gate passed except
  `check-loop-artifacts`, which named the concurrent untracked
  `2026-11-30-lore-activation-predicates` increment (no `aar.md`, not this
  plan's file).
- Step 28: `session:close` is replaced by a scoped commit over this plan's
  `## Files expected`, because its `git add -A` would stage that concurrent
  increment; the commit message follows the CHANGELOG heading.
