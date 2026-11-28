# Tasks — ruleset fixture emitter v3

Ordered checklist for `plan.md`. Each item names its verification command; run them in order.

- [ ] **1. Baseline.** `npm run check:fast 2>&1 | tail -3` → `50 passed, 0 failed` /
      `check:fast: PASS`; `npm --prefix holonovel run test:golden-replay` → B 17/8/1,
      N 21/6/1, PASS.
- [ ] **2. Shared emitter CLI.** Add `runEmitterCli` to `scripts/lib/ruleset-build-kit.mjs`;
      rewrite `scripts/ruleset-builds/fixture/build-package.mjs` to call it.
      Verify: `node scripts/ruleset-builds/fixture/build-package.mjs --check && git diff --exit-code -- holonovel/testdata/rulesets/fixture`.
- [ ] **3. Tin Lanterns parts and emitter.** Create `holonovel/testdata/rulesets/tin-lanterns/`
      `{index,model,tools,resources,prompts}.json` from B.1 (recording B.2's defect notes) and
      `scripts/ruleset-builds/tin-lanterns/build-package.mjs`.
      Verify: `node scripts/ruleset-builds/tin-lanterns/build-package.mjs --out holonovel/testdata/rulesets/tin-lanterns --no-backup`
      → `Wrote 6 files`, no gate refusal.
- [ ] **4. Determinism.** Emit to `/tmp/tin-a` and `/tmp/tin-b`; `diff -r` → no output.
- [ ] **5. Red test (freshness).** Tamper the emitted `manifest.json` content hash; `--check`
      → `stale: manifest.json`, exit 1; restore → `PASS: tin-lanterns package is current`.
- [ ] **6. Generalize the gate.** Rewrite `scripts/check-fixture-emitter.ts` for every emitter
      plus the package/emitter bijection.
      Verify: `npm run check-fixture-emitter` → 2 packages current.
- [ ] **7. Sanction the asset.** Update `scripts/check-reference-server-cleanliness.ts`,
      `.gitignore`, and `scripts/version-bump.ts`.
      Verify: `npm run check-reference-server-cleanliness && git check-ignore -q scripts/ruleset-builds/tin-lanterns/build-package.mjs; echo "ignore=$?"`
      → PASS / `ignore=1`.
- [ ] **8. Replay harness.** Add the fixture package to
      `holonovel/scripts/test-golden-replay.ts` (per-fixture data dir/client, `classify`
      override only for `ruleset`, `mapCall` roll/search, null-expected `isError` assertion).
      Verify: `npm --prefix holonovel run test:golden-replay -- --fixture n` → N 21/6/1 PASS.
- [ ] **9. Capture and correct B.3.** Run
      `npm --prefix holonovel run test:golden-replay -- --fixture b --capture`; paste the
      three captured `ruleset` responses, remove their marker comments, update the preamble,
      bump B to v3.
      Verify: `--fixture n` → 21/6/1 PASS; `--fixture b` → B 20/5/1 PASS (two-object red
      test).
- [ ] **10. Remove `TTRPG_RULESET`.** Delete the §7.6 row; rewrite B.1 and N.1 to name
      `build-ruleset`. Verify: `npm run assemble && ! grep -n "TTRPG_RULESET\b" spec/04-runtime.md spec/appendices-fixtures.md holonovel.md`.
- [ ] **11. Tracking surfaces.** Amend `holonovel/DECISIONS.md`, replace the ROADMAP section,
      resolve F-BNX-3 and rewrite F-BNX-1/2 in `spec/audit/review-register.md`.
      Verify: `npm run check-roadmap && npm run check-registers && npx tsx scripts/check-traceability.ts && ! grep -rn "TTRPG_RULESET\b" spec holonovel.md`.
- [ ] **12. Refresh markers/register.** `npm run refresh-properties && npm run validate -- --write-register && npm run check-markers`.
- [ ] **13. Regenerate the g7 attestation.**
      `npx tsx holonovel/scripts/generate-g7-attestation.ts && npm run check-g7-attestation`
      → `g7 attestation current`.
- [ ] **14. Close-out.** Add the CHANGELOG entry; `npm run assemble && npm run spec-propagate && npm run check:fast && npm --prefix holonovel run test:golden-replay`
      → `check:fast: PASS` and `golden replay: PASS`.
- [ ] **15. Record the close.** Write the v3 `aar.md` with a terminal token and a short
      supersession `aar.md` in the v1 directory; close with
      `npm run session:close -- --increment 2026-11-28-ruleset-fixture-emitter-tin-lanterns-v3`.
