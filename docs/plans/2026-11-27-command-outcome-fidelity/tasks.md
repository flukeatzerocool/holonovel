# Tasks — command-outcome fidelity

Dependency order. Each task names its predicate and the check that proves it.

## T1 — Baseline (no dependencies)

- [ ] `npm run status` and record the reported work queue.
- [ ] `npm run check:fast` un-piped; capture the trailing `check:fast: PASS|FAIL` line.
- [ ] `npm run test:all` and record the baseline command/assertion counts (the attribution
      point for every later regression).
- [ ] `grep -rn "coupling_failure\|world_population_failure\|state_delta" holonovel/scripts`
      and record the movement-only and NPC-only agreement predicates.
- [ ] `grep -rn "verb === \"put\"\|verb === \"insert\"" holonovel/src` and record that no
      writer exists.
- Predicate: nothing is edited before a green baseline and the existing-check inventory are
  recorded.

## T2 — Red tests and verb inventory (T1)

- [ ] R1: fresh Novel with the W.5 source; `take coin`; `put coin in chest`; assert the response
      is `[OK]`, then read `inventory` and `thing://silver%20coin`; record the failure (the
      coin is still carried).
- [ ] R2: `take lamp` (matches "Brass Lamp"); `drop lamp`; assert `[OK]` and `inventory`;
      record the failure (still carried).
- [ ] R3: `go north` through an open door; `close oaken door`; `go south`; assert the response
      is `[OK]` and the door resource still reports `open=true`; record the failure.
- [ ] R4: `take lantern` (thing named "The Lantern"); `wear lantern`; assert take is `[OK]` and
      wear is `[OK]`; record the failure (wear returns `[ERROR] [NOT_FOUND]`).
- [ ] R5 control: `go north` through an open door moves the entity; the G2 movement predicate
      stays green.
- [ ] Inventory `PARSER_CATALOG` (`holonovel/src/world/model.ts:271-323`) and list every
      state-claiming verb, including the `give`/`throw` control rows; a verb the plan's §3
      list omits amends the plan before T3.
- Predicate: five named red tests, each recording the exact response and the state it
  contradicts; the verb inventory is written down.

## T3 — Failure mode F9 (T2)

- [ ] `spec/01-foundations.md`: change "eight failure modes" to "nine".
- [ ] Add the F9 table row after F8: the response asserts a persistent change the state did
      not commit; mitigation is one resolution path plus the agreement replay.
- [ ] Add `**F9 — Reported outcomes diverge from committed state.**` after the F8 fault tree,
      with leaves for two resolvers, a missing writer, a silent writer no-op, and the absent
      gate.
- [ ] `npm run assemble` and confirm the section renders in `holonovel.md`.
- Predicate: §3 names the defect and points at REQ-196g and Appendix W.5.

## T4 — Contract REQ-196g and T799 (T3)

- [ ] Add REQ-196g after REQ-196f in `spec/02-requirements.md`, using the body in plan §4.7.
      One paragraph, no bullets, `_Check:_ T799`, body under 800 characters.
- [ ] Add `| REQ-196g | Parser command dispatch (Part g) | 2026-11-27 |` after the REQ-196f row
      in Appendix E (title exactly as written).
- [ ] Add the T799 row after T798 in Appendix F: "Command-outcome agreement: a move through an
      open door, a put into an open container, a drop by partial name, and a close of a carried
      container change the named state and leave an audit entry; an obstacle returns
      `[WARNING]`/`[ERROR]` with the state unchanged; every state-claiming catalog verb has a
      row. | REQ-196g".
- [ ] `npm run assemble && npm run validate:sdd`; fix shape, length, and cross-reference
      failures.
- Predicate: the REQ is one valid paragraph, the test ID resolves, and the manifest row exists.

## T5 — Appendix W.5 fixture (T4)

- [ ] Add `### W.5 Command-outcome agreement` after W.4: a note that this is the REQ-196g
      fixture, replayed by `test:appendix-w`, asserting observable outcomes only.
- [ ] Add `#### W.5.1 Fixture source` with one convertible block: two rooms joined by an open
      door; an open container; a supporter; a portable thing; a wearable named with an article
      ("The Lantern"); an edible; a light source; a switchable device; a vehicle; a climbable
      thing with an `up` exit to a loft.
- [ ] Keep every kind and property line on the bare map key (`Wooden Chest is a container.`,
      `Rope Ladder is climbable.`); the leading-article `The Lantern` is the deliberate
      article-name control, and its property line must match its stored name.
- [ ] Create the `give`/`throw` control NPC with `manage_npc (location: "The Vault")` after the
      world converts, so the narrative-branch writers resolve it in the active room.
