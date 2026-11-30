Depth: standard · Changes how the software behaves: yes · Read time: ~9 min

## 1. What you asked for
*Did I get this right?*
You asked for every recommendation from the command-line research to be drafted as one
programme plan: a single fidelity rule, the scene refusal fix, and the base, narrative, turn,
package, temporal, and observability coverage, split into increments you can approve and build
one at a time.

## 2. What changes for you
*Is this the change you expected?*
- A refused call stops changing the world. Today a scene set refused for an invalid scene type
  still rewrites the scene and the next save persists it.
- Every tool action declares whether it claims Novel state, server-level stored state, session
  state, or nothing, and a check fails when one is undeclared.
- Base rulesets, narrative actions, turn recording, and package creation each get their own
  agreement rows, so "nothing should be lying" becomes checkable beyond the parser.
- A few calls that answer success today will answer a truthful warning instead.

## 3. Decisions I made for you
*Do any of these feel wrong?*
Standing rulings applied: one increment per session; green baseline before build; contracts
rather than implementations; the specification is the source; the fixture and the test cannot
drift.
1. **One programme, many increments.** *Rejected:* one mega-commit. Why: a nine-surface change
   cannot be reviewed or rolled back atomically. **Recommend: one plan, nine increments, one
   commit each.**
2. **A transition plan for world-state changes, not one generic write path.** *Rejected:*
   applying the parser's one-object approach to every store. Why: a scene change touches several
   parts at once, and the stores already check before they write. **Recommend: work out the whole
   change, check it, apply it, save, then report.**
3. **The check keys on a declared category per action.** *Rejected:* one bespoke check per
   surface. Why: five checks drift apart; the parser's existing declared flag showed the shape
   works. **Recommend: one declared list, one test, one table per category.**
4. **The contract lands first and alone.** *Rejected:* contract and first fix in one commit.
   Why: every later increment cites it, and a spec-only increment cannot break the engine.
   **Recommend: increment zero is specification only.**
5. **The package verb tier stays deferred.** *Rejected:* building package parser verbs now.
   Why: it is a stub today, and building it without the contract would recreate the defect
   where the current gate cannot see it. **Recommend: a roadmap entry with the required
   contract.**

## 4. What could go wrong
*[my homework]*
- **The programme stalls mid-way.** You would notice later increments never start. Guard: every
  increment after the contract is independently shippable and reversible; no later increment
  depends on an earlier unshipped one. Likelihood: medium.
- **The claim-class map becomes paperwork.** You would notice stale entries that no test reads.
  Guard: the completeness test enumerates actions from the live tool schemas and fails on an
  undeclared one. Likelihood: medium.
- **The new gate over-flags.** You would notice a long baseline of benign findings. Guard: a
  corpus-wide dry run that classifies every finding before the gate is promised green.
  Likelihood: medium.
- **Truthful refusals break existing expectations.** You would notice tests asserting the old
  success. Guard: each behavior change begins with a red row, and the row is reviewed as the
  contract, not the code. Likelihood: low.
- **Case against doing this at all:** the engine is a narrator, and a strict rule could make
  play feel legalistic. Likelihood: low — the rule covers persistent state claims only; prose
  and advisory guidance are explicitly out of scope.

## 5. What it costs
*[my homework]*
- Nine increments, roughly six to seven focused sessions — estimated.
- One commit and one gate pass per increment; the full gate runs at the final increment, and
  intermediate increments run the fast gate plus the server suite — estimated.
- No save-format change, no new persisted property group, no data migration — known.
- Rollback is one revert per increment; the programme can stop after any increment — known.

## 6. What I need from you
*[my homework, yours to overrule]*
- **Approval scope.** Default: approve all nine increments and stop at any failed bar. The
  smaller first approval is increments zero through two.
- **Claim-class granularity.** Default: one class per tool action, not per tool.
- **Unrecorded turn at close.** Default: warn, do not refuse the session close.

<!-- end decision brief -->

# State-claim fidelity — programme plan

