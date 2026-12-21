# Simulated-play harness (playtest)

An **informational** tool that drives a Holonovel server as a simulated
Game Master and player, records every turn, and scores whether the party
completed the adventure. It is how open-ended, goal-seeking play is exercised
beyond the scripted Holonovel Pattern Buffer (I1–I18).

## What it is not

- Not a blocking gate. Runs are stochastic (an LLM drives the agents), so it
  exits 0 and is not wired into `check`/`check:fast`. The deterministic
  play-quality gate is `scripts/check-play-quality.ts` (fixture
  `scripts/fixtures/quality/deterministic-walk.json`, baseline
  `spec/audit/play-quality-baseline.json`); `playtest.ts` and the blind critics
  remain advisory.
- Not a source of campaign content. The campaign save and the adventure module
  are **operator-supplied** and must not be committed here (third-party IP).

## Architecture

A pure MCP client: `playtest.ts` spawns the target server over stdio, performs
one tool call per invocation, appends a transcript record, and exits. State
lives on disk in a per-run scratch directory (`TTRPG_NOVEL` auto-load), so each
turn is a fresh process and cross-restart persistence is exercised for free.

An external driver (a human or an LLM agent following `driver.md` + a persona
in `personas/`) decides each turn; the harness only executes and records.

## Usage

```sh
# --server-dir is the code under test; --state-dir holds novels/ + rulesets/
npx tsx scripts/playtest.ts init \
  --run my-run --server-dir /path/to/holonovel \
  --state-dir /path/to/.holonovel-state --novel <slug> \
  --module /path/to/adventure.md --adventure <slug> \
  --vow "<central vow>" --escape-room "<room>" --persona completionist \
  --gm gm_fair --seed 1

npx tsx scripts/playtest.ts briefing --run my-run --agent gm
npx tsx scripts/playtest.ts turn  --run my-run --agent gm \
  --tool run_command --args '{"action":"execute","command":"look"}'
npx tsx scripts/playtest.ts oracle --run my-run
npx tsx scripts/playtest.ts report
```

`--run` names the directory under `PLAYTEST_HOME` (default
`$TMPDIR/holonovel-playtest/runs`). `init` copies the campaign save and ruleset
package into an isolated data dir; the source state dir is never modified.

Without `--module`, the run plays the packaged Novel itself: `--novel` names it,
the central vow falls back to the Novel's first active vow, and no adventure is
loaded and no scene is moved. Use that form for a bundled Novel such as
`torre-nosferatu`.

## Metrics

`metrics` derives a stable JSON sheet. It writes nothing, carries no timestamps,
and keeps key order fixed, so two invocations diff clean.

- `metrics --novel <path> --from <room> --to <room>` — room and exit-degree
  counts, rooms with no object, the floor/station structure, repeated stations,
  byte-identical annotations, the countdown budget, and the shortest path by BFS.
- `metrics --run <id>` — transitions, rooms visited, probe attempts by result
  prefix, wax burned and gained from the per-turn `countdowns_after` record,
  social turns that moved state, the survivor sheet, and defect turns.

A **probe** is a `run_command` whose command starts with `examine `. The parser
resolves an unknown noun against carried inventory when the room holds a single
object — `examine floor` can return the key you are carrying — so a probe "hit"
is not proof of room detail. Read the result text, not only the prefix.

The corrected probe metric (`probes.distinct_answers`, `probes.answer_rate`) is
computed when `metrics` runs against a recorded transcript with its Novel:
a probe counts only when the matched object is **room-owned** (its location is
the active room), not a carried-inventory echo. A distinct answer is the first
time a given room-owned object answers a probe; one object answering two nouns
counts once. The raw `by_prefix` window and `attempted`/`missed` counts are
reported unchanged beside it, so the old and corrected readings can be compared.
Without the Novel, `distinct_answers` and `answer_rate` are `null`.

The **survivor sheet** (`survivors`) counts visible survivor changes from the
per-turn `dispositions_after` record. A visible change is a disposition change,
a social retreat (a `manage_countdown` `retreat_countdown` call in the turn
after a social command), a key theft, or a GM `manage_world (action:
update_thing)` transfer naming a survivor. A wax-reserve fire alone is reported
as `reserve_fires`, not as a visible change; a cache fire that resolves as "the
player won" is a no-op. `per_ten_measured_turns` divides player-driven changes
by the measured turns (moves and social commands — item, key, unlock, open, and
probe commands are not in the denominator) and scales to ten.

