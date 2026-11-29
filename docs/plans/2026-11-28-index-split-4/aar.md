# AAR — index.ts split, stage 4

**AAR: SUCCESS** — the `manage_synthesis` router (388 lines) left `index.ts` for
`src/tools/synthesis.ts` behind a 12-member ports seam, with no behavioral change: `test:all`
60/60, an identical `tools/list` order capture, and the surface trio unchanged at 30,265 tokens.

## 1. What was supposed to happen

ROADMAP item 4's fourth stage, executed from `plan.md` revision 3: extract the `manage_synthesis`
registration (`index.ts:14539-14926`) into its own module behind
`registerSynthesisTools(register, ctx, ports)`, teach `check-context-audit` the new source file,
repair the evidence anchors by measured declarations, update the surface documentation, and close as
one commit.

Done bar (plan §Done-bar): `synthesis.ts` holds the router with its bodies unchanged apart from the
`server.registerTool(` → `register(` rebind; `index.ts` builds the 12-member ports literal and calls
the factory at the original position; `check-context-audit` reports 177 keys / 186 call sites; the
`tools/list` order and every definition are identical; the surface trio and `test:all` 60/60 are
green; `check-anchors` is current; docs record the stage; `check:fast` is green; the AAR ends
`LOOP PAUSED`; one commit contains only the planned paths and leaves the unrelated untracked
increment in place.

## 2. What happened

| Step | Result |
|---|---|
| P0 | Baseline green: `check:fast` 50/50; `git status` showed only the two untracked plan directories |
| P1 | `comm -12` scan returned exactly the 20 planned names and no twenty-first; all 12 ports confirmed as `function` declarations; `tools/list` captured (37 names, one `manage_synthesis`) |
| P2 | `src/tools/synthesis.ts` built from the extracted slice with the single `server.registerTool(` → `register(` rebind; `index.ts` 16,730 → 16,349 lines; `typecheck` 0 errors |
| P3 | `src/tools/synthesis.ts` added to the gate's `FILES`; header "four" → "five"; `check-context-audit` 177 keys / 186 call sites / 192 rows, PASS |
| P4 | Post-move `tools/list` identical (empty diff, 37 names); `check-tool-surface` 300 actions / 30,265 tokens, `surface-budget`, `surface-replay` all exit 0 |
| P5 | First run: 56/60 — the four holosuite tiers failed on stale index anchors, exactly the class P6 repairs (P5 precedes P6 in the plan). Re-run after P6: 60/60 |
| P6 | Two measured declarations: `−381` for the below-cut `15135#prompt` anchor, `+1` for the other 17; `check-anchors` → `predicates current` |
| P7 | `AGENTS.md` module entry and line count, `DECISIONS.md` seam entry, `ROADMAP.md` bullet rewritten and suite count corrected; AAR written; `spec-propagate` run |
| P8 | Strict close with the unrelated increment moved aside and restored |

Deviations from plan: one sequencing observation, not an amendment. P5's first run failed four
holosuite tiers on anchors that P6 repairs by design; the plan's step order runs P5 before P6, so the
first failure is structural, not a regression. The moved module was re-verified by re-running
`test:all` after P6 (60/60). No plan bytes changed.

### Gate outcomes

| Gate | Token | Verdict |
|---|---|---|
| plan-review | `VERDICT pass findings=0` | passed (revision 3) |
| independent-review | — | not run (no retirement or destructive surface) |
| build-review | — | not run; the harness verifier and this baseline are the sanctioned substitute (design §17.4) |
| drift-report | — | not run (no drift question asked) |
| spec-review | — | not run (no spec file change) |
| proofread | — | not run (no prose deliverable outside the plan) |

## 3. What went right

- **The plan's identifier scan was exact.** The `comm -12` pass over the 388-line slice returned
  precisely the 20 planned names, so the 12-member ports object was complete on the first attempt
  and `typecheck` passed on the first run.
- **The prior review's `check-context-audit` finding was pre-empted.** The audit source list gained
  `src/tools/synthesis.ts` before the gate ran; the observed counts stayed 177 / 186, proving the
  move did not change any `requireNovel()` attribution.
- **The move was verbatim.** The only text edit inside the router was the registration rebind, and
  `tool-definitions.json` stayed byte-identical, so the close did not name it.
- **Order was proved, not assumed.** No gate asserts `tools/list` sequence; a throwaway client's
  before/after capture diffed empty.

