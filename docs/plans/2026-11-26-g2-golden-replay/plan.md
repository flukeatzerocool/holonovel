Depth: standard · Changes how the software behaves: yes · Read time: ~7 min

## 1. What you asked for
*Did I get this right?*
You pointed at the roadmap's open "Independent verification follow-ups" item and asked to
work the two remaining findings: G0b, the protocol conformance check, and G2, the golden
transcript replay.

This plan covers **G2 only, as this session's increment**. G0b stays scheduled with a named
scope, because G0b's conformance run uses the world-model fixture, which cannot replay.

## 2. What changes for you
*Is this the change you expected?*
- The world-model golden transcript replays. A new blocking check reads the fixture and the
  transcript out of the specification and replays it line by line, so fixture and test
  cannot drift. It asserts each interaction's status prefix and the twelve contracts the
  transcript claims.
- The fixture becomes expressible: descriptions stop being line-wrapped, each door is
  declared on the exit it guards, and the transcript creates the needed character.
- Movement stops lying. Today a movement command can answer "you are there" while the party
  stays put, because two parser paths disagree about what blocks a door. They will agree,
  and a failing-first test pins it.
- Every keyed resource address the list advertises becomes valid and readable; anything
  unrelated is recorded, not patched in passing.
- The G2 finding is resolved, the roadmap keeps a G0b-only item, and a dated evidence record
  lands in the decision record.

## 3. Decisions I made for you
*Do any of these feel wrong?*
Standing rulings applied: one increment per session; green baseline before build; the
remaining finding stays scheduled; the roadmap's G2 ruling is the contract.
1. **G2 now, G0b next.** *Rejected:* both at once. Why: G0b is the whole resource surface plus
   about sixty assertions — a session of its own. **Recommend: G2 now.**
2. **The check replays the specification's transcript, not a copy.** *Rejected:* a mirrored
   table. Why: a copy can be edited without the fixture following. **Recommend: parse the
   specification.**
3. **The transcript is regenerated; only prefixes and contracts are asserted.** *Rejected:*
   prose assertions. Why: the specification forbids prose assertions; they make wording changes
   red builds. **Recommend: prefixes and contracts.**
4. **Door binding is a fixture fix; the blocking disagreement is a server fix.** *Rejected:*
   inferring binding from prose, which fabricates state. **Recommend: both, each asserted.**
5. **The fixture format gains the missing "unlocked" property.** *Rejected:* declaring a door
   open and locked. Why: it bakes a contradiction into the fixture. **Recommend: a
   one-line repair, test first.**
6. **Every keyed resource address is encoded, not only rooms and things.** *Rejected:* the
   narrow scope. Why: eleven other address families share the defect. **Recommend: all.**
7. **The evidence record is one dated block in the server's decision record.** *Rejected:*
   deferring it. Why: the contract requires a record; its absence was scored.
   **Recommend: one block.**
8. **One commit.** *Rejected:* a concern split. Why: the first commit would be red. A red
   baseline is the one exception and is fixed first. **Recommend: one
   commit.**

## 4. What could go wrong
*[my homework]*
- **The transcript parser is brittle.** You would see a failure naming the unreadable line.
  Guard: it fails loudly; the first run tests it. Likelihood: medium.
- **Regenerating the transcript could quietly weaken assertions.** You would see a green
  check missing a claimed contract. Guard: the twelve checks are printed and counted.
  Likelihood: low.
- **Encoded addresses could break an existing caller.** You would see a read failure. Guard:
  nothing working breaks — space-free addresses are unchanged, and a space only ever worked
  encoded. Likelihood: low.
- **Anchor drift** after editing the fixture and the server. Guard: re-anchor, regenerate the
  attestation, re-check. Likelihood: high.
- **Case against doing this at all:** a fixture and a replay are not new capability, and the
  verification verdict still fails on G0b until that ships. That is what staging means.

## 5. What it costs
*[my homework]*
- Three server edits, one new check (~350 lines, half the contract table), Appendix W
  rewritten, one format bullet, one test-row fix, harness wiring, and five bookkeeping
  edits — one session, estimated.
- The suite grows by one command, about fifteen seconds at four-way concurrency, estimated.
- No new dependency, no migration. One client-visible change: the advertised address string
  is percent-encoded; space-free addresses are unchanged, so no working caller breaks.
- Rollback: one revert. Cost 1 (reversible edit).

