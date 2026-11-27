Depth: standard · Changes how the software behaves: no server behaviour; adds a suite harness and spec text · Read time: ~9 min

## 1. What you asked for

*Did I get this right?*

You asked, in a fresh session, to provision `bot-impl-1`, `bot-impl-2`, and
`bot-verifier` (admin), then draft the B/N/X replay plan for card #31. The
runbook is `docs/roadmap-automation.md`; the AAR is
`docs/plans/2026-11-27-roadmap-aip/aar.md`.

Provisioning is done and verified (see §7). This plan covers card #31 only:
the Appendix B, N, and X golden-transcript replay.

## 2. What changes for you

*Is this the change you expected?*

- The named defect is fixed: B.3 and N.3 stop calling the retired
  `session { "action": "health" | "recap" }` records, and N.2 stops declaring
  `session` a MUST tool. Both fixtures bump to version 2 with a changelog
  naming the citing REQs.
- A new suite harness replays the **replayable** records of B.3 and N.3 out of
  the specification against a stock server with a clean data directory. Its
  assertions are status prefixes, `isError`, gating decisions, and the
  structural fields the current surface emits — never prose.
- The card does **not** reach "all three replay green". It reaches the
  roadmap's other branch: **"or are otherwise dispositioned"**. Every skipped
  record is classified and printed with the reason and the REQ it would
  exercise; nothing is pasted as a green response if the server cannot produce
  it.
- Three findings are recorded and scheduled: no fixture emitters for B/N/X,
  no X.3 transcript, and no consumer for the normative `TTRPG_RULESET`
  contract. The roadmap's B/N/X section is replaced by one item with three
  bullets, and each finding gets its own `Scheduled-roadmap` row.
- One local commit, no push. The card moves to Done only after your acceptance.

## 3. Decisions I made for you

*Do any of these feel wrong?*

Standing rulings applied: plan review before build; one increment per session;
green baseline first; push on demand.

1. **The card is dispositioned, not claimed green.** *Rejected:* building three
   fixture emitters and a mutating dynamic tool kind in this increment. Why:
   the evidence in §2 shows the current server cannot express the
   ruleset-specific records at all, so "all green" is not a fixture edit — it
   is an emitter plus a server feature. **Recommend: replay what the surface
   can express; disposition the rest with named gaps.**
2. **Classifier, not a skip list.** *Rejected:* a binary
   replay/skip split that silently loses dependent records. Why: combat and
   recap need an entity, and the fixture conditions are not in the generic
   vocabulary. **Recommend: three classes — `replay`, `[ruleset-package]`,
   `[ruleset-vocabulary]` — plus a substitute infrastructure character where
   the entity is the only dependency.**
3. **Do not author X.3 in this increment.** *Rejected:* inventing a transcript
   with no package to replay it against. Why: X.2's core actions
   (`create_courtier`, `roll_gambit`) are ruleset-derived, and no X.3 has ever
   existed. **Recommend: record X as a disposition and schedule X.3 with the
   Court Intrigue emitter.**
4. **One shared replay library, one new suite harness.** *Rejected:* three copies of the
   W parser and client. Why: `check-script-quality` gates duplicate helpers.
   **Recommend: move the parser and stdio client to
   `holonovel/scripts/lib/transcript-replay.ts`; W keeps its contract table.**
5. **The harness reads the specification, not a copy.** *Rejected:* a mirrored
   transcript table. Why: a copy drifts without the fixture following; W's
   approach is the precedent. **Recommend: parse `spec/appendices-fixtures.md`.**
6. **Record the real blocker instead of widening the card.** *Rejected:* a
   silent scope expansion into ruleset building. **Recommend: one roadmap item
   with three bullets, three register rows, one readiness/coverage-gap block.**
7. **One commit.** *Rejected:* a concern split. Why: the fixture edit, the
   harness, and the readiness record are one contract (REQ-277). **Recommend:
   one spec increment, one commit.**

## 4. What could go wrong

*[my homework]*

