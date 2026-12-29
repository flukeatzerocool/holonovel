Depth: standard · Changes how the software behaves: yes · Read time: ~6 min

## 1. What you asked for
*Did I get this right?*
You want the defects exposed by the Cyberpunk RED and Mothership evaluation turned into one executable plan, split into independently reviewable increments, covering conversion layout and quality checking, table extraction, search quality, build coverage, harness isolation, and the evaluation method.

## 2. What changes for you
*Is this the change you expected?*
- Converted two-column books keep column order; form fields are no longer mistaken for front matter and table headers no longer become chapter headings.
- Tables become real Markdown tables; conversion quality is reported per content category from a representative sample, with page-by-page troubleshooting detail instead of crashes or blanket refusals.
- Large books no longer run out of memory during quality checks; repeated inspections reuse earlier extraction work.
- Ruleset search ranks relevant entries reliably and returns more compact results.
- Combined rulebooks get unique heading links, and build jobs report how much of the source was represented.
- Nested ruleset test runs stop inheriting an outer install directory, and the evaluation method is written down for repeatable blind comparisons.

## 3. Decisions I made for you
*Do any of these feel wrong?*
Standing rulings applied: no commercial rulebook content or per-book assets in the repository; no new runtime dependencies; behavior changes start with a failing test; new numeric quality defaults require measured evidence; one commit per increment.
1. **Conversion quality is checked on a representative sample of content categories, not on every page.** *Rejected:* failing a whole book because one non-sampled page is low. Why: the specification defines a representative sample and category rates; full per-page numbers remain available as troubleshooting detail. **Recommend: sampled pass/fail plus full detail.**
2. **Search returns the same information in the same shape, only better ordered and shorter.** *Rejected:* an external vector index or a response-shape change in this programme. Why: deterministic, offline, and low-risk; the observed misses are ordering failures on entries already present. **Recommend: rank by query terms and rule fields, with shorter output.**
3. **Coverage is reported first; a pass/fail cutoff waits for a baseline.** *Rejected:* inventing a percentage threshold before measuring repository fixtures. Why: truthful checks require measured evidence; silent omissions become visible first, then an evidence-backed cutoff can be scheduled. **Recommend: report in build jobs and package checks now.**
4. **Combined books get unique heading links prefixed by the book label.** *Rejected:* relying on automatic collision suffixes or renaming only in the model. Why: both books share heading names and links must resolve unambiguously in one converted source. **Recommend: an explicit combine step that prefixes heading links.**

## 4. What could go wrong
*[my homework]*
- **Changing conversion output breaks existing fixture expectations.** You would notice the conversion tooling tests failing on anchor or heading assertions. Guard: update fixtures alongside behavior, dry-run the new checks over repository fixtures, and keep legacy single-file annotation unchanged unless the defect fixtures require otherwise. Likelihood: medium.
- **Search ranking changes shift results used by existing badges and tests.** You would notice package replay or badge-scope assertions failing. Guard: preserve badge filtering and deterministic tie-breaking, add golden queries before changing weights, and assert both old and new query sets. Likelihood: medium.
- **A coverage report produces noisy numbers on prose-heavy books.** You would notice high uncovered-anchor counts with no actionable signal. Guard: start report-only, classify fixture findings, and defer any threshold until measured evidence is recorded. Likelihood: medium.
- **Case against doing this at all:** this is tooling maintenance and many increments add no immediate gameplay; the original failures came from two unusually complex commercial layouts. Guard: every increment is independently useful and revertible; stop after any increment. Likelihood: medium.

## 5. What it costs
*[my homework]*
- Six increments plus one programme-document commit — estimated; roughly 6–9 sessions.
- Several increments amend or add requirements; no package-format fingerprint change expected — estimated.
- No new npm dependencies; PyMuPDF remains optional with poppler fallback — known.
- Rollback: one revert per increment; all reversible — known; cost 1 each (no format migration or destructive state change).