## 6. What I need from you
*[my homework, yours to overrule]*
- **The fixture version marker.** Default: version 2 with a changelog naming the four
  requirements that caused the break, because both the fixture and the transcript change.
- **The character step.** Default: the transcript creates the character explicitly, as the
  pattern buffer already does — never an implicit server-side entity.
- **One test row's wording.** Default: moving into a locked door returns a blocking warning
  while opening it returns a rule violation — the requirement and the parser, not the current
  transcript.

<!-- end decision brief -->

---

# G2 — Appendix W golden replay and encoded resource URIs

**Status:** plan, awaiting ruling
**Date:** 2026-11-26
**Roadmap:** `ROADMAP.md:15-29` — "Independent verification follow-ups — 2026-11-25 (P1)", item G2
**Resolves:** F-IV-4 (G2) — a `F-IV-n` id is a finding in the review register —
`spec/audit/review-register.md:3135-3137`
**Leaves scheduled:** G0b (F-IV-2), review register `spec/audit/review-register.md:3132-3134`

## 1. Questions

The verifier recorded G2 as a **reproduction failure** and, under spec §8, "a reproduction failure
stops the line" (`spec/audit/independent-verification-2026-11-25-verifier.md:33,56-65`). Its
four root causes are classified in the adjudication
(`docs/plans/2026-11-25-verifier-report/adjudication.md:23-30`) as two fixture/harness and
two server. The replay reclassifies the closed-door cause as a third fixture defect (W.1
never binds the door to an exit), which leaves one adjudicated server cause and adds two
further server causes (§2.2 items 1–2, both fixed in P2). The roadmap ruled the response: a scripted Appendix W replay plus percent-encoded
`room://`/`thing://` list URIs.

The roadmap ruling names two responses. This plan **widens it in two bounded, named ways**,
recorded in the CHANGELOG entry and the DECISIONS evidence block (P6) because the roadmap
holds scheduled work only: the door predicate divergence (P2.1), and the encoding of every
keyed address family rather than only rooms and things (P2.3). Both are defects the ruling's
own wording implies but does not enumerate.

The open question this plan had to answer is whether the fixture can express what W.2 and
W.3 claim (the subsections of Appendix W: W.1 the world source, W.2 the expected model,
W.3 the golden transcript, W.4 the contracts it exercises). It cannot today, and the reason
is not the four reported causes.

## 2. Research evidence

All evidence is `repo` class, reproduced this session against
`holonovel/src/index.ts` at `HEAD` (`bb22aa6`) with Node v24.18.0.

### 2.1 The four reported causes, each reproduced

| Cause | Class | Predicate | Runs? |
|---|---|---|---|
| Hard-wrapped W.1 defeats `convert` | Fixture (REQ-277) | `splitStatements` (`holonovel/src/world/model.ts:594`) splits on sentence periods — two assertions may share a line — but no room or thing pattern spans a newline, so a quoted description that wraps loses its tail to "Unrecognized assertion pattern." | Reproduced: W.1 as written yields 0 descriptions |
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
3. **The locked-door `open` prefix is a rule violation, not a warning.** `handleOpen` returns
   `[ERROR] [RULE_VIOLATION]` (reproduced this session); the current transcript's
   `[WARNING] The obsidian door is locked.` is stale.
4. **W.3 uses retired and renamed surfaces.** `session { "action": "recap" }` resolves to
   `manage_session (action: recap)`, which answers `[ERROR] [NOT_FOUND] ... is retired. Use
   manage_context.recap.`; the end-Novel decision token is `end_novel`, not the transcript's
   `[NEED_INPUT] Decision: -manage_novel (action: end)-confirm`, which H8 replaced. Both
   fail replay today.
5. **W.3's counts are not the fixture's counts.** The converter reports `world.things.size`
   (`holonovel/src/world/model.ts:1028-1030`); this session's probe of the corrected W.1
   returned `3 rooms, 4 things, 4 exits` — two doors, the lever, and the crown. W.2 says
   "1 door" and W.3 says "2 things", so both are stale against the fixture they describe.
6. **The scene jump in W.3 is real behaviour, not a gap.** `manage_scene (action: set)` with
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
- `holonovel/src/index.ts` — percent-encode the id or key of every **keyed resource address**
  (an advertised address whose id or key sits in the authority position or in a path
  segment) in every resource `list()` callback.
