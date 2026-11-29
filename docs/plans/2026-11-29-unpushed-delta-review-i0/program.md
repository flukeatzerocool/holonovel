Depth: standard · Changes how the software behaves: yes · Read time: ~5 min

## 1. What you asked for
*Did I get this right?*
You want one program that (a) turns the five performance findings from yesterday's automation run into concrete fixes, and (b) repeats the full spec-and-code review we did weeks ago, but only over everything committed since the last push. The review and the fixes are one plan with separate increments, not one giant session.

## 2. What changes for you
*Is this the change you expected?*
- You get a review record for every path changed since the last push, not just the automation run.
- Every finding gets a severity, a file-and-line predicate, and a final disposition before any fix is attempted.
- The automation gets a check for forgotten generated files, a record of each run, honest performance fields, and an explicit decision about unattended acceptance.
- Nothing is pushed until the program closes green and you authorize it.

## 3. Decisions I made for you
*Do any of these feel wrong?*
Standing rulings applied: one increment per session, every finding must end with a disposition, publication is user-authorized, and the external automation workspace is snapshotted before edits.

1. **Review all 30 unpushed commits, not only the automation delta.** *Rejected:* review only yesterday's run. Why: the publish unit is the whole unpushed range, and earlier work (the replay work, command truthfulness, traceability) rides the same push. **Recommend: all 30 commits / 220 paths.**
2. **Review first, fix second.** *Rejected:* fix while reviewing. Why: mixing discovery and repair hides serious defects and makes the review record untrustworthy. **Recommend: read-only review increments, then a bounded remediation increment.**
3. **Use a chunked review suite, not one reviewer.** *Rejected:* one ad-hoc pass. Why: specification, runtime code, tooling, and documentation drift are different failure classes with different evidence. **Recommend: four review lenses plus a cold review of this plan.**
4. **Keep the process fixes as separate increments.** *Rejected:* one process commit. Why: each touches a different gate or owner and needs its own red test and rollback. **Recommend: one increment per fix.**
5. **Treat unattended acceptance as a policy decision, not a code default.** *Rejected:* switching every card to automatic. Why: every card is currently held for manual acceptance for a reason; the higher-throughput target is a goal, not a mandate. **Recommend: one simulated low-risk pilot, no live card until you approve.**
6. **Publish once, after the program closes.** *Rejected:* push after each increment. Why: 30 commits are already queued; one atomic pipeline run is cheaper and easier to roll back. **Recommend: no push until the final close and your explicit go.**

## 4. What could go wrong
*[my homework]*
- **The review finds more P0/P1 than one program can fix.** Guard: fix every P0, cap P1 at eight, schedule the rest. Likelihood: medium.
- **The derived-surface gate false-positives.** Guard: dry-run all 19 plan directories, classify every flag, stay report-only until clean. Likelihood: medium.
- **The external workspace has no git history.** Guard: secrets-free snapshot plus sha256. Likelihood: low.
- **The AAR gate rejects legacy artifacts.** Guard: explicit baseline; only post-I8 increments require the new fields. Likelihood: medium.
- **A spec edit causes fingerprint or index drift.** Guard: the full regeneration sequence in one step. Likelihood: medium.
- **Case against doing this at all:** the tree is green and 30 commits wait; the review may cost more than the defects it finds. Likelihood: medium.

## 5. What it costs
*[my homework]*
- Eleven increments, estimated eleven sessions; 220 changed paths and ~32k inserted lines to triage — estimated.
- Four review reports, one bounded remediation series, four process-fix increments, one close and optional publish — estimated.
- External harness edits need a secrets-free snapshot and a separate test run; no repo gate can cover them — known.
- Full gate plus `test:all` per closing increment; the publish pipeline adds the package smoke and deploy checks — known.

## 6. What I need from you
*[my homework, yours to overrule]*
- **Scope.** Review all 30 unpushed commits. Default: all 30; say "automation only" to narrow it.
- **Auto-accept.** Pilot one eligible card or keep manual acceptance. Default: simulated pilot only, no live auto-accept.
- **Remediation cap.** Fix every P0 and up to eight P1s; schedule the rest. Default: eight.
- **External workspace.** Include the automation-harness edits with a secrets-free snapshot. Default: include.
- **Publication.** Push at the end, or leave the series unpushed. Default: no push until you say so.

<!-- end decision brief -->

# Program — Unpushed-delta EGM review and AIP remediation

**Status:** draft, awaiting ruling · **Date:** 2026-11-29 · **Kind:** planned · **Depth:** standard
**Program:** 11 increments, each its own session and commit series · **Rollback cost:** 1
**Program document:** `docs/plans/2026-11-29-unpushed-delta-review-i0/program.md`
**Review independence:** self pass now; cold pass on this program before execution.

