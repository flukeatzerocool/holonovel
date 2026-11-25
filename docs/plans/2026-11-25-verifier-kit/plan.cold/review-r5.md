# Cold plan review — verifier kit, revision 5

Persisted verbatim from the cold reviewer's return (the reviewer had no write tool and reported that
`mkdir`/redirection was denied by its shell allowlist).

**Artifact:** `docs/plans/2026-11-25-verifier-kit/plan.md` (revision 5) · `tasks.md` · depth
**standard** · independence **fresh** (no authoring context received)
**Tree:** HEAD `f38560d` (== `origin/main`), only `docs/plans/2026-11-25-verifier-kit/` untracked
**Reads used:** 24 (read/grep/shell), within the 40-read cold budget

## Measured values, re-verified against the tree

| Plan claim | Verified | Evidence |
|---|---|---|
| HEAD `f38560d` == `origin/main`, tree clean | yes | `git rev-parse HEAD` / `origin/main`; `git status --porcelain` shows only the increment dir |
| package version `2026.11.25` | yes | `holonovel/package.json:3` |
| registry version `2026.11.25` | **unknown** (network) | plan.md:12-14 |
| `**Spec hash:** bcf83c50…` | yes | `holonovel/DECISIONS.md:1` region (grep) |
| `wc -l holonovel/DECISIONS.md` → 3701 | yes | 3701 |
| `grep -c '^@section evidence'` → 12 | yes | 12 (2781, 3561–3690) |
| range A `:2779-2882` | yes — 2779 is `#### narrative_coherence (G7)`, next `^### ` is 2883 | `holonovel/DECISIONS.md:2779`, `:2883` |
| range B `:3557-3701` | yes — heading through `<!-- evidence:end -->` at EOF | `holonovel/DECISIONS.md:3557`, `:3701` |
| arithmetic `12 / 12 / 0` | yes — 1 in A, 11 in B, 0 outside | markers at 2781, 3561–3690 |
| `wc -l holonovel.md` → 14381 | yes | 14381 |
| prompt 84 lines, sha256 `f34936f2…`, identical in both files | yes — both `head -106 spec/07-independent.md \| tail -84` and `head -8686 holonovel.md \| tail -84` hash to `f34936f2d38ba602…` | `spec/07-independent.md:23-106`, `holonovel.md:8603-8686` |
| `grep -c 'Verifier prompt'` → 1 each | yes (8601 / 21) | `holonovel.md:8601`, `spec/07-independent.md:21` |
| handoff files present / `RULESET_MODEL.md` absent | yes | `ls holonovel/{README,AGENTS,DECISIONS,LICENSE}.md`; `ls holonovel/RULESET_MODEL.md` → ENOENT |
| `README.md:18` installs `npx -y holonovel` | yes | `holonovel/README.md:18` |
| `ls docs/plans \| grep -c 2026-11-25` → 1 before, 2 now | yes (`2026-11-25-context-resolver`) | `ls docs/plans` |
| draft committed "at `f38560d`" | **no** — last commit is `1af336f` | `git log -- …/item-1b-verifier-kit.md` |
| `check:fast` "47 passed" | **unknown** (not runnable in this review) | plan.md:26-27 |

## Findings

### Blocker

**B1 — §10 step 1 ("confirm §9 has passed") is never performed, and the increment dispatches into a handoff record that does not pass.**
`spec/07-independent.md:12-13` makes step 1 a confirmation that §9 passed. EV1 lists it (`plan.md:84-88`), but P0 judges only the draft commit and the registry version (`plan.md:202-207`) and P1–P4 never return to it (`plan.md:208-228`). The record §9 actually leaves is four `fail` verdicts and fifteen workflows with no runnable evidence — H10/H13/H14/H15–H18 (`docs/plans/2026-11-18-handoff-evidence/presence-matrix.md:56-64`) and `aar.md:105-123`. EV4 (`plan.md:96-99`) justifies shipping the H14 defect as the directory "built as it is", which is right for the kit content but is not a decision to proceed past a failed §9: D1–D13 (`plan.md:123-177`) contain no such entry, and P4 dispatches anyway. Required: a P0 step that measures and states the §9 result, plus a decision entry authorizing dispatch on a recorded-failure handoff (or a named stop).

**B2 — D12's same-pin branch has no committable end state and contradicts the Done bar.**
D12 ends the branch `LOOP OPEN` (`plan.md:170-174`); the Done bar requires "one commit" and "the AAR ends `LOOP PAUSED`" (`plan.md:248-262`). `docs/plans/README.md:85-92` defines `LOOP PAUSED` as *every finding has a terminal disposition*, and a dated `ROADMAP.md` entry or a register row **is** such a disposition — which is exactly what D12 adds, so the honest token for that branch is `PAUSED`, not `OPEN`. And if the branch keeps `OPEN`, `scripts/lib/loop-artifacts.ts:85-95` with `scripts/session-close.ts:309-324` refuses the close (fast is `--lenient`, full and the close are strict — `scripts/lib/gate-manifest.ts:320-321`), so the ROADMAP section and register row the branch depends on never land. No task in `tasks.md:5-68` executes the branch and no verification row in `plan.md:232-246` checks it. Required: a stated bar for the branch (its own commit path, its own terminal token) — the clause revision 4 carried at `docs/plans/2026-11-18-roadmap-plan-set-2/item-1b-verifier-kit.md:299-300`.

