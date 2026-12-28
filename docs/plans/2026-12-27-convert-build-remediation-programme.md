Depth: standard · Changes how the software behaves: yes · Read time: ~8 min

## 1. What you asked for
*Did I get this right?*
You want the Convert and Build friction from recent ruleset sessions turned into one remediation programme: a detailed recommendation list and one plan split into independently reviewable increments covering every recommendation, reviewed once and fixed only for hard blockers or majors.

## 2. What changes for you
*Is this the change you expected?*
- Reusable commands for conversion, evidence, packaging, checks, and installation replace one-off scripts.
- Built packages install through the normal build path without editing records or copying files.
- After a reload, a running server picks up package content changes without restart and warns when a changed tool description needs one.
- Ordinary wording and dice defaults stop causing false failures, errors name the fix, and one command runs package checks.
- Package health reports per-tool quality; required package details are enforced; over-large groups fail when building and are flagged once installed.
- Conversion evidence uses a structured record; broken heading links, tables, and scanned-text confidence are caught earlier; guides distinguish source files from installed copies.
- Done means each of ten steps lands documented, with test failing first and passing after, checks green, and every recommendation and leftover closed.

## 3. Decisions I made for you
*Do any of these feel wrong?*
Rules: no commercial rulebook files in the repository; no network at run time; behavior changes need a failing test first and a green check; new numeric defaults need measured evidence.
1. **Reusable tools live in the repository; per-book inputs stay in the deployment pipeline.** *Rejected:* committing each book's converter and source. **Recommend: generic tools, inputs outside.**
2. **A built-in packaging command turns prepared package files into an installable package; no hand-editing package records or copying files by hand.** *Rejected:* hand-written packaging commands per package as the norm (dozens of edits, inconsistent installs). **Recommend: one trusted command, existing per-package commands preferred for new packages.**
3. **Reload refreshes changed package content, adds packages, and hides removed ones; a changed tool description warns that restart is needed.** *Rejected:* claiming every description change reloads live (a running server cannot safely swap tool behavior in place). **Recommend: refresh with a restart warning.**
4. **Packages declare how a tool is grouped, when it can be called, and whether it changes state; the server fills in the rest; over-ten groups fail at build and flag installed packages.** *Rejected:* requiring all eight details and rejecting one-tool groups. **Recommend: require three details, refuse over-ten at build, flag installed.**
5. **Fix wording checks where they run, add one combined check, and make errors name the remedy.** *Rejected:* more per-package wording workarounds and log reading. **Recommend: fix the check and add guidance.**
6. **Check heading links, tables, and scanned-text confidence by fixed rules; keep extraction advice as guidance.** *Rejected:* a guess-based check over item counts (benign over-capture; needs reference measurements). **Recommend: check what can be measured, guide the rest.**

## 4. What could go wrong
*[my homework]*
- **A new gate or rule breaks existing fixtures or host tools.** You would notice red fast-gate checks naming them. Guard: fixture corpus dry runs precede enforcement, tool-definition lint runs in acceptance, and fixtures are re-emitted in the same increment. Likelihood: medium.
- **Local PDF utilities may be missing.** You would notice a named missing-prerequisite error on first use. Guard: each subcommand checks mandatory utilities, optional PyMuPDF absence falls back to poppler, no new dependency. Likelihood: medium.
- **Reload leaves a stale tool description after a schema change.** You would notice the warning naming the slug and schema hash. Guard: response marks restart-required for schema changes while data-only changes are live. Likelihood: medium.
- **Case against doing this at all:** ten increments is tooling maintenance, not gameplay; some only aid future conversions. You would notice little change until the next rulebook is added. Guard: each increment is useful and removable; stop after any. Likelihood: medium.

## 5. What it costs
*[my homework]*
- Ten increments plus one programme-document commit — estimated; about 10–14 sessions.
- Seven increments add or amend requirements; no package-format fingerprint change — estimated.
- No new npm dependencies; local PDF utilities are detected at probe time with a named failure — known.
- Rollback: one revert per increment; all reversible — known; cost 1 each (no format migration).