## 1. Goal and done bar

**Goal.** Review every path changed in `origin/main..7d9e66a` with the EGM review suite (the project's engineering-governance review lenses), dispose every finding, and land the five process fixes from the 2026-11-28 automation assessment. The review is evidence-first: no source edit happens before the finding has a predicate and a severity.

**Program done bar.**

1. The worklist in `worklist.md` covers 220/220 paths in the pinned review set (`origin/main..7d9e66a`), each assigned to exactly one review chunk; `scope.json` records the base, tip, count, and path-list SHA-256; no path is reviewed twice or skipped.
2. Every finding from I1–I4 has an ID, a `file:line` or `spec:line` predicate, a P0–P3 severity, and a terminal disposition in `spec/audit/review-register.md` (`Resolved`, `Scheduled-roadmap`, `Closed-P3`, or `Deferred-by-user`).
3. Every P0 is fixed; every P1 is fixed or scheduled with a matching dated `ROADMAP.md` section and register row; P2 is bounded; P3 is record-and-closed.
4. The five process fixes land: derived-surface completeness, run ledger, AAR performance fields, P2 reclassification, and the auto-accept policy decision.
5. `npm run assemble && npm run check` exits 0; `npm run check:fast` ends `check:fast: PASS` (baseline 50 fast gates; expected 52 after `test:plan-blast-radius` and `test:aar-performance` join the manifest); `test:all` is 60/60; root and server typecheck are clean.
6. `check-loop-artifacts`, `check-registers`, `check-roadmap`, `check-traceability`, `check-anchors`, `check-g7-attestation`, `check-fingerprint-sync`, and `check-tool-definitions-sync` pass on the final tree.
7. The program AAR ends `LOOP PAUSED` with zero new P0/P1 findings, or `LOOP OPEN` naming the follow-up plan if the P0/P1 cap forced a halt.
8. Publication is a separate, explicit step; if not authorized, the series stays unpushed and the close records that.

## 2. Scope

**In scope.**

- Read-only review of the pinned 30-commit `origin/main..7d9e66a` range: 220 paths, +31,938/−2,651. I0's own commit is outside the set.
- The 2026-11-28 automation run's process findings: derived surfaces, run ledger, AAR measurement, P2 classification, auto-accept policy.
- Repo-tracked prompts, docs, scripts, gates, registers, and plan artifacts.
- The external AIP harness at `/home/fluke/Vikunja/harness`, under a snapshot backout.

**Out of scope.**

- New product features not named by a finding.
- Rewriting the 30 commits' history.
- Live auto-accept of existing cards.
- Publishing without the user's explicit go.
- A second full review of unchanged text; re-review only changed lines after a FAILED verdict.

## 3. Evidence base

| # | Evidence | Source | Trust |
|---|---|---|---|
| EV1 | 30 commits, 220 paths, +31,938/−2,651 between `origin/main` and `7d9e66a` | `git rev-list`, `git diff --stat` | repo |
| EV2 | `npm run status`: 30 unpushed, roadmap 0, last pipeline dry run stopped at preflight 2026-11-28T03:41Z | this session | tool-output |
| EV3 | `npm run check:fast` → 50 passed, 0 failed, `check:fast: PASS` | this session | tool-output |
| EV4 | 9 shipped increments on 2026-11-28, 9 product commits, 10 AAR files, all `LOOP PAUSED` | `docs/plans/2026-11-28-*`, board comments | repo |
| EV5 | Harness keeps no run ledger: `attempts.json` is `{"counts": {}}`, `leases/` empty, no `AIP_LOOP_LOG` | `/home/fluke/Vikunja/harness/state/holonovel/` | repo |
| EV6 | Planner enumerates generated outputs but not anchor libraries; reviewer's rule names generated outputs only | `.opencode/agents/aip-planner.md:39-50`, `aip-plan-reviewer.md:94-106` | repo |
| EV7 | AAR contract requires plan/tasks/AAR and a terminal token, but not performance fields | `docs/plans/README.md` | repo |
| EV8 | Review register carries terminal dispositions and cross-checks with ROADMAP | `spec/audit/review-register.md` | repo |
| EV9 | `ROADMAP.md` has no scheduled sections; only `## Non-goals` remains | `ROADMAP.md` | repo |
| EV10 | `/home/fluke/Vikunja` is not a git repository; a tar snapshot is the only backout | harness README, prior AAR | repo |

## 4. Review worklist

`worklist.md` is the falsifiable record. It gets one row per path: path, change type, chunk, review lens, source/generated class, and status. The chunk table below is the allocation rule; I0 reconciles the exact 220-path list.

| Chunk | Paths | Count | Lens | Risk focus |
|---|---|---|---|---|
| C1 — specification | `spec/*.md`, `holonovel.md` | 7 | `spec-review` + `drift-report` | REQ-040a/042g, REQ-022b/425a/426c/015/023b, T800/T801/T184, Appendix B/D/N/W/X, coverage and index freshness |
| C2 — server | `holonovel/src/**`, `holonovel/testdata/**` | 36 | `code-review` + runtime probes | create/drain state machine, audit, badge gates, capability negotiation, JSON selector, `ui://`, transport/ruleset seams, package manager, command effects |
| C3 — tooling | `holonovel/scripts/**`, `scripts/**`, `package.json` | 59 | `code-review` + gate dry runs | conformance harness, golden replay, mutation lens, fixture emitters, roadmap parser/export, anchors, gate manifest |
| C4 — automation and docs | `.opencode/agents/**`, `docs/roadmap-automation.md`, `AGENTS.md`, `README.md`, `ROADMAP.md`, `CHANGELOG.md`, `.gitignore` | 10 | `drift-report` + prompt review | prompt/gate consistency, Files-expected rules, AAR contract, label policy, runbook |
| C5 — plan and audit artifacts | `docs/plans/**`, `spec/audit/**` | 101 | artifact audit + AAR audit | plan/tasks/AAR presence, terminal token, hash, Files expected, finding dispositions; 26 deep-read, 69 structural, 6 audit-register |
| C6 — package and generated | `holonovel/AGENTS.md`, `DECISIONS.md`, `content/*.json`, `package*.json`, `server.json`, `tool-definitions.json` | 7 | freshness gates, not line review | tool definitions, starter, package manifest, server manifest, version surfaces |

C5 deep-read set (26 plan paths): the plan/AAR pairs for G0b, campaign-less v7, lens breadth, index-split 4/5-v2/6/7, ruleset creation v3, tin-lanterns v3, the AIP program, golden-replay B/N/X, and the verifier kit and verifier report. The remaining 69 `docs/plans` paths get the structural inventory; the six audit paths get a register-integrity check.

`holonovel.md` is reviewed once in C1 and regenerated through the package/generated freshness gates; it is not one of C6's seven reviewed paths and is not counted twice in the 220-path partition.

**Review budget.** C1 ≤40 reads, C2 ≤80, C3 ≤80, C4 ≤60; C5 ≤26 deep reads plus the 19-directory structural sweep, with no full-file reads of `plan.cold`. Stop at the first pass with no new P0/P1 in that chunk; unresolved claims go to Unknowns, not into a second full sweep.

## 5. Increments

Each increment is its own `docs/plans/2026-11-29-<slug>/` directory with `plan.md`, `tasks.md`, and `aar.md`. The program document is `program.md` and is not itself an increment artifact.

### I0 — Worklist, baseline, and rulings

**Files.** `docs/plans/2026-11-29-unpushed-delta-review-i0/{program.md,worklist.md,scope.json}`, `docs/plans/2026-11-29-unpushed-delta-review-i0/{plan.md,tasks.md,aar.md}`.

**Steps.**

1. Pin the review set: `BASE=$(git rev-parse origin/main)`, `TIP=7d9e66a`; run `git rev-list --count $BASE..$TIP`, `git diff --name-status $BASE..$TIP`, and `npm run status`; write `scope.json` with base, tip, 220 count, and the SHA-256 of the sorted path list.
2. Run `npm run assemble && npm run check:fast` and `npm run check` un-piped; record the exit codes and trailing tokens. Baseline is green as of this draft (EV3), but re-run at execution. If the baseline is red, fix it as its own commit before any review work, per the operating routine.
3. Run `cd /home/fluke/Vikunja/harness && npm test && npm run typecheck`; record the harness baseline.
4. Snapshot the harness with state and credentials excluded: `tar -C /home/fluke/Vikunja --exclude="harness/state" --exclude="harness/node_modules" --exclude="harness/.env" -czf /home/fluke/Vikunja/harness-snapshot-20261129.tar.gz harness`; `chmod 600` it; verify `tar -tzf` contains no `tokens.env`, `.env`, or `db`; record sha256 and size. No credential is copied, so the plan stays at standard depth. Restore is `tar -C /home/fluke/Vikunja -xzf <snapshot>`.
5. Generate `worklist.md` from the path list; assert 220 rows and 220 unique paths with `comm`.
6. Existing-check discovery: `npm run gates -- --list`; grep `scripts/` and `holonovel/scripts/` for `Files expected`, `derived`, `Session performance`, `performance`, `auto-accept`, and `label`; record why no existing check covers the planned additions.
7. Record decisions D1–D8 and the user's rulings; if any ruling changes scope, amend the program before stamping.

**Done bar.** Worklist 220/220; baseline `check:fast` and `check` green; harness tests and typecheck green; snapshot sha256 recorded; no source edit.

**Commit.** One planning commit with the program, worklist, and I0 artifacts. AAR ends `LOOP PAUSED` for I0 only.

### I1 — Specification and drift review

**Files.** `docs/plans/2026-11-29-unpushed-delta-review-i1/{plan.md,tasks.md,review.md,aar.md}`.

**Steps.**

1. Run `spec-review` in delta mode on the changed specification surfaces only (review the `origin/main..HEAD` diff, not the whole corpus): `spec/01-foundations.md`, `02-requirements.md`, `04-runtime.md`, `appendices-reference.md`, `appendices-fixtures.md`, `build-phase-map.md`, and `holonovel.md`. Score all eight dimensions; every finding gets `F-UD-S<n>`, `spec:line`, and a severity.
2. Run `drift-report` for each changed spec claim against the changed code and docs; record `doc:line → code:line` rows.
3. Run `npm run validate:sdd`, `npm run check-req-index`, and `npm run check-anchors`; record the tokens.
4. Reconcile each finding against `spec/audit/review-register.md`; do not write register rows yet — I5 owns dispositions.
5. Record the review cost (reads, time) and any unresolved claims as Unknowns.

**Done bar.** All 7 C1 paths covered; every finding has a predicate and severity; no source edit.

**Commit.** Review artifacts only.

### I2 — Server code review

**Files.** `docs/plans/2026-11-29-unpushed-delta-review-i2/{plan.md,tasks.md,review.md,aar.md}`.

**Steps.**

1. Run `code-review` in diff mode over the 17 `holonovel/src/**` paths and 19 `holonovel/testdata/**` paths, with the risk focus from C2.
2. Run the focused probes: `npx tsx holonovel/scripts/test-workflow.ts`, `npx tsx holonovel/scripts/test-ruleset-gates.ts`, `npx tsx holonovel/scripts/test-ruleset-nonovel.ts`, `npm --prefix holonovel run test:conformance`, `test:output-contracts`, `test:context`, `test:appendix-w`, and `test:golden-replay`.
3. For each finding, record `F-UD-C<n>`, `file:line`, reproduction or predicate, severity, and whether a test already covers the path.
4. Audit the generated/testdata files for determinism and schema drift; do not line-review generated JSON.
5. Record the review cost and Unknowns.

**Done bar.** All 36 C2 paths covered; every finding has a predicate; no source edit.

**Commit.** Review artifacts only.

### I3 — Tooling and package review

**Files.** `docs/plans/2026-11-29-unpushed-delta-review-i3/{plan.md,tasks.md,review.md,aar.md}`.

**Steps.**

1. Run `code-review` in diff mode over the 38 `holonovel/scripts/**` paths, 20 `scripts/**` paths, and `package.json`.
2. Run `test:script-tooling`, `test:spec-tooling`, `test:roadmap-export`, `check-script-discipline`, `check-script-quality`, `check-fixture-emitter`, `test:holosuite-mutation`, and `test:all`.
3. Review the seven C6 paths — `holonovel/AGENTS.md`, `holonovel/DECISIONS.md`, `holonovel/content/torre-nosferatu.json`, `holonovel/package.json`, `holonovel/package-lock.json`, `holonovel/server.json`, `holonovel/tool-definitions.json` — through `check-tool-surface`, `surface-budget`, `surface-replay`, `check-context-audit`, `check-tool-definitions-sync`, `check-starter-freshness`, `check-server-manifest`, `check-package-manifest`, `check-g7-attestation`, and `check-fingerprint-sync`.
4. Record findings as `F-UD-T<n>` with a command or `file:line` predicate; flag any gate whose pass message is not backed by a predicate.
5. Record the review cost and Unknowns.

**Done bar.** All 59 C3 paths plus 7 C6 paths covered; every finding has a predicate; no source edit.

**Commit.** Review artifacts only.

### I4 — Automation and plan-artifact review

**Files.** `docs/plans/2026-11-29-unpushed-delta-review-i4/{plan.md,tasks.md,review.md,aar.md}`.

**Steps.**

1. Review the four agent prompts, `docs/roadmap-automation.md`, and the root docs against the design and the observed run; use `drift-report` for claims that name a file, command, or count.
2. Deep-read the 26 C5 plan/AAR paths listed in §4. Inventory all 95 changed paths under `docs/plans`: 19 increment directories (57 plan/tasks/AAR paths) go through `check-loop-artifacts --json`; nine `evidence.json` sidecars are hash/schema-checked; the 29 `plan.cold`/report/note paths are classified, with the relevant ones in the 26-path deep set.
3. Check the 10 AARs for: terminal token, done-bar, performance section, planning-phase intervention, findings with dispositions, and scope adherence.
4. Check `spec/audit/**` for register cross-references, stale `Scheduled-roadmap` rows, and the P3 dispositions that should be P2.
5. Record findings as `F-UD-A<n>`; classify the five known process findings and any new ones.
6. Publish `findings.md`: the exact remediation manifest (path, test, commit, severity) that I5 will consume.
7. Record the review cost and Unknowns.

**Done bar.** All 10 C4 paths covered; all 95 `docs/plans` paths inventoried (19 directories gated, 9 evidence sidecars validated, 29 auxiliary paths classified) and 26 deep-read; all six audit paths checked for register integrity; every finding has a predicate; `findings.md` names the I5 edit set; no source edit.

**Commit.** Review artifacts only.

### I5 — Bounded remediation

**Files.** `docs/plans/2026-11-29-unpushed-delta-review-i5/{plan.md,tasks.md,aar.md}` plus the union of finding predicates. I5 is a dependent increment: it may not start until I4 publishes `findings.md`; its own plan is stamped from that manifest, and its `## Files expected` equals the manifest's union. If the manifest is empty, I5 is skipped.

**Steps.**

1. Build the findings ledger from I1–I4: ID, predicate, severity, proposed disposition, owner surface.
2. Fix every P0; for each, add a red test that fails on the current tree, then fix, then green.
3. Fix up to eight P1s; schedule the remainder on `ROADMAP.md` with a dated section (1–3 bullets and a `**Trigger:**`) and a matching `Scheduled-roadmap` register row.
4. Record P2 as bounded fixes or schedule; record P3 as `Closed-P3` with a reason; record a user-deferred finding under the register's `## Deferred-by-user` section with the user's words.
5. If a P0 requires a spec redesign or more than three P0 fixes, halt after the P0s. Before halting, record every undispositioned finding as `Scheduled-roadmap` against the follow-up plan's `ROADMAP.md` section (or `Deferred-by-user` with the user's words), so done-bar items 2 and 3 still hold; then leave the program `LOOP OPEN` naming that plan, and let I10 close with a scoped manual commit and no publish.
6. For any spec edit, run the full sequence in order: `assemble` → `validate --write-register` → `check-req-index --write` → `g7` → fingerprints → starter → `spec-propagate` → `check:fast`. A new REQ additionally updates the §5 section map, Appendix E, the coverage map, the test-name prefix, and the behavioral-config list; measure its body with `extractReqBodies` against the 800-byte cap before assembling.
7. Update `spec/audit/review-register.md`, `ROADMAP.md`, `CHANGELOG.md`, and the increment AAR.

