# AAR — ruleset fixture emitter: Tin Lanterns and the generated-surface close-out (v3)

AAR: PASS — every Done-bar item holds; the increment is verified, the registers and
generated surfaces are current, and the loop is paused with zero new action items.

## 1. What was supposed to happen

`docs/plans/2026-11-28-ruleset-fixture-emitter-tin-lanterns-v3/` proposed one increment
against the Appendix B/N/X fixture-emitter card: land the synthetic Appendix B
`tin-lanterns` package with a committed deterministic emitter and durable parts, generalize
the freshness gate, install the package in the golden-replay harness, correct B.3's three
stale ruleset responses, remove the normative `TTRPG_RULESET` variable, and re-disposition
the remaining fixture work (captain-proton, court-intrigue, X.3/X.4) onto the missing
ruleset-defined creation surface. The done bar required `check:fast` at 50 gates, B 20/5/1
and N 21/6/1 replay, two emitted packages current, the g7 attestation current, and
`LOOP PAUSED`.

## 2. What happened

Every plan step ran, with the forced additions recorded in §4.

- Step 1: baseline `check:fast` 50 passed, 0 failed; B 17/8/1, N 21/6/1, `golden replay: PASS`.
- Step 2: `runEmitterCli` added to the shared kit; the fixture emitter is now a header plus
  one call. Its `--check` passes and `git diff` on the committed package is clean.
- Step 3: the five durable parts and `scripts/ruleset-builds/tin-lanterns/build-package.mjs`
  authored; first emission `Wrote 6 files`, no package-gate refusal.
- Step 4: two emissions to `/tmp/tin-a` and `/tmp/tin-b` are byte-identical.
- Step 5: red test — a tampered `manifest.json` content hash reports
  `committed package is stale: manifest.json` and exit 1; restore passes.
- Step 6: `check-fixture-emitter` enumerates both emitters and requires a bijection with the
  package directories; `PASS: 2 emitted package(s) current`.
- Step 7: the second synthetic build asset is sanctioned; `check-reference-server-cleanliness`
  passes and the emitter is not gitignored.
- Step 8: the replay harness boots once per fixture with its own data directory and installs
  the package for B only; N stays 21/6/1.
- Step 9: the three `ruleset` responses are captured output; B becomes 20/5/1 and the fixture
  is version 3.
- Step 10: the §7.6 row is deleted and B.1/N.1 name `build-ruleset`; `assemble` refreshed
  `holonovel.md`, `holonovel/holonovel.md`, and `spec/build-phase-map.md`.
- Step 11: DECISIONS' covered-package decision names both fixtures, the G2 block records the
  measured counts and the new spec hash, the ROADMAP section is replaced, F-BNX-3 is Resolved
  and F-BNX-1/F-BNX-2 are re-dispositioned.
- Step 12: markers and the coverage register refreshed; `check-markers` passes.
- Step 13: the g7 attestation regenerated and current.
- Step 14: CHANGELOG entry added; `assemble` + `spec-propagate` + `check:fast` (50/0) and the
  replay suite pass on one tree.
- Step 15: this AAR and the v1 supersession record; one scoped dated commit, no push.

**Gate outcomes.**

| Gate | Token / result | Verdict |
|------|----------------|---------|
| `check:fast` (baseline) | 50 passed, 0 failed; `check:fast: PASS` | passed |
| `check-fixture-emitter` | 2 packages current | passed |
| `check-reference-server-cleanliness` | PASS | passed |
| `npm --prefix holonovel run test:golden-replay` | B 20/5/1, N 21/6/1, PASS | passed |
| `check-roadmap` / `check-registers` / `check-traceability` | all exit 0 | passed |
| `check-g7-attestation` | current, §5.12 bodies 84 | passed |
| `check:fast` (final) | 50 passed, 0 failed; `check:fast: PASS` | passed |

## 3. Done-bar

| Done-bar item | Result |
|---|---|
| `check:fast` → `check:fast: PASS`, 50 passed, 0 failed | 50/0 |
| Replay: B 20/5/1, N 21/6/1, PASS | matched |
| `check-fixture-emitter` → 2 packages current | matched |
| `check-g7-attestation` → current | matched |
| `grep -rn "TTRPG_RULESET\b" spec holonovel.md` → no matches | empty |
| `check-roadmap`, `check-registers`, `check-anchors` → exit 0 | matched |
| `spec/build-phase-map.md` and `g7-attestation.ts` present and current | matched |
| F-BNX-3 Resolved; F-BNX-1/F-BNX-2 Scheduled-roadmap | recorded |
| ROADMAP section retired and replaced | recorded |
| v3 `aar.md` plus v1 supersession `aar.md` | this file plus the v1 record |

