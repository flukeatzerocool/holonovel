Depth: standard · Changes how the software behaves: no · Read time: ~5 min

## 1. What you asked for
You want the roadmap to advance without typing "plan this" and "execute that" for every item, and you asked whether an editor plugin or the task board already on this machine is the right way to do it.

## 2. What changes for you
- This plan covers the runner in two increments: the core now, the live model path next.
- The core reads the roadmap, keeps one promoted item, and exercises the plan, gate, build, verify, and close state machine in a temporary fixture. It does not call a model or touch the real roadmap.
- The repository gains a small runner, a shared roadmap parser used by the existing roadmap check, four command-line helpers, a new test gate, and a regenerated gate table. The core runs only in the fixture; the main-tree rule applies to the live path.
- The core records the telemetry schema with fixture data. Once the live path is enabled, you read one morning report with real time and token data; you still approve risky items and every push.
- The live path adds the model workers, the supervised practice run, and the timer. It is scheduled at the close of this increment.
- If anything is red or ambiguous, the job stops and leaves the work in place.

## 3. Decisions I made for you
Standing rulings applied: one increment per session; a plan review before build; push on demand; one item at a time; new findings enter the schedule only at the weekly review, while a planned remainder is scheduled at the close.

1. **One item per run, not the whole roadmap.** *Rejected:* run until the roadmap is empty. Why: long unattended runs compound errors and the repo's own rules cap a session at one increment. **Recommend: one item per run.**
2. **You promote an item when its trigger fires.** *Rejected:* let the timer decide from priority alone. Why: most triggers are conditional, not date-driven. The low-risk replay of the three older transcripts has met its trigger; the protocol conformance follow-up's closing prerequisite is met, but its start wording is ambiguous, so you decide when to promote it. **Recommend: a one-line promotion naming the exact item; the runner does the rest.**
3. **The roadmap file stays the source of work.** *Rejected:* mirror it into the task board now. Why: two queues drift, and the board is not running. **Recommend: revisit the board only if the queue grows or you want parallel runs.**
4. **The runner uses the main tree, one run at a time.** *Rejected:* a worktree per run. Why: one increment at a time does not need the merge step; a worktree is a later option for parallel runs. **Recommend: main tree.**
5. **The core ships now; the live path ships next.** *Rejected:* build the whole runner in one session. Why: the integration surface is too large for one increment, and the cold pass flags it. **Recommend: core now, live path next.**
6. **The first live run is the low-risk replay of the three older transcripts; the protocol conformance follow-up comes second.** *Rejected:* start with the higher-priority conformance item. Why: the first practice run should exercise the whole loop on the least risky item, and the replay uses the check the prior fixture increment just built. **Recommend: replay first, conformance second.**
7. **No token cap yet; record time and tokens.** *Rejected:* set a cap before measuring. Why: you want data first. **Recommend: measure, report, and leave the cap switch ready.**
8. **Local commits only.** *Rejected:* auto-push. Why: the repo's cadence says push on demand. **Recommend: you push.**

## 4. What could go wrong
- **A weak plan is approved by the machine.** You would notice rework in the morning report. Guard: the plan gate and its independent review still run in the live path; this increment makes no model calls, and Increment 2 adds the fresh-stamp check; only low-risk items auto-execute. Likelihood: medium.
- **A shipped item is picked again** because its roadmap section was not removed. You would notice the same item twice. Guard: the pre-build check requires the section; the post-build check requires it gone or explicitly deferred. Likelihood: medium.
- **Runaway cost with no cap.** You would notice an unusually long run or a bill. Guard: one item, a generous wall-clock safety timeout, a stop file, no chaining, and the ledger records every phase. Likelihood: medium.
- **Scope creep outside the plan.** You would notice unrelated files in the commit. Guard: diff check against the plan's declared files; stop on mismatch. Likelihood: medium.
- **Case against doing this at all:** the manual prompts are cheap, and on hard items the judgment is the work; automation may produce more rework than it saves. You would notice a run whose plan needed rework. Guard: start with the low-risk practice item, keep the plan gate, and park P1 for approval. Likelihood: medium.

## 5. What it costs
- The core is about one long session; the live path is a second session — estimated.
- The core makes no model calls; the first two live runs are instrumented and uncapped — known.
- No new service, database, or credential — known.
- Your review time: one morning report per live run, about ten minutes — estimated.
- The task-board path adds one to two days plus service upkeep and a sync check — estimated.

## 6. What I need from you
- **Execution start.** Default: run the standard-depth cold pass, then execute the core phases, baseline through close, in this session.
- **Live path.** Default: schedule Increment 2 at the close, with the replay as the first supervised run.
- **Cap.** Ruled: no token cap now; measure the first two live runs and decide later.
- **Queue.** Ruled: replay first; promote the conformance item when you decide its trigger is met.

