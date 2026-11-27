AAR: SUCCESS — the Appendix W transcript replays from the specification, the door predicate and property grammar are fixed, and every advertised keyed resource address is a valid URL.

## 1. What was supposed to happen

The user accepted the plan at `docs/plans/2026-11-26-g2-golden-replay/plan.md` with
"execute plan" and the three §6 defaults. The plan's done bar:

1. `npm run test:appendix-w` green, with a mutation check showing its R2 check fails when
   the door predicate is reverted.
2. R1–R4 green, each naming the predicate it pins.
3. Every keyed address in `resources/list` parses and reads; no `-32603`.
4. Appendix W replays end to end from the specification, twelve W.4 contracts reported
   individually, the two coverage gaps printed.
5. `assemble && check:fast` prints PASS; `test:all` green.
6. F-IV-4 resolved, the roadmap carrying a G0b-only item, the DECISIONS G2 block present.
7. plan-review and build-review pass; AAR `LOOP PAUSED`; one commit.

Scope was G2 only; G0b stayed scheduled with a named scope.

## 2. What happened

The plan executed in order, with one unplanned step first.

- **Baseline (unplanned).** `test:all` was red at HEAD: `test:tool-definitions` failed its
  version-currency check because the H2 session added a 2026-11-26 CHANGELOG entry without
  advancing CalVer. Per the routine, the baseline was fixed first as its own commit
  (`3ea5741`: version-bump to 2026.11.26 plus the README `@spec:date` refresh). The gate
  plugin blocked that commit (a planned change had no build marker); a ten-minute recorded
  bypass carried the baseline commit, and the marker for the increment was set at the end
  instead.
- **P1.** The harness was written first and run against the unmodified server. It recorded
  the expected reds: R3 (grammar warning), R2 (`[OK]` without moving), R4
  (`lore://r4 lore` invalid), R1 (no active entity), plus nine contract failures. The
  inventory matched §2.2; no fifth root cause appeared.
- **P2.** Three server fixes: `resolveGoMovement` now blocks only a closed door;
  `unlocked` was added at the four grammar sites (`model.ts:948` both groups, `:949`, `:955`);
  a `uriSegment()` helper percent-encodes the thirteen keyed `list()` callbacks.
- **P3.** Appendix W.1/W.2/W.3 rewritten, `<!-- fixture version 2 -->` and a changelog naming
  REQ-196/199/201/277. W.1 unwraps every quoted description and binds both doors; W.3 adds the
  character step, uses `context` and `end_novel`, and carries the server's real counts and
  prefixes.
- **P4.** The harness replays the published transcript (32 interactions), asserts prefix and
  `isError` agreement, runs the twelve W.4 contracts, and prints the G2 evidence line with
  pins and the two recorded coverage gaps.
- **P5.** Wired: package script, suite array (57→58), gate-manifest description, both AGENTS
  count sites.
- **P6.** Bookkeeping: DECISIONS G2 evidence block and spec-hash sync; ROADMAP reduced to the
  G0b item plus a new B/N/X replay section; F-IV-4 moved to the register's resolved material;
  Appendix K gained the door-binding pattern; T239's two wrong clauses corrected.
- **P7.** `check-anchors` needed a manual +9 repoint of one index.ts anchor (a path-wide
  offset would have moved pre-insertion anchors), the G7 attestation was regenerated, and
  `assemble && check:fast` printed PASS. The mutation check failed R2 by name and passed on
  restore.
- **P8.** This AAR and the changelog entry. The first close attempt mis-selected another
  session's AAR (the tool's date filter found no increment dated today, then fell back to the
  alphabetically last one) and committed a duplicate H8/G6 entry with the wrong subject; it
  was undone with a soft reset and the close re-run with `--increment`. The tool's fallback
  was fixed in the same increment.

**Loop closure.** plan-review passed → build-review passed → executed → verified. No outcome
delta was recorded; this is a server + fixture increment, not a spec-engineered change.

**Gate outcomes.**

