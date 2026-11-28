# Campaign-less audit record — a scoped carve-out (v7)

**Status:** plan, awaiting review
**Date:** 2026-11-28
**Card:** AIP task 32, "Campaign-less audit record (P1)"
**Roadmap:** retires the `## Campaign-less audit record (P1)` section
**Register:** resolves F-CTX-1 (`spec/audit/review-register.md`)
**Base:** `b5b0def8bcb53603d847bdef7096cc6beba4e7c5`
**Supersedes:** `docs/plans/2026-11-28-campaign-less-audit-record-v7/plan.md`
**Addresses:** plan-review VERDICT (comment 255) findings F1 and F2; v7 restates
two justification sentences that v6 left imprecise, with no change to the
normative sentence, the test, or the step order

## Context

`audit()` (`holonovel/src/index.ts:2963`) appends only through
`state.activeNovel`; with no active Novel it records no chained entry. But
`manage_character (action: create)` with no Novel calls `createRosterEntity`
(`holonovel/src/core/state.ts:3183`) and persists `roster.json`, and
`manage_npc (action: create)` with no Novel builds a Codex entry and calls
`putCodexEntry` (`holonovel/src/index.ts:14257`) and persists `codex.json`.
`manage_note (action: set_server)` has the same shape against
`server-notes.json`. The review register records this as F-CTX-1 and the
ROADMAP carries it as the P1 "Campaign-less audit record" item.

The behavior is already intentional in two places: `addToRoster` records
`created_at` and `created_by` from the creating badge
(`holonovel/src/core/state.ts:3157`), and `createRosterEntity` passes
`getBadge()` (which is `"none"` with no active Novel,
`holonovel/src/core/server.ts:18-20`). A campaign-less `manage_npc`
create stamps `imported_at` and `codex_modified_at` on the Codex entry
(`holonovel/src/index.ts:6965-6975`). What is missing is the normative statement:
REQ-040a says every **Novel-state** mutation is audited, but never says that a
campaign-less mutation of the roster or the Codex is outside `audit://novel`
and what provenance it must carry instead. That silence is the P1.

The card offers two closures: a bounded server-level audit ring persisted
beside the flat-map artifacts, or a REQ-040a carve-out naming the non-Novel
stores. This plan takes the carve-out because the existing design already
records creation provenance on the entry, and a second tamper-evident chain is
a larger contract than a P1 documentation gap justifies. The carve-out is
locked by a test, and the alternative is recorded as a standing non-goal in
`holonovel/DECISIONS.md`.

### What v5 got wrong

The v5 review rejected two premises, and this version changes both:

1. **F1 — the absolute sentence was false.** v5 proposed "A mutation of a
   non-Novel store (roster, codex, server notes) is not recorded in
   `audit://novel`." But `manage_character (action: roster_remove)` calls
   `audit("roster_remove", …)` at `holonovel/src/index.ts:5582`, and with an
   active Novel that entry *is* appended to `audit://novel`. Only the
   campaign-less path is a no-op. This plan scopes the sentence to "A roster or codex
   mutation with no active Novel"; the active-Novel roster path is expressly
   outside the carve-out and keeps auditing.
2. **F2 — the description replacement still overclaimed.** v5 proposed
   "mutations with an active Novel are audited." But `manage_codex (action:
   set)` (`holonovel/src/index.ts:14284-14311`) and `manage_codex (action:
   delete)` (`:14508-14515`) call no audit; only `import` does
   (`:14505`). This plan says "imports into an active Novel are audited", which is
   exactly what the code does.

This plan keeps the corrected step ordering: assemble first, then write the coverage
register, then validate; and it refreshes the three spec-derived generated
artifacts whose freshness gates the spec edit reddens. The pinned REQ-040a
addition parses to **792** characters under the validator's body parser (543
characters of existing text, a 227-character sentence, a 19-character trailer,
one leading newline and two trailing newlines), under the 800-character cap
with 8 characters of headroom. The `manage_codex` description grows from 971
to **986** bytes, under the 1,000-byte REQ-024c budget.

## What changes

