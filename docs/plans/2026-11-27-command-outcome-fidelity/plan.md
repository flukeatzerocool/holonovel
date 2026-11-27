Depth: standard · Changes how the software behaves: yes · Read time: ~8 min

## 1. What you asked for
*Did I get this right?*
You asked which remedy actually fits Holonovel — its mission, six goals, failure taxonomy, two
readers, and one-increment discipline — and then asked to draft that remedy as one plan. This
plan makes the engine's command replies commitments: a success is emitted only after the state
it names is committed and audited, and a command that cannot be applied refuses instead.

## 2. What changes for you
*Is this the change you expected?*
- A success reply becomes a commitment. If the engine says the coin went into the chest, the
  chest holds it and the audit log says so.
- A named failure mode and one contract make "the engine must not lie" checkable, not a matter
  of review vigilance.
- Commands that cannot be applied return a refusal naming the obstacle, instead of a success
  that quietly did nothing.
- The agreement fixture lives in the specification and is replayed by the existing world-model
  harness, so the fixture and the test cannot drift.
- Nothing new appears in the tool list, no saved Novel changes shape, and no migration runs.

## 3. Decisions I made for you
*Do any of these feel wrong?*
Standing rulings applied: one increment per session; green baseline before build; contracts
rather than implementations (Standing Rule 7); the specification is the source; the fixture and
test cannot drift; one commit for a spec increment.
1. **Contract and gate, not an architecture mandate.** *Rejected:* making the effect-carrying
   design normative. Why: the standing rule says requirements state what, not how.
   **Recommend: the contract states the observable invariant; the effect design is the reference
   implementation's tactic.**
2. **A named failure mode.** *Rejected:* folding it into the extraction failure. Why: this is a
   defect in execution and reporting, not extraction. **Recommend: a ninth mode.**
3. **The world-model transcript is the fixture.** *Rejected:* a standalone harness.
   **Recommend: an agreement table in the world-model appendix, replayed by the existing
   harness.**
4. **Core and standard verbs first.** *Rejected:* all ruleset-derived verbs now. Why: extended
   verbs come from installed packages and need their own contract. **Recommend: core and
   standard state-claiming verbs; extended verbs declared out.**
5. **The reference implementation carries the resolved object.** *Rejected:* a full command
   bus. Why: the command reader already crosses one seam, and a rewrite is the wrong blast
   radius for one increment. **Recommend: the reader returns the exact object it resolved; the
   writer applies that object; the missing placement writer is added; carried-item lookups
   normalise.**
6. **One commit.** *Rejected:* a concern split. Why: the harness is red until the fixture and
   the server agree; a spec increment stays one commit. **Recommend: one commit.**

## 4. What could go wrong
*[my homework]*
- **The fixture becomes implementation detail.** You would notice internal field names in the
  table. Guard: assert only observable outcomes and refusals. Likelihood: medium.
- **A new verb escapes the check.** You would notice a state-changing verb with no agreement
  row. Guard: a completeness check against the parser catalog's state-claiming flag.
  Likelihood: low.
- **A green gate still leaves two resolvers.** You would notice the maintenance cost, not a
  user-visible lie. Guard: the completeness check plus a single path in the reference
  implementation. Likelihood: medium.
- **Article-named objects start refusing.** You would notice "you're not carrying it" after a
  successful take. Guard: normalise inventory keys in the same increment. Likelihood: medium.
- **Consequences fire for the wrong object.** You would notice a take ticking the wrong clock,
  or a hazard resolving in the wrong room. Guard: key every consequence to the effect's
  resolved target; run the 58-command suite after each verb group. Likelihood: medium.
- **Case against doing this at all:** the engine is a narrator, and a strict commit rule could
  make play feel legalistic. Likelihood: low — the rule covers persistent state claims only,
  and refusals already carry corrective hints.

## 5. What it costs
*[my homework]*
- One plan, about one focused session (roughly 1.5 if the fixture grows): one failure mode, one
  REQ, one test row, one agreement table, a harness phase, resolved-key plumbing, the missing
  writer, key normalisation, and the bookkeeping gates — estimated.
