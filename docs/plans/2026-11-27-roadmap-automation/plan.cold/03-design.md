# Stage 3 — Design critic

Reviewer: review (fresh context)
Plan sha256: 61852a2ae9b82f0cd7932e540aadfd961a2e8fd55e3ed4989b03709a8f584d59
Reads: 8 of 8

**Verdict:** the state machine is well-scoped, but the design as written cannot
pass its own declared-file and section checks, and its crash-recovery path
deadlocks. Four blockers. The core/fixture split is honest about what it does
not prove; the problem is that the fixture also cannot prove several things the
plan claims it tests.

## Findings

### 1. [Blocker][design] The declared-files contract is unsatisfiable on the happy path

`plan.md:240` shows the block as `create: [plan.md, tasks.md]`; `plan.md:582`
says `CHANGELOG.md` is "rendered by `session:close`"; `plan.md:399-401` requires
"all changed files are inside the declared set"; `plan.md:356-363` requires the
roadmap section to be gone, so `ROADMAP.md` is also changed;
`docs/plans/README.md:20` requires `aar.md`.

The closer writes `CHANGELOG.md`, the runner needs `ROADMAP.md` changed, and
`aar.md` is required but absent from the example block. Every real close
therefore violates its own assertion.

**Must change:** either name a fixed close-owned exemption list (`CHANGELOG.md`,
`aar.md`, `ROADMAP.md`) inside the block semantics, or require the planner to
declare all three explicitly. One or the other, tested.

### 2. [Blocker][design] The scope check cannot see new files, so it is a no-op for creates

`plan.md:243` — "checks `git diff --name-only` against it"; `plan.md:394-395`.
`git diff --name-only` without `HEAD` lists neither untracked files nor
staged-vs-index files. The very artifacts this design creates (`plan.md`,
`tasks.md`, `aar.md`) are untracked at verify time, and a stray new file from
the builder is invisible. The property "scope creep outside the plan"
(`plan.md:30`) is not enforced.

**Must change:** specify `git status --porcelain -uall` (or `git diff
--name-only HEAD` plus an untracked sweep) and add a test whose fixture creates
one out-of-scope file.

### 3. [Blocker][design] A crashed run leaves an active claim the documented recovery cannot clear

`plan.md:329` — stale claim detected by `pid`/`host`, "recovery is
`--clear-claim --reason`"; `plan.md:347` — "`--clear-claim` discards a
**parked** claim"; `plan.md:289-292` — only failed/approval paths write
`parked`; `plan.md:377-379, 406-408` — preflight refuses while an active claim
exists.

SIGKILL, reboot, or a hard timeout kill writes nothing, leaving `status:
"active"` with a dead pid. The flock already released on process death, so claim
and lock disagree, and the only clear command is scoped to `parked`. The listed
guard for "a failed run deadlocks the queue" (`plan.md:650`) is exactly what
this defeats. Separately, `pid`+`host` is a weak liveness test — pid reuse makes
a dead run look alive.

**Must change:** preflight must treat "active claim + dead pid on this host +
flock unheld" as stale and clear it (or lift `--clear-claim`'s scope to any
claim), with a test that simulates a dead pid.

### 4. [Blocker][design] The "deferred" section state is not representable under the repo's own roadmap gate, and stays a live candidate everywhere else

