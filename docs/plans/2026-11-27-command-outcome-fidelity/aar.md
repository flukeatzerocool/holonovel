# AAR — command-outcome fidelity

AAR: PARTIAL — the increment is implemented and verified; the strict close is blocked by a
concurrent untracked increment in `docs/plans/`, not by this session's work.

## 1. What was supposed to happen

`docs/plans/2026-11-27-command-outcome-fidelity/` proposed one increment: name the
command-outcome failure as F9, add REQ-196g and T799, add the Appendix W.5 agreement fixture,
make the parser carry the resolved effect and the writer apply it, and prove it with the
existing Appendix W harness. The done bar required W.5 green, the mutation check red, both
gate modes green, `test:all` at or above baseline, the registers current, and one commit.

## 2. What happened

Every plan phase ran in order.

- P0 baseline: `npm run status` (7 unpushed, 5 roadmap items); `npm run check:fast` 48/48
  PASS; `npm run test:all` 58/58 PASS.
- P1 red tests: the four contradictions reproduced (`put coin in chest`, `drop lamp`,
  `close oaken door` from the far side, `take lantern` then `wear lantern`), plus the
  no-vehicle `exit` claim.
- P2 spec: F9 in §3, REQ-196g after REQ-196f, T799 after T798, the Appendix E row, W.5.1/W.5.2,
  and the fixture version 3 marker.
- P3 harness: the W.5 parser, `readNovel()`/`readAudit()`, the predicate evaluator, the
  completeness check against `PARSER_CATALOG.stateClaiming`, and 30 rows.
- P4 engine: `CommandEffect`, `ParserResult.effect`, the 23 `stateClaiming` catalog entries,
  the effect applier replacing the text re-resolution, the `put`/`insert` writer, normalized
  inventory lookups, the `handleExit` refusal, the `climb` no-exit refusal, and the `put`
  held-item/non-container validation.
- P5: `npm --prefix holonovel run test:appendix-w` 17/17; W.5 30 rows / 23 verbs; mutation
  check (rename the `put` case) failed by name and passed after restore.
- P6: review register row, coverage register, requirement index, strict coverage, G7
  attestation, anchor repair, Pattern Buffer I3 assertion, DECISIONS spec-update entry.
- P7: this AAR. `session:close` was not run because it stages with `git add -A` and would
  sweep the concurrent untracked plans into this commit.

**Gate outcomes.**

| Gate | Token | Verdict |
|------|-------|---------|
| plan-review | `plan-review passed.` | passed (cold pass + diff re-review) |
| independent-review | `independent-review passed.` | passed |
| build-review | `build-review passed.` | passed |
| `check:fast` | `check:fast: PASS` | 48/48 |
| `check` (full) | `GATE FAILED: check-loop-artifacts` | failed externally (see §4) |
| `test:all` | 58 passed, 0 failed | passed |
| `HOLONOVEL_IMPL_STRICT=1 npm run validate` | 0 errors | passed |
| Pattern Buffer | 18/18 | passed |

## 3. What went right

- The red tests named the defect before the fix, and the W.5 table turned the fix into a
  contract: 30 rows covering 23 state-claiming verbs.
- The mutation check proves the gate bites: renaming the `put` case makes R5 fail with
  `put: predicate 'not inventory["silver coin"]' failed`.
- The writer now applies the parser's resolved object; the four reproduced contradictions are
  green, and `test:all` stays at 58/58.
- The scope held: no new tool, no new persisted group, no save-format change. The only
  user-visible change is truthful refusals (`exit` outside a vehicle, `stand` when not
  seated, `put` into a non-container/closed container).
- The cold review caught a real design blocker (`handleExit`) and five majors before the
  first edit; the diff re-review closed them and left only seven build conditions.

## 4. What went wrong

- **External concurrent increments.** `docs/plans/2026-11-27-roadmap-automation/`
  (plan.md 09:50, tasks.md 09:49) and `docs/plans/2026-11-27-roadmap-aip/` appeared during
  the session and have no `aar.md`. The full `check-loop-artifacts` gate is strict and fails
  on the first, and `session:close` stages with `git add -A`, which would include both in
  this commit. These are outside this increment's plan and are not repaired here. The
  increment's own strict artifacts pass; the external directories block the strict close.
- **Anchor drift.** The parser edits moved three Holosuite evidence anchors; `check-anchors`
  found them, `fix-anchors --offset 17` repathed two, and the third (`:396#door`) was
  repointed to `:420` by hand.
- **G7 staleness.** `check-g7-attestation` failed after the spec edit; the generator was
  re-run and the fast gate went green.