## 6. What I need from you
*[my homework, yours to overrule]*
- **Approve the ten-increment series A–J and decisions 1–6.** Default: execute A–J in order, one commit each, stopping after any.

<!-- end decision brief -->

# Convert/Build remediation programme — 2026-12-27

**Done bar:** increments A–J each land as their own commit with local `plan.md`, `tasks.md`, and `aar.md` ending `LOOP PAUSED`; A–I each observe a named red test failing before the fix and passing after; each increment passes its acceptance and `npm run check:fast`; final tree passes `npm run check`, `npm --prefix holonovel run test:all`, `check-gate-table`, `check-registers`, `check-fixture-emitter`, `check-tool-definitions-sync`, `check-goal-evidence`; every recommendation R1, R1b, R2–R10 lands and residuals R11–R13 have terminal `Closed-P3` dispositions.

**Scope:** Holonovel's Convert tooling, durable-parts package emission/installation/reload, package and conversion gates, ruleset tool-quality reporting, package surface declarations, and operator runbooks. Repository tooling and server behavior only.

**Out of scope:** commercial rulebook content or per-book assets in git (synthetic fixtures under `holonovel/testdata/rulesets/` and `scripts/ruleset-builds/` are in scope); editing deployed Novels/rulesets; new npm dependencies; renaming existing deployed ruleset tools (`core_mechanic`, `lookup_*`); changing the package-format fingerprint or persisted Novel format.

**Pre-execution checks:** verify loose `docs/plans/*.md` is non-increment to `check-loop-artifacts`, the four fixture emitters accept `--out`/`--no-backup` and use the shared kit, and `check-ruleset-model.ts` retains `--report-only`; record in the programme record and stop/amend if false.

**Planning review:** one self-pass plus one independent cold pass, with at most one targeted re-review; unresolved non-blocking findings are recorded as deferred rather than re-run.

## Recommendation map

| # | Recommendation | Increment |
|---|---|---|
| R1 | Generic Convert probe/annotate/fidelity tooling and structured evidence record | A |
| R1b | Harden conversion-evidence verification against structured records and prose thresholds; provenance/justification | A, F |
| R2 | Built-in durable-parts emitter used by build-ruleset/update; no manual registry/inbox edits | B |
| R3 | Live ruleset reload action and live verification | C |
| R4 | Fix mutation-verb false positives; optional-dice rule; actionable diagnostics; single package check | D |
| R5 | Operator command map and source-vs-deployed guidance | E |
| R6 | Early anchor/cross-reference/table/OCR integrity checks; two-pass extraction guidance | F |
| R7 | Per-tool TDQS proxies for ruleset tools in `spec_health.ruleset_tool_quality` | G |
| R8 | Package surface declarations and group balance | H |
| R9 | End-to-end pipeline regression harness and structured build record | I |
| R10 | Preserve content boundary and fingerprint stability; final closeout | scope guardrail A–I; J |
| R11–R13 | Residual findings: R11 deployed package data rebuild after H (operator follow-up); R12 advisory naming/coherence polish; R13 retained wording cleanup | J (`Closed-P3` rows) |

## Evidence summary

All evidence is from the 2026-12-27 session review of FAPP (`ses_d7958894…`), Cyberpunk Red (`ses_e0955809…`), Nov 19 additions (`ses_e0ab2cb5…`), ThunderCats (`ses_f00594c2…`), and Robotech (`ses_ef6896e0…`, `ses_ef636517…`), plus repo reads.