## 6. What I need from you
*[my homework, yours to overrule]*
- **Approve the six-increment series A–F and decisions 1–4.** Default: execute A–F in order, one commit each, stopping after any increment.

<!-- end decision brief -->

# Convert/Build remediation programme II — 2026-12-29

**Done bar:** increments A–F each land as their own commit with local `plan.md`, `tasks.md`, and `aar.md` ending `LOOP PAUSED`; each behavior-changing increment observes its named red test failing before the fix and passing after; each increment passes its acceptance and `npm run check:fast`; the final tree passes `npm run check`, `npm --prefix holonovel run test:all`, `npm run check-registers`, `npm run check-fixture-emitter`, `npm run check-tool-definitions-sync`, `npm run check-gate-table`, and `npm run check-goal-evidence`; every recommendation `CBR2-R1`–`CBR2-R14` has an owning increment and terminal disposition.

**Scope:** `scripts/lib/convert-pdf.ts`, `scripts/lib/front-matter.ts`, `scripts/convert-source.ts`, `scripts/check-ruleset-model.ts`, coverage reporting in build records, ruleset search ranking in the host, multi-book source combination, nested-harness isolation, synthetic regression fixtures, and the evaluation protocol document. No commercial PDFs or converted rulebook passes enter the repository.

**Out of scope:** changing package-format or Novel-format fingerprints; new npm dependencies; deployed data; editing the earlier 2026-12-27 programme or its completed increments; changing the 90%/70% fidelity thresholds; gate-table restructuring.

**Pre-execution checks:** run `npm run status` and `npm run check:fast` and report the baseline; verify REQ-674, REQ-675, T829, and T830 are still free; grep existing gates/tests for an existing coverage or search-ranking check and extend rather than duplicate; record the baseline in the programme record and stop/amend if a named file or symbol has moved.

## Recommendation map

| # | Recommendation | Increment |
|---|---|---|
| CBR2-R1 | Column-aware text grouping, font-based headings, TOC-assisted structure | A |
| CBR2-R2 | Bounded front-matter exclusion without sticky page drops | A |
| CBR2-R3 | Table detection parity between probe/annotate and real Markdown table output | B |
| CBR2-R4 | Fidelity sampling/metric alignment with G.2/G.5, separate table metric, diagnostics sidecar | B |
| CBR2-R5 | Replace quadratic reading-order LCS; block-based linear-space scoring | C |
| CBR2-R6 | Cache PDF extraction across probe/annotate/fidelity; measured speed record | C |
| CBR2-R7 | Real second-converter comparison for sample pages | C |
| CBR2-R8 | Tokenized, stopword-filtered, field-weighted ruleset search; compact output | D |
| CBR2-R9 | Golden retrieval queries (recall@k/MRR) in both ruleset search surfaces | D |
| CBR2-R10 | Namespaced anchors for multi-book combined sources; duplicate-anchor gate | E |
| CBR2-R11 | Source-anchor coverage reporting in build records and package checks | E |
| CBR2-R12 | Nested harness clears inherited ruleset dirs; hermetic test env | E |
| CBR2-R13 | Blind/holdout evaluation protocol, synthetic template, instrumentation guidance | F |
| CBR2-R14 | Final regression pass, registers, measured defaults if any, closeout | F |

## Evidence summary

All evidence is from the 2026-12-29 Cyberpunk RED/Mothership evaluation at `/tmp/opencode/holonovel-ruleset-eval-2026-12-29` and repository reads.

