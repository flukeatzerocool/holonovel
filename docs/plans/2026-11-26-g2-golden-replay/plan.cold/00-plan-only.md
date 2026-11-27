# G2 — Appendix W golden replay and encoded resource URIs

**Status:** plan, awaiting ruling
**Date:** 2026-11-26
**Roadmap:** `ROADMAP.md:15-29` — "Independent verification follow-ups — 2026-11-25 (P1)", item G2
**Resolves:** F-IV-4 (G2), review register `spec/audit/review-register.md:3135-3137`
**Leaves scheduled:** G0b (F-IV-2), review register `spec/audit/review-register.md:3132-3134`

## 1. Questions

The verifier recorded G2 as a **reproduction failure** and, under §8, "a reproduction failure
stops the line" (`spec/audit/independent-verification-2026-11-25-verifier.md:33,56-65`). Its
four root causes are classified in the adjudication
(`docs/plans/2026-11-25-verifier-report/adjudication.md:23-30`): two fixture/harness, two
server. The roadmap ruled the response: a scripted Appendix W replay plus percent-encoded
`room://`/`thing://` list URIs.

The open question this plan had to answer is whether the fixture can express what W.2 and
W.3 claim. It cannot today, and the reason is not the four reported causes.

## 2. Research evidence

All evidence is `repo` class, reproduced this session against
`holonovel/src/index.ts` at `HEAD` (`bb22aa6`) with Node v24.18.0.

### 2.1 The four reported causes, each reproduced

| Cause | Class | Predicate | Runs? |
|---|---|---|---|
| Hard-wrapped W.1 defeats `convert` | Fixture (REQ-277) | The converter parses one assertion per physical line (`holonovel/src/world/model.ts:600-620`); wrapped prose fails every fragment with "Unrecognized assertion pattern." | Reproduced: W.1 as written yields 0 descriptions |
| No active entity → "You are nowhere" | Fixture/harness | `handleLook` returns `[STATE_CONFLICT]` when `ctx.currentRoom` is null (`holonovel/src/world/parser.ts:272-275`) | Reproduced verbatim |
| Closed door does not block passage | **Fixture** | The parser *does* gate on `room.doorRefs` (`parser.ts:390-402`); W.1 never binds the door to an exit, so `doorRefs` is empty | Reproduced; binding the door via the multi-direction form restores blocking |
| Space-containing `room://` URI returns `-32603` | Server | `list: () => ({ uri: \`room://${id}\` })` interpolates a room key that contains spaces (`holonovel/src/index.ts:13242,13283`) | Reproduced: `{"message":"Invalid URL"}`, percent-encoded read works |

### 2.2 What the replay surfaced that the verifier did not

1. **A predicate divergence that silently drops the move.** With an open-but-locked door,
   `handleGo` returns `[OK] The Hall of Statues` (`parser.ts:390-402`, open wins) while
   `resolveGoMovement` returns no target (`parser.ts:1060-1068`, `!door.open || door.locked`),
   so the caller's side-effect block does not run (`holonovel/src/tools/world-model.ts:640-641`).
   The player reads a successful move and stays in the previous room. This is the worst
   failure shape in the parser: response and state disagree.
2. **The converter's door form hard-codes `open: false, locked: true`**
   (`model.ts:652-682`) and the property grammar cannot produce `unlocked` — the switch
   handles it (`model.ts:983`) but the alternation omits it (`model.ts:948`). An open,
   unlocked door is therefore not expressible.
3. **W.3 uses retired and renamed surfaces.** `session { "action": "recap" }` resolves to
   `manage_session (action: recap)`, which answers `[ERROR] [NOT_FOUND] ... is retired. Use
   manage_context.recap.`; the end-Novel decision token is `end_novel`, not the transcript's
   `-manage_novel (action: end)-confirm` (changed by H8). Both fail replay today.
4. **W.3's counts are not the fixture's counts.** W.1 declares a lever, a door, and the
   crown, and the exit graph is two edges with implicit reverses; the converter reports
   `3 rooms, 4 things, 4 exits` (doors count as things). W.3 says "2 things".