- **R1/R1b —** each conversion wrote a bespoke converter/extractor/emitter (FAPP 166 tool calls/30 edits; Cyberpunk 375/96); repo has no `scripts/convert-*`; `check-conversion-evidence.ts` scans prose percentages and detects cross-converter only by keyword; REQ-452 already requires a structured G.5 record and justifies hand-authored records.
- **R2 —** `build-ruleset` handles intake/supplement staging; Cyberpunk hand-edited `ruleset-registry.json`/`build-intake.md`, FAPP copied package files into the deployed inbox; no built-in emitter exists for durable parts; REQ-421/557 define registry recipes; `holonovel/DECISIONS.md:1374-1399` forbids per-book assets in git.
- **R3 —** `manage_ruleset` has no `reload`; `scan()` runs at boot; sessions ended with restart required and 2 restarts/2 reconnects in `ses_e0ab2cb5…`.
- **R4 —** `tdqs.ts` strips only `<verb> no`; "persists nothing"/"install location" trip the gate; `test-ruleset-nonovel.ts` replay fails optional-`dice` roll tools without naming the fix; `check-ruleset-model.ts` has no remediation hints.
- **R5 —** sessions mixed `Holonovel` vs `Holonovel-deployed` and failed reads for conversion/replay scripts; runbooks name outcomes but not concrete commands.
- **R6 —** REQ-551 anchor/cross-reference checks are not enforced in `check-ruleset-model.ts`; Cyberpunk fixed 520 malformed anchors by hand; FAPP excluded two unreliable tables late; Robotech's Macross II cross-conversion was 0.0%; OCR confidence is not recorded.
- **R7 —** `ruleset_tool_quality` returns only `{conformant, non_conformant}` (`rulesets.ts:564-572`); REQ-552/T644 require per-tool proxies for every registered tool.
- **R8 —** `validateToolSchema` does not require `mutation_class` or check group counts (`rulesets.ts:370-415`); Appendix T.3 requires full declarations and an over-ten split; packages currently carry only group/phases.
- **R9 —** no harness runs a durable-parts fixture through emit→gates→install→registry→reload; no structured build record exists.

## Spec-change protocol

For every increment that adds or amends a requirement (A, B, C, D, F, H, I): write the REQ in canonical `**REQ-NNN — Title.**` form, one paragraph, body ≤800 characters including `_Check:_ TNNN`, ≤8 sentences; add its §5 section-table row, Appendix E row, Appendix F test row, and §5.2 coverage-map row where applicable; add builder-side REQs to `INTENDED_GAP_REQS` in `scripts/validate.ts` when strict audit reports bucket A; run `npm run assemble`, `npx tsx scripts/validate.ts --write-register`, `npx tsx scripts/check-req-index.ts --write`, then `npm run check:fast`; regenerate `contract-fingerprints.ts`, tool definitions, and audit baselines only when their gates report drift, listing every regenerated file in the commit. Record pre/post REQ counts and body lengths in the AAR. New test names begin `TNNN/REQ-NNN:`. No numeric default changes: 90%/70% fidelity, 200-character scan floor, and ten-tool group limit are inherited from Appendix G/T.3; any new default needs a measured-default record. One common rule applies to all increments: before enforcing a new check, run it report-only over repository fixtures and classify findings; stop and amend if a conformant fixture fails.

## Blast radius