- **CBR2-R1/CBR2-R2 —** `parseXmlStructure` merges same-y items across columns (`scripts/lib/convert-pdf.ts:192-198`); `headingLevelFor` accepts any short all-caps line (`:466-475`); `isColophonHeading` matches `credits?` anywhere (`scripts/lib/front-matter.ts:10`) and `renderAnnotatedMarkdown` uses sticky `skipping` (`scripts/lib/convert-pdf.ts:514-528`), dropping PSG p. 6 starting-credit rules and parts of pp. 4–5.
- **CBR2-R3 —** `probe` found 439/60/83 table candidates on layout text (`scripts/lib/convert-pdf.ts:410-430`) while `annotate` found 0 on XML lines (`:276-339, :506`). Pipe-table rendering already exists (`renderAnnotatedMarkdown`/`renderMarkdownTable`, `:482-491, :506-535`); the defect is detector parity, not a missing renderer.
- **CBR2-R4 —** `contentFidelity` compares `pdftotext -layout` against `pdftohtml`-derived Markdown (`:757-776`), switches metric branches (`:611-617`), emits every page as a row (`:769-779`), and the validator gates every row (`:926-934`); all three fidelity records were refused.
- **CBR2-R5 —** `readingOrderScore` allocates a full source×converted DP matrix (`:627-642`) and is called over the whole book (`:789`); CPR's ~38k×27k lines (~1.02B cells) OOM at Node's default heap.
- **CBR2-R6 —** CPR probe took 114.1s because probe/annotate/fidelity each repeat full-document poppler/XML extraction (`:407-434`, `:548-558`, `:757-760`); same evaluation run measured CPR annotate at 55.8s (source: `/tmp/opencode/holonovel-ruleset-eval-2026-12-29/records/stage1-analysis.json`).
- **CBR2-R7 —** `convert-source fidelity` only records supplied comparisons or a free-text single-converter justification (`scripts/convert-source.ts` fidelity flags; `scripts/lib/convert-pdf.ts:793-796`); independent PyMuPDF cross-check showed CPR audit pages below 0.9 overlap and WOM p. 22 at 0.398.
- **CBR2-R8/CBR2-R9 —** `RulesetsManager.search` scores exact substring plus whitespace terms with no tokenization, stopwords, IDF, or field boosts (`holonovel/src/rulesets.ts:1252-1269`); all four Mothership zero-credit misses had relevant index entries present (`psg-saves`, `psg-death-table`, `psg-exhaustion`, `wom-when-to-roll`). `manage_ruleset (action: search)` is handled in `holonovel/src/tools/ruleset-packages.ts:123-166` and package `search_rules` in `holonovel/src/tools/ruleset-surface.ts:304-319`; both pretty-print full JSON and call search twice for total (package `countReport` path and host limits).
- **CBR2-R10/CBR2-R11 —** multi-book extraction report flags duplicate anchors across PSG/WOM (`content-warning`, `safety-instructions`, `violent-encounters`); coverage was 64/~2699 CPR anchors and 79/564 Mothership anchors with no gate or build-record accounting.
- **CBR2-R12 —** `test-ruleset-nonovel.ts` `bootEnv()` clears `TTRPG_NOVEL` and `TTRPG_RULESETS` but not `TTRPG_RULESET_DIRS` (`holonovel/scripts/test-ruleset-nonovel.ts:305-309`), causing nested replay to scan the outer install dir.
- **CBR2-R13/CBR2-R14 —** the builder was allowed to read the question bank (`cpr-13` contamination wording); the pre-registered bank had an error (Extreme Humanity Loss DV15 vs PDF DV17); extraction wall time/tokens were not instrumented; judge checked retrieved text against the bank rather than independently against PDFs.

## Spec-change protocol

For every increment that adds or amends a requirement (A–E):