**B3 — REQ-276's mandated record site is not satisfied, and P3.0's position makes it unwritable.**
REQ-276 requires a same-provider-same-architecture verifier to be "recorded in DECISIONS.md (6)" (`spec/02-requirements.md:1468-1471`). The plan records the verdict in `kit-manifest.md` plus the AAR (`plan.md:144-149`, `plan.md:222-224`) and its risk row says "manifest and AAR" explicitly (`plan.md:280`); D9 confines DECISIONS.md edits to refreshed record fields (`plan.md:163-166`). Worse, P3.0 runs *after* P2 has copied `DECISIONS.md` into `handoff/`, taken the commitment, and redacted both ranges (`plan.md:216-221`), so writing into (6) at P3.0 would break V4 and V13 (`plan.md:237-246`). Required: move the identity decision ahead of the P2 freeze and add the (6) record (one line or one record) to the blast radius.

### Major

**M1 — D12's pin predicate is vacuous: the pin it compares is rewritten before the comparison.**
P1 rewrites `Environment pins` (`plan.md:138-143`, `plan.md:213`) and D12 counts "the spec hash" among the pins that make a flip pin-attributable (`plan.md:172-174`). The records carry `spec hash d2d5500…` (`holonovel/DECISIONS.md:3565`); the freeze pin is `bcf83c50…` (`plan.md:14`). Because the spec hash necessarily differs between A's build and the freeze build, *every* flip is attributable to a pin and the same-pin branch is unreachable — a real regression would be filed `Closed-P3` as pin drift and the kit dispatched. Required: key the test on the run's own pins (record old and new pin sets side by side) or drop the spec hash from the pin set; and state the red test that exercises the branch.

**M2 — A P0 failure leaves an AAR-less increment that reddens the full gate and blocks the next publish.**
P0's stop state is "no kit, no manifest, no note, no AAR, no commit" (`plan.md:74-76`) while the plan, tasks and cold report already exist and T2 writes the plan *after* P0 (`tasks.md:11-15`). `scripts/lib/loop-artifacts.ts:66-77` makes a missing `aar.md` an error unless lenient; fast is lenient, full is not (`scripts/lib/gate-manifest.ts:320-321`), and `check`/`session:close` are strict. So a P0 abort leaves an untracked directory that fails `npm run check` — the gate the publish pipeline runs — until it is deleted by hand. Revision 4 carried the mitigation (`item-1b-verifier-kit.md:339-341`: "if one was created before P0 completed, the session removes it before ending"); rev 5 dropped it.

**M3 — "Revision 5 changes no decision" is false, and the by-reference rule cannot resolve the clauses it deleted.**
`plan.md:35-39` states no decision changed and adopts the draft's prose by reference. Three normative clauses were deleted: the branch's own done bar (`item-1b-verifier-kit.md:299-300`), P0's cleanup clause (`:339-341`), and P2's relative-listing guardrail (`:356-358`). With the draft governing rationale and the plan governing values, there is no precedence rule for text present in one and absent in the other. B2 and M2 are the concrete consequences; restore the clauses and drop the claim.

**M4 — The three-field refresh leaves the count-bearing extension fields stale in a hash-committed record.**
P1 rewrites only `Timestamp`, `Environment pins`, `Commands and output` (`plan.md:138-143`, `plan.md:213`), but REQ-211b — cited at `plan.md:28-30` — owns the per-workflow extension fields. G4's record states `56 passed` in "Commands and output" (`holonovel/DECISIONS.md:3578`) and `(a) … 56 of 56` separately (`:3581`); the suite's own count is stated as 57 in `AGENTS.md:356` and 56 in `AGENTS.md:372`. A re-run that returns a different count updates one field and leaves the other contradicting it, inside the file whose sha256 becomes the commitment and whose fields Phase 2 compares. Required: extend the refresh to the extension fields, or record the count in exactly one place.

**M5 — H14's subject silently moves from the build to the kit, so the committed record names an artifact the verifier cannot see.**
A measured H14 as `test -e holonovel/RULESET_MODEL.md` (`presence-matrix.md:60`); rev 5 refreshes it against `<kit dir>/handoff` in P2 (`plan.md:216-219`, `tasks.md:39-42`). The record then embeds a path outside the repository in a file the verifier compares against, and rev 5 dropped rev 4's guardrail — "`ls -A handoff/` from the kit root, so the operator's path stays out of the record" (`item-1b-verifier-kit.md:356-358`). Restore the relative-listing instruction and state the subject change in the record's Findings.

### Minor