- REQ-040a states, in one added sentence, that a roster or Codex mutation made
  **with no active Novel** is not recorded in `audit://novel`, and names the
  provenance the two stores carry: `created_at`/`created_by` on a roster entry
  created without a Novel, and `imported_at`/`codex_modified_at` on a Codex
  entry. It does not claim anything about an active-Novel roster mutation,
  which still audits.
- A new test row **T800** and a live case in
  `holonovel/scripts/test-context.ts` assert that a campaign-less character
  create and NPC create persist those fields, create no Novel file, and
  therefore leave `audit://novel` with no chain to return (the documented
  `[STATE_CONFLICT]` surface of REQ-168b).
- The `manage_codex` tool description stops claiming unqualified "mutations are
  audited"; it says "imports into an active Novel are audited", matching the
  only audited branch (`import`). The generated
  `tool-definitions.json` and the recorded surface budgets move with it.
- The ROADMAP item is retired, F-CTX-1 moves to the resolved section, the
  standing tradeoff is recorded in `holonovel/DECISIONS.md`, and the
  requirement index and coverage register are regenerated against the assembled
  spec.
- The three spec-derived generated artifacts are refreshed in the same
  increment (contract fingerprints, G7 attestation, starter Novel).

**No derived chain or validity window is added by this card**, so the
supersession red-test rule does not apply. T800 is a behavior lock: it must
pass **before** the spec edit is committed, because it is the evidence that the
carve-out sentence is true.

## Files expected

- `spec/02-requirements.md`
- `spec/appendices-reference.md`
- `spec/build-phase-map.md`
- `spec/audit/req-coverage.md`
- `spec/audit/review-register.md`
- `spec/audit/tool-surface-baseline.json`
- `spec/audit/tool-surface-replay.json` (only if `surface-replay` reports a changed expectation)
- `spec/audit/evidence-linkage-baseline.json` (only if `validate` reports an unbaselined row)
- `holonovel/scripts/test-context.ts`
- `holonovel/src/index.ts`
- `holonovel/src/generated/contract-fingerprints.ts`
- `holonovel/src/generated/g7-attestation.ts`
- `holonovel/content/torre-nosferatu.json`
- `holonovel/tool-definitions.json`
- `holonovel/DECISIONS.md`
- `ROADMAP.md`
- `CHANGELOG.md`
- `holonovel.md`
- `docs/plans/2026-11-28-campaign-less-audit-record-v7/plan.md`
- `docs/plans/2026-11-28-campaign-less-audit-record-v7/tasks.md`
- `docs/plans/2026-11-28-campaign-less-audit-record-v7/aar.md`

## Steps

**Step 0 — Baseline.** Run `npm run check:fast` un-piped. Expected: trailing
line `check:fast: PASS` (planner measured `49 passed, 0 failed` at base). If it
is FAIL, stop and report a red baseline; do not fold a baseline fix into this
increment.

**Step 1 — Lock the behavior in the harness (T800).** In
`holonovel/scripts/test-context.ts`, add `readdirSync` to the existing
`node:fs` import, then add an awaited case immediately after the
`T794/REQ-661: a Novel-only action refuses and an explicit novel context is
not redirected` case (the last live-proof case before `await client.close()`)
labelled `T800/REQ-040a: campaign-less stores carry provenance and no Novel
audit log`. The case must:
1. read `roster.json` from `dataDir`, find the `Nemes` entry, and assert
   `created_at` parses as a date and `created_by === "none"`;
2. read `codex.json` from `dataDir`, find `npc_the_caretaker`, and assert
   `imported_at` and `codex_modified_at` parse as dates;
3. assert `dataDir/novels` is absent or empty, so no Novel audit log exists.
Verification: `npm --prefix holonovel run test:context`. Expected:
`26 cases — 26 passed, 0 failed` (the tree has 25 cases today), including the
T800 label. If the provenance fields are absent or `created_by` is not
`"none"`, **stop** and report: the documented carve-out is not true of the
tree, and the card must switch to the server-level audit ring instead. Do not
weaken the assertion.