- write/amend the REQ in canonical `**REQ-NNN — Title.**` form, one paragraph, body ≤800 characters including `_Check:_ TNNN`, ≤8 sentences, no tables/bullets;
- update the §5 section map row, Appendix E manifest row, Appendix F test row, §5.2 coverage-map row where applicable, and `INTENDED_GAP_REQS` in `scripts/validate.ts` when strict coverage reports bucket A;
- add tests named `TNNN/REQ-NNN: ...` under the owning existing harness; no new gate script unless existing-check discovery proves none fits;
- run `npm run assemble`, `npx tsx scripts/validate.ts --write-register`, `npx tsx scripts/check-req-index.ts --write`, and `npm run check:fast`; regenerate `contract-fingerprints.ts`, tool definitions, surface registry, or baselines only when their gates report drift, listing every regenerated file in the commit;
- new requirement IDs in this plan: **REQ-674** (Ruleset index search ranking, §5.3, `_Check:_ T829`) and **REQ-675** (Extraction coverage accounting, §5.2, `_Check:_ T830`); amend **REQ-452, REQ-551, REQ-558, REQ-562, REQ-670**; amend Appendix G.2/G.3/G.5/G.6 and V.1/V.2;
- no numeric default changes: 90%/70% fidelity, 200-character scan floor, and existing budgets are inherited; any new threshold needs a measured-default record in `holonovel/DECISIONS.md` and `CHANGELOG.md`;
- pre-enforcement dry run: before wiring a new failing check, run it report-only over repository fixtures and classify findings; stop and amend if a conformant fixture fails.

## Blast radius

| Area | Files |
|---|---|
| Convert tooling | `scripts/lib/convert-pdf.ts`, `scripts/lib/front-matter.ts`, `scripts/convert-source.ts`, `scripts/test-convert-tooling.ts` |
| Conversion evidence | `holonovel/scripts/check-conversion-evidence.ts`, `scripts/lib/convert-pdf.ts` |
| Ruleset search | `holonovel/src/core/ruleset-search.ts` (new), `holonovel/src/rulesets.ts`, `holonovel/src/tools/ruleset-surface.ts`, `holonovel/src/tools/ruleset-packages.ts`, `holonovel/scripts/test-ruleset-nonovel.ts` |
| Build coverage / anchors | `scripts/lib/ruleset-coverage.ts` (new), `scripts/check-ruleset-model.ts`, `scripts/check-ruleset.ts`, `scripts/lib/ruleset-registry.ts`, `scripts/build-ruleset.ts`, `scripts/update.ts`, `holonovel/scripts/test-ruleset-gates.ts`, `scripts/test-convert-build-pipeline.ts` |
| Validation | `scripts/validate.ts` |
| Spec / registers | `spec/02-requirements.md`, `spec/appendices-reference.md`, `spec/appendices-runbooks.md`, `holonovel.md`, `holonovel/DECISIONS.md`, `spec/audit/req-coverage.md`, `spec/audit/review-register.md`, `ROADMAP.md` (only if any `Scheduled-roadmap` residual), `CHANGELOG.md` |
| Canonical command maps | `AGENTS.md`, `holonovel/AGENTS.md` (update Convert/Build command map for `convert-source combine` and evaluation doc reference) |
| Generated (conditional on gate drift) | `holonovel/src/generated/contract-fingerprints.ts`, `holonovel/tool-definitions.json`, `holonovel/tool-surface-registry.json`, `README.md` |
| Evaluation docs | `docs/ruleset-evaluation.md` (new), `docs/ruleset-evaluation-template.json` (new synthetic, license-free blind/holdout question-bank template) |
| Increment records (local, git-ignored) | `.holonovel-state/plans/2026-12-29-convert-build-remediation-ii-{a,b,c,d,e,f}/{plan.md,tasks.md,aar.md}` |

## Increments

### A — Convert layout, headings, and front-matter correctness

**Goal:** make `annotate` preserve multi-column reading order and stop false front-matter/heading classification. `parseXmlStructure` groups text into column bands using x-coordinates/whitespace, keeps full-width elements separate, and emits lines column-by-column; `headingLevelFor` requires font-size/weight hierarchy (or TOC bookmark confirmation) and rejects short all-caps table/form labels; `isColophonHeading` becomes a bounded front-matter-zone classifier (`scripts/lib/front-matter.ts`) that uses TOC bookmarks/first chapter boundary, never sticks `skipping` across pages, and never drops body rules pages that merely contain a `CREDITS` field or heading mid-page. `annotate` records excluded page ranges as explicit comments/disposition and resets state per page. Add CBR2-R1/CBR2-R2 fixtures to `scripts/test-convert-tooling.ts`: two-column page with same-y lines, sheet with `CREDITS` field, rules page headed `CREDITS` kept, `CONDITIONS` heading kept, all-caps table headers not promoted to headings. Amend REQ-562 and REQ-670, Appendix G.3, T655/T825. **Red:** column interleaving, dropped rules page, and false heading fixtures fail today. **Acceptance:** `npm run test:convert-tooling`, `npm run test:ruleset-gates` (T655/T542 touches), `npm run check:fast`. **Rollback 1; size L.**

