# Tasks — COF rights, consent, and age import (increment B)

- [ ] 1. Baseline: `npm run check:fast` → `53 passed, 0 failed`, `check:fast: PASS`.
- [ ] 2. Write the four fixtures with the plan's generator; verify `unzip -t` on each.
- [ ] 3. Add `T809/REQ-075k` to `holonovel/scripts/test-memory-recall.ts`; run the harness
      and record the red failure naming `**Depicted age:** 29 years (apparent)`.
- [ ] 4. Implement the `cof.ts` contract and the line-neutral `index.ts` edits; the harness
      prints `PASS T782` and `PASS T809`.
- [ ] 5. Amend REQ-075j, add REQ-075k, the Appendix E/F rows, and Appendix O.14; run
      `npm run assemble && npm run validate -- --write-register` → `0 error(s)`.
- [ ] 6. Confirm the coverage family row: one `REQ-075` row, `(11 sub-parts)`, includes T809.
- [ ] 7. Headroom: `npx tsx scripts/req-headroom.ts --threshold 6` → REQ-075j 796/800, no
      REQ-075k row.
- [ ] 8. Regenerate the G7 attestation; `npm run check-g7-attestation` → PASS.
- [ ] 9. `check-req-index --write`; `npm run check-req-index` → `1340 rows current`.
- [ ] 10. Regenerate tool definitions; `npm run tool-definitions-lint` → PASS, 37 tools,
      1000B budget.
- [ ] 11. `surface-budget -- --write`, update the DECISIONS recorded line to the printed
      values (30,345 / 26,358 / 1,180); `npm run surface-budget` → PASS.
- [ ] 12. `surface-replay -- --write`; `npm run surface-replay` → exit 0.
- [ ] 13. Regenerate `contract-fingerprints.ts`; `npm run check-fingerprint-sync` → PASS.
- [ ] 14. `build:starter-novel`; `check-starter-freshness` → PASS.
- [ ] 15. `npm run fix-anchors`; `npm run check-anchors` → `predicates current`.
- [ ] 16. `npm run spec-propagate`; `npm run check-spec-copy` → PASS.
- [ ] 17. Retire the ROADMAP section, add the CHANGELOG heading; `npm run check-roadmap` →
      PASS.
- [ ] 18. `npm run build-order` → exit 0, `Build order complete. Ready to commit.`
- [ ] 19. `npm run check:fast` → `53 passed, 0 failed`, `check:fast: PASS`.
- [ ] 20. `npm run test:all` → exit 0.
- [ ] 21. `npm run check-plan-blast-radius -- --plan
      docs/plans/2026-11-30-cof-rights-consent-age-import-v2/plan.md` → PASS.
- [ ] 22. Write `aar.md` (Session performance, planning-phase intervention, Changelog entry,
      `LOOP PAUSED`); `npm run check-loop-artifacts` → PASS; `npm run session:close` → one
      commit, clean tree.