- `spec/appendices-fixtures.md` — Appendix W.1, W.2, W.3 rewritten; W.4 unchanged (it pins
  the twelve contracts the harness must assert).
- `spec/appendices-reference.md` — one bullet in Appendix K's pattern list; two clause
  corrections in T239.
- `holonovel/scripts/test-appendix-w.ts` — new gate harness.
- Wiring and bookkeeping: `holonovel/package.json`, `holonovel/scripts/run-test-suite.ts`,
  `scripts/lib/gate-manifest.ts`, `AGENTS.md`, `holonovel/DECISIONS.md`, `ROADMAP.md`,
  `spec/audit/review-register.md`, `CHANGELOG.md` (via the AAR block).

**Out:**

- G0b in every part: capability advertisement, `ui://` negotiation, media types and source
  headers across the resource surface, `run_workflow`'s `intent` argument, an Appendix D
  conformance harness. Scheduled, not done here.
- Any change to the other golden fixtures' `session { "action": "recap" }` lines. B, N, and
  X carry the same retired call. This is scheduled on ROADMAP.md **by this plan** (P6), not
  discovered by the AAR, so the done bar's "no new action items" is not contradicted.
- Converter auto-binding of doors from prose (decision 4).
- The `## Non-goals` and DECISIONS evidence-structure gaps (separate documentation finding).

## 4. Phases

Each behavioural phase names its red test; the wiring and bookkeeping phases name their gate.
No phase begins before the previous phase's gate passes. `PN.n` means step n of phase PN,
and `task n` means task n of `tasks.md`, this increment's companion task list. (`T239`,
`T261`, and `T363` are specification test rows, not tasks.) `spec §N` is a section of the assembled specification; `brief §N` is a section of the
Decision Brief above.

### P0 — Baseline

