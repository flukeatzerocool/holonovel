Depth: standard · Changes how the software behaves: yes · Read time: ~9 min

## 1. What you asked for
*Did I get this right?*
Turn the lessons from the Infobroker review into a sequenced set of increments, with 30-day retention for new session records and no separate index.

## 2. What changes for you
*Is this the change you expected?*
- Session closes stop misreading an old prose mention as an open loop.
- The open set drains to the five pending review increments plus any real open that earns a dated roadmap entry.
- A lint check catches dead variables and confusing assignments in the project's own scripts.
- A weekly coverage report shows where the server is weakly tested, with a floor that can fail.
- New plan, task, and after-action records stay out of the repository and are pruned after 30 days; the changelog, review register, and commit remain the durable record.
- Optional: a deterministic play-quality baseline; no check that depends on a model's judgement.

## 3. Decisions I made for you
*Do any of these feel wrong?*
Standing rulings applied: one increment per session; the checks pass today (53 fast checks, zero failures); the server is the product; the specification is the source.
1. **Retention is 30 days, no index.** *Rejected:* 90 days or a generated index. Why: you chose 30, and the changelog plus commit already anchor each increment. **Recommend: as ruled.**
2. **New records stay local; the historical archive stays tracked for now.** *Rejected:* moving all 170 historical records in the same change. Why: 22 register entries cite a historical record without their own evidence; those must be rewritten first. **Recommend: local store for new records, archive retirement as a follow-on.**
3. **Lint the project's own scripts first, not the whole server.** *Rejected:* a repo-wide check now. Why: hundreds of minor type and naming findings would drown the 59 real defects in the scripts. **Recommend: scripts first, server core second, the large entry point last.**
4. **Coverage is a weekly report, not a per-change gate.** *Rejected:* a ratchet on every change. Why: the full server suite under measurement takes four minutes and produces several gigabytes of raw data; the default memory limit aborts. **Recommend: a sampled weekly lane with its own baseline.**
5. **No model judge in the quality lane.** *Rejected:* gating on blind-critic scores. Why: the scores are stochastic. **Recommend: deterministic playtest measurements only.**
6. **Stop after the third increment.** *Rejected:* committing to all eight now. Why: A–C are correctness and hygiene; D–H are optional and can stop. **Recommend: stop point after C.**

## 4. What could go wrong
*[my homework]*
- **The parser change flips a status you wanted open.** You would notice an increment closing that should not. Guard: a before/after table for all 170 records and a dry run before the edit. Likelihood: low.
- **The lint cleanup is larger than the pilot.** You would notice the increment spilling into a second session. Guard: phase by directory and baseline only reviewed exceptions. Likelihood: medium.
- **Coverage aggregation runs out of memory or disk.** You would notice an aborted run or a full disk. Guard: sampled lane, a raised memory limit, and deleting the raw data after the report. Likelihood: medium.
- **A pruned record is still cited.** You would notice a register row pointing at a missing file. Guard: prune refuses any record cited from the specification, the agent guide, or the readme; deletions go to a seven-day trash. Likelihood: low.
- **Case against doing any of this:** none of it ships gameplay; the server is the product and this is process work. Likelihood: medium — the stop point limits the spend.

## 5. What it costs
*[my homework]*
- Seven repository commits if all run, one per increment A–F and H; G is a skill session, not a commit — estimated.
- Two new development dependencies (a linter and a coverage tool) — known.
- 59 script defects and about 30 server-core defects repaired; the large entry point is deferred — measured.
- A sampled coverage baseline and a pruner; the historical archive is not moved — known.
- No runtime behaviour change except the loop parser; no specification requirement changes; no fingerprint regeneration — known.
- Rollback is one commit per increment; F's one-time trim is recoverable from git (rollback 2), and its new local files are removable without touching tracked content — known.

## 6. What I need from you
*[my homework, yours to overrule]*
- **Programme scope.** Default: A–C now; D–H on a second ruling.
- **Coverage floor.** Default: branches two points below the sampled measurement; statements two points below.
- **Quality lane (H).** Default: out unless A–C land and you want it.
- **Retention clock.** Default: 30 days from the date in the increment directory name.

<!-- end decision brief -->

# Infobroker lessons — programme plan