- **You expected three green replays.** You would see a disposition instead.
  That is the honest outcome of the evidence in §2; the alternative is a
  multi-session emitter, offered as an overrule in §6.
- **A skip masquerades as green.** You would see a pasted
  `[NOT_FOUND]`/`[STATE_CONFLICT]` response. Guard: the harness asserts that no
  replayed response carries a failure prefix caused by a skipped dependency;
  a failure is a fixture bug, not a transcript line.
- **The classifier hides a regression.** You would see a record marked
  `[ruleset-package]` or `[ruleset-vocabulary]` that later becomes replayable.
  Guard: the harness prints the class and reason per record, and the readiness
  block counts them.
- **Refactoring the W harness breaks its gate.** You would see
  `test:appendix-w` red. Guard: the move is mechanical and the gate runs before
  any fixture edit.
- **Anchor drift after the fixture and readiness edits.** Guard:
  `check-anchors`, `fix-anchors`, the G7 attestation, and `assemble` in the
  gate order.
- **Case against doing this at all:** the card's named defect is one call site
  per fixture; a two-line edit fixes it without a harness. That is cheaper but
  leaves the replay unbuilt and the X.3/`TTRPG_RULESET` phantoms unrecorded.
  The harness is the part that makes the next fixture increment cheap.

## 5. What it costs

*[my homework]*

- One shared library extraction (~200 lines moved), one new harness
  (~350 lines), two fixture transcripts corrected and version-bumped, one N.2
  correction, two RNG preambles dispositioned, one readiness block, one roadmap
  replacement, three register rows, and wiring — one session, estimated.
- The suite grows by one command; the harness spawns two short-lived servers
  (B and N) in one process with temp data dirs. Estimated +10–15 s.
- No new dependency, no migration, no server behaviour change. The only
  client-visible change is the spec's B/N transcript text.
- Rollback: one revert. Cost 1 (reversible).

## 6. What I need from you

*[my homework, yours to overrule]*

- **Scope.** Default: replay plus disposition (this plan). Overrule: full
  replay, which adds three fixture emitters, a mutating dynamic tool kind, and
  X.3, and is a different, larger increment.
- **X.3.** Default: disposition, schedule it with the Court Intrigue emitter.
  Overrule: author X.3 now as an unreplayable draft (not recommended).
- **Findings.** Default: one roadmap item with three bullets and three
  `Scheduled-roadmap` rows, including the `TTRPG_RULESET` consumer.
- **Close.** Default: no push; the card waits at Acceptance for you.

<!-- end decision brief -->

---

# Golden replay (B, N, X): replay, classification, and a readiness record

**Status:** approved 2026-11-27 — scope: replay plus disposition; executing
**Ruling:** approved by flukeatzerocool — X.3 scheduled with the Court Intrigue
emitter; three findings scheduled; no push; acceptance stays with the operator.
**Done bar:** `test:golden-replay` passes with every skip classified; B/N carry
fixture version 2; `check:fast` PASS; `test:all` green; one commit, no push.
**Date:** 2026-11-27
**Card:** Vikunja #31 — "Golden fixture replay (B, N, X) (P2)", project 16, Intake
**Roadmap:** `ROADMAP.md` — "Golden fixture replay (B, N, X) (P2)"
**Kind:** spec increment · **Depth:** standard · **Change class:** spec text,
suite harness, bookkeeping · **Rollback cost:** 1 (reversible)
**Increment:** `docs/plans/2026-11-27-golden-replay-bnx`
**Evidence:** `spec/appendices-fixtures.md`; `spec/02-requirements.md`;
`spec/05-verification.md`; `holonovel/scripts/test-appendix-w.ts`;
`holonovel/src/index.ts`; `scripts/build-ruleset.ts`;
`scripts/lib/ruleset-build-kit.mjs`;
`scripts/ruleset-builds/fixture/build-package.mjs`;
`docs/plans/2026-11-26-g2-golden-replay/plan.md`.

## 1. Questions

The card's scope says the B/N/X transcripts still call
`session { "action": "recap" }`, which resolves to the retired
`manage_session (action: recap)`, and that each fixture should replay the way
Appendix W now replays. Two questions were open at drafting:

