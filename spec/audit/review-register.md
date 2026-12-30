# Review Register — 2026-09-06

Findings and follow-through items from the after-action review loop. Each
entry carries a terminal disposition: `Resolved`, `Scheduled-roadmap`,
`Closed-P3`, or `Deferred-by-user`. The AAR references this file; it does not
restate it. The REQ-coverage register (`req-coverage.md`) and ROADMAP.md are
the tracking surfaces for the coverage backlog.

Each finding cites the predicate it rests on — the `file:line` of the
condition — not a gate's emitted message; a message alone is not evidence.

## Resolved

### 2026-12-29 #117 diagnostics, links, and table modeling (P0) closed

- **C-6 — same-origin link metrics and attribute-pattern chrome stripping.
  Resolved 2026-12-29.** Predicate: `scripts/lib/convert-web.ts:206-252`
  strips balanced `div`/`ol`/`ul` chrome patterns without dropping content;
  `scripts/lib/convert-web.ts:1303-1343` resolves same-origin links against
  snapshot URLs and converted anchors; fixtures at
  `scripts/test-convert-tooling.ts:1279-1309` and
  `scripts/test-convert-tooling.ts:1635-1652`.
- **C-7 — web-fidelity emits per-page mechanical diagnostics with defined
  artifact producer rules. Resolved 2026-12-29.** Predicate:
  `scripts/lib/convert-web.ts:1259-1430` embeds `page_diagnostics` and
  `artifact_producers` in the report-only fidelity report;
  `docs/ruleset-evaluation.md` lists the artifact producer rules; fixtures at
  `scripts/test-convert-tooling.ts:1630-1645`.
- **C-8 — tables emit structurally or are explicitly excluded; model gate
  rejects only registered collections. Resolved 2026-12-29.** Predicate:
  `scripts/lib/ruleset-source.mjs:151-207` parses Markdown tables with heading
  context and row consistency; `scripts/lib/ruleset-package.mjs:373-415`
  emits `structure_verified` rows or `structure_excluded` reasons and skips
  preamble/omitted-heading tables; `scripts/lib/ruleset-coverage.ts:150-190`
  counts only candidate tables; `scripts/check-ruleset-model.ts:330-350`
  matches registered collection with `tables` default; fixtures at
  `holonovel/scripts/test-ruleset-gates.ts:740-779` and
  `holonovel/scripts/test-ruleset-gates.ts:1150-1200`.

### 2026-12-29 #117 evaluation protocol and manifest validation (S) closed

- **R-2/R-3/R-4/E-2 — split-only scoring, query-bank coverage, authorship
  provenance, and manifest/judge/timing provenance. Resolved 2026-12-29.**
  Predicate: `scripts/test-spec-tooling.ts:96-567` implements the canonical
  bank-hash and non-self-referential amendment-chain validator, split-only
  retrieval scoring per surface, required query-class coverage, separate
  authoring/judge/timing provenance, crawl/snapshot-completeness invariants,
  manifest-to-bank query/answer linkage, and `--validate-manifest --bank`
  (`--require-d2`, `--json`, `--help`); `docs/ruleset-evaluation.md:35-125`
  and `docs/ruleset-evaluation-template.json` document and carry the required
  fields. Synthetic acceptance/rejection fixtures at
  `scripts/test-spec-tooling.ts:1571-1635`.

### 2026-12-29 #117 web intake and replay (P0) closed

- **C-5 — snapshot intake stages annotation without mutating pinned input.
  Resolved 2026-12-29.** Predicate: `scripts/lib/convert-web.ts:1118-1220`
  stages annotation into a derived directory with atomic swap, trusted
  freshness reuse/restage, and swap-failure restoration;
  `scripts/lib/convert-web.ts:648-693` validates snapshot slugs, relative page
  paths, traversal, and symlinked bodies; `scripts/build-ruleset.ts:150-196`
  stages snapshot intakes and records pinned snapshot, annotation directory,
  and freshness provenance in `scripts/lib/ruleset-registry.ts`. Synthetic
  fixtures at `scripts/test-convert-tooling.ts:1432-1528` and
  `scripts/test-convert-build-pipeline.ts:506-590`.
- **C-4 — crawl reports discovered/visited/not-requested/unvisited buckets
  with mechanical-page budget semantics. Resolved 2026-12-29.** Predicate:
  `scripts/lib/convert-web.ts:553-574` builds the crawl accounting and
  `renderWebDecisions` renders it; fixtures at
  `scripts/test-convert-tooling.ts:1363-1397`.
- **S-1 — source fallback selection is recorded. Resolved 2026-12-29.**
  Predicate: `scripts/lib/convert-web.ts` source-selection fields are attached
  in `fetchWebSource`, copied into the registry by `scripts/build-ruleset.ts`,
  and documented in `docs/ruleset-evaluation.md` and
  `docs/ruleset-evaluation-template.json`; fixture at
  `scripts/test-convert-tooling.ts:1409-1430`.
- **S-2 — license extraction is line-bounded and records provenance.
  Resolved 2026-12-29.** Predicate:
  `scripts/lib/convert-web.ts:232-277` scans one HTML line at a time and
  records source kind and line; fixture at
  `scripts/test-convert-tooling.ts:1399-1407`.
- **Update replay hardening.** Predicate: `scripts/update.ts:88-107` defers a
  web snapshot mismatch, dry-run leaves package/registry unchanged, and a
  matched durable-parts recipe rebuild records the parts-aware source hash;
  fixtures at `holonovel/scripts/test-update-workflow.ts:498-559`.

### 2026-12-29 #117 source-anchor citations (P0) closed

- **R-5 — source-anchor and citation contract. Resolved 2026-12-29.**
  Predicate: `holonovel/src/core/anchors.ts:46-55` adds canonical
  `sourceAnchorId` preserving slug anchors and deriving legacy heading paths;
  `holonovel/src/tools/combat-states.ts:1499-1525` emits `source_anchor` with
  file, heading path, and line range while preserving the model-string fallback
  and REQ-061 `<file>#<anchor>` source-block labels;
  `holonovel/src/tools/ruleset-surface.ts:302-315` resolves backing index
  entries by id/key or normalized anchor;
  `scripts/lib/ruleset-package.mjs:303-373` writes `heading_path` and
  `line_range` on generated and enriched entries. Fixtures at
  `holonovel/scripts/test-ruleset-nonovel.ts:733-770`,
  `holonovel/scripts/test-output-contracts.ts:210-225`, and
  `holonovel/scripts/test-ruleset-gates.ts:1081-1114` cover package/host search
  and lookup metadata, legacy vs canonical anchors, fallback, and emitter
  metadata.

### 2026-12-29 #117 full-heading index and T360 (P0) closed

- **R-1 — build-time heading index coverage and T360 verification. Resolved
  2026-12-29.** Predicate: `scripts/lib/ruleset-source.mjs:42-119` shares the
  Markdown heading parser, anchor derivation, legacy heading-path
  normalization, and omission parsing; `scripts/lib/ruleset-package.mjs:266-353`
  generates missing entries for every converted heading, waives justified
  omissions from durable-parts `DECISIONS.md`, refuses unjustified omissions
  naming the heading, and writes the declared coverage manifest;
  `scripts/check-ruleset-model.ts:225-252` rejects a declared heading missing
  from the shipped index; `holonovel/src/rulesets.ts:84-101` and
  `holonovel/src/tools/diagnostics.ts:2235-2318,2659` report declared coverage
  (and `declared: false` for legacy packages) in health. Synthetic fixtures at
  `holonovel/scripts/test-ruleset-gates.ts:1069-1165` and
  `holonovel/scripts/test-ruleset-nonovel.ts:690-760` cover full-heading
  search, justified and unjustified omissions, legacy heading paths, and the
  hash-recomputed negative mutation.

### 2026-12-29 #117 converter integrity (P0) closed

- **C-1 — repeated content and table syntax survive boilerplate stripping.
  Resolved 2026-12-29.** Predicate: `scripts/lib/convert-web.ts:551-575`
  detects repeated paragraphs across three or more pages and strips them at
  the HTML level; `scripts/lib/convert-web.ts:760-783` applies the HTML-level
  strip before `htmlToMarkdown`, replacing the line-level removal that deleted
  repeated table headers, separators, rows, and index-list entries. Synthetic
  fixtures at `scripts/test-convert-tooling.ts:1241-1274` cover repeated table
  syntax, repeated index lists, boilerplate paragraphs, and the existing
  20-line chrome fingerprint dedup.
- **C-2 — table structure fidelity uses real HTML tables. Resolved
  2026-12-29.** Predicate: `scripts/lib/convert-web.ts:542-548` extracts
  rendered tables from HTML `<table>` elements and
  `scripts/lib/convert-web.ts:869-894` feeds those real tables to
  `tableStructureFidelity` rather than stripped plain text; fixtures at
  `scripts/test-convert-tooling.ts:1396-1445` assert three source and three
  converted tables on the intact fixture and reduced fidelity when tables are
  omitted.
- **C-3 — JS-dependent classification uses sanitized visible text and
  mechanical indicators. Resolved 2026-12-29.** Predicate:
  `scripts/lib/convert-web.ts:244-246` classifies as JS-dependent only when
  sanitized visible text is below the dynamic-text floor and mechanical
  indicators are zero, preserving short mechanical pages at
  `scripts/lib/convert-web.ts:400-410`; fixtures at
  `scripts/test-convert-tooling.ts:1276-1308` cover a short mechanical page and
  a genuine JavaScript shell.

### 2026-12-29 REQ evidence linkage (P2) closed

- **Closed the five bucket-C citations.** `REQ-327c` re-cited `T371` (constraint
  override extraction) to the exercised `T374`; `T4` (`REQ-012`), `T72`/`T73`
  (`REQ-088h2`), and `T379` (`REQ-088h2`) now name real `test()` assertions in
  the gated harnesses. Appendix F rows `T72` and `T379` were corrected from
  overclaiming wording to the implemented `.trash/` disposal and Codex
  `suggested_beats` scaffold + atomic refusal contracts.
- **Added the bucket-C baseline guard.** `baselinedBucketCFindings` in
  `scripts/lib/req-checks.ts` and the `scripts/validate.ts` call now error on a
  baselined `automated-unexercised` finding whose base REQ is bucket C, with
  positive/negative self-tests in `scripts/test-req-checks.ts`.
- **Verified counts.** `npx tsx scripts/validate.ts` reports `REQ evidence
  linkage: 40 baselined, 0 unbaselined finding(s)`, `Source-cited REQs: 906;
  exercised test IDs: 761; total REQs: 626`, buckets `C 505 / E 121`, `0
  error(s)`; harnesses `test-ruleset-nonovel` 17, `test-narrative` 104,
  `test-persistence` 57, `test:validators` 118 all 0 failed; `npm run
  check:fast` `76 passed, 0 failed`. The baseline fell from 45 to 40 entries,
  all on bucket-E REQs.

### 2026-11-15 REQ evidence linkage (P1)

Chunk 2 of 3 landed 2026-11-16 (`docs/plans/2026-11-16-roadmap-drain-3`): the
linkage predicate now admits the label shapes the root gates actually emit — a
`test(...)` name, either argument of `check(...)`, and a string in an emitting
position (a `.push(`/`console.*` argument or a `return` inside a
`function check*(…): string[]`), in `scripts/lib/req-checks.ts`. Comments, data
arrays, unused literals, regex sources, and code text inside a fixture literal are
excluded. **91 findings remain (was 99).** Eight closed: six on labels that already
existed (`T464`, `T465`, `T467`, `T491` twice, `T492`) and two named on the checks
that assert them (`T543` §5.2 coverage map, `T544` whitelist discipline in
`checkIntendedGapDispositions`). The other 30 gate-side citations are **not**
evidence-bearing: 16 rows describe builder drills recorded in `DECISIONS.md`, 11
have no admitted assertion (the gate uses `fail()` or no test names the row), and 3
name paths that do not exist — `T541` says `scripts/check-vendor-manifest.ts` (the
file is `holonovel/scripts/check-vendor-manifest.ts`) and `T542` names
`scripts/check-conversion-evidence.ts`, which does not exist. The residue is
unchanged at **61 citations over 49 REQs** that no script cites at all. Chunk 3
opens on the kind question: admit a declared gate kind, or give each REQ a T-named
assertion.

The 2026-11-16 chunk 1 note follows.

Chunk 1 of 3 landed 2026-11-16 (`docs/plans/2026-11-16-roadmap-drain-2`): the 23
`Manual` rows are documented in `holonovel/DECISIONS.md` § "Manual verification
procedures — 2026-11-16" (14 T-IDs), so the pass now reports **99** findings,
all `Automated`; the regenerated corpus is
`docs/plans/2026-11-15-req-evidence-linkage/corpus.md`. The remaining work is
the 99 `Automated` IDs that no harness test names, 99 of which belong to REQs
already whitelisted in `INTENDED_GAP_REQS`; that list is a source-citation
disposition, not an evidence one, so nothing is suppressed and triage splits
them across chunks 2–3. The duplicated `T553` identifier this pass also surfaced
is resolved below (2026-11-16).

**Closed 2026-11-17** (`docs/plans/2026-11-17-roadmap-drain-11`): the residue was
ratified row by row rather than drained further. `T253` gained an asserting site
(`checkEvidenceRecordContract`), `T87`'s Appendix F row was reconciled with
REQ-100a, and the remaining 46 rows carry a reviewed disposition class and an
evidence string in `spec/audit/evidence-linkage-baseline.json`, which the check
now enforces in error mode. ROADMAP item 3 is retired; see the Resolved entry at
the end of this register.

### 2026-12-29 convert/build remediation II programme

Closed by `docs/plans/2026-12-29-convert-build-remediation-ii-programme.md` (increments A–F).

- **CBR2-R1 — Column-aware grouping, font-based headings, TOC structure. Resolved 2026-12-29 (Increment A).** Predicate: `scripts/lib/convert-pdf.ts:205-256` detects column boundaries and emits column-major lines with full-width elements separate; `scripts/lib/convert-pdf.ts:557-590` confirms headings by font-size/weight hierarchy or TOC bookmark and rejects all-caps body labels; T825 cases at `scripts/test-convert-tooling.ts:556-614`.
- **CBR2-R2 — Bounded front-matter exclusion without sticky page drops. Resolved 2026-12-29 (Increment A).** Predicate: `scripts/lib/front-matter.ts:57-159` anchors colophon labels and bounds exclusions through `classifyFrontMatterZone`; `scripts/lib/convert-pdf.ts:618-720` resets per-page state and emits explicit `front-matter excluded` comments; T655/T825 cases at `holonovel/scripts/test-ruleset-gates.ts:348` and `scripts/test-convert-tooling.ts:616-674`.
- **CBR2-R3 — Table detection parity between probe/annotate and real Markdown table output. Resolved 2026-12-29 (Increment B).** Predicate: `scripts/lib/convert-pdf.ts:452-520` shares `collectTableDetection`/`detectTablesFromPages` between probe and annotate, preserves XML cell separations, reassembles repeated-header continuations, and adds an optional PyMuPDF table signal with poppler fallback; T825 parity/multi-page/pipe cases at `scripts/test-convert-tooling.ts:691-767`.
- **CBR2-R4 — Fidelity sampling/metric alignment with G.2/G.5, separate table metric, diagnostics sidecar. Resolved 2026-12-29 (Increment B).** Predicate: `scripts/lib/convert-pdf.ts:986-1260` uses the annotate XML pipeline, normalizes ligatures/hyphenation, measures prose token F1 and `tableStructureFidelity` separately, emits Phase-1 plus representative content-type rows and full `diagnostics`; `scripts/convert-source.ts:237-245` writes the `.diagnostics.json` sidecar before validation; validator requires sample rows and leaves diagnostics untresholded; T825 cases at `scripts/test-convert-tooling.ts:769-844`.
- **CBR2-R5 — Replace quadratic reading-order LCS with linear-space block-hash scoring. Resolved 2026-12-29 (Increment C).** Predicate: `scripts/lib/convert-pdf.ts:1246-1325` implements Hirschberg-style linear-space LCS over FNV-1a semantic block hashes with prefix/suffix trimming and per-page aggregation when page comments exist; T825 10k×10k default-heap and per-page cases at `scripts/test-convert-tooling.ts:862-893`.
- **CBR2-R6 — Cache PDF extraction across probe/annotate/fidelity with a measured record. Resolved 2026-12-29 (Increment C).** Predicate: `scripts/lib/convert-pdf.ts:160-200` caches text/XML extraction under `TMPDIR/convert-extract-cache-v1` keyed by source SHA-256, poppler version, and mode with bounded FIFO cleanup; `scripts/lib/temp.ts:38` registers the cache prefix; T825 cache-reuse case at `scripts/test-convert-tooling.ts:895-928`; measured before/after and rejected alternative in `holonovel/DECISIONS.md:5667`.
- **CBR2-R7 — Real second-converter comparison for sample pages. Resolved 2026-12-29 (Increment C).** Predicate: `scripts/lib/convert-pdf.ts:610-675` reads PyMuPDF sampled page text and emits `pymupdf` comparison rows with `none`/`waived` dispositions; `scripts/convert-source.ts:206-258` implements `--auto-compare` with a named absent-PyMuPDF fallback notice retaining the single-converter path; T825 fixture/no-PyMuPDF cases at `scripts/test-convert-tooling.ts:930-990`.
- **CBR2-R8 — Tokenized, stopword-filtered, field-weighted ruleset search with compact output. Resolved 2026-12-29 (Increment D).** Predicate: `holonovel/src/core/ruleset-search.ts:157-315` implements `tokenizeSearchQuery`, `scoreSearchEntry`, and `searchIndex`/`searchIndexWithTotal` with fixed field weights, phrase bonus, coverage, and stable tie-break; `holonovel/src/rulesets.ts:1252-1270` routes `search`/`searchWithTotal`; `holonovel/src/tools/ruleset-surface.ts:324-330` and `holonovel/src/tools/ruleset-packages.ts:138-165` use one-pass totals and compact JSON; measured 0/4 → 4/4 recall@8 and 5,796 → 5,176 bytes in `holonovel/DECISIONS.md:5687`.
- **CBR2-R9 — Golden retrieval queries in both ruleset search surfaces. Resolved 2026-12-29 (Increment D).** Predicate: T829 pure/search-surface cases at `holonovel/scripts/test-ruleset-nonovel.ts:387` and `:554` cover punctuation/stopwords, determinism, tie-break, golden top-8 recall, badge scope, compact output, one-pass total, and preserved `thing` totals; REQ-674/T829 added at `spec/02-requirements.md` and `spec/appendices-reference.md`.
- **CBR2-R10 — Namespaced anchors for multi-book combined sources; duplicate-anchor gate. Resolved 2026-12-29 (Increment E).** Predicate: `scripts/convert-source.ts:191-270` implements `combine --out <combined.md> <label=md>...` with `[a-z0-9-]+` label validation, duplicate-label exit 1, provenance comments, and code-fence/inline-code-safe prefixing of explicit `{#anchor}` IDs and `#anchor` link targets; `scripts/check-ruleset-model.ts:270-295` fails duplicate anchor IDs across indexed source files naming the anchor and both files; T825 combine and T830 duplicate-anchor cases at `scripts/test-convert-tooling.ts:1003` and `holonovel/scripts/test-ruleset-gates.ts:806`.
- **CBR2-R11 — Source-anchor coverage reporting in build records and package checks. Resolved 2026-12-29 (Increment E).** Predicate: `scripts/lib/ruleset-coverage.ts:96-190` computes source anchors/covered/percent/uncovered sample and table counts; `scripts/check-ruleset-model.ts:450-480` prints the report-only coverage line and JSON without failing low coverage; `scripts/lib/ruleset-registry.ts:380-410` computes the optional build-record `coverage` for success/failure lines; T830 cases at `holonovel/scripts/test-ruleset-gates.ts:825` and `scripts/test-convert-build-pipeline.ts:220,435`; REQ-675/V.1/V.2 updated.
- **CBR2-R12 — Nested harness clears inherited ruleset dirs; hermetic test env. Resolved 2026-12-29 (Increment E).** Predicate: `holonovel/scripts/test-ruleset-nonovel.ts:324` deletes `TTRPG_RULESET_DIRS` in `bootEnv()`; `scripts/test-convert-build-pipeline.ts:438` runs the nested harness with outer `TTRPG_RULESET_DIRS=INSTALL_DIR` and asserts exit 0.
- **CBR2-R13 — Blind/holdout evaluation protocol, synthetic template, instrumentation guidance. Resolved 2026-12-29 (Increment F).** Predicate: `docs/ruleset-evaluation.md:1-90` defines isolation/env clearing, blind/holdout sealing, PDF-independent fact verification, timing/token/peak-RSS instrumentation, search recall@k/MRR, conversion fidelity/coverage, and run-manifest format; `docs/ruleset-evaluation-template.json:1-155` is the synthetic license-free question-bank template; referenced from `AGENTS.md`, `holonovel/AGENTS.md`, and Appendix V.2 (`spec/appendices-runbooks.md`).
- **CBR2-R14 — Final regression pass, registers, measured defaults if any, closeout. Resolved 2026-12-29 (Increment F).** Predicate: synthetic regression fixtures cover multi-column layout, table parity, front-matter edges, 10k reading order, duplicate anchors, search misses, and env isolation (`scripts/test-convert-tooling.ts`, `holonovel/scripts/test-ruleset-nonovel.ts`, `scripts/test-convert-build-pipeline.ts`, `holonovel/scripts/test-ruleset-gates.ts`); fixture-pack coverage baseline recorded at `holonovel/DECISIONS.md:5708` with no cutoff adopted; all CBR2-R1–R14 have terminal dispositions and the closeout gates (`check`, `check:fast`, `holonovel test:all`, `check-registers`, `check-fixture-emitter`, `check-tool-definitions-sync`, `check-gate-table`, `check-goal-evidence`, `check-roadmap`) exit 0.

### 2026-12-28 convert/build remediation programme

Closed by `docs/plans/2026-12-27-convert-build-remediation-programme.md` (increments A–J).
Recommendations R1, R1b, and R2–R10 from the 2026-12-27 Convert/Build review; increment J
verifies the programme tree and records residuals R11–R13 under `Closed-P3`.

- **R1 — Generic Convert probe/annotate/fidelity tooling and structured evidence record. Resolved 2026-12-28.** Increment A (`a05d58dd`): `scripts/convert-source.ts:38-40` defines `probe`, `annotate`, and `fidelity`; `scripts/convert-source.ts:206` requires comparisons or a single-converter justification; `scripts/convert-source.ts:225-242` builds, validates, and writes the Appendix G.5 record; `scripts/lib/convert-pdf.ts:668-678` carries `source_workflow`, `provenance`, `reading_order`, `ocr`, and `cross_converter`; T825 cases at `scripts/test-convert-tooling.ts:180-532` cover REQ-670 (`spec/02-requirements.md:634`).
- **R1b — Harden conversion-evidence verification against structured records and prose thresholds; provenance/justification. Resolved 2026-12-28.** Increments A/F (`a05d58dd`, `3a973a1c`): `holonovel/scripts/check-conversion-evidence.ts:76-97` prefers `--record` and validates it through `validateConversionRecord`; `scripts/lib/convert-pdf.ts:832-840` rejects bad `source_workflow`/`provenance` and requires a hand-authored justification; OCR confidence coupling lives at `scripts/lib/convert-pdf.ts:886-895`; T542 cases at `holonovel/scripts/test-ruleset-gates.ts:1270-1461` cover REQ-452 (`spec/02-requirements.md:576`).
- **R2 — Built-in durable-parts emitter used by build-ruleset/update; no manual registry/inbox edits. Resolved 2026-12-28.** Increment B (`f35756b2`): `scripts/emit-ruleset-package.mjs:30-36` is the built-in durable-parts emitter (`--staged` pure, direct invocation gates and removes failed output at `:144-168`); `scripts/lib/ruleset-registry.ts:93` `loadRegistry` validates entries while accepting legacy shapes; `scripts/build-ruleset.ts:296,346` and `scripts/update.ts:127` route through `runRebuildWithGates`; T463/T499/T650 cases in `holonovel/scripts/test-fingerprints.ts`, `holonovel/scripts/test-update-workflow.ts`, and `holonovel/scripts/test-ruleset-gates.ts` cover REQ-563 (`spec/02-requirements.md:4167`) and REQ-671 (`spec/02-requirements.md:4197`).
- **R3 — Live ruleset reload action and live verification. Resolved 2026-12-28.** Increment C (`3c5add14`): `holonovel/src/tools/ruleset-packages.ts:259` handles `case "reload"` and audits `reload_rulesets`; `holonovel/src/rulesets.ts:794-888` classifies added/re_added/changed/unchanged/removed plus errors and verifies content hashes; T827 cases at `holonovel/scripts/test-ruleset-reload.ts:331-484` cover REQ-672 (`spec/02-requirements.md:4200`).
- **R4 — Fix mutation-verb false positives; optional-dice rule; actionable diagnostics; single package check. Resolved 2026-12-28.** Increment D (`42909858`): `holonovel/src/core/tdqs.ts:67-70` defines clause-scoped negated-mutation and descriptive-compound stripping (`:89` applies it per clause); REQ-559a at `spec/02-requirements.md:775`; `scripts/check-ruleset.ts:70-78` runs the three package checks and forwards failing output; `scripts/check-ruleset-package.ts:68-78` names remedies; T645/T652/T653 cases at `holonovel/scripts/test-tool-definitions.ts:336-368`, `holonovel/scripts/test-ruleset-gates.ts:160-237`, and `holonovel/scripts/test-ruleset-gates.ts:305-338` cover REQ-553 (`spec/02-requirements.md:772`) and REQ-560.
- **R5 — Operator command map and source-vs-deployed guidance. Resolved 2026-12-28.** Increment E (`bbdd0469`): `spec/appendices-runbooks.md:34,146,335` carry the consolidated command maps and `:40-43,149-152,339-342` the source-vs-deployed notes; `AGENTS.md:147-155` and `holonovel/AGENTS.md:458-464` carry the Convert/Build command map; `holonovel/src/tools/ruleset-packages.ts:103` names reload before restart and source-vs-deployed; T464 assertions at `scripts/test-spec-tooling.ts:434-491` cover REQ-395b.
- **R6 — Early anchor/cross-reference/table/OCR integrity checks; two-pass extraction guidance. Resolved 2026-12-28.** Increment F (`3a973a1c`): `scripts/check-ruleset-model.ts:124-142` resolves every `source_anchor` and closes `references`/`cross_refs` against the index; `:216-256` requires `--source` for converted packages and resolves headings via `deriveAnchor` (`:158`); `:261-279` enforces the excluded-table rule; OCR and table rules at `scripts/lib/convert-pdf.ts:886-895` and `holonovel/scripts/test-ruleset-gates.ts:716`; T638 cases at `holonovel/scripts/test-ruleset-gates.ts:616-757` cover REQ-551 (`spec/02-requirements.md:637`).
- **R7 — Per-tool TDQS proxies for ruleset tools in `spec_health.ruleset_tool_quality`. Resolved 2026-12-28.** Increment G (`3c5f99c4`): `holonovel/src/rulesets.ts:1024-1059` computes per-tool proxies, scores, tier, defects, and aggregates without hydration; `holonovel/src/tools/diagnostics.ts:2584` exposes `ruleset_tool_quality`; T644/T646 cases at `holonovel/scripts/test-tool-definitions.ts:512-603` and T651 at `holonovel/scripts/test-ruleset-nonovel.ts:528-577` cover REQ-552 (`spec/02-requirements.md:769`).
- **R8 — Package surface declarations and group balance. Resolved 2026-12-28.** Increment H (`de97dba6`): `holonovel/src/rulesets.ts:142-185` derives `entry:false`, `ruleset:slug`, empty preconditions/successors/edges and checks group balance; `:622-677` requires `group`, `phases`, and kind-matched `mutation_class` and rejects non-default explicit derived fields; `scripts/check-ruleset-package.ts:103-107` refuses an over-ten group; `holonovel/DECISIONS.md:140-148` records the compatibility decision; the four fixture packages declare `mutation_class` (e.g. `holonovel/testdata/rulesets/fixture/tools.json:14`); T828 cases at `holonovel/scripts/test-ruleset-gates.ts:400-470`, `holonovel/scripts/test-tool-definitions.ts:687-707`, `holonovel/scripts/test-ruleset-nonovel.ts:609`, and `holonovel/scripts/test-upgrade.ts:152` cover REQ-673 (`spec/02-requirements.md:1083`).
- **R9 — End-to-end pipeline regression harness and structured build record. Resolved 2026-12-28.** Increment I (`5dd7052e`): `scripts/lib/ruleset-registry.ts:232-267` adds `buildJobsFile`, `sourceHashForRecipe`, and `appendBuildJob`; `:342-374` records one schema-1 line per emit attempt; `scripts/test-convert-build-pipeline.ts:229-370` runs the T826 empty-server emit/install/reload harness; Appendix V.1 documents the schema at `spec/appendices-runbooks.md:51-52`; REQ-671 (`spec/02-requirements.md:4197`).
- **R10 — Preserve content boundary and fingerprint stability; final closeout. Resolved 2026-12-28.** Scope guardrail across increments A–I (programme `c601cb8e`): `spec/02-requirements.md:4201` records that incremental reload leaves §5.17's package-format fingerprint untouched, `holonovel/src/core/state.ts:49` keeps `NOVEL_FORMAT_VERSION = 4`, and no commercial rulebook content or per-book assets were added; increment J verifies `npm run check`, `npm run check:fast`, `npm --prefix holonovel run test:all`, `check-gate-table`, `check-registers`, `check-loop-artifacts`, `check-fixture-emitter`, `check-tool-definitions-sync`, `check-goal-evidence`, and `check-fingerprint-sync` all exit 0.

### 2026-12-27 wiki audit remediation

Closed by `.holonovel-state/plans/2026-12-27-wiki-audit-remediation/plan.md` (increments I1–I4).

- **W1 — Wiki published 0 tools/resources/prompts from a silent zero fallback. Resolved 2026-12-27.** Predicate: `scripts/lib/spec-properties.ts` derives tools from `holonovel/tool-definitions.json` (37) and prompts from `server.prompt("<name>")` registrations (6), fails on missing sources, retires `resource_count`, and reports unknown markers; `scripts/test-wiki-gate.ts` covers extraction and retired markers.
- **W2 — Tools catalog listed ghost tools and omitted live ones/actions. Resolved 2026-12-27.** Predicate: `scripts/lib/wiki-tools.ts` renders the Tools region from `tool-definitions.json` and `scripts/lib/wiki-tool-groups.ts` (all 37 tools, canonical actions, six host prompts); `check-wiki` fails on drift.
- **W3 — Getting Started taught clone-only install and Node 24. Resolved 2026-12-27.** Predicate: `Getting-Started.md` now shows `npx -y holonovel`, Node.js 22+, standard `mcpServers` config, seeded starter first session, and data-directory locations; `FAQ.md` and `Building-a-Server.md` align; `checkInstallParity` gates the claims.
- **W4 — False "D&D 5e ships today / Starfinder tomorrow" and "five prompts" claims. Resolved 2026-12-27.** Predicate: `What-Holonovel-Is.md` states the base server is ruleset-free; generated Tools region names six host prompts; `checkBannedClaims` gates exact phrases.
- **W5 — Torre restore path used `.holonovel-state` instead of the data directory. Resolved 2026-12-27.** Predicate: `Playing-Torre-Nosferatu.md` now shows per-OS defaults and `TTRPG_DATA_DIR`; banned-path check covers the old literals.
- **W6 — Tutorials/how-tos/explanations leaked internal citations. Resolved 2026-12-27.** Predicate: eleven pages stripped of `REQ-###`, `spec §`, and bare `§` references; `checkCitationPolicy` gates Tutorial/How-to/Explanation pages while Reference pages keep traceability.
- **W7 — No upfront solo framing or ruleset prerequisites. Resolved 2026-12-27.** Predicate: Home `is-for-me` block, `requires-ruleset` anchors on Character Creation/Combat/Playing the Game, `solo-play` anchor on Game Mastering, checked by `checkRequiredNotices`.
- **W8 — No annotated example session. Resolved 2026-12-27.** Predicate: new `Example-Session.md` Tutorial with ten turns, linked from sidebar and Getting Started.
- **W9 — No practical preparation workflow. Resolved 2026-12-27.** Predicate: new `Preparing-a-Session.md` How-to with a fifteen-minute checklist and live-table note, linked from sidebar and Game Mastering.
- **W10 — Maintainer pages mixed with Reference; task entry points unclear. Resolved 2026-12-27.** Predicate: Style Guide and Jobs moved to a Contributing sidebar group, both carry contributor/maintainer notes, and Building a Server links the four task pages.

Implemented in C1 `ad2a29a8`, C2 `fd33f92e`, C3 `d86aaf3d`, C4 `ce63b6a8`; published wiki refresh `7256c61` in the wiki repository.

### 2026-12-22 novel play fidelity programme

Closed by `docs/plans/2026-12-22-novel-play-fidelity-programme.md` (increments A–J).
Findings A1–E3 from the 2026-12-22 five-novel benchmark runs, plus the J residual
W.5.1 fixture repair and final cross-novel verification.

- **A1 — `manage_scene set` beat-only relocation moved the present party. Resolved 2026-12-22.** Increment B `a059cce9`: `holonovel/src/tools/scene-character.ts` relocates the party only when `args.location` is provided; regression coverage in `test-narrative`.
- **A2 — Read-only parser commands took undo snapshots and trimming audits. Resolved 2026-12-22.** Increment C `daa3cce7`: `holonovel/src/tools/world-model.ts` skips `worldSnapshot()` for read-only parser verbs; `look`, `examine`, `inventory`, and `read` leave stack depth and audit length unchanged.
- **A3/D1 — Parser movement advanced all faction clocks. Resolved 2026-12-22.** Increment D `cc8c6223`: `holonovel/src/tools/world-model.ts` and `combat-states.ts` keep only explicit `on_scene_transition` countdown ticks on parser movement while `manage_scene set` still advances faction clocks; REQ-125/REQ-233b2 and §7.7.1a rows updated.
- **B2 — Strict import masked reference failures and did not normalize room references. Resolved 2026-12-22.** Increment E `4dc2205d`: `holonovel/src/tools/novel-archive.ts` normalizes display-name exit targets to canonical room ids and rejects unresolved references; `holonovel/scripts/lib/playability-run.ts` drops the non-strict retry.
- **B1/D3 — Malformed room graphs were accepted at creation and import. Resolved 2026-12-22.** Increment F `976ec5e8`: `holonovel/src/core/world-validation.ts` refuses unresolved exits, unreachable rooms, and unannotated non-reciprocal exits on creation/edit/import, supports `oneWayExits` and `one_way`, and warns only on persisted Novels; findings reported through diagnostics.
- **C1/D2 — Prose-only ending flags had no engine state. Resolved 2026-12-22.** Increment G `b2c560ac`: `holonovel/src/core/endings.ts` validates structured `endings` GM-note declarations over vow outcome, terminal beat, inventory, and countdown state, rejecting unsupported prose-only contracts on creation/import and warning on persisted Novels.
- **C2/C3 — Vow milestone claims and derived `gm_context` could drift from canonical state. Resolved 2026-12-22.** Increment H `1d3154cb`: `holonovel/src/core/novel-validation.ts` rejects vow `Milestones:` count/`rank_track` mismatches and `holonovel/src/core/state.ts` recomputes `gm_context.countdown_positions` and faction clocks from canonical state.
- **D1 — Checkpoint and undo history dominated save latency. Resolved 2026-12-22.** Increment I `42a89d8c`: checkpoint states store gzip-base64 with `state_encoding`, `NOVEL_FORMAT_VERSION` 3→4 with legacy load and future-format refusal, and synthetic large-history byte and latency measurements recorded.
- **E1 — Scenario benchmark extension was uncommitted. Resolved 2026-12-22.** Increment A `51eed7c1`: `benchmark-session.ts --novel-file/--ruleset-dir/--scenario-file`, resolution predicates, and 16 helper tests landed.
- **E2/E3 — Missing regression coverage and retained harness constraints. Resolved 2026-12-22.** Increment J (this closeout): regression coverage lands in the existing harnesses, the W.5.1 fixture adds `West of the Vault is Room A.` so world-graph validation passes (fixture version 6, v10 changelog), and the temp-only benchmark matrix runs clean across Torre default, Ruined Hour `e_filed_hole`/`e_publish`, and Another Bug Hunt `contract`/`hinton_accord`.

The external persisted-novel validation warnings (world-graph, ending declaration, and vow
diagnostics on Ruined Hour and Another Bug Hunt content) are expected diagnostics on
read-only external content and are not benchmark anomalies; no programme finding is
deferred.

### 2026-12-22 review remediation programme

Closed by `docs/plans/2026-12-22-review-remediation-programme.md` (increments A–G).
Findings RR-2026-12-22-CR-1 through RR-2026-12-22-CR-10 from the 2026-12-22
follow-up review, plus the accepted language and defaults-guide recommendations.

- **RR-2026-12-22-CR-1 — Defaults parity audit blind spots and missing explicit defaults. Resolved 2026-12-22.** Increment A `8c103782`: `scripts/lib/config-defaults.ts` parses balanced/nested enum/string/locale readers and reports conflicting/unparsed defaults; §7.6 carries explicit defaults for badge, snapshot depth, and briefing tokens with three reviewed exemptions; defaults guide corrected.
- **RR-2026-12-22-CR-2 — Play-quality gate does not verify examine coverage. Resolved 2026-12-22.** Increment D `251caf43`: `holonovel/scripts/playtest-quality.ts` derives examine coverage from the transcript and validates skipped-room claims; `scripts/lib/play-quality.ts` compares examine_count and sorted skipped_rooms against the regenerated baseline; `--json` removed.
- **RR-2026-12-22-CR-3 — Compressed Novels fail reconciliation and future-format refusal. Resolved 2026-12-22.** Increment C `337b9c19`: shared gzip magic-byte decode/compression-preserving encode in `holonovel/src/core/state.ts` and `scripts/migrate-user-data.ts`; gzip stale migration, gzip future refusal with unchanged bytes, and mixed backup inventory tests.
- **RR-2026-12-22-CR-4 — Goal-evidence figures are stale and unpinned. Resolved 2026-12-22.** Increment E `a7d9d500`: `scripts/check-goal-evidence.ts` derives 67 commands from `run-test-suite.ts` and 31823 full-surface tokens from `tool-definitions.json`, rejecting stale Signal claims; `docs/goal-evidence.md` updated.
- **RR-2026-12-22-CR-5 — Branch-coverage baseline can be bypassed after commit. Resolved 2026-12-22.** Increment E `a7d9d500`: `scripts/lib/clause-coverage.ts` requires `bodyHash` and invalidates mismatched/missing hashes; `.githooks/pre-push` exports `HOLONOVEL_VALIDATE_BASE=origin/main`; baseline regenerated with hashes.
- **RR-2026-12-22-CR-6 — Temp-root discipline incomplete in new harnesses. Resolved 2026-12-22.** Increment F `26e13ca8`: local `holonovel/scripts/lib/temp.ts` plus mirrored root prefixes; harnesses and `scripts/test-validate-readme.ts` migrated to registered helpers; `test-clean-tmp` alignment assertions.
- **RR-2026-12-22-CR-7 — `TTRPG_RULESET_DIRS` path semantics inconsistent. Resolved 2026-12-22.** Increment F `26e13ca8`: `backupInventory` treats the setting as one path with `<dataDir>/rulesets` fallback; delimiter-path coverage.
- **RR-2026-12-22-CR-8 — Free-space null-probe warning repeats per artifact. Resolved 2026-12-22.** Increment F `26e13ca8`: `preflightFreeSpace` accepts `onUnavailable`; `reconcileUserData` and `upgradeInstalledPackage` carry `onSpaceProbeUnavailable`; shared once callbacks in `cli/update.ts` and `scripts/migrate-user-data.ts`; warning-once tests.
- **RR-2026-12-22-CR-9 — Circular imports and `any` context seam. Resolved 2026-12-22.** Increment G `819e16f9`: `core/host-state.ts` and `core/shared-helpers.ts` remove `../index.js` imports and static cycles; `test-surface-guards.ts` adds the cycle guard; named `ToolContext` fields tightened; tool surface unchanged.
- **RR-2026-12-22-CR-10 — Advisory audit script shebang does not match tsx usage. Resolved 2026-12-22.** Increment F `26e13ca8`: `holonovel/scripts/audit-session-logs.ts` runs directly under tsx; `--help` verified.
- **Language recommendation — Default US English setting with user override. Resolved 2026-12-22.** Increment B `aad6da06`: REQ-669/T819 with `TTRPG_LANGUAGE` default `en-US`, BCP 47 fallback, `spec_health.language`, and narrative/prompt-only directive.
- **Defaults-guide and badge recommendation — Correct guide wording; keep Editor default and campaign-scoped seats. Resolved 2026-12-22.** Increment A `8c103782` and B `aad6da06`: guide states retention caps, safety defaults, campaign-scoped seat labels, Editor default, human Player plus AI Game Master assumption, and the language setting.

### 2026-12-11 unpushed-delta review remediation

Closed by `.holonovel-state/plans/2026-12-11-review-findings-remediation/`.
Findings CR-1–CR-20 from the review of the 18 unpushed commits.

- **CR-1 — checkpoint and export lifecycle drift. Resolved 2026-12-11.** `4f5918c`: every §7.7.0a story surface carries `checkpoint`; the snapshot drops undo/redo/metadata; restore preserves metadata for older snapshots; T279 asserts both sides.
- **CR-2 — the pruner never created its trash directory. Resolved 2026-12-11.** `e423da8`: `mkdirSync` before the rename and an apply-path self-test.
- **CR-3 — a full export shipped undo/redo stacks. Resolved 2026-12-11.** `4f5918c`: export drops both; T100 asserts the carried and excluded sets.
- **CR-4 — a declared navigate verb bypassed the combat and vehicle guards. Resolved 2026-12-11.** `327d79f`: `isDeclaredNavigate`/`packageNavigationGate`, wired into both branches, with a live combat assertion.
- **CR-5 — the lint include list skipped the largest file and every harness. Resolved 2026-12-11.** `8d2ba35`, `dcdef78`: `holonovel/src` and `holonovel/scripts` covered; 126 findings cleared; full diagnostic reporting.
- **CR-6 — T816 verified a prose literal. Resolved 2026-12-11.** `4f5918c`: structure-only check; the consumer guarantee is behavioural (T279/T100/T278/T381); the default lifecycle is defined.
- **CR-7 — hostile was missing from the predicate table and the decision record. Resolved 2026-12-11.** `3598267`: Appendix T polarity and DECISIONS D3/D4.
- **CR-8 — the executable-kind set was a tautology. Resolved 2026-12-11.** `327d79f`: set and both refusals deleted; the effect switch is exhaustive.
- **CR-9 — the claim guard had no call-site test. Resolved 2026-12-11.** `327d79f`: `guardDeclaredResult` extracted and tested.
- **CR-10 — the Scheduled-roadmap cross-check was vacuous. Resolved 2026-12-11.** `e423da8`: a section title is required; the closed entry moved to Resolved and the backlog is scheduled.
- **CR-11 — the committed loop audit was stale. Resolved 2026-12-11.** `e423da8`: `--check` compares the recorded open set; the report was regenerated.
- **CR-12 — committed metrics counted the gitignored local store. Resolved 2026-12-11.** `e423da8`: archive-only metrics plus a separate local section.
- **CR-13 — transfer arity was undocumented. Resolved 2026-12-11.** `327d79f`: REQ-222g states the rule (body 775 characters).
- **CR-14 — the disposition side effect was undisclosed. Resolved 2026-12-11.** `3598267`: description and success line name it.
- **CR-15 — `coverage --write --full` overwrote the sampled floors. Resolved 2026-12-11.** `e423da8`: refused, with a self-test.
- **CR-16 — the W.5.2 skip set was never asserted. Resolved 2026-12-11.** `327d79f`: the skipped first tokens equal the W.5.3 claiming verbs.
- **CR-17 — a hostile flip raised no lore prompt. Resolved 2026-12-11.** `3598267`: REQ-236a/P26 extended and asserted in `test-graph`.
- **CR-18 — a refused package verb still pushed an undo snapshot. Resolved 2026-12-11.** `327d79f`: `undoDepthBefore`, popped on the guard refusal.
- **CR-19 — the self-review scored 8/8 with CR-1/6/7 open. Resolved 2026-12-11.** Closed as a process finding: the review was re-run cold over three passes and the T816/REQ-241a contradictions were found by CR-1/CR-6. No further action.
- **CR-20 — the local-only increment store changes the audit trail. Resolved 2026-12-11.** `dcdef78` plus this entry: `docs/plans/README.md` states that the durable trail is the CHANGELOG entry, the register row, and the commit.
- **Loop artifact bound re-baselined. Resolved 2026-12-11.** `e423da8`: `since` moved to 2026-12-12 with the 44-increment 2026-11-16..2026-12-11 backlog recorded, so the weekly `--check` is meaningful again.

### 2026-11-17 index.ts split (P2) — the anchor window cannot follow a block move

Stage 1 (`docs/plans/2026-11-17-index-split-1`) found that `refresh-predicates`
resolves only inside its ±40-line window (`scripts/lib/anchor-resolver.ts:56-68`) and
otherwise refuses; `--repath` covers a symbol that left its file entirely, not one that
moved 1,299 lines inside the same file. After the block move, 12 anchors were reported
`ambiguous` and eight more resolved to a *nearby wrong* occurrence of the word —
`--write` would have written those silently (`scripts/refresh-predicates.ts:85` accepts
any recorded line that contains the symbol, so the wrong line then self-validates). The
increment relocated all 21 anchors by the block's exact net offset and confirmed each
line, and ROADMAP item 4 gains the closing bullet: a move repaths by a declared offset or
verifies every rewritten line.

**Closed 2026-11-17** (`docs/plans/2026-11-17-anchor-repair-gap`): resolution is now by identity
only. The ±40-line window and the nearest-wins branch are deleted, a stale anchor whose symbol is
carried on several lines is refused with every candidate named, `--offset <n>` declares a line
shift and every target is verified before and after the write, and an offset miss never falls back
to a cross-file repath while the recorded file still carries the symbol. See the Resolved entry at
the end of this register.

### 2026-12-11 Holodeck taxonomy remediation

Closed by `docs/plans/2026-12-11-holodeck-taxonomy-amended/`. Findings SR-1–SR-14
from the 2026-12-11 review of `spec/04-runtime.md` §7.7 and
`spec/02-requirements.md` §5.13.

- **SR-1 — the §7.7 enabling requirement has no subject. Resolved 2026-12-11.** Predicate:
  `spec/02-requirements.md:3882` body starts `(§7.7) SHALL be assigned` with no subject. Closed
  by: step 1.1 (REQ-369a rewritten with `Every Novel property group defined in §7.7`).
- **SR-2 — the "same footing" clause contradicts the checkpoint exclusions. Resolved
  2026-12-11.** Predicate: `spec/04-runtime.md:361-374` "same footing as property groups"
  contradicts REQ-241a's checkpoint exclusions. Closed by: steps 2.2 and 3.2 (clause deleted;
  REQ-241a references the registry).
- **SR-3 — the clone/archive enumerations omit the social cast. Resolved 2026-12-11.**
  Predicate: `spec/04-runtime.md:568-582` clone/archive enumerations omit the social cast.
  Closed by: steps 3.1 and 3.3 (REQ-240a/REQ-334b cite the registry Lifecycle column).
- **SR-4 — T420 promises group-level coverage §7.7.1b does not require. Resolved
  2026-12-11.** Predicate: `spec/appendices-reference.md:1908` T420 promised group-level
  coverage. Closed by: step 1.2 (archetype-level usage asserted; group orphans permitted).
- **SR-5 — the example cells name surfaces that resolve to nothing and are unparsed.
  Resolved 2026-12-11.** Predicate: `spec/04-runtime.md:418-431` example cells named surfaces
  that resolve to nothing and were unparsed by `scripts/validate.ts:1054-1266`. Closed by:
  steps 1.4 and 4.2 (example column replaced; T814 parses it).
- **SR-6 — registry membership is conflated with persistence. Resolved 2026-12-11.**
  Predicate: `spec/04-runtime.md:361` conflates registry membership with persistence. Closed
  by: steps 2.1, 2.4, and 3.2 (§7.7.0a registry; REQ-370c membership predicate).
- **SR-7 — the NPC Mind row duplicates the NPC → World in Motion P30 row. Resolved
  2026-12-11.** Predicate: `spec/04-runtime.md:576` NPC Mind row duplicated NPC → World in
  Motion P30. Closed by: steps 2.1 and 2.3 (row folded; NPC Mind is a registry sub-surface).
- **SR-8 — the alias map is normative in code only. Resolved 2026-12-11.** Predicate:
  `scripts/validate.ts:1059-1073` alias map was normative in code only. Closed by: steps 4.3b
  and 4.3c (tokens renamed; `ALIASES` deleted; registry is the resolver).
- **SR-9 — the blanket inclusion clause is contradicted by checkpoints. Resolved
  2026-12-11.** Predicate: `spec/04-runtime.md:367-374` blanket inclusion clause was
  contradicted by checkpoints. Closed by: steps 2.2 and 3.2 (clause deleted; registry drives
  the checkpoint).
- **SR-10 — the example-column naming drifted (plural, case). Resolved 2026-12-11.**
  Predicate: `spec/04-runtime.md:418-431` example-column naming drift (plural, case). Closed
  by: step 1.4 (every example cell uses its registry/property-table spelling).
- **SR-11 — the class contracts are TOC-invisible run-in paragraphs. Resolved 2026-12-11.**
  Predicate: `spec/04-runtime.md:361-374` class contracts were TOC-invisible run-in
  paragraphs. Closed by: step 2.1 (§7.7.0a is a real `#####` heading).
- **SR-12 — the terminology table has no *Holodeck archetype* entry. Resolved 2026-12-11.**
  Predicate: `spec/01a-constitution.md` terminology table had no *Holodeck archetype* entry;
  the ECS sense of "archetype" collides. Closed by: step 1.5 (definition added).
- **SR-13 — lifecycle duties are restated in prose and REQs. Resolved 2026-12-11.**
  Predicate: `spec/04-runtime.md:361-374` lifecycle duties were restated in prose and REQs.
  Closed by: steps 2.2 and 3.1–3.6 (registry is the single declaration; REQs cite it).
- **SR-14 — T421 asserts a property of spec prose. Resolved 2026-12-11.** Predicate:
  `spec/appendices-reference.md:1909` T421 asserted a property of spec prose. Closed by: step
  1.3 (assertion deleted; T421 asserts behaviour).
- **Rule co-change (Appendix M) — the authoring checklist and the validator moved together.
  Resolved 2026-12-11.** The Appendix M "New Novel-persisted state" line now sends a new
  persisted surface to the §7.7.0a registry (`REQ-370c`), and the same increment wires
  T814–T816. Recorded here so the co-change is reviewed rather than self-attesting.

### 2026-11-27 command-outcome fidelity

Closed by `docs/plans/2026-11-27-command-outcome-fidelity/`.

- **F-CO-1 — the command response asserts a change the state did not commit. Resolved
  2026-11-27.** Predicate: `holonovel/src/tools/world-model.ts:635` gated every side effect on
  the parser's prefix, then re-resolved the raw command text with `findMatchingThing` (room
  scope only) while the parser's `getReachableThing` also included carried items and door
  references; `put`/`insert` had no writer at all, `drop` compared for equality against a
  substring match, and inventory stored the full name while `wear`/`remove`/`eat` looked up a
  bare key. Reproduced: `put coin in chest`, `drop lamp`, `close oaken door` from the far side,
  and `take lantern` then `wear lantern` each answered `[OK]` with no matching state change.
  The writer now applies the effect the parser resolved (`ParserResult.effect`), `put`/`insert`
  have a writer, inventory lookups normalise, and Appendix W.5 replays 30 rows covering 23
  state-claiming verbs in `npm --prefix holonovel run test:appendix-w`; the mutation check fails
  by name when the `put` case is removed. REQ-196g, T799, F9.

### 2026-11-27 G2 — golden transcript replay

Closed by `docs/plans/2026-11-26-g2-golden-replay/`.

- **F-IV-4 — golden transcript diverges. Resolved 2026-11-27.** Predicate: Appendix W.1
  hard-wrapped every room and thing description, which the converter's per-statement
  patterns cannot span, and W.1 never bound a door to an exit, so `doorRefs` stayed empty;
  the transcript also had no active entity, used the retired `manage_session (action:
  recap)`, carried the pre-H8 decision token, and published stale counts. Separately,
  `resolveGoMovement` blocked an open-but-locked door while `handleGo` passed it, so a move
  answered `[OK]` without moving, and every keyed resource `list()` interpolated a raw id
  (a space is invalid in the authority position). `npm run test:appendix-w` now replays the
  published W.3 end to end — 32 interactions, 12 of 12 W.4 contracts — and the thirteen
  keyed families assert a valid, readable advertised address. REQ-277, REQ-196, REQ-199,
  REQ-201, REQ-022b. Evidence: `holonovel/DECISIONS.md` (G2 golden fixture replay).

### 2026-11-26 H2 — generated requirement index

Closed by `docs/plans/2026-11-26-h2-traceability/`.

- **F-IV-5 — no §9(3) traceability table. Resolved 2026-11-26.** Predicate: the record held
  151 visible per-REQ rows, a non-unique row count across per-delta tables, and Appendix E
  holds 1,329 unique REQs, so no single table covered every requirement exactly once. The
  record now carries `@section traceability` with one generated row per Appendix E REQ, each
  showing that REQ's own `_Check:` citation (717 name a test id, 4 a non-test surface, 608
  none); `npm run check-req-index` gates byte freshness and rejects a duplicate, missing, or
  unresolvable id. REQ-274 remains the gate token.

### 2026-11-26 independent verification — H8 and G6

Closed by `docs/plans/2026-11-26-independent-verification-h8-g6/`.

- **F-IV-1 — the decision id is not validated. Resolved 2026-11-26.** Predicate:
  `holonovel/src/index.ts:4462-4464` matched a pending workflow by kind and ignored the
  decision id. The responder now requires the stable decision name or the exact emitted
  prompt (whitespace-insensitive) and an enumerated option, returning `[NOT_FOUND]` with
  the valid values; the H8 regression block covers the bogus-id, bogus-option,
  empty-string, and advertised-kebab paths. REQ-042, REQ-104.
- **F-IV-3 — revert erases the vendor tier. Resolved 2026-11-26.** Predicate:
  `holonovel/src/index.ts:14518` set `wisdomManifest = null` and `novel.synthesis = null`.
  Revert now rebuilds the keyed Tier-1 manifest and writes a cleared store that hydrates
  the vendor tier after restart; the export projection still presents `synthesis: null`.
  REQ-103, REQ-225, REQ-227.

### 2026-11-18 codex pack as a fourth artifact kind

ROADMAP item 5, closed by `docs/plans/2026-11-18-codex-pack-kind/`.

- **F-CP-1 — the codex export shipped one-way. Resolved 2026-11-18.** The
  predicate: `holonovel/src/core/artifact-registry.ts:16` typed `ArtifactKind`
  as `"novel" | "adventure" | "ruleset"`, and `manage_artifact`'s `kind` enum
  (`holonovel/src/index.ts:11356`) enumerated the same three, so the
  `holonovel.codex/1` payload from `manage_codex (action: export)` had no
  admission path and an exported library could not cross hosts. Fixed in
  `docs/plans/2026-11-18-codex-pack-kind/`: `codex` joins the kind set with
  `<DATA_DIR>/codex/<slug>.json`, admission verifies the hash over
  `{schema, entries}`, a duplicate slug refuses rather than suffixes, and
  REQ-620/REQ-621 plus T738/T739 name the fourth kind.

### 2026-11-15 gate-retirement sweep — the streak is a candidate, not a decision

Closed by the 2026-11-15 gate-retirement sweep
(`docs/plans/2026-11-15-gate-retirement-sweep/`, 36 verdict rows in `review.md`). The
monthly ritual (`docs/workflow-cadence.md:50`) instructed a bare `npm run gate-cost --
--apply`, and the predicate behind it (`scripts/gate-cost-report.ts:96` at `675daeb`) was
`streak >= threshold && failures === 0` — a green-run count with no notion of what the
gate protects.

- **F-GR-1 — the retirement policy downgrades by streak alone, and the downgrade buys no
  wall clock. Resolved 2026-11-15.** Predicate that failed: `scripts/gate-cost-report.ts:96`
  marks a gate a candidate on the streak, and fast mode launches every gate concurrently
  (`scripts/run-gates.ts:217-224`), so an advisory gate still runs — measured
  `npx tsx scripts/run-gates.ts --fast` → 45 gates in 12.53 s wall with `test:ruleset-gates`
  at 12.32 s. At threshold 20 the old code nominated 36 of the 49 manifest gates, including
  `validate`, `typecheck`, `lint`, `check-script-discipline`, and `check-fingerprint-sync`.
  Replayed at `675daeb` in a scratch worktree, `--apply` wrote 36 advisory names; the new
  predicate writes nothing, because writability now requires a `coveredBy` cover in the
  manifest that resolves to another gate failing on the same finding class, and no gate
  declares one. `review.md` carries all 36 rows with the reason each has no cover. The
  report also prints the per-tier saving, so the full-mode seconds a retirement would buy
  are visible next to the fast-mode zero. The policy is not deleted: it can retire a gate
  once a genuine covering surface exists. No gate is retired by this entry, and
  `spec/audit/gate-retirement.json` still does not exist.

### 2026-11-15 U8 repo governance and content assets

Chunk U8 of the unscoped-surface review program
(`docs/plans/2026-11-15-unscoped-u8/`, 60 verdict rows in `review.md`). The
governance docs match the artifacts they describe except where a stale count, a
dead appendix range, an overstated corpus claim, a missing licence copy, or a
dangling scheduled pointer was repaired here; the program closes with this
chunk.

- **U8-F1 — the README install prerequisite contradicted its own design
  contract. Resolved (2026-11-15).** Predicate: `README.md:63` (the DESIGN
  comment) required "(Node.js 24+)" while the body (`README.md:220`) and the
  server package's engine floor (`holonovel/package.json:149-151`, `>=22`) say
  22+; the validator reads structure and voice, not the value
  (`scripts/validate-readme.ts:44-70`). The design line now reads 22+, so the
  user-facing prerequisite and the published package agree. Row 3.
- **U8-F2 — the server README undercounted the tool surface. Resolved
  (2026-11-15).** Predicate: `holonovel/README.md:57` said "36
  action-discriminator tools" while `holonovel/tool-definitions.json:3` records
  `tool_count: 37`, `holonovel/AGENTS.md:46,65,126` say 37, and every one of the
  37 entries carries a non-empty `action_enum`. The sentence now reads 37. Row
  20.
- **U8-F3 — the layer map put Appendix N in two files. Resolved
  (2026-11-15).** Predicate: `AGENTS.md:39` described
  `appendices-reference.md` as "A, D–S, T", a range that includes Appendix N,
  while `:40` assigns N to `appendices-fixtures.md`. The range now reads
  "D–M, O–S". Row 11.
- **U8-F4 — the vendored-corpus table claimed documents the tree does not
  hold. Resolved (2026-11-15).** Predicate:
  `holonovel/narrative_world_model/narrative/README.md:13` listed IF Craft
  Corpus as "(59 documents)" while `narrative/if-craft-corpus/` holds exactly
  `README.md` and `LICENSE`; the 59-document corpus is an upstream `pip`
  install (`:3-5` of that file). The cell now names the vendored files and says
  the corpus is an upstream install. Row 46.
- **U8-F5 — the container image omitted the licence its NOTICE cites. Resolved
  (2026-11-15).** Predicate: `holonovel/Dockerfile:22` copied `NOTICE.md` into
  the runtime stage while `holonovel/NOTICE.md:3` says "MIT-licensed (see
  `LICENSE.md`)"; the image shipped no `LICENSE.md`, so the referenced file was
  absent from the distribution. `LICENSE.md` now joins the COPY line, matching
  the npm tarball (which includes it by npm's licence-file rule). Row 33.
- **U8-F6 — a scheduled finding was referenced but never recorded, under two
  dead roadmap sections. Resolved (2026-11-15).** Predicate:
  `spec/audit/review-register.md:2978-2988` scheduled chunk P2 under
  `ROADMAP.md` § *§5.3 prompt-health and resource-presence* (a section the
  roadmap no longer holds) and § *Harness test-ID label hygiene*, then called
  F-P2-4 "the remaining scheduled item" although no F-P2-4 bullet exists in any
  register bucket. The §5.3 findings are resolved, and the residual is one
  zero-padded ID in a harness comment (`holonovel/scripts/test-narrative.ts:1205`
  named `T056`, which Appendix F does not define, beside the real `T723`). The
  label was corrected and the padding detector extended to comment tokens in the
  2026-11-15 roadmap-residuals session — see F-P2-4 under
  `## Resolved — 2026-11-15 roadmap residuals`. Row 35.

### 2026-11-15 U7 reference appendices and registries

Chunk U7 of the unscoped-surface review program
(`docs/plans/2026-11-15-unscoped-u7/`, 67 verdict rows in `review.md`). The
appendix catalogues and the registry artifacts they describe agree on every row
the gates can see; two attribution defects and one process defect are settled
here, and one provenance gap is scheduled.

- **U7-F1 — the program worklist named a gate that the manifest does not run.
  Resolved (2026-11-15).** Predicate:
  `docs/plans/2026-11-10-unscoped-surface-review/worklist.md:287-289` listed
  `check-registry` among U7's already-gated checks, while `check-registry` is the
  network-bound MCP-registry publisher check (`package.json:77`,
  `scripts/check-registry-publish.ts:1-18`) and is absent from
  `scripts/lib/gate-manifest.ts`; the manifest gate with the adjacent name is
  `check-registers` (`:162-165`). The line now names the manifest gates the chunk
  actually leans on.
- **U7-F2 — thirteen Appendix E rows were pinned to a date with no release.
  Resolved (2026-11-15).** Predicate: `spec/appendices-reference.md:97-99` states
  that the version pins are CalVer date-stamps matching CHANGELOG entries, and
  thirteen rows of the §5.15 tool-surface family (`:1334-1360` region) carried
  `2026-10-19`, a date on which `CHANGELOG.md` has no entry (the nearest are three
  `## 2026-10-20 — …` headings, including `— Tool Surface Contract` at `:4260`)
  and on which no commit exists. `git log -1 --format=%cs -L
  '/^\*\*REQ-567 /,/^\*\*REQ-/':spec/02-requirements.md` puts the family's last
  change at 2026-10-20 (`012c491`). All thirteen pins now read `2026-10-20`.
- **U7-F5 — the plan's sample rule resolved IDs against one spec file. Resolved
  (2026-11-15).** Predicate: `plans/2026-11-15-unscoped-u7.md`'s sample rule
  grepped `spec/02-requirements.md` only, while REQs are also defined in
  `spec/03-build.md` (`:850,1338,1363` for REQ-299, REQ-141g, REQ-208a),
  `spec/07-independent.md` and `spec/08-synthesis.md`; running the narrow rule
  manufactured three false misses. The sample was re-run over `spec/*.md` and the
  deviation is recorded in `review.md`'s method note.

### 2026-11-15 U6 synthesis and fixtures

Chunk U6 of the unscoped-surface review program
(`docs/plans/2026-11-15-unscoped-u6/`, 66 verdict rows in `review.md`). The
runtime half of §11 is largely present and every harness on the fixture surface
is green; three gaps in the internal-synthesis path are scheduled, and one
fixture/waiver conflict is repaired. The two process findings close the U5
close-protocol debt.

- **U6-F1 — the U5 close protocol's ROADMAP half was not run. Resolved
  (2026-11-15).** Predicate:
  `docs/plans/2026-11-10-unscoped-surface-review/worklist.md:312-313` makes
  advancing `ROADMAP.md` step 5 of every chunk close, and the roadmap's
  unscoped-surface sweep pointer still read "U5 is next" after U5 closed at
  `5980ed2` with `LOOP PAUSED`; the
  register half of step 5 did run (the
  `## Resolved — 2026-11-15 U5 artifacts and publication` section below). The
  pointer now names the next chunk, and this increment exercised it twice — into
  U6 at Phase 0 and into U7 at close.
- **U6-F2 — the program worklist carried stale appendix anchors. Resolved
  (2026-11-15).** Predicate: `worklist.md:257-258` gave X `:970`, Y `:1080`, and
  Z `:1119`, while the appendices begin at
  `spec/appendices-fixtures.md:974,1084,1123`. The Prose line now carries the
  appendix anchors.
- **U6-F6 — Appendix Z.1 stated a tool-registration outcome the recorded waiver
  forbids. Resolved (2026-11-15).** Predicate:
  `spec/appendices-fixtures.md:1194-1197` required `tools/list` to include
  `lookup_spell` and `lookup_monster`, while REQ-372d
  (`spec/02-requirements.md:3863-3865`) limits a waiving build to Wisdom and
  `holonovel/DECISIONS.md:1775` records REQ-373 as a terminal builder-scope gap
  whose branch T424 exercises with no tools registered. Z.1 now names the waiver
  branch beside the normative expectation, so neither the spec nor the reference
  build is contradicted.

### 2026-11-15 §7.3a record and P60 vocabulary

The two remaining P1 findings from chunk U3
(`docs/plans/2026-11-14-unscoped-u3/`), closed by the increment at
`docs/plans/2026-11-15-prompt-construction-p60-vocabulary/`.

- **F-U3-3 — §7.3a's builder documentation duty is unmet. Resolved
  (2026-11-15).** Predicate: `spec/04-runtime.md:103-105` requires builders to
  document prompt construction per clause in `holonovel/DECISIONS.md`, and no
  such entry existed. The record now sits under `### Prompt construction
  conventions — 2026-11-15` with one bullet per clause, each naming its
  `holonovel/src` predicate; the scene-type clause was also unimplemented
  (no tone directive in `composeNarrationClearance`), so it shipped under
  `REQ-598a` with `T788`. Row 5.
- **F-U3-4 — P60's target token is outside the archetype vocabulary. Resolved
  (2026-11-15).** Predicate: `spec/04-runtime.md:500` read `Session → Surface`,
  while `scripts/validate.ts:1051` defines twelve archetypes and `:1054-1068`
  had no `Surface` alias; the citing coupling row is `[non-property]`
  (`:620`), exempt from archetype matching (`scripts/validate.ts:1181`), and no
  predicate read pattern tuples, so the drift was invisible. P60 now reads
  `Session → Session` (the bucket P59 already uses for a session-configuration
  knob), and `unresolvedPatternRuleTokens` (`scripts/lib/req-checks.ts`) fails
  `npm run validate` on any token outside the vocabulary or its alias map —
  demonstrated red on `Surface` before the retarget and green after. §7.7.1b
  states the duty (`spec/04-runtime.md:649-657`) and T420/T421/T434 assert it.
  Row 10.

### 2026-11-14 U3 runtime conventions

Chunk U3 of the unscoped-surface review program
(`docs/plans/2026-11-14-unscoped-u3/`, 28 verdict rows in `review.md`). One P0
prose defect was demonstrated against its predicate and is fixed here; the
increment touches no code.

- **F-U3-5 — the pattern-rule range was stale in seven places. Resolved
  (2026-11-14).** Predicate: §7.7.0 defines P1–P61
  (`spec/04-runtime.md:339-500`), §7.6 cites P60/P61 (`:136,224-226`), and
  §7.7.1a cites both (`:619,632`), while `spec/04-runtime.md:648`,
  `spec/01a-constitution.md:116`, the REQ-369a body
  (`spec/02-requirements.md:3811`), the REQ-370a body (`:3816`), and Appendix T
  rows at `spec/appendices-reference.md:1880,1881,1894` still bounded the set
  at P1–P59. The range now reads P1–P61 at all seven sites; the validator
  iterates parsed rules (`scripts/validate.ts:1165-1174`), so no gate depended
  on the literal. `validate:sdd` stays at 0 errors, 296 warnings. Row 12.

### 2026-11-14 U2 build process and tooling

Chunk U2 of the unscoped-surface review program
(`docs/plans/2026-11-14-unscoped-u2/`, 35 verdict rows in `review.md`). Five P0
prose defects were demonstrated against the predicates named in each entry and
are fixed in this increment; no fingerprint-bearing section (§6.3, §6.4.2) was
touched.

- **F-U2-1 — the Holonovel coverage map claimed mechanical verification.
  Resolved (2026-11-14).** Predicate: `checkPatternBufferCoverageMap` slices the
  assembled text from the §6.6 marker (`scripts/validate.ts:922-925`) to
  `**Fingerprint-driven Pattern Buffer scoping.**` (`spec/03-build.md:1690`), so
  it reads the ruleset map at `:1428` and never the Holonovel map at `:1926`;
  that map nonetheless said it "is mechanically verified by
  `scripts/validate.ts`" and that its gaps "block assembly"
  (`:1931-1937`). The prose now states that the §6.6 map's REQ completeness is
  what validation enforces, and that a gap in the Holonovel table is a review
  finding. Row 15.
- **F-U2-2 — the map said every phase's directive names its files. Resolved
  (2026-11-14).** Predicate: `grep -c '\*Prepare:\*' spec/03-build.md` = 6
  (`:204,446,543,607,981,2002`) against 15 phase rows
  (`spec/build-phase-map.md:13-27`), while `checkPreparePhaseMap`
  (`scripts/validate.ts:1343-1377`) iterates directives only and cannot see a
  row without one; the same page's header says the directives "do not
  independently specify file lists" (`:7-9`). The loading convention now
  distinguishes phases that carry a directive from those that load their row
  alone. Row 33.
- **F-U2-3 — the stated peak working set contradicted its own row. Resolved
  (2026-11-14).** Predicate: the Convergence row is 9,200 tokens
  (`spec/build-phase-map.md:18`) while the peak claim said "~8,000 tokens
  (Convergence)" and derived a 73% reduction from it (`:33-34`);
  (30,000−9,200)/30,000 = 69%. The claim now reads 9,200 / 69%. Row 35.
- **F-U2-4 — the Editorial delta class claimed tooling-only edits. Resolved
  (2026-11-14).** Predicate: `classifyDelta` returns `patch` only when nothing
  was added, removed, or modified and no section changed
  (`scripts/lib/spec-delta-classify.ts:47`), so a tooling-only change — which
  touches no REQ — classifies `patch`, while the table assigned it to Editorial
  (`spec/03-build.md:2022`). The Patch row now names spec-tooling and
  verification-only edits; Editorial is REQ-body repair only. Row 16.
- **F-U2-5 — "six steps" over a seven-row table. Resolved (2026-11-14).**
  Predicate: the construction table carries Step 1–7 (`spec/03-build.md:464-470`,
  Step 7 = Package) while the lead-in said "The six-step order below" and "built
  in six steps" (`:455,460`). The prose now says seven steps, of which six are
  construction and Step 7 is packaging. Row 4.

### 2026-11-14 U1 foundations and constitution

Chunk U1 of the unscoped-surface review program
(`docs/plans/2026-11-14-unscoped-u1/`, 80 verdict rows in `review.md`). Four
findings were demonstrated prose defects and are fixed here; F-U1-3's
enforcement gap closed in the 2026-11-14 sentence-count increment, and the
enforcement checks the others cited all exist.

- **F-U1-1 — Appendix M called `action-conflicts` report-only. Resolved
  (2026-11-14).** Predicate: `scripts/lib/gate-manifest.ts:262-265` runs
  `action-conflicts --check` in both gate modes, and
  `scripts/action-conflicts.ts:12-15,30` exits 1 on a candidate group outside
  `spec/audit/action-conflicts-baseline.json`, while
  `spec/appendices-reference.md:2847-2848` said "report-only; not a gate". The
  checklist item now states the gate, the baseline, and the manual
  adjudication. Row 49.
- **F-U1-2 — Standing Rule 10 named G4 and G5 as its verifiers. Resolved
  (2026-11-14).** Predicate: `spec/05-verification.md:95` defines G4 as the
  derived-catalogue tests and `:111` G5 as the Pattern Buffer; neither inspects
  prompt text, and no harness asserts the rule (grep over
  `holonovel/scripts`). Rule 10 (`spec/01a-constitution.md:50-54`) now states
  the inspection check and that G4 carries no derived test. Row 13.
- **F-U1-4 — the SDD enforcement list overstated the SHALL-count severity.
  Resolved (2026-11-14).** Predicate: `scripts/validate.ts:247-252` flags 9–12
  clauses with "review for splitting" and >12 with "almost certainly
  multi-contract"; `:2245` downgrades the first band to a warning even under
  `--sdd-strict`, so only >12 errors. Appendix M (`:2947`, `:2960-2963`) now
  states both bands. Row 64.
- **F-U1-3 — the ≤8-sentence rule was stated as mechanically enforced but was
  never counted. Resolved (2026-11-14, sentence-count increment).** Predicate:
  `checkReqSentenceCount` (`scripts/lib/req-checks.ts`), called from
  `checkReqShape` (`scripts/validate.ts:257`), errors under `--sdd-strict` when
  the shared-splitter count (`scripts/lib/parse-spec.ts:188-200`) exceeds eight;
  no predicate read that count before the change. Appendix M (`:2949`, `:2867`)
  and `AGENTS.md:173-174` now name the counted region — the body truncated at
  `*Acceptance criterion:*`, a trailing `_Check:_` inside the count. The seven
  over-limit bodies (REQ-072c1, REQ-078c2, REQ-096d1, REQ-200, REQ-232a,
  REQ-246b1, REQ-318a) were compressed to eight sentences, all ≤800 characters.
  Verified by `scripts/test-req-checks.ts` (nine-sentence error, eight-sentence
  pass, acceptance-criterion exclusion, no soft-band phrase). Rows 54 and 63.

### 2026-11-14 briefing section ordering

- **F-S3 — the briefing's section order deviates from REQ-109d/109e. Resolved
  (2026-11-14).** Predicate was the statement-order emission in
  `holonovel/src/index.ts` (`composeBadgeBriefing`, pre-change `:17102-17734`):
  `### Point of view` followed `### Novel Setup` and `### Narrative threads`
  followed `### Autonomy`, while REQ-109e requires decision-critical groups to
  precede supplementary ones. The composer now walks a single ordered
  `BRIEFING_SECTIONS` registry (decision-critical layer first, REQ-281b's
  threads-before-combat adjacency, who-they-are heading the supplementary
  layer), and REQ-109d/REQ-109c2 were amended so the within-layer order and the
  cross-layer placement are both determinate. Exercised by T109 (ordering legs,
  GM and Player), T66 (override order/filter/persistence), and T149 (the
  supplementary sections truncate before the decision-critical ones).

### 2026-11-14 §5.3 citation repair

The three §5.3 citation findings scheduled under the 2026-11-09 chunk-P2 sweep
were resolved in the §5.3 citation-repair increment (plan
`docs/plans/2026-11-14-s5-3-citation-repair/`). Two assertions were written;
five Check trailers were re-pointed to exercised IDs. The cold plan review
proved that two acceptance criteria run deeper than the implementation, so
their depth is scheduled rather than claimed (F-P2-5).

- **F-P2-1 — REQs citing T22 with no implementing harness. Resolved
  (2026-11-14).** T22 now exists at
  `holonovel/scripts/test-output-contracts.ts:2515` and asserts the prompt
  lifecycle: a served title on every prompt, a description on every declared
  argument, exactly one user-role message per `prompts/get`, a runtime-installed
  stub prompt/tool appearing without restart, and the prompt/tool absent after
  removal and restart. The zero-padded `T022` token at
  `holonovel/scripts/test-backfill.ts:210` is a different assertion and is
  handled by F-P2-4. REQ-078d keeps its T22 citation, which is now exercised.
- **F-P2-2 — REQ-024a cites T35 with no implementing harness. Resolved
  (2026-11-14).** T35 now exists at
  `holonovel/scripts/test-output-contracts.ts:2593`: fixture-only tool names are
  absent from the target ruleset's scoped `tools/list`, present as
  `<slug>_<name>` in the full catalog when a package declares them, and each
  entry carries the package-declared title so REQ-024a's title clause is
  evidenced. The Appendix F row was narrowed to that implementable surface (the
  Appendix B fixture is spec prose, not an installable package).
- **F-P2-3 — REQs citing stale test IDs whose behaviour is exercised under
  another ID. Resolved (2026-11-14).** The Check trailers now cite the closest
  exercised assertion: REQ-025c cites `T15, T22, T93, T105` (the live-count leg
  is T22's); REQ-138b cites T152; REQ-139 cites T153; REQ-057b cites T39 (which
  asserts the `[NOT_FOUND]` enumeration and the "Did you mean" hint). The
  build-mode convergence rows T45/T154/T165/T166/T167/T168/T170 keep their
  Appendix F attribution and no longer appear as runtime Check citations.

### 2026-11-13 trust-core error envelope

The five error-envelope findings of the 2026-11-09 chunk-P1 sweep were resolved
in the trust-core error-envelope increment (plan
`docs/plans/2026-11-13-trust-core-error-envelope/`). Each predicate was
re-confirmed at `8edaa54` before the change and re-cited at its post-change
line; each resolution names the harness that now exercises it.

- **F-P1-1 — GM-only refusals were bare `[FORBIDDEN]`, not `[ERROR] [FORBIDDEN]`.
  Resolved (2026-11-13).** Predicate was `holonovel/src/core/state.ts:1213-1226`
  (thrown `[FORBIDDEN] … Corrective action: …` inline) reaching
  `core/server.ts:70-75` and the SDK catch. A thrown categorical refusal is now
  converted innermost by `normalizeRefusal` (`index.ts:270`) into `err()`'s
  envelope and composed at `index.ts:304`, so the text is `[ERROR] [FORBIDDEN]`
  with exactly one standalone `Corrective action:` line and a structured result.
  Exercised by T178.

- **F-P1-2 — SDK schema errors were re-labelled `[ERROR] [INVALID_INPUT]`.
  Resolved (2026-11-13).** Predicate was the `createToolError` override at
  `index.ts:236-251` (pre-change). The override is deleted; the SDK's own
  `-32602` validation result stands with no REQ-002 category (REQ-001b2).
  Exercised by T180.

- **F-P1-3 — `raw()` emitted an undeclared `RAW` status. Resolved
  (2026-11-13).** Predicate was `index.ts:3358-3360`. `raw()` now reports
  `classifyStatus(text)` over the declared vocabulary
  (`DECLARED_STATUSES`, `index.ts:246`; `classifyStatus`, `:248`;
  `raw()`, `:3412`). Exercised by T632.

- **F-P1-10 — structured errors omitted valid values. Resolved
  (2026-11-13).** Predicate was `err()` at `index.ts:3200-3205` building
  `Valid values: …` into the text only. `parseValidValues` (`index.ts:3245`)
  now mirrors that enumeration into `structuredContent.values` from the same
  string. Exercised by T634.

- **F-P1-11 — dispatcher refusals carried no structured result. Resolved
  (2026-11-13).** Predicate was `guardToolCall` returning `{content, isError}`
  at `index.ts:1951`/`:1959-1965`/`:1969` (pre-change). `dispatcherRefusal`
  (`index.ts:1956`) now supplies `status`, `category`, and `corrective_action`,
  and the ruleset-scope site uses `refusalResult`. Exercised by T180b.

- **F-P1-12 — badge-switch audit omitted the old badge. Resolved
  (2026-11-13, already implemented).** `set_badge` records
  `{from: previous, to: badge}` and T8 asserts both
  (`test-output-contracts.ts:489-490`); the row was stale.

### 2026-11-14 trust-core output channel

The two implementation findings of the 2026-11-09 chunk-P1 sweep's output
bullet were resolved in the output-channel increment (plan
`docs/plans/2026-11-14-trust-core-output-channel/`). Each predicate was
re-confirmed at `f175b26` before the change and re-cited at its post-change
line; T13 (extended) and T221 (rewritten) exercise both.

- **F-P1-5 — `output://` payloads were not badge-filtered. Resolved
  (2026-11-14).** Predicate was `index.ts:15474-15481` (a `Map<string,string>`
  resolver with no badge check). `outputStore` now holds
  `{ text, pointer, badge }` (`index.ts:3493`), `outputReadable` applies
  exact-badge-or-Editor (`:3494`), and the resolver returns one non-disclosing
  `[ERROR] [NOT_FOUND]` body for absent, evicted, denied, and never-existent
  pointers (`:15548`). The store's second reader, `contextSectionTexts`
  (`:1643-1676`), selects the newest visible payload and reports its tokens, so
  a Player no longer counts a GM payload. The same change fixed two defects on
  that surface: the store key was `search_rules` (not a registered tool name,
  REQ-179a) and an absent pointer returned bare `{"error":"not found"}` JSON
  instead of REQ-179b's `[ERROR] [NOT_FOUND]` eviction message. REQ-004,
  REQ-179a, REQ-179b, REQ-179c, REQ-445. Exercised by T13
  (`test-output-contracts.ts`) and T221 (`test-backfill.ts`).
- **F-P1-6 — truncation covered four ruleset surfaces only and measured UTF-16
  length. Resolved (2026-11-14).** Predicate was `index.ts:3486-3496`
  (`text.length`, six call sites). `truncateResult` (`:3514`) sits in the
  registration chain (`:318`), measures `Buffer.byteLength(…, "utf8")`, and the
  six call sites are deleted. A single machine-readable JSON document is
  delivered intact (REQ-180c), discovered in execution: `spec_health` is ~47 KB
  and truncating it invalidated every `JSON.parse` consumer. REQ-004, REQ-180b,
  REQ-180c. Exercised by T13, whose byte-vs-character leg uses a 60-character
  CJK payload.

### 2026-11-14 trust-core error-envelope remainder

The three deferred findings of the 2026-11-13 increment were resolved in the
error-envelope-remainder increment (plan
`docs/plans/2026-11-14-trust-core-envelope-remainder/`). Each predicate was
re-confirmed before the change and re-cited at its post-change line.

- **F-P1-14 — returned `err()` results carried no `isError: true`. Resolved
  (2026-11-14).** Predicate was `index.ts:3231` (`err()` built
  `{content, structuredContent}` only). `err()` now sets `isError: true as
  const` (`index.ts:3255-3264`) and `raw()` sets it when the classified status
  is `ERROR` (`:3436-3443`), so parser-command errors carry it too.
  `refusalResult` folded into `err()`. REQ-001b1. Asserted by T783
  (`test-output-contracts.ts:293`) and the G2 envelope sweep
  (`:783-790`).
- **F-P1-15 — SDK parameter-validation results carry no structured result.
  Resolved by specification scoping (2026-11-14).** Predicate was REQ-548c's
  "every error response" against REQ-001b1's "no REQ-002 taxonomy"
  (`02-requirements.md:80-82`). REQ-548c now scopes to tool-level errors that
  carry a REQ-002 category and states that SDK validation failures surface
  with `isError` and no structured result. REQ-001b1, REQ-548c. Asserted by
  T180 (`test-output-contracts.ts:276-291`, `structuredContent ===
  undefined`).
- **F-P1-16 — the ruleset lookup `Valid values:` enumeration was not
  badge-filtered. Resolved (2026-11-14).** Predicate was the raw
  `pkg.model[collection]` enumeration (`index.ts:2311-2313`, now
  `:2292`). New REQ-210c declares an entry `badge_scope`;
  `rulesetEntryVisible`/`visibleRulesetCollection` (`index.ts:2252-2266`)
  apply it to lookup resolution, the enumeration, the hint, and `info`
  resolution. REQ-002c1, REQ-445, REQ-210c. Asserted by T179
  (`test-ruleset-nonovel.ts:271`). The index-backed `search` surface carries
  no badge data and is scheduled as F-P1-17.

### 2026-11-14 ruleset search badge scope

F-P1-17 of the 2026-11-09 chunk-P1 sweep was resolved in the ruleset search
badge scope increment (plan
`docs/plans/2026-11-14-ruleset-search-badge-scope/`). The predicate was
re-confirmed at `ddd0e48` before the change and re-cited at its post-change
lines; T784 exercises every surface.

- **F-P1-17 — index-backed ruleset search disclosed GM-only entries. Resolved
  (2026-11-14).** Predicate was `rulesets.ts:656-673` (a search with no
  visibility filter) feeding `index.ts:2343`/`:2347` and `:13699`/`:13701`, plus
  the `category`-only resource proxy (`:15001-15004`). `RulesetIndexEntry` now
  declares `badge_scope?` (`rulesets.ts:60-69`) and `search` filters through a
  predicate on both return paths, blank query included (`:665-682`). The host
  composes `visibleIndexEntry` with `rulesetEntryVisible`
  (`index.ts:2274-2281`) through `searchIndexVisible` (`:2283-2285`), so hits
  and the reported match total are both post-filter and an all-invisible query
  returns `[NOT_FOUND]` with no entry and no count. The `ruleset://` read
  filters its candidates before the anchor lookup and answers `[NOT_FOUND]`
  instead of a scope-confirming `[FORBIDDEN]` (`:15010-15023`). REQ-002c1,
  REQ-210c, new REQ-210d, REQ-445. Asserted by T784
  (`test-ruleset-nonovel.ts:325`), including the blank-query and legacy-package
  legs.

### 2026-11-13 §5.4 remediation

The four implementation findings of the 2026-11-09 chunk-P3 sweep were
resolved in the §5.4 remediation increment (plan
`docs/plans/2026-11-13-s5-4-remediation/`). Each predicate was re-confirmed at
`842a71e` before the change. The one remaining citation finding of that sweep
(F-P3-8) is closed in the next subsection.

- **F-P3-5 — end-Novel disposal is not recorded in the audit log. Resolved.**
  Predicate was `holonovel/src/core/state.ts:1939` (`endNovel` moved the file
  to `.trash` with no audit entry). The disposal now appends `end_novel`
  through `state.audit` before the move, refuses before mutating when fewer
  than three audit slots remain, and records `end_novel_failed` when a move
  fails (the primary rename is the last move, so a failure leaves the Novel
  live). REQ-140, REQ-447. Asserted by T158 in
  `holonovel/scripts/test-persistence.ts`.
- **F-P3-6 — creation equipment lacks the ruleset source. Resolved.**
  Predicate was `holonovel/src/index.ts:4530-4532` (items became
  `{ name, quantity: 1 }`, and `equipment: []` was always written). Each
  assigned item now carries the package-declared source or the bound ruleset
  slug, and the `equipment` key is omitted when nothing was assigned.
  REQ-152a, REQ-152b. Asserted by T468 in
  `holonovel/scripts/test-character-creation.ts`.
- **F-P3-7 — a failing declared formula is not a named creation error.
  Resolved.** Predicate was `holonovel/src/core/character-creation.ts:370`
  (the throw escaped both creation paths). `computeDerived` now names the
  statistic, label, and formula, and both creation paths return
  `[ERROR] [INVALID_INPUT]` with a package-side corrective action. REQ-399b.
  Asserted by T468.
- **F-P3-9 — the drain-atomicity fix has no in-tree assertion. Resolved.**
  Predicate was `holonovel/src/index.ts:4252` (the workflow drained before the
  build). The whole compute block now runs before the drain, and the shipped
  fixture package supplies the ruleset-backed creation the harness breaks.
  REQ-190, REQ-399b. Asserted by T468.

### 2026-11-13 §5.4 citation repair

- **F-P3-8 — REQ-104c cites Automated T103 with no harness. Resolved.**
  Predicate was `scripts/validate.ts:1439-1441` (`gatherExercisedIds` collects
  IDs only from an executed `test("…")` call) with no harness title carrying
  `T103`. Four `T103/REQ-104c` assertions now run in
  `holonovel/scripts/test-workflow.ts`: quick-create undo removes the character
  and leaves the roster unchanged, step-by-step undo does the same, undo is
  refused while a creation decision is pending, and a drained stack returns
  `[STATE_CONFLICT] Nothing to undo`. Writing the assertion exposed a real
  defect — both ruleset-free creation paths mutated without a snapshot, so the
  first two assertions failed at `554a446` — fixed at
  `holonovel/src/index.ts:4813` (quick) and `:4263` (workflow completion).
  REQ-041, REQ-104c. Coverage register refreshed; T103 now appears on the
  REQ-104 row. Plan `docs/plans/2026-11-13-s5-4-citation-repair/`.

### 2026-11-13 server-suite red baseline

Cleared in the 2026-11-13 red-baseline increment (plan
`docs/plans/2026-11-13-server-suite-reds/`). Baseline before the change:
`test:fingerprints` 11/5, `test:identity` 25/1, and all five Holosuite tiers
failing; `npm --prefix holonovel run test:all` 49 passed, 7 failed.

- **F-RB-1 — the load-time format-migration save ignores
  `TTRPG_AUTO_MIGRATE`. Resolved.** Predicate was
  `holonovel/src/core/state.ts:1696` (`if (migrated && !restoredThisSession)
  saveNovel(...)`), which rewrote a v1 Novel on every boot, stamped
  `data_format`, cleared the `[data-stale]` advisory, and fatally broke
  REQ-393's byte-for-byte preservation. The sidecar is now adopted in memory
  and its unlink deferred to a successful primary write; the load-time save is
  gated on one exported switch predicate shared with `src/index.ts`. T460,
  T501, T503, T774, and T775 pass. REQ-092f, REQ-393, REQ-423, REQ-651,
  REQ-652.
- **F-RB-2 — the state hash covers the per-process `connection_counter`.
  Resolved.** Predicate was `STATE_HASH_EXCLUDED_KEYS`
  (`holonovel/src/core/state-hash.ts:13-22`) omitting a field that REQ-173a
  increments once per process, so `novel/restart_state_stable` reported
  `changed: _checksum,connection_counter`. The key is excluded, the projection
  advances to v3, and the diagnostic projects through the same shape as the
  hash. REQ-601, REQ-602.
- **F-RB-3 — 27 Holosuite evidence anchors did not resolve. Resolved.** Each
  predicate was a `path:line#symbol` whose line no longer held the symbol
  (e.g. `state.ts:2527#saveNovel`, now `:2867`; `index.ts:9945` held
  `context_report`, `recap`, and `visibility_check` before code motion). All
  are repointed to the definition or dispatch site; ambiguous choices resolve
  to the function/handler rather than a call site or description prose.
  REQ-141m.
- **F-RB-4 — T772 compared a record a briefing legitimately mutates.
  Resolved.** Predicate was `holonovel/scripts/test-identity.ts:419`
  (`JSON.stringify(again) === JSON.stringify(gmGet)`) across a GM briefing that
  records the NPC's first appearance (`index.ts:16776 → 17219`); the observed
  delta was the `appearance_*` fields only. The assertion now requires the
  identity block and its version and compares them canonically, which is
  REQ-649's claim. REQ-075c, REQ-649.

### 2026-11-13 §5.6 clock interaction models and combat turn report

Resolved in the 2026-11-13 clock/combat-report increment (plan
`docs/plans/2026-11-13-5-6-clock-combat-report/`).

- **F-P3B1-6 — clock interaction models are unimplemented. Resolved.**
  `manage_countdown (action: set)` now exposes `clock_type` (danger, racing,
  linked, tug_of_war, faction, mission), `opposes`, and
  `link_countdown(parent_name, child_name)`; `advance` accepts
  `retreat_countdown`. Racing pairs resolve a winner or a tie, a linked child
  stays locked and renders indented until its parent fires, a tug_of_war clock
  retreats without firing, and a decrement-direction mission clock ticks once per
  `manage_novel (action: resume)`. T271 asserts all five models
  (`holonovel/scripts/test-backfill.ts`). REQ-073a1, REQ-073a2.
- **F-P3B1-7 — the combat turn report is not audit-derived. Resolved.**
  `manage_combat (action: advance)` derives the report from the audit entries
  after the last `init_combat`/`advance_combat` boundary, reports the resolved
  participant (not the next one), lists actions, rolls, and state changes, and
  reports "took no action" when the turn left no mutation. Statless participants
  (dangers and NPCs with absent/empty `stats`) carry lowercase `[auto]` and their
  description sentence. The briefing gains the REQ-043e combat group (round, turn
  order, current participant, Player redaction) replacing the single summary
  line, and `spec_health` gains `total_combat_rounds` (REQ-043d). T110 and T162
  assert the behaviour. REQ-043b, REQ-043c, REQ-043d, REQ-043e.

### 2026-11-12 assembler appendix completeness (H-4)

Resolved in the 2026-11-12 assembler-completeness increment. The defect sat in
the assembly step, not in the spec sources: `parseAppendices` discarded every
part of an appendix source that did not begin with `## Appendix <letter>`.

- **H-4a — Appendix O.8–O.13 were dropped from `holonovel.md`.** The
  separator-filter parser (`scripts/assemble.ts:52-73` at HEAD) discarded the
  four continuation blocks after the intra-appendix rules at
  `spec/appendices-reference.md:3108,3131,3158,3184`; the assembled spec cited
  the O.11/O.12/O.13 constants from §5 bodies and Appendix F rows T91/T770
  (`holonovel.md:10883`, `:11442`) while carrying none of them.
  `parseAppendices` now slices by heading boundaries
  (`scripts/lib/appendices.ts`), so text between two headings always belongs to
  the preceding appendix; four self-tests in `scripts/test-spec-tooling.ts` pin
  it (continuation retention, reconstruction invariant, duplicate failure, the
  assembled O.8–O.13 pin). REQ-434, REQ-436, REQ-438, REQ-440, REQ-441,
  REQ-097, REQ-129, REQ-273, REQ-571, REQ-593, REQ-629, REQ-630, REQ-632,
  REQ-648.
- **H-4b — the fixture coverage matrix was dropped.** The leading block of
  `spec/appendices-fixtures.md` (`## Fixture Coverage Matrix`, carrying the
  per-ruleset annotation SHALL) was neither `# Appendices` nor an appendix
  heading, so the old parser discarded it. The parser returns it as a preamble
  and assembly emits it immediately before the first appendix that file defines
  (between Appendix A and Appendix B).

### 2026-11-12 harness failure remediation (H-1..H-3)

Resolved in the 2026-11-12 harness-failure increment. Both findings were
HEAD-red assertions the previous increment's baseline recorded.

- **H-1 — an unanchored restatement outranked the cited event.** `checkRecord`
  treated a fact with `anchor === null` as satisfying any cited ordinal, because
  `anchorMismatch` only rejected a *different* non-null anchor; the T752 campaign
  thread "Kael now regards Anna as ally" (`holonovel/src/index.ts:1091`) supplied
  such a fact and `confirmed` won (`holonovel/src/core/divergence.ts:364`,
  `:379`). The check now evaluates both polarity sets over the event-anchored
  subset when the record cites an ordinal and that subset is non-empty
  (`considered` in `checkRecord`); CR-3's false-outcome-before-displaced order is
  unchanged among the facts considered. Appendix O.13 records the precedence.
  T752 adds an assertion that the displaced verdict cites an anchored event.
- **H-2 — the share license gate read the embedded payload, not the loaded
  module.** `export` ran the Appendix U check only when `embedded` carried
  provenance (`index.ts:12688`), and `embeddedAdventureContent` returns the
  generated adventure first with `provenance: null` (`:12364-12366`), so a
  loaded non-redistributable module never reached the refusal while a generated
  adventure was active. `shareLicenseRefusal` now resolves
  `novel.adventure_slug` directly and runs before embedding. A generated-only
  share no longer writes the spurious `export_license_unattributed` entry
  (pinned by T740).
- **H-3 — both-active share embeds only the generated adventure (Closed-P3).**
  `embeddedAdventureContent` still prefers the generated payload while
  `manifest.adventure_module_slugs` names `novel.adventure_slug`
  (`index.ts:12364`, `:12724`); REQ-132c permits coexistence and REQ-096m does
  not say which wins. No gate demonstrates a failure, and a multi-adventure
  bundle key is a format change. Recorded, no action.

### 2026-11-12 §5.6 audit, condition, and vow lifecycle remediation

Resolved in the 2026-11-12 increment. The three findings share one seam: the
audit log and the lifecycle gates that write to it.

- **F-P3B1-4 — condition tools refused the Player and wrote no audit entry.**
  `conditionAccessRefusal` is the single predicate behind `apply` and `remove`:
  the GM/Editor may act on any entity or NPC, the Player only on
  `novel.active_entity_id`, and Observer is refused (`holonovel/src/index.ts`
  `conditionAccessRefusal`). Both successful mutations audit before saving —
  `apply_condition` (with `rounds` when supplied) and `remove_condition`; the
  duplicate/absent `[WARNING]` paths write nothing. T258 now covers self-apply,
  self-remove, other-entity `[FORBIDDEN]` naming the target, Observer refusal,
  and the entry counts.
- **F-P3B1-5 — audit coverage gaps.** `set_badge` captures the previous badge,
  audits `{from, to}` before `saveNovel` (`index.ts`, `set_badge` handler), so
  REQ-040c's old/new pair persists with the switch. `StateManager.appendAuditEntry`
  is the shared entry writer; `snapshot()` calls it when the depth ceiling
  evicts the oldest clone, recording `[snapshot-truncated]` with the badge and
  the discarded snapshot's `last_mutation_at` (`core/state.ts`, `appendAuditEntry`
  and `snapshot`). The isolated `T10/REQ-041b` assertion pins
  `TTRPG_MAX_SNAPSHOT_DEPTH=10`, mutates twelve times on a fresh Novel, and
  observes exactly two entries with the chain still valid. All four vow
  mutations audit before saving — `set_vow`, `advance_vow`, `resolve_vow`,
  `forsake_vow`, plus `vow_countdown_filled` and `vow_countdown_removed`.
- **F-P3B1-8 — vow lifecycle gaps.** `resolve` is gated on
  `milestones >= rank_track` or a filled `vow:<name>` clock, before
  `novelSnapshot()` (a refusal pushes no snapshot); the linked clock is created
  empty by the accepted suggestion (`ticks: 0`, `total` = rank track,
  `direction: increment`, `clock_type: mission`), fills one tick per milestone,
  and is retained at fill so REQ-322d's eligibility is real rather than
  vacuous; resolve/forsake remove it and audit the removal. Consequences become
  a `consequence` story entry anchored `vow:<name>` (never the live scene, so
  an open decision is not silently cleared) and respect
  `TTRPG_MAX_STORY_ENTRIES`. `DIFFICULTY_TRACKS` now matches REQ-289b
  (10/20/30/40/50), with the update path preserving a stored track on a
  same-difficulty re-set. Resolved vows render "fulfilled" and forsaken vows
  `[vow-forsaken]` in the recap. T335 (two vows) and the widened T369 cover the
  gate, the fill, the consequence, the marker, and the audit entries.

### 2026-11-12 §5.6 typed recap payload remediation

Resolved in the 2026-11-12 increment. `manage_context (action: recap)` now
carries the machine-readable structure REQ-072b requires in its structured
result (`okWith` → `structured("OK", expanded, fields)`, so `grounding`
survives), while the text envelope keeps its markdown/Lonelog notation.

- **F-P3B1-3 — recap is not the typed structure REQ-072 requires.** The 15
  declared fields (REQ-072c1/c2) plus `narrative_orientation` are built once by
  `buildRecapPayload` and attached on all three return paths (scoped session,
  Lonelog, default); missing values are typed null or `[]` (REQ-072d).
  `confrontations_completed` holds per-combat `{participants, rounds, outcome}`
  objects paired from `init_combat`/`advance_combat`/`end_combat`, with
  `rounds` read from the end entry's `rounds_played` (REQ-175a) and
  `confrontation_pending` null unless `novel.combat.active` (REQ-175b).
  `entities` carries `{name, hp, max_hp, conditions, status}` with the
  four-status rule: the ruleset model's declared `death_condition` applied →
  `dead`; HP > 0 → `alive`; HP = 0 with a declaration → `unconscious`; HP = 0
  with no declaration → `incapacitated` (REQ-072a1). `roster_changes` and
  `condition_changes` map audit rows explicitly (including `condition_expired`),
  which required auditing the three unaudited creation paths (REQ-040a).
  A Player recap filters entities, lore, story, roster, condition, roll, and
  confrontation rows to the active entity (REQ-072a2), and an unknown
  `session_id` is `[ERROR] [NOT_FOUND]` with valid IDs enumerated (REQ-072f)
  instead of appending a not-found line to a successful recap. T53 and T212 are
  written; T214/T215 assert the typed payload.

### 2026-11-12 §5.6 entity, scene, and NPC-depth remediation

Resolved in the 2026-11-12 increment. The scene ledger, presence, and NPC depth
derivations now live in one pure module (`holonovel/src/core/scene-ledger.ts`),
and the roster/entity lifecycle runs through two helpers (`removeEntity`,
`rosterListingFields`) so the surfaces cannot drift.

- **F-P3B2-1 — entity/roster lifecycle gaps.** `import` matches the roster
  source id (`roster_source_id`) with an entity-id fallback and returns
  REQ-074c's `[STATE_CONFLICT]` hint; `removeEntity` clears the active field,
  drops the entity from the presence list, and audits (`index.ts:4591-4613`);
  `roster_remove` enumerates valid IDs and audits under REQ-040a — a no-op with
  no active Novel, which the assertion covers (`:4951-4963`); `party://current`
  carries derived `hp`/`max_hp` from the ruleset stats (`entityHp`,
  `:4635-4645`). T216/T220.
- **F-P3B2-2 — roster listing and resources.** `roster_list` returns id, name,
  and the ruleset-derived race/class/level, omitting each when the ruleset
  defines none (`rosterListingFields`, `:4615-4633`); `roster://class` and
  `roster://race` are concrete resources ahead of the `roster://{id}` template,
  with the reserved-token shadowing declared in their descriptions (`:14841`,
  `:14846`). T219.
- **F-P3B2-3 — scene-ledger gaps.** `scene://history` returns the newest
  `TTRPG_SCENE_HISTORY_MAX` entries with a leading `{suppressed, truncated,
  marker}` element (`:14261-14280`); `scene_tick` rides the Scene group, resets
  on the transition branch (`:7431`), increments when a combat round wraps
  (`:6838`), and renders GM-only (`:16475`); the lore/disposition contradiction
  check is `loreContradictionWarning` (`core/scene-ledger.ts:96-138`), invoked by
  `manage_scene (action: set)` at `index.ts:7471` as an advisory `[WARNING]`.
  T137, T331, T057.
- **F-P3B2-4 — fast-forward gaps.** Round countdowns advance proportionally
  (`intervalMagnitude`, `:4567-4589`), lore triggers are collected, and a
  bridging summary is recorded in the `[fast-forward]` audit entry and returned
  after the `[OK]` line; `skip_countdowns` suppresses advancement and says so.
  T312.
- **F-P3B2-5 — presence surface gaps.** `presentEntityIds`/`isPresent` keep the
  absent-versus-empty distinction (absent means all present per REQ-307a); the
  briefing renders a Party section with `[not present]` and `last_location`
  (`:16180-16192`); `manage_staging (action: presence)` accepts `location`,
  audits, validates IDs, and persists (`:7489-7511`, reached through the staging
  alias at `:7974`). T351.
- **F-P3B2-6 — NPC depth metadata.** `appearance_count`, `first_seen`,
  `last_seen`, `appearance_scenes`, and `appearance_sessions` join `NpcState`;
  `recordNpcAppearance` is deduped per scene and runs on the mutate-gated
  briefing render and the scene-set path (`:4528-4547`); `npcDepthMarker`
  renders `[recurring]` (3+), `[campaign]` (10+), and `[distant]` (5+ sessions
  unseen, suppressed without session data) (`:4549-4560`); the recap carries the
  GM-only `npc_heatmap` (`:11147-11153`). T056, T723.
- **F-P3B2-7 — NPC description diverged.** `npcDescription`/`setNpcDescription`
  are the only reader and writer of the shared description property; `npc://<id>`,
  `npc://<id>/personality`, and the sheet output all read the same value, and
  the most recent write wins (`:4515-4523`). T191.
- **F-P3B2-8 — NPC memory was combat-only.** `manage_npc (action: update)` with a
  disposition change ingests an interaction and couples a hostile flip into
  campaign memory; contacts carry `apparent_capabilities` and `relationship`;
  the memory section renders per-entity party knowledge (`:5040-5060`).
  `npc_memory_count` grows and the emotional-state summary/last-3/goals render
  as before. T056/REQ-311. Deviation: no in-tree social-check resolution surface
  exists to hook automatic social ingestion (checks route to the bound ruleset's
  roll tools), recorded as a P3 coverage note in the increment's AAR.

### 2026-11-12 §5.6 adventure content remediation

Resolved in the 2026-11-12 increment. The structure extractor
(`holonovel/src/core/adventure.ts`) is the single parser behind every surface;
the build-time index is emitted by `holonovel/scripts/generate-adventure-index.ts`
and gated by `npm run check-adventure-index`.

- **F-P3B3-1 — `load` ignored `target`.** `manage_adventure (action: load)`
  reads `args.target`, defaults to `codex` with no active Novel, and stores the
  Appendix O.10 payload as `adventure_<slug>` with `source: loaded:<slug>`
  without touching Novel state (`index.ts:11284-11360`). T368.
- **F-P3B3-2 — no pre-population or briefing block.** `prepopulateAdventure`
  creates skeletal NPCs, location lore entries, and faction clocks with
  duplicate skips and monster suggestions (`index.ts:2900-2960`); the briefing
  renders `## Adventure` (hook, current location, room contents) and
  `## Generated Adventure` (`:15720-15760`). T287, T60.
- **F-P3B3-3 — adventure prose was not searchable.** `searchAdventureProse`
  (`index.ts:12525-12575`) adds HIGH/MEDIUM confidence hits, active-first sort,
  the `[generated]` tag as a label only, and a REQ-280 source anchor; the
  ruleset branch merges them instead of returning `NOT_FOUND` (`:12562-12610`).
  T59.
- **F-P3B3-4 — no per-anchor resource.** `adventure://{slug}/{anchor}` is
  registered after the two specific templates (`index.ts:11750`), serving
  indexed prose and the generated anchors `overview`/`hook`/`world`/
  `location-<n>`. T59, T146.
- **F-P3B3-5 — discovery and drift fields violated the health contract.**
  `spec_health.indexed_adventures` carries `title`, `content_hash`,
  `player_visible`, `source`, and `malformed` entries with the
  `[malformed-adventure]` flag (`index.ts:13527`); `warmAdventureIndex`
  (`:2962-2985`) compares build hashes at startup and surfaces
  `[adventure-drift]` with a detection timestamp and stderr warning. T207,
  T208, T209.
- **F-P3B3-6 — catalog filter and badge rules diverged.** The genre filter
  applies to every badge; Player visibility is `player_visible` (front-matter
  marker) or a shared `## Adventure Hook`; the same rule gates
  `adventures://`; the preview falls back to `[derived]` hook sentences
  (`index.ts:11494-11530`, `:11580-11600`). T338, T207.
- **F-P3B3-7 — overview and navigation omitted contract fields.** Both render
  from the extractor: NPC roles, location descriptions, faction lines, scene
  count; navigation carries heading anchors and per-marker badge filtering;
  `[STATE_CONFLICT]` tests adventure absence (`index.ts:11617-11745`). T285,
  T286.
- **F-P3B3-8 — a waypoint change fired no transition.** `isTransition`
  includes `waypointChanged` (`index.ts:6889-6900`), scene history is pushed
  only on a description change, and the audit entry names the waypoint
  (`:7010-7018`). T284.
- **F-P3B3-9 — generated-adventure lifecycle broke coexistence.** `generate`
  emits a `## World` section for a spatial premise and tracks
  `materialized_rooms` (`index.ts:11050-11075`); `load` re-applies the generated
  rooms after replacing the indexed world instead of nulling the generated
  adventure (`:11370-11410`), and regeneration removes the prior rooms. T146.
- **F-P3B3-10 — synthesis linkage was partial.** `adventureSynthesisMatches`
  (`index.ts:2988-3030`) matches voice, lore, action-pattern, and
  adventure-advice items against the extracted structure; both load branches
  share `adventureAugmentation` with REQ-229c's wording and the omission
  branch; `manage_synthesis (action: list)` derives `adventure_slug`
  (`:15400-15440`). T305, T288.
- **F-P3B3-11 — cited assertions were absent or narrow.** T59, T60, T61, T206,
  T208, T209, T283, T287, T368 are implemented in
  `holonovel/scripts/test-adventure.ts`; T146, T207, T284, T285, T286, T305,
  T338 are widened in `test-output-contracts.ts`.
- **F-P3B3-12 — not-found, environment, and suggestion deviations.** The
  `[NOT_FOUND]` message enumerates slugs (`index.ts:11293`); `TTRPG_ADVENTURE`
  contributes file paths (`:2790`, `:2838`); `prepopulateAdventure` emits the
  `lookup_monster`-style suggestion for a bound ruleset.

### 2026-11-12 §5.6 state surfaces remediation

Resolved in the 2026-11-12 increment. Findings F-P3B4-3 (neutral-inclusive
marker set) and F-P3B4-8 (`ruleset` on a captured entry) were already satisfied
in source; their resolution is the added assertion.

- **F-P3B4-1 — pause/resume context gaps.** `get_context` now returns the
  `badge_briefing` payload rendered read-only through
  `composeBadgeBriefing(novel, { mutate: false })` (`index.ts:15305`); the
  renderer skips the pacing counter and world-in-motion bookkeeping. The
  `save_context` capture filters to `decision`/`bond` entries
  (`index.ts:12016`), and the `intro` prompt renders a `## GM context` summary
  from `gmContextSummary` (`:15242`) through `IntroContext.gmContext`
  (`core/prompt-composition.ts:36`). T268 widened.
- **F-P3B4-2 — world reactivity was NPC-only.** `WorldChange` and
  `novel.world_in_motion` (`core/state.ts:807`) hold pending non-NPC changes;
  `enqueueWorldChange` (`index.ts:2482`) covers the three REQ-233a1 triggers
  (relationship set, `fillFactionClock`, `manage_lore (action: reveal)`) and
  traces one hop through `worldChangeTargets` (`:2469`). The transition cycle
  (`:2504`) receives the marker list captured before the clear
  (`index.ts:6910`). `respond_decision` resolves accept/modify/defer/dismiss,
  the `modify` branch raises an apply/cancel `[NEED_INPUT]` workflow, and the
  fourth deferral surfaces `spec_health.world_reactivity_warnings` (derived at
  render time, `:13223`). REQ-233a3's T358 now exists.
- **F-P3B4-3 — relationship gaps.** `recordRelationshipMarker` records the
  ally↔rival lore prompt rendered in `narrative_threads`
  (`index.ts:1103`), and clears it with the markers at the transition. The
  neutral-inclusive transition set was already implemented at `:1087`; T270
  now asserts it.
- **F-P3B4-4 — session markers were not badge-filtered.** `auditArgsForBadge`
  (`index.ts:13688`) renders a `[session-boundary]` marker for a non-GM badge as
  a `started_at`/`ended_at` timespan and strips `session_id` from other args;
  boundary markers are always visible so the Player sees the timespan.
- **F-P3B4-5 — notes were absent from the briefing.** `composeNotesSection`
  (`index.ts:1060`) renders `### Notes (notes)` badge-filtered, and the `notes`
  token is in both `section_tokens` and `VALID_TOKENS`.
- **F-P3B4-6 — flat stores were not atomic.** `writeFlatStore`
  (`core/state.ts:2875`) gives `server-notes.json` and `codex.json` the Novel
  writer's `.bak.N` rotation, fsync, and rename.
- **F-P3B4-7 — codex health count was not partitioned.** `spec_health.codex`
  is `{ total, by_kind }` (`index.ts:13200`).
- **F-P3B4-8 — captured entries carried no ruleset scope.** Already
  implemented at capture (`index.ts:14740`, `ruleset: novel.ruleset ?? null`);
  T383 now asserts the field.
- **F-P3B4-9 — `[codex-stale]` was unimplemented.** `spec_health.codex_stale`
  (`index.ts:13206`) compares each source entry's `codex_modified_at` against
  the Novel artifact's recorded import value; T384 asserts the flag appears and
  clears.
- **F-P3B4-10 — REQ-065f cited an unexercised T52.** The `_Check:` re-points to
  the exercised T224 (`test-persistence.ts:703`), which asserts all three drift
  branches.
- **F-P3B4-11 — REQ-236c cited an unexercised T270.** T270 now exists in
  `test-narrative.ts` (relationship read, sheet, lore prompt, pause capture).
- **F-P3B4-12 — REQ-233a3 cited an unexercised T358.** T358 now exists in
  `test-briefing.ts` (reactivity/autonomy matrix, ripple memory fact, accept,
  defer re-surface, fourth-deferral warning).
- **F-P3B4-13 — T275 was narrower than REQ-237.** T275 now asserts two
  boundary markers, per-session recap scoping through `sessionAuditRange`
  (`index.ts:10439`), the full per-session metric set, and Player redaction.
- **F-P3B4-14 — T280 was narrower than REQ-242.** T280 now asserts the default
  `game_master` scope, Player list filtering, `notes://` `[FORBIDDEN]`, both
  briefing views, the export shape, and end-Novel clearing.
- **F-P3B4-15 — T334 was narrower than REQ-285.** T334 now asserts restart
  persistence, Player refusals on all four surfaces, the
  `server-notes://<key>` content, and the `spec_health.server_notes` count.

### 2026-11-12 §5.9/§5.19 persistence remediation

- **F-P4-2 — an archive over an existing archived Novel deleted it (resolved
  2026-11-12):** `archiveNovel` (`holonovel/src/core/state.ts:1872`) refuses
  with `[STATE_CONFLICT]` when the archive target or any backup destination
  exists (`:1884`), names the path, and suggests rename or unarchive, so the
  earlier archived copy survives byte-for-byte. Exercised by
  `T381/REQ-334b` in `test:persistence`.
- **F-P4-3 — combat-round resolution wrote no auto-moment (resolved
  2026-11-12):** the round increment in `advanceCombat`
  (`holonovel/src/core/state.ts:2496`) appends a `moment` through the shared
  `appendStoryMoment` and audits `auto-moment`, gated by `auto_record`.
  Exercised by `T474/REQ-405` in `test:persistence-guardrails`.
- **F-P4-4 — total corruption surfaced no chain paths (resolved 2026-11-12):**
  `markCorrupt` (`holonovel/src/core/state.ts:2633`) records
  `data_health.corrupted_detail` (primary plus every backup path) and emits a
  stderr line naming them; `data_health.markers` carries `[corrupted-novel]`.
  Four call sites: the `resumeNovel` catch and both hydration branches in
  `state.ts`, plus the `TTRPG_NOVEL` activation in `index.ts:2134`. Exercised
  by `T175/REQ-001a`.
- **F-P4-5 — `novel_format_version` and its migrations were absent (resolved
  2026-11-12):** `saveNovel` stamps `novel_format_version`
  (`holonovel/src/core/state.ts:2705`); `migrateNovelFormat` (`:1758`) adopts
  and deletes a valid v1 `.audit.jsonl`, records `[migration-missing-audit]`
  when the sidecar is absent or its chain fails (keeping an unverified
  sidecar), stamps `2`, and records `[format-future]` for a newer payload. The
  stamp is reserved from `future_fields` so the digest is stable, and the
  export manifest uses the same constant. Exercised by `T77/REQ-092e/f/g`.
- **F-P4-6 — warn-mode drift text named no beats or commit tools (resolved
  2026-11-12):** `stateDriftWarning` (`holonovel/src/index.ts:12611`) names up
  to five beats from `gm_context.saved_beats` with the tool that commits each;
  the recap, switch, end, and block paths share the formatter, and
  `recordMutation` clears the list. Exercised by `T472/REQ-403b`.
- **F-P4-7 — the persistence directive omitted eight tool categories
  (resolved 2026-11-12):** `### State persistence`
  (`holonovel/src/index.ts:15347`) names the eight omitted REQ-400 categories
  from `PERSISTENCE_CATEGORY_TOKENS`, the same table that feeds the REQ-407
  tool list, and all three §5.19 sections are in `NEVER_TRUNCATED`. Exercised
  by `T469/REQ-400/135`.
- **F-P4-8 — a restored backup skipped workflow-staleness accounting (resolved
  2026-11-12):** the `resumeNovel` restore branch calls
  `checkWorkflowStaleness` (`holonovel/src/core/state.ts:1431`) before
  returning. Exercised by the restore-staleness case in
  `test:persistence-guardrails` (T266 family/REQ-224a).
- **F-P4-9 — three §5.19 assertions were narrower than their REQs (resolved
  2026-11-12):** T470 asserts the ISO last-mutation timestamp and an active
  `[state-drift]` ledger marker; T471 asserts the recap names the recorded
  session; T475 asserts the timestamp gap and the unparseable-primary branch
  (honest zero gaps, `backup_index` recorded). Exercised by
  `test:persistence-guardrails`.

### 2026-11-11 §5.20/§5.24 assertion repair

- **F-P5-7 — six narrow assertions (resolved 2026-11-11):** each check now
  reaches the clause its REQ body states. `T545`
  (`holonovel/scripts/test-event-log.ts:33`) keeps the retained ordinals across
  a restart, continues at `#3`/`#4`, and returns both through
  `replay (to_event: 2)`; `T550` (`:165`) admits evidence citing ordinal 1 while
  `#2` exists and asserts the record's `source_ordinals` is `[1]`; `T640`
  (`holonovel/scripts/test-lean-narrator.ts:122`) covers all six badge ×
  AI-role cases plus a 150-character briefing budget, and the token now reads
  `narrativeRole(novel) ?? "game_master"` (`holonovel/src/index.ts:14963`) and
  renders under a tier-1 `### Play loop` section (`:3175`); `T712` (`:190`)
  excludes `active_session_id` and `last_mutation_at`; `T713` (`:204`) injects
  an unhashed entry and an older-projection entry and asserts the two counts,
  the `[unhashed]` replay line, and `State verification: unhashed entries: 1`;
  and `T727` (`holonovel/scripts/test-competitive-gaps.ts:588`, `:704`) asserts
  the manual selection clears on a scene transition and that export, clone, and
  checkpoint preserve the cast state. The widened `T713` exposed a REQ-603
  defect — `verify` claimed `clean` beside unhashed entries — fixed in the same
  increment (`index.ts:10696-10703`). REQ-412a, REQ-455, REQ-460, REQ-601,
  REQ-602, REQ-603, REQ-611.

### 2026-11-11 fingerprinted-section tool-token re-point

- **F-P6a-21 — three `command` tokens remained in fingerprinted sections
  (resolved 2026-11-11):** REQ-221b
  (`spec/02-requirements.md:1542`) carried three `command("…")` call forms and
  REQ-330a (`:1826`) one bare token, both in §5.6, a data-format fingerprint
  source (`scripts/lib/contract-fingerprint.ts:38`); REQ-385a (`:3906`) carried
  one bare token in §5.16, a package-format source (`:27`). All three now name
  the registered tool — `run_command (action: execute, …)` at the call sites,
  and "parser-command suggestions" where the token named the parser surface
  rather than a tool. `scripts/tool-citation-check.ts` ships an empty allowlist,
  so the bare-token detector gates every REQ body; the §4 fixture-notation row
  no longer records a deferral
  (`spec/01a-constitution.md:141`). Both constants were regenerated in the same
  increment (`holonovel/src/generated/contract-fingerprints.ts`: package format
  `a16b1e40…`, data format `9c07813a…`) and the two artifacts that bake them
  were re-emitted (`holonovel/testdata/rulesets/fixture/manifest.json`,
  `holonovel/content/torre-nosferatu.json`). REQ-221b, REQ-330a, REQ-385a.

### 2026-11-11 §5.20 staging order and AI-role handoff

- **F-P5-5 — REQ-612 `list` had no GM-order source (resolved 2026-11-11):** the
  `list` branch iterated `novel.npcs` insertion order
  (`holonovel/src/index.ts:6932`) because no action wrote
  `social_cast.order` — the field was typed (`holonovel/src/core/state.ts:737`)
  and persisted but never set. `manage_staging (action: cast)` now accepts
  `order` (`index.ts:6718`), stores it (`:6922`) and audits it in the existing
  `set_scene_cast` entry (`:6925`); the `list` branch walks the declared order
  first, then insertion order, ignoring ids that name no present NPC, and reads
  `cast.order ?? []` so a pre-increment save cannot break the selector
  (`:6949-6961`). `manage_scene` stays unchanged: `order` joins
  `MANAGE_SCENE_STAGING_PARAMS` (`:6686`), which filters staging parameters off
  the legacy schema. Exercised by T728
  (`holonovel/scripts/test-competitive-gaps.ts:609-640`); REQ-611 and REQ-612
  (`spec/02-requirements.md:4119`, `:4122`).
- **F-P5-6 — turn handoff keyed on badge, not AI role (resolved 2026-11-11):**
  the directive branched on `badge` (`index.ts:15013-15023`) and read
  `TTRPG_AI_ROLE` only afterwards for orientation (`:15029-15033`), so the
  override never reached the handoff. The block now resolves the AI narrative
  role through the REQ-598 helper (`narrativeRole`, `:1106-1111`; call at
  `:15039`) and gates the invite branch on REQ-412's WHEN clause
  (`badge === "player" || badge === "observer"`), so a Player or Observer badge
  under an AI-Player role hands initiative back and a Game Master badge under
  an AI-Game-Master role carries no directive. Exercised by T482 in
  `holonovel/scripts/test-backfill.ts:1250-1268` (counterpart matrix) and
  `holonovel/scripts/test-briefing.ts:130-162` (role overrides and the
  never-truncated tier). REQ-412, REQ-304.

### 2026-11-11 §5.10 parser tool-name drift

- **F-P6a-20 — `command`-as-tool drift in §5.10 (resolved 2026-11-11):** the
  retired token survived the 2026-09-10 rename in 26 §5.10 REQ bodies and two
  §5.10 prose paragraphs (`spec/02-requirements.md:3199-3203`), while the
  registered tool is `run_command` (`holonovel/AGENTS.md:72`; rename recorded
  at `holonovel/DECISIONS.md:1507`). All 28 sites now name `run_command`
  (`run_command (action: execute, "X")` where an invocation is quoted), and
  `scripts/tool-citation-check.ts` gained a bare-token detector
  (`checkToolTokenDrift` in `scripts/lib/req-checks.ts`) so the class cannot
  recur silently. The fixture-notation clause's licence was also re-pointed
  from the Appendix T tool-surface map to Appendix F, the actual test
  catalogue, and now excludes §5 normative text
  (`spec/01a-constitution.md:141`); Appendix W's transcript is declared as
  notation rather than rewritten, and T261 asserts the registered tool through
  that notation (`spec/appendices-reference.md:1721`). REQ-196a, REQ-196d,
  REQ-197a–c, REQ-283b, REQ-284b/d/f, REQ-309b–h, REQ-316a, REQ-317a–d,
  REQ-319d, REQ-320c, REQ-327a, REQ-367b1/b2.

### 2026-11-11 §5.12 observer resolve and resource reads

- **F-5.12-1 — REQ-366b resolve, spatial-query, and resource depth (resolved
  2026-11-11):** the two observer refusals are gone — the `visibility`/
  `audibility` query (`holonovel/src/index.ts:4786-4789`) and
  `run_command (action: resolve)` (`:4814-4821`), both formerly gated by
  `requireNotObserver()`. The Player-badge refusals are unchanged. The
  register's original "resource reads still observer-refused" premise was
  wrong: no resource handler called `requireNotObserver()`, and a probe read
  `room://`, `thing://`, and `world://map` under the observer badge. The actual
  defect was depth — `room-single` and `thing-single` computed
  `isGM = game_master || none` (`:13450`, `:13489`) and so rendered the
  observer at Player depth, while `world://map`/`world://kinds` already used
  the `player ? player : game_master` split (`:13513`, `:13519`). Both now
  admit `observer`, matching REQ-305a's unfiltered state surface. REQ-366b
  gains its missing `_Check:_ T417` and the depth sentence; T417 and T643 are
  widened and exercised. REQ-366b, REQ-305, REQ-596, REQ-597.

### 2026-11-11 §5.10 observer parser access

- **F-5.10-2 — REQ-309h observer clause implemented (resolved 2026-11-11):**
  The parser gate now carries one read-only predicate: the `observer` badge is
  read-only on every Novel and resolves `look`, `examine`/`search`, and
  `inventory` while navigation and mutation return `[FORBIDDEN]`, and a
  ruleset-bound Player keeps its verb-scoped window
  (`holonovel/src/index.ts:4971-4984`). The ruleset-free `requireNotObserver()`
  refusal is gone. REQ-196a now admits the observer badge on a ruleset-free
  Novel (`spec/02-requirements.md:3243`) and REQ-309b names the observer's
  read-only commands as a second exception to the GM-only verb rule (`:3415`).
  Appendix F's T353 row states the ruleset-free observer case and T643 states
  the ruleset-bound one (`spec/appendices-reference.md:1779`, `:2061`),
  exercised by `holonovel/scripts/test-backfill.ts` and
  `holonovel/scripts/test-competitive-gaps.ts`. The description-mode verbs no
  longer write the Novel file (`holonovel/src/index.ts:4937-4940`), so an
  observer `brief` mutates nothing. REQ-366b's parser clause is covered;
  its resolve and resource clauses are scheduled as F-5.12-1. REQ-309h,
  REQ-196a, REQ-309b, REQ-366b, REQ-305.

### 2026-11-11 §5.10 parser badge clause

- **F-P6a-19 — REQ-196a Player-badge clause reconciled (resolved 2026-11-11):**
  REQ-196a now states qualified badge gating — ruleset-bound navigation and
  mutation are Game Master only and a Player call for either returns
  `[ERROR] [FORBIDDEN]`, while the read-only commands of REQ-309h succeed, and
  a ruleset-free Novel accepts the `player` and `game_master` badges
  (`spec/02-requirements.md:3243`), matching the shipped gate
  (`holonovel/src/index.ts:4966-4971`) and the Appendix W.3 transcript
  (`spec/appendices-fixtures.md:831`). REQ-196c's unconditional
  unrecognized-command sentence is qualified the same way (`:3249`).
  Appendix F's T239 row no longer claims an unreachable ruleset-bound Player
  nearest-verb list (`spec/appendices-reference.md:1697`); T643 states the
  reachable refusal (`:2061`), exercised by the new `xyzzy` → `[FORBIDDEN]`
  assertion in `holonovel/scripts/test-competitive-gaps.ts:493-505`. Appendix
  W.4 says `[UNIMPLEMENTED]` (`spec/appendices-fixtures.md:964`). Exercised by
  T239 (`test-backfill.ts:392-441`) and T643. REQ-196a, REQ-196c. ROADMAP
  section deleted; the observer clause REQ-309h also states is scheduled as
  F-5.10-2.

### 2026-11-11 §5.10 override hint envelope

- **F-5.10-1 — override hint envelope and the REQ-325c Check (resolved
  2026-11-11):** `run_command (action: resolve)` returns `status: "blocked"`
  with the constraint and reason for a closed or locked door, and carries
  `override_hints` only when the catalog offers a bypass; the hint names the
  mechanic and its remaining slots (`Knock (1 slot remaining) can open it.`),
  sourced at call time by `doorOverrideHints` (`holonovel/src/index.ts:6133-6150`),
  which keys on the entry's `type` constraint class instead of comparing the
  mechanic name to the door (`:6176-6195`). The catalog visibility rule is one
  shared predicate used by the resource and the hint scan
  (`visibleConstraintOverrides`, `:6125-6132`; resource at `:13721-13728`).
  REQ-325c now cites `T370, T372` (`spec/02-requirements.md:3440`), the
  Appendix F T370 row asserts the blocked envelope and the GM breadth
  (`spec/appendices-reference.md:1825`), and REQ-326d cites T373 (`:3451`).
  Exercised by T370 (`holonovel/scripts/test-output-contracts.ts:1575`) and T372
  (`:1649`). REQ-323, REQ-325. ROADMAP section deleted.

### 2026-11-11 §5.10 resources, suggest, and CRUD

- **F-P6a-12 — world resources and badge filtering (resolved 2026-11-11):**
  every world-model resource reads the live badge (`getBadge() === "game_master"
  || getBadge() === "none"`) and splits the payload: `room://` lists direct
  occupants, a supporter's surface, and the contents of open containers, then
  adds ids, exit targets, and the four-key `**Annotations:**` line for the GM
  (`holonovel/src/index.ts:13385-13441`); `thing://` adds the full property list,
  `doorConnects`, and the `containmentChain` walk
  (`holonovel/src/world/model.ts:1074-1096`) for the GM and only the room-level
  location for the Player (`index.ts:13443-13476`); `worldMap` and `worldKinds`
  take the badge (`world/model.ts:1044-1072`, `:1098-1139`), with the GM map
  appending `## Annotations` and a bound-Player `worldKinds` stopping before
  `## Parser Commands` (`index.ts:13477-13491`); the `constraints://active`
  Player filter keeps an override only when `match_all` is set or its `entities`
  list names the active entity (`index.ts:13695-13709`), and
  `constraint_override_counts` reports `{ total, by_type, by_source }`
  (`index.ts:12884-12895`). REQ-202a, REQ-202b, REQ-222b, REQ-325a, REQ-309b.
  ROADMAP section deleted.
- **F-P6a-13 — Player spatial suggest never maps to resolve (resolved
  2026-11-11):** `spatialCmd` returns
  `run_command (action: resolve, intent: "<intent>")` for the Player badge on a
  ruleset-bound Novel (ruleset-free keeps the parser form, REQ-309b's scoped
  ban), the spatial list is deduped, and the GM receives the resolve mapping
  beside the parser form (`holonovel/src/index.ts:4831-4834`, `:4908-4914`).
  REQ-309b, REQ-309g. ROADMAP section deleted.
- **F-P6a-14 — CRUD lifecycle gaps (resolved 2026-11-11):** `create_exit`
  validates before snapshotting, writes canonical room names, accepts an
  optional `door` that binds `doorRefs` on both rooms and `doorConnects` on the
  door, and clears any prior binding (`holonovel/src/index.ts:5755-5797`);
  `remove_exit` removes the reverse edge when it points back and clears both
  `doorRefs` entries plus `doorConnects` (`:5798-5828`); `remove_room` removes a
  transitive contents fixpoint, both-direction exits, and bound doors, and
  audits `{ things, exits, doors }` (`:5626-5682`); `update_room` validates
  before snapshotting and audits its changed fields (`:5614-5625`); the parser
  resolves the door portion of `unlock/lock <door> with <key>`
  (`holonovel/src/world/parser.ts:616-660`). REQ-198, REQ-199. ROADMAP section
  deleted.

### 2026-11-11 §5.10 hints, detail, and vehicles

- **F-P6a-8 — implicit action hints (resolved 2026-11-11):** a locked `open`
  now returns `[ERROR] [RULE_VIOLATION]` with
  `Hint: You need the <object> (<location>) first.` on its own line, omitted
  when no key is reachable (`holonovel/src/world/parser.ts:518-531`); the hint
  uses the room's display name and REQ-284a reachability (room, inventory, or an
  **open** container) through `hintLine`/`isHintReachable`
  (`parser.ts:548-583`); `unlock`/`lock` keep the bound-key `[WARNING]` and the
  REQ-284f free-unlock `[OK]` with the hint on its own line
  (`parser.ts:616-650`); a readable thing inside a closed container returns the
  jar hint (`parser.ts:758-782`); and `enter`/`climb` on a vehicle or climbable
  one open exit away returns the direction-bearing hint while keeping their
  existing `[NOT_FOUND]` result (`parser.ts:584-611`, `:792-823`). REQ-284a,
  REQ-284b, REQ-284c, REQ-284d, REQ-284e.
- **F-P6a-9 — detail signal and Player-Detail line (resolved 2026-11-11):**
  `detailLevel` is a session `terse|normal|rich` override over the independently
  stored chosen room mode (`holonovel/src/index.ts:1954-1961`); the signal
  handler validates the three values and sets the level without mutating the
  chosen mode (`index.ts:4358-4372`); `spec_health` reports `detail_level` and
  the effective `description_mode` (`index.ts:12919-12920`, `:12961`);
  `run_command` appends `[lore] <key>` notices under `rich` by diffing the
  active-lore set around the call (`index.ts:5065`, `:5299-5303`); and
  `badge_briefing` renders the `Player-Detail:` line (`index.ts:14764`).
  REQ-197c, REQ-197d.
- **F-P6a-10 — vehicle traversal (resolved 2026-11-11):** `create_thing` gives a
  vehicle the shared default capacity of 4 or the supplied value
  (`index.ts:5486`, `:5668`), and the parser's full-vehicle check applies to it
  while re-entry by an occupant is idempotent (`parser.ts:813-823`, with
  `actorId` from `index.ts:5063`); aboard movement resolves the parked room's
  `doorRefs` and moves every passenger (`index.ts:5025-5050`); the
  `[vehicle-entry]` moment carries the interior description
  (`index.ts:5342-5354`, call at `:5231`); vehicle traversals appear as
  `kind: "vehicle"` recap transitions (`index.ts:10355-10362`) and a
  `### Vehicle` briefing block (`index.ts:14795-14805`); the interior stays
  virtual, so `world://map` never lists it. REQ-317a, REQ-317b, REQ-317c,
  REQ-317d.

### 2026-11-10 §5.10 parser and help contracts

- **F-P6a-7 — parser response and help contracts (resolved 2026-11-10):** the
  unknown-verb path now returns `[UNIMPLEMENTED]` naming the verb and the three
  nearest valid commands, filtered to the caller's vocabulary
  (`holonovel/src/world/parser.ts:125-136`); taking from a closed container
  resolves through the widened candidate set and returns `[RULE_VIOLATION]`
  (`:435`, `:458-462`); ambiguity returns `[OK] Which thing?` with a numbered,
  location-bearing list and a numeric reply re-dispatches the command
  (`:350-368`; `holonovel/src/index.ts:4885-4897`); `help`, `commands`,
  `what can I do?`, and `verbs` return one canonical text grouped by tier and
  category with one-line descriptions (`index.ts:4900-4906`, `:5253-5282`); the
  catalog is a single table carrying category, tier, args, effect, and source,
  with `jump` dispatched and `touch` registered as inspection
  (`world/model.ts:271-321`; `parser.ts:738-747`); exits render as the closing
  status line (`parser.ts:343`); the `run_command` description states the
  AI-narrator role (`index.ts:4742`); `read_text` carries a property-contract
  row (`world/model.ts:102-106`). Covered REQs: REQ-196b, REQ-196c, REQ-196d,
  REQ-196e, REQ-197a, REQ-283a, REQ-283b, REQ-318a. Assertions: T239
  (`holonovel/scripts/test-backfill.ts:392`), T240 and T333
  (`test-output-contracts.ts:1438`), T245 (`test-world-provider.ts:49-80`).
- **F-P6a-11 — narrative-intent verbs (resolved 2026-11-10):** the catalog
  registers `ask`/`tell`/`give`/`show`/`throw` under a `narrative` category at
  standard tier, and help renders that block with the Game-Master-outcome note
  (`world/model.ts:316-320`; `index.ts:5253-5282`); `give` and `show` resolve
  the NPC only in the current room and a miss records a `[WARNING]` intent
  without transferring (`index.ts:5342-5379`); `throw` moves the thing to the
  matched target's room (`:5328-5341`). Covered REQs: REQ-320a, REQ-320b,
  REQ-320c. Assertion: T365 (`test-backfill.ts:811`).
- **F-P6a-17 — narrative-verb NPC scope (resolved 2026-11-10):** the
  `resolveNpcInRoom(..., null)` any-room fallback is removed from `give` and
  `show` (`index.ts:5355`, `:5369`), and `throw` uses the matched target's
  room (`:5334`); a no-NPC `give` now records `[WARNING]`, not `[OK]`
  (`:5356`). Covered REQs: REQ-320b, REQ-320c. Assertion: T365
  (`test-backfill.ts:851`).

### 2026-11-10 §5.16–§5.18 citation repair

- **F-P6b-21 — §5.16–§5.18 citation gaps (resolved 2026-11-10):** the eight
  §5.16/§5.17 contracts the 2026-11-10 remediation sessions shipped are
  exercised by T440 (`test-ruleset-surface-remediation.ts:173`), T442 (`:225`),
  T444 (`:252`), T446 (`:292`), T445 (`:332`), T447 (`:352`), T458 (`:196`), and
  T525 (`test-ironsworn.ts:100`); the §5.18 contracts by T463
  (`test-fingerprints.ts:275`), T650 (`:298`), T656
  (`test-ruleset-gates.ts:328`), and T657 (`test-fingerprints.ts:326`). Four
  citations were re-pointed: REQ-387b now cites T448 — the codex ruleset axis
  (`test-ruleset-surface-remediation.ts:373`) — instead of T431, which is the
  Pattern Buffer row; REQ-391b's schema clause is carried by the T457 token on
  T720 (`test-selection.ts:204`); REQ-398 cites T467, whose two halves are the
  pipeline deploy checks (`scripts/test-push-pipeline.ts:144,307`), plus T462
  and T491; REQ-393 cites T498 as well as T460. Two assertions were written:
  T464 (`scripts/test-spec-tooling.ts:371`: the Appendix V Convert/Build/
  Synthesize/Update runbooks each carry an entry point, a happy-path passage,
  and recovery steps, and §0 reaches Appendix V) and T492
  (`scripts/test-spec-tooling.ts:113-121`: a body-only delta is Minor without a
  disposition naming the repaired REQ set, Editorial with one, and never
  Editorial for a state-model or tool-surface body change). T460 moved from a
  numeric-only check to a real assertion (`test-fingerprints.ts:247`: the
  compatible package stays loaded with its installed files unchanged, the
  incompatible one is `[package-incompatible]` and held inactive, and
  roster/codex/server-notes survive byte-for-byte when the Novel is compared
  without its re-stamped `data_format`). The T492 case exposed a real ordering
  hole — `classifyDelta` returned `editorial` before consulting the major
  triggers (`scripts/lib/spec-delta-classify.ts:46`), letting an Editorial
  disposition lower a tool-surface contract change — now fail-closed; the
  interpretation is that the family predicate is the mechanical proxy for
  "REQ scope actually changed" (REQ-419), so a typo repair inside a
  state-model or tool-surface REQ classifies major rather than editorial.
  `hasEditorialDisposition` moved beside `classifyDelta` (`:55`) so the
  self-test asserts the same rule. REQ-379c, REQ-381c, REQ-383b, REQ-384c,
  REQ-385b, REQ-386b, REQ-387b, REQ-389b, REQ-389c, REQ-391b, REQ-391c,
  REQ-393, REQ-394, REQ-395a, REQ-395b, REQ-398, REQ-419, REQ-439, REQ-557,
  REQ-563, REQ-564.

### 2026-11-10 §5.21–§5.23 capability remediation

- **F-P6b-17 — Forged resist does not reduce a named consequence (resolved
  2026-11-10):** `ForgedCharacterState` now carries `consequences: string[]`
  (`holonovel/src/core/state.ts:590-594`) and the deep normalizer defaults a
  legacy character to `[]` (`:599-612`); a named `mark` records the
  consequence once, a filling mark records trauma only, and `resist` removes
  the recorded consequence before spending the cost
  (`holonovel/src/index.ts:8210-8262`), refusing a missing name
  (`[INVALID_INPUT]`) or an unrecorded one (`[NOT_FOUND]`). Exercised by T528
  (`holonovel/scripts/test-forged.ts:101-140`). REQ-442.
- **F-P6b-18 — refusal paths push undo state and clear redo (resolved
  2026-11-10):** every capability branch validates its op, arguments, and
  state lookups before `novelSnapshot()`, and the entry creation
  (`fate.stress[...] ??=`, `forged.characters[...] ??=`) sits below the
  snapshot (`holonovel/src/index.ts:7913, 7965, 8000, 8068, 8140, 8235,
  8281`), so only a real mutation reaches the `redo_stacks` clear at
  `holonovel/src/core/state.ts:1932`. Exercised by T10
  (`holonovel/scripts/test-persistence-guardrails.ts:130-174`: five refusal
  entries across REQ-435/436/440/442 plus unknown-op entry absence) and T121
  (`holonovel/scripts/test-backfill.ts:364-374`). REQ-041a, REQ-041b,
  REQ-116, REQ-435, REQ-436, REQ-440, REQ-442.

### 2026-11-10 §5.16/§5.17 ruleset surface remediation

- **F-P6b-9 — listing annotation, per-ruleset health, and prefix map
  (resolved 2026-11-10):** every listed tool reports its scope via
  `annotateRulesetScope` (`holonovel/src/index.ts:1981-1991`); `scope=all`
  marks mismatched tools `_meta.inapplicable`; `buildRulesetHealthSections`
  (`:12275`) plus the `combined` summary and Player filter are in
  `spec_health.ruleset_health` (`:12488`); the prefix map is recorded in
  `holonovel/DECISIONS.md` and reported for every badge inside `combined`.
  Exercised by T440 and T444 in `test:ruleset-surface-remediation`.
  REQ-379b, REQ-379c, REQ-381b, REQ-381c, REQ-382b, REQ-382c, REQ-383a,
  REQ-383b.
- **F-P6b-9a — `ruleset://` resource absent (resolved 2026-11-10):** split
  from F-P6b-9 because its governing REQs are REQ-012/REQ-214a, not
  REQ-389c. The `ruleset-entry` template
  (`holonovel/src/index.ts:12812-12829`) resolves an index entry by id or
  anchor; `test:selection` T688 now reads the pointer that truncation
  prints. REQ-012, REQ-214a.
- **F-P6b-10 — identity, import/export, switching, and codex ruleset gaps
  (resolved 2026-11-10):** `bindNovelRuleset` refuses mechanics-derived state
  (`holonovel/src/core/state.ts:1286-1303`); switch audits both endpoints
  (`holonovel/src/index.ts:11055-11062`); archive import validates the
  incoming slug (`:11177-11185`); export names `ruleset` in its manifest
  (`:11131`); `CodexEntry.ruleset` defaults on set/capture, filters list, and
  refuses a cross-ruleset import (`:13850`, `:13913`, `:14063`). Exercised by
  T441/T451, T445, T447, and T448. REQ-380c, REQ-384b, REQ-384c, REQ-386a,
  REQ-386b, REQ-387a, REQ-387b.
- **F-P6b-11 — `run_command (action: suggest)` ignores the ruleset model
  (resolved 2026-11-10):** a matched intent emits prefixed package tools
  (`holonovel/src/index.ts:4834-4852`); parser suggestions stay
  infrastructure and prose remains the no-match fallback. Exercised by T446.
  REQ-385a, REQ-385b.
- **F-P6b-12 — metrics, budget, license, and registry gaps (resolved
  2026-11-10):** `spec_health.ruleset_index_bytes` reads the install
  directory without hydrating (`holonovel/src/rulesets.ts:638-649`,
  `holonovel/src/index.ts:12485`); `RULESET_PACKAGE_TOOL_BUDGET` is enforced
  at load (`rulesets.ts:607-611`) and by the package gate
  (`scripts/check-ruleset-package.ts:59-63`); `APPENDIX_U_LICENSES` equals
  Appendix U's license column (`rulesets.ts:51-61`, parity asserted by
  `test:ruleset-gates`); the registry records `source_license`
  (`scripts/lib/ruleset-registry.ts:31`) and `build-ruleset` accepts
  `--license=` (`scripts/build-ruleset.ts:139-143`). REQ-421's recipe-role
  clause already holds (`sources[{path, role}]`); its supplement-provenance
  half remains tracked by F-P6b-15. REQ-390b, REQ-430, REQ-432a, REQ-432b.
- **F-P6b-16 — runtime-installed packages register no tools (resolved
  2026-11-10):** `registerPackageTools`/`registerPackageResources`
  (`holonovel/src/index.ts:2320-2381`) run at startup and from
  `manage_ruleset (action: install)`, rolling the package back on a
  registration failure; removal stays an installed-package filter. Exercised
  by T453 and T454 in `test:output-contracts`. REQ-389c, REQ-558.
- **F-P6b-20 — `tools/list` never paginates (resolved 2026-11-10):** an
  over-cap listing slices at a tool boundary and returns a scope/profile/
  group-bound `nextCursor`; an unknown cursor is `[INVALID_INPUT]`
  (`holonovel/src/index.ts:15360-15385`). Exercised by T458. REQ-391c.

- **F-P7a-1 — seed-conflict warning (resolved 2026-11-10):**
  `seedConflictWarning` (`holonovel/src/core/rng.ts:60-66`) emits
  `[WARNING] [seed-conflict] …` when a per-call seed is supplied while
  `TTRPG_SEED` is set, and the per-call seed wins for that draw. Rendered at
  the oracle, combat-init, character-create, Fate, Ironsworn, Forged, ruleset
  roll, generation-table, and world-generate sites
  (`holonovel/src/index.ts:2893-2906`). Exercised by `test:backfill` T27 and
  T111, and by `test:competitive-gaps` REQ-050a cases (`:461`, `:502`).
  REQ-050a.
- **F-P7a-2 — REQ-055 family evidence and the resume notice (resolved
  2026-11-10):** T31 and T108 are implemented in
  `holonovel/scripts/test-persistence.ts:761-830`; `applyEnvBadge`
  (`holonovel/src/core/state.ts:1327-1336`) applies `TTRPG_BADGE` to a Novel
  with no active badge on resume and switch, and the resume response names the
  effective badge (`holonovel/src/index.ts:10825`). REQ-055, REQ-055a,
  REQ-055b.
- **F-P7a-3 — REQ-052 path containment (resolved 2026-11-10):** REQ-052 now
  cites T739, whose case submits `../../etc/passwd` and asserts
  `[ERROR] [INVALID_INPUT]` plus "outside the exchange inbox"
  (`holonovel/scripts/test-artifact-registry.ts:147-151`). The T20 case is
  retitled to the contract it asserts
  (`holonovel/scripts/test-backfill.ts:606`). REQ-052.

### 2026-11-09 §5.2/§5.8 behaviour remediation — table classification

- **F-P7b-9 — generation tables are advertised from the ruleset model (resolved
  2026-11-09):** the badge-filtered `tools/list` wrapper patches
  `resolve_mechanic.inputSchema.properties.table` with the active Novel's
  generation-table names, and keeps the permissive string for a zero-table
  ruleset (`holonovel/src/index.ts:14890-14912`); the roll handler refuses a
  lookup name with `[NOT_FOUND]` and returns the "No random generation tables"
  message when the domain is empty (`:11524-11536`). Exercised by
  `test:backfill` T255 and T255b with seeded ruleset packages — the D&D 5e
  build clause is exercised by fixture substitution because no 5e package
  exists in-tree (F-P6b-7). (REQ-214a, REQ-214b, REQ-214c)

### 2026-11-09 §5.2/§5.8 behaviour remediation — scenes and suggestions

- **F-P7b-4 — the scene catalog is open and every type contributes actions
  (resolved 2026-11-09):** `manage_scene.scene_type` accepts a string or array
  of strings and validates against `resolvedSceneTypes` — the default four plus
  `model.scene_types` — refusing unknown values with `[NOT_FOUND]` and the
  catalog (`holonovel/src/index.ts:6276-6283`, `:6348-6357`); the Available
  Actions composer evaluates each active family independently instead of
  `else if` (`:2344-2381`). Exercised by `test:backfill` T135, T71.
  (REQ-087a, REQ-087b, REQ-087c, REQ-125a, REQ-125b)
- **F-P7b-6 — suggestions and capability gating (resolved 2026-11-09):** a
  non-empty intent that matches no domain returns `[OK] No matching actions
  for "<intent>".` instead of the spatial fallback (`index.ts:4703-4710`), and
  Available Actions lists `Cast <spell>` only while
  `entity.stats.spell_slots[level] > 0` (`:2376-2383`) with `spells` settable
  through `manage_character (action: update)` (`:4001`, `:4224`). Exercised by
  `test:backfill` T359, T68. (REQ-084a1, REQ-084a2, REQ-084a3, REQ-084b1,
  REQ-084b2, REQ-084b3, REQ-084b4)

### 2026-11-09 §5.2/§5.8 behaviour remediation — synthesis

- **F-P7b-3 — synthesis provenance, confidence, and adventure surfacing
  (resolved 2026-11-09):** every synthesis row and `synthesis://` resource now
  carries per-item `collected_at` from the manifest timestamp
  (`holonovel/src/index.ts:13752-13765`, `:13144-13154`); `run` merges
  Novel-derived items — a MEDIUM `[supplementary]` voice example per
  entity/NPC with an explicit voice or description and a LOW theme item from
  the story journal (`mergeNovelDerivedSynthesis`, `:12962-12990`); LOW items
  render after HIGH/MEDIUM (`:14186-14190`); adventure load reports active and
  inert synthesis counts (`adventureSynthesisLines`, `:12946-12960`). The
  Appendix F T63 row is corrected to REQ-080g2's tier split. Exercised by
  `test:backfill` T63, T95, T97, T102, T288. (REQ-080g2, REQ-103a-d,
  REQ-130a-c)
- **F-P7b-7 — confidence tiers and removal (resolved 2026-11-09):** T324
  (reversion, idempotence, Player refusal) and T325 (MEDIUM from explicit
  fields, LOW from inference, `collected_at` refresh) both pass in
  `test:backfill`; the confidence values come from
  `mergeNovelDerivedSynthesis`. (REQ-265a-c, REQ-266a-b)

### 2026-11-09 §5.2/§5.8 behaviour remediation — journal, lore, secrets

- **F-P7b-1 — story journal now records entity attribution (resolved
  2026-11-09):** `manage_story (action: record)` wrote `entity_ids: []`
  unconditionally. It now records the active entity (else the present party) at
  `holonovel/src/index.ts:8106`, and `story_journal` joins
  `APPEND_ONLY_STATE_FIELDS` so undo cannot reverse entries
  (`holonovel/src/core/state.ts:3031-3038`). Recap carries the last ten entries
  (`index.ts:9874`). Exercised by `test:output-contracts` T282.
  (REQ-246a, REQ-246b1, REQ-246b2)
- **F-P7b-2 — lore briefing surface, groups, budget, and suggestion rows
  (resolved 2026-11-09):** `composeLoreSection` renders triggered entries for
  every badge with keyword, sticky (REQ-155a), and world-target activation,
  priority ordering, `[world]` tags, presence gating for non-GM badges
  (REQ-083f), and a `TTRPG_MAX_LORE_TOKENS` budget reported as
  `spec_health.lore_budget` (`index.ts:911-930`, render at `:14510`).
  `lore://groups` is registered (`index.ts:13090-13096`), and
  `manage_lore (action: suggest)` returns up to five rows carrying key, preview,
  triggers, confidence, source_url, and badge_scope (`index.ts:7074-7110`).
  Exercised by `test:narrative` T67, T79, T81, T82, T83. (REQ-083c)
- **F-P7b-5 — the character sheet renders known information (resolved
  2026-11-09):** `fmtEntitySheet` appends a `### Known Information` section and
  `entitySheetJson` carries `known_information`; both read
  `knownInformationFor` (`index.ts:3178-3212`, `:3344-3359`). Exercised by
  `test:narrative` T274. (REQ-234a, REQ-234b, REQ-234c, REQ-234d)

### 2026-11-09 §5.2/§5.8 assertion repair (F-P7b-8)

- **F-P7b-8 — prompt-ordering citations leaned on a builder-side test
  (resolved 2026-11-09):** REQ-082c cited `T66, T205` while REQ-082a/082b cited
  nothing, so the runtime ordering contract rested on T205's DECISIONS.md
  section-token assertion (`spec/appendices-reference.md:1605`). The citations
  now split by contract: REQ-082a and REQ-082c cite `T66` (the exercised server
  ordering assertion, `holonovel/scripts/test-backfill.ts:811`), and REQ-082b
  cites `T205`, which asserts the builder-side mapping and default ordering that
  REQ-082b actually states (`spec/02-requirements.md:2607,2610,2613`).
  REQ-082a, REQ-082b, REQ-082c.

### 2026-11-09 server-note narrative coupling (P1 remediation)

- **F-P8-1 — server-note narrative coupling is stored but never surfaced
  (resolved 2026-11-09):** `manage_note (action: set_server)` stored a
  `narrative_tag` and `server-notes://` served it, but the briefing builder
  never read `state.serverNotes`, so REQ-365a's briefing surface did not exist.
  The builder now emits a `### Server guidance` section for entries carrying a
  tag and a non-empty body, rendered `- [<tag>] <content>` in key order, gated
  by `badge === "game_master" || badge === "none"` (predicate
  `holonovel/src/index.ts:14101`, render `:14107`); untagged notes remain
  resource-only and the Player and observer badges see none. REQ-365c is
  asserted on the Player briefing. (REQ-365a, REQ-365b, REQ-365c; exercised by
  `test:backfill` T416, widened from set/list to the briefing surface)

### 2026-11-09 full-review sweep — chunk P6b (ruleset packages and host entry points)

- **F-P6b-1 — ruleset scope was enforced in listing only (resolved 2026-11-09):**
  `holonovel/src/index.ts:1820-1836` gated retired aliases and the surface
  profile but never compared a call's package prefix to the active Novel's
  ruleset, so a foreign-ruleset tool stayed callable. `guardToolCall` now
  refuses with `[ERROR] [INVALID_INPUT]` naming both scopes
  (`index.ts:1832-1846`); asserted by `test:ruleset-surface-remediation`.
  REQ-381a, REQ-380c, REQ-384a.
- **F-P6b-2 — `manage_ruleset (action: list)` hydrated every package (resolved
  2026-11-09):** `index.ts:11280` called `hydrate` and then reported
  `isHydrated`, so every installed package read `loaded` and the read-only
  action inflated `rulesets_hydrated`. The list is built from the non-hydrating
  `manifests()` accessor (`index.ts:11276-11300`); asserted by
  `test:ruleset-surface-remediation`. REQ-389c, REQ-390.
- **F-P6b-3 — removed package tools stayed live (resolved 2026-11-09):** the
  SDK has no unregister, so `tools/list`/`engine.tools.list` filtered only by
  installed slugs (`index.ts:1447-1455, 1453`) and a removed package's tools
  remained. Visibility now filters registered package prefixes
  (`index.ts:1712, 14600`); asserted by `test:ruleset-surface-remediation`.
  REQ-389c.
- **F-P6b-4 — imported/restored state could change a Novel's ruleset (resolved
  2026-11-09):** `holonovel/src/core/state.ts:3067` copied every serialized key,
  so an import or checkpoint restore could replace `ruleset` silently.
  `applyNovelState` now always preserves `ruleset` (`state.ts:3066`); asserted
  by `test:ruleset-surface-remediation`. REQ-380a.
- **F-P6b-5 — content-hash rejections never reached `spec_health` (resolved
  2026-11-09):** `holonovel/src/rulesets.ts:504-508` threw on a hash mismatch,
  but the `[load-rejected]` channel read a list that was always empty.
  `RulesetManager.recordLoadFailure` now records the failure
  (`rulesets.ts:449-460`) and `spec_health.ruleset_package_alerts` merges it
  (`index.ts:11971-11976`); asserted by `test:ruleset-surface-remediation`.
  REQ-389b, REQ-390a.
- **F-P6b-6 — malformed Fate notation escaped the handler (resolved
  2026-11-09):** `index.ts:7519` called `rollDice` unguarded, so `dice: "x"`
  threw instead of refusing. The call is now wrapped and returns
  `[ERROR] [INVALID_INPUT]` (`index.ts:7519-7527`); asserted by
  `test:ruleset-surface-remediation`. REQ-002, REQ-434.

### 2026-11-09 full-review sweep — chunk P6a (world model and the adapter seam)

- **F-P6a-1 — `update_thing fixed` wrote a non-existent field (resolved 2026-11-09):**
  `index.ts:5254` assigned `thing.fixed`; `WorldThing` stores `portable`
  (`world/model.ts:193`), so a GM marking a thing fixed left it takeable.
  Fixed at `index.ts:5258` (`thing.portable = !args.fixed`), asserted by
  `test:world-remediation` (REQ-198, REQ-200).
- **F-P6a-2 — room description modes were inert (resolved 2026-11-09):**
  `roomDescriptionMode` (`index.ts:1862`) was set by `brief`/`verbose`/`normal`
  but read nowhere; `handleLook` always emitted the full body. Fixed in
  `world/parser.ts:247-285` (mode + session seen-set), wired at `index.ts:4699`,
  asserted by `test:world-remediation` (REQ-197b).
- **F-P6a-3 — container placement bound the room, not the container (resolved
  2026-11-09):** `world/model.ts:683` set `locationType = "room"` for
  `It is in <container>.`, so converted contents were unreachable even when the
  container was open. Fixed at `world/model.ts:683-699` (resolve the parent by
  bare name), asserted by `test:world-remediation` (REQ-199, REQ-200).
- **F-P6a-4 — NPC location update did not re-register the NPC (resolved
  2026-11-09):** `index.ts:6509` set `npc.location` without updating `room_id`,
  which briefing and graph reads use. Fixed at `index.ts:6509-6517`
  (REQ-327a; no new assertion — the create path is covered by the starter
  harness).
- **F-P6a-5 — scene identity was not carried on the resource (resolved
  2026-11-09):** `scene://current` (`index.ts:12304`) omitted the resolved room,
  and `manage_scene` matched locations by prefix only. Fixed at
  `index.ts:12304-12316` (`room_id`/`room_name`) and `:6241-6250` (substring
  match, closest-length tie-break) (REQ-326a, REQ-326b).
- **F-P6a-6 — the parser catalog leaked to the Player badge (resolved
  2026-11-09):** the `help`/`verbs` branch (`index.ts:4591`) returned the catalog
  before the ruleset-bound badge gate at `:4610`. Fixed with an explicit guard
  in the branch (`index.ts:4591-4598`) (REQ-196a, REQ-309b).

### 2026-11-09 full-review sweep — chunk P5 (engine loop, event stream, agent tasks)

- **F-P5-1 — a branch slice shared its `alternatives` array with the source (resolved 2026-11-09):**
  `sliceThrough` mapped each entry with a shallow spread, so a branch that
  superseded an entry pushed into the parent's (and siblings') array; a live
  import probe produced parent `alternatives: [2,2]`, violating REQ-458's
  "parent Novel SHALL remain unmodified" and REQ-459's isolation clause.
  Predicate: `holonovel/src/core/event-log.ts:75-78` (pre-fix). Fix clones the
  array in `event-log.ts:75-86`; the new `T548` unit assertion in
  `test-event-log.ts` covers it.
- **F-P5-2 — the supersede path omitted the projection version (resolved 2026-11-09):**
  `manage_diagnostics (action: event, supersede)` set `state_hash` but not
  `state_hash_projection`, so verify counted a freshly written entry as
  historical; REQ-602 requires the hash "together with the projection version
  in force". Predicate: `holonovel/src/index.ts:9541` (pre-fix) against
  `recordEvent` at `:2434`. Fixed at `index.ts:9541-9543`; `T547` asserts
  `historical event hashes: 0`.
- **F-P5-3 — history returned requested ordinals in request order (resolved 2026-11-09):**
  `history` with `ordinals` mapped `traverse` output in the caller's order, not
  ordinal order as REQ-456 requires. Predicate: `holonovel/src/index.ts:9562`
  (pre-fix). Fixed at `index.ts:9562-9563` (sort by ordinal); `T546` asserts
  `[3,1]` returns `#1` before `#3` and covers the capped-eviction marker.
- **F-P5-4 — Observer reads of agent tasks were refused (resolved 2026-11-09):**
  `manage_agent` list/get called `requireNotObserver`, which refuses the
  Observer, while REQ-530 says task reads are available to every badge and "the
  Observer SHALL read without mutating". Predicate:
  `holonovel/src/index.ts:9046,9056` (pre-fix). Fixed at `index.ts:9045-9077`;
  `T613` now asserts Observer list/get succeed while create is refused.

### 2026-11-09 full-review sweep — chunk P4 (persistence and §5.19)

- **F-P4-1 — archiving the active Novel was accepted (resolved 2026-11-09):**
  `manage_archive (action: archive)` cleared `activeNovelId` and archived the
  Novel the caller was playing, while REQ-334a requires `[STATE_CONFLICT]` when
  the target is the process's active Novel. Predicate: `holonovel/src/index.ts:10885`
  (pre-fix) and the wrong expectation encoded in `test-persistence.ts:421`.
  Fix at `index.ts:10883-10892`: the handler refuses with a corrective action;
  T381 asserts the refusal, switches away, then archives.

### 2026-11-09 full-review sweep — chunk P3 (§5.4 decision workflows)

- **F-P3-1 — structured decision options were mangled (resolved):**
  `parseDecisionOptions` matched the first `**id** — label` line and returned it
  as both `value` and `label`, dropped every later option, and never emitted a
  kebab value, a distinct display label, the free-text entry, `cancel`, or the
  25-entry cap REQ-042b/REQ-191/REQ-548d require. Predicate:
  `holonovel/src/index.ts:2566-2570` (pre-fix). Fix at `:2566-2608`; T32/REQ-548d
  (`scripts/test-workflow.ts`) and T635 (`scripts/test-lean-narrator.ts`) now
  assert value/label pairs, cancel-last, unique values, and the cap.
- **F-P3-2 — step-by-step creation discarded the equipment answer (resolved):**
  the `equipment` step wrote `wf.answers.equipment` (`index.ts:3480`) but the
  completion build omitted the field, so the player's choice was replaced by
  class defaults. Predicate: `index.ts:3512-3521` (pre-fix). Fix: the build now
  passes `equipment: wf.answers.equipment ?? []` (REQ-152a).
- **F-P3-3 — partial drain cleared the workflow before the state change
  (resolved):** `pending_workflow` was nulled before the character-creation
  class-validation error (`index.ts:3488` then `:3504`) and before the
  world-generate missing-payload error (`:3378`), leaving the workflow drained and
  the state unchanged — the defect REQ-190 names. Predicate: those lines
  (pre-fix). Fix: the field is cleared only after validation succeeds; error
  paths keep the workflow open and say so in the corrective action.
- **F-P3-4 — holosuite evidence anchors were stale, so the suite was red
  (resolved):** 19 `anchor(path, line, symbol)` predicates in
  `holonovel/scripts/lib/holosuite-*.ts` no longer contained their symbol at the
  recorded line (`index.ts:2589#err`, `state.ts:2465#saveNovel`,
  `index.ts:9606#recap`, and 16 more; six were stale but unattached to a
  finding). Predicate: `holonovel/src/index.ts:2589` vs
  `holosuite-conformance.ts:37`; `holonovel/src/core/state.ts:2465` vs
  `holosuite-differential.ts:25`. Fix: all 19 repointed by nearest
  symbol-bearing line; `npm --prefix holonovel run test:all` 54/54.

### 2026-11-09 seam-drift remediation (REQ-030, REQ-088, REQ-092, REQ-095, REQ-238, REQ-240, REQ-256, REQ-334, REQ-401–REQ-406, REQ-613)

- **F1 — `[session-no-mutations]` absent from `spec_health` (resolved):**
  `buildSpecHealth` now emits a GM-gated `state_health` block whose `markers`
  array carries the string, and T471 asserts it. Predicate:
  `holonovel/src/index.ts:11938` (`state_health`), `state.ts` `NovelState.session_no_mutation_windows`.
- **F2a — drift was unreachable (resolved):** `save_context` set
  `gm_context.saved_at` and then `recordMutation` advanced `last_mutation_at`
  to the same instant, so `saved_at > last_mutation_at` never held. Context
  saves now go through `recordContextSave`, which counts the `context` group
  without advancing the clock, and `stateDriftActive` treats a Novel with no
  recorded story-state mutation as drifting. Predicate:
  `holonovel/src/core/state.ts` `recordContextSave`, `stateDriftActive`;
  `holonovel/src/index.ts:10987`.
- **F2b — `TTRPG_STATE_GATE=warn` had no effect (resolved):** recap, `switch`,
  and `end` now append the drift warning under `warn`; the block message no
  longer advises `save_context`, which cannot clear drift. Predicates:
  `index.ts:9712`, `:10536`, `:10555`.
- **F2c / F3 — `[state-drift]`, `[state-regression]` absent from `spec_health` (resolved):**
  both are emitted in `state_health.markers`; T472 and T475 assert the strings
  and the regression audit gap. Predicate: `index.ts:11938`.
- **F4 — REQ-403b listed `save_context` in block mode (resolved):** the REQ and
  T472 now name `end` and `switch` only, matching the handler at
  `index.ts:10542`/`:10563`. Predicate: `spec/02-requirements.md` REQ-403b.
- **F5 — per-connection Novel claim contradicted the code (resolved):**
  REQ-030, REQ-088a/c/d, REQ-095a/b, REQ-240b, REQ-256a, REQ-334a, and T98 now
  describe the process-global `activeNovelId` (`state.ts:989`).
- **F6 — engine-contract citations pointed at unrelated code (resolved):**
  `docs/engine-contract.md:59,124,179,202` now cite the artifact writes,
  verify/replay, `backupCandidates`, and the export/import audit sites.
- **F7 — §5.9 hardcoded install-relative save paths (resolved):** eight
  occurrences now read `<DATA_DIR>/…`; REQ-092f's legacy v1 JSONL path is
  preserved by design (REQ-613 keeps an existing legacy directory).

### 2026-11-08 server coherence remediation (REQ-429, REQ-554, REQ-581)

- **F1 — canonical tools marked deprecated (resolved):** `manage_world`,
  `manage_scene`, `manage_lore`, and `manage_novel` are listed tools that
  still own canonical actions, so their `_meta.deprecated` was removed;
  `manage_session` remains a hidden tombstone. Predicate:
  `holonovel/src/index.ts` `registerTool` blocks for those four tools.
- **F2 — stale split-action prose (resolved):** `manage_novel`'s description
  claimed export/import/archive actions remained callable; the sentence is
  removed, and the four originals no longer point back at their split tools.
  Predicate: `holonovel/src/index.ts` `manage_novel` description.
- **F3 — knowledge cluster had no recorded axes (resolved):**
  `manage_note`, `manage_codex`, and `manage_synthesis` now carry axes, and
  `tool-disambiguation.json` declares the seven-member `knowledge` cluster
  that the lint requires. Predicate: `holonovel/tool-disambiguation.json`
  `clusters.knowledge` and `axes`.
- **F4 — world model had no read action (resolved):**
  `manage_world (action: list|get)` enumerates rooms/things/exits and returns
  one record by id under `requireGM()`. Predicate:
  `holonovel/src/index.ts` `MANAGE_WORLD_SCHEMA` and the `list`/`get` cases.
- **F5 — uneven undo coverage (resolved):** Novel-scoped notes, corpus access
  mutations, and causal mutations now take a `novelSnapshot()`; server notes
  and corpus consumption stay explicit exceptions. Predicate:
  `holonovel/src/index.ts` `novelSnapshot()` calls in those handlers.
- **F6 — multiplexing hidden by `manage_*` names (resolved as far as the
  naming convention allows):** the eight widest tools carry an action-span
  suffix in their title, and their descriptions name the retained action
  span. Predicate: `holonovel/src/index.ts` titles for `manage_belief`,
  `manage_lore`, `manage_synthesis`, `manage_novel`, `manage_character`,
  `manage_diagnostics`, `manage_knowledge`, and `manage_archive`.
- **F7 — tool count and naming remain structural (closed-P3):** the surface
  stays at 37 tools; merging unrelated domains would raise multiplexing, so
  the decision is recorded in DECISIONS.md D1. Predicate:
  `holonovel/DECISIONS.md` "Server coherence remediation — 2026-11-08".

### 2026-11-08 survivor race clock (REQ-233)

- **Survivor race is descriptive (resolved):** the roadmap decision is made —
  The Survivors carry goals, resources, and territory, and no numeric clock, so
  the race stays narration. The generic mechanism it exposed is now real:
  `advanceFactionClock` is the single writer, a scene transition ticks every
  clocked faction, a create with goals auto-creates a Game Master-only
  `clock_type: faction` countdown, a fill rotates `status` to the next goal and
  surfaces a `[WARNING]` in `spec_health`, and a Player read of `faction://`,
  `factions://`, or `manage_faction (action: list)` is a GM-filtered projection.
  T269 and T388 assert it. Predicate: `holonovel/src/index.ts`
  `advanceFactionClock`; `holonovel/content/torre-nosferatu.source.json`
  `factions[0]`.

### 2026-11-08 roadmap clearance (P1, P2)

- **Story-beat previews cut at 60 chars (resolved):** `firstSentence()` replaces
  the `substring(0, 60)` cut at the beat transition, and the four starter
  previews are authored first sentences; T387/REQ-337 and the starter harness
  assert it. Predicate: `holonovel/src/index.ts` `firstSentence` /
  `recordBeatTransition`.
- **`Your Candle` flagged wearable (resolved):** `wearable` is `false` on the
  candle and the starter harness asserts no authored thing is wearable.
  Predicate: `holonovel/content/torre-nosferatu.source.json`
  `world.things["your candle"]`.
- **NPC identity facets invisible in normal play (resolved):** REQ-649 makes
  the Game Master's `manage_npc (action: get)` and the present-NPC briefing
  block render the compiled identity summary; the Player badge stays free of
  it. T772 asserts it. Predicate: `holonovel/src/index.ts` `npcIdentitySummary`.

### 2026-11-08 Torre knowledge depth

- **Player-facing knowledge is ten pages (resolved):** the starter carries ten
  readable `Page — …` fragments, at least one per floor; `the tower's origin`,
  `the bargain`, and `the matches` join the seven. Predicate:
  `holonovel/content/torre-nosferatu.source.json` `world.things`; asserted by
  `test:starter-novel` and the Holosuite novel tier's `things` pin (REQ-565).

### 2026-11-08 review remediation (CR-1..CR-22)

- **CR-1 — Player open memory omitted the claim (resolved):** `index.ts`
  `composeSubjectiveMemorySection` now appends `(claims: …)` for an `open`
  record; T755 asserts it. Predicate: `holonovel/src/index.ts` `composeSubjectiveMemorySection`.
- **CR-2 — Markers changed selection/order (resolved):** the renderer returns
  `{ text, suffix }`, cost is measured on `text`, and the suffix is appended after
  admission; T768 proves it. Predicate: `holonovel/src/core/subjective.ts` `assembleMemorySection`.
- **CR-3 — False outcome evaluated after displaced (resolved):** `checkRecord`
  checks an opposite-polarity fact before the displaced fallback; T749 covers the
  precedence. Predicate: `holonovel/src/core/divergence.ts` `checkRecord`.
- **CR-4 — Consolidation summaries dropped by the campaign cap (resolved):**
  `deriveCampaignTier` reserves fact slots for summaries. Predicate:
  `holonovel/src/core/memory.ts` `deriveCampaignTier`.
- **CR-5 — Undo/restore dropped a fold (resolved):** `applyNovelState` preserves
  `compression_ladder.entities` on `"undo"`; T769 asserts the recap after undo.
  Predicate: `holonovel/src/core/state.ts` `applyNovelState`.
- **CR-6 — Scan matrix contradicted REQ-599b (resolved):** the matrix is now
  `guarded` owner claim+affect, non-owner gist+claim, `secret` gist+claim; REQ-599b
  is amended; T757 covers the secret-affect exemption. Predicate:
  `holonovel/src/core/subjective.ts` `disclosureScanTargets`.
- **CR-7 — Branch kept future memories (resolved):** `branch` filters records
  after the branch point; REQ-458 is amended; T746 covers it. Predicate:
  `holonovel/src/index.ts` `branch`.
- **CR-8 — Budget admitted the first record over the ceiling (resolved):**
  `assembleMemorySection` enforces the budget on every record; T767 covers it.
- **CR-9 — Raw `parseInt(process.env)` (resolved):** the three bounds use
  `configInt`. Predicate: `holonovel/src/index.ts` `handleSubjectiveActions`.
- **CR-10 — Renderer ordered class before catalog (resolved):** global
  `KIND_INDEX` sort with class as a tie-break; T758 covers a structural `name`
  fact. Predicate: `holonovel/src/core/identity.ts` `renderWhoTheyAre`.
- **CR-11 — Load accepted out-of-range valence / off-kind false belief
  (resolved):** `normalizeFacetAttributes` clamps and clears; T761 covers it.
- **CR-12 — Lexicon superset and substring matching (resolved):** the cue table
  matches Appendix O.13, whole-token matching; T749 covers `unsafe`/`wonder`.
- **CR-13 — Ordinal accepted floats/negatives (resolved):** the schema is
  `int().min(0)` and the handler re-validates.
- **CR-14 — `compileKernel` spread a possibly-undefined `contradicts`
  (resolved):** defensive `?? []` at every copy.
- **CR-15 — Alias index rebuilt per record (resolved):** `buildAliases` is
  exported and passed through `checkRecord`/`recordedValence`; performance-only,
  no gate (Closed-P3 for a regression test).
- **CR-16 — Orphan memory from a typo (resolved):** `resolveMemoryEntity`
  resolves id or name and refuses an unresolved entity; T743 covers it.
- **CR-17 — `0` semantics undocumented (resolved):** §7.6 rows 216–217 say
  `0 = unlimited`.
- **CR-18 — §7.7.0/enumerations omitted subjective memory (resolved):** §7.7.0
  gains the class-contract paragraph; REQ-240a/241a/334b name it.
- **CR-19 — Recall floor hardcoded (resolved):** `test-memory-recall` reads the
  O.12 floor from the assembled spec copy and fails when it is absent.
- **CR-20 — Legacy records had no id (resolved):** `normalizeSubjectiveRecord`
  assigns `sm-legacy-<n>` deterministically.
- **CR-21 — License-doc prose mangled (resolved):** the license-compliance
  plan/tasks/AAR are grammatical and the purge evidence points at the recorded
  bundle manifest. Predicate: `docs/plans/2026-11-08-license-compliance/plan.md`.
- **CR-22 — 18/23 Holosuite anchors stale; gate skipped record predicates
  (resolved):** anchors are re-pointed and `unresolvedPredicates` validates every
  recorded event; `test-holosuite-evidence` covers the failure path. Predicate:
  `holonovel/scripts/lib/eval-predicate.ts` `unresolvedPredicates`.

- **Lore `visibility` is specified and now implemented (resolved 2026-11-07):**
  `LoreEntry` now carries `visibility` (`gm_only`/`shared`/`player_discovered`)
  and `known_by`; `manage_lore` accepts `visibility`, reveal marks a lore entry
  `player_discovered`, and read gating plus the REQ-083f presence gate cover
  `badge_briefing`, `lore://active`, `lore://{key}`, `graph://novel`, list/get,
  narrator clearance, player-safe export, campaign memory, and the draft scan.
  T342 exercises the lifecycle, read gate, reveal, and presence gate; the
  ROADMAP entry is removed. (REQ-083d–REQ-083f; predicate
  `holonovel/src/core/state.ts:LoreEntry`.)

- **Adventure-module hazard annotations were counted, never materialized
  (resolved 2026-11-07):** `convertSource` swallowed `@encounter`/`@trap`
  directives, left `annotations.encounter`/`.trap` empty, and reported a zeroed
  linked-annotation count; the load read only the `## World` block, so directives
  under `## Encounters`/`## Traps` were never seen. Directives now carry a
  `key=value` clause (Appendix K), materialize on the world that survives the
  load in all three load branches, and warn `annotation not materialized` when
  malformed instead of staying silent. (REQ-079a, REQ-622; predicate
  `holonovel/src/world/model.ts:applyAnnotationLine`; exercised by the new
  adventure-load and convert assertions.)

- **Generic hazard-model implementation drift (resolved 2026-10-31):** the
  reference server read `annotations.trap = "snuff=Dread;avoid=0"` and hardcoded
  the candle/match/wax names. Rooms now carry structured `encounter`/`trap`
  annotations naming a survival resource; the resource's own `survival`
  annotation declares the bundle increment, per-use decrement, last-light
  ticks, and the light/unit bindings. Legacy string annotations coerce with a
  `[WARNING]`. (REQ-622, REQ-622a–c; predicate
  `holonovel/src/core/hazard.ts:104`; exercised by T741/T742.)

- **Adventure load with an empty `## World` section replaces the Novel world —
  resolved 2026-10-30:** `manage_adventure (action: load)` now keeps the
  existing world when the module's World section converts to zero rooms,
  emits `[WARNING] [world-preserved]`, and audits `preserved: true`
  (`holonovel/src/index.ts:8998`). Regression test T741/REQ-090 creates a room,
  loads a prose-only World module, and asserts the room survives. Demonstrated
  2026-10-30 by the Holosuite Understudies run (85 rooms / 35 things → 0 / 0);
  ROADMAP entry removed on ship. (REQ-090; predicate
  `holonovel/src/index.ts:8998`)
- **Compact default tool surface — resolved 2026-10-29:** the 2026-10-25 TDQS
  capture graded tool-count appropriateness 2/5 at 36 tools, and a compact
  default was worth about +0.225 overall. Closed as a product decision: keep
  the full default. The recorded replays show `small` keeps 37% of expected
  tools visible and raises mean calls to 1.826, against 1.0 and 1.196 for
  `full`; hiding capability risks the completeness dimension. Disambiguation
  and per-tool quality remain the levers. ROADMAP entry moved to Not planned;
  the 2026-10-25 compact decision stays as the build record. (REQ-429,
  REQ-554, REQ-580)

- **Recap notation and configurable bounds — resolved 2026-10-29:** REQ-072e/f/g
  declared `format`, `max_transitions`, and `max_rolls` while
  `MANAGE_SESSION_SCHEMA` and the recap/compress handlers exposed none of them
  (`holonovel/src/index.ts` schema and handler; T272 had no exercised
  evidence). The schema and canonical `manage_context` now carry all three,
  out-of-range values return `[INVALID_INPUT]` with the valid range, recap
  bounds its significant-roll and scene-transition arrays, Lonelog notation is
  available in recap and `compress`, and audit entries carry `notation`.
  Evidence: T272 in `test:output-contracts` 316/316; markdown output
  unchanged. Reopen only if a declared bound is ignored again.

- **Location-gated discovery — since-creation absence — resolved 2026-10-29:**
  discovery used only fire-time presence (`fireCountdown` read
  `characters_present_ids` directly; `scene_history` carried no attendance).
  Scene-ledger entries now snapshot presence, countdowns record a creation
  index, and eligibility scans scenes from creation through the fire
  transition. Evidence: T390 since-creation negative in `test:narrative`
  48/48; `test:persistence` round-trip. Reopen only if an entity present
  before the fire can later "discover" the event.

- **Discovered-consequence attribution — deferred-resolution variant —
  resolved 2026-10-29:** `fireCountdown` snapshotted `eligible_entity_ids` at
  fire. Pending consequences now store the creation/fire ledger bounds and
  resolve the discoverer set at the discovery transition; legacy entries keep
  the recorded eligible list. Evidence: T399 post-fire creation and
  resolution-time attribution in `test:narrative` 48/48. Reopen only if an
  entity's discoverer status is decided at fire instead of resolution.

- **State-hash bookkeeping exclusions — resolved 2026-10-29:** the canonical
  projection covered `last_mutation_at` (wall clock) and `active_session_id`
  (session identity), so identical seeded runs could not hash equally and a
  REQ-237 boundary written after a save made `verify` report divergence
  (`holonovel/src/core/state-hash.ts` exclusion list;
  `holonovel/src/core/state.ts` audit/save ordering). REQ-601 now excludes both
  fields under a versioned projection, REQ-602 tags per-event hashes with the
  projection, and REQ-603 reports older-projection digests as stale; load-time
  migration re-derives the last-save and checkpoint digests. The E3 workarounds
  (boundary flush, novel-tier strip, façade mask) are removed, and a loaded-path
  map keeps a misnamed Novel's filename across a save. Evidence:
  `test:persistence` 39/39 (misnamed retention + projection migration),
  `test:engine-facade` 7/7 with unmasked determinism, all five Holosuite tiers
  PASS, `test:all` 51/51, `check:fast` 31/31. Reopen only if two identical
  seeded runs diverge or an older-projection digest reports clean.

- **Engine contract divergences — resolved 2026-10-29:** the E2 review found six
  mismatches between `docs/engine-contract.md` and the reference implementation.
  Pacing advanced on briefing renders rather than tool calls and a prompt
  incremented the counter (`holonovel/src/index.ts:11842-11843`, `545-568`);
  returned `[FORBIDDEN]` envelopes skipped the boundary audit
  (`holonovel/src/core/server.ts:52-58`); the serializer omitted three declared
  Novel fields (`holonovel/src/core/state.ts:634-641` vs `2477-2573`); REQ-055
  claimed RNG state persisted; and both load paths dropped unknown top-level
  keys. Fixed by counting completed tool calls in the registry wrapper with a
  session-scoped counter, auditing either forbidden envelope form, emitting the
  three fields, retaining unknown fields in `future_fields`, and amending
  REQ-055 to match REQ-050c. Evidence: `test:narrative` 46/46,
  `test:security` 10/10, `test:persistence` 37/37, `check:fast` PASS. Reopen only
  if a read-only call changes the live state hash, a returned forbidden call
  leaves no boundary audit, or a save drops a declared or unknown field.

- **Packaging and distribution integrity — resolved 2026-10-26:** a packed
  audit found the published tarball omitted three runtime artifacts (the
  assembled specification, the surface registry, and the disambiguation
  record), resolved the default state directory inside the install tree
  (`holonovel/src/index.ts:80`), and documented a source-only client config
  (`README.md` install JSON, `holonovel/README.md:31-40`). The package now
  ships the spec and both records, resolves the per-OS data directory with
  legacy preservation (REQ-613), exposes the library without starting a server,
  pins production dependencies, supports Node 22+, carries CC BY attribution,
  and gates publication on a manifest check plus an isolated packed-artifact
  MCP smoke test (REQ-614). Predicates: the pre-fix `files` allowlist in
  `holonovel/package.json`, `holonovel/src/index.ts:83,1307,1393,10600`, and
  `holonovel/src/core/state.ts:50`. Evidence: `npm run test:package-smoke` →
  10 passed, 0 failed; `check-package-manifest` → PASS; `validate:fast` → 0
  errors; `test:data-dir` → 10 passed. Reopen only if a published tarball
  omits a runtime artifact or writes user data under the install directory.

- **Fingerprint-delta record and publication update evidence — resolved
  2026-10-25:** reopens and supersedes the 2026-09-26 Closed-P3 "Pipeline step-4
  flag" row with two confirmed predicates, not a message. (1) The advisory
  branch was unenforceable: `scripts/update-server.ts` reconciled the stored
  baseline at the former lines 284-286 *before* the printed `opencode run`
  command could execute (289-291), so a skipped or failed invocation was
  recorded as applied, and a `changedCount > 2` run exited 0. (2) REQ-313a and
  REQ-314b require the five component hashes and the fingerprint delta summary
  in DECISIONS.md at every build; the 2026-10-25 publication recorded neither
  (`holonovel/DECISIONS.md` Spec Update entry for `f4bc3d04…`), and no check
  implemented T497. Fixed by emitting `fingerprint-deltas.json` from
  `update-server.ts`, rendering it as the gated `**Fingerprint delta:**` bullet
  in `spec-update-record.ts`, reconciling only after a successful invocation,
  and blocking a Minor/Major delta with advanced fingerprints and no evidence
  (REQ-394a, T84e). Evidence: `test-update-workflow` 16 passed, `test-spec-tooling`
  31 passed, `check:fast` / `check` green. Reopen only if a Minor/Major delta
  with advanced fingerprints publishes without either a recorded deferral or an
  executed invocation.

- **Character-roleplay market learnings — resolved 2026-10-24:** the five
  findings from the adjacent-market research shipped. Social cast strategy and
  speaker selection (REQ-611/612, T727/T728), NPC `talkativeness` (REQ-075g,
  T723), NPC `identity_core`/`shared_notes` (REQ-075f, T722), session-boundary
  proactive beats (REQ-339e, T726), ensemble cast direction in `narrate`
  (REQ-598, T729), and Character Card V3 import/export with `persona`
  (REQ-077a/075h/075i, T724/T725). Evidence: `test:competitive-gaps` → 26
  passed, 0 failed; `npm run build-order` → 0 errors; `check-tool-surface` →
  PASS (229 actions).

- **Competitive report closeout (rev 2.3) — resolved 2026-10-24:** the
  Edition 2 competitive report's gap analysis was corrected against the spec
  and closed out. Items 1–7 are shipped or retired (REQ-075f/REQ-339d,
  REQ-433a/b, REQ-050a–c, REQ-431a–c, REQ-432 + `resolve_*`, REQ-296c,
  REQ-072a2/072h; T513–T519, T27, T111); item 8 is a stated non-goal
  (`SECURITY.md:53-59`); item 11 is delivered as
  `report://holonovel-token-footprint-benchmark-2026-10-24` (25,856 tokens /
  103,424 bytes / 36 tools, `spec/audit/performance-record.json`); item 12 is
  `SECURITY.md`. Rev 2.3 is published at
  `report://mcp-servers-similar-to-holonovel-competitive-feature-report-rev-2-3-closeout`.
  Items 9, 10, and the §13 runtime bake-off are dispositioned Closed-P3 below.
  Evidence: `holonovel/scripts/test-competitive-gaps.ts`; `check-registers`.

- **Two-week audit remediation — resolved 2026-10-24:** the 2026-10-10..10-24
  audit's code and spec findings are closed; publication (AU-3) is deferred by
  the operator. The export envelope now uses the
  REQ-601 state hash and an `audit_hash`; the Appendix M defaults and
  procedural ladders moved to §7.6 and §7.9; the validator rejects
  parenthetical numeric defaults; the recorded DECISIONS budgets are gated
  against the generated baseline; the three new blocking harness failures are
  repaired; and the two pattern-buffer debts are cleared. Evidence:
  `npm run check` → 0 errors; `test:all` → 48 suites passed; `surface-budget`
  → PASS; `test:surface-guards` → 12/12; `test:persistence` → 34/34;
  `test:pattern-buffer` → 18/18; `test:pattern-buffer-ruleset` → 27/27.

- **Prompt generation from the ruleset model — resolved 2026-10-24:** the five
  host prompt bodies (`intro`, `badge_briefing`, `session_zero`,
  `novel_setup`, `run_workflow`) are no longer ruleset prose literals.
  `holonovel/src/core/prompt-composition.ts` assembles them from the package
  model's build-time `prompt_inputs` (§6.3) plus live state; the ruleset-free
  fallbacks are preserved. `derivePromptInputs` in
  `scripts/lib/ruleset-build-kit.mjs` records the inputs at Package time, and
  both package emitters call it. REQ-127's prompt half is exercised by T141
  with and without native constructs; the `manage_character` tool-description
  half remains the manual builder-side check T141 describes, because the host
  serves one statically cached `tools/list` across rulesets (REQ-411).
  Evidence: `test:output-contracts` → 293 passed, 0 failed; `check:fast` and
  `check:conformance` green; ROADMAP item removed.

- **Appendix M guard acknowledgment — resolved 2026-10-21:** the staged diff
  touches `spec/appendices-reference.md` (Appendix E manifest rows and the
  T685/T686 test-catalogue rows) and `scripts/validate.ts` (the intended-gap
  whitelist), but it does not change an Appendix M authoring rule or the
  validator pattern that enforces one. Recorded per the pre-commit
  `check-guarded-rule-change` guard. Evidence: `npm run validate:sdd` → 0
  errors; `npm run check:fast` → PASS.

- **Tool Surface coverage evidence (SR-1, SR-2, SR-3, SR-4, SR-5, SR-9) —
  resolved 2026-10-20:** the strict coverage audit had reported REQ-569 and
  REQ-571 as uncited because `gatherSourceCites` read only explicit `REQ-NNN`
  tokens (`scripts/validate.ts:1415`), and eight surface REQs had no exercised
  test. Citation expansion now reads slash/range shorthand
  (`scripts/lib/req-citations.ts`), the surface block carries explicit tokens
  (`holonovel/src/index.ts:759`, `:8265`), and exercised tests cover T660,
  T661, T663, T665, T667, T670, T672, and T673. The mislabelled T574/T577
  surface tests were renamed to their real IDs, and `DECISIONS.md:20` no
  longer claims T649 covers REQ-579. New bucket-B REQs now fail
  (`scripts/lib/req-checks.ts`). Evidence: `validate --impl-audit=strict` →
  exit 0, A=0/B=0; `test:tool-surface` → 6/6; `test:ruleset-gates` → 13/13;
  `test:fingerprints` → 9/9; `test:all` → 44/44; `check:full` → exit 0.

- **Harness/agent process improvements (AH-1, AH-2, AH-3) — resolved
  2026-10-05:** AH-3 is satisfied by `build-review` v2.6, whose Output
  Contract now requires the `build-review passed.` token as the first Build
  Mode output, before the first edit, not retroactively
  (`~/.config/opencode/skills/build-review/SKILL.md:192-196`). AH-1 and AH-2
  are model/tool behavior, so `skill-improvement-loop` triage classifies them
  OUT_OF_SCOPE for skill content (its Safety Rules also bar unrequested
  agent/config edits); the correct home is the harness instruction file, and
  the operator authorized two rules there
  (`~/.config/opencode/instructions/deepseek-tuning.md`, items 6–7):
  `workdir`-over-`cd` chaining, and dedicated tools over shell utilities.
  Source findings: `plans/2026-10-03-convert-build-hardening.md` §Harness.
  Evidence: `npm run check-registers:strict` PASS.

- **Push-pipeline performance audit (resolved 2026-10-03):** audited
  `scripts/push-pipeline.sh` and `.githooks/pre-push` and remediated the
  duplication/overhead findings. (F1, predicate `push-pipeline.sh:473` origin
  push + `:486` mirror push, `pre-push:106` unconditional strict gate) the
  implementation-coverage strict gate re-ran on every `git push`; it now runs
  once at step 4d (`push-pipeline.sh:337`) and `HOLONOVEL_PIPELINE_STRICT`
  (`:342`) suppresses the hook repeat, with main and the tag pushed as one ref
  list per remote. (F2, predicate the direct `npx tsx` spawns) direct tool calls
  use `node --import tsx` via the `TSX` array. (F4, predicate `pre-push:59`) the
  root spec hash is reused rather than recomputed. (F5, predicate
  `push-pipeline.sh:507`) the REQ-428 registry poll runs in the background from
  step 7d and is collected at 9c. (F6, predicate `push-pipeline.sh:267`) one
  stderr file is reused for delta classification instead of a per-server
  `mktemp`. Dispositions: F3 (step-5b re-check) is already `Closed-P3`
  (2026-09-27 entry below) — not reopened; F7 (`git ls-remote` tag guard)
  retained as a correctness guard; F2's sequential `npm run check` chain
  deferred (a gate-behavior change, out of scope). Evidence: `check:fast` PASS,
  `check-registers:strict` PASS, `push-pipeline.sh --dry-run` exit 0.

- **Convert/Build hardening from a two-book PDF integration (resolved
  2026-10-03, `ad08fa2`):** hardened the Convert/Build workflows from a two-book
  (389-page, two-column PDF) integration and the session audit. Resolved Convert
  findings CV-1…CV-10 (Appendix G.1/G.2/G.3/G.6),
  Build findings BD-1…BD-8 (REQ-395a supplement overlay, REQ-421 build recipe,
  new REQ-557 + T650, REQ-430, Appendix M), and reliability findings HR-1…HR-4
  (REQ-011c no-inference abstention, §6.3 deterministic-first extraction,
  REQ-299 deterministic-checks-first, REQ-061 `[NOT_FOUND]` abstention).
  Evidence: `check:fast` PASS, `build-order` complete, commit `ad08fa2`.

- **Appendix M read-only description rule (added 2026-10-03):** Appendix M's REQ
  authoring checklist gained the read-only description phrasing rule — a read-only
  tool's description names no mutating operation, forbidding the verbs create,
  update, remove, delete, destroy, install, apply, persist, and write — which the
  REQ-552 `MUTATION_VERBS` hard gate enforces. The rule was committed in the same
  diff as a `scripts/validate.ts` intended-gap whitelist update (REQ-557, a §5.18
  build-tooling contract), so `check-guarded-rule-change` flags the combined change;
  this entry records the rule per the acknowledgment convention. Evidence:
  `check:fast` PASS, `build-order` complete. Resolves the ThunderCats integration
  finding BD-3 (legacy read-only descriptions tripping the mutation-verb detector).

- **Script audit, consolidation, and standards hardening (resolved
  2026-10-02):** audited all 80 scripts across both trees by running the spec
  gates, the full server suite, the Holosuite deterministic tiers and mutation
  audit, and every standalone script. Consolidation: `readResource`/`readRes`
  across six harnesses unified on `holonovel/scripts/lib/jsonrpc.ts`;
  `contentHash`/`packageContentHash` across five harnesses unified on
  `sha256Canonical` in `scripts/lib/hash.ts`; `compare-spec-code.ts` memoized
  its repeated `readSpec`/`walkTsFiles` calls
  (`scripts/compare-spec-code.ts:66,140,265,375`), and `validate.ts` hoists its
  walked file lists. Parser consolidation: `extractReqHeaders`/
  `extractReqEntries` added to `scripts/lib/parse-spec.ts`; `fmea.ts`'s
  `REQ-\d{3}[a-z]?` header regex undercounted suffix REQs (1098/1187) and now
  uses the shared parser (1187/1187); `validate.ts` `checkReqBlocks`/
  `checkSpecViolations`/`checkCrossRefs`/§5-map scans use the shared parser.
  Standards: `check-script-discipline.ts` now covers `.mjs` and its detectors
  moved to `scripts/lib/script-discipline.ts`; `check-script-quality.ts` C2/C3/C4
  promoted from report-only to hard gates (detectors in
  `scripts/lib/script-quality.ts`), C4 narrowed to REQ-header-shape regexes (the
  prior `REQ-`+`\d` predicate flagged 20 citation/table scans), and the one
  intentional divergence (`doAction`) baselined. New regression self-test
  `scripts/test-script-tooling.ts` (21/21) wired into `check` and `check:fast`.
  Evidence: `check:fast` PASS, `check` PASS, `test:all` 41/41,
  `test-script-tooling` 21/21, `typecheck` clean. The former manual
  fingerprint-inspection CLI was removed on 2026-10-21 (see the Resolved
  entry below). Not script defects: `check-registry-publish` exits 1 because the
  published registry lags the repo version; `spec-update-record --check` exits 1
  on the pending unpublished delta (publication gate).

- **Holosuite II — adversarial + differential tiers and PB follow-on port
  (resolved 2026-10-02):** T3 adversarial
  (`holonovel/scripts/lib/holosuite-adversarial.ts`) and T4 differential
  (`holonovel/scripts/lib/holosuite-differential.ts`) shipped wired into CI and
  pre-push. The seven Pattern Buffer follow-ons (S15, S21, S23, S24, S25, S27,
  S33) were ported into `holonovel/scripts/run_ruleset_pattern_buffer.ts` as
  executable sub-workflows (S27/S33 prerequisite-gated on active synthesis);
  S10/S11 remain spec-defined stubs merged into S4/S20. Harness: 27 passed, 0
  failed, 8 skipped, 2 stubbed. Covers REQ-001, REQ-002, REQ-032, REQ-041,
  REQ-050, REQ-450.

- **Holosuite III — Understudies + method audit (resolved 2026-10-02):** §8 now
  defines the nine analytic lenses and the mutation-audit catch rate
  (`spec/05-verification.md`). The stochastic playtest harness emits the shared
  `EvalEvent`/manifest schema and nine-lens report sections
  (`holonovel/scripts/playtest.ts`, `holonovel/scripts/lib/playtest-lib.ts`);
  the mutation audit runs report-only
  (`holonovel/scripts/lib/holosuite-mutation.ts`, `test:holosuite-mutation`,
  catch rate 13/13 = 1.0); Holosuite events carry REQ identifiers and the
  runner emits a per-REQ coverage aggregate. Covers REQ-050, REQ-141m.

- **Embedded-spec hash and build-fingerprint conformance (resolved
  2026-09-30):** `spec_health.spec_hash` reported `"unknown"` and
  `spec://build` served "Specification not embedded in this build" because both
  read `holonovel.md` beside `src/` rather than the server root
  (`holonovel/src/index.ts:68`, `holonovel/src/index.ts:8168`). Corrected, and
  the runtime build-fingerprint contract (REQ-065a/b, REQ-187a/b) is now
  implemented: the fingerprint persists to
  `.holonovel-state/build-fingerprint.json`, reloads at startup, emits
  `[spec-version-drift]`/`[spec-drift]`/`[ruleset-drift]`/`[holonovel-drift]`,
  and surfaces `spec_hash_current` (`holonovel/src/core/state.ts`
  `loadBuildFingerprint`). `host_tool_quality` now covers host tools only, not
  generated ruleset tools (`holonovel/src/index.ts:654`). Evidence:
  `test:persistence` 30/30 (T224, T226), `test:backfill` 75/75, `check:fast`
  PASS.

- **Fixture notation and Player-parser divergence (resolved 2026-09-29):** the
  Appendix W.3 golden transcript's Player `command` calls were read as a
  divergence from `run_command` gating. Resolved on two grounds. (1) The parser
  gate is ruleset-aware (`holonovel/src/index.ts:2566-2569`, REQ-309/REQ-309e):
  a ruleset-free Novel — which the Appendix W fixture is — keeps the parser as
  the Player surface, so the transcript's Player commands are conformant. (2)
  The spec's golden transcripts and test catalog use abbreviated tool tokens as
  notation, not registered names; §4 now defines this ("Fixture notation"):
  `command("X")` denotes `run_command (action: execute, "X")`. The briefing text
  that had named the non-existent `command` tool was corrected separately (the
  2026-09-29 CHANGELOG, `holonovel/src/index.ts`). The original entry rested on a
  pre-discovery, ruleset-agnostic reading of the gate.

- **Glama image Node 24 + published `engines` floor (REQ-428)** (resolved
  2026-09-28): the operator bumped Glama's admin build-spec image to Node 24, so
  `holonovel/package.json` now carries `engines.node: ">=24"` (lockfile root
  entry refreshed) without surfacing `EBADENGINE` on Glama's `npm ci`. Evidence:
  isolated `npm ci` under Node 24 → exit 0 (100 packages); ROADMAP entry removed.

- **Spec-delta missed REQ-body changes (resolved 2026-09-28):**
  `scripts/spec-delta.ts`'s private `extractReqBodies` used `[^*]+?`, which
  stopped at the `*Acceptance criterion:*` emphasis, so 610 of 1182 REQ IDs were
  never captured and a REQ-body edit classified `patch`. Replaced it with the
  shared boundary parser (`scripts/lib/parse-spec.ts`, `changedReqBodies`),
  which covers 1182/1182 headers; added a fixture test asserting an
  acceptance-criterion body edit is detected and the diff is symmetric. The
  citation is REQ-419 (the scheduled entry and ROADMAP mislabeled it REQ-417).
  Evidence: `test-spec-tooling` 9/9 PASS; `spec-delta --base origin/main` →
  NONE/in-sync.

- **Harness-suite runtime (`test:all` ≈244 s) (resolved 2026-09-28):**
  `holonovel/scripts/test-update-workflow.ts` read and save/restored the live
  `.holonovel-state/pipeline-fingerprints.json`, ruling out parallel execution.
  `scripts/update-server.ts` now honors `HOLONOVEL_STATE_DIR`; the harness points
  it at a temp dir and drops the save/restore. New
  `holonovel/scripts/run-test-suite.ts` runs the 36 commands at bounded
  concurrency (default `min(4, CPUs)`); `test:all` is rewired to it. Evidence:
  36/36 PASS, 70.6 s wall clock (was ≈244 s); live baseline hash byte-identical;
  scratch failure-path run exits 1.

- **Publish workflow npm-exposure timeout (resolved 2026-09-28):** the
  `Wait for the version to appear on npm` step (`publish.yml`, `exit 1` after
  12 × 15 s) failed run `36440069199` even though `npm publish` succeeded
  (`+ holonovel@2026.9.28`, `14:59:08Z`); npm exposed the version at
  `15:05:19Z` (≈6 min), past the 180 s window, so the registry publish was
  skipped. Fixed by widening the wait to 10 min, making a timeout a
  `::warning::` + exit 0 gated by an `npm_ready` output, and tolerating npm's
  duplicate-version error as already-published success. Evidence: the version
  is present on npm (`registry.npmjs.org/holonovel`, `dist-tags.latest` =
  `2026.9.28`); `check-registers:strict` and `check:fast` PASS.

- **Publish Server scheduled-run false failure (resolved 2026-09-28):** the
  `Determine publish state` step read MCP Registry presence through the
  eventually-consistent `?search=` listing endpoint (`publish.yml:45`) and
  treated every value but `"true"` — including `"unknown"` from a failed
  fetch — as "needs publishing" (`publish.yml:56-57`), so it republished the
  already-registered `2026.9.27`; `mcp-publisher` rejected the duplicate and
  GitHub run `36433656516` step 11 exited 1. The workflow's copy of the
  presence logic had diverged from `scripts/check-registry-publish.ts`, which
  `e5b03c0` had already moved to the deterministic `/versions` endpoint. Fixed
  by delegating presence to that script (single source of truth), treating an
  unreachable registry as skip-with-warning, tolerating a duplicate-version
  rejection as success, and adding a registry read-back verdict step.
  Regression guard `scripts/check-workflows.ts` rejects the `?search=`
  endpoint, missing delegation, Node-runtime actions below `@v5`, and
  `node-version` below 24. Evidence: guard dry-run 7 violations on the pre-fix
  tree / 0 after; `npm run check:fast` PASS; `npm run typecheck` clean.

- **Push-pipeline delta-classification regression + fail-open server list**
  (resolved 2026-09-27): (1) `classify_delta()` in `scripts/push-pipeline.sh`
  captured `spec-delta` with `2>&1`, merging its stderr summary (`\nSpec delta:
  …`, `scripts/spec-delta.ts`) into the JSON on stdout; strict `JSON.parse` then
  rejected the trailing text and the run aborted at step 3 — the same
  code-identical defect blocked every push in `.githooks/pre-push`. Both now
  read stdout only and parse the first balanced JSON object. (2)
  `read -r -a SERVERS` yielded an empty array with exit 0 when `node` or
  `scripts/lib/servers.json` failed, silently skipping the REQ-394 gate, the
  hash sync, and REQ-418 verification; replaced with `mapfile` plus a non-empty
  guard that aborts. Also: deploy `npm ci`/`build` is scoped to lockfile/source
  changes, a failed deploy step emits a server-naming REQ-418 notice, the
  harness suite is gated on delta class (§6.7 Patch/Editorial = G0 only,
  `--full-tests` to force), and `HOLONOVEL_PIPELINE=1` stops the hooks re-running
  gates build-order already ran. Evidence: extracted `classify_delta` returns
  `minor`; missing `servers.json` → exit 1; `npm run check:fast` → PASS.

- **Spec↔code conformance assessment 2026-09-27 (F1–F5)** (resolved
  2026-09-27): (F1) `manage_codex (action: import)` implemented per REQ-321d —
  per-kind materialization, batch atomicity (REQ-321c/REQ-321m3), badge scoping
  (REQ-321k), and the `id` alias. Predicate: the import branch in
  `holonovel/src/index.ts` handled only `voice_profile`/`adventure`. Restored
  Appendix F T382/T383/T384 plus T366. (F2) the `manage_session (action:
  compress)` overload was split — the irreversible compactor moved to a distinct
  `compact` action (REQ-239a), resolving the REQ-086a/REQ-239a conflict;
  `action-conflicts` now carries no `known-conflict` entry and fails when one is
  absent from ROADMAP.md. (F3) added the `compare-spec-code --dedicated` report
  (bucket-C REQs with no dedicated exercised test). Dry-run measured **131
  flagged / 0 confirmed defects** on the current corpus — a false-positive rate
  above the gate budget, so it is report-only (surfaced in push-pipeline step
  4b). (F4) `checkTestNameInflation` errors under `--impl-audit=strict`. (F5)
   `spec-delta --base <ref>` added; push-pipeline now fetches origin before the
   delta classification (step 2b) and passes `--base origin/main`. Spec
   conventions changed in the same increment: the Appendix M action-contract
   uniqueness precedent was rewritten for the compress/compact split, and the
   Appendix M assertion-relevance rule gained the false-C methodology note that
   the report-only detector complements.


- **Spec-review 2026-09-27 remediation (SR-1…SR-8, SR-10)** (resolved
  2026-09-27): full-document spec review findings dispositioned in one
  increment. SR-1 (method in REQ bodies) and SR-2 (worked examples): relocated
  to §6.3/§6.4.1/§6.5/§7.1/§7.7 and Appendix O.11 per Appendix M. SR-3
  (thresholds/defaults): REQs now reference §6.5/Appendix O. SR-4 (oracle tool
  binding): discovery confirmed the `manage_scene (action: oracle)` placement is
  deliberate; documented in §5.22 and Appendix S. SR-5 (reading-guide drift) and
  SR-10 (AGENTS map): §2, Quick Reference, and AGENTS.md updated. SR-6
  (`_Check:` scope): Appendix M restated at REQ-family scope. SR-7
  (property-group count): already guarded by `checkPropertyGroupCount`. SR-8
  (Appendix T enumeration): §5.19 named as canonical. Prevention: REQ-family
  `_Check:` coverage gate plus report-only REQ-body content scans in
  `scripts/lib/req-checks.ts`.

- **Codex `capture` action-contract conflict (REQ-321f vs REQ-347a)** (resolved
  2026-09-26): REQ-321f's `capture, kind, source_id` binding is narrowed to the
  provenance contract; per-kind capture is owned by REQ-321g (adventure) and
  REQ-347a (voice profile). General capture is scheduled on ROADMAP.md as a
  feature request, so `scripts/action-conflicts.ts` no longer reports two
  contracts for the `capture` action.

- **Conformance-gap remediation + prevention program** (2026-09-26, commit
  `65146ab` + follow-on): resolved the config-drift class and the false-C
  evidence class found by the spec↔code audit (REQ-129, REQ-097, REQ-239,
  REQ-241, REQ-096, REQ-092, REQ-084, REQ-030/REQ-055a, REQ-063b, REQ-405,
  REQ-246a, REQ-077). Prevention wired: config-surface parity gate (B1),
  false-C + Appendix F assertion ratchet with baseline (B2/B4), direct-test
  requirement for new bucket-C REQs (B3), and the conformance dossier in
  `check:fast`/pre-push (B5). The "Pre-existing config drift outside the
  unpushed range" and "SC-7 comment-only source citations" Closed-P3 entries
  below are superseded: both classes are now mechanically caught.
- **§7.6 config-default alignment, commits since `origin/main`** (2026-09-25):
  audited the 15 configs added and 4 re-annotated by the 27 unpushed commits
  against the solo-play north star and their REQ/coupling/classification
  surfaces. Resolved: (F1) `TTRPG_BELIEF_RECONCILIATION` was a phantom — REQ-465
  and REQ-468 now carry the disablement contract and `recomputeBeliefs` honors it
  (T629); (F2) `TTRPG_IDENTITY_MAX_CANDIDATES` was a phantom — new REQ-547 bounds
  the candidate set with oldest-first eviction (T630); (F3) REQ-473/REQ-479 now
  admit the configured non-developmental authored-card acceptance that
  `TTRPG_IDENTITY_AUTO_ACCEPT_AUTHORED=true` implements (T631); (F5) §7.6 defines
  `0` as eviction-disabled. (F4) causal validation stays default-on — aligned with
  "the rules govern every outcome"; (F6) the `Required` column is uniformly `No`,
  already zero-config-aligned. F7 below is Closed-P3.

- **Feature-parity residual remediation** (2026-09-25): (1) N1 — the behavioral-
  config contract was reconciled: Standing Rule 11 now distinguishes
  natural-language-tunable (`Behavioral`, Session-source coupling row) from
  mechanically-coupled (`Behavioral (mechanical)`) dimensions; §7.6 re-annotated
  ten non-Session configs; REQ-388b/c redefined against §7.6; the validator now
  rejects a plain `Behavioral` annotation whose cited P-rule is not Session-
  sourced. (2) R2 — `holodeck_config` is implemented in `buildSpecHealth`, with a
  real T450 in `test-tool-definitions.ts`; REQ-388 moved E→C. (3) N2 — Knowledge
  Corpus is bounded (REQ-546/T628; `TTRPG_CORPUS_MAX_DOCUMENTS` /
  `TTRPG_CORPUS_MAX_ACQUISITIONS`). (4) R3 — the REQ-372d waiver rationale was
  corrected to a build-scope basis (the MCP SDK supports runtime registration).
  (5) R1/REQ-137b — badge-filtered `tools/list` is implemented by wrapping the
  SDK ListTools handler; T151 extended to assert the filtered lists. (6) N3/R4
  minor fixes. Register buckets A0/B0/C387/E112.

- **Spec↔code conformance comparison SC-1…SC-6, SC-8** (2026-09-25): full
  498-REQ comparison (`spec/audit/spec-code-comparison-2026-09-25.md`,
  `scripts/compare-spec-code.ts`) found five false bucket-C REQs caused by
  bundled harness test names, and one config-name drift. Fixed in-session:
  added T116/T148/T149/T380 tests, whitelisted REQ-124 as a ruleset-dependent
  intended gap, added `checkTestNameInflation`, corrected two mislabeled test
  names, and made the briefing budget honor `TTRPG_MAX_BRIEFING_TOKENS`.
  SC-7 (comment-only citations) is `Closed-P3` below. `--impl-audit=strict`
  passes at A0/B0/C385/E113, 0 errors.
- **REQ-372/373 — supplementary ruleset import & dynamic tool registration**
  (2026-09-25): SHIPPED/closed. N1 shipped 2026-09-24 under the REQ-372d
  dynamic-registration waiver; Pattern Buffer S30/S31 now execute, and REQ-373
  is recorded as a waived intended gap in `holonovel/DECISIONS.md`. Reconciled
  with `ROADMAP.md` §"Supplementary ruleset import (REQ-372/373) — SHIPPED".
- **Residual remediation SC-6/SC-9** (2026-09-25, session 2): the
  `compare-spec-code.ts --bundles` report isolated the 6 falsely-C
  bundle-dependent REQs (123, 160, 175, 380, 389, 390). Added
  T195/T214/T441/T452/T453/T454/T455 tests, reclassified REQ-123 as a
  ruleset-dependent intended gap, and fixed SC-9 — a corrupt-hash package
  crashed the host at startup (`toolSchemas` hydrated during tool registration)
  and at health/list hydration, violating REQ-389b and defeating REQ-390 lazy
  hydration. `toolSchemas` now reads `tools.json` without hydrating,
  `validateDeclaredToolSchemas` preserves REQ-430, and startup/health/list guard
  per-package hydration. Register now A0/B0/C384/E114, 0 errors; `test:all`
  0 failures.
- **§5 subsection consolidation review** (full-document spec-review SR-9,
  2026-09-10): Appendix M's "§5 subsection exceeding 40 REQs SHALL trigger a
  maintainer review for consolidation" exercised across the nine sections over
  the threshold — §5.6 (260), §5.8 (127), §5.3 (84), §5.12 (82), §5.9 (76),
  §5.10 (74), §5.5 (58), §5.1 (51), §5.7 (49). Disposition: `Deferred-by-user`
  — each section's density is justified by its domain complexity; no immediate
  consolidation. §5.6 is a candidate for a future dedicated consolidation
  increment.
- **§7.6 behavioral-annotation drift** (baseline spec-review, 2026-09-09):
  normalized the config-table annotation to one canonical form — `TTRPG_AUTONOMY`
  dropped its `§7.7.1a` prefix and `TTRPG_SYNTHESIS_AUTO_TRIGGER` gained its
  `couples per P47` annotation (backed by a literal variable name in the §7.7.1a
  "Narrative Directive → Synthesis" row). `checkConfigCouplingAnnotations` now
  rejects a bare `Behavioral` row or the non-canonical prefixed form instead of
  silently skipping them. SR-1, SR-2, SR-3 closed.
- **Builder-side evidence follow-through** (AAR 2026-09-06): shipped 2026-09-06
  as three bounded increments — a conversion evidence harness + §5.2 coverage
  map (REQ-452/453, `check-conversion-evidence.ts`, T542/T543), a §6.7
  update-workflow harness (REQ-098/T84b, `test-update-workflow.ts`), and
  register alignment for the Holodeck/Wisdom/entry-point REQs (the §5.12
  disposition range-keyed bug corrected to section membership, so REQ-354 no
  longer misreports `implemented`). ROADMAP.md entry removed; see CHANGELOG.
- **SR-1 — machine-warning backlog** (full-document spec-review, 2026-09-06):
  zero-findings editorial campaign complete. All 15 increments plus the
  structural passes shipped as Editorial commits 2026-09-06 (`662efa1` →
  `584310c`); machine-flagged warnings 1,219 → 6, and all 6 residual are
  documented DP-3 non-actionable (DECISIONS.md structural-reconciliation
  disposition). No open items remain.
- **Backlog-clearance program waves 1–11** (2026-08-24 kickoff): complete.
  `req-coverage.md` now registers zero A and zero B REQs (A 0 / B 0 / C 302 /
  E 110); the wave-named REQs (REQ-408, REQ-193, REQ-380/389/390) are bucket C
  with exercised tests; the terminal step `--impl-audit=strict` is wired into
  `.githooks/pre-push`. Program closed; no ROADMAP.md entry remains.
- **SR-1 — §5 index table drift** (integration review, 2026-09-04): §5 section
  map rebuilt from actual REQ→section membership (98 missing REQs across
  §5.1–5.9 plus rows 5.21–5.23), and `validate.ts` now enforces completeness
  (`checkSectionIndexCompleteness`).
- **SR-2 — coupling row unresolvable token** (integration review): "NPC Mind"
  and the two `command (action: …)` tokens registered as aliases;
  `validate.ts` promotes unresolvable property tokens from warning to error.
- **SR-3 — TTRPG_NPC_MIND coupling mislabel + missing Session-source path**:
  P45 now names the NPC-mind keyword ("NPCs think for themselves"), a
  "Narrative Directive → NPC Mind" coupling row was added, and
  `checkConfigCouplingAnnotations` verifies behavioral-config annotations.
- **SR-4 — base capabilities outside the Holodeck model**: §7.7.0 now
  declares host base-capability state a self-contained non-coupling surface
  (escape hatch: future cross-property base capabilities register per REQ-370).
  Option A (declare non-coupling) chosen over wiring in property groups.
- **SR-5 — build-phase-map subsection count**: corrected 20 → 23.
- **SR-6 — holonovel/AGENTS.md tool-surface drift**: rewritten for the
  28-tool surface; T511 harness asserts the count.
- **F1 — term-fixing grammar in §5.2** (prior AAR): fixed.
- **F2/F3 — REQ-096/090/091 erroneous-citation and registration drift**:
  fixed.
- **F4 — proofreading-blocked REQs**: partial (remaining items shipped as
  implementation landed).
- **G2 — gather-tool tightening**: fixed.
- **Lockfile drift on deploy** (REQ-418 recurrence): `push-pipeline.sh` deploy
  now uses `npm ci` + lockfile-revert guard.
- **REQ-192 → S22 mapping** (methodology finding a): §6.6 row added in-session;
  the register correctly surfaced the gap. No further audit needed; the
  suggested S-ID cross-check validator is recorded below as `Closed-P3`.
- **remove_room / remove_thing redo-stack wipe** (methodology finding b): the
  snapshot-before-NOT_FOUND bug was fixed and regression-tested. The suggested
  validator guard is recorded below as `Closed-P3`.
- **§5.4 / §5.9 / §5.12 / §5.19 completion waves**: shipped 2026-08-24.
- **Deploy pull blocked by stale uncommitted tree edit** (P2, 2026-08-30):
  `push-pipeline.sh` step 9 now discards working-tree drift before
  `git pull --ff-only`, matching the AGENTS.md Two-Repo Workflow contract;
  verified REQ-418 deploy verification passes end-to-end.
- **2026-09-08 full-document evaluation follow-through** (top-3 recommendations
  + residual findings): (1) Standing Rule 11 scoped to the REQ-388b behavioral
  classes with build-time/presentation exemptions; the six remaining uncoupled
  behavioral configs wired with §7.7.1a coupling rows under new pattern rules
  P55–P59; TTRPG_WORLD_PROMINENCE and TTRPG_NOVEL_PREVIEW_CHARS reclassified
  non-behavioral in §7.6. (2) REQ-067 removed from the intended-gap whitelist,
  source-cited, and exercised by a new `test-help.ts` harness (T62/T118) — the
  help-tool category-override rendering gap was fixed in the same pass;
  REQ-454/T544 added so a server-cited REQ can never be silently whitelisted.
  (3) REQ-374a editorial de-duplication (12-name archetype enumeration →
  §7.7.0 reference) cleared the two residual proofreading warnings.
- **F6 — world-model "Known limitations" staleness** (2026-09-08 evaluation):
  the three Aug-2026 limitations recorded in holonovel/DECISIONS.md were
  verified RESOLVED — multi-direction door form parsed (`model.ts`
  convert_source), `create_thing` carries `location_type`
  (room/container/supporter), and parser `take` scans supporter/container
  things. Historical DECISIONS.md entries left as immutable build records; no
  open action.
- **World in Motion gating tension (T358 vs T389)** (2026-09-26): RESOLVED by
  spec decision — the two-gate model is canonical. `TTRPG_WORLD_REACTIVITY`
  (default active) gates the World in Motion section and its non-NPC entries;
  NPC goal-pursuit suggestions (REQ-339) additionally require
  `TTRPG_NPC_AUTONOMY=on` (default off). REQ-233a2 states the two gates,
  REQ-233a3's acceptance criterion sets both variables for the goal-pursuit
  assertion and adds the `NPC_AUTONOMY=off` negative case, and T358 was
  amended to match. No code change — `holonovel/src/index.ts:8969` gates the
  section on `worldReactivityOn()` and `:8970` seeds goal pursuit under
  `npcAutonomyOn()`. Surfaced by the B1 config-surface parity gate.
- **build-review skill §7 edit** (prior AAR Item 6): RESOLVED — §7 "Spec hash
  drift" gains a dated-narrative-entry check (confirm the human-readable
  `### Holonovel Spec Update — <date>` entry exists after assembly, not only
  the synced hash line). build-review `metadata.version` 2.3 → 2.4. External
  file, not in this repo. The same pass added a heuristic-check
  false-positive-budget item to plan-review §2 (version 2.3 → 2.4).
- **General codex capture (Scheduled feature request)** (resolved 2026-09-26):
  REQ-321n now specifies `manage_codex (action: capture, kind, source_id,
  update_source?)`; the tool dispatches capture by kind, REQ-321f points at the
  new contract, and the ROADMAP entry is removed. New evidence T397b/T397c/T402c.
- **§6.7 update self-invocation** (resolved 2026-09-26): `scripts/update-server.ts`
  executes the printed update command when `HOLONOVEL_INVOKE_UPDATE=1` (default
  off, never under `--check`); `push-pipeline.sh --auto-update` sets it.
  Exercised by T84c/T84d. ROADMAP entry removed.
- **Action-contract conflict error gate** (resolved 2026-09-26):
  `scripts/action-conflicts.ts --check` fails on any candidate group not in
  `spec/audit/action-conflicts-baseline.json`; report-only stays in `check:fast`
  and `--check` is wired into `check`. The five known groups are dispositioned;
  the one genuine overload (REQ-086a vs REQ-239a) is Scheduled-roadmap.
  ROADMAP entry removed.

## Resolved (2026-09-29 playtest fixes)

Findings from the 2026-09-29 persona/GM playtest matrix
(`plans/2026-09-29-playtest-matrix/`) that the fix increment
(`plans/2026-09-29-playtest-fixes/`) addressed. 38 sessions, all
completion-oracle green; these were the mission-level defects they surfaced.
Fix evidence: regression tests G1/G3/G4/G5 in
`holonovel/scripts/test-output-contracts.ts`; full suite 37/37;
`check:fast` PASS.

- **Ruleset lookup source anchors dropped (P0, 2026-09-29):** `sourceAnchor()`
  returns null and is spread after the entry, clobbering the model's own
  anchor; the index id/key join also misses hyphenated ids (e.g. `stat-checks`
  vs `stat_check`) — `holonovel/src/index.ts:822-823,1180-1185`. Reproduction:
  every matrix batch, e.g. `pt-fair-power-gamer` (6/8 lookups null),
  `pt-adversarial-rules-lawyer`.
- **`mothership_core_mechanic` returns its own description, not the mechanic
  text (P0, 2026-09-29):** the `info`-kind handler returns
  `schema.description` — `holonovel/src/index.ts:886`. Reproduction:
  `pt-fair-power-gamer` T58.
- **Frozen per-turn dice RNG (P0, 2026-09-29):** `1d100` returned 24 in every
  fresh process because the per-turn reboot re-seeds from the default and the
  harness does not propagate a seed — `holonovel/src/core/rng.ts:38-39` +
  `holonovel/scripts/playtest.ts:131-139`. Reproduction:
  `pt-fair-power-gamer` (10/10), `pt-adversarial-new-player`.
- **Cross-ruleset condition vocabulary (F8, P0, 2026-09-29):** a Mothership
  Novel validates conditions against the D&D 2024 `BASE_CONDITIONS` list;
  `Panicked`/`Stressed` were rejected — `holonovel/src/index.ts:4107`.
  Reproduction: `pt-lorekeeper-new-player` T32, `pt-adversarial-rules-lawyer`.
- **Cross-room `open`/`unlock` false `[OK]` (P0, 2026-09-29):** the parser
  resolves things globally while the writer is room-scoped, so an action on a
  remote object reports success with no persisted change —
  `holonovel/src/world/parser.ts:421,471` vs `holonovel/src/index.ts:2693`.
  Reproduction: `pt-adversarial-curious`, `pt-benevolent-new-player`.
- **Party-scope completion certified by the active PC alone (P1, 2026-09-29):**
  only the active entity moves and the oracle checks only that entity, and the
  escape room equals the spawn room — `holonovel/src/index.ts:2652`,
  `holonovel/scripts/playtest.ts:380-385`. Reproduction: all six batches.
- **Parser key/article matching and `suggest` unlock verb (P2, 2026-09-29):**
  a leading article defeats name resolution and `unlock X with keycard` claims
  the carried key is absent — `holonovel/src/world/model.ts:120-121`,
  `holonovel/src/world/parser.ts:478`; `suggest` emits `open` but not
  `unlock … with …` — `holonovel/src/index.ts:2510`. Reproduction:
  `pt-fair-new-player` T53, `pt-fair-completionist` T49.
- **Observability and coupling fixes (P2, 2026-09-29):** `discover` leaks zod
  internals (`holonovel/src/index.ts:1391`); story-journal beats record the
  wrong room (`holonovel/src/index.ts:3533,4806-4808`); invalid arguments
  return raw `-32602` with no envelope (`holonovel/src/index.ts:3803`); the
  harness appends without a per-run lock and drops the dice seed
  (`holonovel/scripts/playtest.ts:311`). Reproduction: `pt-fair-power-gamer`,
  `pt-narrative-curious`, `pt-benevolent-forgetful`.
- **`suggest` unlock verb and parser-move countdown ticks (2026-09-29):**
  confirmation re-runs showed the `suggest` intent still emitted only `open
  <door>` (`holonovel/src/index.ts` intent routing) and parser `go` did not tick
  `on_scene_transition` clocks (REQ-125/REQ-353). Fixed: `suggest` emits
  `unlock <door> with <key>`, and the move side-effect calls
  `advanceSceneTransitionCountdowns`. Evidence: tests G7/G8 in
  `holonovel/scripts/test-output-contracts.ts`; confirmation probes now pass.
- **Parser/writer take/drop agreement, arg-error envelope, story-list room
  (2026-09-29):** the re-run confirmation surfaced `take the pulse rifle` as a
  false-OK (the writer's `findMatchingThing` lacked article normalization and
  exact-first matching, so `vault door` matched `door`) and a `drop` that lost
  the item (held things carry no location). Fixed: `findMatchingThing`/
  `findThingByName` are exact-first and normalized; drop uses the all-things
  lookup; `manage_story (action: list)` surfaces `room`. Evidence: tests G10
  (plus G9) in `holonovel/scripts/test-output-contracts.ts`.

- **Tool argument-schema violations were misclassified by the harness (resolved
  2026-09-29):** the MCP SDK returns an invalid enum/type argument as a tool
  result with `isError: true` and an `MCP error -32602: Input validation error
  …` message (not a JSON-RPC error). Fixed on both sides: `classifyResult` in
  `holonovel/scripts/lib/playtest-lib.ts` (wired into `cmdTurn`, unit-tested),
  and a feature-guarded `createToolError` wrapper in `holonovel/src/index.ts`
  that emits an `[ERROR] [INVALID_INPUT]` envelope. Evidence: test G9.

## Resolved (2026-09-30 SWSE author-play)

Findings from the 2026-09-30 SWSE author-from-scratch play matrix
(`plans/2026-09-30-swse-author-playtest/`). 36 cells, all authoring-validity
pass and completion-oracle green. Fix evidence: regression tests in
`holonovel/scripts/test-persistence.ts` and
`holonovel/scripts/test-playtest.ts`; server suite 37/37; `check:fast` PASS.

- **Entity-id collision across restarts (P0, 2026-09-30):** `StateManager`
  kept a process-local `entityCounter` (`holonovel/src/core/state.ts:741`)
  that restarted at `character_01`, so a party created one-process-per-turn
  collapsed to a single PC. `createEntity` now allocates the next free id from
  the Novel's own entities (`holonovel/src/core/state.ts:2182`). Reproduction:
  four `manage_character (action: create)` turns previously all returned
  `character_01`.
- **`create_exit` crash on a missing direction (P0, 2026-09-30):**
  `manage_world (action: create_exit)` called `args.direction.toLowerCase()`
  though `direction` is optional, returning a raw TypeError
  (`holonovel/src/index.ts:3188`). It now returns `[ERROR] [INVALID_INPUT]`
  and accepts `room`/`from` and `to` aliases.
- **Playtest classifier counted `[FORBIDDEN]` as a defect (P3, 2026-09-30):**
  badge-gating refusals arrive with `isError: true`, so `classifyResult`
  (`holonovel/scripts/lib/playtest-lib.ts`) labelled them `[ERROR]` and the
  oracle failed on an expected refusal. It now classifies a refusal envelope
  in an `isError` result as a denial.
- **Scene-location set placed only the active PC (P1, 2026-09-30):**
  `manage_scene (action: set, location)` teleported only the active entity
  (`holonovel/src/index.ts:3684`) while parser `go` moved the whole present
  party (REQ-307/REQ-074). It now places the present party too; regression test
  in `holonovel/scripts/test-backfill.ts`.
- **Beat-enum finding rejected — the envelope already exists (2026-09-30):**
  the earlier "raw `-32602`" note was provisionally raised from a truncated
  message. The predicate confirms `manage_scene` with an invalid beat returns
  `[ERROR] [INVALID_INPUT]` enumerating the valid beats; the description now
  lists them as well. No envelope fix required.
- **Harness mission metric missed grounding searches (P3, 2026-09-30):**
  `missionTelemetry` (`holonovel/scripts/playtest.ts`) counted only `lookup_*`;
  it now counts `manage_ruleset (action: search)` toward the lookup/anchor
  metrics.
- **Synthesis health `stale_count` was hardcoded (P1, 2026-09-30):** REQ-160
  requires `spec_health.synthesis_health.stale_count`; `buildSpecHealth` pinned
  it to `0` and `StateManager.getWisdomHealth` (which computes it) was dead and
  crashed iterating the `briefing_order` object
  (`holonovel/src/core/state.ts:1745`). It is now wired, array-guarded, and
  stamps items lacking a timestamp from the manifest `collected_at`; list
  output carries a `stale` flag. T195 asserts it; the Appendix F baseline is
  re-pinned to 0.
- **Party-scoped completion oracle (P2, 2026-09-30):** the playtest oracle now
  requires every PC in the escape room (`party_in_escape`), gating `success`;
  the authoring protocol sets `manage_scene (action: presence)`. ROADMAP entry
  retired.
- **Player had no perception surface on ruleset-bound Novels (P2,
  2026-09-30):** an LLM-driven player agent calling `run_command (action:
  execute, "look")` was refused because the parser was wholly GM-gated. REQ-309h
  now permits the Player read-only perception commands (`look`, `examine`,
  `inventory`, `status`) while navigation and mutation stay GM-only
  (`holonovel/src/index.ts` `PLAYER_READONLY_VERBS`); test in
  `holonovel/scripts/test-competitive-gaps.ts`.
- **Character-creation package contract (P1, 2026-09-30):** REQ-399a now
  requires the character-creation model to declare every damage-tracking
  resource a ruleset defines (hit points, a damage threshold, a metacurrency).
- **SWSE sheets lacked HP/Damage Threshold/Force Points on a fresh install
  (P1, 2026-09-30):** the installed `swse` package declared only the three
  defenses, closed by a hand edit of `model.json`. The `character_creation`
  block is now an authored build source
  (`scripts/ruleset-builds/swse/character_creation.json`) applied during
  packaging by `scripts/ruleset-builds/swse/build-package.mjs`, which discards
  any baseline `character_creation` before overlaying it (REQ-399a). A rebuild
  from a pre-patch extraction emits `hit_points`, `damage_threshold`, and
  `force_points` (and populated class hit dice); the `swse` manifest advances
  `host_version` 2026.09.27 → 2026.09.30 with content unchanged. ROADMAP entry
  retired.
- **`TTRPG_NOVEL_RETENTION_DAYS` was dead code (P2, 2026-09-30):**
  `StateManager.cleanupExpiredTrash` (`holonovel/src/core/state.ts:1359`) was
  defined but never called, so the declared retention setting had no effect.
  It is now invoked during startup hydration; T122 asserts the purge.
- **Appendix F assertion-miss remediation (P3, 2026-09-30):**
  `checkAppendixFAssertions` (`scripts/validate.ts`) flagged exercised tests
  whose Appendix F row names a config var no harness references. The check now
  excludes build-time/informational/builder-side vars a server harness cannot
  set (`scripts/validate.ts` `nonHarnessAssertionVars`, sourced from §7.6 and
  `holonovel/DECISIONS.md`), and the eight genuinely runtime knobs gained
  env-set assertions: `TTRPG_CLIMAX_ACCELERATION` (T404),
  `TTRPG_MAX_ROSTER_ENTITIES` (T218), `TTRPG_WORLD_GEN_MAX_ROOMS` (T515),
  `TTRPG_NOVEL_RETENTION_DAYS` (T122), `TTRPG_AUDIT_RETENTION_SESSIONS` (T277),
  `TTRPG_AUTONOMY` (T485), `TTRPG_SYNTHESIS_AUTO_TRIGGER` (T323). Misses fell
  18 → 1; the recorded baseline was re-pinned to 1.

- **REQ-581 compatibility aliases (resolved 2026-10-21):** the five
  split-duplicate action sets and the four consolidation aliases
  (`resolve_fate`, `resolve_ironsworn`, `resolve_forged`, and
  `manage_ruleset (action: roll)`) are retired tombstones. Each hidden
  declaration returns `[NOT_FOUND]` naming its replacement; `tools/list` omits
  them; `spec_health.tool_surface` reports 45 retired declarations; T675 covers
  the tombstone refusal and T674 covers the compatibility mechanism. The
  canonical surface is unchanged at 36 tools / 214 actions. (REQ-581)
  The guarded-rule co-change is incidental: Appendix M's authoring rules were
  not edited. The shared appendices file also carries the T674/T675 catalogue
  correction, and `scripts/validate.ts` updated the `TTRPG_AUTONOMY` alias to
  the canonical `manage_staging (action: autonomy)` token.

- **`manage_session` rename (resolved 2026-10-29):** the play-facing tool is
  now `manage_context` (recap, verbosity, briefing_order, discover), so the
  lifecycle tools `open_session`/`close_session` no longer share a stem with a
  play-facing tool (REQ-024a, REQ-554). `manage_session` is a retired hidden
  whole-tool alias whose calls return `[NOT_FOUND]` naming
  `manage_context.<action>`; its maintenance action aliases still name
  `manage_diagnostics` (REQ-581). Canonical surface unchanged at 37 tools;
  compatibility declarations 50 → 54. T674/T675 cover the tombstone.

- **Deploy remote-identity guard (resolved 2026-10-31):** step 9 compared the
  deploy clone's origin against the publication remote as raw strings, so the
  scp (`git@host:path`) and URL (`ssh://git@host/path`) spellings of one
  repository were read as different remotes and a real deploy aborted after
  main, tag, mirror, and wiki had already been pushed. The comparison now runs
  through `scripts/lib/remote-url.ts` (`sameRemote`), which normalises scheme,
  user, default port, `.git` suffix, and trailing slash; an empty side still
  fails closed. (REQ-418; predicate `scripts/push-pipeline.sh:777`; exercised by
  `test:spec-tooling`)

- **Non-interactive confirmation refusal (resolved 2026-10-31):** the `--yes` /
  TTY check sat after step 5, so a non-interactive run without `--yes` paid for
  the full gate pass and the 54-command harness suite, rewrote
  `holonovel/DECISIONS.md`, then exited 1 with a dirty tree that blocked the
  retry. The refusal now runs before any file change
  (`scripts/push-pipeline.sh:159`); the prompt keeps its own check at `:548` as
  a safety net against step reordering.

- **Adventure-module `@npc`/`@lore` annotations materialize (resolved
  2026-11-07):** the loader reported those directives as guidance content and
  created neither the named Novel NPC nor the triggered lore entry, while
  Appendix K and T244 state both. `linkAnnotations`/`convertSource` now return
  deferred `AnnotationDirective`s, and `materializeAnnotations` writes the Novel
  NPC (location, room coupling, provenance) and lore entry (article-free key,
  trigger keyword, `world_target`) on the convert and adventure-load paths;
  duplicates and caps skip with a note. (REQ-079a, REQ-079d; predicate
  `holonovel/src/index.ts:materializeAnnotations`; exercised by
  `test:adventure` and `test:backfill` T244)

## Resolved — 2026-11-10 package build and update remediation

- **F-P6b-7 — no committed ruleset emitter; `build-ruleset` never emits
  (resolved 2026-11-10):** the covered non-commercial fixture ships a committed
  deterministic emitter (`scripts/ruleset-builds/fixture/build-package.mjs`),
  `build-ruleset` invokes the resolved emitter and propagates its exit code
  (`scripts/build-ruleset.ts:263`), and both it and `update` stage, gate, then
  swap (`scripts/lib/ruleset-registry.ts:173`); drift is gated by
  `scripts/check-fixture-emitter.ts`. Exercised by T656
  (`holonovel/scripts/test-ruleset-gates.ts:328`) and T689
  (`holonovel/scripts/test-update-workflow.ts`). REQ-395a, REQ-395c, REQ-563,
  REQ-564, REQ-650.
- **F-P6b-15 — supplement provenance and base-hash reporting absent
  (resolved 2026-11-10):** `build-ruleset` parses `slug+=path`, overlays merged
  parts through the emitter
  (`scripts/lib/ruleset-supplement.ts`), records `base_content_hash` and
  per-source hashes, and appends the state-dir provenance log; `update` and
  `update-rulesets` compare the recorded base hash against the current base
  emission (`scripts/lib/ruleset-registry.ts:139`). Exercised by T650
  (`holonovel/scripts/test-fingerprints.ts:298`). REQ-395a, REQ-421, REQ-557.

## Resolved — 2026-11-10 §5.18 deploy, state, and publication remediation

- **F-P6b-8 — no `[state-in-tree]` warning; scripts create in-tree state
  (resolved 2026-11-10):** `locateStateDir`
  (`holonovel/src/core/data-dir.ts:88-101`) reports the resolved source and the
  nearest git work-tree root, `spec_health.state_location`
  (`holonovel/src/index.ts:12537-12544`) carries the `[state-in-tree]` warning
  and the same line is written to stderr at startup (`:100-103`) without
  blocking. The four entry scripts resolve through it
  (`scripts/build-ruleset.ts:26`, `scripts/update-rulesets.ts:23`,
  `scripts/migrate-user-data.ts:24`, `scripts/update.ts:53`) and
  `scripts/lib/ruleset-build-kit.mjs:35` mirrors the precedence for a direct
  emitter run. Exercised by T466 in `test:data-dir` (in-tree warning, six-surface
  survival across `git clean -fdx` + `git reset --hard`, and the entry-point
  resolution). REQ-397.
- **F-P6b-13 — deploy clean and verification guards (resolved 2026-11-10):**
  the deploy step classifies each resolved state candidate as tracked,
  untracked, or ignored and refuses before any removal only when
  checkout/clean would touch it (`scripts/publish/steps.ts:594-619`; classifier
  `scripts/lib/publish-guards.ts`); the fast-forward failure names the server
  (`:622`); a stubbed verification returns `skip` and leaves `didDeploy` false
  (`:654-660`). Exercised by T465/T491 in `test:pipeline` (ignored state passes,
  untracked state is refused with the file intact, a divergent clone fails with
  the server named, and a stub run reports `deploy=false`). REQ-396, REQ-418.
- **F-P6b-14 — delta classification reads a working-tree hash (resolved
  2026-11-10):** the working-copy fallback is gone; the report carries
  `baseline_missing` and `stored_hash_source`
  (`scripts/spec-delta.ts:60-81,147-151`), classification stays `major` without
  a baseline, the CLI exits 1 outside `--report-only` (`:219-222`), and
  `classifyDelta` refuses on the field, not the exit code
  (`scripts/publish/steps.ts:116-122`). Exercised by T462 in
  `test:update-workflow` (no baseline fails closed despite a matching
  working-copy hash; a published baseline classifies normally). REQ-394.
- **F-P6b-19 — no container image and no manifest schema validation (resolved
  2026-11-10):** `holonovel/Dockerfile` builds the host and starts it
  (`ENTRYPOINT ["node","bin/holonovel.js"]`), gated by
  `check-container-image` and a CI `container` job; `holonovel/server.json` is
  validated against the vendored registry schema by
  `scripts/lib/server-manifest.ts:97` in `check-server-manifest`,
  `scripts/version-check.ts:112-126`, and the publish preflight
  (`scripts/publish/preflight.ts`). Exercised by T510 in
  `test:tool-definitions` (valid manifest, missing `name`, non-string
  `version`, out-of-enum transport, and the gate refusing a scratch manifest).
  REQ-428.

### 2026-11-10 §5.16–§5.17 capability citation gaps

- **F-P6b-27 — REQ-392's description-budget clause is now asserted (resolved
  2026-11-10):** T459 reads the budget recorded in DECISIONS.md through the
  shared parser (`holonovel/scripts/lib/tool-budget.ts`) and asserts every
  description in the live `scope=all` registry — host and installed-package
  tools — fits it (`holonovel/scripts/test-output-contracts.ts:1815-1821`); the
  same case asserts `tools_list_bytes` equals the served default listing before
  the `_meta.ruleset` annotation (`:1822-1836`). Exercised by T459 in
  `test:output-contracts`. REQ-392.
- **F-P6b-28 — REQ-391b's ruleset tool set has a surface (resolved
  2026-11-10):** `tools/list` accepts a `ruleset` slug filter, selecting that
  package's registered tools and refusing `scope`/`group` combinations and
  unknown slugs (`holonovel/src/index.ts:15405-15427`), with the filter bound
  into the pagination signature (`:15438`). Exercised by T457 in
  `test:selection` (filtered set, no infrastructure, no foreign package,
  unknown slug, conflicting filters, unchanged `rulesets_hydrated`, foreign
  cursor) at `holonovel/scripts/test-selection.ts:268-299`. REQ-391b.

### 2026-11-09 full-review sweep — chunk P3b-2 (§5.6 entities and NPCs)

F-P3B2-9 through F-P3B2-15 are `Resolved`. F-P3B2-9 through F-P3B2-14 closed
in the 2026-11-12 §5.6 personality, signal, and citation increment; F-P3B2-15
(REQ-124b's T131) closed in the 2026-11-13 NPC damage increment.

- **F-P3B2-9 — personality surfaces (Resolved).** `composePersonalityGroup`
  renders a `### Personality` group with voice examples before trait lines, an
  `[NPC]` marker, omitted unset fields, and the REQ-109 empty-state marker;
  `NovelEntity.personality.persona` joins the entity personality object; and
  `normalizeVoiceExamples` refuses a sixth example
  (`core/personality.ts:96-108`, `index.ts:16405-16440`). T140/T201 exercise
  the briefing and sheet ordering. REQ-077a/b/d/e/f, REQ-126a/b, REQ-166a/b/c.
- **F-P3B2-10 — NPC voice-directive scope and tagging (Resolved).** `NpcState`
  carries `scope` and `role`; the directive renders outside the GM-only branch,
  keeps the REQ-282a location gate, filters examples by active `scene_type`
  before slicing, and gates the Player badge on `scope: "shared"`
  (`index.ts:16412-16428`, `:7760-7776`). T332 exercises GM/Player scope, the
  location change, and tag filtering. REQ-282a/b/c.
- **F-P3B2-11 — personality resources (Resolved).** Both resources return
  `{entity_id|npc_id, name, …populated fields, voice_examples}` with synthesis
  source metadata and badge filtering (`index.ts:14252-14268`,
  `:14405-14422`). T58/T65/T167/T202 exercise the shape and the Player read.
  REQ-167a/b.
- **F-P3B2-12 — player signals (Resolved).** `PlayerSignalEntry` stores
  `{value, connection_counter, last_updated}`; empty values delete; the audit
  entry uses `manage_character (action: signal)` with the REQ-069c prefix; the
  briefing renders "set N connections ago" and "unknown"; `connection_counter`
  increments once per Novel per process (`core/state.ts:96-110`, `:2018-2024`,
  `index.ts:4912-4955`, `:16460-16480`). T142/T211 exercise the lifecycle and
  restart ages. REQ-069a/b/c, REQ-128a/b, REQ-173a/b.
- **F-P3B2-13 — boundary propagation (Resolved).** `appendBoundaryWarning` is
  called from `manage_scene (set|directive)`, `manage_npc (create|update)`, and
  `manage_lore (set|update)`; the operation succeeds and the warning names the
  boundary (`index.ts:2724-2740`). T314 exercises every entry point. REQ-255b.
- **F-P3B2-14 — citations and narrow assertions (Resolved).** T55, T56, T57,
  T58, T65, T112, T132, T140, T142, T723, T129, and T202 now title assertions
  in the harnesses that own the surface; T201 asserts briefing rendering; T216/
  T220 assert the `party://current` contract; the conflict-lifecycle title no
  longer carries the false T131 token (`test-backfill.ts:415`). REQ-074,
  REQ-075g, REQ-076, REQ-077, REQ-126b, REQ-128b, REQ-167b.

- **F-P3B2-15 — REQ-124 NPC damage resolution (resolved 2026-11-13):**
  `manage_combat (action: damage)` now targets an entity or NPC, reduces the
  ruleset-backed health stat with a transparent dice/flat total, applies the
  model's `incapacitation_condition` (or the base condition), and is audited,
  undoable, and checkpoint-restorable (`holonovel/src/index.ts`, `damage` case).
  T131 exercises the full path in `holonovel/scripts/test-backfill.ts`
  (HP, audit entry, undo, checkpoint restore, unknown target, input refusals,
  ruleset `downed` condition, ruleset-free fallback). REQ-124a, REQ-124b.

### 2026-11-09 full-review sweep — chunk P3b-1 (§5.6 core state and lifecycle)

F-P3B1-3, F-P3B1-4, F-P3B1-5, F-P3B1-6, F-P3B1-7, F-P3B1-8, and F-P3B1-9 are
`Resolved`.

- **F-P3B1-9 — Automated citations with no harness (resolved 2026-11-13):**
  the clock and combat-report citations are exercised by
  `holonovel/scripts/test-backfill.ts`; T25/T33 are re-pointed off REQ-043f
  because neither asserts the combat turn report (T25 is the ruleset-section
  deletion drill, T33 a Manual ruleset-combat check). T161 (REQ-043f) now
  asserts the weapon-damage mutation against a target's HP in the same harness,
  backed by `manage_combat (action: damage)`. REQ-043f.

## Resolved — 2026-11-14 trust-core audit durability and badge truth

- **F-P1-7 — dispatcher badge gate (resolved 2026-11-14):**
  `guardToolCall` now calls `badgeRefusalFor` before `surfaceGuard`
  (`index.ts:2021-2033`, `core/badge-gate.ts:117`), refusing a GM-only Player
  call and any non-state-reading Observer call, and recording the refusal as a
  boundary entry itself (REQ-133a). Handler-local guards remain the backstop.
  T349 asserts the Observer refusal plus its `[BOUNDARY_VIOLATION]` entry; the
  classifier unit test in `test-security.ts` asserts the rule. REQ-032a,
  REQ-032c, REQ-137b. Predicate: `index.ts:2021`.

- **F-P1-8 — Observer `tools/list` read-only subset (resolved 2026-11-14):**
  `toolsVisibleToBadge` (`index.ts:357-368`) routes the Observer branch through
  `toolObserverVisible`, which lists a tool only when it holds a permitted
  state-reading action (or, for an unregistered package tool, its annotation is
  read-only) plus `set_badge`. T151 asserts the subset and the registry
  agreement. REQ-032a, REQ-032c. Predicate: `index.ts:357`.

- **F-P1-9 — `prompts/list` and `resources/list` badge filtering (resolved
  2026-11-14):** the prompt wrapper (`index.ts:18045`) now filters the host and
  package lists through `promptAllowed(PROMPT_GATE, …)`, the new resource
  wrapper (`index.ts:18090`) filters GM-only entries for the Player through
  `resourceAllowed(RESOURCE_GATE, …)`, and `run_workflow` composes from
  badge-visible tools. T16/T104 assert the filtered lists and T349 the prompt
  parity. REQ-031a, REQ-032a, REQ-032c. Predicate: `index.ts:18045`.

- **F-P1-4 — audit at capacity aborts after the mutation is saved (resolved
  2026-11-14):** `guardToolCall` refuses an audit-appending call at capacity
  before the handler runs (`index.ts:2039`, `core/audit-gate.ts`), `state.audit`
  reserves the REQ-237 marker slot (`core/state.ts:2286`), and a call that
  crosses the cap mid-handler is rolled back from the pre-call capture
  (`index.ts:2064`) so no persisted mutation survives. `auditForbidden` stops
  appending at capacity (`core/state.ts:2361`). Violates REQ-040a/REQ-447
  (refuse *before* mutating) when unguarded. T533, T786. Predicate:
  `index.ts:2039`, `core/state.ts:2286`.

- **F-P1-13 — `set_badge` succeeds with no active Novel (resolved
  2026-11-14):** the handler returns `[ERROR] [STATE_CONFLICT]` naming
  `open_session` and `manage_novel (action: create)` (`index.ts:4180`), and
  `open_session` invokes the badge step only when a Novel is active. REQ-030,
  REQ-066b. T785. Predicate: `index.ts:4180`.

- **F-S1 — the four phantom `Automated` citations now resolve (resolved
  2026-11-14):** T44 (`holonovel/scripts/test-output-contracts.ts`, badge cycle
  and Editor leg), T109 (`test-briefing.ts`, group anchors and inventory), T336
  (`test-briefing.ts`, knowledge-state token), and T350 (`test-backfill.ts`,
  autonomy sliders, pause directive, and the safety ladder) all run. The
  earlier text claimed all four were "absent from every `holonovel/scripts`
  harness"; that was false for T110, which already existed at
  `test-backfill.ts:2300` — the real gap was T109 itself. No assertion was
  weakened to reach green: the server now implements the register signal
  (REQ-064c/d/f), the safety tier (REQ-306b/f), and the mechanical-pause
  directive (REQ-306c). Predicate: the four `_Check:_` lines at
  `spec/02-requirements.md:1239`, `:1309`, `:1336`, `:1355`.

## Resolved — 2026-11-14 player narrative threads

- **F-S4 — REQ-281b's Player narrative-threads clause (resolved):** the
  `narrative_threads` registry entry now carries
  `badges: ["game_master", "observer", "player"]` and filters each REQ-281a
  source for the Player leg — own-entity bonds, `badge_scope`-filtered
  countdowns (REQ-073), and `shared`/`party`-scope vows (REQ-289e) — while
  leaving decisions, dispositions, coupling advisories, and the vow-countdown
  suggestion to GM/observer. Predicate: `spec/02-requirements.md:1344-1348`
  (REQ-281b/281c); registry entry at `holonovel/src/index.ts:17568-17571`.
  Verified by T330 (`holonovel/scripts/test-output-contracts.ts:822+`), which
  now asserts the GM list, the Player filtered list, and the empty-state marker.
  Closed under `ROADMAP.md` § *Player narrative threads (P1)*.

### 2026-11-14 §5.3 prompt-health and resource-presence depth

- **F-P2-5 — prompt-health stale references and live resource-URI presence were
  unimplemented. Resolved (2026-11-14).** Predicate was `spec_health` emitting
  `stale_references: []` for every host and package prompt and building
  `resource_uris` from the static `REQ022_URI_CATALOG`, so REQ-138a/b's
  stale-reference lifecycle and REQ-139's registration clause had no
  implementation. `prompt_health` now renders each host prompt through one
  renderer (`renderHostPromptText`), reports `presence`, the served `length` and
  `within`, and scans the source text for unregistered tool and resource
  references; `resource_uris` is drawn from the REQ-022 catalog, the installed
  packages' declared resources, and the live fixed and template maps, with
  `resource_count` counting present entries. T152 and T153 assert both
  lifecycles, including a declared-but-unregistered URI reporting `absent` and
  a Novel's user-authored text not being read as a reference. REQ-138a,
  REQ-138b, REQ-139.
- **F-P2-6 — a removed package's tools remained in `tools/list`. Resolved
  (2026-11-14).** Predicate was the live listing applying hidden-alias and
  badge filters only while `registeredToolDefinitions` alone applied
  `packageToolVisible`, so a removed package's tools still listed and were
  refused only at dispatch. The served catalog and the warm cache now share
  `canonicalToolCatalog` (hidden aliases + uninstalled packages out),
  `visibleToolCount` applies the same predicate, `registrationFingerprint`
  includes the install set, and removal emits `tools/list_changed`. Package
  resources are deregistered through the SDK handle. T453 asserts the removed
  tool leaves `tools/list(scope=all)` and `tool_count`, the resource leaves the
  report, and a reinstall serves again. REQ-389c.

## Resolved — 2026-11-15 U4 verification workflows

Chunk U4 of the unscoped-surface review program
(`docs/plans/2026-11-15-unscoped-u4/`, 52 verdict rows in `review.md`). Two
demonstrated prose defects in §8 were fixed in the increment; the remaining
findings are scheduled. Predicates are `file:line` reads at HEAD `5aa2e64`, not
gate messages.

- **F-U4-2 — the G2 `_Check:_` line cited a prose token, not a test. Resolved
  (2026-11-15).** Predicate: `spec/05-verification.md:74` named "Golden
  transcript replay (B fixture)" where the catalogue has T185
  (`spec/appendices-reference.md:1690`), so the coverage audit could not resolve
  the middle element. The line now cites T185. Row 5.
- **F-U4-3 — G4 mandated a test-file naming convention the tree does not use.
  Resolved (2026-11-15).** Predicate: `spec/05-verification.md:99` required
  `scripts/test_N.sh` or `scripts/test_N.ts`, and `find . -name 'test_*.ts' -o
  -name 'test_*.sh'` returns zero files while the tree uses `scripts/test-*.ts`
  and `holonovel/scripts/test-*.ts`. The sentence now states the convention the
  tree uses. Row 8.

## Resolved — 2026-11-15 verification-surface reachability

Findings from chunk U4 (`docs/plans/2026-11-15-unscoped-u4/review.md`) that the
wiring increment (`docs/plans/2026-11-15-verification-surface-reachability/`)
closed. Both predicates are re-checked against the shipped tree; the third U4
finding in this class (F-U4-7, the CI↔manifest split) stays scheduled.

- **F-U4-4 — the 56-command server suite is in no running surface. Resolved
  (2026-11-15).** Predicate: `holonovel/scripts/run-test-suite.ts:25-82` and the
  absence of `test:all` from `scripts/lib/gate-manifest.ts`,
  `.github/workflows/ci.yml`, and `.githooks/pre-push`. `test:all` is now a
  full-only manifest gate (`scripts/lib/gate-manifest.ts`, protected), so
  `npm run check`, CI's full-gate step, and a first pre-push all run the suite;
  the full run is `56 passed, 0 failed`.

- **F-U4-6 — two harnesses exist and never run. Resolved (2026-11-15).**
  Predicate: `package.json:25` and `holonovel/package.json:129` had no manifest
  entry, CI step, hook, or suite entry. `test:loop-artifacts` is now a blocking
  fast gate (role header `[gate]`), and `test:holosuite-mutation` is an advisory,
  protected gate that publishes the catch rate every run; both are in
  `check:fast`/`check` and CI.

## Resolved — 2026-11-15 U5 artifacts and publication

Chunk U5 of the unscoped-surface review program
(`docs/plans/2026-11-15-unscoped-u5/`, 46 verdict rows in `review.md`). Nine
demonstrated defects were fixed in the increment: seven prose predicates, one
stale generated snapshot, and one incomplete layout description. Predicates are
`file:line` reads at HEAD `6f950d3`, not gate messages.

- **U5-F1 — §10's verifier prompt omitted the section its own steps execute.
  Resolved (2026-11-15).** Predicate: `spec/07-independent.md:24` listed
  "Sections 1, 3, 7, 8, and 9", while steps 2 and 7 (`:39-58`) execute §6.6's
  S4 session and select blocking Pattern Buffer sub-workflows. §6 is now in the
  load list. Row 23.
- **U5-F2 — the report format omitted the score step 10 requires. Resolved
  (2026-11-15).** Predicate: `spec/07-independent.md:98-102` requires the
  confidence score and per-workflow component weights to be recorded, and the
  eight-field format at `:111-118` had no field for either. A `Confidence` field
  now carries both. Row 23.
- **U5-F3 — the cold-checkout definition omitted `LICENSE.md`. Resolved
  (2026-11-15).** Predicate: `spec/07-independent.md:31-33` gave the verifier
  four documents, and `spec/06-artifacts.md:59` (H14) plus Appendix F T190
  require `LICENSE.md` in the handoff directory — so the verifier was asked to
  confirm a diet its own checkout could not satisfy. The operator step (`:12`)
  and the cold-checkout definition now name the four documents and
  `LICENSE.md`. Row 22.
- **U5-F4 — the appendix claimed a pointer five commands never print. Resolved
  (2026-11-15).** Predicate: `spec/appendices-runbooks.md:9-11` named
  `build-ruleset`, `update-server`, `update`, `update-rulesets`, and
  `migrate-user-data`; only `scripts/build-ruleset.ts:55` and
  `scripts/update-rulesets.ts:48` print one, and the other three contain no
  Appendix V reference. The sentence now names the two that emit it and says
  how the rest are reached. Row 25.
- **U5-F5 — the appendix described itself as a §6.1 companion over ten
  runbooks. Resolved (2026-11-15).** Predicate: `spec/appendices-runbooks.md:3-7`
  said "each of the four workflows has a runbook" while six of the ten headings
  (`:128,143,158,194,228,260`) are operations §6.1 does not define. The lead-in
  now states ten runbooks and names both families. Row 25.
- **U5-F6 — the fingerprint list was incomplete. Resolved (2026-11-15).**
  Predicate: `spec/appendices-runbooks.md:257-258` listed §5.9, §5.16–§5.17,
  §6.3, §6.4.2, §7.7, §5.19, and Appendix Q, while
  `scripts/lib/contract-fingerprint.ts:37-43` also scopes §5.6, §5.21–§5.28,
  §5.31, and §5.32 — so an editor following the runbook could edit a scoped
  section and meet `check-fingerprint-sync` at commit time. The recovery step now
  cites the two section lists as the authority. Row 33.
- **U5-F7 — the publication ledger denied a live run that happened. Resolved
  (2026-11-15).** Predicate: `docs/publish-pipeline.md:49-54` said the sole
  engine "has not completed a live publish yet", while
  `.holonovel-state/publish-run.json` records a run started
  `2026-11-09T04:30:29Z` at head `7e51267` with every step `pass` (only `tag`
  skipped, because the version had not advanced) through `deploy` and
  `verify_deploy`. The status now records that run and narrows the owed evidence
  to the REQ-418 remote-identity recovery and the REQ-428 registry waiter, neither
  of which has a recorded execution. Row 36.
- **U5-F8 — the loop-audit snapshot was 15 days stale. Resolved (2026-11-15).**
  Predicate: `spec/audit/loop-audit.md:1` read "as of a7d1fd8 (2026-10-31)" with
  672 commits and 1 tracked increment, against a live 808 commits and 95
  increments at `6f950d3` (`npx tsx scripts/loop-audit.ts --check`). Regenerated;
  the `--check` thresholds themselves passed, which is why the staleness was not
  a gate failure. Row 44.
- **U5-F9 — the increment layout omitted `review.md`. Resolved (2026-11-15).**
  Predicate: `docs/plans/README.md:16-20` listed plan/tasks/aar, while every
  review increment since U1 carries `review.md` and `check-loop-artifacts`
  neither requires nor forbids it. The layout now shows it as optional and says
  why. Row 46.

## Resolved — 2026-11-15 roadmap residuals

### 2026-11-15 U6 synthesis and fixtures — internal synthesis gaps

All three gaps were repaired by the 2026-11-15 synthesis-surface increment
(`docs/plans/2026-11-15-synthesis-surface-gaps/`); U6-F5's tool-surface residual
closed in the 2026-11-15 roadmap-residuals increment.

- **U6-F3 — the synthesis fingerprint has no writer. Resolved 2026-11-15.**
  Predicate that failed: `spec/08-synthesis.md:43-51,250-258,277-287` require a
  `synthesis_fingerprint` over the ruleset content hash, the intake answers and
  the Novel state hash, plus per-module hashes; nothing wrote
  `manifest._fingerprint` and the re-run guard was the boolean
  `state.enriched`. Now: `holonovel/src/core/synthesis.ts`
  `synthesisFingerprint` / `synthesisModuleSourceHashes` /
  `synthesizeFromNovel` write the root hash and the per-module hashes, the Novel
  persists them under its `synthesis` key (`core/state.ts`
  `NovelState.synthesis`), and `run` returns
  `[OK] Synthesis up to date — <ISO>` when the fingerprint is unchanged.
  Exercised by T321a. Rows R3, R15, R18.
- **U6-F4 — the `[LOW]` presentation tag is never rendered. Resolved
  2026-11-15.** Predicate that failed: `spec/08-synthesis.md:238-243` requires a
  visible `[LOW]` tag in the briefing and in synthesis resource output, and
  `:301-302` requires it in every badge view; `wisdomTag` returned only the four
  provenance tags and `grep -rn '\[LOW\]' holonovel/src` returned no match.
  Now: `provenanceTag` (`holonovel/src/index.ts`) emits `[tag] [LOW]` for a LOW
  item, every `synthesis://<module>` payload carries a `provenance` string, the
  Markdown resources and `manage_synthesis (action: list)` rows carry it, and the
  tag is computed independently of badge scope so every view that can display the
  item displays it. Exercised by T325a/T325b. Row R13.
- **U6-F5 — internal synthesis implements two of eight category rules and
  enforces no cap. Resolved 2026-11-15.** Predicate that failed:
  `spec/08-synthesis.md:57-69` maps seven source categories and `:70-124` gives
  eight rules across six modules, with caps at `:198-217`;
  `mergeNovelDerivedSynthesis` read entities, NPCs and the last journal entry,
  wrote only two modules, and applied no cap. Now: `synthesizeFromNovel`
  implements rules 1–8 (lore cross-reference, narrative voice profile, scene
  hooks, faction/secret tension, countdown urgency, rooms/things advice and lore
  links) and enforces the per-pass and total-Novel caps against the
  `TTRPG_MAX_SYNTHESIS_ITEMS` ceiling, reporting overflow in the result and in
  `spec_health.synthesis_health.caps`. Exercised by T789/T790. Rows R5, R6, R10.
  Residual (P2), closed 2026-11-15: rule 6's shared-secret branch needs a faction
  id in a secret's `known_by`, and `manage_lore (action: reveal)` accepted entity
  ids only, so the branch was implemented but unreachable through the tool
  surface. `reveal` and `knowledge` now resolve faction ids (REQ-234c),
  `set_secret` accepts a `known_by` array (REQ-234e), `faction://<id>` lists the
  faction's known secrets for the GM badge, and T789 asserts the
  `novel-tension-secret-` item. See also the scheduled row below for the
  relationship recommendations REQ-234b/REQ-234d still owe.

### 2026-11-15 U7 reference appendices and registries — vendor-manifest provenance

Closed by the 2026-11-15 roadmap-residuals increment
(`docs/plans/2026-11-15-roadmap-residuals/`), which added the column and the
predicate the admission rule needed.

- **U7-F4 — the vendored sources carried no `source_url` in the synthesis
  manifest. Resolved (2026-11-15).** Predicate: `spec/appendices-licenses.md:29`
  makes a `source_url` field in the synthesis manifest an admission rule for
  every vendored *Narrative frameworks* row, while
  `holonovel/narrative_world_model/MANIFEST.md:19-30` recorded eight vendor
  sources (Ironsworn: Starforged, Sly Flourish, The Alexandrian, BitD, DMCP,
  IF Craft Corpus, Lonelog, Dungeon World) with no URL column at all —
  `grep -c http` over the file returned 0 — and only four of the eight appeared
  with a `source_url` anywhere, in `holonovel/src/core/wisdom.ts:82-113`. The
  manifest now carries a `Source URL` column on all 25 rows, sourced from
  `docs/licenses/ATTRIBUTION.md:16-23`; REQ-451a states the duty and
  `holonovel/scripts/check-vendor-manifest.ts` enforces it per row — before the
  content-hash guard, so an unaudited row cannot skip it — failing `--strict`
  with `NOURL`/`BADURL`. T541 exercises the refusal.

### 2026-11-15 roadmap-residuals session

Closes three of the four ROADMAP sections open at `e8c79d1`
(`docs/plans/2026-11-15-roadmap-residuals/`). The 2026-11-28 fix-up
re-measurement ran early on 2026-11-16 (52 commits, 19 pairs, 7 sharing) and
retired with the `Loop-gate fix-up rate re-measurement` section.

- **F-P2-4 — the harness comment named a zero-padded test ID. Resolved
  (2026-11-15).** Predicate: `holonovel/scripts/test-narrative.ts:1205` read
  `// ── T056/T723: …` while Appendix F defines no `T056`
  (`grep -c '| T056 ' spec/appendices-reference.md` → 0), and the padding
  detector reached test titles only (`scripts/lib/req-checks.ts:606-625`, fed by
  `scripts/validate.ts:1544-1562`). The banner now reads `T56/T723`, and
  `checkHarnessCommentIds` scans comment tokens, erroring under `--sdd-strict`.
  Corpus result: `grep -rnoE '\bT0[0-9]{2,3}\b' holonovel/scripts holonovel/src`
  was one hit before the fix and zero after.

## Scheduled-roadmap

### 2026-11-16 — REQ evidence linkage chunk 3 (partial, split recorded)

Chunk 3 (`docs/plans/2026-11-16-roadmap-drain-4`) closed **six** citations and
fixed the two bogus paths. Closed by naming the check that already asserts the
row: `T17` (harness drift test), `T88` (backup-restore test), `T421`, `T434`,
`T435` (coupling derivation in `checkCouplingCompleteness`), `T540`
(blocking-parity in `checkPatternBufferBlockingParity`). `T541`/`T542` now cite
`holonovel/scripts/…` but stay findings — the citation fix moves no verdict,
because neither checker carries a `test()` name the scan reads. The report is
**85 findings**, `validate` 0 errors, corpus regenerated.

Two predicate quirks were measured and are carried to chunk 4: a report literal
that begins with a `\n` escape is not collected (it silently dropped `T434`
until removed), and a report in a top-level script section is unreadable at all,
so `T493` and `T682` cannot be closed by labelling. Class (b) was also *proven*
rather than assumed: `T420`/`T425`/`T439` require "≥1 archetype per group" and
`checkCouplingCompleteness` validates only unrecognised archetype tokens
(`scripts/validate.ts:1097`), never non-emptiness.

That last sentence was **superseded on 2026-11-17**: chunk 7 authored the non-emptiness,
vocabulary, and usage assertions and taught the parse to keep an empty cell. See the chunk-7
subsection below.

The remaining 85 rows over 75 T-IDs each need a per-row assertion read; the plan
sized that "M" and one session cannot finish it. The split is recorded on
`ROADMAP.md` (gate-side builder rows vs server-runtime rows) and the full bar
returns unchanged as chunk 4. No row was reclassified to shorten the list.


### 2026-11-16 — REQ evidence linkage chunk 4 (five rows closed, 80 remain)

Chunk 4 (`docs/plans/2026-11-16-roadmap-drain-5`) closed five of the 85 rows and
triaged all of them in `docs/plans/2026-11-16-roadmap-drain-5/dispositions.md`.
Closed: `REQ-107a`/`T493` and `REQ-569`/`T682` by moving each report into a
declared `function check*(…): string[]` (`scripts/version-check.ts:157`,
`scripts/surface-replay.ts:302`), and `REQ-451`+`REQ-451a`/`T541`,
`REQ-452`/`T542` by authoring the missing harness assertions
(`holonovel/scripts/test-ruleset-gates.ts:401`, `:442`). T682 was **authoring**,
not relabelling: the visibility-only baseline clause had no assertion, and
`surface-replay.ts`'s `?? visibility_rate` fallback accepted such a baseline as
recall evidence; the fallback is removed and the clause now emits a named defect.

The eight `T497` rows under REQ-313/REQ-314 were **superseded on 2026-11-16**: chunk 5 closed them
all, so the "deliberately deferred" disposition and the residue stated here (**80 rows = 65 (b) +
15 (c)**) no longer hold. The block closed as a unit because the linkage predicate is T-ID-scoped;
the current residue is 72. See the chunk-5 subsection below.


### 2026-11-16 — REQ evidence linkage chunk 5 (the T497 block, eight rows)

Chunk 5 (`docs/plans/2026-11-16-roadmap-drain-6`) closed all eight `T497` rows — `REQ-313a`,
`REQ-313b`, `REQ-313c`, `REQ-313d`, `REQ-314a`, `REQ-314b`, `REQ-314c`, `REQ-314d` — taking the
residue from 80 to **72** (57 class-(b) + 15 class-(c)). The block had to close as a unit: the
linkage predicate reports a row when its T-ID is absent from the exercised set
(`scripts/lib/req-checks.ts:881-887`), so one exercised `T497` clears every REQ citing it and a
per-REQ deferral is unrepresentable.

Three clauses required implementation, not relabelling. `REQ-313a`: `renderFingerprintDelta`
(`scripts/lib/spec-update.ts`) now renders the five-row `Component | Prior | Current` table the
record's hand-written precedent uses (`holonovel/DECISIONS.md:1733-1739`), with `sentinel`
verbatim and `none` for a cold seed. `REQ-313b`: `hashSurfaces` (`scripts/lib/fingerprints.ts`)
now hashes the sorted registered tool names, resource URIs, and prompt names read from
`tool-definitions.json`'s new `surface_names` block, emitted by the generator's existing
`tools/list`, `resources/list`, and `prompts/list` calls — the previous definition hashed
`index.ts`/`state.ts` bytes, which moved on any comment and never on a prompt rename.
`REQ-314b`: `scopingAdvice` (`scripts/update-server.ts`) states the per-component action
(reinstall+typecheck, re-index, Pattern Buffer for changed surfaces) in the delta record rather
than one generic line. `REQ-313c`'s "never gate startup" clause is asserted as a static absence
over `holonovel/src`.

Recorded deviation: the surfaces redefinition moved two pre-existing `REQ-394a` fixtures from
`partial` to `scoped`, because a `src/state.ts` edit no longer touches `surfaces`; their
expectations were updated with the reason inline. All eight rows carry an asserting site in
`docs/plans/2026-11-16-roadmap-drain-6/dispositions.md`.

The fifteen class-(c) rows were **superseded on 2026-11-17**: chunk 6 reclassified all of them to
`Manual` and documented a procedure for each, so the "57 (b) + 15 (c)" split stated here no longer
holds. The current residue is **57, all class (b)**. See the chunk-6 subsection below.


### 2026-11-17 — REQ evidence linkage chunk 6 (the class (c) block, fifteen rows)

Chunk 6 (`docs/plans/2026-11-17-roadmap-drain-7`) reclassified all fifteen class-(c) rows to
`Manual` — `T21`, `T25`, `T36`, `T130`, `T252`, `T290`, `T292`, `T294`, `T295`, `T343`, `T344`,
`T345`, `T347`, `T405`, `T430` — taking the residue from 72 to **57, all class (b)**. Row
dispositions: `docs/plans/2026-11-17-roadmap-drain-7/dispositions.md`.

The block did not clear by authoring, and it was not cleared by relabelling. All thirteen cited
REQs sit in bucket **E** (builder/verifier-side) in the coverage register, and the three rows with
a plausible in-repo half were re-read before the flip: `T344` names a `resolution` field moving
`pending` → `converged`, `T345` a `convergence_summary`, `T347` per-section skip annotations — none
of the three exists in `holonovel/src` or `holonovel/scripts`. The ruleset Pattern Buffer does skip
on a whole-ruleset hash (`holonovel/scripts/run_ruleset_pattern_buffer.ts:216`), which is a
different contract from T347's 2-of-5-section scope, so a harness assertion there would have tested
the wrong clause. Reclassification is a kind correction, not a substitute for an assertion.

Fifteen procedures were added to the "Manual verification procedures — 2026-11-16" section of
`holonovel/DECISIONS.md`, each naming actor, precondition, procedure, and record. None has been
executed: the duty is created, and first execution is the next ruleset-package build.


### 2026-11-17 — REQ evidence linkage chunk 7 (the §7.7 archetype family, three rows)

Chunk 7 (`docs/plans/2026-11-17-roadmap-drain-8`) authored the first class-(b) asserting sites:
`T420`, `T425`, and `T439` now have assertions in `checkCouplingCompleteness`
(`scripts/validate.ts`), taking the residue from 57 to **54**. Row dispositions:
`docs/plans/2026-11-17-roadmap-drain-8/dispositions.md`.

The three rows were the roadmap's own demonstration that class (b) is not bookkeeping: they require
"≥1 archetype per group", a twelve-archetype vocabulary, and archetype usage by coupling rows, and
no check asserted any of the three. Authoring the assertions exposed a parse defect — the property
table dropped empty cells, so a missing archetype was misread as the GM-access column. The parse
now keeps cell position and reports a short row instead of dropping it.

The usage predicate is archetype-level, not group-level: §7.7.1b states the coupling table is
curated, and `Ruling Ledger` carries no coupling row by design, so a group-level failure would
contradict the clause. The completeness line reports the group count without failing on it. None of
the 54 remaining rows was touched; the next chunk classifies them by asserting site.

### 2026-11-17 — REQ evidence linkage chunk 8 (the committed-artifact assertions, four rows)

Chunk 8 (`docs/plans/2026-11-17-roadmap-drain-9`) authored the next class-(b) asserting sites:
`T186` and `T187` now assert the server handoff documents, `T298` labels the build-phase-map hash
check, and `T538` labels the Pattern Buffer coverage-map gap error — taking the residue from 54 to
**50**. Row dispositions: `docs/plans/2026-11-17-roadmap-drain-9/dispositions.md`.

Two rows were labels on checks that already asserted their clause; two exposed document gaps. The
`AGENTS.md` troubleshooting section did not exist, and the server README's license footer lacked the
canonical-origin line, the literal `Built from:` lead-in, the RSS link, and the last-updated date.
Both documents now carry them, and the new handoff-document check fails the build when either
regresses. The build-phase-map label claims only the validate obligation; the builder-side
file-list record remains a build-record duty and is disclaimed in the dispositions.


### 2026-11-17 — REQ evidence linkage chunk 9 (cross-artifact agreement, three rows)

Chunk 9 (`docs/plans/2026-11-17-roadmap-drain-10`) authored three comparisons between artifacts
that shipped side by side but were never cross-checked, taking the residue from 50 to **47**.
`T205` (REQ-082b) now asserts that the 40-row DECISIONS.md briefing token table agrees with the
runtime registry in row order, numbering, and set, and that the `[INVALID_INPUT]` rejection
enumerates that same identifier; `T297` (REQ-277) re-implements the B.4 generator and checks the
B.4/N.4 witness tables plus the B.3 transcript's seed-pinned dice; `T106` (REQ-107b) adds the
CalVer-shape and DECISIONS §2 equality clauses to `version-check`. Row dispositions, including
every unclaimed clause: `docs/plans/2026-11-17-roadmap-drain-10/dispositions.md`.

All three were green on the pre-edit tree — the value is the regression guard, not a repair. Each
assertion was proven by a negative probe on a mutated artifact, then restored: a retokened
DECISIONS row, one witness face and one transcript die through `npm run assemble`, and both a
DECISIONS version row and the CalVer shape. The version check carries a pre-existing `T493`
currency failure (root `2026.11.16` behind the `2026-11-17` CHANGELOG entry); it is recorded in the
increment's AAR as out of scope, with `npm run version-bump` as its recovery at publish time.


## Resolved — 2026-11-16 T553 duplicate identifier

`T553` was defined twice — `spec/appendices-reference.md:1824` (REQ-284f) and
`:1986` (REQ-463) — both `Automated`, both exercised by different harness tests
(`test-output-contracts.ts`, `test-belief.ts`), so the Appendix F reader's `Map`
silently kept the last row. Resolved 2026-11-16: REQ-463's row is renumbered to
`T793` (the next free identifier; Appendix F never reuses one), its `_Check:_`
citation and the belief harness title follow, and REQ-284f keeps `T553` because
its row describes the bound-key assertion the unlock tests perform. Recorded in
the 2026-11-16 CHANGELOG entry; the ROADMAP section that scheduled it is retired.

### 2026-11-09 full-review sweep — chunk P7b (extraction and synthesis)

Probe status: the 2026-11-09 assertion-repair session ran the Appendix F rows
against live harnesses. Four rows now pass and are committed (T136, T94, T144,
T324). The finding list that followed this sentence was lost; the residual is
tracked by the ROADMAP `REQ evidence linkage` item and the coverage register,
and this section is retained as history only (2026-11-16).

### 2026-11-09 full-review sweep — chunk P2 (tool surface, §5.3)

The §5.3 prompt-health and resource-presence findings are closed. The chunk's
only residual, the harness-label finding F-P2-4, is resolved (2026-11-15) — see
`## Resolved — 2026-11-15 roadmap residuals`. Each finding cites the
predicate that carries it; the citation findings rest on an enumeration of the
§5.3 blocks against Appendix F and the harness corpus, not on a gate message.

The three citation findings F-P2-1, F-P2-2, and F-P2-3 are `Resolved`
(2026-11-14) — see the §5.3 citation-repair entry under `## Resolved`. The
depth findings F-P2-5 and F-P2-6 are also `Resolved` (2026-11-14) — see the
§5.3 prompt-health depth entry. The residual was the zero-padded ID at
`holonovel/scripts/test-narrative.ts:1205` (`T056`, which Appendix F does not
define; the same comment also names the real `T723`), now corrected.


## Resolved — 2026-11-15 secret relationship recommendations

### 2026-11-15 secret-relationship session — secret-implied relationship recommendations

Closed by the 2026-11-15 secret-relationship increment
(`docs/plans/2026-11-15-secret-relationship-recommendations/`). REQ-234b and
REQ-234d are normative and were unimplemented: the reveal path emitted a world
change and a perception record, and no read surface recommended a relationship.
The server now derives the recommendation on every briefing render from the
secret store and the registered names, with no new persisted state.

- **U6-F5b — the secret-reveal relationship recommendations are unimplemented.
  Resolved 2026-11-15.** Predicate that failed: REQ-234b
  (`spec/02-requirements.md:2921`) requires a `suspicious` relationship
  recommendation between a knowledge-holder and an entity or faction the secret
  implicates, surfaced in `badge_briefing` for the GM badge, and REQ-234d
  (`:2927`) requires a `rival` recommendation when a secret revealed to a faction
  names another faction; `grep -n suspicious holonovel/src/index.ts` returned
  disposition and schema sites only. Now: `secretRelationshipRecommendations`
  (`holonovel/src/core/relationships.ts`) matches registered names by exact
  whole-token, case-insensitive overlap, resolves the holder from `known_by`, and
  emits one recommendation per unordered holder/target pair, suppressing a pair
  that already holds the recommended type; `composeBadgeBriefing` renders the
  line under an explicit Game Master badge check. `rival` applies only to
  faction-to-faction (REQ-234d); every other combination is `suspicious`
  (REQ-234b). Exercised by T274.

## Resolved — 2026-11-15 badge guidance resources

### 2026-11-15 synthesis-surface session — guidance renderers

- **U6-F6 — §11.3 names two badge guidance renderers that do not exist. Resolved
  2026-11-15.** Predicate that failed: `spec/08-synthesis.md:265-274` required
  `guidance://<badge>/voice` and `guidance://<badge>/tone` to render from the
  Novel's live synthesis state, and neither URI was registered
  (`grep -n 'guidance://' holonovel/src/index.ts` listed player, game_master,
  anti-slop, foundations, and badge-switch only). Now: `guidance://player/voice`,
  `guidance://game_master/voice`, `guidance://player/tone` and
  `guidance://game_master/tone` are registered and render from the live wisdom
  manifest (vendor tier before synthesis, manifest after), badge-filtered at the
  view and the caller; `REQ022_URI_CATALOG` carries the two `{badge}` templates
  and REQ-022a names `voice`. Exercised by T791.
  The scheduling rationale in this row was wrong on both counts and is corrected
  here rather than left standing: a new resource family moves **no** tool budget
  (REQ-429/REQ-571 measure `tool-definitions.json`, so neither value changes), and
  the two catalog entries are not `resources/templates/list` entries, so "both
  resource templates render" was the wrong closure condition. The closure
  condition is the two URIs rendering live state, which T791 asserts.

## Closed-P3 (recorded, no action)

### 2026-11-15 U8 repo governance and content assets

- **U8-F7 — the bare-tool-name guard covers only retired aliases. Recorded
  (2026-11-15), no action.** Predicate: `scripts/validate-readme.ts:11-24`
  holds 58 names, every one a retired alias (`advance_combat`, `roll_save`, …),
  and none of the 37 live names; the guard's regex (`:147-150`) therefore
  cannot see a live tool named bare in prose. No violation exists: a scan of
  `README.md` for live tool names outside backticks returns no match, so the
  guard's gap is latent. Extending it is a validator change with its own
  self-tests, and the README DESIGN rule it serves is unchanged. Row 1.
- **U8-F8 — the state-model bullets use the legacy in-tree path. Recorded
  (2026-11-15), no action.** Predicate: `holonovel/AGENTS.md:195-210` states
  `<DATA_DIR>` defaults to the per-OS user-data location, then writes the
  roster and Novel paths as `.holonovel-state/roster.json` and
  `.holonovel-state/novels/<slug>.json`. Both are interpreted relative to the
  resolved data directory (`holonovel/src/core/data-dir.ts`), so the sentence
  is imprecise rather than wrong, and the same section names the compat
  directory in its first paragraph. Row 26.
- **U8-F9 — the resource-template count has no gate. Recorded (2026-11-15),
  no action.** Predicate: `holonovel/AGENTS.md:46` records 22 resource
  templates; the `@spec:` markers cover `tool_count`, `resource_count`, and
  `prompt_count` only, so no gate compares 22 with the registration surface.
  No wrong output is demonstrated — the count is a documentation claim on a
  surface no consumer reads. Row 23.
- **U8-F11 — the packaging paragraph omits two shipped entries. Recorded
  (2026-11-15), no action.** Predicate: `holonovel/AGENTS.md:185-193` lists the
  tarball contents without `adventures/` or `NOTICE.md`, both of which
  `holonovel/package.json:23-33` ships. The sentence is an incomplete
  enumeration, not a contradiction; `check-package-manifest` gates the
  allowlist itself. Row 25.

### 2026-11-15 U7 reference appendices and registries

- **U7-F6 — two O.2 error categories have no raise site. Recorded (2026-11-15),
  no action.** Predicate: `spec/appendices-reference.md:3063-3082` catalogues ten
  categories, and `MISSING_PARAM` and `SYSTEM` appear nowhere in `holonovel/src`
  (the other eight do: `[STATE_CONFLICT]` 41, `[FORBIDDEN]` 24, `[INVALID_INPUT]`
  20, `[NOT_FOUND]` 16, `REJECTED` 3, `RULE_VIOLATION` 1, `UNIMPLEMENTED` at
  `holonovel/src/world/parser.ts:131`, `AMBIGUOUS` at
  `holonovel/src/index.ts:3420`). No contradiction: O.2 is a taxonomy, and it
  states `SYSTEM` carries no corrective action because the failure is
  protocol-level.
- **U7-F7 — Appendix U's COF licence cell is terser than the register it
  delegates to. Recorded (2026-11-15), no action.** Predicate:
  `spec/appendices-licenses.md:21` reads `CC BY 4.0 / CC0 1.0` while
  `docs/licenses/ATTRIBUTION.md`'s COF row reads `CC BY 4.0 (spec) / CC0 1.0
  (schemas)`; the appendix declares ATTRIBUTION the place for licence detail, so
  the two are not in conflict.

### 2026-11-14 U2 build process and tooling

- **F-U2-6 — the map's freshness predicates are warnings, not errors.** Recorded
  (2026-11-14), no action. `checkPhaseMapHash` and `checkBuildPhaseMapCounts`
  increment `warnings` and print, never `errors`
  (`scripts/validate.ts:2464-2471`), so a stale map hash or a wrong §5-subsection
  count does not block a commit; `AGENTS.md`'s checklist describes the count as
  "guarded". No failure is demonstrated: the hash is current and the count reads
  35 against 35 headings. Promoting either warning to an error is a
  validator-behaviour change with its own self-tests and a
  `check-guarded-rule-change` consequence, and the AGENTS.md wording is U8's
  surface. Rows 34–35.

### 2026-11-14 U1 foundations and constitution

- **F-U1-5 — the grade-12 exemption for §4's numbered rules is not implemented
  (2026-11-14).** Predicate: `extractNarrativeProse`
  (`scripts/lib/parse-spec.ts:208-212`) walks from "How to read this
  specification" to `## 5. Requirements`, so §4's numbered rules are scored,
  while Appendix M (`:2901-2902`) exempts them. No rule exceeds grade 12 today —
  the three warnings are the reading guide (15.5), §1 (13.1), and §2 (12.7) —
  so no output is wrong. No action: a latent divergence in a warning-only
  pointer; revisit if a §4 rule is ever flagged. Row 70.
- **F-U1-6 — five §5 subsections exceed the 40-REQ bloat advisory with no
  recorded review (2026-11-14).** Predicate: Appendix M (`:2969-2973`) requires
  a maintainer review above 40 REQs per subsection; the validator's own counts
  are §5.6 = 266, §5.8 = 131, §5.3 = 115, §5.9 = 86, §5.12 = 84. No review is
  recorded anywhere. No action: the rule calls the check informational and
  consolidation is a product decision, not a demonstrated defect;
  record-and-close. Row 75.

### 2026-11-14 §5.3 prompt-health depth — residuals

- **Appendix F row T167 names a field the server does not emit
  (2026-11-14):** the row describes
  `spec_health.convergence_summary.prompt_health.stale_reference_count`, and no
  `convergence_summary` exists anywhere in the tree; the row belongs to the
  §6.5 builder metric, whose prompt-health detection is the REQ-138 report this
  increment implements. REQ-138. No action: the token `T167` is also cited by
  REQ-167, so the row cannot be exercised under its recorded ID without a
  duplicate-title defect, and no server output is wrong. Revisit only if a
  §6.5 builder surface is added.

### 2026-11-11 §5.10 override hint envelope — residuals

- **REQ-325c's Player-badge hint clause is unreachable (2026-11-11):**
  `run_command (action: resolve)` refuses the Player badge
  (`holonovel/src/index.ts:4826-4828`) and then refuses the observer
  (`:4829`), so only the GM/Editor branch of the hint scan is reachable; the
  Player-facing badge-filtered catalog surface is `constraints://active`,
  exercised by T372 (`holonovel/scripts/test-output-contracts.ts:1649`). The
  clause is vestigial, not wrong — no demonstrated wrong output. REQ-325c.
- **Harness label corrections (2026-11-11):** `T373`/`T374` moved to the
  scene-coupling test (`test-output-contracts.ts:1526`), and the countdown and
  knowledge tests now carry `T376` (`:780`) and `T377` (`:728`); the backfill
  resolve smoke check is REQ-only (`test-backfill.ts:713`). REQ-324's `T371`
  builder-side row loses its never-faithful server-harness carrier and stays
  bucket E (intended gap, exempt; `spec/audit/req-coverage.md:293`). The broad
  zero-padded-token sweep stays scheduled under `ROADMAP.md` Harness test-ID
  label hygiene.
- **REQ-323a's Appendix O pointer is dangling (2026-11-11):** the body says
  "Return values are defined in Appendix O"
  (`spec/02-requirements.md:1003`), but Appendix O has no resolve-return
  subsection (`spec/appendices-reference.md:3033-3190`). The shape is evidenced
  by the T370 row instead. REQ-323a.

### 2026-11-09 full-review sweep — chunk P8 (narrative cognition)

- **Stranded §5.12 list comment (2026-11-09):** `scripts/validate.ts:1866`
  carries a comment naming the canonical §5.12 REQ list above
  `INTENDED_GAP_REQS` (`:1872`); the list itself is `SECTION_512_REQS`
  (`holonovel/src/index.ts:325`) and the comment is mislocated, not false.
  REQ-346. No action follows: the list exists and is exercised.

### 2026-11-09 full-review sweep — chunk P6b (ruleset packages and host entry points)

- **F-P6b-22 — capability edge cases (2026-11-09):** the Forged zero-dice case
  prints one die (`index.ts:7781-7793`), the Fate modifier renders `−0`
  (`:7527`), `compel` grants a point without an aspect check (`:7538-7544`), a
  stress mark with neither track nor consequence is a silent `[OK]`
  (`:7596-7602`), and negative quantities are accepted (`:7597, 7734, 7810`).
  REQ-434–REQ-442. Each is a narrow convenience or display defect with no
  demonstrated wrong state.
- **F-P6b-23 — assertion breadth (2026-11-09):** T453 exercises neither
  duplicate-slug nor loaded-vs-idle; T455/T459/T460 assert only a type;
  T511's persisted-type list is a partial allowlist. REQ-389c, REQ-390b,
  REQ-392, REQ-393, REQ-429. Covered by the dedicated remediation harness for
  the fixed contracts; the remaining breadth is informational.
- **F-P6b-24 — entry-point polish (2026-11-09):** `update` prints no runbook
  pointer (`scripts/update.ts:146-157`), `update-rulesets` prints no usage
  (`scripts/update-rulesets.ts:27-38`), `migrate-user-data` duplicates the
  runtime re-stamp, and `prepare-package.mjs:22-27` omits the compiled update
  entry. REQ-395b, REQ-422, REQ-424, REQ-428.
- **F-P6b-25 — surface polish (2026-11-09):** the no-Novel default listing
  omits installed-ruleset metadata (`index.ts:1447-1455`) and
  `tools_list_bytes` is a canonical-cache approximation
  (`index.ts:12161`). REQ-391a, REQ-392.
- **F-P6b-26 — provenance and error taxonomy (2026-11-09):** the install
  provenance records the license in the `source` field
  (`index.ts:11244-11251`), and `search`/`roll` hydrate failures escape the
  `[STATE_CONFLICT]` taxonomy (`index.ts:11206, 11317`). REQ-432a, REQ-389b,
  REQ-390a.

### 2026-11-09 full-review sweep — chunk P6a (world model and the adapter seam)

- **F-P6a-15 — stale tool name in the empty-world message (2026-11-09):**
  `holonovel/src/index.ts:4627` directs the GM to `` `convert_source` ``, a
  retired tool; the live surface is `manage_world (action: convert)`. REQ-196f.
  A message-only defect; the corrective action still leads to the right surface.
- **F-P6a-16 — climb link and `all` pronoun (2026-11-09):** `climb` always
  routes to the `up` exit and `convert` never registers the climbable as that
  exit's door (`holonovel/src/index.ts:4833-4834`,
  `holonovel/src/world/model.ts:880-931`); `all` is not handled as a pronoun
  (`index.ts:4600-4604`). REQ-319c, REQ-319d. The `climbable` property and the
  `it`/`them` pronouns work; the uncovered remainder is a narrow convenience.
- **F-P6a-18 — generation and bundle bookkeeping (2026-11-09):** generated
  door-role objects carry no exit/`doorRefs` (`holonovel/src/index.ts:5433`) and
  `annotations.bundle_of` has no producer (`index.ts:4384`). REQ-431d,
  REQ-622c. Both are bookkeeping gaps in paths that otherwise validate; the
  review records them without scheduling a distinct fix.

### 2026-11-09 full-review sweep — chunk P5 (engine loop, event stream, agent tasks)

- **F-P5-8 — `entriesByOrdinals` is dead code (2026-11-09):**
  `event-log.ts:94-98` exports a helper with no call site in `src/` or
  `scripts/`; the ordinal-range surface is served by `traverse`
  (`core/memory.ts:178`, REQ-591). Recorded for a future cleanup; no
  demonstrated failure and no normative REQ assigns it a caller.

### 2026-11-09 full-review sweep — chunk P4 (persistence and §5.19)

- **F-P4-10 — `reStampArtifact` does not fsync its temp file (2026-11-09):**
  the migration writer uses `writeFileSync` + `renameSync` with no `fsync`,
  unlike `saveNovel`. Predicate: `state.ts:189-192` vs `state.ts:2549`. No
  demonstrated failure: a re-run of `holonovel update` or the next save re-stamps
  the artifact.
- **F-P4-11 — a corrupt `roster.json` aborts startup (2026-11-09):**
  `state.loadRoster()` is unguarded (`index.ts:131`) and `loadRoster` parses
  without a catch (`state.ts:2585-2586`), while server notes and codex catch
  corruption. No normative REQ requires roster-corruption tolerance; recorded
  for a future operational-hardening pass.
- **F-P4-12 — `saveRoster` is a plain write (2026-11-09):** `state.ts:2577`
  writes `roster.json` without the temp+rename pattern; the same class as
  F-P3B4-6 (notes/codex), whose scheduled fix should adopt one atomic helper.
  No roster-persistence REQ mandates atomicity.

- **Prototype-key hardening in package tool schemas (2026-11-09):** `index.ts:2018-2032`
  builds `const shape = {}` and assigns `shape[k]`, where `k` comes from an
  installed package's `tools.json`. A `__proto__` key invokes the prototype
  setter and silently drops the parameter; no path to `Object.prototype`
  pollution was found (Zod reads own keys), so this is hardening, not a
  demonstrated exploit. Record and close; use `Object.create(null)` if the
  surface is ever opened to untrusted packages. (predicate `index.ts:2018`)

- **T244's ruleset-search assertion for annotations is unexercised
  (2026-11-07):** the spec row requires `@encounter`/`@trap` annotations to be
  retrievable via `manage_ruleset (action: search)`; the linked-count half is now
  reachable, but no harness exercises search retrievability and no gate consumes
  the row. Record and close until that surface is specced.

- **Raw-JSON list results unclassified by the playtest prefix harness
  (2026-10-30):** `manage_artifact (action: list)` and `manage_belief (action:
  knowledge_query)` return bare JSON; `prefix()` classifies them `[?]` (and
  some list results `[]`). `error_class` stays `ok`, so no defect is counted;
  the effect is a distorted prefix histogram. Record and close; promote a list
  action into a deterministic tier before treating its prefix as a contract.
  (predicate `holonovel/scripts/lib/playtest-lib.ts:26`)
- **Install footprint and optional registry metadata — closed 2026-10-26:** the
  93-package / ~72 MB installed dependency tree is inherited from
  `@modelcontextprotocol/sdk` (express, hono, jose, ajv); no demonstrated
  failure depends on it, and trimming would fork the SDK. Optional
  `server.json` fields (`title`, `websiteUrl`, `icons`) are recorded as
  deferred unless the registry schema accepts them. Record and close; reopen
  only if install size causes a documented failure.

- **Multi-step replay call cost (REQ-586) — closed 2026-10-24:** the replay
  corpus now records six multi-step workflows (character creation, combat
  round, room move, saved-game load, skill check, item pickup); full and
  standard mean calls are 1.196 against per-intent expectations. Composites
  would remove a call from character creation and the combat round, but no
  demonstrated failure depends on it and REQ-577 already covers session and
  turn composites. Record and close; reopen if the replay corpus shows a call
  cost above its expected value.

- **Plan-artifact shape drift (AU-9) — closed 2026-10-24:** eight of fourteen
  10-23/10-24 plans omit a Gate-mapping section and eleven omit a literal
  "Summary" heading. The artifacts are historical records of executed
  increments; rewriting them would not change a gate or a contract. New plans
  continue to follow `plans/README.md`. Record and close.

- **Commit-message convention drift (AU-10) — closed 2026-10-24:** nine of
  thirty-three commits in the window lack the `## <date> — <title>` prefix.
  History is immutable; the convention remains the standard for new commits.
  Record and close.

- **AAR absence for the 10-24 batch (AU-11) — closed 2026-10-24:** thirteen of
  fourteen increments have no stored AAR artifact; the review register carried
  a terminal entry only for prompt generation. This remediation increment adds
  the consolidated AAR and loop status; retroactive per-increment AARs would
  restate the changelog. Record and close.

- **Dedicated-evidence backlog (`compare-spec-code --dedicated`) — closed
  2026-10-20:** the detector (`scripts/compare-spec-code.ts:477-484`) flags
  bucket-C REQs whose exercised tests are shared with other REQs in Appendix F.
  It reports 131 REQs, not the three samples (REQ-415/T488, REQ-427/T509,
  REQ-463/T553) cited in the 2026-10-20 AAR. The report is intentionally
  report-only and over-flags ordinary multi-REQ test bundles; no gate consumes
  it. Record-and-close; re-open only if a dedicated-evidence gate is proposed.
  The resource-URI failure class it exposed is separately guarded by T665.

- **Competitor-learned architecture-isolation gate (L1)** (closed 2026-10-08,
  commit `fb861cf`): a module-import boundary gate generalizing REQ-492's
  causal-epistemic firewall (`spec/02-requirements.md:4000`, T582). Predicate:
  no boundary violation is present — the sole `@modelcontextprotocol/sdk`
  importer is `holonovel/src/index.ts:10-12`, and `holonovel/src` imports
  neither `holonovel/scripts`, `scripts/`, nor `spec/`. Boundary if promoted:
  B4 — transport-only (only `holonovel/src/index.ts` may import the SDK) +
  domain (`core/`, `world/`, `rulesets.ts`, `generated/`) may not import
  `index.ts` + runtime may not import build-time (`holonovel/scripts/`,
  `scripts/`) or `spec/`. Mechanism if promoted: custom TS script (TypeScript
  compiler API, no new dependency) as a `[gate]` wired into `check:fast`. No
  demonstrated recurrence → record and close; reopen and promote to P2 if a
  cross-layer import is ever introduced.

- **Competitor-learned modular NPC-mind slices (L4)** (closed 2026-10-08,
  commit `fb861cf`): decompose the NPC `mind` object into named, toggleable
  context slices. Predicate: `spec/02-requirements.md:1586-1587` (REQ-075f)
  defines `mind` as a flat `directive`/`private_journal`/`auto_play` triple.
  The monolithic form has no demonstrated failure, and the rpg-mcp comparison
  (server-bound-LLM prompt slices) conflicts with the local/offline design
  (REQ-504). No roadmap entry. Record and close; reopen only if a concrete
  per-NPC context-assembly need is demonstrated.

- **BD-9 retrieval-contract documentation (closed 2026-10-03):** heading-anchored
  chunking and hybrid retrieval are already satisfied by REQ-315a's full-heading
  index; no demonstrated failure, no action.



- **Guard-before-fix sequencing for single-source-a-gate plans** (closed
  2026-09-28): the Publish-Server recurrence guard (`scripts/check-workflows.ts`)
  was authored after the workflow fix, so its red dry-run had to be reproduced
  with a scoped `git stash`. A `plan-review` skill edit to order guard-before-fix
  was declined — one occurrence, no demonstrated recurrence. Record and close;
  reopen if a plan again reviews a fix whose guard step is authored after it.

- **Push-pipeline B4 — consolidate the step-5b Spec Update re-check** (closed
  2026-09-27): the pipeline's step 5b re-invokes `spec-delta` (~0.4 s) after
  step 5's generator already wrote the dated entry. That backstop is the
  Appendix V.4 guard against a hand-edited `**Spec hash:**` line; the saving
  does not justify weakening it. Record and close; reopen only if the backstop
  is shown reducible without loss.

- **Changed-REQ gap-audit gate (AAR follow-through G3)** (closed 2026-09-27):
  declined. A "changed REQ must carry a non-comment citation" predicate collides
  with the repo's comment-citation convention (78 bucket-C REQs are comment-only
  by design) and would over-flag; the report-only `compare-spec-code --dedicated`
  signal covers the class.
- **Deployed semantic evidence check (AAR follow-through G4)** (closed
  2026-09-27): push-pipeline step 9b already gates the deploy on implementation
  fingerprints (REQ-418); a deployed semantic check would require `--server-dir`
  plumbing in `compare-spec-code` to surface a report-only signal with no gate
  value. Reopen if a deployed-only conformance gap is demonstrated.
- **Spec-review 2026-09-27 SR-9 (passive-voice proofreading warnings)** (closed
  2026-09-27): 158 proofreading warnings, concentrated in §5.25–§5.33
  belief/identity REQs. Appendix M frames proofreading flags as pointers, not
  defects ("a flag is a pointer, not a verdict"); no demonstrated failure.
  Record and close; targeted rewrites are a future Could.

- **AAR follow-through deferred automation (E5, E6)** (closed 2026-09-27,
  intended-no-op): E5 (tool-action registry) has no canonical registry to check
  against and its target class — two contracts owning one action — is already
  covered by `scripts/action-conflicts.ts`; E6 (reading-guide coverage) is
  vacuous because the §5 section map is the canonical index and
  `checkSectionIndexCompleteness` already gates it.

- **Pipeline step-4 "full Build workflow required" flag** (`scripts/push-pipeline.sh
  --dry-run`, 2026-09-26): the step-4 message is REQ-314 rebuild-scoping output, not
  the REQ-394 pending-update block. The gate correctly permitted publication — the
  REQ-394 pending condition is a non-patch delta with *unchanged* fingerprints, and
  all five components had advanced. The confusing output came from the machine
  baseline (`.holonovel-state/pipeline-fingerprints.json`, `spec_hash 0a444e3b…`)
  lagging the hand-edited `**Spec hash:**` line in `holonovel/DECISIONS.md`
  (`88030ebd…`, commit `83f405e`). REQ-394 requires classifying against a
  machine-recorded baseline, never a hand-edited value, so the divergence is
  expected; a real pipeline run rewrites the baseline and self-heals. No
  demonstrated gate failure; reopen only if a Minor/Major delta with unchanged
  fingerprints is observed to publish. **Superseded 2026-10-25** — the
  baseline-lag reading was right for that occurrence, but two adjacent
  predicates were confirmed on a later recurrence (the advisory branch exited 0
  after reconciling before invocation, and the REQ-313a/REQ-314b DECISIONS
  record was never written). See the Resolved entry for REQ-394a/T84e.
- **Config drift + comment-only-citation false-C** (superseded 2026-09-26): the
  prior Closed-P3 dispositions for "pre-existing config drift" and "SC-7
  comment-only source citations" are withdrawn. The config items are fixed or
  dispositioned and gated (B1); the SC-7 12-REQ sample understated the class —
  the full audit found seven false-C REQs whose only exercised test asserted
  nothing relevant. This is a methodology finding: nominal evidence (an ID
  inside a bundled test name) is not evidence. Closed by the prevention
  mechanisms above.
- **DECISIONS.md gate-classification table absent** (content-integration scan,
  2026-09-04): RESOLVED 2026-09-25 — DECISIONS.md carries the REQ-137a table
  enumerating all 34 tools, and REQ-137b badge-filtered `tools/list` is
  implemented (the SDK ListTools handler is wrapped in `src/index.ts`); T151
  asserts both the table coverage and the filtered lists.
- **Uncoupled behavioral configs** (integration review, 2026-09-04): RESOLVED
  2026-09-08 — the ten listed configs are now all coupled or reclassified
  (P55–P59 coupling rows; TTRPG_WORLD_PROMINENCE / TTRPG_NOVEL_PREVIEW_CHARS
  reclassified non-behavioral; TTRPG_CLIMAX_ACCELERATION and
  TTRPG_SYNTHESIS_AUTO_TRIGGER had already gained P1 / P47 rows). See Resolved.
- **REQ-373 (dynamic tool registration) intended gap** — terminal builder-scope
  non-goal. The reference `holonovel` build registers ruleset-derived tools
  statically by design; the MCP SDK's runtime-registration capability is
  acknowledged and deliberately unused (the 2026-09-25 correction established
  the limitation is build scope, not stack capability). Recorded in
  `holonovel/DECISIONS.md` (a dated build record; the historical Waiver (5)
  entry is left immutable), dispositioned in `scripts/validate.ts`
  `INTENDED_GAP_CITED_DISPOSITIONS`, and exercised by T424's waiver branch. No
  re-activation trigger.
- **Counting-surface drift** (2026-09-08 evaluation, F3): the three prior
  instances (§5 index drift, build-phase-map subsection count, AGENTS.md
  tool-surface drift) are Resolved and now mechanically enforced
  (`checkSectionIndexCompleteness`, phase-map consistency, T511). The remaining
  manual count checks in the AGENTS.md before-commit checklist stay documented
  discipline; no demonstrated failure. Reopen only on a demonstrated count
  drift that escapes the enforced checks.
- **Redo-stack snapshot validator guard** — no demonstrated recurrence beyond
  the two fixed tools; reopen if a later bug demonstrates the class.
- **§6.6 REQ→S-ID cross-check validator** — the register correctly surfaced
  the REQ-192 gap without it; reopen only on demonstrated miss.
- **"Audit the §6.6 table" open-ended audit** — superseded by the REQ-192
  mapping fix; no demonstrated failure.
- **B3 — `narrative_world_model/` directory naming** (terminology sweep,
  2026-09-07): the vendor directory's name reads as the spatial "World" layer
  but holds narrative Ruleset Wisdom content (§11.4). Renaming ripples through
  §11.4, REQ-244a, and T541 (MANIFEST path). Deferred; a §11.4 gloss would be
  the low-cost alternative if the name causes a demonstrated misread.
- **B4 — bare "Wisdom" shorthand in §7.7 tables** (terminology sweep,
  2026-09-07): P5–P11 and §7.7.1a narrative cells shorten "Ruleset Wisdom" to
  "Wisdom" while the archetype keeps the full name; Appendix S already guards
  the D&D-stat collision. Consistent and low-risk; a table legend note is the
  optional mitigation.
- **C — "persona" prose senses** (terminology sweep, 2026-09-07): §8 uses
  "persona archetype" for verifier personae and §4 uses "system persona", both
  outside Appendix R's implementation-surface scope. No demonstrated failure;
  a §8 pointer distinguishing verifier-persona from the deprecated runtime
  sense is the optional mitigation.

- **Canonical tool-name guard (P7, review 2026-09-26): no automated guard added.**
  `scripts/validate.ts` already emits `termDrift` warnings against the §4
  Terminology table (`scripts/validate.ts:457-466,606`); the only recurrence was
  the 2026-09-25 terminology sweep (commit `acfc069`), and no bare-tool-name
  drift has been demonstrated since. Per AGENTS.md P3 ("open-ended 'worth a
  guard' with no demonstrated recurrence → record-and-close"), no gate is added.
  Reopen on a demonstrated bare `manage_X` reference where the canonical
  `manage_X (action: …)` form is required.

- **Unmodeled module scenery (P3, closed 2026-09-29):** module prose names
  body/map/console/notes/rig/rec table/footlocker/incubator/sample logs that
  are not declared as things, so `examine`/`open` refuse them —
  `greta-base.md:35,41,47,61,67,71,73` vs `holonovel/src/world/parser.ts:340`.
  The `curious` persona surfaced it as designed; fixture scope, not a server
  fault. Record-and-close; model the nouns if a richer parse surface is wanted.

- **`unlock` then `open` two-step (P3, closed 2026-09-29):** an unlocked door
  still refuses passage until an explicit `open`; recovered one turn later —
  `holonovel/src/world/parser.ts:298-300`. Minor UX friction, no failure.
  Record-and-close.

- **Player spatial-resolution surface (P3, closed 2026-09-29):**
  `run_command (action: resolve)` is GM-gated; the Player route is
  `run_command (action: suggest)`. This is the recorded Player-parser contract,
  not a defect in the matrix scope. Record-and-close.

- **List actions return bare JSON arrays (P3, closed 2026-09-29):** some
  management `list` actions return a JSON array without an `[OK]` envelope
  (e.g. `manage_vow list`). Consistent with the JSON-payload contract;
  record-and-close.

- **Panic/stress mechanics never exercised (P3, closed 2026-09-29):** the
  Mothership horror module produced no panic checks or stress resolution in any
  run, so the resolve surface was unexercised. Coverage note, not a defect.
  Record-and-close.

- **Script-quality report-only classes and residual helper duplication**
  (closed 2026-10-02; superseded): resolved by the 2026-10-02 script audit
  above — C2/C3/C4 promoted to hard checks, C4 narrowed to REQ-header-shape,
  the harness duplicates extracted, and the one intentional `doAction`
  divergence baselined.

- **`scripts/fingerprint.ts` removal candidate (resolved 2026-10-21):** the
  manual implementation-fingerprint inspection CLI was removed and its
  reachability allowlist entry retired. The capability remains in
  `scripts/lib/fingerprints.ts` (REQ-313a–d) and is consumed by
  `scripts/update-server.ts`.

- **Competitive report item 9 — VTT interop (closed 2026-10-24):** Edition 2
  rated a Foundry/VTT export bridge P3. Holonovel already exports portable,
  inspectable campaign files (`manage_novel (action: export)`, `SECURITY.md`
  data-ownership section), and no user request or demonstrated failure
  depends on a VTT-native protocol. A bridge adds a version-coupled external
  dependency for an unproven requirement. Record and close; reopen if VTT
  round-trip demand is demonstrated or a competitor ships portable
  bidirectional interop that Holonovel cannot match with file export.

- **Competitive report item 10 — Discord/webhook delivery (closed
  2026-10-24):** Edition 2 rated external chat delivery P3. The in-protocol
  event surface already ships (REQ-433a/b `manage_diagnostics (action:
  subscribe)` over MCP notifications, T519); pushing the same events to a
  third-party chat service is a client/host concern, not a server contract,
  and no demonstrated need exists. Record and close; reopen if an operator
  requests a non-MCP delivery channel.

- **Competitive report §13 — competitor runtime bake-off (closed
  2026-10-24):** Edition 2 named a [RT] bake-off of rpg-mcp, Grimoire, and
  worldstate as its highest-value next action. It requires running
  third-party servers (network installs, credentials, model bindings) and no
  Holonovel defect depends on the result; the P3 triage bar is a demonstrated
  failure, not an open-ended audit. Record and close; reopen if a competitor
  capability is observed that Holonovel lacks and cannot cover.

- **Publication-retry misclassification — withdrawn (2026-10-31):** an earlier
  finding from the same session claimed that once an aborted run advances the
  fingerprint baseline, a retry sees `changedCount 0` against a `major`
  delta class, is blocked as a silent-stale publication by
  `scripts/update-server.ts:279`, and then overwrites the recorded delta via
  `writeNoneDelta`. Both claims are false: `scripts/update-server.ts:219` exits
  earlier when `storedHash === currentHash`. Verified live on 2026-10-31 — the
  retry printed "Spec unchanged — no update needed", exit 0, baseline
  unchanged. No code change; the baseline restoration performed during the
  remediation was unnecessary and harmless.

### 2026-12-28 convert/build remediation programme — residuals

- **R11 — deployed package data rebuild after Increment H (operator follow-up). Closed-P3 2026-12-28.** Predicate: the repository out-of-scope rule (`docs/plans/2026-12-27-convert-build-remediation-programme.md:53`) keeps deployed data directories outside git, and Increment H `de97dba6` leaves a legacy installed package loadable and flagged (`holonovel/src/rulesets.ts:351-360`, `holonovel/DECISIONS.md:148`) so the operator rebuilds through its emitter; no repository defect and no committed file needs change.
- **R12 — advisory naming/coherence polish. Closed-P3 2026-12-28.** Predicate: the residual is advisory only — `holonovel/scripts/test-tool-definitions.ts:375` T646 coherence proxies and the `tool-definitions-lint` gate pass on the programme tree (J verification, 2026-12-28); no demonstrated failure, so no change is scheduled.
- **R13 — retained wording/sanitizer cleanup. Closed-P3 2026-12-28.** Predicate: the clause-scoped negation detector in `holonovel/src/core/tdqs.ts:67-70` and the sanitizer helpers in `holonovel/src/core/server-helpers.ts:220-230` are covered by T645 (`holonovel/scripts/test-tool-definitions.ts:336`) and stay unchanged; wording cleanup is cosmetic with no demonstrated failure.

## Deferred-by-user

- **Audit remediation publication (AU-3) — deferred 2026-10-24:** the operator
  authorized execution with "execute plan, don't publish". The code and spec
  changes were committed; push and deploy verification remain pending operator
  authorization. Evidence: `spec-update-record --check` still reports the
  unpublished delta.

## Resolved — 2026-11-16 release hardening

### 2026-11-16 input contract and release-state honesty

Closed by `docs/plans/2026-11-16-release-hardening/` (P1 and P2 executed).

- **F1 — 22 actions accepted an absent required parameter and wrote a record
  keyed `undefined`. Resolved.** `REQUIRED_PARAMS` (`holonovel/src/core/param-contract.ts`)
  with the guard in `guardToolCall`; the sweep reports 0 silent accepts on this
  tree and 35 failures on the published 2026.11.8 build.
- **F2 — three actions returned raw exception text. Resolved.** `withSystemEnvelope`
  at registration plus the MCP seam returns `[ERROR] [SYSTEM]` with the detail on
  stderr only.
- **F3 — three resource projections could emit a nameless entry. Resolved.**
  `String(k)` at `lore://`, `server-notes://`, and `ui://lore/`.
- **F4 — `[MISSING_PARAM]` was specified and never emitted. Resolved.** The
  category is emitted with the parameter name and its expected format.
- **F5 — T177 asserted the opposite of its row. Resolved.** It now asserts
  `[MISSING_PARAM]`; the `[AMBIGUOUS]` half is amended to the REQ-196e prompt.
- **F6 — `status` presented a dry run as a publish. Resolved.** `dry_run` /
  `stopped_at` on the record, rendered by `describePublishRun`.
- **F7 — two moderate `hono` advisories had no disposition. Resolved** by
  recording non-reachability in `SECURITY.md`; the next SDK bump clears them.
- **F8 — a register section pointed at rows that were gone. Resolved.** The
  section records the loss and points at the roadmap item.
- **F11 — container image unverified locally. Accepted risk**, recorded in
  `docs/publish-pipeline.md`.
- **F12 — the plan over-scoped P3-T1. Resolved** by the bounded execution:
  four contract mutants with controls bound to production evaluators (8 → 12 scored, catch rate 1).
- **F9 — the mutation sample was too small. Resolved 2026-11-18.** The audit now publishes a
  stratified rate over 35 seeded cases (lens 5, GM lane 2, harness invariant 3, contract
  evaluator 25), all caught, `controls=35/35`, Wilson 95% `[0.9011, 1.0000]` (width 0.0989);
  both former judgment lanes are computed and `JUDGMENT_GM_LANES` is deleted. Breadth closed
  2026-11-28: the lens stratum is 22 of 52 across the eight deterministic lenses with two or more
  branches each, no lens mutant is `ORACLE_DERIVED`, lens Wilson 95% `[0.8513, 1.0000]` (width
  0.1487), and `under-powered` now appears only below 22 cases or above width 0.15.
- **F10 — §10 independent verification never run. Resolved 2026-11-25.** Report:
  `spec/audit/independent-verification-2026-11-25.md`; verdict NOT VERIFIED; operator score
  0.9652 (PASS band, four completeness gaps). Follow-ups scheduled on ROADMAP.md.

## Resolved — 2026-11-17 REQ evidence linkage closed

- **F-EL-1 — the linkage queue could not converge row by row. Resolved 2026-11-17.**
  Predicate that failed: the residue predicate is T-ID-scoped
  (`scripts/lib/req-checks.ts:886-889`), and after nine chunks the remaining 47 rows were
  live-server drills, builder build-time procedures, Pattern Buffer coverage rows, operator
  obligations, and one specification contradiction — none assertable from a committed artifact
  except `T253`. A tenth chunk would have closed at most one row and left the item open on the
  same terms. Resolved by asserting `T253` (REQ-211c's evidence-record field contract, now
  `checkEvidenceRecordContract`), reconciling `T87`'s Appendix F row with REQ-100a's no-threshold
  rule, and ratifying the other 46 rows in `spec/audit/evidence-linkage-baseline.json` — one
  reviewed disposition class (`server-drill` 14, `build-time` 22, `pattern-buffer-gap` 6,
  `operator` 4) and one evidence string per row, each produced by a P1 probe recorded in
  `docs/plans/2026-11-17-roadmap-drain-11/dispositions.md`.
- **F-EL-2 — the check is now a ratchet, not a waiver list. Resolved 2026-11-17.** Predicate:
  `validate` counted every linkage finding into `warnings` rather than
  `errors`, so a new gap never failed the build. The check now fails on any unbaselined finding,
  any stale entry, any duplicate key, any unknown disposition class, an empty evidence string, a
  `classes` header that drifts from `LINKAGE_CLASSES`, a missing baseline file, and any verdict
  other than `automated-unexercised` (which no baseline may suppress). Negative probes for each
  path are recorded in the increment's AAR.

## Resolved — 2026-11-17 anchor repair: identity resolution and a declared offset

- **F-AN-1 — `fix-anchors` bound stale anchors to nearby wrong lines. Resolved 2026-11-17.**
  Predicate that failed: `resolveAnchorLine` returned the nearest candidate inside a ±40-line
  window (`scripts/lib/anchor-resolver.ts`, pre-fix `:53-68`), and the writer treated a recorded
  line that merely contained the symbol as current (`scripts/refresh-predicates.ts`, pre-fix
  `:140`, a substring test). After the stage-1 block move, eight anchors resolved to a nearby
  wrong occurrence and then self-validated, so `check-anchors` reported `predicates current`.
  Measured on the corpus: 39 anchors, 34 of them naming a symbol carried on more than one code
  line (`err` 378 candidates, `registerResource` 66, `recap` 44, `prompt` 40), so proximity was
  not a discriminator. Resolved by deleting the window and the nearest-wins branch, tightening
  the carrying-line test to a code-line whole word, refusing any stale anchor whose symbol has
  several candidate lines, adding `--offset <n> --path <p> [--from-line <n>]` as the declared
  repair with pre-write and post-write verification, and gating the `--repath` fallback on the
  recorded file carrying no candidate line. Negative probes for the wrong-nearest, substring,
  offset-miss and empty-selection paths are recorded in `docs/plans/2026-11-17-anchor-repair-gap/probe.md`;
  the suite is 44 assertions (`test:anchor-tooling`).
- **F-AN-2 — the declaration is the evidence, not the line number. Resolved 2026-11-17.**
  Predicate: an anchor records `path:line#symbol` and no content fingerprint, so no resolver can
  prove that a carrying line is the *intended* one. The tool therefore states the limit instead of
  hiding it: `--offset` applies only where the declared number lands on a carrying line, a
  coincidentally-carried line still self-validates, and the increment claims only the class "the
  recorded line no longer carries the symbol". A content-hash anchor argument was considered and
  rejected in the plan's D2 (39 call sites plus a re-blessing path for every legitimate edit).

## Resolved — 2026-11-28 G0b MCP conformance

- **F-IV-2 — handshake and resource conformance. Resolved 2026-11-28.**
  `initialize` advertised `listChanged` for tools, resources, and prompts;
  `ui://` was listed to a client that never negotiated the MCP Apps extension;
  resource entries carried no media type and many no title; `resources/read`
  returned a bare JSON object with no source header; and `run_workflow`
  declared no `intent` argument. The capability merge now advertises exactly
  the implemented blocks (`holonovel/src/index.ts:16663`), both list surfaces
  type every entry and hide `ui://` until `appsNegotiated()`, every
  non-`ui://` read renders Markdown with a source header
  (`holonovel/src/core/resource-markdown.ts:15`), the structured payload
  remains available at `?format=json` (REQ-425a), and `run_workflow` requires
  its `intent` argument. Predicate:
  `npm --prefix holonovel run test:conformance` passes every `T184/*` case
  against the Appendix W.1 fixture (REQ-022b, REQ-426c, REQ-015, REQ-023b,
  REQ-149).

## Resolved — 2026-11-28 campaign-less store audit carve-out

- **F-CTX-1 — a roster-only or codex-only creation leaves no audit record. Resolved 2026-11-28.**
  REQ-040a now names the carve-out: a roster or codex mutation made with no active
  Novel is not recorded in `audit://novel`, and the entry carries its own provenance
  (`created_at`/`created_by` on the roster, `imported_at`/`codex_modified_at` on the
  codex). The sentence is scoped to the campaign-less path; `roster_remove` with an
  active Novel still audits (`holonovel/src/index.ts:5582`). Predicate: `audit()`
  appends only when `state.activeNovel` is set (`holonovel/src/index.ts:2963`), while
  `createRosterEntity` records the creating badge (`holonovel/src/core/state.ts:3205`).
  T800 exercises both campaign-less creates and asserts the persisted provenance and
  the absent Novel directory.

## Resolved — 2026-11-28 ruleset fixture emitter

- **F-BNX-3 — the normative build-time ruleset path-list variable has no
  consumer. Resolved 2026-11-28.** Predicate:
  `grep -rn "TTRPG_RULE[S]ET\b" spec holonovel.md holonovel/src
  holonovel/scripts scripts` is empty, while `holonovel/src/index.ts:2238` reads
  the installed-slug list and `scripts/build-ruleset.ts:150-200` parses
  `<slug>=<path>`. §7.6 no longer declares the variable, and B.1/N.1 name
  `build-ruleset` as the build intake (REQ-395a, REQ-389a, REQ-390).

## Resolved — 2026-11-28 ruleset creation workflow and fixtures

- **F-BNX-1 — fixture emitters exist for Appendix B but not N or X. Resolved
  2026-11-28.** Predicate: `scripts/ruleset-builds/captain-proton/build-package.mjs`
  and `scripts/ruleset-builds/court-intrigue/build-package.mjs` now exist beside
  the B emitter and the shared kit, `check-fixture-emitter` reports
  `PASS: 4 emitted package(s) current`, and the declared `create` kind
  (`holonovel/src/rulesets.ts`) replays `create_delver`/`create_hero`/
  `create_courtier` with their own decision ids (REQ-042g).
- **F-BNX-2 — Appendix X has no X.3 transcript. Resolved 2026-11-28.**
  Predicate: `grep -n "### X.3" spec/appendices-fixtures.md` now returns
  `### X.3 Golden transcript`, and `test:golden-replay --fixture x` reports
  `18/0/1` with one `[ruleset-vocabulary]` condition (REQ-277, REQ-043).

## Resolved — 2026-11-29 unpushed-delta review

Closed by `docs/plans/2026-11-29-unpushed-delta-review-i5/`.

- **F-UD-S1/S2/S3/S5, CR-1, CR-3, TR-2 — the ruleset-creation contract was
  underspecified and the persisted entry omitted the chosen boon. Resolved
  2026-11-29.** Predicate: REQ-042h now names `id_prefix`, step-order overwrite,
  the static overlay, label-only persistence, the global-roster staging, and
  malformed-declaration refusal (`spec/02-requirements.md:1126`); the drain
  writes label-only answers into `stats` (`holonovel/src/index.ts:15505-15516`),
  rejects malformed declarations (`:15437-15444`), and T801 reads `roster.json`
  to assert the persisted boon, the static stat, the later-grant winner, and the
  malformed refusal (`holonovel/scripts/test-workflow.ts:526-565`).
- **F-UD-S4, TR-3 — `created_by` had no named value. Resolved 2026-11-29.**
  Predicate: REQ-040a now says the campaign-less roster entry carries
  `created_by` (`none`) (`spec/02-requirements.md:1506`), matching T800's
  assertion (`holonovel/scripts/test-context.ts:267`).
- **CR-2 — the chosen boon was rendered but not persisted. Resolved
  2026-11-29.** Predicate: the label-only answer is written under the title-cased
  step id (`holonovel/src/index.ts:15505-15516`) and T801 reads it back from
  `roster.json` (`holonovel/scripts/test-workflow.ts:526-533`).
- **TR-1 — a dated close could commit a stale CalVer. Resolved 2026-11-29.**
  Predicate: `version-bump` accepts the pending `--date` and
  `session-close` invokes it before the fast gate (`scripts/session-close.ts:390-404`);
  the CalVer is `2026.11.29` and `test:all` 60/60.
- **CR-0 — the I0 dated entry left the CalVer at 2026.11.28. Resolved
  2026-11-29 by `8f9dc1c`.** Predicate: `test:all` T493 passes at
  `2026.11.29`.
- **F-UD-S6, CR-4, CR-5, TR-4, A-1 — the review's minor edits. Resolved
  2026-11-29.** Predicate: the new REQ headers are separated, the `state.ts`
  imports are split, the `run_workflow` intent is reduced to one line
  (`holonovel/src/core/prompt-composition.ts:123-133`), and the runbook reflects
  the completed batch and the `--increment` note.
- **F-UD-A4 — derived-surface plan omissions were recorded as P3, but the class
  recurred.** Task 41's AAR F3 and task 38 v3 §4.4 closed the omission as P3;
  task 30, task 38 v1, task 41, and the I5 plan then repeated it. By the P2
  definition (an improvement preventing a demonstrated failure), the class is
  P2, not P3. Resolved 2026-11-29 by I6: `scripts/check-plan-blast-radius.ts`
  applies the derived-surface rules, the planner/reviewer prompts require the
  check, and `test:plan-blast-radius` is a fast/full gate. Predicate:
  `npm run check-plan-blast-radius -- --all --since 2026-11-28` reports the
  known omissions and no clean plan; the self-test is 7/7.

- **CR-1 — ruleset-derived tools served input schemas with no parameter
  description or declared default. Resolved 2026-11-29.** Predicate:
  `jsonSchemaToZod` now applies `.describe()` after the optional wrap and
  forwards a declared default to optional properties only
  (`holonovel/src/tools/ruleset-surface.ts:64`); T801 asserts the served
  description in `holonovel/scripts/test-workflow.ts`.
- **CR-2 — three NPC switches were documented as `true` but required `on`.
  Resolved 2026-11-29.** Predicate: the readers route through
  `configBool` (`holonovel/src/index.ts:445-448`), and the §7.6 rows document
  `on`/`true` (`spec/04-runtime.md`), matching REQ-339's `=on` form.
- **CR-3 — `off`/`no`/`0` were ignored on default-on switches. Resolved
  2026-11-29.** Predicate: `configBool` in `holonovel/src/core/config.ts`
  accepts both spelling families for thirteen sites; the CFG cases in
  `holonovel/scripts/test-limits.ts` assert `TTRPG_AUTO_RECORD=off` disables.
- **CR-5 — non-numeric input silently disabled the ruling cap and budgets.
  Resolved 2026-11-29.** Predicate: `configInt`/`configNumber` guard the cap
  (`holonovel/src/index.ts:13149`) and both budgets
  (`holonovel/src/rulesets.ts:315,320`), keeping the documented default.
- **CR-6 — `holonovel/AGENTS.md` carried a duplicated sentence and stale
  resource/template counts. Resolved 2026-11-29.** Predicate: the duplicate is
  removed and the pinned counts are replaced by a pointer to
  `spec_health.resource_count`; the live counts are 46 resources and 20
  templates.
- **CR-7 — the README claimed every switch is inert by default. Resolved
  2026-11-29.** Predicate: `holonovel/README.md` now states the accepted
  spellings, lists the six default-on switches, and points at the §7.6 table.
- **CR-10 — an absent `name` produced a duplicate character name. Resolved
  2026-11-29.** Predicate: `declaredCreateWorkflow` refuses with
  `[MISSING_PARAM]` (`holonovel/src/index.ts:15443-15446`); T801 asserts the
  refusal. A numbered default was rejected because REQ-042g's body measures 767
  of its 800-byte cap, leaving no room to state the contract.
- **CR-11 — T423 asserted a `spec_health` field no code emits. Resolved
  2026-11-29.** Predicate: the row no longer names
  `supplementary_confidence_warnings` and keeps the `[LOW]` assertion that is
  real (`holonovel/src/index.ts:13285`, REQ-264a); the floor is builder-side per
  `holonovel/DECISIONS.md:3553`.
- **CR-9 — package tools return the raw SDK validation error, not the host
  envelope. Closed-P3 2026-11-29.** Predicate: cosmetic only; wrapping the call
  handler would disturb the transport seam stabilised by the index split. No
  demonstrated user-facing failure.
- **CR-4 — three configuration variables are never read by the server.
  Closed-P3 2026-11-29.** Predicate: they are already disposed as builder-side
  or optional in `holonovel/DECISIONS.md` ("Intended-gap configuration
  dispositions"); no defect.
- **CR-8 — `src/tools/context.ts` was said to read `TTRPG_*` directly.
  Closed-P3 2026-11-29.** Predicate: the module carries the reader as a typed
  port (`holonovel/src/tools/context.ts:54`), which the port signature
  documents correctly.