`plan.md:359-362` (deferred = dated `**Deferred:**` line + a `**Trigger:**`
whose text differs); `check-roadmap.ts:163-183` (every `## ` section needs 1–3
bullets and a `**Trigger:**`); `ROADMAP.md:3-7` ("remove a section when the work
ships"; standing facts belong in DECISIONS.md); `status.ts:85-91` counts every
`## ` heading except `Non-goals`; `plan.md:174` (`roadmap-next` prints
candidates, no exclusion).

Three consequences: (a) a section reduced to a Deferred line fails
`check-roadmap`, so verify's "gates pass" can never pass on the deferred branch
— the fixture's fake gate hides this; (b) a deferred item still counts as open
in `status` and is still promotable by `roadmap-next`, so the re-pick guard is
defeated by the very state meant to record deferral; (c) legitimate deferral
with an unchanged trigger is forbidden, forcing the worker to invent a different
trigger.

**Must change:** define a deferred grammar the gate understands (`check-roadmap`
exemption or move to DECISIONS.md), exclude deferred sections from
`roadmap-next` and the `status` count, and allow same-trigger deferral.

### 5. [Major][design] The generated plan directory contradicts the increment naming contract

`plan.md:233` "the same slug is used in … the plan directory"; `plan.md:240`
`docs/plans/<slug>/plan.md`; `docs/plans/README.md:99-100`
(`<YYYY-MM-DD>-<slug>`, and the date must equal the CHANGELOG and commit-subject
dates); `loop-artifacts.ts:108` enforces `^\d{4}-\d{2}-\d{2}-[a-z0-9-]+$`.

`golden-fixture-replay-b-n-x` has no date prefix. There is also no rule for a
run that resumes past midnight, which changes the session date relative to the
directory date. Note the trap: `check-loop-artifacts.ts:53-64` prints naming
problems as `ERROR` but exits on `errors.length` only — and skips naming
entirely in `--json` mode — so `check:fast` can report PASS while printing
ERROR. The plan's verification (`plan.md:592`) would read green.

**Must change:** directory = `<session-date>-<slug>` with the date fixed at
claim time and carried in the ledger; state whether the naming exit-code bug is
fixed here (the runner depends on this gate) or worked around.

### 6. [Major][design] Slug collides on exactly the fields that make the full heading unique

`plan.md:228-233` strips the date and `(P#)`; `plan.md:213-217` says the full
heading including date and priority *is* the key. Two items with the same short
title on different dates produce the same slug, hence the same plan directory
and the same `runId` suffix. The design's own identity rule exists because
short names repeat.

**Must change:** include the heading's date component where present, or a short
hash of the full heading, in the slug.

### 7. [Major][design] Claim is written before the lock is taken — lost-update race

`plan.md:382` "Write the active claim and take the lock"; `plan.md:377-379`
preflight's "lock is acquirable" is check-then-act; `plan.md:327-331` flock is
nonblocking and file existence is not a blocker.

Two concurrent invocations both pass preflight. If the claim is written first,
the loser overwrites the winner's claim, then loses the lock, and the winner
keeps running against a claim that now belongs to another invocation.

**Must change:** acquire the flock first, then write the claim, stated as an
invariant with a test; preflight's acquirability probe cannot substitute for it.

### 8. [Major][design] The fixture cannot exercise the preflight baseline or the `@{u}` assertion it claims to test

`plan.md:377-379` preflight requires `npm run check:fast` green on `main` with a
clean tree; `plan.md:394-396` verify asserts `@{u}` unchanged; `plan.md:536-541`
fixture is a temp git repo with a fake gate and fake close; `plan.md:622-624`
claims a red-baseline refusal test.

A temp repo has no `package.json` (no `check:fast`) and no upstream (no
`@{u}`). The named seams (`WorkerLauncher`, `GateRunner`, `Closer`,
`plan.md:176`) cover the plan gate, not the baseline gate or the git assertions.

**Must change:** name a probe seam for baseline execution and for the git
assertions, and say how the fixture simulates each preflight refusal (including
a red baseline) and the upstream-unchanged check.

### 9. [Major][design] Resume skips preflight and never re-validates the base commit

`plan.md:341-344` resume continues "from the phase recorded"; `plan.md:280`
records `headSha`; nothing compares it on resume; `plan.md:377-379` clean-tree
rule is phase 1 only.

After a failed build the tree is *dirty* — the normal resume condition — yet
preflight requires clean. If resume skips preflight entirely, a changed branch,
a new HEAD, or an operator commit made since the failure goes unchecked and
state is mixed across commits. If resume instead re-runs preflight, it can never
proceed.

**Must change:** specify a reduced resume preflight (branch, `HEAD` vs
`claim.headSha` or an explicit re-base record, no STOP, no second claim) and
state that clean-tree is relaxed for resume.

### 10. [Major][design] Self-certification is only half-closed: the worker removes its own queue entry, and the roadmap's closure condition is discarded

`plan.md:121-123` claims independent verification; `plan.md:356-363` post-build
predicate is "section absent"; `ROADMAP.md:24-25, 36-37` each `**Trigger:**`
names a closure condition ("closes when all three replay green"); `plan.md:275`
captures `itemTrigger` but uses it only for the "text differs" comparison.

Verify proves the heading is gone, not that the item was done. A worker that
deletes the section and writes a plausible `LOOP PAUSED` AAR with green gates
passes; the strongest available acceptance criterion (the trigger's closure
clause) is captured and then thrown away.

**Must change:** verify must compare the captured closure condition against
cited evidence, and the runner — not the builder — should remove the section
after the close.

### 11. [Major][design] For spec-touching items the declared-files set is unknowable at plan time

`plan.md:243-246` planner must produce the block; `plan.md:489` diff must stay
inside it; AGENTS.md "Before committing spec changes" (assemble, build-order,
fingerprints, README markers, coverage register, DECISIONS counts, version bump);
the practice item is a spec fixture change (`ROADMAP.md:27-37`).

A spec item legitimately produces `contract-fingerprints.ts`, README markers,
`spec/audit/req-coverage.md`, and version surfaces that no planner can enumerate
in advance. The scope check therefore fails legitimate work and pushes the
operator to over-declare, which defeats it.

**Must change:** classify items (spec-touching vs tooling) and, for
spec-touching, allow a declared artifact-pattern set with the regeneration
sequence as an explicit post-build step.

### 12. [Major][design] A mid-run `--replace` promotion is silently clobbered at record

`plan.md:264-266` a second promotion refuses unless `--replace` — with no claim
check; `plan.md:402-403` "Clear the claim and the **queue entry**",
unconditional.

A human replacing the queue while a run is active loses the new promotion when
that run records, and nothing records the drift.

**Must change:** record clears the queue only when
`queue.itemSha256 === claim.itemSha256`; otherwise park with the drift named.

### 13. [Major][design] The plan gate is an unpinned, out-of-repo dependency on a file expected to change

`plan.md:412-415` defaults `PLAN_GATE` to
`~/.config/opencode/skills/plan-review/scripts/plan-gate.mjs` and fails closed
only when *absent*; `plan.md:420-423` relies on
`stamp-plan`/`status`/`check --stage commit` flags; AGENTS.md routes harness
edits through `skill-improvement-loop` and versions them — i.e., the file is
designed to change under the runner.

No version or protocol check: a CLI or `status` semantics change silently
weakens "fresh stamp bound to the plan hash" or breaks the runner; a fresh
checkout or CI cannot run the live path at all.

**Must change:** pin a minimum harness version and validate it, and
independently assert that the stamp's `plan_sha256` equals the declared plan
file's hash rather than trusting `status` alone.

### 14. [Nit][design] `--max-tokens` cannot bind on the unit that overspends

`plan.md:477-479` checks between phases, but one phase *is* one `opencode run`;
a single phase can exceed any cap unboundedly. It is documented as off by
default, but the risk table (`plan.md:655`) lists it as the cost guard. Rename
to phase-boundary budget or pair it with the wall-clock timeout as the actual
guard.

### 15. [Nit][design] The no-flag default flips meaning between increments

`plan.md:206-208`: Increment 1 refuses; Increment 2 runs live. A unit or script
written against the safe default begins invoking models after the Increment 2
merge with no change at the call site. Prefer an explicit `--live`.

### 16. [Nit][design] Zero-filled fixture telemetry cannot distinguish "absent" from "zero"

`plan.md:466-475` records zeros in the core and reads usage from an HTTP context
endpoint whose availability is unstated; the stats test list includes "a
missing usage field" but the core's own data path never exercises a real
payload. Low risk, but the ledger schema's nullability should be declared.

### 17. [Nit][clarity] The brief's `Changes how the software behaves: no` is contestable

`plan.md:1` versus `plan.md:570` (`status.ts` adopts a new counting algorithm —
observable output changes on a roadmap containing a heading inside a comment or
fence) and a new gate row. Depth and Kind are already correct (`standard`,
`planned`), so this is a header accuracy issue, not a stamping one.

## Unknowns

- `.gitignore:7` and the `.holonovel-state/` exclusion — unverified.
- Whether `run-gates`/`gate-manifest.ts` actually pass `--lenient` to
  `check-loop-artifacts`; the plan accepts it from the source comment.
- Whether `plan-gate.mjs` exposes the flags as cited; outside the listed paths.
- Whether `session:close` enforces the increment-directory date against the
  CHANGELOG date; `loop-artifacts.ts` does not; `session-close.ts` not read.
- Whether `.opencode/agents/` is tracked or ignored (Increment 2).
- Whether the practice item's full declared-file set is enumerable.
- Whether a temp fixture repo can host `.holonovel-state` writes without
  resolving state paths back to the real repo root.
- The real shape of `--format json` and whether
  `GET /api/session/{id}/context` exists as described.

## Disposition

Four design Blockers and nine Majors. The core cannot pass until the
declared-files contract, untracked-file sweep, stale-claim recovery, deferred
section grammar, and session-date naming are redesigned.
