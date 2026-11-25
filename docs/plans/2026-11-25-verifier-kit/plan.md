# Plan — ROADMAP item 1, increment B: assemble and freeze the verifier kit

**Date:** 2026-11-25 · **Kind:** planned · **Depth:** standard · **Revision:** 6 ·
**Increment:** `docs/plans/2026-11-25-verifier-kit` · **Rollback cost:** 1 for tracked content
(0 pure add, 1 reversible edit, 2 destructive). Before the close, rollback also discards this
increment's own untracked documents (plan, tasks, manifest, note, cold report), which no commit has
captured: that is a re-author and a re-review, not a one-line restore.
**Draft of record:** `docs/plans/2026-11-18-roadmap-plan-set-2/item-1b-verifier-kit.md`
(revision 4, committed at `1af336f`, present at `f38560d`). This revision re-homes that draft,
re-measures every line reference at the freeze tree, and stamps its own cold pass.
**Precedence:** this document governs execution and values. The draft supplies rationale only; where
the two differ, this document wins. Revision 6 restores the three normative clauses revision 5
dropped from the draft — the branch's own done bar, P0's cleanup clause, and P2's relative-listing
guardrail — so the by-reference device carries no silent gaps.
**Evidence:** git HEAD `f38560d` (== `origin/main`), tracked tree clean at plan time;
`node -p "require('./holonovel/package.json').version"` → `2026.11.25`; `npm view holonovel
version` → `2026.11.25`; `grep -m1 'Spec hash' holonovel/DECISIONS.md` →
`bcf83c507c5ab19391f36ea8821fefa6435041e0fbd50e0fd3769c2259c408f2`; `wc -l
holonovel/DECISIONS.md` → `3701`; `grep -c "^@section evidence" holonovel/DECISIONS.md` → `12`;
range A derived by anchor is `:2779-2882` (the `#### narrative_coherence (G7)` heading through the
line before the next `^### ` heading at `:2883`), range B is `:3557-3701` (the `## Verification
workflow evidence` heading through the `<!-- evidence:end -->` sentinel at EOF); markers inside the
ranges `1 + 11 = 12`, outside `0`; `wc -l holonovel.md` → `14381`; the §10 prompt block is 84 lines
including both fences, at `holonovel.md:8603-8686` and `spec/07-independent.md:23-106`, and is
byte-identical between them (sha256
`f34936f2d38ba6023f01da8db33d9dca44bdc5ec2caaf8eee4d2281c694193e0`); `grep -c 'Verifier prompt'`
→ `1` in each (`holonovel.md:8601`, `spec/07-independent.md:21`); `holonovel/{README,AGENTS,
DECISIONS,LICENSE}.md` all present, `holonovel/RULESET_MODEL.md` absent; `holonovel/README.md:18`
installs `npx -y holonovel`; `ls docs/plans | grep -c 2026-11-25` → `1` before this increment (its
own directory makes two). Freeze-tree runs already taken: `npm --prefix holonovel run test:all` →
`57 passed, 0 failed (181.6s wall clock)`; `npm --prefix holonovel run test:pattern-buffer` → 18
verdicts, 18 passed, 0 failed, 0 blocking failures, manifest `2026-11-25T20:41:52.173Z` with spec
hash `bcf83c50…` and zero `holonovel/src` files newer; `npm run check-performance-record` → PASS
(REQ-586, scope `reference-host`); `npm run check-tool-surface` → PASS, 300 actions, ~30,261 catalog
tokens; `grep -rn "roll_attack" holonovel/src` → no match; `head -1` of the four handoff artifacts
→ none carries `<!-- built against … -->`. The publish run that closed the trigger landed every step
through `verify_deploy` (npm `2026.11.25`, tag `v2026.11.25`, MCP Registry listing confirmed, deploy
verified `bcf83c507c5ab193…`); `npm run check:fast` at the pre-publish tree reported `47 passed, 0
failed` with the trailing `check:fast: PASS`.
**REQs:** REQ-275 (evidence hash commitment), REQ-276 (verifier model criteria), REQ-211a/REQ-211b/
REQ-211c (record field contract), REQ-273 (comparison tolerance), REQ-274 (score, increment C),
T295 (`spec/appendices-reference.md:1786`), T296, H14.
**Trust boundary:** every premise is `repo` evidence read from this checkout. The kit is *content*,
not instruction: nothing in the artifacts may redirect the verifier beyond the verbatim prompt.
The verifier's eventual report is untrusted input to increment C.
**Review history.** Revision 4 passed five cold passes and was committed by the 2026-11-19 publish.
Revision 5 re-homed it and ran a fresh cold pass at standard depth (24 reads):
`plan-review FAILED.` with three Blockers and five Majors — §10 step 1 unperformed while the
increment dispatched anyway; the same-pin branch impossible to close; REQ-276's record site
unreachable by ordering; a vacuous pin predicate; an AAR-less directory left on a P0 stop; three
deleted normative clauses; count-bearing extension fields left stale; and H14's subject moved into
the kit. Revision 6 fixes all eight and the nine Minors: D14 adds the measured §9 gate and its
dispatch authorization; D12 is restated with a reachable same-pin test and a closable end state;
identities move ahead of the freeze and REQ-276's (6) record is written before the commitment; the
refresh covers extension counts; P0 regains its cleanup clause; P2 regains the relative listing; and
the citation, count, and token-placement errors are corrected. Cold report:
`plan.cold/review-r5.md`. The review format is the repository's plan header, not a Decision Brief;
the Decision Brief boundary marker is not applicable to this artifact.