**Done bar.** Every P0 fixed; every P1 fixed or scheduled; every P2/P3 dispositioned; `check:fast` green; `test:all` 60/60 if server code changed; or a documented halt with `LOOP OPEN` and a follow-up plan.

**Commit.** One commit per concern; a five-commit cap per session, otherwise split I5 into I5a/I5b.

### I6 — Derived-surface completeness

**Files.** `scripts/lib/derived-surfaces.ts` (new), `scripts/check-plan-blast-radius.ts` (new), `scripts/test-plan-blast-radius.ts` (new), `scripts/lib/gate-manifest.ts`, `package.json`, `AGENTS.md`, `.opencode/agents/aip-planner.md`, `.opencode/agents/aip-plan-reviewer.md`, `docs/roadmap-automation.md`; external `/home/fluke/Vikunja/harness/src/dispatch.ts` and its test.

**Steps.**

1. Confirm no existing checker covers Files-expected-vs-derived-surface; record the grep.
2. Implement the catalog: spec edits require `holonovel.md` and `spec/build-phase-map.md`; version bumps require the package/server/lock/index surfaces; fingerprint/g7/starter/register generators require their outputs; line shifts in `index.ts` require `holonovel/scripts/lib/holosuite-*.ts`.
3. Implement `check-plan-blast-radius.ts --plan <path> [--base <ref>] [--json] [--allow <path>]`, parsing `## Files expected` and `## Files excluded`; exit 0 pass, 1 finding, 2 fatal.
4. Add fixtures for complete, missing generated, missing anchor, explicit exclusion, and an unrelated untracked increment. Dry-run against all 19 unpushed plan directories, classify every flag as true defect or benign exclusion, and expect task 30, task 38 v1, and task 41 flagged; expect the other 16 clean.
5. Wire `test:plan-blast-radius` into fast and full; update the gate manifest and regenerate the `AGENTS.md` gate table; run `check-gate-table`.
6. Update the planner and reviewer prompts to run the checker and to name the anchor libraries in Files expected; wire the dispatcher to invoke the checker before the review phase.
7. Run harness tests and typecheck, `check:fast`, `check-script-discipline`, `check-script-quality`, and the new self-test.