### B — Convert tables and fidelity-record alignment

**Goal:** close table-detector parity and make fidelity evidence match Appendix G.2/G.5. The existing `detectTableRunsInLines`/`renderMarkdownTable` code (`scripts/lib/convert-pdf.ts:299-339, 482-491, 506-535`) is reused, not duplicated: fix the detector so `annotate`'s XML line grouping preserves column separations (or feeds layout/coordinate-aware lines) and returns the same candidate set as `probe`, with optional PyMuPDF table signal when available and poppler fallback; add continuation-header/multi-page table reassembly. Keep Markdown pipe-table output and add fixtures proving parity. `buildConversionRecord` emits the Appendix G.2 sample set in `pages` (Phase-1 trial row plus representative content-type rows) instead of every page; full per-page metrics live in a new optional `diagnostics` sidecar/section never compared to thresholds. `contentFidelity` uses the same extraction pipeline as annotate, measures prose token F1 and table structure fidelity separately, excludes front-matter ranges, handles hyphenation/ligatures, and emits a diagnostics file even when validation refuses. Validator checks sample rows/content-type rates and artifact dispositions; keep no-`pending` rule. Add tests: probe/annotate candidate parity (XML layout that currently yields zero), pipe-table rendering through existing renderer, multi-page table fixture, fidelity sample passes while non-sampled page is low, missing sample/disposition fails, diagnostics written on refusal. Amend REQ-452, REQ-670, Appendix G.2/G.3/G.5, T542/T825. **Red:** probe-positive fixture yields zero annotate candidates today, fidelity refuses sample shapes, diagnostics missing. **Acceptance:** `npm run test:convert-tooling`, `npm run test:ruleset-gates`, `npm run check:fast`. **Rollback 1; size L.**

### C — Reading order, extraction cache, and real cross-converter comparison

**Goal:** remove the OOM and repeated extraction cost while making cross-converter evidence real. Replace `readingOrderScore` with a **Hirschberg linear-space LCS over semantic block hashes** (paragraphs/headings/table rows; no full DP matrix), aggregate per page when page comments exist, and add a ~10k×10k-block regression test under default heap. Add an extraction cache keyed by source SHA-256 + utility versions + mode shared by `probe`/`annotate`/`fidelity` under `TMPDIR` (bounded/cleaned with existing temp policy), and replace per-page `doc.pages.find` with a map. Add the exact flag `convert-source fidelity --auto-compare`: when PyMuPDF is present, extract sample-page text, normalize tokens, and emit `--comparison` rows with dispositions; when absent, print a named notice and retain the existing single-converter-justification path. Tests use fixture text for comparison rows and skip the fitz integration when absent. Record measured before/after timings (CPR probe 114.1s, annotate 55.8s, fidelity OOM; source: `/tmp/opencode/holonovel-ruleset-eval-2026-12-29/records/stage1-analysis.json`) and the rejected alternative (keep the full-matrix DP / re-extract per command) in `holonovel/DECISIONS.md` and `CHANGELOG.md`. Amend REQ-670 and Appendix G.2/G.5/G.6; T825/T542. **Red:** large block sequence OOMs/uses quadratic memory; repeated probe extraction misses cache; `--auto-compare` absent. **Acceptance:** `npm run test:convert-tooling`, `npm run test:ruleset-gates`, `npm run check:fast`. **Rollback 1; size M.**