1. **Can B/N/X replay against the current server?** §2 answers no, not in full:
   the records depend on fixture packages and a mutating dynamic tool kind that
   this repository does not have, and the custom condition vocabulary is not
   generic. The card's own closing condition allows "otherwise dispositioned",
   so the plan uses that branch and names every gap.
2. **Does X even have a transcript?** No. Appendix X has X.1 (fixture) and X.2
   (expected model) only; no X.3 has ever existed in git history. REQ-277 cites
   `X.3` prospectively (`spec/02-requirements.md:84`). The plan records the
   phantom and schedules it rather than inventing one.

## 2. Research evidence

All evidence is `repo` class, verified this session at `HEAD` with Node v24.

### 2.1 The named defect is real, and larger than `recap`

| Record | Fixture location | Resolves to today |
|---|---|---|
| `session { "action": "health" }` | B.3 (`:239`), N.3 (`:753`) | retired `manage_session` → `[NOT_FOUND]` naming `manage_context` |
| `session { "action": "recap" }` | B.3 (`:269`), N.3 (`:734`) | retired `manage_session` → `[NOT_FOUND]` naming `manage_context.recap` |

The current surfaces are `manage_diagnostics (action: health)` for the health
report and `manage_context (action: recap)` for the recap
(`holonovel/src/index.ts`, `manage_session` tombstone path; AGENTS tool surface).
N.2 still declares `session` (Meta, MUST) at
`spec/appendices-fixtures.md:634-635`, so the fixture contradicts its own
transcript until that line is corrected too.

### 2.2 The fixture emitters do not exist, so most B/N/X records cannot replay

- A probe with `TTRPG_RULESET=/tmp/.../tin_lanterns.md` returned
  `ruleset_hash: "ruleset-free"` and `tools/list` = 37 infrastructure tools.
  The host never reads ruleset Markdown.
- `holonovel/src/index.ts:2237` reads `TTRPG_RULESETS` (a comma-separated list
  of **installed slugs**), not `TTRPG_RULESET` (a path list). The runtime loads
  packages; §7.6 and B.1/N.1 describe the builder-side path list correctly, but
  no in-tree consumer of `TTRPG_RULESET` exists
  (`grep process.env.TTRPG_RULESET` → none).
- `scripts/build-ruleset.ts` records the intake and invokes a committed
  per-slug emitter when one exists (`:185-189`, `:195-217`). The emitter
  framework is committed (`scripts/lib/ruleset-build-kit.mjs:1-24`;
  `scripts/ruleset-builds/fixture/build-package.mjs`), and
  `holonovel/testdata/rulesets/fixture` is its emitted output. What is missing
  is a `scripts/ruleset-builds/{tin-lanterns,captain-proton,court-intrigue}/`
  emitter and the source extraction that authors its package parts.
- Ruleset-derived tools are read-only by contract: `roll`, `table`, `lookup`,
  `search`, `info` (`holonovel/src/index.ts:2494-2600`). There is no
  state-mutating kind, so `create_delver`, `start_confrontation`, and the
  fixture workflows cannot be expressed as package tools under the current
  contract.
- The generic `resolve_mechanic (action: roll)` reports dice and a total; it
  does not implement the fixtures' outcome bands (10+/7–9/6−, TN 13, etc.).
- A substitute entity is available: with an active Novel,
  `manage_character (action: create, name: "Moss")` returns
  `Entity id character_01` with no mechanical stats, and
  `manage_combat (action: init, participants: ["character_01"])` succeeds.
  This lets the combat/recap records replay after the ruleset creation chain is
  classified away; the stat array and knack/boon remain gaps.
- The fixture conditions are not generic. `manage_condition (action: apply,
  condition: "shaken")` returns `[INVALID_INPUT] Unknown condition 'shaken'`;
  the valid set is fixed (blinded … unconscious). `shaken`,
  `energized`, `disgraced`, and `indebted` are `[ruleset-vocabulary]`.