<!-- end decision brief -->

# Roadmap automation — one-increment runner (core)

**Status:** plan, awaiting cold pass
**Date:** 2026-11-27
**Kind:** planned · **Depth:** standard · **Change class:** repository tooling and gate wiring only; server behavior unchanged · **Rollback cost:** 2 (new files, no data migration; 0–3 scale)
**Increment:** `docs/plans/2026-11-27-roadmap-automation`
**Roadmap:** not a roadmap item; this is the machinery that drives the roadmap.
**Evidence:** git HEAD `2e8dc0d`, tree clean; `npm run status` reports 5 open
roadmap items, 7 unpushed commits, and the last pipeline stopped at
`verify_deploy`; `ROADMAP.md`; `docs/plans/README.md`;
`scripts/lib/loop-artifacts.ts`; `scripts/check-loop-artifacts.ts`;
`scripts/status.ts`; `scripts/lib/gate-manifest.ts`; `scripts/run-gates.ts`;
`package.json`; `AGENTS.md`; `.gitignore:7`; `opencode run --help`; the
OpenCode V2 plugin docs; the Vikunja Compose stack and AIP harness at
`/home/fluke/Vikunja`.

## Questions

1. How do we advance the roadmap without prompting plan and execute for every
   item, while preserving the plan gate, the AAR, the one-increment rule, and
   push-on-demand?
2. Which item comes first, and which one proves the machinery?
3. Do we need the task board or an editor plugin for the first version?
4. What is the smallest first increment that is testable without a model call?

## Answers

1. A one-increment runner consumes one promoted item and drives the existing
   gates. It does not bypass a gate; it drives the one that exists.
2. The Appendix B/N/X replay is the first live practice run (priority P2, light
   review). The conformance item follows when you decide its trigger is met
   (priority P1, standard review with a cold pass).
3. No. The roadmap file is the queue. The task board is a later option if the
   queue grows or runs become parallel. An editor plugin is not needed for the
   first version; the only plugin-shaped piece is a deferred guard that blocks
   push and commit in automated sessions.
4. The core: parser, state, queue, runner state machine, fixture mode,
   telemetry, tests, and gate wiring. It makes no model calls; the live adapter
   and the workers are Increment 2.

## Trigger status

| Item | Priority | Trigger | Status |
|---|---|---|---|
| MCP conformance follow-up (G0b) — 2026-11-25 (P1) | P1 | the next independent verification | **Prerequisite met; wording ambiguous** — the verification that named the item ran 2026-11-25/26, and G2 fixed the fixture 2026-11-27 (`2e8dc0d`). The close condition is the conformance run; the start wording is a user decision. |
| Golden fixture replay (B, N, X) (P2) | P2 | the next increment that touches a fixture or adds a replay harness | **Met** — G2 added the Appendix W harness on 2026-11-27. |
| Campaign-less audit record (P1) | P1 | the next roster or codex persistence change | Not met. |
| Deterministic lens breadth | P2 (default) | the next `computeLenses` change | Not met. |
| Split `index.ts` (P2) | P2 | more than 50 anchors moved, or 100 reads of one file in a week | Not met. |

The independent verification that named G0b is recorded in
`docs/plans/2026-11-26-independent-verification-h8-g6/aar.md`; the G2
increment landed the Appendix W fixture and harness. The G0b scope is already
named in `docs/plans/2026-11-26-g2-golden-replay/plan.md:564-577`: reset the
capability blocks after registration, hide `ui://` until negotiated, declare
media types and Markdown source headers across the resource surface, add the
required `intent` argument to `run_workflow`, and add the Appendix D
conformance harness.

## Why

- **The loop is already gated; the startup prompt is the missing piece.** A
  session already knows how to plan, review, execute, write an AAR, and close.
  The automation only has to start it with the right item and stop it at the
  right boundary.
- **One item per run matches the context budget.** The cadence says one
  increment per session and a restart near 100k tokens. A long-lived agent
  session would accumulate context and violate that bound.
- **A promoted queue preserves the trigger semantics.** All five triggers are
  conditional ("the next change to X"). One is met (the replay), one has an
  ambiguous start clause with its closing prerequisite met (the conformance
  item), and three are not met. A timer that picks by priority would start work
  whose trigger has not fired.
- **Independent verification prevents self-certification.** The runner checks
  the AAR, the gates, the diff scope, and the roadmap removal. It does not
  trust the worker's stdout.