## Oracle

Composite success = the central vow is resolved **and** a terminal beat
(`resolution`/`denouement`) is recorded **and** the active PC is in the
`--escape-room` (when set) **and** at least one PC is alive **and** zero
unrecovered defect turns remain (`[ERROR]`/`[RULE_VIOLATION]`/
`[STATE_CONFLICT]`; expected refusals such as `[FORBIDDEN]` do not count). A
partial score weights beat progress, vow resolution, and error rate.

The oracle also emits a `mission` block with objective telemetry for the
mission scorecard: `tools/list` hallucinated-tool check, prefix histogram,
state-fingerprint persistence violations (end-of-turn N vs start-of-turn
N+1), unexplained room drift, lookup-anchor ratio, `[NEED_INPUT]` capture,
per-turn latency, and briefing-byte growth. `partial_score` and the beat
fraction are heuristic/ordinal, not interval metrics.

Run provenance (`--gm`, `--seed`, git SHA, ruleset/novel/module hashes, node
version) is recorded in `run.json`; the tool catalog is snapshotted to
`tools.json` at init.

## Harness behavior

- **Per-turn seed.** The server keeps restart determinism (REQ-050c), so the
  harness varies `TTRPG_SEED` per turn (`<--seed>:<turn index>`) — session
  rolls advance within a run instead of repeating the default-seed first draw.
- **Per-run lock.** A `turn` holds `runs/<id>/.lock`; a second concurrent turn
  on the same run is refused (stale locks older than 10 min are reclaimed).
- **Fixtures.** Operator-supplied modules should model the objects their prose
  makes examinable; unmodeled scenery produces honest `[NOT_FOUND]` denials
  and is a fixture gap, not a server defect.

## Findings taxonomy

Record each defect with the turn sequence and a `file:line` predicate for the
server condition it rests on: `hallucinated_tool`, `wrong_tool`,
`forbidden_thrash`, `unrecovered_error`, `missing_corrective`, `dead_end`,
`loop`, `ambiguity_stall`, `state_divergence`, plus GM/interaction lanes
(`gating_leak`, `world_population_failure`, `coupling_failure`,
`unreachable_goal`).

## Holosuite tiers

The playtest harness is the stochastic tier of the **Holosuite** evaluation
environment (`plans/2026-10-02-holosuite`). Five deterministic tiers run
alongside it and gate CI/pre-push:

- **T0 `conformance`** (`scripts/holosuite.ts --tier=conformance`) — the live
  registry does what `tool-definitions.json` says: identical tool-name set,
  titles and non-empty descriptions, all four REQ-450 annotation booleans,
  action-enum parity, the `narrate` prompt and `adventures://` resource, a
  non-empty/proper-subset scoped surface under `TTRPG_SURFACE_PROFILE=small`,
  and a recognized envelope for a negative probe.
- **T1 `invariants`** (`scripts/holosuite.ts --tier=invariants`) — a bounded,
  seeded world-mutation sequence asserting read-only non-mutation, gating
  refusals, undo round-trip, envelope recognition, `verify`/`replay`/`context_report`
  repeat-stability, and fingerprint continuity across a server restart.
- **T2 `novel`** (`scripts/holosuite.ts --tier=novel`) — seeds and resumes the
  bundled Torre Nosferatu Novel, asserts its structural integrity, walks the
  locked-door escape route while collecting all seven keys, and checks
  diagnostics determinism, Player-badge redaction, bundle-integrity state
  hashes, and restart continuity.
- **T3 `adversarial`** (`scripts/holosuite.ts --tier=adversarial`) — a bounded
  battery of malformed, unknown, oversized, and hostile inputs: a known tool
  with bad arguments still returns a recognized envelope, an unknown tool
  returns a well-formed protocol error, the server stays live, and read-only
  injection probes never move the state fingerprint. Scoped to classes the
  STRIDE harness (`test-security`) does not own.
- **T4 `differential`** (`scripts/holosuite.ts --tier=differential`) — two
  independently built Novels receiving the same operations in different orders,
  plus a same-sequence replay in a third process and a restart, asserting the
  canonical REQ-601 state hash is identical (the name/location projection is
  reported as diagnostic detail).

