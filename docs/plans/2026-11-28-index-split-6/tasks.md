# Tasks — Split `index.ts`, stage 6: the ruleset surface

Ordered execution checklist for `plan.md`, one item per plan step. Each item names one verification
command and the result this plan's validated recipe printed before the plan was stamped. Do not move
`main()`, the autostart guard, or the error envelope; do not edit `check-context-audit.ts`.

- [ ] **P0 — Confirm the baseline.**
  - **Verify:** `test "$(git status --porcelain | grep -c '^ M')" = 0 && wc -l < holonovel/src/index.ts && npm run check:fast` → `0`, `16107`, `50 passed, 0 failed`, `check:fast: PASS`.
  - Three untracked plan directories (this one plus `2026-11-28-ruleset-creation-workflow[-v2]`)
    are expected. A modified tracked path or a red gate stops the card as `Blocked`.

- [ ] **P1 — Re-measure the seam and capture the served surfaces.**
  - Run the plan's `printf` measurement over `index.ts:2334-2693`.
  - **Verify:** it prints `360 33 0` — 360 slice lines, 33 sweep names, zero
    `server.registerTool("`/`requireNovel(` hits inside the slice.
  - The 33 names must match the plan's classification (16 moved, 14 ports, `server`,
    `ToolAnnotation`, `canon`). A thirty-fourth name stops the run.
  - Capture `/tmp/opencode/split6-{tools,prompts,resources}-before.txt` with the `bootServer` client;
    `wc -l` prints `37`, `6`, `46`.

- [ ] **P2 — Add the module import and repair the first anchor band.**
  - Insert one line after the transport import:
    `import { createRulesetSurface, type RulesetSurfacePorts } from "./tools/ruleset-surface.js";`
  - The module does not exist yet; the tree does not typecheck until P3.
  - **Verify:** `npx tsx scripts/refresh-predicates.ts --write --offset 1 --path holonovel/src/index.ts --from-line 90 && npm run check-anchors` → `18 drift(s), 0 unresolved`, then `predicates current`.

- [ ] **P3 — Create `holonovel/src/tools/ruleset-surface.ts` and rewire `index.ts`.**
  - Copy the plan's head verbatim; append `sed -n '2335,2689p' holonovel/src/index.ts` unchanged,
    with the single `ToolAnnotation` line changed; close with the plan's
    `registerInstalledPackages` + return object.
  - In `index.ts`: the 13-line replacement block at `2335-2694`, the `./rulesets.js` name prune, the
    nine call-site edits in the plan's table, and the one hand repath in `holosuite-conformance.ts`
    to `holonovel/src/tools/ruleset-surface.ts:390`.
  - **Verify:** `npm --prefix holonovel run typecheck && git diff -U0 -- holonovel/src/index.ts | grep '^@@' | awk '{print $2}' | tr '\n' ' '` → no typecheck output (exit 0) and
    `-89,0 -94 -2334,248 -2583,111 -11352 -11354 -11403,2 -11425 -11868 -12494 -12895 -15939 `.

- [ ] **P4 — Repair the second anchor band.**
  - **Verify:** `npx tsx scripts/refresh-predicates.ts --write --offset -347 --path holonovel/src/index.ts --from-line 2348 && npm run check-anchors` → `14 drift(s), 0 unresolved`, then `predicates current`.

- [ ] **P5 — Confirm the size and the seam.**
  - **Verify:** `wc -l < holonovel/src/index.ts && wc -l < holonovel/src/tools/ruleset-surface.ts` → `15763` and `442`.

- [ ] **P6 — Prove the served surface and the seam did not move.**
  - Capture the three post-move surfaces into the `-after.txt` files.
  - **Verify:** `diff` of each before/after pair is empty, then `npm run check-context-audit` prints
    `177 observed keys, 186 call sites, 192 rows` and PASS, and `check-tool-surface`,
    `surface-budget`, and `surface-replay` exit 0 with unchanged counts (300 actions, 30,265 tokens;
    `surface-replay: 46 intents`).

- [ ] **P7 — Run the server harness.**
  - **Verify:** `npm --prefix holonovel run test:all` → `60 passed, 0 failed`.

- [ ] **P8 — Update the docs, then run the fast gate.**
  - `holonovel/AGENTS.md` (module entry, registration sentence, `15,763`), `holonovel/DECISIONS.md`
    (new seam section; amend the stage-5 accessor bullet), `ROADMAP.md` (stage 6; remaining block),
    then `npm run spec-propagate`.
  - **Verify:** `npm run check-roadmap && npm run check-registers && npm run spec-propagate && npm run check:fast`
    → `OK  ROADMAP.md satisfies the admission rule (2 section(s))`,
    `PASS: review and proofread registers are structurally clean`, `Spec propagated to server.`,
    `50 passed, 0 failed` / `check:fast: PASS`.

- [ ] **P9 — Write the AAR.**
  - `docs/plans/2026-11-28-index-split-6/aar.md` with the `## Changelog entry` block and
    `LOOP PAUSED`; record the values this run printed.
  - **Verify:** `grep -c 'LOOP PAUSED' docs/plans/2026-11-28-index-split-6/aar.md` → `1`;
    `grep -c '^## Changelog entry' docs/plans/2026-11-28-index-split-6/aar.md` → `1`.

- [ ] **P10 — Close the increment.**
  - Move the two foreign untracked increments to `/tmp/opencode/`, run
    `npm run session:close -- --increment 2026-11-28-index-split-6 --single`, restore both.
  - **Verify:** `test "$(git status --porcelain | wc -l)" = 2 && git status --porcelain && git show --name-only --pretty=format: HEAD | sort`
    → the two `??` foreign directories only, and the commit names exactly the changed subset of
    `## Files expected`.