- **Telemetry decides the cap.** You want time and token data before setting a
  budget. The ledger records it from the first live run, and `--max-tokens`
  stays available for later.
- **Core first.** The state machine, queue, and section checks can be tested
  without a model. The core proves the orchestration and the section/claim
  logic; the real gate and close are Increment 2 and are proven by the
  supervised practice run. The live adapter is the riskiest integration.

## Scope

**Increment 1 — in scope**

- A shared roadmap parser and item identity.
- A single-item promoted queue, an active/parked claim, an append-only ledger,
  a report, a lock, and a STOP file under `.holonovel-state/`.
- `roadmap-next`, `roadmap-promote`, `roadmap-run`, and `roadmap-stats`.
- A fixture-mode fake worker for tests that never invokes a model.
- Telemetry fields and a stats command.
- A runbook for the core, package scripts, and a `test:roadmap` gate row.
- Self-tests, `check:fast`, `typecheck`, and the AAR.

**Increment 1 — out of scope**

- The real `opencode run` adapter and any model call.
- The planner and builder agents.
- The plan-gate integration and the cold-pass path.
- The live practice run and the timer installation.
- Vikunja integration and the AIP dispatcher adaptation.
- A guard plugin. It is a deferred follow-up if a live run violates the
  no-push or no-commit rule.
- Worktree-per-run parallelism.
- Auto-promotion by trigger heuristics; the queue is promoted explicitly.
- Mid-phase token-cap enforcement. The flag is a phase-boundary check, off by
  default.

**Increment 2 — scheduled downstream**

- The real adapter, the prompt contract, the two agents, the plan-gate
  integration, the supervised B/N/X practice run, and the timer installation.
- Its own done bar and its own increment directory. This plan schedules it at
  the close.

## Design

### Components

| Component | Responsibility |
|---|---|
| `scripts/lib/roadmap.ts` | Parse `## <title>` sections, priority, bullets, trigger, full-heading identity, section hash; shared by the gate and the runner. |
| `scripts/lib/roadmap-state.ts` | Read and write the queue, claim, ledger, report, lock, and STOP file; pure functions plus a thin filesystem layer. |
| `scripts/roadmap-next.ts` | Informational CLI: print candidates, full title, priority, trigger, and queue state; `--json`. |
| `scripts/roadmap-promote.ts` | Entry point: validate the exact heading, compute its hash, write the single queue entry; `--dry-run`, `--replace`. |
| `scripts/roadmap-run.ts` | Orchestrator: preflight, select, claim, fixture-mode plan/gate/build/verify/close, ledger, report; `WorkerLauncher`, `GateRunner`, and `Closer` seams. |
| `scripts/roadmap-stats.ts` | Aggregate the ledger: median and p95 duration, tokens, cache reads, cost per item and phase. |
| `scripts/test-roadmap-run.ts` | Gate: parser, queue, claim states, state machine, section checks, preflight, telemetry, fixture worker. |
| `docs/roadmap-automation.md` | Runbook: promote, dry run, fixture run, stop, resume, clear a claim, read the stats, recover a failed run. |

Increment 2 adds `scripts/lib/roadmap-prompt.ts`,
`.opencode/agents/roadmap-planner.md`, `.opencode/agents/roadmap-builder.md`,
and the real adapter inside `roadmap-run`.

The design describes the full runner. Increment 1 implements the interfaces,
the fixture mode, and the section/claim logic; Increment 2 wires the live gate,
close, and workers. Sections marked (Increment 2) are not built here.

### Script roles

- `roadmap-next` — `[informational]`.
- `roadmap-promote` — `[informational; build tool]` (writes local run state).
- `roadmap-run` — `[build tool]` (orchestrates local run state and invokes
  `session:close`).
- `roadmap-stats` — `[informational]`.
- `test-roadmap-run` — `[gate]`.

`roadmap-run` is a build tool in the sense that it orchestrates a tracked
commit through `session:close`; the scripts themselves write only local state.

### CLI surface

- `roadmap-next`: `--json`, `--help`.
- `roadmap-promote`: `--dry-run`, `--replace`, `--yes`, `--help`.
- `roadmap-run`: `--dry-run`, `--fake-worker`, `--resume`, `--approved`,
  `--clear-claim`, `--timeout`, `--max-tokens`, `--help`. In Increment 1 a
  no-flag invocation refuses with a message naming the two test modes; in
  Increment 2 it runs the live adapter.
- `roadmap-stats`: `--json`, `--report`, `--help`.

### Item identity

The item key is the **full heading text**, including the date and priority
suffixes: for example
`MCP conformance follow-up (G0b) — 2026-11-25 (P1)` or
`Golden fixture replay (B, N, X) (P2)`. The short names in prose are
convenience labels, not keys.

