# After-action report — world clock

AAR: SUCCESS — a Novel now carries an in-world clock (epoch, elapsed minutes, named periods,
derived date/time/period), `manage_world (action: advance_time, minutes)` is its one deterministic
advance, `scene_time_of_day` is derived rather than authored, countdowns can carry an immutable
due stamp, and the save format is 3 with a version-2 branch that keeps the audit log.

## 1. What was supposed to happen

Plan `docs/plans/2026-11-30-world-clock-v3/plan.md` (sha256 `10dd42be…`, standard depth, passed
plan-review after two refused predecessors). One increment, one commit: a §7.7 `Clock` property
group, one deterministic advance action, derived `time_of_day`, dated countdowns, save format 3
with a rehearsed version-2 migration, and T810–T812.

## 2. What happened

| Phase | Evidence |
|---|---|
| 1 Baseline | `npm run check:fast` → 53 passed, 0 failed at HEAD `d6d3a35` |
| 2 Red tests | T810/T811 in `test-persistence-guardrails` and T810/T812 in `test-output-contracts`; failed at the schema (`manage_world` action `time`) and at the unmigrated v2 save |
| 3 Model | `NovelClock`, `DEFAULT_CLOCK_PERIODS`, `defaultClock`, `clockFromJSON`, `deriveClock`, `formatClock` in `world/model.ts`; default stamp verified `2000-01-01 08:00 morning` |
| 4 State | clock field, both load seams, serialization, countdown due fields, version-2 branch, `NOVEL_FORMAT_VERSION = 3`; line-neutral edits kept anchor `state.ts:3022` |
| 5 Surface | `time` / `advance_time` cases, `minutes` schema, registry, claim class, context-audit row; description under the 1,000-byte budget |
| 6 Scene | derived `time_of_day`, scene-resource `calendar_date`/`clock_minute`, dated countdown, briefing `**Time:**` line |
| 7 Anchors | `npm run check-anchors` → `predicates current` |
| 8–9 Harness | persistence 33/33; output-contracts 598/598 |
| 10 Fixtures | W6.1–W6.3 expectations → `morning`; `test:appendix-w` 21/21, `test:scene-transition` 6/6, `test:backfill` 129/129 |
| 11–14 Spec | §5.36 (REQ-663–666), amendments, `Clock` property row (42 groups), glossary, Appendix E/F, phase-map 36; `validate` 0 errors; req index 1344 rows |
| 15–23 Regeneration | tool definitions, surface budget (248 canonical / 30,457 full / 26,470 standard / 1,180 small), replay, context audit, disambiguation, G7, starter v3 night clock, spec copy, roadmap |
| 24–27 Gates | `build-order` regenerated fingerprints and ran the full check; `check:fast` PASS; `test:all` PASS; blast radius PASS |
| 28 Close | this AAR; one local commit over the plan's files |

Gate evidence: `check:fast` 53/53 PASS · `test:all` 63 passed, 0 failed · `validate` 0 errors
(337 warnings, all pre-existing proofreading classes) · `check-anchors` current · blast radius
PASS.

## 3. What went right

- The deep-review finding was real and rehearsed: the old migration treated every stored version
  below the constant as version 1, so bumping to 3 would have erased every version-2 audit log.
  The explicit `stored >= 2` branch plus T811 keeps two audit entries through the load.
- The red-first order was honest: the action was refused at the schema and the v2 save migrated
  to the old version 2 before the change.
- Line-neutral edits held every static anchor. The only added line is after the last `index.ts`
  anchor, and `check-anchors` passed on the first check.
- T812 exercises a *different* object: another countdown's creation, a clock advance, and a
  third countdown's removal must leave the first due stamp fixed. The test discriminates a
  due-stamp computed on read from one stored at creation.

## 4. What went wrong

- **Parameter name.** The step text said `clock_minutes`; REQ-664 names `minutes`. The
  implementation uses `minutes` so spec and tool surface agree; `tasks.md` records the delta.
- **Snapshot helper.** The plan said `novelSnapshot()`, which the tool context does not expose to
  `world-crud.ts`; `worldSnapshot()` is the module's equivalent (it calls `novelSnapshot()`).
- **Test API moves.** `manage_novel (action: export|checkpoint_set|checkpoint_restore)` are
  retired aliases that name `manage_archive`. The tests use `manage_archive`, as the runtime
  requires.
