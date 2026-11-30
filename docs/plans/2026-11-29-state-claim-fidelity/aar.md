# AAR — state-claim fidelity programme

**Status:** COMPLETE — all nine increments and the programme close (T45–T47) are committed.

Programme plan: `plan.md`. Tasks: `tasks.md`.

This is a programme AAR: one section per increment, with a single terminal token at the end.

**Why the session stopped here.** The session completed the programme: I8 and the close ran in
this session. All nine increments are committed, the full gate is green, and no action item
remains open.

## Session performance

- **Outcome vs done bar (I0 at authoring).** Increment zero's bar was met at I0: REQ-196h and T802
  are present, indexed, and cross-referenced; `validate` reports 0 errors; `check:fast` is 52/52.
  The programme-level statement is in the final bullet below.
- **Scope adherence.** Increment zero is specification and bookkeeping only. One delta from the
  plan: the evidence-linkage baseline gains a temporary `server-drill` row for REQ-196h/T802
  because the automated test lands in increment one; the plan names that row and its removal.
- **Verification quality.** Baseline recorded before the first edit: `check:fast` 52/52,
  `test:all` 60/60, status 43 unpushed. Increment zero evidence: `validate` 0 errors,
  `check-req-index --write` 1333 rows, G7 regeneration and check green, `check:fast` 52/52.
- **Rework.** None beyond the planned dependency (the temporary linkage row).
- **Cost and effort.** Baseline gates: `test:all` 186s wall clock; `check:fast` about 4 min.
- **Planning-phase intervention.** The user approved all nine increments in one ruling and asked
  for unattended completion; no mid-execution review.
- **User intervention.** One: "execute plan. i'll be away from the computer, so complete all
  increments without my review."
- **Gate enforcement.** The plan-gate commit interception did not block the I0 commit; the
  mark-build marker succeeded only after the cold report hash was bound. Recorded as
  `enforcement: advisory` for this session.
- **Increment I1 gates.** `check:fast` 52/52 (with the G7 attestation regenerated and the
  index-line anchors repaired: 12 anchors at −75, five at +1); `test:all` 61/61 (60 baseline
  plus `test:scene-transition`); `validate` 0 errors, 322 warnings.
- **Increment I2 gates.** `check:fast` 52/52 PASS; `test:all` 62/62 (61 baseline plus
  `test:claim-classes`). The index.ts edits moved holosuite predicate anchors: ten at +52,
  five at +2, one at +55; repaired with `refresh-predicates --offset`, and the G7 attestation
  regenerated.
- **Increment I2 baseline.** `check:fast` 52/52 PASS; `test:all` 61/61 (186.8 s).
- **Increment I2 verification.** `test:claim-classes` 5/5 (274 declarations, 41 tools: novel 141,
  server 41, session 12, none 80; unclassified 0); `test:fate` 8/8; `test:appendix-w` 19/19
  (W.5 30 rows, W.6 6 rows, W.7 10 rows); `check-tool-definitions-sync` in sync (37 tools).
- **Increment I3 baseline.** `check:fast` 52/52 PASS; `test:all` 62/62 (188.0 s).
- **Increment I3 gates.** `check:fast` 52/52 PASS after regenerating the G7 attestation;
  `test:all` 62/62 (187.8 s); `test:narrative` 88/88; `test:appendix-w` 19/19 (W.6 11 rows);
  `check-tool-definitions-sync` in sync (37 tools; no description changed).
- **Increment I3 verification.** Red first: `test:narrative` failed by name on 2 rows —
  `throw renders the resolved target` (`got: [OK] You throw the silver coin at ferryman.`) and
  `give to an absent NPC keeps the item and claims no transfer`
  (`got: [WARNING] You offer the sword to cellarkeeper.`). After the rewrite both rows pass and
  W.6 grew from 6 to 11 rows.
- **Increment I4 baseline.** `check:fast` 52/52 PASS; `test:all` 62/62 (188.6 s).
- **Increment I4 gates.** `check:fast` 52/52 PASS after regenerating the G7 attestation;
  `test:all` 62/62 (190.5 s). The `index.ts` edits moved holosuite predicate anchors: nine at
  +10 and three at +5; repaired with `refresh-predicates --offset`, and the G7 attestation
  regenerated.