`roadmap-promote` accepts the exact heading; a unique prefix is accepted only
with `--yes`, and the runner always stores the full heading. The section hash
is computed over the heading line and the section body, so a date or priority
edit changes the hash.

Priority is parsed from a trailing `(P0)`–`(P3)`. An item without a marker is
`P2` with `prioritySource: "default"`; `roadmap-next` prints
`P2 (default)` for it. The list sorts by priority, then by file order.

**Slug.** The slug is derived from the short title: strip the trailing date and
`(P#)`, strip backticks, lowercase, replace every run of non-alphanumeric
characters with `-`, and trim hyphens. `Golden fixture replay (B, N, X) (P2)`
becomes `golden-fixture-replay-b-n-x`; ``Split `index.ts` (P2)`` becomes
`split-index-ts`. `runId` is `<ISO timestamp>-<slug>`; the same slug is used in
the claim, the ledger, and the plan directory. There is exactly one algorithm.

### Declared files

Every generated plan carries a fenced `plan-files` block:

```json plan-files
{"create": ["docs/plans/<slug>/plan.md", "docs/plans/<slug>/tasks.md"], "edit": ["holonovel/src/index.ts"]}
```

The runner parses the union and checks `git diff --name-only` against it. The
planner prompt requires the block. This increment's own files are listed in the
table below; the fixture plan includes the block. A missing or malformed block
fails the plan gate.

### State

All operational state is under `.holonovel-state/`, which `.gitignore:7`
excludes; the ledger and report stay local.

**Queue** (`roadmap-queue.json`): one active promotion, not a list.

```json
{
  "item": "Golden fixture replay (B, N, X) (P2)",
  "itemSha256": "…",
  "promotedAt": "2026-11-27T06:00:00.000Z",
  "promotedBy": "user"
}
```

A second promotion refuses unless `--replace` is given. The two-item order in
the brief is a sequence of promotions over time, not an array. The roadmap may
hold more candidates; the queue holds one.

**Claim** (`roadmap-run.json`):

```json
{
  "runId": "2026-11-27T06:00:00.000Z-golden-fixture-replay-b-n-x",
  "item": "Golden fixture replay (B, N, X) (P2)",
  "itemSha256": "…",
  "itemTrigger": "the next increment that touches a fixture or adds a replay harness",
  "slug": "golden-fixture-replay-b-n-x",
  "status": "active",
  "phase": "plan",
  "startedAt": "2026-11-27T06:00:00.000Z",
  "headSha": "2e8dc0d…",
  "pid": 0,
  "host": "…",
  "attempt": 1,
  "approval": null,
  "note": null
}
```

`status` is `active` or `parked`. An `active` claim blocks a second run. A
`parked` claim blocks a new item until it is resumed or cleared; the error
names the parked item and the two recovery commands. A failed or
approval-parked run becomes `parked` with a `note` and releases the lock.

**Ledger** (`roadmap-runs.jsonl`): one object per phase, append-only.

```json
{
  "runId": "…",
  "item": "…",
  "slug": "…",
  "phase": "build",
  "startedAt": "…",
  "endedAt": "…",
  "durationMs": 0,
  "sessionId": "ses_…",
  "model": null,
  "agent": "fixture-worker",
  "tokens": { "input": 0, "output": 0, "cacheRead": 0, "cacheWrite": 0 },
  "cost": 0,
  "gates": { "check:fast": { "exit": 0, "durationMs": 0 } },
  "commit": null,
  "outcome": "success",
  "failureClass": null,
  "approval": null,
  "note": null
}
```

**Report** (`roadmap-report.md`): the human-readable morning report. Each run
appends a section with the item, outcome, a phase table (duration, tokens,
cache reads, cost), parked items, and the next candidate. `roadmap-stats
--report` regenerates it from the ledger.

**STOP** (`roadmap-stop`): an empty file. Every phase boundary checks it and
exits without reverting work already committed.

**Lock** (`roadmap-run.lock`): a nonblocking `flock` held for the duration of
an active run. The file persists; only a held flock blocks a second run. A
stale **claim** is detected by `pid` and `host` (a missing process on this
host), and recovery is `--clear-claim --reason <text>`. There is no
`--clear-lock`; the lock file's existence is not itself a blocker.

### Claim lifecycle

1. **Active.** The claim exists, the lock is held, and preflight refuses a
   second run.
2. **Parked.** A failed run, a STOP, or an approval-parked run writes
   `status: "parked"`, a `note`, and releases the lock. A parked claim blocks a
   new item until it is resumed or cleared; it does not block `--resume` or
   `--clear-claim`.
