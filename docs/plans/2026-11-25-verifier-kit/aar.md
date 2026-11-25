# AAR — verifier kit (ROADMAP item 1, increment B)

AAR: SUCCESS — the kit is frozen outside the tree with both evidence ranges withheld behind the
REQ-275 commitment, eleven records refreshed at the published tree, the verifier identity and the §9
deviation recorded, and the dispatch executed. Two plan-review rounds and one independent review
produced 26 findings; all are dispositioned below.

## 1. What was supposed to happen

The plan (`plan.md`, Revision 6, stamped `121754e3…` at standard depth, independence fresh — cold
pass `plan.cold/review-r5.md`, independent review `plan.cold/independent-r6.md`) set out to perform
§10 steps 1-3: confirm the handoff and the trigger, build a clean directory holding the four handoff
documents plus `LICENSE.md` with DECISIONS.md item (6) withheld, and hand that directory to a
different model family together with the verbatim §10 prompt. It also carried the refresh
obligation increment A's D9 assigned: re-run the eleven recorded workflows at the freeze tree and
rewrite their current fields.

The done bar required: three top-level entries and six files; both ranges replaced by withheld
markers carrying the SHA-256 of the full unredacted file; zero evidence markers and a clean negative
grep in the redacted copy; all eleven records parsing under `validate`; a manifest naming both
listings, every hash, the base commit, the spec hash, the registry version, both identities, the
REQ-276 verdict and the §9 status; a note leaking no workflow token or verdict; `check:fast` green;
one commit whose committed `DECISIONS.md` hashes to the commitment.

## 2. What happened

- **P0.** Registry `2026.11.25` == tree `2026.11.25`; the draft of record committed at `1af336f`;
  tree clean; §9 status measured as 4 recorded passes (G0a, G4, G5, H5) plus the G7 attestation,
  7 recorded fails (H10, H13, H14, H15-H18) and 15 unevidenced workflows.
- **Trigger alignment (operator decision).** HEAD carried one unpushed commit whose server source
  differed from the served build by 642 insertions. The operator chose to publish that tree first,
  so the freeze tree and the installable build are the same code. The publish ran every step;
  the deploy step then failed twice, both times for reasons outside the verification (below), and
  was brought to a verified pass.
- **P1.** `assemble` and `fix-anchors` produced no tracked change. Ranges re-derived by anchor:
  A `:2779-2882`, B `:3557-3701`; marker arithmetic 12 total, 1 in A, 11 in B, 0 outside. Ten records
  refreshed from this session's runs: `test:all` 57/57 (181.6 s), Pattern Buffer 18/18 (manifest
  `2026-11-25T20:41:52.173Z`, spec hash matching, zero sources newer), performance record PASS,
  surface gate PASS (300 actions, ~30,261 tokens), no `roll_attack`, no version-comment line on any
  artifact's first line. No verdict flipped; G4's count moved 56 → 57 because the context-resolver
  increment added `test:context`, and both the command line and the extension bullet were rewritten
  from the same run.
- **P2.** Kit built at `$HOME/holonovel-verifier-kit-2026-11-25`: `handoff/` (four files),
  `holonovel.md`, `VERIFIER_PROMPT.md`. H14 refreshed against a relative listing. Commitment
  `be5d55e7…` taken over the unredacted copy (mode 0600), both ranges replaced by the withheld
  marker. Redacted copy: 0 evidence markers, 2 withheld markers, 199-line denylist with 0 hits.
- **P3.** `kit-manifest.md` (listings, six hashes, ranges, commitment, identities, REQ-276 verdict,
  §9 status, provenance table, over-redaction reconciliation) and `handover-note.md` (36 lines, 0
  workflow tokens, 0 verdict words).
- **P4.** `validate` 0 errors / 304 warnings; `check:fast` 47/47 PASS; dry-run close; dispatch to
  `opencode-go/glm-5.3`; dispatch line inserted above the terminal token; real close.

**Loop closure.** Plan reviewed (`plan-review FAILED.` at rev 5 with 19 findings → `plan-review
passed.` at rev 6 on a diff re-review, 19/19) → independently reviewed (`independent-review passed.`,
5 stages, 0 Blockers, 7 Majors, 10 Nits) → executed (`build-review passed.`, 7 evidence lines) →
outcome verified (`validate` 0 errors, `check:fast` 47/47, structural V3-V8 checks recorded in the
manifest) → findings routed (this AAR; SK-36/SK-37 in the shared register).

**Gate outcomes.**

| Gate | Token | Verdict |
|---|---|---|
| plan-review (rev 5, cold) | `plan-review FAILED.` | failed — 3 Blocker, 5 Major, 9 Minor, 2 Nit; all closed in rev 6 |
| plan-review (rev 6, diff re-review) | `plan-review passed.` | passed — 19/19 resolved, no new Blocker or Major |
| independent-review (rev 6, 5 stages) | `independent-review passed.` | passed — 0 Blocker, 7 Major (all dispositioned here), 10 Nit |
| drift-report | n/a | no document set named |
| build-review | `build-review passed.` | passed — loaded after P1/P2 rather than before the first edit (SK-36) |
| spec-review | n/a | no spec edit |
| proofread | n/a | no spec prose edited; `validate`'s proofreading pass ran (304 warnings, unchanged) |