- **Increment I4 verification.** Red first: `test:workflow` failed by name on 2 rows —
  `recording a story entry without a turn handle refuses` (`got: [OK] Story entry #0 recorded`)
  and `an unrecorded turn surfaces at close and the close still succeeds`
  (`got: [OK] narrative_orientation: ...`). After the fix `test:workflow` 38/38;
  `test:surface-guards` 15/15; `test:appendix-w` 19/19 (W.6 12 rows); `test:output-contracts`
  596/596; `test:backfill` 129/129; `test:limits` 32/32; `test:narrative` 88/88;
  `check-tool-definitions-sync` regenerated (37 tools); `surface-budget` full 30,303 / standard
  26,316 / small 1,180 tokens.
- **Increment I5 baseline.** `check:fast` 52/52 PASS; `test:all` 62/62 (190.4 s).
- **Increment I5 gates.** `check:fast` 52/52 PASS after regenerating the G7 attestation and
  repathing one holosuite anchor at +44 in `ruleset-surface.ts`; `test:all` 62/62 (193.0 s).
- **Increment I5 verification.** Red row named failure → `test:ruleset-gates` 30/30;
  `test:claim-classes` 5/5 (274 declarations; every read kind through the surface);
  `test:appendix-w` 20/20 (W.6 12 rows, W.7 10 rows, W.8 3 rows); `test:workflow` 38/38;
  `check-tool-definitions-sync` in sync (37 tools; no description changed).
- **Increment I6 baseline.** `check:fast` 52/52 PASS; `test:all` 62/62 (190.5 s).
- **Increment I6 gates.** `check:fast` 52/52 PASS after a +31 repath of 14 holosuite anchors in
  `holonovel/src/index.ts` and a G7 attestation regeneration; `test:all` 62/62 (192.4 s);
  `test:workflow` 40/40; `test:appendix-w` 20/20 (W.6 14 rows, W.7 10 rows, W.8 3 rows);
  `check-tool-definitions-sync` not run because no tool description changed.
- **Increment I6 verification.** Red first: `test:workflow` 39/40 with
  `FAIL T802/REQ-196h: a firing pacing window persists the advanced faction clock: expected to
  contain "\"clock\": 1", got: … "clock": 0`. After the fix the clock row passes and the
  suggestion/no-refire row asserts one `pacing-autonomy` audit entry and a clock of 1 after two
  post-restart briefings.
- **Increment I7 baseline.** `check:fast` 52/52 PASS; `test:all` 62/62 (197.6 s).
- **Increment I7 gates.** `check:fast` 52/52 PASS after regenerating the tool definitions,
  re-recording the surface budget, and repathing three `holonovel/src/core/state.ts` predicate
  anchors at +27 with a current G7 attestation; `test:all` 62/62 (197.3 s);
  `test:output-contracts` 598/598; `test:workflow` 41/41; `check-tool-definitions-sync` in sync
  (37 tools, 128,241 bytes); `surface-budget` full 30,306 / standard 26,320 / small 1,180 tokens.
- **Increment I7 verification.** Red first: `test:output-contracts` 596 passed, 1 failed with
  `FAIL T8 undo names the reversed mutation: expected to contain "set_scene_state" but got:`.
  The first expectation named the pre-I1 mutation key; the settled row asserts the live
  `scene-transition` key and that a `set_badge` entry is not named, so it failed on the pre-fix
  `[OK] Undo successful.` reply. The close row passed before the edit because the recap already
  carried `[uncommitted-roll]` (F8); it remains as the regression guard.

- **Increment I8 baseline.** `check:fast` 52/52 PASS; `test:all` 62/62 (197.3 s).
- **Increment I8 gates.** `check:fast` 52/52 PASS; `check-roadmap` green (2 sections, the new
  extended-tier item and `## Non-goals`); `check-gate-table` unchanged and green; no runtime, spec,
  or tool-surface edit.
