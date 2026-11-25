# Independent review — revision 6

Plan sha256: 121754e303bbaf7e65d8eed3d16285edb80902ce233eefd39d7c2c2d37f147a8

Persisted by the parent session from the cold reviewer's return (the reviewer had no write tool and a
read-only shell allowlist).

**Reviewer:** read-only review subagent, cold dispatch (no authoring context)
**Plan sha256:** `121754e303bbaf7e65d8eed3d16285edb80902ce233eefd39d7c2c2d37f147a8`
**tasks.md sha256:** `8afe022b354aaaf2edf5aca4262167688bc26eda2085c8f6e1531c111aad606d`
**Tree:** HEAD `f38560d` == `origin/main`; `holonovel/DECISIONS.md` modified (32+/32−); `docs/plans/2026-11-25-verifier-kit/` untracked
**Reads used:** 26 / 40 (standard)

**Two constraints on this pass, stated up front.** (a) I have no write tool and my shell is a read-only allowlist, so I could not create `plan.cold/independent-r6.md`; the parent must persist this body. (b) Nested subagents are unavailable, so the five stages ran sequentially in one fresh context rather than five dispatches. Independence from the *authoring conversation* holds; independence *between stages* does not, and Stage 5 was derived from the artifact and the tree rather than from Stage 1's findings. The draft of record (`item-1b-verifier-kit.md:78-81`) records the same compromise for its own passes.

**Context I was not given but must disclose:** `review-r5.md` was handed to me as "supporting evidence". The skill forbids passing a prior review into a cold dispatch because it converts independence into confirmation. I used it only to check the revision-6 disposition table (all 19 findings are addressed) and did not adopt its reasoning. Root `AGENTS.md` and `holonovel/AGENTS.md` were auto-injected.

## Measured claims, re-derived against the tree

Every value the plan asserts that I could re-derive is **correct**, and the plan is measurably mid-execution: T1–T10 are complete.

| Plan claim | Result | Evidence |
|---|---|---|
| HEAD `f38560d` == `origin/main` | ✓ | `git rev-parse --short` both |
| version `2026.11.25` | ✓ | `holonovel/package.json:3` |
| spec hash `bcf83c50…` | ✓ | `holonovel/DECISIONS.md:3` |
| `wc -l` 3701 / `holonovel.md` 14381 | ✓ | both exact |
| markers 12 total, 1+11, 0 outside | ✓ | 2781; 3561,3573,3586,3599,3611,3625,3638,3651,3664,3677,3690 |
| range A `:2779-2882` | ✓ | `#### narrative_coherence (G7)` at 2779, `<!-- g7:end -->` 2881, next `###` 2883 |
| range B `:3557-3701` | ✓ | heading 3557, `<!-- evidence:end -->` at EOF |
| prompt 84 lines, `f34936f2…`, identical ×2 | ✓ | both 84-line extracts hash equal; anchors at `holonovel.md:8601`, `spec/07-independent.md:21` |
| T295 at `appendices-reference.md:1786` | ✓ | r5's off-by-one is fixed |
| REQ-275 `:1454`, REQ-276 `:1463` | ✓ | exact |
| H14 `spec/06-artifacts.md:59`; six sections `:11` | ✓ | bullet starts 11 |
| `ROADMAP.md:15-23`, trigger `:22` | ✓ | exact |
| §9: 4 pass + G7 / 7 fail / 15 unevidenced | ✓ | `presence-matrix.md:33-64`, `aar.md:105-123` (both citations exact) |
| draft committed `1af336f` | ✓ | `git log` |
| one `2026-11-25` sibling increment | ✓ | `2026-11-25-context-resolver` |
| **Kit already built (T7–T10)** | **3 entries, 4 handoff files, 2 markers, 0 evidence markers, commitment `be5d55e7…` == `sha256(unredacted)` == `sha256(tree DECISIONS.md)`, mode 0600, `VERIFIER_PROMPT.md` 84 lines `f34936f2…`, `holonovel.md` copy `bcf83c50…`** | all verified directly |
| one commit, both branches | ✓ | `commit-plan.ts:70-80` puts `holonovel/DECISIONS.md`, `CHANGELOG.md`, `ROADMAP.md`, `docs/` in one `docs` bucket; `:36-41` forces single mode once `spec/audit/review-register.md` joins (same-pin branch) |
| close subject = AAR block title | ✓ | `session-close.ts:277-288` — an existing same-date heading is "another session on the same day"; block wins. `docs/plans/README.md:76` reads otherwise; the code settles it |
| `LOOP OPEN` refused | ✓ | `session-close.ts:309`, `loop-artifacts.ts:86-93`, `docs/plans/README.md:91` |

