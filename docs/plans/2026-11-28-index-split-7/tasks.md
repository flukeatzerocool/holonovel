# Tasks — Split `index.ts`, stage 7 (package-management surface)

Increment: `docs/plans/2026-11-28-index-split-7` · Base HEAD: `11373b0`

Plan: `docs/plans/2026-11-28-index-split-7/plan.md` (immutable once stamped).

- [ ] **P0 — Confirm the baseline.** `test "$(git status --porcelain | grep -c '^ M')" = 0 && wc -l < holonovel/src/index.ts && npm run check:fast` → `0`, `15763`, `50 passed, 0 failed`, `check:fast: PASS`. A modified tracked path or a red gate: stop, propose `Blocked`.
- [ ] **P1 — Re-measure the seam and capture the surfaces.** The `printf` sweep prints `261 21 2 1 1`; the 21 names are the 1 moved declaration, 7 `toolCtx` names, 12 ports, and `server`. Capture before-state to `/tmp/opencode/split7-before-{tools,prompts,resources}.json`; `wc -l` prints `4772`, `33`, `280`.
- [ ] **P2 — Add the import; repair band A.** Insert `import { registerRulesetPackageTool } from "./tools/ruleset-packages.js";` after the `ruleset-surface.js` import. Run `refresh-predicates --write --offset 1 --path holonovel/src/index.ts --from-line 90 && npm run check-anchors` → `17 drift(s), 0 unresolved`, `predicates current`.
- [ ] **P3 — Create the module and rewire.** `holonovel/src/tools/ruleset-packages.ts` = the verbatim head + `sed -n '10942,11202p' holonovel/src/index.ts` (261 lines) + `}`. One line changed: `searchBudgetStats = {…}` → `setSearchBudgetStats({…})`. Replace `10942-11202` in `index.ts` with the 12-line call block. Verify: `npm --prefix holonovel run typecheck && git diff -U0 -- holonovel/src/index.ts | grep '^@@'` → clean typecheck, then exactly `-90,0` and `-10941,260`.
- [ ] **P4 — Repair band B.** `refresh-predicates --write --offset -249 --path holonovel/src/index.ts --from-line 10954 && npm run check-anchors` → three writes (`10962`, `10988`, `14155`), `3 drift(s), 0 unresolved`, `predicates current`.
- [ ] **P5 — Size and surface.** `wc -l < holonovel/src/index.ts` → `15515`; `wc -l < holonovel/src/tools/ruleset-packages.ts` → `333`. Re-capture and `diff` all three surfaces → empty; `check-tool-surface`, `surface-budget`, `surface-replay` pass.
- [ ] **P6 — Context audit.** Add `"src/tools/ruleset-packages.ts",` to `FILES` in `holonovel/scripts/check-context-audit.ts` and change "five" to "six" in its header. `npm run check-context-audit` → `177 observed keys, 186 call sites, 192 rows` / PASS; `docs/authoring-surfaces/context-audit.md` unmodified.
- [ ] **P7 — Server harness.** `npm --prefix holonovel run test:all` → `60 passed, 0 failed`.
- [ ] **P8 — Docs, then fast gate.** Update `holonovel/AGENTS.md`, `holonovel/DECISIONS.md` (`## Ruleset package-management seam, 2026-11-28`), and `ROADMAP.md`. Run `npm run check-roadmap && npm run check-registers && npm run spec-propagate && npm run check:fast` → `OK  ROADMAP.md … (2 section(s))`, registers PASS, `Spec propagated to server.`, `50 passed, 0 failed`, `check:fast: PASS`.
- [ ] **P9 — AAR.** `docs/plans/2026-11-28-index-split-7/aar.md` with `## Changelog entry` and `LOOP PAUSED`; measured values from this run, not the plan's.
- [ ] **P10 — Close.** Move the two foreign untracked plan directories to `/tmp/opencode/`, run `npm run session:close -- --increment 2026-11-28-index-split-7 --single`, restore both. Verify two `??` status lines and a commit naming only the changed subset of `## Files expected`.