- **Programme close — T45 gates.** `npm run check` PASS (0 errors, 324 warnings); `npm run
  test:all` 62/62 (190.2 s); `npm run check:conformance` PASS (0 bundle-dependent REQs). Against
  the increment-zero baseline (`check:fast` 52/52, `test:all` 60/60), `test:all` improved by two
  harnesses (I1 `test:scene-transition`, I2 `test:claim-classes`); against the handoff baseline
  (52/52, 62/62) both are equal. `validate` warnings rose 322 → 324 over the programme, entirely
  proofreading warnings from the I3/I4 spec prose; errors stayed at 0.
- **Outcome vs done bar (programme).** Every §8 item holds: REQ-196h/T802 present and indexed;
  274 declared claim classes with 0 unclassified; W.5–W.8 green (W.5 30 rows, W.6 14, W.7 10,
  W.8 3); `check` and `test:all` green; AAR pauses with zero action items. Nine increments.
  **Commit-count deviation:** ten commits, not the planned nine — the work order required I8's
  intermediate commit (`d192261`) before the close commit (`session:close`), so the final
  increment carries two commits; both share the I8 subject because the existing CHANGELOG heading
  wins.
- **Planning-phase intervention (programme).** One: the user approved all nine increments in one
  ruling and asked for unattended completion; this session's work order repeated that approval for
  I8 and the close. No re-plan and no mid-execution review.
- **User intervention (this session).** One: the handoff work order (read the plan, tasks, AAR,
  gate stamp, then I8 and T45–T47). No correction or redirection during execution.

## Increment log

| Increment | State | Evidence |
|---|---|---|
| I0 — contract | committed | `validate` 0 errors; `check:fast` 52/52 |
| I1 — scene transition | committed | red test 3 failures → 6/6; W.6 6/6; mutation checks fail by name |
| I2 — claim classes and base | committed | completeness test 5/5; W.7 10/10; Fate no-op refuses; mutation checks fail by name |
| I3 — narrative intents | committed | red 2 rows → 4/4; W.6 6 → 11 rows; `test:narrative` 88/88 |
| I4 — turn coupling | committed | red 2 rows → `test:workflow` 38/38; W.6 11 → 12 rows |
| I5 — package claims | committed | red row → `test:ruleset-gates` 30/30; W.8 3/3; `test:claim-classes` 5/5 |
| I6 — pacing commit | committed | red row → `test:workflow` 40/40; W.6 12 → 14 rows; `test:all` 62/62 |
| I7 — observability | committed | red T8 row → `test:output-contracts` 598/598; close row 41/41; `test:all` 62/62 |
| I8 — extended-tier roadmap | committed | roadmap contract bullet; `check-roadmap` green; no runtime change |

## Increment I1 — scene transition

**Bar met.** The red test failed by name on the pre-fix tree and passed after; W.6 is green;
both mutations failed by name; `test:all` is 61/61.

- **Red test (pre-fix `b5ab893`).** `test-scene-transition` exited 1 with three named failures:
  `FAIL T802 W6.2 ...: scene panels: expected {"description":"Old Hall",...}, got
  {"description":"Scene B",...}`; `FAIL T802 W6.3 ...` with the same shape; and
  `FAIL T802 W6.1 ...: set_scene_state audit entries in the save: expected 2, got 1`.
- **Post-fix.** `test-scene-transition` 6/6; `test:appendix-w` 18/18 with `W.6: 6 rows, 2
  refusals`; W.5 still 30 rows.
- **Mutation A (validation behind apply).** Removing the pre-apply scene-type and waypoint
  refusals made `test:appendix-w` fail with `FAIL R6 ...: W6.2: expected ERROR NOT_FOUND, got OK
  — [OK] Scene set: Scene B`. Restored.
- **Mutation B (audit after save).** Moving `audit("set_scene_state")` after `saveNovel` made
  `test:appendix-w` fail with `FAIL R6 ...: W6.1: audit predicate
  'audit:set_scene_state=The Sunlit Hall' failed against the action's save`. Restored.
- **Structure.** `holonovel/src/core/scene-transition.ts` now owns build/apply/render; `apply`
  writes scene panels only, and index.ts keeps the transition side effects in their existing
  order. The temporary REQ-196h/T802 linkage-baseline row is removed; the scene test titles
  carry T802, so the linkage check reports 0 unbaselined findings.

## Increment I2 — claim classes and base capabilities