3. **Resume.** `roadmap-run --resume` reads the parked claim and continues from
   the phase recorded in the claim. The resume point is the phase that failed:
   `plan` reruns the plan, `gate` reruns the gate, `build` reruns the build,
   `verify` reruns verify, `close` reruns close, `record` reruns record.
   `--approved` writes `claim.approval = {approvedBy, approvedAt, note}` and a
   ledger row with the same object.
4. **Clear.** `roadmap-run --clear-claim --reason <text>` discards a parked
   claim after the operator confirms the tree is clean. The reason is recorded.

A clean tree alone never clears a claim. STOP sets the parked state with
`note: "stopped at <phase>"`; it never reverts a committed change.

### Section identity checks

The section has two different checks, at two different times:

- **Pre-build (select):** the section MUST exist and its hash MUST match the
  promoted hash. Absent or changed means the item was removed or edited after
  promotion; the run refuses and asks for re-promotion.
- **Post-build (verify):** the section MUST be absent, or present with a dated
  `**Deferred:**` line and a `**Trigger:**` whose text differs from the
  promoted `itemTrigger`. A same-trigger section or a plain leftover section
  fails the run.

The supersession red test has three arms:

- edit or remove the section before the run → pre-build refusal;
- use a fixture worker that leaves the section in place → post-build failure;
- use a fixture worker that writes a dated `**Deferred:**` line and a new
  trigger → post-build success.

### Flow

Increment 1 implements the state machine with a fixture worker; Increment 2
replaces the fixture steps with the real planner, builder, gate, and close.

1. **Preflight.** On `main`, clean tree, no active claim, no STOP, the lock is
   acquirable, `npm run check:fast` green. Warn on unpushed commits and a
   failed publish run; do not block.
2. **Select.** Read the queue, read the full section, verify the section hash
   and existence. A changed or absent section refuses.
3. **Claim.** Write the active claim and take the lock before any worker call.
4. **Plan.** Increment 2: `opencode run --agent roadmap-planner --auto
   --format json "<planner prompt>"`. Increment 1: the fixture worker writes a
   plan in the temporary fixture.
5. **Stamp and gate.** Increment 2: the runner stamps at the policy depth and
   requires a fresh stamp bound to the plan hash (`plan-gate status`) plus the
   commit-stage check (`plan-gate check --stage commit`). Increment 1: a fake
   gate in the fixture.
6. **Build.** Increment 2: `opencode run --agent roadmap-builder --auto
   --format json "<builder prompt>"`. Increment 1: the fixture worker edits the
   fixture. The builder never commits or pushes; the runner owns the close.
7. **Verify.** The runner checks the AAR ends `LOOP PAUSED`, the AAR carries
   either a `## Changelog entry` block or a dated `CHANGELOG.md` heading, the
   gates pass, the diff stays within the declared files, the section check
   passes, and `@{u}` is unchanged.
8. **Close.** Increment 2: only after verification, the runner runs
   `npm run session:close`. Increment 1: the fixture close commits in the
   temporary fixture. The runner checks that 1–5 commits landed, all changed
   files are inside the declared set, the top `CHANGELOG.md` heading matches the
   AAR title, and the working tree is clean.
9. **Record.** Clear the claim and the queue entry, append the final ledger
   rows, write `.holonovel-state/roadmap-report.md`, exit 0.

On failure: stop, write `status: "parked"` with the reason, release the lock,
write the report with the recovery step, exit 1. The next run refuses while an
active claim exists, and a parked claim blocks a new item until it is resumed
or cleared explicitly.

### Plan-gate interface (Increment 2)

The harness-level plan gate is at
`~/.config/opencode/skills/plan-review/scripts/plan-gate.mjs`. The runner reads
`PLAN_GATE` from the environment and defaults to that path. If it is absent,
the runner fails closed with a message; it never builds an unstamped plan.

Increment 1 uses a fake gate in the fixture. Increment 2 wires the real
commands:

- `stamp-plan --project <dir> --plan <file> --kind planned --independence self
  --depth light` for a P2/P3 plan;
- `status --project <dir>` to require a fresh stamp bound to the plan hash;
- `check --project <dir> --stage commit` before the build and the close.

A P1 plan parks for approval: the runner writes the plan, leaves the claim
parked, and the operator runs the cold pass and then
`roadmap-run --resume --approved`. Increment 1 does not auto-execute any plan.

### Prompt contract (Increment 2)

Increment 2 adds `scripts/lib/roadmap-prompt.ts` with two templates. The
planner message contains the full heading, the section body, `docs/plans/README.md`,
the artifact paths, the one-increment contract, and the stop conditions. The
builder message contains the stamped plan path, the done bar, the declared
files, the AAR `## Changelog entry` requirement, the no-commit and no-push
rules, and the hand-back instruction.