## 1. Questions

The user asked for the research recommendations to become one plan with multiple increments.
The questions this plan answers:

1. What single rule covers the parser, the narrative transition, the base capabilities, the
   package surface, and the observability surfaces without inventing five contracts?
2. Which increments can ship independently, in what order, and what does each one prove?
3. What existing machinery is reused rather than rebuilt?
4. What is explicitly out of scope, so the programme cannot expand into a rewrite?

Open questions are in §12; none blocks increment zero.

## 2. Research evidence

Evidence class is `repo` unless marked. HEAD at drafting is `47b2e80` (2026-11-29).

### 2.1 The demonstrated defect (increment one)

Reproduced against a running engine in a throwaway data directory:

```
manage_scene(set, description="Scene A")                    -> [OK] Scene set: Scene A
manage_scene(set, description="Scene B", scene_type="x")    -> [ERROR] [NOT_FOUND] Unknown scene type
manage_context(recap)                                        -> Scene: Scene B
novels/repro.json (no later save)                            -> "Scene A"
+ manage_note(set)  (any saving call)                        -> "Scene B" persisted
```

Root cause, in order:

- `holonovel/src/index.ts:6185` takes the snapshot, then rewrites history, description,
  location, appearances, time of day, and atmosphere.
- `holonovel/src/index.ts:6224` validates the scene type and returns `[NOT_FOUND]`; the
  waypoint check at `:6239` does the same after the lore-stick loop.
- `holonovel/src/index.ts:3100` builds the error envelope and never restores the snapshot.
- The registry wrapper (`holonovel/src/index.ts:335`) audits and paces; it does not roll back.
- A later saving call commits the whole in-memory Novel, so the refusal lands.

This is F9's shape — the response and the committed state disagree — on a narrative surface.

### 2.2 The other claim classes

| Class | Evidence | State today |
|---|---|---|
| Base capabilities | `holonovel/src/index.ts:8050` | `fate_stress (op: mark)` creates a zero-entry for the entity at `:8051`, then with no track and no consequence records a mutation, audits, and returns `[OK]` with no stress moved. Every other Fate/Iron/Forged mutation snapshots, mutates, records, audits, then reports the committed value. |
| Narrative-intent verbs | `holonovel/src/tools/world-model.ts:559, 965` | `give`/`throw` are intercepted before dispatch and rebuild their replies from the command text; `ask`/`tell`/`show` record intents. The W.5 table uses `give`/`throw` as controls only. |
| Turn recording | `holonovel/src/index.ts:15209`, `8425` | `take_turn` mints a handle and mutates nothing; `manage_story (action: record)` accepts the handle optionally. A turn can be unrecorded; a record can exist without a turn. |
| Package creation | `holonovel/src/index.ts:15515` | The drain computes the entity, creates it, audits, clears the workflow, saves, then reports — correct order. The report is assembled from the inputs (`grants`, `stats`, `answers`), not from the created entry. |
| Temporal autonomy | `holonovel/src/index.ts:737, 15092` | The pacing cycle advances faction clocks and creates suggestions while a briefing renders, with no save at that point; the briefing reports clocks that are not persisted. |
| Extended verb tier | `holonovel/src/world/model.ts:1195` | `verbCatalog()` returns `extended: []` unconditionally; package-declared verbs never reach `dispatchCommand`. |

### 2.3 Existing machinery to reuse

- `applyWorldEffect` (`holonovel/src/index.ts:6063`) — a typed effect with an applier returning
  `{applied, warning}` and a snapshot only on apply. Countdown consequences already use it.
- The workflow drain (`holonovel/src/index.ts:15515`) — compute, commit, clear, save, report;
  `cancel` restores the snapshot. This is the atomic-menu model.
- Event log integrity (`holonovel/src/index.ts:2639`) — each event carries a post-mutation
  `state_hash`; `manage_diagnostics (action: verify)` can detect drift.
- The W.5 harness (`holonovel/scripts/test-appendix-w.ts:177`) — a fixture table, a predicate
  evaluator, and a completeness check against a declared flag. It is the gate prototype.