| Gate | Token | Verdict |
|------|-------|---------|
| plan-review | `plan-review passed.` | passed (after nine cold dispatches and the user's ruling) |
| independent-review | `independent-review passed.` | passed (5/5 stages; report `59c82754…`) |
| drift-report | not run | n/a — no documentation-drift task |
| build-review | `build-review passed.` | passed |
| spec-review | not run | n/a — no spec review requested |
| proofread | not run locally | deferred to CI (`npm run check`) |

## 3. What went right

- The red tests did their job. R2 failed exactly as the design critic predicted
  ("`[OK] Room A`"), and the mutation check reproduced it after the fix was in place.
- Reading the transcript out of the specification made the fixture honest by construction:
  the first red run exposed four causes the verifier never reached (retired recap call,
  pre-H8 decision token, stale counts, no active entity).
- The nine cold passes found four Blockers the author could not see, including an
  unsatisfiable URI promise and a red test that could pass vacuously.
- The baseline was fixed before any feature edit and committed separately, so the increment's
  evidence is attributable.

## 4. What went wrong

- **The plan's cold pass was over its dispatch cap.** Nine reviewer dispatches were needed
  because the artifact was revised between stages; the skill caps a standard pass at seven.
  The user's "as many reviews as it takes" authorized the overage, recorded in
  `plan.cold/00-scope.md`.
- **The harness's first draft asserted two false contracts.** It expected `roster://current`
  to contain the W character (the fixture's character is Novel-scoped) and read `world://map`
  after the Novel had ended. Both were harness defects, fixed on first run.
- **One anchor needed a manual repoint.** `holosuite-conformance.ts` pointed at
  `index.ts:15104` for the prompt registry; the +9-line helper insertion moved it to 15113.
  A path-wide `--offset` would have moved anchors recorded before the insertion, so the line
  was repointed by hand.
- **The plan repeated a false grep claim.** It said
  `grep -rln "Appendix W|W.3" holonovel/scripts` returns `run_pattern_buffer.ts`; it returns
  nothing (that file carries the same world text, not the literal). No step depended on it.
- **`session:close` picked the wrong increment across midnight.** Its guard only refuses
  when several increments share today's date; when none does (a session that started
  yesterday), it fell back to the alphabetically last increment and derived the entry from
  another session's AAR. The fallback now chooses the newest increment by mtime and names it.
- **The plan's URL claim was half-right.** It first promised the raw decoded form would still
  resolve; the URL layer rejects a space in the authority, so the promise was removed. The
  final wording (space-free addresses unchanged, a space only ever worked encoded) is what
  the code supports.

## 5. Session performance

- **Outcome vs done-bar.** All seven items hold: harness 16/16 with 12/12 contracts and a
  passing mutation check; `check:fast` 48/48; `test:all` 58/58; F-IV-4 resolved; the roadmap
  and DECISIONS updated; reviews passed; one increment commit (plus the baseline fix).
- **Scope adherence.** No out-of-plan feature work. The baseline commit is the plan's own P0
  exception. The Appendix K bullet and T239 correction are plan tasks (P6).
- **Verification quality.** The harness reads the published fixture, so a green run proves the
  transcript, not a copy. The mutation check proves the agreement test can fail. The red run
  was captured before the fixes.
- **Rework.** Two harness defects and one syntax/typing iteration on first run; one anchor
  repoint; one baseline commit blocked then bypassed with a record. Necessary iteration, each
  failure naming its cause.
- **Cost.** Approximately 80 tool calls, dominated by the nine cold-review dispatches, the
  two full suite runs (~190 s each), and the harness iterations. The review chain is the
  largest single cost and is why the plan arrived with no design surprises at build time.
- **User intervention.** One: the ruling "execute plan". No mid-build redirection.

## 6. Findings

**Project findings.**

1. **P0 — pre-existing CalVer drift.** Fixed in `3ea5741`, its own commit, before any editing.
2. **P0 — `session:close` mis-picked an increment across midnight.** Predicate:
   `scripts/session-close.ts:252` filters `sameDate` by the requested date, so a session whose
   increment is dated yesterday matched nothing and line 262 fell back to `increments.at(-1)`.
   Fixed in-session: the fallback now picks the newest increment by mtime and warns.
3. **P2 — the harness's first contracts were wrong** (roster scope, `world://map` after end).
   Fixed in-session; the contracts now assert what the fixture actually exercises.
4. **P2 — the prompt anchor needed a manual repoint.** Fixed; `check-anchors` is clean.
5. **P3 — the plan's `run_pattern_buffer` grep claim was false.** Record-and-close: no step
   depended on it, and the discovery conclusion (no existing replay harness) still holds.
6. **P3 — W.4's "roster survives" is not exercised by W.** The fixture's character is
   Novel-scoped, so the clause is covered by the B/N fixtures, not W. Record-and-close; the
   scheduled B/N/X replay will exercise it directly.

No project action items remain. The next plan comes from `ROADMAP.md` (G0b) or a direct user
request.

**Skill findings.** One appended; see the register.

- `SK-42` (plan-review): the seven-dispatch cold-pass cap is exceeded whenever the artifact is
  revised between stages under a user instruction to iterate.

**Recurrences, not duplicates.** `SK-6` recurred (the stamp refuses `independence: self` at
standard depth, so the cold pass must precede the stamp). `SK-39` recurred (the self pass
accepted a claim about Node URL semantics without executing it). `SK-41` recurred (the read
budget and the re-audit collide).

Skill findings: 1 SK record appended. Run skill-improvement-loop to triage.

## 7. Auto-remediation loop

Not requested; the AAR reports only. Every project finding has a terminal disposition.

## 8. Invocation audit

| Expected | Loaded | Verdict |
|---|---|---|
| `programming-orchestrator` | yes | routed |
| `plan-review` | yes | routed |
| `independent-review` (via plan-review) | delegated, 9 dispatches | routed |
| `build-review` | yes | routed |
| `after-action-report` | yes | routed |
| `changelog-before-commit` | yes (before the entry) | routed |

Invocation: 6 expected, 6 routed (5 parent loads, 1 delegated), 0 misses.

## Changelog entry

**Title:** G2: Appendix W replay and encoded resource addresses

**Summary:** The world-model golden transcript now replays out of the specification in the gate suite, and every keyed resource address the server advertises is a valid URL. The defects were the fixture itself, a movement path that disagreed with its own response, and a property grammar that could not reach its own case.

- Appendix W now replays end to end: a new gate harness reads W.1 and W.3 out of the specification and asserts all 32 interactions' prefixes plus the twelve contracts the fixture claims
- The fixture is expressible: descriptions no longer wrap, both doors are bound to their exits, and the transcript creates the active character and uses the current recap and end-Novel surfaces
- Movement no longer answers "you are there" without moving: an open door is passable in the movement path exactly as the response path already treated it
- The property grammar can express an unlocked door, the case its own switch already handled
- Every keyed resource address is percent-encoded, so rooms, things, lore, notes, codex entries, factions, roster entries, NPCs, identities, and UI views read as advertised
- G2 is resolved; the roadmap keeps a G0b-only item and schedules the remaining B/N/X fixture replays
- `session:close` now finds a midnight-spanning session's increment by date, falling back to the newest instead of another session's AAR
- `test:all` 58/58; `check:fast` 48/48; a mutation check confirms the new agreement test fails when the fix is reverted

LOOP PAUSED
