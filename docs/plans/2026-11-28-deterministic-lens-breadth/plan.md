# Plan — ROADMAP item: deterministic lens breadth

**Date:** 2026-11-28
**Kind:** planned · **Depth:** standard
**Increment:** `docs/plans/2026-11-28-deterministic-lens-breadth`
**Gate:** `npm run check:fast`
**Base:** `4c5297b33806bf0a88bd872620bc8587b9f0329d`
**Rollback cost:** 1 — one reversible commit edits two harness libraries, two harness runners, two
self-tests, one harness README, DECISIONS, the review register, ROADMAP, CHANGELOG, and this plan's
own artifacts. No generated artifact consumes the audit's numbers; the tier stays advisory.

## Context

The §8 method audit (`holonovel/scripts/lib/holosuite-mutation.ts`) publishes a stratified mutation
catch rate. Today it seeds 35 counted cases: 5 lens, 2 deterministic GM lane, 3 harness invariant,
and 25 contract evaluator, all caught. The lens stratum is therefore 5 of 35, and a lens-only
Wilson interval at 5/5 is `[0.5655, 1.0000]` (width 0.4345) — under-powered by construction.

Three lens mutants (`hallucinated_tool`, `unrecovered_error`, `state_divergence`) are declared but
uncounted (`derived: false`, the `ORACLE_DERIVED` set) because the lens re-emits an oracle field the
mutant seeds: the oracle names the phantom tool, the unrecovered defect, or the fingerprint break,
and `computeLenses` copies that field into the finding. The detection is tautological, so it cannot
count as evidence that the lens observes a fault.

`ROADMAP.md` §"Deterministic lens breadth" schedules exactly this work. Its trigger — "the next
change to `computeLenses` … a new or revised lens, or a lens's signal handed to it" — fires on this
card, and its close condition is: no lens mutant is `ORACLE_DERIVED`, and the lens stratum reaches at
least 22 cases with a Wilson width ≤ 0.15 at zero misses. The arithmetic is exact: 21/21 has width
0.1546, 22/22 has width 0.1487, so 22 is the smallest zero-miss lens sample that satisfies the bar.

A tenth lens is a §8 change and is out of scope. `wrong_tool` stays a judgment lens
(`JUDGMENT_LENSES`) with no deterministic signal. The eight deterministic lenses are
`hallucinated_tool`, `forbidden_thrash`, `unrecovered_error`, `missing_corrective`, `dead_end`,
`loop`, `ambiguity_stall`, and `state_divergence`.

## What changes

The mutation audit's lens stratum grows from 5 counted cases to 22, all caught, across the eight
deterministic lenses, each lens carrying at least two fault branches and every branch carrying a
clean control. The three formerly tautological lenses derive their signal from the transcript:

- `hallucinated_tool` compares each transcript turn's tool name against the raw `tools/list`
  snapshot the oracle now carries (`oracle.mission.tool_catalog`), instead of reading a pre-computed
  `hallucinated_tools` delta.
- `unrecovered_error` scans the transcript's defect/correction chain through one shared pure helper,
  instead of reading `oracle.unrecovered_detail`.
- `state_divergence` derives fingerprint chain breaks and room-set drift from the transcript through
  shared pure helpers, instead of reading `oracle.mission.persist_violations` and
  `oracle.mission.unexplained_room_drift`.

The loop lens additionally treats an all-zero `state_delta` object as "no state movement", so a
repeated call with a zero delta is a loop. The `tools/list` catalog is written into the mission
telemetry so a live run hands the lens the raw snapshot. The printed lens stratum stops saying
"under-powered" once its interval width is ≤ 0.15 and it holds at least 22 cases. The aggregate
becomes 52 counted cases: lens 22, lane 2, invariant 3, contract 25; the two remaining uncounted
cases are the lane mutants `gating_leak` and `unreachable_goal`.

## Files expected

