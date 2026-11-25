# Tasks — verifier kit (ROADMAP item 1, increment B)

Dependency order. Each task names its accept; a task is not done until its accept holds.

1. **T1 — Preconditions (P0).** [no dependencies] Read the registry version and the tree version;
   confirm the draft of record is committed, the tree is clean, and measure the §9 status (which
   records pass, which fail, which are unevidenced).
   **Accept:** `npm view holonovel version` equals
   `node -p "require('./holonovel/package.json').version"` (`2026.11.25`); `git status --porcelain
   -- docs/plans/2026-11-18-roadmap-plan-set-2/item-1b-verifier-kit.md` is empty; the §9 count is
   `4 pass + G7 attested / 7 fail / 15 unevidenced`. A failure stops before the first write; if a
   directory was created first, it is removed before the session ends.

2. **T2 — Re-home and stamp the plan (P0).** [T1] Write `plan.md` here as Revision 6 (revised from
   Revision 5 after its cold pass), re-measured at the freeze tree; the cold report is persisted at
   `plan.cold/review-r5.md`.
   **Accept:** the plan's evidence block cites values measured at `f38560d`; the cold report exists
   with a severity-ranked verdict; every Blocker and Major is fixed or dispositioned in the plan's
   review-history paragraph; `npm run check-loop-artifacts -- --lenient` accepts the directory (the
   strict form needs `aar.md`, which T11 writes).

3. **T3 — Normalize (P1).** [T2] Run `npm run assemble` and `npm run fix-anchors`.
   **Accept:** `git status --porcelain` shows no tracked change. A non-empty result stops the task:
   the healed anchors are committed as their own commit and the baseline is re-taken before T4.

4. **T4 — Derive the ranges (P1).** [T3] Derive range A (the `#### narrative_coherence (G7)`
   heading through the line before the next `^### ` heading) and range B (the
   `## Verification workflow evidence` heading through EOF); record both with a sha256 of the
   removed content; the range-B hash is re-taken at redaction in T9, after any (6) record T6
   inserts.
   **Accept:** the `^@section evidence` arithmetic is `12` total, `12` inside, `0` outside.

5. **T5 — Refresh ten records (P1).** [T4] Re-run G0a, G4, G5, H5, H10, H13, and H15-H18 at the
   freeze tree; rewrite each record's `Timestamp`, `Environment pins`, `Commands and output` **and
   every count-bearing extension bullet**, so the command's count and the extension's count come
   from the same run. Leave the G7 block untouched.
   **Accept:** `npm run validate` exits 0 with `0 error(s)`; every timestamp is the run's own;
   `git diff -U0 holonovel/DECISIONS.md` has no hunk before the range-B heading; no record states a
   count its own command did not produce; a changed verdict is dispositioned under D12.

6. **T6 — Identities and the REQ-276 record (P1).** [T5] Record the builder identity, the
   operator-selected verifier identity, and the REQ-276 verdict; when the verdict requires it, write
   the same-provider-same-architecture finding into `DECISIONS.md` (6) — that is, inside range B,
   before anything is hashed or redacted.
   **Accept:** the verdict states provider **and** architecture family, not a version increment; if
   the verdict is non-compliant, the (6) record exists in the unredacted file; `npm run validate`
   still exits 0.

7. **T7 — Build the kit (P2).** [T6] Create `<kit dir>` outside the tree; copy `holonovel.md`, the
   four handoff files, and the extracted prompt block.
   **Accept:** `realpath <kit dir>` is outside the repository; `ls -A` shows three top-level entries;
   the prompt copy is byte-identical to both extractions (84 lines, sha256 `f34936f2…`).

8. **T8 — Refresh H14 against the kit (P2).** [T7] Run `ls -A handoff/` **from the kit root** and
   rewrite H14's current fields from that relative listing; the Findings name the subject (the kit's
   handoff directory, not the build tree).
   **Accept:** the record names the four-file listing and its `fail`; no operator path appears in the
   record; `npm run validate` exits 0; the range-A boundary is unchanged.

9. **T9 — Commit the evidence and redact (P2).** [T8] Copy the final `holonovel/DECISIONS.md` into
   `handoff/` and to the state directory (mode 0600); take the commitment over the unredacted copy;
   replace both ranges in the kit copy with the withheld marker.
   **Accept:** V4 (commitment equals the unredacted file's sha256), V5 (zero evidence markers, two
   withheld markers), and V6 (negative grep zero hits) all pass.

10. **T10 — Manifest and handover note (P3).** [T9] Write `kit-manifest.md` (both listings, every
    hash, the base commit, the spec hash, the registry version, both identities, the REQ-276 verdict,
    and the measured §9 status with the D14 decision), then `handover-note.md` per D6.
    **Accept:** every D5 field present with a measured value; no workflow token (`G[0-9]`/`H[0-9]+`)
    and no verdict word in the note; the note states the `handoff/` directory contract and names
    only the two-phase protocol, the REQ-275 hash ask, and the REQ-276 identity ask; under a page.

11. **T11 — Gate and dispatch (P4).** [T10] Write the AAR with its `## Changelog entry` block and
    `dispatch: pending`; run `npm run validate`, `npm run check:fast` un-piped, and `session:close
    --dry-run`; dispatch the note and the kit path; insert the dispatch line **before** the terminal
    token.
    **Accept:** the dry-run prints one commit with the AAR title as its subject; the dispatch line
    names the model and the time and sits above the token; the AAR ends with exactly one terminal
    token.

12. **T12 — Close (P4).** [T11] Run `npm run session:close -- --increment 2026-11-25-verifier-kit`.
    **Accept:** one commit; V13 holds (`HEAD`'s `DECISIONS.md` hashes to the commitment and the
    committed note to the dispatched bytes); `git status --porcelain` is empty afterwards.

13. **T13 — Same-pin flip branch (D12), only if T5 flips a verdict under unchanged execution pins.**
    [T5] Stop before the kit is frozen; remove `<kit dir>` and the state directory; record the
    flipped workflow with its new result and the old pins beside the new ones; add one dated
    `ROADMAP.md` section (1-3 bullets and a `**Trigger:**` line) and the matching
    `Scheduled-roadmap` row in `spec/audit/review-register.md`.
    **Accept:** `check-roadmap` and `check-registers` pass; no kit directory exists; the AAR names
    the flip and ends `LOOP PAUSED`; one commit. T7-T12 do not run.