The command passes the message as the final argument:
`opencode run --agent roadmap-planner --auto --format json "<message>"`.
Increment 1's fixture worker receives the same structured input, so the state
machine is tested before the real prompt is wired.

### Autonomy

| Priority | Plan depth | Auto-execute | Human gate |
|---|---|---|---|
| P2/P3, low/medium blast | light | yes, in Increment 2 | morning report |
| P1, standard | standard + cold review | no; parks for approval | plan approval and final acceptance |
| P0 or high blast | standard/deep | no | plan approval and final acceptance |
| Any red gate | — | no | fix first |

Increment 1 executes nothing. The table describes Increment 2's policy; the
core only exercises it with the fixture worker.

The practice item is priority P2 and uses light review. The G0b item is P1 and
parks for approval.

### Telemetry

The runner records time and usage for every phase, including failed phases:

- wall time from a monotonic clock;
- gate durations from the gate output and `.holonovel-state/gate-timing.json`;
- session id, model, and agent;
- input, output, cache-read, and cache-write tokens plus cost from
  `GET /api/session/{sessionID}/context` (the `--format json` stream is the
  fallback);
- commit, outcome, failure class, attempt count, approval, and note.

The phase enum is `preflight`, `select`, `claim`, `plan`, `gate`, `build`,
`verify`, `close`, `record`; the claim and ledger use those names.

Increment 1 records fixture usage (zeros) and the full schema, so the live
adapter only fills the fields. `roadmap-stats` aggregates median and p95
duration, tokens, cache reads, and cost per item and per phase.

`--max-tokens` is parsed and checked **between phases** when greater than 0;
0 is off and is the default. It is not a mid-phase kill. Mid-phase enforcement
is out of scope.

A three-hour wall-clock safety timeout remains so a hung process cannot run
forever; it is configurable and is not a budget.

### Safety

- The runner never pushes.
- The builder never commits; the runner owns `session:close`.
- The planner cannot edit outside `docs/plans/`.
- The diff must stay inside the plan's declared files.
- The close lands 1–5 commits, all inside the declared files; `@{u}` is
  unchanged.
- The AAR ends `LOOP PAUSED` and carries a Changelog block or a dated
  `CHANGELOG.md` heading.
- The pre-build section check requires the section; the post-build check
  requires it gone or explicitly deferred with a new trigger.
- The tree must be clean at preflight; a failed run writes a parked claim and
  a report.
- No chaining: one item per invocation, even if the roadmap has more
  candidates.
- No timer is installed by this increment; the first live run is supervised.

## Phases

**Session budget.** Phase 0–Phase 7 is one increment. Phase 0 is the baseline;
Phases 1–6 are the core; Phase 7 is verification and close. The largest phases
are Phase 2 (state) and Phase 4 (the runner and its refusals). The core is six
scripts plus one test, estimated 1,200–1,800 lines; that is comparable to the
index-split stage 3 (a 980-line move) and larger than the G2 harness (~350
lines). If the context bound is reached, the increment is not done: the AAR
records the remainder as a dated follow-up, and the close is blocked until that
follow-up is scheduled.

**Phase 0 — Baseline.** Confirm `npm run check:fast` is green and the tree is
clean. A red baseline is fixed first as its own commit, never folded in.

**Phase 1 — Parser and item identity.** Extract the section parser from
`scripts/check-roadmap.ts` into `scripts/lib/roadmap.ts`; add priority, bullet,
trigger, full-heading identity, default priority, and SHA-256 helpers. The gate
keeps its behavior. Tests cover the existing roadmap, HTML comments, fences,
`## Non-goals`, an unmarked priority, an edited date, and a changed hash.
`scripts/status.ts` adopts the shared parser so its open-item count matches the
gate; a fixture test covers a commented section and a fence.

**Phase 2 — State.** Add `scripts/lib/roadmap-state.ts`: single-item queue,
active/parked claim, ledger with `note`, report, lock, STOP, atomic writes, and
a schema version. Tests cover read/write, a parked claim, a stale active claim,
an invalid JSON file, a lock conflict, and a STOP check.

**Phase 3 — Queue CLIs.** Add `roadmap-next` and `roadmap-promote`; wire package
scripts. Tests cover the five full headings, an unknown title, a duplicate
promotion with and without `--replace`, an unmarked default priority, and
`--dry-run`.