**Done bar.** The dry run flags exactly the known omissions, no clean plan is rejected, every flag is classified, the self-test is green, and the gate is wired. If benign flags exceed two, keep the checker report-only and baseline the exceptions.

**Rollback.** Remove the manifest row and the three scripts; revert the prompt edits.

### I7 — Run ledger and performance report

**Files.** External: `/home/fluke/Vikunja/harness/src/dispatch.ts`, `src/report.ts` (new), `package.json`, `README.md`, `test/report.test.ts` (new). Repo: `docs/roadmap-automation.md`, `scripts/lib/aip-ledger.ts` (new), `scripts/test-aip-ledger.ts` (new), `package.json`, `docs/plans/2026-11-29-unpushed-delta-review-i7/performance.md`.

**Steps.**

1. Define the schema: program, card, increment, phase, attempt, timestamps, duration, worker, lease, base SHA, plan SHA, verdict, findings, gate, exit, commit, operator decisions. No tokens, prompts, or card text.
2. Append one JSONL record per phase to `state/<profile>/runs.jsonl`; keep the existing human comments unchanged.
3. Add `npm run report` to summarize per card and increment: phase medians, attempts, findings, interventions, gate outcomes.
4. Add the repo schema validator and fixtures; test a valid record, a missing field, a bad timestamp, and a secret-bearing field.
5. Write `performance.md` from the 2026-11-28 board record: the metric table, the phase medians, the intervention list, and the caveat that it is reconstructed.
6. Update `docs/roadmap-automation.md`: ledger location, schema, report command, retention, and the no-secrets rule.
7. Run harness `npm test` and typecheck; run `test:aip-ledger` and `check:fast`.