### D — Ruleset search ranking and golden retrieval tests

**Goal:** make package and host index search find entries that exist. Add pure `holonovel/src/core/ruleset-search.ts` exporting `tokenizeSearchQuery(query)`, `scoreSearchEntry(entry, queryTokens)`, and `searchIndex(entries, query, maxResults, visible)` using **deterministic BM25-style scoring** with fixed field weights (`id` 3.0, `anchor` 2.5, `category` 1.0, `content` 1.0; phrase bonus 6.0), lowercase Unicode token normalization, punctuation/possessive stripping, a fixed stopword list, query-term coverage, and stable tie-break by id then anchor. Route both `RulesetsManager.search` (`holonovel/src/rulesets.ts:1252-1269`) and the two handlers — package `search_rules` (`holonovel/src/tools/ruleset-surface.ts:304-319`) and `manage_ruleset (action: search)` (`holonovel/src/tools/ruleset-packages.ts:123-166`) — through it; preserve badge filtering, blank-query behavior, adventure-hit merge, and REQ-588 budget. Serialize search hits compactly (no pretty-print indentation) and compute total in one pass in both handlers without changing fields. Before editing, grep sibling search contracts (REQ-061 quoting, REQ-113 count report, REQ-210d badge scope, REQ-079e/REQ-132c/REQ-588 search-budget/adventure-merge, T651 assertions) and confirm output fields/envelopes remain compatible. Add REQ-674 (Ruleset index search ranking, `_Check:_ T829`) in §5.3 with the New-REQ checklist: serves callers who fail to find existing entries due to ordering; audience is all badge-scoped search callers (Player/GM/Observer filtered as today); shipped default is deterministic local ranking with no external index; on no match each handler preserves its existing shape (package `search_rules` returns `[NOT_FOUND]`; host `manage_ruleset` returns its existing ok-envelope no-results message), and test failures name query + expected entry. Add golden query tests in `holonovel/scripts/test-ruleset-nonovel.ts` (and host `manage_ruleset` path): `Saves`, `Death Table`, `exhaustion`, `When to roll dice` rank the existing entries in top-k, punctuation/stopwords, determinism, badge visibility, compact output, one-pass total, and existing query `thing`. Record before/after recall@8 on the golden queries and search-output bytes/tokens, with rejected alternative (keep substring scoring / pretty JSON), in `holonovel/DECISIONS.md` and `CHANGELOG.md`. **Red:** four miss queries fail recall@8 today; punctuation query fails; double search/pretty output observed. **Acceptance:** `npm --prefix holonovel run test:ruleset-nonovel`, `npm run test:ruleset-gates`, `npm run check:fast`. **Rollback 1; size M.**

### E — Multi-book anchors, coverage accounting, and harness isolation

**Goal:** make combined sources unambiguous and omissions visible. Add exact CLI `convert-source combine --out <combined.md> <label=md>...` (documented in V.2 and both canonical command maps): labels match `[a-z0-9-]+`, duplicate labels exit 1 naming the label; it concatenates annotated Markdown with provenance, prefixes every explicit `{#anchor}` ID and `#anchor` link target with `<label>-`, preserves page comments, and adds tests for duplicate anchors (`content-warning` etc.) and safe rewriting. Extend `check-ruleset-model` to fail duplicate anchor IDs across indexed source files (naming both anchors and files) and to print a coverage report (source anchors, covered by index/model, uncovered sample, table candidates vs represented/excluded) with a JSON option; coverage is **strictly report-only** in E (no failure on zero/low coverage; a cutoff is not adopted before the F baseline). Add `scripts/lib/ruleset-coverage.ts` pure calculator; add optional `coverage` object to schema-1 `build-jobs.jsonl` lines (source anchors, covered, percent, uncovered sample) written by `build-ruleset`/`update`, documented in V.1, and printed by `ruleset:check`. Add REQ-675 (Extraction coverage accounting, `_Check:_ T830`) in §5.2 with the New-REQ checklist: serves build operators/CI who otherwise cannot see silent omissions; audience is build/check tooling (no badge change); shipped default writes/report counts without failing on coverage; failure/notice text names counts and uncovered anchors (`coverage: X of Y source anchors indexed; N uncovered (sample: ...)`). Amend REQ-551/REQ-670 and V.1/V.2; update `AGENTS.md` and `holonovel/AGENTS.md` command maps. Fix `holonovel/scripts/test-ruleset-nonovel.ts` `bootEnv()` to delete `TTRPG_RULESET_DIRS`; add regression to `test-convert-build-pipeline` (run with outer `TTRPG_RULESET_DIRS` set) and include `npm --prefix holonovel run test:ruleset-nonovel` in acceptance. Add tests T830 in `test-ruleset-gates`/`test-convert-build-pipeline`. **Red:** duplicate anchors accepted, coverage absent from build record, nested replay fails with outer env set. **Acceptance:** `npm run test:convert-build-pipeline`, `npm --prefix holonovel run test:ruleset-nonovel`, `npm run test:convert-tooling`, `npm run test:ruleset-gates`, `npm run check:fast`. **Rollback 1; size M.**

