# Stage 3 — Structural critic

Reviewer: review (fresh context)
Plan sha256: 61852a2ae9b82f0cd7932e540aadfd961a2e8fd55e3ed4989b03709a8f584d59
Reads: 7 of 8

## Findings

### F1 [Blocker][design] Phase 1's stated verification cannot be produced without an unlisted interface change

Phase 1 says "`scripts/status.ts` adopts the shared parser so its open-item count matches the gate" (plan.md:521-522) and the Verification list demands "`scripts/status.ts` reports the same open-item count as `check-roadmap` on the fixture" (plan.md:620-621).

Three facts defeat that as written:

- `status.ts` computes the count inline inside `main()` behind `safe("roadmap", …)`, reading `join(ROOT, "ROADMAP.md")` where `ROOT` is derived from `import.meta.dirname` (status.ts:30, status.ts:85-91). There is no root parameter and no exported function to call against a fixture tree.
- `check-roadmap.ts` has the same hardcoded `ROOT` (check-roadmap.ts:20) and exposes **no open-item count at all** — its `--json` prints `sections: roadmap.length` (check-roadmap.ts:235-236), a *different quantity* that includes `## Non-goals`.
- So the two numbers do not merely diverge on comment/fence handling; they count different sets. `sections` includes Non-goals; `status.ts:90` filters it out. They differ by one whenever a Non-goals section exists.

The plan simultaneously declares the gate file "behavior unchanged" (plan.md:569) and Phase 1 "The gate keeps its behavior" (plan.md:519). To satisfy plan.md:620 the gate must start emitting an open-item count *and* both scripts must gain a root seam — two edits to files the Files table marks as pure import swaps (plan.md:569-570).

The cheap path here is also the dangerous one: a test that calls the shared parser directly will go green while never exercising `status.ts`, producing a false green on a done-bar item. That is exactly the "prior fixture increment just built" failure mode the plan criticizes elsewhere. Resolvable by a one-line scope amendment, but as written the done bar cannot be met and the likely implementation silently under-tests.

### F2 [Major][design] The `plan-files` block is a new plan contract with no owner, no gate, and a self-exemption

"The planner prompt requires the block" and "Every generated plan carries a fenced `plan-files` block" (plan.md:237-246) — but the declared plan contract does not know about it:

- `docs/plans/README.md` defines the required plan fields (plan filename, `**Done bar**`, dependency-ordered `tasks.md`, AAR tokens) and never mentions a declared-files block (README.md:13-27, 35-39, 59-79).
- `loop-artifacts.ts` validates only presence of plan/tasks/aar, the LOOP token, and a `**Done bar:**` line (loop-artifacts.ts:68-104). Nothing reads a fenced block. `check-loop-artifacts` is wired into the fast gate as `--lenient` and full as strict (gate-manifest.ts:324-329), so the block's absence is invisible to both.
- The plan exempts itself: "This increment's own files are listed in the table below" (plan.md:243-246), i.e. the authoring plan carries the table instead of the block (plan.md:564-584).
- `docs/plans/README.md` appears in no phase (plan.md:504-562) and not in Files expected (plan.md:564-584).

Net effect: the diff-scope guard the live path depends on ("The diff must stay inside the plan's declared files", plan.md:489) has enforcement only inside `roadmap-run`'s own parser, at a point where a model has already been spent. A plan authored outside the runner, or by the planner before the block convention is fully wired, fails with no gate-level signal. Missing step: record the block in the increment contract and read it in `loop-artifacts` (or state explicitly that it is runner-only and never a plan artifact rule).

### F3 [Major][design] No phase authors `tasks.md`; Phase 7 "ensure" reverses the contract's order

Phases 0–7 contain no task that creates `tasks.md`. Phase 7 says "Ensure `plan.md`, `tasks.md`, and `aar.md` exist" (plan.md:558) — a checklist, not an authoring step, and by then all six scripts are written. `docs/plans/README.md` defines `tasks.md` as the "dependency-ordered task breakdown" written at plan time, before execute (README.md:18, 35-39), and `loop-artifacts.ts:72-74` makes a missing `tasks.md` an error under strict. The done bar repeats the requirement (plan.md:634).

So the current sequence either fails `check-loop-artifacts` (strict, run by `session:close`) or produces a retrospective task list that cannot have driven the work. Missing step: author `tasks.md` in Phase 0/1 and make it the phase source; Phase 7 should verify, not create.

