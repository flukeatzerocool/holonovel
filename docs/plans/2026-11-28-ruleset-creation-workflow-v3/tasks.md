# Tasks — ruleset-declared creation workflows, the remaining fixture packages, X.3/X.4

Plan: `docs/plans/2026-11-28-ruleset-creation-workflow-v3/plan.md` (revision 3).
Run the steps in order; each carries its own verification command.

- [ ] 1. Record the baseline: `npm run check:fast 2>&1 | tail -3` → `50 passed, 0 failed`
      and `check:fast: PASS` at base `7abc12ac`.
- [ ] 2. Red test T801 in `holonovel/scripts/test-workflow.ts`: two declaration shapes
      (`create_hero`: `stat-array`/`boon`; `create_courtier`: `stat-array`/`faction`),
      own temp data dir, post-drain `[STATE_CONFLICT]`, cancel leaves the roster
      byte-identical, no-Novel refusal. Verify: harness FAILs with
      `[ERROR] [UNIMPLEMENTED]` for the `create` kind.
- [ ] 3. Add `"create"` to `RulesetToolSchema["kind"]`, the creation interfaces,
      `rulesetAnnotations`, and rewrite both stale "none mutates Novel state" comments.
      Verify: `npm run typecheck` → exit 0.
- [ ] 4. `case "create"` in `gatedRulesetTool`: require an active Novel, refuse while
      pending, raise step 0. Verify: T801 reaches `[NEED_INPUT]` and fails at the drain.
- [ ] 5. Drain `ruleset_creation`: merge grants, overlay static stats, allocate the
      prefixed roster id via `createRosterEntity({ idPrefix })`, null
      `pending_workflow`, audit, save, render the published completion line. Verify:
      `T801/REQ-042g` PASS.
- [ ] 6. `check-ruleset-model.ts` clause (g) plus `T652/REQ-559` good/bad cases.
      Verify: `npx tsx holonovel/scripts/test-ruleset-gates.ts` → PASS.
- [ ] 7. `test-ruleset-nonovel.ts`: a `create` tool returns `[STATE_CONFLICT]` in both
      loops and counts as answered. Verify: gate PASS.
- [ ] 8. Declare `creation.create_delver` and the `create_delver` tool on tin-lanterns;
      map `kind: "create"` in `surfaceFor`; re-emit. Verify: `Wrote 6 files` then
      `PASS: tin-lanterns package is current (6 files)`.
- [ ] 9. Author `captain-proton` parts + `scripts/ruleset-builds/captain-proton/build-package.mjs`
      (`baselineDir` = committed package, fixed `builtAt`). Verify: `Wrote 6 files`, no
      `package gates failed` block.
- [ ] 10. Author `court-intrigue` parts + its emitter. Verify: `Wrote 6 files`, no
      `package gates failed` block.
- [ ] 11. Sanction both build prefixes in `check-reference-server-cleanliness.ts`,
      `.gitignore`, and `version-bump.ts`. Verify: cleanliness PASS and `ignore=1`.
- [ ] 12. Red test — tamper `captain-proton/manifest.json` then
      `court-intrigue/manifest.json`: each `--check` exits 1 with `committed package is
      stale: manifest.json`; restore → `PASS: <slug> package is current (6 files)`.
- [ ] 13. `test-golden-replay.ts`: lazy block resolution in `main()`, `b|n|x`, declared
      tool-name sets, X fixture entry, `classify`/`mapCall` rules, drop the
      `delver_01|hero_01` rewrite and the trailing "no X.3" branch. Verify: B `20/5/1`,
      N `21/6/1`, `--fixture x` exits 1 with `FATAL: x: ### X.3 not authored`.
- [ ] 14. Insert the `REQ-042g` block (measured **767** bytes) before `**REQ-190`; add the
      Appendix E row after `REQ-042f` and the T801 row after `T800`; `npm run assemble`.
      Verify: the step's single `npx tsx -e` command prints `body=767 assembled=1`.
- [ ] 15. Author, capture, and replay X.3; add X.4 (2d6 witness for seeds 42 and 7 from
      B.4's LCG). Verify: `--fixture x` → X `18/0/1` PASS.
- [ ] 16. Remove B.3/N.3 `[ruleset-package]` markers (keep B's `roll_move`), install
      `captain-proton` for N, capture, bump B→v4, N→v3, X→v2. Verify: B `24/1/1`,
      N `27/0/1`, X `18/0/1`, `golden replay: PASS`.
- [ ] 17. DECISIONS (four packages, G2 counts, spec hash), delete the ROADMAP section,
      move F-BNX-1/F-BNX-2 to `Resolved`, update `holonovel/AGENTS.md`, add the
      CHANGELOG entry. Verify: `check-roadmap`, `check-registers`, `check-traceability`
      exit 0.
- [ ] 18. Regenerate in order: assemble → `check-req-index --write` →
      `validate --write-register` → `spec-propagate` → `refresh-properties` → g7 →
      `check:fast` → golden replay → `check-fixture-emitter` → `test-workflow`.
      Verify: `check:fast: PASS`; replay counts as in the Done-bar;
      `PASS: 4 emitted package(s) current`.
- [ ] 19. Write `aar.md` ending `LOOP PAUSED` or `LOOP OPEN` (after-action-report skill).
      Verify: `npm run check-loop-artifacts` → PASS.

Done-bar: every command in the plan's Done-bar passes on one tree, `REQ-042g`/`T801` and
the §9(3) index are current, F-BNX-1/F-BNX-2 are `Resolved`, the ROADMAP section is
gone, and the AAR carries a LOOP terminal token.
