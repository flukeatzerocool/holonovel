# Tasks — roadmap automation, one-increment runner (core)

Dependency order. Each task names its predicate and the check that proves it.
This increment is the core only; the live adapter and agents are Increment 2.

## T1 — Baseline (no dependencies)

- [ ] `npm run status`; record the five open roadmap items, the unpushed count,
      and the last publish state.
- [ ] `git status --short` is empty; record `git rev-parse HEAD`.
- [ ] `npm run check:fast` un-piped; capture the trailing `check:fast: PASS`
      line.
- [ ] Confirm `scripts/lib/roadmap.ts`, `scripts/roadmap-run.ts`, and
      `.opencode/agents/roadmap-planner.md` do not exist.
- Predicate: nothing is edited before a green baseline and a clean tree are
  recorded.

## T2 — Shared parser and item identity (T1)

- [ ] Extract the `## <title>` section parser from `scripts/check-roadmap.ts`
      into `scripts/lib/roadmap.ts`; keep the gate's behavior identical.
- [ ] Add the item model: full heading, priority from a trailing `(P0)`–`(P3)`,
      default `P2` with `prioritySource: "default"`, bullets, trigger, section
      start line, and SHA-256 of the heading plus body.
- [ ] Export `readRoadmap(path)`; no script re-parses the file directly.
- [ ] `scripts/check-roadmap.ts` imports the shared parser and still passes its
      existing cases.
- [ ] `scripts/status.ts` imports the shared parser for its open-item count; a
      fixture test covers a commented section and a fence.
- [ ] Tests: the five headings, `## Non-goals`, an HTML comment, a fence, a
      missing trigger, four bullets, the unmarked default, an edited date, and a
      changed hash.
- Predicate: the gate and the runner return the same full headings and hashes.

## T3 — State library (T2)

- [ ] Create `scripts/lib/roadmap-state.ts`: single-item queue, active/parked
      claim with `itemTrigger`, `pid`, `host`, and `approval`, ledger with
      `note` and `approval`, report, lock, STOP, atomic write, schema version.
- [ ] Read paths derive from `import.meta.dirname`; tests inject a temporary
      root.
- [ ] Reject malformed JSON with a named error, never a silent empty read.
- [ ] `flock` the lock file; a held lock reports the owner and exits 1.
- [ ] Tests: round-trip, malformed file, parked claim, stale active claim, lock
      conflict, STOP detection, ledger append, report write.
- Predicate: a second runner cannot start while an active claim or lock exists;
      a parked claim does not block a resume.

## T4 — Queue CLIs (T2, T3)

- [ ] `scripts/roadmap-next.ts`: `[informational]`; prints the full headings,
      priority, trigger, and queue state; `--json`, `--help`; exits 0 with an
      empty roadmap.
- [ ] `scripts/roadmap-promote.ts`: `[entry point]`; validates the exact heading
      (or a unique prefix with `--yes`), computes the section hash, writes the
      single queue entry; `--dry-run`, `--replace`, `--help`; exits 1 on an
      unknown title or a duplicate without `--replace`.
- [ ] Add `roadmap:next` and `roadmap:promote` to `package.json`.
- [ ] Tests: the five headings, an unknown title, a duplicate with and without
      `--replace`, the default priority, and a `--dry-run` that writes nothing.
- Predicate: `roadmap:next --json` reports the full headings and the queue
      state; promotion writes exactly one entry.

## T5 — Runner core and fixture mode (T3, T4)

- [ ] `scripts/roadmap-run.ts`: `[build tool]`; flags `--dry-run`,
      `--fake-worker`, `--resume`, `--approved`, `--clear-claim`, `--timeout`,
      `--max-tokens`, `--help`; a no-flag invocation refuses in Increment 1.
- [ ] Define `WorkerLauncher`, `GateRunner`, and `Closer` interfaces so the
      fixture steps and the future live steps share the state machine.
- [ ] Implement preflight: on `main`, clean tree, no active claim, no lock, no
      STOP, `check:fast` green; warn on unpushed commits and a failed publish.
- [ ] Implement the claim lifecycle: active, parked with a note, resume,
      approved, clear with a reason.
- [ ] Implement the two section checks: pre-build requires the section and the
      hash; post-build requires absence, or a dated `**Deferred:**` line plus a
      trigger different from the promoted `itemTrigger`.
- [ ] Implement the fixture mode: a temporary git repository seeded with a
      minimal roadmap, a plan directory containing `plan.md`, `tasks.md`, and a
      `plan-files` block, a fake gate, and a fake close. It never touches the
      real tree.
- [ ] Implement the failure path: park the claim, release the lock, write the
      report, exit 1.
- [ ] Tests: every preflight refusal, the happy fixture path, a gate failure, a
      missing AAR or Changelog block, a missing `tasks.md`, the three section
      arms, a parked claim, the no-flag refusal, and the 1–5 commit bound.
- Predicate: the fixture run completes plan → gate → build → verify → close and
      leaves the real tree and `@{u}` unchanged.

## T6 — Telemetry, stats, report (T5)

- [ ] Extend the ledger with `note`, `sessionId`, model, agent, tokens, cost,
      gates, commit, outcome, failure class, attempt.
- [ ] Create `scripts/roadmap-stats.ts`: `[informational]`; reads the ledger;
      prints median and p95 duration, tokens, cache reads, and cost per item and
      phase; `--json`, `--report`.
- [ ] Write `.holonovel-state/roadmap-report.md`: one section per run with the
      phase table, parked items, and the next candidate.
- [ ] Tests: empty ledger, one run, a failed run with partial phases, a missing
      usage field, and a report containing the phase table.
- Predicate: the first two runs can be compared without opening the raw JSONL.

## T7 — Gate wiring and runbook (T4, T6)

- [ ] Add `test:roadmap` to `scripts/lib/gate-manifest.ts` (fast and full).
- [ ] Regenerate the AGENTS gate table with `npm run gates -- --list --format=md`;
      add the runbook to the AGENTS docs layer map; `check-gate-table` green.
- [ ] Write `docs/roadmap-automation.md`: promote, dry run, fixture run, stop,
      resume, clear a parked claim, read the stats, recover a failed run.
- [ ] State that the timer is Increment 2 and operator-installed; do not imply a
      scheduled job exists after this increment.
- Predicate: a new operator can run the core from the runbook alone.

## T8 — Verification and close (all)

- [ ] `npm run test:roadmap` green.
- [ ] `npm run check:fast` PASS; the new increment's missing AAR is a warning
      under `--lenient`.
- [ ] `npm run typecheck` green.
- [ ] `npm run check-script-discipline` and `npm run check-script-quality`
      green.
- [ ] `npm run check-loop-artifacts -- --lenient` passes with the expected
      warning.
- [ ] `npm run roadmap:run -- --dry-run` prints the full sequence and mutates
      nothing.
- [ ] `npm run roadmap:run -- --fake-worker` completes in the fixture and writes
      a complete ledger entry and report.
- [ ] The pre-build, post-build, and deferred section tests behave as specified;
      the no-push, 1–5 commit, and declared-files assertions hold.
- [ ] Write `aar.md` with the `## Changelog entry` block; end `LOOP PAUSED`.
- [ ] Schedule Increment 2 on `ROADMAP.md` with 1–3 bullets and a **Trigger:**;
      run `npm run check-roadmap`.
- [ ] Run `npm run session:close`; one to five commits, no push.
- Predicate: the done bar in `plan.md` is met and the increment closes clean.