## Stage 1 — Cold read

**Summary: the happy path is walkable; what a cold reader cannot do is tell what is already done.**

- **[Major][clarity] The document has no progress state, and its own preconditions are already consumed.** `plan.md:256` says P0 runs "before the re-home or any write", but `tasks.md:14` writes the re-home *after* P0, and the checkout shows P0's clean-tree condition false (`M holonovel/DECISIONS.md`) while T7–T10 are complete. A reader resuming here cannot distinguish "measured, satisfied" from "to run"; re-running P1 stops at line 266 on a diff it did not author. The plan needs either a status line per phase or an explicit "already executed through T10" note.
- **[Nit]** `plan.md:266`/V2 (`:294`) — `git status --porcelain` can never be empty here: the increment directory is untracked by construction. The qualifier "no *tracked* change" carries the intent; name the command (`git diff --quiet`) or scope the path.
- **[Nit]** `handover-note.md:10-11` tells the verifier to write `report.md` into the kit root, so the manifest's frozen listing (`kit-manifest.md:20-26`, "three entries") becomes four during the audit. Harmless, but the note should say the report is the directory's only permitted addition.
- **[Nit]** The plan never names `after-action-report` (`docs/plans/README.md:53`, step 7b), although D7 (`plan.md:284-287`) requires its output shape (`## Changelog entry`, dispositions, terminal token).

## Stage 2 — Consistency

**Summary: internally consistent and accurately measured; three design claims are under-evidenced.**

- **[Major][design] REQ-276's verdict is a self-certification that controls whether a normative record is written.** `kit-manifest.md:76-82` concludes "compliant via the architecture-family branch" because "GLM-5.3 is a distinct model family, not a version increment". REQ-276 (`spec/02-requirements.md:1464-1471`) requires "a different provider **or** a different architecture family"; the same-provider case is admitted, so the whole load rests on "architecture family", for which the record gives a *name*, not a basis. Because `plan.md:272-273` and T6 make the DECISIONS.md (6) record conditional on this verdict, an over-claim deletes REQ-276's only mandated record site — the exact hole revision 6 set out to close.
- **[Major][design] The H14 refresh makes one Phase 2 comparison field non-independent.** The record now reads `ls -A handoff/` from the kit root (the executed diff, H14 block) and the verifier's own H14 procedure inspects the same directory. The `RULESET_MODEL.md` absence is still a genuine build property, but "no other regular files" is now builder-constructed, so H14's comparison cannot disagree. `plan.md:274-281` states the subject change; it does not state that the field stops being a test.
- **[Major][design] No row binds the kit's copies to their sources.** `kit-manifest.md:42-49` records six hashes; V8 checks listings, V7 binds the prompt three ways, V4 and V13 bind `DECISIONS.md`. Nothing asserts `sha256(handoff/AGENTS.md) == sha256(holonovel/AGENTS.md)` (or README/LICENSE). A wrong copy is undetectable and the verifier audits the wrong artifact — cheap to close with one comparison per file.
- **[Nit]** `kit-manifest.md:102` records V6 as "0 hits across `handoff/*`"; `plan.md:298` requires `handoff/*` **and** `handover-note.md`. The executed check is narrower than the row. (I read the note: it carries no evidence content, so the result holds, but the record understates its own scope.)
- **[Nit]** `plan.md:121-122` cites `spec/06-artifacts.md:11-19` for the six-section contract; the bullet runs to `:30`. The start line resolves correctly; the end line is short.
- **[Nit]** `plan.md:15` "tracked tree clean at plan time" is false now. Not a defect — but every measured value had to be re-derived against the *modified* file, and all of them still hold because the refresh is line-neutral (32+/32−, 3701 → 3701).