**Phase 4 — Runner core and fixture mode.** Add the `roadmap-run` state machine
with `WorkerLauncher`, `GateRunner`, and `Closer` interfaces; `--dry-run`,
`--fake-worker`, `--resume`, `--approved`, `--clear-claim`, `--timeout`, and
`--max-tokens`. In Increment 1 a no-flag invocation refuses with a message
naming `--dry-run` and `--fake-worker`. The fixture mode runs in a temporary git
repository seeded with a minimal roadmap, a plan directory containing
`plan.md`, `tasks.md`, and a `plan-files` block, a fake gate, and a fake close;
it never touches the real tree. Tests cover every preflight refusal, the happy
fixture path, a gate failure, a missing AAR or Changelog block, a missing
`tasks.md`, the three section arms, a parked claim, and the no-flag refusal.

**Phase 5 — Telemetry, stats, report.** Add `roadmap-stats`, the ledger
aggregation, and the report writer. Tests cover empty and partial ledgers, a
missing usage field, and a report containing the phase table.

**Phase 6 — Tests, gate wiring, runbook.** Add `test:roadmap` to
`scripts/lib/gate-manifest.ts`, regenerate the AGENTS gate table with
`npm run gates -- --list --format=md`, add the runbook to the AGENTS layer map,
add package scripts, and write the minimal `docs/roadmap-automation.md` for
promote, dry run, fixture run, stop, resume, clear, and stats.

**Phase 7 — Verification and close.** Run the full self-test set,
`check:fast`, `typecheck`, `check-script-discipline`, `check-script-quality`,
and `check-gate-table`; if the gate reports version or fingerprint drift, run
`npm run build-order` before the close. Ensure `plan.md`, `tasks.md`, and
`aar.md` exist; write the AAR with the Changelog block; schedule Increment 2 on
`ROADMAP.md` with 1–3 bullets and a `**Trigger:**`; run `check-roadmap`; close.
The schedule is the sanctioned planned-remainder exception, not a new finding.
The AAR records the first live practice run as a dated follow-up.

## Files expected

| File | Change |
|---|---|
| `scripts/lib/roadmap.ts` | new — shared parser and item identity |
| `scripts/check-roadmap.ts` | edit — import the shared parser; behavior unchanged |
| `scripts/status.ts` | edit — use the shared parser for the open-item count |
| `scripts/lib/roadmap-state.ts` | new — queue, claim, ledger, report, lock, STOP |
| `scripts/roadmap-next.ts` | new — candidate report |
| `scripts/roadmap-promote.ts` | new — queue promotion |
| `scripts/roadmap-run.ts` | new — core orchestrator and fixture mode |
| `scripts/roadmap-stats.ts` | new — ledger aggregation |
| `scripts/test-roadmap-run.ts` | new — self-tests |
| `docs/roadmap-automation.md` | new — core runbook |
| `package.json` | edit — `roadmap:next`, `roadmap:promote`, `roadmap:run`, `roadmap:stats`, `test:roadmap` |
| `scripts/lib/gate-manifest.ts` | edit — `test:roadmap` fast and full |
| `AGENTS.md` | edit — regenerated gate table row and docs layer map |
| `ROADMAP.md` | edit — schedule Increment 2 with 1–3 bullets and a **Trigger:** |
| `CHANGELOG.md` | edit — rendered by `session:close`, not the builder |
| `docs/plans/2026-11-27-roadmap-automation/` | new — this plan, tasks, AAR |
| `.holonovel-state/roadmap-*` | runtime only, ignored |

Increment 2 adds the prompt module, the two agents, the real adapter, the
live runbook, and the systemd examples.

## Verification

- `npm run test:roadmap` green.
- `npm run check:fast` PASS; the new increment's missing AAR is a warning under
  `--lenient` until the AAR is written.
- `npm run typecheck` green.
- `npm run check-script-discipline` and `npm run check-script-quality` green.
- `npm run check-gate-table` green after the table regeneration.
- `npm run roadmap:next -- --json` lists the five full headings with the
  expected priorities, the default `P2` for the unmarked item, and the queue
  state.
- `npm run roadmap:promote -- "Golden fixture replay (B, N, X) (P2)"` writes the
  queue entry with the section hash; a duplicate without `--replace` exits 1.
- `npm run roadmap:run -- --dry-run` prints the preflight, select, claim, plan,
  gate, build, verify, and close steps and exits 0 without invoking a model or
  mutating the real tree.
- `npm run roadmap:run -- --fake-worker` runs in the temporary fixture,
  completes the state machine, writes a ledger entry with every telemetry field,
  and exits 0; the real tree and `@{u}` are unchanged.
- The fixture test asserts `.holonovel-state/roadmap-report.md` exists and
  contains the run section, the phase table, and the next candidate.