## 3. What went right

- The cold pass caught three decision-level defects that would have produced a wrong or unclosable
  increment: an unperformed §10 step 1, a same-pin branch whose terminal token the close refuses,
  and a REQ-276 record site unreachable after the freeze. All three landed before the first edit.
- The redaction is anchored, not hardcoded: both ranges were re-derived from the unredacted file at
  redaction time, so the H14 rewrite and the ten-record refresh could not strand a stale line
  number.
- The commitment is real: both markers carry the hash of the file that will be supplied in Phase 2,
  and the post-redaction reconciliation (`3701 − 3454 = 247 = 104 + 145 − 2`) proves the ranges
  removed what they claim to remove — a check the independent review identified as missing and
  which was then run.
- Provenance is proven: all four unmodified kit copies match their sources byte for byte.

## 4. What went wrong

- **A publish interrupted by a diverged deploy clone.** The deploy target held three commits that
  existed nowhere else, so the fast-forward refused. The operator directed deletion; the commits
  remain reachable through the deploy clone's reflog until gc. Finding F1.
- **A stale embedded spec copy survived the deploy step.** After the reset, the pull was a no-op, so
  the step's copy-repair branch never ran and `verify_deploy` failed on a stale untracked
  `holonovel/holonovel.md`. Repaired with `scripts/embed-spec.mjs`. Finding F2 names the predicate.
- **Revision 5 of the plan dropped three normative clauses** while adopting the draft by reference
  and claiming "no decision changed". The cold pass caught it; revision 6 restored the clauses and
  added a precedence rule.
- **build-review was loaded after execution began** rather than before the first edit, because the
  routing table has no marker for "execute an already-reviewed draft". SK-36.
- **The plan's own review artifacts were produced by dispatched review subagents, not by loading the
  `plan-review` skill**, so the invocation audit is a load-level miss with a protocol-level pass.
  SK-37.

## 5. Session performance

- **Outcome vs done bar.** Met, clause by clause: three top-level entries and six files; two
  withheld markers carrying `be5d55e7…`; 0 evidence markers in the copy; 199-line denylist, 0 hits;
  eleven records parse with `0 error(s)`; manifest complete; note token-free; `check:fast` 47/47;
  one commit; committed `DECISIONS.md` hashing to the commitment.