### F4 [Major][design] The post-build section check and `check-roadmap` are never composed — a passing deferred item can still redden the close

Post-build accepts "the section MUST be absent, or present with a dated `**Deferred:**` line and a `**Trigger:**` whose text differs" (plan.md:360-363). The existing admission gate requires every non-Non-goals section to carry **1–3 bullet lines and a `**Trigger:**` line** (check-roadmap.ts:163-183). A deferred leftover is still a section and is still subjected to that rule.

The plan never says the deferred form retains its bullets, and Flow step 7's verify list (plan.md:393-396) does not include `check-roadmap`. Result: the success arm of the "supersession red test" (plan.md:369-370) can produce a tree the runner accepts and the pre-close `check:fast` rejects — a late failure with the claim already parked and the build committed. Two named checks (plan.md:355-363) plus one unnamed third (`check-roadmap`) with no owner.

### F5 [Major][clarity] `roadmap-report.md` and `package.json` each have multiple claimed owners

Report writer, four places:

- Component table: `scripts/lib/roadmap-state.ts` owns "report" (plan.md:173)
- Phase 2: state adds "report" (plan.md:525)
- Phase 5: "Add `roadmap-stats`, the ledger aggregation, and the report writer" (plan.md:545)
- Flow step 9: the runner writes `.holonovel-state/roadmap-report.md` (plan.md:403)

`package.json` scripts are likewise split: Phase 3 "wire package scripts" (plan.md:529) and Phase 6 "add package scripts" (plan.md:552), with a single Files row listing all five (plan.md:578). Neither phase says which scripts it owns, so two implementers can write the same region.

The Components table is otherwise a clean single-owner map, which makes these two exceptions stand out as decomposition defects rather than rounding.

### F6 [Major][design] The section hash — the supersession guard — silently excludes content under any `###` subheading

"Section hash is computed over the heading line and the section body, so a date or priority edit changes the hash" (plan.md:221-222). The parser being extracted terminates the current section at any heading shallower than `##` — `if (/^#{1,3}\s+/.test(line)) { current = null }` (check-roadmap.ts:94-97) — a deliberate rule so `DECISIONS.md`'s dated `###` subheadings do not leak into `## Non-goals` (check-roadmap.ts:60-63).

Reused for hashing, that rule means a roadmap section that ever gains a `###` subheading (or whose body is followed by one before the next `##`) hashes only its pre-subheading text. An edit below the subheading leaves the hash unchanged, so the pre-build guard ("Absent or changed means the item was removed or edited after promotion", plan.md:357-359) passes on edited content — exactly the "wrong item is promoted / a shipped item is picked again" risk the plan lists twice (plan.md:28, 646).