## 4. What went wrong

- **P5 is ordered before P6, but the holosuite tiers read the anchors P6 repairs.** The first
  `test:all` run reported 56/60: four tiers failed on `predicate_unresolved` for anchors whose lines
  moved with the cut. This is predictable from the plan (P6 exists to repair them) but the plan does
  not say P5 may be red until P6; the step was completed by re-running after P6. A later revision of
  this procedure should run the anchor repair before the harness, or state the expected first-run
  failure explicitly.
- **The ROADMAP and AGENTS counts were already stale before the move.** The roadmap claimed
  `index.ts` was 16,244 lines and `AGENTS.md` said 16,503, while the measured pre-move file was
  16,730. Both were corrected to the measured post-move 16,349 in this increment.

## 5. Session performance

- **Outcome vs done bar.** Met: module extracted with bodies unchanged apart from the documented
  rebind, ports literal complete, order identical, surface trio unchanged, `test:all` 60/60, anchors
  current, docs current, `check:fast` green, one commit of planned paths only.
- **Scope adherence.** The plan named one module, one import, one call site, one gate list entry,
  and the docs; nothing else was touched. The read-time resolver stayed in `index.ts` as planned.
- **Verification quality.** The strong checks were the order capture (which could have failed), the
  context-audit counts (which prove the move preserved attribution), and the anchor repair by
  measured deltas rather than predicted ones. The weak check was the first `test:all` run, which
  was red by construction.
- **Rework.** One expected `test:all` failure (anchors) and one re-run; `typecheck` passed first
  time; no source rewrite.
- **Cost.** `test:all` ran twice (178.5 s, 178.0 s). Two anchor passes, one `check:fast` baseline and
  one inside the close.
- **User intervention.** None during execution.

- **Planning-phase intervention.** 2 — operator replans at 21:34 and 21:44 UTC.

## 6. Findings

**Project action items: zero.** Triage:

- **P3 — record-and-close.** The plan orders the harness (P5) before the anchor repair (P6), so a
  first-run red `test:all` is structural. The repair is the plan's own P6 and the re-run is green;
  no guard is proposed, and the sequencing note is recorded here.
- **P3 — record-and-close.** `AGENTS.md` and `ROADMAP.md` carried pre-existing stale `index.ts` line
  counts (16,503 and 16,244 against a measured 16,730). Both now carry the measured 16,349; the
  next stage re-measures them.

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

The unrelated untracked increment `docs/plans/2026-11-28-ruleset-fixture-emitter-tin-lanterns-v2/`
was moved to `/tmp/opencode/` for the duration of the strict close and restored afterwards; it is
left in place and untracked.

## Changelog entry

**Title:** index.ts split, stage 4: the synthesis router leaves the entry point

**Summary:** The `manage_synthesis` registration — run/revert, activation, player authoring, citation verification, and the GM ruling ledger — moves out of `index.ts` into `src/tools/synthesis.ts`, behind a factory that takes the host context and an explicit 12-member ports object. `index.ts` drops from 16,730 to 16,349 lines with no behavioural change.

- `holonovel/src/tools/synthesis.ts` (new): the 388-line router with its bodies unchanged apart from the `server.registerTool(` → `register(` rebind, behind `registerSynthesisTools(register, ctx, ports)`
- `holonovel/src/index.ts`: one import, a 12-member `SynthesisPorts` literal, and the factory call at the router's original position; every port is a `function` declaration, so the literal cannot freeze mutable state
- The read-time effective-view resolver stays in `index.ts` for this stage; the `worldModelPorts` literal and the health/resource surfaces read it before the router can be constructed
- `holonovel/scripts/check-context-audit.ts`: `src/tools/synthesis.ts` joins the hardcoded source list, so the audit still reports 177 keys / 186 call sites / 192 rows
- A runtime `tools/list` capture is identical before and after (37 tools, same order, one `manage_synthesis`), and the surface trio is unchanged: 300 actions, 30,265 catalog tokens
- 19 evidence anchors repaired by two measured declarations (−381 for the below-cut `prompt` anchor, +1 for the rest); `check-anchors` reports current
- `holonovel/AGENTS.md`, `holonovel/DECISIONS.md`, and `ROADMAP.md` record the new module, the seam decisions, and the remaining targets (dispatch, the ruleset surface)
- `test:all` 60/60; `check:fast` green

LOOP PAUSED
