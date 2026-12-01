# Plan — World clock (program increment C)

Depth: standard · Session: one · Commit: one · Rollback cost: 1 · Baseline:
`npm run check:fast` → `53 passed, 0 failed`, `check:fast: PASS` at HEAD
`d6d3a35` (measured 2026-11-30).

## Context

What is true today:

- The six clock interaction models (`danger`, `racing`, `linked`, `tug_of_war`,
  `faction`, `mission`) are event-driven; `spec/02-requirements.md:2244`
  (REQ-073a1). No clock advances from time.
- `time_of_day` is an authored scene string: `spec/02-requirements.md:1866`
  (REQ-076a1), `:1846` (REQ-076b1), and the W6 fixture rows at
  `spec/appendices-fixtures.md:1205-1207`.
- The Novel save format is `2`: `holonovel/src/core/state.ts:41`
  (`NOVEL_FORMAT_VERSION`), and REQ-092e at `spec/02-requirements.md:3113`.
  Migration is implemented at `holonovel/src/core/state.ts:1897-1934`.
- **Deep-review finding (the reason for the version branch).**
  `migrateNovelFormat` treats every stored version below the current constant
  as a version-1 save: it looks for `<slug>.audit.jsonl`, then executes
  `data.audit_log = adopted ?? []` and sets the version
  (`holonovel/src/core/state.ts:1917-1934`). Bumping the constant to `3`
  without a version-2 branch would therefore **erase every version-2 audit log
  on load**. This plan adds an explicit `stored >= 2` branch before the
  version-1 sidecar path, and T811 asserts a version-2 save keeps its audit
  entries and gains a clock.
- The parsed property table carries 41 groups (`spec/03-build.md:659`), and
  T425/T439 repeat the count (`spec/appendices-reference.md:1907`, `:1921`).
  Adding the clock makes 42.
- The `manage_world` surface and its schema live in
  `holonovel/src/tools/world-crud.ts` (651 lines), not `index.ts`; the tool is
  GM-only (`holonovel/DECISIONS.md:2156`). The registered action count is 246
  canonical of 300 declarations (`holonovel/DECISIONS.md:5`); the
  `manage_world` description is 917 bytes against a 1,000-byte budget.
- `holonovel/src/index.ts` is 15,582 lines and carries 16 anchors. The
  anchored symbols are ambiguous by identity (`recap` 46 code lines, `err`
  345, `manage_history` 23, `saveNovel` 16), so any line shift before an
  anchor makes `fix-anchors` refuse. Every `index.ts`/`state.ts` edit in this
  plan is an in-place substitution or a token appended to an existing line;
  new code goes after the last anchor in each file (`world-crud.ts` after line
  133, `world/model.ts` after line 248, `index.ts` after line 14197).
- **Red test, measured today.** `manage_world` has no `time` or `advance_time`
  action (`holonovel/tool-definitions.json`, `manage_world.action_enum`), and
  `manage_countdown (action: set)` has no `due_in_minutes` parameter. A
  harness call either refuses at the schema or returns an unknown action.
- Increment C's contract, red test and done bar are
  `docs/plans/2026-11-30-narrative-simulation-roadmap.md:292-306`;
  `ROADMAP.md:15-24` schedules it. This plan is the per-increment expansion
  required by §4.2 of that program plan.

## What changes

A Novel gains an in-world calendar. The clock stores an epoch, elapsed integer
minutes, and a named-period catalog; the calendar date, clock time, and period
are derived by pure UTC arithmetic. One explicit action advances it by an
integer number of minutes; nothing reads the host clock. The scene's
`time_of_day` is no longer authored — it reports the clock period and is
accepted only as an ignored compatibility input. A countdown may be set with a
due offset in minutes; the creation-time stamp is immutable. The clock is a
§7.7 property group, so save, export, clone, checkpoint, and archive carry it.