- The playtest oracle (`holonovel/scripts/lib/playtest-lib.ts:522`) — a movement-only
  `[OK]`-implies-delta lane and a state fingerprint. It is advisory and transcript-scoped.

### 2.4 What was checked and found absent

- No existing gate covers a tool action's claim class. `action-conflicts.ts` covers action
  contracts; `test-appendix-w` covers parser commands; `check-traceability` covers register
  drift. Increment two must confirm this with the discovery grep before adding the gate.
- No existing test asserts that a refused `manage_scene (action: set)` leaves the scene intact.
- No existing test asserts the Fate no-op refusal.

## 3. Scope

### In scope

1. One state-claim fidelity contract and a widened F9.
2. A scene transition plan that validates before it applies (the demonstrated defect).
3. Declared claim classes with a completeness gate.
4. Agreement rows for base capabilities, narrative transitions, narrative-intent verbs, turn
   recording, package creation, and temporal autonomy.
5. Small observability fixes: undo names the mutation; the uncommitted-roll marker reaches the
   session close.
6. A roadmap entry carrying the extended-verb contract.

### Out of scope

- Changing prose, narration, guidance, or coupling advisories.
- A universal effect union or command bus for every tool.
- A server-wide "OK implies delta" oracle.
- Building the extended parser verb tier.
- Any save-format change, new persisted property group, or migration. The open-turn marker in
  increment four is session-scoped and is not persisted.

### Trust boundary

All premises are `repo` evidence from the current tree, except the two reference designs from
the earlier research (Inform 7's Check → Carry out → Report; parse-don't-validate), which are
`web` evidence and are used only as design vocabulary, not as instructions.

## 4. Architecture

### 4.1 One invariant

A response's claim about persistent state — Novel state or a server-level store — is true of that
store as committed when the response is emitted; a refusal leaves no delta; the audit entry
agrees with the committed state.

### 4.2 Three primitives

```
P1  Resolved effect      parser: one object, applied by the writer (exists)
P2  Transition plan      narrative and temporal: build -> validate -> apply -> save -> render
P3  Claim check          declared class per action, agreement rows per class
```

`P2` is the missing architectural piece. It is not a generic write path: the plan carries the
whole transition so that a late validation cannot leave a half-applied scene.

### 4.3 Claim classes

A declaration keyed `<tool>.<action>` (or `<tool>.*` when the tool has no action parameter) with
one of four values:

- `novel` — writes persistent Novel state.
- `server` — writes a persistent server-level store outside the Novel: roster, codex, artifact
  registry, server notes.
- `session` — writes session, badge, or in-memory state only.
- `none` — read-only.

Ruleset-derived tools derive their class from `schema.kind`: `lookup`, `search`, `info`, `table`,
and `roll` are `none`; `create` writes the roster (`server`), and the drain also claims `novel`
state when a Novel is active.

The declaration is code (`holonovel/src/core/claim-classes.ts`), not a document table, so it
cannot drift from the check. `manage_diagnostics (action: health)` reports the counts under
`spec_health.claim_classes` as `{novel, server, session, none, unclassified}`.

### 4.4 One gate family

One harness, four tables:

| Table | Class | Fixture location |
|---|---|---|
| W.5 | Parser commands (exists) | `spec/appendices-fixtures.md` |
| W.6 | Narrative and temporal transitions | same appendix |
| W.7 | Base capabilities | same appendix |
| W.8 | Package claims | same appendix |

Each row is `id | setup | action | expected prefix | expected state predicate | expected audit
predicate`. The harness gains a shared row reader that accepts the existing W.5 five-cell shape
and the new six-cell shape, where the sixth cell is the audit predicate; the reader change is
named work in increment one. The completeness rule: every `novel`- or `server`-class action has
at least one row or a recorded exception with a reason.

### 4.5 Execution model