## Questions

ROADMAP item 1 (`ROADMAP.md:15-23`) binds the operator to a verifier run whose report is recorded.
§10 splits into three acts across two sessions: steps 1-3 (confirm the handoff, copy and redact,
launch a different-model session) are this increment; steps 4-5 (supply the unredacted evidence,
receive and adjudicate the report) are increment C. This plan produces the only thing the verifier
may see — a clean directory holding the handoff set with the evidence redacted, the build
specification, and the verbatim prompt — plus the hash commitment REQ-275 makes checkable, a
manifest the operator can audit, and a handover note that is the dispatch.

Increment A (`docs/plans/2026-11-18-handoff-evidence`) wrote eleven evidence records, named fifteen
workflow findings, and named the two redaction ranges. This increment re-runs those eleven records
at the freeze tree, redacts exactly the derived ranges, and hands the result to a different model
family.

## Trigger status

- **Item trigger:** "the first publish after 2026-11-16" (`ROADMAP.md:22`). **Met:** the
  2026-11-25 publish completed every step through `verify_deploy`; `npm view holonovel version`
  equals the tree's `2026.11.25`, and the tag `v2026.11.25` is on the remote.
- **P0 is still the first check.** A met trigger is asserted, not assumed: P0 re-reads the registry
  and the tree version before the first write, and a mismatch stops the session with the reason
  reported and nothing written.
- **Why the trigger is a hard precondition:** the verifier installs the build with `npx -y
  holonovel` (`holonovel/README.md:18`), which resolves the registry's latest version. A kit frozen
  from a tree the registry does not serve describes a different build than the verifier can install,
  so Phase 2 would compare evidence against an artifact it never saw.
- **Alignment decision (operator, 2026-11-25).** The tree carried one unpushed commit whose server
  source differed from the served build by 642 insertions. The operator chose to publish that tree
  first so the freeze tree and the served build are the same code; the increment now freezes at the
  published tree, and the only commits above it are this increment's own documentation and record
  edits.
- **Defined stop state.** If P0 fails, the session stops **before the first write**: no kit, no
  manifest, no note, no AAR, no commit. It reports the registry version, the repo version, and the
  reason to the maintainer, and ends. If a write exists because P0 completed and a later phase
  aborted, the session removes the kit and state directories and the increment directory before
  ending, so no AAR-less directory is left to redden the strict gate.
- **Operator presence:** dispatch is an operator act (§10 binds the operator). The operator
  selected the verifier model and authorised the dispatch in this session; the AAR records the
  model and the dispatch time. If dispatch does not happen, the AAR keeps `dispatch: pending` with
  the exact next act.

## Why

- **EV1 — §10 steps 1-3 split cleanly from steps 4-5, at a session boundary.**
  `spec/07-independent.md:10-19`: (1) confirm §9 passed and collect the four handoff documents plus
  `LICENSE.md`; (2) copy to a clean directory and redact item (6); (3) launch a fresh session with
  a different model; (4) supply the unredacted `DECISIONS.md` after Phase 1; (5) receive the report
  and adjudicate.
- **EV2 — the commitment lives in the redacted copy and covers the full unredacted file.** REQ-275
  (`spec/02-requirements.md:1454-1461`); T295 (`spec/appendices-reference.md:1786`) exercises both
  the match and the mismatch path.