- `npm run status`, `npm run check:fast` (un-piped, capture the trailing line),
  `npm run test:all` (record the suite baseline — it is P2's attribution point), and
  `npm run test:appendix-w` (expected: does not exist). A red baseline is fixed first, as its
  own commit.

### P1 — Divergence inventory and red tests

P1 creates the harness skeleton and its record parser (task 2); P4 completes the contract
table.

**P1a — divergence inventory.** Run the corrected script (W.1 text, the character step, the
current tokens) against the **unmodified** server and record every divergence, not only the
four reported causes. §2.2 is this session's inventory; P1a confirms it is complete before
P3 edits the fixture. A divergence P1a finds that §2.2 lacks is a plan amendment, made
before the fixture is rewritten.

Write the assertions into the new harness before the fixes, and record them failing:

- **R1 — transcript replay.** One assertion, two states: before P3, the published W.3 fails
  at the first parser command with `[STATE_CONFLICT] You are nowhere.`; after P3, the
  published W.3 replays end to end with every interaction's expected prefix matching and no
  interaction skipped. R1 is green only in the second state — that is the predicate the
  done bar names.
- **R2 — response/state agreement.** With an open-but-locked door, a `go` that answers
  `[OK] <target room>` must leave the entity in the target room. The world is built by
  converting a bound door and then declaring `It is open.` on the following line — the
  grammar applies it to the current thing and leaves `locked` at the door form's default,
  which is `true`. That declaration is expressible today and after P2, so R2 is red before
  P2 and green after; `manage_world (action: update_thing)` cannot set `open`, which is why
  the declaration path is the one named. Today the response says `[OK]` and the entity does
  not move.
  The assertion reads `thing://`/`entity://` state or the next `look`, not the response
  text.
- **R3 — open door expressible.** The world declares a bound door (the door form sets
  `locked: true`) and then `It is unlocked.` on the next line, so the property statement has
  a current thing whose state it can clear; the assertion checks `locked: false` **and** the
  absence of a property warning. A plain thing whose `locked` already defaults false would
  pass vacuously, which is why the target is a door.
- **R4 — advertised URIs parse.** Every `resources/list` URI for a keyed template parses
  with `new URL(uri)` and reads without a JSON-RPC error, using the advertised string and a
  server-normalized encoded form built by the harness. The raw unencoded form is **not**
  asserted: for an id containing a space in the authority position it is invalid, and for a
  path segment the URL layer already percent-encodes it, so encoding is either the only
  working form or a no-op. The ten non-`ui://` callbacks
  assert a **non-empty** list, populated as follows, so no family passes by iterating zero
  entries; the three `ui://` callbacks assert that every URI they do advertise parses and
  reads, and are recorded as absent for a non-negotiating client once G0b lands — R4 must not
  become a false failure at that point:

  | Callback | Populated by |
  |---|---|
  | `identity://{id}` | the character, the NPC, and the roster entry |
  | `npc://{id}` | one NPC |
  | `lore://{key}` | one lore key containing a space |
  | `room://{id}` | rooms whose names contain spaces |
  | `thing://{id}` | things whose names contain spaces |
  | `notes://{key}` | one Novel note key containing a space |
  | `server-notes://{key}` | one server note via `manage_note (action: set_server)` |
  | `codex://{id}` | one codex entry |
  | `faction://{id}` | one faction |
  | `roster://{id}` | one roster entry |
  | `ui://character-sheet/{id}` | the character and the NPC |
  | `ui://codex/{id}` | the codex entry |
  | `ui://lore/{key}` | the lore key |

  `synthesis://` is a read handler, not a list, and is out of R4. Today
  `room://the entrance chamber` throws `Invalid URL`. A read that fails for a reason
  unrelated to encoding is recorded as a finding and scheduled, not repaired inside this
  increment.

  Prefix/`isError` agreement is evidenced, not assumed: the end-Novel `[NEED_INPUT]` probe
  this session returned `isError: false`, and `[OK]`/`[WARNING]` returned false with
  `[ERROR]` true.

### P1b — Existing-check and existing-expectation reconciliation

Gate before P2: every grep hit is either reconciled in place or recorded as a scheduled
finding, and the baseline `test:all` result is still attributable.

- **Existing-check discovery.** `grep -rln "Appendix W\|W\.3" holonovel/scripts` returns only
  `run_pattern_buffer.ts`, which carries a similar world but replays no transcript. No
  existing harness covers G2's finding class; the new harness extends rather than duplicates.
- **Existing-expectation reconciliation.** Three edits can contradict an existing gate: the
  movement predicate, the fixture rewrite, and the URI encoding. Before P2, grep
  **`holonovel/src`** for every `door.locked` / `doorRefs` gate and reconcile each with
  `handleGo`'s rule — the invariant lives there, so the search that could falsify it must run
  there. Grep `holonovel/scripts` for `resolveGoMovement`, open-but-locked assertions,
  `Serpent Crown`, `Appendix W`, and every keyed scheme
  (`room|thing|npc|lore|notes|server-notes|codex|faction|roster|identity|ui)://`, not only
  `room://` and `thing://`), and reconcile every hit against the new rule and the new address
  form. The P0 `test:all` baseline is the attribution point;
  a third `door.locked` gate is fixed or recorded, never left unsearched.
- **Sibling-contract probe.** `unlocked` touches the property vocabulary bound by REQ-199,
  REQ-318, and REQ-367 and exercised by T363/T418. Confirm none of those REQs enumerates a
  closed property list that excludes it, and that T363's property set still passes.
- **File-surface note.** No tool, parameter, or output shape changes. The resource catalog at
  `holonovel/src/index.ts:11922-11925` and the `spec_health.resource_uris` list keep the
  `{id}` template form; only the advertised instance URI is encoded.

### P2 — Server

Gate before P3: R2, R3, and R4 green; `npm run test:all` shows no new failure.

1. `resolveGoMovement`: a door blocks only while closed, matching `handleGo` and REQ-196b
   ("a closed door blocks passage"). Add a comment quoting the two call sites so the next
   reader sees the invariant.
2. Property grammar: `unlocked` is a case the switch handles but no pattern can reach. Four
   sites must change, not one: both alternation groups of the `It is …` pattern
   (`model.ts:948`), the dispatch predicate that decides the `It is …` form (`model.ts:955`),
   and the named form's alternation (`model.ts:949`). Omitting the dispatch predicate makes
   `It is unlocked.` fall through to the named-form branch and warn "Thing 'unlocked' not
   found" (the captured group becomes the target name).
   Cover the `It is …` and named forms both in R3.
3. `list()` callbacks: a shared `uriSegment(id)` helper (`encodeURIComponent`), applied to
   the thirteen callbacks enumerated in task 6. Keep each read handler's `decodeURIComponent`
   as-is; R4 asserts the advertised encoded form and a normalized encoded read, not the raw
   form.

### P3 — Fixture

Gate before P4: `convertSource(W.1, createEmptyWorldModel())` returns `result` counts
`{rooms: 3, things: 4, exits: 4}` with zero warnings, the crown's quoted description survives
verbatim, the first `look` names the Entrance Chamber, and every request line parses under
the record rules built in P1.

1. **W.1** rewritten so no quoted description wraps across a physical line, both doors bound
   (two period-separated assertions on one line remain legal — the lever line already does
   it):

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
   - a `character { "action": "create", "name": "Delver" }` step **after the conversion and
     before the first scene set**, so the co-location that establishes the party's room sees
     an existing entity;
   - `scene { "action": "set", ..., "location": "The Throne Room" }` for the second scene;
   - `context { "action": "recap" }` instead of `session`;
   - the end-Novel decision token `end_novel`;
   - corrected counts, door annotations, and the `[ERROR] [RULE_VIOLATION]` prefix on the
     locked-door `open`;
   - the blocked-move line asserted as `[WARNING]`.

4. **Version marker.** `<!-- fixture version 2 -->` plus a changelog comment naming
   REQ-196, REQ-199, REQ-201, and REQ-277 (decision §6; REQ-277 requires both).

### P4 — Harness

Gate before P5: the harness replays the specification's W.3 end to end and reports 12 of 12
contracts plus the two recorded coverage gaps.

`holonovel/scripts/test-appendix-w.ts` (`[gate]`, REQ-277/REQ-196/REQ-199/REQ-201, T261):

1. Read `spec/appendices-fixtures.md` relative to `import.meta.dirname`, extract the W.1
   fenced block and the W.3 transcript block, and fail with a named diagnostic if either
   is missing.
2. Substitute W.1 for `<W.1 fixture text>` by parsing the request JSON and replacing any
   string value equal to the placeholder — never by text substitution inside JSON, because
   W.1 contains quotes and newlines. A request with no placeholder string is a named
   failure, so a regenerated W.3 cannot silently drop it. Execute each request against a live server spawned over
   stdio with a fresh `TTRPG_DATA_DIR`, the same transport every harness uses.
3. Parse records by structure, not by line: a request block starts at `→` and absorbs
   following lines until the accumulated JSON parses, **joining continuations with a single
   space** — W.3 wraps a JSON string mid-word (`"The Serpent Crown was` / `forged by …`), so an
   empty join would corrupt it and a raw newline would never parse. A response block runs to
   the next `→` line or the fence end, with `#` comment lines and blank lines stripped before
   the prefix comparison.
4. Map the short token through an explicit table owned by the harness. Tool tokens:
   `novel`→`manage_novel`, `world`→`manage_world`, `scene`→`manage_scene`,
   `context`→`manage_context`, `character`→`manage_character`,
   `command`→`run_command` with action `execute`, `respond`→`respond_decision`,
   `lore`→`manage_lore`, `countdown`→`manage_countdown`, `combat`→`manage_combat`,
   `npc`→`manage_npc`, `condition`→`manage_condition`, `undo`→`manage_history` with action
   `undo`. `set_badge` is an identity token (the token is the tool name). `badge_briefing`
   is a **prompt**, dispatched as `prompts/get`, not `tools/call` — the table carries the
   call kind per entry so a prompt token is not mistaken for a tool. An unknown token fails
   by name. The §4 table (`spec/01a-constitution.md:145`) supplies the convention, not the
   enumeration.
5. Compare the **full leading bracket run** — `[ERROR] [RULE_VIOLATION]` is one run of two
   tokens, not `[ERROR]` plus text — and assert `isError` agrees with the run's first token
   (`[OK]`/`[WARNING]`/`[NEED_INPUT]` false, `[ERROR]` true). Prompt records
   (`badge_briefing`) carry no `isError`; the harness exempts them by call kind and compares
   only the text. A mismatch reports both runs.
6. Run the contract table — twelve named checks, one per W.4 contract: prefix semantics,
   badge gating, undo round-trip (crown back at the throne), decision round-trip,
   Novel lifecycle, recap fields, countdown lifecycle, persistence, parser commands
   (including the lock and the fixed lever), world-model CRUD, property state, and
   conversion counts.
7. Print a G2 evidence line with the pins (Node, platform, the `spec_hash` field
   `spec_health` already reports) and the two spec §8 G2 coverage gaps (REQ-043, REQ-050). §8 says
   coverage gaps do not block and are recorded "for operator disposition", so they are
   non-failing lines here and the DECISIONS block (P6) is their disposition surface.
8. `installHarnessGuard()` and `harnessComplete()`; exit 0 pass, 1 fail, 2 fatal. No network.

### P5 — Wiring

Gate before P6: `npm run test:all` includes and passes the new command; `check-gate-table`
passes.

- `holonovel/package.json`: `"test:appendix-w": "tsx scripts/test-appendix-w.ts"`.
- `holonovel/scripts/run-test-suite.ts`: add `test:appendix-w` to `TESTS` (57 → 58).
- `scripts/lib/gate-manifest.ts:264,270`: suite count 57 → 58.
- `AGENTS.md:376`: suite count 56 → 58 (it is already one behind; the add makes both exact).
- Regenerate the AGENTS gate table (`npm run gates -- --list --format=md`) — the manifest
  description change guarantees drift, so this is not conditional — and update both count
  sites: the rendered row at `AGENTS.md:360` and the prose at `AGENTS.md:376`.

### P6 — Bookkeeping

Gate before P7: `check-roadmap` and `check-registers` pass, and the DECISIONS block carries
the harness's printed evidence.

- `holonovel/DECISIONS.md`: a dated `### G2 golden replay evidence — 2026-11-26` block with
  workflow, timestamp, pins, the twelve contract results, the prefix results, and the two
  coverage gaps.
- The dated verification report (`spec/audit/independent-verification-2026-11-25*.md`) is a
  frozen record of that run and is not edited; the register row and the DECISIONS block are
  the disposition surfaces.
- `ROADMAP.md:15-29`: drop G2 from the section, retitle it to G0b's remaining scope, keep
  its ruling text and trigger, and stay within the admission rule (1–3 bullets, a
  `**Trigger:**`). The retitled section must keep the citations REQ-022b, REQ-426c, and
  REQ-015, because F-IV-2's `Scheduled-roadmap` row is cross-checked against ROADMAP.md by
  `check-registers`. The roadmap gains no standing fact: the two bounded widenings (all keyed
  families; the movement predicate) are recorded in the CHANGELOG entry and the DECISIONS
  evidence block, because `ROADMAP.md` holds scheduled work only.
- Add a ROADMAP section "Golden fixture replay (B, N, X)" with one bullet (the transcripts
  still use the retired `session { "action": "recap" }` call) and a `**Trigger:**` naming the
  next fixture-touching increment. Scheduling this at plan time keeps it out of the AAR's
  action-item count.
- `spec/audit/review-register.md`: **move** F-IV-4 out of the `## Scheduled-roadmap`
  subsection into the register's resolved material (the precedent set by the 2026-11-15
  entries — the `## Resolved` section already carries a dated
  `### 2026-11-26 independent verification — H8 and G6` subsection), carrying
  `Resolved (2026-11-26)`, the predicate evidence, and a pointer to the DECISIONS G2 block;
  leave F-IV-2 under
  `Scheduled-roadmap`. A `Resolved` row inside the scheduled section is a structure defect,
  not a relabel.