5. **The scene jump in W.3 is real behaviour, not a gap.** `manage_scene (action: set)` with
   a matching location co-locates the present party (REQ-307/074,
   `holonovel/src/index.ts:6637-6651`), which is how the transcript's Player reaches the
   Throne Room with the obsidian door still locked. The fixture should say so explicitly
   with `location: "The Throne Room"` rather than relying on description matching.

### 2.3 Why the fix is fixture-side for doors

Appendix K's own format example declares the door with the binding form and then its state:

```markdown
The Obsidian Door is north of the Hall of Statues and south of the Throne Room.
It is closed and locked.
```

(`spec/appendices-reference.md:2714-2716`). The converter supports it
(`holonovel/src/world/model.ts:635-690`), but the "Supported assertion patterns" list omits
it (`spec/appendices-reference.md:2613-2622`). W.1 declares the door with no location at
all, which the converter rejects with "Thing 'The obsidian door' has no location — declare
it directly after its room, before any exit statement." The fixture is the defect; the
patterns list is the reason the defect was easy to write.

## 3. Scope

**In:**

- `holonovel/src/world/parser.ts` — one predicate alignment.
- `holonovel/src/world/model.ts` — `unlocked` in the property grammar.
- `holonovel/src/index.ts` — percent-encode the id/key segment in every resource `list()`
  callback.
- `spec/appendices-fixtures.md` — Appendix W.1, W.2, W.3 rewritten; W.4 unchanged except
  for any contract that no longer matches.
- `spec/appendices-reference.md` — one bullet in Appendix K's pattern list; one T239
  wording correction.
- `holonovel/scripts/test-appendix-w.ts` — new gate harness.
- Wiring and bookkeeping: `holonovel/package.json`, `holonovel/scripts/run-test-suite.ts`,
  `scripts/lib/gate-manifest.ts`, `AGENTS.md`, `holonovel/DECISIONS.md`, `ROADMAP.md`,
  `spec/audit/review-register.md`, `CHANGELOG.md` (via the AAR block).

**Out:**

- G0b in every part: capability advertisement, `ui://` negotiation, media types and source
  headers across the resource surface, `run_workflow`'s `intent` argument, an Appendix D
  conformance harness. Scheduled, not done here.
- Any change to the other golden fixtures' `session { "action": "recap" }` lines. B, N, and
  X carry the same retired call; that is the same class of fixture debt and is recorded as a
  finding, not folded in.
- Converter auto-binding of doors from prose (decision 4).
- The `## Non-goals` and DECISIONS evidence-structure gaps (separate documentation finding).

## 4. Phases

Each phase names its predicate and its red test. No phase begins before the previous phase's
gate passes.

### P0 — Baseline

- `npm run status`, `npm run check:fast` (un-piped, capture the trailing line), and
  `npm run test:appendix-w` (expected: does not exist). A red baseline is fixed first, as its
  own commit.

### P1 — Red tests first

Write the assertions into the new harness before the fixes, and record them failing:

- **R1 — transcript replay.** W.3 as published fails at the first parser command with
  `[STATE_CONFLICT] You are nowhere.`
- **R2 — response/state agreement.** With an open-but-locked door, a `go` that answers
  `[OK] <target room>` must leave the entity in the target room. Today it does not. The
  assertion reads `thing://`/`entity://` state or the next `look`, not the response text.
- **R3 — open door expressible.** A converted world declaring `It is unlocked.` reports
  `locked: false`. Today it warns "Unrecognized assertion pattern."
- **R4 — advertised URIs parse.** Every `resources/list` URI for the id-keyed templates
  parses with `new URL(uri)` and reads without a JSON-RPC error. Today
  `room://the entrance chamber` throws `Invalid URL`. A read that fails for a reason
  unrelated to encoding is recorded as a finding and scheduled, not repaired inside this
  increment.

### P2 — Server