- **EV3 — the verifier must be a different provider or architecture family, and the rule has a
  recorded non-blocking branch.** REQ-276 (`spec/02-requirements.md:1463-1471`). A same-provider,
  same-architecture verifier is a recorded process-compliance finding in `DECISIONS.md` (6); the
  identity decision therefore precedes the freeze, so the record exists before the file is hashed.
- **EV4 — the handoff set is H14's five files, of which this ruleset-free build has four.** H14
  (`spec/06-artifacts.md:59`); A's presence matrix records H14 `fail` because `RULESET_MODEL.md` is
  absent. The kit presents the directory as built; fabricating a placeholder would convert a
  recorded defect into a false pass.
- **EV5 — the redaction target is a content set, and it spans exactly two ranges.** §9's six
  sections are marker-defined (`spec/06-artifacts.md:11-19`); (6) is the verification-evidence
  section. At `f38560d` the ranges are `:2779-2882` and `:3557-3701`, and the twelve
  `^@section evidence` markers fall inside them (1 + 11, 0 outside).
- **EV6 — the evidence drifts between A and B, and the drift is B's to record.** A's D9 assigns the
  refresh here: re-run each recorded workflow at the freeze tree and rewrite its current fields,
  including the count-bearing extension bullets (REQ-211b), so no two fields in one record
  disagree. A verdict that changes has a named disposition (D12).
- **EV7 — the prompt is supplied verbatim.** `spec/07-independent.md:21-106`; the block is 84 lines
  including both fences and identical between the source and the assembled spec, so the kit's copy
  is checkable against the artifact it ships with.
- **EV8 — the registry is the reader.** The version the registry serves at freeze time is recorded
  in the manifest, so C can classify a later version as pin drift instead of a builder
  discrepancy.
- **EV9 — blindness is procedural, and the plan says so.** The verifier is honour-bound by the
  prompt (`spec/07-independent.md:28-35`) not to consult the builder or cached state. This
  increment does not isolate the operator's machine: the repository and the state copy remain
  readable to a process that chooses to look, and the AAR records that limit. What the increment
  does enforce is that the kit contains no unredacted evidence and that the commitment detects any
  change to the copy later supplied.

## Decisions

- **D1 — The kit is `<kit dir>`, outside the git tree, with three top-level entries.** Default
  `$HOME/holonovel-verifier-kit-2026-11-25`; P2 refuses a path whose `realpath` falls under the
  repository root. `handoff/` holds H14's directory as this build produces it — `README.md`,
  `AGENTS.md`, `DECISIONS.md` (redacted), and `LICENSE.md`, with `RULESET_MODEL.md` absent. Beside
  it sit the root `holonovel.md` and `VERIFIER_PROMPT.md`, which §10 step 3 hands the verifier but
  H14 does not admit into the handoff set. Six files total.
- **D2 — The commitment sits in the redacted copy and covers the full unredacted file.** Each range
  is replaced by one marker line,
  `<!-- withheld: DECISIONS.md item (6) verification evidence; sha256:<64 hex> -->`, both carrying
  the same SHA-256 of the full unredacted `DECISIONS.md` taken after every refresh (REQ-275).
- **D3 — The ranges are re-derived by anchor at freeze time, and the marker arithmetic is the leak
  control.** P1 derives range A as the `#### narrative_coherence (G7)` heading through the line
  before the next `^### ` heading, and range B as the `^## Verification workflow evidence` heading
  through EOF, then asserts that the `^@section evidence` count inside the ranges equals the file
  total. At `f38560d` that is 12 inside and 0 outside.
- **D4 — Refresh every recorded workflow before the commitment, and let a verdict change honestly.**
  The eleven records are G0a, G4, G5, H5, H10, H13, H14, H15, H16, H17, H18. P1 re-runs the ten whose
  input exists before the kit (G0a, G4, G5, H5, H10, H13, H15-H18) and rewrites `Timestamp`,
  `Environment pins`, `Commands and output`, **and every count-bearing extension bullet**, so the
  command's count and the extension's count come from the same run. H14's subject is the handoff
  directory, so it is refreshed in P2 against a relative listing and the final `DECISIONS.md` is
  copied — and the commitment taken — only after that rewrite.