- `spec/appendices-reference.md:2613-2622`: add the multi-direction door form to Appendix K's
  pattern list. `:1713`: T239 has two wrong clauses in one row — the blocked `go north`
  returns a blocking `[WARNING]` (not a rule violation), and `open obsidian door` does not
  succeed while the door is locked; it returns `[ERROR] [RULE_VIOLATION]`. Correct both.

### P7 — Gates and anchors

1. `npm run assemble`.
2. `npm run check-anchors`; if stale, `npm run fix-anchors`, then
   `npx tsx holonovel/scripts/generate-g7-attestation.ts` (writes the attestation;
   `--check` only verifies) and `npm run assemble` (rewrites the phase-map hash,
   REQ-278), then re-run.
3. `npm run check:fast` un-piped — the trailing `PASS`/`FAIL` line is the record.
4. `npm run test:appendix-w`, then `npm run test:all`.
5. Mutation check: flip the door predicate back, confirm the harness's R2 check fails by
   name, restore.
6. If `check-fingerprint-sync` fails (it is part of `check:fast`), run `npm run build-order`
   to regenerate `contract-fingerprints.ts`; the Appendix W/K edits are not expected to touch
   a fingerprinted section, but the gate is the authority.

### P8 — Close

Gate: `build-review` passes, the AAR ends `LOOP PAUSED`, and `npm run session:close` commits
one commit whose subject matches the AAR title.