- One increment, one commit; no user-data migration, no new tools, no new persisted groups,
  no save-format change — known.
- The full suite gains one server boot and about two dozen commands (22 state-claiming verbs
  plus `give`/`throw` controls), seconds against the existing three-minute run — estimated.
- Rollback: one revert. Cost 1 (reversible edit).

## 6. What I need from you
*[my homework, yours to overrule]*
- **Failure-mode treatment.** Default: a ninth mode. Alternative: extend the extraction mode's
  fault tree.
- **Scope.** Default: core and standard state-claiming verbs; extended verbs declared out.
- **Fixture authority.** Default: the new W.5 agreement table is the canonical fixture.

<!-- end decision brief -->

---

# Command-outcome fidelity — one resolution path, replayed from the specification

**Status:** plan, awaiting ruling
**Date:** 2026-11-27
**Roadmap:** none — a direct user request; the finding is P0 (demonstrated wrong output) and is
fixed in this increment.
**Resolves:** the command-outcome disagreement class. The review register gains a row in P6.
**Leaves scheduled:** the whole-server truth audit (not this increment), extended and
ruleset-derived verb coverage (declared out in §3), and the `run_command` snapshot/undo
question (unchanged).

## 1. Questions

The pitch settled the direction; this plan answers the execution questions.

1. **Does the project need a spec change or only a code fix?** Both, but in that order: a named
   failure and one contract make the invariant checkable, and the contract states what, not how
   (Standing Rule 7); the code change is the reference implementation that turns the gate green.
2. **Which verbs are state-claiming?** The core and standard catalog entries whose effect
   persists: move, take, drop, open, close, unlock, lock, put, insert, wear, remove, eat,
   drink, light, extinguish, switch on/off, sit, stand, enter, exit, climb. The narrative-branch
   verbs `give` and `throw` already have dedicated writers and are included as **control rows**;
   if a control row fails, its writer is fixed in this increment. Perception and flavour verbs
   (look, examine, search, read, listen, smell, touch, jump, wait, show, ask, tell, help) are
   out; `show` records only an audit entry, and `ask`/`tell` record an intent, not a world-state
   change.
3. **Where does the fixture live?** Appendix W, beside the existing world-model golden
   transcript, replayed by `holonovel/scripts/test-appendix-w.ts`. No second harness.
4. **How does the writer apply an effect without losing consequences?** The parser carries the
   canonical key; the writer applies that key and keeps the existing consequence blocks
   (countdowns, hazards, scene history, discoveries, audit) keyed to the same target.
5. **What is the completion bar?** See §7: W.5 green, the mutation check red, both gate modes
   green, `test:all` green, the spec artifacts indexed, the AAR `LOOP PAUSED`, one commit.

## 2. Research evidence

### 2.1 Demonstrated contradictions (current tree, fresh temp Novel)

Each pair is two consecutive engine responses, or a response and the state it names.

| Command | Engine said | State after |
|---|---|---|
| `close oaken door` from the far side | `[OK] You close the oaken door.` | `go south` still succeeds; the door never closed |
| `unlock oaken door` from the far side, twice | `[OK]` both times | A real unlock makes the second answer "already unlocked" |
| `drop lamp` while carrying "Brass Lamp" | `[OK] You drop the Brass Lamp.` | `inventory` still lists it |
| `put coin in chest` | `[OK] You put the coin in the chest.` | `inventory` still lists the coin; the chest is unchanged |
| `put coin in lamp` (not a container) | `[OK] You put the coin in the lamp.` | Nothing moves |
| `close pouch` while carrying it | `[OK] You close the Leather Pouch.` | `open pouch` answers "already open" |
| `take lantern`, then `wear lantern` | take `[OK]`; wear `[ERROR] You're not carrying 'lantern'` | `inventory` lists "The Lantern" |
| `exit` while not in a vehicle | `[OK] You get out.` | Nothing to get out of |

### 2.2 Root cause

- The parser decides `[OK]` and names the object (`holonovel/src/world/parser.ts:371-680`),
  then a separate writer re-resolves the same words (`holonovel/src/tools/world-model.ts:632-724`).