**Step 2 — Write the REQ-040a carve-out, the T800 row, and assemble.** In
`spec/02-requirements.md`, append to the end of the existing REQ-040a body line
(line 1494), before the blank line that precedes REQ-040b, exactly:

```
 A roster or codex mutation with no active Novel is not recorded in `audit://novel`; a roster entry created without a Novel carries `created_at` and `created_by`, and a Codex entry carries `imported_at` and `codex_modified_at`. _Check:_ T8, T800.
```

Leave a single blank line before `**REQ-040b`. The parsed body is 792
characters. In `spec/appendices-reference.md`, add the T800 row immediately
after the T799 row:

```
| T800 | Automated | Campaign-less provenance: with no active Novel, `manage_character (action: create)` persists `created_at` and `created_by` to the roster, `manage_npc (action: create)` persists `imported_at` and `codex_modified_at` to the Codex entry, and no Novel file is written, so no Novel audit chain exists. | REQ-040a |
```

Then run `npm run assemble` (required before any validator reads the change).
Verification: `npm run assemble`. Expected: exit 0, writes `holonovel.md`, and
reports the `spec/build-phase-map.md` content hash (`Updated …` on a first
run, `current` on a re-run).

**Step 3 — Regenerate the coverage register against the assembled spec.** Run
`npm run validate -- --write-register`. This must come before any plain
`validate` call: the freshness check at `scripts/validate.ts:2249-2255`
compares the committed register to a fresh render, so the Step 2 assembly makes the
committed register stale until this write. If the run reports an unbaselined
evidence-linkage row, regenerate that reviewed baseline with
`npm run validate -- --write-linkage-baseline`, assign the disposition, and
repeat the write. Verification: `npm run validate -- --write-register`.
Expected: `Register written: …/spec/audit/req-coverage.md` and `0 error(s)`
(warnings allowed), exit 0.

**Step 4 — Validate the assembled spec.** Run `npm run validate:sdd`. Expected:
0 errors; no `body exceeds 800-char limit` finding, and no missing `_Check:`
finding. REQ-040a's parsed body is 792 characters.

**Step 5 — Make the `manage_codex` description true.** In
`holonovel/src/index.ts`, in the `manage_codex` description, replace the exact
substring

```
survive restarts, and mutations are audited.
```

with

```
survive restarts; imports into an active Novel are audited.
```

The description grows from 971 to 986 bytes, under the 1,000-byte REQ-024c
budget. Regenerate the artifact with
`npx tsx holonovel/scripts/generate-tool-definitions.ts`. Verification:
`npm run check-tool-definitions-sync`. Expected: pass (no drift).

**Step 6 — Re-record the surface budgets.** Read the measured values from the
regenerated artifact with

```
node -e "const p=require('./holonovel/tool-definitions.json').surface_footprint.profiles; console.log(p.full.tokens, p.standard.tokens, p.small.tokens)"
```

Use those three integers, never the `budgets.*` ceilings, to update the
`**Recorded surface budgets:**` line in `holonovel/DECISIONS.md`. Then run
`npm run surface-budget -- --write` to refresh
`spec/audit/tool-surface-baseline.json`. Verification:
`npm run surface-budget`. Expected: `surface-budget: PASS`, with the DECISIONS
values equal to the measurements and `standard` at or under its recomputed
ceiling `ceil(full × 0.9)`.

**Step 7 — Replay the routing expectations.** Run `npm run surface-replay`. If
it passes, leave the replay artifact alone. If it reports a moved expectation
that stays above the precision floor and does not lower the recorded recall,
run `npm run surface-replay -- --write` and re-run. If recall falls below the
recorded baseline, do not write; report the regression and adjust the
description instead. Verification: `npm run surface-replay`. Expected: pass,
with no defect line.

**Step 8 — Retire the ROADMAP item and record the standing tradeoff.** Delete
the `## Campaign-less audit record (P1)` section from `ROADMAP.md` (lines 53–64
at base), including its `**Trigger:**` line. In `holonovel/DECISIONS.md`, add
one bullet to the `## Non-goals` list:

