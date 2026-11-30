# Tasks — Artifact refusal corpus (increment A)

Ordered checklist mirroring `plan.md` steps. Every step has one verification
command; do not start the next step until it prints the expected result.

- [ ] 1. Specification: add REQ-662, the §5.7 map entry, the §5.8 insertion
      point, the `03-build` S30 row, the Appendix E row, the Appendix F T808
      row, and the Appendix W.9 corpus block.
  - Verify: `npm run assemble && npm run lint` → exit 0. (The coverage
    register is stale until step 6; `validate:fast` is not meaningful yet.)
- [ ] 2. Extend `holonovel/scripts/test-artifact-registry.ts` with the W.9
      reader, the `T808` cases, `ROOT_C`, and the compile-time kind check; add
      the REQ-662 citation comment in `holonovel/src/core/artifact-registry.ts`;
      add the `test:artifact-registry` gate to `scripts/lib/gate-manifest.ts`;
      regen the AGENTS.md gate table.
  - Verify: `npm run check-gate-table` → `PASS: AGENTS.md gate table matches the gate manifest`.
- [ ] 3. Write the eighteen corpus fixtures from the plan's "Fixture payloads
      (exact)".
  - Verify: `npm --prefix holonovel run test:artifact-registry` → `40 passed, 0 failed`.
- [ ] 4. Mutation red test: copy the conformant Novel over the malformed Novel,
      run the harness (must fail), restore, run again (must pass).
  - Verify: `npm --prefix holonovel run test:artifact-registry` → non-zero with
    `FAIL T808/REQ-662: a malformed Novel pack is refused` before restore;
    `40 passed, 0 failed` after.
- [ ] 5. Extend `SANCTIONED_PACKAGE_PREFIXES` in
      `scripts/check-reference-server-cleanliness.ts` with
      `holonovel/testdata/refusals/ruleset-`; `git add holonovel/testdata/refusals`.
  - Verify: `npm run check-reference-server-cleanliness` → exit 0, no
    `tracked ruleset package` violation.
- [ ] 6. `npm run validate -- --write-register`; confirm REQ-662 is bucket C
      with T808.
  - Verify: `npm run validate:fast` → `0 error(s)`,
    `PASS: Coverage register is current`.
- [ ] 7. `npm run check-req-index -- --write`; confirm REQ-662 appears once.
  - Verify: `npm run check-req-index` → `PASS`.
- [ ] 8. `npx tsx holonovel/scripts/generate-g7-attestation.ts`.
  - Verify: `npm run check-g7-attestation` → `PASS`.
- [ ] 9. `npm run spec-propagate` (refresh the ignored package spec copy).
  - Verify: `npm run check-spec-copy` → `PASS`.
- [ ] 10. Remove the `## Artifact refusal corpus (P2)` section from `ROADMAP.md`.
  - Verify: `npm run check-roadmap` → `PASS`.
- [ ] 11. Write `aar.md` with `## Session performance`, a
      `Planning-phase intervention` line, the `## Changelog entry` block, and
      `LOOP PAUSED`.
  - Verify: `npm run check-aar-performance` → `aar performance: PASS (since 2026-11-29)`.
- [ ] 12. `npm run build-order`; append the printed gate summary to the AAR.
  - Verify: run prints `Build order complete.` and the embedded check reports
    `0 error(s)`.
- [ ] 13. `npm run session:close -- --increment 2026-11-30-artifact-refusal-corpus`.
  - Verify: exit 0, one commit `2026-11-30 — <AAR title>`, `git status --short`
    empty.
