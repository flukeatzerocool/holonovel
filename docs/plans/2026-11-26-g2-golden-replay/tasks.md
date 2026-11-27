# Tasks — G2 golden replay and encoded resource URIs

Dependency order. Each task names its predicate and the check that proves it.

## T1 — Baseline (no dependencies)

- [ ] `npm run status` and record the reported work queue.
- [ ] `npm run check:fast` un-piped; capture the trailing `check:fast: PASS|FAIL` line.
- [ ] Confirm `holonovel/scripts/test-appendix-w.ts` does not exist and
      `npm run test:appendix-w` is unknown.
- [ ] `npm run test:all` → record the baseline result (this is the attribution point for
      every later regression).
- Predicate: nothing is edited before a green baseline is recorded.

## T2 — Harness skeleton with the transcript parser (T1)

- [ ] Create `holonovel/scripts/test-appendix-w.ts`: shebang, `[gate]` header, REQ citations
      (REQ-277, REQ-196, REQ-199, REQ-201), T261, `installHarnessGuard()`.
- [ ] Extract the W.1 fenced block and the W.3 transcript block from
      `spec/appendices-fixtures.md` relative to `import.meta.dirname`; fail with
      `spec/appendices-fixtures.md:<line>` plus the offending text when either is missing.
- [ ] Implement the record parser: a request block absorbs lines until the accumulated JSON
      parses; a response block runs to the next `→` line or the fence end.
- [ ] Implement the token table (tools plus the `badge_briefing` prompt and the `undo`/
      `command` actions) and reject an unknown token by name.
- Predicate: the harness starts, parses both blocks, reports the parsed interaction count,
  and fails by name on a token it does not map.

## T3a — Divergence inventory (T1, T2)

- [ ] Run the corrected script (W.1 text, the character step, the current `context` and
      `end_novel` tokens) against the **unmodified** server and record every divergence.
- [ ] Compare the recorded list with plan §2.2; a divergence §2.2 lacks amends the plan
      before T7.
- Predicate: the inventory is written down, and §2.2 is either confirmed complete or amended.

## T3b — Existing-check and expectation reconciliation (T1, T2)

- [ ] `grep -rn "door.locked\|doorRefs" holonovel/src` → reconcile every gate with
      `handleGo`'s rule; a third gate is fixed here or recorded, never left unsearched.
- [ ] `grep -rn "resolveGoMovement\|locked" holonovel/scripts` → reconcile every assertion on
      door state against the new rule before T4 lands.
- [ ] `grep -rln "Appendix W\|W\.3" holonovel/scripts` → record the single hit and why it is
      not a transcript replay (existing-check discovery).
- [ ] `grep -rnE "(room|thing|npc|lore|notes|server-notes|codex|faction|roster|identity|ui)://"
      holonovel/scripts` → reconcile every hit against the encoded address form and the
      rewritten fixture.
- [ ] `grep -n "REQ-199\|REQ-318\|REQ-367" spec/02-requirements.md` → confirm no enumerated
      property list excludes `unlocked`; T363/T418 still pass.
- Predicate: no existing gate depends on the old predicate, and the sibling property contracts
  admit the new keyword.

## T3 — Red tests R1–R4 (T2)

- [ ] R1: replay W.3 as published; record that it fails at the first parser command with
      `[STATE_CONFLICT] You are nowhere.` After T8, the same assertion is green only when the
      published W.3 replays end to end with every prefix matching.
- [ ] R2: convert a bound door and declare `It is open.` on the next line (leaving
      `locked: true`); `go <dir>`; assert the entity ends in the target room whenever the
      response prefix is `[OK]`. Record the failure (response `[OK]`, entity unmoved).
- [ ] R3: convert a bound door (the door form sets `locked: true`) and declare
      `It is unlocked.` on the next line; assert `locked: false` **and** no property warning.
      Record the failure (warning, `locked` still true). A plain thing would pass vacuously.
- [ ] R4: populate one entry per plan §4 table (space-bearing room, thing, lore key, and
      Novel note; one server note; one character, NPC, codex entry, faction, and roster
      entry); read every keyed `resources/list` URI; assert each parses and reads. The three
      `ui://` rows use those same character, NPC, codex, and lore entries. Record the
      `-32603`.
- Predicate: four named failures, each naming its cause.

## T4 — Server: door predicate (T3/R2)