- [ ] Add `#### W.5.2 Agreement table` with one row per state-claiming verb, plus the
      `give`/`throw` control rows. Columns: `Verb | Command | Expected outcome | Evidence`.
      Use the plan §4.5 cell grammar: a prefix, optional `;` predicates, and an evidence list.
- [ ] Include refusal rows: put an unheld thing, put into a non-container, put into a closed
      container, exit outside a vehicle, climb with no up exit, stand while not sitting.
- [ ] Bump the fixture marker to version 3 with a changelog comment naming REQ-196g and REQ-277.
- [ ] Verify the W.5.1 source converts with zero warnings in-process
      (`convertSource(W5, createEmptyWorldModel())`).
- Predicate: every state-claiming verb from T2 has a row; the source expresses every row's
  setup; the table uses observable evidence only.

## T6 — Harness: W.5 parse and replay (T5)

- [ ] Extend `holonovel/scripts/test-appendix-w.ts` with a Markdown-table reader and a
      `fencedBlockAfter` call for W.5.1; fail with `spec/appendices-fixtures.md:<line>` and the
      offending text on a malformed block or row.
- [ ] Add `readNovel()` (the active Novel's JSON under `DATA_DIR/novels/<slug>.json`) and
      `readAudit()` (`audit://novel`); no new tool or diagnostic.
- [ ] Boot a fresh Novel, convert W.5.1, create the active character and the control NPC.
- [ ] For each row: run the command; assert the prefix; on success, evaluate the predicates
      against `readNovel()` and assert an audit entry via `readAudit()`; on refusal, assert no
      state change and no audit entry.
- [ ] Print the row count and the covered verb set.
- [ ] Run the harness; R1–R4 fail by name; R5 stays green.
- Predicate: the harness reads the fixture out of the specification and names each red failure.

## T7 — Harness: completeness (T6)

- [ ] Import `PARSER_CATALOG`; assert every `stateClaiming` verb has at least one W.5 row;
      fail by verb name when one is missing.
- [ ] Add a negative check: remove one row in a scratch copy and confirm the completeness check
      fails by name (restore).
- Predicate: a new state-claiming verb cannot ship without an agreement row.

## T8 — Engine: effect type (T6)

- [ ] Add `CommandEffect` and `ParserResult.effect` to `holonovel/src/world/parser.ts:21-30`.
- [ ] Add `stateClaiming: true` to the state-claiming `PARSER_CATALOG` entries
      (`holonovel/src/world/model.ts:271-323`); leave perception and flavour verbs unflagged.
- [ ] `npm run typecheck` (root and `holonovel`).
- Predicate: the type compiles and the catalog flag matches the T2 inventory.

## T9 — Engine: handlers populate effects (T8)

- [ ] `handleGo` → `{kind: "move", room}`; `handleTake` → `{kind: "take", thing}`;
      `handleDrop` → `{kind: "drop", thing}`; `handleOpen`/`handleClose`/`handleUnlock`/
      `handleLock` → `{kind, thing}`.
- [ ] `handlePut`/`handleInsert` → `{kind: "put", thing, target, placement}`.
- [ ] `handleWear`/`handleRemove`/`handleConsume` → `{kind, thing}`; `handleLightExtinguish` →
      `{kind, thing}`; `handleSwitch` → `{kind: "switch", thing, on}`; `handleSit`/`handleStand`;
      `handleEnter`; `handleClimb` → `{kind: "climb", thing, room}` or a no-exit refusal.
- [ ] `handleExit` refuses `[WARNING] You are not in a vehicle.` (the pre-dispatch vehicle block
      handles a real exit); `handleStand` is overridden by the applier when `sitting` is unset.
- [ ] A refusal returns no effect; a disambiguation returns no effect.
- Predicate: every success on a state-claiming handler carries the canonical key it resolved.

## T10 — Engine: applier for move/take/drop/door state (T9)

- [ ] Add `applyCommandEffect` to `holonovel/src/tools/world-model.ts` with the shape in plan
      §4.2; a missing key returns `applied: false`.
- [ ] Replace the go block (`:639-677`) with the effect's room plus the existing consequence
      calls; keep party movement, scene ledger, countdowns, reactivity, hazards, discoveries,
      and persistence.
- [ ] Replace the take/drop blocks (`:683-713`) with the effect's key; remove the text
      re-resolution.
- [ ] Replace the open/close/unlock/lock block (`:714-724`) with the effect's key; no
      reachability re-check.
- [ ] Render the parser's success text only after `applied: true`; on `applied: false`, return
      `[ERROR] [STATE_CONFLICT]` naming the vanished target.
- [ ] Audit every applied effect before the response is returned.
- Predicate: R1's `put` still needs T11; R2 and R3 go green; `npm run test:all` unchanged.

## T11 — Engine: put/insert writer and validation (T10)

- [ ] Add the `put`/`insert` effect to `applyCommandEffect`: set `thing.location = target` and
      `thing.locationType = placement`; clear the inventory entry for a held thing; audit.
- [ ] `handlePut`: require the thing to be held (normalised inventory match); refuse a target
      that is neither a container nor a supporter with `[ERROR] [RULE_VIOLATION]`; refuse a
      closed container as today.
- [ ] R1 goes green; add a W.5 row for the non-container refusal (if not already present).
- Predicate: `put coin in chest` moves the coin; `put coin in lamp` refuses and changes nothing.

## T12 — Engine: inventory key normalisation (T11)

- [ ] `handleWear`/`handleRemove`/`handleConsume`: resolve the target with `getThing(target,
      ctx)` and compare the inventory entry by normalised name; no inventory format change.
- [ ] R4 goes green; `inventory` still lists "The Lantern".
- Predicate: a taken article-named thing can be worn, removed, eaten, or drunk by its bare name.

## T13 — Engine: remaining verbs (T12)

- [ ] `light`/`extinguish`, `switch`, `sit`/`stand`, `enter`/`exit`, `climb`: apply by effect;
      keep the survival-resource early return and the vehicle block's reordering.
- [ ] `climb` moves the party and preserves the hazard/countdown calls.
- [ ] `exit` refuses when the actor is not in a vehicle; the W.5 row asserts the refusal.
- [ ] Run `npm run test:all`; fix any regression named by the suite.
- Predicate: every W.5 row is green and the suite matches the T1 baseline.

## T14 — Mutation check (T13)

- [ ] Remove the `put` writer branch and run `npm --prefix holonovel run test:appendix-w`; the
      agreement phase must fail by name (the `put coin in chest` row).
- [ ] Restore the branch; rerun green.
- [ ] Record the exact failing message in the AAR.
- Predicate: the gate bites on the defect it was written for.

## T15 — Pattern Buffer mapping (T14)

- [ ] Add the REQ-196g mapping to the Holonovel sub-workflow-to-REQ table in
      `holonovel/DECISIONS.md` (6): I1 (parser sweep) and I3 (object interaction).
- [ ] Record the REQ-376a2 proposal for a new **I19 — command-outcome agreement** sub-workflow
      in DECISIONS (6) and the review register; it is a finding, not a blocker.
- [ ] Add one agreement assertion to the I3 harness (`holonovel/scripts/run_pattern_buffer.ts`):
      a `put` or `drop` whose `[OK]` must change the named state.
- [ ] `npm --prefix holonovel run test:pattern-buffer` and record the result.
- Predicate: REQ-376a1 has a mapping that is exercised, not only named, and REQ-376a2 has a
  recorded new-sub-workflow proposal.

## T16 — Bookkeeping (T15)

- [ ] `spec/audit/review-register.md`: add the finding row (predicate `world-model.ts:635`,
      reproductions, P0) and set `Resolved` after T14.
- [ ] `npm run validate -- --write-register` to refresh `spec/audit/req-coverage.md`; confirm
      REQ-196g is implemented, bucket C (T799 cited and exercised by the Appendix W harness).
- [ ] `HOLONOVEL_IMPL_STRICT=1 npm run validate`; record the result. If REQ-196g is bucket A,
      record the strict-mode gap as a dated `ROADMAP.md` item.
- [ ] `npm run validate -- --write-linkage-baseline` only if the new REQ is reported
      unbaselined; assign the disposition and evidence.
- [ ] `npm run check-req-index -- --write` (or its documented write flag) to refresh the
      DECISIONS requirement index.
- [ ] `holonovel/DECISIONS.md`: the F9 note and the REQ-196g index row.
- [ ] `npm run build-order` after the last spec edit (fingerprints, CalVer, starter, lockfile,
      server.json). Confirm the version advanced exactly once.
- Predicate: every generated register is current and no gate reports drift.

## T17 — Gates (T16)

- [ ] `npm run assemble`; then `npm run check:fast` un-piped; capture the trailing
      `check:fast: PASS|FAIL`.
- [ ] `npm run check` (full proofreading pass).
- [ ] `npm run test:all`; compare to the T1 baseline.
- [ ] `npm run check:anchors`; run `fix-anchors` first if the spec edits moved anchors.
- Predicate: all three gate modes green; the suite matches or improves the baseline.

## T18 — Close (T17)

- [ ] Write `docs/plans/2026-11-27-command-outcome-fidelity/aar.md`; end `LOOP PAUSED` with
      every finding dispositioned.
- [ ] Add the `## Changelog entry` block to the end of the AAR (title ≤100 characters, one
      summary, up to eight bullets); `session:close` renders it into `CHANGELOG.md`.
- [ ] `npm run session:close`; confirm one commit and the derived subject.
- Predicate: the increment is one commit, the AAR is terminal, and the close reports green.
