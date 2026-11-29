# AAR — index.ts split, stage 6

**AAR: SUCCESS** — the ruleset-derived tool/resource surface (360 lines: `jsonSchemaToZod`, the
badge-scope predicates, `gatedRulesetTool`, per-package tool/resource registration, and the startup
loop) left `index.ts` for `src/tools/ruleset-surface.ts` behind a 14-member ports seam, with no
behavioural change: `test:all` 60/60, byte-identical captures of all three list surfaces, and the
surface trio unchanged at 30,265 tokens.

## 1. What was supposed to happen

ROADMAP item ``## Split `index.ts` (P2)``, stage 6, executed from
`docs/plans/2026-11-28-index-split-6/plan.md` (sha256 `46ed4ca0…`): extract
`index.ts:2334-2693` into `src/tools/ruleset-surface.ts` behind
`createRulesetSurface(server, ports)`, keep the `rulesets` manager, the shared slug registry, the
response envelope, and `declaredCreateWorkflow` in the entry point, repair the evidence anchors by
one measured `+1` declaration and one measured `−347` declaration plus one hand repath, update the
docs, and close as one commit.

Done bar (plan §Done-bar): the module holds the 16 moved declarations plus
`registerInstalledPackages`, with exactly one body line changed and under 3,000 lines; `index.ts` is
≤ 15,800 lines; `typecheck` exits 0; `check:fast` 50/50 and `test:all` 60/60; the three served
surfaces are byte-identical; `check-context-audit` stays 177/186/192; `check-anchors` is current;
the docs record the stage; the AAR closes with the terminal token; one commit contains only the
planned paths.

## 2. What happened

| Step | Result |
|---|---|
| P0 | Baseline green: 0 modified tracked paths, `index.ts` 16,107 lines, `check:fast` 50/50 / PASS |
| P1 | The measurement printed exactly `360 33 0`; the 33 names matched the plan's classification (16 moved, 14 ports, `server`, `ToolAnnotation`, `canon`) with no thirty-fourth; captures wrote 37 tools / 6 prompts / 46 resources |
| P2 | One import line added after the transport import; `refresh-predicates --write --offset 1 --from-line 90` reported `18 drift(s), 0 unresolved` (adversarial 5, conformance 5, invariants 4, novel 4); `check-anchors` → `predicates current`; the in-slice anchor moved `2655 → 2656` |
| P3 | `src/tools/ruleset-surface.ts` built from the verbatim head plus the moved body with exactly the one `ToolAnnotation` line changed; `index.ts` slice replaced by the 13-line ports literal; the nine call sites and the import prune applied; the conformance anchor repathed to `ruleset-surface.ts:390`; `typecheck` exit 0; the hunk list matched the plan verbatim (`-89,0 -94 -2334,248 -2583,111 -11352 -11354 -11403,2 -11425 -11868 -12494 -12895 -15939`); module 442 lines |
| P4 | `refresh-predicates --write --offset -347 --from-line 2348` reported `14 drift(s), 0 unresolved`; `check-anchors` → `predicates current` |
| P5 | `index.ts` 15,763 lines; module 442 lines |
| P6 | Before/after captures diffed empty (37/6/46); `check-context-audit` 177 observed keys / 186 call sites / 192 rows PASS; `check-tool-surface` 300 actions / 30,265 tokens; `surface-budget` and `surface-replay` exit 0 |
| P7 | `test:all` 60 passed, 0 failed (179.4 s) |
| P8 | `check-roadmap` OK (2 sections), `check-registers` PASS, `spec-propagate` OK, `check:fast` 50/50 / PASS |
| P9 | This AAR written |
| P10 | Strict close with the two foreign increments moved aside |

Deviations from plan: none in behaviour, file set, or measured value. `index.ts` landed at exactly
the measured **15,763**, the module at exactly **442** with `server.registerResource(` on line
**390**, and the before/after captures are byte-identical. Plan bytes were not amended.

### Gate outcomes

| Gate | Token | Verdict |
|---|---|---|
| plan-review | `VERDICT pass findings=0` | passed |
| independent-review | — | not run (no retirement or destructive surface) |
| build-review | — | not run; the harness verifier and this baseline are the sanctioned substitute (design §17.4) |
| drift-report | — | not run (no drift question asked) |
| spec-review | — | not run (no spec file change) |
| proofread | — | not run (no prose deliverable outside the plan) |

## 3. What went right

- **The 33-name sweep was exact.** The `comm -12` measurement over the slice returned the plan's 33
  names and nothing else, so the ports object was complete on the first attempt and `typecheck`
  passed first time.
- **The hunk list was the move's proof.** The post-edit `git diff -U0` hunk set matched the plan
  character for character, which confirmed the import net before any anchor was touched.
- **The anchors were repaired by measurement, not prediction.** The tool rewrote exactly the 18
  literals in the first band and the 14 in the second; the hand repath resolved by identity at
  `ruleset-surface.ts:390`; `index.ts:12` stayed untouched.