**Depth:** standard for this sequencing plan. **Gate route:** self pass, then one cold pass. Each increment gets its own plan and gate depth when it runs; F is deep at execution because it moves tracked files. **Rollback cost:** 1 per increment; 2 for F's one-time trim.

**Done bar:** A–C ship as three commits; the open set is the five I1–I5 increments plus any real open that was scheduled and named, and every other former OPEN carries a terminal disposition; the tooling lint check and four baseline red-fixtures are green; `npm run check:fast` passes; this programme record ends `LOOP PAUSED`.

This programme actions the lessons from the Infobroker review. It is a sequence of
increments, not one change. Each increment gets its own `docs/plans/<date>-<slug>/`
record when it runs; this document fixes order, red tests, blast radius, and the
stop point.

## 1. Questions

1. Which lesson can ship without another, and which must follow?
2. What is the red test for each increment — the assertion that fails on today's tree?
3. Where does the durable record live after the working papers are pruned?
4. What is the smallest scope that closes the only live defect (the loop token)?
5. Where is the stop point, and what has shipped by then?

## 2. Research and evidence

The claims below are measured on the current tree; the command or file is named.

- **Baseline.** `npm run status`: 0 unpushed commits, version 2026.11.30, 1 open
  roadmap item. `npm run check:fast`: **53 passed, 0 failed, PASS** (2026-12-10).
  `test:all`: **63/63** commands passed. Tree clean.
- **Loop token.** `scripts/lib/loop-artifacts.ts:44` takes the first textual
  `LOOP PAUSED|LOOP OPEN` match. Of 170 increments, 15 read OPEN. One is false:
  `docs/plans/2026-11-15-secret-relationship-recommendations/aar.md:77` mentions
  `LOOP OPEN`, line 134 ends `LOOP PAUSED`; `validateIncrements(..., {
  requirePausedFor })` errors on it today. Sixteen AARs have no standalone token
  line; `2026-11-29-unpushed-delta-review-i5` ends with a commit block and no
  terminal token. One AAR contains OPEN only in prose and already reads PAUSED:
  `2026-11-15-gate-retirement-sweep` (first and last token PAUSED, standalone
  PAUSED).
- **Open set.** 14 increments are genuinely OPEN: I1–I5 (programme-pending),
  `loop-cadence` and `package-build-update-remediation` (publication-pending),
  `seam-drift-remediation` and `unscoped-surface-review` (transient),
  `release-hardening` (a changelog-skill miss), `social-graph` and
  `override-hint-envelope` (deferred), `clock-combat-report` and
  `assertion-repair` (scheduled work now absent from `ROADMAP.md`).
- **Records.** `docs/plans` holds 753 tracked files / 8.4 MB and 49% of the
  last two months' insertions. Reference count from `spec/` + `AGENTS.md` +
  `README.md`: **64**, of which 59 are in `spec/audit/review-register.md`, over
  46 increments. 49 are file-level, 15 directory-level, 4 line-specific.
  **22 register blocks cite a plan without a `Predicate:`** — the evidence that
  must be rewritten before the archive is retired. `plan.cold/` is **912 KB with
  zero references**; `evidence.json` is **110 KB with zero references**. The Git
  pack is 9.26 MB, so deletion buys legibility, not bytes.
- **Lint.** No ESLint/Biome config; dev dependencies are `markdownlint-cli`,
  `@types/node`, `tsx`, `typescript`. A curated Biome 2.6.10 run over
  `scripts/`, `holonovel/src/`, and `holonovel/scripts/` reports **283
  diagnostics in 73 files**: 59 in root `scripts/`, 14 in `src/core/`, 90 in
  `src/index.ts`, 120 in the rest. The `recommended` preset is unsuitable: it
  adds 73 domain false positives (`useImportExtensions`, `noNodejsModules`,
  `noProcessGlobal`, `useQwikValidLexicalScope`). `tsc` with unused checks
  reports 129; 813 explicit `any` and 103 `noShadow` are deferred.
- **Coverage.** Full suite under c8: **94.65% statements, 80.42% branches, 97%
  functions, 94.65% lines** over `src/`. Weakest modules: `src/cli/update.ts`
  47.36% branches, `src/world/parser.ts` 71.83%, `src/tools/ruleset-surface.ts`
  74.67%, `src/core/macros.ts` 43.33%. The run took 241.6 s and produced 3.6 GB
  of raw V8 data; the default heap aborts (exit 134), 8 GB reports fine. A
  six-suite sample is the practical weekly lane; its baseline must be measured
  separately.