- `findMatchingThing` (`world-model.ts:1025`) is room-scope only; the parser's
  `getReachableThing` (`parser.ts:226`) also includes carried items (`:255`) and door
  references (`:245`). The comment at `parser.ts:224` claims they mirror; they do not.
- `drop` substring-matches in the parser (`holonovel/src/world/model.ts:340`) and
  equality-matches in the writer (`world-model.ts:701`).
- `put`/`insert` return `[OK]` (`parser.ts:490`, `:1020`) and have no writer at all;
  `handlePut` also never verifies the item is held and accepts a non-container target.
- Inventory stores the full name (`world-model.ts:686`); `wear`/`remove`/`eat` look up a bare
  key (`parser.ts:744`), so a taken object can become unusable while still listed.

### 2.3 Why the project's goals condemn it

- §1: "Prose is rendered against engine truth; truth is never reconstructed from prose."
- Fidelity goal: "a missing mechanic is reported, never invented (F1, F4; REQ-011, REQ-058)."
- Legibility goal: "every consequence is inspectable: what rolled, what ruled, what changed,
  and why (REQ-040, REQ-174, REQ-589)."
- The product test: "does the engine govern the consequences, and does the player govern the
  authorship?" A false success lets prose govern the consequence.
- Standing Rule 6: "LLMs propose intentions; the engine validates and executes."
- The failure-mode table (§3, F1–F8) has no row for this defect.

### 2.4 Existing machinery to reuse

- `applyWorldEffect` (`holonovel/src/index.ts:6400`) is a typed effect union with an applier
  returning `{applied, warning}` and a snapshot only when it applies. Reuse its shape.
- `stateFingerprint` and `stateDelta` (`holonovel/scripts/lib/playtest-lib.ts:97,225`) already
  model before/after state; `coupling_failure` (`:459`) and `world_population_failure` (`:445`)
  are the movement-only and NPC-only agreement predicates. The new gate is wider and lives in
  the Appendix W harness, not the oracle.
- The audit log (`REQ-040a`) is the project's commit record and tamper-evident sequence; a
  mutating `[OK]` with no audit entry is itself a defect.
- `test-appendix-w.ts` already boots the server, reads the specification, and asserts
  prefixes and contracts. The agreement phase extends it; no new command or manifest row.

## 3. Scope

**In scope.**
- §3 failure mode F9 and its fault tree; the "eight failure modes" count becomes nine.
- One new REQ, REQ-196g, in §5.10; test row T799 in Appendix F; the Appendix E manifest row.
- Appendix W.5: a convertible source block and an agreement table for the state-claiming verbs.
- The agreement phase in `holonovel/scripts/test-appendix-w.ts`, including the completeness
  check against the parser catalog and the mutation check.
- `ParserResult.effect`, the state-claiming handlers that populate it, and `applyCommandEffect`
  in the writer.
- The missing `put`/`insert` writer; `handlePut`'s held-item and target-kind validation.
- Inventory key normalisation for `wear`/`remove`/`eat`/`drink`.
- The `REQ-376a1` mapping (I1 and I3), the `REQ-376a2` proposal for a new I19
  command-outcome-agreement sub-workflow, and one agreement assertion in I3.
- Bookkeeping: review register, requirement index, coverage register, fingerprint/version
  regeneration, CHANGELOG, plan/tasks/AAR.

**Out of scope.**
- A whole-server truth audit; extended and ruleset-derived verbs; the command-bus rewrite.
- Fingerprint widening in the playtest oracle; `run_command` undo snapshots.
- Prose or refusal wording changes, except the `handleExit` refusal: today it claims an exit
  that did not happen, so this increment corrects that one message (`parser.ts:830-832`).
- New tools or parameters; save-format changes.
- The movement predicate (already fixed in the 2026-11-27 G2 increment); W.5 keeps a control
  row for it.

## 4. Design

### 4.1 The parser effect

Add one optional field to `ParserResult` (`holonovel/src/world/parser.ts:21-30`):

