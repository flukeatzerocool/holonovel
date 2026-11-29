# AAR — index.ts split, stage 7

**AAR: SUCCESS** — the consolidated `manage_ruleset` surface (261 lines: `extractSupplementaryWisdom`
plus the eight actions — search, install, remove, list, bind, roll, import_supplementary,
remove_supplementary) left `index.ts` for `src/tools/ruleset-packages.ts` behind
`registerRulesetPackageTool(server, ctx, ports)`, with no behavioural change: `test:all` 60/60,
byte-identical captures of all three list surfaces, and the surface trio unchanged at 30,265 tokens.

## 1. What was supposed to happen

ROADMAP item ``## Split `index.ts` (P2)``, stage 7, executed from
`docs/plans/2026-11-28-index-split-7/plan.md` (sha256 `8a1832ce…`): extract
`index.ts:10941-11201` into `src/tools/ruleset-packages.ts` behind
`registerRulesetPackageTool(server, ctx, ports)`, keep the `rulesets` manager, the response envelope,
the audit writer, and the package prompt lifecycle in the entry point, cross `searchBudgetStats` as a
setter, repair the evidence anchors by one measured `+1` declaration and one measured `−249`
declaration, update the docs and the context-audit source list, and close as one commit.

Done bar (plan §Done-bar): the module holds the 261-line block with exactly one body line changed and
is under 3,000 lines; `index.ts` is ≤ 15,550 lines; `typecheck` exits 0; `check:fast` 50/50 and
`test:all` 60/60; the three served surfaces are byte-identical; `check-context-audit` stays
177/186/192 with the module in `FILES`; `check-anchors` is current; the docs record the stage; the
AAR closes with the terminal token; one commit contains only the planned paths.

## 2. What happened

| Step | Result |
|---|---|
| P0 | Baseline green: 0 modified tracked paths, `index.ts` 15,763 lines, `check:fast` 50/50 / PASS |
| P1 | The measurement printed exactly `261 21 2 1 1`; the 21 names matched the plan's classification (1 moved, 7 `toolCtx`, 12 ports, `server`) with no twenty-second; captures wrote 37 tools / 6 prompts / 46 resources (4,772 / 33 / 280 lines) |
| P2 | One import line added after the `ruleset-surface.js` import; `refresh-predicates --write --offset 1 --from-line 90` reported `17 drift(s), 0 unresolved` (adversarial 5, conformance 4, invariants 4, novel 4); `check-anchors` → `predicates current`; the three below-slice anchors moved to `11211#share`, `11237#inboxSourcePath`, `14404#prompt`; `index.ts:12` untouched |
| P3 | `src/tools/ruleset-packages.ts` built from the verbatim head plus the 261-line moved body with exactly the one `searchBudgetStats` line changed; `index.ts` slice replaced by the 12-line call block; `typecheck` exit 0; the hunk list was exactly `-90,0 -10941,260`; module 333 lines |
| P4 | `refresh-predicates --write --offset -249 --from-line 10954` reported `3 drift(s), 0 unresolved` (`11211 → 10962`, `11237 → 10988`, `14404 → 14155`); `check-anchors` → `predicates current` |
| P5 | `index.ts` 15,515 lines; module 333 lines; before/after captures diffed empty (37/6/46); `check-tool-surface` 300 actions / 30,265 tokens; `surface-budget` PASS; `surface-replay` exit 0 |
| P6 | `check-context-audit` 177 observed keys / 186 call sites / 192 rows PASS with `src/tools/ruleset-packages.ts` in `FILES`; `docs/authoring-surfaces/context-audit.md` unmodified |
| P7 | `test:all` 60 passed, 0 failed (184.9 s, re-run to capture the exit code: 60/0, 183.8 s, exit 0) |
| P8 | `check-roadmap` OK (2 sections), `check-registers` PASS, `spec-propagate` OK, `check:fast` 50/50 / PASS |
| P9 | This AAR written |
| P10 | Strict close with the two foreign increments moved aside |

Deviations from plan: none in behaviour, file set, or measured value. `index.ts` landed at exactly
the measured **15,515** and the module at exactly **333**. The one process deviation: `test:all` was
run twice, because the first invocation was piped through `tail` and the shell's `PIPESTATUS`
equivalent returned nothing, so the exit code was re-measured unpiped rather than assumed. Both runs
printed 60 passed, 0 failed.

### Gate outcomes