**Consequence.** A replayed B/N record survives only when its tool, its entity,
and its vocabulary are all infrastructure. Everything else is classified and
printed as a gap. No replayed response may carry a failure prefix caused by a
skipped dependency.

### 2.3 Appendix X has no transcript

`spec/appendices-fixtures.md:1063-1170` ends at X.2. `git log -S 'X.3'` finds no
transcript in any revision; REQ-277's citation is the only occurrence. X.2's
core actions (`create_courtier`, `roll_gambit`) are ruleset-derived; the
decisive point is that there is no X.3 to replay at all.

### 2.4 What Appendix W already gives us

`holonovel/scripts/test-appendix-w.ts` reads W.1 and W.3 out of the spec,
parses records by structure (a request starts at `→` and absorbs continuations
until the JSON parses; the response runs to the next `→`), compares the full
leading bracket run, and asserts `isError` agreement. It owns a stdio client,
a token→tool table, and twelve contract checks. The new harness reuses the
first four pieces; the contract table stays W-specific.

## 3. Scope

**In:**

- `holonovel/scripts/lib/transcript-replay.ts` — new shared library: fenced-block
  extraction, record parser, leading-run parser, stdio client, assertion
  helpers.
- `holonovel/scripts/test-appendix-w.ts` — import the shared pieces; behaviour
  unchanged; its 12 contracts stay in place.
- `holonovel/scripts/test-golden-replay.ts` — new suite harness: reads B.3,
  N.3, and X.1 out of the spec, spawns a stock server with a clean data dir and
  a pinned `TTRPG_SEED` per fixture, replays the `replay` class, and prints
  every classified skip.
- `spec/appendices-fixtures.md` — B.3/N.3: replace the two `session` records,
  substitute the infrastructure character setup, regenerate the replayed
  responses, mark each skip with its class and reason, bump both fixtures to
  version 2 with a changelog comment (REQ-277); N.2: replace the `session` MUST
  line; B.4/N.4: restate the witness tables as the builder-side contract for
  the ruleset moves the replayed subset no longer performs. X.1/X.2 unchanged.
- Wiring: `holonovel/package.json`, `holonovel/scripts/run-test-suite.ts`,
  `scripts/lib/gate-manifest.ts`, `AGENTS.md` (suite count).
- Bookkeeping: `holonovel/DECISIONS.md` (G2 readiness/coverage-gap block),
  `spec/audit/review-register.md` (three scheduled rows),
  `ROADMAP.md` (replace the B/N/X section with three bullets), `CHANGELOG.md`,
  `spec/audit/req-coverage.md` (only if the coverage register changes).
- `holonovel.md` via `npm run assemble`.

**Out:**

- Building the three fixture emitters or their package parts; any
  extraction/builder work.
- A mutating dynamic tool kind or a roll-outcome-band capability.
- Authoring X.3.
- Any `holonovel/src` behaviour change.
- Any harness change outside the W extraction and the new suite harness.

## 4. Phases

`PN.n` is step n of phase PN; `task n` is a row in `tasks.md`. No phase begins
before the previous phase's gate passes.

### P0 — Baseline

- `npm run status`; `npm run assemble && npm run check:fast` (un-piped, capture
  the trailing `check:fast: PASS`); `npm run test:all`; `npm run
  test:appendix-w`.
- Record the baseline counts. A red baseline is fixed first, as its own commit.
- Confirm the board: card #31 in Intake, `state/holonovel/STOP` absent, and
  `AIP_PROFILE=holonovel npm run dispatch -- --dry-run` clean.

### P1 — Shared library and red harness

- **Existing-check discovery.** `grep -rn "Appendix B\\|B\\.3\\|Appendix N\\|N\\.3\\|Appendix X\\|X\\.3" holonovel/scripts`
  must return only `test-appendix-w.ts` (for W) and no B/N/X replay. Record
  the result in `tasks.md` step 5; if a harness already exists, extend it
  instead of adding a second.