## 4. Deviations forced by plan gaps

1. **Seed type.** The B.3 ruleset records carry a numeric `seed`; `resolve_mechanic`'s schema
   takes a string. `mapCall` coerces the forwarded seed, so the transcript text is unchanged.
2. **Captured warning line.** The shared Knacks roll emits `[WARNING] [seed-conflict]` because
   the per-call seed overrides `TTRPG_SEED`; the captured line is kept in B.3 so the fixture
   matches what the server actually returns.
3. **DECISIONS intended-gap row.** Removing `TTRPG_RULESET` from §7.6 left its
   "Intended-gap configuration dispositions" row stale; the row was deleted so the variable
   truly stops existing.
4. **Superseded v2 directory.** `docs/plans/...-tin-lanterns-v2/` exists from the rejected v2
   planning pass but the approved plan's `## Files expected` names only the v1 plan artifacts.
   The v2 directory was left untracked and out of the increment; the commit was scoped with an
   explicit path list rather than `session:close`'s `git add -A`, which would have swept it in.
   `check:fast`'s lenient increment check tolerates it; a full strict `check` would ask for a
   `v2/aar.md`, which the plan does not list. Recorded as a P3 plan-artifact gap, not an action
   item (no demonstrated failure in the delivered tree).

## 5. What went right

- The red freshness test exercised a different object (the `tin-lanterns` baseline, not the
  fixture constant), proving the shared `--check` chain is per-slug.
- Per-fixture data directories made the B package invisible to N; the two-object run
  (N without a package, B with one) is the classification override's supersession test.
- The package gates refused nothing on the first emission because the parts followed the
  `goodParts` shape and the ranges covered the whole die.

## Session performance

- **Planning-phase intervention.** 1 — the v1/v2 pass was blocked; this v3 pass executed the approved plan.

## 6. What went wrong

- The plan's `## Files expected` omission of the v2 directory is a planning gap; it did not
  block the increment because the commit was scoped explicitly.
- The first replay capture failed on the numeric seed because the host schema expects a
  string; the fixture text was right and the mapping was wrong.

## 7. Findings

No new action items. The v2 artifact gap is plan-side and recorded in §4.4; the seed mapping
and the stale DECISIONS row were fixed in-session. Out of scope for this card and stated as
such: the captain-proton and court-intrigue emitters and the Appendix X.3/X.4 transcript, now
tracked by the ROADMAP capability section.

## Changelog entry

**Title:** Ruleset fixture emitter: Tin Lanterns package and the TTRPG_RULESET removal

**Summary:** The first synthetic Appendix B fixture package is committed with a deterministic emitter, so three of B.3's ruleset records now replay instead of being dispositioned. The remaining fixture work moves behind the missing ruleset-defined creation surface.

- Add `scripts/ruleset-builds/tin-lanterns/build-package.mjs`, its committed durable parts, and the shared `runEmitterCli`/`--check` entry point; generalize `check-fixture-emitter` to every emitter/package pair and sanction the second synthetic asset (REQ-563, REQ-561)
- Install the package in the golden-replay harness with a per-fixture data directory, and map the `ruleset` token to `resolve_mechanic (action: roll)` / `manage_ruleset (action: search)`; B.3 now replays 20/5/1 and N stays 21/6/1 (REQ-032, REQ-277)
- Correct B.3's three ruleset responses to captured output and bump the fixture to v3 (REQ-032, REQ-277)
- Remove the `TTRPG_RULESET` row from §7.6 and name `build-ruleset` as the B.1/N.1 build intake; the runtime never reads ruleset Markdown (REQ-389a, REQ-390, REQ-395a)
- Retire the ROADMAP section, resolve F-BNX-3, and re-disposition F-BNX-1/F-BNX-2 onto the ruleset-defined creation workflow (REQ-042, REQ-277)
- Amend the covered-reference-package decision to two synthetic fixtures

LOOP PAUSED