1. `resolveGoMovement`: a door blocks only while closed, matching `handleGo` and REQ-196b
   ("a closed door blocks passage"). Add a comment quoting the two call sites so the next
   reader sees the invariant.
2. Property grammar: `unlocked` is a case the switch handles but no pattern can reach. Four
   sites must change, not one: both alternation groups of the `It is …` pattern
   (`model.ts:948`), the dispatch predicate that decides the `It is …` form (`model.ts:955`),
   and the named form's alternation (`model.ts:949`). Omitting the dispatch predicate makes
   `It is unlocked.` fall through to the named-form branch and warn "Thing 'It' not found".
   Cover the `It is …` and named forms both in R3.
3. `list()` callbacks: a shared `uriSegment(id)` helper (`encodeURIComponent`), applied to
   every interpolation listed in decision 6. Keep each read handler's `decodeURIComponent`
   as-is; assert both forms in R4.

### P3 — Fixture

1. **W.1** rewritten as one assertion per line, unwrapped, both doors bound:

   ```markdown
   The Entrance Chamber is a room. "A vast hall carved from living stone. ..."
   The Hall of Statues is a room. "Tall statues line both walls ..."
   The Throne Room is a room. "A single throne of black stone ..."
   The oaken door is north of the Entrance Chamber and south of the Hall of Statues.
   It is open and unlocked.
   The obsidian door is north of the Hall of Statues and south of the Throne Room.
   A wrought-iron lever is in the Entrance Chamber. It is fixed.
   The Serpent Crown is in the Throne Room. "A golden crown set with emerald eyes. Cold to the touch."
   ```

   Description text stays verbatim from today's W.1; only line breaks, door declarations,
   and their order change.

2. **W.2** states the real model: 3 rooms; 4 things (the Serpent Crown, the lever, and two
   doors); 4 directional exits; the oaken door open and unlocked; the obsidian door closed
   and locked, blocking north from the Hall of Statues.

3. **W.3** regenerated to what the server emits, with these scripted additions and
   corrections:
   - a `character { "action": "create", "name": "Delver" }` step before the first parser
     command;
   - `scene { "action": "set", ..., "location": "The Throne Room" }` for the second scene;
   - `context { "action": "recap" }` instead of `session`;
   - the end-Novel decision token `end_novel`;
   - corrected counts, door annotations, and the `[ERROR] [RULE_VIOLATION]` prefix on the
     locked-door `open`;
   - the blocked-move line asserted as `[WARNING]`.

4. **Version marker.** `<!-- fixture version 2 -->` plus a changelog comment naming
   REQ-196, REQ-199, REQ-201, and REQ-277 (decision §6; REQ-277 requires both).

### P4 — Harness

`holonovel/scripts/test-appendix-w.ts` (`[gate]`, REQ-277/REQ-196/REQ-199/REQ-201, T261):

1. Read `spec/appendices-fixtures.md` relative to `import.meta.dirname`, extract the W.1
   fenced block and the W.3 transcript block, and fail with a named diagnostic if either
   is missing.
2. Substitute W.1 for `<W.1 fixture text>` and execute each `→` line against a live server
   with a fresh `TTRPG_DATA_DIR`; map the short token through the §4 notation table
   (`spec/01a-constitution.md:145`) and skip `#` comment lines.
3. Compare the first bracketed token of the response with the transcript's, and assert
   `isError` agrees with the prefix class (`[OK]`/`[WARNING]` false, `[ERROR]` true,
   `[NEED_INPUT]` false).
4. Run the contract table — twelve named checks, one per W.4 contract: prefix semantics,
   badge gating, undo round-trip (crown back at the throne), decision round-trip,
   Novel lifecycle, recap fields, countdown lifecycle, persistence, parser commands
   (including the lock and the fixed lever), world-model CRUD, property state, and
   conversion counts.
5. Print a G2 evidence line with the pins (Node, platform, spec hash from `spec_health`) and
   the two §8 coverage gaps (REQ-043, REQ-050).