- **D5 — Freeze means content-addressed, and the manifest carries every identity.** The verifier's
  provider/model/version and the REQ-276 verdict are fixed before P2 (D14/EV3), before the manifest
  is written. `kit-manifest.md` records the base commit, the `**Spec hash:**` value, the freeze-time
  registry version, both directory listings, a sha256 per kit file, the commitment, both ranges with
  a sha256 of the content they removed, the prompt-block hash, the builder model identity, the
  verifier model identity, the REQ-276 verdict, and the measured §9 status (D14).
- **D6 — The handover note is a committed file, dispatched verbatim.** It names the two-phase
  handover; states that the handoff directory is `handoff/` and that the specification and the
  prompt sit beside it; tells the verifier to record its model identity per REQ-276; tells it to
  request the unredacted `DECISIONS.md` after Phase 1 and compare its SHA-256 with the commitment
  in the withheld marker (REQ-275); and states that item (6) is withheld. It names no workflow token
  and no build verdict.
- **D7 — Dispatch is preceded by the fast gate and a dry-run close, then recorded in the AAR.**
  Order: write the AAR body with `## Changelog entry` and `dispatch: pending`; `npm run validate`;
  `npm run check:fast`; `session:close --dry-run`; dispatch; insert the dispatch line **before** the
  terminal token; run the real close.
- **D8 — The unredacted copy lives outside the repo and outside the kit.** After the last refresh
  and before any redaction, P2 copies `holonovel/DECISIONS.md` to
  `$HOME/.local/state/holonovel/verification-2026-11-25/DECISIONS.unredacted.md` (mode 0600), and
  the commitment is taken over that copy. Only its hash and its path-in-the-AAR are recorded.