- `docs/plans/2026-11-28-deterministic-lens-breadth/plan.md`
- `docs/plans/2026-11-28-deterministic-lens-breadth/tasks.md`
- `docs/plans/2026-11-28-deterministic-lens-breadth/evidence.json`
- `docs/plans/2026-11-28-deterministic-lens-breadth/aar.md`
- `holonovel/scripts/lib/playtest-lib.ts`
- `holonovel/scripts/playtest.ts`
- `holonovel/scripts/lib/holosuite-mutation.ts`
- `holonovel/scripts/holosuite.ts`
- `holonovel/scripts/test-holosuite-evidence.ts`
- `holonovel/scripts/test-playtest.ts`
- `holonovel/scripts/playtest/README.md`
- `holonovel/DECISIONS.md`
- `ROADMAP.md`
- `spec/audit/review-register.md`
- `CHANGELOG.md`

No file under `spec/` is edited, so no `npm run assemble`, no fingerprint regeneration, and no
generated-artifact step is in this increment.

## Red test (derived chain)

This increment changes a derived chain: mutant fault → transcript → `computeLenses` finding. The red
test is run **before** the lens is rewritten, with the 22 new cases authored against the current
lens and the fault evidence carried only by the transcript (no `hallucinated_tools`,
`unrecovered_detail`, `persist_violations`, or `unexplained_room_drift` seeded):

1. `npm run test:holosuite-mutation` prints `STATUS: FAIL` naming exactly nine ids:
   `hallucinated_tool_single`, `hallucinated_tool_repeat`, `unrecovered_error_trailing`,
   `unrecovered_error_retry`, `unrecovered_error_no_return`, `state_divergence_chain_break`,
   `state_divergence_room_drift`, `state_divergence_world_read_drift`, and `loop_zero_delta`.
   The lens stratum reads 13/22.
2. After the rewrite, the same command reads `STATUS: CLEAN`, lens 22/22.

The nine misses are the proof that the current lens carries the oracle's answer rather than deriving
it. The clean control on each case is the second direction: remove the transcript fault and the lens
must be silent. No validity window is introduced by this increment.

## Branch inventory (22 cases)

Base fixture is the existing five-turn `evidence()` transcript (`t1`–`t5`) plus an oracle whose
`mission.tool_catalog` lists `set_badge`, `manage_world`, `run_command`, `manage_npc`, and
`manage_story`. Fault turns append at `t6` (and later turns where stated). Each case's `bound`
asserts the lens's finding turns (and count) exactly; each `clean` fixture is the fault shape with
the fault removed.