- Extract from `test-appendix-w.ts` into `scripts/lib/transcript-replay.ts`:
  `fencedBlockAfter`, the record parser, the leading-run parser,
  `McpStdioClient`, and the prefix/`isError` assertion. Keep W's contract table
  and its fixture-specific token map in `test-appendix-w.ts`.
- `test-golden-replay.ts` defines one fixture table:
  - **B**: `B.3` transcript, session badge `player`.
  - **N**: `N.3` transcript, session badge `player`, then `game_master`.
  - **X**: `X.1` source, no transcript.
  It spawns `src/index.ts` over stdio with a fresh `TTRPG_DATA_DIR`, a pinned
  `TTRPG_SEED` per fixture, and `TTRPG_STARTER_NOVEL=off`. It does **not**
  write B.1/N.1 to a temp dir: no consumer reads them, and the harness proves
  the infrastructure surface, not a built package.
- **Setup is always issued.** From P1 onward the harness issues the Novel and
  infrastructure-character setup before replaying, so the red run fails on the
  named `session` and classifier reasons, not on `requireNovel()`/
  `requireGM()`. P2 only records that setup in the published fixture.
- Red assertions, recorded by name before any fixture edit:
  - B/N: the `session` records fail at `manage_session` with `[NOT_FOUND]`.
  - B/N: the `[ruleset-package]` and `[ruleset-vocabulary]` records have no
    matching tool or vocabulary.
  - X: print `no X.3 — dispositioned`; this is a disposition line, never a
    failing gate (it must not turn red when X.3 is later authored).
- Gate: `test:appendix-w` still green; the new harness fails only for the first
  two named reasons.

### P2 — Correct B/N and replay the replayable subset

For each record, assign exactly one class:

- `replay` — tool, entity, and vocabulary are infrastructure.
- `[ruleset-package]` — needs a fixture emitter's package or a mutating
  dynamic tool kind.
- `[ruleset-vocabulary]` — needs a fixture-defined condition or outcome band.

- Reconcile the mapping against the normative siblings before editing:
  `grep -n "manage_session\\|manage_context\\|manage_diagnostics\\|manage_combat\\|manage_condition" spec/02-requirements.md`
  and record each REQ that owns the target action, so a transcript record is
  never mapped to a surface whose contract forbids it.
- **Setup records.** Every replayable infrastructure call needs an active Novel
  and an entity, and B.3/N.3 create neither. Prepend
  `novel { "action": "create", "name": ... }` and
  `character { "action": "create", "name": "Moss" | "Buster Kincaid" }` to each
  transcript (the character create is the infrastructure substitute for the
  skipped `create_delver`/`create_hero`; it returns `character_01`, and later
  records reference that id). The stat array, knack, boon, and roster import are
  `[ruleset-package]` gaps.
- **Badge mapping.** The fixture role names are not server badges. `delver` and
  `Hero of the Spaceways` → `player`; `Lantern Keeper` and `Dr. Chaotica` →
  `game_master`. The harness applies each `# --- badge: ... ---` comment as a
  `set_badge` call before the next record; the comments stay comments.
- The token map:

| Transcript token | Current call | Class |
|---|---|---|
| `novel` | `manage_novel` (setup) | `replay` |
| `character { action: "create" }` | `manage_character` (setup substitute) | `replay` |
| `session { action: "health" }` | `manage_diagnostics { action: "health" }` | `replay` |
| `session { action: "recap" }` | `manage_context { action: "recap" }` | `replay` |
| `undo` | `manage_history { action: "undo" }` | `replay` |
| `combat`, `start/advance/end_confrontation` | `manage_combat` `init`/`advance`/`end`; the harness pins `TTRPG_SEED`, so `init` is deterministic without a per-call seed; `advance`/`end` drop the ruleset `move`/`seed`/`action` args and regenerate | `replay` (REQ-050 gap on `advance`) |
| `countdown` | `manage_countdown` | `replay` |
| `scene` | `manage_scene` | `replay` |
| `npc` | `manage_npc` | `replay` |
| `set_badge` | `set_badge` | `replay` |
| `condition` with a generic condition | `manage_condition` | `replay` |
| `condition` with `shaken`/`energized`/`disgraced`/`indebted` | — | `[ruleset-vocabulary]` |
| `ruleset`, `create_delver`, `create_hero`, `create_courtier`, `roll_move`, `roll_heroic_feat`, `roll_gambit`, `respond`, `character import` | — | `[ruleset-package]` |