- **Baselines.** Nine baseline artifacts. The tested ones include
  `evidence-linkage` (`test-req-checks`), `loop-artifact` (`test-loop-artifacts`),
  `performance-record` (`test-spec-tooling`), `tool-surface` (counts in
  `holonovel/scripts/test-surface-guards.ts`). Gaps: `action-conflicts`,
  `surface-budget`, `compare-spec-code --gate`, `check-registers`.
  `claim-class-baseline.json` has **zero readers** and zero entries.
- **Plan review.** The skill already covers done-bar satisfiability, error-gate
  dry runs, existing-check discovery, gate-pinned values, and self-checking
  gates. Three recurring Infobroker misses are not explicit: acceptance commands
  written from the intended state, red-first steps ordered after implementation,
  and anchors copied rather than re-derived.
- **Commit cadence.** `loop-audit`: 5.64 commits per session, 48 repeated
  subjects. Report-only; no gate.

## 3. Scope

**In scope:** A–H below. **Committed now:** A–C. **Contingent:** D–H on a second
ruling, with a stop point after C.

**Out of scope:** the product features in Infobroker (providers, compliance,
circuit breakers, fusion, reranking); moving the historical `docs/plans` archive
out of git; a repo-wide reformat; `noExplicitAny`/`noShadow`; gating on LLM
critic scores; a spec REQ change. No `spec/` section is edited, so no fingerprint
regeneration is needed; the new `spec/audit` baselines are measured data, not
specification fingerprints. The archive retirement is a follow-on (F2) after the
22 predicate-less register blocks are rewritten.

## 4. Increments

### A — Loop correctness and open-set drain

**Goal:** the terminal token is the last standalone token; the 16 non-conforming
AARs are normalised; the 14 OPEN increments are classified; the open count is
reported.

**Files:** `scripts/lib/loop-artifacts.ts`, `scripts/test-loop-artifacts.ts`,
`scripts/loop-audit.ts`, `scripts/status.ts`, `scripts/check-loop-artifacts.ts`,
`docs/plans/README.md`, 16 `docs/plans/*/aar.md`, `spec/audit/review-register.md`
(scheduled rows), `~/.config/opencode/state/skill-findings.md` (one SK record; this register is
outside version control and the record is not committed),
`ROADMAP.md` (only if a real open item is scheduled), `CHANGELOG.md`.

**Steps.**
1. Dry-run the new rule over all 170 records; record the table and the delta it
   produces. (No edit yet.)
2. Change the parser to the last standalone token. The predicate is literal: a
   line whose only content is `LOOP PAUSED` or `LOOP OPEN`, optionally
   backticked and/or with a trailing period —
   ``/^[ \t]*`?LOOP (PAUSED|OPEN)`?[.]?[ \t]*$/``.
   Show the two boundary files under it:
   `2026-11-15-secret-relationship-recommendations/aar.md:134` matches;
   `2026-11-29-unpushed-delta-review-i5/aar.md:99` is inline prose and does not.
   A last-occurrence fallback emits a warning.
3. Add five tests: prose mention + terminal PAUSED; backticked; missing;
   last-standalone-wins; embedded-only fallback.
4. Normalise the 16 AARs by **classified disposition**, not by last occurrence:
   ten consistently OPEN get `LOOP OPEN`; five consistently PAUSED get
   `LOOP PAUSED`; `i5` gets `LOOP OPEN`; `gate-retirement-sweep` already has a
   standalone PAUSED and is not edited.
5. Classify the 14. Write a one-line disposition in each AAR; schedule real opens
   on `ROADMAP.md` and set the matching `review-register.md` row to
   `Scheduled-roadmap`; convert `release-hardening`'s skill miss to an
   `SK-<n>` record.
6. Add `open increments` and the names to `loop-audit` and `status`.
7. Update `docs/plans/README.md` to "last standalone line".

**Red test:** a fixture AAR with `LOOP OPEN` in prose and `LOOP PAUSED` as the
last standalone line reads PAUSED under `listIncrements` (fails today).