- **Fixture key corrections.** The first W.5 run found the oaken/iron door keys needed the
  stored `the ` prefix, and `climb pole` in the Cell succeeded through the implicit `up`
  reverse exit; the fixture moved the pole to a Pit reached by `north`.
- **Control NPC location.** `give`/`throw` initially warned because the NPC was created at
  `Vault` while the active room is `The Vault`; the harness now creates it at `The Vault`.
- **Pattern Buffer player view.** The `thing://` resource omits `(held/inventory)` under the
  Player badge; the I3 agreement assertion uses the `inventory` response instead.

## 5. Session performance

- **Outcome vs done bar.** Items 1–4, 6, and 7 are met; item 5's `npm run check` is red only
  on the external concurrent increment. W.5 is green, the mutation check bites, `check:fast`
  is 48/48, and `test:all` is 58/58.
- **Scope adherence.** No out-of-plan work: no command-bus rewrite, no fingerprint widening,
  no new tool. The `give`/`throw` control rows exposed a pre-existing narrative-branch
  limitation (NPC location string) and were kept as controls, not expanded.
- **Verification quality.** The W.5 rows assert committed state and audit entries, not
  prose; the mutation check is the evidence the gate can fail. The strict coverage audit
  reports bucket A 0, C 494.
- **Rework.** The first W.5 run failed on one row (the oaken-door key), then the door-key
  correction exposed no further failures. The `climb` fixture needed one correction. No
  repeated file thrash beyond the planned phases.
- **Cost and effort.** One session; the full suite runs at 210s wall clock, the W.5 phase
  adds ~1.6s, and the gate suite is unchanged at 48 fast gates.
- **User intervention.** The user supplied the direction, approved the pitch, and authorized
  execution; no mid-execution correction was needed.

## 6. Findings

| ID | Finding | Disposition |
|----|---------|-------------|
| F1 | The parser/writer split produced four false successes; the effect-carrying path closes them. | Fixed in increment; review register `F-CO-1` Resolved. |
| F2 | `put`/`insert` had no writer and `handlePut` did not verify the item was held. | Fixed in increment. |
| F3 | Inventory keys kept the article while `wear`/`remove`/`eat` looked up a bare key. | Fixed in increment. |
| F4 | `exit` outside a vehicle claimed a departure that did not happen. | Fixed in increment (WARNING). |
| F5 | Anchors moved with the parser edits. | Fixed in increment (`fix-anchors` + one repoint). |
| F6 | Concurrent untracked increments (`2026-11-27-roadmap-automation`, `2026-11-27-roadmap-aip`) redden the strict loop-artifact gate and would be swept by `git add -A`. | Deferred-by-user — the user instructed "commit this work, ignore the other work" (2026-11-27); this increment commits only its own paths. |

No new project action items. The external finding F6 is not this increment's action.

## 7. Auto-remediation loop

Not requested; report only.

## 8. Invocation audit

Loaded: `programming-orchestrator`, `debugging`, `infobroker`, `plan-review`,
`build-review`, `after-action-report`.

Expected shape: planned change → `plan-review` → `build-review` → `after-action-report`.
The loaded set matches. `changelog-before-commit` was not loaded because the AAR carries the
changelog block and `session:close` renders it.

Invocation: 6 expected, 6 loaded, 0 misses.

## Changelog entry

**Title:** Command replies commit before they speak

**Summary:** Parser commands now carry the object they resolved and the writer applies that
object, so a success cannot be emitted for a change the state did not commit. The new F9
failure mode, REQ-196g, and the Appendix W.5 agreement replay cover 30 outcomes across 23
state-claiming verbs.

- The parser returns `CommandEffect`; the writer applies it and no longer re-resolves the raw command text.
- Added the missing `put`/`insert` writer and held-item/non-container validation.
- Carried-item lookups normalise, so article-named things can be worn, removed, eaten, and drunk.
- `exit` outside a vehicle, `stand` when not seated, and `climb` with no exit now refuse truthfully.
- Added F9, REQ-196g, T799, and Appendix W.5 (fixture version 3).
- The W.5 replay asserts `[OK]` implies the named state plus an audit entry, and a refusal implies neither; a mutation check fails by name when the `put` writer is removed.
- `test:all` 58/58; `check:fast` 48/48; strict coverage 0 errors.

The increment is verified. The strict full-suite failure is the concurrent untracked
increments, which the user explicitly deferred ("commit this work, ignore the other work");
their directories are excluded from this commit and left untouched.

LOOP PAUSED