The save format becomes `3`. A version-2 save loads with its audit log intact
and a defaulted clock; a version-1 save keeps the existing sidecar migration.
The starter Novel source is stamped at version 3 with a night clock, so a fresh
install seeds a clean v3 save.

## Files expected

- `spec/01a-constitution.md`
- `spec/02-requirements.md`
- `spec/03-build.md`
- `spec/04-runtime.md`
- `spec/appendices-reference.md`
- `spec/appendices-fixtures.md`
- `spec/build-phase-map.md`
- `holonovel.md`
- `docs/engine-contract.md`
- `docs/authoring-surfaces/context-audit.md`
- `ROADMAP.md`
- `README.md`
- `CHANGELOG.md`
- `holonovel/src/world/model.ts`
- `holonovel/src/core/state.ts`
- `holonovel/src/core/claim-classes.ts`
- `holonovel/src/core/context-audit.ts`
- `holonovel/src/tools/world-crud.ts`
- `holonovel/src/index.ts`
- `holonovel/tool-definitions.json`
- `holonovel/tool-surface-registry.json`
- `holonovel/tool-disambiguation.json`
- `holonovel/DECISIONS.md`
- `holonovel/AGENTS.md`
- `holonovel/content/torre-nosferatu.source.json`
- `holonovel/content/torre-nosferatu.json`
- `holonovel/src/generated/contract-fingerprints.ts`
- `holonovel/src/generated/g7-attestation.ts`
- `spec/audit/req-coverage.md`
- `spec/audit/evidence-linkage-baseline.json`
- `spec/audit/tool-surface-baseline.json`
- `spec/audit/tool-surface-replay.json`
- `spec/audit/action-conflicts-baseline.json`
- `holonovel/scripts/test-persistence-guardrails.ts`
- `holonovel/scripts/test-output-contracts.ts`
- `holonovel/scripts/test-scene-transition.ts`
- `holonovel/scripts/test-backfill.ts`
- `holonovel/scripts/lib/holosuite-adversarial.ts`
- `holonovel/scripts/lib/holosuite-conformance.ts`
- `holonovel/scripts/lib/holosuite-invariants.ts`
- `holonovel/scripts/lib/holosuite-novel.ts`
- `docs/plans/2026-11-30-world-clock-v3/plan.md`
- `docs/plans/2026-11-30-world-clock-v3/tasks.md`
- `docs/plans/2026-11-30-world-clock-v3/evidence.json`
- `docs/plans/2026-11-30-world-clock-v3/aar.md`

`README.md` is touched only when `check-markers` reports drift; it is listed so
the close step may refresh a marker without leaving the declared set.
`spec/audit/action-conflicts-baseline.json` is touched only if
`action-conflicts` records a reviewed exception.

## Spec text to write

### New §5.36 (after REQ-658, before `#### End of requirements`)

Section map row: `| 5.36 | Time and the World Clock | 663–666 |`.

**REQ-663 — World clock (Part a).**
The Novel SHALL carry a clock property group holding an `epoch` date (default
`2000-01-01`), an integer `minutes` since the epoch, and a named-period
catalog. The calendar date, clock time, and period SHALL derive
deterministically from `epoch` and `minutes` using proleptic Gregorian
arithmetic in UTC; host time and time zone SHALL NOT affect them. The clock
SHALL persist with the Novel, survive restart, export, clone, and checkpoint,
and be discarded by `manage_novel (action: end)`. A missing clock on load SHALL
default from the legacy `scene_time_of_day` when it names a period, else to
morning. *Acceptance criterion:* a fresh Novel reports the default stamp; a
version 2 save loads with its audit log intact and a derived clock. _Check:_
T810.

**REQ-664 — World clock (Part b).**
The server SHALL expose exactly one deterministic clock-advance action,
`manage_world (action: advance_time, minutes)`, where `minutes` is a positive
integer. Each call SHALL add `minutes` to the clock exactly once, refresh the
derived `scene_time_of_day` mirror, persist the Novel, and record one audit
entry carrying the before and after clock stamps. Advancement SHALL be
additive: two calls of N minutes SHALL produce the same clock position and
state hash as one call of 2N minutes. The action SHALL NOT consult the host
clock, SHALL NOT fire or tick any countdown (REQ-073 remains tick-driven), and
SHALL be Game Master only. `manage_world (action: time)` SHALL return the
current clock stamp without mutating state. _Check:_ T810.