- [ ] `holonovel/src/world/parser.ts:1060-1068`: a door blocks only while closed; align with
      `handleGo` (`:390-402`) and REQ-196b. Comment names both call sites.
- [ ] R2 goes green; the rest of the suite is unchanged.
- Predicate: response prefix and entity location agree for every door state.

## T5 — Server: `unlocked` grammar (T3/R3)

- [ ] `holonovel/src/world/model.ts:948`: add `unlocked` to both alternation groups of the
      `It is …` pattern.
- [ ] `holonovel/src/world/model.ts:955`: add `unlocked` to the dispatch predicate, so the
      `It is …` form takes the `It is` branch instead of the named-form branch.
- [ ] `holonovel/src/world/model.ts:949`: add `unlocked` to the named form's alternation.
- [ ] R3 goes green; `It is open and unlocked.` and `The oaken door is unlocked.` both yield
      `locked: false`, with no "Thing 'unlocked' not found" warning (the captured group
      becomes the target name when the dispatch predicate is stale).
- Predicate: the grammar can express every case the switch handles.

## T6 — Server: encoded list URIs (T3/R4)

- [ ] Add a shared `uriSegment(id)` helper (`encodeURIComponent`) beside the resource
      registrations.
- [ ] Apply it in every `list()` callback that interpolates an id or key. Locate each by
      callback name; the pre-edit lines `12993, 13038, 13115, 13242, 13283, 13448, 13463,
      13476, 13505, 13534, 13989, 13998, 14012` shift as soon as the helper is added.
- [ ] Leave the read handlers' `decodeURIComponent` untouched; assert the advertised encoded
      read and a normalized encoded read in R4. Do not assert the raw form: it is invalid
      today and encoding the advertisement cannot change that.
- [ ] A read that fails for a reason unrelated to encoding is recorded as a finding, not
      repaired here.
- Predicate: every advertised id-keyed URI passes `new URL()` and reads without an RPC error.

## T7 — Fixture W.1 and W.2 (T4, T5)

- [ ] W.1: rewrite so no quoted description wraps across a physical line; two
      period-separated assertions on one line stay legal.
- [ ] W.1: declare both doors with the multi-direction form; `It is open and unlocked.` for
      the oaken door; the obsidian door keeps the converted default (closed, locked).
- [ ] W.1: keep every description verbatim from today's text.
- [ ] W.2: 3 rooms, 4 things (crown, lever, two doors), 4 directional exits; oaken open and
      unlocked; obsidian closed and locked, blocking north from the Hall of Statues.
- [ ] Add `<!-- fixture version 2 -->` and the changelog comment naming REQ-196, REQ-199,
      REQ-201, REQ-277.
- Predicate: `convertSource(W.1, createEmptyWorldModel())` returns `result` counts
  `{rooms: 3, things: 4, exits: 4}` with zero warnings, the crown's description verbatim, and
  the oaken door `open: true, locked: false`.

## T8 — Fixture W.3 (T7)

- [ ] Insert `character { "action": "create", "name": "Delver" }` after the conversion and
      before the first scene set, so the co-location sees an existing entity.
- [ ] Regenerate every response line from the live server (a scratch probe is fine; the
      harness is the record).
- [ ] Replace `session { "action": "recap" }` with `context { "action": "recap" }`.
- [ ] Set the decision token to `end_novel` in the `respond` line and the `[NEED_INPUT]`
      block.
- [ ] Add `"location": "The Throne Room"` to the second `scene` set.
- [ ] Correct counts, door annotations, and the locked-door `open` prefix
      (`[ERROR] [RULE_VIOLATION]`).
- [ ] Assert the blocked-move line as `[WARNING]` in its own bullet, distinct from the door
      annotations.
- [ ] Keep W.4 unchanged. It fixes the twelve contracts and therefore the harness's twelve
      checks; the character step and the scene location are setup, not new contracts. If a
      listed contract genuinely fails, that is a plan amendment **before** this step.
- Predicate: R1 goes green; the harness reports every interaction's prefix as expected.

## T9 — Contract table (T8)

- [ ] Twelve named checks, one per W.4 contract: prefix semantics (REQ-001), badge gating
      (REQ-032), undo restores the crown to the throne (REQ-041), decision round-trip
      (REQ-042), Novel lifecycle (REQ-055), recap fields (REQ-072), countdown lifecycle
      (REQ-073), persistence (REQ-092), parser commands including the lock and the fixed
      lever (REQ-196), world-model CRUD (REQ-198), property state (REQ-199), conversion
      counts (REQ-201).