**Bar met.** The completeness test fails by name when one declaration is removed and when a
live action is added; W.7 is green; the Fate no-op refuses; the mutation check bites.

- **T16 existing-check discovery.** Searched `scripts/action-conflicts.ts`,
  `scripts/check-traceability.ts`, `holonovel/scripts/test-appendix-w.ts`, and
  `holonovel/scripts/test-tool-surface.ts`. None covers a host action's claim class.
  `action-conflicts` covers action-contract conflicts, `check-traceability` covers register
  drift, `test-tool-surface` covers catalog projection and profiles, and `test-appendix-w`'s
  W.5 completeness reads the parser catalog's `stateClaiming` flag — a different surface
  (parser verbs, not host actions). The W.5 reader is reused for W.7, but no existing gate
  covers this finding class, so the new gate is not a duplicate.
- **T17 dry run.** Live schemas expose 41 tools and 267 action values across 34
  action-discriminated tools, plus 7 tool-level entries with no action parameter: 274
  declarations. This exceeds the plan's 120-entry stop-and-ask, so the run stopped and asked.
  The user ruled **per action, 274 entries**; the declaration is authoritative and
  `spec/audit/claim-class-baseline.json` holds no exceptions.
- **T18 declaration.** `holonovel/src/core/claim-classes.ts` declares `novel`, `server`,
  `session`, and `none` per key, with `claimClassFor`, `claimClassCounts`, the six-kind
  ruleset map (`lookup`/`search`/`info`/`table`/`roll` → none, `create` → server), and the
  separate drain claim `novel` (condition C-1). `spec_health.claim_classes` reports
  `{novel 141, server 41, session 12, none 80, unclassified 0}`.
- **T19 completeness.** `test:claim-classes` enumerates live schemas through the engine
  façade. Removing `manage_scene.oracle` failed with
  `undeclared host action(s): manage_scene.oracle`; adding a simulated `simulated` action
  failed with `undeclared host action(s): manage_scene.simulated` (275 entries). Both restored.
- **T20 Fate no-op.** `fate_stress (op: mark)` now refuses before the zero-entry is created:
  `[ERROR] [INVALID_INPUT] fate_stress mark requires a track (physical, mental) or a
  consequence (mild, moderate, severe).` The new `test-fate` row asserts the entity's stress
  entry is absent from `op: list` after the refusal.
- **T21 W.7.** Ten rows across Fate (4), Ironsworn (3), and Forged (3):
  `W.7: 10 rows, 2 refusals`. Row W7.1 asserts the reply reports the committed total (1 + 2 =
  3), so echoing the input fails. Mutation check: changing the Fate stress reply to
  `${args.shifts}` made the harness fail with
  `W7.1: state predicate 'reply=physical 3' failed — [OK] Stress on 'pc_1': physical 2, ...`.
  Restored.
- **Delta found by W.7.** W.7's audit predicate reads the action's own save. Twenty-two base
  capability mutation sites called `state.recordMutation` (which saves) and then `audit`, so
  the audit entry landed after the save. Each now calls `state.saveNovel` after the audit,
  committing the entry before the reply. This is the exact F9 shape the contract names, found
  by the fixture rather than assumed away.

## Increment I3 — narrative-intent verbs

**Bar met.** The absent-NPC case no longer claims a transfer; the resolved-target reply is
asserted; W.6 grew from 6 to 11 rows and is green; `test:narrative` passes.

- **Red first.** `test:narrative` was extended before the implementation and failed by name:
  `FAIL T365/REQ-320: throw renders the resolved target, not the command text: expected to
  contain "Ferryman Kael", got: [OK] You throw the silver coin at ferryman.` and
  `FAIL T365/REQ-320: give to an absent NPC keeps the item and claims no transfer: expected to
  contain "not here", got: [WARNING] You offer the sword to cellarkeeper.` After the rewrite:
  88/88.
- **Structure.** `resolveNarrativeIntent` reads the Novel, active entity, and room and returns
  the resolved actor, target, thing, topic, and room without mutating. `applyNarrativeIntent`
  performs the give/throw transfers and records the intent; `renderNarrativeIntent` renders the
  reply from `target.name`, so a partial query reports the NPC's committed name. The handler is
  resolve → apply/intent → audit → save → render. `parser.ts` is untouched; the interception
  remains at `world-model.ts:559`.