**Acceptance:** `test:loop-artifacts` covers the cases; a direct
`validateIncrements(ROOT, { requirePausedFor:
"2026-11-15-secret-relationship-recommendations" })` returns no OPEN error (do
not run `session:close`, which would commit); the open set matches the dry-run
table, with the five I1–I5 plus any real open scheduled and named; `status`
prints the count; `check-registers:strict` passes; `check:fast` passes. Write
this increment's own `aar.md` before the final fast gate, because
`check-loop-artifacts` reads it.

**Rollback:** 1. **Size:** M.

### B — Lint phase 1: the project's scripts

**Goal:** a fast Biome correctness/suspicious check over root `scripts/`, with a
deliberate-failure fixture.

**Files:** `package.json`, `package-lock.json`, `biome.json` (new),
`scripts/lib/gate-manifest.ts`, `AGENTS.md` (generated table),
`scripts/**/*.ts` (59 findings), `scripts/fixtures/lint/unused.ts` (new),
`scripts/test-script-tooling.ts` (fixture runner), `CHANGELOG.md`.

**Steps.**
1. **Existing-check discovery.** Grep for a check covering type-aware unused
   variables / assignment-in-expression; record the command and the result.
2. Add `@biomejs/biome@2.6.10`, a config with an explicit rule set (no preset,
   formatting off), and the `lint:ts` script. Ignore
   `scripts/fixtures/lint/**` in the gate.
3. Dry-run and classify all 59 findings as true defects or intentional; record
   the classification before editing.
4. Fix the true defects. A suppression is allowed only with a reviewed baseline
   entry and a reason.
5. Add the fixture and a runner that invokes Biome on it with the same config
   and asserts exit 1 plus the diagnostic path. The fixture is inside the
   config's include set but ignored by the gate, so the runner proves the
   configuration, not an unrelated temp file. It carries a valid shebang and
   role header so `check-script-discipline` does not treat it as a script, and
   the path is added to the discipline exemption if the scan still reaches it.
6. Wire `lint:ts` as a fast check; regenerate the `AGENTS.md` table with
   `npm run gates -- --list --format=md`; run `check-gate-table`.

**Red test:** the fixture exits 1 with the named diagnostic; removing the
offending variable makes it exit 0.

**Acceptance:** `npm run lint:ts` green; the fixture runner fails by name;
`check:fast` grows by <5 s; no repo-wide reformat.

**Rollback:** 1. **Size:** L.

### C — Gate red-proof and the inert baseline

**Goal:** every cited baseline has a deliberate-failure fixture; the unread
`claim-class-baseline.json` is deleted.

**Files:** `scripts/action-conflicts.ts`, new `scripts/test-action-conflicts.ts`,
`scripts/surface-budget.ts`, new `scripts/test-surface-budget.ts`,
`scripts/compare-spec-code.ts`, `scripts/test-spec-tooling.ts`,
`scripts/check-registers.ts`, new `scripts/test-registers.ts`,
`spec/audit/claim-class-baseline.json` (delete), `package.json`,
`scripts/lib/gate-manifest.ts`, `AGENTS.md`, `CHANGELOG.md`.

**Steps.**
1. Add one negative fixture per gap: an unbaselined action group; an over-budget
   surface; a stale conformance baseline under `--gate`; an undispositioned
   register row under `check-registers --strict`.
2. Verify each fixture fails by name; record the baseline→test table in
   `spec/audit/baseline-tests.md`.
3. Delete `claim-class-baseline.json`: it has zero readers and zero entries, so
   deletion is the evidence-backed option. (No server test file is touched.)
4. Add the new tests to `package.json` and the manifest; regenerate the table.

**Red test:** each new fixture exits non-zero for the named finding; the same
fixture passes only after the gate reads the baseline.

**Acceptance:** four fixtures fail by name; the baseline→test table is complete;
`check:fast` passes.

**Rollback:** 1. **Size:** M.

### D — Coverage lane

**Goal:** a weekly, advisory coverage report with a committed baseline and a
ratchet that can fail.

**Files:** root `package.json`, root `package-lock.json`,
`holonovel/package.json`, `holonovel/package-lock.json`,
`holonovel/scripts/run-test-suite.ts`, `scripts/weekly.ts`,
`scripts/coverage.ts` (new wrapper), `scripts/test-coverage.ts` (new),
`spec/audit/coverage-baseline.json` (new), `.gitignore`, `CHANGELOG.md`.