- **Condition vocabulary.** The fixture's `shaken`, `energized`, `disgraced`,
  and `indebted` are `[ruleset-vocabulary]`. The N.3 player-badge
  `condition remove` record is retargeted to a generic condition
  (`frightened`) so the REQ-032 gating decision still replays; its purpose is
  the badge decision, not the fixture condition. The custom-condition
  lifecycle remains a REQ-043 gap.
- **Skip markers.** A skipped record carries a comment line immediately before
  its request:
  `# [ruleset-vocabulary] condition shaken — fixture-defined condition; REQ-043 gap`
  The parser strips `#` lines, so the marker cannot collide with the leading
  bracket run.
- **Volatile text.** Regenerated responses that contain a timestamp, a
  percentage, or a generated narrative keep a `<...>` placeholder (as B.3/N.3
  already do for `[timespan]` and percentages); the harness asserts the
  structural fields and never the placeholder text.
- Replay each `replay` record against the live server and paste the emitted
  response into B.3/N.3. Assertions: the full leading bracket run, `isError`
  agreement, and the structural fields the surface emits (round counter,
  countdown ticks, badge decision). Prose is never asserted.
- **No false green.** Fail the harness if any replayed response carries
  `[NOT_FOUND]`, `[STATE_CONFLICT]`, or `[INVALID_INPUT]` attributable to a
  skipped dependency; a failure prefix is a fixture bug, not a transcript line.
- The harness prints per fixture: `replayed <n>`, `[ruleset-package] <n>`,
  `[ruleset-vocabulary] <n>`, and one line per skipped record with its reason
  and the REQ it would exercise (REQ-001, REQ-032, REQ-041, REQ-042, REQ-043,
  REQ-050, REQ-072, REQ-073).
- Fixture headers:
  `<!-- fixture version 2 -->` and
  `<!-- fixture changelog: v2 (2026-11-27) — session health/recap replaced by manage_diagnostics.health / manage_context.recap; the creation chain replaced by the infrastructure character setup; replayed responses regenerated from the running server; fixture-specific records marked [ruleset-package] or [ruleset-vocabulary] (REQ-277, REQ-072, REQ-413/REQ-581). -->`
- **Determinism.** Pin `TTRPG_SEED` for the server, so `combat init` is
  deterministic without a per-call seed (the schema accepts one, but a
  per-call seed would emit a seed-conflict warning against the session seed).
  `manage_combat (action: advance)` accepts no seed, so the regenerated
  advance responses carry no dice; the ruleset move seeds are
  `[ruleset-package]`. The readiness block records the pinned seed.
- **Witness preambles.** B.4/N.4 stay the builder-side witness contract for the
  ruleset moves that the replayed subset no longer performs; they do not
  describe the replayed subset. Replace the B.3/N.3 preamble line that says
  "Die values below are prescriptive … witness values in B.4/N.4" with one that
  names the seeded `combat init` and the dropped move seeds. Keep the witness
  values and add the seeded init's draw.
- N.2: replace `` `session` (Meta, MUST — its `health` action serves the
  `spec_health` report) `` with
  `` `manage_diagnostics (action: health)` (Meta, MUST) and
  `manage_context (action: recap)` `` and keep the MUST-tool count correct.
- Gate: the harness is green for the `replay` set; every classified skip
  appears in the printed list; `test:appendix-w` green.

### P3 — X disposition

- Do not add an X.3 heading. The harness prints:
  `X: no ### X.3 transcript — dispositioned; see DECISIONS.md readiness block and ROADMAP.md`.
- The disposition is recorded in P4, not invented as spec text.

### P4 — Bookkeeping