```
- **Non-Novel store audit chain.** A second tamper-evident audit chain for
  roster and Codex mutations is out of scope; a mutation made with no active
  Novel is not recorded in `audit://novel`, and the roster and Codex entry
  carry their own provenance instead (REQ-040a).
```

Verification: `npm run check-roadmap`. Expected: pass, with the `## Non-goals`
pointer resolved and every entry citing a REQ.

**Step 9 — Resolve F-CTX-1 in the review register.** Remove the
`### 2026-11-25 context resolver (A1 + A2) — campaign-less mutations write no
audit entry` heading and its F-CTX-1 bullet from the `## Scheduled-roadmap`
section of `spec/audit/review-register.md`. Append at the end of the register:

```
## Resolved — 2026-11-28 campaign-less store audit carve-out

- **F-CTX-1 — a roster-only or codex-only creation leaves no audit record. Resolved 2026-11-28.**
  REQ-040a now names the carve-out: a roster or codex mutation made with no active
  Novel is not recorded in `audit://novel`, and the entry carries its own provenance
  (`created_at`/`created_by` on the roster, `imported_at`/`codex_modified_at` on the
  codex). The sentence is scoped to the campaign-less path; `roster_remove` with an
  active Novel still audits (`holonovel/src/index.ts:5582`). Predicate: `audit()`
  appends only when `state.activeNovel` is set (`holonovel/src/index.ts:2963`), while
  `createRosterEntity` records the creating badge (`holonovel/src/core/state.ts:3205`).
  T800 exercises both campaign-less creates and asserts the persisted provenance and
  the absent Novel directory.