- **Scene-set refresh.** REQ-665 requires the stored period after every scene set as well as
  every advance and load. The refresh is a same-line append after `applySceneTransition` so the
  anchor does not move.
- **Build-order ordering.** The plan runs `build-order` (step 24) before `aar.md` (step 28), but
  the full check's strict `check-loop-artifacts` requires the AAR. This AAR was written before
  step 24 to satisfy the gate; the plan delta is recorded in `tasks.md`.
- **Foreign in-flight increment.** `docs/plans/2026-11-30-lore-activation-predicates/` is an
  untracked increment from a concurrent claim with no `aar.md`. The strict full check names it;
  the commit is scoped to this plan's files so it is never staged.

## 5. Session performance

- **Outcome vs done bar.** Every clause holds: the clock survives save, export, clone, and
  checkpoint (T811); a version-2 save keeps its audit log and gains a v3 clock; a version-1 save
  still migrates through its sidecar; one `advance_time` adds exactly its minutes once (T810);
  `time_of_day` cannot be authored (T810); a dated countdown's due stamp never moves (T812);
  `check:fast` is 53/53; `test:all` exits 0; the increment carries plan, tasks, evidence, and
  this AAR with `LOOP PAUSED`.
- **Scope adherence.** Every edited path is in the plan's `## Files expected`. No new tool, no new
  harness script, no file outside the declared set. `README.md` was not touched (`check-markers`
  reported no drift).
- **Verification quality.** The discriminating evidence is T811's version-2 load (the failure the
  deep review found) and T812's different-object immutability. T810 alone would pass a clock that
  recomputed a due stamp on read.
- **Rework.** Three harness iterations: `?format=json` on the scene resource, the retired
  `manage_novel` archive aliases, and the second loader's indentation-sensitive clock seam
  (`novelFromJSON` was initially missed, which only the checkpoint-restore assertion exposed).
- **Cost and effort.** Roughly 120 tool calls; `test:all` ran once; `build-order` twice (the
  starter was stale after the fingerprint regeneration, then the strict loop gate named the
  foreign increment).
- **Planning-phase intervention.** Three: two predecessor plans were refused (v1 omitted
  `test-backfill.ts`; v2 assumed an executable baseline over a working tree that already held the
  increment); v3 passed with zero findings after the tree was reset.
- **User intervention.** One: the dispatcher's claim and approved v3 plan; no mid-flight decision
  was required.

## 6. Findings

- **F-A (recorded, closed).** The plan ordered `build-order` before `aar.md`, while strict
  `check-loop-artifacts` requires the AAR. P3: ordering defect in the artifact, resolved by
  writing the AAR first; no product action.
- **F-B (external, recorded).** A concurrent untracked increment without an AAR keeps the strict
  full check red. Not this increment's file and not editable here; the scoped commit leaves it
  untouched. P3: dispatcher-side concurrency, no action in this repository.
- No open action items.

## 7. Invocation audit

Expected: `programming-orchestrator` → Planned Change, `plan-review`, `build-review`,
`after-action-report`. Loaded: the implementer contract's plan/STEP/HANDOFF protocol and the
`after-action-report` skill's section shape; the plan had already passed `plan-review`. Misses:
none material to the increment.

## Changelog entry

**Title:** World clock

**Summary:** A Novel now carries an in-world calendar: an epoch, elapsed minutes, and a
named-period catalog, with one deterministic advance action. `scene_time_of_day` is derived from
the clock rather than authored, countdowns may record an immutable due stamp, and the save format
advances to 3 with a version-2 branch that keeps the audit log.

- Adds the `Clock` §7.7 property group (REQ-663–REQ-666), the `time` and `advance_time` world actions, and `due_in_minutes` on countdowns.
- Derives `scene_time_of_day` from the clock; an authored value is accepted and ignored (REQ-665).
- Bumps `NOVEL_FORMAT_VERSION` to 3 with an explicit version-2 migration that preserves `audit_log`; the version-1 sidecar migration is unchanged.
- Adds T810–T812, updates the W6.1–W6.3 expectations, and regenerates the starter Novel at v3 with a night clock.
- Retires the ROADMAP P2 entry.

LOOP PAUSED