### F — Regression fixtures, evaluation protocol, baseline threshold, closeout

**Goal:** prevent recurrence and close the programme. Add synthetic regression fixtures to `scripts/test-convert-tooling.ts`/`holonovel/scripts/test-ruleset-nonovel.ts`/`scripts/test-convert-build-pipeline.ts` covering the exact defect classes (multi-column page, table candidate parity, front-matter edge cases, large reading-order sequence, duplicate anchors, search misses, env isolation); add `docs/ruleset-evaluation-template.json` as a synthetic, license-free blind/holdout question-bank template and generate a fixture-pack baseline with the coverage report over repository fixture packages, recording it in `holonovel/DECISIONS.md` (no numeric cutoff is adopted without a measured-default record; if one is later proposed, use the measured-default rule and schedule it on `ROADMAP.md`). Write `docs/ruleset-evaluation.md`: isolation and env clearing, blind/holdout protocol using the template, PDF-independent fact verification, timing/token/peak-RSS instrumentation, search recall@k/MRR, conversion fidelity/coverage, and run-manifest format; reference it from `AGENTS.md` command map, `holonovel/AGENTS.md`, and Appendix V.2 without adding commercial content. Add review-register rows under a new section keyed `CBR2-R1`–`CBR2-R14` with evidence and terminal dispositions (no reuse of prior-programme `R1`/`R11` IDs); if any residual is `Scheduled-roadmap`, add the matching dated `ROADMAP.md` entry with `**Trigger:**` in the same step, otherwise close in place with `Closed-P3` or Resolved. Write local increment records and AAR ending `LOOP PAUSED`; run `npm run status`, `npm run check`, `npm run check:fast`, `npm --prefix holonovel run test:all`, `npm run check-registers`, `npm run check-fixture-emitter`, `npm run check-tool-definitions-sync`, `npm run check-gate-table`, `npm run check-goal-evidence`; fix any failure and finalize AAR. **Acceptance:** all named commands exit 0; `git status --porcelain` clean outside local increment store. **Rollback 1; size S.**

## Execution order

Commit the programme document first, then A → B → C → D → E → F in order, each as its own commit after its local increment record and AAR. Stop after any increment. Waves: A–C Convert correctness and speed; D search quality; E build coverage, anchors, harness isolation; F regression suite, evaluation protocol, and closeout. Per-increment Acceptance lines are authoritative; each plan gets one self-pass and, at standard depth, one cold pass with at most one targeted re-review; non-blocking findings are recorded as deferred in the plan and AAR.

## Review amendments

- Amendment resolved: ID6 — rewrote Decision Brief section 3 recommendation 2 in plain language.
- Amendment resolved: N1 — REQ-674 no-match text now preserves both existing handler shapes (package `[NOT_FOUND]`; host ok-envelope no-results message).