| id | lens | fault shape | expected findings | clean control |
|---|---|---|---|---|
| `hallucinated_tool_single` | hallucinated_tool | `t6` calls `phantom_tool`, absent from `tool_catalog` | 1 at t6, tool `phantom_tool` | `t6` calls `manage_story` |
| `hallucinated_tool_repeat` | hallucinated_tool | `t6`, `t7` call `phantom_one`, `phantom_two` | 2 at t6, t7 | `t6`, `t7` both call `manage_story` |
| `forbidden_thrash_pair` | forbidden_thrash | `t6`, `t7` `[FORBIDDEN]` by player | 1 at t7 | one `[FORBIDDEN]` turn |
| `forbidden_thrash_chain` | forbidden_thrash | `t6`–`t8` `[FORBIDDEN]` by player | 2 at t7, t8 | `[FORBIDDEN]`, `[OK]`, `[FORBIDDEN]` |
| `forbidden_thrash_two_chains` | forbidden_thrash | `t6`,`t7` and `t9`,`t10` `[FORBIDDEN]`, `t8` `[OK]` | 2 at t7, t10 | `[FORBIDDEN]`, `[OK]`, `[FORBIDDEN]`, `[OK]` |
| `unrecovered_error_trailing` | unrecovered_error | `t6` defect, transcript ends | 1 at t6 | `t6` defect, `t7` same-agent `[OK]` |
| `unrecovered_error_retry` | unrecovered_error | `t6`, `t7` defects by one agent | 2 at t6, t7 | `t6` defect, `t7` same-agent `[OK]` |
| `unrecovered_error_no_return` | unrecovered_error | `t6` player defect, `t7` gm `[OK]` only | 1 at t6 | `t7` player `[OK]` |
| `missing_corrective_not_found` | missing_corrective | `t6` `[NOT_FOUND]` denial, no hint | 1 at t6 | result adds `try list` |
| `missing_corrective_forbidden` | missing_corrective | `t6` `[FORBIDDEN]` denial, no hint | 1 at t6 | result adds `use set_badge` |
| `missing_corrective_invalid` | missing_corrective | `t6` `[INVALID_INPUT]` denial, no hint | 1 at t6 | result adds `valid: a, b` |
| `dead_end_terminal` | dead_end | `t6` `run_command` `[NOT_FOUND]`, transcript ends | 1 at t6 | `t7` player `[OK]` |
| `dead_end_other_agent` | dead_end | `t6` player `[NOT_FOUND]`, `t7` gm `[OK]` | 1 at t6 | `t7` player `[OK]` |
| `dead_end_invalid_terminal` | dead_end | `t6` `run_command` `[INVALID_INPUT]`, ends | 1 at t6 | `t7` player `[OK]` |
| `loop_null_delta` | loop | `t6`, `t7` identical, null delta, equal `post_fp` | 1 at t7 | `t7` `post_fp` differs |
| `loop_zero_delta` | loop | `t6`, `t7` identical, all-zero delta object, equal `post_fp` | 1 at t7 | all-zero delta, `post_fp` differs |
| `loop_third_repeat` | loop | `t6`–`t8` identical, null delta, equal `post_fp` | 2 at t7, t8 | identical calls, `post_fp` increments |
| `ambiguity_stall_single` | ambiguity_stall | `t6` `[AMBIGUOUS]`, transcript ends | 1 at t6 | `t6` `[OK]` |
| `ambiguity_stall_repeat` | ambiguity_stall | `t6`, `t7` `[AMBIGUOUS]` | 2 at t6, t7 | `t6`, `t7` `[OK]` |
| `state_divergence_chain_break` | state_divergence | `t5` post `fp3`, `t6` pre `fp9` | 1 at t6 | `t6` pre `fp3` |
| `state_divergence_room_drift` | state_divergence | `t6` `manage_story` changes `rooms_before`/`rooms_after` | 1 at t6 | room sets equal |
| `state_divergence_world_read_drift` | state_divergence | `t6` `manage_world` action `list` changes the room set | 1 at t6 | `manage_world` action `create_room` changes it |

The eight lens counts are 2, 3, 3, 3, 3, 3, 2, 3. Every lens has at least two branches; every case
carries its own clean fixture. Case ids and `branch` keys
(`playtest-lib#computeLenses:<lens>:<branch>`) are unique.

## Steps

Each step is executable inside this card. Run the verification command un-piped and capture its exit
code.

1. **Measure the baseline.** Run `npm run test:holosuite-mutation`. Expected: exit 0,
   `catch_rate=1 (35/35)`, `stratum lens 5/5 ci95=[0.5655, 1]`, `controls=35/35`, `STATUS: CLEAN`.
2. **Author the red cases.** In `holosuite-mutation.ts`, extend `evidence()` with
   `mission.tool_catalog`, replace the five lens cases and the three `ORACLE_DERIVED` lens entries
   with the 22 cases of the branch table, and add the `branch` key to each. Do **not** change
   `computeLenses` yet. Run `npm --prefix holonovel run test:holosuite-mutation -- --json`.
   Expected: exit 0 (the tier is report-only), `status: "FAIL ..."` naming exactly the nine ids
   listed under "Red test", lens `caught: 13, seeded: 22`.
3. **De-tautologise the three lenses and refine loop.** In `playtest-lib.ts`, add and export
   `unrecoveredDefects(tx)`, `fingerprintBreaks(tx)`, `roomDrift(tx)`, `hallucinatedCalls(tx,
   catalog)`, `hasStateMovement(delta)`, and `WORLD_READ_ACTIONS`; rewrite the `hallucinated_tool`,
   `unrecovered_error`, `state_divergence`, and `loop` blocks of `computeLenses` to use them and to
   stop reading `oracle.mission.hallucinated_tools`, `oracle.unrecovered_detail`,
   `oracle.mission.persist_violations`, and `oracle.mission.unexplained_room_drift`. The
   `state_divergence` filter is: drift is legitimate only when the tool is a `WORLD_TOOLS` member
   and its action is not in `WORLD_READ_ACTIONS`. Run `npm --prefix holonovel run test:playtest-lib`.
   Expected: every case passes, including the updated `state_divergence` case (which now seeds a
   transcript chain break, not `persist_violations`) and new cases for the catalog-derived phantom,
   the transcript-derived unrecovered defect, and the zero-delta loop.