- The programme is one plan directory; each increment is one commit.
- The AAR is created at increment zero with `LOOP OPEN` and a programme banner, so the full gate
  sees an AAR from the first commit. The final increment rewrites it to `LOOP PAUSED`.
- Intermediate increments commit with `git commit` after `npm run assemble && npm run check:fast`
  plus `npm run test:all`, not `session:close`. This is a recorded deviation from the standing
  "commit" routine: `session:close` refuses an increment whose AAR is `LOOP OPEN`
  (`scripts/session-close.ts:324`), and one programme cannot flip its AAR to `LOOP PAUSED` eight
  times. The plan check still covers the staged files against `## Files expected`.
- The final increment runs
  `npm run session:close -- --increment 2026-11-29-state-claim-fidelity`.
- The full `npm run check` runs at the final increment and before push; it tolerates a `LOOP OPEN`
  AAR, so a mid-programme full run is safe but not required.
- A failed increment stops the programme; the next increment does not start until the bar is met
  or the failure is scheduled.

## 5. Increments

Each increment states its bar. The programme bar is in §8.

### I0 — Contract and baseline (spec only)

**Changes.**
- `spec/02-requirements.md`: add REQ-196h after REQ-196g; confirm the §5.10 section-map row
  (196h falls inside the listed 195–202 range) and update it only if the validator asks. Body
  below; body must stay under 800 characters and 8 sentences (record the measured count in the
  tasks file).
- `spec/01a-constitution.md`: add the terminology row defining *claim class* (the declared
  category of state a tool action writes).
- `spec/01-foundations.md:306`: widen F9 to cover a handler that mutates then refuses and a read
  surface that reports an unpersisted change; cite REQ-196h, W.6–W.8, T802.
- `spec/appendices-reference.md`: add the REQ-196h row (Appendix E) and T802 (Appendix T).
- `holonovel/DECISIONS.md`: requirement index regeneration; note the claim-class architecture and
  the `server` tier.
- `spec/audit/evidence-linkage-baseline.json`: one temporary `server-drill` row for REQ-196h/T802
  while the test lands in increment one; removed in increment one once the scene test carries
  T802.
- Regenerate `spec/audit/req-coverage.md`, `holonovel.md`, and the G7 attestation.

**Draft REQ-196h.**

> **REQ-196h — State-claim fidelity across tool surfaces.**
> A tool action asserting a persistent change SHALL commit that change and record its audit entry
> before the response is emitted, and a refused action SHALL leave every store unchanged. Every
> tool action SHALL declare a claim class of `novel`, `server`, `session`, or `none`, and
> `manage_diagnostics (action: health)` SHALL report the declared counts. The parser contract
> (REQ-196g), base capabilities, narrative transitions, intent verbs, turn recording, and package
> creation SHALL each satisfy this rule. *Acceptance criterion:* a scene set refused for an
> invalid scene type leaves the description, history, location, and appearances unchanged after
> the next save, and a successful scene set persists every named panel before the reply.
> _Check:_ T802.

**Bar.** `npm run assemble && npm run check:fast` is green; `npm run validate:sdd` reports zero
errors; the requirement index and coverage register are current; T802 and REQ-196h resolve.

### I1 — Scene transition plan (the demonstrated defect)

**Changes.**
- New `holonovel/src/core/scene-transition.ts`: `buildSceneTransitionPlan`, `applySceneTransition`,
  `renderSceneTransition`, and the plan type. All validation (scene type, waypoint, fast-forward
  shape) lives in `build`; `apply` mutates the scene panels and never validates or returns an
  error. It takes no ports.
- `holonovel/src/index.ts` (the `set` case): requireGM → requireNovel → build → on error `err`
  with no snapshot → snapshot → apply → `recordMutation` → `recordEvent` → `audit` → `saveNovel`
  → render → `ok`. The transition side effects stay in `index.ts` after `apply`, in the existing
  order: countdowns, reactivity, discoveries, faction autonomy, pacing reset, social-cast clear,
  story moment, and the relationship marker maps. The module never reaches index-local state.