- [ ] Assert state, not wording, wherever §8 allows: undo is checked with a thing read, not
      the undo text.
- [ ] For the three `ui://` families, assert every advertised URI parses and reads, and
      record that they become absent for a non-negotiating client after G0b.
- [ ] Print each result and assert the count is twelve.
- Predicate: a deliberately removed assertion makes the count assertion fail.

## T10 — Evidence output (T9)

- [ ] Print a G2 evidence line with workflow, timestamp, Node version, platform, and the
      spec hash from `spec_health`.
- [ ] Print the two §8 coverage gaps (REQ-043, REQ-050) as recorded gaps, not failures.
- Predicate: the printed block can be pasted into `holonovel/DECISIONS.md` unchanged.

## T11 — Wiring (T10)

- [ ] `holonovel/package.json`: `"test:appendix-w": "tsx scripts/test-appendix-w.ts"`.
- [ ] `holonovel/scripts/run-test-suite.ts`: add it to `TESTS` (57 → 58).
- [ ] `scripts/lib/gate-manifest.ts:264,270`: 57 → 58.
- [ ] `AGENTS.md:376`: 56 → 58.
- [ ] Regenerate the gate table unconditionally (`npm run gates -- --list --format=md`) and
      update both count sites: `AGENTS.md:360` (rendered) and `AGENTS.md:376` (prose).
- Predicate: `npm run test:all` includes and reports the new command; `check-gate-table`
  passes.

## T12 — Spec-support edits (T8)

- [ ] `spec/appendices-reference.md:2613-2622`: add the multi-direction door form to the
      supported-pattern list, with the state line after it.
- [ ] `spec/appendices-reference.md:1713`: correct T239's two wrong clauses — the blocked
      `go north` returns a blocking `[WARNING]`, and `open obsidian door` returns
      `[ERROR] [RULE_VIOLATION]` while the door is locked, not success.
- Predicate: `npm run validate` accepts both edits; no other T-row depends on the wording.

## T13 — Bookkeeping (T9, T12)

- [ ] `holonovel/DECISIONS.md`: `### G2 golden replay evidence — 2026-11-26` with the T10
      block, the twelve contract results, and the coverage gaps.
- [ ] `ROADMAP.md:15-29`: remove G2, retitle the section to G0b's remaining scope, keep the
      ruling and trigger, respect the admission rule, keep the REQ-022b/REQ-426c/REQ-015
      citations F-IV-2 is cross-checked against. The two widenings go in the CHANGELOG and
      the DECISIONS block, never in the roadmap.
- [ ] Add a ROADMAP section "Golden fixture replay (B, N, X)" (one bullet plus a
      `**Trigger:**`) so the remaining fixture debt is scheduled by the plan, not by the AAR.
- [ ] `spec/audit/review-register.md`: move F-IV-4 out of `## Scheduled-roadmap` into the
      `## Resolved` section as a dated `### 2026-11-26 independent verification — G2`
      subsection, with `Resolved (2026-11-26)`, the predicate evidence, and a pointer to the
      DECISIONS G2 block. Leave F-IV-2 under `Scheduled-roadmap`.
- [ ] Do not edit the dated verification report; record that it is frozen and that the
      register row is the disposition surface.
- Predicate: `npm run check-roadmap` and `npm run check-registers` pass.

## T14 — Gates, anchors, mutation (all)

- [ ] `npm run assemble`.
- [ ] `npm run check-anchors`; if stale, `npm run fix-anchors`, regenerate the G7
      attestation and phase-map hash, re-run.
- [ ] `npm run check:fast` un-piped → `check:fast: PASS`.
- [ ] `npm run test:appendix-w` → green; `npm run test:all` → green.
- [ ] Mutation check: revert the T4 predicate, confirm the harness's R2 check fails by name,
      restore.
- [ ] If `check-fingerprint-sync` fails, run `npm run build-order` to regenerate
      `contract-fingerprints.ts`.
- Predicate: every gate above green in one pass, with the mutation check recorded.

## T15 — Close (T14), plan phase P8

- [ ] `build-review` then the AAR; changelog block; `LOOP PAUSED`.
- [ ] `npm run session:close`.
- Predicate: one commit; the subject matches the AAR title.