6. `installHarnessGuard()` and `harnessComplete()`; exit 0 pass, 1 fail, 2 fatal. No network.

### P4a — Existing-check and existing-expectation reconciliation

- **Existing-check discovery.** `grep -rln "Appendix W\|W\.3" holonovel/scripts` returns only
  `run_pattern_buffer.ts`, which carries a similar world but replays no transcript. No
  existing harness covers G2's finding class; the new harness extends rather than duplicates.
- **Existing-expectation reconciliation.** The movement predicate change is the one edit that
  can contradict an existing gate. Before P2, grep `holonovel/scripts` for assertions on an
  open-but-locked door and for `resolveGoMovement`; reconcile each against the new rule. Run
  `npm run test:all` at baseline (P0) and again before P7 so a regression is attributable.
- **Sibling-contract probe.** `unlocked` touches the property vocabulary bound by REQ-199,
  REQ-318, and REQ-367 and exercised by T363/T418. Confirm none of those REQs enumerates a
  closed property list that excludes it, and that T363's property set still passes.
- **File-surface note.** No tool, parameter, or output shape changes. The resource catalog at
  `holonovel/src/index.ts:11922-11925` and the `spec_health.resource_uris` list keep the
  `{id}` template form; only the advertised instance URI is encoded.

### P5 — Wiring

- `holonovel/package.json`: `"test:appendix-w": "tsx scripts/test-appendix-w.ts"`.
- `holonovel/scripts/run-test-suite.ts`: add `test:appendix-w` to `TESTS` (57 → 58).
- `scripts/lib/gate-manifest.ts:264,270`: suite count 57 → 58.
- `AGENTS.md:376`: suite count 56 → 58 (it is already one behind; the add makes both exact).
- Regenerate the AGENTS gate table with `npm run gates -- --list --format=md` if
  `check-gate-table` reports drift.

### P6 — Bookkeeping

- `holonovel/DECISIONS.md`: a dated `### G2 golden replay evidence — 2026-11-26` block with
  workflow, timestamp, pins, the twelve contract results, the prefix results, and the two
  coverage gaps.
- `ROADMAP.md:15-29`: drop G2 from the section, retitle it to G0b's remaining scope, keep
  its ruling text and trigger, and stay within the admission rule (1–3 bullets, a
  `**Trigger:**`). The retitled section must keep the citations REQ-022b, REQ-426c, and
  REQ-015, because F-IV-2's `Scheduled-roadmap` row is cross-checked against ROADMAP.md by
  `check-registers`.
- `spec/audit/review-register.md:3135-3137`: F-IV-4 → `Resolved (2026-11-26)` with the
  predicate evidence; F-IV-2 stays `Scheduled-roadmap`.
- `spec/appendices-reference.md:2613-2622`: add the multi-direction door form to Appendix K's
  pattern list. `:1713`: T239's "rule-violation" → "blocking `[WARNING]`".

### P7 — Gates and anchors

1. `npm run assemble`.
2. `npm run check-anchors`; if stale, `npm run fix-anchors`, then regenerate the G7
   attestation and the phase-map hash, and re-run.
3. `npm run check:fast` un-piped — the trailing `PASS`/`FAIL` line is the record.
4. `npm run test:appendix-w`, then `npm run test:all`.
5. Mutation check: flip the door predicate back, confirm the harness fails by name, restore.

## 5. Blast radius