**Steps.**
1. Run the sampled lane and the full lane once; record the wall clock and raw-data
   size for each. Sample: `test:golden-replay`, `test:holosuite-novel`,
   `test:appendix-w`, `test:memory-recall`, `test:security`,
   `test:persistence` — chosen to spread across the parser, world model,
   knowledge, persistence, and security paths; record why each is in the sample.
2. **Measure the sampled lane's own baseline** and set the floors two points
   below it. The full-suite 94.65/80.42 is a reference, not the ratchet: a
   six-suite sample cannot reproduce it.
3. Add the ratchet test: a fixture baseline one point above the sampled value
   must fail.
4. Add the step to `weekly.ts` as advisory; delete `coverage/tmp` after the
   report; ignore `coverage/`.
5. Record the per-module report (lowest first) in the baseline file or the
   weekly output.
6. Pin `c8` in the lockfile; the lane runs offline after install.

**Red test:** the ratchet fails on a raised fixture baseline.

**Acceptance:** the weekly run produces a summary without OOM; the fixture fails;
the raw temp is cleaned; `check:fast` is unchanged.

**Rollback:** 1. **Size:** M.

### E — Lint phase 2: server core and tools

**Goal:** extend the check to `holonovel/src/core/**` and
`holonovel/src/tools/**`, excluding `index.ts`, and fix the ~30 findings.

**Files:** `biome.json`, `holonovel/src/core/**`, `holonovel/src/tools/**`,
`scripts/test-script-tooling.ts` (the fixture already exists), `CHANGELOG.md`.

**Steps.** Add the includes; classify and fix; keep `noShadow` and
`noExplicitAny` off; re-run the fast check.

**Red test:** the phase-1 fixture still fails; the new include adds no false
positive in the existing fixture set.

**Acceptance:** check green; `check:fast` passes.

**Rollback:** 1. **Size:** M.

### F — New-record retention

**Goal:** new plan/task/AAR records live in a local, ignored store and are pruned
after 30 days; the historical archive stays tracked and gated; the prune refuses
any cited record.

**Files:** `docs/plans/README.md`, `docs/workflow-cadence.md`, `AGENTS.md`,
`scripts/lib/loop-artifacts.ts`, `scripts/session-close.ts`,
`scripts/check-loop-artifacts.ts`, `scripts/loop-audit.ts`,
`scripts/check-plan-blast-radius.ts`, `scripts/check-aar-performance.ts`,
`scripts/plan-prune.ts` (new), `scripts/test-plan-prune.ts` (new),
`scripts/test-loop-artifacts.ts`, `scripts/test-plan-blast-radius.ts`,
`package.json`, `.gitignore`, moved `docs/plans/*/plan.cold/`,
moved `docs/plans/*/evidence.json`, `CHANGELOG.md`.

**Steps.**
1. Add `HOLONOVEL_PLANS_DIR` with a default of `.holonovel-state/plans` (the
   local store); new increments are created there and `docs/plans` becomes
   archive-only. The gate reads **both** the local store and the tracked archive
   (`docs/plans`), de-duplicating by increment name (local wins on a collision),
   so the historical archive remains gated in CI. A fresh clone has no local
   records and still validates the archive.
2. Name all six path readers and update each: `scripts/lib/loop-artifacts.ts:9`,
   `scripts/check-loop-artifacts.ts:24`, `scripts/session-close.ts:34`,
   `scripts/loop-audit.ts:35`, `scripts/check-plan-blast-radius.ts:66`,
   `scripts/check-aar-performance.ts:38`. Three do not import the constant today;
   move them to the shared resolver.
3. Move `plan.cold/` (32 dirs, 912 KB) and `evidence.json` (12 files, 110 KB) to
   `.holonovel-state/archive/` (zero references; a one-time trim). `.holonovel-state/`
   is already ignored.
4. Add `plan-prune`: 30 days from the date in the increment directory name,
   `--dry-run` default, `--apply` required. It refuses a record cited anywhere in
   `spec/`, `AGENTS.md`, or `README.md`, and requires a `## <date>` heading in
   `CHANGELOG.md`. On apply it moves the record to
   `.holonovel-state/plans-trash/<date>/` for 7 days; a later prune run deletes
   trash older than 7 days.