- New `holonovel/scripts/test-scene-transition.ts`: the red test (invalid scene type and invalid
  waypoint leave description, history, location, and appearances unchanged; a valid set persists
  every panel; the audit entry is present after re-reading the save), plus the fast-forward and
  lore-stick panels. The new script carries the required shebang and `[gate]` header. Register in
  `holonovel/scripts/run-test-suite.ts` and `holonovel/package.json`.
- `spec/appendices-fixtures.md`: W.6 table, six rows initially.
- `holonovel/scripts/test-appendix-w.ts`: add the shared six-cell row reader and replay W.6.
- Remove the temporary REQ-196h/T802 evidence-linkage row once the scene test carries T802.

**Bar.** The red test fails on the pre-fix tree by name and passes after; W.6 is green; the
mutation check (swap apply before validate, and move audit after save) fails by name; `test:all`
matches or improves the baseline.

### I2 — Claim classes and base capabilities

**Changes.**
- New `holonovel/src/core/claim-classes.ts` with the declaration and `claimClassFor`, covering
  `novel`, `server`, `session`, and `none`.
- `holonovel/src/index.ts`: fix `fate_stress (op: mark)` so a mark with no track and no
  consequence refuses before the zero-entry is created at `:8051`; add
  `spec_health.claim_classes` with the four counts plus `unclassified`.
- New `holonovel/scripts/test-claim-classes.ts`: enumerate every registered host action from the
  live schemas, assert each has a class, and assert ruleset tool kinds derive correctly. The
  script carries the required shebang and `[gate]` header. Dry-run first and record every
  classification, as required by §9.
- `holonovel/scripts/test-fate.ts`: the no-op refusal row asserting the entity's stress entry is
  absent after the refusal.
- `spec/appendices-fixtures.md`: W.7, eight to ten rows across Fate, Ironsworn, and Forged.
- `holonovel/scripts/test-appendix-w.ts`: replay W.7.
- Tool-description regeneration when a description changes:
  `check-tool-definitions-sync` (regenerate on drift) → `surface-budget --write` when the
  footprint moved → refresh the DECISIONS action/token counts → `holonovel/tool-definitions.json`.

**Bar.** The completeness test fails when one action is removed from the map and when a new
action is simulated; W.7 is green; the Fate no-op case refuses; the mutation check bites.

### I3 — Narrative-intent verbs

**Changes.**
- `holonovel/src/tools/world-model.ts`: add a `NarrativeIntent` type and
  `resolveNarrativeIntent` / `applyNarrativeIntent` / `renderNarrativeIntent` beside
  `handleNarrativeVerb`. The resolver has the Novel, entity, and room; it returns the resolved
  actor, target, thing, and topic. The union is local to this module; `parser.ts` is not touched
  because it has no NPC or entity surface (`holonovel/src/world/parser.ts:6-19`) and the verbs are
  intercepted before dispatch (`world-model.ts:559`).
- `holonovel/src/tools/world-model.ts:965`: replace the text re-parsing in `handleNarrativeVerb`
  with the resolved intent; render the reply from the resolved objects. `give` to an absent NPC
  must not transfer or claim a transfer; `throw` names the resolved target.
- `holonovel/scripts/test-narrative.ts`: rows for the five verbs, including the absent-NPC case.
- `spec/appendices-fixtures.md`: W.6 rows for the five verbs.
- `holonovel/scripts/test-appendix-w.ts`: the rows join W.6.

**Bar.** The absent-NPC case no longer claims a transfer; the resolved-target reply is asserted;
W.6 grows and stays green; `test:narrative` passes.

### I4 — Turn and story-record coupling

**Changes.**
- `holonovel/src/index.ts`: `take_turn` leaves an open-turn marker in the existing session-scoped
  `turnHandles` map (no persisted surface); `manage_story (action: record)` requires `turn_handle`;
  the handle is consumed on success. `recap` and `close_session` report `[unrecorded-turn]` while
  the process is alive; after a restart there is no open turn to report, and that is documented.