| Area | Files |
|---|---|
| Convert tooling | `scripts/convert-source.ts` (new), `scripts/lib/convert-pdf.ts` (new), `scripts/test-convert-tooling.ts` (new), `holonovel/scripts/check-conversion-evidence.ts` |
| Package build | `scripts/emit-ruleset-package.mjs` (new), `scripts/lib/ruleset-package.mjs`, `scripts/lib/ruleset-registry.ts`, `scripts/lib/ruleset-build-kit.mjs`, `scripts/build-ruleset.ts`, `scripts/update.ts`, `scripts/update-rulesets.ts` |
| Server rulesets | `holonovel/src/rulesets.ts`, `holonovel/src/core/server-helpers.ts`, `holonovel/src/core/tdqs.ts`, `holonovel/src/tools/ruleset-packages.ts`, `holonovel/src/tools/ruleset-surface.ts`, `holonovel/src/tools/diagnostics.ts` |
| Gates/checks | `scripts/check-ruleset-package.ts`, `scripts/check-ruleset-model.ts`, `scripts/check-ruleset.ts` (new), `holonovel/scripts/check-conversion-evidence.ts` |
| Tests | `scripts/test-convert-tooling.ts` (new), `scripts/test-convert-build-pipeline.ts` (new), `holonovel/scripts/test-ruleset-reload.ts` (new), `holonovel/scripts/test-ruleset-gates.ts`, `holonovel/scripts/test-tool-definitions.ts`, `holonovel/scripts/test-ruleset-nonovel.ts`, `holonovel/scripts/test-fingerprints.ts`, `holonovel/scripts/test-update-workflow.ts`, `holonovel/scripts/test-selection.ts`, `holonovel/scripts/test-security.ts`, `holonovel/scripts/test-ruleset-surface-remediation.ts`, `holonovel/scripts/test-workflow.ts`, `holonovel/scripts/test-output-contracts.ts`, `scripts/test-spec-tooling.ts` |
| Fixtures | `holonovel/testdata/rulesets/{fixture,tin-lanterns,captain-proton,court-intrigue}/{manifest.json,tools.json}`, `scripts/ruleset-builds/{fixture,tin-lanterns,captain-proton,court-intrigue}/build-package.mjs` (re-run through the shared kit; edit only if a fixture emits without the kit) |
| Validation | `scripts/validate.ts` |
| Spec | `spec/02-requirements.md`, `spec/03-build.md` (§6.2 only), `spec/appendices-reference.md`, `spec/appendices-runbooks.md`, `holonovel.md` |
| Registers/generated | `holonovel/DECISIONS.md`, `spec/audit/req-coverage.md`, `spec/audit/review-register.md`, `spec/audit/{branch-coverage-baseline,evidence-linkage-baseline,tool-surface-baseline,tool-surface-replay}.json` (conditional), `holonovel/src/generated/contract-fingerprints.ts` (conditional), `holonovel/tool-definitions.json`, `holonovel/tool-surface-registry.json`, `holonovel/AGENTS.md`, `AGENTS.md`, `README.md`, `CHANGELOG.md` |
| Tooling/programme | `scripts/lib/gate-manifest.ts`, `package.json`, `holonovel/package.json`, `docs/plans/2026-12-27-convert-build-remediation-programme.md` (new) |

## Increments

### A — Convert tooling and structured conversion evidence

**Goal:** add a generic `convert-source` entry point (`probe`, `annotate`, `fidelity`) for PDFs and harden `check-conversion-evidence` to verify a structured record instead of prose percentages. `probe` detects hidden text layers, columns, tables, encryption, scan/OCR need, and TOC/bookmarks; mandatory utilities are `pdftotext`, `pdftohtml`, `pdfinfo` (OCR path also `pdftoppm` and `tesseract`), each checked in fixed order and a missing mandatory utility exits 1 naming it, while absent optional PyMuPDF falls back to poppler and records bookmarks unavailable; `annotate` writes ATX Markdown with page comments, unique anchors via the server's `holonovel/src/core/anchors.ts` derivation, front-matter exclusion, and table candidates without changing the source; `fidelity` computes order-insensitive content fidelity, separate reading-order, and OCR confidence, records supplied cross-converter comparisons/artifact dispositions or a single-converter justification, and emits the Appendix G.5 record with provenance (hand-authored requires justification) and `source_workflow`. The checker rejects unknown flags, requires `--strict` for failing exit, reads `--record` (replacing DECISIONS) or DECISIONS fallback (table rows plus a defined Phase-1 trial row), validates required fields/types/non-empty arrays, and treats reading-order/threshold prose correctly. Read-only classification: new REQ-670 (Source conversion tooling, `_Check:_ T825`) in §5.2; amends Appendix G.3/G.5/G.6 and V.2; tests T825 in `scripts/test-convert-tooling.ts` and T542 in `holonovel/scripts/test-ruleset-gates.ts`; missing prerequisites fail named. **Red:** helpers/types/record validation absent; T542 invalid/unknown-flag cases fail. **Acceptance:** `test-convert-tooling`, `test:ruleset-gates`, `check:fast`. **Rollback 1; size L.**

