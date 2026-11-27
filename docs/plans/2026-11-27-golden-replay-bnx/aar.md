# AAR — Golden replay (B, N, X)

**Session:** 2026-11-27 · **Plan:** `docs/plans/2026-11-27-golden-replay-bnx/plan.md`
**Card:** Vikunja #31 — "Golden fixture replay (B, N, X) (P2)"
**Ruling:** approved by flukeatzerocool — replay plus disposition; no push.

## What was supposed to happen

Replay the replayable infrastructure subset of Appendix B.3 and N.3 out of the
specification against a stock server, classify every other record as a named
gap, disposition Appendix X (no X.3), correct the retired `session` records,
bump B/N to fixture version 2, wire one suite harness, and record the
readiness/coverage-gap block plus three scheduled findings.

## What happened

- **P1 — shared library.** `holonovel/scripts/lib/transcript-replay.ts` now
  owns the fenced-block reader, structural transcript parser, leading-run
  parser, and stdio client. `test-appendix-w.ts` imports them and still passes
  17/17 with 12/12 contracts.
- **P2 — B/N replay.** `holonovel/scripts/test-golden-replay.ts` classifies
  every record and replays the infrastructure subset with `TTRPG_SEED` pinned:
  - B: 17 replayed, 8 `[ruleset-package]`, 1 `[ruleset-vocabulary]`.
  - N: 21 replayed, 6 `[ruleset-package]`, 1 `[ruleset-vocabulary]`.
  - The creation chain is replaced by `manage_character (action: create)` →
    `character_01`; combat, scene, countdown, NPC, undo, health, and recap
    replay. The N player-badge gating probe is retargeted to a generic
    condition (`frightened`).
  - B.3/N.3 use `diagnostics { action: health }` and
    `context { action: recap }`; both carry fixture version 2 and a changelog.
  - N.2 no longer declares `session` a MUST tool; B.4/N.4 preambles name the
    witness tables as the builder-side contract for the skipped ruleset moves.
- **P3 — X.** No `### X.3` exists; the harness prints the disposition line.
- **P4 — bookkeeping.** The DECISIONS readiness block, three
  `Scheduled-roadmap` rows, the roadmap replacement, and the suite count are
  in place.
- **Card protocol.** The card is in Agent, claimed as `bot-impl-1`; the PLAN
  comment carries the plan sha256 and the STEP comments record the baseline,
  harness, and gate runs. HANDOFF and the verifier VERDICT follow.

## What went right

- The cold plan review caught the dependency chain the first draft missed:
  combat and recap hang off the skipped creation chain, and the fixture
  conditions are not generic. Both are now explicit classes, not silent skips.
- The shared library removed the triplicated parser/client and exposed a real
  parser bug: a `#` comment after a response was attached to the wrong record.
  The fix is tested by the B badge transition and by W's unchanged run.
- The classifier makes the disposition auditable: each skip prints its class,
  reason, and REQ.

## What went wrong

1. **The plan's full-replay premise was wrong.** The first draft assumed the
   infrastructure subset was self-contained; it was not. Disposition: the
   three-class classifier, the infrastructure character substitute, and the
   pinned seed.
2. **The card's board bucket was empty.** `bucket_id` was 0 for every roadmap
   card despite the A1c AAR's "in Intake" claim; moving card #31
   re-materialized the six open cards. Disposition: fixed on the board; the
   import path is recorded as a follow-up in the AAR, not this increment.
3. **The plan's command form was wrong.** `npm run test:appendix-w` is not a
   root script; the correct forms are
   `npm --prefix holonovel run test:appendix-w` and `... test:golden-replay`.
   Disposition: plan and tasks corrected.
4. **The G7 attestation went stale** after the fixture edit; it was regenerated
   and the assembled phase-map hash followed. Disposition: recorded in the
   blast radius and Files expected.

## Verification

| Check | Result |
|---|---|
| `npm run check:fast` | PASS, 49 gates |
| `npm --prefix holonovel run test:golden-replay` | PASS — B 17/8/1, N 21/6/1, X dispositioned |
| `npm --prefix holonovel run test:appendix-w` | 17 passed, 0 failed, 12/12 contracts |
| `npm run test:all` | 59 passed, 0 failed |
| `npm run check-registers` | PASS |
| `npm run check-gate-table` | PASS |
| `npm run check-roadmap` | PASS, 7 sections |
| `npm run typecheck` | clean |

## Findings and dispositions

- **The fixture emitters are missing.** `scripts/ruleset-builds/fixture/`
  exists; `tin-lanterns`, `captain-proton`, and `court-intrigue` do not.
  Scheduled on `ROADMAP.md` and register row F-BNX-1.
- **X.3 does not exist.** Scheduled with the Court Intrigue emitter; register
  row F-BNX-2.
- **`TTRPG_RULESET` has no consumer.** Scheduled with the emitter item;
  register row F-BNX-3.
- **The board import left cards unassigned.** Recorded here for the A2
  follow-up; the provisioning increment owns it.

## Changelog entry

**Title:** Golden replay (B, N, X): infrastructure replay and a readiness record

**Summary:** B/N stop using the retired `session` surfaces and replay their
infrastructure records out of the specification; the ruleset-package,
ruleset-vocabulary, and X gaps are classified and scheduled instead of
fabricated green.

- Add the shared transcript replay library and `test:golden-replay`
- Replay B (17) and N (21) infrastructure records with a pinned seed
- Mark 8 + 6 `[ruleset-package]` and 1 + 1 `[ruleset-vocabulary]`; disposition X
- Bump B/N to fixture version 2 and correct N.2 and the witness preambles
- Schedule the fixture emitters, X.3, and the `TTRPG_RULESET` consumer
- `test:all` 59/59; `check:fast` PASS

LOOP PAUSED