**m1 — T2's accept cannot hold in strict mode.** `tasks.md:15` requires "`check-loop-artifacts` accepts the directory" at a point where `aar.md` does not exist; only the lenient form passes (`scripts/lib/gate-manifest.ts:320-321`, `scripts/lib/loop-artifacts.ts:64-77`). Say `--lenient` in the task.

**m2 — `tasks.md:11` cites "P0.5", which does not exist.** `plan.md:200-228` defines P0–P4 only, so T2 cannot be checked against a phase.

**m3 — The draft is cited as "committed at `f38560d`" (`plan.md:8`).** Its last commit is `1af336f`; it was present, not committed, at `f38560d`.

**m4 — T295 is cited at `spec/appendices-reference.md:1785` (`plan.md:30`, `plan.md:89-91`).** 1785 is T294; T295 is 1786. A revision that claims every line reference was re-measured carries an off-by-one.

**m5 — Kit file count is wrong.** `plan.md:192` says "three top-level entries, seven files"; V8's listing (`plan.md:241`) totals six (4 in `handoff/` + `holonovel.md` + `VERIFIER_PROMPT.md`). No step adds a seventh.

**m6 — The dispatch line is appended after the terminal token.** P4 appends it after the gated AAR (`plan.md:225-228`) while the Done bar requires "the AAR ends `LOOP PAUSED`" (`plan.md:260-261`); `docs/plans/README.md:81-83` requires exactly one token ending the file. The gate matches anywhere, so it will not fail — the Done bar's literal claim will. Insert the line before the token.

**m7 — P4 never requires the AAR's `## Changelog entry` block.** `plan.md:225-226` says "write the AAR with `dispatch: pending`"; the close renders the CHANGELOG from that block (`docs/plans/README.md:59-74`) and the blast radius assumes it (`plan.md:191`). A missing block silently reuses the existing `2026-11-25` heading's title as the commit subject (`scripts/session-close.ts:294-308`); only the P4 accept's subject check catches it. This is the near-miss A recorded (`docs/plans/2026-11-18-handoff-evidence/aar.md:59-61`).

**m8 — Rollback cost 1 understates the pre-close rollback.** `plan.md:195-198` `rm -rf`s the increment directory holding the plan, tasks, manifest, note and cold report, none of which any commit has captured; that is a re-author plus a re-review, not a one-line restore (`plan.md:4-6`).

**m9 — P1's accept has no failure branch.** "`git status --porcelain` shows no tracked change" (`plan.md:208-210`, V2 `plan.md:235`) is a stop condition with no stated action when it is non-empty. Name the recovery (commit the healed anchors separately, or stop).

### Nit

**n1 — `plan.md:19-20` says the prompt block is "84 lines" while `plan.md:108` cites `spec/07-independent.md:21-106` (86 lines).** 84 counts both fences (verified: `spec/07-independent.md:23-106`), so the two numbers use different conventions. Harmless; a reader recomputing either finds the other.

**n2 — No Decision Brief boundary marker.** The artifact opens with a header block instead of a Decision Brief ending `<!-- end decision brief -->` (plan-review §0.6), so the brief check records "not applicable — no boundary marker". Consistent with the rest of `docs/plans/`, but the header should say so.

## Unknowns (could not verify)

- Registry state — `npm view holonovel version` → `2026.11.25` and the `v2026.11.25` tag on the remote (`plan.md:12-14`, `:58-60`) need network; nothing in the checkout proves the trigger is met.
- `check:fast` "47 passed, 0 failed" at the pre-publish tree (`plan.md:26-27`) — requires running the gate suite.
- Whether a different-architecture verifier model is available (P3.0, `plan.md:296-297`); the plan correctly defers this to the operator, and B3 is about where the result is recorded, not about the choice.
- The 2026-11-25 publish narrative (`plan.md:24-27`, deploy verification) — not derivable from this checkout.

## Assessment

The re-homed plan is executable as written on its happy path: every measured value I could re-derive at `f38560d` is correct except the draft's commit (`m3`) and the T295 line (`m4`); the one-commit expectation holds because `holonovel/DECISIONS.md` lands in the `docs` bucket (`scripts/lib/commit-plan.ts:75-79`), as commit `0dfcfba` demonstrates; the P2 commitment cannot be moved by the close, because `fix-anchors` only rewrites `holonovel/scripts/holosuite*.ts` and `holonovel/scripts/lib/holosuite-*.ts` (`scripts/refresh-predicates.ts:108-119`). Nothing in the plan is destructive to tracked content.

What blocks it is decision-level, not mechanical: the two conditional branches (B2, M1) form a chain whose trigger is unreachable and whose end state cannot be committed; §10 step 1 is unperformed while the increment dispatches anyway (B1); and a bound REQ's record site is both wrong and unreachable by ordering (B3). B2, B1 and B3 are each fixable inside the plan's own text without new files or a wider blast radius.

plan-review FAILED.

---

## Verdict

`plan-review FAILED.` — 3 Blocker, 5 Major, 9 Minor, 2 Nit (19 total). Every finding is dispositioned
in revision 6; see the plan's review-history paragraph for the mapping.