- **Behaviour.** `give` to an absent NPC keeps the item and replies
  `<name> is not here. The <thing> stays with you.` with `[WARNING]`; `throw` now names the
  resolved NPC instead of the command text. `show`/`ask`/`tell` render the resolved name.
- **W.6.** Five new rows (W6.7–W6.11) cover give, throw, show, ask, and tell. The state
  predicate vocabulary gained `inventory`, `not inventory`, `thing[...].<field>`, and `reply=`,
  and the harness row-count assertion moved from 6 to 11.
- **Intent persistence (discovered).** `player_intents` is an in-memory surface: it is declared
  nowhere on `NovelState` and `novelToJSON` does not serialize it, so a save/reload drops it.
  W.6 therefore asserts the reply, the committed inventory/thing, and the committed audit entry,
  not the intent from the save; `test:narrative` asserts the in-process GM briefing instead.
  Persisting it would be a new Novel property group and a save-format change, both out of the
  plan's scope (finding F5).
- **Conditions.** C-1 (the create tool's `server` claim and the drain's `novel` claim are counted
  separately) and C-2 (the AAR's Session performance section is present from the first commit)
  remain open and carry to I4 and later increments.

## Increment I4 — turn and story-record coupling

**Bar met.** Recording without a handle refuses; a taken turn leaves an open marker that the
close reports as a warning; the handle is consumed on success and a reused handle refuses;
REQ-574 and T667 state the required-handle contract; no existing workflow test regressed; W.6
grew to 12 rows and stays green.

- **Red first.** `test:workflow` was extended before the implementation and failed by name:
  `FAIL T667/REQ-574: recording a story entry without a turn handle refuses: expected to contain
  "[STATE_CONFLICT]", got: [OK] Story entry #0 recorded (moment).` and `FAIL T667/REQ-574: an
  unrecorded turn surfaces at close and the close still succeeds: expected to contain
  "[unrecorded-turn]", got: [OK] narrative_orientation: ...`. After the fix: 38/38.
- **Structure.** `take_turn` already minted into the process-scoped `turnHandles` map, so an
  unconsumed handle is the open-turn marker; no new persisted surface was added. `manage_story
  (action: record)` now refuses an absent handle before touching the journal, refuses an unknown
  or reused handle, and deletes the handle only after the record commits. The recap renders
  `[unrecorded-turn]` with the open count; `close_session` shares that recap, so the close warns
  and still succeeds. A restart starts with an empty map, so there is no open turn to report.
- **W.6.** Row W6.12 asserts that a record without a handle refuses with `journal.length=0`; the
  predicate vocabulary gained `journal.length`, and the harness row count moved 11 → 12.
- **Delta outside the plan's file list.** Requiring the handle invalidated the old
  "recording without it still works" expectation at 22 live story-record call sites. The plan
  named `test-surface-guards`, `test-narrative`, and `test-output-contracts`; the mechanical
  consequence also reached `test-backfill` and `test-limits`. Each harness gained a small
  `storyRecord` helper that mints a handle through `take_turn` before recording, so tests that
  are not about turns stay focused; the plan's file list is not exhaustive for trigger-path
  callers.
- **Conditions.** C-1 (the create tool's `server` claim and the drain's `novel` claim counted
  separately) and C-2 (the AAR's Session performance section present from the first commit)
  remain open and carry to I5 and later increments.

## Increment I5 — package claim class and committed-entity reporting

**Bar met.** The create reply is rendered from the stored roster entry, so a static default that
overlays a grant is reported once at its stored value; W.8 is green; the class-derivation test
covers all five read kinds plus create; the red row is green; no existing ruleset test regressed.

- **Red first.** `test-ruleset-gates` gained a live declared-create row before the fix and failed
  by name: `FAIL T802/REQ-196h: a declared create reports the stored grant, not the input: reply
  echoes the input grant instead of the stored default: [OK] Hero created: Grit
  (roster://hero_01). Grit +5, Nerve +2. Grit 3, Harm 0/6.` The fixture grants `Grit: 5` and
  declares the static default `Grit: 3`; the host overlays static stats, so the stored entry is
  Grit 3 while the pre-fix reply echoed both values. After the fix: `test:ruleset-gates` 30/30.
- **Structure.** `StateManager.getRosterEntry(id)` reads back the committed entry without
  changing `createRosterEntity`'s return contract at its two other call sites. The drain keeps
  its order — compute → create → audit → clear → save — then renders via
  `renderDeclaredCreateReply(declaration, wf, entry)`, which walks the entry's stored stats:
  a label-only choice renders `<Step>: <label>`, a static key renders `<key> <value>`, and a
  grant-only key keeps `<key> +<value>`.
- **Claim class.** `ruleset-surface.ts` exports `packageToolClaimClass(kind)` (the five read
  kinds → `none`, `create` → `server`) and `packageDrainClaimClass()` (`novel`), and exposes
  both through the `RulesetSurface` object. `test:claim-classes` now asserts every read kind
  through the surface and keeps the drain claim separate (C-1); the host action count is
  unchanged at 274, so the suite stays 5/5.
- **W.8.** Three rows against the committed tin-lanterns package: the full `create_delver` drain
  asserts the stored Grit/Nerve/Wits, the static `Harm 0/6`, the label-only Knack, and the
  `create_character` audit entry in the action's own save; cancel leaves no roster entry; a
  post-drain `respond` refuses `[STATE_CONFLICT]` without disturbing the created entry. W.8 boots
  its own data directory so the ruleset-free W.1–W.7 fixture is not widened.
- **Observation.** The declared-create path has no numeric clamp; the observable coercion is the
  static-stat overlay, which the red row exercises. Recorded as F6.
- **Conditions.** C-1 (the create tool's `server` claim and the drain's `novel` claim counted
  separately) is asserted by the surface derivation; C-2 (the AAR's Session performance section
  present from the first commit) remains satisfied. Both carry to I6 and later increments.

## Increment I6 — temporal commit for pacing autonomy

**Bar met.** A firing window leaves persisted clocks and suggestions; a restart does not re-fire
the same window; the briefing still reports the movement it committed; W.6 is green; no existing
workflow test regressed.

- **Red first.** `test:workflow` gained two rows before the fix. The clock row failed by name:
  `FAIL T802/REQ-196h: a firing pacing window persists the advanced faction clock: expected to
  contain "\"clock\": 1", got: … "clock": 0`. The suggestion row passed pre-fix (see F7).
  After the fix: 40/40.
- **Structure.** `triggerPacingAutonomy` now builds a `PacingAutonomyPlan` (faction ids, goal
  suggestions, suppressed overlaps) without mutating; `commitPacingAutonomy` applies it, writes
  the `pacing-autonomy` and `faction-npc-coordination` audit entries, and sets the persisted
  fired marker and counter. The mutating briefing path commits the plan and calls
  `state.saveNovel` before any section renders, so the response reports stored state and a
  restart seeds `pacingSession` from `pacing_autonomy_fired=true`. The once-per-window guard is
  unchanged: the builder returns null when the session fired.
- **Why the red row suppresses the suggestion.** The NPC goal overlaps the faction goal
  (`flood the harbor`), so the World in Motion section is empty. The section's own mutating save
  (`holonovel/src/index.ts:14537`) had been persisting the whole in-memory Novel whenever a
  suggestion existed, masking the defect; with no suggestion, nothing saved the advanced clock
  (F7). The fix saves at the autonomy commit instead of relying on a later section.
- **W.6.** Two rows. W6.13 fires a one-call window with a suppressed suggestion, restarts, and
  asserts `faction["W6 Tide"].clock=1`, `pacing.fired=true`, and the committed
  `audit:pacing-autonomy`. W6.14 keeps a suggestion, restarts, renders a second briefing, and
  asserts the clock stays 1 and the suggestion count is 1. The harness gained the
  `badge_briefing()` and `restart()` directives, the `faction`, `pacing`, and `suggestion`
  predicates, and a W.6-owned data directory booted with `TTRPG_PACING_WINDOW=1`; W.6 is 14
  rows.
- **Conditions.** C-1 (the create tool's `server` claim and the drain's `novel` claim counted
  separately) remains asserted by the package-surface derivation; C-2 (the AAR's Session
  performance section present from the first commit) remains satisfied. Both carry to I7 and
  later increments.

## Increment I7 — observability polish

**Bar met.** Undo names the undone mutation; the close lists uncommitted rolls; no output-contract
or workflow row regresses; `check:fast` 52/52 and `test:all` 62/62.

- **Red first.** The `test:output-contracts` T8 row failed on the pre-fix tree:
  `FAIL T8 undo names the reversed mutation: expected to contain "set_scene_state" but got:`
  (596 passed, 1 failed). The first expectation named the pre-I1 mutation key; the settled row
  asserts the live `scene-transition` key and adds a negative check that `set_badge` is not named.
  Pre-fix the reply was only `[OK] Undo successful.`; post-fix `test:output-contracts` is 598/598.
- **Close row.** The `test:workflow` row fires an oracle roll, then closes and asserts
  `[uncommitted-roll]` and `has no following state write`. It passed before the edit because the
  recap has carried the marker since REQ-404 and `close_session` shares the recap (F8), so it is a
  regression guard rather than a behavior change (the I6 suggestion row had the same shape).
- **Structure.** `StateManager.snapshot` stamps the clone with `_snapshot_audit_len`; `undo` reads
  the first non-bracketed audit tool at or after that index, so the badge switches and
  `[session-boundary]` entries that follow the mutation cannot shadow it. The redo snapshot
  carries `_undone_tool` forward. The reply is `[OK] Undo successful.` followed by
  `Reversed: <tool>.` (and `Re-applied:` on redo); keeping the status line first preserves the
  golden transcripts' prefix assertions while naming the mutation.
- **Assertion homes.** The undo label lives in `test-output-contracts` because it is a
  text-shape contract; the close marker lives in `test-workflow` because it is behavioral
  (a roll is created, then the session is closed).
- **Surface.** `manage_history`'s description no longer claims the response reports no diff, so
  the tool-definition sequence ran: `tool-definitions.json` regenerated (37 tools) and the
  surface budget re-recorded (full 30,306 / standard 26,320 / small 1,180); the `DECISIONS.md`
  header carries the new counts.
- **Anchors.** The `state.ts` edits added 27 lines; three holosuite predicate anchors repathed
  +27 and the G7 attestation regenerated current. No spec file changed, so no fixture changelog
  bump and no reassembly delta.
- **Conditions.** C-1 (the create tool's `server` claim and the drain's `novel` claim counted
  separately) remains asserted by the package-surface derivation; C-2 (the AAR's Session
  performance section present from the first commit) remains satisfied. Both carry to the
  programme close.

## Increment I8 — extended-verb contract, deferred

**Bar met.** `check-roadmap` passes; the entry cites REQ-196h and REQ-283b; no runtime change.

- **Roadmap entry.** `ROADMAP.md` gains `## Extended parser verb tier (P2)`: the tier is built only
  once every package-declared verb declares `stateClaiming` and carries a typed effect, and the
  W.5 completeness check extends to package verbs, with one agreement row or a recorded exception
  per state-claiming package verb.
- **No runtime or spec delta.** `verbCatalog().extended` remains `[]`; no REQ, fixture, tool
  definition, or surface-budget change. W.5's completeness loop still reads the parser catalog
  only, which is the deferral the entry records.
- **Verification.** `check-roadmap` green (2 sections); `check-gate-table` green and unchanged;
  `check:fast` 52/52 PASS; commit `d192261`.

## Programme close — T45–T47

| Gate | Token | Verdict |
|---|---|---|
| plan gate (stamp `053f3da2`, fresh, standard) | `verdict: passed` | passed |
| independent-review (cold report `afe490fb`, 5 stages) | passed | passed |
| build-review | not loaded this session | not run — see Invocation audit |
| spec-review | no spec delta in I8 | n/a |
| proofread (inside `validate`) | 0 errors, 324 warnings | passed |
| full `check` | `check: PASS` | passed |
| `test:all` | 62 passed, 0 failed (190.2 s) | passed |
| `check:conformance` | `PASS: no bundle-dependent REQs` | passed |

- **T45.** `npm run check` PASS (0 errors, 324 warnings); `npm run test:all` 62/62 (190.2 s);
  `npm run check:conformance` PASS (0 bundle-dependent REQs). The gate stamp was re-verified at
  session start (hash `053f3da2…`, cold report `afe490fb…`, expiry still future).
- **T46.** This AAR is rewritten to the paused state: every finding below carries a terminal
  disposition, both programme conditions (C-1, C-2) are closed, and the `## Changelog entry`
  block carries the I8 commit.
- **T47.** `npm run session:close -- --increment 2026-11-29-state-claim-fidelity` commits the
  close; the subject derives from the `CHANGELOG.md` heading and the fast gate runs inside it.

## Findings

| ID | Finding | Disposition |
|---|---|---|
| F1 | The programme's six-to-seven-session cost cannot be compressed into one unattended session without dropping verification bars. | Record-and-closed 2026-11-30: the programme shipped one increment per session and the estimate held; no verification bar was dropped. |
| F2 | REQ-196h/T802 needs a temporary evidence-linkage row until the I1 test lands. | Resolved in I1: the row is removed and the scene test titles carry T802. |
| F3 | The live action list is 274 entries, above the plan's 120-entry stop-and-ask. | Resolved by user ruling in I2: per action, 274 entries, recorded in the decisions file. |
| F4 | Twenty-two base-capability mutations audited after `recordMutation`'s save, so the audit entry was not in the action's own save. | Resolved in I2: explicit `saveNovel` after each audit; W.7 R7 is green. |
| F5 | `player_intents` is in-memory only (`NovelState` does not declare it and `novelToJSON` omits it), so an intent does not survive save/reload. | Record-and-closed 2026-11-30: persisting it needs a new property group and a save-format change, both out of scope; W.6 asserts the reply and committed inventory, and `test:narrative` asserts the in-process briefing. |
| F6 | The declared-create path has no numeric clamp; the only coercion is the static-stat overlay, which can override a grant. | Record-and-closed 2026-11-30: no plan delta adds a clamp; the red row and W.8 exercise the overlay, so the reply is asserted against the stored entry. |
| F7 | The World in Motion section's mutating render saved the whole Novel, so a firing pacing window was persisted only when it added a suggestion; the clock-only case lost its advance. | Resolved in I6: the autonomy commit saves before rendering, and the red row uses a suppressed suggestion so the ordering is observable. |
| F8 | The recap already surfaced `[uncommitted-roll]` and `close_session` shares the recap, so I7's close assertion was green before any edit. | Record-and-closed 2026-11-30: the row stays as a regression guard; the increment's code change is the undo/redo label. Do not "fix" it again. |
| F9 | `validate` proofreading warnings rose 322 → 324 over the programme (errors stayed 0). | Record-and-closed 2026-11-30 (P3): new spec prose in I3/I4; no gate failed and no finding is actionable. |

## Conditions

- **C-1 — the create tool's `server` claim and the drain's `novel` claim are counted separately.**
  Closed at the programme close: asserted by the I5 package-surface derivation and by
  `test:claim-classes` (5/5, 274 declarations, unclassified 0).
- **C-2 — the AAR's Session performance section is present from the first commit.** Closed at the
  programme close: the section has been present since I0 and `check-aar-performance` is green.

## Invocation audit

| Expected | Loaded | Verdict |
|---|---|---|
| `programming-orchestrator` | no | n/a — the programme plan and increment routing were already approved and gated before this session |
| `build-review` | no | miss — recorded as SK-43 |
| `changelog-before-commit` | no | miss — the gap is already recorded as SK-1/SK-3; no duplicate row appended |
| `after-action-report` | yes | routed |

Invocation: 4 expected, 1 loaded, 2 misses.

## Changelog entry

**Title:** State-claim fidelity I8: extended-verb contract deferred

**Summary:** The extended parser verb tier stays unbuilt, and `ROADMAP.md` now carries the
contract the tier must satisfy before it is built.

- Schedule the extended parser verb tier with its admission contract: every package-declared verb
  declares `stateClaiming` and carries a typed effect, and the W.5 completeness check extends to
  package verbs (REQ-196h, REQ-283b)
- No runtime, spec, or tool-surface change: `verbCatalog().extended` remains empty until that
  contract holds

LOOP PAUSED