**Done bar.** A dry-run cycle writes a valid record; the report reproduces the 2026-11-28 metrics; no secret appears in the ledger; repo schema tests are green.

**Rollback.** Restore the harness snapshot; remove the repo validator and test.

### I8 — AAR performance fields and P2 reclassification

**Files.** `docs/plans/README.md`, `scripts/check-aar-performance.ts` (new), `scripts/test-aar-performance.ts` (new), `scripts/lib/gate-manifest.ts`, `package.json`, `AGENTS.md`, `spec/audit/review-register.md`, `ROADMAP.md` (only if a P1 remains), the ten 2026-11-28 AAR files (nine shipped increments plus the superseded v1 record), and the external `after-action-report` skill.

**Steps.**

1. Add a dedicated `## Session performance` section (stable title, no numbered collision with `## 5. What went right`) with: planning-phase interventions (count and one line each), claim→plan, plan→verdict, verdict→handoff durations, review verdicts/findings, implementation attempts, and gate outcomes.
2. Confirm whether `check-loop-artifacts` can enforce the fields without breaking legacy; extend it if it can, otherwise add `check-aar-performance.ts` with an explicit baseline of every AAR path present when I8 starts (I0–I4 included). Only increments committed after I8 require the fields. Wire the new check into fast and full if the baseline dry-run is clean. Dry-run over all 95 plan paths; no legacy failure.
3. Backfill the ten 2026-11-28 AAR files with a one-line `Planning-phase intervention:` count from the board record; the superseded v1 record says "not applicable."
4. Route the `after-action-report` skill change through `skill-improvement-loop`: version bump, SK record, no ad-hoc edit.
5. Reclassify the derived-surface finding from P3 to P2 and link it to I6; update any `Closed-P3` row that this supersedes.
6. If a P1 remains, add one `ROADMAP.md` section with 1–3 bullets and a `**Trigger:**`; add the matching register row; run `check-roadmap`, `check-registers`, and `check-traceability`.
7. Run `check:fast`, `test:aar-performance`, `check-gate-table`, and the full `check`.