- `holonovel/DECISIONS.md`: `### G2 B/N/X replay readiness and coverage gaps —
  2026-11-27`. This is a **readiness/coverage-gap record, not a workflow-G2
  attestation**: it states that §8 G2's "build a server from a fixture" was not
  run, lists the replayed subset, the classified gaps, and the X disposition,
  with pins (Node, OS, spec hash, `TTRPG_SEED`) and a pointer to the roadmap
  item.
- `spec/audit/review-register.md`: three `Scheduled-roadmap` rows, each citing
  a verifiable predicate and the roadmap item:
  1. No fixture emitters for B/N/X — predicate:
     `scripts/ruleset-builds/fixture/` exists,
     `scripts/ruleset-builds/{tin-lanterns,captain-proton,court-intrigue}/`
     does not; `scripts/build-ruleset.ts:185-189` resolves one.
  2. No X.3 transcript — predicate: `spec/appendices-fixtures.md:1063-1170`
     ends at X.2; `grep -n "### X.3" spec/appendices-fixtures.md` is empty.
  3. No `TTRPG_RULESET` consumer — predicate:
     `holonovel/src/index.ts:2237` reads `TTRPG_RULESETS`;
     `grep -rn "process.env.TTRPG_RULESET\\b" holonovel/scripts scripts`
     is empty.
- `ROADMAP.md`: remove "Golden fixture replay (B, N, X)" and add
  "Ruleset fixture emitters, X.3, and the `TTRPG_RULESET` consumer" with three
  bullets (one per finding) and one `**Trigger:**` (the next increment that
  touches ruleset extraction or the fixture builder). Three bullets is the
  admission-rule limit.
- `CHANGELOG.md`: one dated entry (the AAR block).
- `AGENTS.md`: suite count 58 → 59; regenerate the gate table because the
  `test:all` row description carries the same count. No new manifest gate row:
  the harness runs inside `test:all`.

### P5 — Gates and anchors

1. `npm run assemble`.
2. `npm run check-anchors`; if stale, `npm run fix-anchors`, regenerate the G7
   attestation, `npm run assemble`, re-run.
3. `npm run check:fast` un-piped.
4. `npm --prefix holonovel run test:golden-replay`; `npm --prefix holonovel run test:appendix-w`; `npm run test:all`.
5. Mutation check: revert one mapping (the `session recap` → `context` record)
   and confirm the harness fails by name; restore.
6. `check-fingerprint-sync` is part of `check:fast`; run `npm run build-order`
   if it reports drift.

### P6 — Close

- AAR ends `LOOP PAUSED` with zero new action items; `npm run session:close`
  commits one commit; no push.
- Card flow: your approval → Ready; one dispatcher cycle → Agent → Verify;
  `v-manual` → Acceptance; your acceptance → Done.

## Files expected

- `docs/plans/2026-11-27-golden-replay-bnx/plan.md`
- `docs/plans/2026-11-27-golden-replay-bnx/tasks.md`
- `docs/plans/2026-11-27-golden-replay-bnx/aar.md`
- `spec/appendices-fixtures.md`
- `holonovel/scripts/lib/transcript-replay.ts`
- `holonovel/scripts/test-appendix-w.ts`
- `holonovel/scripts/test-golden-replay.ts`
- `holonovel/package.json`
- `holonovel/scripts/run-test-suite.ts`
- `scripts/lib/gate-manifest.ts`
- `AGENTS.md`
- `holonovel/DECISIONS.md`
- `spec/audit/review-register.md`
- `spec/audit/req-coverage.md`
- `ROADMAP.md`
- `CHANGELOG.md`
- `holonovel.md`
- `holonovel/src/generated/g7-attestation.ts`
- `spec/build-phase-map.md`

## 5. Blast radius