## Stage 3 — Executability

**Summary: the gates behave as the plan says; the gap is what happens when a gate disagrees after the freeze.**

- **[Major][design] There is no re-freeze loop.** V9 runs before T9's copy (`plan.md:301`), but V10 (`check:fast`), V11 and the dry-run all run *after* the commitment is taken and the ranges redacted (`plan.md:284-287`). If any of them forces a record edit, the executor must redo T9 entirely — otherwise the committed `DECISIONS.md` diverges from the commitment and V13 fails *after* dispatch. The risk table covers "the close moves a byte" (`:356`), not "the gate run reveals a record that must change".
- **[verified]** One commit holds on both branches, by two different mechanisms (docs bucket; `spec/` forcing single mode). `--increment` is genuinely required, because a sibling increment shares 2026-11-25 (`session-close.ts:255` refuses otherwise).
- **[verified]** `fix-anchors` targets only `holosuite*.ts` (`refresh-predicates.ts:113-116`) and `assemble` writes `holonovel.md`/`spec/`; the close cannot move `holonovel/DECISIONS.md` after the commitment. V13 is a valid post-close check.
- **[verified]** T2's `--lenient` (`tasks.md:19`) is correct; the strict form requires `aar.md` (`loop-artifacts.ts:61-77`).
- **[Nit]** `tasks.md:85-91` — T13 depends on `[T5]`, before T7 creates the kit, so "remove `<kit dir>` and the state directory" and V15's `ls` test are vacuous by construction. Dead text in the branch where cleanup matters.
- **[Nit]** T11's accept (`tasks.md:77`) calls `**Title:**` "the AAR title"; the subject is `date — title` (`session-close.ts:336`).

## Stage 4 — Risk and safety

**Summary: no destructive or irreversible action against tracked content; the REQ-275 commitment is real; blindness is honestly stated but one path choice undercuts it.**

- **[Major][design] The answer key is placed one directory from the server's documented data root, under a conspicuous name.** D8 (`plan.md:181-184`) puts it at `$HOME/.local/state/holonovel/verification-2026-11-25/`. The server's data root is `$HOME/.local/share/holonovel` (`holonovel/src/core/data-dir.ts:79-80`; `holonovel/AGENTS.md` "State Model"), and the verifier is told to install and run the server. A verifier auditing state placement lists XDG roots and meets a directory literally named `holonovel/verification-…/DECISIONS.unredacted.md`. EV9 (`:134-139`) says blindness is procedural because the copy "remains readable"; that frames it as willing cheating, not as a discoverable path the verification itself walks. Move it out of any `holonovel`-named XDG tree.
- **[verified]** REQ-275 is satisfied in fact, not just in prose: both withheld markers carry `be5d55e7…`, equal to `sha256(DECISIONS.unredacted.md)` and to `sha256(holonovel/DECISIONS.md)`; the copy is `0600`; T295's mismatch path is exercisable. The commitment covers the file supplied in Phase 2.
- **[verified]** EV9 is honest: no machine isolation is claimed, and the limit is carried to the AAR.
- **[Nit]** `kit-manifest.md:11,56` record `$HOME/...` absolute paths in a *tracked* file — the same class of operator-path leakage M5 removed from the H14 record. Builder-side only, so no dispatch risk.
- **[Nit]** D12's red test (`plan.md:199-203`) is stated but never evidenced: T5's accept does not require its result to be recorded.

## Stage 5 — Adversarial

**Summary: the redaction proves absence and structure, never completeness; an over-redaction would pass every check the plan has.**

