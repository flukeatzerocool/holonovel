# Tasks — Split `index.ts`, stage 5: the MCP request-handler surface

Ordered execution checklist for `plan.md`, one item per plan step. Each item names one verification
command and the result this checkout printed before the plan was stamped. Do not move
`installSurfaceGuards`, `main()`, the autostart guard, or the error envelope.

- [ ] **P0 — Confirm the baseline.**
  - **Verify:** `test "$(git status --porcelain | grep -c '^ M')" = 0 && wc -l < holonovel/src/index.ts && npm run check:fast` → `0`, `16454`, `50 passed, 0 failed`, `check:fast: PASS`.
  - Four untracked plan directories are expected. A modified tracked path or a red gate stops the
    card as `Blocked`.

- [ ] **P1 — Re-measure the seam and capture the served surfaces.**
  - Run the plan's `printf` measurement over `index.ts:15931-16288`.
  - **Verify:** it prints `358 35 0` — 358 slice lines, 35 sweep names, zero `server.registerTool(`/
    `requireNovel(` hits inside the slice.
  - The 35 names must match the plan's classification (13 moved, 2 prose-only, `server`, 19 ports).
    A thirty-sixth name stops the run.
  - Capture `/tmp/opencode/split5-{tools,prompts,resources}-before.txt` with the `bootServer` client;
    `wc -l` prints `37`, `6`, `46`.

- [ ] **P2 — Create `holonovel/src/tools/transport.ts` and rewire `index.ts`.**
  - Copy the plan's head verbatim; append the slice `15931-16288` minus its first two lines,
    unchanged, and do **not** redeclare `originalToolListHandler`.
  - Apply exactly the six substitutions in the plan's table; close with the return object.
  - In `index.ts`: the five import edits, the 16-line ports literal at the slice position, and the
    `mcpSurface.` rewiring of `main()`.
  - **Verify:** `npm --prefix holonovel run typecheck && git diff -U0 -- holonovel/src/index.ts | grep '^@@' | awk '{print $2}' | tr '\n' ' '` → no typecheck output (exit 0) and
    `-12 -19 -24 -32,2 -36,3 -94,0 -15933,356 -16293 -16295,5 -16302 `.

- [ ] **P3 — Prove the served surface and the seam did not move.**
  - Capture the three post-move surfaces into the `-after.txt` files.
  - **Verify:** `diff` of each before/after pair is empty, then `npm run check-context-audit` prints
    `177 observed keys, 186 call sites, 192 rows` and PASS, and `check-tool-surface`,
    `surface-budget`, and `surface-replay` exit 0 with unchanged counts (300 actions, 30,265 tokens).

- [ ] **P4 — Repair the evidence anchors by the measured offset.**
  - Confirm the P2 hunk list still prints before repairing.
  - **Verify:** `npx tsx scripts/refresh-predicates.ts --write --offset -5 --path holonovel/src/index.ts && npm run check-anchors` → `18 drift(s), 0 unresolved`, then `predicates current`.

- [ ] **P5 — Run the server harness.**
  - **Verify:** `npm --prefix holonovel run test:all` → `60 passed, 0 failed`.

- [ ] **P6 — Update the docs, then run the fast gate.**
  - `holonovel/AGENTS.md`: module entry, the "registers from" sentence, and `16,349` → `16,107`.
  - `holonovel/DECISIONS.md`: `## MCP transport surface seam, 2026-11-28` above the synthesis entry.
  - `ROADMAP.md`: stage 5 in the stage-history bullet, ruleset surface as the remaining target,
    three bullets, `**Trigger:**` kept.
  - **Verify:** `npm run check-roadmap && npm run check-registers && npm run spec-propagate && npm run check:fast` → admission-rule OK, registers clean, spec propagated, `50 passed, 0 failed`, `check:fast: PASS`.

- [ ] **P7 — Write the AAR.**
  - Record the values this run printed (both `wc -l` counts, the anchor delta, the gate results) and
    end `LOOP PAUSED`.
  - **Verify:** `grep -c 'LOOP PAUSED' docs/plans/2026-11-28-index-split-5-v2/aar.md` → `1` and
    `grep -c '^## Changelog entry' docs/plans/2026-11-28-index-split-5-v2/aar.md` → `1`.

- [ ] **P8 — Close the increment.**
  - Move the refused `2026-11-28-index-split-5/` and the two foreign increments outside the
    repository, run `npm run session:close -- --increment 2026-11-28-index-split-5-v2 --single`,
    then restore only the two foreign directories.
  - **Verify:** `git status --porcelain` shows exactly those two `??` directories and
    `git show --name-only --pretty=format: HEAD` names only the changed subset of `## Files expected`.