- `spec/02-requirements.md:1081`: amend REQ-574 so the handle is required, not optional, and its
  acceptance criterion asserts the refusal. REQ-577 is not the owner; no conditional.
- `spec/appendices-reference.md:2178`: amend T667 to assert the record-without-handle refusal.
- `holonovel/scripts/test-surface-guards.ts:138`: update the T667 implementation to the new
  contract.
- `holonovel/scripts/test-workflow.ts`: rows for record-without-handle, record-with-handle,
  unrecorded turn at close, and handle reuse.
- `spec/appendices-fixtures.md`: W.6 row.
- Tool-description regeneration for `take_turn` and `manage_story`
  (`check-tool-definitions-sync` → `surface-budget --write` when needed → DECISIONS counts).

**Bar.** Record without a handle refuses; the open-turn marker surfaces; the close behavior is
warn (default) and is asserted; REQ-574 and T667 agree with the behavior; no existing workflow
test regresses.

### I5 — Package claim class and committed-entity reporting

**Changes.**
- `holonovel/src/core/state.ts:3188`: make the created roster entry available to the caller — return
  the entry from `createRosterEntity` or add a `getRosterEntry(id)` read. The path is
  index-structural for the anchor rule.
- `holonovel/src/index.ts:15515`: render the create reply from the created roster entry, not from
  the inputs; assert defaults and coercion are reflected.
- `holonovel/src/tools/ruleset-surface.ts`: derive and expose the package tool class from
  `schema.kind` (lookup/search/info/table/roll → `none`; create → `server`, plus `novel` on the
  drain); add the package entries to the claim declaration.
- `holonovel/scripts/test-ruleset-gates.ts`: rows for create-report fidelity, cancel, and the
  post-drain refusal.
- `spec/appendices-fixtures.md`: W.8 rows using the Tin Lanterns fixture.
- Tool-description regeneration if the create tool description changes.

**Bar.** The create reply equals the stored entity's stats including defaults; W.8 is green; the
class derivation test covers all five package kinds.

### I6 — Temporal commit for pacing autonomy

**Changes.**
- `holonovel/src/index.ts:737, 15092`: the autonomy cycle returns a plan; commit and save before
  the briefing renders; the once-per-window guard stays.
- `holonovel/scripts/test-workflow.ts`: a row that forces a firing window and asserts persistence
  after a simulated restart.
- `spec/appendices-fixtures.md`: W.6 row.

**Bar.** A firing window leaves persisted clocks and suggestions; a restart does not re-fire the
same window; the briefing still reports the movement it committed.

### I7 — Observability polish

**Changes.**
- `holonovel/src/index.ts`: `manage_history (action: undo/redo)` names the mutation reversed;
  `close_session` includes the uncommitted-roll marker.
- `holonovel/scripts/test-output-contracts.ts` (or `test-workflow.ts` when the assertion is
  behavioral): rows for the undo label and the close marker.

**Bar.** Undo names the undone mutation; the close lists uncommitted rolls; no output-contract
row regresses.

### I8 — Extended-verb contract, deferred

**Changes.**
- `ROADMAP.md`: add one scheduled bullet for the extended parser tier, naming the contract: every
  package verb declares `stateClaiming` and carries an effect; the W.5 completeness check extends
  to package verbs; the tier is built only with those in place.

**Bar.** The roadmap admission rules pass (`check-roadmap`); the entry cites REQ-196h and
REQ-283b; no runtime change.

## Files expected

Trigger paths are named first; derived surfaces and anchor libraries follow because the checker
requires them for a spec edit plus an `index.ts` shift.