4. **Green the audit.** Run `npm run test:holosuite-mutation`. Expected: `catch_rate=1 (52/52)`,
   `composition=lens:22 lane:2 invariant:3 contract:25`, `stratum lens 22/22
   ci95=[0.8513, 1]`, `controls=52/52`, `STATUS: CLEAN`.
5. **Hand the raw catalog to the lens on live runs.** In `playtest.ts`, add `tool_catalog: catalog`
   to the `missionTelemetry` return and replace the duplicated `persists`/`roomDrift`/`errors`
   loops with the shared helpers (`unrecoveredDefects`, `fingerprintBreaks`, and `roomDrift`
   imported under an alias such as `roomDriftTurns`, because `missionTelemetry` already has a
   local `roomDrift` array), mapping the helper objects back onto the existing
   `unrecovered_detail`, `persist_violations`, and `unexplained_room_drift` shapes so
   `oracle.json` is unchanged. Run `npm --prefix holonovel run test:playtest-lib`, then
   `npm --prefix holonovel run test:holosuite-mutation` in the same step's terminal; expected:
   both green with the Step 4 numbers.
6. **Make the label and the self-test honest.** In `holosuite.ts`, export `LENS_MIN_CASES = 22` and
   `LENS_MAX_WIDTH = 0.15` from `holosuite-mutation.ts`, import them, and append `, under-powered`
   to the lens label only when `s.seeded < LENS_MIN_CASES` or `!s.ci95` or `s.ci95.width >
   LENS_MAX_WIDTH`. Update `claim_note` to "the lens stratum is 22 of 52". In
   `test-holosuite-evidence.ts`, change the seeded assertion to 52, the uncounted assertion to 2,
   the composition assertion to `lens 22 / lane 2 / invariant 3 / contract 25`, add
   `check(22, 22, 0.8513, 1, 0.1487)`, and add assertions that (a) no `stratum === "lens"` case is
   `derived: false`, (b) the 22 lens `branch` keys are unique, and (c) each of the eight
   deterministic lenses has at least two cases. Run
   `npm --prefix holonovel run test:holosuite-evidence`. Expected: all cases pass.
7. **Update the reader-facing surfaces.** In `holonovel/scripts/playtest/README.md`, replace the
   "five cases / under-powered" sentence with the conditional rule and the 22-of-52 reading. In
   `holonovel/DECISIONS.md`, add a dated `## Deterministic lens breadth, 2026-11-28` section
   recording the branch inventory, the three transcript-derived signals, the 22/52 composition,
   and the conditional label. In `ROADMAP.md`, retire the `## Deterministic lens breadth` section
   with the measured numbers and its closure. In `spec/audit/review-register.md`, amend F9's final
   sentence to record the 2026-11-28 breadth closure. Run `npm run check-registers`. Expected: pass.
8. **Run the full affected suite.** Run `npm --prefix holonovel run test:all`. Expected: 60/60
   commands pass.
9. **Run the card gate.** Run `npm run check:fast` un-piped. Expected: trailing `check:fast: PASS`.
10. **Write the AAR and close.** Write `aar.md` with the measured numbers, the red-to-green
    evidence, and the terminal token `LOOP PAUSED` with zero new action items. Add the dated
    `CHANGELOG.md` heading and bullets. Run `npm run session:close`. Expected: the fast suite passes,
    the AAR check passes, and one commit is created for the increment.

## Done-bar

- The lens stratum is 22 counted cases across all eight deterministic lenses, with at least two
  branches per lens and a clean control per branch; no `stratum === "lens"` case is `derived: false`.
- `npm run test:holosuite-mutation` reads `52/52`, lens `22/22` with Wilson width `0.1487`
  (`[0.8513, 1]`) and zero misses, `controls=52/52`, `STATUS: CLEAN`; the only uncounted cases are
  the two lane mutants.
- `hallucinated_tool`, `unrecovered_error`, and `state_divergence` derive from the transcript; the
  red test named the nine misses before the rewrite and the same cases pass after it.