Either the hash must be defined over the raw `##`→next-`##` span (not the parser's section body), or the parser must expose both a "candidate body" and a "hash body". The plan defines neither.

### F7 [Major][design] The context-bound fallback is not executable: it blocks the close that scheduling the remainder requires

"Phase 0–Phase 7 is one increment … If the context bound is reached, the increment is not done: the AAR records the remainder as a dated follow-up, and the close is blocked until that follow-up is scheduled" (plan.md:504-511).

Scheduling a dated follow-up is itself a `ROADMAP.md` edit committed by the close, and the AAR is itself a close artifact. There is no state in which the remainder is scheduled while the close is blocked: blocking the close prevents the schedule from landing, and an unclosed increment contradicts the one-increment-per-session rule the plan rests on (plan.md:15, 112-115). The result is a session ending with a red `check-loop-artifacts` warning on its own increment and no commit.

Missing step: define whether the fallback is "ship a narrower increment and close", "park the claim and leave the increment directory unclosed with an explicit marker", or "amend the plan's scope down to what fits and close that". As written the fallback and the done bar (plan.md:632-640) cannot both hold.

### F8 [Major][design] Increment 2 rewrites the file Increment 1 tested, with no obligation to keep the core's tests green

The core's proof is `test:roadmap` over `roadmap-run` with a fixture worker (plan.md:534-543). Increment 2 "replaces the fixture steps with the real planner, builder, gate, and close" (plan.md:374-375) and puts the real adapter "inside `roadmap-run`" (plan.md:181-183) — same file, edited to run a different path. Increment 2's done bar is "one supervised practice run end to end" (plan.md:674-677); it never says the Phase-4 refusal suite, the three section arms, or `test:roadmap` must stay green through the rewrite.

The core/live boundary is therefore clean at the *CLI* level (Increment 1 refuses a no-flag invocation, plan.md:206-208) but not at the *test* level: the state machine that ships live is not the state machine that was tested, and no later gate says so. Named owner for the regression suite after the rewrite: nobody.

### F9 [Nit][clarity] Flow step 7 is written as common but is fixture-bound, and its `@{u}` assertion has no upstream to read

Steps 4, 5, 6, 8 carry explicit Increment 1/2 markers (plan.md:383-401); step 7 does not, yet in Increment 1 the gates are fake and the AAR is fixture-generated. The step also asserts "`@{u}` is unchanged" (plan.md:396, 490-491) — a freshly seeded temporary git repository has no upstream, so `git rev-parse @{u}` fails. The plan does not say the assertion is conditional in fixture mode, which is the only mode Increment 1 ever runs.

### F10 [Nit][clarity] Registering `test:roadmap` in fast mode puts a git-committing fixture behind the runner's own preflight

Phase 6 adds `test:roadmap` to fast and full (plan.md:579), matching the manifest's shape for `test:loop-artifacts` (gate-manifest.ts:277-283). The fixture seeds a temp repo and runs a fake close that commits (plan.md:538-540). Preflight then requires `check:fast` green (plan.md:377-379), so every run — including every `--dry-run` — executes a test that creates and commits in a temp repo. The plan bounds the wall clock of a run (three-hour safety timeout, plan.md:481-482) but never bounds this gate's cost or notes the preflight→gate→fixture coupling.

### Assumption verdicts

- **"Phases execute in stated order in one session":** order holds for Phases 1→2→3→4→5→6 except the ownership overlaps in F5; one-session execution is contradicted by the plan's own fallback (F7) and by the 1,200–1,800-line estimate against a ~100k context bound (plan.md:507-511).
- **"Core/live boundary clean with a named owner per side":** clean at the CLI refusal boundary; not clean at the test/regression boundary (F8).
- **"Declared-files block and section checks fit the existing plan/close contract":** they do not. The block is outside `docs/plans/README.md` and outside `loop-artifacts` (F2); the section checks do not subsume `check-roadmap` (F4) and the hash is not the same thing as the parser's section body (F6).

Verified as correct: the `--lenient` claim matches gate-manifest.ts:325-329 exactly, and Phase 6 targets `scripts/lib/gate-manifest.ts` — the actual gate source — rather than the stale "manifest in run-gates.ts" phrasing in AGENTS.md (`run-gates.ts:44` imports `GATES` from the manifest).

## Unknowns

1. `.gitignore:7` — not read. The plan claims it already excludes `.holonovel-state/` (plan.md:60, 250-251). If line 7 is a file-pattern rather than a directory, the plan needs an `.gitignore` edit that is absent from Files expected.
2. `ROADMAP.md` — not read. Whether any existing section already contains `###` subheadings or indented content decides whether F6 is latent or already active; also the actual bullet shapes behind the deferred-arm argument in F4.
3. `scripts/check-loop-artifacts.ts` — not read. Whether it adds structural checks beyond `loop-artifacts.ts` (e.g. required plan sections) could add another place F2's block should be read, or could already reject the plan's own form.
4. `package.json` — not read, so I cannot confirm the `roadmap:*` script names are free and that `session:close` / `status` are the only callers the runner needs to mirror.
5. Gate retirement policy — whether the new `test:roadmap` gate should be `protected`/`coveredBy` (gate-manifest.ts:18-28). Not a structural defect, but its absence means the retirement policy may downgrade the core's only gate on a green streak.
6. Whether `session:close` accepts a plan whose `**Done bar:**` line exists but whose fixture-close assertions (plan.md:398-401) are unimplemented at the time of the first close — not settleable without reading `session-close.ts`, which is outside the read set.

## Disposition

Structural Blocker F1 and Majors F2–F8. Stage 5 cannot pass until the core
scope is simplified: drop the `status.ts` adoption, make the `plan-files` block
runner-only or extend the contract, author `tasks.md` in Phase 0, compose
`check-roadmap` into the post-build check, fix the hash span, replace the
context fallback, and bind Increment 2 to the core's test suite.
