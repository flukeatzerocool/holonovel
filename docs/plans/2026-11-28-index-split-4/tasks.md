# Tasks — Split `index.ts`, stage 4: the synthesis router

Ordered execution checklist for `plan.md` revision 3. Each item names one verification command and
its expected result. Do not move `toolCtx`, the read-time resolver, or any other block.

- [ ] **P0 — Confirm the baseline.**
  - **Verify:** `test "$(git status --porcelain | grep -c '^ M')" = 0 && npm run check:fast` → only
    the two untracked plan directories, then `50 passed, 0 failed` and `check:fast: PASS`. A red
    baseline stops the card as `Blocked`.

- [ ] **P1 — Re-measure the seam and capture the pre-move order.**
  - Run the `comm -12` scan over `index.ts:14539-14926`; expect exactly the 20 names listed in the
    plan and no twenty-first. A different name stops the run: it is an unnamed port.
  - Confirm the 12 ports are all `function` declarations (`:3486`, `:10296`, `:10319`, `:13638`,
    `:13645`, `:13681`, `:13701`, `:13728`, `:13740`, `:13751`, `:13880`, `:13943`), so none is a
    mutable value a ports literal would freeze.
  - Capture `tools/list` names to `/tmp/opencode/tools-before.txt` with the throwaway `bootServer`
    client.
  - **Verify:** `test "$(wc -l < /tmp/opencode/tools-before.txt)" = 37 &&
    grep -q '^manage_synthesis$' /tmp/opencode/tools-before.txt && echo order-captured` →
    `order-captured`.

- [ ] **P2 — Create `holonovel/src/tools/synthesis.ts` and rewire `index.ts`.**
  - Move `14539-14926` verbatim into `registerSynthesisTools(register, ctx, p)`; rebind
    `server.registerTool(` to `register(`, keep `PLAYER_SYNTH_MODULES` in the module, and leave
    every handler body otherwise byte-identical.
  - Add the 12-member `SynthesisPorts` interface and the module's direct imports (`core/server`,
    `core/limits`, `core/synthesis`, `core/wisdom`, `core/state`, `core/adventure`).
  - Add the one-line import after `index.ts:93`; replace the block with the ports literal and
    `registerSynthesisTools(server.registerTool, toolCtx, synthesisPorts)` at the same position.
  - **Verify:** `npm --prefix holonovel run typecheck` → `0 errors`.

- [ ] **P3 — Teach the context audit the new module.**
  - Add `"src/tools/synthesis.ts"` to `FILES` in `holonovel/scripts/check-context-audit.ts` and
    change "the four tool-surface files" to five. Do not regenerate the audit page.
  - **Verify:** `npm run check-context-audit` → `177 observed keys, 186 call sites, 192 rows` and
    `context audit: PASS`.

- [ ] **P4 — Prove the surface and the order.**
  - Capture `tools/list` names to `/tmp/opencode/tools-after.txt`.
  - **Verify:** `diff /tmp/opencode/tools-before.txt /tmp/opencode/tools-after.txt &&
    npm run check-tool-surface && npm run surface-budget && npm run surface-replay` → empty diff,
    exit 0, baseline counts unchanged (37 tools; full footprint 30,265 tokens).

- [ ] **P5 — Run the server harness.**
  - **Verify:** `npm --prefix holonovel run test:all` → 60/60, `0 failed`.

- [ ] **P6 — Repair the evidence anchors.**
  - Measure the two `git diff -U0 -- holonovel/src/index.ts` hunks (the import, and the
    `14539-14926` replacement); stop if any other hunk exists. The below-cut anchor needs `α + β`;
    the anchors between the import and the cut need `α`; the line-12 anchor is left alone because
    its recorded line still carries its symbol.
  - Run `npx tsx scripts/refresh-predicates.ts --write --offset <α + β> --path
    holonovel/src/index.ts --from-line 14927`; inspect the new `prompt` line before continuing.
  - Run `npx tsx scripts/refresh-predicates.ts --write --offset <α> --path
    holonovel/src/index.ts`; the repaired anchor short-circuits at
    `scripts/refresh-predicates.ts:262`.
  - **Verify:** `npm run check-anchors` → `predicates current`.

- [ ] **P7 — Update the docs and write the AAR.**
  - `holonovel/AGENTS.md`: add `src/tools/synthesis.ts` to the layer map; replace the stale
    `:87` line count with the measured post-move count and name stage 4; add the router to the
    "registers from" sentence.
  - `holonovel/DECISIONS.md`: add `## Synthesis router module seam, 2026-11-28` beside the
    `## World-model tool module seam, 2026-11-18` entry.
  - `ROADMAP.md`: rewrite the second bullet under `## Split index.ts` to record stage 4 and name
    dispatch and the ruleset surface as next; correct the third bullet's `56/56` to `60/60`; keep
    three bullets.
  - `docs/plans/2026-11-28-index-split-4/aar.md`: write it with the `## Changelog entry` block,
    ending `LOOP PAUSED`.
  - Run `npm run spec-propagate` (no spec change; refreshes only the ignored
    `holonovel/holonovel.md`).
  - **Verify:** `npm run check-roadmap && npm run check-registers` → both exit 0.

- [ ] **P8 — Close the increment.**
  - Guard against a stale temp copy (`test ! -e /tmp/opencode/...`), move
    `docs/plans/2026-11-28-ruleset-fixture-emitter-tin-lanterns-v2/` to `/tmp/opencode/`, run
    `npm run session:close -- --increment 2026-11-28-index-split-4 --single`, restore the directory
    (restore it first thing if the close fails — it is another session's only copy).
  - Record the move-and-restore in the AAR.
  - **Verify:** `test "$(git status --porcelain)" = "?? docs/plans/2026-11-28-ruleset-fixture-emitter-tin-lanterns-v2/" &&
    git show --name-only --pretty=format: HEAD | sort` → only that untracked directory remains and
    the commit names exactly the changed subset of the planned paths, this increment's four
    artifacts included (`tool-definitions.json` does not appear if its bytes are unchanged).