- The printed lens label omits `under-powered` at 22/22 width 0.1487 and still adds it when the
  sample is smaller or the width is above 0.15.
- `test:playtest-lib`, `test:holosuite-evidence`, `test:holosuite-mutation`, `test:all`, and
  `npm run check:fast` are green.
- `ROADMAP.md` retires the section with the measured numbers; DECISIONS and the review register
  record the closure; `aar.md` ends `LOOP PAUSED` with zero new action items; one commit.

## Risks and case-against

| Risk | Mitigation |
|---|---|
| The 22 cases are data shapes over the same predicates, so the interval overstates independence | The plan says so; `claim_note` keeps the transcript/contract distinction and DECISIONS records that the interval is case-level. The roadmap bar is a case-count bar and is recorded as such. |
| De-tautologising duplicates the oracle's own computations and drifts | `unrecoveredDefects`, `fingerprintBreaks`, and `roomDrift` are extracted once in `playtest-lib.ts` and used by both `computeLenses` and `playtest.ts`. |
| A live run has no `tools/list` catalog, so `hallucinated_tool` goes silent | `missionTelemetry` already emits `hallucinated_tools: null` when `tools.json` is absent; the lens is silent in exactly the same case as today. |
| The new `manage_world` read-action drift branch fires on legitimate runs | It fires only when the room set actually changed on a `list`/`get` action; the clean control is a `create_room`, and `test:all` covers the lens. |
| The branch table cannot be authored to 22 without a code path per case | Each branch is a distinct transcript shape with an exact expected finding set; the red test proves the eight formerly tautological cases were missing before the rewrite. |
| Case-against: the honest alternative is a tenth lens or a spec change | Rejected: a tenth lens is a §8 change and is explicitly out of scope; the card's close condition is reachable without it. |
| Rollback | `git revert <sha>` restores the two libraries, the two runners, the two self-tests, the README, DECISIONS, the register, ROADMAP, and CHANGELOG in one step. Nothing generated consumes the numbers; the tier stays advisory. |

## Decisions

- **D1 — Target exactly 22 lens cases.** 21/21 has width 0.1546 and 22/22 has 0.1487, so 22 is the
  smallest zero-miss lens sample that meets the bar. *Reversible:* add or drop a branch case.
- **D2 — Branch inventory 2/3/3/3/3/3/2/3 across the eight deterministic lenses.** Every lens has
  at least two; the extra branches are where a second transcript shape is genuinely distinct
  (multiplicity, terminal vs. other-agent continuation, denial class, zero delta). *Reversible:*
  the table is data.
- **D3 — De-tautologise by handing the lens the raw snapshot, not a pre-computed delta.**
  `oracle.mission.tool_catalog` is the `tools/list` names; the lens performs the set difference.
  *Reversible:* the old field remains published for the report.
- **D4 — Single-source the three derivations in `playtest-lib.ts`.** The oracle and the lens call the
  same pure helpers; the published `oracle.json` fields keep their shapes. *Reversible:* inline the
  loops again.
- **D5 — Keep the two lane `ORACLE_DERIVED` cases declared and uncounted.** The card's close
  condition is lens-only; the lanes' tautology is a separate (future) item. *Reversible:* a later
  card applies the same treatment to the lanes.
- **D6 — The `under-powered` label is conditional on width and sample size, not the `lens` token.**
  `LENS_MIN_CASES = 22`, `LENS_MAX_WIDTH = 0.15`. *Reversible:* restore the unconditional label.
- **D7 — No §8 edit, no tenth lens, and `wrong_tool` stays a judgment lens.** The lens list and the
  spec's catch-rate paragraph already admit this work. *Reversible:* a future §8 increment can add a
  lens.
- **D8 — Retire the ROADMAP section at close with the measured numbers.** Its trigger fired on this
  `computeLenses` change. *Reversible:* restore the section from git.
- **D9 — Keep the tier advisory and report-only.** A blocking mutation audit invites tuning the
  mutants to the gate. *Reversible:* the gate manifest entry is one line.
- **D10 — One commit via `npm run session:close`.** The AAR is written before close; the close
  derives the subject from the CHANGELOG heading. *Reversible:* `git revert`.