**Done bar.** New AARs cannot close without the fields; legacy AARs pass via the baseline; the register shows the P2 resolution; no `LOOP OPEN` row remains.

### I9 — Auto-accept policy

**Files.** `docs/plans/2026-11-29-unpushed-delta-review-i9/{plan.md,tasks.md,aar.md}`, `docs/roadmap-automation.md`, external `profiles/holonovel.json` and dispatch tests if the pilot is approved.

**Steps.**

1. Present the policy choice: keep manual acceptance (and record the 70% target as not applicable to this program), or pilot one `v-build`/`blast-low` card with no `cp-` label.
2. If pilot: add the eligibility predicate to the profile/dispatch test; create a probe card, run the dispatcher in dry-run, and assert it selects and auto-accepts in simulation only.
3. Do not change any existing card's labels; do not enable live auto-accept.
4. Update the runbook with the eligibility rule, the sampled-audit requirement, and the rollback (relabel the card `v-manual`).
5. Record the user's ruling in the decision record and the increment AAR.

**Done bar.** The policy is recorded; the dry-run behaves as specified; no live card changed; the existing v-manual path is unchanged.

### I10 — Closeout

**Files.** `docs/plans/2026-11-29-unpushed-delta-review-close/{plan.md,tasks.md,aar.md}` and the program AAR.