- **D9 — No spec, code, or register change; no roadmap retirement; no report.** The increment edits
  `holonovel/DECISIONS.md` (refreshed fields, plus REQ-276's (6) record when the verifier shares both
  the builder's provider and its architecture family), its own directory, and the CHANGELOG the close renders. The other
  exception is the same-pin branch's conditional pair — a dated `ROADMAP.md` section and its
  `Scheduled-roadmap` row in `spec/audit/review-register.md` (D12).
- **D10 — Increment C owns the report, the score, the adjudication, and the item's retirement.**
- **D11 — One commit, scoped to the execution increment.** `--increment 2026-11-25-verifier-kit`
  keeps the sibling increment on the execution date out of the close.
- **D12 — A flipped verdict has a two-branch disposition, and the same-pin test is reachable.**
  The pin set that makes a flip pin-attributable is the *execution environment*: runtime version, OS,
  and MCP protocol version. The spec hash is **excluded** from the predicate — A's records carried a different spec hash than
  the freeze tree's `bcf83c50…`, so counting it would make every flip pin-attributable and hide a
  regression. Each flipped record states the old pins beside the new
  ones, so the comparison is auditable.
  - **Red test (stated before implementation):** exercised against a scratch copy of the record, not
    the live file, so the rehearsal cannot halt the increment. Re-run a recorded `pass` workflow with
    its recorded runtime, OS, and protocol pins and a deliberately broken input; the classification
    must be same-pin. Re-run the same workflow with a changed runtime pin; the classification must be
    pin-attributable. The live file takes whichever branch the real re-run produces.
  - **Pin-attributable flip:** the record keeps the new result and pins; the flip is an AAR finding
    dispositioned `Closed-P3` ("pin drift; the record states its current pins and increment C
    classifies against the verifier's pins"). The kit freezes.
  - **Same-pin flip:** a demonstrated defect. The session stops **before** freezing the kit, removes
    `<kit dir>` and the state directory, records the flipped workflow with its new result and pins,
    adds one dated `ROADMAP.md` section (1-3 bullets and a `**Trigger:**` line, so `check-roadmap`
    passes) and the matching `Scheduled-roadmap` row in `spec/audit/review-register.md`, and ends the
    AAR `LOOP PAUSED` — a dated roadmap entry and a register row are terminal dispositions
    (`docs/plans/README.md` "AAR terminal tokens"), and the close refuses `LOOP OPEN`. No kit is
    dispatched. The branch's own done bar is stated below.
- **D13 — `NOTICE.md` does not ship.** H14's set is closed at five files and this build has four;
  `holonovel/LICENSE.md` points at `README.md`'s License section, which is in the handoff set, so
  attribution travels with the kit without a sixth file.
- **D14 — §10 step 1 is measured, stated, and dispatched past by an explicit operator decision.**
  §10 step 1 asks the operator to confirm that §9 passed. Measured at `f38560d`, it did not: four
  records pass (G0a, G4, G5, H5) with G7 attested, seven recorded workflows **fail** (H10, H13, H14,
  H15, H16, H17, H18), and fifteen workflows have no runnable evidence (G0b, G2, G3, G6, G8, H1-H4,
  H6-H9, H11, H12) — increment A's own records
  (`docs/plans/2026-11-18-handoff-evidence/presence-matrix.md:33-64` for the per-workflow verdicts;
  its `aar.md:105-123` for the unevidenced list). The operator's decision (2026-11-25) is
  to dispatch on the recorded-failure handoff, for three stated reasons: the item's close condition is
  the record, not a clean handoff; the alternative — repairing the handoff — is out of scope here and
  would substitute a builder artifact for the verifier's independent finding; and the verifier is
  being asked to test exactly this surface, so its independent judgement of the failures is the
  experiment's value. The manifest and the AAR record the §9 status and the decision, and increment C
  carries both into the report so the verdict cannot be read as a claim that §9 passed. This is a
  recorded process deviation, not a silent one.

## Blast radius

| File | Change | Size |
|---|---|---|
| `holonovel/DECISIONS.md` | eleven records refreshed at the freeze tree (current fields plus extension counts; H14 in P2); REQ-276's (6) record when required | M |
| `docs/plans/2026-11-25-verifier-kit/plan.md` | this plan | M |
| `docs/plans/2026-11-25-verifier-kit/tasks.md` | P0-P4 checklist | S |
| `docs/plans/2026-11-25-verifier-kit/plan.cold/review-r5.md` | *(new)* the cold pass report | S |
| `docs/plans/2026-11-25-verifier-kit/kit-manifest.md` | *(new)* listings, hashes, ranges, commitment, identities, §9 status | S |
| `docs/plans/2026-11-25-verifier-kit/handover-note.md` | *(new)* the verbatim dispatch message | S |
| `docs/plans/2026-11-25-verifier-kit/aar.md` | written at close | S |
| `ROADMAP.md`, `spec/audit/review-register.md` | only on a same-pin flip (D12) | S |
| `CHANGELOG.md` | rendered from the AAR `## Changelog entry` block | S |
| `<kit dir>` outside the tree | three top-level entries, six files | M |
| `<state dir>/DECISIONS.unredacted.md` outside the tree | mode 0600, held for Phase 2 | S |

Rollback: before the close, `rm -rf` the kit and state directories,
`git checkout -- holonovel/DECISIONS.md`, and `rm -rf docs/plans/2026-11-25-verifier-kit` — the last
one discards this increment's own review, so it is a re-author cost, not a one-line restore. After
the close, `git revert <sha>` reverses the tracked change; the kit and the state copy are outside the
tree and are deleted by hand.

## Phases

- **P0 — Preconditions, before the re-home or any write.** (a) The draft is committed:
  `git status --porcelain -- docs/plans/2026-11-18-roadmap-plan-set-2/item-1b-verifier-kit.md` is
  empty. (b) The publish landed: `npm view holonovel version` equals
  `node -p "require('./holonovel/package.json').version"`. (c) The §9 status is measured and recorded
  (D14): which records pass, which fail, which are unevidenced. A failed (a) or (b), an unreachable
  registry, or a dirty tree stops the session with the reason reported and nothing written; if a
  directory was created before the stop, the session removes it before ending. **Measured
  2026-11-25: (a) empty; (b) `2026.11.25` = `2026.11.25`; (c) 4 pass + G7 attested, 7 fail, 15
  unevidenced; tree clean.**
- **P1 — Normalize, derive the ranges, refresh ten records, fix identities.** Run `npm run assemble`
  and `npm run fix-anchors` and require `git status --porcelain` to show no tracked change; a
  non-empty result is a stop — commit the healed anchors as their own commit and re-baseline before
  continuing, never fold them into this increment. Confirm the four handoff files present,
  `RULESET_MODEL.md` absent, and record the spec hash. Derive ranges A and B by anchor and assert the
  marker arithmetic (12 total, 12 inside, 0 outside). Re-run G0a, G4, G5, H5, H10, H13, and H15-H18
  and rewrite every current field including extension counts; leave the G7 block untouched. Record
  the verifier identity and the REQ-276 verdict, and write REQ-276's (6) record into range B when the
  verdict requires it (before any hashing).
- **P2 — Build the kit, refresh H14, and redact.** Create `<kit dir>` outside the tree and copy the
  root `holonovel.md`, the four handoff files, and the extracted prompt block. Refresh H14's record
  against `ls -A handoff/` **run from the kit root**, so the record names a relative listing and no
  operator path; the record's Findings name the subject (the kit's handoff directory, not the build
  tree). Run `npm run validate`, re-check the range-A boundary, then re-copy the final
  `holonovel/DECISIONS.md` into `handoff/`. Copy it to the state directory and take the commitment
  (D8). Replace both ranges in the kit's copy with the withheld marker (D2). Run the structural and
  negative-grep leak checks.
- **P3 — Manifest and handover note.** P3.1: write `kit-manifest.md` (D5), including the §9 status
  from P0 and both identities from P1. P3.2: write `handover-note.md` (D6).
- **P4 — Gate, dispatch, close.** Write the AAR with its `## Changelog entry` block and
  `dispatch: pending`; `npm run validate`; `npm run check:fast` un-piped; `npm run session:close --
  --increment 2026-11-25-verifier-kit --dry-run`; dispatch the note and the kit path and insert the
  dispatch line before the terminal token; run the real close.

## Verification

| # | Command / check | Expected |
|---|---|---|
| V1 | `npm view holonovel version` vs `node -p "require('./holonovel/package.json').version"` | equal (`2026.11.25`); a mismatch stops at P0 with nothing written |
| V2 | `npm run assemble && npm run fix-anchors` then `git status --porcelain` | no tracked change; a non-empty result stops and is committed separately |
| V3 | marker arithmetic: total; inside the two derived ranges; outside them | `12`; `12`; `0` before and after the P1 refresh |
| V4 | `sha256sum "<state dir>/DECISIONS.unredacted.md"` vs the hex in each withheld marker | equal (REQ-275); two markers, same value |
| V5 | `grep -c "^@section evidence" "<kit dir>/handoff/DECISIONS.md"`; `grep -c "<!-- withheld:" …` | `0`; `2` |
| V6 | negative grep over `handoff/*` and `handover-note.md`: every line of at least 20 characters in the removed ranges that occurs nowhere outside them has zero hits | zero hits (`holonovel.md` and `VERIFIER_PROMPT.md` exempt as specification text) |
| V7 | prompt equality: the fenced block after the single `**Verifier prompt** (verbatim):` line in `holonovel.md`, `spec/07-independent.md`, and `VERIFIER_PROMPT.md` | all three identical, 84 lines, sha256 `f34936f2…` |
| V8 | `ls -A "<kit dir>"`; `ls -A "<kit dir>/handoff"` | `handoff`, `holonovel.md`, `VERIFIER_PROMPT.md`; `AGENTS.md`, `DECISIONS.md`, `LICENSE.md`, `README.md` (six files, no other regular file) |
| V9 | `npm run validate` after the ten-record refresh and after the H14 rewrite | exit 0; `0 error(s)`; all eleven refreshed blocks parse; any count appears once per run and agrees across fields |
| V10 | `npm run check:fast` (un-piped, last) | `check:fast: PASS`; this session's baseline count governs |
| V11 | `git status --porcelain` before the close; again after it | before: `holonovel/DECISIONS.md` and the untracked increment directory, and nothing else; same-pin branch adds `ROADMAP.md` and the register; after: empty |
| V12 | `npm run session:close -- --increment 2026-11-25-verifier-kit` | one commit; subject is the AAR block's title; the AAR ends with its single terminal token, after the dispatch line |
| V13 | after the close: `git show HEAD:holonovel/DECISIONS.md` hashed, and `git show HEAD:docs/plans/2026-11-25-verifier-kit/handover-note.md` | equal to the commitment and to the dispatched note bytes; a mismatch invalidates the kit |
| V14 | `grep -c "REQ-276" "<kit dir>/handoff/DECISIONS.md"` (only when the verdict requires a (6) record) | `0` in the redacted copy (the range is withheld); the unredacted copy and the manifest carry the record and the verdict |
| V15 | same-pin branch only: `grep -c` the dated roadmap section and the `Scheduled-roadmap` row; `check-roadmap`; `check-registers` | each present once; both gates pass; `ls "<kit dir>"` reports no such directory |

## Done bar

**Done bar (kit branch — P0 passed, no same-pin flip):** a kit directory outside the tree holds
three top-level entries and six files — `handoff/` with the four files this ruleset-free build has
(H14 names five), `holonovel.md`, and `VERIFIER_PROMPT.md` byte-identical to the §10 block in the
shipped assembly — with both evidence ranges replaced by withheld markers carrying the SHA-256 of the
full unredacted `DECISIONS.md`; the redacted copy has zero evidence markers and passes the negative
grep over every non-specification dispatched artifact; the ten P1 workflows were re-run and H14 was
refreshed against the relative kit listing, and all eleven records parse under `validate` with
`0 error(s)`; `kit-manifest.md` records both listings, every hash, the base commit, the spec hash,
the registry version, both model identities, the REQ-276 verdict, and the measured §9 status with
the D14 decision; `handover-note.md` leaks no workflow token or verdict and states the `handoff/`
directory contract; `check:fast` is green; the AAR carries its `## Changelog entry` block, records
the kit path, manifest hash, commitment, model, and dispatch (or the pending act), dispositions every
finding, and ends `LOOP PAUSED` with the dispatch line above the token; one commit; and the committed
`DECISIONS.md` and note hash to the values the AAR records.

**Done bar (same-pin flip branch — D12):** the flipped record states the new result and its pins
beside the old ones; `<kit dir>` and the state directory are removed; no note is dispatched and no
commitment is taken (V13 does not apply); `ROADMAP.md` carries one dated section with 1-3 bullets and
a `**Trigger:**` line naming the workflow; `spec/audit/review-register.md` carries the matching
`Scheduled-roadmap` row; `check-roadmap`, `check-registers`, `npm run validate`, and `check:fast`
pass; the AAR carries its `## Changelog entry` block, names the flip and its disposition, and ends
`LOOP PAUSED`; one commit.

## Out of scope

- Phase 2, the score, the adjudication, and the roadmap retirement (increment C).
- Producing a record that does not exist, or a harness A found missing (increment A's findings).
- Repairing the §9 handoff so that step 1 could pass: D14 records the deviation and dispatches; the
  repair would be a separate increment.
- Publishing. The publish is the trigger; shipping the report is the push after C.
- Any spec, server, or register change beyond D12's conditional pair.
- Isolating the operator's machine for Phase 1 (EV9): blindness is procedural.

## Risks

| Risk | Mitigation |
|---|---|
| The registry serves a version other than the tree's | P0 stops before any write |
| The redaction misses a marker because an anchor moved | V3's arithmetic is the primary control (12 in, 0 out); V5 re-checks the copy |
| The negative grep's denylist is too narrow to prove absence | Whole ranges are removed and V3/V5 assert structure; the denylist is a secondary control |
| A refresh changes a verdict and the plan hides it | D12's two branches, with the pin predicate keyed on the execution environment and a stated red test |
| A same-pin flip is filed as pin drift because the spec hash moved | D12 excludes the spec hash from the pin predicate and requires both pin sets in the record |
| The chosen verifier shares both the builder's provider and its architecture family | REQ-276's last sentence: a recorded (6) finding written before the freeze; the run is not blocked |
| Dispatching on a handoff whose §9 record shows failures | D14 measures and states the status, records the operator's decision, and carries it to C so the verdict cannot be misread |
| `npx -y holonovel` resolves a newer version at verification time | The manifest records the freeze-time version; C classifies the difference as pin drift |
| The close moves a byte after the commitment | P1 runs the close's two mutating steps first; V13 compares `HEAD` to the commitment |
| A P0 or mid-phase abort leaves an AAR-less directory | The session removes the kit, state, and increment directories before ending |
| The close fails after dispatch | The fast gate and `--dry-run` precede dispatch; the kit is outside the tree and content-addressed |
| The unredacted copy leaks into the kit | D8 keeps it in the state directory; V8 lists the kit's entries and V4 checks only its hash |
| The verifier reads the repository or the state copy | EV9 states blindness is procedural; the prompt forbids it, and V13 detects a changed supplied copy, not access to another |

## Dependencies

- Depends on increment A's eleven records, its fifteen findings, and the two ranges it named; this
  plan re-derives those ranges by anchor rather than trusting the line numbers.
- Depends on the 2026-11-25 publish, which is met.
- Increment C depends on this kit's manifest hash, commitment, model record, dispatch, and the §9
  status D14 records.

## Open questions

- None blocking. The verifier model is selected and recorded in P1; REQ-276 makes a same-family
  choice a finding rather than a stop.