5. Update the README, cadence doc, and `AGENTS.md` layer map: new records are
   local; the archive is tracked; the archive retirement is F2 after the 22
   predicate-less register blocks are rewritten.
6. Add tests: an empty local store passes; the archive still validates; a cited
   record is refused; a 31-day record is eligible; a 29-day record is not; a
   record with no dated CHANGELOG heading is refused; `--dry-run` is the default.

**Red test:** with `HOLONOVEL_PLANS_DIR` pointed at an empty directory,
`check-loop-artifacts` passes and the archive is still validated; a cited local
record is refused by prune.

**Acceptance:** new records are written under the ignored store; the archive
still passes `check-loop-artifacts`; `plan-prune --dry-run` lists eligible
records; a cited record is refused; `check-registers:strict` and
`check-anchors` pass; `check:fast` passes.

**Rollback:** 2 for the one-time trim (the archive is recoverable from git); the
local store is removable. **Size:** M.

### G — Plan-review skill refinements

**Goal:** add three checks to the skills: acceptance commands must be executable
against the post-edit state; a red-first step must be ordered before the
implementation; an anchor must be re-derived at plan time.

**Files:** `~/.config/opencode/skills/plan-review/SKILL.md`,
`~/.config/opencode/skills/build-review/SKILL.md` (only if the check belongs
there), `~/.config/opencode/state/skill-findings.md`.

**Steps.** Open three `SK-<n>` records; present before/after diffs; apply only
confirmed edits; version the skill front matter. This is a
`skill-improvement-loop` session, not a repo commit; its acceptance is recorded
in the skill's front matter and the findings register.

**Acceptance:** the three records close; the skill version advances.

**Rollback:** 1 (skill files are versioned).

### H — Narrative quality lane (optional)

**Goal:** a deterministic play-quality baseline from the playtest mission
telemetry, with a deliberate-degradation fixture. No model judge.

**Files:** `holonovel/package.json`, `holonovel/scripts/playtest-quality.ts`
(new or an extension), `holonovel/scripts/fixtures/quality/` (new),
`holonovel/scripts/test-playtest-quality.ts` (new),
`spec/audit/quality-baseline.json` (new), `CHANGELOG.md`.

**Steps.** Define the metrics (unrecovered defect turns, fingerprint breaks,
room drift, lookup-anchor ratio, completion); run a fixed scripted playthrough
with a pinned seed; commit the baseline with a tolerance; add a degradation
fixture (remove a clue, break a door) and prove the metric falls; keep it
advisory.

**Red test:** the degradation fixture lowers the measured metric below the
tolerance.

**Acceptance:** one baseline, one degradation proof, no check on an LLM judge.

**Rollback:** 1. **Size:** L.

## 5. Blast radius