```

Verification: `npm run check-registers -- --strict`. Expected:
`PASS: review and proofread registers are structurally clean`.

**Step 10 — Regenerate the requirement index against the assembled spec.** Run
`npm run check-req-index -- --write` (REQ-040a's evidence cell becomes
`T8, T800`; T800 resolves through the Step 2 appendix row). Verification:
`npm run check-req-index`. Expected: rows current, exit 0.

**Step 11 — Refresh the G7 attestation.** Run
`npx tsx holonovel/scripts/generate-g7-attestation.ts`. It records `SPEC_HASH`
over the assembled spec, so any spec edit staleness-gates it. Verification:
`npm run check-g7-attestation`. Expected: pass, `attestation recorded`.

**Step 12 — Refresh the contract fingerprints.** Run

```
npx tsx -e "import { regenerateContractFingerprints } from './scripts/lib/contract-fingerprint.ts'; regenerateContractFingerprints()"
```

`DATA_FORMAT` hashes §5.6, the section containing REQ-040a, so the edit moves
the baked fingerprint. Verification: `npm run check-fingerprint-sync`.
Expected: `Fingerprints in sync.`

**Step 13 — Refresh the starter Novel artifact.** Run
`npm --prefix holonovel run build:starter-novel`. The artifact embeds the
assembled spec, so the edit staleness-gates it. Verification:
`npm run check-starter-freshness`. Expected: pass.

**Step 14 — Re-assemble as an idempotence guard.** Run `npm run assemble`.
Expected: exit 0; `holonovel.md` and the `build-phase-map.md` content hash are
already current (no spec source changed after Step 2), so the assembled tree,
the regenerated register, and the refreshed generated artifacts agree.

**Step 15 — Close.** Add the `## 2026-11-28 — Campaign-less store audit
carve-out` block to `CHANGELOG.md` and write
`docs/plans/2026-11-28-campaign-less-audit-record-v7/aar.md` ending
`LOOP PAUSED`, with the T800 result, the measured surface-budget values, and
the finding dispositions. Verification:
`npm run check-loop-artifacts -- --lenient`. Expected: 0 errors; the only
warnings are the superseded untracked plan directories, which carry no AAR and
are not part of this increment's commit.

**Step 16 — Full card gate.** Run `npm run check:fast` un-piped. Expected:
trailing line `check:fast: PASS`; no gate regressed from Step 0.

## Done-bar

This card is done when all of the following hold in the same increment:

1. `npm --prefix holonovel run test:context` reports 26 passed, 0 failed, with
   T800 exercising both campaign-less creates.
2. `npm run validate:sdd` reports 0 errors and no 800-character finding for
   REQ-040a (the pinned text parses to 792 characters).
3. `npm run check-tool-definitions-sync`, `npm run surface-budget`,
   `npm run check-tool-surface`, and `npm run surface-replay` pass; the
   DECISIONS surface-budget line equals the measured values.
4. `npm run check-roadmap`, `npm run check-registers -- --strict`,
   `npm run check-req-index`, and `npm run check-loop-artifacts -- --lenient`
   pass.
5. `spec/appendices-reference.md` carries T800; the coverage register's REQ-040
   row cites T800; `holonovel/DECISIONS.md` carries the non-goal and the
   updated requirement index; `spec/build-phase-map.md`'s content hash matches
   the edited spec sources.
6. `npm run check-g7-attestation`, `npm run check-fingerprint-sync`, and
   `npm run check-starter-freshness` pass; the three generated artifacts are
   refreshed in the same increment.
7. `npm run assemble && npm run check:fast` prints `check:fast: PASS`.
8. The AAR ends `LOOP PAUSED`; the CHANGELOG entry exists; the increment is one
   commit.

## Risks and case-against

- **The carve-out names the gap rather than closing it.** Case against: a Codex
  entry records no badge, only timestamps, so an operator cannot attribute a
  campaign-less Codex mutation to an actor; only the roster carries
  `created_by`, and server notes carry no provenance at all. The card explicitly
  permits this closure, and the alternative (the ring) is recorded as a standing
  non-goal. If the reviewer requires actor attribution for the Codex, reject
  this plan and ask for the ring instead.
- **The sentence is scoped to campaign-less stores, not all non-Novel stores.**
  This is deliberate: `roster_remove` with an active Novel audits
  (`holonovel/src/index.ts:5582`), and `manage_novel (action: create)` starts
  with no active Novel but creates and audits a Novel. The sentence names only
  roster and codex mutations with no active Novel, so neither path contradicts
  it. Server notes are left outside this increment: naming them would exhaust
  the remaining body headroom, and they carry no provenance field to name.
- **REQ body length is tight.** 792 of 800 characters, 8 of headroom. The exact
  sentence is pinned above; Step 4 verifies with `validate:sdd`. If a word
  changes, recompute the body length before committing.
- **The description fix has 14 bytes of headroom.** 986 of 1,000. The pinned
  replacement is the shortest truthful phrasing that names the audited branch;
  do not append "and captures" or similar.
- **Validators read the assembled spec, and the coverage register is
  freshness-gated.** Regenerating the index or register before `npm run
  assemble` leaves them stale after assembly; running a plain `validate` after
  assembly but before `--write-register` fails the freshness check. Mitigation:
  Step 2 assembles, Step 3 writes the register, Step 4 validates, Step 10 writes
  the index, and Step 14 re-assembles as a guard.
- **Three generated artifacts staleness-gate on the spec edit.** Contract
  fingerprints include §5.6, the G7 attestation records the whole-file spec
  hash, and the starter Novel embeds the assembled spec. Mitigation: Steps
  11–13 refresh each with its own emitter, and each has a `--check` gate.
- **The description fix cascades into surface budgets.** `tool-definitions.json`,
  the recorded baseline, the DECISIONS measurements, and the recomputed standard
  ceiling move together. Mitigation: Step 6 reads the measured values, updates
  DECISIONS, writes the baseline, and then gates; the plan pins no expected
  token totals, so the authoritative numbers are the command output.
- **The register move breaks the Scheduled-roadmap trace.** Mitigation:
  Step 9 removes the bullet and heading, moves the finding under a dated
  resolved section, and `check-registers --strict` is the gate.
- **Superseded plan directories stay untracked.** `docs/plans/
  2026-11-28-campaign-less-audit-record-v2/`, `-v3/`, `-v4/`, and `-v5/` have
  no `aar.md`, so the strict `check-loop-artifacts` (full gate and push
  pipeline) flags them; the card's `check:fast` is lenient and passes. The
  operator should remove the superseded directories before publication. They
  are not part of this increment's commit.
- **`holonovel.md` drifts from `spec/`.** Mitigation: Step 2 assembles before
  validation; Step 14 re-assembles before the final gate.
- **Rollback:** `git revert <commit>` restores the previous spec, test, tool
  description, fingerprints, attestation, starter artifact, and budgets. No
  data format changes, no migration, no persisted Novel or flat-store schema
  changes.

## Decisions

1. **Carve-out over the server-level audit ring.**
   Proposed answer: amend REQ-040a; do not add a second chain.
   Why: the roster already records the creator, the code no-ops by design, and
   a ring is a larger contract than a P1 gap warrants.
   Reversibility: high — the ring can be added later as a sibling requirement
   without migrating any existing record; only the sentence and T800 change.

2. **Amend REQ-040a in place rather than add a new part.**
   Proposed answer: one added sentence and one `_Check:` trailer on the
   existing part.
   Why: the card names REQ-040a and the carve-out belongs to the same contract;
   it avoids a new appendix row and section-map churn.
   Reversibility: high — split into a sibling REQ later if the body grows past
   the limit.

3. **Scope the sentence to "roster or codex mutation with no active Novel".**
   Proposed answer: name the two card stores, not every non-Novel store.
   Why: this is the narrowest claim the code proves; it excludes the audited
   active-Novel roster path and the Novel-creating `manage_novel` call. Server
   notes are left out because they carry no provenance field and naming them
   would exhaust the remaining 800-character body headroom.
   Reversibility: high — widen the sentence to server notes when they gain a
   provenance field.

4. **Extend `test:context` with T800 rather than add a harness.**
   Proposed answer: one case in the existing campaign-less live-proof block.
   Why: that block already performs both creates with no Novel and owns the
   restart proof; a new script would duplicate the boot.
   Reversibility: high — move the case to its own harness if it grows.

5. **Assert the absent Novel directory, not a resource read.**
   Proposed answer: no `novels/` directory means no chain exists; REQ-168b
   already specifies `[STATE_CONFLICT]` for `audit://novel` with no Novel.
   Why: `holonovel/scripts/lib/mcp-client.ts` exposes tools, resources list,
   and prompts but no `resources/read`, so a direct read would require a
   transport change outside this card.
   Reversibility: high — add the read when the client grows the method.