```ts
export type CommandEffect =
  | { kind: "move"; room: string }
  | { kind: "take"; thing: string }
  | { kind: "drop"; thing: string }
  | { kind: "open" | "close"; thing: string }
  | { kind: "lock" | "unlock"; thing: string }
  | { kind: "put"; thing: string; target: string; placement: "container" | "supporter" | "room" }
  | { kind: "wear" | "remove" | "eat" | "drink"; thing: string }
  | { kind: "light" | "extinguish"; thing: string }
  | { kind: "switch"; thing: string; on: boolean }
  | { kind: "sit"; thing: string }
  | { kind: "stand" }
  | { kind: "enter"; thing: string }
  | { kind: "climb"; thing: string; room: string };

export interface ParserResult {
  // ...existing fields...
  /** REQ-196g — the resolved persistent effect; present only on a success. */
  effect?: CommandEffect;
}
```

**Canonical key:** the `world.things` map key, `thing.name.toLowerCase()`; inventory entries
use the same string, so an article-named thing stores `"the lantern"`. Each state-claiming
handler sets `effect` with that key from the object it already resolved. The effect is present
only on the parser's `[OK]`; a refusal or a disambiguation has no effect. `handlePut` returns
`{kind: "put", thing, target, placement}`; `handleGo` returns `{kind: "move", room:
targetRoom.name}`; `handleClimb` returns
`{kind: "climb", thing, room}` for the room's `up` or `climb` exit, or refuses with
`[WARNING] There is nowhere to climb from here.` when no exit exists. `exit` is not an effect:
the pre-dispatch vehicle block already handles it and returns before the parser runs, so
`handleExit` is reachable only when the actor is not in a vehicle and refuses
`[WARNING] You are not in a vehicle.` (the W.5 control row). `give` and `throw` keep their
narrative-branch writers; they are W.5 control rows, not effect targets.

### 4.2 The writer

Replace the re-resolution blocks in `holonovel/src/tools/world-model.ts` with one applier:

```ts
function applyCommandEffect(
  novel: NovelState,
  entity: Entity | undefined,
  command: string,
  effect: CommandEffect,
  currentRoom: string | null,
): { applied: boolean; warning?: string; hazardWarnings: string[] }
```

The effect is present only on the parser's `[OK]`, and the writer applies whenever an effect
exists; replace the `okAction` gate (`world-model.ts:635`) with `result.effect !== undefined`.
When the apply cannot proceed, it returns `applied: false` with a `warning` (a truthful
`[WARNING]` refusal naming the obstacle, for example `stand` when nothing is seated) or without
one (an internal target that vanished mid-call, reported as `[ERROR] [STATE_CONFLICT]`). There
is no warning-with-applied-state case.

