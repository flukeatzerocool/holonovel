# Tasks — Campaign-less audit record (2026-11-28, v7)

Ordered checklist. Each task names its verification command and expected
result; a failing verification stops the increment (do not proceed to the next
task on a red step). This version supersedes v6 and addresses the plan-review
findings F1 (the absolute sentence contradicted `roster_remove` with an active
Novel) and F2 (the `manage_codex` description overclaimed audited mutations).

- [ ] **0. Baseline.** `npm run check:fast` → `check:fast: PASS` (planner
      baseline: 49 passed, 0 failed). A red baseline is reported, not fixed
      here.
- [ ] **1. T800 in the harness.** Add `readdirSync` to the `node:fs` import and
      add an awaited T800 case to `holonovel/scripts/test-context.ts` after the
      `T794/REQ-661: a Novel-only action refuses…` case and before
      `await client.close()`: roster `created_at` + `created_by === "none"`,
      Codex `imported_at` + `codex_modified_at`, and no `novels/` directory.
      Verify: `npm --prefix holonovel run test:context` → 26 passed, 0 failed.
      If the provenance fields are absent or `created_by` is not `"none"`,
      stop; do not weaken the assertion.
- [ ] **2. REQ-040a sentence, T800 row, assemble.** Append to the REQ-040a body
      line in `spec/02-requirements.md` (before the blank line preceding
      REQ-040b):
      ` A roster or codex mutation with no active Novel is not recorded in `audit://novel`; a roster entry created without a Novel carries `created_at` and `created_by`, and a Codex entry carries `imported_at` and `codex_modified_at`. _Check:_ T8, T800.`
      (parsed body 792 characters); add the T800 row after T799 in
      `spec/appendices-reference.md`; then assemble.
      Verify: `npm run assemble` → exit 0, assembles `holonovel.md` and reports
      the build-phase-map content hash.
- [ ] **3. Coverage register after assembly.**
      `npm run validate -- --write-register` → `Register written` and
      `0 error(s)`. This must precede any plain validate call: the freshness
      check compares the committed register to a fresh render. If an
      evidence-linkage row is unbaselined, run
      `npm run validate -- --write-linkage-baseline`, assign the disposition,
      and repeat.
- [ ] **4. Validate the assembled spec.** `npm run validate:sdd` → 0 errors, no
      800-char finding, no missing `_Check:` finding.
- [ ] **5. `manage_codex` description.** Replace the exact substring
      `survive restarts, and mutations are audited.` with
      `survive restarts; imports into an active Novel are audited.` in
      `holonovel/src/index.ts` (description 986 bytes); run
      `npx tsx holonovel/scripts/generate-tool-definitions.ts`.
      Verify: `npm run check-tool-definitions-sync` → pass.
- [ ] **6. Surface budgets.** Read
      `surface_footprint.profiles.{full,standard,small}.tokens` from
      `holonovel/tool-definitions.json` (never the `budgets.*` ceilings);
      update the DECISIONS recorded line; run `npm run surface-budget -- --write`.
      Verify: `npm run surface-budget` → PASS, with the DECISIONS values equal
      to the measurements and `standard` at or under `ceil(full × 0.9)`.
- [ ] **7. Surface replay.** `npm run surface-replay` → pass. If it reports a
      moved expectation that stays above the precision floor and does not lower
      recorded recall, `npm run surface-replay -- --write` and re-run. If recall
      falls below the recorded baseline, do not write; adjust the description.
- [ ] **8. ROADMAP + DECISIONS non-goal.** Remove the
      `## Campaign-less audit record (P1)` section; add the non-Novel store
      audit-chain bullet to `holonovel/DECISIONS.md` `## Non-goals`.
      Verify: `npm run check-roadmap` → pass.
- [ ] **9. Review register.** Remove the F-CTX-1 bullet and its heading from
      `## Scheduled-roadmap`; append the dated `## Resolved — 2026-11-28`
      entry. Verify: `npm run check-registers -- --strict` → PASS.
- [ ] **10. Requirement index after assembly.**
      `npm run check-req-index -- --write`.
      Verify: `npm run check-req-index` → rows current, exit 0.
- [ ] **11. G7 attestation.** `npx tsx holonovel/scripts/generate-g7-attestation.ts`
      (SPEC_HASH covers the assembled spec).
      Verify: `npm run check-g7-attestation` → pass.
- [ ] **12. Contract fingerprints.**
      `npx tsx -e "import { regenerateContractFingerprints } from './scripts/lib/contract-fingerprint.ts'; regenerateContractFingerprints()"`
      (DATA_FORMAT hashes §5.6).
      Verify: `npm run check-fingerprint-sync` → `Fingerprints in sync.`
- [ ] **13. Starter Novel.** `npm --prefix holonovel run build:starter-novel`.
      Verify: `npm run check-starter-freshness` → pass.
- [ ] **14. Re-assemble guard.** `npm run assemble` → exit 0, assembled tree and
      regenerated artifacts agree.
- [ ] **15. Close.** Add the CHANGELOG block; write `aar.md` ending
      `LOOP PAUSED`. Verify:
      `npm run check-loop-artifacts -- --lenient` → 0 errors (superseded
      untracked plan directories warn only).
- [ ] **16. Full card gate.** `npm run check:fast` → `check:fast: PASS`.
