# Stage 3 — Style critic

Reviewer: review (fresh context)
Plan sha256: 61852a2ae9b82f0cd7932e540aadfd961a2e8fd55e3ed4989b03709a8f584d59
Reads: 5 of 8

**Result: 0 Blockers · 8 Majors · 12 Nits · 9 lower-value Nits.**

## Majors

1. **[Major][clarity] `itemSha256` does not name what it holds.** `plan.md:221`
   defines the hash over the heading and section body; `plan.md:256-257` and
   `:273-274` name the field `itemSha256` beside `item` (the heading). A reader
   who hashes the heading satisfies the schema and breaks the section check.
   Rename to `sectionSha256` or define it at first use.
2. **[Major][design] The `(Increment 2)` marking rule is false in two unmarked
   sections.** `plan.md:187` says marked sections are not built here, but
   `:189-199` (Script roles) declares `roadmap-run` as `[build tool]` because it
   orchestrates a tracked commit that only happens in Increment 2, and
   `:443-453` (Autonomy) is unmarked yet says the table describes Increment 2's
   policy. Declare Increment 1's roles and mark the increment-2-only text.
3. **[Major][clarity] The plan directory name contradicts the increment
   contract.** `plan.md:233` says the slug is used in the plan directory; the
   slug algorithm strips the date; `docs/plans/README.md:97-100` requires
   `<YYYY-MM-DD>-<slug>`. A runner built from `:240` writes a directory
   `check-loop-artifacts` will not accept. State the date prefix and which date.
4. **[Major][clarity] Claim `phase` has two incompatible definitions.**
   `plan.md:277-278` writes `"phase": "plan"` before the plan exists;
   `:341-344` says resume continues from "the phase that failed"; `phase`
   therefore means next phase, current phase, and failed phase at once. The
   resume list also omits `preflight`, `select`, and `claim`. Define `phase` as
   "the next phase to execute" and say pre-claim failures never create a claim.
5. **[Major][clarity] `--clear-claim` is documented with a required `--reason`,
   but the flag surface omits it.** `plan.md:206` and `:536` list
   `--clear-claim` without `--reason`; the recovery command at `:330`, `:347`,
   and `:650` requires it. Add `--reason <text>` to both lists.
6. **[Major][clarity] The cold pass is both awaited and already concluded.**
   `plan.md:50` says "awaiting cold pass"; `:21` and `:681` say "the cold pass
   flags/already flagged it." Cite the prior pass or mark the sentence as a
   prediction.
7. **[Major][clarity] "Every phase, including failed phases" is impossible for
   the first phases.** `plan.md:460` promises the ledger records every phase,
   but preflight and select run before the claim exists and the ledger row
   requires `runId`, `item`, and `slug`. Say pre-claim failures go to
   stderr/report only, or mint the runId before preflight.
8. **[Major][clarity] The brief's live-path guard is stronger than the design.**
   `plan.md:27` promises "the plan gate and its independent review still run…
   only low-risk items auto-execute." The design stamps P2/P3 with
   `--independence self --depth light` (`:420`), auto-executes "P2/P3, low/medium
   blast" (`:447`), and calls the practice item "light review" (`:455`). Say
   "P2/P3 use self-independence at light depth; independent review is reserved
   for P1" and "low/medium blast."

## Nits

- "Gate" has four referents (runner phase, plan gate, repository gate suite,
  gate table); `GateRunner` is undefined. Qualify each use.
- One fixture concept has five labels: fixture-mode fake worker, fixture worker,
  fake worker, `--fake-worker`, ledger `"fixture-worker"`. Name the mode once.
- Review vocabulary collides: cold pass, cold review, independent review, and
  independent verification (the repo ritual). Use the plan gate's `self`/`fresh`
  axis and reserve "independent verification" for the ritual.
- Phase 2 requires a schema version that no schema example shows. Add it to each
  example or scope it to one file.
- The brief is standard depth but omits the six italic prompt lines from the
  template. Restore them or record the exemption.
- "The main-tree rule" is coined, not defined. Drop "rule" or define it in §3.
- The brief's deferred branch is weaker than the body's: "gone or explicitly
  deferred" vs "deferred with a new trigger."
- "Increment 2 — scheduled downstream" appears twice with different content.
  Merge them or give the second a distinct heading.
- The `--dry-run` acceptance omits the `record` step the machine has.
- The Autonomy table gives P0 a depth range (`standard/deep`) with no selection
  rule.
- "1–5 commits" has no stated mechanism; `session:close` is described as
  committing once. Name who drives the split.
- Preflight omits the parked-claim refusal from the Flow condition list.
- Four names for the live path: live model path, live path, live adapter, real
  adapter. State the containment.
- "The three-hour wall-clock safety timeout remains" asserts pre-existing
  behavior and never says whether `--timeout` bounds the run or each phase.
- "One active promotion" reuses the claim's `active` status; use "current
  promotion."
- "All operational state is under `.holonovel-state/`" conflicts with the
  fixture that "never touches the real tree"; say where fixture state lives.
- Cache-write tokens are recorded but the report/stats surface only cache reads.
- `package.json` is edited in Phase 3 and Phase 6 with no ownership split.
- All five brief risks carry "Likelihood: medium," erasing the ordering.
- The runbook promises "recover a failed run" but Phase 6's contents omit it.
- The first live practice run is scheduled twice: a dated follow-up and
  Increment 2's done bar.

## Assumption verdicts

- **Names consistent?** No. The concrete breaks are Majors 1–5 and Nits 9–11.
- **Brief §§1–3 free of identifiers/paths/commands?** Yes for R2. No for R3:
  "cold pass," "main-tree rule," "telemetry schema," and "state machine" are
  terms the user must already know.
- **Reader can tell core from Increment 2?** Mostly yes; the Scope split, marked
  headings, and per-step labels do the work. The exceptions are the unmarked
  Script-roles and Autonomy sections and the duplicated Increment 2 heading.

## Unknowns

1. Whether `session:close` can land 1–5 commits in one invocation.
2. Whether `check-loop-artifacts` accepts `--lenient` as stated.
3. Whether "new findings enter the schedule only at the weekly review" is a
   recorded standing ruling.
4. Whether `.holonovel-state/gate-timing.json` exists and how it relates to the
   declared `roadmap-*` state pattern.
5. Whether the five headings in the Trigger status table match `ROADMAP.md`
   verbatim.
6. Whether an earlier cold pass produced the "integration surface too large"
   finding; the artifact names no date, plan, or hash.
7. `reviewer-prompt.md` was outside the permitted paths; the dispatch contract
   and skill body were followed.

## Disposition

No Blockers. The Majors are naming and contract drift, not a reason to pass the
plan: the design and structural critics already found five Blockers. The style
findings reinforce the pivot recommendation — the custom runner accumulates
naming and contract surface that the AIP harness already owns.