## 5. Blast radius

| File | Change |
|---|---|
| `holonovel/src/world/parser.ts:1060-1068` | Align the movement door predicate with `handleGo` |
| `holonovel/src/world/model.ts:948-949,955` | `unlocked` in the property grammar (four sites) |
| `holonovel/src/index.ts` (13 `list()` callbacks) | `uriSegment()` on every id/key |
| `spec/appendices-fixtures.md:778-971` | W.1, W.2, W.3 rewritten; version marker |
| `spec/appendices-reference.md:1713,2613-2622` | T239 wording; Appendix K pattern bullet |
| `holonovel/scripts/test-appendix-w.ts` | New (~350 lines) |
| `holonovel/package.json`, `holonovel/scripts/run-test-suite.ts`, `scripts/lib/gate-manifest.ts`, `AGENTS.md` | Harness wiring and counts |
| `holonovel/DECISIONS.md`, `ROADMAP.md`, `spec/audit/review-register.md`, `CHANGELOG.md` | Evidence and disposition |
| `holonovel.md` | Regenerated by `npm run assemble` |
| `holonovel/src/generated/g7-attestation.ts` | Regenerated by `generate-g7-attestation.ts` if anchors move |
| `spec/build-phase-map.md` | Hand-maintained source; only its embedded hash is rewritten by `assemble` (REQ-278) |
| `spec/audit/evidence-linkage-baseline.json` | Regenerated by `validate -- --write-linkage-baseline` only if a linkage row changes; not expected |