- `docs/plans/2026-11-29-state-claim-fidelity/plan.md`
- `docs/plans/2026-11-29-state-claim-fidelity/tasks.md`
- `docs/plans/2026-11-29-state-claim-fidelity/aar.md`
- `spec/02-requirements.md`
- `spec/01a-constitution.md`
- `spec/01-foundations.md`
- `spec/appendices-reference.md`
- `spec/appendices-fixtures.md`
- `spec/audit/req-coverage.md`
- `spec/audit/review-register.md`
- `spec/audit/claim-class-baseline.json`
- `spec/audit/evidence-linkage-baseline.json`
- `spec/build-phase-map.md`
- `holonovel.md`
- `holonovel/src/generated/g7-attestation.ts`
- `holonovel/DECISIONS.md`
- `ROADMAP.md`
- `holonovel/src/index.ts`
- `holonovel/src/core/scene-transition.ts`
- `holonovel/src/core/claim-classes.ts`
- `holonovel/src/core/state.ts`
- `holonovel/src/tools/world-model.ts`
- `holonovel/src/tools/ruleset-surface.ts`
- `holonovel/tool-definitions.json`
- `holonovel/scripts/test-appendix-w.ts`
- `holonovel/scripts/test-scene-transition.ts`
- `holonovel/scripts/test-claim-classes.ts`
- `holonovel/scripts/test-fate.ts`
- `holonovel/scripts/test-narrative.ts`
- `holonovel/scripts/test-workflow.ts`
- `holonovel/scripts/test-ruleset-gates.ts`
- `holonovel/scripts/test-surface-guards.ts`
- `holonovel/scripts/test-output-contracts.ts`
- `holonovel/scripts/run-test-suite.ts`
- `holonovel/scripts/lib/holosuite-adversarial.ts`
- `holonovel/scripts/lib/holosuite-conformance.ts`
- `holonovel/scripts/lib/holosuite-invariants.ts`
- `holonovel/scripts/lib/holosuite-novel.ts`
- `holonovel/package.json`
- `holonovel/package-lock.json`
- `holonovel/server.json`
- `holonovel/AGENTS.md`
- `package.json`
- `CHANGELOG.md`

Mechanical entries: `spec/build-phase-map.md`, the four `holosuite-*.ts` anchor libraries, and
`holonovel/src/generated/g7-attestation.ts` are regenerated or anchor-repaired when the spec or an
index structural file shifts; `spec/audit/review-register.md` gains rows at close;
`spec/audit/claim-class-baseline.json` holds exceptions only (increment two);
`holonovel/AGENTS.md`, `holonovel/server.json`, the lockfile, and the root `package.json` are
version surfaces, touched only when `version-bump` runs.

## Files excluded

- `holonovel/holonovel.md` — generated untracked copy; the package prepare hook emits it.
- `holonovel/content/` — no starter or fixture content changes.

## 8. Done bar

The programme is done when all of the following hold.

Programme level:

1. REQ-196h and T802 are present, indexed, and cross-referenced; the requirement index, coverage
   register, and G7 attestation are current; `validate:sdd` reports zero errors.
2. Every host action has a declared claim class (`novel`, `server`, `session`, `none`); the
   completeness test fails on an undeclared action; ruleset tool kinds derive correctly.
3. W.5, W.6, W.7, and W.8 are green in `test:appendix-w`; every `novel`- or `server`-class action
   has a row or a recorded exception with a reason.
4. `npm run assemble && npm run check:fast` prints `check:fast: PASS`; `npm run check` is green;
   `npm run test:all` matches or improves the increment-zero baseline recorded in the AAR's
   Session performance section.