| File | Change |
|---|---|
| `holonovel/src/world/parser.ts:1060-1068` | Align the movement door predicate with `handleGo` |
| `holonovel/src/world/model.ts:948-949,955` | `unlocked` in the property grammar (four sites) |
| `holonovel/src/index.ts` (13 `list()` callbacks) | `uriSegment()` on every id/key |
| `spec/appendices-fixtures.md:778-970` | W.1, W.2, W.3 rewritten; version marker |
| `spec/appendices-reference.md:1713,2613-2622` | T239 wording; Appendix K pattern bullet |
| `holonovel/scripts/test-appendix-w.ts` | New (~350 lines) |
| `holonovel/package.json`, `holonovel/scripts/run-test-suite.ts`, `scripts/lib/gate-manifest.ts`, `AGENTS.md` | Harness wiring and counts |
| `holonovel/DECISIONS.md`, `ROADMAP.md`, `spec/audit/review-register.md`, `CHANGELOG.md` | Evidence and disposition |
| Generated: `holonovel.md`, `spec/audit/evidence-linkage-baseline.json` (if anchors move), `holonovel/src/generated/g7-attestation.ts`, `spec/build-phase-map.md` | Regenerated by the named build tools |

## 6. Done bar

This increment is done when all of the following hold, checked in this session:

1. `npm run test:appendix-w` passes, and the mutation check (P7.5) shows its R2 check fails
   by name when the door predicate is reverted.
2. R1–R4 are green, and each names the predicate it pins.
3. Every id-keyed URI in `resources/list` parses and reads; no `-32603` on any of them.
4. Appendix W replays end to end from the specification file, with the twelve W.4 contracts
   reported individually and the two coverage gaps printed.
5. `npm run assemble && npm run check:fast` prints `check:fast: PASS`; `npm run test:all` is
   green.
6. F-IV-4 is `Resolved`, the roadmap carries a G0b-only item, and the DECISIONS G2 block
   exists and is referenced by the register row.
7. `plan-review` and `build-review` pass; the AAR ends `LOOP PAUSED` with zero new action
   items; the increment is one commit.

## 7. Risks

| Risk | Guard |
|---|---|
| Transcript parser cannot read a W.3 line | Fail with `spec/appendices-fixtures.md:<line>` and the raw text; the first build run tests the parser |
| Regenerated transcript weakens assertions | One named contract per W.4 item, printed, with the count asserted (12) |
| Encoded URIs break a client | Both the encoded and the decoded read are asserted |
| Anchor drift after two file edits | `fix-anchors`, G7 attestation, phase-map, re-run `check-anchors` |
| The fixture still cannot express a needed state | P1's R3 red test is the gate; if another grammar gap appears, it is a plan amendment, not an improvisation |
| Suite runtime grows | The harness is one process and one temp data dir; measure it and report |

## 8. Open questions

None outstanding at drafting. The three rulings in decision-brief §6 are proposed, not
assumed; if any changes, the plan is amended before execution.

## 9. Next increment — G0b

Recorded here so the roadmap edit carries the scope, not a vague pointer:

1. `initialize` capability blocks → `tools`/`resources`/`prompts` with no `listChanged`
   (the SDK advertises `true` on first handler registration; the fix is a post-registration
   capability reset), `extensions.io.modelcontextprotocol/ui` retained (REQ-426).
2. `ui://` list callbacks return nothing until `appsNegotiated()`.
3. Every resource declares a media type and serves Markdown with a source header; the
   registrations take a shared wrapper, and the harnesses that `JSON.parse` resource text
   move to a shared JSON-extracting reader.
4. `run_workflow` declares a required `intent` argument with a description.
5. A new Appendix D conformance harness asserting the checklist, run against the Appendix W
   fixture fixed in this increment.

## 10. References

- Verifier report: `spec/audit/independent-verification-2026-11-25-verifier.md:33,42-65`
- Adjudication: `docs/plans/2026-11-25-verifier-report/adjudication.md:23-30`
- Prior increment: `docs/plans/2026-11-26-independent-verification-h8-g6/aar.md`
- §8 workflows: `spec/05-verification.md:36-83`
- Appendix D: `spec/appendices-reference.md:53-92`
- Appendix K patterns: `spec/appendices-reference.md:2613-2622`
- Appendix W: `spec/appendices-fixtures.md:778-970`
- Fixture notation: `spec/01a-constitution.md:145`
- REQ-196b (door blocks), REQ-199 (property state), REQ-201 (conversion), REQ-277 (fixture
  evolution), REQ-307/074 (scene co-location)