- **The served surface was captured, not assumed.** No gate asserts `tools/list` order; the
  throwaway client's three before/after captures diffed empty.
- **The stage-4 context-audit finding was re-checked, not inherited.** The slice has zero
  `requireNovel()` and zero literal `server.registerTool("` calls (P1 printed `0`), so the gate's
  source list stayed correct and the counts stayed 177/186/192.

## 4. What went wrong

Nothing failed in this run. One observation:

- **The plan states the module's 442 lines and the anchor line 390 as one layout.** Reproducing both
  requires the blank separator after the destructure (head 67 + blank + body 355 + footer 19 = 442),
  with no blank before `registerInstalledPackages`. The first draft put the blank on the other side
  of the body and measured 442 with the anchor at 389; moving the blank reproduced the plan's 390
  exactly and left the body unchanged. No gate was red at any point.

## 5. Session performance

- **Outcome vs done bar.** Met: module extracted with one documented substitution, `index.ts` 15,763
  (≤ 15,800), identical captures, surface trio unchanged, `check:fast` 50/50, `test:all` 60/60,
  anchors current, docs current, one commit of planned paths only.
- **Scope adherence.** The plan named one new module, the entry point, the four anchor libraries,
  three docs, the changelog, and the plan artifacts; nothing else was touched.
  `check-context-audit.ts` was deliberately not edited, and the gate proves the omission correct.
- **Verification quality.** The strong checks were the exact hunk set, the three identical captures,
  and the measured anchor repair. No weak check was relied on.
- **Rework.** One layout correction in the drafted module (the blank-line placement above), caught
  by the plan's own line-390 expectation before any gate ran; no rework after P3.
- **Cost.** One `check:fast` baseline, one `test:all` (179.4 s), two anchor declarations, one
  `check:fast` after the docs, plus the close's own gates.
- **User intervention.** None during execution.

- **Planning-phase intervention.** 0 — no operator replan.

## 6. Findings

**Project action items: zero.** Triage:

- **P3 — record-and-close.** The plan's module layout note and its two stated numbers (442 lines,
  anchor 390) are mutually constraining but both are correct; the draft had to match both. No
  action.

**Process failure: none.**

**Skill findings: none new.**

## 7. Invocation audit

| Expected | Loaded | Verdict |
|---|---|---|
| `programming-orchestrator` | yes (routing rule carried) | routed |
| `build-review` | no | miss — the harness verifier and baseline are the sanctioned AIP substitute (design §17.4) |
| `after-action-report` | yes | routed |
| `changelog-before-commit` | yes (AAR changelog block) | routed |

Invocation: 4 expected, 3 loaded, 1 sanctioned miss.

## 8. Increment hygiene

The two foreign untracked increments `2026-11-28-ruleset-creation-workflow/` and
`2026-11-28-ruleset-creation-workflow-v2/` were moved to `/tmp/opencode/` for the duration of the
strict close. Both were restored afterwards and are left in place and untracked.

## Changelog entry

**Title:** index.ts split, stage 6: the ruleset surface leaves the entry point

**Summary:** The ruleset-derived tool/resource surface — `jsonSchemaToZod`, the badge-scope predicates, `gatedRulesetTool`, per-package tool/resource registration and lazy hydration, and the startup loop — moves out of `index.ts` into `src/tools/ruleset-surface.ts`, behind `createRulesetSurface(server, ports)`. `index.ts` drops from 16,107 to 15,763 lines with no behavioural change: the three served list surfaces are byte-identical.

- `holonovel/src/tools/ruleset-surface.ts` (new): the 360-line ruleset surface with exactly one body line changed (`ToolAnnotation` dropped by inference), behind `createRulesetSurface(server, ports)`; the module owns the four package resource maps and the `loadErrors` list `spec_health` reports
- `holonovel/src/index.ts`: a 14-member `RulesetSurfacePorts` literal and the factory call, with `registerInstalledPackages()` at the old top-level loop's position; the nine call sites now read the surface, and `packageResourceMime`/`isPackageResourceUri` cross through it to the transport ports
- `declaredCreateWorkflow`, the `rulesets` manager, the shared `registeredPackageSlugs` registry, and the response envelope stay in `index.ts` and cross as ports or by reference
- A runtime capture of `tools/list` (37), `prompts/list` (6), and `resources/list` (46) is byte-identical before and after, and the surface trio is unchanged: 300 actions, 30,265 catalog tokens
- `check-context-audit` stays 177 keys / 186 call sites / 192 rows — the slice has zero context registrations, so the gate's source list is unchanged
- 18 evidence anchors repaired by one measured `+1` declaration, 14 by one measured `−347` declaration, and the `registerResource` anchor repathed by hand to `ruleset-surface.ts:390`; `check-anchors` reports current
- `holonovel/AGENTS.md`, `holonovel/DECISIONS.md`, and `ROADMAP.md` record the new module, the seam decisions, the measured 15,763, and the package-manager/startup block as what remains in the ruleset area
- `test:all` 60/60; `check:fast` green

LOOP PAUSED