**REQ-665 — Derived time of day.**
`scene_time_of_day` SHALL be derived from the Novel clock, not authored.
`manage_scene (action: set)` SHALL accept `time_of_day` only as an ignored
compatibility parameter; it SHALL NOT change the stored value, and the stored
value SHALL equal the clock's current period after every clock advance and
every load. `scene://current`, `badge_briefing`, and scene history SHALL report
the derived period. An author-supplied `time_of_day` that differs from the
derived period SHALL be ignored and SHALL NOT trigger a refusal. _Check:_ T810.

**REQ-666 — Dated countdowns.**
`manage_countdown (action: set)` SHALL accept an optional positive integer
`due_in_minutes`. When present, the countdown SHALL record the absolute clock
minute and the derived calendar stamp of its due moment at creation;
`manage_countdown (action: list)` SHALL report the due stamp to the Game
Master. A due stamp SHALL be immutable once recorded: advancing the clock,
setting another countdown, or removing a different countdown SHALL NOT move it.
Countdowns without `due_in_minutes` SHALL remain undated and behave per
REQ-073; a dated countdown SHALL NOT fire on clock advance. _Check:_ T812.

### Amendments

- REQ-076b1 (`spec/02-requirements.md:1846`): drop `time_of_day` from the
  authored optional-field list; add that it is derived per REQ-665.
- REQ-076a1 (`:1866`): replace the "holds morning, afternoon, evening, night,
  or free text" sentence with "reports the clock's current named period
  (REQ-665); it is not authored."
- REQ-076a2 (`:1869`): the acceptance call drops `time_of_day` and asserts the
  derived period in `scene://current`.
- REQ-073a2 (`:2247`): append "A countdown MAY carry an immutable due stamp
  (REQ-666); clock advance does not fire it."
- REQ-092e (`:3113`): "initially `3`"; add the version-2 branch (retain the
  audit log, default the clock) ahead of the version-1 sidecar path.
- REQ-092f (`:3117`): set `novel_format_version` to the current version, not
  the literal `2` (two occurrences).
- REQ-092h2 (`:3126`): `jq .novel_format_version` returns `3`.
- §7.7 property table (`spec/04-runtime.md:258-304`): add
  `| Clock | Temporal | read/write (REQ-663–REQ-666; manage_world (action:
  time|advance_time)) | read-only (scene://current, badge_briefing) |`; add the
  world clock to the Temporal example list at `:419`.
- Property-group counts 41 → 42 at `spec/03-build.md:659`,
  `spec/appendices-reference.md:1907`, and `:1921`.
- §4 terminology (`spec/01a-constitution.md:82`): add "World clock" and
  disambiguate the existing "Clock" entry (a countdown display synonym) from
  the calendar.
- Appendix E: four rows for REQ-663–666 dated 2026-11-30.
- Appendix F: T810 (clock state, advance, derived period), T811 (save, export,
  clone, checkpoint, version-2 migration), T812 (dated-countdown immutability).
- `spec/build-phase-map.md:60`: "35 subsections" → "36 subsections".
- `docs/engine-contract.md` §4: state that clock advancement is an explicit
  integer addition and no wall-clock read participates in state.

## Steps

1. **Baseline.** `npm run check:fast` → `53 passed, 0 failed` and
   `check:fast: PASS` (measured at HEAD `d6d3a35`).
2. **Red test.** Add T810/T811 to
   `holonovel/scripts/test-persistence-guardrails.ts` and T810/T812 to
   `holonovel/scripts/test-output-contracts.ts`. T811 synthesizes the version-2
   payload from a current export by deleting `clock`, setting
   `novel_format_version: 2`, and keeping two audit entries. Run
   `npm --prefix holonovel run test:persistence-guardrails` → FAIL naming the
   unknown `manage_world` action `time` (record the failure text in the AAR).