### B — Built-in durable-parts package emitter and build entry points

**Goal:** `build-ruleset` and `update` accept durable parts directories (`index/model/tools/resources/prompts` + `ruleset.json`) and emit, gate, install, and record recipes through one built-in emitter; no manual registry edits or inbox copies. `ruleset.json` schema: required `name`; optional `source_license`, `creator`, `attribution`, `source_workflow` (convert/markdown), `converted_source` (relative, sets convert, conflict/missing fails), `converter`, `built_at`; unknown keys fail. The emitter is pure when spawned with `--staged` by `runRebuildWithGates` (which owns the staged gate loop and returns per-gate results plus content hash/counts); direct invocation runs the gates and removes output on failure. Supplements overlay refreshed/resolved base parts (committed emitter emission first, then durable parts, then frozen snapshot), copy `converted_source`, and record base/supplement/result hashes; committed emitters keep precedence for new packages and get metadata applied to staging before gates. `loadRegistry` validates entries while accepting legacy shapes; `update` uses one pass over installed packages and registry supplements with deferral for missing installed base, stale/unavailable/no-hash/none drift, and repairs missing-entry registry shapes. New REQ-671 (Durable-parts package emission, `_Check:_ T826`) in §5.18; amend REQ-563 gate ownership; tests T463/T499/T650 in `test-fingerprints.ts` and `test-update-workflow.ts`; `OK`/failed emitter and fixture cases. **Red:** built-in, metadata, drift, repair cases fail today. **Acceptance:** `test:fingerprints`, `test:update-workflow`, `test:ruleset-gates`, `check:fast`. **Rollback 1; size M.**

### C — Ruleset reload action and live verification

**Goal:** `manage_ruleset (action: reload)` rescans the install directory without restart: classifies slugs into disjoint sets `added`, `re_added`, `changed`, `unchanged`, and `removed` (plus a separate `errors` list for rejected slugs, which are removed from `installed` and not in those five sets) against pre-scan snapshots; verifies content hashes for added/re-added/changed slugs; per class: `added` registers tools and resources with no restart; `re_added` with the same tool digest restores tool visibility and registers resources with no restart (handlers still exist in the transport, hidden only by the installed-set filter); `re_added` with a changed tool digest registers nothing, keeps tools hidden, refreshes resources, and appears in `restart_required` (a restart registers fresh tools); `changed` with the same tool digest refreshes data and resources, keeps tool visibility/handlers, and needs no restart; `changed` with a changed tool digest refreshes resources, keeps existing tool handlers/visibility, and appears in `restart_required`; `removed` deregisters resources and hides tools with no restart; `unchanged` changes nothing (tools, resources, hydration retained, no restart); `errors` removes the slug from `installed`, clears hydration/load failures/parser state, deregisters resources, and hides tools, reporting the reason; audits the reload. New REQ-672 (Ruleset reload operation, `_Check:_ T827`) in §5.18 with rationale that §5.17's package-format fingerprint stays untouched; update `manage_ruleset` schema/description and `tool-surface-registry.json`; tests T827 in new `holonovel/scripts/test-ruleset-reload.ts` covering live add, unchanged retention, changed hash refresh, corrupt rejection, remove/re-add restart warning, audit; wire `test:ruleset-reload` gate. **Red:** reload action rejected today. **Acceptance:** `test:ruleset-reload`, `test:ruleset-nonovel`, `check-tool-surface`, `check-tool-definitions-sync`, `check:fast`. **Rollback 1; size M.**

### D — Gate truthfulness, roll-tool rule, and actionable diagnostics