**Steps.**

1. Run `npm run assemble && npm run check` un-piped; record 0 errors and the warning count.
2. Run `npm run check:fast` (expect `check:fast: PASS`, 52 fast gates), `test:all` (60/60), root and server typecheck, and harness `npm test` + typecheck.
3. Run `npm run test:plan-blast-radius`, `npm run test:aip-ledger`, `npm run test:aar-performance`, `check-loop-artifacts`, `check-registers`, `check-roadmap`, `check-traceability`, `check-gate-table`, `check-anchors`, `check-g7-attestation`, `check-fingerprint-sync`, `check-tool-surface`, `surface-budget`, `surface-replay`, `check-context-audit`, and `check-tool-definitions-sync`.
4. Run one fresh AIP dry-run cycle on a probe card; verify the ledger record, the report, and the derived-surface checker on a synthetic plan.
5. Write the program AAR; every finding must have a terminal disposition; end `LOOP PAUSED`, or `LOOP OPEN` naming the follow-up plan if I5 halted.
6. If the user authorized publication, run `npm run test:package-smoke` then `./scripts/push-pipeline.sh`; otherwise record the unpushed state and stop.

**Done bar.** All program done-bar items hold; the AAR ends `LOOP PAUSED`, or `LOOP OPEN` with the follow-up named; publication is either complete or explicitly deferred.

## 6. Finding policy

- **P0** — demonstrated wrong output, a failing gate, or a security/audit gap. Fix in I5; if more than three, halt after the P0s and open a follow-up.
- **P1** — a normative REQ is unevidenced and unscheduled. Fix or schedule with a dated ROADMAP section and register row.
- **P2** — an improvement preventing a demonstrated failure. Bound it; otherwise schedule.
- **P3** — informational with no demonstrated recurrence. `Closed-P3` with a one-line reason.
- **User-deferred** — a finding the user explicitly defers. `Deferred-by-user`, dated, with the user's words.

Every finding cites the predicate, not a gate message. A finding raised from a message alone is provisional until the predicate is confirmed. Every finding ID is unique and cross-referenced in the increment `review.md` and the register.

## 7. Blast radius

| Surface | Paths | Change | Rollback |
|---|---|---|---|
| Program/increment artifacts | `docs/plans/2026-11-29-*` | new | delete the directories |
| Spec and registers | `spec/audit/review-register.md`, `ROADMAP.md`, `CHANGELOG.md` | edit | git revert |
| Repo tooling | `scripts/check-plan-blast-radius.ts`, `scripts/lib/derived-surfaces.ts`, `scripts/test-plan-blast-radius.ts`, `scripts/check-aar-performance.ts`, `scripts/test-aar-performance.ts`, `scripts/lib/aip-ledger.ts`, `scripts/test-aip-ledger.ts`, `scripts/lib/gate-manifest.ts`, `package.json`, `AGENTS.md` | new/edit | remove the scripts and manifest rows |
| Remediation targets | the union of `findings.md` paths; each appears in I5's own `## Files expected` | edit | git revert per finding commit |
| Prompts and docs | `.opencode/agents/aip-planner.md`, `.opencode/agents/aip-plan-reviewer.md`, `docs/roadmap-automation.md`, `docs/plans/README.md`, `README.md`, `AGENTS.md` | edit | git revert |
| AAR backfill | nine `docs/plans/2026-11-28-*/aar.md` | edit | git revert |
| External harness | `/home/fluke/Vikunja/harness/{src,test,package.json,README.md,profiles}` | edit | restore the tar snapshot |
| External skill | `~/.config/opencode/skills/after-action-report` | edit via `skill-improvement-loop` | restore the prior skill version |
| Board | project 16 probe card only | create/delete | delete the probe; no existing card |
| Generated surfaces | `holonovel.md`, `spec/build-phase-map.md`, `holonovel/src/generated/*`, `holonovel/tool-definitions.json`, `holonovel/content/*.json`, `spec/audit/req-coverage.md`, `holonovel/DECISIONS.md`, `holonovel/AGENTS.md`, `holonovel/server.json`, `holonovel/package*.json` | regenerated only if a finding requires it | regenerate from the previous spec hash or git revert |