- **Scope adherence.** Tracked change is one file (`holonovel/DECISIONS.md`) plus the increment
  directory. No spec or server change. The three deviations — publish-first, the answer-key move, and
  reading §9 step 1 as a recorded deviation rather than a stop — are all recorded here because the
  stamped plan bytes cannot carry them (SK-32's class).
- **Verification quality.** The structural checks can fail: the marker arithmetic is an exact
  three-way count, the reconciliation is an exact line count, and V13 compares post-commit bytes.
  What they cannot prove is completeness of the *rest* of item (6) — a wrongly narrow range outside
  these two anchors would pass — and the report says so.
- **Rework.** Two plan revisions, one independent review, one deploy repair. No step was attempted
  three times; no file was edited more than twice.
- **Cost and effort.** Heaviest items: one full publication pipeline, `test:all` (181.6 s), the
  Pattern Buffer, three cold reviewer dispatches (24, ~10 and 26 reads), two gate runs.
- **User intervention.** Three decisions taken by the operator: publish-first alignment, deleting
  the divergent deploy commits, and the increment split (B now, C in a fresh session). No
  corrections.

## 6. Findings

**Project action items: zero.** Every finding has a terminal disposition; none is a project defect
this increment may repair.

| # | Finding | Disposition |
|---|---|---|
| F1 | The deploy clone held three commits (`624b7d3`, `6a2c8da`, `5e35c5e` — table-lookup return, `TTRPG_RULESET_CATALOG`, roadmap additions) that never landed in the repository | Closed — operator instruction 2026-11-25 to delete them; objects remain reachable via `git -C /home/fluke/Holonovel-deployed/holonovel show 5e35c5e` until gc. Re-implementing that work is a fresh request, not a carry-forward |
| F2 | The publish `deploy` step skips its embedded-spec repair when the pull is a no-op (`scripts/publish/steps.ts:682` gates the block on `previous !== current`), so a stale untracked `holonovel/holonovel.md` survives and `verify_deploy` fails | Record-and-close: recovered with `node scripts/embed-spec.mjs`; a one-line guard is a bounded later fix, deliberately not folded into this increment's blast radius |
| F3 | §9 step 1 ("confirm the handoff passed") is not satisfied: 7 recorded fails, 15 unevidenced | Recorded as D14 with the operator's decision and carried into the manifest; increment C reports it so the verdict cannot be read as a claim that §9 passed |
| F4 | Plan revision 5 deleted the branch done bar, P0's cleanup clause and P2's relative-listing guardrail | Fixed in revision 6; the diff re-review confirmed all three restored |
| F5 | The independent review's Major 2.1: the REQ-276 verdict is a self-certification that gates whether the (6) record is written | Closed by amendment: the manifest now states the basis (different developers, separate lineages, no shared weights) and cites REQ-276's own operator-assessor clause |
| F6 | Major 2.2: H14's "no other regular files" field is now builder-constructed, so the verifier's H14 cannot disagree with it | Record-and-close with a scope note for C: treat H14's listing field as a construction check, not a comparison |
| F7 | Major 2.3: no check bound the kit's copies to their sources | Closed: provenance table added; all four unmodified copies hash-match their sources |
| F8 | Major 3.1: no re-freeze loop if a post-freeze gate forces a record edit | Record-and-close: the rule is that any post-freeze edit re-runs T9 end to end; both gates ran after the freeze and passed, so no re-freeze was needed |
| F9 | Major 4.1: the answer key sat under `$HOME/.local/state/holonovel/`, one tree from the server's documented data root | Closed: moved to `$HOME/.verifier-evidence-2026-11-25/DECISIONS.unredacted.md` (0600), old directory removed, hash unchanged |
| F10 | Major 5.1: over-redaction is invisible to every check the plan has | Closed: reconciliation run and recorded (`3701 − 3454 = 247 = 104 + 145 − 2`) |
| F11 | Major 1.1: the plan carries no progress state, and its P0 preconditions read as unmet mid-execution | Record-and-close: this AAR is the progress record; the stamped plan bytes may not change (SK-32) |
| F12 | Nits 2.4, 2.5, 2.6, 3.5, 3.6, 4.4, 4.5, 5.2 and Stage 1's two nits (V2's wording, the report as the one permitted addition, the uncredited AAR step, the understated V6 scope, the short citation end line, the now-stale "clean at plan time", T13's vacuous cleanup, T11's title wording, the unexercised D12 red test, range B's unrechecked start) | Nine closed in fact: the note now names the report as the only permitted addition; V6 ran over `handoff/*` **and** the note (0 of 199 both); range B was re-derived at redaction, not reused. The remainder are plan-text nits on stamped bytes — record-and-closed with reason |

**Process failure: build-review loaded late.** The gate was not skipped and no change went
unverified, but the harness's sequencing contract (token before the first edit) was not met. The
routing-table gap that caused it is SK-36.

**Follow-through register.** No `SR-`/`PR-` IDs are open. Plan-review revision-5 Blockers and Majors
are all resolved and confirmed by the diff re-review. Increment C inherits F3 and F6.

**Skill findings: 2 SK records appended** (SK-36 `build-review`, SK-37 `plan-review`). Run
`skill-improvement-loop` to triage.

## 7. Invocation audit

| Expected | Loaded | Verdict |
|---|---|---|
| `programming-orchestrator` | yes | routed |
| `plan-review` | no (protocol executed by dispatched reviewers) | miss — SK-37 |
| `independent-review` | no (protocol executed by a dispatched reviewer) | miss — same class as SK-37 |
| `build-review` | yes, after P1/P2 | miss (timing) — SK-36 |
| `after-action-report` | yes | routed |
| `changelog-before-commit` | yes | routed — entry routed through the AAR block per the repo's `session:close` convention, which is the shape this project documents |

Invocation: 6 expected, 3 loaded, 3 misses (`SK-36`, `SK-37`).

## Changelog entry

**Title:** Verifier kit frozen and dispatched to a different model family

**Summary:** The §10 independent-verification kit is assembled, frozen against the published build, and dispatched. Eleven builder evidence records are refreshed at the freeze tree, both verification-evidence ranges are withheld behind the REQ-275 hash commitment, and the verifier — a different architecture family from the builder — receives the four handoff documents, the assembled specification, and the verbatim §10 prompt.

- `holonovel/DECISIONS.md`: ten records refreshed from this session's runs, H14 refreshed against the kit listing, all eleven parsing with `validate` 0 errors
- Kit at `$HOME/holonovel-verifier-kit-2026-11-25`: `handoff/`, `holonovel.md`, `VERIFIER_PROMPT.md`; both evidence ranges replaced by withheld markers carrying `be5d55e7…`
- Commitment verified against the unredacted copy and the tree file; 0 evidence markers, 2 withheld markers, 199-line denylist with 0 hits
- Provenance and over-redaction checks run: four copies identical to their sources; `3701 − 3454 = 247` lines removed as expected
- §9 step 1 recorded as unsatisfied (7 fails, 15 unevidenced) and dispatched past by explicit operator decision, carried into increment C
- REQ-276 recorded as compliant via the architecture-family branch; verifier identity in the manifest
- Plan reviewed twice (`plan-review FAILED.` → `passed.`), then `independent-review passed.` (5 stages); `check:fast` 47/47

dispatch: `opencode-go/glm-5.3`, dispatched 2026-11-25T21:06Z by the operator through this session
(verifier session `ses_deb7aed46ffef6ErM0xfpizqJl`); kit path
`$HOME/holonovel-verifier-kit-2026-11-25`; note dispatched verbatim from
`docs/plans/2026-11-25-verifier-kit/handover-note.md`; Phase 1 running in a fresh session.

LOOP PAUSED