**Goal:** fix mutation-verb false positives at the detector (negation/semicolon-clause handling, listed descriptive compounds, `makes/mutates` change predicates, sentence-scoped read-only contradictions), add the optional-`dice` default-dice model rule, and make every package-gate failure name its remedy. Add `scripts/check-ruleset.ts` (`<package-dir>`; forwards failing gate output and runs the three package checks) and `npm run ruleset:check`. Amend REQ-553 body (≤800 with `_Check:_ T645`) and add REQ-559a (Roll-tool default dice, `_Check:_ T652`) in §5.3; update V.1; extend T645/T648/T652/T653 tests/rows. Report-only dry run over repository fixtures before enforcing; stop/amend on unexpected findings. **Red:** negation/compound/optional-dice/fix-hint cases fail today, guard cases stay green. **Acceptance:** `test-tool-definitions`, `test:ruleset-gates`, `test:ruleset-nonovel`, `ruleset:check` fixture, `tool-definitions-lint`, `check:fast`. **Rollback 1; size M.**

### E — Operator command map and source-vs-deployed guidance

**Goal:** make canonical Convert/Build commands discoverable in Appendix V.1/V.2/V.7, `AGENTS.md`, `holonovel/AGENTS.md`, and the `manage_ruleset` description: consolidated command tables, source-vs-deployed note, recovery lines, reload-before-restart guidance. Extend T464 with flag-independent assertions on headings/keywords (not exact syntax). **Red:** T464 assertions fail before edits. **Acceptance:** `test:spec-tooling`, `check-tool-definitions-sync`, `tool-definitions-lint`, `validate-readme`, `check:fast`. **Rollback 1; size S.**

### F — Anchor, table, OCR, and cross-reference integrity

**Goal:** enforce REQ-551 structurally in `check-ruleset-model` and tighten conversion-evidence checks before install while keeping conversion field population in A. Model gate: add `--source` via shared args parser; require every model entry `source_anchor` resolves to an index entry, every declared `references`/`cross_refs` id closes against the index; with `--source` resolve index/model anchors to source headings using server `deriveAnchor` (collision-safe); converted package without `--source` fails, non-converted without `--source` warns, non-converted with `--source` checks source. Checker: enforce OCR confidence/chars, cross-converter disagreement dispositions, and table record exclusion rule (excluded+unregistered passes; excluded+registered fails); `--record` precedence over DECISIONS; hand-authored justification. Wire `--source`/`--record` forwarding into `ruleset:check` and build-kit source flag; amend REQ-551 timing/acceptance to handoff/installation and G.3/G.5 table/OCR rules; update V.1/V.2 including two-pass extraction guidance and combined check flags; extend T638/T542 tests with converted fixture, missing-source, missing-anchor, open cross-ref, excluded/registered table, OCR cases. Pre-enforcement corpus inventory over fixtures. **Red:** T638/T542 new cases fail today. **Acceptance:** `test:ruleset-gates`, `test-convert-tooling` regression, `test:fingerprints`, `check:fast`. **Rollback 1; size M.**

### G — Per-tool TDQS proxies for ruleset tools

**Goal:** `spec_health.ruleset_tool_quality` reports per-tool TDQS proxies, scores, tier, hard-gate defects, aggregate mean/min/description tier, `below_passing`, per-package breakdown, and load errors, computed from installed package declarations without hydration; keep existing `conformant`/`non_conformant` semantics and host-scoped `spec_health.tdqs` separate. Malformed `tools.json` surfaces as one load-error alert; existing tool-quality alerts stay distinct. Tests extend T644/T646 in `test-tool-definitions.ts` and T651 in `test-ruleset-nonovel.ts` with conformant fixture plus test-only weak fixture and malformed package. **Red:** payload lacks per-tool proxies. **Acceptance:** `test-tool-definitions`, `test:ruleset-nonovel`, `check:fast`. **Rollback 1; size M.**

### H — Package surface declarations and group balance