- It looks up the target by canonical key; a missing key returns `applied: false` (the caller
  then returns `[ERROR] [STATE_CONFLICT]`, never the parser's success text).
- It applies the persistent change, then fires the existing consequences keyed to the same
  target: countdowns (`thing_take`, `room_enter`), hazards, scene history, discoveries,
  exploration knowledge, vehicle moments, and the audit entry.
- It returns the hazard warnings for the response tail; the parser's success prose is rendered
  after the apply, so wording and hints are preserved.
- `put`/`insert`: set `thing.location = targetThing.name`, `thing.locationType = placement`,
  clear the inventory entry for a held thing, audit. The parser refuses an unheld thing, a
  closed container, and a non-container target; the writer does not re-check.
- `take`: push the canonical key (already `thing.name.toLowerCase()`), clear location, fire the
  bundle/countdown/knowledge consequences.
- `drop`: remove the entry by the effect's key (not by re-matching text), set the room location,
  audit.
- `open`/`close`/`lock`/`unlock`: set the field on the canonical key; the parser has already
  checked reachability, lock state, and key possession, so the writer does not re-check.
- `wear`/`remove`/`eat`/`drink`/`light`/`extinguish`/`switch`/`sit`/`enter`: set the field or
  move the actor by the effect.
- `stand`: clear `sitting`; when it is already unset, return `[WARNING] You are not sitting.`
  instead of a false success.
- `climb`: move the party to `effect.room` and keep the hazard/countdown calls; the handler has
  already refused when there is no up exit.
- `move`: set the party's room, scene location, ledger, countdowns, hazards, reactivity,
  discoveries, persistence — the existing writer consequence block
  (`world-model.ts:641-676`), keyed to `effect.room`. `resolveGoMovement` returns only
  `{newRoom, result}`; the consequences stay in the writer.
- `resolveGoMovement` (`parser.ts:1029`) takes the already-dispatched result and reads
  `result.effect.room` instead of re-dispatching; the non-mutating `resolve` action keeps
  working on the same field.

### 4.3 Key normalisation

`handleWear`, `handleRemove`, `handleConsume` resolve the target with `getThing(target, ctx)`
(which is article-tolerant) and compare the inventory entry by normalised name, instead of
`ctx.world.things.get(target.toLowerCase())`. Inventory entries stay the stored canonical key
(`"the lantern"` for the article-named control); only the comparison normalises. W.5 uses the
raw key inside `inventory["..."]`. No inventory format change.

### 4.4 The catalog flag

Add `stateClaiming?: true` to the `ParserCommand` interface (`holonovel/src/world/model.ts:255-265`)
and to the state-claiming entries in `PARSER_CATALOG` (`:271-323`). The harness imports the
catalog and asserts every flagged verb has a W.5 row; the flag is also the source for the task
inventory.

### 4.5 The fixture

Appendix W gains:

- `### W.5 Command-outcome agreement` — a note that this is the REQ-196g fixture, replayed by
  `test:appendix-w`, and that it asserts observable outcomes only.
- `#### W.5.1 Fixture source` — one convertible block with the props the rows need: two rooms
  joined by an open door, a container (open), a supporter, a portable thing, a wearable named
  with an article, an edible, a light source, a switchable device, a vehicle, and a climbable
  thing with an `up` exit.
- `#### W.5.2 Agreement table` — columns `Verb | Command | Expected outcome | Evidence`, one row
  per state-claiming verb. Examples: `move | go north | OK; room["room b"]; audit |
  room["room b"]`; `put | put coin in chest | OK; not inventory["silver coin"];
  thing["silver coin"].location="Wooden Chest"; audit | thing["silver coin"]; inventory`;
  `put | put coin in lamp | ERROR | inventory`; `close | close pouch | OK;
  thing["leather pouch"].open=false; audit | thing["leather pouch"]`.
- Cell grammar: the `Expected outcome` cell is a prefix optionally followed by `; <predicate>`
  clauses, where a predicate is `inventory["<key>"]`, `not inventory["<key>"]`,
  `thing["<key>"].<field>=<value>`, `entity.<field>=<value>`, `room["<key>"]`, or `audit`.
  Values containing spaces are quoted. A refusal prefix (`WARNING` or `ERROR`) asserts no
  persistent change unless a predicate follows. The `Evidence` cell is a semicolon-separated
  list of surfaces the diagnostic prints (`inventory`, `thing["<key>"]`, `room["<key>"]`,
  `world`, `audit`, `entity[<id>]`); the predicate is authoritative, the evidence is the
  diagnostic. Inventory keys are the stored raw key, so the article-named control appears as
  `inventory["the lantern"]`.
- The fixture version marker becomes 3 with a changelog comment naming REQ-196g and REQ-277.

### 4.6 The harness

`holonovel/scripts/test-appendix-w.ts` gains an agreement phase:

1. Parse W.5.1 and W.5.2 from `spec/appendices-fixtures.md` (same fenced-block reader as W.1/W.3,
   plus a Markdown-table reader). A malformed table fails with the file and line.
2. Add two readers: `readNovel()` reads the active Novel's JSON under
   `DATA_DIR/novels/<slug>.json` and exposes `inventory`, `entity`, `thing`, and `room`;
   `readAudit()` reads `audit://novel`. No new tool or diagnostic is added.
3. Boot a fresh Novel, convert W.5.1, create the active character and the control NPC.
4. For each row: run the command; assert the expected prefix; on success, evaluate each
   predicate against `readNovel()` and assert an audit entry for the command via `readAudit()`;
   on refusal, assert no state change and no audit entry.
5. Completeness: import `PARSER_CATALOG` from `../src/world/model.js`; every `stateClaiming`
   verb must have at least one row; fail by verb name when one is missing.
6. Print the row count and the covered verb set; the existing W.4 contract count stays.
7. Mutation check (build step, recorded in the AAR): revert the `put` writer and confirm the
   phase fails by name; restore.

### 4.7 The spec contract

**REQ-196g — Command outcome fidelity.** A parser command that asserts a persistent world-state
change SHALL commit that change and record it in the audit log before the response is emitted; a
change that cannot be applied refuses, naming the obstacle, and an internal target that vanished
mid-call is a state conflict. The response prefix, the audit entry, and the committed state SHALL
agree for every success that asserts a change to a thing's location, containment, a door's open
or locked state, the actor's inventory, or a worn item. *Acceptance criterion:* a move through
an open door, a put into an open container, a drop by partial name, and a close of a carried
container all change the state they name and leave an audit entry; an obstacle returns
`[WARNING]` or `[ERROR]` with the state unchanged. _Check:_ T799.

The body is 783 characters against the 800-character limit; the plan-review §6 bounded-prose
check records the count before the edit.


## 5. Phases

### P0 — Baseline (no dependencies)

- `npm run status`; record the work queue.
- `npm run check:fast` un-piped; capture the trailing `check:fast: PASS|FAIL` line.
- `npm run test:all`; record the baseline result (the attribution point for regressions).
- Confirm no existing command-wide agreement check: grep `coupling_failure`, `state_delta`, and
  `verb === "put"`; record the movement-only and NPC-only predicates (existing-check
  discovery).

### P1 — Red tests and inventory (P0)

- R1: `put coin in chest` → `[OK]`, coin still in inventory. Record.
- R2: `drop lamp` with "Brass Lamp" held → `[OK]`, still carried. Record.
- R3: `close oaken door` from the far side → `[OK]`, `go south` still succeeds. Record.
- R4: `take lantern`, `wear lantern` → take `[OK]`, wear `[ERROR]`. Record.
- R5 (control): `go north` through an open door moves; the G2 predicate stays green.
- Inventory the state-claiming verbs from `PARSER_CATALOG`; a verb the plan's §3 list omits
  amends the plan before P2.

### P2 — Spec artifacts (P1)

- `spec/01-foundations.md`: "eight" → "nine"; the F9 table row; the F9 fault tree.
- `spec/02-requirements.md`: REQ-196g after REQ-196f. Keep the body under the 800-character
  limit, one paragraph, no bullets, `_Check:_ T799`.
- `spec/appendices-reference.md`: the Appendix E row `| REQ-196g | Parser command dispatch
  (Part g) | 2026-11-27 |`; T799 after T798.
- `spec/appendices-fixtures.md`: W.5.1, W.5.2, the fixture version 3 marker and changelog.
- `spec/build-phase-map.md`: only if its Appendix W subsection count changes; verify first.
- Confirm the §5 map row `5.10` (`195–202`) already covers REQ-196g, so no map edit is
  expected; `validate:sdd` is the check.
- `npm run assemble && npm run validate:sdd` to catch shape, length, and cross-reference
  failures before the harness exists.

### P3 — Harness, red (P2)

- Extend `test-appendix-w.ts` with the W.5 parser, the replay, the audit assertion, the
  completeness check, and the coverage report.
- Run it: R1–R4 fail; R5 passes. Record the failure names.

### P4 — Engine (P3)

- `parser.ts`: the `CommandEffect` type, `ParserResult.effect`, and the state-claiming handlers.
- `world-model.ts`: `applyCommandEffect`; replace the re-resolution blocks; add put/insert;
  key the consequences to the effect.
- `model.ts`: `stateClaiming?: true` on the interface and the catalog entries.
- `parser.ts`: `handlePut` held-item and non-container validation; `handleWear`/`handleRemove`/
  `handleConsume` normalisation.
- `parser.ts:830-832`: `handleExit` returns `[WARNING] You are not in a vehicle.`; the
  pre-dispatch vehicle block keeps the real exit, so no effect is needed.
- `resolveGoMovement`: read the effect; no second dispatch.

### P5 — Green and mutation check (P4)

- `npm --prefix holonovel run test:appendix-w` → green; the W.5 row count and covered verb
  set are printed.
- Mutation: remove the `put` writer (or revert one effect key) and confirm the phase fails by
  name; restore.
- `npm run test:all` → 58 commands green (or the baseline count).

### P6 — Wiring and bookkeeping (P5)

- Review register: a row for the finding with the predicate (`world-model.ts:635`), the
  command reproductions, severity P0, disposition `Resolved` after P5.
- `holonovel/DECISIONS.md`: the REQ-196g requirement-index row, the REQ-376a1 mapping (I1 and
  I3), the REQ-376a2 proposal for a new **I19 — command-outcome agreement** sub-workflow
  (recorded as a finding in DECISIONS (6) and the review register), the spec-hash/spec-update
  entry, and the F9 note.
- Regenerate: `npm run validate -- --write-register`; `check-req-index` with its write flag;
  `npm run build-order` (fingerprints, CalVer, starter, lockfile, server.json) after the last
  spec edit.
- Coverage: classify REQ-196g as implemented, bucket C (T799 cited and exercised by the
  Appendix W harness); run `HOLONOVEL_IMPL_STRICT=1 npm run validate` and record the result.
  If the audit still reports bucket A, record the strict-mode gap as a dated `ROADMAP.md`
  item rather than leaving it silent.
- Pattern Buffer: add the agreement assertion to I3 and run
  `npm --prefix holonovel run test:pattern-buffer`; record the I19 proposal.
- `npm run assemble` once more; `npm run check` and `npm run check:fast`.

### P7 — Close (P6)

- AAR: every finding dispositioned; the mutation check recorded; `LOOP PAUSED`.
- `## Changelog entry` block at the end of the AAR; `npm run session:close` renders it into
  `CHANGELOG.md`; one commit.
- `npm run test:package-smoke` is not required (no package-surface change), but the publish
  pipeline will run it on the next ship.

## 6. Blast radius

| File | Change |
|---|---|
| `spec/01-foundations.md` | F9 row, fault tree, "eight" → "nine" |
| `spec/02-requirements.md` | REQ-196g |
| `spec/appendices-reference.md` | Appendix E row; T799 row |
| `spec/appendices-fixtures.md` | W.5.1, W.5.2, version 3 marker |
| `spec/build-phase-map.md` | Only if the Appendix W subsection count changes |
| `spec/audit/review-register.md` | The finding row and disposition |
| `spec/audit/req-coverage.md` | Regenerated |
| `spec/audit/evidence-linkage-baseline.json` | Regenerated only if the new REQ is unbaselined |
| `holonovel/src/world/parser.ts` | `CommandEffect`, `ParserResult.effect`, handlers, put validation, key normalisation, `resolveGoMovement` |
| `holonovel/src/world/model.ts` | `stateClaiming` on the catalog entries |
| `holonovel/src/tools/world-model.ts` | `applyCommandEffect`, put/insert writer, consequence keying |
| `holonovel/scripts/test-appendix-w.ts` | W.5 parser, replay, audit assertion, completeness |
| `holonovel/scripts/run_pattern_buffer.ts` | I3 agreement assertion |
| `holonovel/DECISIONS.md` | Requirement index, I1/I3 mapping, I19 proposal, coverage class, F9 note |
| `holonovel/package.json`, `holonovel/server.json`, `holonovel/package-lock.json` | CalVer advance via `build-order` |
| `holonovel/src/generated/g7-attestation.ts` | Regenerated if anchors move |
| `holonovel.md` | Regenerated by `npm run assemble` |
| `CHANGELOG.md` | One dated block |
| `docs/plans/2026-11-27-command-outcome-fidelity/` | `plan.md`, `tasks.md`, `aar.md` |

**Sizes.** Parser/writer changes L (the core of the increment); the harness and Appendix W M;
the REQ, failure mode, registers, and generated artifacts S. Rollback cost 1 (reversible edit).

**Commit shape.** One spec increment, one commit. The harness is red until the fixture and the
server agree, so the spec, fixture, harness, and engine changes are atomic. The ~300-line
guideline is waived for that reason, recorded here rather than discovered at close. A red
baseline, if one exists, is fixed first as its own commit.

## 7. Done bar

This increment is done when all of the following hold, checked in this session.

1. `npm --prefix holonovel run test:appendix-w` passes, prints the W.5 row count and covered
   verb set, and the mutation check fails by name when the `put` writer is reverted.
2. Every state-claiming verb in `PARSER_CATALOG` has a W.5 row; the completeness check fails
   when one is removed.
3. R1–R4 are green, R5 (the G2 movement control) stays green, and the `handleExit` refusal is
   green.
4. F9, REQ-196g, T799, and W.5 are present, indexed, and cross-referenced; the REQ index and
   coverage register are current; `validate:sdd` has zero errors; `HOLONOVEL_IMPL_STRICT=1
   npm run validate` reports REQ-196g bucket C, not bucket A.
5. `npm run assemble && npm run check:fast` prints `check:fast: PASS`; `npm run check` is
   green; `npm run test:all` matches or improves the P0 baseline.
6. The review register row is `Resolved`; the DECISIONS requirement index, the I1/I3 mapping,
   and the I19 proposal carry REQ-196g; the spec hash and CHANGELOG are current.
7. The AAR ends `LOOP PAUSED` with no new action items; the increment is one commit.

## 8. Risks

| Risk | Guard |
|---|---|
| The effect drops a consequence (countdown, hazard, discovery, scene history) | Key every consequence to the effect target; run the 58-command suite after each verb group; W.5 asserts the named state, not the consequence |
| The fixture becomes implementation detail | W.5 asserts observable outcomes and refusals only; review against Appendix M |
| A new state-claiming verb escapes | `stateClaiming` on the catalog plus the completeness check; extended verbs declared out |
| Article-named objects refuse after take | Normalise inventory lookups in the same increment; a W.5 row covers the lantern |
| The audit assertion couples to key names | Assert that an entry exists for the command, not its field names |
| The spec body exceeds the 800-character limit | Draft to ~700; `validate:sdd` is the check; trim before P3 |
| The Pattern Buffer mapping is claimed but not exercised | Add one agreement assertion to I3, or record the mapping as a proposal per REQ-376a2 |
| The suite runtime grows | One boot and ~24 commands; measure and report |
| Anchor drift after spec edits | `fix-anchors`, G7 attestation, phase-map, `check-anchors` |

## 9. Open questions

None outstanding at drafting. The defaults in the brief's §6 are encoded in P2/P4; a changed
default is a plan amendment before P2, not an improvisation during P4.

## 10. References

- §1 mission, goals, and the product test: `spec/01-foundations.md:107-200`
- Failure-mode table: `spec/01-foundations.md:292-310`
- Standing Rules 6–7: `spec/01a-constitution.md:18-30`
- REQ-196a–f: `spec/02-requirements.md:3292-3308`
- REQ-283a verb tiers: `spec/02-requirements.md:3310`
- REQ-376a1 sub-workflow mapping: `spec/02-requirements.md:3855`
- Parser result and handlers: `holonovel/src/world/parser.ts:21-30,371-680,1029-1072`
- Writer: `holonovel/src/tools/world-model.ts:632-724,1025`
- Effect precedent: `holonovel/src/index.ts:6400`
- Oracle predicates: `holonovel/scripts/lib/playtest-lib.ts:97,225,445,459`
- Appendix W: `spec/appendices-fixtures.md:778-971`
- Appendix E/F: `spec/appendices-reference.md:890-895,1992`
- Engine contract, state authority: `docs/engine-contract.md:34-70`
- Prior increment: `docs/plans/2026-11-26-g2-golden-replay/plan.md`
- External: Inform 7 §12.2 (Check → Carry out → Report); "Parse, don't validate" (Alexis King)