**Commit shape.** This is a spec increment — it edits Appendix W, Appendix K, and a test row —
so the standing rule that keeps a spec increment to one commit applies, and `session:close`
does not split it by path. Within that commit the harness, the fixture, and the server fixes
are genuinely atomic: the harness is red until the fixture replays, and the fixture replays
only under the fixed predicate. The ~300-line guideline is waived for that reason, recorded
here rather than discovered at close. The only exception is a red baseline (P0), which is
fixed in its own commit first.

## 6. Done bar

This increment is done when all of the following hold, checked in this session. If P1a's
inventory or the replay finds a cause this plan does not name, the plan is amended (and the
amendment recorded) before P3 rewrites the fixture — that is the inventory's escape hatch,
not a licence to expand scope at build time.

1. `npm run test:appendix-w` passes, and the mutation check (P7.5) shows its R2 check fails
   by name when the door predicate is reverted.
2. R1–R4 are green, and each names the predicate it pins.
3. Every keyed URI in `resources/list` parses and reads; no `-32603` on any of them.
4. Appendix W replays end to end from the specification file, with the twelve W.4 contracts
   reported individually and the two coverage gaps printed.
5. `npm run assemble && npm run check:fast` prints `check:fast: PASS`; `npm run test:all` is
   green.
6. F-IV-4 is `Resolved`, the roadmap carries a G0b-only item, and the DECISIONS G2 block
   exists and is referenced by the register row.
7. `plan-review` and `build-review` pass; the AAR ends `LOOP PAUSED` with no new action
   items (the B/N/X replay and any unrelated read defect are scheduled by the plan or a
   register row before the AAR runs); the increment is one commit.

## 7. Risks

| Risk | Guard |
|---|---|
| Transcript parser cannot read a W.3 line | Fail with `spec/appendices-fixtures.md:<line>` and the raw text; the first build run tests the parser |
| Regenerated transcript weakens assertions | One named contract per W.4 item, printed, with the count asserted (12) |
| Encoded URIs break a client | The advertised form is read back; space-free addresses are unchanged |
| Anchor drift after two file edits | `fix-anchors`, G7 attestation, phase-map, re-run `check-anchors` |
| The fixture still cannot express a needed state | P1's R3 red test is the gate; if another grammar gap appears, it is a plan amendment, not an improvisation |
| Suite runtime grows | The harness is one process and one temp data dir; measure it and report |

## 8. Open questions

None outstanding at drafting. The phases encode the decision-brief §6 defaults so an accepted
brief needs no rewrite; execution does not begin until the ruling is recorded, and a changed
default is a plan amendment before P3.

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
- Appendix W: `spec/appendices-fixtures.md:778-971`
- Fixture notation: `spec/01a-constitution.md:145`
- REQ-196b (door blocks), REQ-199 (property state), REQ-201 (conversion), REQ-277 (fixture
  evolution), REQ-307/074 (scene co-location)