3. **Clock model.** Append `NovelClock`, `DEFAULT_CLOCK_PERIODS`,
   `defaultClock`, `clockFromJSON`, `deriveClock`, and `formatClock` to
   `holonovel/src/world/model.ts` (after line 248 so its anchor does not
   move). Verify with
   `npx tsx -e 'import { defaultClock, formatClock } from "./holonovel/src/world/model.ts"; if (formatClock(defaultClock()) !== "2000-01-01 08:00 morning") process.exit(1)'`
   → exit 0 (no output).
4. **State seam.** Append the `clock` field to the `world: WorldModel;` line
   (`state.ts:869`), append `clock: defaultClock(),` to the init line
   (`:1367`), append `clock: clockFromJSON(data.clock,
   data.scene_time_of_day),` to **both** load lines (`:1843` and `:3626`), and
   `clock: novel.clock,` to the serialization line (`:3429`); append the two
   countdown fields to an existing `Countdown` interface line, append the three
   model imports to the existing import at `state.ts:22`, and replace one
   blank line in `migrateNovelFormat` with
   `if (stored >= 2) { data.novel_format_version = NOVEL_FORMAT_VERSION; return { migrated: true, missingAuditReason: null }; }`
   (same line count). Set `NOVEL_FORMAT_VERSION = 3`. Run `npm run typecheck`
   → exit 0.
5. **Tool surface.** In `holonovel/src/tools/world-crud.ts`, extend the
   `manage_world` action enum in place with `time` and `advance_time`, append
   `clock_minutes: z.number().int().min(1).optional()` to an existing schema
   line, add `case "time"` and `case "advance_time"` after the
   `create_room` case (after line 133), and add the description sentence
   (keep the description ≤1,000 bytes). `advance_time` calls `requireGM()`,
   `requireNovel()`, `novelSnapshot()`, adds the integer, refreshes
   `novel.scene_time_of_day`, calls `state.recordMutation(novel,
   "advance_time", "clock")`, `state.saveNovel(novel)`, and `audit`. Add
   `manage_world.time`/`manage_world.advance_time` to the registry, claim
   classes, and context-audit table. Run `npm run typecheck` → exit 0.
6. **Scene derivation.** In `holonovel/src/index.ts`, change the
   `time_of_day` schema description in place to "ignored; derived", remove the
   token from the `buildSceneTransitionPlan` args object and the handler
   destructure in place, log `novel.scene_time_of_day` in the set audit, append
   `calendar_date`/`clock_minute` to the `scene://current` JSON line, add
   `due_in_minutes` to the `manage_countdown` schema line, add the two due
   fields to the countdown object literal and the list projection, and append
   the `**Time:**` line after `index.ts:15171`. Run `npm run typecheck` →
   exit 0.
7. **Anchor proof.** `npm run check-anchors` → `predicates current`. If it
   reports drift or ambiguity, the edit added or removed a line before an
   anchor; rewrite it as an in-place substitution (no `--offset` declaration).
8. **Clock harness.** `npm --prefix holonovel run test:persistence-guardrails`
   → exit 0 with T810 and T811 passing.
9. **Derivation and dating harness.**
   `npm --prefix holonovel run test:output-contracts` → exit 0 with T810 and
   T812 passing.
10. **Appendix W mirror.** Change W6.1–W6.3 state expectations from
    `noon`/`dawn`/`night` to `morning` in
    `spec/appendices-fixtures.md:1205-1207` (the input keeps `time_of_day` to
    prove it is ignored). Update the persisted-scene assertion in
    `holonovel/scripts/test-scene-transition.ts:228` from the authored `noon`
    to the clock-derived period `morning`. Update the T133/T137/T331
    assertion in `holonovel/scripts/test-backfill.ts:1585` from the authored
    `dusk` to `morning`, keeping the authored input. Run
    `npm --prefix holonovel run test:appendix-w`,
    `npm --prefix holonovel run test:scene-transition`, and
    `npm --prefix holonovel run test:backfill` → all exit 0.