No file outside this table is an edit target. Review reads the 220 paths but does not modify them.

## 8. Risks and case-against

| Risk | Symptom | Guard | Likelihood |
|---|---|---|---|
| Review finds an unbounded P0/P1 set | I5 grows past one session | P0-first, P1 cap eight, schedule the rest, open a follow-up | medium |
| Derived-surface gate false-positives | clean plans rejected | dry-run all 19 unpushed plan directories, classify flags, explicit exclusions, report-only until clean | medium |
| External harness edit is unrecoverable | broken dispatch with no git backout | tar snapshot + sha256 before the first edit | low |
| AAR gate breaks legacy plans | red gate on untouched artifacts | baseline existing AARs; new fields only from 2026-11-29 | medium |
| Spec fix causes fingerprint/index drift | `check:fast` red after a prose edit | run the full regeneration sequence in one step | medium |
| Board probe mutates a real card | an existing card changes state | probe only; no existing card labels; dry-run only | low |
| **Case against doing this at all** | the tree is green and 30 commits wait; the review may cost more than the defects | cap the review budget and stop at the first clean pass per chunk | medium |

## 9. Verification

| Increment | Verification |
|---|---|
| I0 | `npm run check:fast` PASS (baseline 50); `npm run check` 0 errors; harness tests + typecheck; worklist 220/220; `scope.json` pinned |
| I1 | `spec-review` report; `drift-report` rows; `validate:sdd`, `check-req-index`, `check-anchors` |
| I2 | `code-review` report; `npx tsx holonovel/scripts/test-workflow.ts`, `test-ruleset-gates.ts`, `test-ruleset-nonovel.ts`; `test:conformance`, `test:output-contracts`, `test:context`, `test:appendix-w`, `test:golden-replay` |
| I3 | `code-review` report; script/spec tooling, roadmap export, script discipline/quality, fixture emitter, mutation, `test:all`; C6 freshness gates |
| I4 | `drift-report`; 19 increment directories through `check-loop-artifacts --json`; 9 evidence sidecars validated; 26 deep-read AARs; register cross-refs |
| I5 | red test per fix; `check:fast`; `test:all` for server edits; full regeneration for spec edits; `check-registers` |
| I6 | `test:plan-blast-radius`; dry-run against 19 plan directories; `check-script-discipline`; `check-gate-table` |
| I7 | harness `npm test` + typecheck; `test:aip-ledger`; report reproduces the 2026-11-28 metrics |
| I8 | `test:aar-performance`; backfilled AARs; `check-registers`; `check-roadmap` |
| I9 | dry-run probe; no live card; runbook review |
| I10 | full `check`; `check:fast`; `test:all`; `test:package-smoke` before publish; AAR `LOOP PAUSED`, or `LOOP OPEN` with the follow-up named |

## 10. Commit order and gates

1. I0 — program/worklist (planning only).
2. I1 — spec/drift review (review artifacts).
3. I2 — server review (review artifacts).
4. I3 — tooling review (review artifacts).
5. I4 — automation/plan review (review artifacts).
6. I5 — remediation (one commit per concern, five-commit cap).
7. I6 — derived-surface checker (one commit).
8. I7 — ledger and performance report (one or two commits).
9. I8 — AAR fields and P2 reclassification (one or two commits).
10. I9 — auto-accept policy (one commit, or docs-only if manual).
11. I10 — closeout (one commit) and optional publish.

Each commit passes `check:fast` before it lands. A commit that changes the spec or a generated surface additionally passes the full regeneration sequence and `check-fingerprint-sync`. The final commit passes full `check` and `test:all`.

Review increments I1–I4 may end `LOOP OPEN` because their findings are not yet disposed. They use a scoped manual commit with an explicit path list and record that choice in the AAR; `session:close` would refuse `LOOP OPEN` by design. I5 resolves every finding and ends `LOOP PAUSED`; the program close then uses `session:close` normally. If I5 halts, I10 uses the same scoped manual commit and records `LOOP OPEN`.

## 11. Open questions and rulings

1. **Scope.** All 30 unpushed commits, or only the 2026-11-28 automation run? Default: all 30.
2. **Auto-accept.** Simulated pilot, live pilot, or keep manual? Default: simulated pilot only.
3. **Publication.** Push at the end or leave unpushed? Default: leave unpushed until explicit authorization.
4. **P1 cap.** Eight fixes per remediation session is the default; if the review finds more, schedule the remainder. Say if you want a different cap.
5. **External harness.** Include the harness edits with a snapshot, or defer them to a separate program? Default: include.