- A no-flag `roadmap:run` refuses with a message naming `--dry-run` and
  `--fake-worker`.
- `roadmap:stats --json` and `--report` read the fixture ledger and write the
  report.
- The pre-build section test edits or removes the section and asserts refusal.
- The post-build section test leaves the section in place and asserts failure.
- The deferred-branch test writes a dated `**Deferred:**` line and a new trigger
  and asserts success.
- The fixture plan includes `plan.md`, `tasks.md`, and a `plan-files` block;
  a missing `tasks.md` fails the plan gate.
- `scripts/status.ts` reports the same open-item count as `check-roadmap` on the
  fixture.
- Preflight refusal tests cover a dirty tree, an active claim, a parked claim
  that is not resumed, a STOP file, an off-`main` branch, a red baseline, and a
  lock conflict.
- The commit assertion checks 1–5 commits, all files inside the declared set,
  the top `CHANGELOG.md` heading matches the AAR title, and `@{u}` is unchanged.
- After the close schedule edit, `npm run check-roadmap` passes; the five-item
  `roadmap:next` check is run before that edit.

## Acceptance

**Done bar:** the core parser, state, queue, runner, fixture mode, telemetry,
stats, report, tests, gate row, AGENTS table, and runbook are in place;
`plan.md`, `tasks.md`, and `aar.md` satisfy the increment contract;
`npm run test:roadmap` and `npm run check:fast` pass; `roadmap:run --dry-run`
and `--fake-worker` produce the expected reports; the pre-build, post-build, and
deferred section checks behave as specified; the close lands 1–5 commits inside
the declared files; no real model call, no real roadmap item, and no timer;
Increment 2 is scheduled on `ROADMAP.md` and the first live practice run is a
dated follow-up.

## Risks

| Risk | Symptom | Guard | Likelihood |
|---|---|---|---|
| The section check confuses pre-build and post-build | a removed item is treated as success before the build, or a completed item is picked again | two named checks, three red-test arms | medium |
| The fixture worker hides an integration defect | the first live run fails | Increment 2 is a supervised practice run; the core's fake gate and close are not claimed as proof of the live path | medium |
| The agent ignores the plan gate | build starts without a stamp | Increment 2 requires a fresh `plan-gate` stamp and the commit-stage check; the planner cannot edit outside `docs/plans` | medium |
| The agent commits or pushes | an unexpected commit or a changed upstream ref | builder prompt, the 1–5 commit bound, the declared-files check, and the `@{u}` assertion; a guard plugin is deferred | medium |
| A failed run deadlocks the queue | the next run refuses | parked claim, `--resume`, `--clear-claim --reason` | medium |
| The queue is mistaken for a list | a second promotion silently overwrites the first | single-item schema, duplicate refusal, `--replace` | low |
| The roadmap item is ambiguous | the wrong item is promoted | `roadmap-next` prints the full heading and the trigger; promotion is human | medium |
| Telemetry fields are missing | nulls in the ledger | record what is available; warn; never fabricate | low |
| The timer is expected but not installed | no scheduled run | the runbook says the timer is Increment 2 and operator-installed | low |
| Cost overrun with no cap | a long run or a bill | ledger, report, wall-clock safety timeout, optional phase-boundary `--max-tokens` | medium |
| Case against doing this at all | rework from a weak plan | low-risk practice item first, plan gate, human approval on P1, local commits only | medium |

## Rollback

Delete the new scripts, the runbook, and this increment's directory; revert the
`package.json` scripts, the gate-manifest row, the `check-roadmap` and `status`
parser imports, the `ROADMAP.md` Increment 2 entry, and the AGENTS table and
layer-map edits. No data migration, no published artifact, and no schema change.
The `.holonovel-state/roadmap-*` files are local and ignored; delete them if a
clean slate is wanted. No timer is installed by this increment, so there is
nothing to disable.

## Increment 2 — scheduled downstream

**Scope.** The real `opencode run` adapter; `scripts/lib/roadmap-prompt.ts`;
the `roadmap-planner` and `roadmap-builder` agents; the plan-gate integration;
the supervised B/N/X practice run; the timer examples and operator installation.

**Done bar.** The live adapter completes one supervised practice run end to
end: plan, gate, build, verify, close, one to five local commits, no push. The
timer is installed only after that run closes clean. It gets its own increment
directory and AAR.

**Why it is separate.** The live path depends on model behavior, prompt
quality, and the real plan gate, none of which the core can prove. A cold pass
already flagged the integration surface as too large for one increment.

## Open questions

The G0b start clause is the only open item and is delegated to you; the plan
proceeds with the replay first and leaves the conformance promotion to your
decision.