11. **Spec assembly.** Write §5.36, the amendments, the property row and
    count edits, the glossary, Appendix E/F, and the phase-map count; run
    `npm run assemble` → exit 0 and `spec/build-phase-map.md content hash`
    reported current.
12. **Validation.** `npm run validate` → `0 error(s)` (warnings allowed).
13. **Coverage register.** `npm run validate -- --write-register` → writes
    `spec/audit/req-coverage.md` with four new rows; run `npm run validate` →
    `0 error(s)`. If a linkage row lands unbaselined, add the asserting site
    (the harness test id) or a class/evidence entry to
    `spec/audit/evidence-linkage-baseline.json`.
14. **Requirement index.** `npm run check-req-index -- --write` → writes
    DECISIONS §9(3); `npm run check-req-index` → `req-index: 1344 rows
    current` (measured baseline 1,340 plus four Appendix E rows).
15. **Tool definitions.** `npx tsx holonovel/scripts/generate-tool-definitions.ts`
    → writes; `npm run check-tool-definitions-sync` → PASS;
    `npm run tool-definitions-lint` → PASS with the `manage_world` description
    at or under 1,000 bytes.
16. **Surface budget.** `npm run surface-budget -- --write` → records the new
    full/standard/small tokens; copy the printed values into
    `holonovel/DECISIONS.md:5`; `npm run surface-budget` → PASS.
17. **Surface replay.** `npm run surface-replay -- --write` → writes;
    `npm run surface-replay` → exit 0.
18. **Context audit.** `npx tsx holonovel/scripts/check-context-audit.ts --write`
    → writes the page; `npm run check-context-audit` → PASS.
19. **Disambiguation and AGENTS.** Update
    `holonovel/tool-disambiguation.json` (`manage_world` axis adds the clock;
    `manage_countdown` resolves `manage_world`) and
    `holonovel/AGENTS.md:152`; `npm run check-tool-surface` → PASS.
20. **G7 attestation.** `npx tsx holonovel/scripts/generate-g7-attestation.ts`
    → writes; `npm run check-g7-attestation` → PASS.
21. **Starter.** Set `novel_format_version: 3` and
    `clock: {"epoch":"2000-01-01","minutes":0}` in
    `holonovel/content/torre-nosferatu.source.json`; run
    `npm --prefix holonovel run build:starter-novel` →
    `holonovel/content/torre-nosferatu.json` rewritten;
    `npm run check-starter-freshness` → PASS.
22. **Spec propagation.** `npm run spec-propagate` → refreshes the ignored
    package copy; `npm run check-spec-copy` → PASS.
23. **Roadmap and changelog.** Retire `ROADMAP.md:15-24`, add a dated
    `## 2026-11-30 — World clock` CHANGELOG heading; `npm run check-roadmap` →
    PASS.
24. **Build order.** `npm run build-order` → exit 0,
    `Build order complete. Ready to commit.` (regenerates the contract
    fingerprints and runs the full gate).
25. **Fast gate.** `npm run check:fast` → `53 passed, 0 failed`,
    `check:fast: PASS`.
26. **Server suite.** `npm --prefix holonovel run test:all` → exit 0.
27. **Blast radius.** `npm run check-plan-blast-radius -- --plan
    docs/plans/2026-11-30-world-clock-v3/plan.md` → `plan blast radius: PASS`.
28. **Close.** Write `aar.md` with the Session performance section, the
    planning-phase intervention line, the CHANGELOG entry, and `LOOP PAUSED`;
    `npm run check-loop-artifacts` → PASS; `npm run session:close` → one
    commit, clean tree.

## Done-bar