5. The AAR ends `LOOP PAUSED` with no new action items; the programme is nine commits (or fewer
   if an increment is merged with the user's approval). Intermediate commits use `git commit`
   under §4.5; the final increment runs `session:close`.

Increment level: each increment's bar in §5 is met before the next increment starts.

## 9. Error-gate dry run

The claim-class gate is new and pattern-adjacent, so it gets a dry run before it is promised
green.

1. Enumerate every host action from the live schemas (`engine.tools.list()` or the
   `test-tool-surface` helper) and classify it in the code declaration. The live declaration is
   authoritative.
2. `spec/audit/claim-class-baseline.json` holds exceptions only: an action whose class cannot be
   inferred mechanically, with the reason it is an exception. It is not a second copy of the
   declaration.
3. Classify by reading each handler: `none` for reads, `session` for badge/context, `server` for
   the roster/codex/artifact store, `novel` for Novel persistence. Ambiguous entries are
   exceptions with a reason.
4. Run the completeness test before wiring it into `test:all`. Every finding is either corrected
   or recorded as an exception with a reason; an exception without a reason is a defect.
5. Only then does increment two promise the check green. If the action list exceeds 120 entries,
   the plan stops and asks whether to reduce granularity to per-tool.

**Existing-check discovery.** Before writing the gate, grep for a checker over the same finding
class (`action-conflicts.ts`, `check-traceability`, `test-appendix-w`, `test-tool-surface`). The
plan records the result in the increment's tasks file; if one covers it, extend it instead.

## 10. Risks

| Risk | Guard |
|---|---|
| The scene transition plan drops a side effect (countdown, reactivity, discovery, faction tick) | One panel group per commit; W.6 asserts the named panel; the 58-command suite runs after each group |
| A refusal still leaves a mutation on a panel added later | `apply` never validates; the red test adds a panel whenever the plan adds one |
| The claim map drifts from the schemas | The completeness test enumerates from live schemas, not a hand list |
| The gate over-flags and is baselined into silence | Dry-run classification in §9; entries require a reason; the baseline size is capped |
| Behavior changes break existing rows | Each change begins with a red row; the existing suite is the regression net |
| I4's required handle contradicts a normative REQ and a named test | The increment amends REQ-574 and T667 in the same commit; the old contract is not left standing |
| A programme increment is abandoned half-built | Each increment is one commit and one revert; the plan lists the rollback per increment |
| The full gate reddens mid-programme on the missing AAR | The AAR is created in increment zero with `LOOP OPEN` |
| `session:close` refuses a mid-programme close | Intermediate increments use `git commit`; only the final increment runs `session:close` |
| An open-turn marker survives as unintended persisted state | The marker lives in the existing session map and is documented as restart-scoped |
| The CalVer drifts if the programme crosses a date boundary | Re-run `npm run version-bump` and name the version surfaces before the first commit of a new date |

## 11. Verification

| Increment | Verification |
|---|---|
| I0 | `npm run assemble`, `npm run check:fast`, `npm run validate:sdd`, `npm run check-req-index`, coverage-register freshness |
| I1 | Red test by name on the pre-fix tree; audit entry present after re-reading the save; W.6 green; mutation check; `test:all` |
| I2 | Completeness test red/green; W.7 green; `test:fate`; tool-definition sync; `test:all` |
| I3 | W.6 rows; `test:narrative`; `test:all` |
| I4 | `test:workflow` rows; `test:surface-guards` (T667); W.6 row; tool-definition sync; `test:all` |
| I5 | `test:ruleset-gates` rows; W.8 green; `test:all` |
| I6 | `test:workflow` persistence row; W.6 row; `test:all` |
| I7 | Output-contract rows; `test:all` |
| I8 | `check-roadmap`; no runtime gate |

Unverified items are named in the AAR, never implied.

## 12. Rollback

- I0: one revert; no runtime surface.
- I1–I7: one revert per increment; no save-format change, so a revert never strands data. I4's
  REQ-574/T667 amendment reverts with the same commit.
- I8: remove the roadmap bullet.
- The programme can stop after any increment; the contract and the covered classes remain
  truthful for the increments that shipped.

## 13. Open questions

1. **Claim-class granularity.** Per action (default) or per tool? Per action is more precise and
   produces ~120 entries; per tool is smaller but cannot distinguish a read action from a write
   action inside one tool.
2. **Unrecorded turn at close.** The handle is now required for a record; the remaining call is
   whether the close warns (default) or refuses when a turn is open.
3. **Baseline ceiling.** Is 120 entries acceptable, or should the check start per-tool and narrow
   later? The default is per-action with a 120-entry stop-and-ask.
4. **Server-class naming.** The fourth class is called `server`; if you prefer `store` or
   `host`, the rename is a one-line change in increment zero.