| File | Change |
|---|---|
| `spec/appendices-fixtures.md` | B.3/N.3 session records, character setup, regenerated replay responses, skip markers, version 2 + changelog; N.2 MUST line; B.4/N.4 preambles |
| `holonovel/scripts/lib/transcript-replay.ts` | New shared parser/client/assertions |
| `holonovel/scripts/test-appendix-w.ts` | Imports the shared pieces; behaviour unchanged |
| `holonovel/scripts/test-golden-replay.ts` | New suite harness (B, N, X disposition) |
| `holonovel/package.json`, `holonovel/scripts/run-test-suite.ts` | `test:golden-replay`, suite 58 → 59 |
| `scripts/lib/gate-manifest.ts`, `AGENTS.md` | `test:all` description count 58 → 59; no new gate row |
| `holonovel/DECISIONS.md` | G2 readiness/coverage-gap block |
| `spec/audit/review-register.md` | Three scheduled rows (emitters, X.3, TTRPG_RULESET) |
| `ROADMAP.md` | Replace the B/N/X section with three bullets |
| `CHANGELOG.md` | Dated entry |
| `spec/audit/req-coverage.md` | Only if `validate` regenerates it |
| `holonovel.md` | Regenerated by `assemble` |
| `holonovel/src/generated/g7-attestation.ts` | Regenerated after the spec edit |
| `spec/build-phase-map.md` | Phase-map hash rewritten by `assemble` |
| `docs/plans/2026-11-27-golden-replay-bnx/plan.md`, `tasks.md`, `aar.md` | The increment artifacts themselves |

## 6. Done bar

1. `npm --prefix holonovel run test:golden-replay` passes and prints the B/N `replay`,
   `[ruleset-package]`, and `[ruleset-vocabulary]` counts, the X disposition
   line, and every classified record with its reason and REQ.
2. No replayed response carries `[NOT_FOUND]`, `[STATE_CONFLICT]`, or
   `[INVALID_INPUT]` attributable to a skipped dependency.
3. B.3 and N.3 contain no `session { "action": "health" | "recap" }` record;
   both carry `fixture version 2`; N.2 no longer declares `session`; B.4/N.4
   preambles and the B.3/N.3 preambles are restated; every `combat init`
   run is reproducible under the pinned `TTRPG_SEED`.
4. Every skipped record is classified and printed; X is dispositioned in the
   readiness block and the roadmap item.
5. `npm --prefix holonovel run test:appendix-w` still passes; `npm run check:fast` prints
   `check:fast: PASS`; `npm run test:all` is green.
6. The roadmap section is replaced with three bullets; three register rows are
   `Scheduled-roadmap`; the readiness block records the harness's printed
   evidence and explicitly does not attest a completed G2 run.
7. One commit, no push; the card is Done only after your acceptance.

## 7. Provisioning precondition (done this session)

- Users 3, 4, 5 renamed to `bot-impl-1`, `bot-impl-2`, `bot-verifier`; scoped
  API tokens written to `harness/state/holonovel/tokens.env` (0600);
  `agents.json` = `{"impl":[3,4],"verifier":5}`.
- All three are project-16 members with write permission. A verifier-authored
  comment on card #31 was posted and deleted, proving identity and write access.
- `profiles/holonovel.json` now defaults to project 16 and allowlists it; the
  harness suite is 98/98 and typecheck is clean; `dispatch --dry-run` reports no
  cards and no failures.
- The roadmap item's closing condition (a live claim as `bot-impl-1`) is not
  exercised here; it waits for the first Ready card.

## 8. Risks

| Risk | Guard |
|---|---|
| A skip masquerades as green | The harness fails on a dependency-caused failure prefix and prints each class/reason |
| The classifier hides a regression | Per-record class and reason printed; the readiness block counts them; a later replayable record flips class in a named follow-up |
| The W refactor breaks its gate | The extraction is mechanical; `test:appendix-w` runs before any fixture edit |
| A regenerated response weakens an assertion | Assertions are prefixes/`isError`/structural fields, printed per record |
| Anchor drift after fixture + readiness edits | `check-anchors` → `fix-anchors` → G7 → `assemble` → re-run |
| The suite runtime grows | Two short servers in one process; the command runs once under `test:all` and has no separate manifest row; measure and report |

## 9. Open questions

None outstanding at drafting. The decision-brief defaults encode the
recommended scope; a ruling for full replay is a new plan, not an amendment to
this one.