All five tiers are deterministic (fixed seed, small step count) and wired into
`holonovel/package.json`, `scripts/run-test-suite.ts`, `.github/workflows/ci.yml`,
and `.githooks/pre-push`. The evidence self-tests
(`npm run test:holosuite-evidence`) gate the same wiring.

### Evidence integrity

A green run is meant to be load-bearing, not just a pass count:

- **Coverage is assertion-derived.** Every assertion emits an event with
  `tool: "assertion"` and its REQ ids; the report's `coverage` map counts only
  those events. A tier that declares a REQ its assertions never exercise fails
  with `coverage_unasserted_req`; a REQ id absent from the spec fails with
  `coverage_unknown_req`.
- **Predicates resolve.** Every finding and assertion anchor is a `file:line`
  citation checked against the source tree (existence, range, and a
  non-empty/non-comment/non-brace line). An unresolvable anchor fails with
  `predicate_unresolved`. Resolution checks plausibility, not symbol identity.
- **Provenance is pinned.** The report records `git_sha`, `git_dirty`,
  `spec_hash` (SHA-256 of `holonovel.md`), and `spec_path`.
- **Determinism is proven on demand.** `--check-determinism` runs the selected
  tiers twice in-process and compares canonical evidence digests, emitting
  `determinism: { checked, digest }` (or a P0 `nondeterministic_report`). The
  event log is truncated before writing, so reruns are not duplicated.
- `--spec <path>` overrides the assembled spec used for REQ validation
  (default: `<server-dir>/../holonovel.md`).

The playtest harness is the stochastic **Understudies** tier. It emits the same
canonical schema (`lib/eval-schema.ts`) as the deterministic tiers and sections
its findings by the nine analytic lenses §8 defines plus the separate
GM/interaction lanes (see `oracle.json` `lenses` / `gm_lanes` and the canonical
`holosuite.json` report). Each tier's events carry the REQ identifiers they
exercise, and the runner emits a per-REQ coverage aggregate.

The **method audit** (`scripts/holosuite.ts --tier=mutation`, `npm run
test:holosuite-mutation`) is report-only: it seeds a deterministic mutant set,
each mutant bound to a detection predicate and paired with a clean control. The
published rate is the fraction of seeded mutants whose predicate observes its
fault, printed with a Wilson 95% interval, the composition by stratum
(lens-derived, GM lane, harness invariant, contract evaluator), and each
stratum's own rate. The lens stratum is labelled under-powered only when its
sample is below 22 cases or its interval width exceeds 0.15; the current lens
stratum is 22 of 52 cases at width 0.1487, and the aggregate is still not lens
precision. The tier ends
with a `STATUS:` line (`CLEAN` or `FAIL <ids>`) so a defect is visible even
though the command itself never fails. It is excluded from `--tier=all`; it runs
as the `test:holosuite-mutation` manifest gate, which is advisory — it publishes
the rate in every `check`/CI log and never blocks. A persona campaign is not
treated as evidence unless its accompanying catch rate is published.

### Understudies data contract

A campaign is data, not a gate. The transcript is the primary record; the
oracle and report are derived views. To compare live play against the
deterministic coverage, pass the transcript records to `observedSurface()`
(`lib/playtest-lib.ts`): it returns the sorted unique tool names, sorted unique
`tool:action` pairs, a prefix histogram, and the defect-class count. Record the
delta in the increment's coverage report; a behavior that play exercises but no
tier asserts becomes either a new deterministic assertion or a dispositioned
non-goal. Raw-JSON results (list/read actions) currently classify as `[?]` in
the histogram — they are not defects, but they are not envelope-classified
either.

## Related

- `driver.md` — the external-driver turn protocol.
- `personas/` — six player archetypes and six GM types (`gm_fair`,
  `gm_adversarial`, `gm_benevolent`, `gm_rules_literal`, `gm_narrative`,
  `gm_lorekeeper`).


## Session-log audit

`holonovel/scripts/audit-session-logs.ts` is a local, read-only, advisory audit
of real Holonovel tool calls in the local opencode SQLite database. It reports
counts, fixed summary fields, and latency percentiles without copying raw
arguments, output, prompts, paths, or URLs. It is never run against the live
database in CI; only its temporary-fixture self-test (`scripts/test-session-audit.ts`)
is gated.