**Goal:** package tools declare `group`, `phases`, and `mutation_class` (`read` for lookup/search/info/roll/table, `write` for create); host derives `entry:false`, `ruleset:slug`, and empty preconditions/successors/edges and rejects non-default explicit values; over-ten group refused by package gate, host flags installed packages without blocking load; legacy packages missing the field still load and are flagged. Add schema fields/types and `validateToolSchema(schema, slug?)` call-site updates (hydrate, declared validation, `check-ruleset-package`, `update.ts`, legacy migration alert-only); remove hydrated-only assumptions in alert reporting; clear removed package load failures. Add REQ-673 in §5.3 (`_Check:_ T828`) and amend REQ-563/567/578 and Appendix T.3 declaration/surface/generated paragraphs: the one-entry-per-group rule binds host actions, package extension groups are out of scope (host-only for now), the under-two merge rule binds host proxies only while packages permit groups below two tools and refuse over ten, and package tools derive `entry:false`/`ruleset`/empty preconditions/successors/edges; author `mutation_class` in the shared kit `surfaceFor` (durable parts declare it in their tools) and re-emit the four fixtures; record compatibility decision in `holonovel/DECISIONS.md`; update all listed conformant test fixtures and re-emit the four fixture packages; extend T648/T660/T671/T828 tests including legacy load, over-ten, removal alert, non-hydrated alert. **Red:** missing-field/over-ten/legacy-alert cases fail. **Acceptance:** `test:ruleset-gates`, `test:tool-definitions`, `test:ruleset-nonovel`, `test:fingerprints`, `test:update-workflow`, `test:all` (changed harnesses), `check-fixture-emitter`, `check:fast`. **Rollback 1; size M.**

### I — Pipeline regression harness and build-attempt record

**Goal:** implement REQ-671's build-attempt requirement by appending a structured line to `<dataDir>/build-jobs.jsonl` per emit attempt from both `build-ruleset` and `update` (shared helper in `ruleset-registry.ts`), using a schema documented in Increment I's local plan and Appendix V.1: `schema_version:1`, `outcome: ok|failed`, `slug`, `recipe: [{path, role}]`, `source_hash` (per-source part hash, directory hash, or literal `missing`), `content_hash` (string or null), `package_format` (string), `counts: {index, tools, collections}` (collections sums object-valued model keys excluding `info`, `creation`, `parser_verbs`, `prompt_inputs`), `gates: [{name, status: pass|fail, defect?}]`, `converter` (object or null), `reason` (string or null), `recorded_at`; success, gate-failure, and emitter-failure variants are defined. Add `scripts/test-convert-build-pipeline.ts`: start an empty server, emit/install through `build-ruleset`, reload and assert the package becomes callable, assert success/gate-failure/emitter-failure/`parser_verbs` records, update rebuild record, and defective emit leaves prior package unchanged. Amend REQ-671 body to include the build-record clause (≤800 incl `_Check:_ T826`); add gate `test:convert-build-pipeline` and V.1 note. **Red:** record assertions and updated-emit record fail before writer. **Acceptance:** `test:convert-build-pipeline`, `test-fingerprints`, `check:fast`. **Rollback 1; size S.**

### J — Final verification and closeout

**Goal:** verify the whole programme and close the register. Write J's local plan/tasks/draft AAR, review-register Resolved entry mapping R1, R1b, R2–R10 with evidence plus `Closed-P3` rows (deployed package data rebuild, advisory naming/coherence, retained sanitizer), and CHANGELOG entry; run `npm run status`, `check`, `check:fast`, `test:all`, `check-gate-table`, `check-registers`, `check-loop-artifacts`, `check-fixture-emitter`, `check-tool-definitions-sync`, `check-goal-evidence`; fix any failure and finalize AAR ending `LOOP PAUSED`. **Acceptance:** all commands exit 0 with no untracked files outside the local store. **Rollback 1; size S.**

## Execution order

Commit the programme document first, then A → B → C → D → E → F → G → H → I → J, each as its own commit after its local increment record and AAR. Stop after any increment. Waves: A–C usable Convert/emit/reload; D–F gate truth and integrity; G–J reporting, declarations, integration, closeout. Per-increment Acceptance lines are authoritative; the review loop is capped at one self-pass, one cold pass, and one targeted re-review, with non-blocking findings recorded as deferred.