6. **Correct the `manage_codex` description to "imports into an active Novel
   are audited".**
   Proposed answer: name the only audited branch (`import` at
   `holonovel/src/index.ts:14505`), not set/delete.
   Why: the v5 wording "mutations with an active Novel" still overclaimed, and
   a shipped description that contradicts the code is a defect in its own right.
   Reversibility: high — revert the description and its generated artifacts
   independently.

7. **Retire the ROADMAP item and record the tradeoff in DECISIONS.md.**
   Proposed answer: yes, in the same increment.
   Why: the roadmap holds scheduled work only, and an accepted out-of-scope
   track belongs in the stable non-goals list.
   Reversibility: high — restore the ROADMAP section and drop the bullet.

8. **Assemble, then write the register, then validate.**
   Proposed answer: Step 2 assembles; Step 3 regenerates the coverage
   register; Step 4 validates; Step 10 writes the requirement index; Step 14
   re-assembles.
   Why: `validate.ts`, `check-req-index.ts`, and the coverage freshness check
   read `holonovel.md`, and `validate` errors when the committed register does
   not equal a fresh render. `assemble` also rewrites `build-phase-map.md`.
   Reversibility: high — the ordering only changes when generated files are
   written, not their content.

9. **Refresh the three generated artifacts with their emitters, not
   `npm run build-order`.**
   Proposed answer: run the G7 emitter, the exported
   `regenerateContractFingerprints`, and `build:starter-novel` directly.
   Why: `build-order` runs the full sequential gate, which is outside this
   card's `check:fast` gate and would also fail on the superseded untracked
   plan directories; the narrow emitters are the same functions `build-order`
   calls. The version bump and README marker refresh it also performs are
   publication concerns handled by the push pipeline.
   Reversibility: high — `npm run build-order` can replace the three commands
   once the superseded plan directories are removed.
