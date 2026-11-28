# Tasks — deterministic lens breadth

Increment: `docs/plans/2026-11-28-deterministic-lens-breadth`
Plan: `plan.md` (stamped; immutable after stamp)

- [ ] 1. Measure the baseline: `npm run test:holosuite-mutation` → `35/35`, lens `5/5`, `STATUS: CLEAN`.
- [ ] 2. Author the 22 red cases and the `tool_catalog` base fixture in `holosuite-mutation.ts`;
      run `npm --prefix holonovel run test:holosuite-mutation -- --json` → `STATUS: FAIL` naming the
      nine red ids, lens `13/22`.
- [ ] 3. Add `unrecoveredDefects`, `fingerprintBreaks`, `roomDrift`, `hallucinatedCalls`,
      `hasStateMovement`, and `WORLD_READ_ACTIONS` to `playtest-lib.ts`; rewrite the
      `hallucinated_tool`, `unrecovered_error`, `state_divergence`, and `loop` blocks of
      `computeLenses`; run `npm --prefix holonovel run test:playtest-lib` → all pass.
- [ ] 4. Green the audit: `npm run test:holosuite-mutation` → `52/52`, composition
      `lens:22 lane:2 invariant:3 contract:25`, lens `22/22 ci95=[0.8513, 1]`, `STATUS: CLEAN`.
- [ ] 5. Add `tool_catalog` to `missionTelemetry` and route its `unrecovered_detail`,
      `persist_violations`, and `unexplained_room_drift` through the shared helpers; run
      `npm --prefix holonovel run test:playtest-lib` and `npm run test:holosuite-mutation` → green.
- [ ] 6. Export `LENS_MIN_CASES`/`LENS_MAX_WIDTH`, make the lens label conditional, update
      `claim_note`, and update `test-holosuite-evidence.ts` (52 seeded, 2 uncounted, lens 22,
      `check(22, 22, 0.8513, 1, 0.1487)`, no uncounted lens case, unique lens branches, ≥2 per lens);
      run `npm --prefix holonovel run test:holosuite-evidence` → all pass.
- [ ] 7. Update `holonovel/scripts/playtest/README.md`, add the dated DECISIONS section, retire the
      ROADMAP section, amend register F9; run `npm run check-registers` → pass.
- [ ] 8. Run `npm --prefix holonovel run test:all` → 60/60.
- [ ] 9. Run `npm run check:fast` un-piped → trailing `check:fast: PASS`.
- [ ] 10. Write `aar.md` (ends `LOOP PAUSED`, zero new action items), add the CHANGELOG entry, run
      `npm run session:close` → one commit.