**Done bar:** the clock survives save, export, clone, and checkpoint; a
version-2 save loads with its audit log intact and a v3 clock; a version-1
save still migrates through its sidecar; one `advance_time` call adds exactly
its minutes once; `time_of_day` cannot be authored; a dated countdown's due
stamp never moves when another object is created; `npm run check:fast` passes
at 53 gates with 0 failures; `npm --prefix holonovel run test:all` exits 0;
and the increment carries `plan.md`, `tasks.md`, `evidence.json`, and `aar.md`
with a `LOOP PAUSED` token.

## Risks and case-against

- **Anchor ambiguity.** `index.ts` and `state.ts` carry anchors on symbols
  that occur on many lines. Mitigation: every edit before the last anchor is
  an in-place substitution; the only additions are after `index.ts:14197` and
  after `model.ts:248`. Step 7 is the proof; a failure means rewriting the
  edit, never declaring an offset.
- **The version-2 audit wipe.** The current migration branch is v1-only
  (`state.ts:1917-1934`). Mitigation: the explicit `stored >= 2` branch and
  T811, which keeps two audit entries through the load.
- **Description budget.** `manage_world` is 917 bytes against 1,000.
  Mitigation: trim an existing clause if the added sentence pushes it over;
  step 15 prints the length.
- **Surface growth.** Two actions (+248 total) and one parameter. Mitigation:
  no new tool, no new harness script; the surface budget is measured, not
  estimated.
- **Starter migration marker.** A version-less starter source would exercise
  the v1 path on every fresh install and record `[migration-missing-audit]`.
  Mitigation: stamp the source at version 3 with an explicit night clock.
- **Case against this increment.** The clock is a persisted contract for a
  feature only increments D and E consume; a scene string plus countdown ticks
  is enough to narrate time today. The answer is that D's routines need
  cross-day segments, E's predicates need a period, and the migration is
  additive and rehearsed; the increment ships alone and rolls back alone.
- **Rollback line.** Revert the single increment commit. Saves written as v3
  then load on the reverted server as a future format (`[format-future]`) with
  the clock preserved as inert unknown data; keep a copy of any v3 save before
  reverting.

## Decisions

1. **Placement: `manage_world (action: time|advance_time)`, not a new tool.**
   Proposed answer: reuse the world-model surface (the roadmap names
   `world-crud.ts`/`model.ts` for C). Reversibility: moving it later is a
   one-commit action rename.
2. **Epoch `2000-01-01`; fixed period catalog; no configuration action in C.**
   Proposed answer: the card requires epoch, periods, and date, not a calendar
   editor. A version-2 legacy `scene_time_of_day` selects the starting period.
   Reversibility: increment D can add a `set` action without a format change.
3. **Clock advance does not tick countdowns, and dated countdowns do not fire
   on advance.** Proposed answer: preserves REQ-073's tick model and keeps C
   bounded. Reversibility: E can add a clock predicate and a fire-on-due rule.
4. **`time_of_day` stays an accepted, ignored input.** Proposed answer: old
   callers and the W6 fixture keep working; the stored value is always
   derived. Reversibility: removing the parameter later is a compatibility
   cleanup.
5. **Save version `3` with a per-version migration branch.** Proposed answer:
   version 2 retains its audit log and gains the default clock; version 1
   keeps the sidecar path. Reversibility: the constant is one line; v3 saves
   load as a future format after a revert.
6. **Extend `test-persistence-guardrails.ts` and `test-output-contracts.ts`
   rather than add a harness script.** Proposed answer: they already own boot,
   call, and persistence helpers, and `test:all` already runs them.
   Reversibility: a later split is a test-only move.
7. **Clock writes are Game Master only; reads are scene/briefing surfaces.**
   Proposed answer: matches the §7.7 property table and `manage_world`'s
   GM-only gate. Reversibility: a Player read action can be added without a
   format change.
8. **The starter source is stamped at v3 with an explicit night clock.**
   Proposed answer: a fresh install should not begin with a migration marker.
   Reversibility: the source edit is content-only and rebuilt by the gate.