- **[Major][design] Over-redaction is invisible.** V3 shows the 12 markers fall inside; V5 shows 0 markers and 2 withheld lines in the copy; V6 shows removed lines do not reappear elsewhere. None of these detects a range whose *start* moved up — a wider range keeps 1 marker inside A, keeps the marker count at 12/12/0, and adds lines to the denylist that then trivially have zero hits. Over-removal silently deletes material the verifier is entitled to test, and the commitment cannot catch it (it covers the unredacted file, not the redaction's shape). The reconciling check is one line and is absent: `wc -l` unredacted − redacted must equal the lines the two ranges removed (3701 − 3454 = 247 = 103 + 144).
- **[Nit]** Range B's start is derived once at P1 and never re-checked at redaction; only range A is (`plan.md:278-281`). Benign today — the worst B start remains 3557 because every P1 edit lands *inside* B — but it is an unstated dependency.
- **[Negative result, positive for the plan]** I ran the leak test the plan cannot run at author time: `rg` over the redacted `handoff/DECISIONS.md` for `H1[0-8]`, `G0a`, `G4`, `G5`, `RULESET_MODEL`, `four-artifact`, `diet`. Hits at `:2050`, `:2666`, `:3348-3350`, `:3387` are all spec prose, test procedures, or the unavoidable ruleset-free statement — no builder verdict survives outside the ranges. The withheld boundary is clean: the range-A marker sits directly under the spec-update table and directly above `### Holonovel Spec Update — 2026-08-22`, with no dangling heading naming the removed block.

## Residuals

1. **Registry state unverified** (`npm view holonovel version` = `2026.11.25`, tag `v2026.11.25`). No network. P0's trigger is unproven from this checkout.
2. **No gate was executed.** `validate`, `check-loop-artifacts`, `check-roadmap`, `check-registers`, `check:fast` and `session:close` were judged from their entrypoint source only; `npm` is outside my shell allowlist. The manifest claims V9 = `0 error(s)`; I could not confirm it.
3. **Stage independence is single-context** (no nested subagents). Findings are not cross-contaminated by an authoring history, but Stage 5 saw Stage 1's work.
4. **`review-r5.md` was injected as evidence**, which the skill forbids; it weakens this pass's claim to independence even though I did not adopt its reasoning.
5. **Re-derivation used the working tree, not HEAD**, where they differ (`holonovel/DECISIONS.md`). Every line reference was re-checked against the modified file and still resolves.
6. **`sourcesEqual` gap (2.3) is inferred from the plan's verification table**, not from a missing implementation — the executor may have compared by hand without recording it.
7. The root `AGENTS.md` states the suite as both 57 (`:356`) and 56 (`:372`) commands. Not the plan's defect and not dispatch-visible (`holonovel/AGENTS.md` carries no count), but a Phase 2 comparison against repo prose would hit it.

## Assessment

Revision 6 does what it claims: every one of revision 5's eight Blockers-and-Majors is closed where the finding was, and nine of nine Minors plus both Nits are addressed. The mechanical half is not merely plausible — it is **already executed and verified**: the kit exists with three entries and four handoff files, both ranges are replaced by markers carrying the true full-file hash, the redacted copy has zero evidence markers, the prompt copy is byte-identical at `f34936f2…`, and the copy is `0600`. The references that revision 5 got wrong (T295's line, the draft's commit, the file count) are right, and the two citations I could test against A's artifacts land on the exact lines.

What remains is the class the author could not see because the author is also the builder: the checks prove *absence* and *structure* but never *completeness* (5.1) or *provenance* (2.3); one comparison field has been made self-confirming (2.2); and one normative record's existence is conditional on an unfalsifiable judgement (2.1). None of these stops the increment — the kit is frozen correctly and the remaining work is the AAR and the close — but each would let a wrong kit pass, and each is closable inside the plan's own text.

No Blocker. The document is executable as written, and its own execution demonstrates it.

```
independent-review passed. [plan.md] — 5 stages, 1 context (no nested subagents)

Cold pass: plan.cold/independent-r6.md (parent-written) · stages 5/5 · reads 26/40
Target: docs/plans/2026-11-25-verifier-kit/plan.md · sha256 121754e3… · independence fresh
Blockers: 0 · Majors: 7 · Nits: 10
Comprehension: faithful-with-gaps (no progress state; preconditions already consumed)
```

independent-review passed.