| Path | Increment | Change |
|---|---|---|
| `scripts/lib/loop-artifacts.ts` | A, F | parser; dual-store resolver |
| `scripts/test-loop-artifacts.ts` | A, F | token and store tests |
| `scripts/loop-audit.ts` | A, F | open count; store |
| `scripts/status.ts` | A | open count |
| `scripts/check-loop-artifacts.ts` | A, F | disposition warning; store |
| `docs/plans/README.md` | A, F | token and retention contract |
| 16 `docs/plans/*/aar.md` | A | terminal-token normalisation |
| `spec/audit/review-register.md` | A | scheduled rows |
| `~/.config/opencode/state/skill-findings.md` | A, G | SK records |
| `ROADMAP.md` | A | schedule real opens |
| `package.json`, `package-lock.json` | B, C, D | deps and scripts |
| `biome.json` | B, E | new config |
| `scripts/lib/gate-manifest.ts` | B, C | check entries |
| `scripts/**/*.ts` | B | 59 findings |
| `scripts/fixtures/lint/unused.ts` | B | new fixture |
| `scripts/test-script-tooling.ts` | B, E | lint fixture runner |
| `scripts/action-conflicts.ts`, `scripts/test-action-conflicts.ts` | C | red fixture |
| `scripts/surface-budget.ts`, `scripts/test-surface-budget.ts` | C | red fixture |
| `scripts/compare-spec-code.ts`, `scripts/test-spec-tooling.ts` | C | `--gate` red fixture |
| `scripts/check-registers.ts`, `scripts/test-registers.ts` | C | red fixture |
| `spec/audit/claim-class-baseline.json` | C | delete |
| `spec/audit/baseline-tests.md` | C | new table |
| `scripts/weekly.ts`, `scripts/coverage.ts`, `scripts/test-coverage.ts` | D | coverage lane |
| `holonovel/package.json`, `holonovel/package-lock.json`, `holonovel/scripts/run-test-suite.ts` | D | server-package lane |
| `spec/audit/coverage-baseline.json` | D | new baseline |
| `.gitignore` | D, F | coverage and local plans |
| `holonovel/src/core/**`, `holonovel/src/tools/**` | E | ~30 findings |
| `docs/workflow-cadence.md`, `AGENTS.md` | A, B, C, F | contract text; generated table |
| `scripts/session-close.ts`, `scripts/check-plan-blast-radius.ts`, `scripts/check-aar-performance.ts`, `scripts/test-plan-blast-radius.ts` | F | store path |
| `.holonovel-state/plans/`, `.holonovel-state/archive/`, `.holonovel-state/plans-trash/` | F | local stores (ignored) |
| `scripts/plan-prune.ts`, `scripts/test-plan-prune.ts` | F | new prune |
| `docs/plans/*/plan.cold/`, `docs/plans/*/evidence.json` | F | moved to ignored archive |
| `holonovel/scripts/playtest-quality.ts`, `holonovel/scripts/fixtures/quality/`, `holonovel/scripts/test-playtest-quality.ts`, `spec/audit/quality-baseline.json` | H | optional lane |
| `CHANGELOG.md` | A–F, H | one entry per increment |
| `~/.config/opencode/skills/plan-review/SKILL.md`, `build-review/SKILL.md`, `state/skill-findings.md` | G | skill edits |

## 6. Dependency order

`A → B → C → D → E → F → G → H`.

- A first: it closes the only live defect and touches the parser F later extends.
- B before E: phase 2 reuses phase 1's config and fixture.
- C is independent of B; it runs after A because the loop-token tests are the
  template for the red-fixture pattern.
- D after C: the ratchet test reuses C's negative-fixture pattern.
- F after A–E: it moves the one-time trim and lands the local store, so the
  earlier increments' records are written under the current convention.
- G is independent and not a repo commit.
- H is optional and last.

**Stop point:** after C. A–C close the defect, drain the open set, add the
tooling lint check, and prove four baselines can fail. D–H need a second ruling.

## 7. Verification

- Each increment: write its `aar.md` before the final fast check (the loop check
  reads its own increment), then `npm run check:fast` with the trailing `PASS`
  line captured un-piped, plus the increment's targeted test.
- A: `npm run test:loop-artifacts`, `check-registers:strict`, and the direct
  `validateIncrements` assertion.
- B, E: `npm run lint:ts` and `check-gate-table`.
- C: the four new negative tests and `check:fast`.
- D: the weekly coverage step and the ratchet fixture; record the sampled wall
  clock and raw-data size.
- F: `check-loop-artifacts` with the local store present, empty, and missing;
  the archive still validates; `check-registers:strict`; `check-anchors`;
  `git ls-files docs/plans | grep plan.cold` empty.
- H: the deterministic playthrough and the degradation fixture.
- Final: `npm run check` (full) on the last tree; one commit per increment.

## 8. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Parser flips a wanted-open increment | Before/after table for all 170; dry run; AAR dispositions recorded |
| Lint cleanup exceeds one session | Phase by directory; defer `noShadow`/`noExplicitAny`; baseline reviewed exceptions |
| Coverage OOM/disk | Sampled lane; raised memory limit; delete `coverage/tmp`; weekly only |
| A pruned record is still cited | Prune scans `spec/`, `AGENTS.md`, `README.md`; seven-day trash; `--dry-run` default |
| The archive loses its CI contract | The dual-store resolver validates both; the archive stays tracked |
| Quality lane is noisy | Deterministic metrics only; fixed seed; degradation proof; advisory |
| Scope grows past the stop point | C is the stop; D–H need a second ruling |