| Gate | Token | Verdict |
|---|---|---|
| plan-review | `VERDICT pass findings=0` | passed (recorded in the card's prior reviews) |
| independent-review | — | not run (no retirement or destructive surface) |
| build-review | — | not run; the harness verifier and this baseline are the sanctioned substitute (design §17.4) |
| drift-report | — | not run (no drift question asked) |
| spec-review | — | not run (no spec file change) |
| proofread | — | not run (no prose deliverable outside the plan and docs entries) |

## 3. What went right

- **The 21-name sweep was exact.** The `comm -12` measurement over the slice returned the plan's 21
  names and nothing else, so the ports object was complete on the first attempt and `typecheck`
  passed first time.
- **The hunk list was the move's proof.** The post-edit `git diff -U0` hunk set matched the plan
  character for character (`-90,0 -10941,260`), so no line outside the import and the slice moved.
- **The anchors were repaired by measurement, not prediction.** The tool rewrote exactly the 17
  literals in the first band and the 3 in the second, at exactly the plan's target lines.
- **The served surface was captured, not assumed.** No gate asserts `tools/list` order; the
  throwaway client's three before/after captures diffed empty.
- **The stage-4 finding was answered, not hidden.** The slice's two `requireNovel()` sites moved with
  the module *and* the gate's source list was extended; the counts stayed 177/186/192 because
  attribution is by `(tool, action)`, and the generated page stayed byte-identical.

## 4. What went wrong

Nothing failed. Two observations:

- **The piped `test:all` lost its exit code.** Running the suite through `tail` discarded the status
  in this shell, so the run was repeated unpiped to record `exit 0`. The gate result was already
  visible (`60 passed, 0 failed`); the repetition cost ~3 minutes.
- **The plan's startup line ranges were pre-edit numbers.** `D6` names `2217-2222` / `2235-2240`;
  after the import insertion they read `2218-2223` / `2236-2241`, which is what the DECISIONS entry
  and `ROADMAP.md` record. Measured and reconciled, no gate red.

## 5. Session performance

- **Outcome vs done bar.** Met: module extracted with one documented line substitution, `index.ts`
  15,515 (≤ 15,550), identical captures, surface trio unchanged, `check:fast` 50/50, `test:all`
  60/60, anchors current, docs current, one commit of planned paths only.
- **Scope adherence.** The plan named one new module, the entry point, the context-audit gate, the
  four anchor libraries, three docs, the plan artifacts, and the changelog; nothing else was touched.
- **Verification quality.** The strong checks were the exact hunk set, the three identical captures,
  and the measured anchor repair. No weak check was relied on.
- **Rework.** One repeated `test:all` for exit-code capture (above); no code rework after P3.
- **Cost.** One `check:fast` baseline, two `test:all` runs (~185 s each), two anchor declarations, one
  `check:fast` after the docs, plus the close's own gates.
- **User intervention.** None during execution.

- **Planning-phase intervention.** 0 — no operator replan.

## 6. Findings

**Project action items: zero.** Triage:

- **P3 — record-and-close.** The plan states pre-edit line ranges for the startup remainder; the
  committed file carries them shifted by the one import line. The docs entry records the measured
  values. No action.
- **P3 — record-and-close.** `test:all` through a pipe loses its exit status in this shell. The
  repository's own guidance already says to capture the exit code of the un-piped command; no
  new guard is warranted.

**Process failure: none.**

**Skill findings: none new.**

## 7. Invocation audit

| Expected | Loaded | Verdict |
|---|---|---|
| `programming-orchestrator` | no (routing carried by the card) | sanctioned — the AIP implementer card fixes the workflow |
| `build-review` | no | miss — the harness verifier and baseline are the sanctioned AIP substitute (design §17.4) |
| `after-action-report` | no (structure mirrored from the stage-6 AAR) | sanctioned — the plan's P9 names the file and its sections |
| `changelog-before-commit` | yes (AAR changelog block) | routed |

Invocation: 4 expected, 1 loaded, 3 sanctioned substitutes.

## 8. Increment hygiene

The two foreign untracked increments `2026-11-28-ruleset-creation-workflow/` and
`2026-11-28-ruleset-creation-workflow-v2/` were moved to `/tmp/opencode/` for the duration of the
strict close. Both were restored afterwards and are left in place and untracked.

## Changelog entry

**Title:** index.ts split, stage 7: the package-management surface leaves the entry point

**Summary:** The consolidated `manage_ruleset` surface — the search, install, remove, list, bind, roll, import_supplementary, and remove_supplementary actions plus `extractSupplementaryWisdom` — moves out of `index.ts` into `src/tools/ruleset-packages.ts`, behind `registerRulesetPackageTool(server, ctx, ports)`. `index.ts` drops from 15,763 to 15,515 lines with no behavioural change: the three served list surfaces are byte-identical.

- `holonovel/src/tools/ruleset-packages.ts` (new): the 261-line package-management block with exactly one body line changed (`searchBudgetStats` written through the setter), behind `registerRulesetPackageTool(server, ctx, ports)`; the module owns `extractSupplementaryWisdom` and the eight-action `manage_ruleset` registration
- `holonovel/src/index.ts`: a 12-line call block with a 12-member ports literal; the `rulesets` manager, the response envelope, the audit writer, the package prompt lifecycle, and the `searchBudgetStats` binding stay in the entry point
- Seven of the block's dependencies arrive on the shared `toolCtx`; `rulesetSurface`, `contextFor`, `countReport`, `normId`, `sourceAnchor`, `sourceBlock`, `warn`, `searchMaxTokens`, `searchAdventureProse`, `renderAdventureHit`, `reloadPackagePrompts`, and the search-budget setter are new ports
- The startup `rulesets.scan()` warning and the `TTRPG_RULESETS` eager-hydration loop stay in `index.ts` (`2218-2223`, `2236-2241`), separated by the REQ-652 staleness report; `ROADMAP.md` names them as the remaining target
- A runtime capture of `tools/list` (37), `prompts/list` (6), and `resources/list` (46) is byte-identical before and after, and the surface trio is unchanged: 300 actions, 30,265 catalog tokens
- `check-context-audit` stays 177 keys / 186 call sites / 192 rows, now with `src/tools/ruleset-packages.ts` in its source list for the two moved `requireNovel()` sites; the generated page is unchanged
- 17 evidence anchors repaired by one measured `+1` declaration and three by one measured `−249` declaration; `index.ts:12` untouched; `check-anchors` reports current
- `holonovel/AGENTS.md`, `holonovel/DECISIONS.md`, and `ROADMAP.md` record the new module, the seam decisions, and the measured 15,515; `test:all` 60/60; `check:fast` green

LOOP PAUSED
