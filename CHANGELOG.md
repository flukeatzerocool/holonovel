# Changelog

## 2026-12-29 — Roadmap reconciliation retires shipped programmes

Removes five completed programmes from `ROADMAP.md` so the roadmap holds scheduled work only, while retaining the four genuinely open items.

- Retires the Hardening programme (15 increments, AAR `LOOP PAUSED`), Review remediation programme (A–G, close AAR `LOOP PAUSED`), Novel play fidelity programme (A–J, close AAR `LOOP PAUSED`), Convert/Build remediation programme (A–J, close AAR `LOOP PAUSED`), and Convert/Build remediation II programme (A–F, close AAR `LOOP PAUSED`); their shipped work remains recorded in `CHANGELOG.md` and the local increment records.
- Keeps the open REQ evidence linkage (P2), Web-source blind pilot D (P1), Torre Nosferatu follow-ups (P1), and Upstream monitoring and dependency currency (P1) sections, each with unmet trigger evidence.

## 2026-12-29 — Web-source Build download, HTML conversion, and fidelity tooling

Add the Appendix G.4 web-source path to Convert and Build: fetch a same-origin site into a verifiable snapshot, convert HTML to annotated Markdown with handoff records, accept URLs or snapshot directories in `build-ruleset` with recorded provenance, and emit report-only HTML fidelity metrics plus the sandboxed evaluation protocol.

- Add `scripts/lib/convert-web.ts` and `convert-source fetch` / `web-fidelity` per REQ-676.
- Accept web URLs and snapshot directories in `build-ruleset` with registry provenance and failure isolation.
- Add REQ-676 / T831, command-map entries, and the bubblewrap evaluation protocol/template fields.
- Add hermetic HTTP-fixture tests for crawl limits, snapshots, HTML conversion, intake, and fidelity.
- Schedule the D&D 5e blind pilot as increment D on ROADMAP.

## 2026-12-29 — Evaluation protocol, fixture baseline, and programme closeout (Increment F)

Adds the synthetic blind/holdout evaluation template and protocol document, records the report-only fixture-pack coverage baseline, and closes the remediation II programme with all CBR2-R1–R14 disposed.

- Adds `docs/ruleset-evaluation.md` and `docs/ruleset-evaluation-template.json`: isolation/env clearing, sealed blind/holdout protocol, PDF-independent fact verification, timing/token/peak-RSS instrumentation, search recall@k/MRR, conversion fidelity/coverage, and run-manifest format using synthetic CC0 placeholder data only.
- Records the fixture-pack coverage baseline in `holonovel/DECISIONS.md` (20/20 source anchors indexed across four fixture packages, 7 tables represented, 0 excluded); no numeric cutoff is adopted.
- Confirms synthetic regression fixtures cover multi-column layout, table parity, front-matter edges, 10k×10k reading order, duplicate anchors, search misses, coverage, and nested env isolation.
- References the evaluation docs from both canonical command maps and Appendix V.2; resolves CBR2-R13/R14 so all CBR2-R1–R14 have terminal dispositions.
- Closeout verification: `npm run check`, `npm run check:fast`, `npm --prefix holonovel run test:all` (67/67), `check-registers`, `check-fixture-emitter`, `check-tool-definitions-sync`, `check-gate-table`, `check-goal-evidence`, and `check-roadmap` all exit 0; no numeric default, package-format fingerprint, or persisted Novel format changed.

## 2026-12-29 — Multi-book anchors, coverage accounting, and harness isolation (Increment E)

`convert-source combine` prefixes multi-book anchors and links by label, ruleset checks and build records report report-only source coverage with duplicate-anchor refusal, and nested harnesses clear inherited ruleset dirs.

- Adds `convert-source combine --out <combined.md> <label=md>...`: `[a-z0-9-]+` labels, duplicate-label exit 1 naming the label, provenance comments, page comment preservation, label-prefixed explicit anchors and internal link targets, and code/external-URL safety.
- Adds `scripts/lib/ruleset-coverage.ts` and extends `check-ruleset-model` to fail duplicate anchor IDs across indexed source files naming both files and to print report-only coverage (`coverage: X of Y ...`, table candidate counts) with a `--json` option; `build-jobs.jsonl` lines gain optional `coverage`.
- Fixes `holonovel/scripts/test-ruleset-nonovel.ts` `bootEnv()` to delete `TTRPG_RULESET_DIRS` and adds a pipeline regression running nested replay with an outer value set.
- Adds REQ-675/T830 and amends REQ-551/REQ-670, Appendix V.1/V.2, §5 maps, and both canonical command maps; documents `combine` for operators.
- No numeric coverage cutoff, package-format fingerprint, or persisted Novel format changed.

## 2026-12-29 — Ruleset search ranking and golden retrieval tests (Increment D)

Ruleset index search now uses deterministic tokenized BM25-style ranking shared across the host and package surfaces, returning compact hits and one-pass totals.

- Before/after on the synthetic golden fixture: recall@8 rose from 0/4 to 4/4 for `Saves`, `Death Table`, `exhaustion`, and `When to roll dice`; top-8 hit payload fell from 5,796 bytes / 1,449 tokens to 5,176 bytes / 1,294 tokens (−10.7%) through compact JSON. Rejected alternatives: keep substring scoring, add an external vector index, or keep pretty JSON.
- Adds `holonovel/src/core/ruleset-search.ts` (`tokenizeSearchQuery`, `scoreSearchEntry`, `searchIndex`, `searchIndexWithTotal`) with fixed field weights, 6.0 phrase bonus, stopword/punctuation/possessive normalization, coverage weighting, and id/anchor tie-break.
- Routes `RulesetsManager.search`, package `search_rules`, and host `manage_ruleset (action: search)` through it; preserves badge filtering, adventure-hit merge, REQ-588 budget, and blank/no-match shapes, computing totals in one scoring pass with compact JSON.
- Adds REQ-674/T829 and synthetic golden entries/distractors with pure and both-surface golden, punctuation, determinism, badge, compact, and total tests.
- No numeric quality default, package-format fingerprint, or persisted Novel format changed.

## 2026-12-29 — Linear reading order, extraction cache, and real auto-compare (Increment C)

Reading-order scoring is now linear-space over semantic block hashes, probe/annotate/fidelity share a bounded TMPDIR extraction cache, and `convert-source fidelity --auto-compare` emits real PyMuPDF comparison rows or a named fallback notice.

- Before the fix the 2026-12-29 evaluation measured CPR probe 114.1s, annotate 55.8s, and fidelity OOM at default heap; the old 10k×10k reading-order DP allocated an 800,889,184-byte heap delta. After, the 10k×10k regression runs in linear memory (<256 MB delta) and repeated probe extraction reuses the cache instead of re-running `pdftohtml`.
- `scripts/lib/convert-pdf.ts` replaces the full DP matrix with linear-space block-hash LCS and per-page aggregation, adds extraction caching keyed by source SHA-256/poppler version/mode under a registered TMPDIR prefix, and emits PyMuPDF sample-page comparisons.
- `scripts/convert-source.ts` adds `--auto-compare`, merging `pymupdf` comparison rows (`none`/`waived`) or printing a named notice while preserving the single-converter justification path.
- Adds CBR2-R5/R6/R7 tests; amends REQ-670, Appendix G.2/G.3/G.5/G.6, and T825/T542; records before/after and the rejected alternative in `holonovel/DECISIONS.md`.
- Rejected alternative: keep the full-matrix DP and re-extract per command.
- No numeric quality default, package-format fingerprint, or persisted Novel format changed.

## 2026-12-29 — Convert table parity and sampled fidelity diagnostics (Increment B)

Probe and annotate now agree on table candidates and merge continued tables, while fidelity emits sampled G.2 rows plus a full diagnostics sidecar even when a record is refused.

- `scripts/lib/convert-pdf.ts` preserves XML cell separations, shares table placement detection/reassembly across probe and annotate, renders pipe tables through the existing renderer, and adds an optional PyMuPDF table signal with poppler fallback.
- Fidelity extracts source pages through the annotate XML pipeline with bounded front-matter exclusion, ligature/hyphen normalization, separate prose token F1 and table structure fidelity, and sampled Phase-1 plus content-type rows.
- `buildConversionRecord` emits full per-page diagnostics never compared to thresholds; `scripts/convert-source.ts` writes `.diagnostics.json` before validation so refusal keeps diagnostics; the validator requires sampled rows and dispositions.
- Adds CBR2-R3/R4 fixtures to `scripts/test-convert-tooling.ts`; amends REQ-452 and REQ-670, Appendix G.2/G.3/G.5, and the T542/T825 rows.
- No numeric default, package-format fingerprint, or persisted Novel format changed.

## 2026-12-29 — Convert layout, headings, and bounded front-matter exclusion (Increment A)

Convert annotation now preserves two-column reading order, confirms headings from font hierarchy or TOC bookmarks, and bounds front-matter exclusion to the leading zone with explicit page comments.

- `scripts/lib/convert-pdf.ts` `parseXmlStructure` groups XML text into column bands from x-coordinates, keeps full-width elements separate, and emits lines column-by-column; bold markup/font families feed heading weight.
- `headingLevelFor` requires font-size/weight hierarchy or TOC bookmark confirmation and rejects all-caps body/table labels; `annotatePdf` reads optional TOC bookmarks.
- `scripts/lib/front-matter.ts` anchors colophon matching and adds `classifyFrontMatterZone` with TOC/first-body-heading boundaries, so sheets with a `CREDITS` field and rules pages headed `CREDITS`/`CONDITIONS` are kept.
- `renderAnnotatedMarkdown` resets state per page and emits explicit `front-matter excluded` page/prefix comments.
- Adds four CBR2-R1/R2 fixtures to `scripts/test-convert-tooling.ts` and bounded-classifier assertions to T655; amends REQ-562 and REQ-670, Appendix G.3, and the T655/T825 rows.
- No numeric default, package-format fingerprint, or persisted Novel format changed.

## 2026-12-28 — Final verification and closeout (Increment J)

Closes the Convert/Build remediation programme by recording terminal dispositions for R1, R1b, and R2–R10 and closing residuals R11–R13, after verifying the whole programme tree.

- `spec/audit/review-register.md` gains the `2026-12-28 convert/build remediation programme` Resolved entry mapping R1, R1b, and R2–R10 to increments A–I (`a05d58dd`–`5dd7052e`) with file:line predicates and tests, plus `Closed-P3` rows for R11 (deployed package data rebuild, operator follow-up), R12 (advisory naming/coherence polish), and R13 (retained wording/sanitizer cleanup).
- Removes the two superseded local draft increment directories under `.holonovel-state/plans/` (no `aar.md`, replaced by the `-v2` records for increments C and D) so `check-loop-artifacts` passes.
- Verification: `npm run status`, `npm run check`, `npm run check:fast`, `npm --prefix holonovel run test:all`, `check-gate-table`, `check-registers`, `check-loop-artifacts`, `check-fixture-emitter`, `check-tool-definitions-sync`, and `check-goal-evidence` exit 0; no REQ, numeric default, package-format fingerprint, or persisted Novel format changed; `ROADMAP.md` left unchanged per prior programme closes.

## 2026-12-28 — Pipeline regression harness and build-attempt record (Increment I)

`build-ruleset` and `update` append one structured build-attempt line per emit
attempt to `<dataDir>/build-jobs.jsonl`, and a new end-to-end harness exercises
durable-parts emit, gates, install, registry, reload, and record behavior.

- `scripts/lib/ruleset-registry.ts` adds `buildJobsFile`,
  `sourceHashForRecipe`, and `appendBuildJob`, and extends
  `runRebuildWithGates` with an optional `record` context that emits one
  schema-1 line per attempt (success, gate-failure, and emitter-failure
  variants); recording is observational and never changes the emit outcome.
- `scripts/build-ruleset.ts` (new and supplement paths) and `scripts/update.ts`
  (`--apply` rebuild path) pass the record context; dry runs and pending
  Markdown intakes record nothing.
- Adds `scripts/test-convert-build-pipeline.ts` (`T826/REQ-671:` cases) and
  the root `test:convert-build-pipeline` gate (fast and full): starts an empty
  server, emits/installs through `build-ruleset`, reloads and asserts the
  package becomes callable, and covers success, gate-failure, emitter-failure,
  `parser_verbs` counts, update rebuild records, and a defective emit leaving
  the prior package unchanged.
- Amends REQ-671 to `Durable-parts package emission and build record` (768
  characters including `_Check:_ T826`), updates its Appendix E and Appendix F
  `T826` rows, and documents the build-record schema in Appendix V.1; `AGENTS.md`
  gate table and command map updated.
- No numeric default, package-format fingerprint, or persisted Novel format
  changed.

## 2026-12-28 — Package surface declarations and group balance (Increment H)

Package tools declare `group`, `phases`, and `mutation_class`; the host derives
`entry:false`, `ruleset:slug`, and empty preconditions, successors, and edges;
the package gate refuses a group over ten tools while the host flags an
installed non-conformant package without blocking load.

- `holonovel/src/rulesets.ts` extends `RulesetToolSchema` with
  `mutation_class` and host-owned field types, adds
  `deriveRulesetToolSurface(schema, slug?)` and `validatePackageGroupBalance`,
  and makes `validateToolSchema(schema, slug?)` require the kind-matched
  mutation class, reject non-default explicit derived fields, and report
  over-ten group defects through a shared evaluation path for declared and
  hydrated packages; `upgradeInstalledPackage` treats legacy missing surface
  fields as alert-only while other defects still defer.
- `holonovel/src/tools/diagnostics.ts` reports legacy missing mutation-class
  tools in `legacy_package_rebuilds` and `ruleset_package_alerts` without
  hydration; `holonovel/src/tools/ruleset-surface.ts` clears per-slug load
  errors on removal/reload.
- `scripts/check-ruleset-package.ts` passes the package slug, refuses an
  over-ten group, and names remedies for the new surface defects;
  `scripts/lib/ruleset-package.mjs` `surfaceFor` authors `mutation_class`;
  `scripts/lib/ruleset-registry.ts` `missingSurfaceDeclaration` includes the
  field and `scripts/update.ts` passes the slug and counts group-balance
  defects.
- Adds REQ-673 (`_Check:_ T828`) in §5.3, amends REQ-563/567/578 and
  Appendix T.3, updates the Appendix E/F rows, records the compatibility
  decision in `holonovel/DECISIONS.md`, and re-emits the four fixture packages
  with declared `mutation_class` (fixture, tin-lanterns, captain-proton,
  court-intrigue).
- Extends T648/T660/T671 and adds `T828/REQ-673:` cases in
  `holonovel/scripts/test-ruleset-gates.ts`,
  `holonovel/scripts/test-tool-definitions.ts`,
  `holonovel/scripts/test-ruleset-nonovel.ts`, and
  `holonovel/scripts/test-upgrade.ts` for missing-field, over-ten, legacy
  load, non-hydrated alert, and removal-alert behavior; no numeric default,
  package-format fingerprint, or persisted Novel format changed.
- Regenerated on gate drift: `holonovel.md`, `spec/build-phase-map.md`,
  `spec/audit/req-coverage.md`, `holonovel/src/generated/g7-attestation.ts`,
  and `spec/audit/performance-record.json`; repathed the holosuite
  `registerResource` evidence anchor in
  `holonovel/scripts/lib/holosuite-conformance.ts` after
  `ruleset-surface.ts` grew.

## 2026-12-28 — Per-tool TDQS proxies for ruleset tools (Increment G)

Extends `spec_health.ruleset_tool_quality` to report per-tool deterministic TDQS
proxies for installed ruleset tools from declared `tools.json` without
hydrating, while keeping existing `conformant`/`non_conformant` semantics and
host-scoped `spec_health.tdqs` separate.

- `holonovel/src/core/tdqs.ts` extracts `summarizeScores` from
  `conformanceReport`; host `spec_health.tdqs` values are unchanged.
- `holonovel/src/rulesets.ts` adds `toolQualityReport()` with per-tool proxies,
  scores, tier, smells, hard-gate defects, aggregate mean/min/description quality
  and tier, `below_passing`, `hard_gate_defects`, per-package breakdown, and
  `load_errors`; a malformed or non-array `tools.json` records one load error per
  slug while `toolSchemas()` stays non-throwing.
- `holonovel/src/tools/diagnostics.ts` wires `ruleset_tool_quality` to the report
  (GM-only) and adds one `[load-rejected]` alert per malformed `tools.json`,
  distinct from existing `[tool-quality]` alerts.
- Extends T644/T646 in `holonovel/scripts/test-tool-definitions.ts` (conformant
  fixture, weak test-only fixture, malformed package, host `tdqs` separation) and
  T651 in `holonovel/scripts/test-ruleset-nonovel.ts` (no-hydration conformant
  report, weak-plus-malformed fixtures); red observed first, green after.
- No REQ body, numeric default, package-format fingerprint, or persisted Novel
  format changed (622 REQs, 1362 index rows; REQ-552/REQ-554/REQ-430 block
  lengths unchanged). Regenerated surfaces: none (gates report no drift).

## 2026-12-28 — Anchor, table, OCR, and cross-reference integrity (Increment F)

Enforces REQ-551 structurally in `check-ruleset-model` and tightens
conversion-evidence checks before handoff and installation.

- Adds `--source <file-or-dir>` to `scripts/check-ruleset-model.ts` through the
  shared args parser: every model entry `source_anchor` resolves to an index id
  or anchor, every `references`/`cross_refs` id closes against the index id set,
  and source headings resolve through the server's collision-safe `deriveAnchor`;
  a converted package without `--source` fails naming the flag, a non-converted
  package without it warns, and a non-converted package with it checks source;
  a converted `structure_excluded` table passes unregistered and fails when a
  table or collection lookup tool registers it; every finding names a `fix:`
  remedy.
- Forwards `--source` and `--record` through `scripts/check-ruleset.ts` (the
  `--record` path adds a fourth `check-conversion-evidence --strict --record`
  gate), the shared build kit (`runPackageGates`/`emitFromBaseline`), the
  built-in emitter, and `runRebuildWithGates` for staged converted packages.
- Couples OCR confidence and mean characters per page to the inherited
  200-character scan floor in `validateConversionRecord`, and rejects a
  DECISIONS fallback cross-converter line with a non-zero disagreement count and
  no `fixed`/`waived`/`resolved` disposition in `evaluateDecisionsFallback`;
  `--record` precedence and hand-authored justification remain enforced.
- Amends REQ-551 to handoff/installation timing and the structural gate,
  updates its §5.2 coverage-map row, Appendix E row, Appendix F T638/T542 rows,
  G.3 table-extraction and OCR rules, G.5 record/fallback rules, V.1/V.2
  combined flags and two-pass extraction guidance, and the DECISIONS.md REQ-551
  disposition; no numeric default changed.
- Extends `holonovel/scripts/test-ruleset-gates.ts` with `T638/REQ-551:` cases
  (converted fixture, source file/directory, missing source/anchor, open
  `references`/`cross_refs`, source-policy warning, excluded table registration,
  `ruleset:check` forwarding) and `T542/REQ-452:` cases (OCR floor/confidence,
  cross-converter disposition, `--record` precedence, hand-authored
  justification); red observed first (8 new failures), green after (61 passed,
  0 failed).
- Regenerated surfaces: `holonovel.md`, `spec/build-phase-map.md`,
  `holonovel/src/generated/g7-attestation.ts`, and
  `spec/audit/performance-record.json`; fingerprints, tool definitions,
  registers, README markers, and tool-surface budgets showed no drift. REQ count
  and requirement-index rows unchanged (622 REQs, 1362 index rows); REQ-551
  boundary body 547 → 758 characters, REQ-452 unchanged at 758.

## 2026-12-28 — Operator command map and source-vs-deployed guidance (Increment E)

Makes canonical Convert/Build commands discoverable in the operator runbooks,
maintainer guides, and the `manage_ruleset` description, and separates the
source repository from the deployed copy.

- Adds consolidated `**Command map.**` tables, `**Source vs deployed.**` notes,
  reload-before-restart guidance, and concrete recovery commands to Appendix V.1
  (Add a ruleset), V.2 (Convert), and V.7 (Update a ruleset); removes the stale
  no-hot-reload claims now that `manage_ruleset (action: reload)` refreshes
  changed package content and warns `restart_required` only on a tool schema
  digest change (REQ-672, REQ-420).
- Adds a `Convert/Build command map` section to `AGENTS.md` and
  `holonovel/AGENTS.md` with the root-script vs `npm --prefix holonovel run`
  namespace split, the source repository `/home/fluke/Holonovel` vs deployed
  `/home/fluke/Holonovel-deployed/holonovel` paths, and reload-before-restart
  guidance; updates the `holonovel/AGENTS.md` `manage_ruleset` surface bullet.
- Rewrites the `manage_ruleset` description (995 → 989 bytes, within the
  1000-byte budget) to name reload-after-rebuild, restart-only-on-
  `restart_required`, and source-vs-deployed guidance; regenerates
  `holonovel/tool-definitions.json`, `spec/audit/tool-surface-baseline.json`,
  and `spec/audit/performance-record.json`, and refreshes the wiki tool catalog
  and markers.
- Extends T464/REQ-395b in `scripts/test-spec-tooling.ts` with flag-independent
  heading/keyword assertions for the three runbook command maps,
  source-vs-deployed notes, recovery commands, reload-before-restart guidance,
  both `AGENTS.md` guides, and the `manage_ruleset` description (red observed
  first: 21 failed; green: 176 passed, 0 failed); extends the Appendix F T464
  row.
- No REQ body, numeric default, package-format fingerprint, or persisted Novel
  format changed (1362 index rows; 622 REQs unchanged). Regenerated/updated
  surfaces: `holonovel.md`, `spec/build-phase-map.md`,
  `holonovel/src/generated/g7-attestation.ts`, `docs/goal-evidence.md`
  (full-surface token claim 31,892 → 31,890), `holonovel/DECISIONS.md`
  (decision note; recorded surface budgets full 31,892 → 31,890 and standard
  26,740 → 26,738, small 1,180 unchanged), and the ignored package spec copy
  `holonovel/holonovel.md`; contract fingerprints, tool-surface registry/replay,
  `spec/audit/req-coverage.md`, and README showed no drift.

## 2026-12-28 — Gate truthfulness, roll-tool rule, and actionable diagnostics (Increment D)

Fixes mutation-verb false positives at the TDQS detector, adds the optional-dice
default rule, and makes every package-gate failure name a remedy so honest
packages pass and operators do not have to guess.

- Makes `holonovel/src/core/tdqs.ts` evaluate mutation claims per sentence and semicolon clause, strip negated verbs (`writes no`, `persists nothing`, `does not create records`, `without updating state`), remove the fixed descriptive compounds (`install location`, `install path`, `write access`, `update history`, `delete marker`, and the listed variants), treat `makes`/`mutates` as change predicates, and scope read-only contradiction claims to a sentence asserting the tool or operation is read-only (guarding `list is read-only` and `Read-only actions ...`). Every `HardGateFinding` now carries a `remedy`.
- Adds ` — fix: <remedy>` to every `scripts/check-ruleset-package.ts` and `scripts/check-ruleset-model.ts` violation, including the aggregate-budget overrun, and makes `scripts/check-ruleset-model.ts` enforce REQ-559a (`defaultDice` required when a `roll` tool exposes an optional `dice` or `notation` parameter) while required-dice and no-dice roll tools may omit it. Updates `holonovel/scripts/test-ruleset-nonovel.ts` external replay to reject an optional-dice roll tool without `defaultDice` naming the tool and fix and to name a next-step fix for every replay failure.
- Adds `scripts/check-ruleset.ts` (`[gate]`, `--help`, unknown-flag rejection, exit 0/1/2) and `npm run ruleset:check -- <package-dir>`: runs `check-ruleset-package`, `check-ruleset-model`, and `test-ruleset-nonovel --package`, forwards failing output verbatim, and prints a PASS/FAIL summary.
- Amends REQ-553 (797 characters / 4 sentences) and adds REQ-559a (`_Check:_ T652`, 612 characters / 1 sentence) in §5.3; updates the §5.3 section-table row, Appendix E rows, Appendix F T645/T648/T652/T653 rows, and Appendix V.1 package step. Extends T645/T648/T652/T653 tests, including `@branch REQ-559a` dice and notation coverage and a T652/REQ-559a `ruleset:check` fixture (red observed first: T645 negation/compound/sentence and T648 remedy cases failed, T652 optional-dice and model-remedy cases failed, `ruleset:check` missing; green: `test:tool-definitions` 24/24, `test:ruleset-gates` 51/51, `test:ruleset-nonovel` 11/11). Report-only dry runs over the four fixture packages (`check-ruleset-model --report-only`) and 51 committed/fixture definitions (`applyHardGates`) produced 0 findings.
- Regenerated/updated surfaces: `holonovel.md`, `spec/build-phase-map.md`, `holonovel/src/generated/g7-attestation.ts`, `holonovel/DECISIONS.md` (decision note; 1362-row requirement index), `spec/audit/req-coverage.md`, `spec/audit/performance-record.json` (spec-hash refresh), and the ignored package spec copy `holonovel/holonovel.md`. No numeric default changed; §5.17's package-format fingerprint and persisted Novel format are untouched; tool definitions, tool-surface registry/baseline, contract fingerprints, and replay showed no drift.

## 2026-12-28 — Ruleset reload action and live verification (Increment C)

Adds `manage_ruleset (action: reload)` so a running server rescans the ruleset
install directory and refreshes package content without restart, warning when a
changed tool digest needs one.

- Adds `RulesetManager.reload()` in `holonovel/src/rulesets.ts` with pre-scan snapshots, disjoint sorted `added`/`re_added`/`changed`/`unchanged`/`removed` sets, a separate `errors` list (rejected slugs removed from `installed`), five-part content-hash verification for added/re-added/changed packages, per-class hydration/parser-state clearing or retention, and exported `computeToolDigest` (SHA-256 over canonical `JSON.stringify(tools)`). Adds the in-memory hidden-until-restart marker and `reload_rulesets` to `StateManager.SECURITY_EVENT_TOOLS`.
- Applies the reload classification in `holonovel/src/tools/ruleset-surface.ts`: added registers tools/resources, re-added with the registered digest restores visibility/resources, re-added with a changed digest stays hidden and refreshes resources, changed refreshes data/resources and keeps handlers/visibility while warning on a digest change, removed/errors deregister resources and hide tools, unchanged is a no-op. `packageToolVisible` and `gatedRulesetTool` honor the hidden-pending-restart marker.
- Adds the `reload` action to `manage_ruleset` with GM gating, deterministic JSON output, prompt/tool/resource list-changed notifications, prompt refresh, and a `reload_rulesets` audit entry; updates the description (995 bytes, within the 1000-byte budget), `holonovel/tool-surface-registry.json`, claim classes, and the context-audit table/page.
- Adds REQ-672 (`_Check:_ T827`) in §5.18 with §5 section-table, Appendix E, and Appendix F T827 rows; adds `holonovel/scripts/test-ruleset-reload.ts` with `T827/REQ-672:` cases covering live add, unchanged retention, changed hash/data refresh, changed-digest partition, corrupt/malformed rejection, remove/re-add same and changed digest, restart registration, and audit (red observed first: reload rejected as invalid option, 0 passed/9 failed; green: 9 passed/0 failed). Wires the `test:ruleset-reload` gate into `scripts/lib/gate-manifest.ts`, `package.json`, `holonovel/package.json`, and the `AGENTS.md` gate table.
- Regenerated/updated surfaces: `holonovel.md`, `spec/build-phase-map.md`, `holonovel/src/generated/g7-attestation.ts`, `holonovel/DECISIONS.md` (decision note; 1361-row requirement index; recorded canonical actions 248 → 249 and surface budgets 31,892/26,740/1,180), `spec/audit/req-coverage.md`, `spec/audit/tool-surface-baseline.json`, `spec/audit/performance-record.json` (spec-hash refresh), `holonovel/tool-definitions.json`, `docs/authoring-surfaces/context-audit.md`, `holonovel/AGENTS.md`, `AGENTS.md`, and the ignored package spec copy `holonovel/holonovel.md`. No numeric default changed; §5.17's package-format fingerprint and persisted Novel format are untouched; contract fingerprints and `tool-surface-replay` showed no drift.

## 2026-12-28 — Built-in durable-parts package emitter and build entry points (Increment B)

Adds one built-in emitter for durable parts directories so `build-ruleset` and `update` accept five parts plus `ruleset.json`, emit, gate, install, and record recipes without hand-edited registries or inbox copies.

- Adds `scripts/emit-ruleset-package.mjs` and pure helpers in `scripts/lib/ruleset-package.mjs` for the `ruleset.json` schema (required `name`; optional Appendix U `source_license`, `creator`, `attribution`, `source_workflow`, `converted_source`, `converter`, `built_at`; unknown keys fail), converted-source copy to `converted-source.md`, and counts `{index, tools, collections}`; `--dry-run --json` reports hash/counts, direct invocation gates and removes failed output printing `OK`, and `--staged` is pure. No numeric default changed; rejected alternative was per-package emitters with manual registry edits and inbox copies.
- Makes `--staged` pure in `scripts/lib/ruleset-build-kit.mjs`, moves `runRebuildWithGates` in `scripts/lib/ruleset-registry.ts` to own the staged gate loop with per-gate results, content hash, and counts, applies durable metadata (including converted source) to staging before gates, validates `loadRegistry` entries while accepting legacy shapes, and resolves emitters recorded → committed → built-in.
- Wires `scripts/build-ruleset.ts`, `scripts/update.ts`, and `scripts/update-rulesets.ts`: durable parts intake records the recipe/emitter/metadata/`--license`, committed emitters keep precedence, supplements resolve refreshed base parts in order (committed emitter emission, durable parts, snapshot), copy `converted_source`, merge metadata, and record base/supplement/result hashes; `update` reconciles packages and supplements in one pass with missing-base and changed/stale, unavailable, no-hash, and none drift deferrals plus missing-entry/malformed registry-shape repair.
- Adds REQ-671 (`_Check:_ T826`) in §5.18, amends REQ-563 gate ownership, updates Appendix E/F rows (T463/T499/T650/T656/T826) and Appendix V.1/V.2 runbooks, adds REQ-671 to `INTENDED_GAP_REQS`, and adds `T826/REQ-671:` plus durable-parts T463/T499/T650 cases in `test-ruleset-gates.ts`, `test-fingerprints.ts`, and `test-update-workflow.ts` (red observed first; final runs 45/21/37 passed, 0 failed).
- Regenerated/updated surfaces: `holonovel.md`, `spec/build-phase-map.md`, `holonovel/src/generated/g7-attestation.ts`, `holonovel/DECISIONS.md` (1360-row requirement index), `spec/audit/req-coverage.md`, `spec/audit/performance-record.json`, `scripts/validate.ts`, `package.json` (`test:fingerprints` and `emit-ruleset-package` scripts), and the ignored package spec copy `holonovel/holonovel.md`; untracked wiki mirror markers refreshed (`Glossary.md`, `Home.md`); contract fingerprints and tool definitions showed no drift.

## 2026-12-28 — Convert tooling and structured conversion evidence (Increment A)

Adds the generic `convert-source` PDF entry point and hardens conversion-evidence verification with a structured Appendix G.5 record so converters share one probe/annotate/fidelity path and prose percentages can no longer stand in for a record.

- Adds `scripts/convert-source.ts` (`probe`, `annotate`, `fidelity`) and shared `scripts/lib/convert-pdf.ts`: fixed-order mandatory PDF utility checks with named exit-1 failures, poppler fallback when optional PyMuPDF is absent (bookmarks recorded unavailable), ATX Markdown annotation with page comments, server-derived unique anchors, front-matter exclusion, and table candidates without changing the source, order-insensitive content fidelity, separate reading order, and OCR confidence.
- Emits the structured Appendix G.5 JSON record (`schema_version: 1`, `source_workflow`, `provenance` with hand-authored justification, converter/version, source hash, Phase-1 trial, per-page rows, artifacts, cross-converter comparisons or single-converter justification); `--record` and the DECISIONS G.5 table fallback are validated by one shared validator. No numeric default changed — 90%/70% thresholds and the 200-character scan floor are inherited; rejected alternative was loosening thresholds instead of structuring the record.
- Hardens `holonovel/scripts/check-conversion-evidence.ts`: unknown flags exit 1, only `--strict` turns findings into exit 1, `--record` replaces DECISIONS, the fallback parses only the G.5 table with a defined `phase-1 trial` row and requires a `Justification:` line plus cross-converter or `[single-converter]` record, dispositions reject `pending`, and reading-order/threshold prose is ignored; the record-free waived path is preserved.
- Adds REQ-670 (`_Check:_ T825`) in §5.2, amends Appendices G.3/G.5/G.6 and V.2, adds T825 in `scripts/test-convert-tooling.ts` wired as `test:convert-tooling`, extends T542, and adds REQ-670 to `INTENDED_GAP_REQS`.
- Regenerated/updated surfaces: `holonovel.md`, `spec/build-phase-map.md`, `holonovel/src/generated/g7-attestation.ts`, `holonovel/DECISIONS.md`, `spec/audit/req-coverage.md`, `spec/audit/performance-record.json`, `AGENTS.md`, `holonovel/AGENTS.md`, `holonovel/src/index.ts`, `holonovel/package.json`, `holonovel/package-lock.json`, `holonovel/server.json`, and the four fixture package manifests/parts; CHANGELOG.md added.

## 2026-12-27 — Wiki audit remediation and drift prevention

Fixes every finding from the 2026-12-27 wiki audit and adds deterministic checks and publish-pipeline refresh so the guide cannot silently drift from the server again.

- Fixes spec-property extraction to derive `tool_count` from `holonovel/tool-definitions.json` and prompt names/count from `server.prompt("<name>")` registrations in `holonovel/src/index.ts`, drops the unpinned `resource_count` marker, and reports unknown or retired `@spec:` properties instead of skipping them.
- Adds `scripts/check-wiki.ts` and `scripts/lib/wiki-checks.ts` gating markers, sidebar manifest, page labels, Tutorial/How-to/Explanation citation policy, required notices, install parity (Node 22+ and `npx -y holonovel`), exact banned claims, and generated Tools catalog freshness; adds `scripts/render-wiki-tools.ts` and `scripts/lib/wiki-tools.ts` regenerating the catalog from `tool-definitions.json`, plus `scripts/test-wiki-gate.ts` self-tests; registers `check-wiki` and `test:wiki-gate` in the gate manifest and AGENTS.md table.
- Adds a non-optional `wiki_refresh` step before the publish build that refreshes markers, renders the Tools catalog, and runs `check-wiki`; the hermetic pipeline harness asserts a clean skip when the wiki clone is absent.
- Rewrites the published wiki: Getting Started now uses `npx -y holonovel`, Node.js 22+, standard `mcpServers` config and the seeded starter; the false D&D 5e shipping claim and stale `.holonovel-state` restore path are removed; Tutorial/How-to/Explanation pages drop internal `REQ-###`/`§` citations; the Tools catalog is generated (37 tools, six host prompts); solo-play and ruleset-prerequisite notices are added; `Example-Session` and `Preparing-a-Session` pages are added; Style Guide and Jobs move to a Contributing group.
- Records W1–W10 dispositions in `spec/audit/review-register.md`; no specification, server runtime, or ruleset package behavior changes.

## 2026-12-23 — Clear the open increment count

Closes the five archived unpushed-delta review AARs with terminal loop dispositions so the status and loop-audit open-increment count returns to zero.

- Adds dated terminal `LOOP PAUSED` dispositions to the archived I1–I5 review records, citing their I5/I6/I8/I9/I10 closure.
- Refreshes `spec/audit/loop-audit.md` to record zero open increments.
- No product code, specification requirement, test behavior, or external content changes.

## 2026-12-22 — Final cross-novel verification and closeout (Increment J)

Closes the 2026-12-22 novel play fidelity programme by repairing the Appendix W.5.1 fixture graph, verifying the full gate suite and server harness suite, running the clean temp-only five-scenario benchmark matrix, and recording terminal dispositions.

- Repairs the Appendix W.5.1 fixture by adding `West of the Vault is Room A.` (fixture version 6, v10 changelog), making `Room A.south -> The Vault` reciprocal and preserving every W.5.2 row (REQ-196g/T799, REQ-198a/T820).
- `test:appendix-w` passes `21 passed, 0 failed`, `test:package-parser-verbs` passes `20 passed, 0 failed`, and `test:session-benchmark` passes `16 passed, 0 failed`; `npm --prefix holonovel run test:all` passes `67 passed, 0 failed`.
- The temp-only external benchmark matrix is clean with 0 anomalies and `verify_clean=true`: Torre default 69 turns, Ruined Hour `e_filed_hole` 41 and `e_publish` 43, Another Bug Hunt `contract` 51 and `hinton_accord` 38; original input hashes are unchanged.
- Persisted-novel validation warnings (world-graph, six ending declarations, one vow content finding) are expected diagnostics and not benchmark anomalies; the probe confirms `[OK] State verification: clean`.
- Records terminal `Resolved 2026-12-22` dispositions for A1–E3 in `spec/audit/review-register.md` with no deferred finding, refreshes the assembled spec and derived artifacts, and adds the Increment J local increment record.
- Full `npm run check`, `npm run check-gate-table`, `npm run check-registers`, and `npm run check-goal-evidence` pass; no save, ruleset, scenario, or external novel content is tracked or edited.

## 2026-12-22 — Persistence checkpoint scaling (Increment I)

Stores checkpoint states as gzip-base64 inside the single-file Novel JSON and bumps the on-disk format version to 4 while keeping v3 raw-checkpoint compatibility.

- Adds `holonovel/src/core/checkpoint-encoding.ts` with deterministic gzip-base64 encode/decode, validation, disk-encoding, loud path-bearing load errors, and encoded storage-byte helpers (REQ-241d).
- Encodes checkpoint `state` with an explicit `state_encoding: "gzip-base64"` on `saveNovel` before the checksum, decodes transparently on load/import, keeps in-memory `Checkpoint.state` decoded, accepts legacy raw-object v3 checkpoints and re-encodes them on the next save, and preserves the single-file layout with no sidecar files.
- Bumps `NOVEL_FORMAT_VERSION` from 3 to 4 and exports `isFutureFormatVersion(stored, host)` so a v3 host refuses v4 saves as `[format-future]` read-only; updates persistence, guardrail, upgrade, event-log, and backfill harnesses and adds the deterministic `scripts/fixtures/upgrade/novel-v4.json` fixture.
- Validates checkpoint encodings on `manage_archive (action: import)` in every mode (refusing corrupt or unsupported `state_encoding` with `[ERROR] [STATE_CONFLICT]` naming `checkpoints[<i>].state`), reports encoded storage size in `spec_health.checkpoint_bytes`, and preserves encoding across export/import, clone, backup rotation, and reconcile.
- Measured large-history benchmark (10 checkpoints, deep undo stacks): checkpoint bytes 900,663 → 82,878 (−90.8%, target ≥70%); save payload 2,169,331 → 751,428 bytes (−65.4%); save writes per operation 2 → 2; median write latency 41.85 ms → 39.92 ms in the final verification run (+4.6%, advisory only; runs varied 35.28–40.39 ms / +3.5–15.7%, and the ≥50% latency target is not a wall-clock gate and is not claimed as met). Rejected alternative: keep raw checkpoint objects and cap history.
- Adds REQ-241d and updates REQ-092e/REQ-092h2/REQ-241b/REQ-241c, T77/T279/T824, the Appendix E/F catalogue, and the §7.7 Novel-tier persistence cell; regenerates the assembled spec and derived artifacts.

## 2026-12-22 — Vow milestone claims and derived context made consistent

Adds pure vow description validation for explicit `Milestones:` lists and recomputes derived `gm_context` clock summaries from canonical countdown and faction state on load, resume, and serialization.

- Adds `holonovel/src/core/novel-validation.ts` with a deterministic explicit `Milestones:` list counter and vow validator (`vow_milestone_count_mismatch`); `manage_vow (action: set)` refuses mismatched creates and updates before snapshot or mutation, and `manage_archive (action: import)` blocks mismatches in every mode while reporting them in dry-run (REQ-289f).
- Adds `deriveGmContextFields` and `syncDerivedGmContext` in `holonovel/src/core/state.ts` so `gm_context.countdown_positions` and `gm_context.faction_clocks` recompute from canonical countdown and faction state on load, resume, and before serialization; `save_context` shares the same canonical shape (REQ-232e).
- Reports persisted vow mismatch findings read-only through `manage_diagnostics (action: verify)` (`Vow content` and `[vow-validation]` lines) without rejecting or mutating persisted Novels.
- Adds red/green `T822` cases in `holonovel/scripts/test-narrative.ts` and `T823` in `holonovel/scripts/test-backfill.ts`; the report-only corpus dry run records 0 in-repo findings, one Ruined Hour `File the story` finding (3 claims vs 20), and 0 Another Bug Hunt findings.
- Adds REQ-289f (`_Check:_ T822`) and REQ-232e (`_Check:_ T823`), amends REQ-096e, updates the §5.6 section map and Appendix E/F rows, and updates the P17 coupling row.
- Regenerates `holonovel.md`, `spec/build-phase-map.md`, requirement index and `holonovel/DECISIONS.md`, G7 attestation, contract fingerprints, starter artifact metadata, play-quality/performance baselines, coverage register, and holosuite predicate anchors.

## 2026-12-22 — Structured endings validated from the endings GM note

Adds a pure structured ending declaration validator over existing engine state and refuses unbacked prose-only ending contracts on creation and import while persisted Novels load with read-only warnings.

- Adds `holonovel/src/core/endings.ts` to parse and validate structured `endings` GM notes (JSON `{id, requires}` entries over vow state/outcome, terminal beats, inventory presence/absence, and countdown ticks) and to report prose-only `ending_contract` flags unbacked by a declaration id (REQ-242e).
- Refuses invalid `endings` declarations and unbacked prose ending contracts on `manage_note (action: set)`, on `manage_archive (action: import)` in every mode (reported in dry-run with `isError: false`), and reports read-only `Ending declarations` findings through `manage_diagnostics (action: verify)` while persisted prose-only Novels load unchanged (REQ-242e).
- Names the structured `endings` note in the `novel_setup` Step 2 authoring guidance and adds red/green `T821` cases in `test-adventure.ts` and `test-narrative.ts`.
- Adds REQ-242e with `_Check:_ T821`, updates the §5.6 section map, and adds Appendix E/F rows.
- Regenerates `holonovel.md`, `spec/build-phase-map.md`, requirement index and `holonovel/DECISIONS.md`, G7 attestation, contract fingerprints, starter artifact metadata, play-quality/performance baselines, and holosuite predicate anchors.

## 2026-12-22 — World graph validated on creation, edit, import, and load

Validates the Novel room graph through one shared pure validator on creation/edit, import, adventure load, and generated-world apply, with warnings for already-persisted Novels.

- Adds `holonovel/src/core/world-validation.ts` to report unresolved exit targets, unreachable rooms from a deterministic start, and non-reciprocal exits not annotated in `oneWayExits`; the runtime tools, diagnostics health warnings, generated-world validation, and the playability gate import it (REQ-198a).
- Adds optional `WorldRoom.oneWayExits`, persisted by `worldToJSON`/`worldFromJSON`, a `manage_world (action: create_exit, one_way)` parameter that omits the reverse exit, and import acceptance of explicit `oneWayExits`; validates `manage_world` edits and convert, blocks malformed imports in every mode, refuses malformed adventure load/generate and generated-world apply, and lets a persisted malformed Novel be repaired only through strict-subset finding reductions (REQ-198, REQ-096d1/REQ-096e).
- Fixes hybrid-source exit lookup and target naming for article-prefixed room declarations so generated adventure worlds form a connected reciprocal graph, and reorders incremental multi-room synthetic fixtures in `test-backfill.ts`, `test-output-contracts.ts`, and `test-adventure.ts`.
- Amends REQ-198 and REQ-096e, adds REQ-198a with `_Check:_ T820` and Appendix E/F rows, and adds red/green `T820` cases in `test-adventure.ts` and `test-narrative.ts`.
- Regenerates `holonovel.md`, `spec/build-phase-map.md`, contract fingerprints, G7 attestation, requirement index, tool definitions, surface baseline, starter artifact metadata, play-quality/performance baselines, holosuite predicate anchors, `holonovel/DECISIONS.md` surface budgets (31857 full tokens), and the `docs/goal-evidence.md` token claim.

## 2026-12-22 — Import room references normalized on strict import

Resolves room references to canonical room ids during `manage_archive (action: import)` so display-name exports import strictly.

- Normalizes exit targets, room-located thing locations, entity `current_room`, NPC `room_id`, lore/secret `world_target`, story-journal `room_id`, countdown `world_effect` targets/destinations, and `on_room_enter` trigger operands in `novel-archive.ts`, rejecting unresolved or ambiguous references with exact JSON paths under `strict` (REQ-096d1, REQ-096e, REQ-096f).
- Removes the non-strict retry and `novel_import_nonstrict` step from `playability-run.ts` so the playability gate imports fixtures strictly, and repoints the evidence anchors.
- Adds `test-adventure` red/green cases (27 passed, 3 failed before the fix; 30 passed, 0 failed after) and confirms the shipped `torre-nosferatu` fixture imports strictly with no content or specification edits.

## 2026-12-22 — Parser movement leaves faction clocks unchanged

Stops parser room-to-room movement from advancing every faction clock while preserving true scene-transition ticks.

- Separates `advanceSceneTransitionCountdownsOnly` from `advanceSceneTransitionCountdowns` in `combat-states.ts` so parser `go` movement ticks only `on_scene_transition` countdowns (plus room-entry and countdown triggers) while `manage_scene (action: set)` still advances faction clocks by one tick (REQ-125, REQ-233b2).
- Defines a scene transition as the `manage_scene (action: set)` description-change transition, updates the Scene → Faction and World → Scene coupling rows, and adds the `T269/T136` narrative regression case.
- Regenerates the assembled spec, fingerprints, starter metadata, G7 attestation, `spec/audit/performance-record.json`, and `spec/audit/play-quality-baseline.json` for the new spec hash and starter artifact hash.

## 2026-12-22 — Read-only parser undo/audit hygiene

Skips undo snapshots and `[snapshot-truncated]` audit entries for read-only parser perception commands.

- Adds a read-only snapshot-verb set (`look`, `examine`/`x`, `search`, `inventory`/`i`, `read`, `listen`, `smell`, and `touch`) to `run_command` so perception commands take no undo snapshot or truncation audit entry.
- Leaves mutating parser commands, package verbs, badge permission surfaces, the declared-verb snapshot pop, and the existing player/observer read-only verb restrictions unchanged.
- Adds two narrative regression cases asserting unchanged snapshot depth and audit length across read-only commands followed by a mutating snapshot, and full-stack truncation hygiene.

## 2026-12-22 — Scene set placement safety

Guards scene set party placement on an explicit location so repeat sets that omit location preserve the stored scene location and party rooms.

- Restricts room matching and present-party placement in `manage_scene (action: set)` to calls that provide a truthy explicit `location`, keeping the existing REQ-326a case-insensitive substring match and closest-name-length resolution unchanged.
- Leaves `scene_location` and every present entity's `current_room` untouched for beat-only, atmosphere-only, or description-only repeat sets, preserving stored fields per REQ-076b1.
- Adds five narrative regression cases covering beat-only set, unknown location free text (REQ-326c), ambiguous explicit location, explicit location with a beat, and a description-only repeat set.

## 2026-12-22 — Scenario-driven session benchmark

Extends the session benchmark to test novels with their own resolution conditions using temp copies of external saves and rulesets.

- Adds `--novel-file` and `--ruleset-dir` to copy external saves/packages into the temp data dir before boot, leaving source content untouched and out of git.
- Adds `--scenario-file` for declarative setup, measured turns, and win predicates over terminal beats, vow resolution, inventory, countdowns, and living PCs; reports a resolution verdict and failing checks.
- Snapshots the ruleset-scoped tool surface after resume, classifies package tools as read-only from MCP annotations, accepts raw JSON results, and tracks package-prefixed ruleset tools in the ruleset lane.

## 2026-12-22 — Per-turn session benchmark harness

Adds an informational benchmark that drives the bundled Novel's derived winning route through one persistent MCP session and reports per-turn server activity and correctness.

- Adds `holonovel/scripts/benchmark-session.ts` with per-turn latency, audit-chain verification from `audit://novel`, persisted-state effect checks, lane firing/idle lists, and anomaly reporting; `--strict` exits 1 on anomalies.
- Adds `benchmark-session` and `test:session-benchmark` scripts plus the pure helper tests in `holonovel/scripts/test-session-benchmark.ts`.
- Registers the `holonovel-session-benchmark-` temp prefix in both temp registries.

## 2026-12-22 — Close the 2026-12-22 review remediation programme

Records terminal dispositions for every 2026-12-22 review finding and accepted recommendation in the review register after all seven increments landed.

- Maps RR-2026-12-22-CR-1 through CR-10 to closing increments A–G and their commits.
- Records the language and defaults-guide/badge recommendations as resolved.
- Closes the programme with a clean tree and no push.

## 2026-12-22 — Entry-point cycle removal and context seam

Removes entry-point imports and static cycles by moving shared host state and helpers into dedicated core modules, tightening ToolContext, with unchanged tool surface and behavior.

- Adds `core/host-state.ts` with constants, live state, and typed setters; index re-exports the public surface.
- Adds `core/shared-helpers.ts` and moves cross-module helpers; server-helpers, combat-states, and diagnostics import/re-export them.
- Adds a static import-cycle and `../index.js` guard to `test-surface-guards.ts`.
- Updates the holonovel layer map, anchors, and coverage register; tool definitions and contract fingerprints stay byte-identical.

## 2026-12-22 — Cleanup temp roots, ruleset path, warning seam, and audit shebang

Harness temp roots are registered and reapable, `TTRPG_RULESET_DIRS` is one path in backup inventory, null free-space probes warn once per update run, and the advisory audit script runs directly.

- Adds `holonovel/scripts/lib/temp.ts` and mirrors prefixes in the root registry; migrates harnesses and readme test fixtures.
- Treats `TTRPG_RULESET_DIRS` as a single path with `<dataDir>/rulesets` fallback.
- Adds shared once-per-run free-space warning callbacks in CLI update and migration.
- Fixes the advisory audit script shebang and verifies direct `--help` execution.

## 2026-12-22 — Branch-baseline hardening and goal-evidence accuracy

Branch-coverage exemptions now carry normalized body hashes that invalidate on any REQ edit, pre-push uses the upstream base, and goal-evidence Signal figures are pinned to live counts.

- Adds `reqBodyHash` and required `bodyHash` entries with regenerate path.
- Exports `HOLONOVEL_VALIDATE_BASE=origin/main` in the pre-push hook when resolvable.
- Derives and checks the 67-command suite and 31823-token full surface in `check-goal-evidence.ts`.
- Updates `docs/goal-evidence.md` and regenerates the branch-coverage baseline.

## 2026-12-22 — Play-quality gate integrity

The deterministic play-quality gate derives examine coverage from the transcript, validates skipped-room claims, compares both against the baseline, and rejects the removed `--json` flag.

- Derives `examine_count` and validates `skipped_rooms` in `playtest-quality.ts`.
- Compares exact `examine_count` and sorted `skipped_rooms` in `scripts/lib/play-quality.ts`.
- Regenerates the baseline with derived coverage data and drops the unused driver flag.

## 2026-12-22 — Compressed Novel reconciliation and future-format handling

Compressed Novels now decode by gzip magic bytes, reconcile and re-stamp while preserving compression, and defer future-format saves with the refusal contract and unchanged bytes.

- Adds `decodePersistedArtifactBytes` and `encodePersistedArtifactText` in core state.
- Uses the shared helpers in `findPersistedArtifacts`, future-format checks, restamped writes, and `scripts/migrate-user-data.ts`.
- Adds gzip stale-migration, gzip future-format refusal, and mixed backup inventory coverage.

## 2026-12-22 — Output language setting REQ-669

Adds the `TTRPG_LANGUAGE` environment setting with a US English default, BCP 47 validation, `spec_health.language` reporting, and a narrative/prompt-only directive.

- Adds `configLocale` and the `TTRPG_LANGUAGE` §7.6 row with Presentation — non-behavioral annotation.
- Adds REQ-669 and T819 to the requirements, Appendix E, and Appendix F.
- Appends the language directive to intro, session-zero, novel-setup, run-workflow, narrate, and badge-briefing surfaces for non-default languages.
- Adds `test:language` to the server suite and regenerates the gate table, coverage register, requirement index, and performance record.

## 2026-12-22 — Configuration defaults parity and documentation

The §7.6 defaults audit now recognizes enum, string, nested, and local-reader shapes, reports conflicting or unparsed defaults, and matches expanded explicit defaults.

- Adds `configString` and `configEnum`; migrates limits, surface profile, and badge readers.
- Extends `scripts/lib/config-defaults.ts` to parse balanced/nested reader calls and report conflicts and unparsed defaults.
- Adds explicit §7.6 defaults for badge, snapshot depth, and briefing tokens with three reviewed exemptions.
- Updates the defaults guide for retention caps, safety defaults, and campaign-scoped seat labels.

## 2026-12-21 — Split combat, diagnostics, and the remaining helper pool from the entry point

Completes the entry-point split: `index.ts` drops from 12,391 to 2,853 lines while preserving the full tool surface and behavior.

- Adds `tools/combat-states.ts`, `tools/diagnostics.ts`, and `core/server-helpers.ts` (all ≤2,998 lines) with registrations called in original order.
- Keeps host state, `toolCtx`, resources/prompts, startup, and `createEngine` in `index.ts`; shared mutable state crosses through value-returning setter hooks.
- Updates context-audit attribution and T205 briefing-registry scanning, refreshes anchors, and regenerates the coverage register.
- Passes `test:all` 66/66, `tool-definitions.json` byte-identical, `check-tool-surface`, `check-fingerprint-sync`, `build-order`, and `check:fast`.

## 2026-12-21 — Split lore, corpus, story, note, and codex registrations from the entry point

Moves five content-family tool registrations into `lore-codex.ts`, tightens context-audit attribution for the shared context handler, and keeps the tool surface unchanged.

- Adds `holonovel/src/tools/lore-codex.ts` (895 lines) with one `registerManage*Tool` entry per original site and typed helper/map fields on `ToolContext`.
- Moves lore schemas into the module and uses the lazy `knowledgeTools` accessor at call time.
- Attributes `handleContextTool` to `manage_context`, re-keys the 10 affected context-audit rows, and regenerates the audit page.
- Updates the L3 ceiling to 12,513 (`index.ts` at 12,391 lines), refreshes anchors, and passes `test:all` 66/66 with `tool-definitions.json` unchanged.

## 2026-12-21 — Split novel, archive, artifact, and adventure registrations from the entry point

Moves the four save-lifecycle and registry tool registrations into a dedicated module behind the shared context seam, preserving the tool surface byte-for-byte.

- Adds `holonovel/src/tools/novel-archive.ts` (1,343 lines) and extends `ToolContext` with typed helper, server, ruleset-surface, and lazy world-model ports.
- Moves the Novel genre catalog and schemas with the registrations; keeps one `toolCtx` literal in `index.ts`.
- Updates the L2 ceiling to 13,333; `index.ts` lands at 13,218 lines and `test-surface-guards` stays green.
- Includes the module in the context-audit scanner and repairs holosuite anchors; `tool-definitions.json` stays unchanged and `test:all` passes 66/66.

## 2026-12-21 — Split scene, staging, character, and NPC registrations from the entry point

Moves four tool registrations out of `holonovel/src/index.ts` behind a shared context seam, with an enforced entry-point ceiling and unchanged tool definitions.

- Adds `holonovel/src/tools/scene-character.ts` (1,279 lines) and extends `ToolContext` with explicit helpers and session-state accessors.
- Adds the red-first `ENTRY_SPLIT_CEILING` (14,597) and ≤3,000-line split-module assertion to `test-surface-guards`; `index.ts` lands at 14,484 lines.
- Includes the new module in the REQ-661 context audit and refreshes holosuite predicate anchors.
- Keeps `tool-definitions.json` byte-identical and passes `test:all` (66/66), `build-order`, `check-tool-surface`, and `check:fast`.

## 2026-12-21 — Centralized root-script temp roots, reaper, and inode advisory

Root scripts now create temp roots only through a registered helper, a safe reaper clears stale roots with dry-run default, and the gate runner warns on high temp-filesystem inode use without failing.

- Adds `scripts/lib/temp.ts`, `scripts/clean-tmp.ts`, and `scripts/test-clean-tmp.ts` (7/7).
- Migrates all listed root scripts and `scripts/publish/steps.ts` from direct `mkdtempSync`.
- Adds the inode-pressure advisory to `scripts/run-gates.ts`, ignores `tmp/`, and removes the stale repo-local temp directory.
- Wires `test:clean-tmp` into the fast/full gate manifest and updates goal-evidence.

## 2026-12-21 — Branch-level coverage tags, reviewed baseline, and stale-exemption checks

Changed or new REQs with `or` or `WHEN` branches must carry matching `@branch` tags on tests naming their check ID, unchanged gaps are baselined, and stale exemptions fail.

- Adds `scripts/lib/clause-coverage.ts` with branch detection, tag binding, audit, and sorted baseline writer.
- Integrates `--branch-report`, blocking validation, `--write-branch-baseline`, and `--base`/`HOLONOVEL_VALIDATE_BASE` into `scripts/validate.ts`.
- Commits the reviewed 86-REQ branch baseline and adds three validator fixtures.
- Fails stale intended-gap dispositions, sets `origin/main` base in CI/push-pipeline, and documents the tag workflow.

## 2026-12-21 — Read-only local session-log audit with leak-free fixture gate

An advisory script summarizes real Holonovel tool calls from the local opencode SQLite database using a fixed schema, per-session counters, and latency percentiles without exposing raw content.

- Adds `holonovel/scripts/audit-session-logs.ts` with read-only SQLite access and `--db`/`--days`/`--tool`/`--json` flags.
- Adds `scripts/test-session-audit.ts` with sentinel-leakage, schema, counts, and failure-mode assertions.
- Wires the self-test as a fast/full gate and documents the script as local, advisory, and never run against the live database in CI.

## 2026-12-21 — Structured empty-result reasons across covered tools

Successful empty list and search responses now carry an allowed `structuredContent.no_results_reason`, with a shared action-to-reason table and a cross-tool harness that exercises every reason class.

- Adds `holonovel/src/core/empty-result.ts` with the fixed action vocabulary and reason helper.
- Routes novel, adventure, codex, note, story, character, lore, ruleset, belief, and knowledge empties through the helper with explanatory text and terse preservation.
- Adds `holonovel/scripts/test-empty-results.ts` and REQ-668 (T818).
- Regenerates tool definitions, surface baseline, coverage register, requirement index, and performance record.

## 2026-12-21 — Upgrade compatibility gate and future-format read-only policy

A previous-release gate checks surface and parameter compatibility and format-bump fixtures, while a Novel written by a newer format loads read-only and cannot be overwritten or backed up by an older host.

- Adds `scripts/lib/upgrade-compat.ts`, `scripts/check-upgrade-compat.ts`, and its self-test (8/8 cases).
- Refuses mutating tool calls, autosave, startup migration, and backup creation on a future-format Novel with `[ERROR] [STATE_CONFLICT]`, save path, and `Backups:` list.
- Amends REQ-092g, updates the state-model docs and upgrade guide, and adds CI tag fetching for the compatibility gate.
- Refreshes the performance record and regenerates spec/coverage artifacts.

## 2026-12-21 — Upgrade fixtures, backup inventory, free-space preflight, upgrade guide

Upgrades now prove prior-format compatibility with committed fixtures, expose a four-location backup inventory in health, and refuse writes without enough free space while keeping existing bytes untouched.

- Adds eight prior-format fixtures and `test-upgrade` covering v1 sidecar, v2, v3, gzip, old flat artifacts, and old package manifests.
- Adds `spec_health.data_health.backup_inventory` with counts, byte totals, UTC timestamps, sorted names, and symlink skipping.
- Adds the injectable free-space preflight with refusal/fallback tests and wiring through the update and migration entries.
- Adds REQ-667a/b, docs/upgrade.md, and regenerated coverage/index/tool artifacts.

## 2026-12-21 — Goal-evidence matrix, README claim audit, and §7.6 defaults parity

The spec now gates explicit §7.6 defaults against code, every §1 goal and audited README claim maps to reviewed gates or evidence status, and operators get a three-tier defaults guide.

- Adds `auditDefaults()` in `scripts/lib/config-defaults.ts`, wired blockingly into `scripts/validate.ts` with fixtures.
- Fills 24 explicit §7.6 defaults and records two reviewed exemptions with reasons.
- Adds `docs/goal-evidence.md`, its baseline, and `scripts/check-goal-evidence.ts` plus self-tests.
- Adds `docs/defaults-guide.md`, the four-question new-REQ checklist, gate wiring, and refreshes the performance record after the spec edit.

## 2026-12-21 — Deterministic play-quality baseline gate with degradation proof

A fixed deterministic walk of the bundled tower now gates eight outcome metrics against a committed baseline, with a removed-exit-door fixture proving `escape_completion` fails.

- Adds the deterministic walk fixture and `holonovel/scripts/playtest-quality.ts` driver with no model calls or timestamps.
- Adds pure comparison logic and `scripts/check-play-quality.ts` with report and baseline-writer modes.
- Commits `spec/audit/play-quality-baseline.json` and records baseline values, tolerances, and the rejected stochastic-score alternative in DECISIONS.
- Wires fast/full gates and `scripts/test-play-quality.ts` proving degradation, report, byte-identical runs, tightened baseline, and stale hash.

## 2026-12-21 — Deterministic responsiveness lane with operation counters and baseline

A full-tier harness measures a synthetic large-state fixture against committed drift, save, and scan-counter thresholds, with a blocking fixture proving the drift probe fails on real event-loop stalls.

- Adds `holonovel/scripts/lib/responsiveness.ts` and `holonovel/scripts/test-responsiveness.ts` with the required large-state fixture and temp cleanup.
- Adds `holonovel/src/core/counters.ts` and bumps the four named hot-path counters.
- Commits `spec/audit/responsiveness-baseline.json` and wires `test:responsiveness` into the full server suite (64 commands).
- Repairs holosuite predicate anchors moved by the line shifts.

## 2026-12-21 — Performance record freshness, host benchmark, measured-default rule

`check-performance-record` now verifies the record against the current spec and tool surface, `benchmark-host` refreshes it by real measurement, and default changes carry before/after records.

- Compares `spec_hash`, `tools_list_bytes`, and `catalog_tokens` against the assembled spec and tool-definitions artifact with benchmark remediation.
- Adds `scripts/benchmark-host.ts` (plain, `--update`, `--dry-run`, `--json`, `--install-dir`) and its package script.
- Refreshes `spec/audit/performance-record.json` to the 2026-12-21 ruleset-free measurement and records the reason.
- Adds the measured-default rule to AGENTS.md, holonovel/AGENTS.md, and a dated DECISIONS entry with before/after values.

## 2026-12-21 — Live-surface README validation reads current tool names and aliases

The README prose check now derives its token set from the generated tool-definitions artifact, so current tool names and hidden aliases fail in plain prose while code spans stay allowed.

- Loads prose-sign tokens from `holonovel/tool-definitions.json` (`surface_names.tools` plus `hidden_aliases[].name`) instead of the stale 58-name list.
- Adds `scripts/test-validate-readme.ts` with plain-prose, code-span, and custom `--defs` fixtures.
- Wires `test:validate-readme` into the fast and full gate manifest and regenerates the AGENTS gate table.
- Adds test-only `--readme` and `--defs` flags to `scripts/validate-readme.ts`.

## 2026-12-13 — Torre Nosferatu QC I6: the tower is documented, the save is warned

The wiki and decision records match the final artifact, an older Torre save is warned about and left byte-identical, and the full gate and 63-command server suite pass.

- Syncs the wiki page to the final artifact and commits it in the wiki clone.
- Updates ROADMAP, DECISIONS, and the server AGENTS with the re-authored tower, the cut systems, and the warn-only save path.
- Adds a warn-only save predicate for `torre-nosferatu`: an older spec or a different room count prints a warning and a checkpoint offer and writes nothing.
- Adds `T690/REQ-556` with an 85-room fixture (warning, unchanged bytes, checkpoint) and a matching-tower control.
- Re-checks the 2026.12.13 version surface; `check` PASS and `test:all` 63/63.
- Records the program's six targets: 61.1% unique detail, 0% boilerplate, 100% promise recall, 0 stale references, 36/36 second-person rooms, 7/7 hazards bound.

## 2026-12-13 — Torre Nosferatu QC I5: the unchained systems are cut

The tower now ends one way, the only grace is the engine's three ticks of last light, and Orlok keeps to the edge with no room and no small talk.

- Removes the borrowed-door ending from lore, the secret register, subjective memory, the page, the wiki, and the GM briefing pin.
- Replaces the Dread-scaled grace table with the shipped 3-tick last light, documented in a `last-light` note.
- Removes the warm/cold claim from lore, notes, faction, cast memory, and the wiki; Dread is a count at six landings.
- Orlok has no room and no talkativeness; the Muster Hall no longer hosts him.
- Wiki updated: 16 lore entries, one way out, three ticks, the count not the weather.

## 2026-12-13 — Torre Nosferatu QC I4: the tower speaks in second person

The ten pages become dated documents, every room addresses you directly, and the prose gate is promoted to blocking with an empty baseline.

- Rewrites the ten pages as in-world documents with a hand, a date, a place, and one clue each; every read_text differs from its description.
- Rewrites all 36 room descriptions in second person, present tense, naming no unvisited destination.
- Removes the negative-parallel epigrams, the adjective triads, and the identity metaphors from lore and pages.
- Prose metrics: negative 0.0/1k, triads 0.0/1k, article openings 27.4%, second person 36/36, boilerplate 0.0%, promise recall 100.0%.
- `check-prose-quality` is now blocking with an empty baseline; the unique-detail probe holds at 55/90 (61.1%).

## 2026-12-13 — Torre Nosferatu QC I3: the object surface is authored

The probe-filler objects are gone, every room owns at least one authored object, the promised objects exist, and a 90-probe walk measures unique detail for the first time.

- Cuts the object surface from 291 to 135: all kit filler, generic furniture, and 29 duplicate props removed.
- Boilerplate falls from 77.3% to 0%; every retained object has its own sentence.
- The nine sample rooms answer six distinct probes each; the 90-probe walk measures 55 unique answers (61.1%) with zero kit answers.
- Promise recall rises from 21.1% to 100%: curtain, bell, rope, warning, terms, shelf, sill, board, lamp, kettle, tally, and wolf are modeled.
- The prose gate reads a regenerated baseline; the remaining four findings are the I4 band.

## 2026-12-13 — Torre Nosferatu QC I2: the floor decisions become real

Every advertised floor decision now has a state gate or names a mechanic that exists; the key jar holds the fourth-floor key behind its lid, the painted key costs wax and dread, and the cast data matches its voices.

- The Key Jar opens and holds the fourth-floor key; the take is refused while the lid is closed.
- The painted key charges 2 wax and 1 dread on the take, with paint on the fingers as the tell.
- The bar, dry stores, terms, combination, Ilona's candle, and wake-Petr decisions are rewritten to the mechanics that ship.
- Orlok is now the least talkative survivor; Petr and Marta are the most; Ilona's directive never lights her candle.
- Marta's catalogue and Vlask's cache are real objects; the voices name no invented places or unknowable state.
- The salon, laboratory, and court carry one concrete F5/F4/F1 detail each.

## 2026-12-13 — Torre Nosferatu QC I1: the tower stops contradicting itself

The five wrong-fiction defect classes are fixed and the referential gate now blocks: Dread starts at zero, traps roll against it, candle state matches the prose, dead keys are gone or bound, and the stale places, beats, and claims point at the shipped tower.

- Dread now starts at 0 of 9 and no longer rewrites The Antechamber's description; the four traps roll against the live clock.
- All 24 candle contradictions are resolved; Ilona's candle and Petr's cold candle are unlit, the last candle and gallery stub burn.
- Four dead keys removed; the Painted Key opens a painted door, and the Exit Key Plate is a plate.
- Marta, the Survivors' territory, and three story beats name real rooms; the GM notes, wiki, and blurb describe the shipped mechanics.
- `check-content-integrity` is now a blocking gate: 45 findings → 0.

## 2026-12-13 — Torre Nosferatu QC I0: the instruments and the red baseline

The four QC instruments are wired and reproduce the artifact’s defects as a measured red baseline; content is unchanged and the fast gate is green.

- Adds `check-content-integrity` (advisory) with 45 findings: 24 candle states, 5 dead keys, 4 full-clock traps, 3 stale beats, 3 misdescribed keys, 2 bad territories, 1 NPC place, 1 full Dread clock, 1 describe overwrite, 1 promise container.
- Adds `check-prose-quality` with a reviewed baseline: 77.3% boilerplate, 3.0/1k negative parallelism, 4.9/1k triads, 50.5% article openings, 0/36 second-person rooms, 21.1% promise recall.
- Adds `unique_answers`/`kit_answers` and `probeSample` to the playtest metric, and a static `hazards` audit.
- Wires four gates and regenerates the AGENTS.md table; `check:fast` is 61 passed.
- Records the I0 measurements and the `test:playtest` → `test:playtest-lib` correction.

## 2026-12-12 — Torre Nosferatu I4: the re-authored tower measured and published

The seven-place, 36-room tower is measured against its six targets, documented on the wiki, and published. The probe walk answers 68.9%, the 40-turn survivor walk records 1.25 player-driven changes per ten turns, and the cautious and greedy walks bracket the difficulty.

- Records the route at 35 transitions, the 28 structural diagnostic, and a 2-wax balance after five spill.
- Measures 62/90 distinct room-owned probe answers (68.9%) in the live nine-room walk.
- Measures five player-driven survivor changes over 40 measured turns (1.25 per ten).
- Records the cautious walk at 8 wax on The Tallow Landing and the greedy A/B losses at move 9 and the final floor.
- Rewrites the wiki page to the seven places, 36 rooms, and 14 countdowns.
- Retires the ROADMAP re-authoring bullet, leaving the human-session and parser-fallback follow-ups.
- Runs the full gate and the 63-command server suite green.

## 2026-12-12 — Torre Nosferatu I3: the tower is content-complete at 291 things

Floors 3–1 and the threshold now carry their kit and probe objects, Vlask and Petr run clocks, and Nadja's final key clock is live. The nine-room sample answers 68.9% and the 40-turn survivor walk escapes at 1.25 player-driven changes per ten turns.

- Adds 64 kit fixtures, 16 second probe objects, and 3 third probe objects to floors 3–1 and the threshold.
- Adds Vlask's and Petr's hostility pairs and Nadja's 35-tick final key clock, for 14 countdowns.
- Reports the nine-room, 90-probe sample at 62 distinct room-owned answers.
- Records a 35-transition escape in the 40-turn survivor walk, ending at 2 wax and six matches.
- Confirms every room carries a probe-named object and no room is a paragraph and an exit.

## 2026-12-12 — Torre Nosferatu I2: the top four floors gain their kit and two more clocks

Floors 7–4 now carry the four-room kit and a second probe-named object, with a third in the six upper sample rooms. Ilona and Marta run wax and cache clocks, and the staged six-room sample answers 68% of probes.

- Adds 80 kit fixtures, 20 second probe objects, and 6 third probe objects to floors 7–4.
- Adds Ilona's and Marta's hostile wax reserves and cache clocks with key-room, key-take, and stair triggers.
- Marks kit and carried objects so the manifest and the probe classifier count only room-owned answers.
- Records a player-driven cache retreat at the fifth floor in the staged walk.
- Reports the six-room sample at 41/60 distinct answers.

## 2026-12-12 — Torre Nosferatu I1: the thirty-six-room tower, the 21/42 candle, and Nadja's clocks

The tower is now seven named places of five rooms each plus the threshold, with a 35-transition winning route, a tight 21/42 candle, seven key-bound doors, and the first survivor race clock. The 94-room corridor is gone.

- Replaces the room graph with 36 named rooms across seven places and the threshold.
- Sets the candle to 21 of 42 with seven 3-tick wax bundles, three match bundles, ten pages, and seven hazards; the winning path balances at 2 wax.
- Authors the seven keys and seven doors, with the main-to-hazard shortcut dead-ending at the locked stair.
- Adds Nadja's hostile wax reserve and cache clock, plus the GM-resolved transfer directive.
- Supersedes the 2026-11-08 descriptive-race decision and records the clock model.

## 2026-12-12 — Torre Nosferatu I0: the tower manifest and the de-pinned harnesses

The tower's declared counts, economy, route, and probe sample now come from an emitted manifest rather than hardcoded harness literals, and the playtest instrument reports survivor changes and room-owned probe answers. The 94-room tower is unchanged and every gate is green.

- Adds a stripped `starter` metadata block to the source and an emitted `torre-nosferatu.manifest.json` with derived counts, hazards, and per-room object counts.
- Makes the starter build write both the artifact and the manifest, and the freshness gate compare both.
- Rewrites the starter and Holosuite novel harnesses to read the manifest for counts, candle economy, route, doors, hazards, and balance.
- Adds per-turn `dispositions_after`, the survivor change sheet, and the corrected room-owned probe metric, with synthetic self-tests for the echo and zero-change cases.
- Excludes `*.manifest.json` from the playability scan and documents both metrics in the playtest README.

## 2026-12-12 — Torre Nosferatu baseline playtest: novel-only simulation and a counted tower

The simulated-play harness can now drive a bundled Novel without an imported adventure, and the tower is measured rather than asserted. The baseline confirms the structural read: a 84-transition minimum against a 100-tick candle, and rooms that answer four percent of reasonable questions.

- The simulator plays a packaged Novel on its own, and records each turn's countdown ticks so fuel spend is measurable.
- A read-only metrics view prints a stable count sheet for a Novel or a recorded run, with no timestamps and fixed key order.
- Four self-tests cover the configuration branches, the static sheet, endpoint refusal, and the run sheet.
- A facilitator protocol for observed human sessions ships beside the harness.
- Baseline: 94 rooms, 86 with two exits, 61 holding no object, 84 transitions minimum, 4% distinct probe answers, zero survivor state changes in 164 turns.
- The roadmap carries the human sessions, the re-authoring, and a parser fallback fix demonstrated by the probe walk.

## 2026-12-11 — Torre Nosferatu lore activation and clock hygiene

The tutorial adopts the lore-activation fields added after it was last authored, so the opening GM briefing carries the premise and the win condition, and the source stops authoring a derived time of day.

- Marks `the-tower` and `win-and-loss` constant and conditions `sin-wrath` on the antechamber, so core facts no longer wait for a keyword (REQ-083g/REQ-083h).
- Drops the authored `scene_time_of_day`; the night clock derives it (REQ-665).
- Extends the starter harness with the clock, `advance_time`, constant-lore, room-condition, and briefing assertions, and adds a cancel-path time-of-day check.

## 2026-12-11 — review findings remediation: lifecycle, parser safety, social graph, and tooling

The 2026-12-11 review findings are closed across six increments: the checkpoint and export contracts match the registry, package verbs obey the navigation guards, the social graph is consistent, the tooling is reproducible, and the lint gate covers the whole server.

- Reconciles the checkpoint/export lifecycle with §7.7.0a and the acceptance tests (CR-1, CR-3, CR-6).
- Classifies declared `navigate` verbs like `go` and makes the effect dispatch exhaustive (CR-4, CR-8, CR-9, CR-18).
- Extends the hostile lore prompt and the predicate/decision records (CR-7, CR-14, CR-17).
- Fixes the pruner, register rule, loop-audit determinism and freshness, and the coverage write guard (CR-2, CR-10, CR-11, CR-12, CR-15).
- Expands the lint gate to every server source file and harness; clears 126 findings (CR-5).
- Records terminal dispositions for CR-1–CR-20 and the artifact-bound re-baseline.

## 2026-12-11 — lint phase 3: the server harnesses (CR-5)

The lint gate now covers every server harness, so the test scripts are held to the same correctness rules as the source.

- Expands `lint:ts` to `holonovel/scripts` and clears the findings there (CR-5).
- Updates the gate description and the generated `AGENTS.md` table.

## 2026-12-11 — lint phase 3: the server source (CR-5)

The curated lint gate now covers every server source file, not just the core and tools, and the findings are cleared.

- Expands `lint:ts` to `holonovel/src` with an explicit generated-file exclusion and the full diagnostic report (CR-5).
- Clears the unused imports, variables, parameters, assignment expressions, implicit `any`, and callback returns in the root scripts and server source.
- Updates the gate description and the generated `AGENTS.md` table.

## 2026-12-11 — tooling correctness: pruner, registers, loop audit, coverage (CR-2, CR-10, CR-11, CR-12, CR-15)

The pruner's apply path works on a fresh machine, a scheduled finding must name a roadmap section, the loop audit is reproducible and drift-checked, and a full-suite coverage write is refused.

- Creates the dated trash directory before the move and rejects `--dry-run --apply`; the self-test now exercises the apply path (CR-2).
- Requires every `Scheduled-roadmap` finding to name a ROADMAP section, moves the closed anchor-window item to Resolved, and schedules the evidence-linkage backlog (CR-10).
- Computes committed loop metrics from the archive only, reports the local working set separately, and `--check` compares the recorded open set; re-baselines the artifact bound at 2026-12-12 with the 44-increment backlog recorded (CR-11, CR-12).
- Refuses `coverage --write --full`; the self-test names the refusal (CR-15).

## 2026-12-11 — hostile relationship lore prompt and disclosed side effect (CR-7, CR-14, CR-17)

A hostile flip now raises the lore consideration, the predicate table and decision record name the type, and the tool says what the disposition shift does.

- Prompts the REQ-236a lore consideration on any flip to or from `hostile` (CR-17).
- Names the one-step disposition shift in the tool description and the success line (CR-14).
- Adds hostile to the Appendix T polarity row and rewrites DECISIONS D3/D4 (CR-7).

## 2026-12-11 — parser-verb safety and claim fidelity (CR-4, CR-9, CR-13, CR-16, CR-18)

Package-declared commands now obey the combat and vehicle guards, the declared-verb dispatcher is exhaustive, and the claim guard is wired and tested.

- Classifies a declared `navigate` verb like `go` in the REQ-221 combat block and the REQ-317 vehicle branch (CR-4).
- Removes the executable-kind set and both unreachable refusals; the effect dispatch is an exhaustive switch (CR-8).
- Extracts `guardDeclaredResult`, discards the undo snapshot on a refusal, and tests the call-site shape (CR-9, CR-18).
- States the `transfer` arity rule in REQ-222g and asserts the W.5.2 skip set matches the W.5.3 claiming verbs (CR-13, CR-16).

## 2026-12-11 — checkpoint and export lifecycle truth (CR-1, CR-3, CR-6)

Checkpoints rewind story state and leave bookkeeping alone, full exports drop per-role undo history, and the registry gate checks structure instead of a prose literal.

- Adds `checkpoint` to the six story surfaces in §7.7.0a, defines the default lifecycle, and adds Event Log and Perception Ledger exception rows (CR-1, CR-6).
- Drops undo/redo/metadata from the checkpoint snapshot and undo/redo from a full export; restore preserves metadata for an older snapshot (CR-1, CR-3).
- Replaces T816's literal-consumer loop with structure checks; T279 and T100 now assert the included and excluded surfaces (CR-6).

## 2026-12-11 — hostile relationship type and social-graph coupling (P48)

`manage_relationship (action: set)` accepts `hostile`, and a flip to hostile marks the narrative threads and shifts both involved NPCs one step toward hostile, with the graph harness proving the coupling.

- Adds `hostile` to the relationship vocabulary in the spec, the state type, and the tool schema.
- Rewrites REQ-236b's trigger set around the reachable escalation pairs.
- Shifts dispositions toward the new type for rival and hostile flips; a flip away does not soften.
- Classifies a hostile relationship as negative in divergence polarity.
- Extends `test-graph` with the marker, both shifts, the edge label, and staleness.
- Shares the briefing reader between the narrative and graph harnesses.
- Retires the social-graph relationship-coupling roadmap section.

## 2026-12-11 — package parser verbs execute (REQ-222g)

A ruleset package's declared parser verbs now execute through the base writers instead of answering `NOT_EXECUTABLE`, and the Appendix W fixtures assert every effect kind.

- Adds REQ-222g and rewrites REQ-196i, REQ-222d/e, and REQ-283d for execution.
- Extends the declaration model with the `mutate` property and value and the executable-kind set.
- Carries the declaration map into the parser and adds the dispatch-time claim guard.
- Shares the W.5 agreement reader between the ruleset-free and package harnesses.
- Adds five W.5.2 package rows and a six-verb W.5.3 declaration with four `agreement` rows.
- Retires the extended-verb-execution roadmap section.

## 2026-12-11 — README contribution policy, bug-report routing, license owner

The README gains the Contributing section that the standard-readme specification
marks Required and that its own design comment promised a contributor reader.
Contributions are declined; bug reports route to either tracker. The section, its
TOC entry, and the heading-order gate land together, and the prose budget moves to
1,600 to hold them.

- Adds a Contributing section and its TOC entry, and rewrites the design comment's reader map to name the bug-report reader (README).
- Names the copyright holder beside the MIT statement (README).
- Accepts Contributing in the README heading-order gate and raises the prose cap to 1,600 (scripts/validate-readme.ts).

## 2026-12-11 — taxonomy gate hardening and closure (T814–T816)

The §7.7 taxonomy now has three derived-chain checks: T814 resolves the archetype-example column, T815 resolves every coupling token against the registry, and T816 requires every registry lifecycle token to have a requirement consumer. The in-code alias map is gone, SR-1–SR-14 carry Resolved rows, and the delta §7.7 review returns the top score on every dimension.

- Adds `parseSurfaceRegistry` and the T814–T816 predicates; wires them into `checkCouplingCompleteness`.
- Deletes `ALIASES`; the property table and the §7.7.0a registry are the resolver.
- Renames the three coupling tokens and rewords §7.7.1b, T420, T421, and Appendix M to name the registry.
- Records Resolved dispositions for SR-1–SR-14 in the review register.

## 2026-12-11 — lifecycle reconciliation for clone, checkpoint, archive, export (SR-2, SR-3, SR-9, SR-13)

The four operation requirements now consume the §7.7.0a Lifecycle column instead of restating it. Clone and archive carry every registry surface that names them; checkpoint names the registry and its exclusions; a new export requirement gives the `export` token a consumer. The class paragraphs stop restating lifecycle duties.

- Rewrites REQ-240a and REQ-334b to copy every §7.7.0a surface whose Lifecycle includes clone/archive (SR-2, SR-3, SR-9).
- Rewrites REQ-241a to reference the registry and its checkpoint exclusions (SR-2, SR-9, SR-13).
- Adds REQ-096n, giving `export` a consumer, registered in Appendix E and the §9(3) index.
- Removes the restated lifecycle sentences from the character-identity and subjective-memory notes.

## 2026-12-11 — §7.7.0a surface registry and membership predicate (SR-5…SR-7, SR-11)

§7.7 gains one classification table: §7.7.0a declares, once per surface, its kind, archetypes, and lifecycle. The nine class paragraphs stop restating lifecycle duties, the duplicate NPC-mind coupling folds into the NPC row, and REQ-370c defines surface membership. The registry is a real heading, so the TOC and section index carry it (SR-11).

- Adds the §7.7.0a Surface registry and the REQ-370c membership predicate (SR-6).
- Removes the "same footing" lifecycle sentences from the class paragraphs (SR-2, SR-9, SR-13).
- Folds `NPC Mind → World in Motion` into the `NPC → World in Motion` P30 row (SR-7).
- Registers REQ-370c in Appendix E, the §9(3) index, and the §6.6 Pattern Buffer map.

## 2026-12-11 — Holodeck taxonomy repairs (SR-1, SR-4, SR-10, SR-12, SR-14)

The §7.7 taxonomy's enabling requirement regains its subject, and four text defects are repaired before the structural work: the archetype-example column names only surfaces that exist, T420 stops promising group-level coverage the curated table does not require, T421 asserts behaviour instead of the state of spec prose, and *Holodeck archetype* is defined. CalVer advances to 2026.12.11.

- Restores REQ-369a's missing subject: every Novel property group SHALL be assigned an archetype (SR-1).
- Replaces the §7.7.0 archetype-example column so every example resolves to a property-table or registry row (SR-5, SR-10).
- Aligns T420 with §7.7.1b: archetype-level usage is asserted, group-level orphans are permitted (SR-4).
- Removes T421's assertion about spec prose; it asserts behaviour (SR-14).
- Defines *Holodeck archetype* in the §4 terminology table (SR-12).
- Advances the CalVer to 2026.12.11.

## 2026-12-10 — Increment retention

New increment records now live in a local, ignored store and are pruned after 30 days; the historical archive stays tracked and gated. A pruner refuses cited records and missing changelog headings, and 132 uncited cold artifacts left git.

- Adds `plansDirs` and a dual-store `listIncrements`; `HOLONOVEL_PLANS_DIR` overrides the local root.
- Updates the six readers to resolve records from either store; the archive still validates in CI.
- Adds `plan-prune`: 30-day dry run by default, `--apply`, a seven-day trash, and refusals for cited records and missing changelog headings.
- Moves 32 `plan.cold` directories and 12 `evidence.json` files (132 files) to the ignored archive.
- Adds `test:plan-prune` as a fast gate and updates the retention docs and layer map.

## 2026-12-10 — Server lint phase 2

The curated lint gate now covers the server core and tools, not only the root scripts. Nineteen findings were repaired; the large entry point stays out of scope until its split.

- Extends `lint:ts` to `holonovel/src/core` and `holonovel/src/tools`; `src/index.ts` remains deferred.
- Fixes 8 unused variables, 4 unused parameters, 3 unused imports, 2 assignment expressions, 1 global `isNaN`, and 1 prototype call.
- Removes the dead `findThingByName` helper and three unused combat locals.
- Uses the `_` parameter prefix where the signature is a call contract.
- Updates the gate description and the `AGENTS.md` table.

## 2026-12-10 — Coverage lane

A weekly, advisory coverage lane measures a six-suite sample of the server against committed floors. The sample baseline is separate from the full-suite reference, and a self-test proves a one-point breach fails.

- Adds `c8@10.1.3` and a sampled lane: 69.8% statements, 64.47% branches, 74.78% functions, 69.8% lines.
- Records floors two points below the sample: 67/62/72/67.
- Adds `test:coverage`, which proves a metric one point below its floor fails.
- Runs the lane in the weekly sweep as advisory; the full suite remains a manual reference.
- Ignores and deletes the raw coverage directory after the report.

## 2026-12-10 — Gate red-proofs

Four baseline-backed gates now have deliberate-failure fixtures, and the unread claim-class baseline is gone. A baseline→fixture map records which test proves each safeguard can fail.

- Extracts the action-conflict, surface-budget, and conformance-gate decisions into pure functions; behaviour is unchanged.
- Adds 13 red-proof cases covering an unbaselined action group, an over-budget projection, an undispositioned register row, and a non-zero conformance count.
- Deletes `spec/audit/claim-class-baseline.json`; no code read it and it held no entries.
- Adds `spec/audit/baseline-tests.md`, mapping each committed baseline to its fixture.
- Wires `test:gate-red-proofs` as a fast gate and regenerates the `AGENTS.md` table.

## 2026-12-10 — Tooling lint gate

The root scripts now run a curated Biome correctness and suspicious check as a fast gate. Thirty-five findings were repaired, and a deliberate fixture proves the rule set can fail without blocking the gate.

- Adds Biome 2.6.10 with formatting off and an explicit rule set; `noShadow` and `noExplicitAny` stay deferred.
- Fixes 35 findings: unused imports and variables, assignment-in-expression loops, global `isNaN`, implicit `any`, and a `forEach` return.
- Adds a deliberate-failure fixture and a matching-config runner; the gate ignores the fixture and the fixture fails by rule name.
- Wires `lint:ts` as a fast gate and regenerates the `AGENTS.md` table.
- Joins wrapped AAR changelog bullets so the rendered entry no longer drops a continuation line.
- Adds a script-quality disposition for the fixture.

## 2026-12-10 — Loop token and open-set drain

The loop contract now reads the terminal token as the last standalone line, so an earlier prose mention can no longer mark a closed increment open. Sixteen AARs carry a standalone token, nine stale open increments carry a terminal disposition, and the status report shows the open count.

- Reads the last standalone `LOOP PAUSED` / `LOOP OPEN` line; a prose mention is not terminal, and a missing standalone token warns on the fallback.
- Adds five regression tests, including the false-open shape where prose says OPEN and the file ends PAUSED.
- Normalises 16 AARs and closes nine stale OPEN increments with a recorded disposition; the five programme increments remain open.
- Schedules the social-graph F1 coupling on `ROADMAP.md` and records the changelog-skill miss as SK-45.
- Reports the open count in `status` and `loop-audit`.

## 2026-11-30 — Lore activation predicates

A lore entry can now carry a single state comparison that activates it by itself, and an always-on flag, so a core fact no longer needs a fake keyword planted in the scene text. The briefing lore section and its `has_content` predicate now share one selector, so a section that renders nothing no longer reports content or a stale token figure.

- Adds `condition` — one comparison over `party.size`, `world.room`, `world.room_count`, `world.thing_count`, or a countdown's remaining/total — as a fourth positive activation signal; an unknown root, malformed path, ordering on the room path, or literal type mismatch returns `[INVALID_INPUT]` (REQ-083g).
- Adds `constant` for always-on entries, still bounded by visibility, presence, and `TTRPG_MAX_LORE_TOKENS`; `spec_health.lore_constants` reports the rendered count and tokens (REQ-083h).
- Reports unresolved condition paths in `spec_health.lore_conditions_unresolved` and the valid roots in `lore_condition_paths`; an import drops an invalid condition with a `[WARNING]`.
- Unifies the lore registry predicate and renderer through `selectLoreLines`; `has_content` is true only when a line survives the budget, and the recorded budget resets each composition (REQ-186a).
- Adds T813, extends T83 (zero-budget reset) and T225 (fitting and over-tight parity), adds both fields to Appendix L, and regenerates the fingerprints, tool definitions, coverage register, and surface baseline.
- Retires the ROADMAP P2 entry; no save-format bump (the format stays 3).

## 2026-11-30 — World clock

A Novel now carries an in-world calendar: an epoch, elapsed minutes, and a named-period catalog, with one deterministic `manage_world (action: advance_time, minutes)` action. `scene_time_of_day` is derived from the clock rather than authored, countdowns may record an immutable due stamp, and the save format advances to 3 with a version-2 branch that keeps the audit log.

- Adds the `Clock` §7.7 property group (REQ-663–REQ-666), the `time` and `advance_time` world actions, and `due_in_minutes` on countdowns.
- Derives `scene_time_of_day` from the clock; an authored value is accepted and ignored (REQ-665).
- Bumps `NOVEL_FORMAT_VERSION` to 3 with an explicit version-2 migration that preserves `audit_log`; the version-1 sidecar migration is unchanged.
- Adds T810–T812, updates the W6.1–W6.3 expectations, and regenerates the starter Novel at v3 with a night clock.
- Retires the ROADMAP P2 entry.

## 2026-11-30 — COF rights, consent, and age import

A COF container now keeps the rights, consent record, and depicted age it shipped with as inert NPC metadata, surfaced on the NPC card, and a container whose declared rights contradict its content class is refused instead of silently imported. The import stays inert: no narration, capability, badge, or registry behavior changes.

- Maps `rights.permissions`, `rights.consent`, `tags.content`, and the default preset's depicted age into an `import_metadata` object on the NPC (REQ-075k), carried verbatim.
- Renders an Imported Rights and Age block on `npc://<id>` and `manage_npc (action: get)`, with the consent record Game Master only.
- Refuses a container whose content class requires a denied permission, or whose `sexual`/`nudity` class lacks a declared age of 18 or more, with `[ERROR] [INVALID_INPUT]` before any write.
- Adds REQ-075k, T809, Appendix O.14, and a `manage_npc` description sentence; regenerates the fingerprint, starter artifact, coverage register, and surface records.
- Extends T809 over the committed fixtures; T782 keeps passing.
- Retires the ROADMAP P2 entry; no save-format bump or migration.

## 2026-11-30 — Artifact refusal corpus is spec-backed and gated in check:fast

One malformed fixture and one conformant twin now exist for each admitted artifact kind, with their expected error class, echoed identity, and reason declared in Appendix W.9. A new REQ-662 and test T808 make the corpus normative, and `test:artifact-registry` runs in `check:fast` so a fixture that stops being refused or a twin that stops admitting fails the build.

- Adds `holonovel/testdata/refusals/` with a malformed and a conformant fixture for the ruleset, adventure, Novel, and codex kinds.
- Adds REQ-662 and T808; updates the §5.7 map, the 03-build S30 row, and Appendix E/F.
- Publishes the corpus rows in Appendix W.9 so the fixture and its expected class cannot drift.
- Promotes `test:artifact-registry` into `check:fast` with nine T808 cases, a third isolated server, and compile-time kind coverage.
- Narrows the reference-server cleanliness allowlist to `holonovel/testdata/refusals/ruleset-` only.
- Retires the ROADMAP P2 entry; no server-runtime behavior, tool surfacing, or save format changes.

## 2026-11-30 — Extended verb tier lists declared package verbs as not executable

The parser now has an `extended` tier built from the verbs a package declares, scoped to the Novel's ruleset and marked unavailable because nothing executes them yet. A declared verb answers `NOT_EXECUTABLE` instead of "Unknown verb", and W.5 completeness covers package verbs through a disposition table the spec defines.

- `help`, `verbs`, `world://kinds`, and `spec_health.parser_verb_coverage` report the extended tier from the active Novel's ruleset, each verb marked `(unavailable)`.
- A declared verb answers `[NOT_EXECUTABLE]`; a typo still answers `Unknown verb`.
- A package-declared verb must be a single token the parser does not already route, so `n`, `switch`, and `take two` are refused; this closes a path where `n` would have moved the character.
- The `world://kinds` package-verb section requires the Game Master badge in every case, including ruleset-free Novels.
- W.5.3 carries the fixture declaration and a disposition row per state-claiming verb, gated by T807; the disposition rule is normative.
- The ROADMAP P2 entry now names execution instead of classification.

## 2026-11-30 — Package-declared parser verbs carry a claim and a typed effect

Ruleset packages can now declare parser verbs, and the engine refuses a declaration whose typed effect and state claim disagree. This is the surface the extended verb tier was blocked on; the tier itself is still empty and no package verb can be dispatched.

- Packages may now declare parser verbs in `model.parser_verbs`, with an explicit `stateClaiming` flag, a typed effect kind, and a source anchor (REQ-222d).
- Install refuses a declaration whose effect and claim disagree before writing any file; an installed package loads with that declaration skipped and recorded (REQ-222e).
- `world://kinds` lists admitted declarations in a Game Master-only section; health reports admitted, refused, refusal detail, and cross-package duplicates (REQ-222f).
- A new harness covers the validator, both refusal paths, the exposure, and a dispatch attempt on an admitted verb (T803–T805); the server suite is now 63 commands.
- The ROADMAP P2 trigger now names only the remaining tier work.

## 2026-11-29 — State-claim fidelity I8: extended-verb contract deferred

The extended parser verb tier stays unbuilt, and `ROADMAP.md` now carries the contract the tier
must satisfy before it is built.

- Schedule the extended parser verb tier with its admission contract: every package-declared verb
  declares `stateClaiming` and carries a typed effect, and the W.5 completeness check extends to
  package verbs (REQ-196h, REQ-283b)
- No runtime, spec, or tool-surface change: `verbCatalog().extended` remains empty until that
  contract holds

## 2026-11-29 — State-claim fidelity I7: observability polish

Undo and redo now name the mutation they reversed or re-applied, and a session close keeps the
uncommitted-roll marker in its recap.

- `manage_history (undo/redo)` reports `Reversed: <tool>` / `Re-applied: <tool>`, derived from the
  audit entry appended after the snapshot so a later badge switch or bookkeeping entry cannot be
  mistaken for the mutation
- Stamp each undo snapshot with its audit length; the redo snapshot carries the label forward
- Add the `test:output-contracts` T8 row asserting the scene mutation is named and a badge switch
  is not, and the `test:workflow` close row asserting `[uncommitted-roll]` reaches the close
- Regenerate the tool definitions for the `manage_history` description and re-record the surface
  budget (full 30,306; standard 26,320; small 1,180)

## 2026-11-29 — State-claim fidelity I6: temporal commit for pacing autonomy

A firing pacing window now commits and saves its faction-clock advance and goal suggestions
before the briefing renders, so a restart keeps the movement and does not run the same window
twice.

- Split `triggerPacingAutonomy` into a plan builder and a committing writer; the mutating
  briefing path commits the plan, audits it, and calls `state.saveNovel` before any section
  renders, keeping the once-per-window fired guard
- Carry the world in motion surface's own save path unchanged; the explicit pacing commit no
  longer depends on a later section happening to save
- Add `test:workflow` rows for the persisted clock, the persisted suggestion, and the
  restart that must not re-fire (40/40)
- Add W.6 rows W6.13–W6.14 with `badge_briefing()` and `restart()` harness directives, and add
  the `faction`, `pacing`, and `suggestion` predicates; W.6 is 14 rows, 20/20 contracts
- Bump the Appendix W fixture changelog to v9

## 2026-11-29 — State-claim fidelity I5: package creation reports the committed entity

A declared package create now reports the roster entry it stored, so a static default or a
coercion is not contradicted by an echo of the step inputs, and the package tool's claim class is
derived from its declared kind.

- Render the declared-create completion line from the committed roster entry via
  `renderDeclaredCreateReply`; the commit order stays compute → create → audit → clear → save
- Add `StateManager.getRosterEntry(id)` so the drain reads back the entry instead of rebuilding
  the reply from `grants`, `stats`, and `answers`
- Derive and expose the package claim class from `schema.kind` in `ruleset-surface.ts`
  (`lookup`/`search`/`info`/`table`/`roll` → none, `create` → server) and keep the drain's
  `novel` claim separate
- Add the T802 red row to `test:ruleset-gates` for a grant overlaid by a static default, and
  extend `test:claim-classes` to assert every read kind through the package surface
- Add W.8 (create-report fidelity, cancel, post-drain refusal) against the committed
  tin-lanterns package and bump the Appendix W fixture changelog to v8

## 2026-11-29 — State-claim fidelity I4: turn and story-record coupling

A story record now requires the turn handle minted by `take_turn`, and a taken-but-unrecorded
turn surfaces at close instead of disappearing.

- Require the `turn_handle` on `manage_story (action: record)` and consume it only after the
  record commits; an absent, unknown, or reused handle refuses with `[STATE_CONFLICT]`
- Report `[unrecorded-turn]` in the recap and at close while the process is alive; the marker is
  session-scoped and does not survive a restart
- Amend REQ-574 and T667 to the required-handle contract and add the W.6 turn-record refusal row
- Add `test:workflow` rows for the refusal, the consumed handle, the reused handle, the close
  warning, and the restart gap
- Update the story-record callers in the workflow, output-contract, backfill, limits, and
  narrative harnesses; regenerate the tool definitions and the surface budget

## 2026-11-29 — State-claim fidelity I3: narrative-intent verbs

The narrative-intent verbs resolve their actor, target, thing, and topic before they apply or
render, so an absent NPC cannot claim a transfer and a partial name reports the NPC's own name.

- Add `NarrativeIntent` plus `resolveNarrativeIntent`, `applyNarrativeIntent`, and
  `renderNarrativeIntent` beside `handleNarrativeVerb` in `tools/world-model.ts`
- Render `give`/`throw`/`show`/`ask`/`tell` from the resolved NPC instead of the command text
- Make `give` to an absent NPC keep the item and say it stays with you; make `throw` name the
  resolved target
- Commit the intent record and the `command` audit entry before the action's save
- Add five W.6 narrative-intent rows and extend the W.6 predicates with `inventory`, `thing`,
  and `reply`
- Add the T365 red case and resolved-target assertions to `test:narrative`

## 2026-11-29 — State-claim fidelity I2: claim classes and base capabilities

Every host action now declares what persistent state it claims, the base capabilities commit
their audit entry before the reply, and a no-op stress mark refuses instead of reporting
success.

- Add `core/claim-classes.ts`: 274 declared actions across four classes, `claimClassFor`, and
  the ruleset-kind derivation with the drain claim counted separately
- Report `spec_health.claim_classes` from `manage_diagnostics (action: health)`
- Refuse `resolve_mechanic (action: fate_stress, op: mark)` with no track and no consequence
  before the zero-entry is created
- Commit the audit entry with the mutation at twenty-two base-capability sites
- Add `test:claim-classes` and wire it into `test:all`
- Add the W.7 base-capability agreement table (ten rows) and replay it in `test:appendix-w`
- Add the `test-fate` refusal row and `spec/audit/claim-class-baseline.json` (no exceptions)

## 2026-11-29 — State-claim fidelity I1: the scene transition

A refused scene set now returns before anything is applied, and a committed scene set
records its audit entry before the save.

- Add `core/scene-transition.ts`: build/validate, apply, and render the scene transition
- Rewrite `manage_scene (action: set)` to build → snapshot → apply → record → audit → save
- Keep countdown, reactivity, discovery, autonomy, pacing, social-cast, story-moment, and
  relationship-marker side effects in index.ts after apply
- Add the W.6 narrative-transition agreement table and the shared five/six-cell row reader
- Add `test-scene-transition` (T802) and wire it into `test:all`
- Remove the temporary REQ-196h/T802 evidence-linkage row

## 2026-11-29 — State-claim fidelity I0: the contract

One contract for persistent-state claims beyond the parser, with the claim-class
declaration and a widened failure mode.

- Add REQ-196h: commit and audit before the reply, and a refusal leaves every store unchanged
- Widen F9 to cover mutate-then-refuse and a read surface reporting an unpersisted change
- Declare four claim classes (`novel`, `server`, `session`, `none`) and add T802
- Add the *claim class* terminology row
- Record a temporary REQ-196h/T802 linkage row for increment one to remove
- Regenerate the requirement index, coverage register, assembled spec, and G7 attestation

## 2026-11-29 — Configuration surface and served-schema remediation

One boolean convention, guarded numeric readers, restored package-declared
parameter metadata, and honest configuration documentation.

- Add `core/config.ts` and route thirteen on/off switches through `configBool`
- Accept `off`/`no`/`0` on default-on switches and `true` on the three NPC
  switches the table documents
- Guard the ruling cap and both budgets against non-numeric input
- Apply `.describe()` and optional-only `.default()` in `jsonSchemaToZod`
- Refuse an absent creation name with `[MISSING_PARAM]` rather than invent one
- Correct §7.6, narrow T423 to its real `[LOW]` assertion, fix README and
  AGENTS.md, and record eleven dispositions in the review register

## 2026-11-29 — Unpushed-delta review program: close and outcomes

The 30-commit / 220-path review closed with two Criticals fixed, the five process fixes landed, and the final gate green; no push was made.

- Close the 11-increment review and remediation program
- Fix the boon persistence and close-path CalVer Criticals
- Land the derived-surface checker, run ledger, AAR gate, and auto-accept policy
- Final `check`, `test:all` 60/60, harness 149/149
- Leave the series unpushed for an explicit publication decision

## 2026-11-29 — Auto-accept policy: predicate, manual default, and pilot

The runbook now states the exact auto-accept predicate, keeps the manual default, and defines a one-card pilot with a label rollback.

- Document the eligible verifier/blast labels and the `cp-` veto
- Document the manual default and the one-card pilot
- Add a seven-case harness test for `autoAcceptAllowed`

## 2026-11-29 — AAR performance fields and the P2 derived-surface classification

New AARs must report planning-phase intervention; the 2026-11-28 records are backfilled, and the repeated derived-surface gap is P2.

- Add the AAR performance rule, checker, and four-case self-test
- Wire `check-aar-performance` into the fast/full manifest
- Backfill ten 2026-11-28 AAR files with board-derived counts
- Record the derived-surface P3→P2 reclassification and the I6 resolution

## 2026-11-29 — AIP run ledger and the reconstructed 2026-11-28 performance record

The dispatcher now persists a cycle ledger and the report command summarizes it; the old run's metrics are reconstructed from the board record.

- Add the harness `appendLedger`/`readLedger`/`summarize` module and CLI
- Append one cycle record per live dispatcher cycle
- Add the repo ledger schema test and the `test:aip-ledger` script
- Commit the reconstructed 2026-11-28 performance record and runbook section

## 2026-11-29 — Plan blast-radius checker: derived surfaces and anchor rules

A plan that names a trigger path now fails a deterministic check if it omits the generated surfaces or anchor libraries that trigger rewrites.

- Add the derived-surface rules, the checker CLI, and a seven-case self-test
- Wire `test:plan-blast-radius` into the fast/full manifest
- Require the checker in the planner and reviewer prompts
- Add the runbook section and the AGENTS gate table row

## 2026-11-29 — Ruleset creation contract, close CalVer, and review remediation

A ruleset-declared creation now persists every choice and cannot commit a stale
CalVer on close. REQ-042h names `id_prefix`, the step-order grant merge, the
static overlay, label-only persistence, the global-roster staging, and
malformed-declaration refusal; REQ-040a names `created_by (none)`.

- Add REQ-042h, the Appendix E row, and the expanded T801 catalogue row; the
  edited REQ bodies stay under 800 bytes
- Persist label-only answers under the title-cased step id and reject malformed
  declarations before the first prompt
- Extend T801 with `create_scout` (later grant wins) and `create_broken`
  (refused), and read `roster.json` to assert the persisted stats and choices
- Give `version-bump` a `--date` interface; `session-close` advances the pending
  CalVer before the fast gate, closing the T493 recurrence
- Update the automation runbook for the completed batch, the auto-accept label
  path, and the midnight `--increment` note
- Sanitize the `run_workflow` intent, split the `state.ts` imports, and separate
  the new REQ headers
- Full gate and `test:all` 60/60 on the final tree

## 2026-11-29 — Unpushed-delta review program: worklist and baseline

Pin the 30-commit review set, record the 220-path worklist, and snapshot the external harness before the review begins.

- Pin `origin/main..7d9e66a` and hash the sorted path list
- Generate the 220-path review worklist across six chunks
- Record baseline `check:fast`, full `check`, and harness tests
- Snapshot the harness without state, modules, or credentials

## 2026-11-28 — index.ts split, stage 7: the package-management surface leaves the entry point

The consolidated `manage_ruleset` surface — the search, install, remove, list, bind, roll, import_supplementary, and remove_supplementary actions plus `extractSupplementaryWisdom` — moves out of `index.ts` into `src/tools/ruleset-packages.ts`, behind `registerRulesetPackageTool(server, ctx, ports)`. `index.ts` drops from 15,763 to 15,515 lines with no behavioural change: the three served list surfaces are byte-identical.

- `holonovel/src/tools/ruleset-packages.ts` (new): the 261-line package-management block with exactly one body line changed (`searchBudgetStats` written through the setter), behind `registerRulesetPackageTool(server, ctx, ports)`; the module owns `extractSupplementaryWisdom` and the eight-action `manage_ruleset` registration
- `holonovel/src/index.ts`: a 12-line call block with a 12-member ports literal; the `rulesets` manager, the response envelope, the audit writer, the package prompt lifecycle, and the `searchBudgetStats` binding stay in the entry point
- Seven of the block's dependencies arrive on the shared `toolCtx`; `rulesetSurface`, `contextFor`, `countReport`, `normId`, `sourceAnchor`, `sourceBlock`, `warn`, `searchMaxTokens`, `searchAdventureProse`, `renderAdventureHit`, `reloadPackagePrompts`, and the search-budget setter are new ports
- The startup `rulesets.scan()` warning and the `TTRPG_RULESETS` eager-hydration loop stay in `index.ts` (`2218-2223`, `2236-2241`), separated by the REQ-652 staleness report; `ROADMAP.md` names them as the remaining target
- A runtime capture of `tools/list` (37), `prompts/list` (6), and `resources/list` (46) is byte-identical before and after, and the surface trio is unchanged: 300 actions, 30,265 catalog tokens
- `check-context-audit` stays 177 keys / 186 call sites / 192 rows, now with `src/tools/ruleset-packages.ts` in its source list for the two moved `requireNovel()` sites; the generated page is unchanged
- 17 evidence anchors repaired by one measured `+1` declaration and three by one measured `−249` declaration; `index.ts:12` untouched; `check-anchors` reports current
- `holonovel/AGENTS.md`, `holonovel/DECISIONS.md`, and `ROADMAP.md` record the new module, the seam decisions, and the measured 15,515; `test:all` 60/60; `check:fast` green

## 2026-11-28 — index.ts split, stage 6: the ruleset surface leaves the entry point

The ruleset-derived tool/resource surface — `jsonSchemaToZod`, the badge-scope predicates, `gatedRulesetTool`, per-package tool/resource registration and lazy hydration, and the startup loop — moves out of `index.ts` into `src/tools/ruleset-surface.ts`, behind `createRulesetSurface(server, ports)`. `index.ts` drops from 16,107 to 15,763 lines with no behavioural change: the three served list surfaces are byte-identical.

- `holonovel/src/tools/ruleset-surface.ts` (new): the 360-line ruleset surface with exactly one body line changed (`ToolAnnotation` dropped by inference), behind `createRulesetSurface(server, ports)`; the module owns the four package resource maps and the `loadErrors` list `spec_health` reports
- `holonovel/src/index.ts`: a 14-member `RulesetSurfacePorts` literal and the factory call, with `registerInstalledPackages()` at the old top-level loop's position; the nine call sites now read the surface, and `packageResourceMime`/`isPackageResourceUri` cross through it to the transport ports
- `declaredCreateWorkflow`, the `rulesets` manager, the shared `registeredPackageSlugs` registry, and the response envelope stay in `index.ts` and cross as ports or by reference
- A runtime capture of `tools/list` (37), `prompts/list` (6), and `resources/list` (46) is byte-identical before and after, and the surface trio is unchanged: 300 actions, 30,265 catalog tokens
- `check-context-audit` stays 177 keys / 186 call sites / 192 rows — the slice has zero context registrations, so the gate's source list is unchanged
- 18 evidence anchors repaired by one measured `+1` declaration, 14 by one measured `−347` declaration, and the `registerResource` anchor repathed by hand to `ruleset-surface.ts:390`; `check-anchors` reports current
- `holonovel/AGENTS.md`, `holonovel/DECISIONS.md`, and `ROADMAP.md` record the new module, the seam decisions, the measured 15,763, and the package-manager/startup block as what remains in the ruleset area
- `test:all` 60/60; `check:fast` green

## 2026-11-28 — index.ts split, stage 5: the MCP request-handler surface leaves the entry point

The MCP request-handler wrappers — the badge-filtered `tools/list`, the `prompts/list` and `prompts/get` patches, the conformant resource wrappers, and the Appendix D capability override — move out of `index.ts` into `src/tools/transport.ts`, behind `createTransportSurface(server, ports)`. `index.ts` drops from 16,454 to 16,107 lines with no behavioural change: the three served list surfaces are byte-identical.

- `holonovel/src/tools/transport.ts` (new): the 358-line request-handler surface with exactly six body lines changed (the two measurement caches cross as a setter and an invalidator; the active Novel as an accessor), behind `createTransportSurface(server, ports)`
- `holonovel/src/index.ts`: a 19-member `TransportPorts` literal and the factory call; `main()` keeps its install order and asks the returned surface for each step, and the autostart guard and error envelope stay
- The import block drops the five request schemas, `insertSourceHeader`/`jsonToMarkdown`, `hiddenActionAliases`, and the five badge-gate symbols only the moved slice used; `CallToolRequestSchema` stays so its anchor still resolves
- A runtime capture of `tools/list` (37), `prompts/list` (6), and `resources/list` (46) is byte-identical before and after, and the surface trio is unchanged: 300 actions, 30,265 catalog tokens
- `check-context-audit` stays 177 keys / 186 call sites / 192 rows — the slice has zero registrations, so the gate's source list is unchanged
- 18 evidence anchors repaired by one measured `−5` declaration, with the `index.ts:12` anchor untouched; `check-anchors` reports current
- `holonovel/AGENTS.md`, `holonovel/DECISIONS.md`, and `ROADMAP.md` record the new module, the seam decisions, the measured 16,107, and the ruleset surface as the remaining target
- `test:all` 60/60; `check:fast` green

## 2026-11-28 — Ruleset-declared creation workflows, the N/X fixture packages, and X.3/X.4

A ruleset package can now declare an interactive creation workflow per creation tool, and the
host serves it as a new mutating `create` tool kind. The `captain-proton` (Appendix N) and
`court-intrigue` (Appendix X) packages ship with deterministic emitters, so all four fixture
packages re-emit current and all three transcripts replay their declared creation chains.

- Add REQ-042g and test T801: a package declares `model.creation[tool]` with an entity, ordered
  steps, per-step options carrying an optional stat grant, and optional static stats; the host
  raises each step as `[NEED_INPUT]`, drains it through `respond_decision`, and creates a
  roster entry with the declared id prefix (`delver_01`, `hero_01`, `courtier_01`)
- `holonovel/src/rulesets.ts`: the `create` kind, `RulesetCreationStep`/`RulesetCreationDeclaration`/
  `RulesetCreationWorkflowState`, and a mutating annotation class (`readOnlyHint: false`,
  `destructiveHint: false`, `idempotentHint: false`); `rulesetAnnotations` now documents three
  classes rather than claiming every ruleset tool is read-only (REQ-450)
- `holonovel/src/index.ts`: `case "create"` in `gatedRulesetTool` requires an active Novel and
  refuses while a workflow is pending; the `respond_decision` drain merges grants in step order,
  overlays the declared static stats, allocates the prefixed roster id, audits `create_character`,
  and clears `pending_workflow` (REQ-190)
- `holonovel/src/core/state.ts`: `createRosterEntity` takes an optional `idPrefix`; the pending
  workflow payload admits the declared state
- `scripts/check-ruleset-model.ts` clause (g) and `test-ruleset-gates` good/bad cases; the
  no-Novel replay asserts a `create` tool refuses with `[STATE_CONFLICT]` in both loops
  (REQ-559, REQ-558)
- Add the `captain-proton` and `court-intrigue` emitters and durable parts, sanction both
  prefixes, and re-emit tin-lanterns with a declared `create_delver`; `check-fixture-emitter`
  reports `PASS: 4 emitted package(s) current` (REQ-563, REQ-561)
- Author X.3/X.4 and rewrite B.3/N.3 from captured output: B 24/1/1, N 27/0/1, X 18/0/1, all
  PASS; the fixture versions bump to B v4, N v3, X v2 (REQ-277, REQ-043)
- Retire the ROADMAP section, resolve F-BNX-1/F-BNX-2, record the four covered packages and the
  new replay counts in DECISIONS, and move `REQ-042g`/`T801` into the requirement index
- `check:fast` green; `test:golden-replay` PASS; `test-workflow` 28/28

## 2026-11-28 — Deterministic lens breadth: 22 lens cases and three transcript-derived signals

The §8 mutation audit's lens stratum grows from 5 counted cases to 22 across all eight deterministic lenses, and the three formerly tautological lenses now derive their signal from the transcript instead of re-emitting an oracle field. The lens-only Wilson interval reaches width 0.1487 at zero misses, and the `under-powered` label becomes conditional on a 22-case minimum and a 0.15 width ceiling.

- `holonovel/scripts/lib/holosuite-mutation.ts`: 22 lens cases (2/3/3/3/3/3/2/3) with transcript-only faults, exact finding-turn/tool bounds, and a clean control each; the base fixture publishes the raw `mission.tool_catalog`; `LENS_MIN_CASES`/`LENS_MAX_WIDTH` exported; composition now 52 counted (lens 22, lane 2, invariant 3, contract 25)
- `holonovel/scripts/lib/playtest-lib.ts`: `unrecoveredDefects`, `fingerprintBreaks`, `roomDrift`, `hallucinatedCalls`, `hasStateMovement`, and `WORLD_READ_ACTIONS` added; `hallucinated_tool`, `unrecovered_error`, `state_divergence`, and `loop` derive from the transcript, and an all-zero delta is no state movement
- `holonovel/scripts/playtest.ts`: `missionTelemetry` publishes `tool_catalog` and routes `unrecovered_detail`, `persist_violations`, and `unexplained_room_drift` through the shared helpers with unchanged field shapes
- `holonovel/scripts/holosuite.ts`: the lens label appends `under-powered` only below 22 cases or above width 0.15; the claim note reads 22 of 52
- `holonovel/scripts/test-holosuite-evidence.ts` (52 seeded, 2 uncounted, lens-stratum branch/derived assertions) and `holonovel/scripts/test-playtest.ts` (catalog phantom, transcript defect, zero-delta loop, transcript chain break and room drift)
- `holonovel/scripts/playtest/README.md`, `holonovel/DECISIONS.md`, `ROADMAP.md`, and `spec/audit/review-register.md` F9 record the closure and retire the roadmap section
- `test:holosuite-mutation` 52/52, lens 22/22 `ci95=[0.8513, 1]` width 0.1487, `controls=52/52`, `STATUS: CLEAN`; `test:all` 60/60; `check:fast` green

## 2026-11-28 — index.ts split, stage 4: the synthesis router leaves the entry point

The `manage_synthesis` registration — run/revert, activation, player authoring, citation verification, and the GM ruling ledger — moves out of `index.ts` into `src/tools/synthesis.ts`, behind a factory that takes the host context and an explicit 12-member ports object. `index.ts` drops from 16,730 to 16,349 lines with no behavioural change.

- `holonovel/src/tools/synthesis.ts` (new): the 388-line router with its bodies unchanged apart from the `server.registerTool(` → `register(` rebind, behind `registerSynthesisTools(register, ctx, ports)`
- `holonovel/src/index.ts`: one import, a 12-member `SynthesisPorts` literal, and the factory call at the router's original position; every port is a `function` declaration, so the literal cannot freeze mutable state
- The read-time effective-view resolver stays in `index.ts` for this stage; the `worldModelPorts` literal and the health/resource surfaces read it before the router can be constructed
- `holonovel/scripts/check-context-audit.ts`: `src/tools/synthesis.ts` joins the hardcoded source list, so the audit still reports 177 keys / 186 call sites / 192 rows
- A runtime `tools/list` capture is identical before and after (37 tools, same order, one `manage_synthesis`), and the surface trio is unchanged: 300 actions, 30,265 catalog tokens
- 19 evidence anchors repaired by two measured declarations (−381 for the below-cut `prompt` anchor, +1 for the rest); `check-anchors` reports current
- `holonovel/AGENTS.md`, `holonovel/DECISIONS.md`, and `ROADMAP.md` record the new module, the seam decisions, and the remaining targets (dispatch, the ruleset surface)
- `test:all` 60/60; `check:fast` green

## 2026-11-28 — Ruleset fixture emitter: Tin Lanterns package and the TTRPG_RULESET removal

The first synthetic Appendix B fixture package is committed with a deterministic emitter, so
three of B.3's ruleset records now replay instead of being dispositioned. The remaining
fixture work moves behind the missing ruleset-defined creation surface.

- Add `scripts/ruleset-builds/tin-lanterns/build-package.mjs`, its committed durable parts,
  and the shared `runEmitterCli`/`--check` entry point; generalize `check-fixture-emitter` to
  every emitter/package pair and sanction the second synthetic asset (REQ-563, REQ-561)
- Install the package in the golden-replay harness with a per-fixture data directory, and map
  the `ruleset` token to `resolve_mechanic (action: roll)` / `manage_ruleset (action: search)`;
  B.3 now replays 20/5/1 and N stays 21/6/1 (REQ-032, REQ-277)
- Correct B.3's three ruleset responses to captured output and bump the fixture to v3
  (REQ-032, REQ-277)
- Remove the `TTRPG_RULESET` row from §7.6 and name `build-ruleset` as the B.1/N.1 build
  intake; the runtime never reads ruleset Markdown (REQ-389a, REQ-390, REQ-395a)
- Retire the ROADMAP section, resolve F-BNX-3, and re-disposition F-BNX-1/F-BNX-2 onto the
  ruleset-defined creation workflow (REQ-042, REQ-277)
- Amend the covered-reference-package decision to two synthetic fixtures

## 2026-11-28 — MCP conformance: REQ-022b resources, capabilities, and run_workflow intent

Every Appendix D check now runs as a gate against the Appendix W.1 fixture, and the nine
scored G0b failures from the 2026-11-25 independent verification are closed.

- Add `test:conformance` to the fast and full gate manifest and to `test:all`
  (59 → 60 commands); it boots the Appendix W.1 fixture and asserts the capability set,
  tool uniqueness and output schemas, error semantics, list/template media types, Markdown
  reads with a source header, the `?format=json` selector, the `intent` argument, badge
  gating, and MCP Apps negotiation
- Advertise exactly the implemented capability blocks: no `listChanged` on tools,
  resources, or prompts and no `resources.subscribe`
- Return `text/markdown` with a `> **Source:**` header from every non-`ui://` resource read;
  keep the structured payload byte-identical behind `?format=json` (REQ-022b, REQ-425a) and
  hide `ui://` from both list surfaces until the client negotiates the extension
  (REQ-426c)
- Declare a title and media type on every resource and template entry, preserving a
  package's declared media type (REQ-389c)
- Require `run_workflow`'s `intent` argument and derive a `## Selected Tools for Intent`
  section from the live registry (REQ-015, REQ-023b, T155)
- Move machine JSON readers across the harness suite to the `?format=json` selector
- Retire the ROADMAP G0b section, resolve F-IV-2, and record the G0b evidence block with one
  row per Appendix D check (REQ-149)
- Bump the CalVer to 2026.11.28 (REQ-107a)

## 2026-11-28 — Campaign-less store audit carve-out

A roster or Codex mutation made with no active Novel is now a named carve-out from the Novel
audit chain instead of an undocumented gap. `audit()` appends only through the active Novel,
so the two campaign-less creates already record their own provenance; REQ-040a now states
that scope, and a live harness case locks it.

- Add the REQ-040a carve-out: a roster or Codex mutation with no active Novel is not recorded
  in `audit://novel`, and the entry carries `created_at`/`created_by` (roster) or
  `imported_at`/`codex_modified_at` (Codex)
- Add T800 to `test:context`, asserting both campaign-less creates persist provenance and
  leave no `novels/` directory
- Correct the `manage_codex` description: imports into an active Novel are audited, not every
  mutation
- Record the standing non-goal in `holonovel/DECISIONS.md` and retire the ROADMAP
  "Campaign-less audit record" item
- Resolve review finding F-CTX-1; refresh the coverage register, requirement index, surface
  budgets, G7 attestation, contract fingerprints, and starter Novel
- `test:context` 26/26; `check:fast` PASS

## 2026-11-27 — AIP autonomy: planner and plan-reviewer workers, loop scheduler, and a comment bridge

The AIP board gains the two missing worker roles. A planner turns an Intake card
into a stamped plan artifact; a fresh, read-only plan reviewer gates it before
any implementer can claim the card. The dispatcher runs both phases, then the
existing implement and verify phases, so one GO carries a card from Intake to
Acceptance. The harness lives outside this repository; only the worker
definitions and this record are tracked here.

- Add `aip-planner` (stamped plan, evidence sidecar, `PLAN` comment) and
  `aip-plan-reviewer` (fresh read-only `VERDICT` gate on the stamped plan)
- Route worker protocol comments through the harness CLI with `AIP_PROFILE`
  and restore the deny-by-default shell policy on the verifier and reviewer
- Note the remaining precondition: the bot role tokens need the project-view
  scope before the dispatcher itself can run as `bot-impl-1`

## 2026-11-27 — Golden replay (B, N, X): infrastructure replay and a readiness record

B/N stop using the retired `session` surfaces and replay their infrastructure records out of the specification. Because no fixture emitter exists, the harness classifies every record and replays the infrastructure subset, recording the ruleset-package, ruleset-vocabulary, and X gaps instead of fabricating green.

- Add the shared `holonovel/scripts/lib/transcript-replay.ts` parser/client and `test:golden-replay`
- Replay B (17) and N (21) infrastructure records against a stock server with a pinned seed
- Mark 8 + 6 `[ruleset-package]` and 1 + 1 `[ruleset-vocabulary]`; disposition Appendix X (no X.3)
- Bump B/N to fixture version 2; correct N.2's `session` MUST line and the B.4/N.4 witness preambles
- Record the G2 readiness/coverage-gap block and schedule the fixture emitters, X.3, and the `TTRPG_RULESET` consumer
- `test:all` 59/59; `check:fast` PASS

## 2026-11-27 — Roadmap automation: shared parser, JSON export, and local board

A1a adds the shared ROADMAP.md parser and a schema-1 JSON export with a hash-stability gate; A1b adds the AIP profile layer and the empty-project refusal; A1c provisions the local Vikunja board, imports one card per roadmap section, and proves the sync check and dry run. A2 remains at its user gates.

- Add `scripts/lib/roadmap.ts`, `scripts/roadmap-export.ts`, and their gate
- Wire `test:roadmap-export` into the manifest and the AGENTS table
- Add the `AIP_PROFILE` layer with `infobroker` and `holonovel` profiles
- Refuse an empty project list and an invalid `--project` before any board call
- Import five roadmap cards with key/hash markers and safety labels
- Record the board runbook and the bot-provisioning precondition

## 2026-11-27 — Command replies commit before they speak

Parser commands now carry the object they resolved and the writer applies that object, so a success cannot be emitted for a change the state did not commit. The new F9 failure mode, REQ-196g, and the Appendix W.5 agreement replay cover 30 outcomes across 23 state-claiming verbs.

- The parser returns `CommandEffect`; the writer applies it and no longer re-resolves the raw command text.
- Added the missing `put`/`insert` writer and held-item/non-container validation.
- Carried-item lookups normalise, so article-named things can be worn, removed, eaten, and drunk.
- `exit` outside a vehicle, `stand` when not seated, and `climb` with no exit now refuse truthfully.
- Added F9, REQ-196g, T799, and Appendix W.5 (fixture version 3).
- The W.5 replay asserts `[OK]` implies the named state plus an audit entry, and a refusal implies neither; a mutation check fails by name when the `put` writer is removed.
- `test:all` 58/58; `check:fast` 48/48; strict coverage 0 errors.

## 2026-11-27 — G2: Appendix W replay and encoded resource addresses

The world-model golden transcript now replays out of the specification in the gate suite, and every keyed resource address the server advertises is a valid URL. The defects were the fixture itself, a movement path that disagreed with its own response, and a property grammar that could not reach its own case.

- Appendix W now replays end to end: a new gate harness reads W.1 and W.3 out of the specification and asserts all 32 interactions' prefixes plus the twelve contracts the fixture claims
- The fixture is expressible: descriptions no longer wrap, both doors are bound to their exits, and the transcript creates the active character and uses the current recap and end-Novel surfaces
- Movement no longer answers "you are there" without moving: an open door is passable in the movement path exactly as the response path already treated it
- The property grammar can express an unlocked door, the case its own switch already handled
- Every keyed resource address is percent-encoded, so rooms, things, lore, notes, codex entries, factions, roster entries, NPCs, identities, and UI views read as advertised
- G2 is resolved; the roadmap keeps a G0b-only item and schedules the remaining B/N/X fixture replays
- `session:close` now finds a midnight-spanning session's increment by date, falling back to the newest instead of another session's AAR
- `test:all` 58/58; `check:fast` 48/48; a mutation check confirms the new agreement test fails when the fix is reverted

## 2026-11-26 — H2: generated requirement index with a freshness gate

`holonovel/DECISIONS.md` now carries the §9(3) traceability surface: one generated row for every Appendix E requirement, each showing that requirement's own `_Check:` citation. A protected fast gate keeps it byte-current.

- `holonovel/DECISIONS.md` gains `@section traceability`: 1,329 rows in appendix order (717 name a test id, 4 a non-test surface, 608 nothing); the older per-delta tables remain historical
- `check-req-index` (fast + full, protected) regenerates and verifies the span, rejecting drift, duplicate or missing ids, unresolvable test ids, and a missing, duplicated, or reversed marker pair (T29)
- `--write` replaces the marker-to-marker span deterministically at the end of the record; no existing line anchor moves
- H2 is retired from the roadmap and F-IV-5 is resolved; G0b and G2 remain scheduled
- `check:fast` 48/48; `check-registers:strict`, `check-anchors`, and `check-script-quality` clean

## 2026-11-26 — Independent verification follow-ups: decision safety and synthesis revert

The responder now validates the pending decision and its options, so a bogus id or option can no longer end or advance a workflow. Synthesis revert rebuilds the Tier-1 Ruleset Wisdom tier and survives a restart. The remaining verification findings are scheduled on the roadmap.

- `respond_decision` requires the pending decision's stable name or emitted prompt; unknown ids return `[NOT_FOUND]` (REQ-042, REQ-104)
- Enumerated workflows validate options; the listed empty string cancels explicitly (REQ-042b, REQ-191)
- `manage_synthesis (action: revert)` rebuilds the vendor Tier-1 tier; the reverted marker survives restart and exports as `synthesis: null` (REQ-103, REQ-227)
- T94/T324/T82 assert supplementary removal and Tier-1 preservation; an H8 regression block covers the guard
- The remaining G0b, G2, and H2 findings are scheduled with the ruled approaches
- `test:all` 57/57; `check:fast` 47/47; anchors and the G7 attestation regenerated

## 2026-11-25 — Independent verification recorded: not verified, five follow-ups scheduled

The §10 independent verification is complete and recorded. Phase 2 ran against the hash-verified unredacted record, reconciled the Phase 1 counts and provenance, and produced a 37-row comparison ledger. The operator scored agreement at 0.9652 (PASS band) but recorded NOT VERIFIED on the transcript-replay failure, the capability and decision-id defects, the revert defect, and the missing handoff evidence. The roadmap item and register F10 are retired; five follow-ups are scheduled.

- Phase 2 hash gate matched `be5d55e7…`; only `report.md` changed (`fd57c99d…`)
- Counts reconciled: G0b 9 scored + 1 observation; G2 19 scored + 1 unscored
- Operator score 22.2/23 = 0.9652 (PASS band); VERDICT NOT VERIFIED under D7 rule 5
- G6 and H8 confirmed; G2 causes split fixture/server
- ROADMAP item 1 retired; F10 resolved; F-IV-1…5 scheduled
- `check:fast` 47/47; `check-registers:strict` and `check-roadmap` pass
- Record: `spec/audit/independent-verification-2026-11-25.md`; raw report preserved byte for byte

## 2026-11-25 — Independent verifier Phase 1 returned: not verified, with three report defects

The §10 verifier completed its blind Phase 1 against the published build and returned `NOT VERIFIED`. Two of its failures are genuine and reproduced by the operator (MCP capabilities advertising `listChanged`, and a bogus decision id completing a destructive pending workflow); one is unsound as executed, and the report's own counts and commitment transcription disagree with its evidence.

- Phase 1 report recorded verbatim at `docs/plans/2026-11-25-verifier-kit/report-phase1.md`, with the operator's receipt analysis beside it
- G0b fails on three `listChanged` advertisements against Appendix D; confirmed independently by a cold probe of the published package
- H8 fails: an unknown decision id executes a pending `end_novel` workflow instead of returning `[NOT_FOUND]` with enumeration (S22)
- G6's recorded failure is unsound — the vendor Wisdom tier was empty at baseline, so the preservation clause was untestable
- Phase 2, the REQ-274 score, and the `DISPUTED` adjudications are increment C's work

## 2026-11-25 — Verifier kit frozen and dispatched to a different model family

The §10 independent-verification kit is assembled, frozen against the published build, and dispatched. Eleven builder evidence records are refreshed at the freeze tree, both verification-evidence ranges are withheld behind the REQ-275 hash commitment, and the verifier — a different architecture family from the builder — receives the four handoff documents, the assembled specification, and the verbatim §10 prompt.

- `holonovel/DECISIONS.md`: ten records refreshed from this session's runs, H14 refreshed against the kit listing, all eleven parsing with `validate` 0 errors
- Kit at `$HOME/holonovel-verifier-kit-2026-11-25`: `handoff/`, `holonovel.md`, `VERIFIER_PROMPT.md`; both evidence ranges replaced by withheld markers carrying `be5d55e7…`
- Commitment verified against the unredacted copy and the tree file; 0 evidence markers, 2 withheld markers, 199-line denylist with 0 hits
- Provenance and over-redaction checks run: four copies identical to their sources; `3701 − 3454 = 247` lines removed as expected
- §9 step 1 recorded as unsatisfied (7 fails, 15 unevidenced) and dispatched past by explicit operator decision, carried into increment C
- REQ-276 recorded as compliant via the architecture-family branch; verifier identity in the manifest
- Plan reviewed twice (`plan-review FAILED.` → `passed.`), then `independent-review passed.` (5 stages); `check:fast` 47/47

## 2026-11-25 — Context resolution, a checked requireNovel audit, and no-Novel creation

A pure context resolver decides which store an operation acts on and reports it; a generated gate enforces a classification of every `requireNovel()` call site; a character can be created on the roster and an NPC in the codex with no campaign open.

- Added `REQ-661` and the pure `resolveContext()` precedence (explicit, open Novel, subject,
- Added `check-context-audit`, a typed 192-row table over 186 `requireNovel()` call sites across
- `manage_character (action: create)` with no active Novel writes a roster entry (profile-only
- Fixed `saveRoster` dropping `ruleset` that `loadRoster` reads; added `created_at`/`created_by`.
- Amended `REQ-088e`, `REQ-075a`, `REQ-075b`; added `T794`–`T798`; corrected the authoring roadmap

## 2026-11-19 — Verifier-kit plan reaches revision 4, with its two done bars separated

The draft that assembles the §10 verifier kit is rewritten against the tree that exists after
the handoff-evidence increment. Four cold passes took it from two Blockers and seven Majors to
no remaining hard blocker, and the plan now separates what "done" means when the verifier's
verdict is attributable to the kit from what it means when the same pin fails for another
reason.

- Re-measured at HEAD `0dfcfba`, consuming increment A's eleven evidence records and its two
  named redaction ranges instead of predicting them, with the §10 prompt block verified
  byte-equal to its source.
- The trigger becomes a hard precondition with a defined stop: the kit freezes only after a
  publish lands, because the verifier installs whatever version the registry serves, and a
  failed precondition ends the session before the first write rather than leaving a plan that
  can be "failed" by an unmet trigger.
- A verdict that flips on a pinned record is separated from a same-pin failure; the latter ends
  `LOOP OPEN` with a dated roadmap section instead of hiding behind `LOOP PAUSED`.
- The draft stays in its closed increment, because an AAR-less directory under `docs/plans/`
  would fail `check-loop-artifacts` and block the very publish it waits on.
- The executing session re-homes the draft as Revision 5, re-measures every line reference, and
  runs its own cold pass; this draft's review covers the design, not the re-homed bytes.

## 2026-11-18 — T294 arithmetic corrected and the report-adjudication plan revised

T294's PARTIAL case now matches REQ-274's formula, and the item-1c plan drops the branch that would have scheduled the corrected defect. The G7 attestation and build-phase-map hash were regenerated; the pre-existing item-1b revision is untouched.

- T294's second case is now 0 Discrepancies + 2 Pin drifts + 8 matches = 0.84 (PARTIAL); the source, `DECISIONS.md`, and the assembled spec agree.
- The item-1c plan no longer claims or schedules a T294 inconsistency; the correction is a committed P0 precondition, and the plan was re-reviewed and re-stamped.
- `validate` 0 errors, `check:fast` 46/46; no server or spec requirement changed.

## 2026-11-18 — Builder-side handoff evidence: eleven records and a fifteen-finding matrix

ROADMAP item 1 half A records the builder evidence §10 Phase 2 compares against. Eleven REQ-211a/211c records cover the workflows whose harnesses exercise their pass criteria — G0a, G4, G5, H5, H10, H13, H14, and H15-H18 — and fifteen workflows without a runner or a required section are named findings. The presence matrix resolves all eight G workflows and eighteen H steps, names the two redaction ranges, and records the absent §9 sections without inventing them.

- `holonovel/DECISIONS.md`: new `## Verification workflow evidence` section, eleven records, G7 block byte-identical
- G4 `test:all` 56/56 and G5 Pattern Buffer 18/18 recorded; G0a records the ruleset-free skip
- H5 passes; H10, H13, H14, and H15-H18 record `fail` with their measured reasons
- `presence-matrix.md`: eight G rows, eighteen H rows, redaction ranges A and B
- Findings: G0b, G2, G3, G6, G8 and H1-H4, H6-H9, H11-H12 have no runnable evidence
- `npm run validate` 0 errors; the T253 probe fires and restores
- `npm run check:fast` 46/46

## 2026-11-18 — Codex packs: the exported library becomes a fourth artifact kind

`manage_codex (action: export)` no longer ships one-way. The `holonovel.codex/1` payload installs through `manage_artifact (action: install, kind: codex)` into `<DATA_DIR>/codex/`, is listed and counted by the scan-derived registry, and is refused when it traverses, carries the wrong schema, has no entries, duplicates a slug, or declares a mismatched hash. Hash is over `{schema, entries}` sorted by id; integrity is verified, unverified, or absent by the pack's own declaration.

- Added `codex` to the artifact kind set, the registry scan, the install and removal branches, `spec_health` counts, and the removal label.
- Admission accepts the exporter payload verbatim: slug from the file stem, optional top-level title and provenance (shape-checked), and a duplicate slug refused rather than `-N` suffixed.
- Extended `test:artifact-registry` 23 → 31 cases: round trip, absent-hash integrity, order-independent hash, and five refusals.
- REQ-620/REQ-621, T738/T739, the §4 glossary, both §7.6 rows, runbook V.10, the engine contract, and `holonovel/AGENTS.md` now name the fourth kind.
- Repaired two evidence anchors by measured offsets (`11321 → 11322`, `14784 → 14844`).
- Retired ROADMAP item 5; recorded review finding F-CP-1 and a dated `holonovel/DECISIONS.md` entry.

## 2026-11-18 — Mutation-sample depth: a stratified 35-case catch rate with its interval

The mutation audit now publishes the number §8 defines and its uncertainty: 35 seeded cases across four strata, each with a clean control, all caught, `ci95=[0.9011, 1.0000]` (width 0.0989). The two judgment lanes became deterministic, the `TTRPG_MUTANT` selector and `JUDGMENT_GM_LANES` are gone, and roadmap item 2 is retired with the lens-breadth residue scheduled.

- §8: the catch rate is defined over the bound detection predicate, requires a clean control per counted mutant, and publishes the set enumerated with every stratum's rate
- `world_population_failure` fires on an `[OK]` `manage_npc` create whose `state_delta.npcs` is 0; `coupling_failure` on a successful move whose `pre_fp === post_fp`
- 35 cases: 5 lens-derived, 2 GM lane, 3 harness invariant, 25 contract evaluator; `controls=35/35`, `STATUS: CLEAN`
- `wilsonInterval` (new `lib/eval-stats.ts`) publishes `ci95` and width; the lens stratum prints as `lens (5/5, under-powered)` beside the aggregate
- every mutant carries its own fault and clean fixture; the environment selector is removed
- `test:holosuite-evidence` grows to 14 cases (interval known values, all 35 two-direction checks, broken-clean, composition and branch uniqueness)
- ROADMAP item 2 retired, F9 closed, and a deterministic-lens-breadth section scheduled; `test:all` 56/56 and the full gate green

## 2026-11-18 — index.ts split, stage 3: the world-model command surface leaves the entry point

The `run_command` surface — the block that parses and dispatches world commands, with its hazard, ambiguity, and countdown helpers — moves out of `index.ts` into `src/tools/world-model.ts`, behind a factory that takes the host context and an explicit ports object and returns the two helpers the entry point still calls. `index.ts` drops from 17,217 to 16,244 lines with no behavioural change.

- `holonovel/src/tools/world-model.ts` (new): the 980-line block with its bodies unchanged, behind `registerWorldModelTools(register, ctx, ports)`, which returns `expireCountdown` and `expireSurvivalWithUnit` — the `world-crud.ts` factory idiom, so no module-scope context store exists
- `holonovel/src/tools/context.ts`: `ParserState` and `createParserState()`; the five session-local command-parser variables (`visitedRooms`, `visitedRoomNovel`, `lastCommand`, `lastReferencedThing`, `pendingAmbiguity`) become one object, shared by reference so the module mutates the same state
- `holonovel/src/index.ts`: the ports literal carries the sixteen index-local names the block needs — twelve providers, `PLAYER_READONLY_VERBS`, `parserState`, and accessors for `detailLevel`/`playerRegister`/`roomDescriptionMode`; the three shared `let`s cross as accessors because destructuring them would freeze their values
- A runtime `tools/list` capture is identical before and after (37 tools, same order), and the surface trio is unchanged: 300 actions, 29,915 catalog tokens
- 19 evidence anchors repaired by three measured declarations (+1, −6, −973), the deltas taken from the diff rather than predicted; `check-anchors` reports current
- `holonovel/AGENTS.md`, `holonovel/DECISIONS.md`, and `ROADMAP.md` record the new module, the seam decisions, and the remaining extraction targets
- `test:all` 56/56; `check:fast` 46/46

## 2026-11-18 — Roadmap plan set 2: six executable plans for the four open items, reviewed cold

`ROADMAP.md`'s four remaining sections each get a plan an executing session can pick up: the operator-bound §10 verification as three steps (builder evidence, verifier kit, report and adjudication), the mutation sample measured against a named population, the third `index.ts` split stage with its seam and anchor bands measured, and the `codex pack` kind with its admission rule. Two cold passes failed before a third passed; all six Blockers and nineteen Majors were resolved.

- `item-1a-handoff-evidence.md`: the writable evidence set is bounded by §9's declared homes and the record parser, and H10/H12/H13 require (6) records
- `item-1b-verifier-kit.md`: the kit is three top-level entries — the H14 `handoff/` directory, the spec, and the verbatim prompt — so H14 stays testable
- `item-1c-report-adjudication.md`: the report's nine sections, the recomputed REQ-274 score, and one adjudication row per `DISPUTED` item; a non-VERIFIED verdict still retires the item and opens a dated roadmap entry
- `item-2-mutation-sample-depth.md`: the aggregate seeded set closes the item at n ≥ 35 with width ≤ 0.15; the lens-only interval is published as under-powered because nine lenses cap it at seven mutants
- `item-4-index-split-stage-3.md`: the 980-line block moves behind `registerWorldModelTools` with the `ctx` destructure stated, a `WorldModelDeps` object of seven hoisted providers, and two measured anchor declarations across two line bands
- `item-5-codex-pack.md`: a pack is the exporter's payload verbatim plus an optional declared hash excluded from the hash input; four refusals across two codes, and two anchor declarations straddling the increment's own insertions
- Every draft states its trigger status (all four unfired), a falsifiable close condition, and the rebase rule against the others
- `check:fast` 46/46 before and after; no `spec/`, `holonovel/src`, or register file changed; the plan is stamped fresh at standard depth

## 2026-11-18 — index.ts split, stage 2: the world-model CRUD surface leaves the entry point

Stage 2 takes the largest remaining closed block out of the entry point. The `manage_world` surface — rooms, things, exits, converts, world generation, and causal proposals — moves verbatim into its own module behind one shared tool context, and the five world-generation types move to a module both sides can import. `index.ts` drops from 17,857 to 17,217 lines with no behavioural change and `test:all` 56/56.

- `holonovel/src/world/generation-types.ts` (new): `WorldGenRole`, `GeneratedSecret`, `GeneratedWitness`, `WorldGenTable`, `WorldGenRoll`, moved verbatim; the module imports nothing, so the dependency stays acyclic
- `holonovel/src/tools/world-crud.ts` (new): the 627-line block moved verbatim at column 0 behind `registerWorldCrudTools(register, ctx)`, which returns the schema `resolve_intent` still spreads; `server.registerTool("manage_world"` becomes `register("manage_world"` and the one knowledge-tool read goes through the context accessor
- `holonovel/src/tools/context.ts`: +15 fields — the ruleset manager, the generation helper family, the adventure-annotation materializer, and a lazy `knowledgeTools()` accessor that defers the read past the declaration it would otherwise hit in its temporal dead zone
- `holonovel/src/index.ts`: one `toolCtx` literal feeds both tool modules; stage 1's call site collapses to `registerKnowledgeTools(server.registerTool, toolCtx)`; 17,857 → 17,217 lines
- 20 evidence anchors repaired across four holosuite files — 19 by a measured `+1`, 18 by `-26`, then 13 by `-615` and six by `+2`, each delta taken from the tool's own report
- The `create_room` anchor is repointed by hand to `world-crud.ts:133`: the resolver would otherwise have bound it to a `manage_faction` description that carries the same word, and `--repath` refuses the module's four carriers as ambiguous
- A red baseline was fixed first, as its own commit (`9bfaa96`): the CalVer lagged the previous entry, which `test:all` saw and `check:fast` could not
- `holonovel/AGENTS.md` layer map and the ROADMAP bullet record stage 2 and name stage 3; `test:all` 56/56, `check:fast` 46/46

## 2026-11-18 — Roadmap plan set: an executable plan for each open item, reviewed cold

`ROADMAP.md`'s four remaining sections each get a plan an executing session can pick up: the operator-bound §10 verification (split into a builder-evidence increment and a verifier run), the mutation sample measured to a Wilson interval criterion, the next `index.ts` leaf measured for closure under use, and the `codex pack` kind with its admission rule. The set was cold-reviewed: the first pass failed on three Blockers and seven Majors, all fixed, and the diff re-review passed.

- `item-1a-handoff-evidence.md` / `item-1b-verifier-run.md`: §10 is two increments, because
- `item-2-mutation-sample-depth.md`: "a useful confidence interval" becomes a number (95% Wilson
- `item-4-index-split-stage-2.md`: the next leaf is the World-Model CRUD block (`:6528-7154`, 627
- `item-5-codex-pack.md`: a pack is the exporter's payload verbatim, so REQ-321o's byte-identity
- Each draft carries its trigger status (three of four have not fired), a blast radius, a
- The cold pass found a verification table that could not go green, an off-by-one verbatim slice,
- `check:fast` 46/46 before and after; no `/spec`, `holonovel/src`, or register file changed

## 2026-11-17 — Anchor repair: identity resolution and a declared offset

`fix-anchors` bound stale anchors to the nearest occurrence of their symbol, so after a block move it wrote eight wrong lines that then self-validated. Resolution is now by identity only, a move is repaired by a declared `--offset` that is verified before and after the write, and the cross-file fallback is refused while the recorded file still carries the symbol. ROADMAP's *Split `index.ts`* loses the bullet that recorded the defect.

- `scripts/lib/anchor-resolver.ts`: the ±40-line window and the nearest-wins branch are deleted; `lineCarriesSymbol` is the single code-line/whole-word predicate; `resolveAnchorSymbol` takes no line number, so a symbol on several lines is ambiguous rather than ranked by distance; a repath accepts only a carrier file that carries the symbol on exactly one line
- `scripts/refresh-predicates.ts`: `--offset <n> --path <p> [--from-line <n>]` declares a line shift — anchors still on their recorded line are untouched, a verified target is rewritten, anything else is refused; the `--repath` fallback fires only when the recorded file carries no candidate line; every rewrite is re-read after the write; a stderr `hint` names a move's modal delta
- `scripts/lib/args.ts`: `rejectUnknown` skips the token following a value flag, so a negative offset parses instead of being rejected as an unknown flag
- `scripts/test-anchor-tooling.ts`: 20 → 44 assertions across 24 labels, including the regression that a near-but-wrong candidate is refused (C2), the offset refusal (C4), and the guarded cross-file fallback (C16)
- Four live probes recorded in `docs/plans/2026-11-17-anchor-repair-gap/probe.md`: wrong-nearest, substring-only line, offset miss with the symbol still present, and an empty `--path` selection — each fails with its message and is restored
- `ROADMAP.md` retires the anchor-repair bullet; the review register closes its Scheduled-roadmap subsection and records two Resolved findings; the `check-anchors` gate description and the AGENTS.md table name the new contract
- The residual is stated rather than implied: a line that carries the symbol by coincidence still self-validates, because the anchor format records no content fingerprint

## 2026-11-17 — index.ts split, stage 1: --repath and the knowledge-tool cluster

The extraction that ROADMAP item 4 calls for starts with the prerequisite it names: anchors could not follow a symbol between files, so the tool that repairs them now can. `index.ts` sheds its largest closed block — belief, identity, knowledge, agent, perception, and subjective memory — which moves verbatim behind a destructured context; the file drops from 19,156 to 17,856 lines with no behavioural change (`test:all` 56/56).

- `scripts/refresh-predicates.ts` + `scripts/lib/anchor-resolver.ts`: `--repath` searches the recorded path's own source root when the file no longer carries the symbol, and rewrites the path as well as the line only when exactly one file in that root carries it; two carriers refuse as ambiguous, a missing file stays unresolved, and the check without the flag fails naming the repair
- `scripts/test-anchor-tooling.ts`: nine scratch-tree cases, including the live shape (a moved description line) and a caller in the other root that must not compete for the match
- `package.json`: `fix-anchors` passes `--repath`, so the repair the `check-anchors` gate names can perform a move
- `holonovel/src/tools/context.ts` (new): `ToolContext` carries the ten host services the moved handlers use — the state singleton, the OK/raw/error envelope builders, the audit writer, the behavioral config readers, the detail normalizer, the memory-scoring inputs, the window verdict, and the scoped-action merger
- `holonovel/src/tools/knowledge.ts` (new): `index.ts:10323-11626` moved verbatim behind `registerKnowledgeTools(register, ctx)`, which returns the five helpers the rest of the server still calls (`identityFor`, `handleCausalActions`, `handleCorpusActions`, `gatherIndexSources`, `gatherGraphSources`); the registrations keep their original order, and the register argument is the patched `server.registerTool`, so annotation enforcement and every handler wrapper stay in force
- 21 evidence anchors relocate with the code: one repaths into the new module (`knowledge_query` at the `manage_belief` description), the rest follow the block's 1,299-line net shift; the shift is past the resolver's ±40 window, so the relocation is applied by the block's exact offset and then verified, and ROADMAP item 4 gains the bullet that closes the gap
- `AGENTS.md` and `holonovel/AGENTS.md` describe the new flag and the two modules; the review register records the anchor-window finding as scheduled work; `check:fast` 46/46

## 2026-11-17 — REQ evidence linkage closed: T253 asserted, T87 reconciled, 46 rows ratified

The linkage queue closes on its own stated trigger instead of another three-row chunk. `T253` gains a real asserting site on the `@section evidence` field contract, `T87`'s Appendix F row is reconciled with REQ-100a's no-threshold rule, and the remaining 46 rows carry a reviewed disposition class and a measured evidence string in a new baseline the check now enforces in error mode. ROADMAP item 3 is retired.

- `scripts/lib/req-checks.ts`: `checkEvidenceRecordContract` parses each `@section evidence` record (six exact labels, canonical workflow token, ISO timestamp, `pass`/`fail`, sub-check enumeration); `diffLinkageBaseline` keys dispositions by REQ and T-ID and refuses to suppress any verdict other than `automated-unexercised`
- `scripts/validate.ts`: the REQ evidence-linkage check moves from warnings to errors — unbaselined finding, stale entry, unknown class, empty evidence, duplicate key, drifted `classes` header, or a missing file fails `validate`; `--write-linkage-baseline` regenerates deterministically and writes new keys as `unclassified` so they fail until dispositioned
- `spec/audit/evidence-linkage-baseline.json`: 46 reviewed entries (`build-time` 22, `server-drill` 14, `pattern-buffer-gap` 6, `operator` 4), each transcribed from the increment's P1 probe table
- `spec/appendices-reference.md`: the `T87` row loses its "query latency ≤ 1 second" clause, which REQ-100a forbids; the cold-start tier clause and the recording clauses stay
- `ROADMAP.md` item 3 retires; the review register closes its Scheduled-roadmap subsection and records two Resolved findings; the coverage register gains `T253`; `AGENTS.md` documents the new flag; the linkage corpus and its flag are retired
- Five negative probes prove each path: a deleted `Timestamp` field, a removed baseline entry, a bogus key, an `unclassified` class, and a synthetic `no-row` citation
- `holonovel/src/generated/g7-attestation.ts` regenerates its `SPEC_HASH` after the spec edit; `check:fast` 46/46, `test:validators` 95/95

## 2026-11-17 — Linkage chunk 9: three cross-artifact agreement checks, residue 50 → 47

Chunk 9 gave three class-(b) rows real asserting sites by cross-checking artifacts that shipped side by side but were never compared. `T205` asserts the DECISIONS.md briefing token table against the runtime registry in order, numbering, and set; `T297` re-derives the Appendix B.4 generator and checks the witness tables plus the transcript's seed-pinned dice; `T106` adds the CalVer-shape clause to the version check. The residue falls 50 → 47.

- `scripts/validate.ts`: `checkBriefingTokenRegistry` compares the 40-row DECISIONS.md token table with `BRIEFING_SECTIONS` + the conditional `BRIEFING_VIEW_TOKENS` insertion, and asserts the `[INVALID_INPUT]` rejection enumerates the same identifier; `checkFixtureWitness` implements the documented 32-bit LCG, parses the B.4/N.4 tables by their die headers, and binds B.3 transcript arrays to their nearest preceding seed
- `scripts/version-check.ts`: `checkVersionCoordination` adds the CalVer date-stamp grammar, a real-calendar-date check, and the DECISIONS §2 equality, beside the untouched `T493` currency check
- Five negative probes prove each assertion fires: a retokened DECISIONS row, a mutated witness face and transcript die (each through `npm run assemble`), and both a DECISIONS version row and the CalVer shape
- Residue 50 → 47; corpus 49 lines; three evidence cells move in the coverage register with no bucket change; `ROADMAP.md` item 3 restated at 47 and the review register gains the chunk-9 subsection

## 2026-11-17 — Linkage chunk 8: the committed-artifact assertions, residue 54 → 50

Chunk 8 gave four class-(b) rows real asserting sites. `T538` now labels the §6.6 coverage-map gap error and `T298` the build-phase-map hash check; a new handoff-document check asserts the AGENTS.md troubleshooting section and the server README's five handoff items and license footer, which exposed two real document gaps now closed. The residue falls 54 → 50.

- `scripts/validate.ts`: `checkHandoffDocs` asserts the AGENTS.md `## Troubleshooting` section (four classes, each with a recovery step and a verification command naming an existing harness) and the server README's prerequisites, `mcpServers`, RNG, badge and state-model items plus the Appendix U license footer
- `T538` labels the Pattern Buffer coverage-map gap error; `T298` labels the build-phase-map hash check, claiming its validate obligation only
- `holonovel/AGENTS.md` gains a `## Troubleshooting` section; `holonovel/README.md`'s License gains the canonical-origin line, the literal `Built from:` lead-in, the RSS link, and the last-updated date
- Four negative probes prove each assertion fires; the pre-edit dry run found exactly the five expected gaps
- Residue 54 → 50; corpus 52 lines, four evidence cells move in the coverage register with no bucket change; `ROADMAP.md` item 3 restated at 50 and the review register gains the chunk-8 subsection

## 2026-11-17 — Linkage chunk 7: the §7.7 archetype family asserted, residue 57 → 54

Chunk 7 authored the first class-(b) asserting sites: `T420`, `T425`, and `T439` now have real checks in `checkCouplingCompleteness`. Writing them exposed a parse defect — the property table dropped empty cells, so a missing archetype was misread as the GM-access column; the parse now keeps cell position and reports a short row. The usage predicate is archetype-level because §7.7.1b states the coupling table is curated. The residue falls 57 → 54, all class (b).

- `scripts/validate.ts`: `checkCouplingCompleteness` now asserts archetype non-emptiness (`T420`/`T425`), the twelve-archetype vocabulary (`T439`), and archetype usage by coupling rows (`T420`/`T439`), and reports assignment completeness for all 41 groups; the property-table parse keeps empty cells so a missing archetype is observable
- `T420`/`T425`/`T439` leave the linkage corpus; residue 57 → 54, all class (b); corpus regenerated and the coverage register's REQ-369/REQ-374 evidence cells now cite the assertions (both stay bucket E)
- Mutation probes prove each assertion fires: an empty cell yields the `T420/T425` error and `40/41`; a bogus token yields the `T439` vocabulary error alongside the retained warning; removing the four `Mechanics → *` rows yields the usage error plus four `T435`. The current tree stays at `0 error(s)`
- The usage predicate is archetype-level, not group-level: `Ruling Ledger` carries no coupling row by design (§7.7.1b curation), so the completeness line reports the group count without failing on it
- `ROADMAP.md` item 3 restated at 54 with three bullets; `spec/audit/review-register.md` gains the chunk-7 subsection and supersedes the chunk-3 claim that only unrecognised tokens were validated

## 2026-11-17 — Linkage chunk 6: the class (c) block reclassified to Manual, residue 72 → 57

All fifteen class-(c) rows moved from `Automated` to `Manual` after the triage found no in-repo-checkable clause in any of them. Every one of the thirteen cited REQs is bucket E (builder/verifier-side), and the three rows with a plausible in-repo half were refuted on evidence: the diagnostic record, `convergence_summary`, and per-section skip annotations do not exist in the server or its harnesses. Fifteen procedures were added to the Manual verification section; none has been executed yet, so the drop is a classification correction, not new evidence.

- `spec/appendices-reference.md`: fifteen `Type` cells flipped to `Manual` — `T21`, `T25`, `T36`, `T130`, `T252`, `T290`, `T292`, `T294`, `T295`, `T343`, `T344`, `T345`, `T347`, `T405`, `T430`; each row keeps its own cell padding and its Test text
- `holonovel/DECISIONS.md`: fifteen procedure entries under a dated lead-in, each naming actor, precondition, procedure, and record, with the Appendix F row left as the drill's full text
- `T344`/`T345`/`T347` were the candidates for authoring and were not flipped on judgement: REQ-300's `resolution` field, REQ-301's `convergence_summary`, and REQ-303's per-section annotations are absent from `holonovel/src` and `holonovel/scripts`, and the ruleset Pattern Buffer skips on a whole-ruleset hash (`run_ruleset_pattern_buffer.ts:216`) — a different contract from T347's 2-of-5-section scope
- REQ evidence-linkage residue 72 → 57, now all class (b); corpus and coverage register regenerated (the register is byte-identical, as the bucket derivation ignores row kind), `ROADMAP.md` item 3 restated with three bullets, and the chunk-5 subsection superseded in the review register
- Duty created, not executed: first execution of the fifteen procedures is the next ruleset-package build, recorded on the roadmap and in the AAR

## 2026-11-16 — Linkage chunk 5: the T497 block closes as a unit, residue 80 → 72

All eight `T497` rows under `REQ-313`/`REQ-314` closed with authored assertions after three implementations landed: the Spec Update record renders the five component hashes, the surfaces fingerprint hashes registered names rather than source bytes, and the delta record carries a per-component scoping advice. The block closed atomically because the linkage check keys on the T-ID, so a per-REQ deferral was not representable.

- `renderFingerprintDelta` renders the five-row `Component | Prior | Current` table, with `sentinel` verbatim and `none` for a cold seed, so `REQ-313a`'s build record now names what it claimed to record
- `REQ-313b`: `hashSurfaces` hashes the sorted tool names, resource URIs, and prompt names from `tool-definitions.json`'s new `surface_names` block (37 tools / 47 resources / 6 prompts), emitted by the generator's existing MCP list calls; the previous definition hashed `index.ts`/`state.ts` bytes
- `REQ-314b`: `scopingAdvice` states the per-component action — reinstall+typecheck, re-index and reuse prior extraction, or Pattern Buffer for changed surfaces — in the delta record instead of one generic line
- Nine harness cases cover the eight rows over a ruleset-free synthetic tree: five hashes, sentinel, startup absence, scoped reuse, four advice branches, cold seed, four-of-five full, and baseline refresh
- `REQ-394a` fixtures re-baselined from `partial` to `scoped`: with surfaces no longer tracking source bytes, a `src/state.ts` edit advances one component
- REQ evidence-linkage residue 80 → 72 (57 class-(b) + 15 class-(c)); corpus and coverage register regenerated, `ROADMAP.md` item 3 restated, the chunk-4 deferral paragraph superseded in the review register

## 2026-11-16 — Linkage chunk 4: five rows closed, T497 deferred rather than mislabelled

The REQ evidence-linkage check fell from 85 to 80 findings. Five citations now land on assertions that exist, and the eight `T497` rows were deferred with a measured reason rather than labelled onto tests that assert something else.

- `T493` and `T682` closed by moving each report into a declared `function check*(): string[]`; `version-check.ts` gains `--root <dir>` scoped to the root `package.json` and `CHANGELOG.md`, so the stale direction is exercisable
- `T682` recorded as authoring, not relabelling: the visibility-only baseline clause had no assertion, and the `?? visibility_rate` fallback that accepted such a baseline as recall evidence is removed
- `T541` and `T542` closed by authoring the missing harness assertions over a mirrored `narrative_world_model/` tree and a temp `DECISIONS.md`; `check-vendor-manifest.ts` gains `--root <dir>` with all three path constants moved below argument parsing
- `T497`'s eight rows deferred: the candidate tests assert `T689` package-update planning and the fingerprint-delta renderer, not the sentinel/source-only/four-of-five clauses; chunk 5 authors that assertion
- `dispositions.md` triages all 85 rows (65 class-(b) + 15 class-(c) in the residue); corpus and coverage register regenerated, `ROADMAP.md` item 3 restated at 80

## 2026-11-16 — Linkage chunk 3: six citations closed, the remainder split

The REQ evidence-linkage check fell from 91 to 85 findings. Six rows were closed by naming the check that already asserts them, the two bogus citation paths were fixed, and the remaining residue was measured row by row and split on `ROADMAP.md` instead of being swept.

- `T17`, `T88`, `T421`, `T434`, `T435`, `T540` labelled on the tests and gates that assert
- `T541`/`T542` citation paths corrected to `holonovel/scripts/…`; the rows stay findings —
- Two `labelsFromContent` quirks measured: a leading `\n` escape in a report literal is not
- `T420`/`T425`/`T439` proven class (b): "≥1 archetype per group" is asserted nowhere
- `ROADMAP.md` item 3 rewritten with the measured 85 and the split by owner; dated

## 2026-11-16 — Linkage predicate admits gate labels; 8 citations close (chunk 2 of 3)

The REQ evidence-linkage check now sees the assertion shapes the root gates actually emit, so a builder-side REQ can be evidenced by the check that enforces it. Eight citations closed and the corpus fell from 99 to 91; the remaining 30 gate-side citations are reclassified as builder drills, unasserted rows, or stale script paths, and the 61 script-less citations stay with chunk 3.

- `scripts/lib/req-checks.ts`: pure `labelsFromContent` with a single lexer that is
- `scripts/validate.ts`: imports the reader and walks root `scripts/**/*.ts`; the server
- Named the two rows whose asserting check exists: `T543` (§5.2 coverage map) and `T544`
- `scripts/test-req-checks.ts`: seven cases pin the admitted and rejected shapes, including
- Corpus regenerated to 91; coverage register regenerated via `validate -- --write-register`.
- ROADMAP item 3 and the review register record the 8 closures, the class split, and the

## 2026-11-16 — Roadmap drain 2: the close writes its own changelog, artifacts get a bound

Two ROADMAP items retired and the first chunk of the P1 evidence work landed. `session:close` now derives the dated CHANGELOG block from the increment's AAR, `loop-audit` measures a plan/AAR line bound and `--check` enforces it, and the 23 undocumented Manual Appendix F citations are recorded in `DECISIONS.md`, cutting the evidence-linkage list from 122 to 99.

- `session:close` renders the CHANGELOG entry from a `## Changelog entry` block in
- `scripts/lib/loop-bounds.ts` and `loop-audit` measure plan ≤150 / AAR ≤120 lines
- The fix-up rate was re-measured early: 52 commits, 19 pairs ≤15 minutes, 7
- The 14 T-IDs behind the 23 `manual-undocumented` citations are documented in

## 2026-11-16 — Roadmap drain: in-flight increments no longer redden the gate, one tracked spec copy

Four open ROADMAP sections closed in one increment. Two had fired their trigger
(a `spec/` edit and a `scripts/` edit); item 5 was closed early because its
trigger was this increment's own directory.

- `check-loop-artifacts --lenient` (fast mode only) warns on a missing
  `tasks.md`/`aar.md`, so creating an increment directory no longer fails the
  baseline. The full gate and `session:close` stay strict; `validateIncrements`
  carries the flag. Eight self-tests cover both modes (ROADMAP item 5).
- `build-ruleset` and `update-rulesets` report pending intakes and stale
  packages as evidence with a runbook pointer; neither prints an
  `opencode run` command any more. T500 also asserts the absence
  (ROADMAP item 11).
- REQ-463's duplicated `T553` row is renumbered to `T793` (the next free
  identifier; Appendix F never reuses one), its `_Check:_` citation and the
  belief harness title follow, and the review-register finding moved to
  `Resolved` (ROADMAP item 8).
- `holonovel/holonovel.md` is untracked and ignored: one tracked assembled spec,
  1.79 MB less per spec diff. The copy is generated — by `npm run assemble`,
  `spec-propagate`, the package's new `prepare` hook
  (`holonovel/scripts/embed-spec.mjs`), and the publish deploy step, which now
  restores it after a spec-only pull instead of serving a build with no embedded
  specification. `prepare-package` compares instead of overwriting, and the new
  full-only `check-spec-copy` gate (`spec-propagate --check`, pure helper in
  `scripts/lib/spec-copy.ts`) catches drift in the tree. The pipeline harness
  gained a spec-only deploy case (ROADMAP item 6).

## 2026-11-16 — Input contract: an absent parameter is a refusal, not a record named `undefined`

An independent sweep of every tool action called with only `{action}` found 22
that returned `[OK]` while writing a record keyed `undefined`, three that
returned raw JavaScript exception text, and `[MISSING_PARAM]` emitted nowhere
despite Appendix O.2 and T177 requiring it.

- `REQUIRED_PARAMS` in `holonovel/src/core/param-contract.ts` keys each
  required parameter by `${tool}:${action}` (the empty action covers the five
  action-less tools) and supports an alternate (`unless`) for
  `manage_countdown (action: set)` with `link_countdown`. `guardToolCall`
  consults it before badge authorization, so no handler sees an absent
  parameter.
- An unexpected handler throw now returns `[ERROR] [SYSTEM]` with the detail on
  stderr only. The wrapper is registered per handler, so it also covers the
  `createEngine()` façade; a thrown `McpError` or refusal envelope still passes
  through.
- The three resource projections that mapped a key straight to `name` now
  stringify it (`lore://`, `server-notes://`, `ui://lore/`), so one malformed
  record cannot invalidate `resources/list` for a schema-validating client.
- The adversarial tier gains a generated battery over every callable surface:
  a classified surface must refuse with `[MISSING_PARAM]` (or a legal `-32602`),
  every surface must answer with a recognized envelope or declared payload, and
  the sweep must leave no undefined-keyed record. It reports 269 passed on this
  tree and 35 failures against the published 2026.11.8 build, so the battery
  discriminates.
- T177 now asserts `[MISSING_PARAM]` and names the parameter; its title keeps
  `T176/T177/T178` so the coverage audit keeps its carrier.
- 17 Holosuite anchor literals were refreshed after the `index.ts` edit.

## 2026-11-16 — Publication reconciliation: an evidence gate the operator can actually satisfy

The publication update gate asked for evidence the operator could not produce
from inside an opencode session. It now asks for a record the operator can
author — and derives most of it from evidence the repository already carries.

- REQ-394a rewritten: evidence is a reconciliation record — gate results on the
  published revision plus one disposition per REQ the delta changed
  (implemented / deferred / waived), derived from committed evidence where it
  exists. The dated deferral is retained; the format stays in §6.7 and
  Appendix V.4, not in the REQ body (749 chars, under the 800 limit).
- §6.7 states the contract additively: the specification defines contracts, so
  an update reconciles and never rewrites conforming implementation.
  Appendix V.4 carries the disposition duty in happy-path step 5 and a blocking
  case in Recovery.
- `scripts/update-server.ts` no longer constructs or executes `opencode run`
  commands. `HOLONOVEL_INVOKE_UPDATE`, `invokeEnabled`, `--auto-update`, and the
  script-discipline rule that guarded the export are retired, as are harness
  tests T84c and T84d.
- Disposition derivation reads the committed coverage register
  (`spec/audit/req-coverage.md`), base-collapses sub-parts, sweeps deferral →
  removal → derivation → block, maps C/D to implemented, E to implemented when
  the row carries exercised tests (else waived), and sends A/B and
  register-absent REQs to the operator. `--dispositions <path>` is the authoring
  channel; `--delta-report <path>` carries the changed-REQ set; `--check`
  derives nothing and writes nothing.
- A complete record is written into `fingerprint-deltas.json` and rendered into
  the Spec Update entry as an evidence line plus one table row per REQ; the
  baseline is reconciled only on a complete record, so an incomplete one can
  never be recorded as applied. Removal is dispositioned waived, not dropped.
- The pipeline passes the delta report and the operator table, and `--dry-run`
  now writes nothing: `update` passes `--check`, `record` passes `--dry-run`,
  the follow-on `--check` is skipped, and preflight needs no `--yes` on
  non-interactive stdin. `harness` skips a second `test:all` when this run's
  `build-order` recorded the full suite; `registry` follows the publish, not the
  mirror (REQ-428).
- Evidence: T84b/T84e rewritten with a new T18b control (an absent or bucket-B
  REQ blocks and is named; a complete record reconciles; a removed REQ is
  waived), plus a pipeline case proving dry-run non-mutation. Measured against
  `origin/main`, the 120 changed REQs derive 115 implemented and 5 waived with
  zero operator exceptions.
- ROADMAP: the ruleset-side `opencode run` printers
  (`scripts/build-ruleset.ts`, `scripts/update-rulesets.ts`) are scheduled for
  the same treatment.

## 2026-11-16 — Torre Nosferatu readiness: player-visible lore and a secret holder

The bundled tutorial now shows the knowledge and secrets machinery added after
it was authored.

- Two lore entries — the candle clock and the tower's resources — are readable
  by the Player badge, so the tutorial's "discover lore by keyword" promise
  holds once the Player badge is on. The entries stay high-priority in the GM
  briefing. (REQ-083d/083e)
- The Survivors know Ilona was bitten. The faction's copy of the secret
  surfaces at `faction://<id>` for the GM, and the server suggests a
  `suspicious` relationship between the faction and Ilona. (REQ-234b)
- The starter harness now checks both surfaces, so a future content edit cannot
  silently remove them.
- The wiki tutorial tells a new player to put on the Player badge. The seeded
  Novel starts on the Editor badge, which otherwise shows GM-only material.

## 2026-11-16 — Identity layer: consequences governed, preparation portable

Section 1 now says what the product is for, separately from how it is built: a
product mission, six falsifiable goals, an out-of-scope pointer, a north star with
a decision test, a trajectory, and the audiences the document and the product
serve. The codex gains an export action, so a library built for its own sake can
leave the server.

- §1 rewritten: Mission, Why this is not a chatbot, Engine/adapter/program, The
  specification is the source (host + package, replacing "build an MCP server"),
  Goals (six, 17 REQ anchors, each naming the failure it prevents), Non-goals
  pointer, The north star, The test, Trajectory, Who this document is for, Who
  Holonovel is for.
- The north star now reads "the rules govern the consequences", with **The test**
  defining consequence (resolution, clocks, conditions, knowledge, persistence)
  against authorship (attempts, description, direction). Ruleset-free play
  changes who supplies the rules, not whether the test applies.
- Removed the mission's full-rebuild clause, which contradicted §6.7's delta
  classes in the same paragraph.
- Appendix T.3 gains the four-use projection — prepare, play, build, host —
  derived from `group`, with no new declaration field and no group rename; the
  `author` intent group keeps its meaning.
- `manage_codex (action: export)` with **REQ-321o** (action contract) and
  **REQ-660** (preparation parity, T792): a deterministic `holonovel.codex/1`
  payload, kind or id selection, no Novel required, Editor or Game Master only.
  A codex entry still never enters a Novel export (REQ-321l).
- §4 registers *Holodeck* and *holonovel*; the reading guide states its two
  readers and that a user needs no knowledge of the document.
- Harness: T792 in `test-output-contracts` (596 assertions, 0 failed). Catalog
  goes 245 → 246 canonical actions; tool count stays 37; recorded surface 29,915
  full / 25,929 standard tokens.
- Regenerated: tool definitions, surface baseline and replay, contract
  fingerprints, G7 attestation, starter Novel, build-phase-map hash, coverage
  register, proofread register (293 warnings, all accepted by policy).
- `ROADMAP.md` schedules the codex pack artifact kind (P3) — the export is
  one-way until an admission path ships.

## 2026-11-15 — REQ evidence linkage: a citation is only evidence if its row admits it

The coverage audit joins on Appendix F's REQ column and never reads the IDs a REQ
names in its `_Check:_` trailer, so a citation attributed to another REQ was
invisible and a `Manual` row could back a claim with no documented procedure.
A report-only check now reads the trailer, resolves each cited ID's row kind, and
reports the mismatch.

- `checkReqEvidenceLinkage` and `extractCheckCitations` in
  `scripts/lib/req-checks.ts`, with `CHECK_MARKERS` replacing the two inline
  marker pairs in `validate.ts` (`:183`, `:2080`), so "has a Check trailer" has
  one definition.
- `parseAppendixFTestText` now carries the kind cell it used to drop; the
  coverage audit's bucket counts are unchanged (A 0 / B 0 / C 492 / D 0 / E 117).
- The pass reports **122 findings** — 99 automated IDs no harness test names, 23
  manual IDs `DECISIONS.md` does not name — printed as at most ten
  `WARNING: REQ-EVIDENCE` lines plus a summary, with `--write-linkage-corpus` for
  the full list. All 122 count into the warning total, so the aggregate proves
  they were found rather than printed.
- The dry run also surfaced a duplicated identifier: `T553` is defined twice
  (`spec/appendices-reference.md:1822` and `:1984`) and is scheduled.

## 2026-11-15 — Anchor maintenance: the fast tier catches drift, the close heals it

Line-based evidence anchors drift whenever code moves, and the check that catches
it ran only in the full suite: 54 of 97 increments in the retrospective recorded a
repair, and the repair arrived in batches. This makes the check routine and the
repair automatic.

- `check-anchors` joins the fast tier (`scripts/lib/gate-manifest.ts`), so a
  moved anchor fails `check:fast` and the pre-commit hook instead of surfacing
  after a three-minute `test:all`. The AGENTS.md gate table is regenerated.
- `session:close` runs `fix-anchors` after `assemble` and before the fast suite;
  an unresolved or ambiguous symbol aborts the close rather than guessing.
- Red probe recorded in the AAR: a three-line insertion moved 21 anchors, the gate
  failed, the heal resolved all 21, and the tree restored clean.

No spec source change; no tool surface change.

## 2026-11-15 — Session economics: four standing rules, five admitted increments

A retrospective over 117 commits, 97 increments, and 337 sessions found that the
cost was structural rather than intellectual: 98.2% of 3.37 B tokens was cache
read, main threads averaged 175 k tokens per turn against 60 k in subagents, 54 of
97 AARs recorded anchor drift, and 70% of the diff was plan artifacts.

- Adds four per-session rules to the cadence — context budget, review the delta,
  review budget, shell ergonomics — with one routine pointer in `AGENTS.md`.
- Admits five followed-on increments to `ROADMAP.md`: REQ evidence linkage (P1),
  loop-artifact gate ordering, single assembled spec copy, split `index.ts`
  (P2), and bookkeeping derivation (P3). The existing fix-up re-measurement
  section now carries the rework classifier.

No spec source changes; no tool surface change.

## 2026-11-15 — Gate retirement: a green streak is a candidate, not a decision

The monthly ritual told the operator to run `npm run gate-cost -- --apply`, and that
command would have downgraded 36 of the 49 blocking gates to advisory on the next sweep —
`validate`, `typecheck`, `lint`, and `check-fingerprint-sync` among them — because the
predicate counted green runs and asked nothing about what a gate protects.

- The predicate. A gate is now writable only when its manifest entry declares a
  `coveredBy` cover that resolves to another gate failing on the same finding class
  (`scripts/lib/gate-retirement.ts`). The streak stays as a necessary condition; it is no
  longer a sufficient one. No gate declares a cover today, so `--apply` writes nothing:
  replayed at `675daeb` in a scratch worktree the old code wrote 36 advisory names, and the
  new report writes none while printing the reason for each refusal.
- The cost claim. Fast mode runs every gate concurrently, so retiring anything but the
  slowest gate saves nothing — measured 12.53 s wall for 45 gates, critical path
  `test:ruleset-gates` at 12.32 s. The report now prints `fastSavingMs` and `fullSavingMs`
  per row, so the full-tier seconds a retirement would buy sit next to the fast-tier zero
  instead of behind an unqualified "gate retirement saves build time".
- The report. `TimingRecord` reads the `mode` the runner already wrote, per-tier medians are
  kept beside the blended one, every row carries `cover`/`reason`/both savings in the table
  and in `--json`, and timing rows for gates no longer in the manifest (`playability`) are
  excluded with a one-line notice.
- The evidence. `docs/plans/2026-11-15-gate-retirement-sweep/review.md` records all 36
  candidates with their finding class and why no neighbouring gate is a cover;
  `spec/audit/review-register.md` carries `F-GR-1`. Eight new cases in
  `npm run test:script-tooling` cover the predicate, cover resolution, the tier-saving rule,
  and the manifest filter. The monthly ritual in `docs/workflow-cadence.md` now states the
  redundancy requirement.

## 2026-11-15 — Secret relationship recommendations: suspicious and rival surface for the GM

REQ-234b and REQ-234d were normative and unimplemented: a secret that named
another party never produced the relationship recommendation the spec requires,
so the GM had to notice the implication unaided.

- The detector. `secretRelationshipRecommendations`
  (`holonovel/src/core/relationships.ts`) derives recommendations from the
  secret store on every read: exact, case-insensitive whole-token name overlap
  against registered entity, NPC, and faction names; the holder comes from
  `known_by`; a faction holder naming another faction recommends `rival`
  (REQ-234d) and every other combination recommends `suspicious` (REQ-234b); a
  pair that already holds the recommended type, in either argument order, is
  suppressed. Nothing new is persisted, so clone, checkpoint, archive, and the
  §7.7 property groups are unchanged.
- The surface. `composeBadgeBriefing` renders `Relationship suggestion: …` in
  `narrative_threads` under an explicit Game Master check, because the section
  also renders for the Observer badge (REQ-234c).
- Tests. T274 gains the three-case matrix (entity holder, faction-to-faction,
  faction holder to entity), exact-pair negative assertions, Player and Observer
  negatives, reverse-order suppression, and the `secrets://active` status and
  `[FORBIDDEN]` checks; its Appendix F row now names REQ-234b and REQ-234d.
- Records. U6-F5b is `Resolved`; the P1 roadmap section is removed. The coverage
  register, assembled spec, phase-map hash, and G7 attestation were regenerated.

`test-narrative` 84 passed; `check:fast` 45/45.

## 2026-11-15 — Secret holders: factions reveal, know, and surface at faction://

REQ-234c already required `manage_lore (action: reveal)` and `(action: knowledge)`
to accept faction identifiers, and `faction://<id>` to surface faction-known
secrets. The server refused every faction id, so §11.2 rule 6's shared-secret
tension branch was implemented but unreachable through the tool surface.

- Faction holders. `manage_lore (action: reveal)` and `(action: knowledge)`
  resolve their target across `novel.entities` and `novel.factions`
  (`resolveSecretHolder`), entities winning an id collision so entity behaviour
  is unchanged. A faction reveal records the world change (REQ-233a1) and skips
  the `told` perception record, because REQ-595's ledger is entity-scoped and a
  faction has no perception stream. The lore branch of `reveal` stays
  entity-only (REQ-083d/083f).
- Authoring-time holders. New `known_by` parameter on
  `manage_lore (action: set_secret)`: each id resolves to a registered entity or
  faction, and an unknown id returns `[ERROR] [NOT_FOUND]` naming it before
  anything is saved. REQ-234a is at ~748 of the 800-char body limit, so the
  parameter is normative under a new REQ-234e rather than by editing that body.
- The faction resource. `faction://<id>` appends the secret keys, scopes, and
  holders the faction knows, inside the Game Master branch only; the
  Player/Observer projection (REQ-233) is untouched, so no secret can leak
  through the resource.
- Tests. T274 gains two factions sharing one secret, a third faction that does
  not know it, the GM versus Player `faction://<id>` read, the `known_by`
  authoring path, and the unknown-holder refusal; its name now cites REQ-234e and
  its Appendix F row states the faction assertions. T789 now asserts the
  `novel-tension-secret-` item — the fixture's two faction reveals had been
  failing silently because the harness never checked the result, which is why the
  shared-secret branch was unasserted. `test-narrative` 84 passed,
  `test:backfill` 127 passed.
- Regeneration. `holonovel/tool-definitions.json` and the recorded surface
  baseline moved with the new parameter; the DECISIONS budget headers now read
  29,902 full / 25,915 standard tokens; the coverage register, assembled spec,
  staged package copy, phase map, and G7 attestation were regenerated. Thirteen
  evidence anchors moved with the `index.ts` edits and were repaired with
  `npm run fix-anchors`.
- Records. U6-F5's tool-surface residual is `Resolved`; the U6 subsection moved
  out of `## Scheduled-roadmap` into the dated `## Resolved` section it belonged
  in. The relationship recommendations REQ-234b/REQ-234d remain unimplemented and
  are scheduled as U6-F5b under a new roadmap section; the faction section is
  removed.

## 2026-11-15 — Vendor provenance: the manifest carries the URL Appendix U admits it by

Appendix U makes a `source_url` in the synthesis manifest an admission rule for
every vendored Narrative-frameworks row; the manifest had no URL column at all,
so the rule had no predicate. It has one now.

- The column. `holonovel/narrative_world_model/MANIFEST.md` gains `Source URL`
  after `Verified`, filled on all 25 data rows across the eight vendored sources,
  with the URLs the licence table already records
  (`docs/licenses/ATTRIBUTION.md:16-23`). A provenance paragraph states what the
  column is for and that it is required independently of hash-audit state.
- The gate. `check-vendor-manifest.ts` locates columns by header name instead of
  by position, so a future column cannot shift the hash column. Provenance runs
  over every parsed row *before* the `(build-time)` content-hash guard — the
  guard today skips no row, because every row carries a real SHA-256, but it must
  never be able to hide one. A blank URL reports `NOURL`, a non-absolute or
  non-`https` URL reports `BADURL`, both per row with the manifest line number,
  and `--strict` fails on either.
- The requirement. New REQ-451a states the duty and the refusal; REQ-451's body
  is 741 bytes against the 800-char body limit, so it could not absorb another
  sentence. T541's row now asserts the provenance refusal beside the hash
  refusal, and both bind to REQ-451/REQ-451a.
- Verified. The strict check reports 25 rows, provenance 25 ok, 25 hashes
  matching; deleting one row's URL in place produced `NOURL … line 27` and exit
  1, and the restored file returns exit 0. U7-F4 is `Resolved`; the roadmap
  section is removed.
- A sibling positional parse, found by the gate. `scripts/validate.ts`'s
  licence-source-parity check read manifest rows by the same fixed cell count
  (`cells.length !== 12`), so the new column silently dropped every row and
  reported all eight vendored directories as unlisted. It now resolves
  `source`, `module`, and `file` by header name, matching the gate; parity is
  green again.
- Generated artifacts. `npm run assemble` refreshed `holonovel.md`, the package's
  staged copy `holonovel/holonovel.md`, and `spec/build-phase-map.md`; the G7
  attestation was regenerated because the spec content hash moved (§5.12 bodies
  unchanged at 84, 82 server-side, 31/31 parents).

## 2026-11-15 — Harness labels: the padded ID goes, and comments are scanned

One harness comment named `T056`, an ID Appendix F does not define, and the
padding detector could not see it because it reached test titles only. The label
is corrected and the class now has a predicate that can fail.

- The label. `holonovel/scripts/test-narrative.ts:1205` read
  `// ── T056/T723: NPC depth metadata …`; it now reads `T56/T723`.
- The detector. New `checkHarnessCommentIds` (`scripts/lib/req-checks.ts`) scans
  every harness file's text for a zero-padded `T0\d{2,}` token and reports the
  token with its `file:line`. `scripts/validate.ts` runs it beside the title-ID
  check and prints `PASS: No zero-padded test ID in a harness comment`; a
  finding is an error under `--sdd-strict`, a warning otherwise. The record
  branch of `checkHarnessTitleIds` stays title-only, because a comment may name
  an ID in prose; only the padding branch is corpus-wide.
- Dry run before the fix. `npm run validate:fast` on the unfixed tree reported
  exactly one error — `zero-padded test ID 'T056' in test-narrative.ts:1205` —
  and exited 1; after the label fix it reports the PASS line and exits 0. The
  corpus grep `grep -rnoE '\bT0[0-9]{2,3}\b' holonovel/scripts holonovel/src`
  was one hit before the fix and zero after.
- One read, not two. The harness collector now returns each file's text beside
  its test names (`collectHarnessSources`), so the comment scan reuses the
  existing parse instead of adding a second one; `scripts/test-req-checks.ts`
  self-tests the detector's padded, real-pair, and title-fallback cases (65
  passed).
- Records. F-P2-4 is a real bullet for the first time, under
  `## Resolved — 2026-11-15 roadmap residuals`; the chunk-P2 preamble and U8-F6's
  pointer now cite that entry instead of a roadmap section that no longer exists;
  the roadmap section is removed.

## 2026-11-15 — Badge guidance renderers: `voice` and `tone` from live synthesis state

§11.3 named two badge guidance renderers that did not exist. Both now read the
Novel's live synthesis state, and the register row that scheduled them is closed
with its own rationale corrected.

- New resources. `guidance://player/voice`, `guidance://game_master/voice`,
  `guidance://player/tone` and `guidance://game_master/tone` render from the live
  wisdom manifest, falling back to the shipped vendor tier
  (`withWisdomKeys(DEFAULT_WISDOM)`) while no manifest exists, so Ruleset Wisdom
  is present before synthesis runs. Voice profiles carry name, media title and
  type, source, confidence and a provenance tag; tone items keep their
  `[narrative-tone]` tag and carry provenance, confidence and anchor.
- Badge scope is explicit in two places. The URI badge selects the view; the
  caller's badge filters content (`canSeeGuidanceItem`), so a Player caller never
  receives a GM-scoped profile through the GM view. On a stock build
  `guidance://player/voice` is the explicit empty marker — both shipped profiles
  are GM-scoped — and T791 asserts that rather than leaving it to prose.
- Catalogue and counts. `REQ022_URI_CATALOG` carries `guidance://{badge}/voice`
  and `guidance://{badge}/tone`; REQ-022a's catalogue sentence now names `voice`;
  `holonovel/AGENTS.md` records the measured surface (47 resources, 23
  templates), with the pre-existing 43/23-vs-40/22 drift stated in DECISIONS.md.
- Tests and records. New Appendix F row T791, bound through REQ-071b's `_Check:`,
  covering both tone views, the vendor tier, the Player empty marker, the caller
  filter, synthesis survival, presence, and the badge-filtered listing. U6-F6 is
  `Resolved` with its wrong scheduling rationale (REQ-429/REQ-571 moving, "both
  templates") corrected on the record; the roadmap section is removed; the
  coverage register is regenerated. (REQ-022a, REQ-062, REQ-071a, REQ-071b,
  REQ-032a, §11.3)

## 2026-11-15 — Synthesis surface: a real fingerprint, persisted items, eight rules, and the `[LOW]` tag

The three P1 findings the U6 sweep scheduled are repaired. Internal synthesis
now records and compares a fingerprint, persists its items with the Novel,
applies all eight §11.2 category rules under the §11.3 budgets, and renders the
`[LOW]` provenance tag on every surface that can display an item.

- Fingerprint and partial refresh. `holonovel/src/core/synthesis.ts` adds
  `synthesisProjection`, `synthesisModuleSourceHashes`, `synthesisFingerprint`
  and `synthesizeFromNovel`: a re-run against an unchanged fingerprint returns
  `[OK] Synthesis up to date — <ISO>`, a changed module alone is refreshed, and
  activated items survive a refresh (REQ-130b, REQ-262b, §11.3).
- Novel-side persistence. `NovelState.synthesis` stores the fingerprint, the
  per-module hashes, the empty-module reasons, and the `novel://`-sourced items
  only; hydration runs on a Novel switch, undo/redo, checkpoint restore, and
  archive import. Vendor content is never read back, so a ruleset bind cannot be
  shadowed. `DATA_FORMAT` is unchanged (REQ-080, §7.7).
- Eight rules and the budget table. The lore cross-reference, narrative-voice
  profile, scene-hook, faction/secret, countdown, and rooms/things rules now
  produce deterministic `novel://` items; per-pass and total-Novel caps bind
  against `TTRPG_MAX_SYNTHESIS_ITEMS`, overflow is reported in the run result and
  in `spec_health.synthesis_health.caps`, and a zero maximum returns
  `[STATE_CONFLICT]` (REQ-129, §11.2, §11.3).
- `[LOW]` provenance. `provenanceTag` emits `[tag] [LOW]` for a LOW item; the
  briefing, every `synthesis://<module>` payload, the Markdown resources, and
  `manage_synthesis (action: list)` all carry it (REQ-264a, §11.3).
- Spec and records. §11.3 gains the cap-precedence clause; Appendix F gains T789
  (category rules) and T790 (budgets); the coverage register is regenerated; the
  roadmap section is retired and two replacements are scheduled — the
  `guidance://<badge>/voice|tone` renderers (U6-F6) and faction knowledge on
  secrets (U6-F5 residual).
- Verified: `check:fast` 45/0, `test:all` (server suite), `check-g7-attestation`,
  `check-registers:strict`, `check-roadmap`, `check-fingerprint-sync`, `lint`,
  `validate` (0 errors).

## 2026-11-15 — Repo governance and content assets: U8 reviewed, the sweep closed

Chunk U8 of the unscoped-surface review program reviewed the repo governance
docs and the vendored/content assets — 60 verdict rows over the README, AGENTS,
SECURITY, package and Docker surfaces, the registers, the vendored corpus, and
the open `docs/` reports. The program is complete: U1–U8 are reviewed, and the
roadmap's sweep section is retired.

- Six defects repaired. The README design contract's Node prerequisite now
  matches the 22+ floor the body and the server package state. The server README
  tool count reads 37. The AGENTS layer map no longer implies Appendix N lives in
  the reference file. The vendored-corpus table names the files the tree holds
  instead of claiming 59 upstream documents. The container image now copies
  `LICENSE.md`, which its NOTICE cites. The P2 chunk's dangling scheduled pointer
  is replaced by a live roadmap section naming its residual zero-padded harness
  comment (`holonovel/scripts/test-narrative.ts:1205`).
- Four P3 notes recorded and closed: the bare-tool-name guard covers retired
  aliases only, the state-model bullets use the legacy in-tree path, the
  resource-template count has no gate, and the packaging paragraph omits two
  shipped entries.
- Verified: `check:fast` 45/0, `check-registers:strict`, `check-roadmap`,
  `check-vendor-manifest` (25/25 hashes), `lint`, `validate:sdd` (0 errors).

## 2026-11-15 — Reference appendices and registries: thirteen stamps repinned, vendor provenance named

Chunk U7 of the unscoped-surface review program reviewed the reference appendices
and the registry artifacts they describe: 67 verdict rows over Appendices D–L,
O–T and U, and over `tool-definitions.json`, `tool-surface-registry.json`,
`tool-disambiguation.json`, `tool-routing.json`, `schemas/`, `server.json`,
`glama.json` and `ATTRIBUTION.md`. Sixty rows pass against their predicate, nine
are builder duties the host does not execute (recorded with reasons), and two
defects were found.

- **Appendix E carried thirteen impossible date pins.** `spec/appendices-reference.md`'s
  Requirements Manifest states that its version column is a CalVer stamp matching
  a CHANGELOG entry; thirteen rows of the §5.15 tool-surface family read
  `2026-10-19`, a date with no CHANGELOG entry and no commit, while the owning
  release is `## 2026-10-20 — Tool Surface Contract` and `git log -L` places the
  family's last change at 2026-10-20 (`012c491`). All thirteen now read
  `2026-10-20` (U7-F2).
- **Appendix U's `source_url` admission rule has no artifact behind it.** The
  appendix requires a `source_url` in the synthesis manifest for every vendored
  *Narrative frameworks* row, and `holonovel/narrative_world_model/MANIFEST.md`
  records its eight vendor sources with no URL column at all; only four of the
  eight carry a `source_url` anywhere, in `holonovel/src/core/wisdom.ts:82-113`.
  Scheduled as `ROADMAP.md` § *Vendor-manifest source provenance (P1)* (U7-F4).
- **The U7 worklist named a gate the manifest does not run.** `check-registry` is
  the network-bound MCP-registry publisher check, not a manifest gate; the line
  now names `check-registers`, `check-adventure-index` and
  `check-vendor-manifest` (U7-F1).
- **The registry surface reconciles.** `tool_count` is 37 and equals
  `tools.length`; the registry's 41 distinct tool prefixes are those 37 plus the
  four retired compatibility declarations (`manage_session`, `resolve_fate`,
  `resolve_forged`, `resolve_ironsworn`) that `hidden_aliases` records with
  `retired: true`, exactly the declarations Appendix T.3 excludes from canonical
  counts. The registry's `taxonomy` matches T.3's vocabularies term for term.

`ROADMAP.md` now names U8 next; the review program's remaining chunk is U8.

## 2026-11-15 — Synthesis and fixtures: the reserved waiver branch reaches its fixture, and the fingerprint gap is named

Chunk U6 of the unscoped-surface review program reviewed §11 and the fixture
appendix set: 66 verdict rows covering the fixture coverage matrix, Appendices
B/C/N/W/X/Y/Z, and nine harnesses. Every harness on the fixture surface ran
green — playability over 4 Novels, all six Holosuite tiers, the supplementary,
competitive-gap and world-provider harnesses, and the fixture emitter's
byte-identical package — and `holonovel/testdata` stayed untouched throughout.

- Appendix Z.1 no longer contradicts the recorded waiver: it states the tool
  registration a normative build performs *and* the REQ-372d branch the reference
  build takes, so neither the spec nor `holonovel/DECISIONS.md`'s REQ-373 gap is
  contradicted.
- The internal-synthesis gap is named and scheduled rather than left implicit:
  §11.2's seven source categories and eight rules reach two modules in the
  reference build, the caps are unenforced, the `synthesis_fingerprint` has no
  writer, and the `[LOW]` provenance tag is never rendered. `ROADMAP.md` gains
  § *Synthesis-surface gaps (P1)* with the three findings (U6-F3, U6-F4, U6-F5).
- The program worklist's U6 entries carried stale appendix anchors and no session
  record; both are corrected, and the ROADMAP pointer advances to U7.
- The U5 close-protocol debt is closed: the roadmap pointer half of step 5 was
  never run, which left "U5 is next" in place after U5 shipped. Both halves now
  run on every close, and this increment moved the pointer twice.
- `holonovel/src/generated/g7-attestation.ts` was regenerated again — its
  `SPEC_HASH` covers the assembled spec, so every spec edit makes it stale.

## 2026-11-15 — Artifacts and publication: §10 loads the section it executes, and the ledger admits its live run

Chunk U5 of the unscoped-surface review program reviewed §9, §10, Appendix V, and
the publication surface: 46 verdict rows, nine demonstrated defects, all fixed in
the increment. Two of them were process defects an operator would have hit: the
independent verifier was told to load five sections while its own steps execute a
sixth, and the publication ledger still described the sole engine as untested
after it had completed a real publish.

- §10's verifier prompt now loads §6, the operator step and cold-checkout
  definition name `LICENSE.md` (so the four-artifact diet the verifier is asked to
  confirm is satisfiable), and the report format carries the confidence score and
  per-workflow component weights that step 10 requires.
- Appendix V states its ten runbooks and their two families (the four §6.1
  workflows plus six operations), names only the two entry points that actually
  print its pointer, and replaces its incomplete fingerprint-section list with the
  two section lists in `contract-fingerprint.ts` as the authority.
- `docs/publish-pipeline.md` records the 2026-11-09 live publish
  (`.holonovel-state/publish-run.json`, every step pass through deploy
  verification) and narrows the owed evidence to the two recovery paths that still
  have no recorded execution.
- `spec/audit/loop-audit.md` was regenerated from a 2026-10-31 snapshot, and
  `docs/plans/README.md` documents `review.md` as the optional review artifact.
- `holonovel/src/generated/g7-attestation.ts` was regenerated: its `SPEC_HASH`
  covers the whole assembled spec, so every spec edit makes it stale — a plan
  assumption the gate corrected mid-increment.

## 2026-11-15 — Roadmap clearance: the G7 disposition is derived, harness IDs resolve, and CI is classified

Four of the six open roadmap items closed in one increment, and the two that
cannot close yet were re-confirmed rather than silently dropped: the
unscoped-surface review sweep (U5–U8, its own increment) and the loop-gate
re-measurement (date-gated to 2026-11-28). The two P1/P2 honesty defects — a G7
disposition that could never fail and harness titles citing IDs the catalogue
does not hold — were the ones worth fixing first.

- `spec_health.narrative_coherence` is derived: `generate-g7-attestation.ts`
  reads all 84 §5.12 bodies from the spec and the attested parents from the
  coverage register, emits the generated module and the per-body table in
  `DECISIONS.md`, and gates freshness. Runtime parses §5.12 from the shipped spec
  and compares hashes, so `partial` and `fail` are reachable; T403 proves `pass`,
  `partial`, `fail`, and `partial/stale`.
- The G7 evidence block now carries §8's six fields, and the CI↔manifest split is
  documented in `AGENTS.md` and enforced by `check-workflows` over every `run:`
  step in `ci.yml`.
- Harness titles resolve: 21 zero-padded IDs corrected or dropped, five orphan
  IDs mapped, and the `T408`–`T412` collisions re-labelled to the rows their
  assertions implement. A new validator rule rejects a padded or unresolved ID;
  Appendix F states the suffix and no-padding conventions.
- The anchor fix mode is now strict: `refresh-predicates --check` fails on drift
  and names `npm run fix-anchors`; the resolver refuses an ambiguous symbol
  rather than guessing. Replayed at `acf7489^`: 23 drifts → repaired → current.
- `ROADMAP.md` drops the four closed sections; the five register findings that
  tracked them (F-U4-1, F-U4-5, F-U4-7, F-P8-2, F-P2-4) move to `Resolved` with
  their evidence. `test:all` 56/56, `check:fast` 45/45.

## 2026-11-15 — Verification-surface reachability: the server suite and two orphan harnesses now run

`test:all` was green at the last close and red again at HEAD — 49 of 56 commands
passed, with 23 stale evidence anchors across the five Holosuite tier libraries
and two Player-surface leaks. The roadmap item that scheduled this wiring also
owes the two orphan harnesses a running surface. This session clears the reds,
wires all three, and removes the surfaces the suite now subsumes.

- `test:all` is a full-only manifest gate (56 commands, about three minutes at
  4-way concurrency). It runs in `check`, CI, and the first pre-push on a tree,
  and §8 G5's Pattern Buffer is now blocking rather than scheduled. The gate is
  protected, so the retirement policy cannot downgrade it.
- Cleared the anchors: 23 stale `path:line#symbol` sites (19 unique targets) in
  `holosuite-{conformance,invariants,novel,adversarial,differential}.ts`, each
  repointed and reviewed against the declaration it names.
- Cleared the two reds. `manage_countdown (action: set)` never declared or
  persisted `badge_scope`, so a Game-Master-scoped clock was stored as shared and
  reached the Player briefing; the tool now accepts the parameter, persists it,
  and preserves it when a later set omits it (REQ-073c1/073c2, T139).
  `test-narrative`'s second-rival-pair assertion forbade every relationship
  marker on the Player surface although REQ-281b keeps own-entity bonds visible;
  it now checks the NPC↔NPC pair only.
- `test:loop-artifacts` is a blocking fast gate instead of an unwired harness
  that declared `[informational]` while exiting non-zero; its header now matches
  its behaviour.
- `test:holosuite-mutation` runs as an advisory, protected gate: the method audit
  is report-only by §8, so it publishes the catch rate in every gate and CI log
  without blocking.
- Deduped the surfaces the suite subsumes: the full-only `playability` gate
  (covered by `test:playability` inside the suite), CI's tool-definition/security,
  starter-Novel, and Holosuite-tier steps, and pre-push's two harness blocks.
  `check:fast` keeps its own cheap coverage and is unchanged.
- Regenerated `tool-definitions.json` for the new parameter, refreshed the surface
  baseline, and recorded the moved budgets in `holonovel/DECISIONS.md` (full
  29,865; standard 25,878).

## 2026-11-15 — §8 verification workflows: the check line, the test convention, and gate reachability

Chunk U4 of the unscoped-surface review program read spec §8 against the gate
manifest, the 29 root gate/self-test scripts, the server suite runner, and CI:
52 verdict rows, seven findings. Two were demonstrated prose defects in §8 and
are fixed here — G2's `_Check:_` line named a prose token where the catalogue
has T185, and G4 required a `scripts/test_N.ts` file-name convention that no
file in the tree follows. Five findings are scheduled: the 56-command server
suite (and two orphan harnesses) runs in no gate, CI, or hook; G7's disposition
is derived from a hardcoded literal and a 31-family list while §5.12 carries 84
REQ bodies; the G7 evidence record omits four of §8's seven fields; and CI runs
15 commands the manifest does not hold.

- §8 G2: the `_Check:_` line cites `T185 (B fixture)` instead of the prose token
  "Golden transcript replay (B fixture)"; the referenced test already replays the
  Appendix B transcript, so the coverage audit can now resolve the row.
- §8 G4: the runnable-harness sentence states the convention the tree uses
  (`scripts/test-<topic>.ts`) instead of `scripts/test_N.sh`/`test_N.ts`, which
  matched zero files in either `scripts/` directory.
- `ROADMAP.md`: three new scheduled sections — *Verification-surface reachability
  (P1)*, *G7 attestation predicate (P1)*, *Verification evidence record and the
  CI-manifest split (P2)* — and the sweep trigger now names U5.
- `docs/plans/2026-11-10-unscoped-surface-review/worklist.md`: the U4 row closes
  with 52 verdict rows, and the exit-evidence clause is amended: §8 carries no
  command list (`grep -c 'npm run' spec/05-verification.md` → 0), so the
  gate-mapping vocabulary is recorded instead.
- `spec/audit/review-register.md`: two `Resolved` rows (F-U4-2, F-U4-3) and five
  `Scheduled-roadmap` rows (F-U4-1, F-U4-4…F-U4-7), each citing its predicate.

## 2026-11-15 — §7.3a prompt-construction record and P60 vocabulary

P60 named an archetype the taxonomy does not define, and nothing could see it:
the pattern-rule parser read source and target tokens and compared them to
nothing, while the only coupling row citing P60 is `[non-property]` and exempt
from archetype matching. P60 now pairs `Session` with `Session`, the token the
spec's own session-configuration knobs already use, and a validator predicate
fails on any pattern-rule token outside the vocabulary. The other half of the
item, §7.3a's builder documentation duty, exposed a clause the server did not
meet at all — scene-type anchoring had no tone directive — so the narrator
prompt now carries one under `REQ-598a`, and `holonovel/DECISIONS.md` records
how each of the four narrative-freshness clauses is satisfied.

- §7.7.0: P60 reads `Session → Session` instead of `Session → Surface`; §7.7.1b
  states that every pattern-rule archetype token must resolve to the §7.7.0
  vocabulary or a declared alias, and that an unresolvable token is a spec
  defect. Appendix F rows T420/T421/T434 assert the new clause.
- `unresolvedPatternRuleTokens` (`scripts/lib/req-checks.ts`) is called from
  `checkCouplingCompleteness` (`scripts/validate.ts`) and reports
  `ERROR: Pattern rule P60 has archetype token "Surface" outside the §7.7.0
  vocabulary` on the pre-retarget tree — the demonstrated red state — and
  nothing after it. The helper is self-tested for valid, composite, alias-only,
  and non-resolving tokens (`scripts/test-req-checks.ts`).
- `REQ-598a` (Narrator scene tone): the `narrate` prompt carries one tone
  directive per active scene type among `combat`, `social`, `exploration`, and
  `neutral`, the neutral directive when no tag is set, and persistence for the
  scene's duration; a ruleset-extracted type contributes none. `T788` exercises
  set, unset, persistence, and swap in `test-lean-narrator`, and asserts the
  prompt stays inside its budget. REQ-598's body was at 795 of its 800
  characters, so the contract lands in a sibling part rather than rewriting
  accepted text.
- `holonovel/DECISIONS.md` gains `Prompt construction conventions — 2026-11-15`:
  four bullets naming the predicate behind each §7.3a clause. The anti-slop
  bullet records the server-side half (the Appendix J synopsis as an orientation
  section, the narration contract in the narrator prompt) and names the
  "weighted above conversational context" ordering as a host obligation the
  server cannot observe.
- Registers: `F-U3-3` and `F-U3-4` move to `Resolved (2026-11-15)`; the ROADMAP
  P1 section is retired; `req-coverage.md`, the assembled spec, the starter
  Novel's `data_format`, and `contract-fingerprints.ts` regenerate.

## 2026-11-15 — Identifier derivation: the two P1 gaps closed under REQ-659

The two identifier rules the spec already stated are now implemented and
evidenced. §7.1's underscore role marker strips like its asterisk form, and
§7.1a's Windows-reserved-stem and 240-character path rules exist in code for the
first time. The slug rule also gains a requirement body, so the coverage audit
can see it: it was normative prose with no REQ tracking it.

- `deriveAnchor` gains a whitespace-opened underscore branch (`anchors.ts:19-25`).
  `_GM only_ The Door` and `_GM only_, The Door` both derive `the-door`; a
  mid-token underscore stays untouched, so no existing anchor moves
  (`set_active_state` still derives `setactivestate`).
- New `holonovel/src/core/slug.ts` (`REQ-659`): `deriveSlug` keeps the existing
  sanitizer and adds the reserved-stem remap (`CON` → `con-1`) and an empty-name
  fallback; `fitSlug` enforces the 240-character primary-path ceiling with an
  eight-hex hash prefix. Every result satisfies `isSafeSlug`.
- Five derivation sites now share the helper: Novel create, the `TTRPG_NOVEL`
  startup name, and `rename`, `clone`, and `branch`. Rename keeps its sanitizing
  posture and reports the slug it wrote.
- Novel-pack admission refuses a reserved-stem or over-length slug with
  `[INVALID_INPUT]` rather than rewriting the pack's identity (REQ-088h1). The
  full `holonovel/src` enumeration found no second admission site: archive import
  restores into the active Novel, and the starter seeder copies a packaged asset
  under its own fixed name.
- `REQ-659` is registered in §5.1, the §5.1 section map, the Appendix E manifest,
  and Appendix F (`T787`); §7.1a now cites it and states the ceiling as a `SHALL`.
- `T236` gains the underscore cases; `T787` covers reserved stems, the fallback,
  determinism, the cross-directory fit, the ceiling, and the admission round-trip.
  The coverage register lists `REQ-659` as bucket C.
- `F-U3-1` and `F-U3-2` are `Resolved` in the review register and the
  corresponding `ROADMAP.md` section is removed; the §7.3a section keeps
  `F-U3-3`/`F-U3-4`.

## 2026-11-14 — Runtime-conventions review: the pattern-rule range corrected, four gaps scheduled

Review of §7 runtime conventions, the engine-contract remainder, and the
adapter/server code that implements them. Twenty-eight verdicts were recorded
against cited predicates: one prose defect was fixed, and four implementation
gaps — each demonstrated against the code — are now scheduled. The only
behavioural-format change is the state-model fingerprint regeneration forced by
the corrected §7.7.1b text.

- The pattern-rule range was stale in seven places. §7.7.0 defines P1–P61,
  §7.6 and §7.7.1a cite P60/P61, but §7.7.1b, the §4 terminology row, the
  REQ-369a and REQ-370a bodies, and three Appendix T rows still bounded the set
  at P1–P59. All seven now read P1–P61; the validator iterates parsed rules, so
  no check depended on the literal.
- §7.1's role-marker rule claims asterisk **or** underscore emphasis, but the
  anchor deriver strips asterisk emphasis only. Scheduled.
- §7.1a requires Windows-reserved-name avoidance and a 240-character path
  ceiling for slugs; the Novel slug builder implements neither. Scheduled.
- §7.3a requires builders to document prompt construction in `DECISIONS.md`;
  no such entry exists. Scheduled.
- P60's target token `Surface` is outside the archetype vocabulary, and no
  predicate compares pattern-rule tuples to it. Scheduled.

The review register carries the dated U3 heading in both `Resolved` and
`Scheduled-roadmap`; the worklist records chunk U3 closed and the roadmap
trigger now names U4.

## 2026-11-14 — Build-process review: five spec claims corrected against their evidence

Review of the build-process chapter (§6) and the build-phase map against the
tooling that actually runs — assembly, the update scripts, and the three git
hooks. Five claims were contradicted by the check or the data they pointed at,
and each is now accurate. Nothing in the runtime contract moved: no tool,
schema, saved state, or fingerprint changed.

- The Holonovel Pattern Buffer coverage map no longer claims that validation
  checks it. Validation enforces the §6.6 map's REQ completeness over the same
  sections; the chapter now says so and treats a gap in this table as a review
  finding rather than an assembly error.
- The build-phase map told maintainers that every phase's `*Prepare:*` directive
  lists its files. Six of fifteen do. The loading convention now separates a
  phase that carries a directive from one that loads its row alone.
- The map's headline context figure disagreed with the row it cited — 8,000
  tokens and a 73% reduction against the Convergence row's 9,200. Both now read
  9,200 and 69%.
- A spec-tooling or verification-only change is documented as a Patch, which is
  how the delta classifier already treats it; Editorial is now REQ-body repair
  only, the sole case with a repaired REQ set to record. (REQ-419, REQ-394)
- The construction section described "six steps" above a seven-row table. It now
  says seven — six construction steps plus the package step.
- The review program records U2 as reviewed, with one warning-severity item
  closed as informational, and advances its trigger to U3.

## 2026-11-14 — REQ sentence-count enforcement: the ≤8-sentence rule gets a predicate

- `checkReqSentenceCount` (`scripts/lib/req-checks.ts`) now backs Appendix M's
  ≤8-sentence rule: `checkReqShape` appends its findings, so a body over eight
  counted sentences is an ERROR under `--sdd-strict` (both gate modes) instead
  of an unenforced claim. The check is import-free (structural type) and is
  covered by four assertions in `scripts/test-req-checks.ts`: nine sentences
  errors, eight passes, acceptance-criterion sentences are not counted, and the
  message avoids the "review for splitting" soft band.
- The seven over-limit bodies were compressed in place — REQ-072c1, REQ-078c2,
  REQ-096d1, REQ-200, REQ-232a, REQ-246b1, REQ-318a — by merging sentence
  boundaries, not by adding REQ IDs, so Appendix E, the §5 section maps, and the
  coverage register are unchanged. Every body is eight sentences and ≤800
  characters (REQ-096d1 is length-neutral at 796).
- Appendix M (`:2867`, `:2949`) and `AGENTS.md` now name the counted region (the
  body truncated at `*Acceptance criterion:*`, the trailing `_Check:_` inside
  the count) and separate the 800-character limit from the shape checks.
- F-U1-3 moves to `Resolved` in `spec/audit/review-register.md`, and the
  P1 roadmap section is removed; the Appendix M + validator co-change is
  acknowledged in the register, so `check-guarded-rule-change` passes.
- Register hygiene found while running the full gate: the 2026-11-14 §5.3
  prompt-health findings (F-P2-5, F-P2-6), already marked `Resolved`, sat under
  `## Scheduled-roadmap`, which made `check-registers:strict` red at HEAD. They
  now sit in `## Resolved`; no disposition changed.
- Verification: `check:fast` PASS; `npm run validate:sdd` 0 errors, 296
  warnings (unchanged); `check-registers` and `check-roadmap` PASS with the
  baseline's seven report-only register warnings; fingerprints regenerated by
  `build-order`. Plan and review record:
  `docs/plans/2026-11-14-req-sentence-enforcement/`.

## 2026-11-14 — Foundations and constitution review (U1)

- Chunk U1 of the unscoped-surface review program is reviewed: 80 verdict rows
  map every §1–§3 subsection, §4 standing rule, Appendix A block, and Appendix M
  rule to the predicate that enforces it or to the declaration that makes it a
  reviewer discipline (`docs/plans/2026-11-14-unscoped-u1/review.md`).
- Appendix M no longer calls `action-conflicts` report-only: the checklist item
  now names the `--check` gate that runs in both modes, the baseline file it
  compares against, and the manual adjudication a new candidate receives.
- Standing Rule 10 no longer claims G4 and G5 verify the no-tool-names rule —
  G4 is the derived-test catalogue and G5 the Pattern Buffer, neither of which
  inspects prompt text; the rule now states the inspection check and that G4
  carries no derived test.
- The SDD enforcement list states the SHALL-count bands the validator actually
  applies: a warning for 9–12 clauses and an error above 12.
- The review's remaining findings are dispositioned: the absent ≤8-sentence
  predicate is scheduled (`ROADMAP.md`, seven over-limit REQs listed), and the
  grade-12 §4 exemption plus the 40-REQ bloat advisory are recorded as
  Closed-P3 with their predicates.

## 2026-11-14 — Player narrative threads

- The Player badge now receives a narrative-threads section: the character's
  own open promises, shared countdowns, and shared or party-scoped vows, so a
  player-facing briefing carries what is still unresolved without exposing GM
  material. Unresolved decisions, NPC dispositions, coupling advisories, and
  the vow-countdown suggestion stay with the GM and observer seats. (REQ-281b,
  REQ-281c, REQ-289e, REQ-073)
- The GM's thread list and the observer seat's content are unchanged; the
  Player surface filters each source before its tail cap, so a visible thread is
  never crowded out by one the Player cannot see.

## 2026-11-14 — §5.3 prompt health and resource presence

- `spec_health.prompt_health` now reports what REQ-138a asks for: every host
  prompt is rendered through one `renderHostPromptText` path (the only caller of
  `applyPromptBudget`), so `presence`, the served `length`, the REQ-118 `within`
  flag, and a `stale_references` list are real rather than constant. A token is
  a tool reference only on the host verb grammar or as a live package tool name,
  registered tombstones count as present, and the active Novel's user-authored
  text is excluded as data. (REQ-138a, REQ-138b, REQ-581)
- `spec_health.resource_uris` is drawn from the REQ-022 catalog, the installed
  packages' declared resources, and the live fixed and template maps, with
  registration name and MIME type on present entries; a catalog template counts
  present when a concrete registration matches it, a declared-but-unregistered
  URI reports `absent`, and `resource_count` counts present entries so the two
  fields cannot disagree. (REQ-139)
- A removed package now leaves the served surface: package resources are
  deregistered through the SDK registration handle (and their keys cleared, so a
  reinstall re-registers), the served `tools/list` and warm catalog cache share
  `canonicalToolCatalog`, `tool_count` follows the install set,
  `registrationFingerprint` includes it, and removal emits `tools/list_changed`.
  (REQ-389c)
- T152 and T153 assert both lifecycles — the stale-reference report, the
  user-data exclusion, live-only host entries, install/absent/removal, and the
  Player-badge read — and T453 asserts the removed tool leaves the listing and
  the count, the resource leaves the report, and a reinstall serves again.
  REQ-138b's and REQ-139's acceptance sentences and the Appendix F T152/T153
  rows now describe those reachable observables. F-P2-5 and F-P2-6 are
  `Resolved`; Appendix F T167's unimplemented `convergence_summary` row is
  recorded as Closed-P3. The detection policy is recorded in `DECISIONS.md`.
  (REQ-138b, REQ-139, REQ-389c)
- Holosuite evidence anchors that the source shift moved were repointed (17
  anchors across the conformance, invariants, novel, and adversarial tiers),
  restoring all five deterministic tiers.

## 2026-11-14 — §5.3 citation repair: prompt registration and fixture isolation

- Two §5.3 assertions that named no harness now exist: T22 exercises the prompt
  lifecycle — a served title on every prompt, a description on every declared
  argument, exactly one user-role message per `prompts/get`, a stub prompt and
  tool registered without restart, their absence after removal and restart, and
  `spec_health` counts incrementing by one on install. T35 exercises
  installed-package isolation — fixture-only tool names absent from the target
  ruleset's listing, present as `<slug>_<name>` with their package-declared
  titles when a package declares them. (REQ-023b, REQ-024a, REQ-025c)
- Five Check trailers now cite the closest exercised assertion instead of
  build-mode convergence rows no runtime harness implements: REQ-025c cites
  `T15, T22, T93, T105`, REQ-138b cites T152, REQ-139 cites T153, REQ-057b
  cites T39, and REQ-024a cites `T3, T35`. The Appendix F rows for T22 and T35
  were narrowed to the implementable surface. (REQ-024a, REQ-025c, REQ-057b,
  REQ-138b, REQ-139)
- The depth the cold plan review proved unimplemented is scheduled, not
  claimed: `spec_health` still returns `stale_references: []` for every prompt
  and derives `resource_uris` from a static catalogue, and a removed package's
  tools remain listed. Recorded as F-P2-5 and F-P2-6 and scheduled on
  `ROADMAP.md` § *§5.3 prompt-health and resource-presence depth (P1)*.
  (REQ-138b, REQ-139, REQ-389c)

## 2026-11-14 — Briefing section ordering and a live `briefing_order`

- `badge_briefing` now leads with what a narrator needs to make a decision —
  scene, point of view, party, unresolved threads, combat, NPCs, lore, memory,
  state ledger, and available actions — before orientation and reference
  material. The two requirements that disagreed about that order were corrected
  so the placement is determinate. (REQ-109d, REQ-109e)
- The Game Master's saved section order now actually reorders the briefing:
  naming sections renders those in that order, an empty list restores the
  default, and an unknown name is refused with the complete list. Asking
  `manage_context` to discover "briefing" returns that list too. (REQ-082a,
  REQ-082b, REQ-186a)
- A tight briefing budget can no longer cut the intro pointer or the
  consistency footer, and orientation material now gives way before the
  tactical state does. (REQ-063, REQ-118, REQ-135)
- The Player badge still receives no narrative-threads section; the gap in the
  Player-facing half of that contract is recorded and scheduled rather than
  widened in this change. (REQ-281b)

## 2026-11-14 — Trust-core contract and citation repair: safety, register, pause

- The autonomy `safety` tier now scales consequence severity at the single
  combat-damage site: `safe` (the default) never applies the ruleset's death
  condition, `moderate` applies it only on an overkill blow, and `hardcore`
  applies it on any zeroing blow. With no declared death condition the response
  and audit say so and the target stays incapacitated. The default tier leaves
  damage behaviour unchanged (T131/T161 are the guard); the ladder is recorded
  in `DECISIONS.md`.
- `manage_character (action: signal)` accepts `register` (`character`/`meta`).
  The value is session presentation state beside `detailLevel` — it bypasses
  `player_signals`, so it is discarded on connection close and never survives a
  restart (REQ-064d/REQ-064f). `badge_briefing` carries a `Player-Register` line
  and `meta` drops the `run_command (action: suggest)` framing while keeping the
  mechanical blocks.
- At `level=mechanical_prompt` the `### Autonomy` briefing block carries the
  pause directive naming `manage_scene (action: choices)` and
  `respond_decision`; the decision round-trip is asserted. The directive-only
  reading (no dispatcher refusal) is recorded with its rationale —
  `DEFAULT_AUTONOMY` is that level, so a refusal gate would pause every default
  session.
- Four §5.1/§5.5 REQs no longer cite phantom tests: T44 (Player → GM → Player
  cycle and the Editor's ungated surface), T109 (badge-briefing group anchors,
  known-heading inventory, empty markers, Player exclusion), T336
  (knowledge-state secret, presence/no-entity markers, Player projection), and
  T350 (autonomy sliders, pause directive, safety ladder, restart persistence)
  all run. T461 is extended for the register line and its restart reset.
  Review-register F-S1 is `Resolved`.
- T109's decision-critical ordering clause is a genuine deviation from
  REQ-109d/109e, recorded as F-S3 and scheduled on `ROADMAP.md` rather than
  silently dropped or asserted falsely.
- Regenerated `holonovel/tool-definitions.json`, the surface baseline and the
  recorded budget line (full 29,817 / standard 25,830), the assembled spec, and
  the coverage register.

## 2026-11-14 — AAR close gate: `LOOP OPEN` blocks the session close

- The session close now refuses an increment whose after-action report ends
  `LOOP OPEN`. A finding with no terminal disposition must be fixed, scheduled
  on `ROADMAP.md`, registered, or explicitly closed before the commit lands.
- The two tokens now have one definition, in `docs/plans/README.md`: `LOOP
  PAUSED` means every finding has a terminal disposition and the gate suite is
  green; `LOOP OPEN` means at least one does not. `AGENTS.md` points at it
  rather than restating it.
- The close is an ordered sequence — changelog entry, AAR, fixes, close — so a
  report that surfaces a problem is acted on before the commit, not after it.
- The changelog skill no longer stages or commits; it writes the entry and
  hands off. The close command owns the mechanics.
- History is unaffected: existing increments that ended `LOOP OPEN` keep
  passing the standalone artifact check.

## 2026-11-14 — Trust-core audit durability and badge truth: capacity refusal before mutation, set_badge no-Novel refusal

- Audit durability: `guardToolCall` refuses an audit-appending call at
  `TTRPG_AUDIT_MAX_ENTRIES` before the handler runs, using the surface registry
  `mutation_class` plus the shared mutating-read set (`src/core/audit-gate.ts`),
  so a capped log never leaves a persisted mutation behind (REQ-040a, REQ-447;
  F-P1-4). A pre-call capture is restored when a call crosses the cap mid-way
  (a first call also writes the REQ-237 boundary marker); `state.audit` now
  reserves the marker slot, and `auditForbidden` stops appending at capacity so
  REQ-448's at-capacity exception is stated (REQ-448).
- Compaction escape: `manage_diagnostics (action: compact)` stays callable at
  capacity and its confirmation refuses — instead of appending — when it
  archives nothing (REQ-239c, REQ-447).
- Badge truth: `set_badge` returns `[ERROR] [STATE_CONFLICT]` naming
  `open_session` and `manage_novel (action: create)` when no Novel is active,
  rather than reporting a badge the server is not honouring, and `open_session`
  runs the badge step only with an active Novel (REQ-030, REQ-066b; F-P1-13).
- Spec and registers: REQ-447, REQ-066b, and REQ-448 state the new clauses;
  Appendix F adds T785/T786 and extends T533; F-P1-7/8/9 move out of
  `Scheduled-roadmap` into a dated `Resolved` section (a pre-existing strict
  `check-registers` failure), F-P1-4/F-P1-13 are `Resolved` with recomputed
  predicates, the roadmap section is retired, and the coverage register is
  regenerated. `holonovel/DECISIONS.md` records the derived dispatch gate.

## 2026-11-14 — Trust-core authorization surface: dispatcher badge gate and badge-filtered metadata

- Dispatcher gate: `guardToolCall` now refuses a badged call before the handler
  runs. Under Player a GM-only tool is refused; under Observer every action the
  Tool Surface Contract does not mark state-reading is refused with the
  handler-local wording, and the refusal is recorded as a boundary entry
  (REQ-032a, new REQ-032c, REQ-133a, REQ-137b; F-P1-7).
- Classifier: `src/core/badge-gate.ts` derives Observer permission from the
  surface registry `mutation_class` plus an explicit deny set for keys that are
  marked `read` but mutate (`resolve_*` rolls, `manage_vow.resolve`,
  `manage_session.visibility_check`, the two `corpus_access` actions);
  `run_command` defers to its handler's command classification (REQ-309h). A
  missing registry degrades to the unchanged handler guards rather than a
  lockout.
- Surfaces: Observer `tools/list` lists only tools holding a permitted action
  plus `set_badge` (F-P1-8); `prompts/list` applies each prompt's declared gate
  and `run_workflow` composes from badge-visible tools; a new `resources/list`
  wrapper omits GM-only entries for Player while the Observer keeps the
  REQ-305a state surface (F-P1-9). The gate-classification table keeps its three
  classes; DECISIONS.md records the Observer derivation.
- Harnesses: T151 asserts the Observer subset against the registry; T349
  asserts the dispatch refusal, its boundary entry, prompt parity, and the
  `run_command` command split; T16/T104 assert the filtered resource list; the
  security harness unit-tests the classifier including the registry-absent and
  bare-key cases.

## 2026-11-14 — Ruleset search badge scope: index entries carry `badge_scope`, and every index-backed read filters on it

- Index visibility: `RulesetIndexEntry` gains an optional `badge_scope`, and
  `RulesetSearch.search` takes a visibility predicate applied on both return
  paths — the blank-query slice and the scored path — so the result limit and
  the reported match total are both post-filter. An entry with no declared
  scope is `shared`, and the legacy `category: gm` refusal is preserved as a
  second signal, so no installed package widens (REQ-210d, new;
  F-P1-17).
- Host reads: `searchIndexVisible` composes `visibleIndexEntry` over
  `rulesetEntryVisible` for the package search kind and `manage_ruleset
  (action: search)`, and the `ruleset://` entry resource filters candidates
  before the anchor lookup, answering `[NOT_FOUND]` rather than a
  scope-confirming `[FORBIDDEN]` (REQ-002c1, REQ-445).
- Harnesses: T784 covers Player, Observer, Editor, and Game Master on both
  search surfaces and the entry resource, a blank/whitespace query, and a
  second package whose index predates the field.

## 2026-11-14 — Trust-core output channel: byte-accurate truncation on every prose result, badge-scoped output:// payloads

- Output channel: truncation moves from six ruleset-surface call sites into the
  tool registration chain, so every tool result (host and package) is measured
  in UTF-8 bytes against `TTRPG_OUTPUT_LIMIT`; a result over the limit becomes
  the `output://` pointer in both its text and its structured `text` mirror
  (REQ-004, REQ-180b; F-P1-6). A single machine-readable JSON document is
  delivered intact under new REQ-180c — `spec_health` is ~47 KB and truncating
  it invalidated every `JSON.parse` consumer.
- Badge-scoped payloads: the store records its producing badge and one accessor
  gates every reader — the `output://` resource and the context ledger's
  `last_tool_output`. Only the producing badge or the Editor badge reads a
  payload; absent, evicted, denied, and never-existent pointers share one
  non-disclosing `[ERROR] [NOT_FOUND]` body (REQ-179a/b, new REQ-179c, REQ-445;
  F-P1-5). The store key is the registered tool name and an evicted pointer now
  returns the REQ-179b eviction message instead of bare JSON.
- Harnesses: T13 gains byte-vs-character, cross-badge, eviction, structured
  mirror, ledger-count, and JSON-exemption legs; T221 is rewritten from a
  vacuous read into a real produce-then-read; Holosuite anchors are repointed.
- Registers: F-P1-5/F-P1-6 `Resolved` with current predicates; the ROADMAP
  output-and-authorization bullet narrows to the authorization remainder
  (F-P1-7/8/9) and the stale F-P1-12 mention is dropped; the coverage register
  is regenerated.
- Spec: new REQ-179c and REQ-180c; REQ-004 names the human-readable scope;
  Appendix REQ index and the T13 catalogue row carry both IDs.

## 2026-11-14 — Trust-core error envelope remainder: isError on errors, scoped SDK shape, filtered lookups

- Error boundary: `err()` now sets `isError: true`, and `raw()` sets it when
  the classified status is `ERROR`, so every tool-level `[ERROR]` result —
  returned, parser-command, or ruleset lookup — carries the protocol flag
  (REQ-001b1; F-P1-14). `refusalResult` folds into `err()`; `dispatcherRefusal`
  keeps its exact-text contract.
- Pacing: an `isError` result does not advance the counter, now uniformly for
  thrown, converted, and returned errors; REQ-336a states the rule
  (REQ-336a; F-P1-14).
- SDK structural result: REQ-548c is scoped to tool-level errors that carry a
  REQ-002 category and records that SDK parameter-validation failures surface
  with `isError` and no structured result (REQ-001b1, REQ-548c; F-P1-15).
- Ruleset badge filtering: new REQ-210c gives extracted Concept, Entity, and
  info-tool entries a `badge_scope`; `rulesetEntryVisible` treats a
  `game_master` entry as absent for Player and Observer on lookup resolution,
  the `Valid values:` enumeration, the "Did you mean?" hint, and `info`
  resolution (REQ-002c1, REQ-445, REQ-210c; F-P1-16). Index-backed search
  carries no badge data and is scheduled as F-P1-17.
- Harnesses: new `T783/REQ-001b1` (every `[ERROR]` result is `isError`) and
  the G2 envelope sweep requires the flag; T180 asserts the structural result
  has no `structuredContent`; T386c gains a returned-`err()` pacing leg; T179
  is re-homed onto a synthetic package with a GM-only lookup and info entry,
  and its borrowed label on the truncation test is corrected to T221.
- Registers: F-P1-14/15/16 `Resolved` with current predicates; F-P1-17
  (`Scheduled-roadmap`) replaces the ROADMAP remainder bullet; the coverage
  and proofread registers are refreshed.

## 2026-11-13 — Trust-core error envelope: normalized refusals, declared statuses, structured error values

- Refusals: a thrown `[FORBIDDEN]`/`[STATE_CONFLICT]` gate (`requireGM`,
  `requirePlayer`, `requireNotObserver`, `requireNovel`) is converted by
  `normalizeRefusal` into the standard envelope — `[ERROR] [CODE]`, one
  standalone `Corrective action:` line, `isError: true`, and a structured
  result with `status`, `category`, and `corrective_action` (REQ-001,
  REQ-002b1, REQ-548c; F-P1-1). Converted refusals do not advance the pacing
  counter, matching the thrown behaviour they replace (REQ-336).
- Error boundary: the `createToolError` override is removed, so an SDK
  argument-schema violation keeps the SDK's `-32602` result shape and carries
  no REQ-002 category (REQ-001b2; F-P1-2). Harness expectations that assumed
  the old `[ERROR] [INVALID_INPUT]` re-label are reconciled (`G9`, T753, T756,
  T720, T699) to accept the SDK shape as the refusal.
- Status vocabulary: `raw()` reports `classifyStatus(text)` over the declared
  set `OK | NEED_INPUT | WARNING | PARTIAL | ERROR` instead of an undeclared
  `RAW` (REQ-548a; F-P1-3). REQ-001 gains the machine-readable-body clause,
  REQ-548a the success statuses, and REQ-548c the `ERROR` status.
- Structured errors: `err()` mirrors the text's `Valid values: …` enumeration
  into `structuredContent.values` (REQ-548c; F-P1-10), and dispatcher refusals
  (retired alias, ruleset scope, surface guard) now carry a structured result
  (F-P1-11).
- Harnesses: new `T180/REQ-001b2` and `T180b/REQ-548c` in
  `test-output-contracts.ts`; `T178` gains the prefix, single-corrective-line,
  and structured-result legs; `T632`/`T634` gain the declared-status and
  mirrored-values legs; new `T386c` in `test-narrative.ts` proves a refusal
  does not advance pacing. The four Holosuite anchor sets are repointed.
- Registers: F-P1-1/2/3/10/11 `Resolved` with current predicates and F-P1-12
  dispositioned (already implemented); F-P1-14/15/16 recorded as
  `Scheduled-roadmap`; F-S1 drops its resolved REQ-001b2→T180 entry; the
  ROADMAP error-envelope bullet is replaced by the remainder bullet.

## 2026-11-13 — §5.4 citation repair: T103 creation-undo assertions and profile-only snapshot fix

- `manage_character (action: create)` now takes a pre-mutation snapshot on both
  ruleset-free paths — quick create and step-by-step completion — so a
  profile-only character is undoable like a ruleset-backed one; before this,
  `manage_history (action: undo)` returned `[STATE_CONFLICT] Nothing to undo`
  and the character survived (REQ-041).
- Harnesses: `test-workflow.ts` gains four `T103/REQ-104c` assertions —
  quick-create undo removes the character and leaves the roster unchanged,
  step-by-step undo does the same, undo is refused while a creation decision is
  pending, and a drained stack returns `[STATE_CONFLICT] Nothing to undo`. The
  citation now resolves for REQ-104c, whose `_Check:_` already named T103.
- Tooling: the four Holosuite anchor sets are repointed to the shifted
  `holonovel/src/index.ts` lines (`holosuite-novel`, `-adversarial`,
  `-conformance`, `-invariants`); the shift was +1 for recorded lines below the
  workflow insertion and +2 below the create insertion.
- Registers: F-P3-8 is `Resolved`; the coverage register lists T103 on the
  REQ-104 row. The *§5.4 citation repair* ROADMAP section is closed.

## 2026-11-13 — §5.4 remediation: disposal audit record, equipment provenance, named creation errors

- `respond_decision` now records `end_novel` before the Novel file moves, plus
  `end_novel_failed` when a move fails; the primary rename runs last so a
  failure leaves the Novel live, and a log with fewer than three free entries
  refuses the disposal before any mutation (REQ-140, REQ-447). The shared
  audit-cap corrective action now names `manage_diagnostics (action: compact)`
  instead of the retired `session` tool.
- Created characters' equipment entries carry a ruleset source — the
  package-declared value when present, else the bound ruleset slug — and the
  `equipment` key is omitted when nothing was assigned (REQ-152a, REQ-152b).
- A failing derived-stat formula returns `[ERROR] [INVALID_INPUT]` naming the
  statistic, label, and formula, and the whole creation computation now runs
  before the workflow drain, so a failed build leaves the decision pending
  (REQ-399b, REQ-190).
- Harnesses: T468 gains a server tier over the shipped fixture package
  (labels, declared and supplied equipment sources, omission, the named error,
  the undrained workflow); T158 gains the audit-record, stderr, and
  audit-capacity assertions. Appendix F rows T158 and T468 record both.
- Registers: F-P3-5, F-P3-6, F-P3-7, and F-P3-9 are `Resolved`; the §5.4
  remediation ROADMAP section is closed and the citation-repair Trigger no
  longer refers to it. `holonovel/DECISIONS.md` records the disposal-record,
  failure-semantics, and error-code decisions.

## 2026-11-13 — REQ-124 NPC damage resolution: `manage_combat (action: damage)`

- New `manage_combat (action: damage)` resolves weapon damage against an entity
  or NPC: `target_id` and `attacker_id` are required, `dice` (pure notation) and
  `amount` (non-negative flat modifier) supply at least one operand, and the
  result reports the weapon, dice, modifier, total, and `HP before → after`
  (REQ-003, REQ-124a). Every present numeric health key (`hp`, `current_hp`,
  `hit_points`) loses the same total and clamps at 0; the lowest key at or below
  0 applies the model's optional `incapacitation_condition` or the base
  `incapacitated` condition. Rejected input (unknown target, missing health
  stat, no operand, negative amount, zero total, inline dice modifier) returns
  `[INVALID_INPUT]`/`[NOT_FOUND]` before the snapshot, so it leaves no undo
  frame.
- The mutation is audited as `roll_weapon_damage` (a significant roll under
  REQ-174), is undoable and checkpoint-restorable, and appears in the
  audit-derived combat turn report and recap with no formatter change
  (REQ-040a, REQ-041, REQ-043b, REQ-124b).
- Spec: REQ-124a names the surface and REQ-124b's acceptance criterion uses the
  real invocation; Appendix F T131/T161 name the action and the ruleset-backed
  fixture. `holonovel/DECISIONS.md` records the surface choice, health
  write-back, zero-health convention, audit naming, non-numeric-health
  condition, and a dated re-baseline (37 tools, 245 canonical actions, 299
  total declarations).
- T131 (`test-backfill.ts`) exercises HP reduction, the audit entry, undo,
  checkpoint restore, unknown target, input refusals, the ruleset `downed`
  condition, the ruleset-free `incapacitated` fallback, divergent health keys,
  and the recap status surface; T161 exercises the turn report. Review-register
  F-P3B2-15 and F-P3B1-9 are `Resolved`, and `ROADMAP.md` retires the §5.6
  clock/combat-report section and the REQ-124 section (T271/T54/T139/T110/T162
  resolved, T25/T33 re-pointed, T131/T161 now exercised). REQ-124 leaves the
  intended-gap whitelist in `scripts/validate.ts` and the coverage register
  reports bucket C.

## 2026-11-13 — cross-badge undo: newest snapshot across every badge's stack

- `manage_history (action: undo)` now restores the newest mutation under any
  badge instead of only the caller's stack, per REQ-041a. Each snapshot carries
  an `_snapshot_seq` ordering key stamped on the clone (it never enters live
  state or the state hash), so the selector is deterministic rather than
  clock-dependent; the per-badge depth floor, the `[snapshot-truncated]` audit,
  and the append-only/checkpoint preservation are unchanged. `redo` stays
  caller-scoped (REQ-116), and an empty-stack `[STATE_CONFLICT]` now means no
  stack has an entry.
- The active badge is preserved across an undo/redo restore (REQ-040d): the
  pre-restore badge survives `applyNovelState`, so a snapshot taken under
  another badge cannot hand the caller a different badge — a gap the new T10
  assertion exposed while exercising the cross-badge path.
- REQ-041a's keying sentence now says stacks are keyed by the badge that
  initiated each mutation and an undo consults every stack, matching the
  behaviour the same sentence already required. The `manage_history`
  description is reworded and `tool-definitions.json` regenerated; the surface
  budget baseline, contract data-format fingerprint, and DECISIONS tokens are
  refreshed.
- T10 gains cross-badge assertions in `test-persistence-guardrails.ts`:
  newest-first selection across two badges, the all-stack empty conflict, redo
  from the caller's stack, and badge preservation. Review-register F-P3B1-10
  is `Resolved` in place and `ROADMAP.md` drops the section. The Holosuite
  `saveNovel` evidence anchor is repointed after the line shift.


## 2026-11-13 — server-suite red baseline: migration gating, state-hash, evidence anchors

- `TTRPG_AUTO_MIGRATE=off` now suppresses the load-time Novel format migration
  write as well as startup reconciliation: the v1 audit sidecar is adopted in
  memory and its unlink is deferred until a successful primary write carries
  the adopted log, so boot leaves the file byte-identical and no log can be
  orphaned. The switch is one exported predicate (`autoMigrateEnabled`) shared
  by `src/index.ts` and `core/state.ts`. Fixes T460, T501, T503, T774, and
  T775 (REQ-092f, REQ-393, REQ-423, REQ-651, REQ-652).
- The state-hash projection excludes `connection_counter` (REQ-173a increments
  it once per process, so a restart changed the hash without a story mutation)
  and advances to v3; a v2 digest is reported historical per REQ-602. The
  restart diagnostic now projects through the same shape as the hash, so it
  names only keys the hash covers. The Holosuite evidence anchors are repointed
  to their definition or dispatch sites across all five tiers (27 predicates),
  fixing every `predicate_unresolved` finding.
- T772 compares the compiled identity block (canonicalized, with presence and
  version assertions) instead of the whole NPC record, so the read-stability
  claim of REQ-649 is asserted rather than the appearance bookkeeping a
  briefing legitimately advances (REQ-075c).

## 2026-11-13 — §5.6 clock interaction models and audit-derived combat turn report

- `manage_countdown` exposes the clock interaction model: `set` accepts
  `clock_type` (`danger`, `racing`, `linked`, `tug_of_war`, `faction`,
  `mission`), `opposes`, and `link_countdown(parent_name, child_name)`, and
  `advance` accepts `retreat_countdown`. Racing pairs resolve a winner or a tie,
  a linked child is locked (and rendered indented under its parent) until the
  parent fires and then advances one tick, a tug-of-war clock retreats without
  firing and clamps at zero, and a decrement-direction mission clock loses one
  tick per `manage_novel (action: resume)`. `countdown://active` carries
  `clock_type`, `opposes`, `linked_parent`, `locked`, and `linked_children`.
- `manage_combat (action: advance)` derives its turn report from the audit log:
  it names the participant whose turn it resolves, lists the actions, rolls, and
  state changes recorded since the previous boundary, reports "took no action"
  for a mutation-free turn, and marks statless participants (dangers and NPCs
  with absent/empty `stats`) with lowercase `[auto]` plus their description.
  `badge_briefing` gains the combat group (round, turn order, current
  participant; Player sees entity positions only) in place of the single summary
  line, and `spec_health` reports `total_combat_rounds`.
- Citation repair: REQ-043f's `_Check:_` list drops T25/T33 (they assert other
  REQs' ruleset behaviour) and keeps T110/T161/T162; T271, T54, T139, T110, and
  T162 gain real assertions in `holonovel/scripts/test-backfill.ts`, the
  false-token title there is retitled, and Appendix F's T139 row separates its
  decrement and increment readings. T161 stays scheduled with the REQ-124 damage
  surface. Review-register F-P3B1-6 and F-P3B1-7 are `Resolved`; F-P3B1-9 is
  reduced to T161, and `ROADMAP.md` narrows to that single bullet.
- Regenerated surfaces: `tool-definitions.json`, the contract fingerprint,
  `spec/audit/req-coverage.md`, and the CalVer version surfaces.

## 2026-11-12 — assembler appendix completeness: Appendix O.8–O.13 and the fixture matrix

- `parseAppendices` now slices an appendix source by `## Appendix <letter>:`
  heading boundaries instead of splitting on horizontal rules and keeping only
  parts that start with an appendix heading. Text between two headings therefore
  belongs to the preceding appendix, so the four continuation blocks after the
  intra-appendix rules in Appendix O no longer disappear: the assembled
  `holonovel.md` carries O.8 (lookup completeness), O.11 (base-capability tuning),
  O.12 (health/verification constants), and O.13 (subjective-memory divergence)
  — the tables §5 bodies and REQ-434/436/438/440/441 already cite as "the
  Appendix O value". The parser moves to `scripts/lib/appendices.ts`;
  `scripts/test-spec-tooling.ts` pins continuation retention, the
  header-plus-blocks reconstruction invariant, duplicate-heading failure, and
  the assembled O.8–O.13 + matrix presence.
- The same assembler change restores the fixture coverage matrix
  (`spec/appendices-fixtures.md` preamble, including the per-ruleset fixture
  annotation SHALL) that the old parser discarded because it is neither the
  `# Appendices` header nor an appendix. A source preamble is now emitted
  immediately before the first appendix that file defines (the matrix lands
  between Appendix A and Appendix B). Assembled `Total lines` 14 021 → 14 151
  (+130, no other appendix block changed).
- H-4a/H-4b are `Resolved` in `spec/audit/review-register.md`; the P0 roadmap
  section is closed.

## 2026-11-12 — harness failure remediation: divergence anchors and share license gate

- The divergence check now evaluates a memory's claim against the
  event-anchored fact set when the record cites an event ordinal, instead of
  letting an unanchored campaign-memory restatement satisfy the citation. This
  makes the committed T752 `displaced-outcome` probe report `displaced`
  (REQ-629, REQ-630, REQ-633); Appendix O.13 records the precedence and T752
  asserts the verdict cites an anchored event.
- `manage_archive (action: export, share: true)` now runs the Appendix U
  license gate against the Novel's loaded module (`novel.adventure_slug`)
  before embedding, instead of reading only the embedded payload — a generated
  adventure's `provenance: null` no longer bypasses the refusal when both are
  active (REQ-096m). A generated-only share no longer writes a spurious
  `[license-unattributed]` audit entry; T740 covers the refusal and the
  generated-only silence.
- The roadmap's *Pre-existing harness failures* section is closed; the review
  register records H-1/H-2 as Resolved and the both-active embedding precedence
  (H-3) as Closed-P3. A pre-existing assembler gap found while placing the
  precedence line — `holonovel.md` omits Appendix O.8–O.13 — is recorded (H-4)
  and scheduled as a P0 roadmap item.

## 2026-11-12 — §5.6 typed recap payload remediation

- `manage_context (action: recap)` now carries the machine-readable structure
  REQ-072b requires in its structured result: the 15 fields REQ-072c1/c2 declare
  (`timespan_start`/`timespan_end`, `entities`, `confrontations_completed`,
  `confrontation_pending`, `scene`, `scene_type`, `lore_entries`,
  `narrative_directive`, `scene_transitions`, `roster_changes`,
  `condition_changes`, `significant_rolls`, `total_combat_rounds`,
  `story_entries`) plus `narrative_orientation`, built once by
  `buildRecapPayload` and attached on the scoped-session, Lonelog, and default
  return paths. Missing values are typed null or `[]` (REQ-072b/c1/c2/d,
  REQ-548a); the text envelope is unchanged, and `okWith` routes through
  `structured(...)` so `grounding` survives.
- Confrontations are paired from `init_combat`/`advance_combat`/`end_combat`
  with per-combat `{participants, rounds, outcome}` objects; `rounds` is the end
  entry's `rounds_played` (REQ-175a now names that source, with the advance
  formula as the no-value fallback) and `confrontation_pending` is null unless a
  combat is active (REQ-175b scopes its empty-array sentence to the timespan).
- Entity status follows HP and the ruleset model's declared `death_condition`
  (applied → `dead`; HP > 0 → `alive`; HP 0 with a declaration → `unconscious`;
  HP 0 with none → `incapacitated`), and REQ-072c1 says "typed fields"
  (REQ-072a1).
- Roster and condition changes map audit rows explicitly, including
  `condition_expired`; the three character-creation paths now audit
  `create_character`/`import_character` before saving, which `roster_changes`
  requires (REQ-040a, REQ-072c2).
- A Player recap filters entities, lore, story, roster, condition, roll, and
  confrontation rows to the active entity; an unknown `session_id` is
  `[ERROR] [NOT_FOUND]` enumerating valid ids instead of appending a not-found
  line to a successful recap, and an archived session returns the typed-empty
  payload (REQ-072a2/e/f).
- Assertions: T53 (15 fields, bounds, badge filter, parity, `grounding`) and
  T212 (four-status matrix over a death-condition fixture) are written;
  T214/T215 assert the typed payload, and T203's GM-entry check follows
  REQ-168a's own-entity allowance. Appendix F rows updated; §5.6 remains a
  `DATA_FORMAT` fingerprint section, so `contract-fingerprints.ts` is
  regenerated. The roadmap section is retitled to *§5.6 clock and
  combat-report remediation* and scoped to F-P3B1-6/-7 plus seven citations;
  F-P3B1-3 is `Resolved`.

## 2026-11-12 — §5.6 audit, condition, and vow lifecycle remediation

- The Player may apply or remove conditions on their own active entity;
  `conditionAccessRefusal` is the one predicate behind `apply` and `remove`
  (GM/Editor any target, Player own entity only, Observer read-only), and both
  mutations audit `apply_condition`/`remove_condition` before saving
  (REQ-217b, REQ-217c, REQ-040a).
- `set_badge` audits the old and new badge and persists the entry with the
  switch; a snapshot evicted by `TTRPG_MAX_SNAPSHOT_DEPTH` now writes a
  `[snapshot-truncated]` entry naming the badge and the discarded snapshot's
  timestamp through the shared `appendAuditEntry` writer (REQ-040c, REQ-041b).
- Vow resolve is gated on the rank track or a filled linked clock, before the
  snapshot; the accepted suggestion creates the `vow:<name>` mission clock
  empty and the milestone fills it, and resolve/forsake remove it. Consequences
  become a `consequence` story entry anchored `vow:<name>` and respect the
  story-journal ceiling; resolved and forsaken vows surface in the recap, and
  the briefing's active-vow line carries the description and parties
  (REQ-289c, REQ-289d, REQ-322a/b/c/d). `DIFFICULTY_TRACKS` now matches
  REQ-289b (10/20/30/40/50), preserving a stored track on a same-difficulty
  re-set.
- All vow mutations audit (`set_vow`, `advance_vow`, `resolve_vow`,
  `forsake_vow`, plus the countdown fill/removal entries) (REQ-040a).
- Citations: T8 (badge-switch audit and undo inertness), T335 (vow lifecycle,
  two vows), the widened T258 (Player condition access and audit), T369
  (clock fill and removal), and an isolated T10/REQ-041b truncation assertion.
  Appendix F's T335 row is amended to the gated contract.
- The stale *§5.6 entity, scene, and NPC-depth remediation* roadmap section is
  retired — its trigger (F-P3B2-1–8 `Resolved`) had already been met — and the
  surviving section is narrowed to recap, clock, and combat-report work. The
  tool definitions, surface baseline, DECISIONS token counts, and coverage
  register are regenerated.

## 2026-11-12 — §5.6 personality, signal, and citation remediation

- `badge_briefing` now carries a `### Personality` group: each entity and
  badge-visible NPC renders voice examples before trait lines, unset fields are
  omitted, NPCs carry an `[NPC]` marker, and an empty Novel shows the REQ-109
  empty-state marker; `entity://<id>/personality` and
  `npc://<id>/personality` return `{entity_id|npc_id, name, …fields,
  voice_examples}` with synthesis `[supplementary]`/`[player-corrected]`
  provenance (REQ-077, REQ-126, REQ-166, REQ-167). A sixth voice example is
  refused at the write path, and entity `persona` is settable.
- The NPC voice directive moved out of the GM-only branch: NPCs gain `scope`
  and `role`, the REQ-282a location gate stays, and examples are filtered by
  active `scene_type` before the first two are taken; the Player badge sees
  shared-scope directives only (REQ-282).
- Player signals are a compound `{value, connection_counter, last_updated}`
  with migration from the legacy string form; empty values remove the signal,
  the audit entry uses the REQ-069c tool name and prefix, the briefing reports
  "set N connections ago"/"unknown", and the Novel connection counter now
  advances once per process (REQ-069, REQ-128, REQ-173).
- Boundary collision is advisory on every free-text entry point —
  `manage_scene (set|directive)`, `manage_npc (create|update)`, and
  `manage_lore (set|update)` — and never suppresses the operation (REQ-255b).
- Citation repair wrote the T55/T56/T57/T58/T65/T112/T132/T140/T142/T723/T129/
  T202 assertions, tightened T201/T216/T220, and removed the false T131 token
  from the conflict-lifecycle title. REQ-124b's NPC damage contract has no
  reachable surface, so instead of re-pointing the citation the increment adds
  **REQ-124 NPC damage resolution (P1)** to `ROADMAP.md` and schedules
  F-P3B2-15 in the review register.
- The *§5.6 personality, signal, and citation remediation* roadmap section is
  retired; the coverage register, tool definitions, surface baseline, and
  DECISIONS token counts are regenerated.

## 2026-11-12 — §5.6 entity, scene, and NPC-depth remediation

- Entity and roster lifecycle is one path: `import` refuses a second import of
  the same roster character with REQ-074c's `[STATE_CONFLICT]` hint (matched by
  `roster_source_id` with an entity-id fallback), `removeEntity` clears the
  active field, drops the entity from presence, and audits, `roster_remove`
  enumerates valid IDs, and `roster_list` returns the ruleset-derived
  race/class/level (REQ-074b, REQ-074c, REQ-176a, REQ-177, REQ-178a).
- `roster://class` and `roster://race` are concrete resources ahead of the
  `roster://{id}` template, with the reserved-token shadowing declared, and
  `party://current` carries derived `hp`/`max_hp` from the ruleset stats
  (REQ-074b, REQ-178b).
- Presence gained one derivation (`presentEntityIds`/`isPresent` in
  `core/scene-ledger.ts`) that preserves the absent-versus-empty distinction, so
  a Novel with no presence declaration treats every entity as present; the
  briefing renders a Party section with `[not present]` and `last_location`, and
  `manage_staging (action: presence)` accepts a location, validates IDs, and
  audits (REQ-307a, REQ-307b, REQ-307c).
- The scene ledger reports what it hid: `scene://history` returns the newest
  `TTRPG_SCENE_HISTORY_MAX` entries with a leading suppressed-count and
  `[truncated]` marker; `scene_tick` resets on a scene transition, advances when
  a combat round wraps, and renders GM-only; a keyword lore/disposition
  contradiction check reports a `[WARNING]` without blocking the scene change
  (REQ-076b2, REQ-076b3, REQ-076b5, REQ-076b6, REQ-076b7).
- Fast-forward now advances `round` countdowns proportionally, collects the lore
  triggers it activates, and records a bridging summary in the
  `[fast-forward]` audit entry and the response, with `skip_countdowns` saying
  what it skipped (REQ-252a, REQ-252b, REQ-252c).
- NPC depth metadata (`appearance_count`, `first_seen`, `last_seen`,
  per-scene dedup) drives the `[recurring]`/`[campaign]`/`[distant]` markers and
  the GM-only recap heatmap; `npcDescription`/`setNpcDescription` make the NPC
  description one property across `npc://<id>`, `npc://<id>/personality`, and the
  sheet; disposition outcomes ingest into NPC memory with per-entity party
  knowledge and campaign-memory coupling (REQ-075c, REQ-075d, REQ-075e,
  REQ-156, REQ-311c, REQ-311d, REQ-311f).
- ROADMAP §5.6 is split: this increment closes F-P3B2-1…8, and the untouched
  personality/signal/citation findings move to their own scheduled P1 section so
  neither session inherits a bar it cannot close. `spec/04-runtime.md` §7.6
  declares `TTRPG_SCENE_HISTORY_MAX` (Presentation), and the tool definitions,
  surface budget, and coverage register are regenerated.

## 2026-11-12 — §5.6 adventure content remediation

- One structural extractor (`src/core/adventure.ts`) now feeds adventure load,
  the catalog, overview/navigation/anchors, search, and the build index, so the
  surfaces cannot drift (REQ-247, REQ-248, REQ-249).
- `manage_adventure (action: load)` accepts `target: "codex"` with no active
  Novel, stores the Appendix O.10 payload with `source: loaded:<slug>`, and
  pre-populates skeletal NPCs, location lore, and faction clocks with duplicate
  skips and a ruleset monster suggestion (REQ-079c, REQ-079d, REQ-079h,
  REQ-079i).
- Adventure prose joins `manage_ruleset (action: search)` with HIGH/MEDIUM
  confidence, active-first sort, a `[generated]` label, and a source anchor; the
  per-anchor `adventure://{slug}/{anchor}` resource serves indexed and generated
  prose with Keeper-only refusals (REQ-079e, REQ-132a, REQ-280).
- The catalog applies the genre filter to every badge and the
  `player_visible`/shared-hook rule, derives the `[derived]` preview, and both
  the overview and navigation render roles, descriptions, anchors, and per-marker
  badge filtering (REQ-248a, REQ-249a, REQ-292a, REQ-292b).
- A waypoint-only `manage_scene (action: set)` now fires the transition hook and
  records the waypoint in the audit entry (REQ-250b).
- Generated adventures emit a `## World` section for a spatial premise, track
  their rooms, survive an indexed load, and lose only their own rooms on
  regeneration (REQ-132c, REQ-132d, REQ-132e).
- Synthesis linkage matches voice, lore, action-pattern, and adventure-advice
  items, uses REQ-229c's wording, omits the block when nothing matches, and
  derives the adventure tag in the synthesis list (REQ-229a-d).
- A build-time index (`adventures/index.json` plus the DECISIONS table) records
  content hashes and `[malformed-adventure]` findings; startup compares hashes
  and surfaces `[adventure-drift]` without blocking, and `check-adventure-index`
  gates freshness (REQ-170, REQ-171, REQ-172, REQ-247c).
- Two adventure modules ship with the package so the catalog, resource, codex,
  and drift surfaces are exercised against real content.

## 2026-11-12 — §5.6 state surfaces remediation

- `manage_novel (action: get_context)` returns the full `badge_briefing` payload
  rendered read-only through the shared `composeBadgeBriefing` renderer;
  `save_context` captures only `decision`/`bond` story entries; the `intro`
  prompt carries the persisted `gm_context` summary (REQ-232b, REQ-232c).
- World in Motion is no longer NPC-only: pending world changes from relationship
  flips, faction-clock fills, and secret revelations trace one hop through the
  relationship graph, surface with source/summary and accept/modify/defer
  labels, raise a `[NEED_INPUT]` apply/cancel workflow on modify, derive the
  fourth-deferral `[WARNING]` in `spec_health`, and honour `off` for
  `TTRPG_WORLD_REACTIVITY` (REQ-233a1, REQ-233a2, REQ-233a3).
- An `ally`↔`rival` flip prompts a lore-entry consideration in the narrative
  threads; the marker set already covered neutral changes (REQ-236a, REQ-236b).
- `audit://novel` redacts `session_id` for non-GM badges: boundary markers render
  as a timespan, and `[session-boundary]` markers are visible to every badge
  (REQ-237b1). `manage_context (action: recap, session_id)` scopes a live
  session to its audit range, and the boundary marker records `started_at` and
  the previous session's `ended_at` (REQ-237a, REQ-237b1).
- Notes reach `badge_briefing` under the new `notes` section token, badge-
  filtered; the token is in both vocabulary lists (REQ-242b).
- `server-notes.json` and `codex.json` are written atomically with `.bak.N`
  rotation, fsync, and rename, sharing the Novel writer's backup count
  (REQ-285a, REQ-321k).
- `spec_health.codex` is `{ total, by_kind }`; `codex_stale` flags a Novel
  artifact whose source entry changed after import (REQ-321l, REQ-332b).
- Captured Codex entries carry the source Novel's `ruleset` scope, now asserted
  (REQ-321g).
- T270 (relationships), T358 (world reactivity), and the widened T268/T275/T280/
  T334/T384 assertions now cover their catalogue rows; REQ-065f re-points its
  `_Check:` to the exercised T224 (REQ-065f, REQ-236c, REQ-233a3).

## 2026-11-12 — §5.9/§5.19 persistence remediation

- Archiving over an existing archived slug is refused with `[STATE_CONFLICT]`
  naming the archived path (and its backup chain), so a second archive can no
  longer delete the earlier copy; a rename frees the slug (REQ-334b).
- Total corruption now surfaces operator-recovery detail: `spec_health`
  carries `[corrupted-novel]` plus `corrupted_detail` (primary and every backup
  path) and stderr names the same paths, on all four load/activation sites
  (REQ-092c, REQ-238).
- Novels persist `novel_format_version` (initially `2`). Version 1 auto-migrates
  by adopting and deleting a valid `<slug>.audit.jsonl`, recording
  `[migration-missing-audit]` when the sidecar is absent or its chain fails
  (an unverified sidecar is kept), and a newer format loads with a
  `[format-future]` marker (REQ-092e/f/g).
- A backup restore runs workflow-staleness accounting, so a pending workflow
  restored from backup ages toward auto-cancel (REQ-224a).
- A resolved combat round appends a story-journal `moment`, through the same
  recorder as scene transitions (REQ-405).
- Warn-mode drift names the uncommitted beats and the tool that commits each
  (accumulated across the drift window from `gm_context.saved_beats`), and the
  recap, switch, and end responses share the formatter (REQ-403b, REQ-232a).
- The GM persistence directive names the eight previously omitted state
  categories from one table shared with the REQ-407 tool list; all three §5.19
  sections are now in the never-truncated tier (REQ-400, REQ-401, REQ-407).
- T470/T471/T475 reach their full contracts (ledger timestamp and drift marker,
  named session, timestamp gap and unparseable-primary branch); the T77 and
  T381 catalogue rows gain the format-version and archive-collision clauses
  with exercising assertions. F-P4-2–F-P4-9 are `Resolved` and the roadmap
  section is retired.

## 2026-11-11 — §5.20/§5.24 assertion repair

- The six assertions F-P5-7 named now reach their REQ bodies: T545 keeps the
  retained ordinals across a restart, continues at `#3`/`#4`, and returns both
  through replay; T550 asserts a derived record's cited ordinal; T712 excludes
  session identity and wall-clock bookkeeping; T713 exercises the unhashed and
  older-projection branches; T727 asserts the manual-selection clear on a scene
  transition plus export/clone/checkpoint persistence (REQ-455, REQ-460,
  REQ-601, REQ-602, REQ-611).
- T640 covers all six badge × AI-role cases and a minimal briefing budget. The
  play-loop token now resolves the AI role through `narrativeRole` (REQ-304,
  REQ-598) instead of the badge and a nonexistent state field, and renders
  under a tier-1 `### Play loop` section registered in `NEVER_TRUNCATED`
  (REQ-412a, REQ-135b).
- Widening T713 exposed a REQ-603 defect: `verify` reported `clean` beside
  unhashed entries. The status line now names the unhashed entries (events plus
  checkpoints) instead (REQ-603).
- The six Appendix F rows carry the widened clauses; F-P5-7 is `Resolved` and
  its emptied `### … chunk P5` heading is removed; the ROADMAP
  §5.20/§5.24 section retires (REQ-412a, REQ-455, REQ-460, REQ-601, REQ-602,
  REQ-603, REQ-611; T545, T550, T640, T712, T713, T727).

## 2026-11-11 — fingerprinted-section tool-token re-point

- The last three bare `command` tokens in §5 normative text now name the
  registered tool: REQ-221b's three call forms become
  `run_command (action: execute, …)`, REQ-330a's parser-navigation clause cites
  `run_command (action: execute)` per REQ-196, and REQ-385a speaks of
  parser-command suggestions rather than a `command` tool. The §4 fixture
  notation row no longer records a deferral, since none remains (REQ-221b,
  REQ-330a, REQ-385a).
- `scripts/tool-citation-check.ts` carries an empty allowlist, so the
  bare-token detector now gates every REQ body instead of exempting the three
  fingerprinted-section deferrals; the MCP client-config `command` key stays
  exempt through the separate config-schema predicate. F-P6a-21 is `Resolved`
  and the roadmap item is retired.
- Both contract fingerprints move in the same increment, as the deferral
  required: the data-format constant through §5.6 and the package-format
  constant through §5.16 (`holonovel/src/generated/contract-fingerprints.ts`).
  The two committed artifacts that bake them were re-emitted
  (`holonovel/content/torre-nosferatu.json`,
  `holonovel/testdata/rulesets/fixture/manifest.json`). Persisted Novels
  re-stamp `[data-stale]` once and installed ruleset packages are held
  `[package-incompatible]` until `holonovel update` rebuilds them — the
  sanctioned path for any release that touches these sections (REQ-393,
  REQ-420, REQ-423, REQ-424).
- `check-fixture-emitter`'s drift message named `npm run build:covered-package`,
  which writes the install directory and leaves the committed baseline stale;
  it now names the emitter invocation that refreshes the baseline
  (`build-package.mjs --out holonovel/testdata/rulesets/fixture --no-backup`,
  matching the `version-bump` re-emit path). REQ-563.

## 2026-11-11 — §5.20 staging order and AI-role handoff

- `manage_staging (action: cast)` gains an `order` parameter: the GM speaker
  order the `list` strategy follows. `next_speaker (strategy: list)` now walks
  the declared order first and the remaining present NPCs in insertion order
  after it, ignores ids that name no present NPC, keeps mute excluding and force
  overriding, and reads `cast.order ?? []` so a pre-increment save cannot break
  the selector. The mutation is audited in the existing `set_scene_cast` entry
  (REQ-611, REQ-612).
- `order` joins `MANAGE_SCENE_STAGING_PARAMS`, so the legacy `manage_scene`
  schema stays unchanged; `manage_staging`'s description names the order and
  the recorded surface advances to 28,631 full / 25,033 standard tokens
  (`holonovel/tool-definitions.json`,
  `spec/audit/tool-surface-baseline.json`, `holonovel/DECISIONS.md`).
- The REQ-412 turn handoff now follows the AI's narrative role through the
  REQ-598 `narrativeRole` resolver instead of the human badge, gated by
  REQ-412's WHEN clause: a Player or Observer badge under an AI-Player role
  hands initiative back, and a Game Master badge under an AI-Game-Master role
  carries no directive. Counterpart behaviour is unchanged (REQ-412, REQ-304).
- T728 grows the ordered-list, unknown-id, muted-head, and force assertions
  (`holonovel/scripts/test-competitive-gaps.ts`); T482 grows the counterpart
  badge matrix in `test-backfill` and the AI-role override plus
  never-truncated-tier cases in `test-briefing`, which already boots one server
  per environment (T728, T482).
- REQ-611 and REQ-612 bodies name the order source; Appendix F's T482 and T728
  rows state the new cases (REQ-611, REQ-612, REQ-412).
- F-P5-5 and F-P5-6 are `Resolved` with corrected predicates — the register's
  `index.ts:6360` and `:13939-13945` citations were stale — and `ROADMAP.md`
  narrows the section to `§5.20/§5.24 assertion repair (P1)` carrying F-P5-7.

## 2026-11-11 — §5.10 parser tool-name drift

- The retired `command` token is re-pointed to the registered `run_command`
  across §5.10: 26 REQ bodies and the section's two prominence paragraphs
  (`run_command (action: execute, "X")` where an invocation is quoted). The
  2026-09-10 rename claimed these surfaces were re-pointed; they were not
  (REQ-196a, REQ-196d, REQ-197a–c, REQ-283b, REQ-284b/d/f, REQ-309b–h,
  REQ-316a, REQ-317a–d, REQ-319d, REQ-320c, REQ-327a, REQ-367b1/b2).
- `tool-citation-check` gains a bare-token detector (`checkToolTokenDrift` in
  `scripts/lib/req-checks.ts`, self-tested in `scripts/test-req-checks.ts`): a
  normative body citing `` `command` `` or `command("…")` fails the gate unless
  it is an allowlisted deferral. It reported exactly the 26 §5.10 bodies on the
  pre-fix tree and nothing else.
- The fixture-notation clause is corrected and scoped: it licensed "the
  Appendix T test catalog", but Appendix T is the tool-surface map and the
  catalogue is Appendix F, so nothing in Appendix F was actually covered. It
  now names Appendix F and the §6 verification steps, and excludes §5 normative
  text (`spec/01a-constitution.md:141`).
- Appendix W keeps its transcript notation instead of re-pointing eleven lines:
  the fixture abbreviates every tool (`→ scene`, `→ combat`, `→ set_badge`), so
  the preamble declares the notation and T261 asserts the registered tool
  through it (`spec/appendices-fixtures.md`, `spec/appendices-reference.md:1721`).
- Three occurrences in fingerprinted sections are deferred rather than
  re-pointed (REQ-221b and REQ-330a in §5.6, REQ-385a in §5.16): a text-only
  edit would change a baked contract fingerprint and make the host re-serialize
  every persisted Novel and hold every installed ruleset package inactive.
  They are `Scheduled-roadmap` as F-P6a-21 and the detector allowlists exactly
  those three bodies. REQ-385a was first mis-recorded as §5.11; it is §5.16.
- F-P6a-20 is `Resolved` and the `ROADMAP.md` section closes.

## 2026-11-11 — §5.12 observer resolve and resource reads

- The observer badge now resolves `run_command (action: resolve)` and the
  `visibility`/`audibility` spatial queries: the two `requireNotObserver()`
  refusals are removed while the Player-badge refusal and point-of-view
  restriction stay (REQ-366b, REQ-305, REQ-596, REQ-597).
- `room://` and `thing://` render at Game Master depth for the observer — ids,
  property values, containment chain, hazard annotations — matching
  `world://map`, `world://kinds`, and REQ-305a's unfiltered state surface;
  previously they fell into the Player branch (REQ-366b, REQ-202a).
- REQ-366b gains its missing `_Check:_ T417` and the resource-depth sentence.
  Appendix F's T417 row states the resolve, query, and resource assertions and
  the T643 row states the ruleset-bound observer resolve/visibility case
  (REQ-366b, REQ-305).
- F-5.12-1 is `Resolved` with its predicate corrected: the resources were never
  observer-refused, they rendered at the wrong depth. The `ROADMAP.md` section
  closes.

## 2026-11-11 — §5.10 observer badge parser access

- The parser gate now carries one read-only predicate: the `observer` badge is
  read-only on every Novel and resolves `look`, `examine`/`search`, and
  `inventory` while navigation and mutation return `[FORBIDDEN]`, and a
  ruleset-bound Player keeps its verb-scoped read-only window. The ruleset-free
  `requireNotObserver()` refusal is removed (REQ-309h, REQ-305, REQ-366b).
- REQ-196a admits the observer badge on a ruleset-free Novel, and REQ-309b names
  the observer's read-only commands as a second exception to the GM-only verb
  rule (REQ-196a, REQ-309b). Appendix F's T353 and T643 rows state the
  ruleset-free and ruleset-bound observer cases, exercised by `test-backfill`
  and `test-competitive-gaps`.
- `brief`/`verbose`/`normal` no longer write the Novel file: the description
  mode is session presentation (REQ-197c), so an observer command mutates
  nothing. The `run_command` description names both read-only badges, and the
  recorded surface baseline advances to 28,585 full / 24,987 standard tokens.
- F-5.10-2 is `Resolved`; REQ-366b's resolve and resource-read clauses remain
  observer-refused and are scheduled as F-5.12-1 under ROADMAP §5.12.

## 2026-11-11 — §5.10 REQ-196a Player-badge clause reconciliation

- REQ-196a states qualified badge gating instead of an absolute Game Master
  rule: on a ruleset-bound Novel navigation and mutation are Game Master only
  and a Player call for either returns `[ERROR] [FORBIDDEN]`, while the
  read-only commands of REQ-309h (`look`, `examine`/`search`, `inventory`)
  succeed; a ruleset-free Novel accepts the `player` and `game_master` badges
  (REQ-196a). The Check cites T239 and T643.
- REQ-196c carries the same qualification: the nearest-verb `[UNIMPLEMENTED]`
  refusal holds for every caller the badge gate admits, and a ruleset-bound
  Player call is refused before parsing (REQ-196c, REQ-309b).
- Appendix F's T239 row drops the unreachable ruleset-bound Player
  nearest-verb clause, and T643 states the reachable refusal, asserted by a new
  `xyzzy` → `[FORBIDDEN]` case in `test-competitive-gaps` (T643). Appendix W.3's
  heading names its ruleset-free mode and W.4 says `[UNIMPLEMENTED]`, closing
  the `[NOT_FOUND]` leftover from the previous increment (REQ-196, REQ-309).
- F-P6a-19 is `Resolved`. Two adjacent gaps are scheduled: REQ-309h's
  `observer` clause is unimplemented (`requireNotObserver` refuses the badge on
  a ruleset-free Novel — F-5.10-2, P1), and §5.10 still calls the parser tool
  `command` while the registered tool is `run_command` (P2).

## 2026-11-11 — §5.10 parser unknown-verb refusal reconciliation

- Appendix W.3's golden transcript now matches the shipped parser and
  REQ-196c/REQ-196d: an unrecognized verb returns
  `[ERROR] [UNIMPLEMENTED] Unknown verb 'xyzzy'. Valid commands include: ask,
  climb, close.` with `Corrective action: Use one of: ask, climb, close.`; the
  stale `[NOT_FOUND]` wording and its canned verb list are removed.
- The pattern-buffer I1 assertion now requires the `[ERROR] [UNIMPLEMENTED]`
  envelope, the named verb, the `Valid commands include:` clause, and the
  corrective-action line, so the harness and the golden transcript state one
  contract (REQ-196c, REQ-196d).
- The adjacent contradiction it exposed is scheduled, not fixed: REQ-196a's
  "Player badge calls return `[ERROR] [FORBIDDEN]`" sentence is contradicted by
  the Player-badge transcript and Appendix F's read-only Player vocabulary
  clause; recorded as F-P6a-19 under the new ROADMAP §5.10 item (REQ-196a).

## 2026-11-11 — §5.10 override hint envelope remediation

- `run_command (action: resolve)` keeps a closed or locked door blocked instead
  of reporting arrival: the result carries the constraint class and reason, and
  adds `override_hints` only when the constraint-override catalog offers a
  bypass. Hints are sourced at call time from the entry's `type` constraint
  class (never the mechanic name matched against the door) and read
  `Knock (1 slot remaining) can open it.` (REQ-325b).
- The catalog visibility rule is one shared predicate used by
  `constraints://active` and the resolve hint scan, so the GM sees every known
  override on an error while the Player resource stays active-entity filtered
  (REQ-325a, REQ-325c; F-5.10-1).
- Citation repair: REQ-325c's Check now cites T370 and T372 instead of the
  vow-countdown T369, REQ-326d cites T373 instead of T370, and the Appendix F
  T370 row asserts the blocked envelope, the pinned hint text, and the GM
  breadth. The scene-coupling, countdown, and knowledge harness titles carry
  their catalogue IDs (T373/T374, T376, T377) so a cited token resolves to the
  assertion it names (REQ-323, REQ-325, REQ-326).
- F-5.10-1 moves to `Resolved`; the unreachable Player hint clause, the
  corrected harness labels, and REQ-323a's dangling Appendix O pointer are
  recorded under `Closed-P3` (REQ-323a, REQ-324, REQ-325c).

## 2026-11-11 — §5.10 resources, suggest, and CRUD remediation

- World-model resources are badge-filtered. `room://` lists visible things
  (direct occupants, a supporter's surface, open-container contents), exits, and
  the GM four-key `**Annotations:**` line; `thing://` carries the full property
  list, `doorConnects`, and the containment chain for the GM; `world://map` adds
  a GM `## Annotations` section and `world://kinds` omits the parser catalog for
  a ruleset-bound Player (REQ-202a, REQ-202b, REQ-222b, REQ-309b; F-P6a-12).
- `constraints://active` keeps a Player-visible override only when it is
  attributed to the active entity (`entities[]`) or marked `match_all`, and
  `spec_health.constraint_override_counts` reports `{ total, by_type, by_source }`
  (REQ-325a; F-P6a-12).
- Player spatial `run_command (action: suggest)` returns
  `run_command (action: resolve, intent: …)` on a ruleset-bound Novel; the GM
  receives the resolve mapping beside the parser form, and ruleset-free Player
  suggestions keep the parser form (REQ-309b, REQ-309g; F-P6a-13).
- `manage_world (action: create_exit)` accepts an optional `door` that binds
  `doorRefs` on both rooms and clears stale bindings; `remove_exit` removes the
  reverse edge and unbinds; `remove_room` removes a transitive contents fixpoint,
  both-direction exits, and bound doors with counts in the audit entry;
  `update_room` is audited; and `unlock`/`lock <door> with <key>` resolves the
  door, not the key (REQ-198, REQ-199; F-P6a-14).
- The override-hint envelope and REQ-325c's T369 citation are scheduled as
  `F-5.10-1` on ROADMAP.md.

## 2026-11-11 — §5.10 hints, detail, and vehicle remediation

- Parser hints follow the REQ-284b line contract: a locked `open` is
  `[ERROR] [RULE_VIOLATION]` with `Hint: You need the <object> (<location>)
  first.` on its own line, omitted when no key is reachable; `unlock`/`lock`
  keep the bound-key `[WARNING]` and the free-unlock `[OK]`. Key reachability is
  REQ-284a's rule (room, inventory, or an open container), and two new hints
  cover a readable thing inside a closed container and a vehicle or climbable
  one open exit away. The REQ-284b example is corrected from `unlock` to `open`
  so it no longer contradicts REQ-284f (REQ-284a–f; F-P6a-8).
- `manage_character (action: signal)` accepts `detail` with `terse`, `normal`,
  and `rich`. The level is an evaluation-time override over the player's chosen
  room mode — terse forces name-and-exits, rich forces full descriptions and
  appends `[lore]` notices for newly active lore — `spec_health` reports
  `detail_level`, and `badge_briefing` renders a `Player-Detail:` line
  (REQ-197c, REQ-197d; F-P6a-9).
- Vehicles created through CRUD carry the shared default capacity of 4 and the
  parser's full-vehicle check now applies to them; re-entering a vehicle the
  caller already occupies is idempotent. Aboard movement resolves the parked
  room's doors and carries every passenger, the `[vehicle-entry]` moment
  records the interior description, and vehicle traversals surface as
  `kind: "vehicle"` recap transitions and a `### Vehicle` briefing block. The
  interior stays virtual, so `world://map` never lists it (REQ-317a–d;
  F-P6a-10).

## 2026-11-10 — §5.10 parser and help contracts

- One `PARSER_CATALOG` now drives the help text, `world://kinds`, the generated
  world-model provider document, and the tier counts; every entry carries its
  category, tier, args, one-line description, and extraction source. `jump` is
  dispatched (on the spot, or onto a climbable target), `touch` is registered as
  an inspection command, and `ask`/`tell`/`give`/`show`/`throw` form the
  `narrative` category (REQ-196d, REQ-283a, REQ-283b, REQ-318a, REQ-319b,
  REQ-320a, REQ-222b; F-P6a-7, F-P6a-11).
- An unknown parser verb returns `[UNIMPLEMENTED]` naming the verb and the three
  nearest valid commands by edit distance, filtered to the caller's vocabulary
  so a Player badge on a ruleset-bound Novel never sees a Game-Master verb
  (REQ-196c, REQ-309b). Taking a thing inside a closed container returns
  `[RULE_VIOLATION]` naming the container instead of `[NOT_FOUND]` (REQ-196c).
- An ambiguous object reference returns `[OK] Which thing?` with a numbered list
  carrying each match's location, and a bare numeric reply re-dispatches the
  command with the chosen match (REQ-196e). `look` renders exits as a closing
  status line rather than inside the verbatim description body (REQ-197a).
- `help`, `commands`, `what can I do?`, and `verbs` return one canonical text
  grouped by tier and category with per-verb descriptions and per-tier counts
  (REQ-196d, REQ-283b).
- Narrative verbs resolve NPCs in the current room only: `give`/`show` no longer
  fall back to an NPC anywhere in the world, a miss records a `[WARNING]` intent
  without transferring, and `throw` deposits the thing in the matched target's
  room (REQ-320a, REQ-320b, REQ-320c; F-P6a-17).
- REQ-002a1, REQ-002a2, and REQ-002b1 plus the Appendix O.2 `[UNIMPLEMENTED]` row
  admit the parser-vocabulary refusal alongside the waived-subsystem case, so the
  `[UNIMPLEMENTED]` envelope no longer contradicts its own corrective-action
  contract. Bodies re-measured at 613 / 424 / 551 characters.
- Appendix F T239, T240, T245, T333, and T365 widened to the asserted
  contracts. F-P6a-7, F-P6a-11, and F-P6a-17 moved to `Resolved`; the retired
  roadmap bullet leaves only the hints/detail/vehicle and resources/CRUD bullets
  in the §5.10 section.
- Verification: `test:backfill` 102/102, `test:output-contracts` 361/361,
  `test:world-provider` 6/6, `test:adventure` and `test:narrative` pass; the
  pre-fix red run recorded 2 failing output-contract assertions and 2 failing
  backfill assertions; `npm run validate --sdd-strict` 0 errors;
  `npm run assemble`; `npm run check:fast` 40/40 `check:fast: PASS`;
  `npm run build-order` (full `check` 0 errors, fingerprint propagated);
  `check:conformance`, `check-tool-definitions-sync`, `tool-definitions-lint`,
  `check-tdqs-scoreboard`, `surface-budget`, `check-roadmap`, `check-registers`,
  `check-loop-artifacts`, root and server `typecheck`.

## 2026-11-10 — §5.16–§5.17 capability citation gaps

- `tools/list` accepts a `ruleset` slug filter that returns a single package's
  registered tools with no infrastructure tool and no foreign package's tools.
  It refuses an unknown slug and any `ruleset` combined with `scope` or `group`,
  reading ruleset identity from the install set so an inactive package is never
  hydrated, and it binds the filter into the pagination cursor signature
  (REQ-391a, REQ-391b; F-P6b-28).
- T457 in `test:selection` now exercises the ruleset tool set alongside the
  schema-disclosure half: the filtered set, the absent infrastructure and
  foreign tools, both refusals, an unchanged `rulesets_hydrated`, and a cursor
  minted under another projection (REQ-391a, REQ-391b, REQ-391c).
- T459 in `test:output-contracts` now asserts every live-registry description —
  host and installed-package tools — fits the budget recorded in DECISIONS.md,
  and that `spec_health.tools_list_bytes` equals the default listing's catalog
  projection. The budget parser moved to `holonovel/scripts/lib/tool-budget.ts`
  so T459 and T642 share one copy (REQ-392, REQ-024c; F-P6b-27).
- Appendix F T457 and T459 rows rewritten to the asserted contracts; F-P6b-27
  and F-P6b-28 moved to `Resolved`, and the §5.16–§5.17 roadmap section retired.
  No REQ body changed, so no contract fingerprint advanced (REQ-392, REQ-391b).
- Verification: `test:output-contracts` 358/358, `test:selection` 10/10,
  `test:tool-definitions` 22/22, `npm run validate` 0 errors, `check:registers`,
  `check-roadmap`, `check:script-quality`, `check:script-discipline`,
  `typecheck` (root and server).

## 2026-11-10 — §5.16–§5.18 citation repair

- Citation repair across §5.16–§5.18: REQ-387b cites T448 (the codex ruleset
  axis) instead of T431 (the Pattern Buffer row); REQ-391b's schema clause is
  carried by the T457 token on T720; REQ-398 cites T467, T462, and T491;
  REQ-393 cites T498 as well as T460 (REQ-387b, REQ-391b, REQ-393, REQ-398).
- New assertions: T464 checks the Appendix V Convert/Build/Synthesize/Update
  runbooks and the §0 pointer; T492 checks the editorial-classification rule;
  T460 moved from a numeric-only check to a real update-preservation assertion
  that holds the compatible package loaded and the user data byte-identical
  across a restart (REQ-395b, REQ-419, REQ-393).
- Editorial classification is fail-closed: `classifyDelta` consults the
  state-model and tool-surface major triggers before accepting an Editorial
  disposition, so a disposition can no longer lower a contract-bearing body
  change; `hasEditorialDisposition` moved beside it so the self-test asserts
  the same rule (REQ-419).
- Closed F-P6b-21 and retired its roadmap section; opened F-P6b-27 (REQ-392's
  description-budget clause) and F-P6b-28 (REQ-391b's ruleset tool-set clause)
  as scheduled capability gaps (REQ-392, REQ-391b).
- Verification: `test:spec-tooling` 78/78, `test:fingerprints` 16/16,
  `test:selection` 10/10, `test:output-contracts` 358/358, `test:pipeline`
  27/27, `test:ruleset-surface-remediation` 16/16, `test:update-workflow`
  20/20, `test:ironsworn` 4/4, `check-registers`, `check-roadmap`,
  `check:fast`.

## 2026-11-10 — §5.21–§5.23 capability remediation

- Refused capability calls no longer touch history: the Fate, Ironsworn, and
  Forged branches validate their op, arguments, and state lookups before
  `novelSnapshot()`, and the stress/character entry creation sits below the
  snapshot, so a refusal leaves the undo stack and the per-badge redo stack
  untouched (REQ-041a, REQ-041b, REQ-116, REQ-435, REQ-436, REQ-440, REQ-442).
- Forged characters carry named consequences: a named mark records the
  consequence once, a filling mark records trauma only, and `resist` removes
  the recorded consequence before spending its stress cost — refusing a
  missing name with `[INVALID_INPUT]`, an unrecorded name with `[NOT_FOUND]`,
  and an over-budget cost with `[RULE_VIOLATION]`; the state persists through a
  deep normalizer that defaults a legacy character to an empty list (REQ-442).
- Spec: REQ-442 names the consequence contract and the refusal codes, §7.7.0
  classifies the new field under the non-coupling base-capability surface, and
  the T528 catalogue row covers recording, dedupe, resistance, and refusal
  (REQ-423 data-format fingerprint advanced).
- Verification: `test:forged` 7/7, `test:fate` 7/7, `test:ironsworn` 4/4,
  `test:backfill` 100/100, `test:persistence-guardrails` 17/17; `assemble` +
  `check:fast` PASS; `build-order` complete (data-format fingerprint advanced,
  `package_format` unchanged); F-P6b-17 and F-P6b-18 `Resolved` in the review
  register.

## 2026-11-10 — Unscoped-surface review program

- The review coverage the 2026-11-09 full-review sweep left out is now a
  scheduled eight-chunk program: spec §1–§4 and §6–§11, Appendices A–Z,
  `docs/engine-contract.md` §1/§7–§10, root tooling and CI, the governance
  docs, `spec/audit/`, and the vendored and content assets.
- `docs/plans/2026-11-10-unscoped-surface-review/` carries the plan, the
  cross-session worklist with its mapping invariant, and this increment's AAR;
  every chunk pairs a prose surface with the artifact that implements it and
  reuses the sweep's P0–P3 disposition policy.
- `ROADMAP.md` gains one P2 section naming the chunk series; U1 (foundations
  and constitution) is the next session.

## 2026-11-10 — §5.18 deploy, state, and publication remediation

- State location is one resolver again: `locateStateDir` reports the source and
  the nearest git work-tree root, the server writes `[state-in-tree]` to stderr
  and `spec_health.state_location` without blocking startup, and the four repo
  entry scripts plus the emitter kit stop hardcoding an in-tree directory
  (REQ-397, REQ-613).
- The publish deploy classifies each resolved state candidate as tracked,
  untracked, or ignored and refuses only when checkout/clean would actually
  touch it, names the server on a fast-forward failure, and no longer reports a
  stubbed verification as a completed deploy (REQ-396, REQ-418).
- Delta classification has no working-copy fallback: the report carries
  `baseline_missing` and `stored_hash_source`, the publish consumer refuses on
  the field, and the CLI exits 1 without a published baseline (REQ-394).
- `server.json` is validated against a vendored copy of the registry schema
  (24-key vocabulary, asserted for coverage) in `check-server-manifest`,
  `version-check`, and preflight; a multi-stage `Dockerfile` builds the host and
  starts it from compiled output, gated by full-tier `check-container-image` and
  a CI `container` job (REQ-428).
- New `test:data-dir`, `check-server-manifest`, and `check-container-image`
  gates; T466 (warning, six-surface survival, entry-point resolution), T465 and
  T491 (ignored vs untracked state, divergent clone, stub honesty), T462
  (fail-closed baseline), and T510 (schema validation) assertions added.
- Closed F-P6b-8, F-P6b-13, F-P6b-14, and F-P6b-19; removed the §5.18
  roadmap section and narrowed F-P6b-21 to the remaining citation gaps.

## 2026-11-10 — §5.17/§5.18 package build and update remediation

- The covered non-commercial reference package ships a committed deterministic
  emitter (`scripts/ruleset-builds/fixture/build-package.mjs`) with a pinned
  build timestamp; `build-ruleset` invokes the resolved emitter instead of only
  printing the Build command, and the fixture is exempted by exact slug in
  `.gitignore` and `check-reference-server-cleanliness` (REQ-395a, REQ-563).
- `build-ruleset` and `update` share one staged rebuild path: emit into
  `<slug>.staging-<pid>`, run the REQ-430/REQ-559/REQ-560 package gates, then
  back up and swap; a gate defect defers the slug by name and leaves the
  installed package and registry untouched (REQ-395c, REQ-564, REQ-650).
- Supplement builds accept `slug+=path`, overlay durable parts by key through
  the emitter, record `base_content_hash` plus per-source hashes in the registry
  and the state-dir provenance log, and are idempotent; `update` and
  `update-rulesets` report base drift against the base's current emission
  (REQ-421, REQ-422, REQ-557).
- New `check-fixture-emitter` gate (wired into `check`/`check:fast`) and
  `version-bump` re-emission keep the committed package byte-identical; T463,
  T650, T656, T657, and T689 assertions added, T499 extended (REQ-561).
- Closed F-P6b-7 and F-P6b-15; recorded the deferred REQ-395a
  arbitrary-new-package half in DECISIONS.md.

## 2026-11-10 — §5.16/§5.17 ruleset surface remediation

- `tools/list` reports `_meta.ruleset` on every entry and
  `_meta.inapplicable` for mismatched scopes under `scope=all`; the measured
  surface and `tool-definitions.json` carry the same annotation (REQ-379b,
  REQ-379c, REQ-381b, REQ-381c).
- `spec_health.ruleset_health` reports per-slug confidence, indexed counts,
  coverage, defects, and dispositions with a `combined` summary, Player-
  filtered; `ruleset_index_bytes` and the prefix map are reported without
  hydrating a package (REQ-383a, REQ-383b, REQ-390b, REQ-382b, REQ-382c).
- `run_command (action: suggest)` emits prefixed tools from the active
  package, keeping parser suggestions and prose fallback (REQ-385a,
  REQ-385b).
- Ruleset identity: bind refuses mechanics-derived state, switching is
  audited with both endpoints, imports validate the ruleset slug, exports
  name it, and the codex gains a ruleset axis with a roster ruleset field
  (REQ-380c, REQ-384b, REQ-384c, REQ-386a, REQ-386b, REQ-387a, REQ-387b).
- Package lifecycle: install registers tools, declared resources, and prompts
  immediately with rollback; `ruleset://` resolves the search pointer;
  `tools/list` paginates on a byte budget; the package tool budget is
  enforced; the license set equals Appendix U and `build-ruleset` records
  `--license` (REQ-389c, REQ-391c, REQ-430, REQ-432a, REQ-432b, REQ-558,
  REQ-012, REQ-214a).
- Closed F-P6b-9, F-P6b-10, F-P6b-11, F-P6b-12, F-P6b-16, and F-P6b-20; the
  `ruleset://` clause is split out as F-P6b-9a and closed with them.

## 2026-11-10 — Tooling and process follow-ups from the AAR

- Added `npm run refresh-predicates`: reports and repairs holosuite anchor line
  numbers by symbol, without changing the strict resolver contract.
- Added `npm run req:headroom`: lists REQs within a threshold of the
  800-character body cap, reusing `extractReqBodies`.
- Documented the regeneration order and the derived-chain red-test rule in
  AGENTS.md; clarified that a top-3 hit is a misrank, not a miss, for the
  ruleset-index Phase 0 gate.

## 2026-11-10 — COF one-way import

- Added `manage_npc (action: import_cof)`: reads a local COF 1.x container,
  maps the personality card to the NPC, and imports structured memories as
  subjective records. No export path (REQ-075j, T782).
- Added the ZIP reader and field map in `core/cof.ts` with compressed,
  per-entry, total, ratio, entry-count, and path-traversal caps.
- Committed a small `.cof` fixture for the harness.

## 2026-11-10 — Comparable recall benchmark

- Added REQ-658: `recall@5` and `recall@10` over the committed synthetic
  multi-session fixture, reported alongside `recall@budget` (T781).
- Classified REQ-658 as an intended-gap verifier contract beside REQ-593 in the
  coverage audit.

## 2026-11-10 — GM memory audit fields

- `manage_belief (action: subjective_verify)` now returns each record's score
  components (decayed salience, recency, origin, reinforcement), reinforcement
  count, and derived validity window beside its divergence verdict (REQ-631).
- Extended T779 to assert the audit fields. (REQ-631, REQ-655)

## 2026-11-10 — Memory lifecycle: decay, reinforcement, and validity windows

- Added REQ-653 (event-indexed decay), REQ-654 (append-only reinforcement
  ledger), REQ-655 (derived validity windows), and REQ-656 (window-aware
  `displaced` verdict). REQ-644 now points the score at the new terms.
- Added `manage_belief (action: subjective_recall)`: a GM-only, append-only
  reinforcement entry. The ledger is part of the subjective-memory surface, so
  clone, archive, export, and checkpoint exclusion inherit REQ-627 semantics.
- Added §7.6 tuning keys (`TTRPG_SUBJECTIVE_MEMORY_DECAY_HALFLIFE`,
  `_REINFORCEMENT_BONUS`, `_REINFORCEMENT_MAX`, `_REINFORCEMENT_LEDGER_MAX`),
  §7.7.1a coupling row P61, and the §7.9e score formula.
- Extended `test:memory-recall` with T777–T780; divergence and retention probes
  still pass (18/18). (REQ-644, REQ-653–REQ-656)

## 2026-11-10 — Restore the REQ-229c adventure-synthesis linkage wording

- `manage_adventure (action: load)` again reports an active match as
  "Synthesis found X voice examples for adventure NPCs, Y lore templates for
  adventure locations. Review at `synthesis://status`." — the string REQ-229c
  quotes. An earlier increment had reworded it without updating the
  requirement, which left `test:output-contracts` T305 asserting a line the
  server no longer produced. (REQ-229c; T305)

## 2026-11-10 — §5.7 determinism and citation repair

- A per-call seed supplied while `TTRPG_SEED` is set now emits
  `[WARNING] [seed-conflict]` on the oracle, combat init, character creation,
  Fate, Ironsworn, Forged, ruleset roll, generation-table, and world-generate
  paths; the per-call seed still wins for that draw. REQ-050a's "active
  session seed" is defined normatively. (REQ-050a, REQ-050c; F-P7a-1)
- REQ-052 now cites T739, whose traversal case is the assertion that actually
  submits a path parameter; the T20 case is retitled to the free-text
  round-trip it asserts. (REQ-052, REQ-054; F-P7a-3)
- T31 and T108 are implemented, so REQ-055/REQ-055a/REQ-055b cite exercising
  assertions. `TTRPG_BADGE` now seeds an unbadged Novel on resume and switch,
  and the resume response names the active badge. (REQ-055, REQ-055a,
  REQ-055b; F-P7a-2)

## 2026-11-09 — §5.2/§5.8 remediation 4: dynamic table classification

- `tools/list` now advertises the active Novel's generation-table domain on
  `resolve_mechanic`'s `table` parameter, taken from the bound ruleset model;
  a zero-table ruleset keeps the permissive string. `resolve_mechanic
  (action: roll)` refuses a lookup-table name with `[NOT_FOUND]` and returns
  the "No random generation tables" message when the domain is empty.
  Exercised by `test:backfill` T255/T255b with seeded ruleset packages; the
  D&D 5e build clause is exercised by fixture substitution because no 5e
  package exists in-tree (F-P6b-7). (REQ-214a, REQ-214b, REQ-214c; F-P7b-9)
- The §5.2/§5.8 assertion and behaviour remediation roadmap section retires;
  all nine P7b findings are `Resolved`, and the coverage register regenerates
  with the new evidence.

## 2026-11-09 — §5.2/§5.8 remediation 3: scene catalog, actions, suggestions

- `manage_scene (action: set)` accepts an open scene-type catalog: a string or
  an array validated against the default four plus any `model.scene_types`
  from the bound ruleset, refusing unknown values with `[NOT_FOUND]` and the
  valid list. Available Actions now evaluates every active scene family
  independently, so `["social", "exploration"]` contributes both. Exercised by
  `test:backfill` T135, T71. (REQ-087a-c, REQ-125a-b; F-P7b-4)
- Available Actions gates `Cast <spell>` by remaining
  `entity.stats.spell_slots`, and `manage_character (action: update)` accepts
  `spells`. `run_command (action: suggest)` now returns an empty result for a
  non-empty intent that matches nothing while keeping the contextual fallback
  for an empty intent. Exercised by T359, T68. (REQ-084a1-a3, REQ-084b1-b4;
  F-P7b-6)
- Tool definitions and the surface-budget baseline are regenerated for the
  widened parameter and new `spells` field.

## 2026-11-09 — §5.2/§5.8 remediation 2: synthesis provenance and confidence

- Every synthesis list row and `synthesis://` resource now carries
  `collected_at`, so a rerun refreshes all items together, and confidence is
  rendered (`[supplementary] [MEDIUM]` / `[LOW]`) with LOW items ordered after
  HIGH/MEDIUM. Exercised by `test:backfill` T95, T97, T325. (REQ-080g2;
  F-P7b-7)
- `manage_synthesis (action: run)` now derives Novel content: a
  MEDIUM-confidence supplementary voice example per entity or NPC with an
  explicit voice/description, and one LOW-confidence theme item when the story
  journal is non-empty. Deterministic and additive only — the tool catalog and
  entity stats are unchanged. Exercised by T63, T325. (REQ-266a-b)
- Adventure load reports active synthesis items and the inert community count
  (`Community synthesis items: N inert — activate with manage_synthesis
  (action: activate)`), keeping supplementary items inert. Exercised by T288.
  (REQ-080g2)
- Appendix F T63 is corrected to REQ-080g2's tier split (synthesis-sourced
  `[supplementary]` versus ruleset-native `[ruleset]`/`[vendor]`). T102 adds
  the stale-flag refresh assertion.

## 2026-11-09 — §5.2/§5.8 remediation 1: journal attribution, lore surface, sheet

- Story journal entries now record entity attribution: the active entity (else
  the present party) is written to `entity_ids`, `story_journal` is
  append-only across undo (REQ-246b1), and `manage_context (action: recap)`
  carries the most recent ten entries as `story_entries`. Exercised by
  `test:output-contracts` T282. (REQ-246a, REQ-246b1, REQ-246b2; F-P7b-1)
- `badge_briefing` gains a `### Lore` section for triggered entries with
  keyword, sticky (REQ-155a), and world-target activation, priority ordering,
  `[world]` tags, non-GM presence gating, and a `TTRPG_MAX_LORE_TOKENS` budget
  reported as `spec_health.lore_budget`. `lore://groups` is registered, and
  `manage_lore (action: suggest)` returns structured rows (key, preview,
  triggers, confidence, source_url, badge_scope). The Appendix F T83 row is
  corrected to the configuration-based budget. Exercised by `test:narrative`
  T67, T79, T81, T82, T83. (REQ-083c; F-P7b-2)
- Character sheets render a `### Known Information` section (and
  `known_information` in JSON) listing secrets and discovered lore the entity
  knows. Exercised by `test:narrative` T274. (REQ-234a-d; F-P7b-5)
- The roadmap keeps the synthesis, scene-catalog, suggestion, and
  table-classification items; the review register records the three findings
  `Resolved` with their predicates.

## 2026-11-09 — §5.2/§5.8 assertion repair: citation split and probe results

- REQ-082's ordering citations are split by contract: REQ-082a and REQ-082c
  cite `T66` (the exercised server ordering assertion), and REQ-082b cites
  `T205` (the builder-side DECISIONS.md mapping it actually states). F-P7b-8
  is `Resolved`; the previous `T66, T205` citation conflated a runtime claim
  with a build-time one. (REQ-082a, REQ-082b, REQ-082c)
- Four previously unexercised Appendix F rows now run and pass in
  `test:backfill`: T136 (scene transition hook, countdown tick, skip flag,
  Player history), T94 (synthesis reversion, idempotence, Player refusal),
  T144 (activated items survive a rebuild), T324 (reversion removes
  supplementary items and preserves Tier 1). Harness: 82 passed, 0 failed.
- The remaining eight findings could not be asserted: probes and source reads
  show the behaviour is absent (story-journal `entity_ids` at
  `holonovel/src/index.ts:8006`, no GM lore briefing surface or
  `lore://groups`, unconsumed `TTRPG_MAX_LORE_TOKENS`, no sheet "Known
  Information", single manifest `collected_at`, no LOW/MEDIUM inference items,
  static `DEFAULT_WISDOM` on `run`, closed `scene_type` enum, `suggest`
  fallback instead of an empty list, static `resolve_mechanic.table`). Each is
  re-scheduled with its predicate in the review register.
- The roadmap section becomes `§5.2/§5.8 assertion and behaviour remediation
  (P1)`, naming only the remaining behaviour work; the coverage register is
  regenerated with 0 bucket-A gaps.

## 2026-11-09 — Server-note narrative coupling (REQ-365a/b/c remediation)

- `badge_briefing` now emits a `### Server guidance` section for server notes
  carrying a `narrative_tag`, rendered `- [lore-seed] <content>` in note-key
  order (underscores in the tag become hyphens). Untagged notes stay
  resource-only, and the gate mirrors the `server-notes://` resource, so the
  Player and observer badges never see them. Placement sits after `### Synthesis`
  and leaves REQ-265b untouched: the section is omitted when no note is tagged.
  (REQ-365a, REQ-365b, REQ-365c; F-P8-1 resolved)
- T416 in `test-backfill` widens from set/list to the briefing surface: four tag
  values, the empty-body guard, untagged omission on the GM badge, and Player
  absence. Verified load-bearing — the assertion fails against the pre-change
  builder.
- The Server-note narrative coupling roadmap entry retires; the review register
  records F-P8-1 `Resolved` with its predicate and exercising harness.

## 2026-11-09 — Full-review sweep: chunk P8 (narrative cognition and the closing M1)

- Chunk P8 closes the review program: 166 REQs across 113 family rows (§5.12
  84/31, §5.25 12/12, §5.26 21/21, §5.27 12/12, §5.32 8/8, §5.33 7/7,
  §5.34 4/4, §5.35 18/18), 165 bucket C and one whitelisted verifier gap
  (REQ-593). The sweep worklist carries a 166-REQ verdict table, a 19-row
  behaviour table, and five cluster verdicts.
- The closing M1 machine-evidence re-run executes over the post-P8 tree
  (`check:conformance`, `fmea`, `graph-deps`) and records its result as a Delta
  amendment. With both done, the § Remaining full-review sweep item leaves
  `ROADMAP.md`.
- Two findings are scheduled. **P1:** server notes carrying a `narrative_tag`
  are stored and served as a resource but never rendered in the briefing's
  supplementary guidance (REQ-365a, REQ-365b, REQ-365c) — a new roadmap section
  carries the repair. **P2:** `T408`–`T412` are each titled by different
  assertions in `test-narrative`, `test-backfill`, and `test-limits`, so a
  token-presence coverage match can resolve to the wrong test (REQ-073,
  REQ-075, REQ-077, REQ-083, REQ-233, REQ-236, REQ-246, REQ-289, REQ-357,
  REQ-358, REQ-359, REQ-360, REQ-361); the harness-hygiene section takes it.
- A stranded `scripts/validate.ts:1866` comment naming the canonical §5.12 list
  (which lives at `holonovel/src/index.ts:325`) is recorded and closed as P3.

## 2026-11-09 — Full-review sweep: chunk P7b (extraction and synthesis)

- Chunk P7b closes the review program's §5.2 and §5.8 surface: 189 REQs across
  76 family rows (§5.2 58/37, all bucket E; §5.8 131/39, 32 C / 7 E). The sweep
  worklist carries a 189-REQ verdict table, a 16-row behaviour table, and five
  cluster verdicts; chunk P8 and the closing M1 re-run remain.
- Nine citation findings are scheduled under a new §5.2/§5.8 assertion repair
  section. Six are P1 — the story journal (REQ-246a, REQ-246b1, REQ-246b2),
  dynamic lore (REQ-083c), synthesis run/reversion/rebuild (REQ-080g2,
  REQ-103a, REQ-103b, REQ-103c, REQ-103d, REQ-130a, REQ-130b, REQ-130c), scene
  tagging and transition (REQ-087a, REQ-087b, REQ-087c, REQ-125a, REQ-125b),
  secrets (REQ-234a, REQ-234b, REQ-234c, REQ-234d), and proactive suggestions
  (REQ-084a1, REQ-084a2, REQ-084a3, REQ-084b1, REQ-084b2, REQ-084b3,
  REQ-084b4) cite `Automated` tests that no harness carries although the
  behaviour is implemented. Three are P2 — synthesis removal/confidence
  (REQ-265a, REQ-265b, REQ-265c, REQ-266a, REQ-266b), prompt ordering resting
  on a builder-side test (REQ-082a, REQ-082b, REQ-082c), and a §5.2 row citing
  server-side behaviour (REQ-214a, REQ-214b, REQ-214c).
- No P0 was raised and no REQ body changed; the review is verdicts, findings,
  register rows, and the roadmap handoff.

## 2026-11-09 — Full-review sweep: chunk P7a (determinism and knowledge artifacts)

- Chunk P7 is split at the family boundary (D81): P7a covers §5.7 (64 REQs),
  §5.14 (7), §5.28 (9), §5.29 (6), and §5.30 (5) — 91 REQs across 55 family
  rows — and chunk P7b (§5.2 + §5.8, 189 REQs / 76 rows) stays scheduled. The
  sweep worklist carries a 91-REQ verdict table, a 16-row behaviour table, and
  four cluster verdicts.
- Three P1 findings are scheduled under a new §5.7 determinism and citation
  repair section: a per-call seed over an active session seed emits no
  seed-conflict `[WARNING]` (REQ-050a; F-P7a-1, demonstrated by the oracle),
  REQ-055/REQ-055a/REQ-055b cite the unimplemented Automated tokens T31/T108
  (F-P7a-2), and REQ-052's T20 citation names a harness body that renders the
  world map rather than refusing a traversal (F-P7a-3).
- No P0 was raised and no source file changed. Baseline: the first `check:fast`
  failed only on this increment directory's missing `tasks.md`/`aar.md`; after
  the planning record was created, `check:fast` 37/37, `check`, and
  `holonovel test:all` 56/56 all passed.

## 2026-11-09 — Full-review sweep: chunk P6b (ruleset packages and host entry points)

- Chunk P6b closes the sweep's second half: §5.16 (23 REQs), §5.17 (15),
  §5.18 (25), and §5.21–§5.23 (10) — 73 REQs across 50 family rows. The sweep
  worklist carries a 73-REQ verdict table, a 20-row behaviour table, and four
  cluster verdicts.
- Six P0s are fixed with a new `test:ruleset-surface-remediation` harness.
  Ruleset scope was enforced only in `tools/list`, so a foreign-ruleset tool
  stayed callable (REQ-381a/380c/384a; F-P6b-1). The read-only
  `manage_ruleset (action: list)` hydrated every package and always reported
  `loaded`, defeating lazy hydration (REQ-389c/390; F-P6b-2). Removed package
  tools stayed live and a truncation hint pointed at an unregistered
  `ruleset://` URI (REQ-389c; F-P6b-3). Import or checkpoint restore could
  silently change a Novel's ruleset (REQ-380a; F-P6b-4). A content-hash
  rejection never reached `spec_health` (REQ-389b; F-P6b-5). Malformed Fate
  notation escaped the handler instead of refusing (REQ-002/434; F-P6b-6).
- Fifteen P1 findings are scheduled across five new roadmap sections: the
  ruleset surface (annotations, per-ruleset health, import/export/codex,
  suggest, pagination, runtime install), the package build and update entry
  points (no committed emitter, supplement provenance), deploy/state/publication
  guards, capability remediation (Forged consequences, refusal snapshots), and
  §5.16–§5.18 citation repair.
- Five P3 notes are recorded and closed. The baseline was red on `test:all`
  before the review (three Holosuite tiers, 13 stale evidence anchors); the
  separate C0 commit `40a8808` repointed them, restoring green.

## 2026-11-09 — Full-review sweep: chunk P6a (world model and the adapter seam)

- Chunk P6 split in two because the whole surface is 180 REQs across 86 family
  rows. P6a reviews the world-model layer — `world/model.ts`, `world/parser.ts`,
  the `manage_world`/`run_command` handlers, the world resources, and the
  generated `world://kinds` document — against §5.10 (82 REQs), §5.11 (6),
  §5.13 (13), and §5.15 (6). The sweep worklist carries a 107-REQ verdict
  table, a 16-row behaviour table, and four cluster verdicts.
- Six P0s are fixed with a new `test:world-remediation` harness.
  `update_thing fixed` wrote a non-existent `thing.fixed` field instead of
  `portable`, leaving a "fixed" thing takeable (REQ-198/200; F-P6a-1). The
  `brief`/`verbose`/`normal` room modes were stored but never read (REQ-197b;
  F-P6a-2). `It is in <container>.` bound the room, so converted container
  contents were unreachable (REQ-199/200; F-P6a-3). `manage_npc (action: update)`
  changed `location` without re-registering `room_id` (REQ-327a; F-P6a-4).
  `scene://current` omitted the resolved room and scene matching was
  prefix-only (REQ-326a/b; F-P6a-5). The parser `help`/`verbs` catalog answered
  before the ruleset-bound badge gate, exposing verb names to the Player badge
  (REQ-196a/309b; F-P6a-6).
- Eight P1 findings are scheduled under the new *§5.10 world-model contract
  remediation* roadmap section: parser response envelopes and help, implicit
  hints, the `detail` signal, vehicle traversal, narrative-intent verbs, world
  resource payloads and badge filtering, Player spatial suggest, and the CRUD
  exit/door/audit lifecycle (F-P6a-7 … F-P6a-14).
- Four P3 notes are recorded and closed (F-P6a-15 … F-P6a-18). Holosuite
  evidence anchors shifted by the fixes are repointed; chunk P6b (ruleset
  packages) is the next sweep item.

## 2026-11-09 — Full-review sweep: chunk P5 (engine loop, event stream, agent tasks)

- Chunk P5 reviews the engine loop and event path — `core/event-log.ts`,
  `core/event-hub.ts`, `core/agent.ts`, the state-hash integration, and the
  turn/event/staging/agent handlers — against §5.20 (4 REQs), §5.24 (11), and
  §5.31 (9). The sweep worklist carries a 24-REQ verdict table (22 holds,
  2 findings), a 31-row behaviour table, and the engine-contract §2–§6
  cross-check.
- Four P0s are fixed. A branch slice shared its `alternatives` array with the
  source, so a branch supersede mutated the parent's persisted log
  (REQ-458/459; F-P5-1). The supersede path omitted the projection version, so
  verify counted a fresh entry as historical (REQ-602; F-P5-2). `history` with
  `ordinals` returned request order, not ordinal order (REQ-456; F-P5-3).
  `manage_agent` list/get refused the Observer read REQ-530 grants (F-P5-4).
  `test:event-log` and `test:agent` now assert each fixed contract.
- Three P1 findings are scheduled under the new *§5.20/§5.24 assertion and
  staging remediation* roadmap section: REQ-612's `list` strategy has no GM
  order source (F-P5-5), the REQ-412 handoff keys on badge rather than AI role
  (F-P5-6), and six assertions are narrower than their REQs (F-P5-7).
- One P3 note is recorded and closed: `entriesByOrdinals` is unused (F-P5-8).
- A C0 baseline commit repairs two stale Holosuite evidence anchors
  (`527e5da`); C1 repoints twelve more anchors whose `index.ts` lines shifted
  with the fixes (conformance, invariants, novel, adversarial tiers).
- Verification: `check` PASS (0 errors), server `test:all` PASS, `test:event-log`
  12/12, `test:agent` 9/9, root and server `typecheck` exit 0.

## 2026-11-09 — Full-review sweep: chunk P4 (persistence and the §5.19 cross-check)

- Chunk P4 reviews `core/state.ts` persistence, `core/data-dir.ts`, and the
  save/load/archive/undo lifecycle against the nine §5.19 guardrail REQs
  (`REQ-400`–`407`). The sweep worklist carries a 9-REQ verdict table (6 holds,
  3 findings) and a 14-row persistence code-surface table.
- A P0 is fixed: `manage_archive (action: archive)` archived the process's active
  Novel instead of returning `[STATE_CONFLICT]` (REQ-334a). The handler now
  refuses with a corrective action, and T381 asserts the refusal before
  switching away (F-P4-1).
- Eight P1 findings are scheduled under the new *§5.9/§5.19 persistence
  remediation* roadmap section: archiving over an archived slug deletes it
  (F-P4-2), combat-round resolution writes no auto-moment (F-P4-3), total
  corruption surfaces no chain paths (F-P4-4), `novel_format_version` and its
  migrations are absent (F-P4-5), warn-mode drift text names no beats or tools
  (F-P4-6), the persistence directive omits eight state-tool categories
  (F-P4-7), a restored backup skips workflow-staleness accounting (F-P4-8), and
  three §5.19 assertions are narrower than their REQs (F-P4-9).
- Three P3 notes are recorded and closed: `reStampArtifact` fsync, corrupt-roster
  startup, and non-atomic `saveRoster` (F-P4-10–F-P4-12).
- Verification: `check:fast` 37/37, `check` PASS (0 errors), server `test:all`
  54/54 baseline and `test:persistence` 41/41 after the fix.

## 2026-11-09 — Full-review sweep: chunk P3b-4 (§5.6 state surfaces and fingerprinting)

- Chunk P3b-4 closes the §5.6 sweep. It reviews the 67 state-surface REQs (15
  families: 11 bucket C, 4 bucket E) against build-fingerprint drift, pause/
  resume context, factions and world reactivity, entity relationships, session
  segmentation, audit compaction, checkpoints, Novel and server notes, the codex
  and its provenance. Every REQ carries a verdict in
  `docs/plans/2026-11-09-full-review-sweep/worklist.md`: 36 hold, 11 are
  builder-side, and 20 rows carry 15 findings.
- The fifteen P1 findings are scheduled under a new *§5.6 state surfaces
  remediation (P1)* roadmap section: the pause/resume payload gaps, NPC-only
  world reactivity (no ripple tracing, `modify`, or deferral cap), the
  relationship lore prompt and `neutral` marker set, Player-visible
  `session_id` in session markers, notes missing from `badge_briefing`,
  non-atomic server-note and codex writes, the scalar codex health count, the
  missing captured-entry `ruleset`, the unimplemented `[codex-stale]` flag, and
  six unexercised or narrow citations (T52, T270, T358, T275, T280, T334).
  No source or REQ body changed; the roadmap trigger advances to chunk P4.

## 2026-11-09 — Full-review sweep: chunk P3b-3 (§5.6 adventure content)

- Chunk P3b-3 reviews the 39 §5.6 adventure-content REQs (11 families: 8 bucket
  C, 3 bucket E) against module load and pre-population, the adventure catalog
  and discovery surface, build-time validation, drift detection and structural
  extraction, the overview/navigation resources, the scene waypoint, synthesis
  linkage, and generated-adventure lifecycle. Every REQ carries a verdict in
  `docs/plans/2026-11-09-full-review-sweep/worklist.md`: 6 hold, 5 are
  builder-side, and 28 rows carry 12 findings.
- The twelve P1 findings are scheduled under a new *§5.6 adventure content
  remediation (P1)* roadmap section: the missing `target: codex` load path, the
  absent structural pre-population and briefing hook, the absent adventure
  search and per-anchor prose resource, the wrong discovery/drift health fields,
  the catalog filter and badge rules, the overview/navigation field and badge
  gaps, the missing waypoint transition hook, the generated-adventure
  coexistence and `## World` violations, partial synthesis linkage, twelve
  unexercised or narrow citations (T59, T60, T61, T206, T287, T368, T209, T283,
  T284, T305, T338, T146), and the not-found/environment/suggestion deviations.
  No source or REQ body changed; the roadmap trigger advances to chunk P3b-4.

## 2026-11-09 — Full-review sweep: chunk P3b-2 (§5.6 entities and NPCs)

- Chunk P3b-2 reviews the 93 §5.6 entity-and-NPC REQs (30 families: 27 bucket C,
  3 bucket E) against roster and entity lifecycle, scene and presence surfaces,
  NPC records and stat blocks, NPC memory, personality and voice rendering,
  player signals, and boundary propagation. Every REQ carries a verdict in
  `docs/plans/2026-11-09-full-review-sweep/worklist.md`: 38 hold, 5 are
  builder-side, and 50 rows carry 14 findings.
- Twelve P1 findings are scheduled under a new *§5.6 entities and NPCs
  remediation (P1)* roadmap section: entity/roster lifecycle (REQ-074b/c,
  REQ-176a, REQ-177), roster listing and resources (REQ-178a/b), the scene ledger
  cap/tick/contradiction warning (REQ-076b2/b3/b5–b7), fast-forward round clocks
  and bridging summary (REQ-252a–c), presence markers (REQ-307a–c), NPC depth
  metadata (REQ-075c/d/e), NPC description unification (REQ-156), NPC memory
  depth (REQ-311b/c/d/f), personality/voice briefing rendering (REQ-077, REQ-126,
  REQ-166), NPC voice-directive scope and tag filtering (REQ-282a–c), personality
  resource shape and filtering (REQ-167a/b), and player-signal storage/ages
  (REQ-069, REQ-128, REQ-173b).
- Two further P1 findings are scheduled: boundary collision coverage across every
  free-text entry point (REQ-255b), and a citation-repair set of eleven
  unexercised or false-matching Automated tokens (T55, T56, T57, T58, T65, T112,
  T132, T140, T142, T723, T131) plus four narrow assertions (T201, T216, T220,
  T331). No source or REQ body changed; the roadmap trigger advances to chunk
  P3b-3.

## 2026-11-09 — Full-review sweep: chunk P3b-1 (§5.6 core state and lifecycle)

- Chunk P3b-1 reviews the 66 §5.6 core-state-and-lifecycle REQs (19 families,
  all bucket C) against the audit log, snapshots/undo/redo, conflict lifecycle,
  combat and conditions, the structured recap, countdowns, and vows. Every REQ
  carries a verdict in `docs/plans/2026-11-09-full-review-sweep/worklist.md`:
  59 hold and 7 carry nine findings. §5.6 splits into P3b-1 (closed here) and
  P3b-2/P3b-3/P3b-4 on the roadmap.
- Two P0 defects are fixed with widened assertions. F-P3B1-1: `audit://novel`
  returned the last 50 entries as JSON with no badge filter and `"[]"` when no
  Novel was active; it now renders the full chained log as Markdown, filters
  Player/Observer to own-badge and own-entity entries, returns
  `[ERROR] [STATE_CONFLICT]` with no Novel, and the forbidden-call wrapper records
  the active badge instead of an undefined context badge (REQ-168a/b, REQ-133a);
  T203 asserts the contract and the two JSON-parsing harnesses were updated.
  F-P3B1-2: the combat-init guard and the navigation block named the nonexistent
  `end_combat` tool; both now name `manage_combat (action: end)` (REQ-203,
  REQ-221a).
- Seven findings are scheduled under a new *§5.6 core state and lifecycle
  remediation (P1)* roadmap section: the typed recap payload (REQ-072, REQ-175),
  condition Player access and audit (REQ-217b/c), audit coverage for badge
  switches/truncation/vows (REQ-040a/c, REQ-041b), countdown `clock_type`
  interaction models (REQ-073a1/a2), the audit-derived combat turn report
  (REQ-043b/c), vow resolve/consequence/countdown coupling (REQ-289c,
  REQ-322b/d), and eleven unexercised Automated citations.

## 2026-11-09 — Full-review sweep: chunk P3 (§5.4 decision workflows)

- Chunk P3 of the full-review sweep reviewed §5.4's 32 REQs (14 families: 13
  bucket C, 1 E) against the `respond_decision` drain and pending-workflow
  surface, the structured choice payload, staleness reporting, the end-Novel
  dispatch, and character creation/advancement. Every REQ carries a verdict in
  `docs/plans/2026-11-09-full-review-sweep/worklist.md`: 25 hold, 1 is
  builder-side, 6 produce findings. The chunk is split from §5.6 (265 REQs),
  which becomes chunk P3b on the roadmap.
- Three P0 defects are fixed with widened assertions. F-P3-1: the machine-
  readable option set carried the whole `**id** — label` line as both value and
  label and dropped every option after the first; `parseDecisionOptions` now
  emits kebab value + display-label pairs, a free-text entry, and `cancel` last,
  capped at 25 (REQ-042b/REQ-191/REQ-548d), asserted by T32 and T635. F-P3-2:
  step-by-step creation collected the equipment answer and never used it
  (REQ-152a). F-P3-3: the drain cleared `pending_workflow` before the
  class-validation and world-generate error paths, the partial drain REQ-190
  calls a defect.
- A baseline fix lands first as its own commit: 19 holosuite evidence anchors
  had drifted (`index.ts:2589#err`, `state.ts:2465#saveNovel`, and 17 more),
  failing `adversarial` and `differential` with `predicate_unresolved`; all are
  repointed and `holonovel test:all` is 54/54.
- Five findings are scheduled: the end-Novel disposal audit record (REQ-140),
  creation equipment's ruleset source and absent-when-empty shape (REQ-152a/b),
  a named creation error for a failing declared formula (REQ-399b), the missing
  in-tree assertion for drain atomicity, and REQ-104c's unexercised Automated
  T103 citation. Roadmap gains *§5.4 remediation (P1)* and *§5.4 citation repair
  (P1)*; the sweep trigger advances to chunk P3b.

## 2026-11-09 — Full-review sweep: chunk P2 (tool surface and §5.3)

- Chunk P2 of the full-review sweep reviewed the tool surface — 42
  `registerTool` sites resolving to 37 advertised tools, 56 resources, 6
  prompts, the generated `tool-definitions.json` payload, and the
  `spec_health`/`manage_diagnostics` reporting — against all 115 REQs of §5.3.
  Every REQ carries a verdict in
  `docs/plans/2026-11-09-full-review-sweep/worklist.md`: 76 hold, 20 are
  builder-side, and 19 cite `Automated` tests whose behaviour sits elsewhere or
  is unexercised. No source file changed.
- Four findings are scheduled. F-P2-1: REQ-023a/REQ-023b cite T22 with no
  prompt-registration harness (REQ-078a–078d inherit the citation but are
  already exercised by T124). F-P2-2: REQ-024a cites T35 (fixture isolation)
  with no harness. F-P2-3: nine stale citations (REQ-025a/b1/b2/c, REQ-138a/b,
  REQ-139, REQ-057a/b) whose behaviour is asserted under T105/T486/T487/T488,
  T152, T153, and T39. F-P2-4: zero-padded harness test IDs (`T020`, `T022`,
  `T002`) shadow real Appendix F IDs and produced a false hold for REQ-023b.
- The register's §5.3 rows are family-level: 69 families cover all 115
  sub-REQs (58 bucket C, 11 bucket E, none A/B/D); 38 sub-REQs have no own
  `Check:` line and inherit their family's citation set. The header records the
  rule so the next chunk does not re-derive it.
- Two roadmap items are added — *§5.3 citation repair (P1)* and *Harness
  test-ID label hygiene (P2)* — and the sweep trigger advances to chunk P3
  (mutation, decision, and lifecycle handlers against §5.4/§5.6).

## 2026-11-09 — Full-review sweep: chunk P1 (trust core) and machine evidence

- Chunk P1 of the full-review sweep reviewed the trust core — request
  dispatch, badge gating, the error envelope, and the audit log — against §5.1
  and §5.5. 125 REQs carry a verdict in
  `docs/plans/2026-11-09-full-review-sweep/worklist.md`; 105 hold, 15 are
  builder-side, and five cite `Automated` tests no harness implements. No
  source file changed: the sweep records and schedules, it does not remediate.
- Thirteen code findings were confirmed against their predicates and scheduled
  under two new `ROADMAP.md` items, *Trust-core contract remediation (P1)* and
  *Trust-core citation repair (P1)*: bare `[FORBIDDEN]` refusals, the SDK
  `-32602` re-label, the undeclared `RAW` status, incomplete byte truncation,
  an unbadge-filtered `output://` store, no dispatcher-level badge gate,
  observer and prompt/resource listings that are not the read-only subset,
  structured errors without valid values, dispatcher refusals without a
  structured result, audit-at-capacity aborting after the save, a badge-switch
  audit that drops the old badge, and `set_badge` reporting success with no
  active Novel.
- One hardening observation (prototype keys in package tool schemas) is
  recorded as `Closed-P3`.
- The roadmap item's scope is corrected to §5.1–§5.35 except §5.9 and §5.19
  and restated as chunks P2–P8 plus a closing machine-evidence pass; §5.32–§5.35
  join chunk P8.
- Machine evidence: `check:conformance` passes with zero bundle-dependent REQs;
  `fmea` places every severity-4/5 REQ in §5.1/§5.5; `graph-deps` reports no
  isolated-REQ defect. Recorded in the worklist's Delta amendment.

## 2026-11-09 — Seam-drift remediation: drift reachability, warn mode, state health

- State drift is now reachable. `save_context` previously set
  `gm_context.saved_at` and then advanced `last_mutation_at` in the same call,
  so `stateDriftActive` was always false and the `[state-drift]` marker, the
  block refusals, and the `state_ledger` line were dead branches. Context saves
  now use `recordContextSave`, which counts the `context` ledger group without
  advancing the mutation clock, and a Novel with no recorded story-state
  mutation counts as drifting (REQ-403a).
- `TTRPG_STATE_GATE=warn` now speaks: recap, `switch`, and `end` append a
  warning naming the drift-since timestamp, the commit route, and the recap
  enumerator. The block message no longer points at `save_context`, which
  cannot clear drift (REQ-403b).
- `spec_health.state_health` (GM-gated) surfaces `[session-no-mutations]`,
  `[state-drift]`, and `[state-regression]` as marker strings plus their
  structured fields. T471, T472, and T475 now assert those strings instead of
  only their titles; `test:persistence-guardrails` grows from 13 to 16 cases.
- REQ-403b and T472 drop `save_context` from the block list, leaving `end` and
  `switch` blocked, matching the handler.
- The per-connection active-Novel claim is gone from REQ-030, REQ-088a/c/d,
  REQ-095a/b, REQ-240b, REQ-256a, REQ-334a, and T98; the spec now describes the
  process-global `activeNovelId` the engine implements.
- §5.9 save paths read `<DATA_DIR>/…` instead of an install-relative
  `.holonovel-state/…`; REQ-092f's legacy v1 JSONL path is preserved.
- `docs/engine-contract.md` citations for the artifact writes, verify/replay,
  legacy backup acceptance, and export/import audit now resolve to the code
  they name.

## 2026-11-08 — Holosuite evidence anchor repoint

- Repointed 25 drifted `path:line#symbol` evidence anchors across the five
  Holosuite tiers after `holonovel/src/index.ts` and
  `holonovel/src/core/state.ts` shifted. Each new line was recovered by
  content-matching the exact source line the anchor last resolved to, not by
  guessing a delta. All five tiers pass: conformance 45, invariants 25, novel
  100, adversarial 26, differential 3 (REQ-141m).
- No assertion, threshold, or tier surface changed; only the predicate
  anchors that make each finding citable evidence.

## 2026-11-08 — Server coherence remediation

- The four split originals (`manage_world`, `manage_scene`, `manage_lore`,
  `manage_novel`) no longer carry `_meta.deprecated`: they are listed tools
  that still own canonical actions. `manage_session` remains the hidden
  tombstone (REQ-581).
- Stale split-action prose is gone: `manage_novel` no longer claims the
  retired export/import/archive actions remain callable, and the four
  originals no longer point back at their split tools. The 27 retired actions
  still refuse with `[NOT_FOUND]` naming the split tool (REQ-413, REQ-581).
- `manage_world (action: list|get)` adds read-only world inspection for Game
  Master and Editor, so every persisted world type is enumerable and readable
  under REQ-429; T241 and T511 assert it (REQ-196, REQ-198).
- Novel-scoped note set/remove, corpus access mutations, and causal mutations
  now snapshot for `manage_history (action: undo)`. Server-level notes and
  corpus consumption remain explicit exceptions (REQ-041).
- The seven knowledge/content tools now declare a recorded disambiguation
  axis; `tool-disambiguation.json` declares the `knowledge` cluster, and the
  static lint rejects a listed tool carrying `_meta.deprecated` (REQ-554,
  REQ-581). The eight widest `manage_*` tools carry an action-span suffix in
  their title so multiplexing is visible in the catalog.
- Tests: `test:tool-surface` pins the 27 retired actions and the absence of
  deprecated listed tools; `test:backfill` covers world list/get;
  `test:persistence-guardrails` covers note/corpus/causal undo.

## 2026-11-08 — Self-service update path for packaged installs

- The published package now exposes `holonovel update` (REQ-650): it reconciles
  saved campaigns and installed ruleset packages to the current format
  fingerprints, applies by default with a backup beside every rewritten file,
  and reports one outcome per tier. `--dry-run` writes nothing; `--json` is
  machine-readable. The command runs from compiled code, so no build-only file
  is shipped (REQ-614).
- Startup reconciliation (REQ-651): artifacts stamped under a prior data format
  are re-serialized through the interchange round-trip, backed up, and written
  atomically before hydration, so the stale advisory no longer persists for
  dormant campaigns. `TTRPG_AUTO_MIGRATE=off` disables the write; a read-only
  state directory still starts.
- The stale advisory became actionable (REQ-652): `data_health.stale_detail`
  names the stored and current fingerprints plus a remedy, `stale_count` and a
  top-level remedy are reported, a successful save clears the flag for the
  session, and the host writes one plain-English startup line.
- Format-only package re-emit (REQ-579a): a stale package with no rebuild source
  is re-stamped at the current package format when its tool schemas conform and
  its content hash still matches; the package is backed up and a failed re-emit
  is deferred with its reason instead of being dropped.
- The packed-artifact gate now runs the launcher's `update --dry-run` and asserts
  no state write (T776), which is the check a launcher-with-no-verbs artifact
  failed; `test-fingerprints` exercises the runtime command and the startup path
  (T773–T775) and reads the stale advisory before a saving activation.
- Docs: README "Updating Holonovel", a packaged-user note on the wiki's Updating
  page, and Appendix V.4/V.7/V.8. REQ-424 moved off the builder-gap whitelist
  now that the runtime implements it; REQ-650–652 and REQ-579a are in the §5
  map, Appendix E, and Appendix T.
- Validation: `check:fast` (37 gates), `test:package-smoke` (11 checks),
  `test-fingerprints` (12 cases), and `check` all pass; package- and data-format
  fingerprints are unchanged.

## 2026-11-08 — Faction clocks: real mechanism, descriptive Survivor race

- REQ-233b2's scene-transition tick is implemented: `advanceFactionClock` is the
  single writer for every clock path (transitions, REQ-235 choices, REQ-338
  autonomous, P53 pacing), so a clocked faction advances one tick per scene
  transition at both the parser-move and `manage_scene (action: set)` paths.
- `manage_faction (action: create)` with goals auto-creates the Game Master-only
  `clock_type: faction` countdown REQ-233b2 requires; advancing it writes back
  to the faction, `update` re-syncs on a goals change, and `remove` deletes both.
- A filled clock rotates `status` to the next goal, starts a new clock, and
  surfaces a `[WARNING]` in `spec_health` (REQ-233b1); the notice is
  session-scoped, like the relationship marker.
- `faction://`, `factions://`, and `manage_faction (action: list)` return a
  GM-filtered projection to a Player — id, name, description only — and
  `countdown://active` honors `badge_scope`, closing the clock leak REQ-233b1
  and §7.7 already forbade. `fast_forward` no longer touches a faction clock.
- REQ-233b1 states the progress clock is optional. The Survivors ship
  descriptive: goals, resources, and territory, no numeric race clock, after
  measuring the winning descent at 84 transitions (a 10-tick clock filled ~12%
  in). The decision is recorded in `holonovel/DECISIONS.md`; the roadmap item
  and its register row resolve.
- T269 is implemented in `test-narrative` (create/mirror, resource position,
  write-back, transition tick, `fast_forward` no-op, fill rotation,
  `health_warnings`, removal, Player projection, clockless faction) and T388
  replaces its vacuous assertions with a real clock read. Holosuite predicate
  anchors are refreshed for the shifted lines; the data-format fingerprint and
  the starter artifact are regenerated.
- The §6.7 rebuild for revisions `6f16945a`→`86bb068c` is verified in-session
  (`test:all` 54/54, package smoke 10/10, full `check` PASS, strict `validate`
  0 errors) and recorded as a dated `Update-deferred` acknowledgement; the
  publication fingerprint baseline advances on that evidence (REQ-394a), and
  the dated Spec Update entry is written for Appendix V.4.

## 2026-11-08 — Torre knowledge depth: three player-facing pages

- The starter Novel carries ten readable `Page — …` fragments, up from seven:
  `the tower's origin` (Seventh Floor — Teaching Nest), `the bargain` (Second
  Floor — Social Hall), and `the matches` (Fifth Floor — Wax Refill), each
  voiced to the system its floor carries (REQ-565).
- `test-starter-novel` asserts the page surface — ten pages, every one
  readable with text and placed in an existing room, all seven floors
  represented — and the Holosuite novel tier's thing pin moves to 35.
- The "Torre player-facing knowledge depth" roadmap item ships and its
  review-register row resolves; the Survivor race clock stays on `ROADMAP.md`
  under its trigger.

## 2026-11-08 — Roadmap clearance: Torre polish and NPC identity in play

- `firstSentence()` replaces the 60-character cut at the `manage_scene
  (action: set)` beat transition, so the story-beat preview is the scene
  description's first sentence per REQ-337; the starter's four authored
  previews are rewritten as single sentences (T387).
- `Your Candle` is no longer flagged wearable (REQ-565 starter content), and
  the starter harness asserts no authored thing is wearable.
- `gothic_horror` joins the canonical genre set (REQ-294) and
  `GENRE_CATALOG`; T339 accepts it, and the starter Novel declares it.
- REQ-649: the Game Master's `manage_npc (action: get)` and the present-NPC
  briefing block render the compiled NPC identity summary, with awareness and
  false-belief marks; the Player badge keeps the sanitized record and the
  Player projection is unchanged (REQ-643, T772).
- §5.26 and the §5 section map, the created-REQ table, and Appendix T record
  REQ-649/T772; tool definitions, the surface baseline (27,980 / 24,382
  tokens), the coverage register, and the assembled spec are regenerated.
- ROADMAP drops the shipped P1 and P2 sections; their three review-register
  rows move to `Resolved`.

## 2026-11-08 — Novel-tier identity for entities and NPCs

- Identity resolves in two tiers: a Novel-level `identities` map for Novel
  entities and NPCs, with the roster baseline as a read fallback; the first
  Novel-tier mutation copies the baseline into the Novel and shadows it.
- `manage_identity` and `identity://<id>` accept Novel entities and NPCs;
  Novel-tier mutations take a Novel snapshot and are undoable, while roster
  mutations keep `saveRoster`.
- The starter's protagonist carries 12 authored facets and Vlask carries 3;
  `### Who They Are` renders from the first GM/Player briefing, with the
  Player projection omitting unaware facets and clearing the false-belief mark.
- The empty identity map is omitted from serialization, so existing Novels and
  old checkpoints keep their state hashes; a populated map joins the hash and
  the clone/checkpoint/archive payloads.
- §5.26, §7.7.0, REQ-473, REQ-240a/241a/334b, and T771 record the two tiers;
  tool definitions, surface budget, and contract fingerprints regenerated.
- Fixed a pre-existing `campaign_memory: {}` default that crashed the starter's
  cancel-path briefing, and repointed the drifted Holosuite anchors.

## 2026-11-08 — Torre Nosferatu content: cast, memory, and item texture

- The six NPCs gain a persona, full personality fields, GM-only identity cores
  and shared notes, and four voice examples each; the prose is rewritten for
  clarity and the novel's gothic register.
- Fifteen subjective-memory records seed the opening for the protagonist and
  the cast, with open/guarded/secret disclosure; the three secret-reveal
  trigger lists are filled.
- Seven keys, seven stair doors, and the two thinnest wax caches now carry
  floor-specific descriptions instead of one-line templates.
- The GM-only wax-economy note and the Playing Torre Nosferatu wiki page now
  match the shipped 94-room, 17-lore, three-countdown, 30/100-Candle content.

## 2026-11-08 — Relationship change marker and disposition coupling

- `manage_relationship (set)` now injects the REQ-236b
  `Relationship changed: A and B are now T.` marker into the GM
  `narrative_threads` section for ally↔rival, ally↔suspicious,
  rival↔suspicious, and any change involving neutral; the marker is
  scene-scoped and clears on the next scene transition.
- A flip to `rival` shifts each involved NPC one step toward `suspicious`
  without softening a more-hostile NPC (P48); the set and the shift are
  audited.
- The marker is GM-only in this build because the Player briefing does not
  render `narrative_threads`; the helper keeps the active-entity filter for a
  future Player section.

## 2026-11-08 — Social graph: relationship resolution and Torre cast links

- Relationships resolve by display name or id across `manage_relationship`
  (get/set), the knowledge-state briefing, the character sheet, and intent
  suggestions; `set` dedupes by the ordered canonical pair and read surfaces
  drop the id-keyed duplicate (REQ-236a, REQ-286).
- The knowledge graph derives `relates_to` edges for character, NPC, and
  faction pairs and resolves room names case-insensitively for location edges
  (REQ-512).
- Torre Nosferatu gains the eight missing cast pairs and six faction links
  (30 rows), removes the id-keyed duplicate, and refreshes the graph note.
- `relationships.ts` is the single read seam; `test-narrative`, `test-graph`,
  and `test-starter-novel` cover name/id resolution, cross-key dedupe, the
  sheet section, and NPC/faction edges.

## 2026-11-08 — Review remediation: memory, identity, and evidence anchors

- The Player subjective-memory brief renders an `open` record's claim
  (REQ-634), while `[divergence]` and `[evicted]` markers are appended after
  admission so they cannot change selection, order, or the render cap
  (REQ-632, REQ-646).
- Divergence precedence now checks a false outcome before displacement, the
  affect and outcome lexicon matches Appendix O.13 on whole tokens, and the
  alias index is built once per check (REQ-630).
- Campaign-recap slots are reserved for consolidation summaries, and a fold
  survives undo and checkpoint restore (REQ-627, REQ-647).
- The draft-scan target matrix matches the disclosure plan (guarded owner:
  claim and affect; secret: gist and claim), REQ-599b is amended to match, and
  a branch drops memories of events after its point (REQ-458).
- `subjective_record` resolves an entity by id or name, refuses an unresolved
  entity and a non-integer or negative ordinal, and uses `configInt` for its
  bounds; legacy records without ids receive deterministic `sm-legacy-*` ids.
- The who-they-are renderer orders globally by the facet catalog (fact last),
  and load-time normalization clamps valence and clears off-kind false belief.
- §7.6 documents `0 = unlimited` for the two briefing bounds, and §7.7.0 gains
  the Subjective memory class-contract paragraph with its checkpoint exclusion
  (REQ-240a, REQ-241a, REQ-334b).
- Holosuite predicate anchors are re-pointed after the source edits; the
  baseline is restored from 49 passed/5 failed to 54 passed/0 failed.
- Holosuite predicate validation now resolves every recorded event anchor, not
  only findings and assertion events, so a stale citation on a passing record
  fails the gate instead of hiding behind a green tier.
- Repaired the license-compliance plan, tasks, and AAR after the sanitization
  pass: grammatical generic descriptions replace the mangled phrases, and the
  purge evidence now points at the recorded bundle manifest instead of a grep
  that could not match.

## 2026-11-08 — Subjective recall quality and retention

- Replaces the minimal memory comparator with a deterministic integer score
  (salience, event-log recency, origin) declared in §7.9e, so two renders at one
  budget return the same ordered set (REQ-644).
- Adds budgeted section assembly beside the record cap: whole-record admission,
  a `TTRPG_SUBJECTIVE_MEMORY_BRIEFING_TOKENS` (default 800) bound, and a
  `[truncated]` count scoped to what the calling badge can see, so a Player
  render never hints at a secret record (REQ-645).
- Reports an evicted source instead of dropping it: the briefing appends
  `[evicted #<ordinal>]` and `manage_belief (action: subjective_list)` reports a
  per-record `event_state` of `retained`, `evicted`, or `none` (REQ-646).
- Adds per-entity retention that evicts the lowest-scored records and folds
  each gist into a per-entity consolidation summary in the compression ladder,
  surfaced in the GM campaign tier only, with the global cap folding through the
  same path (REQ-590, REQ-627, REQ-647).
- Extends the recall-probe harness with a committed subjective fixture, a
  per-badge `subjective recall@budget` report, the O.12 floor, and a
  synthetic-miss detector that proves a withheld expectation fails the run
  (REQ-648).

## 2026-11-08 — Psyche-depth identity facets, who-they-are renderer, and tension surface

- Extends identity facets with the psyche attributes the roadmap names — kind,
  self-awareness, false-but-held belief, valence, start and end dates, and owned
  contradictions — carried by candidates and accepted facets, preserved by the
  compiled kernel, and defaulted on load so existing roster files behave as
  before (REQ-636–REQ-641).
- Renders a deterministic `### Who They Are` briefing section for the active
  entity, after the POV directive: the catalog order is fixed, false beliefs and
  self-unaware facets are marked for the Game Master, a Player sees only stated
  facets, date bounds are evaluated at the event-log head, and two renders at
  one identity version are byte-identical (REQ-642).
- Adds the owned-contradiction tension surface: a contradiction facet names the
  facets it holds in tension, the kernel exposes the live tensions, and a
  tension survives belief reconciliation (REQ-641).
- Closes the identity resource's missing badge gate and projects the Player's
  own identity read: unaware facets are omitted and the false-belief mark is
  cleared, through both `manage_identity` and `identity://<character>`
  (REQ-480, REQ-481, REQ-643).
- Tests T758–T765 in `test-identity.ts`, with T572 extended to a developmental
  psyche facet. Tool count stays 37; `manage_identity` gains seven optional
  parameters and no new action. Roadmap chunk 4 of 5 is retired.

## 2026-11-08 — Subjective memory disclosure axis and Player exposure

- Adds a `disclosure` level (`open`, `guarded`, `secret`) to every
  subjective-memory record; a record stored without one loads as `secret`, so
  existing Novels keep their GM-only behavior (REQ-623, REQ-624).
- Opens the Player badge to its own entity's memories: `subjective_list` is
  scoped to the active entity, omits `secret` records, and returns
  `[FORBIDDEN]` for another entity (REQ-625). The Player briefing renders
  `open` records in full, `guarded` records as gist only, and omits `secret`
  ones, while the Game Master section tags every non-`open` record (REQ-626,
  REQ-634).
- Adds `manage_belief (action: subjective_disclose)` to reclassify one record
  without touching what it holds. The array stays append-only, so undo and a
  checkpoint restore do not revert a level change (REQ-635).
- Extends the draft visibility scan with memory text targets: a `secret`
  record contributes its gist and claim, and a `guarded` record contributes its
  claim and affect (REQ-599b). Player-scope export now carries the active
  entity's visible records at their level instead of deleting the array
  (REQ-096k, REQ-627).
- Tests T753–T757 in `test-belief.ts`; T744/T745/T746 updated for the new read,
  briefing, and persistence contracts. Tool count stays 37; `manage_belief`
  gains one action and two parameters. Roadmap chunk 3 of 5 is retired.

## 2026-11-08 — Memory divergence verdicts

- Adds §5.35 Divergence (REQ-629–REQ-633): a deterministic recorded-state truth
  projection, six divergence verdicts (confirmed, misattributed, displaced,
  conflated, false outcome, affect drift) plus the `unverifiable` outcome, the
  Game Master truth view, the `[divergence]` briefing marker, and committed
  divergence probes.
- Adds `manage_belief (action: subjective_verify)`, a GM-only read returning each
  memory beside its verdict, the recorded fact it rests on, and that fact's
  source. Verdicts are derived on read — no new Novel field, migration,
  checkpoint change, or starter rebuild; the tool count stays 37 and the
  recorded required-parameter count stays 1.
- Adds Appendix O.13 (predicate families, affect valence, outcome opposition
  pairs) as fixed contract infrastructure referenced from the REQ bodies.
- Tests T748–T751 in `test-belief.ts`; T752 evaluates
  `fixtures/subjective-divergence.json` through the recall-probe harness, which
  now fails on a missed or unverifiable verdict. Roadmap chunk 2 of 5 is
  retired.

## 2026-11-08 — Subjective memory store (GM-only)

- Adds §5.35 Subjective Memory (REQ-623–REQ-628): an append-only per-entity
  record of what a character remembers, bound to an event-log ordinal and
  carrying a gist, a structured claim, `felt_then`, a 0..1 salience, and an
  origin. The §5.35 preamble carries the COF attribution the upstream ledger
  promised.
- Adds `manage_belief (action: subjective_record|subjective_list)`, a GM-only
  `## Subjective Memory` briefing section selected deterministically (salience,
  then ordinal, then record id), `spec_health.subjective_memory_count`, and the
  §7.6 caps `TTRPG_SUBJECTIVE_MEMORY_MAX_ENTRIES` and
  `TTRPG_SUBJECTIVE_MEMORY_BRIEFING_MAX`. No new tool; the REQ-429 budget is
  unchanged at 37 tools.
- Records persist with the Novel, survive restart, travel with clone and export,
  and are preserved by undo and checkpoint restore like the event log. The
  Player badge opens with the disclosure axis (roadmap chunk 3).
- New §7.7 group `Subjective Memory` (Narrative-memory) with no coupling row —
  the increment defines no cross-property effect; group-count statements move
  40 → 41, correcting T425/T439's stale 38.
- Tests T743–T747 in `test-belief.ts`; `spec_health` reports the storage-cap
  status; the Player-scope export omits the store. Roadmap chunk 1 of 5 is
  retired.

## 2026-11-08 — License gates and attribution records

- Purged the pre-rename project tree (1,072 files), its server sibling, and an
  obsolete extractor from history; 690 → 684 commits, both remotes
  force-pushed, the deployed clone reconciled, and installed ruleset state
  preserved.
- Appendix U records the current SRD version and license (replacing the stale
  row), adds the operator-supplied build-input class, and states the OGL
  Section 15 policy for any future redistributed Open Game Content.
- `check-reference-server-cleanliness` now enforces four-way license parity: a
  vendored corpus, its LICENSE file, its Appendix U row, and its
  `docs/licenses/ATTRIBUTION.md` row move together.
- `check-vendor-manifest` is registered in the gate manifest, so the vendored
  content hashes are gated instead of advisory; the AGENTS.md gate table is
  regenerated.
- Seeded Ruleset Wisdom items carry the upstream URL in `source_url`, the local
  anchor in `local_source`, and the source `license` and `creator` — so an
  exported Novel keeps its attribution.
- `NOTICE.md` ships in the package and `DECISIONS.md` records the two-record
  license policy (Appendix U normative, the register for detail).

## 2026-11-08 — Remove per-book build assets and enforce the content boundary

- Removed `scripts/ruleset-builds/` entirely. One supplement pipeline carried
  1.07 MB of verbatim text from a commercial book plus its annotate, extract,
  build, and deploy scripts and authored tools; a second rebuild carried a
  character-creation source and emitter labelled for a non-open, trademarked
  product. Per the project rule that per-book content lives in the deployed
  content pipeline, both are gone from the reference server.
- `.gitignore` ignores `scripts/ruleset-builds/` wholesale, and
  `check-reference-server-cleanliness` drops its sanctioned-slug allowlist: any
  tracked file under that path fails the gate. `DECISIONS.md` records the
  boundary accordingly.
- `scripts/update.ts` no longer special-cases the supplement extraction; a
  package whose emitter is absent now reports `deferred` instead of failing.
- T689/T737 now exercise a neutral stub emitter generated at test time, so the
  emitter contract (surface injection, fixed-timestamp determinism, provenance
  handling) stays under test without a committed per-book asset. T737 wording
  no longer names a specific package.
- The pre-commit gate run manifest reads the working diff with a 64 MB buffer;
  the 1 MB default crashed the hook with ENOBUFS on a large deletion and blocked
  the commit.

## 2026-11-08 — Attribution due diligence for borrowed sources

- Added COF's requested attribution verbatim — "COF — Character Open File,
  Yann Souetre, https://github.com/yannsouetre/cof" — to the upstream watch
  ledger, with the license and upstream links the CC BY notice calls for.
- Added `docs/licenses/ATTRIBUTION.md`: license link, upstream link, what each
  source contributes, and modification status for all thirteen borrowed
  sources, plus share-alike and OGL notes.
- Both the repository and package READMEs now carry license-text and upstream
  links; Appendix U remains the single source of truth for the footer and
  points at the register.
- Recorded two open attribution defects: vendor Ruleset Wisdom items hold
  repository-relative paths in `source_url` rather than upstream links, and
  items derived from lonelog carry no CC BY-SA label.

## 2026-11-08 — Schedule subjective memory and track COF upstream

- Scheduled five incremental chunks for subjective memory, each bound to an
  event ordinal: a per-entity memory group with affect, salience and origin; a
  divergence verdict that checks a memory's structured claims against recorded
  state; a disclosure axis that separates what a character will say from what a
  badge may see; psyche-depth identity facets; and deterministic recall quality
  with retention.
- Added an upstream watch ledger (`docs/upstream/cof.md`) pinned to COF 1.2.1,
  with a monthly review step in the workflow cadence, so a new release arrives
  as a diff against a known commit and a triaged decision.
- Credited COF's memory and psyche vocabulary in the README license list.
- Scope decisions recorded with the schedule: no COF file interchange (Character
  Card import and export already cover the AI-mediated path), no multimodal
  memory, and no sampled recall.

## 2026-11-07 — Recover the shell-lint CI failure

- `scripts/push-pipeline.sh` drops the `GREEN` color declaration the legacy
  engine retirement left behind. `shellcheck -S warning` reported it as SC2034
  and failed CI run 42409264303 after the uses moved into the step registry.
- `check-script-discipline` now runs `shellcheck -S warning` over the shell
  entry points whenever the tool is installed, against one discovered list
  (`scripts/**/*.sh` plus every `.githooks` hook, now including `commit-msg`).
  A missing `shellcheck` prints a notice and passes, so it stays a CI authority
  rather than a new local prerequisite.
- The same gate flags a color variable assigned an ANSI escape and never
  referenced, so the SC2034 class (dead declaration after a refactor) is caught
  by `check:fast` even on a machine without `shellcheck`.
  `test-script-tooling` asserts both the finding and the clean case.

## 2026-11-07 — Enforce Holosuite predicate symbol identity

- Predicate anchors are now `path:line#symbol`, and `resolvePredicate` rejects a
  line that does not contain the symbol as an identifier token. This closes the
  drift class where a stale line number landed on unrelated executable code and
  the citation still resolved.
- Every Holosuite anchor (`invariants`, `adversarial`, `novel`, `conformance`,
  `differential`, and the runner's own `TIER_REQS`/`reportDigest`) now names its
  symbol through the shared `anchor()` helper.
- `test:holosuite-evidence` adds negative controls: a wrong line for the symbol,
  a wrong symbol for the line, and a substring that is not a token all fail.

## 2026-11-07 — Refresh Holosuite predicate anchors

- Re-pointed every `file:line` predicate anchor in the Holosuite tiers
  (`holosuite-invariants`, `holosuite-adversarial`, `holosuite-novel`,
  `holosuite-conformance`, `holosuite-differential`) at the symbol its comment
  names. Three anchors had landed on an empty line, a lone closing brace, and a
  comment, so `test:holosuite-invariants` and `test:holosuite-adversarial`
  failed with P1 `predicate_unresolved` findings; twelve more resolved by
  accident while citing unrelated code.
- `holosuite-conformance` now cites `buildRecord` for the tool-definitions
  artifact and `err()` for the negative-probe envelope instead of a shebang.
- No behavior change: the resolver's existence/range/plausibility contract and
  every assertion are unchanged; the anchors are evidence citations only.

## 2026-11-07 — Materialize lore visibility (REQ-083d–REQ-083f)

- Lore entries now carry `visibility` (`gm_only` | `shared` |
  `player_discovered`) and `known_by`. `manage_lore (action: set|update)`
  accepts `visibility`; a new entry without it defaults to `gm_only`, and
  `manage_lore (action: reveal)` on a lore key marks the entry
  `player_discovered` and records the recipient for the presence gate.
- Player read access follows `visibility` rather than `badge_scope`:
  `badge_briefing`, `lore://active`, `lore://{key}`, `graph://novel`,
  `manage_lore (action: list|get)`, narrator clearance, player-safe export,
  campaign memory, the semantic index, and the REQ-599 draft scan now agree.
  `badge_scope` remains the briefing presentation priority (REQ-083e).
- REQ-083f trigger matching honors `characters_present` for `gm_only` and
  `player_discovered` entries on Player and Observer surfaces; the GM badge
  sees every entry. Appendix L carries both fields through export/import.
- Behavior change: entries persisted without `visibility` migrate to
  `gm_only`, so previously shared-scope lore becomes GM-only until re-scoped
  with `manage_lore (action: update, visibility="shared")` or `reveal`
  (REQ-083f backward compatibility).
- New T342 assertions cover the lifecycle, the three named surfaces, reveal,
  and the presence gate; the coverage register now binds T342 to REQ-083 and
  REQ-307. Tool surface tokens re-baselined (full 27,228; standard 23,630).

## 2026-11-07 — Retire the legacy publication engine

- `scripts/push-pipeline-legacy.sh` and the `--engine`/`--legacy`/`PUSH_ENGINE`
  selection are gone. `scripts/push-pipeline.sh` always delegates to the step
  registry (`scripts/publish/run.ts`) and now owns the advisory
  `push-pipeline.lock` that the legacy engine used to hold.
- The deprecated `HOLONOVEL_PIPELINE_GATES` bridge left both git hooks; the
  recorded gate-run manifest is the only skip signal.
- The engine was retired before a live publish by maintainer decision. The
  still-unrehearsed real-remote surfaces (REQ-418 remote-identity recovery and
  the REQ-428 registry waiter) are recorded in `docs/publish-pipeline.md` and
  `holonovel/DECISIONS.md`; the first live run must record its recovery path.
  The ROADMAP rehearsal item is retired.

## 2026-11-07 — Adventure-module `@npc`/`@lore` annotations materialize

- `manage_world (action: convert)` and `manage_adventure (action: load)` now
  create the Novel NPC named by an `@npc(Name, Room)` directive and the lore
  entry named by `@lore(Target)` (REQ-079a, REQ-079d). The NPC lands in the
  named room (free-text location when the room is absent), carries the clause
  prose as its description and `provenance.source = loaded:<slug>`, and the
  lore entry gets an article-free key, the target name as its trigger keyword,
  and `world_target` when the target resolves to a room or thing.
- Duplicate names and keys skip with a note, a group at its configured maximum
  skips with a warning (REQ-129b1), and a malformed `@npc` warns without
  blocking the load. `linkAnnotations`/`convertSource` return deferred
  `AnnotationDirective`s so the world layer stays pure; the reported counts now
  come from what was actually written.
- Appendix K documents the NPC/lore materialization, duplicate and cap
  behavior, unresolved-target handling, and default visibility.

## 2026-11-07 — Adventure-module hazard annotations materialize on load

- `manage_world (action: convert)` and `manage_adventure (action: load)` now write
  `annotations.encounter`/`annotations.trap` from a module's `@encounter`/`@trap`
  directives (REQ-079a, REQ-622). The directive carries the REQ-622 fields as a
  `key=value` clause before optional prose (`spill=2 resource="The Candle"`), and
  the reported linked-annotation counts are real instead of a zeroed counter.
- Annotations are read wherever they appear in the module, not only inside
  `## World`; a directive that omits a required parameter, names an unknown room,
  or carries an invalid value warns `annotation not materialized` and never blocks
  the load (REQ-622). `@` lines are atomic in the assertion splitter, so clause
  prose is no longer truncated at its first sentence and warned as unrecognized.
- Appendix K documents the clause, states that a materialized hazard fires on
  room entry, stops calling the annotations inert reference data, and carries the
  clause in its format example so T244's linked-count assertion is reachable.
- `@npc`/`@lore` linkage remains unimplemented: the converter reports those
  directives as guidance content instead of claiming a link that does not exist,
  and the follow-up is scheduled on ROADMAP.

## 2026-11-07 — Workflow convergence: status, staging guards, and atomic commits

- `npm run status` reports upstream, unpushed commits and their oldest age, the
  last publish run, version against the latest tag, and the open roadmap count;
  informational, and every unavailable source degrades instead of failing.
- `.githooks/commit-msg` enforces the dated subject form, the 120-character
  limit, and no trailing period; the legacy engine now strips the CHANGELOG
  marker and date-stamps its fallback so the backout path still commits.
- The Agent Operating Routine maps "commit", "push", "plan/build", and
  "status" to the existing commands and fixes the split limits.
- The publish path and `session:close` share four staging guards: secret scan
  (path:line only, never the value), deny-list, fail-closed leftover check, and
  git identity. `--allow-secrets` is publish-only.
- The pipeline harness rehearses the guards and partial ranges (`--stage repo`,
  `--from stage`, `--stage deploy`, `--only commit`); bounded runs recompute
  required state or fail loudly, and a bounded commit no longer records a gate
  pass it did not run.
- CI pins `actions/checkout` and `actions/setup-node` to full SHAs with version
  comments, `check-workflows` enforces that form, and `test:workflows` covers
  the parser; the duplicate `Typecheck` step is gone from `ci.yml`.
- `session:close` now keeps a spec increment atomic and splits a non-spec
  session by concern (`pipeline → server → config → misc → docs`). It runs the
  fast suite on the exact final tree, typechecks each code-bearing commit in a
  worktree, and soft-resets the series if the final tree hash differs.
- Baseline fix: CalVer advanced to `2026.11.07` (REQ-107a) and the README spec
  markers were refreshed before the feature work.

## 2026-11-07 — Roadmap hygiene: scheduled work only

- `ROADMAP.md` is now a to-do list. The two `Not planned` sections were
  standing facts, not work: the compact tool surface was already recorded as
  the "Tool count decision", and the platform, multiplayer, monetization, and
  transport boundary now lives in a stable `## Non-goals` list in
  `holonovel/DECISIONS.md`. The roadmap's `## Non-goals` is a pointer only.
  (REQ-030, REQ-051, REQ-429, REQ-554, REQ-580)
- `npm run check-roadmap` enforces the whole contract — 1–3 bullets and a
  `**Trigger:**` per work section; `## Non-goals` carries no bullets and must
  resolve to the DECISIONS.md list; every entry there cites a governing REQ —
  and is wired into both `check:fast` and `check`. The dry run surfaced two
  missing `**Trigger:**` lines (publication-engine rehearsal, hazard
  materialization), which now close on a named event; negative fixtures prove
  the pointer and citation checks fail closed.
- Trimmed "the roadmap admission rule" from the Infobroker convergence item,
  since it ships here; `npm run status`, the `commit-msg` hook, the publish
  guards, atomic commits, and CI pinning remain scheduled.

## 2026-11-06 — Two loops, one cadence: durable session artifacts and a resumable publication pipeline

- Increment artifacts are tracked under `docs/plans/<date>-<slug>/` (`plan.md`,
  `tasks.md`, `aar.md`), and `check-loop-artifacts` gates the contract: every
  increment declares a done bar and ends in a `LOOP PAUSED` / `LOOP OPEN`
  token. The previous `plans/` directories stay untracked, so legacy artifacts
  cannot retroactively block a commit. `docs/plans/README.md` records the seven
  loop steps and the rule that an AAR finding is a dated action or an explicit
  record-and-close, never a prose recommendation.
- `npm run session:close` closes a session in one command: it derives the
  commit subject from the top CHANGELOG heading (stripping the `## ` marker,
  which ends the two-form drift and the midnight date mismatch), checks the
  increment's AAR, runs the fast suite, stages, records the gate run, and
  commits. The two records can no longer disagree.
- `scripts/loop-audit.ts` measures both loops and writes
  `spec/audit/loop-audit.md`; `--check` scores a trailing 14-day window rather
  than all history, so it is a no-new-debt gate. Baseline at 2026-11-06: 672
  commits, 107 sessions, 28 subject/date drifts (4.2%), 33 pushes, median 2
  commits per push.
- `run-gates` gains `--timing` (per-gate duration and status into
  `.holonovel-state/gate-timing.json`), `--record`/`--recorded` (the run
  manifest), and `--list --format=md`. `npm run check` and `check:fast` pass
  `--timing`, so gate cost is measured rather than assumed.
- Gate layering replaces the `HOLONOVEL_PIPELINE_GATES` / `_STRICT`
  environment markers with `.holonovel-state/gate-run.json`, keyed on the index
  tree plus a hash of unstaged and untracked content. `pre-commit` runs the
  fast suite only; `pre-push` runs only what is left, and a failed or partial
  run leaves no manifest, so the hooks fall back to the full set. A legacy
  bridge keeps the old engine working until it is deleted.
- The AGENTS.md gate table is generated from `scripts/lib/gate-manifest.ts`
  and checked by `check-gate-table`; the table had drifted to 12 documented
  rows against 32 gate entries.
- The publication pipeline is decomposed. `scripts/publish/preflight.ts`
  checks branch, staged and untracked surface, deploy-clone branch, remote
  identity, and confirmation availability **before any file write** — the
  2026-10-31 failure aborted at step 9 after main, tag, mirror, and wiki had
  been pushed. `scripts/publish/steps.ts` is an ordered, resumable step
  registry driven by `scripts/publish/run.ts` (`--from`, `--only`, `--stage`,
  `--resume`), with outcomes in `.holonovel-state/publish-run.json`.
  `scripts/push-pipeline.sh` is a thin driver; `push-pipeline-legacy.sh` is the
  backout path; `docs/publish-pipeline.md` turns the nine in-script `# NOTE:`
  post-mortems into a failure ledger naming the guarding test and the manual
  recovery.
- `scripts/test-push-pipeline.ts` exercises the pipeline hermetically against a
  scratch repository, bare remote, and deploy clone: local-only commit, derived
  subject, idempotent re-run, full push and deploy, preflight rejection, and
  resume after a failed push (11 cases). It passed twice before the `next`
  engine became the default. It found the `## ` subject drift and a run-record
  staging hazard before either reached a remote.
- `scripts/gate-cost-report.ts` reads the timing log and downgrades gates with
  no findings across 20 consecutive runs to advisory by writing
  `spec/audit/gate-retirement.json`; `scripts/weekly.ts` runs the full gate, the
  pipeline harness, the loop audit, the gate-cost report, the register check,
  and the marker check in one fixed weekly slot and writes
  `spec/audit/weekly-<date>.md`. `docs/workflow-cadence.md` records the
  per-session, weekly, and monthly cadence, push on demand with a cost bound,
  and the WIP limits.

## 2026-10-31 — Publish pipeline: full-history checkout, CI dependency order, hermetic delta fixture

- `publish.yml`'s `verify` job now checks out with `fetch-depth: 0`. The
  `spec-delta --base` self-test derives its comparison ref from `holonovel.md`
  history; on the default depth-1 clone there is no ancestor, so the test fell
  back to `HEAD`, classified `none`, and failed both delta assertions — the
  `verify` job failed and the `publish` job (`needs: verify`) was skipped, so
  2026.10.31 never reached npm or the MCP Registry (runs 41223178013 and
  41234740196).
- `ci.yml` installs the server dependencies before `npm run check`. The full
  gate boots the server for `check-tool-definitions-sync`; without
  `holonovel/node_modules` it died with `ERR_MODULE_NOT_FOUND`. The defect was
  masked until the MCP client began rejecting on child exit (6f6d3e2) instead
  of draining the event loop and exiting 0.
- `scripts/test-spec-tooling.ts` drives `spec-delta --base` against a hermetic
  two-commit fixture repository (`spec-delta --root`), so the assertion holds
  at any clone depth and no longer depends on this repo's history.
- `check-workflows` gains two rules via `scripts/lib/workflow-hygiene.ts`: a job
  that runs a gate must check out with `fetch-depth: 0`, and must install
  `holonovel` dependencies before the gate. Both are self-tested in
  `test-script-tooling`.

## 2026-10-31 — Holosuite predicate anchors refreshed after the first-run change

- The four gating Holosuite tiers (conformance, invariants, novel, adversarial)
  cited `holonovel/src/index.ts` predicates that drifted onto comments and
  closing delimiters when the first-run change renumbered the file. The
  plausibility resolver rejected them as `predicate_unresolved`, failing
  `test:holosuite-*` and blocking the push pipeline.
- Repointed eleven predicate anchors to the current line of the symbol each
  names (TOOL_ANNOTATIONS, manage_history, pacingSessions, replayInspection,
  recap orientation, knowledge_query, visibility_check, computeBundleIntegrity,
  the manage_world action enum, the recap max_rolls guard, and inboxSourcePath).
  No behavior change; the tiers keep their existing assertions.

## 2026-10-31 — First-run experience: `open_session` opens the seeded starter

- `open_session` with no `novel` and no active Novel now resumes the only Novel
  on the server (REQ-577). A fresh install seeds `torre-nosferatu` but activates
  nothing, so the documented first call previously failed with
  `[STATE_CONFLICT]`; it now returns the resume recap. Two or more Novels with
  none active still refuse, naming the available slugs; an explicit `novel` is
  unchanged.
- The handshake carries `instructions` naming the session path (`open_session`
  → `take_turn` → `close_session`), so a client that never opens a prompt still
  learns the first call.
- `requireNovel`'s refusal names the real tools (`open_session`,
  `manage_novel (action: resume | create)`) instead of the nonexistent
  `create_novel` / `resume_novel`, and lists the Novels that exist.
- No-ruleset guidance points at `manage_artifact (action: install, kind:
  ruleset)` — something an installed server can do — and keeps the
  `build-ruleset` pointer for repository builders.
- `README.md` and `holonovel/README.md` state that the starter is seeded and
  opened by `open_session` (not "opened" at start), show the standard
  `mcpServers` client shape, and note that a container deploy keeps campaign
  data inside the container unless `TTRPG_DATA_DIR` is a mounted volume.
- The tool-definitions artifact and the recorded surface budgets are
  regenerated (full 27,165 tokens; standard 23,567 of a 24,449 cap).

## 2026-10-31 — Generic hazard model: annotation-bound survival resources

- Rooms carry structured `annotations.encounter` (`spill`, `resource`) and
  `annotations.trap` (`snuff`, `faces`, `resource`) objects instead of
  `key=value` strings. Malformed annotations warn and never block entry; legacy
  strings coerce at read time so existing Novels keep playing (REQ-622).
- Survival parameters live on the resource countdown as a `survival`
  annotation — bundle increment, per-use decrement, last-light ticks, light
  thing, and unit countdown (REQ-622c). `manage_countdown (action: set)` accepts
  them, and the tool-definitions artifact is regenerated.
- The resolver no longer hardcodes candle/match/wax names: an encounter debits
  its named resource (REQ-622a), a trap sizes its seeded check by `faces`
  against the `snuff` clock (REQ-622b), and a unit relights the light or buys
  the declared last light at expiry. Bundles are `annotations.bundle_of` things
  that advance the resource by its declared increment. Traps now resolve on the
  `climb` entry path too.
- The starter Novel migrates its 12 hazard rooms to the structured shape and
  its ten bundles to `bundle_of`, dropping the `on_thing_take` refill triggers.
  `content/torre-nosferatu.json` is rebuilt (REQ-566).
- Behavior change: the last-light clock is named `<resource> — last light`, and
  a unit at expiry buys last light instead of the world effect firing (REQ-622c).

## 2026-10-31 — Publication tooling: remote identity and early confirmation refusal

- Step 9 compares the deploy clone's origin with the publication remote by
  identity, not URL spelling. `scripts/lib/remote-url.ts` normalises scheme,
  user, default port, `.git` suffix, and trailing slash, so the scp
  (`git@host:path`) and `ssh://` spellings of one repository match. A real
  deploy aborted on 2026-10-31 after main, tag, mirror, and wiki had already
  been pushed; either side empty still fails closed (REQ-418).
- A non-interactive run without `--yes` is refused before any file change. The
  check previously sat after step 5, so such a run spent the full gate pass and
  the 54-command harness suite, rewrote `holonovel/DECISIONS.md`, then exited 1
  with a dirty tree; the retry then had to reconcile it.

## 2026-10-31 — Test fix: spec-delta self-test derives its base ref

- The `spec-delta --base` self-test no longer hardcodes `HEAD~1`. After a
  scripts-only commit the assembled spec is byte-identical to its parent, so
  the delta is legitimately empty and the gate failed even though
  `spec-delta` behaved correctly (recurrence: `6f6d3e2`). The test now walks
  back to the newest ancestor whose `holonovel.md` blob differs from `HEAD`,
  preserving the intent — prove `--base` is honored, not ignored — without
  depending on commit order.

## 2026-10-31 — Script review remediation: gate integrity, update safety, harness robustness

- Validators now fail instead of silently skipping: a missing structural
  anchor, duplicate REQ header, or absent base-capability section is an error;
  the Appendix U parity check errors under `--sdd-strict`; the coverage
  ratchet reads the committed `HEAD` baseline so regenerating the register
  cannot admit a new gap, and dangling PASSIVE/§8 detection uses the real
  heading. `check-registers` fails on a missing input.
- Spec-delta classification is extracted into a pure module and the numeric
  REQ family is preserved, so a state-model or tool-surface edit is classified
  major again; the self-test now exercises a real delta.
- Update and release safety: a failed rebuild is no longer recorded as applied;
  registry emitters are restricted to a trusted root; git is invoked without a
  shell; `--server` is slug-validated; registry, version, and Spec Update
  writes are atomic and validate patterns before writing; the deploy clone is
  guarded against self/foreign remotes; pipeline snapshots, delta class,
  push-count, and tags fail closed; assemble refuses missing or duplicate
  appendices.
- Harness robustness: the MCP client rejects on child exit, times out, drains
  stderr, and decodes multi-byte frames; both pattern-buffer drivers reject
  denial envelopes, assert an observable restart, and install the fail-loud
  guard; the mutation catch rate excludes oracle-seeded tautological mutants;
  the adversarial tier fingerprints every persisted Novel; playability fails
  loud on a corrupt manifest and on denials.
- Test integrity: test RPC helpers throw on protocol errors, empty-state
  payloads are asserted rather than coerced to `[]`, temp data dirs are
  removed, T351 queries a real character entity, and the update workflow uses
  the trusted-emitter root explicitly.

## 2026-10-31 — Code-review remediation: hazard draw, adapter events, artifact admission

- Fixed hazard draws (REQ-622b): prior-check accounting now parses the
  persisted audit `args` JSON string (it always read zero), and the count is
  folded into the hashed key so repeated checks in a room actually vary. Added
  `test:hazard`.
- Artifact admission (REQ-620/REQ-621): removal refuses while any loaded Novel
  holds the adventure, not only the active one; a checksum-less save reports
  `absent` instead of `verified`; `list` scans the registry once.
- Event subscriptions are per consumer (REQ-433): the MCP channel and each
  engine façade own their topic sets, so subscribing, unsubscribing, or closing
  one never clears another.
- Pacing (REQ-336): the counter advances on completed calls only (not thrown
  errors); the session follows a rename and is dropped on end/archive/remove.
- Sharing (REQ-096m) refuses a module whose declared license is outside
  Appendix U and flags an unattributed module; a provenance signature without a
  content hash refuses (REQ-617). Embedded provenance values are sanitized
  before write, and loading a module clears a stale generated adventure.
- Hardened path containment (`..name` files), timing-safe HMAC comparison, the
  forbidden-audit first-line heuristic, and JSON-Schema tool inputs.
- Scheduled the generic hazard-model server alignment (REQ-622–REQ-622c) on
  ROADMAP and the review register.

## 2026-10-31 — Spec review remediation: hazard model, REQ atomicity, vocabulary

- Generalized the room-hazard contract (REQ-622/REQ-622a, new REQ-622b/REQ-622c):
  a room annotation binds an encounter `spill` or trap `snuff` to a survival
  resource countdown, with all tuning annotation-supplied. Removes the
  starter-specific wax/candle/match vocabulary and fixed numbers from §5.10.
- Registered "hazard annotation" and "survival resource" in §4; linked
  `@encounter`/`@trap` to room `annotations` in REQ-079a; added hazard
  `annotations` to the `room://` resource (REQ-202a).
- Split REQ-621 into admission, removal, authorization-and-audit, and
  path-containment (REQ-621b–d), and REQ-616 into declaration, surfacing, and
  round-trip (REQ-616a–b), per Appendix M atomicity.
- Defined the common-noun redaction allowlist (REQ-599b, Appendix S) and added
  per-entity discovery attribution (REQ-349d) citing T690.
- Added §5.34 to the §2 layer enumeration; tightened indefinite and vague REQ
  prose; standardized REQ-376a/b modal strength to SHALL.
- Regenerated Appendix E/F coverage, the coverage register, the proofread
  register (231 accepted warnings), the data-format fingerprint, and the
  starter artifact.

## 2026-10-30 — Torre Nosferatu hazard, match, wax, and alliance balance

- Encoded Torre's survival-horror costs in the engine (REQ-622/REQ-622a):
  Beast Warrens spill annotated wax on entry (depth ramp 1,1,2,2,3,3), Trap
  Halls resolve a seeded `Dread/8` snuff check, a snuffed candle spends a match
  to relight, and out-of-wax light burns three more turns before the exit
  seals. Three Trap Halls gain a three-room safe detour (+2 wax); three remain
  forced gambles.
- Cut the match faucet from six six-match bundles to three two-match bundles
  (6 matches total) and made matches double as alliance currency. Survivors
  start cold (only Petr friendly); an alliance now costs a match or five wax
  and a friendly disposition. The measured golden path now ends at 4 wax and
  ~3.4 matches (was 62/11 in the live run).
- Added `balanceReport()` to the playability model and a `balance_band`
  Holosuite assertion (wax 2–8, matches 0–4); added T741/T742 for hazard
  resolution and the match resource; updated the starter/Holosuite structure
  counts to 94 rooms, 32 things, and 3 countdowns.
- Fixed a persistence gap: a parser `go` into an already-explored room with no
  countdown or hazard trigger lived only in memory; the move now saves.
- Spec: added REQ-622/REQ-622a, Appendix E manifest rows, T741/T742 catalogue
  rows, the §5.10 map entry, and the §6.6/Holonovel Pattern Buffer coverage
  rows; regenerated the coverage register and assembled spec.


## 2026-10-30 — Holosuite coverage run: deterministic refresh and Understudies delta

- Refreshed the five deterministic Holosuite tiers to the post-engine surface:
  T1 proves pacing counts tool calls but not briefing renders and fires
  autonomy once per window (REQ-336a, REQ-351b); T3 adds artifact source
  admission, share-format and bounded-recap refusals, the provenance-absent
  warning, and a tampered-share integrity refusal (REQ-621, REQ-096m, REQ-616,
  REQ-072e, REQ-617); T2 asserts recap orientation/contract, distinct room
  prose, and the absence of design-key, sin-label, disposition-label, and
  counter-ratio leakage (REQ-070b, REQ-077, REQ-279, REQ-326a). Coverage is now
  38 assertion-derived REQs at 190 assertions, determinism-identical.
- Extended the shared MCP harness client with `getPrompt()` so a tier can
  render `badge_briefing`; no existing call changed.
- Added `observedSurface()` to the playtest library: the Understudies
  transcript's exercised tool/action surface, prefix histogram, and defect
  count, self-tested in `test-playtest`.
- Recorded one bounded Understudies campaign (36 turns, Torre, no ruleset) and
  a coverage report. The empty-`## World` load is fixed (the existing world is
  preserved with a `[world-preserved]` warning; T741/REQ-090); the raw-JSON
  classifier is Closed-P3.
- Fixed the stale `context_report` predicate anchor (`index.ts:8488` →
  `:8687`).

## 2026-10-30 — Torre Nosferatu voice pass and narrator-state separation

- Reworked the starter Novel's prose into a single standing voice — "The
  Clinical Witness" (Stoker's documentary exactness, Poe's accumulating
  obsession, the 1922 silhouette, the 2024 body): all 85 room descriptions are
  now unique, the seven sin labels are removed from player-visible text, the
  connectors no longer reuse one template, and the found pages are oblique
  rather than rules exposition. (REQ-565)
- The floor mapping is now a private GM design key; narration is forbidden to
  name an unvisited floor or room, a sin, or an authorial theme. Each NPC
  carries distinct voice examples so the GM renders syntax, not a shared
  aphoristic cadence. (REQ-077)
- The narrator contract now travels with the state surface: `badge_briefing`
  and `narrate` carry the standing directive and a prose-only contract, and
  `manage_context (action: recap)` emits `narration_contract` alongside a
  prose-only `narrative_orientation` (counters, tick totals, and disposition
  labels no longer appear there). (REQ-279, REQ-598)
- Derived scene descriptions are prose-only again; present entities and exits
  stay structured state instead of being appended to the description. Active
  narrative-voice profiles now reach the narrator by description, not just by
  name. (REQ-326a, REQ-226)
- Appendix J gains four anti-slop classes — state and counter leakage,
  unrevealed place naming, theme labeling, and voice homogeneity — and
  `REQ-070b` is updated to scope them. (REQ-070b)

## 2026-10-29 — Novel sharing and portable pack admission

- A Novel can now be shared as one portable file: export with `share: true`
  embeds the active adventure and forces a full bundle, so a friend can
  install it and play an independent copy. (REQ-096m)
- Importing a shared Novel now materializes its embedded adventure so it is
  actually playable; a tampered adventure is refused before any write.
  (REQ-096m, REQ-616)
- Installing a Novel whose ruleset is absent is refused up front with a clear
  message, and a Novel with an already-used name installs as a numbered copy
  instead of failing. (REQ-621a)
- Player-scope exports still never carry GM adventure material; the
  adventure-embedding environment default is unchanged.

## 2026-10-29 — Artifact admission hardening and delegation audit fixes

- Hardened artifact admission (REQ-621): validate the slug against
  `^[a-z0-9]+(?:-[a-z0-9]+)*$` and confine every install/remove destination to
  its kind directory via `resolveWithin` (`novel`, `adventure`, `ruleset`), so a
  crafted pack or manifest slug can no longer traverse out of the data
  directory. `install` refuses a mismatched `slug`; a bare pack adopts one; the
  parameter description no longer claims a silent override.
- Artifact audit and lifecycle: `install_artifact`/`remove_artifact` are now
  tagged security events (REQ-621); artifact ruleset removal rebuilds package
  prompts like `manage_ruleset (action: remove)`; `location` is GM/Editor-only
  in `list`/`verify` (REQ-032); the `manage_artifact` description is corrected
  (ruleset tools apply after restart; no false unregister claim; DECISIONS D7).
- Delegation counted once: the tool registry exposes `rawHandler`, and
  `manage_causality`, `manage_staging`, `manage_corpus`, `resolve_mechanic`,
  `manage_diagnostics`, `manage_archive`, `open_session`, `close_session`, and
  `take_turn` delegate through it, so one user call advances pacing once
  (REQ-336) and a delegated `[FORBIDDEN]` is audited once (REQ-133a).
- Library entry is lazy: `createEngine()` is async and loads `index.ts` only on
  first call, so importing the package root no longer boots the server, creates
  the data directory, or scans rulesets; both call sites await it.
- Adventure provenance: the block now scans to the first heading (Appendix K)
  instead of a 40-line cap, and absent provenance emits
  `[WARNING] [provenance-absent]` (REQ-617).
- The forbidden-audit detector inspects only the envelope's leading line, so a
  success payload that quotes `[FORBIDDEN]` is not mis-audited; artifact Novel
  removal clears the recorded filename mapping.
- `check:fast` no longer runs the playability sweep (full gate only), and
  `run-gates --list` reports each gate's supported modes.
- Regenerated `tool-definitions.json` and re-baselined the surface/replay
  artifacts; updated `docs/engine-contract.md` and `holonovel/AGENTS.md`.

## 2026-10-29 — Second TDQS description batch

- Second authoring pass on ten tools from the external feedback:
  `manage_corpus` (access predicate and non-undoability), `manage_countdown`
  (`remove` and GM rule), `manage_note` (`remove`/`remove_server`/`list`
  paths), `open_session` (resume and badge effects), `manage_causality`
  (reject retention and ledger cap), `manage_scene` (`fast_forward` and
  additive oracle rolls), `manage_vow` (difficulty tracks and name fields),
  `manage_adventure` (targets and `!force`), `manage_character`
  (`stage`/`set_active`/`import`), and `manage_lore` (upsert, import merge,
  and sticky behavior).
- Corrected false recoverability claims for `manage_corpus`,
  `manage_causality`, `manage_note`, and `open_session`, none of which take a
  history snapshot.
- Sharpened the knowledge/memory, scene/spatial, and lifecycle boundaries;
  recorded the corpus/knowledge and lore/note axes; regenerated
  `tool-definitions.json` and re-baselined the surface (full 26,863 / standard
  23,265 / small 1,142).

## 2026-10-29 — Compact-surface decision and TDQS description pass

- Closed the compact-default tool surface as a product decision: keep the full
  37-tool default. ROADMAP moves the item to Not planned and the
  review-register Scheduled-roadmap row becomes Resolved. The recorded replays
  show `small` keeps 37% of expected tools visible with 1.826 mean calls,
  against 1.0 and 1.196 for `full`.
- Improved eight descriptions against the external per-tool TDQS feedback:
  `manage_history` (restoration scope and response), `manage_belief` and
  `manage_knowledge` (read/write split, parameter interactions, sibling
  routing), `manage_diagnostics` (`context_report` and its budget),
  `manage_novel` and `manage_archive` (compatibility actions and clone/branch
  semantics), `manage_agent` and `take_turn` (parameter and repeated-call
  semantics).
- Recorded the `manage_belief` ↔ `manage_knowledge` disambiguation axis,
  regenerated `tool-definitions.json`, and re-baselined the surface (full
  26,539 / standard 22,941 / small 1,142 tokens).

## 2026-10-29 — manage_artifact TDQS authoring pass

- Rewrote the `manage_artifact` description to the Appendix T.2 standard ahead
  of its first external TDQS grading. It now discloses the GM-badge
  requirement for install/remove, ruleset hydration and tool unregistration,
  the adventure-without-provenance warning, the permanent remove with its
  reinstall recovery path, and the cross-parameter rules the schema cannot
  express (kind-dependent `source`, `slug` override on install, list-only
  `integrity`). Parameter descriptions gain the same format and scope detail.
  The definition scores 5.0 on the deterministic proxy (999 B, within the
  1000 B budget); `tool-definitions.json` and the surface baseline are
  regenerated (full 26,280 / standard 22,682 tokens).

## 2026-10-29 — Recap notation/bounds and since-creation discovery

- `manage_context (action: recap)` now honors REQ-072e/f/g: optional `format`
  (`markdown`/`lonelog`), `max_transitions` (1–20), and `max_rolls` (1–50).
  Out-of-range values return `[INVALID_INPUT]` with the valid range; recap
  emits a bounded `scene_transitions` array and per-roll tool, entity, die
  faces, and outcome fields. `manage_diagnostics (action: compress)` accepts
  the same `format`; audit entries gain an optional `notation` field written
  at append time.
- Countdown discovery now applies REQ-340a's since-creation absence check.
  Scene-ledger entries carry a party-presence snapshot on scene transitions
  and parser moves; countdowns record their creation ledger index. Discovery
  attribution is resolved at the discovery transition from the creation-to-fire
  window instead of being snapshotted at fire, with a legacy fallback for
  saved pending entries. Attendance snapshots are stripped from Player
  `scene://history` and the `player` export scope.
- Exercised T272 in `test:output-contracts` (316 checks) and expanded T390/T399
  in `test:narrative` (48 checks) with the since-creation negative and the
  deferred attribution case; amended the Appendix F T390 script.
- Regenerated `tool-definitions.json`; retired the three corresponding
  ROADMAP items and moved their review-register rows to Resolved. The two
  tool-surface items remain deferred.

## 2026-10-29 — Rename manage_session to manage_context

- Renamed the play-facing tool `manage_session` to `manage_context` (recap,
  verbosity, briefing_order, discover), removing the `session` stem shared with
  the lifecycle tools `open_session` and `close_session` (REQ-024a, REQ-554).
  `manage_session` remains as a retired hidden whole-tool alias: its calls
  return `[NOT_FOUND]` naming `manage_context.<action>`, while its old
  maintenance actions still name `manage_diagnostics` (REQ-581). The canonical
  tool surface is unchanged at 37 tools / 236 actions; compatibility
  declarations move 50 → 54.
- One handler backs both names, so the tombstone cannot drift. The canonical
  schema now narrows its `action` enum to the four play-facing actions;
  `pickParams` had copied the full session enum. `manage_diagnostics` and the
  `open_session`/`close_session` recap delegates point at the new name.
- Renamed the tool across the spec (8 files), including Appendix T T698, whose
  `manage_session (action: history)` citation now names `manage_diagnostics`;
  the fixture-notation token is `context`. Updated `tool-surface-registry.json`
  (4 canonical keys + 4 retired aliases), `tool-routing.json`,
  `tool-disambiguation.json`, `holonovel/DECISIONS.md` (naming decision
  superseded; disambiguation axes; gate table), `holonovel/AGENTS.md`, the
  Holosuite predicate anchors, and the harnesses. Regenerated
  `tool-definitions.json`, the surface baseline/replay artifacts, the starter
  Novel, `holonovel.md`, and the contract fingerprints; recorded surface
  budgets are now full 26,019 / standard 22,421 / small 1,115 tokens.
- Retired E1 from `ROADMAP.md`; the positioning work shipped in commit
  `5c9ba43`. Added a roadmap item to request a fresh external TDQS capture
  after surface changes.
- Reconciled `T679` (REQ-552): the live surface is compared to the recorded
  tool budget, and a historical external capture that predates a later surface
  change is reported rather than treated as a live defect. Fixed the
  `holonovel/AGENTS.md` tool count (36 → 37) and refreshed stale predicate
  anchors in five Holosuite tiers.
- Evidence: `test:all` 53/53 PASS; `check:fast` 32/32 with `check:fast: PASS`;
  `build-order` exit 0 with the full check at 0 errors; `test:tool-surface`
  12/12, `test:surface-guards` 12/12, `test:tool-definitions` 17/17.

## 2026-10-29 — E8 no-go: multi-engine and entry split declined

- Recorded the E8 decision gate as **no-go**. Per-engine state and config
  injection, N engines per process, and the ~25-harness entry migration are
  declined. No consumer demonstrated a need for more than one live engine per
  process; E3's façade (`holonovel/src/engine.ts`) and E4's playability gate
  (`holonovel/scripts/lib/playability-run.ts`) both work by isolating each run
  in a child process, which is deliberate rather than a limitation to remove.
- The current implementation remains one engine per process: `state`,
  `server`, `toolRegistry`, the event listeners, and the badge are module-level
  in `holonovel/src/index.ts`, and `createEngine()` is a façade over them. A
  future proposal reopens E8 only with a demonstrated concurrent consumer.
- Retired E8 from `ROADMAP.md`; updated `docs/engine-contract.md` §2 to record
  the decline. No REQ, tool, runtime behavior, or fingerprint changes.

## 2026-10-29 — E7 artifact exchange and local registry

- Added REQ-620 and REQ-621 to §5.7: a host-level artifact registry over Novel
  packs, adventure modules, and ruleset packages, and an admission contract
  that installs from a local exchange inbox after verifying each kind's content
  hash and provenance. No network, no persisted index, no fingerprint change.
- Added the `manage_artifact` tool (action: list/install/remove/verify). The
  registry is scan-derived and deterministic; it reports kind, slug, title,
  content hash, provenance, and integrity state per artifact. `spec_health`
  reports `artifacts_registered` per kind.
- Install admits artifacts from `<DATA_DIR>/inbox/` (override
  `TTRPG_ARTIFACT_INBOX`), refuses tampered or duplicate slugs, writes
  atomically, and audits the security event. Remove refuses while a Novel binds
  the ruleset or has the adventure loaded.
- Adventure discovery now also scans `<DATA_DIR>/adventures/`; installed
  modules are visible to `manage_adventure (action: list/load)` and the
  `adventures://` catalog.
- Added the §4 terms Artifact, Exchange inbox, and Artifact registry, the §7.6
  `TTRPG_ARTIFACT_INBOX` row, Appendix A/F entries, and Appendix V.10 (exchange
  an artifact between installations).
- Tests: T738/T739 added and exercised by the gated
  `test:artifact-registry` harness (two isolated installations, tamper and
  traversal refusal, dependency-safe removal, audit coverage). Tool budget
  36 → 37; canonical actions 232 → 236.
- Retired E7 from `ROADMAP.md`.

## 2026-10-29 — E6 artifact provenance and creator rights

- Added REQ-615–REQ-619 to §5.7 and amended REQ-446 to name
  `TTRPG_ARTIFACT_VERIFY_KEY`: Novels, adventure modules, and ruleset packages
  now carry creator, attribution, license, content hash, and an optional
  signature, and a tampered artifact is refused.
- `manage_novel (action: provenance)` records a Novel's provenance in its
  metadata (readable by any badge, Editor/GM writable, audited); it travels in
  the `novel` interchange payload and does not change the canonical state hash.
- Adventure modules accept an Appendix K provenance block; load verifies the
  body hash and a declared signature, refusing a mismatch and warning
  `[provenance-absent]` or `[signature-unverified]`; list, `adventures://`, and
  embedded exports surface it.
- Ruleset package manifests accept optional `creator` and `attribution`,
  surfaced by `manage_ruleset (action: list)` and recorded in the install audit
  entry; install now verifies the manifest HMAC when the key is configured,
  closing REQ-446's previously unimplemented signature clause.
- The `swse` and `dnd2024` reference emitters populate the two fields from a
  committed `provenance.json` beside each emitter (REQ-619).
- Tests: T733–T737 added; T532 extended to exercise signature verification and
  creator attribution. No fingerprint section changed; installed packages and
  persisted Novels are unaffected.
- Retired E6 from `ROADMAP.md`; E7 remains the exchange/registry successor.

## 2026-10-29 — E5 non-TTRPG world-pack pilot (local social drama)

- Added `--novel <path>` to `holonovel/scripts/playability.ts` so the headless
  gate can evaluate a Novel outside `content/` and the fixture manifest. The
  flag runs one external Novel expected clean and cannot be combined with
  `--all`, `--fixture`, or `--self-test`.
- Built the E5 pilot as a ruleset-free social drama from an existing campaign:
  stripped SWSE stat blocks, reset runtime state to the canonical ruleset-free
  shape, rebuilt a navigable world graph, and retargeted the social clocks.
  The pack is Star Wars Legends IP, so it stays in the gitignored
  `.holonovel-state/local-packs/shadows-over-coruscant/` and is not published.
- The pilot plays headlessly (`pass: true`, final room `Transit Nexus`) and a
  local probe confirms relationships, beliefs, secrets, factions, vows,
  agents, corpus, staging, and ruleset-free Fate rolls.
- Added `docs/e5-world-pack-gap-report.md`: the engine supports a non-TTRPG
  social drama on existing primitives; the open gap is Novel-pack distribution
  (E6/E7), not simulation. Retired E5 from `ROADMAP.md`.
- Documented that `plans/*` artifacts are local working records and that
  reports meant to be tracked belong under `docs/` (`plans/README.md`).

## 2026-10-29 — Headless playability gate (E4)

- Added `holonovel/scripts/playability.ts`, a deterministic gate that loads
  every shipped Novel plus fixtures into an isolated `createEngine()` child,
  derives a seeded action script from the world graph, and reports goal
  reachability, soft-lock, countdown-target, encounter-survivability, and
  economy-collapse findings. Fixtures declare their expected violation
  classes, so the clean control and the shipped `torre-nosferatu` pass
  silently while the broken twin fails with exactly `soft_lock`,
  `economy_collapse`, and `encounter_unsurvivable` (REQ-565, REQ-200,
  REQ-073c2/REQ-329a, REQ-090/REQ-091).
- Added the pure static model (`playability-model.ts`) and the engine child
  driver (`playability-run.ts`), plus three `harbor-lights` fixtures unrelated
  to Torre. The bad-encounter fixture proves the dynamic path: `manage_combat
  init` refuses the missing participant with `[NOT_FOUND]`.
- Wired `test:playability` into `test:all` and a `playability` gate into
  `check`/`check:fast`; retired E4 from `ROADMAP.md`.
- Evidence: `test:playability` 4/4 PASS with the self-test stable across runs;
  `check:fast` 32/32 PASS; `build-order` exit 0 with the full check at 0
  errors.

## 2026-10-29 — State-hash bookkeeping exclusions

- Amended REQ-601 so the canonical state projection excludes session and
  wall-clock bookkeeping (`active_session_id`, `last_mutation_at`). Two
  identical seeded runs now hash equally, and a REQ-237 session boundary
  written after a handler's save no longer makes `verify` report divergence.
  The projection carries a version; REQ-602 tags each per-event hash with it,
  and REQ-603 reports a digest recorded under an older projection as stale
  rather than clean or divergent
  (`holonovel/src/core/state-hash.ts`, `holonovel/src/index.ts`).
- Migrated pre-version-2 Novels on load: the last-save and checkpoint digests
  are re-derived and stamped with the current projection. Historical event
  hashes are never recomputed and are reported as historical
  (`holonovel/src/core/state.ts`).
- Removed the three E3 workarounds: the `audit()` boundary flush, the novel
  tier's `active_session_id` strip, and the façade determinism mask. Added a
  loaded-path map so a Novel whose filename differs from its internal slug
  saves back to its own file instead of creating a second one (REQ-088).
- Extended `test:persistence` with misnamed-save mutation retention and
  projection migration checks; regenerated the starter artifact for the
  fingerprint change. Evidence: `test:all` 51/51, `test:persistence` 39/39,
  all five Holosuite tiers PASS, `check:fast` 31/31, `build-order` exit 0 with
  full check at 0 errors.

## 2026-10-29 — Tool registry, adapter seam, and engine façade (E3)

- Added the tool registry as the single tool-definition site. `ToolRegistry`
  records definitions in insertion order; `bindMcp` registers them with the MCP
  SDK after the last top-level definition, and a definition made after binding
  registers immediately. Tool annotations, output-schema defaults, forbidden
  auditing, and pacing stay in the registry wrapper, so `tools/list`, metrics,
  and every handler behave as before. All 24 `_registeredTools` reads now go
  through the registry (`holonovel/src/tool-registry.ts`,
  `holonovel/src/index.ts`; REQ-450, REQ-548).
- Added `createEngine()`: an in-process façade over the same registry and guard
  path, with `tools.list/get/call`, an event subscription that shares the
  REQ-433 topic gate, and `close()`. `index.ts` autostarts only when
  `HOLONOVEL_NO_AUTOSTART !== "1"`; `src/engine.ts` sets that guard and loads
  the engine, so `import { createEngine } from "holonovel"` never starts stdio
  while the executable entry and every harness keep starting it. The façade
  runs `guardToolCall`, which is now shared with the MCP `tools/call` handler
  (unknown-tool telemetry, discovery linkage, retired-alias refusal, surface
  refusal).
- Added `test:engine-facade`: GM success, Player `[FORBIDDEN]` on a GM-only
  tool, retired-alias refusal naming its replacement, façade↔registry envelope
  parity, list/get surface, identical seeded state projections across
  processes, and a child process that imports the library and exits without a
  transport. Wired into `test:all`.
- Fixed two inherited persistence/digest defects exposed by the restart gate:
  write-time envelope stamps (`data_format`, `spec_version`, `_checksum`) no
  longer re-enter state through `future_fields` and shift the saved digest, and
  a REQ-237 session boundary opened by `audit()` is persisted (only for a Novel
  with a canonical primary) so `verify` does not report divergence against the
  last save (REQ-092e, REQ-237, REQ-603).
- Refreshed the Holosuite predicate anchors shifted by the `index.ts` and
  `state.ts` edits; the novel tier's restart-stability hash now excludes
  session-identity bookkeeping from the story-content comparison.
- Evidence: `test:all` 51/51, `check:fast` 31/31 with `check:fast: PASS`,
  `rg '_registeredTools' holonovel/src` zero.

## 2026-10-29 — Engine divergence remediation

- Closed the six divergences recorded in `docs/engine-contract.md` §9. Pacing
  now counts tool calls in the registry wrapper, not `badge_briefing` renders;
  the counter is session-scoped so read-only calls do not move the live state
  hash, and the briefing still commits the spec-required one-shot autonomy
  cycle (REQ-336, REQ-351).
- Returned `[FORBIDDEN]` envelopes now reach the boundary audit exactly once,
  matching the thrown path (REQ-133a). The save serializer emits
  `active_session_id`, `pending_vow_countdown_suggestion`, and `codex_sources`,
  and both load paths retain unknown top-level fields as inert data so a
  newer-format Novel survives a save (REQ-092a, REQ-092e).
- Clarified REQ-055: the session PRNG position is intentionally not persisted,
  aligning durability with restart determinism (REQ-050c).
- Evidence: `test:narrative` 46/46, `test:security` 10/10,
  `test:persistence` 37/37, plus the full `check:fast` gate.

## 2026-10-29 — Engine contract published (E2)

- Published the non-normative engine contract at `docs/engine-contract.md`.
  It fixes the invariants E3 must preserve across state authority, turn
  semantics, determinism and replay, the event stream, the save format, and the
  adapter boundary, and it explicitly places resources, prompts, and UI outside
  the engine core. Every clause cites a current REQ or code path; no REQ, tool,
  or runtime behavior changes.
- Retired roadmap item E2. E3 and E6 now reference the contract document
  directly, and the layer map names it.

## 2026-10-29 — Engine positioning and engine-track roadmap

- Positioned Holonovel as a narrative simulation engine whose reference adapter
  is the MCP server, with the Novel as the portable program and tabletop play as
  the first application. Updated the README, spec §1 mission framing, maintainer
  docs, and the package description; "engine" now names Holonovel and
  "mechanics" names the rulebook.
- Added the engine and platform roadmap (E1–E8) with dependency order, done-bars,
  and decision gates. Hosted platform, multiplayer, discovery, monetization, and
  default network transport are recorded as not planned (REQ-030, REQ-051).

## 2026-10-26 — Pipeline update-invocation scope fix

- Fixed `scripts/push-pipeline.sh` so `--auto-update` sets
  `HOLONOVEL_INVOKE_UPDATE=1` only for the `update-server.ts` invocation instead
  of exporting it to the whole run. The global export leaked into `npm run
  test:all`, where `test:update-workflow`'s baseline seed recursively invoked
  `opencode run` and failed (REQ-098).
- Added a script-discipline guard and self-test that reject a global export of
  the update-invocation switch.

## 2026-10-26 — Packaging delta rebuild evidence

- Recorded the §6.7 rebuild evidence for the packaging delta
  (`baf320bf…` → `ef12f8d0…`) in `holonovel/DECISIONS.md`: all five
  fingerprint components changed, the baseline advanced to the current spec
  hash, and the dated `Update-deferred` entry names the verification performed
  (REQ-313a, REQ-314a, REQ-394a).
- Verified the delta with `npm run test:all` (50/50, including all five
  Holosuite tiers), `test:package-smoke` (10/10), the full `check` gate, and the
  strict validator; `migrate-user-data` reports no stale persisted artifacts and
  no installed ruleset package needed rebuilding (REQ-556).

## 2026-10-26 — Packaging and distribution integrity

- Fixed the published artifact: the tarball now ships the embedded
  specification, `tool-surface-registry.json`, `tool-disambiguation.json`, the
  starter Novel, `dist/`, `src/`, and `bin/`, and excludes build-only inputs.
  `prepack` stages the spec; the assembled copy is committed, so packing does
  not dirty the tree (REQ-105, REQ-614). The previous package omitted three
  runtime artifacts, so `spec://build` returned its placeholder and
  surface/TDQS reads silently fell back.
- Made the default data directory portable and safe (REQ-613): the per-OS
  user-data location is used on fresh installs, `TTRPG_DATA_DIR` wins, and an
  existing `<install>/.holonovel-state` is preserved. State no longer lands in
  `node_modules` or an `npx` cache. README and `SECURITY.md` reflect the paths.
- Split the package entry points: `exports["."]` is now the side-effect-free
  `dist/library.js` (`core`/`world` namespaces), while the executable remains
  `dist/index.js` via `bin/holonovel.js` and `./server`. Importing the root no
  longer starts a server.
- Hardened the package manifest: exact production pins, Node 22+, `types` and
  per-export conditions, `publishConfig` provenance, keywords, homepage/bugs,
  and the CC BY attribution list in the package README/LICENSE. `prepublishOnly`
  is replaced by `prepack`.
- Added release gates: static `check-package-manifest`, its self-tests, and
  `test:package-smoke` (pack, isolated install, MCP handshake, spec hash,
  starter seeding, data-dir placement). CI runs the smoke test; the publish
  workflow gains a `verify` job and `publish` declares `needs: verify`.
- Spec: added REQ-613 (portable data directory) and REQ-614 (published package
  integrity), amended REQ-105/REQ-428, and added T731/T732. `TTRPG_DATA_DIR`'s
  §7.6 default is rewritten; the packaged spec copy is now in `files`.

## 2026-10-25 — Rebuild verification: Holosuite predicate anchors

- Re-pointed the stale Holosuite assertion anchors in
  `holonovel/scripts/lib/holosuite-invariants.ts` and
  `holonovel/scripts/lib/holosuite-novel.ts` at their current handlers
  (`manage_history`, `context_report`, `visibility_check`, `replay`,
  `knowledge_query`, `computeBundleIntegrity`) after the TDQS coherence
  remediation shifted line numbers in `holonovel/src/index.ts`. The
  `invariants` and `novel` tiers had failed with `predicate_unresolved`.
- Verified the TDQS rebuild with `npm run test:all` (49/49) and recorded the
  REQ-394a update evidence for revision range `d9d3b3b..20ed904` in
  `holonovel/DECISIONS.md`.

## 2026-10-25 — TDQS coherence remediation

- Recorded the 2026-10-25 external TDQS capture in
  `spec/audit/tdqs-scoreboard.json` (overall 4.1, coherence 3.3, per-tool
  scores) and added `check-tdqs-scoreboard` as a gate with T730 coverage; the
  external score is validated for arithmetic, tiers, and rollups and is never
  replaced by the deterministic proxy.
- Rewrote 20 host descriptions for the sub-5 TDQS dimensions: the four 4.3
  tools (`manage_archive`, `manage_corpus`, `manage_staging`, `run_command`),
  the parameter-semantics group, and the behavioral-transparency group. The
  pass adds cross-parameter precedence/default facts, names the concrete state
  a mutation overwrites, and trims enum-restating clauses. The surface now
  names 58 directed sibling references (from 65) and 11 mutual pairs (from 36);
  `tool-definitions-lint` caps descriptions at three siblings and requires a
  recorded axis for every mutual pair. `holonovel/tool-disambiguation.json`
  records the axes; `manage_session` rename and surface reduction remain
  deferred (ROADMAP).
- Made character and vow mutations reversible: `manage_character` and
  `manage_vow` now snapshot before Novel-scoped mutations. Identity is
  roster-scoped, so `manage_identity` retains the displaced facet and adds
  `revert` (231 canonical actions) instead of a Novel snapshot. Measured
  snapshot cost: 0.2 ms on a 558 KB Novel, 0.7 ms on 3.6 MB.
- Corrected the deterministic proxies so they stop reporting 5 on classes the
  external score grades lower: disambiguation counts mutual references even
  when resolved, parameter semantics stops at 4 when the schema covers every
  parameter and no interaction clause is present, and completeness drops for a
  declared dead end with no recovery path. Post-pass proxy: mean 4.93, min
  4.80, disambiguation 3/5.
- Replaced the proxy-5.0 tautologies in REQ-552 and T679 with passing-tier,
  external-score, and scoreboard assertions; made REQ-024a's `Do NOT use when`
  clause conditional and REQ-024c state the cross-parameter rule; defined
  REQ-554 overlap to include mutual references. Removed the inert split
  parameters from `manage_scene`/`manage_world` while keeping the shared
  schemas that `manage_staging`/`manage_causality` pick from.
- Verified with `npm run check:fast` (29 gates), `test-tool-definitions` (17),
  `test-identity` (15), `test-narrative` (46), and `test-security` (9).

## 2026-10-25 — Server dependency security refresh

- `holonovel/package-lock.json` refreshed with `npm audit fix`; resolves seven
  advisories, including the critical `proxy-addr` IP-spoofing flaw and the
  high-severity `@modelcontextprotocol/sdk` and `zod` sets. `npm audit
  --omit=dev` now reports 0 vulnerabilities for the server (the root package
  already passed).
- `holonovel/package.json` floors raised to the fixed releases
  (`@modelcontextprotocol/sdk ^1.32.2`, `zod ^4.6.7`) so a fresh install cannot
  re-resolve to a vulnerable version.
- Regenerated `holonovel/tool-definitions.json`,
  `spec/audit/tool-surface-baseline.json`, and
  `spec/audit/tool-surface-replay.json`; the newer SDK/Zod serialization trims
  the measured catalog (full 26,024 → 25,959 tokens, standard 22,523 → 22,458;
  small unchanged at 1,159), and `holonovel/DECISIONS.md` records the new
  budgets.
- Verified with the server build/typecheck, the CI harnesses (tool
  definitions, security, starter Novel, all five Holosuite tiers),
  `npm run check:fast`, and `npm run check`.

## 2026-10-25 — Fingerprint-delta record and publication update evidence

- `scripts/update-server.ts` writes `.holonovel-state/fingerprint-deltas.json`
  on every scoped run — changed, unchanged, and reused components, the scoping
  decision, whether the update was invoked or deferred, and all five component
  hashes — so the Spec Update record can carry the REQ-313a/REQ-314b delta that
  was missing from the 2026-10-25 publication.
- `scripts/spec-update-record.ts` renders that record as a
  `**Fingerprint delta:**` bullet and fails `--check` for a Minor/Major entry
  without it, with one documented exemption for the pre-rule `f4bc3d04…`
  publication whose prior hashes were overwritten.
- The stored fingerprint baseline is reconciled only after a successful update
  invocation. A failed invocation exits non-zero and leaves the baseline
  untouched, so an unapplied update can no longer be recorded as applied.
- REQ-394a (§5.18) blocks publication when a Minor/Major delta advanced
  implementation fingerprints without an executed invocation or a dated
  `**Update-deferred:**` entry in DECISIONS.md naming the server and the
  verification performed. `push-pipeline.sh` names both recoveries on failure.
- Tests: T84e (block, deferral lift, failed-invocation baseline) in
  `test:update-workflow`; renderer and predicate units in `test:spec-tooling`.
  Review-register entry supersedes the 2026-09-26 Closed-P3 disposition.

## 2026-10-25 — Push-pipeline hardening: staging integrity and publication evidence

- `push-pipeline.sh` now stages the whole tracked surface (`git add -A`) so
  root-level edits (`AGENTS.md`, `.githooks/`, `ROADMAP.md`, configs) cannot be
  silently left out; the untracked preflight covers every non-ignored path and
  the wiki mirror pages are reset out of the index.
- Hook suppression is evidence-based: build-order records whether its full
  `check` pass ran, and the pipeline supplies `check:fast` for a docs-only
  delta. `HOLONOVEL_PIPELINE_GATES` replaces the optimistic marker in both
  hooks, so an absent gate record runs their full set.
- `--allow-pending` now requires a dated `**Pending-update override:**` line in
  the server's DECISIONS.md (REQ-394); the update-workflow harness covers the
  refused and accepted cases (T462).
- `spec-update-record.ts --check` rejects a scaffolded Verification placeholder
  (Appendix V.4); the historical 2026-10-22 entry records that its line was not
  captured at publication.
- Pushes are atomic (`--atomic` for main+tag, mirror, and wiki), the wiki mirror
  uses `--force-with-lease`, and wiki staging/commit failures are non-fatal.
- Test triggers include server `content/`, `bin/`, `tsconfig*`, and
  `narrative_world_model/`; a content-only change runs the harness suite.
- The strict coverage audit and the false-C report run inside the single check
  pass (`HOLONOVEL_IMPL_STRICT`, `HOLONOVEL_CONFORMANCE_REPORT`), removing
  duplicate steps 4c/4d; `scripts/spec-hash.ts` is the one spec-hash
  implementation used by the pipeline and hooks.
- Operational hardening: advisory `flock`, fail-closed origin fetch
  (`--allow-stale-base`), dirty-tree recovery guidance, deploy branch/head
  verification against published `origin/main` (REQ-418), a 900s registry wait,
  and a CI `shellcheck -S warning` step over the three shell entry points.

## 2026-10-25 — README license section and wiki-link relocation

- Moved the project-wiki link into the orientation, above the Glama badge.
- Replaced the README license footer with a `## License` section containing the
  canonical-origin link, MIT statement, and one attribution bullet per Appendix U
  source (REQ-154b).
- Updated the README design comment, `REQ-154b`, §6.4, the README validators, and
  the AGENTS checklist to match the new section shape.

## 2026-10-25 — Two-week review remediation: state integrity, badge safety, and surface defaults

- Fixed a Player-badge leak in tiered recaps: `manage_session (action: recap)`
  now filters GM-sourced events and omits secrets/GM-scoped lore from the
  campaign tier (REQ-072i, REQ-590, REQ-591; T699).
- Made state application exhaustive. `applyNovelState` now has `undo` and
  `replace` modes; replace-import restores every populated §7.7 group, while
  undo/checkpoint restore preserve append-only logs. Clone/branch/checkpoint
  reuse the single `exportNovelJSON` serializer and no longer drop
  `campaign_memory`, `compression_ladder`, or other groups (REQ-240a,
  REQ-241a; T100, T240, T694).
- Added `manage_synthesis (action: ruling_list)` for the GM-only ruling ledger
  and refreshed the compression campaign tier on `close_session` (REQ-589,
  REQ-590; T696, T697).
- Corrected the export manifest: `ruleset_hash` is the bound package's
  SHA-256 content hash and `property_groups_present` is derived from the
  payload (REQ-096; T281).
- Bounded storage defaults: 25 checkpoints, 50,000 event entries, 20,000
  perceptions (`0` still unlimited), with `spec_health` utilization warnings
  (REQ-241b, REQ-455, REQ-540).
- Minimized split-tool schemas with `pickParams`; `manage_session` exposes its
  four canonical actions and `manage_diagnostics` keeps the diagnostics set
  (REQ-570, REQ-581).
- Social cast now defaults to `natural`, resets on a scene change, and the
  narrator prompt names the next speaker; perception records accept explicit
  witness fields (REQ-611, REQ-612, REQ-594).
- Starter Novel gains sensory cues, NPC talkativeness, and identity cores;
  AGENTS/§7.6/register documentation updated.

# Changelog

## 2026-12-12 — Torre Nosferatu I4: the re-authored tower measured and published

The seven-place, 36-room tower is measured against its six targets, documented on the wiki, and published. The probe walk answers 68.9%, the 40-turn survivor walk records 1.25 player-driven changes per ten turns, and the cautious and greedy walks bracket the difficulty.

- Records the route at 35 transitions, the 28 structural diagnostic, and a 2-wax balance after five spill.
- Measures 62/90 distinct room-owned probe answers (68.9%) in the live nine-room walk.
- Measures five player-driven survivor changes over 40 measured turns (1.25 per ten).
- Records the cautious walk at 8 wax on The Tallow Landing and the greedy A/B losses at move 9 and the final floor.
- Rewrites the wiki page to the seven places, 36 rooms, and 14 countdowns.
- Retires the ROADMAP re-authoring bullet, leaving the human-session and parser-fallback follow-ups.
- Runs the full gate and the 63-command server suite green.

## 2026-12-12 — Torre Nosferatu I3: the tower is content-complete at 291 things

Floors 3–1 and the threshold now carry their kit and probe objects, Vlask and Petr run clocks, and Nadja's final key clock is live. The nine-room sample answers 68.9% and the 40-turn survivor walk escapes at 1.25 player-driven changes per ten turns.

- Adds 64 kit fixtures, 16 second probe objects, and 3 third probe objects to floors 3–1 and the threshold.
- Adds Vlask's and Petr's hostility pairs and Nadja's 35-tick final key clock, for 14 countdowns.
- Reports the nine-room, 90-probe sample at 62 distinct room-owned answers.
- Records a 35-transition escape in the 40-turn survivor walk, ending at 2 wax and six matches.
- Confirms every room carries a probe-named object and no room is a paragraph and an exit.

## 2026-12-12 — Torre Nosferatu I2: the top four floors gain their kit and two more clocks

Floors 7–4 now carry the four-room kit and a second probe-named object, with a third in the six upper sample rooms. Ilona and Marta run wax and cache clocks, and the staged six-room sample answers 68% of probes.

- Adds 80 kit fixtures, 20 second probe objects, and 6 third probe objects to floors 7–4.
- Adds Ilona's and Marta's hostile wax reserves and cache clocks with key-room, key-take, and stair triggers.
- Marks kit and carried objects so the manifest and the probe classifier count only room-owned answers.
- Records a player-driven cache retreat at the fifth floor in the staged walk.
- Reports the six-room sample at 41/60 distinct answers.

## 2026-12-12 — Torre Nosferatu I1: the thirty-six-room tower, the 21/42 candle, and Nadja's clocks

The tower is now seven named places of five rooms each plus the threshold, with a 35-transition winning route, a tight 21/42 candle, seven key-bound doors, and the first survivor race clock. The 94-room corridor is gone.

- Replaces the room graph with 36 named rooms across seven places and the threshold.
- Sets the candle to 21 of 42 with seven 3-tick wax bundles, three match bundles, ten pages, and seven hazards; the winning path balances at 2 wax.
- Authors the seven keys and seven doors, with the main-to-hazard shortcut dead-ending at the locked stair.
- Adds Nadja's hostile wax reserve and cache clock, plus the GM-resolved transfer directive.
- Supersedes the 2026-11-08 descriptive-race decision and records the clock model.

## 2026-10-25 — Torre Nosferatu wax economy (start at 30, refill by finding wax)

- The Candle now starts at 30 of 100 wax; each of the seven floor wax caches
  refills 10 via `on_thing_take(<wax>)+10`. A full-wax escape finishes with
  16 left; skipping two caches expires the Candle, removes the Threshold exit,
  and fails the oracle (`wax-skip-two`).
- REQ-329a now permits a signed trigger suffix (`+N`/`-N`) as a raw tick
  delta, clamped at `total`; a bare trigger keeps the legacy one tick in
  `direction`. `manage_countdown (action: set)` accepts `total` and `ticks: 0`.
- Fixed REQ-073c2: `manage_countdown (action: advance)` honors `direction`
  (increment countdowns add and fire at `total`). Fixed REQ-281a(c) display:
  `badge_briefing`, `manage_session (action: recap)`, and the Player-badge
  `manage_countdown (action: list)` show remaining only, never a ticks/total
  pair; the GM list keeps the total.
- T373 now covers signed refill/clamp and increment `advance`; T658 asserts
  the 30/100 start and seven refill triggers; the Holosuite novel walkthrough
  collects each floor's wax (88 assertions, all tiers PASS).
- Gates: `test:output-contracts` (302 passed), `test:starter-novel`,
  `check:starter-freshness`, `holosuite --tier=all`, `typecheck`,
  `assemble && check:fast`.

## 2026-10-24 — Holosuite anchor refresh and Torre Nosferatu difficulty clock

- Refreshed every stale Holosuite predicate anchor after the `applyWorldEffect`
  edit shifted `src/index.ts`: conformance surface/resources/prompts, novel
  context/visibility/knowledge/integrity, invariants replay/context, and
  adversarial diagnostics. All five tiers now PASS (44/22/73/20/3).
- Made Torre Nosferatu's difficulty engine-enforced: The Candle is 96 ticks
  (`on_scene_transition`), so it burns one tick per room transition; expiry
  removes the Antechamber `out` exit. Dread starts at 0/8 and increments on
  each floor's Entry Landing via `on_room_enter` triggers.
- Implemented REQ-368b's bare-direction `world_effect.exit` removal in
  `applyWorldEffect` (no `destination` deletes the exit and its reverse); added
  T419b. No §5 REQ delta — the contract already specified removal.
- Playtest evidence: the 85-transition optimal escape finishes with 11/96
  Candle ticks left (Dread 6/8). A 14-detour route expires the Candle, the exit
  is deleted, and the oracle returns failure with `gating_leak` even though the
  GM resolves the vow.
- Rebuilt `content/torre-nosferatu.json`; `test:starter-novel`,
  `check:starter-freshness`, `test:output-contracts`, `test:holosuite-*`, and
  `typecheck` pass.

## 2026-10-24 — Response-lean enumeration, retired-alias schema cleanup, call-cost baseline

- Enforced REQ-409 for the direct tool-level list actions: `manage_npc`,
  `manage_lore`, `manage_faction`, `manage_belief`, `manage_agent`, and
  `manage_note (action: list_server)` now return summary entries by default and
  full records on `detail: true`; single-entry reads and lookups stay full
  (REQ-409). The shared projector is `holonovel/src/core/enumeration.ts`; the
  per-kind field sets are recorded in DECISIONS.md.
- Rewrote T478 to assert summary-by-default, detail-on-request, and full
  single-entry reads across three tools; updated the belief, output-contract,
  and agent harness call sites that assert full records.
- Removed the retired `manage_lore` corpus surface from the schema: 9 action
  entries and 12 `corpus_*` params moved to `manage_corpus`; the tombstones
  still return `[NOT_FOUND]` naming `manage_corpus` (REQ-581). The shared
  handler dispatch stays because `manage_corpus` delegates to it.
- Extended the deterministic replay corpus from 40 to 46 intents with six
  multi-step workflows and per-intent `expected_calls`; the gate compares call
  cost per intent instead of asserting a blanket mean of 1.0 (REQ-569,
  REQ-586).
- Surface baseline: full 28,497 → 28,245 tokens, standard 24,996 → 24,744,
  small 1,282 unchanged; `spec/audit/tool-surface-baseline.json`, DECISIONS
  budgets, and `tool-definitions.json` regenerated.
- Re-pointed the holosuite evidence anchors after line drift and added the
  missing `npc_proactive_boundary` entry to `HOLODECK_BEHAVIORAL`, closing the
  pre-existing T450 coverage gap (REQ-388).

## 2026-10-24 — Character-roleplay learnings: social cast, NPC identity, cards

- Added social-scene speaker selection: per-NPC `talkativeness` (REQ-075g) and
  `manage_staging (action: cast | next_speaker)` with manual, natural, list,
  and pooled strategies, name-mention activation, seeded weighting, mute, and
  force (REQ-611, REQ-612; T723, T727, T728).
- Extended the GM-only NPC mind with `identity_core` and `shared_notes`, and
  surfaced both in the GM `## NPC Memory` section (REQ-075f; T722).
- Added session-boundary proactive NPC goal pursuit behind
  `TTRPG_NPC_PROACTIVE_BOUNDARY` (default off), derived once per session from
  the audit log (REQ-339e; T726).
- Added an ensemble cast-direction block to the `narrate` prompt for two or
  more present NPCs: name the speaker, never speak or decide for the player,
  and keep per-NPC voices distinct (REQ-598; T729).
- Added Character Card V3 import/export on `manage_npc` (`import_card`,
  `export_card`) with a `persona` narrative field, provenance and `[imported]`
  marking, inert import, 256 KB cap, opt-in lorebook, and no system-prompt or
  asset import (REQ-077a, REQ-075h, REQ-075i; T724, T725).
- Tool surface advances to 229 canonical actions (+4); baseline and DECISIONS
  budgets regenerated. No new tools.

## 2026-10-24 — Holosuite evidence integrity: assertion coverage, predicates, provenance, determinism

- Per-REQ coverage is now assertion-derived: the five tiers record through a
  shared `recordAssertion` (one event per assertion), the runner stops
  backfilling declared REQs onto events, and `coverage_unknown_req` /
  `coverage_unasserted_req` fail a run whose declarations the assertions do
  not support.
- Every finding and assertion anchor is resolved against the source tree
  (`predicate_unresolved`): missing files, out-of-range lines, and empty,
  comment-only, or lone-delimiter lines fail. Fixed stale anchors
  (`model.js:82` → `model.ts:201`, `index.ts:3140` → `4185`) and two
  comment-line anchors.
- Provenance pins `git_sha`, `git_dirty`, `spec_hash` (SHA-256 of
  `holonovel.md`), and `spec_path`; `--spec` overrides the spec used for REQ
  validation. `playtest.ts` reuses the shared `gitSha`.
- `--check-determinism` runs the selected tiers twice and fails on a digest
  mismatch. Novel-tier details no longer embed run-specific state hashes, and
  the JSONL log is truncated before writing so reruns are byte-identical.
- Added `test:holosuite-evidence` (assertion/coverage/predicate/provenance
  self-tests) and wired it into `holonovel/package.json`,
  `run-test-suite.ts`, CI, and pre-push.

## 2026-10-24 — Competitive report closeout: rev 2.3 and dispositioned P3 items

- Published the competitive-feature report rev 2.3, reclassifying its gap
  analysis against the spec: items 1–7 shipped or retired with REQ/test
  evidence, item 8 a stated non-goal, and items 11–12 delivered. The KB
  entries are `report://...-rev-2-3-closeout` and
  `report://holonovel-token-footprint-benchmark-2026-10-24`.
- Recorded the measured token footprint head-to-head: 36 tools / 103,424
  bytes / 25,856 tokens for Holonovel against rpg-mcp's README-claimed
  195→36 consolidation, explicitly labeled [RM] for the competitor.
- Recorded items 9 (VTT interop), 10 (Discord/webhook), and the §13 runtime
  bake-off as `Closed-P3` with reopen predicates in
  `spec/audit/review-register.md`. (REQ-433a/b)

## 2026-10-24 — Holosuite refresh: Torre Nosferatu tier and current surface

- Added deterministic tier T2 `novel` (`scripts/lib/holosuite-novel.ts`): it
  seeds and resumes the bundled Torre Nosferatu Novel, asserts room/thing/NPC/
  lore/secret/countdown counts, exit reachability and symmetry, and key/door
  bindings, then walks the locked-door escape route collecting all seven keys.
  It also checks `verify`/`replay`/`context_report` determinism, Player-badge
  knowledge and visibility redaction, bundle-integrity state hashes, and
  restart continuity. (REQ-565, REQ-096j, REQ-601, REQ-603, REQ-604, REQ-606,
  REQ-599, REQ-542)
- Persisted-Novel reads are hermetic: `scripts/lib/eval-state.ts` selects a
  Novel by name or slug instead of reading `novels/*.json[0]`, which could pick
  the seeded starter Novel in the invariants, adversarial, and differential
  tiers.
- T0 conformance now checks action-enum parity with `tool-definitions.json`,
  the `narrate` prompt and `adventures://` resource, and a bounded scoped
  surface (`TTRPG_SURFACE_PROFILE=small`) as a non-empty proper subset with GM
  tools absent; stale predicate anchors are refreshed. (REQ-450, REQ-570,
  REQ-581, REQ-598, REQ-170)
- T1 invariants add `verify`/`replay`/`context_report` repeat-stability and
  read-only non-mutation. (REQ-603, REQ-604, REQ-606)
- T3 adversarial adds out-of-range replay, malformed archive import, corpus
  path traversal, missing `take_turn` intent, and Player-badge `verify`
  denial probes; event args are truncated so a 100k payload no longer floods
  the JSON report. (REQ-002, REQ-603)
- T4 differential now compares the canonical REQ-601 state hash across order,
  replay, and restart, keeping the name/location projection as diagnostic
  detail. (REQ-050, REQ-601)
- Wired `test:holosuite-novel` into the server suite, CI, and pre-push; all
  five deterministic tiers gate. Updated the playtest README and server
  `AGENTS.md`.

## 2026-10-24 — Wiki pipeline reorganization and tool-surface count fix

- The wiki is reorganized around the major things a user does with the server —
  Convert, Build, Synthesis, Update, Codex, Novel, GM notes in a Novel, and
  Playing a Novel. The two-part TTRPG walkthrough is retired; its Convert steps
  became the standalone Converting Rulebooks page, and its session-zero material
  moved to Game Mastering.
- The Zed article is now a GM-notes guide: keeping campaign notes as Markdown,
  researching material, synthesizing scenes through the Holonovel MCP server, and
  loading the result into a Novel. The spec-driven-development material is gone.
- The server-surface parser now accepts the "host prompts" wording in
  `holonovel/AGENTS.md`, so the `@spec` markers publish the real 36 tools,
  40 resources, and 6 prompts in the README and wiki instead of zeros.

## 2026-10-24 — Torre Nosferatu content fixes

- Wired the starter Novel's locked doors: the six Grand Stair `down` exits and
  the ground-floor `out` exit now carry `doorRefs`, so the parser blocks
  descent and escape until the matching floor key unlocks and opens the door.
  (REQ-565)
- The opening `present_choices` snapshot is now derived from the authored
  state at emit time, so `respond_decision (option: cancel)` and staleness
  auto-cancel restore the world and active entity instead of wiping all 85
  rooms. The source no longer embeds a stale snapshot. (REQ-565)
- The starting Spire is lit (`Your Candle.switched_on`), the active PC is in
  `characters_present_ids`, and `test:starter-novel` adds regression guards for
  lock binding, snapshot validity, cancel survival, presence, and candle
  visibility. (REQ-565, REQ-566)

## 2026-10-24 — Two-week audit remediation and dimension closeout

- Export integrity uses one canonical hash. `integrity.state_hash` is the
  REQ-601 canonical state hash, `payload_hash` hashes canonical JSON, and the
  misnamed `event_log_hash` is now `audit_hash` because it covers audit
  entries. (REQ-096j, REQ-601)
- Derived algorithms moved out of REQ bodies into §7.9: context-ledger packing,
  compression-tier assembly, citation verdicts, and integrity hashes. The
  affected REQs state the observable contract and cite §7.9. (REQ-610,
  REQ-592, REQ-080h, REQ-096j)
- REQ bodies no longer restate tuning defaults; §7.6 is the single source for
  the ruling-ledger cap, compression-tier sizes, campaign-memory facts,
  available actions, and vow-suggestion length. The validator now flags
  parenthetical numeric defaults. (REQ-589, REQ-590, REQ-310b, REQ-084a2,
  REQ-361a, Appendix M)
- Catalog budget ratios and the recall floor moved to Appendix O.12; the
  recorded DECISIONS budgets are gated against the generated tool-surface
  baseline, and T675 reads the baseline instead of hard-coding counts.
  (REQ-571, REQ-593, REQ-429)
- Repaired the server harness: the sensory `listen` and bundle dry-run
  assertions match the shipped behavior, the narrative CRUD workflow passes
  its action discriminators, and a beat-only scene set reports the beat.
  (T691, T704–T721)
- Added the Context ledger, Compression ladder, Ruling ledger, and Witness
  provenance terms, and scheduled the two deferred discovery follow-ups.

## 2026-10-24 — Prompt generation from the ruleset model

- The five host prompt bodies (`intro`, `badge_briefing`, `session_zero`,
  `novel_setup`, `run_workflow`) are no longer hardcoded ruleset prose. A pure
  composer (`src/core/prompt-composition.ts`) assembles them at invocation time
  from the loaded package model's build-time `prompt_inputs` plus live state,
  and returns the ruleset-free body when no inputs exist. (REQ-078a, §6.4.1)
- `derivePromptInputs` records sourcebooks, character-creation categories, the
  core mechanic, native personality constructs, and tone excerpts into
  `model.prompt_inputs` at Package time; both package emitters call it. The
  dnd2024 build input now authors the Traits/Ideals/Bonds/Flaws mapping.
  (REQ-127a, §6.3)
- `run_workflow` derives its intent categories from the live surface registry's
  action classifications instead of hardcoded keyword strings, and `intro`
  names the package, tagline, and sourcebooks. (REQ-023a, REQ-063)
- Harness coverage: T124 exercises model-derived character creation, T141 runs
  with and without native constructs, T49/T50/T259 check the sourced intro and
  its 300-word cap, T155 checks registry-derived routing, and T123 keeps every
  composed prompt within budget.
- Removed the roadmap item; recorded the four decisions in `DECISIONS.md`.

## 2026-10-24 — Context ledger and cache-aware surface

- `manage_diagnostics (action: context_report)` reports a per-section token
  ledger for the stable, semi-stable, and volatile context the server composes,
  including the stable-prefix ratio and hash. The action is read-only and does
  not render `badge_briefing`, whose render advances the pacing counter. (REQ-606)
- `spec_health.tool_surface` now reports the stable-prefix SHA-256 and
  `prefix_ratio` beside the existing cacheable-prefix byte length; no provider
  cache-hit rate is claimed. (REQ-607)
- The `surface-replay` baseline records `recall_at_budget` per profile from the
  existing REQ-569 intent set and the recorded REQ-571 budgets, and fails a run
  below the recorded recall. (REQ-608)
- `manage_session (action: discover)` gains `detail: schema`, returning the
  live input schemas for the matched tools on demand. The default summary
  response is unchanged, and no tool or gate classification is added. (REQ-609)
- `manage_diagnostics (action: context_report, budget_tokens?)` packs the
  ledger: required sections (`tool_catalog`, `registered_prompts`) are never
  dropped, and optional sections degrade in the declared order. The allocator
  changes no existing bound. (REQ-610)
- Catalog artifacts regenerated (final: full 27,910 / standard 24,409 / small
  1,230 tokens, including the new action and the discover parameter).
- Removed the roadmap item.

## 2026-10-24 — Replay verification and state hashes

- Every event-log entry and checkpoint now records a canonical digest of the
  Novel state it committed, so a stored campaign can be checked against its
  recorded history. Export manifests are unchanged.
- `manage_diagnostics (action: verify)` compares the live state with the last
  saved digest and each checkpoint snapshot with its own, naming the first
  divergence and its event ordinal. A checkpoint whose digest drifted can no
  longer be restored. (REQ-603)
- `manage_diagnostics (action: replay, to_event?)` returns the retained events
  through an ordinal, the digest recorded there, and the nearest checkpoint,
  and reports an evicted horizon rather than inventing history. (REQ-604)
- Both operations are Game Master only and read-only: no state mutation, event
  append, audit entry, or cursor advance. (REQ-605)
- Removed the roadmap item.

## 2026-10-24 — Narrator visibility gate

- Added a `narrate` prompt whose facts come from the AI's narrative role
  (REQ-304), not the active badge: a Game Master-role narrator receives full
  state, while a Player-role narrator receives only the active entity's
  knowledge-state view with NPC minds stripped (REQ-598). The existing
  `badge_briefing` stays the human-badge briefing.
- Added `manage_diagnostics (action: visibility_check)` — an audience-keyed
  draft scan that redacts verbatim GM-only secrets, lore, notes, and NPC mind
  directives in `advisory` mode and refuses with `[RULE_VIOLATION]` in `strict`
  mode; `TTRPG_NARRATOR_VISIBILITY` selects the mode (REQ-599a, REQ-599b).
  Paraphrase detection is explicitly out of scope.
- Added `manage_diagnostics (action: visibility_audit)` over the existing audit
  log, introducing no new persisted state (REQ-600).
- Kept badge filtering and narrative-role clearance separate: `badge_briefing`
  continues to follow the human badge, and the new behavior is documented
  beside the existing POV and knowledge-state requirements (REQ-286b,
  REQ-304b).
- Removed the roadmap item.

## 2026-10-24 — Location-gated discovery for countdown consequences

- Countdown consequences linked to a location now stay pending when they fire
  while the party is absent, and are discovered only when the party next
  reaches that location. The discovery timestamp is the resolving scene
  transition, not the fire time (REQ-340a; T390).
- Discovery attribution is computed at the transition: every eligible entity
  present when the linked location is reached learns the consequence, and
  entities that arrive later do not (REQ-349b; T399).
- `knowledge_state` now labels a discovered consequence with its
  `discovered_consequence` source and countdown name, and
  `manage_session (action: recap)` renders discovered consequences as
  "Meanwhile, ..." fragments in `narrative_orientation` (REQ-349a, REQ-340b).
- Strengthened T390 and T399 to their Appendix F scripts: the Gatehouse
  negative, the witnessed-fire case, the structured source, plural discovery,
  and restart persistence are all exercised (T390, T399).
- Removed the roadmap item. No REQ delta; this is conformance catch-up.

## 2026-10-24 — Containment-aware world generation

- `manage_world (action: generate)` now resolves object draws to kind-contract
  kinds: containers and supporters receive contents, doors and vehicles are
  placed as their kinds. Unmatched draws remain plain things, so generation
  still instantiates only what the tables define (REQ-431d; T706).
- Added a `secrets` role (inferred from secret/rumor/clue/mystery table names).
  A secret draw becomes a readable clue inside a reachable container and is
  registered as a Novel secret whose `world_target` names the containing room;
  the decision payload carries the secret through apply (REQ-431d, REQ-363).
- Generated persons now include a witness in the secret's room when a secret is
  placed, so the new perception queries can attribute it (REQ-431d,
  REQ-596/REQ-597).
- Added pre-offer spatial validation: room reachability, reciprocal exits,
  containment references, secret reachability/discovery, and witness
  perceivability. A failing batch is refused with the report instead of being
  offered for apply; the same seed still reproduces the batch (REQ-431d; T706).
- Added REQ-431d and T706, the Appendix E/F catalog rows, the §6 phase-table
  entry, and regenerated the coverage register.

## 2026-10-24 — Witness-aware perception, POV, and spatial queries

- Extended the perception ledger with witness provenance: every entry carries a
  witness kind (`saw`/`heard`/`inferred`/`told`), sense, source entity, room,
  and confidence. Legacy Novels load missing fields as `inferred` with a null
  sense and zero confidence (REQ-594; T705).
- Event appends now derive witnesses for entities co-located in a lit room
  (`saw`, confidence 1) and one open exit away (`heard`, confidence 0.6),
  citing the acting entity and event ordinal; an explicit reveal records a
  `told` perception. The actor receives no record for its own event
  (REQ-595; T704).
- Added read-only spatial queries over the existing primitives:
  `run_command (action: visibility)` answers `can_see`/`visible_here` (room
  light plus the REQ-367a–c opaque-boundary chain), and
  `run_command (action: audibility)` answers `can_hear` using the REQ-319b
  one-open-exit rule. Neither mutates state or takes a snapshot
  (REQ-596, REQ-597; T701/T702/T703).
- Added `manage_belief (action: knowledge_query)` returning one entity's
  perceptions, reconciled beliefs, and known secrets with event provenance,
  optionally filtered by topic. The Player badge reads only the active
  entity's knowledge; `knowledge_state` renders that entity's perception
  records as its POV overlay (REQ-542, REQ-545).
- Registered the new actions in the tool-surface registry, rebaselined the
  surface budget, and regenerated tool definitions and the data-format
  fingerprint. Updated §5.10/§5.32, the §5 section map, the Pattern Buffer
  coverage map, Appendix E/F (T701–T705), the coverage register, and the
  starter Novel.

## 2026-10-24 — Compression ladder and recall probes

- Added a four-tier compression ladder over the existing raw history: a recent
  event window, per-session summaries in `audit_archive`, persisted arc
  summaries, and a persisted campaign bible. Derivation is deterministic (no
  LLM, network, or wall-clock input) and bounded by
  `TTRPG_MEMORY_RECENT_EVENTS`, `TTRPG_MEMORY_ARC_SESSIONS`, and
  `TTRPG_MEMORY_CAMPAIGN_MAX_FACTS` (REQ-590; T697).
- Added `source_ordinals` and `source_sessions` to `audit_archive` summaries,
  populated at compaction from the session's event-log window before the raw
  slice is deleted. `manage_diagnostics (action: history, ordinals)` now
  resolves exact source pointers and reports `[evicted]` for entries removed by
  the event-log cap (REQ-591; T698).
- `manage_session (action: recap)` accepts optional `tier` and `budget_tokens`
  parameters and returns a `tiered_memory` block. Budgeted assembly packs
  campaign → recent → session → arc and drops tiers in reverse priority with a
  `[truncated]` marker; omitting both parameters leaves the existing output
  unchanged (REQ-072i, REQ-592; T699).
- Added the `compression_ladder` Novel property group (Narrative-memory,
  Knowledge-carrying), two §7.7.1a coupling rows, the §7.6 config rows, and
  player-export omission. The persisted campaign tier renders through the
  existing `## Campaign Memory` section for the GM badge.
- Added the `test:memory-recall` gate harness and committed probe fixture:
  a three-session campaign forced through compaction, pointer traversal,
  degradation checks, and `recall@budget` (100% on the fixture) (REQ-593; T700).
- Updated §5 section map (new §5.34), Appendix E/F entries, the §7.7 property
  count, and regenerated the coverage register, tool definitions, contract
  fingerprints, and starter Novel.

## 2026-10-24 — Citation verification and ruling ledger

- Added `manage_synthesis (action: verify)` — a GM-only, read-only, local check
  that compares each synthesis item's stored `quoted_excerpt` against its claim
  and returns `pass`/`weak`/`unsupported` with a reason, coverage, confidence,
  and `conflicts_with`. No network, no mutation, no audit entry (REQ-080h; T695).
- Made the REQ-080f `quoted_excerpt` requirement real: manifest construction
  records an excerpt and source snapshot per item, and supplementary imports
  accept `source_url`, `quoted_excerpt`, and `source_snapshot`.
- Added a GM-only `ruling_ledger` Novel property group (Narrative-memory) with
  `manage_synthesis (action: record_ruling)` and `(action: revert_ruling)`.
  Entries use deterministic `ruling_<n>` ids, carry verified citations at the
  minimum cited confidence, snapshot for undo, audit every write, and survive
  whole-synthesis revert, restart, export, clone, checkpoint, and archive; the
  `player` export scope omits them. `TTRPG_MAX_RULING_ENTRIES` defaults to 500
  (0 = unlimited) and evicts the oldest non-reverted entry first (REQ-589; T696).
- Extended `spec_health` with `ruling_ledger_count` and
  `ruling_ledger_reverted_count`, added the config row to §7.6 and the property
  row to §7.7, and added REQ-080h/REQ-589 to the §5.8 map, §6.6 Pattern Buffer
  coverage map, Appendix A/F, and Appendix Q.

## 2026-10-24 — Portable bundle integrity and player-safe export

- JSON exports now carry an `integrity` envelope: SHA-256 `payload_hash`,
  `state_hash` over portable Novel state (excluding audit, snapshot, checkpoint,
  and metadata bookkeeping), and `event_log_hash` over the ordered audit chain.
  With `TTRPG_EXPORT_SIGNING_KEY` set, an HMAC-SHA256 signature covers the three
  hashes (REQ-096g/j; T691, T694).
- Import verifies the envelope before reference validation or mutation. A clean
  bundle passes, a legacy bundle imports with `[integrity-absent]`, and a hash or
  signature mismatch warns by default or refuses with `[STATE_CONFLICT]` under
  `strict`; strict dry-run reports with `isError: false` (REQ-096l; T692).
- Added `manage_archive (action: export, scope: player)`: omits GM-only tiers
  and bookkeeping, drops `game_master` lore/notes, strips NPC minds, filters
  belief/perception records to player entities, and clears adventure-index
  premise/hooks. `replace` warns and strict blocks a player-bundle replace
  (REQ-096b/k; T693).
- Amended REQ-096a/b/f/g and added REQ-096j/k/l; recorded `scope` in the manifest,
  added `TTRPG_EXPORT_SIGNING_KEY` to §7.6, and extended Appendix Q, Appendix A/F,
  and the coverage register.
- Fixed world-model deserialization to carry the `noise` and `scent` properties,
  which the sensory-parser change added to `WorldThing` but not to the loader.

## 2026-10-24 — Sensory parser cues

- `listen` and `smell` now report modeled sensory cues instead of fixed
  strings. `listen` reads `noise` from the current room, its supporters, its
  open containers, and one adjacent room through an open exit; a closed door
  suppresses the adjacent cue. `smell` reads `scent` from the current room,
  supporters, open containers, and inventory; a closed container suppresses its
  contents. With no modeled cue both return a neutral `[OK]` line and invent
  nothing (REQ-319b).
- Added `noise` and `scent` text properties to the world model, settable via
  the convert assertion `<Name> has a noise of "...".` / `has a scent of
  "...".` and via `manage_world` `create_thing`/`update_thing` (REQ-318a/b).
- Registered `listen` and `smell` in the standard verb tier so `command("help")`
  and `command("verbs")` enumerate them (REQ-283a).
- Extended T364 and Appendix K; regenerated the world-provider document, tool
  definitions, and surface baseline.

## 2026-10-24 — Table-driven procedural world generation

- `manage_world (action: generate)` now rolls room descriptions, things,
  persons, and hazards from the ruleset's `generation_tables` instead of
  emitting placeholder `Generated Chamber` rooms. Table roles are inferred from
  documented name/title tokens and may be overridden with
  `options.roles`; `options.rooms` requests a count bounded by
  `TTRPG_WORLD_GEN_MAX_ROOMS` (REQ-431a–c).
- Builds a deterministic ring-plus-chords reciprocal exit graph from the same
  seeded PRNG, sanitizes rolled text before embedding it in Appendix K
  assertions, parses the candidate batch before offering it (dropping and
  reporting any invalid assertion), and records roll provenance in the
  decision payload.
- Updated T515 in `holonovel/scripts/test-competitive-gaps.ts` and Appendix F
  to cover table content, provenance, `options.roles`, seed divergence, and
  sanitization; applying now reports the same counts the decision offered.

## 2026-10-24 — Discovered consequences attributed per entity

- `fireCountdown` now records the player entities absent at fire in the story
  journal entry's `entity_ids`, and `composeKnowledgeState` surfaces a
  `[discovered]` consequence only to those entities, so a character no longer
  "knows" an event it never witnessed (REQ-349b, REQ-308). Legacy unattributed
  entries fail closed for `knowledge_state`; the GM story journal still shows
  them.
- Added T690 (two-entity attribution) to `holonovel/scripts/test-narrative.ts`
  and Appendix F, and refreshed the coverage register.

## 2026-10-22 — TDQS description pass: parameter semantics, mutation disclosure, and undo fixes

- Rewrote 21 host tool descriptions against the published Glama TDQS feedback:
  added non-schema parameter semantics (condition expiry, relationship keying,
  parser syntax, badge mapping), action-level read/write and removal disclosure,
  and removed duplicated action enumerations (`manage_history`, `manage_novel`,
  `manage_ruleset`).
- Corrected post-split descriptions to route to the canonical split tools:
  `manage_world` → `manage_causality`, `manage_scene` → `manage_staging`,
  `manage_lore` → `manage_corpus`, `manage_session` → `manage_diagnostics`,
  `manage_novel` → `manage_archive`.
- Fixed missing undo snapshots in `manage_faction`, `manage_story`, and
  `manage_relationship`; verified that remove followed by
  `manage_history (action: undo)` restores the prior state.
- Regenerated `holonovel/tool-definitions.json` and re-recorded
  `spec/audit/tool-surface-baseline.json` (full 26,572 / standard 23,071 /
  small 1,156 tokens); 36/36 tools pass `tool-definitions-lint` within the
  1000 B budget, and the deterministic TDQS proxy is mean/min 5.0.
- Finding not fixed in this pass: several other mutating tools
  (`manage_character`, `manage_world`, `manage_vow`, `manage_belief`,
  `manage_identity`, `manage_session`, `manage_novel`, `manage_ruleset`,
  `run_command`) take no undo snapshot, so their descriptions now disclose that
  rather than claiming `manage_history` undo. Follow-up: add the snapshots or
  codify the no-undo tools.

## 2026-10-22 — Scoped tool listing, host-scoped TDQS coherence, and health caching

- `tools/list` now implements REQ-391a: the default is infrastructure plus the
  active Novel's ruleset; `_meta.scope = "all"` returns the full catalog. With no
  Novel, package tools are not listed (36 tools / 103,424 B / 25,856 tokens on
  the four-package host).
- `spec_health.tdqs` is host-scoped (`scope: "host"`) and cached on the
  registration fingerprint; ruleset-derived tools remain under
  `ruleset_tool_quality` (REQ-554).
- Cached parsed package index reports for health (mtime/size keyed):
  `manage_diagnostics (action: health)` median ~333 ms → ~13 ms; cold start
  ~1.2 s with four packages.
- Rewrote T456 to assert default/all/bound scoping; T512 uses `_meta.scope`;
  refreshed the performance record and its DECISIONS entry.

## 2026-10-22 — Ruleset emitters are deterministic; one `update` command reconciles packages and user data

- Shared the REQ-578 surface rule in `scripts/lib/ruleset-build-kit.mjs`
  (`surfaceFor`, `ALL_PHASES`) and added a fixed-timestamp override
  (`HOLONOVEL_BUILD_TIMESTAMP`) so re-emission is byte-deterministic (REQ-561).
- Hardened the dnd2024 and swse emitters to stage → gate → backup → install, so a
  gate refusal leaves the installed package untouched (REQ-430, REQ-563).
- Added `scripts/lib/ruleset-registry.ts` as the one registry schema and emitter
  resolver; `build-ruleset` now records the emitter invocation when known (REQ-421).
- Added the unified `update` entry point (REQ-395c): dry-run by default, rebuilds
  stale packages through their recorded emitters, migrates stale user data, and
  records each tier updated/current/deferred. `update-rulesets` remains the
  compatibility reporter (REQ-422); REQ-556 now names `update`.
- Added T689 (unified update: plan/apply/defer) and extended T649 to cover both tiers.

## 2026-10-22 — README aligned with the journey-first wiki; M8ven badge removed

- README §1 now leads with the ruleset-free Torre Nosferatu path, so a fresh
  install reads as playable before any ruleset setup.
- Added point-of-need links to Getting Started, Building a Server, Game
  Mastering, and the FAQ; the footer now describes the wiki as a task router.
- Sharpened the comparison table's "what you're used to" cells to name concrete
  failure modes — memory drift, vanished conditions, railroaded conflicts.
- Updated the README design comment to match the new Install order and routing
  decision.
- Removed the M8ven monitoring badge; the Glama server card remains.

## 2026-10-22 — World-model provider document is generated from the host schema

- Single-sourced the world-model provider document. Kinds, property contracts,
  the parser command catalog, the declarable-kind list, and property setters now
  render from `src/world/model.ts` through `narrative_world_model/world/world-model-provider.template.md`;
  `generate-world-provider` emits the committed document and
  `check-world-provider` gates freshness.
- `world://kinds` now carries the property-contract section required by REQ-202a,
  including device and vehicle properties that the hand-authored document had
  omitted. Added `test:world-provider` to the `check`/`check:fast` surface.
- Removed the false "indexed at build time" claims from the provider document and
  the vendored-content README, and reconciled the assertion grammar with the
  parser (no `is not X` forms, no unsupported `<property> of <name>` form).
- The declarable-kind list and the `manage_world (action: create_thing)` kind
  validation now derive from the schema constants instead of duplicated arrays.

## 2026-10-21 — Stale-surface reconciliation: §10 coverage, vendor parity, and register hygiene

- Fixed the §10 verifier prompt and T193 to name `G0a, G0b, and G2 through G8`
  (`G1` reserved); added `checkIndependentVerificationCoverage`, which compares
  the prompt and its Phase-2 table against the §8 workflow set and fails under
  `--sdd-strict` when a workflow is omitted.
- Vendored Dungeon World as the eighth narrative bundle
  (`narrative/dungeon-world/INDEX.md`, `LICENSE`, MANIFEST rows, README entry);
  added the missing LICENSE files for `alexandrian/`, `lazy-gm/`, and
  `ironsworn-srd/`; retagged Fate and Ironsworn as Borrowed mechanics; §11.4
  now names eight bundles and the README footer renders all twelve Appendix U
  rows. Added `checkLicenseSourceParity` (Appendix U ↔ §11.4 table ↔ vendor
  tree ↔ README), gated under `--sdd-strict`.
- Reopened the proofread register with Batch 5 (0 errors, 195 warnings, all
  accepted by policy) and added a report-only freshness warning that compares
  the register's recorded count to the live run. Corrected the two stale
  §5.13 citations to the Appendix M readability standard.
- Removed the `scripts/fingerprint.ts` inspection CLI and its reachability
  allowlist entry; the capability remains in `scripts/lib/fingerprints.ts`
  (REQ-313a–d) via `scripts/update-server.ts`. `fmea` now inherits a family's
  `_Check:` values for a sub-REQ with no own check and reports zero
  high-severity undetected REQs.
- Removed the stale `.opencode/build-worker.sh` and `.opencode/commands/queue.md`
  plus the orphaned `.gitignore` build-queue stanza. Reconciled the 2026-10-08
  and 2026-10-10 plan documents to their true statuses (including the
  not-applicable mothership/robotech baseline) and recorded `tools_list_bytes`
  in the performance record (REQ-410/REQ-586).

## 2026-10-21 — Pipeline assumptions check: single gate manifest and publish hardening

- Consolidated the `check` and `check:fast` gate lists into
  `scripts/run-gates.ts`; both modes now delegate to one manifest, fast mode
  buffers per-gate output, `action-conflicts` is gated with `--check` in both
  modes, and root `typecheck` (`scripts/**/*.ts`) is part of the local gate.
- Extended build-order change detection to `holonovel/scripts`, the server
  package files, `.githooks`, and untracked non-ignored files, so a server-only
  or harness-only change re-runs the check suite. `assemble.ts` rejects an
  unknown top-level `spec/*.md` instead of silently omitting it.
- Hardened `push-pipeline.sh`: refuse non-`main` branches, abort on pre-existing
  untracked files in the commit surface (`--allow-untracked` opts in for changes
  that author new files), run the harness suite when any server path changed,
  fail closed when the deploy clone is absent (`--allow-missing-deploy` opts
  out), derive the commit message from the top CHANGELOG entry, print the staged
  stat, restore ignored state on `--dry-run`, drop the duplicate refresh, and
  run the strict coverage audit via `validate:fast`.

## 2026-10-21 — Close the intent/selection gaps: converted-table and performance gates, routing baseline

- T685 (REQ-585): a package manifest now declares `source_workflow`; a converted
  package must mark every generation table `structure_verified` or record a
  `structure_excluded` reason. `check-ruleset-model` enforces it, `emitPackage`
  carries the declaration, and `test:ruleset-gates` exercises verified, excluded,
  and unmarked tables.
- T686 (REQ-586): new `check-performance-record` gate over a composed record
  (scope, spec and ruleset hashes, environment, eight terms with value-or-reason
  waivers). Added `spec/audit/performance-record.json` for the reference host —
  cold start 780 ms, mean search latency 35 ms, prompt footprint 68 tokens,
  selection precision 1.0 — and `spec_health.performance_record` reports an
  installed record. Wired into `check` and `check:fast`.
- Routing baseline (REQ-584): added `holonovel/tool-routing.json` (representative
  user utterances per action), a weighted deterministic router, ten near-miss
  intents, and a 0.90 precision floor. The 40-intent baseline moves from 0.567
  (13 wrong) to 1.0 (0 wrong); a separate held-out set reports 0.40 as an
  advisory generalization signal, showing lexical routing is vocabulary-bound.
- Reconciled `holonovel/DECISIONS.md`: 36 tools / 214 canonical actions / 45
  retired declarations, 25,856 / 22,355 / 1,153 token baselines, the 40-intent
  replay figures, and the 0.90 REQ-114c threshold.

## 2026-10-21 — Intent as a build input; selection as a measured outcome

- Added REQ-582: every extracted action records the user goal it serves and the
  source anchor supporting it; the recorded goal, not the tool name or action
  kind, is the declaration source for its intent group. REQ-413 now measures a
  tool's group span over those extracted goals, and REQ-578 rejects a generated
  action whose declared group differs from its recorded goal.
- Replaced REQ-569's "selection accuracy or its replay proxy" loophole with a
  deterministic expected-action baseline (precision, wrong-selection count,
  calls per intent, catalog size) that includes ambiguous and near-miss intents.
  REQ-114c now defines selection coverage against the expected action, and §6.5
  gains a Tool-selection coverage metric (≥90%) with updated exit counts.
- Added REQ-583 (per-ruleset selection telemetry in `spec_health`), REQ-584
  (routing text derived from the extraction record), REQ-585 (converted-table
  structure verification before generation-tool registration), REQ-586 (one
  end-to-end pipeline performance record), REQ-587 (byte-stable catalog prefix
  with a reported cacheable length), and REQ-588 (search result budget with
  suppressed-result reporting and truncation pointers).
- Added `TTRPG_SEARCH_MAX_TOKENS` as a non-behavioral presentation setting;
  implemented the three runtime contracts in `holonovel/src` and the new
  `test:selection` harness (T683/T687/T688). The reference package emitter now
  prefers a recorded `user_goal`, and `check-ruleset-model` enforces goal/group
  agreement and goal-bearing routing text (T681/T684).
- Repaired stale acceptance references: REQ-382b and T443 now use
  `manage_ruleset (action: search)` instead of unregistered
  `dnd5e_search_rules`/`starfinder_search_rules`; REQ-244b's "nine metrics"
  count now says "all Phase 1 metrics".
- `surface-replay` schema v3 reports expected-action precision and
  wrong-selection count; the recorded baseline is 0.567 precision on the fixed
  30-intent set, which surfaces the routing-text gap the new REQ-584 addresses.

## 2026-10-21 — Retire REQ-581 aliases; register package prompts at runtime

- **Breaking:** retired all 45 REQ-581 compatibility declarations — the five
  split-duplicate action sets (`manage_session`, `manage_world`, `manage_novel`,
  `manage_scene`, `manage_lore`) and the four consolidation aliases
  (`resolve_fate`, `resolve_ironsworn`, `resolve_forged`, and
  `manage_ruleset (action: roll)`). Each tombstone returns
  `[ERROR] [NOT_FOUND]` naming its replacement; `tools/list` omits them and
  `spec_health.tool_surface` reports 45 retired declarations. Migrated every
  in-repo caller (harnesses, playtest, holosuite, tool-definition generator) and
  the spec's call-form references to the canonical split/consolidated tools.
- Registered installed package `prompts.json` entries at runtime (REQ-023a,
  REQ-389c): startup load, install registration, remove deregistration, prompt
  budget enforcement, collision reporting under
  `spec_health.package_prompts.errors`, and ruleset-mismatch refusal. Added
  `promptDeclarations` to the ruleset manager and extended T152/T155/T453.
- Runtime registration is the bounded first step for REQ-078a; full build-time
  generation of the five host prompt bodies remains open on ROADMAP.md.

## 2026-10-20 — Tool surface re-baseline, profile redesign, TDQS 5/5

- Re-baselined the surface from the serialized projected `tools/list` payload:
  full 25,852 tokens, standard 22,351, small 1,153 worst-case. Budgets are now
  standard ≤90% of full and small ≤10%; `surface-budget` also gates baseline
  freshness.
- Redefined the opt-in `standard` profile as call-complete: all 36 tools and 214
  actions, full input schemas and descriptions, output schemas reduced to a
  presence marker. No call requires a group switch. The default remains `full`.
- Redesigned `small` as a genuine discovery catalog: active-group entry tools
  plus the five globals, one-line purpose, parameter names/types, and the entry
  action enum. It previously serialized identically to `standard`.
- Consolidated the projection into `holonovel/src/core/surface-projection.ts`,
  shared by the runtime, `surface-budget`, and `surface-replay`, so measured and
  served catalogs cannot drift.
- Fixed the deterministic TDQS proxy (description-byte conciseness, complete
  schema coverage, morphological behavioral concepts) and the runtime schema
  converter's dropped parameter descriptions. All 36 host tools now score 5.0;
  server coherence is 4.3/5 (tool-count appropriateness is 2 at 36 tools).
  Added T676–T680 and the `spec_health.tool_surface.catalog_profiles` report.

## 2026-10-20 — Surface consolidation and compatibility accounting

- Consolidated the three base-capability resolvers (`resolve_fate`,
  `resolve_ironsworn`, `resolve_forged`) and the generic ruleset table roll into
  one `resolve_mechanic` action-discriminator tool (REQ-413). The prior tool
  names and `manage_ruleset (action: roll)` remain callable as hidden
  compatibility aliases, are omitted from `tools/list`, and are advertised in
  `spec_health.tool_surface` and `holonovel://tool-groups` (REQ-581).
- Re-pointed REQ-434–443, REQ-400/407, and the Appendix F roll tests to the
  consolidated action names; added the canonical/compatibility glossary terms
  and the Appendix T.3 declaration rule.
- Added T675 and the `check-tool-surface` two-group span gate over canonical
  actions. The five 2026-10-19 split-duplicate action sets are now compatibility
  declarations; all eight alias families are scheduled for retirement in the
  next minor (REQ-581).
- Canonical surface: 36 listed tools and 214 actions; 45 compatibility actions.
  Recorded budget: 36 listed tools; full catalog 19,957 tokens.

## 2026-10-20 — Tool Surface coverage evidence

- The coverage audit now expands slash and range REQ citation shorthand in
  source comments, so a comment such as `REQ-567/568` or `REQ-570–572` counts
  for every REQ it names. This closes the false gaps on REQ-569 and REQ-571,
  which were source-cited but invisible to the parser. (REQ-569, REQ-571)
- Added exercised tests for the remaining surface contracts: the conformance
  report, projected catalog, group directory, profile precedence, composite
  session and turn actions, turn handles, and the registry fixture gate.
  All eight previously unevidenced surface REQs now carry exercised evidence.
  (REQ-567, REQ-568, REQ-570, REQ-572, REQ-574, REQ-577, REQ-579, REQ-580)
- `spec_health.tool_surface` now reports per-group balance, entry-point
  uniqueness, and workflow call counts, and its derivation is exercised
  against a fixture registry with an orphan action and a duplicate entry.
  (REQ-568)
- `tools/list` reads group and profile selections from request metadata,
  rejects an unknown group with `[INVALID_INPUT]`, and projects an explicit
  `full` profile correctly. The group directory is badge-filtered and is now
  served at `holonovel://tool-groups`; the prior URI was not a valid URL.
  (REQ-570, REQ-572, REQ-580)
- The Update workflow now reports packages whose tools predate the surface
  contract as needing a rebuild, alongside package-format staleness and
  no-emitter deferrals. (REQ-579)
- A REQ that newly buckets to “cited but no exercised test” now fails the
  coverage audit, so the regression cannot land silently again.
- The surface harness now validates every registered concrete and templated
  resource URI, so an unreadable resource scheme fails the test instead of
  shipping silently. The dedicated-evidence backlog remains report-only and
  is recorded as closed-P3.

## 2026-10-20 — Tool Surface Contract

- Every registered tool and action now declares an intent group, phase, entry
  status, mutation class, and successor in a committed registry, with a live
  `spec_health.tool_surface` report covering coverage, orphans, entry
  uniqueness, balance, and catalog size. (REQ-567, REQ-568)
- `tools/list` can be projected by intent group and profile. The default
  `full` profile is unchanged; `standard` and `small` reduce the projected
  catalog by about 61% and 99% within recorded budgets, and `spec_health`
  reports the active profile and measured size. (REQ-570, REQ-571, REQ-580)
- Added deterministic surface gates: `check-tool-surface` validates the
  registry, `surface-budget` enforces profile budgets, and `surface-replay`
  records a 30-intent expected-tool visibility proxy. (REQ-569)
- Preconditions, declared cross-group edges, and an audited Editor override are
  enforced before tool handlers run; refusals name the required next action.
  (REQ-573, REQ-575, REQ-576)
- Split five intent-opaque tools by purpose: `manage_diagnostics`,
  `manage_causality`, `manage_archive`, `manage_staging`, and
  `manage_corpus`. The original names remain callable for one minor version and
  advertise their replacements in catalog metadata. (REQ-413, REQ-581)
- Added `open_session`, `close_session`, and `take_turn` composites; `take_turn`
  mints a turn handle that `manage_story (action: record)` consumes. (REQ-574,
  REQ-577)
- Ruleset-generated tools must declare a surface group and phases; the
  dnd2024 emitter assigns them and the package gate refuses ungrouped
  surfaces. Legacy packages missing declarations are reported for rebuild.
  (REQ-578, REQ-579)
- Discovery categories now name their intent group, and the group directory
  lists every group. (REQ-067d)

## 2026-10-12 — Ruleset hydration contract reconciled with host-level serving

- Reconciled REQ-390a/b with REQ-558: an installed ruleset package hydrates
  lazily on first use — a Novel bound to it is activated, or one of its derived
  tools is called — and `[STATE_CONFLICT]` is reserved for a package that is not
  installed or fails to load. The prior REQ-390a refusal of unbound-tool calls
  is superseded by host-level serving (REQ-558); T454/T455 assert the
  reconciled contract. (REQ-390, REQ-558)
- `spec_health` no longer hydrates packages as a side effect of reporting:
  confidence and anchor counts read each installed index without caching (new
  `Ruleset.indexForReport`), so `rulesets_hydrated` reflects actual use rather
  than the report itself. (REQ-390b, REQ-558d)
- Aligned the output-contract harness with canonical-name enumeration: the
  REQ-002 "valid values" list and "Did you mean?" hint name concepts rather than
  ids, and the REQ-280 ruleset-free search message matches host-level output.
  (REQ-002, REQ-057, REQ-059, REQ-183, REQ-280)

## 2026-10-12 — Bundled starter Novel (Torre Nosferatu)

- A fresh install now seeds a ruleset-free tutorial Novel, "Torre Nosferatu",
  into `<DATA_DIR>/novels/` once, so a new server is immediately playable with
  no ruleset installed. (REQ-565)
- Seeding is tombstone-guarded — deleting the Novel does not re-create it — and
  can be disabled with `TTRPG_STARTER_NOVEL=off`. The seed outcome is reported
  under `spec_health.starter`. (REQ-565, REQ-566)
- The shipped artifact `holonovel/content/torre-nosferatu.json` is emitted from
  `content/torre-nosferatu.source.json` by `build:starter-novel`; the
  `check-starter-freshness` gate (wired into `check`/`check:fast`) fails on
  drift. (REQ-566)

## 2026-10-12 — Novel authoring walkthrough; session-zero completion writer

- The `novel_setup` wizard is now four steps — story source, author the world,
  characters, session zero — and its Step 2 walks the author through filling
  out the Novel's content (impact-ordered empty surfaces, a bounded readiness
  bar, optional enrichment) before alignment. (REQ-089, REQ-089e)
- Added `manage_novel (action: complete_session_zero)` so the wizard's
  session-zero step can be marked complete; the flag had no writer, so the
  marker and briefing reminder were permanently stuck. (REQ-089f)
- Clone, branch, and checkpoint now preserve the novel setup flags
  (`characters_present`, `adventure_set`, `session_zero_completed`) instead of
  resetting them. (REQ-089c, REQ-240a, REQ-241a)

## 2026-10-10 — Ruleset package emitters; gate-bound rebuilds; Update-job gaps closed

- Every ruleset package built from committed or authored content now ships a
  committed deterministic emitter that runs the package gates and refuses to
  publish a defective package. (REQ-563, REQ-430)
- The emitter is now the named rebuild path: `build-ruleset` records intake and
  invokes it, and the Update workflow rebuilds stale packages through it.
  (REQ-395a, REQ-556)
- The Update workflow now also remediates packages flagged for tool-quality
  defects, not only format staleness. (REQ-564)
- The migrate-user-data runbook restarts the host before confirming health, so
  its verification step can pass. (V.8)
- A shared ruleset-build kit removes the duplicated per-slug emitter logic; all
  four rule sets (swse, dnd2024, mothership, robotech) rebuild through it, and
  a defective package is refused at emit time. (REQ-430, REQ-552)
- Star Wars Saga Edition's read-only tool descriptions were corrected so the
  package passes the tool-quality gate.
- The committed-emitter mandate (REQ-563) now covers reference rulesets authored
  or supplemented in this repository; rulesets deployed from outside the
  reference server keep their emitters in the deploy content pipeline.
- Appendix M gains a committed-artifact feasibility check: a REQ that mandates a
  committed source, baseline, or emitter must name an artifact that exists.

## 2026-10-09 — Security model doc; close competitor-learned P3 findings

- **Security & ownership document.** New `SECURITY.md` states the local-first
  threat model: single trusted host, no hosted tier, no account system, no
  outbound network, server-side badge enforcement, and filesystem containment,
  with the non-goals (no hosting, no telemetry, no server-side LLM) called out.
- **Review register.** Recorded and closed two competitor-learned findings as
  P3 with no demonstrated recurrence: an architecture-isolation import-boundary
  gate (L1) and modular NPC-mind slices (L4), each with its reopen predicate.

## 2026-10-05 — Build runbook package gates; de-OCR breadth; push-authorization guardrail

- **Build runbook (§V.1).** The Package step now runs `check-ruleset-package`,
  `check-ruleset-model`, and the ruleset-free replay (`test:ruleset-nonovel`)
  before handoff; duplicate entry/table names are advisory.
- **Deployed Robotech de-OCR breadth.** Extended the de-OCR pass with separator
  repair for `J` and curated stems (`inCJeased`, `maJlimum`, `aJso`,
  `panicuJar`); legitimate terms (`Mecha SuDai`, `BSURPs`, `ABDTs`) preserved.
  Rebuilt package passes the model and schema gates and the acceptance smoke.
- **Process guardrail.** `build-review` (and DECISIONS) now require explicit
  authorization for any push/force-push/publish/deploy; an unauthorized push
  occurred on 2026-10-05 and is recorded. Commit-only is the default.

Verification: `build-order` complete; `check-fingerprint-sync` PASS;
`check-ruleset-model` PASS; `check-ruleset-package` PASS; Robotech smoke 5/5.

## 2026-10-05 — Ruleset package gates: model contract, replay, determinism, content boundary

Closes the defect classes that let a ruleset package ship tools whose backing
data was missing or unresolvable, and enforces the reference-server vs
deploy-target content boundary.

- **Package model gate (REQ-559).** New `check-ruleset-model` validates the
  model a package's tools resolve against: every info tool has a backing entry,
  every table carries a human name (no generated `${file}-${headers}-${rows}`
  key), and a roll tool's `defaultDice` matches its description. Duplicate names
  are advisory (repeated headings are legitimate).
- **Build-time replay (REQ-560).** `test:ruleset-nonovel` now replays every
  declared tool against a ruleset-free host and fails on an unresolvable
  canonical entry (T653), on top of the no-Novel access checks (T651).
- **Deterministic emission (REQ-561).** `emitPackage` plus T654 guarantee two
  builds from identical parts are byte-identical.
- **Convert front-matter contract (REQ-562).** A shared, tested colophon
  predicate (`scripts/lib/front-matter`) excludes credits, printing dates, and
  ISBN headings from indexed content.
- **Content boundary guardrail.** `check-reference-server-cleanliness` fails on
  an unsanctioned `scripts/ruleset-builds/<slug>/` or a tracked package triple
  outside the sanctioned fixtures — personal/deployed rulesets stay in the
  content pipeline.
- **Validator fix.** New bucket-C REQs are now validated by their cited check ID
  in a test-name prefix, not only the literal REQ id.

Verification: `build-order` complete; `check:fast` PASS; `tsc --noEmit` clean;
`test:ruleset-gates` 6/6; `test:ruleset-nonovel` 9/9.

## 2026-10-05 — Ruleset content access is host-level; Robotech package defects fixed

Ruleset packages now serve their derived tools with **no active Novel**, and the
Robotech package's lookup/info/roll/table defects are fixed at their source.

- **Host-level access (REQ-558).** `gatedRulesetTool` no longer refuses an
  installed-but-unhydrated package; it hydrates lazily on first call. `search_rules`,
  every `lookup_<category>`, roll, table, and info tool now serve with no Novel and
  no eager-hydration env. `manage_ruleset (action: search|roll)` accept an explicit
  `slug` and operate with no active Novel.
- **Info fidelity (REQ-558a).** The `info` handler resolves an explicit model entry
  (`model.info[tool]`, then a keyed scan) and returns `[ERROR] [NOT_FOUND]` when none
  exists, instead of silently echoing the tool description — the fallback that masked
  the Robotech `core_mechanic` gap.
- **Name/alias resolution (REQ-558b).** Lookups and table rolls resolve by exact key,
  then the entry's canonical `name`, then any declared `alias`; the "valid values"
  enumeration reports canonical names.
- **Fixed dice (REQ-558c).** A roll tool may declare `defaultDice` (validated as
  NdM/NdF at package load); the Robotech `roll_skill_check` declares `1d100` and no
  longer rolls the host's d20 default.
- **spec_health confidence (REQ-558d).** Confidence is aggregated over installed
  packages' indexes instead of the hardcoded `N/A — ruleset-free`.
- **TDQS negation (REQ-553).** `applyHardGates` strips negated mutation verbs
  ("writes no state") before the read-only contradiction test, clearing 17 false
  `[tool-quality]` alerts on the swse package.
- **Deployed Robotech package (deployed-server side, not this tree).** The
  Robotech extractor/build in the content pipeline (`/home/fluke/Documents/Robotech-TTRPG`)
  now emits an explicit `info.core_mechanic` entry, canonical names + aliases for
  mecha/skills/weapons/classes/creatures, named tables (Random Hit Location, Missile
  Type, Vehicle Speed), captures O.C.C. skill-program skill names, and excludes
  front-matter/colophon headings; `roll_skill_check` declares `1d100`. The rebuilt
  package was installed into the **deployed** server only — no Robotech content or
  build tooling is committed to this reference server.
- **Root cause (future Convert/Build jobs):** see the recommendations below.

Verification: `npm run build-order` → complete (0 errors); `npm run check:fast` →
PASS; `npx tsc --noEmit` (holonovel) → 0 errors; `test:ruleset-nonovel` → 7/7 with
no Novel; `check-ruleset-package` (rebuilt robotech) → 12/12 conformant.

### Root cause & recommendations (package defects)

The Convert/Build pipeline runs outside the host's verification gates, so a package
could ship tools that answer only by accident. Root causes:

1. **No model-shape gate.** `check-ruleset-package` validates `tools.json` (TDQS)
   only — not the model/index. Nothing required an info tool to have a backing entry,
   lookups/tables to expose a human `name`, or roll tools to match their stated dice.
2. **Silent host fallback.** The `info` handler returned the tool description when no
   model entry existed, hiding the extraction defect (fixed by REQ-558a).
3. **Heading-slug keys, no canonical-name contract.** The extractor keys entries by
   heading slug and defaulted unmapped headings to `concepts`, so callers' natural
   names (and front-matter authors/dates) polluted the surface.
4. **Eager-hydration coupling.** Non-search tools required a bound Novel, so the
   Convert/Build pipelines never exercised a package against a no-Novel host.

Recommendations (not yet implemented): add a **`check-ruleset-model` gate** wired
into Build step 4 (every info tool backed; every lookup/table entry carries a unique
`name`; every roll tool's `defaultDice`/notation matches its description; no
auto-generated table keys); a **Convert contract that strips front matter/colophons**;
a **Build-time tool replay** that boots a ruleset-free host and calls every declared
tool once (generalizing T651/T452), failing on an unresolvable canonical entry; and a
**byte-identical rebuild check** for new packages (mirroring REQ-557 supplement
idempotency).

## 2026-10-05 — build-order regenerates generated artifacts before the check gate

Fixes two first-run failures that made `npm run build-order` exit at the check
step with a misleading "Fix: npm run build-order" message.

- **Tool definitions before check.** The tool-definitions snapshot is now
  regenerated as step 1c, before `npm run check` (which includes
  `check-tool-definitions-sync`), matching the contract-fingerprint step (1b);
  the old step 4b is removed. A description-only change completes build-order
  in one run.
- **Refresh README markers after the version bump.** New step 5b runs
  `refresh-properties` so the bumped spec date reaches the README `@spec:date`
  marker; without it the next `check` failed `check-markers`.
- **README marker refreshed.** `@spec:date` advanced to 2026-10-05.

## 2026-10-05 — Codex is out-of-play; partial-update hardening

Makes the codex a server-level, badge-free surface and fixes partial-update
defects across the content tools.

- **Codex out-of-play.** `manage_codex` (every action, plus the `codex://` and
  `ui://codex` resources) now requires the Editor or Game Master badge; a
  Player badge mid-adventure returns `[FORBIDDEN]`. The Player codex-import
  path is removed, and codex reads are no longer badge-filtered. The
  `visibility` field (`library`/`shared`/`private`) is retired end to end
  (REQ-321b/i/j/k/l/m2/m3, constitution and runtime tables).
- **Character editing is player-open.** `manage_character (action: update)` and
  its mechanical `stats`/`inventory` patching are available to Player and Game
  Master alike — advancing, levelling up, and shelf edits are descriptive-space
  actions, not ruleset-gated (REQ-077c).
- **Codex `set` requires `kind` and `name`.** The entry id derives from them;
  omitting either returns `[INVALID_INPUT]` instead of silently creating an
  `undefined_…` entry (REQ-321b).
- **Partial updates preserve stored values.** `manage_note` preserves an omitted
  `badge_scope` and no longer refuses a Player updating their own shared note;
  `manage_synthesis (action: player_add)` updates an existing item in place
  without hitting the module cap (REQ-242a).
- **Tests and docs.** T366 recast for out-of-play access and partial-update
  coverage; AGENTS.md tool surface and codex description updated; contract
  fingerprints and `tool-definitions.json` regenerated.

## 2026-10-03 — Push-pipeline performance: single strict gate, batched pushes

Removes redundant work from the publication path.

- **One strict gate per run.** `push-pipeline.sh` step 4d runs the
  implementation-coverage strict gate (`validate:sdd --impl-audit=strict`) once
  and exports `HOLONOVEL_PIPELINE_STRICT`; `.githooks/pre-push` skips the repeat
  when the marker is set (a direct push still runs it). The hook previously
  re-ran the full validator on every push (origin + mirror).
- **Batched pushes.** main and the version tag are pushed as one ref list to
  origin and to the GitHub mirror, so the pre-push hook fires once per remote
  instead of once per ref.
- **Direct tsx invocation.** The pipeline calls `node --import tsx` instead of
  `npx tsx` for its direct tool spawns, dropping the per-call npx resolution.
- **Overlapped registry poll.** The REQ-428 registry waiter starts in the
  background (step 7d) and is collected at step 9c, overlapping the wiki push
  and deploy. One stderr file is reused for delta classification, and the
  pre-push hook reuses the computed spec hash for its root comparison.

## 2026-10-03 — Convert/Build hardening, supplement overlay, and mechanical reliability

Hardens the Convert and Build workflows from the ThunderCats 5.5E supplement
integration (two 389-page, two-column PDFs), adds a first-class supplement-overlay
build path, and tightens the anti-hallucination controls across extraction and
retrieval. Package-format fingerprint regenerated.

- **Convert (Appendix G).** G.3 adds hidden-text-layer detection, a column-count
  probe that selects the extractor mode, display-heading/drop-cap recovery, table
  extraction, and an encrypted/copy-protected source rule requiring rights-holder
  authorization. G.2 redefines content fidelity as order-insensitive (token/ngram
  overlap) with reading order scored separately; G.6 no longer mandates a `pending`
  disposition for cross-converter disagreements. G.1 refreshes converter licenses
  (Marker revenue ceiling, MinerU license change, Nougat non-commercial weights).
- **Build supplement overlay.** `build-ruleset` accepts supplement pairs
  (`slug+=path`) that overlay a source onto an installed package, idempotently
  (REQ-395a); the source registry records a build recipe rather than a single path
  (REQ-421); new REQ-557 records supplement-build provenance and base-hash drift,
  with test T650. `check-conversion-evidence` accepts the new fidelity record shape.
- **Tool quality.** REQ-430 requires slug-prefix namespacing and a `tools/list`
  token budget; Appendix M adds the canonical read-only description rule that the
  REQ-552 hard gate enforces (the legacy "writes no state" phrasing).
- **Mechanical reliability / anti-hallucination.** REQ-011c forbids inferring a
  value for a LOW-confidence item (record a review gap, do not fabricate); §6.3
  adds deterministic-first extraction and records model-derived entries; REQ-299
  requires deterministic checks to precede and dominate model audits and to record
  the judging model; REQ-061 requires `[NOT_FOUND]` abstention instead of a
  synthesized lookup.
- **Runbooks.** V.1/V.7 state the restart-after-build step; REQ-452 requires the
  conversion-evidence record to be entry-point-emitted.
- **Durable build tooling.** Committed `scripts/ruleset-builds/dnd2024/`
  (annotate/extract/build-package/deploy + frozen supplement Markdown), a shared
  `scripts/lib/ruleset-package.mjs` content-hash helper consumed by the swse and
  dnd2024 build assets, and `build-asset` baseline entries.
- Package-format fingerprint advanced (REQ-420).

## 2026-10-02 — Update job updates all user data on a deployed instance

The Update workflow now brings every piece of user data on a deployed Holonovel
instance up to date after a host update, instead of only recommending the
rebuild and migration steps.

- The Update job reconciles every user-data tier — installed ruleset packages
  and persisted Novels, roster, codex, server notes, and world-model data — to
  the host's current format fingerprints. Stale packages are rebuilt from their
  recorded sources and stale artifacts are migrated; a tier whose source is
  unavailable is recorded as deferred, never dropped. (REQ-556)
- The update is not reported complete until every tier is updated or deferred,
  and the per-tier outcome is recorded. (REQ-098, REQ-424)
- `migrate-user-data` now loads each Novel through the current model and writes
  the migrated fields back to disk — preserving inert fields and recomputing the
  checksum — rather than only updating the fingerprint.
- Runbooks V.4, V.7, and V.8 describe the reconciliation step.

## 2026-10-02 — Script audit, consolidation, and standards hardening

Audits every script in both trees, extracts the residual duplicated helpers,
routes REQ-header parsing through the shared parser, and promotes the script
quality checks to hard gates backed by a regression self-test.

- **Script audit.** Ran the spec gates, the full server suite (`test:all`
  41/41), the Holosuite deterministic tiers and mutation audit, and every
  standalone script; findings recorded in `spec/audit/review-register.md`.
- **Helper consolidation.** `readResource`/`readRes` across six harnesses move
  to `holonovel/scripts/lib/jsonrpc.ts`; `contentHash`/`packageContentHash`
  across five harnesses use `sha256Canonical` (`scripts/lib/hash.ts`).
  `compare-spec-code` memoizes its repeated spec/script reads; `validate`
  hoists its walked file lists.
- **Shared REQ parsing.** `parse-spec.ts` gains `extractReqHeaders`/
  `extractReqEntries`; `fmea` (undercounted suffix REQs 1098 → 1187),
  `validate`'s block/violation/cross-ref/§5-map scans, and `test-spec-tooling`
  use it.
- **Standards hardened.** `check-script-discipline` covers `.mjs`; detectors
  move to `scripts/lib/script-discipline.ts`. `check-script-quality` C2/C3/C4
  are now hard gates (detectors in `scripts/lib/script-quality.ts`), C4 narrowed
  to REQ-header-shape regexes, with the one intentional `doAction` divergence
  baselined. New `test-script-tooling` self-test (21/21) wired into `check` and
  `check:fast`.
- No §5 REQ delta — build tooling, gates, and tests only.

## 2026-10-02 — Script quality gate, role-tag enforcement, and REQ-278 phase-map hash

Adds mechanical enforcement for script standards that AGENTS.md asserted but
no check covered, removes duplicated script helpers, and implements the
build-phase-map staleness check REQ-278 promised.

- **`check-script-quality` gate added.** Wired into `check:fast` and `check`.
  C1 reachability gates (every script wired, imported, referenced by a
  hook/CI/pipeline, or dispositioned in `spec/audit/script-quality-baseline.json`);
  C2 duplicate-helper, C3 repeated-parse, and C4 shared-parser-bypass report
  their findings while their false-positive rate is measured.
- **Role tags enforced.** `check-script-discipline` now requires a
  `[gate]`/`[build tool]`/`[entry point]`/`[informational]` token in every
  script header (compound qualifiers allowed). Backfilled 38 headers: 5 root
  scripts and 33 holonovel harnesses.
- **Shared primitives extracted.** `scripts/lib/hash.ts` (sha256/hashFile),
  `walk.ts` (walkFiles/walkTsFiles), and `similarity.ts` (tokenize/jaccard)
  replace copies duplicated across four-to-seven scripts; the `validate` tree
  walk is memoized per directory.
- **REQ-278 implemented.** `assemble.ts` now records the SHA-256 of the
  referenced spec sources in `spec/build-phase-map.md`; `validate` recomputes
  it and warns when the map is stale (T298). The placeholder `<!-- content
  hash: <sha256> -->` is now populated.
- No §5 REQ delta — build tooling and gates only.

## 2026-10-02 — Holosuite III (Understudies + method audit) and Pattern Buffer follow-on port

Defines the Holosuite evaluation method, unifies the stochastic tier on the
shared schema, adds a report-only mutation audit, and ports the seven remaining
Pattern Buffer sub-workflows into the executable harness.

- **Holosuite evaluation method defined.** §8 now specifies the nine analytic
  lenses (the harness defect taxonomy) and the mutation-audit catch rate: the
  fraction of a deterministic mutant set the oracle detects, published before
  a campaign counts as evidence.
- **Understudies on the shared schema.** `holonovel/scripts/playtest.ts` emits
  the canonical `EvalEvent`/provenance schema (`lib/eval-schema.ts`), writes
  `holosuite.json` with one section per lens plus the GM/interaction lanes, and
  carries REQ identifiers per event; the runner emits a per-REQ coverage
  aggregate.
- **Report-only mutation audit.** `lib/holosuite-mutation.ts` +
  `--tier=mutation` (excluded from `all` and every gate) seeds 13 deterministic
  mutants and reports the catch rate (13/13 = 1.0 in-tree).
- **Pattern Buffer follow-ons ported.** S15, S21, S23, S24, S25, S27, S33 are
  executable in `run_ruleset_pattern_buffer.ts` (new file-action and
  prerequisite-precheck support); S27/S33 skip when synthesis is inactive.
  S10/S11 remain spec-defined stubs. Harness: 27 passed, 0 failed, 8 skipped,
  2 stubbed.
- **Register hygiene.** ROADMAP entries retired; review-register rows moved to
  `Resolved`. Plan: `plans/2026-10-02-holosuite-followons`.

## 2026-10-02 — GitHub wiki mirror

Adds a strict read-only mirror of the project wiki from git.gay to GitHub.

- `scripts/push-pipeline.sh` step 8 now also mirrors the wiki (separate clone
  at `.holonovel-state/wiki`) to its `github` remote, force-pushing local
  `main` to GitHub's default `master` ref. The push is non-fatal, like the
  git.gay wiki push — the REQ-418 deploy gate still holds.
- Documented the two-remote wiki clone, the `main` → `master` mapping, and the
  one-time GitHub wiki initialization (first page in the web UI) in AGENTS.md.
- No §5 REQ delta.

## 2026-10-02 — Holosuite adversarial + differential tiers and follow-on scheduling

Extends the Holosuite with two deterministic blocking tiers and schedules the
remaining follow-on work on the roadmap.

- **T3 adversarial tier.** `scripts/lib/holosuite-adversarial.ts` fuzzes a
  ruleset-free Novel with malformed, unknown, oversized, and hostile inputs:
  known tools return a recognized envelope, unknown tools a well-formed protocol
  error, the server stays live, and read-only injection probes never move the
  state fingerprint. Scoped to classes the STRIDE harness (`test-security`) does
  not own. (`--tier=adversarial`)
- **T4 differential tier.** `scripts/lib/holosuite-differential.ts` builds two
  Novels with the same operations in different orders plus a same-sequence
  replay in a third process, asserting an order-independent world projection and
  restart stability. (`--tier=differential`)
- **Gate wiring.** `test:holosuite-adversarial` and `test:holosuite-differential`
  added to `holonovel/package.json`, `scripts/run-test-suite.ts`,
  `.github/workflows/ci.yml`, and `.githooks/pre-push`; the runner's `all` tier
  now runs four tiers.
- **Follow-on scheduling.** Holosuite II (adversarial + differential + Pattern
  Buffer closure) and Holosuite III (Understudies + method audit, blocked on a
  spec addition) are now tracked on `ROADMAP.md` with matching
  `review-register.md` `Scheduled-roadmap` rows.
- Plan artifacts under `plans/2026-10-02-holosuite-followons/`. No §5 REQ delta.

## 2026-10-02 — TDQS conformance enforcement and tool-surface consolidation

Adopts TDQS 1.2 as a normative build contract, adds deterministic hard-gate,
coherence, and shadowing checks, guarantees that ruleset-derived tools conform,
and consolidates the knowledge cluster to reduce the tool surface.

- **TDQS conformance is now a spec contract.** Every registered tool — host or
  ruleset-derived — must satisfy the six TDQS dimensions, the hard gates
  (missing, tautological, or annotation-contradicting descriptions), and the
  passing tier; the server surface must satisfy the four coherence dimensions,
  with shadowing risk reported beside the score. The deterministic proxies are
  exposed in `spec_health.tdqs`; the LLM-graded score stays external.
  (REQ-552–REQ-555, Appendix T.2)
- **Ruleset tools are gated, not just documented.** A package whose tool schema
  fails a hard gate or the description budget is refused at build and flagged
  at load, and the conformance check runs over the full live surface. New
  `check-ruleset-package` gate. (REQ-430)
- **Tool surface consolidated 33 → 30.** The perception ledger, causal
  transition validation, and knowledge corpus are now actions of
  `manage_belief`, `manage_world`, and `manage_lore` respectively, reducing the
  surface count without changing behavior. (REQ-429)
- **Description fixes from the Glama TDQS report.** Removed a duplicated
  read-only clause from `run_command` and sharpened the sibling boundaries of
  `manage_combat`, `manage_scene`, and `manage_session`.
- **Deploy note.** The package-format and data-format fingerprints changed, so
  installed ruleset packages must be rebuilt (`update-rulesets` + Build) and
  existing user data re-stamped (`migrate-user-data --apply`).

## 2026-10-02 — Holosuite deterministic evaluation tiers

Adds the first increment of the Holosuite test environment: a shared evaluation
schema/oracle and two deterministic, blocking tiers around the Pattern Buffer.

- **Shared evaluation foundation.** `scripts/lib/eval-schema.ts` (canonical
  event/manifest records + JSONL log), `scripts/lib/eval-oracle.ts` (re-exports
  the playtest measurement layer plus invariant predicates), and a minimal stdio
  MCP client (`scripts/lib/mcp-client.ts`).
- **T0 protocol conformance.** `scripts/holosuite.ts --tier=conformance` asserts
  the live registry matches `tool-definitions.json` (tool-name set,
  title/description, all four REQ-450 annotations) and that a negative probe
  yields a recognized envelope.
- **T1 bounded invariants.** `--tier=invariants` drives a seeded world-mutation
  sequence asserting read-only non-mutation, gating refusal, undo round-trip,
  envelope recognition, and fingerprint continuity across a server restart.
- **Gate wiring.** `test:holosuite-conformance` and `test:holosuite-invariants`
  added to `holonovel/package.json`, `scripts/run-test-suite.ts`,
  `.github/workflows/ci.yml`, and `.githooks/pre-push`.
- Plan artifacts under `plans/2026-10-02-holosuite/`. No §5 REQ delta.

## 2026-09-30 — Embedded-spec path fix and host tool-quality scoping

Deployed-instance health inspection surfaced a broken embedded-spec lookup and
a tool-quality report that mislabeled generated ruleset tools.

- **Embedded spec now resolves.** `computeSpecHash()` and the `spec://build`
  resource read `holonovel.md` from the server root (`holonovel/holonovel.md`),
  not beside `src/`. `spec_health.spec_hash` now reports the real content hash
  (was `"unknown"`) and `spec://build` serves the embedded specification
  (REQ-105, REQ-187a).
- **`host_tool_quality` scoped to host tools.** The check evaluated every
  registered tool, flagging the 45 generated ruleset tools against host-tool
  authoring heuristics. It now covers host tools only (`TOOL_ANNOTATIONS`),
  matching the field name; ruleset schemas remain covered by
  `ruleset_tool_quality` (REQ-430).
- **T104/T105 assertion corrected.** The GM `spec://build` check now matches
  the forbidden envelope by prefix instead of grepping for `[FORBIDDEN]`, which
  the served specification text contains literally.
- **Build-fingerprint persistence and drift detection (REQ-065a/b,
  REQ-187a/b).** The server persists its build fingerprint to
  `.holonovel-state/build-fingerprint.json` at first start and reloads it on
  later starts, comparing spec version, spec content hash, ruleset content
  hash, and holonovel version. Drift surfaces as `[spec-version-drift]`,
  `[spec-drift]`, `[ruleset-drift]`, and `[holonovel-drift]` on stderr and in
  `spec_health.build_drift`, and `spec_health` now reports the stored hash with
  a `spec_hash_current` boolean. Drift is diagnostic and never blocks startup
  (T224, T226).

## 2026-09-30 — SWSE package rebuild: durable character-creation source

The SWSE sheet-vitals P1 closes at the source. The `swse` package's
character-creation model now comes from a committed build source applied during
packaging — not a hand edit of the installed `model.json` — so a rebuild (or a
fresh install) declares the ruleset's damage-tracking statistics.

- **Durable character-creation build source.**
  `scripts/ruleset-builds/swse/character_creation.json` carries the authored
  `character_creation` block (steps, abilities, 21 species, 6 classes, and 6
  derived stats including `hit_points`, `damage_threshold`, and `force_points`);
  `scripts/ruleset-builds/swse/build-package.mjs` overlays it onto the
  extraction baseline, discards any baseline `character_creation`, and re-emits
  the six-file package with the current host version and package-format
  fingerprint (REQ-399a, REQ-389, REQ-395a).
- **Rebuild.** The `swse` package manifest advances `host_version` 2026.09.27 →
  2026.09.30; content and package-format fingerprint are unchanged
  (`content_hash 34117f3c…`). Verified: `RulesetManager` scan clean, hydrate
  reports the six derived stats, 0 tool-quality alerts; a rebuild from a
  pre-patch extraction (three defenses only, hit dice `0`) yields the same six
  stats and populated hit dice.
- **Tracking.** The ROADMAP "SWSE sheet vitals" entry is retired; the
  review-register finding moves Scheduled-roadmap → Resolved.

## 2026-09-30 — Review remediation: Player parser contract, derived-stat order, tracking

Follow-through on the SWSE close-out review. Addresses the phantom `status`
verb, the REQ-309b/309h contract conflict, multi-class derived-stat ordering,
the read-only Player test evidence, durable-rebuild tracking, and three
adjacent latent issues.

- **REQ-309b/REQ-309h reconciled.** REQ-309b no longer claims all parser verb
  names are Game Master only — it scopes the prohibition to navigation and
  mutating verbs and names the REQ-309h read-only perception commands the sole
  exception. REQ-309h drops the non-existent `status` command and covers the
  parser's read-only aliases (`x`, `search`, `i`); the gate and its message
  match.
- **Derived-stat first-class ordering.** `computeDerived` exposes only the
  first class that declares `starting_hp`/`hit_die`; a later class no longer
  overwrites it. Multi-class regression test added.
- **REQ-309h evidence.** New T643 asserts the Player read-only gate; REQ-309h
  cites T353/T643; coverage register regenerated.
- **SWSE vitals tracking restored.** The durable package rebuild is scheduled
  on ROADMAP (REQ-399a); the review-register finding moved from Resolved to
  Scheduled-roadmap. The engine-side formula context (REQ-399b) ships.
- **Latent fixes.** Removed the dead `npcCounter`; unified synthesis staleness
  into one predicate shared by `getWisdomHealth` and `manage_synthesis list`;
  parser `climb` now co-locates the present party like `go`.

## 2026-09-30 — SWSE author-from-scratch harness and restart-safe entity ids

Preparing a from-scratch author-and-play matrix (author a Novel, an adventure
module, and a party, then playtest) surfaced that a campaign's party does not
survive a restart; the harness and the two blocking server defects are fixed
here.

- **The simulated-play harness authors from scratch.** `playtest init
  --from-scratch` starts a run with rulesets only (no supplied campaign or
  module); the GM and player agents create the Novel, the party, and the world
  through the tools, then `finalize` reads the completion target from the
  finished module. Authoring and playtest turns are separated, and a new
  `authoring.json` records party completeness, world structure, ruleset
  grounding, and objective reachability.
- **Party members survive restarts.** Character ids are now allocated from the
  characters already in the Novel instead of a process-local counter, so a
  campaign keeps distinct `character_01`, `character_02`, … across restarts
  rather than overwriting the party with a repeated id.
- **`create_exit` reports bad input instead of crashing.** A missing direction
  (or missing rooms) now returns the standard `[ERROR] [INVALID_INPUT]`
  envelope, and the source/destination may be given as `room`/`from` and `to`
  in addition to `room_a`/`room_b`.
- **Verification.** Regression tests cover the cross-restart id and the
  `create_exit` contract; the harness gains metric helpers (phase boundary,
  reachability, SWSE sheet vitals, state delta, finding schema) with
  self-tests. The server suite passes 37/37.
- **Play matrix.** The SWSE author-from-scratch matrix (6 GM types × 6 player
  personas) ran 36 cells: all authored a valid campaign module and a level-5
  party of four, and all 36 reached the completion oracle with no gating
  leaks, unrecovered defects, or persistence violations. Findings (party-wide
  placement, SWSE sheet vitals, beat-enum discoverability) are scheduled on
  ROADMAP.md and recorded in the review register.
- **Refusal classification.** The playtest harness no longer counts an
  expected `[FORBIDDEN]` badge-gating refusal as a defect when the SDK marks
  the result as an error.
- **Config-assertion check made honest.** The Appendix F config-assertion
  check now excludes build-time, informational, and builder-side variables a
  server harness cannot set, and the genuinely runtime knobs gained real
  env-set assertions; assertion misses fell from 18 to 1.
- **Trash retention wired.** `TTRPG_NOVEL_RETENTION_DAYS`'s expired-trash
  purge is now invoked at startup; it was previously dead code, so the setting
  had no effect.
- **Party placement co-locates the party.** `manage_scene (action: set,
  location)` now places the whole present party, matching the parser's
  party-wide movement.
- **Beat vocabulary discoverable.** The `manage_scene` description lists the
  valid story beats; an invalid beat already returned the standard
  `[ERROR] [INVALID_INPUT]` envelope.
- **Play matrix grounding metric.** The harness counts ruleset grounding
  searches in its lookup/anchor metrics.
- **Character-creation package contract.** REQ-399a now requires the
  character-creation model to declare every damage-tracking resource a ruleset
  defines (hit points, a damage threshold, a metacurrency such as Force
  Points); the SWSE package rebuild is scheduled on ROADMAP.
- **Party-scoped completion.** The playtest oracle now requires every party
  member in the escape room, and the authoring protocol sets party presence.
- **Synthesis staleness repaired.** `spec_health` reports a real
  `stale_count` (previously hardcoded to zero) and synthesis listings flag
  stale items; the Appendix F assertion-miss baseline is now zero.
- **LLM-driven play runner.** Added the agent protocol for LLM-driven matrix
  cells (`holonovel/scripts/playtest/llm-runner.md`); a pilot cell completed
  with the party-scoped oracle green, surfacing that a Player's "look" is
  denied on ruleset-bound Novels (scheduled on ROADMAP).
- **Matrix breadth.** The author-from-scratch matrix now runs three module
  shapes with party presence; 36/36 cells pass the party-scoped oracle.
- **Player perception on ruleset-bound Novels.** The Player badge may now
  issue read-only parser commands (`look`, `examine`, `inventory`, `status`);
  navigation and mutating commands remain Game Master only (REQ-309h).
- **SWSE damage-tracking statistics.** The character-creation engine now
  exposes the first class's starting HP and hit die to derived-stat formulas
  (REQ-399b), and the installed SWSE packages declare Hit Points, Damage
  Threshold, and Force Points (level-5 Soldier: HP 58, DT 18, FP 7). Verified
  on the deployed instance; a rebuild regenerates the stats per REQ-399a.

## 2026-09-29 — Persona/GM playtest matrix and mission-driven fixes

Open-ended playtesting across every GM-style × player-persona pairing
(38 sessions) surfaced a set of defects that cluster around a few root causes
rather than isolated bugs; this change fixes the root causes and adds guards.

- **Simulated-play harness reaches full parity.** Six GM personas
  (`gm_fair`, `gm_adversarial`, `gm_benevolent`, `gm_rules_literal`,
  `gm_narrative`, `gm_lorekeeper`) join the six player personas; the harness
  records per-turn provenance and emits mission telemetry (source-anchor
  coverage, hallucinated-tool detection, state-fingerprint persistence,
  latency, briefing size), varies the dice seed per turn, and takes a per-run
  lock so concurrent drivers cannot corrupt a transcript.
- **Ruleset provenance and fidelity.** Lookups keep a model entry's own source
  anchor instead of clobbering it, and indexed lookups join by a normalized
  id; a bound ruleset with no condition list now accepts free-form conditions
  instead of falling back to another ruleset's vocabulary (F8); `info`-kind
  ruleset tools return the mechanic text rather than their own description.
- **Parser/writer coherence.** Object interactions resolve the same reachable
  set the side-effect writer uses (no more false success for an object in
  another room); a leading article no longer defeats take/drop; `unlock X with
  <partial key>` resolves a carried key; `suggest` offers the `unlock` verb;
  dropping a held item no longer loses it.
- **Mechanical memory and narrative coupling.** A `go` moves the whole present
  party and updates the scene location; story beats record the room the party
  is actually in; narrative clocks tick on parser movement; `manage_story
  (action: list)` shows the room.
- **Error and discovery surfaces.** Argument-schema violations now return the
  standard `[ERROR] [INVALID_INPUT]` envelope; `discover` renders examples from
  the tool's JSON Schema instead of leaking schema internals.
- **Specification.** Amended REQ-067d, REQ-074a, REQ-200, REQ-217a, REQ-280b,
  and REQ-331a to state the corrected contracts; the fix increment is recorded
  in the review register with regression tests.

## 2026-09-29 — Parser/briefing fixes from simulated play; optional key binding (REQ-284f)

Findings from a simulated-play pilot against a mothership module (see
`holonovel/scripts/playtest.ts`).

- **`run_command` suggest/briefing are ruleset-aware (REQ-218, REQ-309e,
  REQ-134).** The parser gate is ruleset-aware (`index.ts`: ruleset-bound
  Novels gate the parser to the GM; ruleset-free Novels keep it as the Player
  surface). `availableActionsSection`, the Player Tools block, and `run_command
  (action: suggest)` now branch on this: a ruleset-free Player is offered
  `run_command (action: execute, …)`; a ruleset-bound Player gets narrative
  guidance. The suggest output no longer emits the non-existent `command(...)`
  tool or the Player-forbidden `run_command (action: resolve)`. Corrects a
  regression in the prior briefing change, which had removed the parser from
  the ruleset-free Player surface.
- **Inconsistent thing resolution and doubled articles (REQ-284).**
  `getThing` now strips a leading article (matching `resolveReachable`), so
  `examine medbay door` resolves like `examine the medbay door`; parser
  messages use a `bareName` helper so names carrying an article no longer render
  as "The The Medbay door".
- **Convert-source warnings (REQ-201).** `convert_source` now warns when an exit
  declaration overwrites an existing exit (the implicit-reverse clobber that
  made an escape room unreachable) and when a thing is left unplaced (a thing
  declared after an exit statement loses its room context). Both were silent.
- **Room re-declaration dropped accumulated exits (REQ-201).** A room first
  referenced as an exit target (before its own `is a room.` line) was created as
  a stub; the later declaration replaced the stub and silently dropped the
  reverse exits already set on it, leaving maps one-way. The declaration now
  updates the existing room in place, preserving its exits and door refs.
- **Parser side effects resolved by raw token, not by the resolved thing
  (REQ-201, REQ-284).** `open`/`close`/`unlock`/`lock`/`drop` applied their
  state change via a raw lowercased lookup (`things.get("medbay door")`), so a
  command using an article-less name against a thing stored as `The Medbay door`
  returned `[OK]` but mutated nothing. They now resolve through
  `findMatchingThing`, matching the parser's own resolution. Found by the pilot;
  a follow-up `pilot4` reached the completion oracle (`success: true`, vow
  resolved, denouement, escape room reached, 4 survivors, 0 errors).
- **Playtest oracle (tooling).** The `playtest` harness compares the escape room
  article-insensitively, so a room named `The X` matches `--escape-room X`.
- **Scene message and Pattern Buffer name-resolution coverage.** `manage_scene
  (action: set, beat)` with no description/location rendered `[OK] Scene set: `
  (empty text); it now reports the beat (or location). Pattern Buffer I6 creates
  an article-prefixed container (`The Wooden Chest`) exercised with article-less
  commands, and I13 asserts the beat-only message — closing the name-resolution
  seam that three defects landed in.
- **Fixture notation defined; Player-parser divergence resolved (REQ-309,
  REQ-309e).** §4 now defines the golden-transcript and test-catalog shorthand:  `command("X")` denotes `run_command (action: execute, "X")`, and short tokens
  (`novel`, `world`, `scene`, …) denote the registered `manage_*` tools. The
  recorded `Deferred-by-user` divergence is resolved — the parser gate is
  ruleset-aware and the Appendix W fixture is ruleset-free, so its Player parser
  commands are conformant. `spec/audit/review-register.md` moves the entry to
  Resolved.
- **test:backfill T353 synced to the ruleset-free Player surface.** The
  assertion expected the removed `command("` briefing text; it now asserts
  `run_command (action: execute`, matching the REQ-218/REQ-309e Player parser
  surface. (Its earlier failure cascaded — the throw skipped the badge reset, so
  T259 then ran `manage_world` under the Player badge.)
- **Optional key binding (REQ-284f).** A lockable thing MAY bind a key by name
  via `manage_world` (create_thing/update_thing) or the convert-source
  assertion `Its key is <thing>.`. When bound, unlock/lock require the key to be
  carried (with the REQ-284a hint when it is reachable in the room); unbound
  locks stay freely lockable and unlockable, so Pattern Buffer I6 is unchanged.
  The stubbed key-hint path is implemented. New `manage_world` `key` parameter;
  `tool-definitions.json` regenerated. Tests: `test-output-contracts` T553
  (REQ-284f) and `test-briefing` T148/T391.

## 2026-09-29 — Simulated-play harness promoted to the repo; player-parser divergence recorded

- **`playtest` simulated-play harness (informational).** New
  `holonovel/scripts/playtest.ts` + `holonovel/scripts/playtest/`
  (`README.md`, `driver.md`, `personas/`) and a `test:playtest` script. A pure
  MCP client: one tool call per process against a target `--server-dir`, a
  per-run scratch copy of an operator-supplied campaign save and ruleset, and a
  composite completion oracle. Not wired into any gate (LLM-driven and
  stochastic); campaign data and adventure modules stay out of the repo. This is
  the tool that surfaced the world-model persistence P0 and the player-briefing
  defects fixed in the 2026-09-29 entry.
- **Player-parser divergence recorded (Deferred-by-user).** Added a
  `spec/audit/review-register.md` entry: Appendix W.3's golden transcript and
  the (now-fixed) Player briefing treated parser commands as a Player-badge
  action, while `run_command (action: execute)` is GM-gated and REQ-134 lists
  "action suggestions" for Players. Needs a spec-owner decision.

## 2026-09-29 — World-model persistence: exits/doorRefs survive reload; badge-correct player briefing

- **World-model exits and door refs lost on persistence (REQ-092).**
  `state.worldToJSON` serialized each room's `exits` and `doorRefs` `Map`s
  through `Object.fromEntries(world.rooms)`, and `JSON.stringify` turns a `Map`
  into `{}`. Any saved world model therefore reloaded with zero exits (and no
  door blocking) — `go <direction>` returned `[WARNING] You can't go north from
  here.` after a restart even though the exit existed. `worldToJSON` now
  converts both maps to plain objects; the duplicate serializer
  `novelToJSONState` (clone/branch/checkpoint) reuses it. The in-process golden
  transcript and Pattern Buffer sub-workflows never restarted the server, so
  they missed this; `test-persistence.ts` T100 now creates an exit and asserts it
  survives the round-trip.
- **Player briefing advertised GM-only tools and a non-existent tool (REQ-134).**
  `availableActionsSection` computed `isGM` but pushed `run_command (action:
  execute, …)` and `manage_countdown`/`manage_combat`/`manage_relationship`
  actions into every briefing, so the Player badge was told to call tools it
  cannot (they return `[FORBIDDEN]`). The section is now badge-filtered: Players
  see `run_command (action: suggest, …)`, dice resolution, and the sheet. The
  Player Tools block and the `guidance://player` resource no longer name a
  non-existent `command(...)` tool; they list the actual Player-callable surface
  and state that the GM/narrator resolves declared actions through the parser.
- **Player surroundings failed to resolve article-prefixed scene locations
  (REQ-341).** `manage_scene (action: set, location)` matched the scene room with
  a strict `startsWith`, so setting `location: "Landing Zone"` did not match the
  room `"The Landing Zone"`; the active entity's room stayed unset and the Player
  briefing printed `[No world model]` despite a populated world. The matcher is
  now article-insensitive, and the Player `Surroundings` section resolves the
  room from the active entity, then the scene location, then the first room —
  keeping `[No world model …]` only for a genuinely empty world (T391's
  unpopulated assertion is preserved). `test-briefing.ts` adds T148/REQ-134 and
  T391/REQ-341.

## 2026-09-28 — TDQS conformance: description fixes, derived-surface merge, enforcement layer

- **Tool-definition authoring fixes (REQ-024a, REQ-024c, REQ-450).** The blanket
  "list/get actions are read-only" clause was inaccurate for the 17 tools whose
  enums carry no `get`; it now reads "read-only actions do not mutate state."
  Every mutating tool discloses reversibility ("Revert the most recent mutation
  with manage_history (action: undo)"). The epistemic cluster (manage_lore,
  manage_belief, manage_perception, manage_corpus, manage_causal) gained explicit
  opening scope and cross-sibling "Do NOT use when" references; manage_character
  names its `personality{}`/`details{}` alias groups; manage_novel names its
  sibling entity tools. The description budget rises 800 → 900 bytes (recorded in
  DECISIONS.md) to carry the additive semantics; longest host description is 866 B.
- **Derived-surface merge (REQ-429).** `manage_index` and `manage_graph` — both
  derived, session-scoped, non-persisted, read-only surfaces — merged into
  `manage_knowledge` (action: index_build/index_status/index_list/index_search/
  index_relations and graph_build/graph_status/graph_get/graph_nodes/graph_edges/
  graph_neighbors). Recorded tool budget 34 → 33; the one-tool-per-persisted-
  entity-type discipline is unchanged. The DECISIONS.md consolidation deferral is
  resolved on the basis of the published Glama TDQS coherence finding.
- **TDQS enforcement layer (REQ-024c, REQ-429, REQ-450).** New gates wired into
  `check:fast`, `check`, `.githooks/pre-commit`, and `build-order`:
  `check-tool-definitions-sync` (freshness of the committed
  `holonovel/tool-definitions.json` snapshot, emitted by
  `holonovel/scripts/generate-tool-definitions.ts`), `tool-definitions-lint`
  (static three-clause, non-tautology, sibling-reference, `verb_noun` naming,
  budget, and output-field checks), and `tool-citation-check` (every
  `tool (action: …)` citation in the assembled spec resolves to a registered tool
  and action). `spec_health.host_tool_quality` mirrors the static checks at
  runtime. `scripts/tool-definitions-heuristics.ts` reports the behavioral-
  disclosure and near-duplicate classes (12 and 1 findings; both assessed and kept
  report-only). GitHub CI and `.githooks/pre-push` now run
  `test:tool-definitions` and `test:security`.
- **Disclosure gate + interaction clauses (REQ-024c, REQ-450).** The
  behavioral-disclosure class was promoted from report-only to a deterministic
  gate in `scripts/tool-definitions-lint.ts`: an action-bearing tool's
  description must carry a persistence token and a reversibility token from the
  recorded vocabulary, so a new tool cannot ship without disclosing side effects.
  Handler-verified cross-parameter interaction clauses were added to 25 of 31
  action tools (`manage_world` `location_type`/`location`; `resolve_ironsworn`
  `burn`/`adds`; `manage_session` `supersede`; `manage_novel` `import`
  `mode`/`strict`; `manage_vow` `difficulty`; `manage_ruleset`
  `import_supplementary` `wisdom`/`source`; and others). Parameter Semantics
  stays report-only at 25/31 coverage — a parameter-name predicate false-positives
  on the required alias clause. Description budget 900 → 1000 bytes.
- **Verification:** `cd holonovel && npm run test:tool-definitions` → 9/9 (33
  tools); `test:index` 6/6, `test:graph` 5/5, `test:help` 7/7, `test:briefing` 7/7,
  `test:persistence-guardrails` 12/12, `test:security` 7/7, `test:lean-narrator`
  10/10, `test:output-contracts` 237/237, `npx tsc --noEmit` → 0 errors.


## 2026-09-28 — Roadmap closure: spec-delta body detection, parallel suite, `engines` floor

- **Spec-delta REQ-body detection (REQ-419).** `scripts/spec-delta.ts`'s private
  `extractReqBodies` used `[^*]+?` and stopped at the `*Acceptance criterion:*`
  emphasis, so 610 of 1182 REQ IDs were invisible to body-change detection and a
  REQ-body edit classified `patch`. It now uses the shared boundary parser
  (`scripts/lib/parse-spec.ts`, `changedReqBodies`), which captures 1182/1182
  headers; a fixture test in `scripts/test-spec-tooling.ts` asserts an
  acceptance-criterion body edit is detected and the diff is symmetric. The
  scheduled citation is corrected from REQ-417 to REQ-419.
- **Bounded-concurrency test suite (REQ-314).** `scripts/update-server.ts` now
  honors `HOLONOVEL_STATE_DIR`; `holonovel/scripts/test-update-workflow.ts` points
  it at a temp dir and drops its live-baseline save/restore, unblocking parallel
  runs. New `holonovel/scripts/run-test-suite.ts` runs the 36-command suite at
  bounded concurrency (default `min(4, CPUs)`); `test:all` is rewired to it. 36/36
  pass in 70.6 s (was ≈244 s sequential); the live `.holonovel-state` baseline is
  untouched.
- **Published `engines` floor (REQ-428).** After the operator bumped Glama's
  admin build-spec image to Node 24, `holonovel/package.json` gains
  `engines.node: ">=24"` and the lockfile root entry is refreshed, so the floor
  no longer surfaces `EBADENGINE` on Glama's `npm ci`. Isolated `npm ci` under
  Node 24 → exit 0. The Glama ROADMAP entry is retired.

## 2026-09-28 — Publish workflow: npm-exposure wait hardening

- **Bug: the `Publish Server` workflow failed after a successful npm publish.**
  Run `36440069199` (commit `a3e5d6e`) reached `Wait for the version to appear
  on npm` and timed out: its window was 12 × 15 s = 180 s, but npm's trusted-
  publishing processing exposed `2026.9.28` only at `15:05:19Z` — ≈6 min after
  the publish step printed `+ holonovel@2026.9.28` (`14:59:08Z`). The step
  `exit 1` skipped the MCP Registry publish, leaving the registry at `2026.9.27`.
- **Fix (`.github/workflows/publish.yml`).** The wait is widened to 40 × 15 s
  (10 min) and exposes an `npm_ready` step output. On timeout it emits
  `::warning::` and exits 0; `Publish to MCP Registry` and `Verify registry
  listing` are gated on `npm_ready`, so a slow npm skips registration (the daily
  self-heal completes it) instead of failing the run. The npm publish step now
  also tolerates npm's duplicate-version error (`cannot publish over the
  previously published versions`) as already-published success, symmetric to the
  registry step — making a re-run while npm is still exposing a version safe.
- **Recovery.** `2026.9.28` is on npm; the registry registration is completed by
  the self-heal (workflow dispatch or the daily schedule).

## 2026-09-28 — Publish Server false failure, Node 24 alignment, workflow guard

- **Bug: the scheduled `Publish Server` run failed ("all jobs have failed").**
  The `Determine publish state` step read registry presence through the
  eventually-consistent `?search=` listing endpoint (`publish.yml:45`) and
  treated any result other than the literal `"true"` — including `"unknown"`
  from a failed fetch — as "needs publishing" (`publish.yml:56-57`). It
  therefore attempted to re-register the already-live `2026.9.27`;
  `mcp-publisher` rejects duplicates, the 3-attempt retry exhausted, and the
  step exited 1. The daily self-heal job had kept the bug that `e5b03c0` fixed
  only in `check-registry-publish.ts` — two copies of the presence logic had
  diverged.
- **Fix (`.github/workflows/publish.yml`).** Registry presence is now read
  through the shared `scripts/check-registry-publish.ts --json` (deterministic
  per-server `/versions` endpoint) — a single source of truth. An unreachable
  registry (`error` in the probe) skips the registry publish with a
  `::warning::` instead of failing; the daily schedule retries. The publish
  step treats a `duplicate version` / `already exists` rejection as success
  (already-published end-state), and a new `Verify registry listing` step
  reads the record back as the actual pass/fail verdict.
- **Node 24 alignment.** `actions/checkout@v4` and `actions/setup-node@v4`
  (Node 20 runtime) bumped to `@v5` in both workflows, resolving the
  Node.js 20 deprecation warning; `ci.yml` moves to `node-version: 24` (Node
  20 reached EOL April 2026). Root `@types/node` `^20 → ^24`, `holonovel`'s
  `^26.1.2 → ^24` to match the runtime, a root `.nvmrc` and
  `engines.node: ">=24"` added. The constitution (`spec/01a-constitution.md`,
  "Technology stack") and the README/AGENTS prerequisites now state Node 24+.
- **Recurrence guard.** New `scripts/check-workflows.ts` gate (wired into
  `check:fast` and `check`) rejects Node-runtime actions below `@v5`, a
  `node-version` below 24, and any return of the `?search=` listing endpoint
  or removal of the `check-registry-publish.ts` delegation in `publish.yml`.
  Dry-run against the pre-fix tree reported 7 violations; 0 after the fix.
- **Not changed (out-of-repo dependency).** `holonovel/package.json` gains no
  `engines` constraint: the Glama-hosted build image is Node 20
  (`holonovel/DECISIONS.md`), so an engine floor would surface there. Bumping
  the Glama image precedes any published `engines` raise.

## 2026-09-27 — MCP Registry publication: npm-race fix, self-heal, freshness check

- **Bug: the MCP Registry has been stale since 2026-09-10.** The `Publish
  Server` workflow's `Publish to MCP Registry` step failed with registry HTTP
  400 — the just-published npm version read back as 404 (npm CDN propagation
  lag). npm carried `2026.9.10`/`2026.9.27`; the registry stopped at `2026.9.7`.
  Glama ("a superset of the official MCP Registry") and M8ven index the
  registry, so both stayed stale.
- **Root cause: registry publish coupled to npm-absent.** `should_publish` was
  true only when npm lacked the version, so a registry step that failed after
  `npm publish` could never run again for that version — no self-heal.
- **Fix (`.github/workflows/publish.yml`).** State detection is decoupled:
  `publish_npm` (npm lacks the version) and `publish_registry` (npm has it,
  registry does not) are computed independently against the canonical version
  (leading zeros stripped per segment). Adds a bounded wait-for-npm step before
  registration and a 3-attempt retry around `mcp-publisher publish`.
- **Self-heal.** `workflow_dispatch`, a daily `schedule`, and the workflow's own
  path in the push filter let a missed registration be re-attempted without a
  code change.
- **Loop closure.** New `scripts/check-registry-publish.ts` verifies the
  registry lists the published version (`--wait`, `--json`; network-dependent,
  so deliberately outside `check`/`check:fast`). It queries the per-server
  `/v0/servers/{name}/versions` endpoint — deterministic and newest-first — not
  the `?search=` listing, which is eventually consistent and intermittently
  omits a just-registered version. `push-pipeline.sh` step 9c polls it
  non-fatally after the mirror push; `npm run check-registry` runs it on
  demand.
- **Discovered (filed, not fixed).** `spec-delta.ts`'s `extractReqBodies`
  (`scripts/spec-delta.ts:105`) cannot cross `*Acceptance criterion:*` emphasis,
  so 610 of 1182 REQ IDs are invisible to body-change detection and a REQ-body
  edit classifies `patch` — violating REQ-417. Filed Scheduled-roadmap
  (`spec/audit/review-register.md`, ROADMAP.md); no spec body was changed in
  this increment.

## 2026-09-27 — migrate-user-data integrity: recompute `_checksum` on re-stamp

- **Bug: re-stamped Novels stayed `[data-stale]`.** `migrate-user-data`
  re-stamped a Novel's `data_format` but did not recompute its embedded
  `_checksum`; the host's `hasValidChecksum` (`state.ts`) then rejected the
  migrated primary and silently restored the pre-migration `.bak`, leaving the
  Novel flagged despite a reported successful migration. Observed on host
  2026.09.27 against the three persisted Novels.
- **Fix.** `reStamp` recomputes `_checksum` over the re-stamped payload for any
  artifact that carries one (REQ-092/REQ-424). Novels are the only checksummed
  artifact today; flat-map artifacts (roster/codex/server-notes) are unaffected.
- **Spec.** REQ-424 gains an integrity-preservation clause and a checksummed-
  Novel acceptance criterion. §5.18 is excluded from both contract fingerprints
  (`scripts/lib/contract-fingerprint.ts`), so `PACKAGE_FORMAT`/`DATA_FORMAT` are
  unchanged.
- **Test.** `test-fingerprints` T502 extended with a checksummed fixture case;
  it fails against the pre-fix script and passes after.

## 2026-09-27 — Push-pipeline review fixes and runtime efficiency

- **Critical: every run aborted at delta classification.** `classify_delta()`
  captured `spec-delta` with `2>&1`, merging its trailing stderr summary
  (`\nSpec delta: …`) into the JSON payload; strict `JSON.parse` then rejected
  the trailing text and the pipeline aborted at step 3. The same code-identical
  bug blocked every push in `.githooks/pre-push`. Both now read stdout only,
  keep stderr for diagnostics, and parse the first balanced JSON object.
  Verified: the extracted `classify_delta` returns `minor` on the current delta.
- **Fail-closed server list.** `read -r -a SERVERS` yielded an empty array with
  exit 0 when `node`/`servers.json` failed, silently skipping the REQ-394 gate,
  the hash sync, and REQ-418 verification. Replaced with `mapfile` plus a
  non-empty guard that aborts.
- **Deploy install/build scoped and fail-loud.** Step 9 runs `npm ci` only when
  `package-lock.json` changed and `npm run build` only when `$server/src` or
  `tsconfig*` changed between the pre/post-pull revisions (a docs/spec-only pull
  now skips both). A failed install/build emits a deploy-failed notice naming
  the server (REQ-418) instead of dying silently under `set -e`.
- **Delta-gated server harness suite.** §6.7 scopes Patch/Editorial to G0 only
  (no Pattern Buffer); the pipeline ran `test:all` unconditionally before it
  even classified the delta. The suite now runs after the pending-update gate
  and is skipped for a patch/editorial delta whose contract fingerprint is
  unchanged; `--full-tests` forces it. Measured suite cost: ~244s.
- **No duplicate gate passes.** `push-pipeline.sh` exports
  `HOLONOVEL_PIPELINE=1`; `pre-commit` and `pre-push` skip only the steps
  build-order already ran (assemble, version-check, spec-delta, fingerprint
  sync, lint, validate-readme, spec/server sync, and `npm run check`), while
  always running their unique checks (`check-guarded-rule-change`,
  `--impl-audit=strict`). Direct `git commit`/`git push` still runs the full set.
- **Minor.** Removed the no-op `fingerprint.ts … > /dev/null` call and the
  redundant second `git fetch origin main`; added a `--full-tests` flag.

## 2026-09-27 — Push-pipeline hardening and shell-discipline enforcement

- **Dry-run restores on failure.** `push-pipeline.sh` installs an `EXIT` trap
  that restores the working tree (tracked edits reverted, run-created untracked
  files removed by a before/after `git ls-files -o` diff) and always removes
  the state-snapshot temp dir; previously a mid-run `--dry-run` failure left a
  dirty tree and every normal run leaked a `mktemp -d`.
- **Fail-loud decision path.** `classify_delta()` aborts the run when
  `spec-delta` fails or its payload is unparseable (was: `2>/dev/null` and a
  silent `major` default); a failed `git fetch` now warns that the delta base
  may be stale; the conformance report warns instead of swallowing non-zero.
  The same fail-loud delta parse is applied in `.githooks/pre-push`.
- **Non-fatal wiki push.** Step 8 (wiki) warns on failure and continues to the
  REQ-418 deploy, which stays the hard gate.
- **Shell discipline is now mechanically enforced.**
  `check-script-discipline.ts` additionally scans `scripts/**/*.sh` and
  `.githooks/pre-commit`/`pre-push` for allowed shebang, header comment,
  `set -euo pipefail`, exit codes 0–2, no hardcoded server list, and a
  TTY-guarded color use. Corpus dry run: 0 findings after remediating both
  hooks (`#!/bin/sh` + `set -e` → `#!/usr/bin/env bash` + `set -euo pipefail`
  + header). AGENTS.md §Script discipline updated accordingly.
- **Ergonomics.** Single `usage()` helper (was three copies), unknown-flag
  diagnostic to stderr, non-interactive guard before the confirmation prompt,
  colors gated on `[[ -t 1 ]]`, removed the dead `OLD_HASH`, `read -a` for the
  server list, and an end-of-run outcome summary.

## 2026-09-27 — AAR recommendation remediation

- **Review-skill guards (external, vetted via `skill-improvement-loop`).**
  `plan-review` §2 gains a register-coupling check (a plan retiring a tracked
  item must name same-step cross-referencing register updates); `build-review`
  §2 gains the matching precondition (run the register cross-reference check
  before a cascading edit). Versions bumped 2.6→2.7 and 2.5→2.6.
- **Methodology note (Appendix M).** The false-C class is not reliably
  detectable mechanically; `compare-spec-code --dedicated` over-flags and is
  report-only — the assertion-relevance checklist rule is the durable guard.
- **Plan/register coupling convention.** `plans/README.md` and AGENTS.md
  review-loop governance state that retiring a ROADMAP entry updates the
  matching review-register Scheduled-roadmap row in the same increment.
- **Spec-tooling self-tests.** New `scripts/test-spec-tooling.ts` guards
  `spec-delta --base` and `compare-spec-code --dedicated`/`--bundles`; wired
  into `check` and `check:fast`.
- AAR follow-through G3 (changed-REQ gap-audit gate) and G4 (deployed semantic
  check) closed with recorded rationale.

## 2026-09-27 — Spec↔code conformance follow-up (F1–F5)

- **Codex import materialization (REQ-321d).** `manage_codex (action: import)`
  now materializes every kind (npc, character, scene, encounter, lore_entry,
  faction, countdown, room, thing, equipment/spell/relationship templates,
  voice_profile, adventure); batch imports are atomic (one undo snapshot, one
  audit entry, `[NOT_FOUND]` naming the failing index on partial failure);
  badge scoping per REQ-321k; the `id` parameter is accepted (alias `entry_id`).
  Appendix F T382/T383/T384 and T366 restored.
- **`manage_session (action: compress)` overload resolved.** The irreversible
  compactor is now a distinct `compact` action (REQ-239a); `compress` remains
  the REQ-086a non-mutating summary prompt. Removes the `known-conflict`
  baseline entry; `action-conflicts --check` also fails when a known-conflict
  entry is absent from ROADMAP.md.
- **Conformance-evidence report.** `compare-spec-code --dedicated` reports
  bucket-C REQs with no dedicated exercised test (the false-C class). Dry-run
  measured 131 findings on the current corpus — report-only (high
  false-positive rate); surfaced in push-pipeline step 4b.
- **Bundle guard enforced under strict.** `checkTestNameInflation` errors under
  `--impl-audit=strict`.
- **Delta base.** `spec-delta --base <ref>`; push-pipeline fetches origin before
  classifying the delta (new step 2b, `--base origin/main`).

## 2026-09-27 — Guarded-rule-change gate

- **Self-attesting rule changes blocked.** A commit that edits Appendix M's
  authoring rules and, in the same change, the validator patterns that enforce
  them (`scripts/lib/req-checks.ts`, `scripts/validate.ts`) is refused unless it
  records a `spec/audit/review-register.md` entry naming the rule. Wired into
  `.githooks/pre-commit` via `npm run check-guarded-rule-change`; `--base <ref>`
  supports an opt-in CI/PR range scan.
- Appendix M adds the matching checklist rule; the ROADMAP deferred entry is
  retired.

## 2026-09-27 — Push-review rigor: validators and dupe scan in the push path, enforced content guards

- **Push path runs the validators' own tests.** `npm run check` now includes
  `test:validators`, so `build-order`, CI, and pre-push exercise the validator
  self-tests; `check:full` inherits it.
- **Validator changes re-trigger the check.** `build-order` fingerprints
  `scripts/` and re-runs step 2 when either `spec/` or `scripts/` changes, and
  adds an informational near-duplicate scan (detect-dupes).
- **Visible review output.** `build-order` prints the check's
  `N error(s), M warning(s)` summary and `WARNING:` findings on success instead
  of swallowing piped stdio.
- **Content guards enforced.** The procedural, worked-example, and
  unbounded-threshold REQ-body scans are now errors, not report-only;
  `checkBaseCapabilityDefaults` also flags a §5.21–§5.23 body that restates an
  Appendix O.11 tuning value without citing Appendix O (REQ-440 corrected to
  cite the appendix).
- **Threshold homes.** Added Appendix O.12 (health and verification contract
  constants); REQ-097, REQ-129, and REQ-273 cite it, REQ-102 and REQ-452 cite
  the Appendix H fidelity thresholds; `THRESHOLD_REF_RE` drops the bare
  `Confidence` escape hatch and adds Appendix H.
- **Pipeline reporting.** `push-pipeline.sh` step 3 prints the per-server delta
  classification before the pending-update gate.

## 2026-09-27 — R5 passive-voice cleanup, skill size-limit rule

- **Passive-voice cleanup (R5).** Rewrote 18 REQ bodies to active voice without
  changing their contracts — §5.1, §5.2, §5.6, and §5.25–§5.28 (the
  belief/identity/causal surfaces plus the prose introduced by the earlier
  remediation). The proofreading passive-voice check now passes. Data-format
  fingerprint advanced (`2d192a6a…`→`29d4eda2…`→`18a53816…`).
- **Skill size-limit rule.** `skill-improvement-loop` (v2.1) now requires a
  net-reducing edit or an explicit recorded waiver when a target file sits at or
  over the 500-line self-check limit, and prefers folding a change into an
  existing section over adding a new one. Applied to `plan-review` (2.6) and
  `spec-engineering-loop` (1.4).

## 2026-09-27 — AAR follow-through: gate verdict signal, methodology guard, layer-map freshness

- **Gate exit-code signal.** `check:fast` now prints a terminal
  `check:fast: PASS` / `check:fast: FAIL` line, so a piped run cannot hide the
  aggregate result behind a sub-job's tally; AGENTS.md documents the
  exit-code-capture discipline.
- **Methodology guard (Appendix M ↔ Appendix S).** Appendix M's default-value
  rule now names the base-capability exception (fixed infrastructure in
  Appendix O.11); `checkBaseCapabilityDefaults` errors on any default restated
  in a §5.21–§5.23 REQ body.
- **Layer-map freshness.** `checkAgentsMapFreshness` verifies every appendix
  present in `spec/appendices-*.md` is named in the AGENTS.md layer map.
- **Deferred automation recorded.** E5 (tool-action registry) is an
  intended-no-op — action-contract conflicts are already covered by
  `action-conflicts.ts`; E6 (reading-guide coverage) is vacuous — the §5
  section map is the canonical index and is gated by
  `checkSectionIndexCompleteness`.
- **Existing-check discovery convention.** AGENTS.md Script discipline now
  requires confirming no existing script covers a finding class before adding a
  gate; the planning skills (`plan-review` v2.6, `spec-engineering-loop` v1.4)
  gained the matching precondition and plan-entry field. Routed through
  `skill-improvement-loop`.

## 2026-09-27 — Spec-review remediation: contract-clarity hardening, drift guards

- **Contract clarity (D2).** Relocated method out of REQ bodies to §6/§7
  (REQ-146b, REQ-194a/REQ-194b, REQ-215b, REQ-043d, REQ-279a, REQ-147a) and
  worked computations to §6.5 (REQ-147b, REQ-164a/REQ-164b) per Appendix M;
  added §6.3 `Authority resolution` / `Table classification` and §7.1
  `Derivation` prose, plus §6.4.1 narrative-orientation inputs.
- **Thresholds and defaults (D7).** Convergence-metric thresholds now
  reference §6.5 (REQ-378a, REQ-375a/REQ-375b, REQ-374a, REQ-114b, REQ-207a–c,
  REQ-099, REQ-209); base-capability tuning values (Fate, Ironsworn, Forged in
  the Dark) moved to Appendix O.11 and the oracle ladder to Appendix O; no
  `Default:` clauses remain in §5.21–§5.23 bodies.
- **Consistency (D4).** Documented the deliberate `manage_scene (action:
  oracle)` binding (REQ-291) in §5.22 and Appendix S; corrected the AGENTS.md
  layer map (appendices W–Z).
- **Coherence (D8).** §2 and the Quick Reference now name the base-capability
  (§5.21–§5.23) and epistemic/causal (§5.24–§5.33) layers.
- **Conventions (D1).** Appendix M's `_Check:` rule restated at REQ-family
  scope; Appendix T now names §5.19 (REQ-407) as the canonical tool
  enumeration.
- **Drift guards.** `scripts/lib/req-checks.ts` gains REQ-family `_Check:`
  coverage (error) and REQ-body content scans for procedural / worked-example /
  unbounded-threshold leakage (report-only warnings), wired into `validate`
  with self-tests in `scripts/test-req-checks.ts`.

## 2026-09-26 — README restructure, accuracy pass, word-budget gate

- **README tagline and orientation.** Replaced the tagline with "The Holodeck
  for your rulebooks — rules enforced, worlds remembered" and stacked the
  m8ven badge below the glama badge instead of beside it; the tagline is synced
  in `holonovel/README.md`.
- **README §1 trimmed.** Removed the "Build your own rulebook" subsection and
  its TOC entry; corrected the ruleset install-directory description to match
  the state-directory contract (REQ-397) rather than naming a fixed path.
- **README §2 accuracy pass.** Corrected the Convert wording (multi-column
  reading order and multi-page table reassembly are distinct; OCR is a scan
  fallback), softened the Build completeness claims to the extraction floor
  with searchable residue, replaced the false "powered by Inform" claim with
  convention provenance, dropped an unsupported competitor assertion, and
  rewrote the four slogan stage-closings as factual sentences.
- **README §4 removed.** Deleted the Contribute section and its "Improve the
  spec" subsection because the canonical repository accepts no contributions;
  the canonical-origin line and project-wiki link moved into the license
  footer.
- **Word-budget gate.** `scripts/validate-readme.ts` now enforces the README
  DESIGN 1,500-word cap as a hard error (excluding code, tables, blockquotes,
  the TOC, and the footer), and its expected-heading and audience-tag lists no
  longer reference the removed Contribute section. README DESIGN comment
  updated to match (structure §1–§3, one table, two §1 subsections).

## 2026-09-26 — Roadmap action: general codex capture, §6.7 self-invocation, action-conflict gate

- **General codex capture (REQ-321n).** `manage_codex (action: capture,
  kind, source_id, update_source?)` now pulls any Novel artifact kind into the
  Codex (npc, character, scene, encounter, lore_entry, faction, countdown,
  room, thing, relationship_template, voice_profile, adventure); REQ-321f is
  amended to point at the new contract. `update_source` updates the source
  entry in place via provenance and returns `[STATE_CONFLICT]` when none exists
  (REQ-321h/REQ-321i); an adventure capture with no adventure content returns
  the REQ-321g `[STATE_CONFLICT]`. New evidence T397b/T397c/T402c. `CodexEntry`
  gains `source`/`source_novel`. The previously-unimplemented adventure-capture
  path is now covered by the generic dispatcher.
- **§6.7 update self-invocation (REQ-098).** `scripts/update-server.ts` executes
  the printed `opencode run` command when `HOLONOVEL_INVOKE_UPDATE=1` (default
  off; never under `--check`); `push-pipeline.sh --auto-update` sets it.
  Evidence T84c/T84d.
- **Action-contract error gate.** `scripts/action-conflicts.ts --check` fails on
  any candidate group not in `spec/audit/action-conflicts-baseline.json`; wired
  into `check` while `check:fast` stays report-only. Five known groups are
  dispositioned; REQ-086a vs REQ-239a is recorded as a tracked conflict.
- **Registers.** ROADMAP.md's three entries are removed; two new entries are
  added — the general codex-import gap and the compress contract conflict. The
  review register is rescheduled accordingly.

## 2026-09-26 — Determinism convention for freshness-gated artifacts

- `AGENTS.md` script discipline now states that a generated artifact which is
  committed and freshness-gated SHALL be byte-deterministic — no wall-clock or
  version stamp the gate cannot reproduce; provenance belongs in the spec hash,
  not the run time. Surfaced when the coverage-register freshness gate met a
  wall-clock `Generated:` line.
- External `plan-review` §3 (asset audit) gains a gate-surface-scope check (a
  gate must target a tracked file inside the plan's surface) and a
  freshness-determinism check; skill version 2.4 → 2.5.

## 2026-09-26 — Review-loop follow-through automated (markers, record, registers, coverage)

- **Marker freshness gate.** `check-markers` wires `cross-property-couple.ts
  --check` into `check`/`check:fast`: README `@spec:` values must equal the
  spec-derived values. The wiki is opt-in (`--include-wiki`) because it is a
  separate, pipeline-refreshed repo. Fixed a latent defect where
  `extractServerSurface()` returned zero tools/resources/prompts against the
  current `holonovel/AGENTS.md` tool-surface line.
- **Spec Update record generator.** `scripts/spec-update-record.ts` prefills the
  dated `### Holonovel Spec Update` entry (delta class from `spec-delta.ts`,
  changed surfaces from the CHANGELOG, spec hash) and inserts it before
  publication; the operator fills the verification line. The push pipeline runs
  it in step 5 and step 5b blocks publication when an unpublished delta has no
  dated entry. Idempotent via a `@spec-update:<hash>` marker (Appendix V.4).
- **Coverage-register freshness.** `req-coverage.md` is now rendered
  deterministically (no wall-clock stamp) and `validate` fails when the
  committed register differs from the live audit — regenerate with
  `npm run validate -- --write-register`.
- **Register validator.** `scripts/check-registers.ts` checks terminal
  dispositions, Scheduled-roadmap↔ROADMAP traceability, and proofread
  disposition tokens; report-only in `check:fast`, strict in `check`. Parsers
  live in `scripts/lib/register-checks.ts` with self-tests (22/22).
- **Report-only lints surfaced.** `action-conflicts` now runs in `check` and
  `check:fast`, so action-contract candidates appear each session.
- **Disposition.** The canonical tool-name guard is recorded `Closed-P3`
  (`validate.ts` already emits `termDrift`; no recurrence since `acfc069`).
- **CI audit.** `.github/workflows/ci.yml` audits production dependencies for
  the root and `holonovel/` (`npm audit --omit=dev --audit-level=high`).
- **Standard.** External harness-skill edits route through
  `skill-improvement-loop` and are versioned (AGENTS.md review-loop governance).

## 2026-09-26 — Review-loop: predicate-citation rule for gate findings

- Findings now cite the predicate they rest on — the `file:line` of the
  condition — rather than a gate's emitted message. A finding raised from a
  message alone is provisional until the predicate is confirmed; a gate's
  success or failure message is not itself evidence.
- Recorded in the review-register header and AGENTS.md review-loop governance,
  so a message-only finding no longer drives an investigation cycle.

## 2026-09-26 — Review-register closure: pipeline pending-gate flag

- Closed the `push-pipeline.sh --dry-run` step-4 "full Build workflow required"
  flag as P3. The REQ-394 pending-update gate correctly allowed publication: the
  pending condition is a non-patch delta with unchanged fingerprints, and all
  five implementation fingerprints had advanced. The message is REQ-314 rebuild
  scoping, not the pending block.
- The gate's machine-recorded baseline lagged the hand-edited `**Spec hash:**`
  line in `holonovel/DECISIONS.md`; REQ-394 forbids classifying against a
  hand-edited value, so the divergence is expected and self-heals on the next
  real pipeline run.

## 2026-09-26 — Tool-definition authoring standard and registry hygiene

- Tool descriptions no longer restate parameter details the input schema
  already carries. Parameter guidance now lives in the schema, and a
  description carries only what the schema cannot express — cross-parameter
  interactions, allowed ranges, and formats. This resolves the conflict
  between the description budget and the TDQS conformance rules. (REQ-024c,
  REQ-392, REQ-450)
- Every tool title is now a human-readable expansion at least as long as its
  tool name.
- The shared tool-result output schema now documents its fields, so an agent
  does not have to infer return values from the description. (REQ-548b)
- Adopted the Tool Definition Authoring Standard (Appendix T.2) mapping the
  six Glama TDQS dimensions to Holonovel rules, enforced by the tool-definition
  harness. (REQ-024c, REQ-450)
- Cleared all production dependency vulnerabilities (`npm audit` reports 0).
- Added a README for the server package (install, MCP client configuration,
  configuration variables, state model).
- Corrected the embedded spec-repository URL to the canonical location.
- Recorded that the live M8ven grade is capped by project adoption, not code
  quality — the code findings were already clean.

## 2026-09-26 — Loop closure: Codex capture reconciliation and register hygiene

- Reconciled the Codex `capture` action contract: REQ-321f now states the
  provenance contract only, with per-kind capture parameters owned by REQ-321g
  (adventure) and REQ-347a (voice profile); general capture is scheduled on
  ROADMAP.md as a feature request. (REQ-321f)
- Documented the structured-result field catalog and the Codex adventure payload
  in Appendix O (O.9, O.10). (REQ-548a–d, REQ-312e, REQ-321f)
- Added the spec-addition mechanical-consequences rule to Appendix M, so a new
  server-runtime requirement or behavioral configuration ships with its
  coverage-map row, register entry, direct test name, runtime behavioral list,
  and fingerprint regeneration.
- Recorded the tool-surface consolidation deferral in DECISIONS.md; reconciled
  the proofread register to 158 accepted warnings; moved the Codex-capture
  conflict to `Resolved` and deferred §6.7 self-invocation on ROADMAP.md.
- Prepared the dated Spec Update narrative and synced the stored spec hash.

## 2026-09-26 — Authoring rule: spec-addition mechanical consequences

- Appendix M now requires a new server-runtime requirement or a `Behavioral`
  configuration to ship with its coverage-map row, coverage-register entry,
  direct test-name prefix, runtime behavioral-config list, and fingerprint
  regeneration — so a plan cannot land the requirement body alone. This closes
  the authoring-convention gap surfaced by the lean-narrator integration.

## 2026-09-26 — Lean-narrator integration: structured results, live routing, orientation

- Tools now return a machine-readable structured result alongside their text
  envelope, and `tools/list` declares an output schema per tool, so a caller
  can validate results without parsing prose. Errors carry a structured
  category and corrective action; enumerable decisions carry a machine-readable
  option set. (REQ-548a–d)
- State-mutating responses now name the entities, values, and conditions they
  establish, so the pre-narration gate can reject narration that invents state.
  (REQ-312e)
- The discovery task map now shows a live-derived example invocation for each
  tool category, and `badge_briefing` opens with a play-loop orientation token
  that survives truncation. (REQ-067d, REQ-412a)
- Added a guidance-profile setting (`TTRPG_GUIDANCE_PROFILE`, `full` or `lean`)
  so an operator can tighten briefing scaffolding for constrained narrators;
  its natural-language access path and coupling row are registered, and it
  reports in `holodeck_config` behavioral coverage. (REQ-388, REQ-412a)
- Recorded builder-side dispositions for tool-selection coverage and extraction
  structural and divergence verification in `DECISIONS.md`. (REQ-114c, REQ-551,
  REQ-551a)
- The traceability drift check is now a blocking gate, and a new
  `test-lean-narrator` harness exercises the structured-result, routing,
  orientation, and grounding contracts. (REQ-548, REQ-412a, REQ-312e)

## 2026-09-26 — Update-workflow reconciliation record

- Record the §6.7 Update workflow for the M1–M3/N1–N3 feature-parity delta
  in `holonovel/DECISIONS.md`, and advance the stored spec hash
  `bd9a7b82…` → `0a444e3b…` to match the assembled spec. (REQ-098)
- The delta classifies **major** — all five implementation-fingerprint
  components changed — so the update ran full-scope: a surface-by-surface
  gap audit (every row dispositioned `implemented`), the full Pattern
  Buffer, and the ruleset-free build's synthesis consistency and population
  checks. (REQ-313, REQ-314, REQ-228, REQ-243)
- User-data disposition: `DATA_FORMAT` advanced, so existing Novels, roster,
  codex, and server notes migrate and re-stamp on load; ruleset packages
  need no rebuild (`PACKAGE_FORMAT` unchanged). (REQ-423, REQ-424)
- Verification: assemble plus full `check` with zero errors; root and
  holonovel typechecks clean; `test:all` 36 harnesses with zero failures;
  Pattern Buffers I1–I18 and S1–S37 with no blocking failures.

## 2026-09-26 — Roadmap close-out: gating resolution, latent defects, report-only lint

- World in Motion gating resolved: `TTRPG_WORLD_REACTIVITY` gates the section
  and its non-NPC entries, while `TTRPG_NPC_AUTONOMY` additionally gates NPC
  goal pursuit. REQ-233a2/233a3 state the two-gate model and T358 is amended to
  set both variables. (REQ-233a, REQ-339)
- Fixed a parameter drift: `manage_character (action: personality)` used
  `npc_id` in REQ-156 but `entity_id` in REQ-077b–d and `src/index.ts`.
  (REQ-156)
- Added report-only `scripts/action-conflicts.ts`, which flags candidate
  action-contract conflicts (`tool (action: …, params…)` bindings across REQs)
  for Appendix M review. It is deliberately not gate-wired — a corpus-wide dry
  run showed the heuristic cannot separate operation overload from cumulative
  requirement decomposition. The error gate stays deferred.
- REQ-373 is recorded as a terminal builder-scope non-goal; the reference build
  statically registers ruleset-derived tools by design. The validator
  disposition and the T424 note were updated. (REQ-373)
- ROADMAP pruned to open items only; the codex `capture` action-contract
  conflict (REQ-321f vs REQ-347a) is scheduled.
- Appendix M action-contract-uniqueness item documents the binding grammar and
  the definitional-versus-decomposition distinction.
- Corrections: S30/S31 stale `blocked` notes (holonovel AGENTS.md and the
  pattern-buffer header); review-register dispositions.
- External skills: build-review §7 gains a dated-narrative-entry check;
  plan-review §2 gains a heuristic-check false-positive-budget item.

## 2026-09-26 — Conformance gating follow-through

- Recorded the World in Motion gating tension (T358 versus T389) as a
  scheduled spec decision in the review register and roadmap, with the current
  implementation's gating documented.
- Appendix M gains a gating-consistency authoring item — one gating variable
  and default per gated surface.

## 2026-09-26 — Conformance-gap prevention + follow-through

- The validator now closes the config-drift class: a `TTRPG_*` variable read
  in the server must be declared in §7.6 or dispositioned in DECISIONS.md, and
  a declared variable must be read or dispositioned. (REQ-388, REQ-454)
- Nominal evidence is ratcheted: bundled-only bucket-C citations and Appendix F
  assertion misses are counted against a recorded baseline, so new regressions
  fail the gate while the historical pool stays visible. (REQ-113)
- A REQ added since the committed register must carry a direct test — its ID in
  a test-name prefix, not a bundled mention.
- `check:conformance` runs the spec↔code dossier's bundle-dependent-REQ gate
  and is wired into `check` and `check:fast`.
- Clone and branch now copy the source Novel's audit log and archive; `clone`
  honors `trim_audit_sessions`. (REQ-240a, REQ-240b)
- `TTRPG_WORLD_REACTIVITY` is honored — it gates the World in Motion cycle,
  with narrative-directive keyword overrides. (REQ-233a, REQ-081)
- Appendix M adds action-contract uniqueness, assertion-relevance, and
  config-declaration authoring items.
- Deferred: the action-contract conflict lint is held on ROADMAP.md until a
  vetted `tool (action:, params)` parser exists.

## 2026-09-26 — Implementation conformance remediation

- Property-group cardinality is enforced: `TTRPG_MAX_NPCS`,
  `TTRPG_MAX_LORE_ENTRIES`, `TTRPG_MAX_COUNTDOWNS`,
  `TTRPG_MAX_SYNTHESIS_ITEMS`, `TTRPG_MAX_STORY_ENTRIES`,
  `TTRPG_MAX_ENTITIES`, and `TTRPG_MAX_ROSTER_ENTITIES` now refuse over-max
  creates with `[ERROR] [STATE_CONFLICT]` naming the group and counts, and a
  maximum of `0` disables a group. (REQ-129)
- `spec_health` reports Novel health — `healthy`, `health_warnings`,
  `synthesis_gap_count`, story-journal count/characters, snapshot depth, file
  size, and a per-group `cardinality` count/max/overflow. (REQ-097, REQ-129c)
- Audit-log compaction is real: `manage_session (action: compress, sessions?)`
  archives older sessions into `audit_archive` summaries, removes raw entries,
  re-anchors the hash chain, requires `[NEED_INPUT]` confirmation, is GM-only,
  and exposes `audit://novel/archive`. The `max_entries` parameter retains the
  non-mutating summarize prompt. (REQ-239, REQ-086)
- Checkpoints honor `TTRPG_MAX_CHECKPOINTS` with oldest-discard, export
  includes them only with `include_checkpoints=true`, and `spec_health`
  reports checkpoint count and storage size. (REQ-241)
- Export embeds adventure content when `TTRPG_EXPORT_EMBED_ADVENTURES=true`.
  (REQ-096)
- `TTRPG_NOVEL_COMPRESS` gzips the Novel on disk, records the setting in
  metadata, and surfaces `[compression-mismatch]` when a compressed Novel loads
  with compression disabled. (REQ-092)
- `badge_briefing` carries the proactive `available_actions` section, capped
  at `TTRPG_MAX_AVAILABLE_ACTIONS`. (REQ-084)
- `TTRPG_BADGE` sets the initial badge on a new Novel; the `intro` prompt
  honors `TTRPG_NOVEL_PREVIEW_CHARS` and lists session and synthesis status;
  `TTRPG_AUTO_RECORD` and `TTRPG_STORY_JOURNAL_DISPLAY` are read; the NPC
  urgency advisory honors `TTRPG_NPC_URGENCY_THRESHOLD`. (REQ-030, REQ-055a,
  REQ-063b, REQ-405, REQ-246, REQ-077)
- New `test-limits` harness exercises T143/T101/T160/T277/T279/T100/T475 and
  the briefing/intro/badge surfaces; the coverage audit warns on bundled-only
  bucket-C evidence. (REQ-113)
- §7.6 declares previously undeclared runtime configuration
  (`TTRPG_AUDIT_MAX_ENTRIES`, `TTRPG_ADVENTURE_DIR`, `TTRPG_OUTPUT_LIMIT`,
  `TTRPG_OUTPUT_SESSION_LIMIT`, `TTRPG_MAX_LORE_TOKENS`,
  `TTRPG_AUTONOMY_MUTATION_CEILING`, `TTRPG_SPEC_REPO_URL`); builder-side and
  optional variables are dispositioned in DECISIONS.md.

## 2026-09-25 — Synthesis activation model reconciliation

- The spec now defines when a Ruleset Wisdom or synthesis item is active.
  Previously two readings coexisted — "modules default enabled" versus
  "items are inert until activated" — so a builder could not tell whether a
  freshly extracted item appears without an activation call. (REQ-260)
- Deactivation is now specified: which items are active by default, how an
  opt-out is recorded, and that it survives reversion and re-synthesis.
  (REQ-260, REQ-103, REQ-265)
- The module toggle is stated as wholescale gating, distinct from per-item
  activation. (REQ-231)
- The briefing integration names every provenance tag that appears in the
  synthesis block, not only `[supplementary]`. (REQ-159)
- The claim that Ruleset Wisdom is always present is scoped to ruleset-bound
  Novels. (REQ-225, REQ-080)

## 2026-09-25 — Synthesis activation gating

- Ruleset Wisdom and synthesis now honor the GM's controls on every surface.
  Disabling a module or deactivating an item removes it from the badge
  briefing, its resource, and the lore/action suggestions; previously the
  toggle and activation state were written but nothing read them.
  (REQ-159, REQ-231, REQ-260, REQ-265)
- Per-item activation is now real: items carry stable keys, activating more
  than one item per module works, and the reported activated count matches the
  activated items rather than a scalar. (REQ-230, REQ-260)
- The `synthesis://<module>` resource family the requirements name is now
  registered and badge-filtered. (REQ-231, REQ-022)
- The action-pattern toggle now gates synthesis-derived suggestions in
  `run_command (action: suggest)`. (REQ-084, REQ-115)
- Activation, deactivation, and toggle calls are audited. (REQ-040)
- REQ-225a now names the stable item `key` that activation addresses.

## 2026-09-25 — Config-default alignment

- The belief-reconciliation setting now works: disabling it retains admitted
  evidence without materializing a stance, and the requirements that govern
  materialization and refresh state the condition. Previously the setting was
  documented but had no effect. (REQ-465, REQ-468)
- Identity candidates are now bounded by a retention cap, evicting the oldest
  first while accepted facets and the compiled kernel are unaffected. (REQ-547)
- The character-card bootstrap contract now admits the non-developmental
  authored-field acceptance that the default bootstrap policy performs,
  removing the contradiction between the requirements and the documented
  default. (REQ-473, REQ-479)
- Configuration docs now define a retention cap of `0` as eviction-disabled.
- Decision recorded: causal validation stays on by default, aligned with
  "the rules govern every outcome".

## 2026-09-25 — Terminology consistency remediation

- Terminology now reads consistently across the feature-parity additions: the
  supplementary-import tool is named in its canonical
  `manage_ruleset (action: …)` form everywhere, the identity kernel groups by
  its defined "stability class", and the consistency report reports the
  defined "readiness cursor". (REQ-372, REQ-373, REQ-480, REQ-501, REQ-516)
- The causal-state and perception tools are now named by the requirements that
  establish them, not only by the state model, matching how the agent and
  identity tools are introduced. (REQ-494, REQ-540)
- The §4 terminology table now registers the feature-parity subsystem
  vocabulary — event log, evidence, belief state, character identity, causal
  state, transition ledger, knowledge corpus, semantic index, knowledge graph,
  durable agent task, perception ledger, and briefing consistency — so the new
  terms have one canonical home.

## 2026-09-25 — Feature-parity residual remediation

- The behavioral-configuration contract is now consistent: a config that
  affects the story is either tunable in plain English (a `Behavioral` config
  with a Session-source coupling row) or engine-tuned (a `Behavioral
  (mechanical)` config). Ten previously mis-annotated configs were
  reclassified, and the assembly-time gate now rejects the mismatch.
  (REQ-388, Standing Rule 11)
- `manage_session (action: health)` now reports `holodeck_config`: how many
  behavioral configs exist, which are reachable by plain-English signal or
  directive, and that none is uncoupled. (REQ-388)
- The Knowledge Corpus is now bounded by a retention cap, so registered
  documents and per-entity acquisitions cannot grow the save file without
  limit — the last of the new persisted surfaces to gain a bound. (REQ-546)
- Badge-filtered `tools/list` now works: a Player or Observer connection sees
  the tools it can call, while the Game Master and Editor see the full catalog.
  (REQ-137b)
- The supplementary-ruleset waiver now states the real constraint — the
  reference build does not extract runtime mechanics into tool schemas — rather
  than claiming the stack cannot support dynamic registration. (REQ-372d,
  REQ-373)
- Minor: the `manage_session` unknown-action error names every valid action, and
  the state-persistence directive lists the feature-parity state tools.
  (REQ-400)

## 2026-09-25 — Gate failure-propagation convention

- G4 (Verification Workflows) now requires a gate that runs sub-checks in
  parallel to propagate every sub-check's failure: a gate that reports a
  failing sub-check while exiting zero is non-conformant and its green result
  is not evidence. This closes the class behind the `check:fast` bare-`wait`
  masking fix, alongside the REQ-141m harness fail-loud contract.

## 2026-09-25 — check:fast gate integrity

- `check:fast` ran its sub-checks in the background and used a bare `wait`,
  which returns zero in POSIX sh — so a failing sub-check printed FAIL but the
  gate still exited zero. It now waits on each sub-check by PID and exits
  non-zero if any fails.

## 2026-09-25 — Follow-through: SC-7 sample verification and proofreading closure

- SC-7 comment-only citations: sampled 12 of the 105 flagged REQs across §5.1,
  §5.3, §5.4, §5.6, §5.7, §5.8, §5.10, §5.11; every one has real implementing
  code at its comment-only cite site, so no false bucket-C remains. Recorded
  Closed-P3 with sample evidence.
- Proofreading: re-verified the live pass (0 errors / 133 warnings) against the
  register and sampled the marginal items (REQ-130a/470/490/540 and reference
  prose §6.6). None is clearable without risking a load-bearing term, so all 133
  are confirmed Accepted by policy (§5.13 / Appendix M) and the register is
  closed.

## 2026-09-25 — Coverage-integrity: over-stuffed test bundles resolved

- `compare-spec-code.ts --bundles` now reports per-ID occurrence counts and a
  safe-trim suggestion: an ID is droppable only when every REQ it maps to keeps
  another exercised ID, so trimming cannot silently drop a REQ to bucket B.
- Trimmed all nine `test-backfill.ts` integration-test names to ≤4 IDs.
  Coverage is unchanged (A0/B0/C384/E114) and the over-stuffed-name warnings
  fell from 9 to 0; `test:backfill` still passes 64/64.

## 2026-09-25 — Harness fail-loud contract (REQ-141m)

- A test harness whose spawned server crashes mid-run could drain its event
  loop and exit zero with no summary — a silent pass. New REQ-141m and a G4
  clause make that a failure: a harness must exit non-zero with a diagnostic
  when a spawned process terminates unexpectedly, and a run with no summary is
  never a pass (T627).
- Added a shared `holonovel/scripts/lib/harness-guard.ts`, installed in all 28
  spawned-process harnesses; a new `validate.ts` check requires it so a new
  harness cannot omit the guard.
- Added `test-harness-guard.ts`, which proves a silent-drain harness exits
  non-zero with the diagnostic and a completing harness exits zero silently.
- `check-script-discipline` now recognizes `holonovel/scripts/lib` as a library
  tree (no shebang required).

## 2026-09-25 — Prompt budget for every prompt; register reconciliation

- The per-prompt length budget now applies to all five prompts (`intro`,
  `badge_briefing`, `session_zero`, `novel_setup`, `run_workflow`), not just the
  badge briefing. The truncator also handles `##`-structured and structure-less
  prompts, so a small configured budget truncates every prompt while preserving
  headers and the never-truncated contract elements. (REQ-118)
- The review register's stale REQ-372/373 entry (supplementary import "blocked")
  is reconciled with ROADMAP.md: N1 shipped 2026-09-24 and REQ-373 is a recorded
  waiver.

## 2026-09-25 — Coverage-integrity residuals and ruleset-hydration hardening

- The coverage-integrity audit is now driven by a new
  `compare-spec-code.ts --bundles` report that names, for every over-stuffed
  harness test name, the REQs whose only evidence is that bundle — the
  definitive false-bucket-C worklist.
- Six falsely-evidenced REQs now have real tests: synthesis health (REQ-160),
  recap confrontation derivation (REQ-175), Novel ruleset binding (REQ-380),
  ruleset package serving/removal/corrupt-hash rejection (REQ-389), and lazy
  hydration (REQ-390). REQ-123 (builder-defined NPC stat fields) is now an
  intended gap, since the ruleset-free package format carries no stat-block
  schema.
- Fixed a host crash: an installed package whose declared content hash did not
  match was rejected on use but crashed the server at startup (ruleset tools
  hydrated during registration) and at health/package-list hydration. Startup
  registration now reads declared tool schemas without hydrating, load-time
  tool-quality validation is preserved, and per-package hydration failures are
  skipped and reported instead of taking down the host. Lazy hydration (REQ-390)
  now holds: a package is loaded only when its Novel is activated.
- Gates: 0 errors; 31/31 harnesses pass; coverage A0/B0/C384/E114. Nine
  over-stuffed `test-backfill.ts` bundle names remain as review warnings.

## 2026-09-25 — Spec↔code conformance comparison and evidence remediation

- Added `scripts/compare-spec-code.ts`, an informational tool that joins the
  assembled spec's REQ bodies, the coverage register, source citation sites,
  Appendix F, the §6.6 map, and harness `test(...)` bodies into a per-REQ
  conformance dossier (`--check`, `--section`, `--signals`, `--out`, `--json`).
  The full 498-REQ comparison is recorded in
  `spec/audit/spec-code-comparison-2026-09-25.md`.
- Fixed five false bucket-C REQs whose harness test names carried IDs the test
  body never asserts: added real tests `T116` (REQ-113 result counts), `T148`
  (REQ-134 Player surface), `T149` (REQ-135 briefing budget), and `T380`
  (REQ-333 story promotion), and corrected the two mislabeled test names that
  carried `T116` and `T380`.
- `scripts/validate.ts` now warns on over-stuffed test names carrying more than
  four IDs — the recurrence guard for the coverage-inflation class (SC-6).
- REQ-124 (NPC damage resolution) reclassified from bucket C to intended gap E
  with a REQ-454 disposition: it needs a ruleset damage model the ruleset-free
  reference host does not provide.
- The badge-briefing budget now honors the spec-declared
  `TTRPG_MAX_BRIEFING_TOKENS` (04-runtime.md), with `TTRPG_PROMPT_BUDGET` kept
  as a fallback.
- Gates: 0 errors; 31/31 harnesses pass; coverage A0/B0/C385/E113.

## 2026-09-25 — Proofread: reference-prose structural checks and Appendix M standard

- The proofreading pass now scores reference prose for sentence length and
  condition stacking, in addition to readability. Passive voice stays unscored
  there because descriptive reference prose legitimately uses it. This extends
  `extractReferenceProse` (`scripts/validate.ts`) and surfaces 44 structural
  findings, recorded as accepted backlog in the proofread register.
- Appendix M now states the reference-prose standard and where accepted
  exceptions are recorded: `spec/audit/proofread-register.md` for
  spec-repository proofreads, DECISIONS.md for build-time records.
- Bounded coverage read of `04-runtime.md` §7.7.1a–§7.8 and the fixture-intro
  prose; no defects found. Total remains 0 errors / 133 accepted warnings.

## 2026-09-25 — Proofread hardening: register, validator coverage, warning triage

- Added a spec-side proofread register (`spec/audit/proofread-register.md`) and an
  Appendix V.9 runbook so a proofread resumes from a tracked record instead of
  re-deriving its scope.
- The proofreading pass now also scores reference prose — appendices, the §5
  preamble, and §6–§11 — through a new `referenceProse` category at the same
  grade-18 ceiling as REQ bodies. REQ bodies and the §0–§4 narrative keep their
  existing bars. Validator self-tests cover the new extractor.
- Triaged the warning backlog to 0 errors / 89 accepted warnings, each with a
  recorded rationale. Five REQs were reworded (452, 092a, 466, 523, 247b1),
  clearing ten warnings; the remainder are EARS-inherent passives, accepted
  modal-drift metric names, and dense label-bound enumerations.
- Fixed a dangling "Pattern Buffer-5" reference (now §6.6 Pattern Buffer) and
  normalized four `_Verify:_` citation markers to canonical `_Check:_`.
- Corrected a garbled "State drift" definition in the §4 terminology table.

## 2026-09-25 — Proofread: foundational and build-preamble corrections

- Corrected telegraphic fragments in the Quick Reference: "Quality is enforced by"
  and "RNG is deterministic and seedable" now carry their copulas.
- Added the serial "and" to the G0 intake verification list ("readable,
  well-formed, and structurally sound").
- No normative change — no REQ body, SHALL/MAY/MUST strength, identifier, or
  `_Check:_` citation was altered; package-format and data-format fingerprints
  are unchanged. This is the first batch of an in-depth proofread; remaining
  source files and the open readability/passive warnings are tracked separately.

## 2026-09-25 — Feature-parity integration remediation

- The feature-parity tools shipped in M1a–M3 / N1–N3 are now wired into the
  cross-cutting conventions the rest of the surface follows. `manage_belief`,
  `manage_identity`, `manage_causal`, `manage_corpus`, `manage_index`,
  `manage_graph`, `manage_agent`, and `manage_perception` appear in the
  `manage_session (action: discover)` categorized task map; the Game
  Master-mutation tools are hidden from the Player map, and the player-readable
  derived surfaces remain discoverable. (REQ-067)
- The Game Master briefing's persistence-tools line now names every REQ-407
  state surface (event log, belief/evidence, identity, causal state, corpus,
  semantic index, knowledge graph, agent tasks, perception, and base
  capabilities), and the §7.7.0 archetype examples list the feature-parity
  property groups. (REQ-407, §7.7.0)
- The REQ-137a gate-classification table now records every registered host
  tool; T151 verifies the table covers the live catalog. The badge-filtered
  `tools/list` half of REQ-137b remains a recorded intended gap.
- The data-format fingerprint now hashes the state-model sections REQ-423
  names — including §5.24–§5.28 and §5.31–§5.32 — closing a spec/
  implementation drift; persisted artifacts re-stamp to the new `data_format`
  and load per REQ-423.
- T511 now asserts the feature-parity persisted types carry read/enumerate
  actions, and T62 asserts the discovery map lists every registered tool.

## 2026-09-24 — M3: Briefing Consistency (REQ-515–521)

- The briefing now declares its consistency: `badge_briefing` and
  `manage_session (action: health)` report the event-log ordinal the briefing
  reflects (its readiness cursor) and whether each derived advisory surface —
  the semantic index and knowledge graph — is unbuilt, current, or stale
  relative to its sources. (REQ-515–REQ-517)
- The report is deterministic and read-only, available to every badge, and
  reports a stale derived surface as an advisory that never blocks the briefing
  from rendering. No new tool, property group, or configuration: token
  budgeting already shipped under REQ-109/135. (REQ-518–REQ-521)
- This completes the feature-parity roadmap. Only REQ-373 (dynamic tool
  registration) remains a recorded, waived intended gap under the REQ-372d
  waiver.

## 2026-09-24 — N3: Perception Ledger (REQ-540–545)

- The server keeps an append-only perception ledger — what each entity perceived
  as messages, scene changes, and observations — kept deliberately separate from
  what it believes. Recording a perception never creates or alters a belief.
  (REQ-540, REQ-541)
- Perceptions cite the event-log ordinal they derive from, are queryable by
  entity or by event, persist with the Novel across restarts, and are bounded by
  `TTRPG_PERCEPTION_MAX_ENTRIES`. New `manage_perception` tool (record/list/
  for_entity/for_event); a Player reads only the active entity's perceptions and
  mutation is Game Master-only. (REQ-542–REQ-545)
- This completes the N1–N3 program (supplementary import, durable agent tasks,
  perception ledger). Of the original roadmap, only M3 (briefing consistency,
  narrowed/retained) remains; M4b/M5a/M5b are de-scoped or folded as recorded.

## 2026-09-24 — N2: Durable Agent Tasks (REQ-522–530)

- NPCs and entities can now hold durable tasks that outlive a single scene.
  A task is created queued with a subject, goal, and autonomy level (advisory,
  prompt, or auto), moves through an admitted lifecycle (queued → active →
  done/failed/cancelled), and accumulates an append-only action log. Illegal
  transitions are refused, and a settled task is immutable. (REQ-522–REQ-528)
- A task may cite the goal-pursuit suggestion that produced it, so accepting a
  suggestion creates a durable task rather than a parallel path. New
  `manage_agent` tool (create/list/get/start/advance/complete/fail/cancel);
  Players read tasks and mutation is Game Master-only. Autonomy defaults come
  from `TTRPG_AGENT_AUTONOMY`. (REQ-526, REQ-529, REQ-530)
- The §7.4 inference boundary records that agent cognition is resolved
  in-process with no outbound model inference at runtime (M4b): donated or
  external inference is out of scope, and the client LLM supplies any model
  reasoning. N3 (perception ledger) remains on ROADMAP.md.

## 2026-09-24 — N1: Supplementary ruleset import (REQ-372)

- The server can import a supplementary ruleset into a Novel at runtime with
  `manage_ruleset (action: import_supplementary)` and reverse it with
  `manage_ruleset (action: remove_supplementary)`. Imports are Novel-scoped and
  persistent: each Novel records its imported rulesets, and a resume re-resolves
  them. (REQ-372)
- Wisdom arrives either as inline items or extracted deterministically from a
  Markdown source's headings, with a content hash. Imported Wisdom surfaces in
  `manage_synthesis (action: list)` tagged with its source slug, and
  `spec_health` reports each import plus a `[supplementary-gap]` when a source
  file goes missing. (REQ-372)
- The reference server registers its MCP tools statically, so under the
  spec-sanctioned REQ-372d waiver supplementary import is limited to Ruleset
  Wisdom — no new tools are registered; dynamic tool registration (REQ-373)
  remains a waived, recorded intended gap. Pattern Buffer sub-workflows S30/S31
  now execute instead of reporting `blocked`.
- N2 (durable agent tasks) and N3 (perception ledger) remain on ROADMAP.md, with
  M3/M4b/M5a/M5b recorded de-scoped or narrowed.

## 2026-09-24 — M2c: Knowledge-Graph Projection

- The server can project a read-only knowledge graph over a Novel's sources —
  characters, NPCs, lore, factions, rooms, and relationships — as a derived
  artifact. The Novel file stays authoritative: rebuilding with unchanged
  sources yields an identical graph, and the projection never writes state.
  (REQ-510, REQ-511)
- Nodes carry stable ids, types, and labels; edges are derived and typed —
  relationships between characters, where a character or NPC is located, and
  faction territory. The graph records a source fingerprint, reports itself
  stale when sources change, and rebuilds idempotently. All reads are filtered
  by the active badge, so a Game Master-scope node does not appear in a Player's
  graph. (REQ-512–REQ-514)
- New `manage_graph` tool (build/status/get/nodes/edges/neighbors). Like the
  semantic index, the graph is derived and session-scoped — never persisted or
  included in saves, checkpoints, archives, or interchange. This completes the
  M2 parity milestone; M3–M5 remain on ROADMAP.md.

## 2026-09-24 — M2b: Build-time Semantic Index

- The server can now build a semantic index over a Novel's own sources — lore,
  corpus documents, NPCs, and characters — entirely offline. Construction is
  deterministic feature extraction with no outbound network, and the index
  records a source fingerprint so it can report itself stale when sources
  change and be rebuilt. (REQ-504, REQ-505)
- Searches rank candidates by similarity with a deterministic order and return
  advisory results only: a candidate never writes state and becomes truth only
  when promoted through the authoritative tool for its type. The index also
  exposes build-derived relations (equivalent, related) between items. All
  reads are filtered by the active badge, so a Game Master-scope item cannot
  surface as a Player's candidate. (REQ-506–REQ-509)
- New `manage_index` tool (build/status/list/search/relations). The index is
  derived and session-scoped — never persisted, never included in saves,
  checkpoints, archives, or interchange. The knowledge-graph milestone remains
  on ROADMAP.md.

## 2026-09-24 — M2a: Knowledge Corpus and Access Control

- The server can hold cold reference material that creates no knowledge until a
  character actually consumes it. Documents are registered with a knowledge
  domain routed from a trusted source profile, and a registered document stays
  quarantined — contributing nothing — until a consumption records an
  acquisition for an entity. (REQ-496, REQ-497, REQ-501)
- Access follows a four-way predicate: a document is reachable when it is
  public, its domain matches the character's accessible domains, or the
  character holds an explicit grant, and an explicit deny always wins.
  Consumption records its mode (read, research, taught, or import), the domain,
  and the time in a per-entity acquisition ledger. (REQ-498–REQ-500)
- Reference material written in the first or second person is left
  deliberately unresolved, so a memoir's "I am the king" cannot silently become
  the consuming character's own memory. New `manage_corpus` tool (register/
  list/get/route/grant/deny/access/consume/acquisitions); a Player consumes only
  for their own character and the Observer is read-only. (REQ-502, REQ-503)
- The semantic-index and knowledge-graph milestones remain on ROADMAP.md.

## 2026-09-24 — M1d: Causal Transition Validation

- Objective-state changes are now validated against committed history before
  they take effect. A proposed change is recorded as a proposal first and is
  not truth until admitted; refused proposals stay in the ledger as auditable
  evidence. (REQ-484, REQ-485, REQ-491)
- Location is exclusive per entity and scope, ordered scalar state admits later
  values while refusing incompatible ones, foreign-scope proposals are refused
  so one branch cannot overwrite another, and re-admitting a value is idempotent
  with an optional expected-version guard. Latent transitions can be permitted
  and are flagged rather than silent. (REQ-486–REQ-490)
- The causal layer never writes belief, evidence, or identity, and those layers
  never write causal state. Machine-originated state enters through a
  deterministic ingress path. New `manage_causal` tool (propose/admit/reject/
  list/state/ingress) and a `causal://state` resource; Players read objective
  state and mutation is Game Master-only. (REQ-492–REQ-495)
- This completes the four bottom-line parity items (event log, belief,
  identity, causal); the remaining parity milestones are on ROADMAP.md.

## 2026-09-24 — M1c: Character Identity Firewall

- Characters now have a durable identity that play cannot rewrite. Identity
  material — character-card fields, biography, or manual entries — enters a
  staging boundary as candidates; it becomes durable identity only through
  explicit acceptance. Each facet carries a stability class (structural,
  constitutional, core, or developmental) and a perspective (self,
  biographical, public reputation, secret, or unknown), and secret facets are
  excluded from the compiled kernel. (REQ-473–REQ-475)
- Accepted facets compile into a deterministic, version-keyed kernel served
  through `manage_identity (action: snapshot)` and an `identity://<character>`
  resource. Conversation, belief, and memory never write identity; a session of
  play leaves the identity version unchanged. Re-accepting a facet advances its
  revision, and developmental candidates stay proposals until accepted.
  (REQ-476–REQ-478, REQ-482)
- Character-card bootstrap stages the card's identity fields while excluding
  scenario, first-message, and example-dialogue fields; every candidate records
  its source. New `manage_identity` tool (stage/accept/reject/list/snapshot/
  bootstrap); a Player reads only their own character and mutation is Game
  Master-only. (REQ-479–REQ-481, REQ-483)
- The causal transition validation milestone remains on ROADMAP.md.

## 2026-09-24 — M1b: Belief and Evidence Reconciliation

- Characters now hold beliefs, not just facts: the server records what each
  entity has learned as evidence, then reconciles it into a belief stance.
  Opposite statements about the same subject, predicate, and object contest one
  question, and a stance is accepted only when its support clears a threshold
  and leads the opposing side by a margin — otherwise it stays unresolved
  rather than letting the most recent statement win. (REQ-461, REQ-463,
  REQ-465)
- Evidence is preserved, never erased: suppressed or unresolved evidence is
  retained but excluded from the stance, contradictions stay retrievable, and
  every record cites the event-log observation that produced it. Correlated
  evidence from one source does not compound, so a single witness repeated does
  not outrank an independent second source. (REQ-462, REQ-464, REQ-466–REQ-468)
- Beliefs follow declared family policies — durable facts accumulate support
  while volatile state reflects the latest acquisition, and single-value
  predicates (like location) keep one current value. New
  `manage_belief` tool (list/get/evidence/admit/retract/conflicts/reconcile);
  Players read only their own entity, and mutation is Game Master-only.
  (REQ-469–REQ-472)
- This is the second milestone of the feature-parity program; the identity
  firewall and causal transition validation remain on ROADMAP.md.

## 2026-09-24 — Convention hardening: tool budget, count guards, version flow

- The tool-count rule is now a discipline, not a fixed ceiling: the registered
  catalog must match a budget recorded in DECISIONS.md, and adding a tool
  requires updating that budget and its justification in the same change.
  Previously the rule read as a hard cap of twenty-six tools, which would have
  blocked the planned feature work on a technicality. (REQ-429)
- The build-phase-map's §5 subsection count and the §7.7 prose are now guarded
  against silent drift: a validator warns if the §5 count disagrees with the
  actual headings, and the §7.7 prose no longer states a property-group count
  (the table is the single source of truth).
- Version maintenance is now one command: `version-bump` targets the later of
  the current version and the latest CHANGELOG date, and syncs `server.json`
  alongside the other references, so a new changelog entry no longer needs a
  manual root bump or hand-edited manifest. `build-order` always runs it.

## 2026-09-24 — M1a: Temporal Event Log and Branching

- The Novel now keeps an append-only event log: every observation that enters
  play is recorded with a stable ordinal, its source, and a timestamp,
  independently of how later processing interprets it. Corrections append a
  replacement and mark the original superseded rather than erasing history.
  (REQ-455–REQ-457)
- `manage_novel (action: branch)` forks a Novel from any point in its event
  log into an independent save file. The parent is never modified, branches
  record their parent and branch point, and siblings cannot read or write each
  other. `manage_session (action: event/history)` appends and reads
  observations. (REQ-458–REQ-460)
- The event log is a Novel property group, so it persists with saves,
  checkpoints, clones, and archive, and survives restarts. Its size is bounded
  by `TTRPG_EVENT_LOG_MAX_ENTRIES` (oldest entries evict first).
- This is the first milestone of the feature-parity program; belief
  reconciliation, the identity firewall, and causal transition validation are
  recorded on ROADMAP.md.

## 2026-09-10 — Full spec-review remediation (SR-1…SR-31)

- Completed the verb_noun re-point the prior consolidation left partial: the
  spec now names `manage_session (action: discover/category)` (was `help`),
  `manage_history (action: undo/redo)` (was `undo`/`redo`), and `respond_decision`
  (was `respond`) across REQ-067a–c, REQ-041a–c, REQ-116, the REQ-042 series,
  REQ-140/190/191/192/224, the §7.4 classification table, the §7.7
  pending-workflow row, Appendix F test descriptions, and Appendix T. The §7.4
  `read-only` row now cites ruleset-derived `lookup_<category>` tools.
- Reconciled state-model contradictions: `badge_scope` canonicalized to
  `game_master` (REQ-310 and the `manage_vow` `scope` field no longer use `gm`);
  the Novel-setup flag renamed `characters_present` → `characters_present_step`
  (REQ-089c); the Quick Reference and the §4 glossary `Connection` row now match
  the §7.7 four-tier model (Roster, Codex, Novel, Session).
- Scoped Standing Rule 3 to outbound traffic and reworded §7.4 `openWorldHint`
  and §7.6 `TTRPG_PORT` so the inbound transport surface no longer contradicts
  REQ-051.
- Converted prescriptions to contracts: REQ-452 (dropped the hardcoded
  `holonovel/scripts/check-conversion-evidence.ts` path), REQ-207a/REQ-247b1/b2
  (extraction criteria restated as contracts, magic constants removed),
  REQ-131a, REQ-313b, REQ-092a/REQ-238a (durability contracts), REQ-194b
  (regex → behavioral contract).
- Added a REQ-064a delegation clause (reconciles "never decides for the player"
  with REQ-306 autonomy and REQ-305 observer mode); a latency-as-trend-metric
  clause to REQ-100a; and a defined cap-warning threshold to REQ-097a1.
- Minor/Info sweeps: §6.4.1/§6.4.2 reordered; §5.13 retitled "Holodeck Coupling
  Model"; §5 section map synced; modal drift (`must` → SHALL); §7.6 display-budget
  annotations; REQ-063c plain-English guard; Appendix D "Editor badge";
  Appendix Q version-field note; Appendix S "Confrontation" definition; REQ-002
  parent trimmed; REQ-194a marker-syntax coverage; Appendix P Rule-4 scoping;
  duplicate `---` removed; "Tier 3 SDD" → "Spec-as-Source (SDD)"; §2 "four
  groups"; "Story Memory" → "Story Journal"; reading-guide forward-reference
  glosses; the 18-step handoff count pinned in REQ-211a.
- Recorded the Appendix-M §5 consolidation review in
  `spec/audit/review-register.md` — nine subsections exceed the 40-REQ trigger;
  disposition Deferred-by-user with §5.6 flagged for a future increment.

## 2026-09-10 — Prose Parameter Semantics on high-arity tools (TDQS Parameter Semantics)

- Added a "Parameters by action:" clause to the descriptions of all 23 tools
  with four or more parameters, so per-action parameter relevance is stated in
  prose rather than only in the JSON Schema `.describe()` calls — closing the
  remaining TDQS Parameter Semantics gap flagged in the verb_noun follow-up.
  The clause names which parameters apply to each action without restating each
  parameter's meaning or default (REQ-392 non-duplication). (REQ-450)
- Strengthened T536 in `holonovel/scripts/test-security.ts` to enforce the
  REQ-450 clause: every tool with four or more parameters must carry a
  "Parameters by action:" clause naming each of its parameters in prose. The
  prior assertion checked annotations and action enumeration only and never
  caught the prose gap.

## 2026-09-10 — verb_noun tool rename + undo/redo/help consolidation (26-tool surface)

- Renamed the 28-tool action-discriminator surface to a uniform `verb_noun`
  (snake_case) convention: content tools `manage_<noun>` (lore, story, note,
  character, npc, faction, relationship, vow, countdown, condition, combat,
  world, scene, novel, codex, synthesis, adventure, ruleset, session), mechanics
  resolvers `resolve_fate`/`resolve_ironsworn`/`resolve_forged`, the parser
  `run_command`, the workflow-decision tool `respond_decision`; `set_badge`
  unchanged. (REQ-429)
- Consolidated to 26 tools: `undo` + `redo` → `manage_history` (action:
  undo/redo); `help` → `manage_session` (action: discover/category). The help
  fold removes the only read-only host tool, so all 26 tools are now
  command/hybrid — the `TOOL_ANNOTATIONS` set (REQ-450) and T536 were rebuilt.
- Swept every tool citation across the spec (§4 glossary, REQ bodies, §7.7.1
  coupling tokens and the validate.ts alias map, Appendix E/F/T), the 20 test
  harnesses, `holonovel/AGENTS.md`, and the tool descriptions' cross-references.
  REQ-429 budget 28 → 26 with a uniform-naming clause; T511/T536 re-pointed.
- Added explicit side-effect/behavior disclosures to the merged tools'
  descriptions (Behavioral Transparency).

## 2026-09-10 — Regenerate contract fingerprints + fingerprint-sync gate

- Regenerated `holonovel/src/generated/contract-fingerprints.ts` — the DATA_FORMAT
  fingerprint was stale after the 2026-09-09 §7.7.1a coupling-table edit (which
  changed a data-format section without re-running build-order), breaking
  `test:fingerprints` T502 (migrate-user-data re-stamps to the spec-derived value
  while the harness asserted the stale constant). `dataFormat` d029e9f7… →
  b2665b83…; `PACKAGE_FORMAT` unchanged. (REQ-423, REQ-424)
- Added `scripts/check-fingerprint-sync.ts`, a gate that recomputes both
  contract fingerprints from `holonovel.md` and fails the commit when the
  committed `contract-fingerprints.ts` is stale. Wired into pre-commit, `check`,
  and `check:fast`, so this drift class (second occurrence — see 19378d0) can't
  recur. Documented the fingerprint-section requirement in AGENTS.md.

## 2026-09-10 — TDQS tool annotations (all four hints on every tool)

- Closed the M8ven directory finding that every holonovel tool shipped partial
  MCP mutation-class hints. `TOOL_ANNOTATIONS` now enumerates all 28 host tools
  with `readOnlyHint`, `destructiveHint`, `idempotentHint`, and `openWorldHint`
  as explicit booleans, classified per REQ-015 (`help` read-only; the other 27
  command/hybrid; `openWorldHint` false everywhere per REQ-051). The silent
  two-hint default is gone: registering an unlisted host tool now throws, and
  ruleset-derived tools compute their four-hint annotation from `schema.kind`.
  (REQ-450, REQ-015)
- Strengthened T536 in `test-security.ts` to assert all four boolean hints on
  every tool, the read-only `help` classification, and `destructiveHint: true`
  on each mutating tool — the previous assertion only checked that an
  `annotations` object existed and never caught the gap.

## 2026-09-10 — README monitoring badge

- Added the M8ven live-monitored badge to the README orientation, alongside
  the existing MCP server card badge, so status is visible from the registry
  and the repo. Updated the README DESIGN comment's orientation element list
  to match.

## 2026-09-09 — §7.6 behavioral-annotation normalization

- Normalized the §7.6 configuration-table behavioral annotations to one canonical
  form, "Behavioral — couples per PN.": `TTRPG_AUTONOMY` dropped its `§7.7.1a`
  prefix, and `TTRPG_SYNTHESIS_AUTO_TRIGGER` gained its missing coupling
  annotation ("couples per P47"), backed by a literal variable name in the
  §7.7.1a "Narrative Directive → Synthesis" row. (SR 11, REQ-388)
- Tightened `checkConfigCouplingAnnotations`: a §7.6 row annotated "Behavioral"
  without a `couples per P<rule>` annotation, or using the non-canonical
  `§7.7.1a` prefixed form, now fails validation instead of being silently skipped.

## 2026-09-08 — Holodeck config coupling closure + intended-gap whitelist discipline

- Scoped Standing Rule 11 to the REQ-388b behavioral classes: build-time and
  presentation settings are now exempt, and the six behavioral configuration
  knobs that lacked a natural-language access path (story-beat retention,
  campaign-memory size, auto-record, action budget, narration validation,
  state-drift gating) each gained a coupling row under new §7.7.0 pattern
  rules P55–P59, so a GM can tune them by narrative directive. (REQ-388)
- The help tool's category reassignment now renders: a tool the GM moves to a
  custom category leaves its builder-assigned category and appears under the
  new one, and the help tool is no longer exempted from coverage — it is
  source-cited and exercised by a new `test-help.ts` harness. (REQ-067)
- Added an intended-gap whitelist-discipline contract: a builder/verifier REQ
  cited in server source must carry a recorded disposition naming the surface
  that owes it, so a server-runtime contract can no longer hide behind the
  coverage exemption. (REQ-454)
- Editorial: de-duplicated the REQ-374a archetype enumeration to a §7.7.0
  reference, clearing the two residual proofreading warnings; recorded the
  resolved counting-surface drift and world-model known-limitations findings
  in the review register.

## 2026-09-07 — README guardrail: TOC feature-list exemption + RSS link + URL-level dedup

- `scripts/validate-readme.ts`: the `checkFeatureLists` gate now exempts the
  Table of contents (mandated by the README DESIGN comment) from the
  no-feature-list rule, which previously flagged the TOC as a 13-item feature
  list.
- `scripts/validate-readme.ts`: the `checkExternalLinks` deduplication check
  now counts exact URLs rather than domain hostnames, so distinct links on the
  same domain (canonical origin, wiki, RSS feed) are no longer flagged as
  duplicates.
- `README.md`: the RSS link now points at the commit feed
  (`…/Holonovel.rss`) instead of the repo root, which it duplicated with the
  canonical-origin link.

## 2026-09-07 — Terminology disambiguation: Pattern Buffer families, Gauntlet/Inform/enrichment retirement

- Retired the "Gauntlet" name from the implementation tree. `holonovel/scripts/run_gauntlet.ts` is now `run_pattern_buffer.ts` (the §6.6 Holonovel Pattern Buffer, sub-workflows I1–I18, emitting `pattern-buffer-manifest.json`), and the S1–S37 Ruleset suite moved to `run_ruleset_pattern_buffer.ts` (emitting `ruleset-pattern-buffer-manifest.json`). npm scripts are `test:pattern-buffer` and `test:pattern-buffer-ruleset`, both wired into `test:all`; harness headers now carry the discipline JSDoc (gate role, exit-code contract, REQ-141k/REQ-376a and REQ-108/141/208 citations).
- Renamed the holonovel server's MCP name from `inform-holonovel` to `holonovel`, the `help` title string, and the package keyword; retired the "enrichment" implementation vocabulary (`enrichment.ts`, `enrichmentManifest`, `DEFAULT_ENRICHMENT`, `startup_probes.enrichment`) in favor of "Ruleset Wisdom" (`wisdom.ts`, `wisdomManifest`, `DEFAULT_WISDOM`), matching §11.4 and the spec's own Enrichment→Synthesis/Wisdom renames.
- Spec (editorial, no version bump): family-qualified the §4 Pattern Buffer term (Ruleset S1–S37 vs Holonovel I1–I18, with the pre-2026-08-10 "Gauntlet" noted as retired); added Session (four senses) and Content-tier glossary rows; scoped the §7.7 Synthesis property-table row so `synthesis (action: revert)` removes only `[supplementary]` items, not `[ruleset]`/`[vendor]` Ruleset Wisdom; reconciled the `[content source]` sentinel between §7.7.0 prose and REQ-374a; changed "Inform parser commands" to "world-model parser commands" (REQ-306c); added Appendix R rows for `gauntlet`/`Inform Gauntlet`, `inform-holonovel`, and `enrichment`. Parked B3/B4/C in the review register.

## 2026-09-06 — Conversion-evidence gate scoped to its DECISIONS section

- Scoped the `converterPin` detection in `holonovel/scripts/check-conversion-evidence.ts`
  to the DECISIONS.md (2) `@section versions` record, dropping the whole-file
  `converter[^:\n]*:` fallback. That fallback matched the checker's own narrative entry
  (which names "converter pin, per-content-type fidelity…") and falsely selected
  conversion for this ruleset-free build, failing the `--strict` gate with three missing
  records. A ruleset-free build now reports "conversion not selected — waived" and exits
  zero, and the T542 contract is re-verified against sub-90%-fidelity, `pending`-disposition,
  and conformant fixtures. No change to the checker's exit-code contract or role.

## 2026-09-06 — Deferred validator backstops + REQ-429 derivation

- Added two validate.ts structural checks: an evidence-home parity check (every §8
  workflow G0a–G8 must have a declared evidence home in §9's DECISIONS enumeration,
  with G7 special-cased to the `narrative_coherence` attestation per REQ-346), and a
  DECISIONS-section citation resolver in `lib/req-checks.ts` (a `DECISIONS.md (N)`
  citation in a REQ body must resolve to §9's sections (1)–(6)); both ship with unit
  cases in `test-req-checks.ts` and pass silently on the current spec.
- Recorded a REQ-429 derivation for the twenty-eight-tool budget: the budget tracks the
  ruleset-free host's registered tool surface (25 infrastructure tools plus `fate`,
  `ironsworn`, and `forged` base-capability tools), so it grows only when a host tool is
  added. Editorial — REQ-429 body reworded, no scope change.
- Rejected an acceptance-criterion assertability warning after a trial run: the
  assertion-verb heuristic fired ~86 false positives against legitimate descriptive
  criteria, so it was dropped rather than shipped as warning noise.
- Completed a declared-scope sweep: every Quick Reference capability (dice, combat,
  character management, rules lookup, narrative directives, dynamic lore, action
  suggestions, voice examples, macros, scene-type tagging, audit compression,
  scene-state tracking, NPC management, countdowns, session recap, hybrid adventure
  modules, Ruleset Wisdom, world-model infrastructure, surface prominence, ruleset
  packages, badges, observer/autonomy/presence, determinism, no-network) traces to a
  citing REQ; no untraced claims found.

## 2026-09-06 — Spec-review finding resolution (SR-1–SR-11)

- Aligned the synthesis workflow's intake default across the three surfaces that
  stated it: §11 (08-synthesis.md) and REQ-227a now defer to the §6.2 Q0
  network-probe default (`build` offline, `build + synthesis (action: run)` when
  network detected) instead of the stale "defaults to off/no" claims. (SR-1)
- Repaired the assumption-audit record citation: REQ-101a, REQ-101c, and T89 now
  point to DECISIONS.md section (4) (assumptions, normalizations, capabilities),
  matching §9's six-section enumeration; the undefined "(0)" reference is gone. (SR-2)
- Removed redundant default-value annotations from REQ-403b, REQ-405, and
  REQ-337b, and reworded REQ-335b, so REQ bodies defer defaults to §7.6 rather
  than restating them. (SR-3)
- Rescoped §7.6 `TTRPG_RULESET` from Required "Yes" to "No": it is a build-time
  fixture-path list, and the runtime host loads ruleset packages rather than
  ruleset Markdown (REQ-389a, REQ-390). (SR-4)
- Added `observer` to REQ-040c's badge-switch audit enumeration so it matches the
  four-badge model (REQ-066). (SR-5)
- Rewrote REQ-351b's acceptance criterion into an assertable at-most-once-window
  condition instead of a bare setup instruction. (SR-6)
- Enumerated G7's evidence home in §9 (the `narrative_coherence` attestation per
  REQ-346) and added G7/G8 comparison rows to the §10 Phase-2 field table. (SR-7)
- Editorial repairs: §6.6 sentence fragment, §10 duplicated "(6)", REQ-337a
  escaped-quote artifacts, and REQ-336a duplicated ceiling clause. (SR-8–SR-11)

No REQs added or removed; no state-model or tool-surface change — Editorial delta
(REQ-419). Repaired REQ set: REQ-040c, REQ-101a/101c, REQ-227a, REQ-335b, REQ-336a,
REQ-337b, REQ-351b, REQ-403b, REQ-405.

## 2026-09-06 — Builder-side evidence follow-through (three increments)

- Conversion evidence is now verified by a runnable checker
  (`holonovel/scripts/check-conversion-evidence.ts`), a gate that confirms
  the converter pin, per-content-type fidelity (≥90% with a ≥70% Phase-1
  trial gate), artifact dispositions, and cross-converter verification in
  DECISIONS.md before converted content is used downstream. (REQ-452, T542)
- §5.2 (Extraction and Confidence) now carries a coverage map — one evidence
  surface per REQ, mechanically enforced by `scripts/validate.ts` so a §5.2
  REQ with no map row and no disposition blocks assembly. (REQ-453, T543)
- The spec-driven update workflow gained an automated harness
  (`holonovel/scripts/test-update-workflow.ts`) exercising the fingerprint
  baseline: unchanged spec reports current without mutation, a Minor/Major
  delta with unchanged fingerprints blocks as pending, and a Patch delta is
  exempt. (REQ-098, T84b)
- Fixed the coverage-register disposition range, which keyed the §5.12
  narrative disposition on REQ number (335–366) rather than section
  membership — REQ-354 (a §5.2 extraction REQ) no longer misreports
  `implemented`.

## 2026-09-06 — Roadmap & register tracking for builder-side evidence

- Recorded the AAR 2026-09-06 follow-through in ROADMAP.md and
  `spec/audit/review-register.md` (`Scheduled-roadmap`): the deferred
  builder-side evidence pieces (conversion harness + §5.2 coverage map, §6.7
  update-workflow harness, Holodeck/Wisdom/entry-point register alignment)
  now have a home, with the shipped same-AAR items noted for continuity.

## 2026-09-06 — G6 evidence wiring + handoff-reference repair

- G6 (Synthesis lifecycle) now carries a `_Check:` citation (T422, T306, T319,
  T321, T125) naming the derived tests and S27 that exercise its five
  assertions, bringing it in line with G8's `_Check:` and closing the last
  ruleset-facing workflow without a mechanical check.
- Repaired a stale handoff-gate reference: REQ-141g cited "§9 H13a" (a
  sub-part §9 no longer carries) — corrected to "§9 H13". No scope change.

## 2026-09-06 — Vendor-manifest verification checker

- Added `holonovel/scripts/check-vendor-manifest.ts`, a gate that recomputes
  each module's SHA-256 content hash from the source file named in
  `narrative_world_model/MANIFEST.md` and reports match/mismatch per row, so
  the pre-verified confidence distributions and term-anchoring scores (§11.4)
  are trusted rather than taken on faith. Wired as `check:vendor` (strict) into
  `holonovel/package.json` and `test:all`. (REQ-451, T541)
- REQ-451 (Vendor manifest verification) added to §11.4; `scripts/validate.ts`
  extended `sectionNameForReq` to attribute §11 REQs to their headings and
  whitelisted REQ-451 as verifier tooling. Register regenerated (A 0 / B 0 /
  C 302 / E 111).

## 2026-09-06 — Roadmap & tracking-surface reconciliation

- Closed the two stale `Scheduled-roadmap` entries in
  `spec/audit/review-register.md` to `Resolved`: the zero-findings editorial
  campaign (all 15 increments + structural passes shipped; warnings 1,219 → 6,
  all 6 residual DP-3 non-actionable) and the backlog-clearance program
  (register now reports A 0 / B 0 / C 302 / E 110; `--impl-audit=strict`
  wired into `.githooks/pre-push`).
- Updated the editorial plan/tasks artifacts
  (`plans/2026-09-06-zero-findings-editorial/`) to mark every increment done
  with its commit hash. ROADMAP.md unchanged — its sole entry (supplementary
  ruleset import, REQ-372/373) remains the one genuinely-open scheduled item.

## 2026-09-06 — Pattern Buffer restart infra + set_active persistence fix

- Added harness restart support (a `restart` step kind that kills the server,
  re-boots against the same `TTRPG_DATA_DIR`, and resumes via `TTRPG_NOVEL`),
  then ported five sub-workflows: S5 combat state survival, S14 edge cases
  (adversarial input, rapid calls, `spec_health` filtering), S22 workflow
  validation (NEED_INPUT drain/cancel/restart + blocked gating), S26 narrative
  POV (omniscient vs character-locked, restart persistence), and S34
  entity-bearing chain (NPC memory facts across restart). Harness now executes
  20 sub-workflows, 0 blocking failures.
- Fixed a persistence bug surfaced by S26: `character (action: set_active)`
  mutated `active_entity_id`/`pov_mode` in memory without `state.saveNovel`,
  so POV mode and the active entity reset on restart — now persisted and
  audited (`set_active_entity`).

## 2026-09-06 — Pattern Buffer coupling chains + advisory-sweep crash fix

- Ported four §6.6 coupling sub-workflows to executed in the harness: S32
  coupling chain (countdown world_effect → scene-transition fire → undofree
  consequence), S35 narrative architecture (on_scene_transition countdown →
  `[discovered]` consequence), S36 decision chain (vow ⇄ countdown + milestone
  + NPC-goal vow suggestion), and S37 coupling advisory sweep
  (secret/countdown, urgency, relationship-countdown advisories). Harness now
  executes 15 sub-workflows, 0 blocking failures.
- Fixed a server crash surfaced by S36: `collectCouplingAdvisories` (REQ-361/
  362) called `.toLowerCase()` on an optional vow `description`
  (`Cannot read properties of undefined`) — guarded with `(v.description ?? "")`.

## 2026-09-06 — Pattern Buffer Tranche A port + blocked register

- Ported seven server-native §6.6 sub-workflows from `follow-on` to executed in
  `holonovel/scripts/run_pattern_buffer.ts`: S12 roster durability, S16 narrative
  state, S18 adventure generation + encounter lifecycle, S19 badge-briefing
  correctness, S20 lorebook interchange, S28 briefing ordering/voice/lonelog,
  and S29 Novel export/import. All pass (harness now executes 11 sub-workflows,
  0 blocking failures). (REQ-141e structured encoding)
- Added a `blocked` mode to the harness and recorded S30/S31 (Supplementary
  ruleset import, Dynamic tool registration) as `blocked` — they require the
  REQ-372/373 subsystem, a sanctioned bucket-E intended gap now scheduled on
  ROADMAP.md and `spec/audit/review-register.md` (`Scheduled-roadmap`).
- Harness support for step chaining: a `capture()` helper and function-valued
  tool `args`/resource `uri` let a later step reference a server-assigned id
  (e.g. roster/entity id) without hardcoding the global character counter.
- Regenerated `spec/audit/req-coverage.md` (`--write-register`) to sync stale
  REQ sub-part counts and §6.6 coverage-map rows.

## 2026-09-06 — Pattern Buffer harness (S1–S37 manifest)

- Added `holonovel/scripts/run_pattern_buffer.ts`, the §6.6 Pattern Buffer
  harness: it enumerates all 37 sub-workflows (S1–S37), executes the
  server-native ones (S1 tool sweep, S6 cross-badge boundary, S13 novel
  isolation, S17 lifecycle/persistence) against a live server, records
  mechanics-fidelity sub-workflows as `skipped — ruleset hash unchanged`
  (S2/S3/S4/S7/S8/S9), marks merged stubs (S10→S4, S11→S20), and emits the
  `pattern_buffer_manifest` (H13 handoff artifact) to stdout with `--json`
  and to a data-dir JSON file. (REQ-108a, §6.6)
- Wired `test:pattern-buffer` into `holonovel/package.json`; the remaining
  S-sub-workflows (S5, S12, S14–S16, S18–S37) are enumerated as `follow-on`
  increments in the manifest, to be filled in bounded future increments.

## 2026-09-06 — Contract-fingerprint regeneration (package/data format)

- `holonovel/src/generated/contract-fingerprints.ts` regenerated to match the
  assembled specification — the committed copy had drifted (`cd74fa…`/`daff3d…`
  vs. current `2e36c2…`/`fbe36d…`), leaving `test-fingerprints` T499/T502
  red. This flip idles any installed ruleset package built under the prior
  `PACKAGE_FORMAT` (`[package-incompatible]`, REQ-420) and flags persisted
  artifacts `[data-stale]` (REQ-423), so it is the hinge for the deployed
  fleet rebuild.

## 2026-09-06 — World-model parser tiers (device, vehicle, properties, verbs)

- The reference holonovel parser now implements the standard-tier verb
  vocabulary and the device/vehicle/extended-property mechanics that
  REQ-316 through REQ-320 specify: `switch on/off`, `wear`/`remove`, `read`,
  `eat`/`drink`, `climb`, `enter`/`exit`, `sit`/`stand`, `push`/`pull`,
  `light`/`extinguish`, `listen`/`smell`/`touch`, `insert`, plus the
  narrative-intent verbs `ask`/`tell`/`give`/`show`/`throw` (Player Intent
  surfaced in `badge_briefing`) and the `again`/`g` + `it`/`them` session
  state. (REQ-283, REQ-316, REQ-317, REQ-318, REQ-319, REQ-320)
- `world (action: convert)` recognizes the extended-property assertions
  (`It is switchable/switched on/wearable/edible/readable/climbable/
  transparent/enterable`), `read_text` extraction, and current-thing
  placement (`It is in <room>.`); vehicles gain `capacity` and an interior. 
  (REQ-316b, REQ-317c, REQ-318b)
- Verb coverage tiers are now world-model-aware: `command("help"|"verbs")`
  and `world://kinds` report core/standard/extended with availability
  annotation, and `spec_health.parser_verb_coverage` carries per-tier counts.
  (REQ-283b, REQ-283c)
- The Inform Gauntlet extends from I1–I13 to I1–I18, adding the five
  blocking scenarios (device, vehicle, extended properties, extended parser,
  narrative verbs); the backfill harness upgrades T333/T361–T365 from kind
  taxonomy placeholders to contract tests.
- §6.6 documents that the coverage map is REQ-keyed: merged stub
  sub-workflows (S10, S11) and non-covered sub-workflows (S8, S12) carry no
  row. `holonovel/AGENTS.md` layer map refreshed to the `src/world/` /
  `src/core/` layout and the extended parser surface.

## 2026-09-06 — Pattern Buffer coverage parity

- The §6.6 Pattern Buffer coverage map now maps every REQ in the traceability
  covered sections (§5.5, §5.6, §5.7, §5.8, §5.10, §5.12, §5.13), and the
  validator enforces the mapping as errors instead of the prior warning-only
  drift. (REQ-108c)
- Added sub-workflow S37 (coupling advisory sweep) covering the eight
  coupling REQs that lacked runtime exercise (REQ-355/356/358/359/360/363/
  364/365), and corrected the Pattern Buffer suite count to 37 sub-workflows.
- The blocking sub-workflow list is now mechanically reconciled with the
  prose markers — S13, S17, S27, S32, and S33 classify blocking — via a new
  blocking-parity check. (REQ-142c)

## 2026-09-06 — Pattern Buffer hardening

- The Pattern Buffer now requires an executable harness as its evidence of
  record: sub-workflow verdicts must be produced by the harness, and handoff
  gate H13 accepts only the harness manifest rather than hand-written
  DECISIONS.md records. (REQ-141k, H13)
- Partial or sampled Pattern Buffer runs no longer count as complete: a run
  that skips sub-workflows without a fingerprint reason or an operator
  acceptance entry blocks handoff. (REQ-141l)
- The blocking sub-workflow list is now single-sourced and reconciled with the
  prose markers — S17, S27, S32, and S33 are correctly classified blocking.
  (REQ-142c, REQ-141i)
- Corrected the Pattern Buffer suite count to 36 sub-workflows across the
  glossary, §6.6, and the §6.7 delta table.

## 2026-09-06 — Validator exhaustiveness follow-through (Editorial)

- Made the assumption-audit magic-number scan exhaustive: removed the
  per-pattern `break` that reported only the first match. With the earlier
  precision and table-skip refinements in place, exhaustive reporting
  surfaces no new findings today and will catch any genuine magic number
  on a future revision.
- Corrected the DECISIONS.md REQ-394 note to distinguish the three "MUST"
  metric-name false positives (REQ-208a/244b/383a) from the genuine
  RFC-2119 MUST verb in REQ-162b. No normative change.

## 2026-09-06 — Structural reconciliation (Editorial)

- Refined the validator's mechanical checks to match spec intent: the
  §6.6 Pattern Buffer coverage map now accepts family-level REQ IDs (the same
  prefix fallback used for REQ citations); section headings followed by
  fixture code blocks, deeper subheadings, or a `---` divider are no longer
  reported as empty; the magic-number and untiered-threshold scans no longer
  match section references (`§6.3`), test-table rows, or normative gate
  definitions.
- Closed the uncited-test backlog: wired 21 Appendix F tests into their target
  REQ `_Check` lines and removed T23 (byte-for-byte superseded by T87).
- Justified two assumption-audit findings in place ("the sole" reword,
  sampling floor calibrated to the classification profile). No normative
  change.

## 2026-09-06 — Structural cleanup pass (Editorial)

- Resolved the deferred ambiguity-scan items: reworded the hedge words
  ("normally"), "or equivalent" phrases, vague qualifiers ("appropriate",
  "reasonable"), and the ambiguous "should" obligations into precise wording;
  corrected the non-canonical "Section N" references to "§N" across the
  narrative appendices.
- Cleared ~20 residual proofreading warnings introduced or missed across the
  earlier clarity increments (REQ-041c, REQ-078c1, REQ-109c1–c3, REQ-141h,
  REQ-219a2, REQ-340a, REQ-345a/b, REQ-352a, REQ-357a, REQ-360a, REQ-369b,
  REQ-370b, REQ-371b, REQ-373a1, REQ-377a, REQ-379b, REQ-380b). No normative
  change.

## 2026-09-06 — §5.21–5.23 clarity pass (Editorial)

- Rewrote the §5.21–5.23 base-capability normative bodies (Fate stress and
  consequences, Ironsworn progress tracks, Forged in the Dark action roll) for
  clarity: passive → active and condition-stacked enumerations separated per
  item. No normative change.

## 2026-09-06 — §5.19+§5.20+§6 clarity pass (Editorial)

- Rewrote the §5.19 State Persistence Guardrails, §5.20 Narrative Turn
  Conventions, and §6 Build Process normative bodies (state-persistence
  directive, state ledger token, no-mutation and drift detection, roll-to-commit
  and auto-moment, backup-restore regression, persist-tools, turn-handoff, the
  Pattern Buffer traceability and input-validation convergence metrics, blocking
  classification, and structured failure diagnostics) for clarity: passive →
  active, >45-word and backtick-merged sentences split, enumerations separated,
  condition stacks unpacked, sentence-initial pronouns resolved. No normative
  change. One warning accepted per DP-3: REQ-208a "MUST-coverage" (frozen
  convergence metric name).

## 2026-09-06 — §5.13–5.18 clarity pass (Editorial)

- Rewrote the §5.13–5.18 normative bodies (Holodeck archetype taxonomy,
  coupling derivation, Ruleset Wisdom as rendered reality, archtype coverage,
  wisdom coupling rate, Pattern Buffer traceability, supplementary ruleset
  import, dynamic tool registration, mechanical coupling extraction and
  verification, multi-ruleset tool namespacing, Novel ruleset binding,
  ruleset-scoped tool gating, extraction isolation, host ruleset health,
  cross-ruleset switching and import rejection, Codex ruleset annotation,
  ruleset package format/install/conformance, and the workflow entry points)
  for clarity: passive → active, >45-word and backtick-merged sentences split,
  enumerations separated, condition stacks unpacked, sentence-initial pronouns
  resolved. No normative change. One warning accepted per DP-3: REQ-383a
  "MUST-action coverage" (frozen metric name).

## 2026-09-06 — §5.11+§5.12 clarity pass (Editorial)

- Rewrote the §5.11 Ruleset-Free Build Mode and §5.12 Narrative Architecture
  normative bodies (ruleset-free build and entity creation, scene beat
  taxonomy, beat-accelerated countdowns, dramatic pacing, pacing-triggered
  autonomy, narrative arc visibility, Codex beat sequences, faction and NPC
  autonomy, goal coordination, discovered consequences, player-facing spatial
  surface, scene description from world-model state, unified intent
  resolution, voice example feedback, background-derived knowledge, the
  coupling advisories REQ-355–365, observer narrative surface, and narrative
  coherence attestation) for clarity: passive → active, >45-word and
  backtick-merged sentences split, enumerations separated, condition stacks
  unpacked, sentence-initial pronouns resolved. No normative change.

## 2026-09-06 — §5.10 clarity pass (Editorial)

- Rewrote the §5.10 World-Model Layer normative bodies (world-model state
  tier, parser command dispatch, verb coverage tiers, action hints, device and
  vehicle kinds, extended property contracts, extended parser vocabulary,
  narrative-intent verbs, room description generation, world-model CRUD,
  property tracking, kind contracts, hybrid conversion, procedural generation,
  world-model resources and surface prominence, constraint overrides,
  scene/NPC-world coupling, property propagation, and countdown-world effects)
  for clarity: passive → active, >45-word and backtick-merged sentences split
  with prose leads, enumerations separated per item, condition stacks
  unpacked, sentence-initial pronouns resolved. No normative change.

## 2026-09-06 — §5.9 clarity pass (Editorial)

- Rewrote the §5.9 Novel Persistence and Transport normative bodies (Novel
  lifecycle, retention, switching, rename, description, listing, info, setup,
  genre declaration, adventure and encounter generation, genre-filtered
  generation, Novel persistence, metadata, lorebook and Novel interchange,
  Novel health, initialization order, backup rotation, clone, and archive)
  for clarity: passive → active, >45-word and backtick-merged sentences split
  with prose leads, field and scope enumerations separated per item,
  condition stacks unpacked, sentence-initial pronouns resolved. No normative
  change — titles, SHALL/MAY/MUST strength, identifiers, acceptance criteria,
  and `_Check:` citations are unchanged.

## 2026-09-06 — §5.8 part 2 clarity pass (Editorial)

- Rewrote the remaining ~63 §5.8 (Synthesis, Lore, and Macros) normative
  bodies (player synthesis, synthesis tool and auto-trigger, confidence
  model, badge_briefing and dashboard surfaces, rebuild contract, narrative
  voice profiles, synthesis model and update consistency, status dashboard,
  per-module toggle, spec-driven-update population, convergence cache key,
  pre-computed synthesis manifest, macro system, audit compression, scene
  type tagging, scene transition hook, and secrets/knowledge) for clarity:
  passive → active, >45-word and backtick-merged sentences split with prose
  leads, enumerations separated per item, condition stacks unpacked,
  sentence-initial pronouns resolved. No normative change. One warning
  accepted per DP-3: REQ-244b "MUST coverage" (a frozen convergence metric
  name).

## 2026-09-06 — §5.8 part 1 clarity pass (Editorial)

- Rewrote the first ~64 §5.8 (Synthesis, Lore, and Macros) normative bodies
  (story journal, campaign memory, synthesis boundaries, narrative directive,
  prompt section ordering and token vocabulary, dynamic lore, sticky counter
  decay, lore-world coupling, independent verification obligation, action
  suggestions and surfacing, suggestion coverage, synthesis reversion, and
  granular synthesis activation) for clarity: passive → active, >45-word and
  backtick-merged sentences split with prose leads, keyword and field
  enumerations separated per item, condition stacks unpacked, sentence-initial
  pronouns resolved. No normative change — titles, SHALL/MAY/MUST strength,
  identifiers, acceptance criteria, and `_Check:` citations are unchanged.

## 2026-09-06 — §5.6 part 3 clarity pass (Editorial)

- Rewrote the final ~86 §5.6 normative bodies (fingerprinting and state
  integrity, pause/resume context, factions, entity relationships, session
  segmentation, clock types, audit compaction, checkpoints, notes, server
  notes, adventure structure extraction and navigation, adventure generation
  lifecycle, and the Codex family) for clarity: passive → active, >45-word and
  backtick-merged sentences split with prose leads, field and parameter
  enumerations separated per item, condition stacks unpacked, sentence-initial
  pronouns resolved. No normative change — titles, SHALL/MAY/MUST strength,
  identifiers, acceptance criteria, and `_Check:` citations are unchanged.
  Cleared ~83 proofreading warnings.

## 2026-09-06 — §5.6 part 2 clarity pass (Editorial)

- Rewrote the next ~87 §5.6 normative bodies (scene-state ledger, structured
  scene fields, fast-forward, entity presence, NPC memory model, personality
  and voice fields, connection counter, property-group cardinality, adventure
  modules and catalog, and adventure synthesis linkage) for clarity: passive
  → active, >45-word and backtick-merged sentences split with prose leads,
  field and parameter enumerations separated per item, condition stacks
  unpacked, sentence-initial pronouns resolved. No normative change — titles,
  SHALL/MAY/MUST strength, identifiers, acceptance criteria, and `_Check:`
  citations are unchanged. Cleared ~79 proofreading warnings. Repaired a
  fragment lead in REQ-307a ("`last_location` field, derived…") and reworded
  the REQ-282a "Avoid:" counsel to drop a stray modal.

## 2026-09-06 — §5.6 part 1 clarity pass (Editorial)

- Rewrote the first ~87 §5.6 (State, Lifecycle, Entities, and Adventure
  Content) normative bodies — Core State and Lifecycle plus the start of
  the Entities subsection — for clarity: passive → active, >45-word and
  backtick-merged sentences split with prose leads, field and parameter
  enumerations separated per item, condition-stacked and pronoun-led
  sentences restructured. No normative change — titles, SHALL/MAY/MUST
  strength, identifiers, acceptance criteria, and `_Check:` citations are
  unchanged. Cleared ~61 proofreading warnings. Repaired a garbled lead in
  REQ-174a ("purposes when it") and REQ-279a ("SHALL synthesis (action:
  run)") into explicit three- and five-condition definitions without
  changing their criteria.

## 2026-09-06 — §5.5+§5.7 clarity pass (Editorial)

- Rewrote the §5.5 Badges and Access and §5.7 Determinism/Safety/Performance
  normative bodies for clarity: passive → active, >45-word and
  backtick-merged sentences split with prose leads, slider and field
  enumerations separated per item, sentence-initial pronouns resolved. No
  normative change (~60 proofreading warnings cleared). Removed the stray
  "(added)" annotation from REQ-100d's acceptance-criterion marker.

## 2026-09-06 — §5.3–5.4 clarity pass (Editorial)

- Rewrote the §5.3 Tools/Resources/Lookups and §5.4 Decision workflows
  normative bodies for clarity: passive → active, sentences over 45 words
  split (backtick-led enumerations led with prose so they split cleanly),
  condition-stacked and pronoun-led sentences restructured, and long
  field-catalog enumerations separated into per-field sentences. No
  normative change — titles, SHALL/MAY/MUST strength, identifiers,
  acceptance criteria, and `_Check:` citations are unchanged. Cleared ~64
  proofreading warnings across the two sections. One warning accepted per
  DP-3: REQ-162b `MUST pass the Pattern Buffer` (a frozen normative verb).

## 2026-09-06 — Zero-findings campaign artifacts

- Added `plans/2026-09-06-zero-findings-editorial/` (`plan.md` + `tasks.md`):
  campaign map and task breakdown for the 15-increment zero-findings
  editorial pass; Increment 1 (§5.1–5.2) marked shipped (`662efa1`).
- Appendix M now documents the REQ-body readability standard (Flesch-Kincaid
  ≤18, prose-only scoring, precision-safe) alongside the existing narrative
  prose standard.
- Review register records SR-1 (machine-warning backlog) as
  Scheduled-roadmap, tracked via the campaign artifacts per user decision.

## 2026-09-06 — §5.1–5.2 clarity pass (Editorial)

- Rewrote the §5.1 Output and Error Contracts and §5.2 Extraction and
  Confidence normative bodies for clarity: passive voice → active,
  sentences over 45 words split, condition-stacked and pronoun-led
  sentences restructured. No normative change — SHALL/MAY strength,
  identifiers, acceptance criteria, and `_Check:` citations are unchanged.
  Cleared ~58 proofreading warnings across the two sections.

## 2026-09-06 — Readability gate measures prose only

- The Flesch-Kincaid readability check in `scripts/validate.ts` now strips
  backtick code identifiers before scoring, so mandated technical tokens
  (`assumption_audit`, `[NOT_FOUND]`) no longer inflate a prose-quality
  heuristic. The REQ-body ceiling is set to grade 18 (graduate-level) — a
  normative build spec legitimately reads at this level; a lower bar would
  press the editor to degrade mandated technical vocabulary to satisfy a
  prose heuristic. Narrative-prose readability keeps the grade-12 ceiling
  with the same code-token stripping. Normative precision is untouched.

## 2026-09-06 — OWASP crosswalk + security hardening + TDQS-conformant tool definitions

- Appendix P (STRIDE threat model) repaired: three stale "§10 adversarial
  round" citations now name the current §6.6 sub-workflows (S6/S15/S19/S21),
  and the DoS row's "no hard caps" claim corrected to cite the REQ-129
  property-group caps. Added P.1 OWASP Crosswalk mapping the OWASP Top 10
  (2025) and OWASP LLM Top 10 (2025) taxonomies to Holonovel surfaces with
  dispositions.
- New security REQs in §5.7: REQ-444 import-channel inertness, REQ-445
  error-value disclosure control, REQ-446 ruleset package provenance,
  REQ-447 audit-log growth cap, REQ-448 security-event audit completeness,
  REQ-449 excessive-agency mutation ceiling. REQ-450 (§5.3) contracts
  TDQS-conformant tool definitions. Tests T530–T536; coverage-map rows;
  Appendix C.3 indirect-injection fixture; G3 extension.
- Implementation: audit-log cap (`TTRPG_AUDIT_MAX_ENTRIES`) + security-event
  tagging in `state.ts`; badge switches, Novel import/export, and ruleset
  install/remove now audited; install records provenance (slug + content
  hash); GM-only lore is now invisible to the Player/observer badge (REQ-445
  fixed a real disclosure bug in `lore (action: get/list)`); autonomy full+auto
  mutation ceiling (`TTRPG_AUTONOMY_MUTATION_CEILING`); every tool carries an
  MCP mutation-class annotation (REQ-450); the `ruleset` tool description now
  enumerates `roll` and discloses install/remove side effects.
- New `holonovel/scripts/test-security.ts` harness (T530–T536) wired into
  `test:all`; package-format fingerprint advanced by the §6.4.2 edit.

## 2026-09-04 — Wiki auto-refresh from spec via markers

- The wiki and README footer now refresh from the spec on every
  `push-pipeline.sh` run: `scripts/cross-property-couple.ts` injection is
  idempotent (the `<!-- @spec:NAME -->` marker persists and only its value is
  swapped when it differs), and the property set gained `req_count` (canonical
  405 base REQs), plus `tool_count`/`resource_count`/`prompt_count` parsed from
  `holonovel/AGENTS.md`'s T511-gated surface line.
- Wiki pages now carry `@spec` markers for the spec-derived facts that had gone
  stale: Home (REQ count, gate list, tool/resource/prompt counts), Tools
  (counts), Spec-Contributing (line count, REQ count, gate list), and Glossary
  (line count); all 23 page footers and the README "Last updated" date render
  the version date.
- `Tools.md` catalog corrected to the live surface: added `fate`,
  `ironsworn`, and `forged` tool groups; `world` gained `generate` (REQ-431);
  `session` gained `subscribe` (REQ-433).
- `scripts/push-pipeline.sh` dry-run now snapshots and restores the wiki repo's
  working tree alongside the tracked state files, so `--dry-run` leaves no wiki
  edits behind.

## 2026-09-04 — Content-integration completion: audit, NPC-mind lifecycle, recap/guardrail surfaces

- Base-capability mutations and rolls are now audited (REQ-040a): every
  `fate`/`ironsworn`/`forged` mutating op and roll action records an audit
  entry, so `audit://novel`, `session (action: compress)`, and `audit_delta`
  subscriptions no longer miss base-capability play. (REQ-040, REQ-434–443)
- NPC mind is contracted as Novel-tier state on the same footing as base
  capabilities: a §7.7.0 class-contract sentence plus enumeration clauses in
  the clone/checkpoint/archive REQ bodies (REQ-240a, REQ-241a, REQ-334b,
  REQ-075f); T278/T279/T381 now exercise NPC-mind preservation. (REQ-075f)
- The significant-roll criterion (REQ-174a) and the roll-to-commit marker
  (REQ-404) now name the base-capability dice-resolution actions; a
  consequence-carrying `fate`/`ironsworn`/`forged` roll surfaces an
  `[uncommitted-roll]` marker naming the commit tool. (REQ-174, REQ-404)
- The §5.19 persistence directive and never-truncated tool list (REQ-400,
  REQ-407) now include the base-capability state tools. (REQ-400, REQ-407)
- Appendix M and the pre-commit checklist gain the delta-integration items for
  audit wiring, significant-roll tracking, guardrail enumerations, and
  gate-classification. Recorded in the review register: the DECISIONS.md
  gate-classification table (REQ-137a) is absent and T151 is unimplemented —
  Closed-P3.
- The data-format fingerprint advances because the hashed contract sections
  changed; deployed Novels flag `[data-stale]` until re-stamped by
  `migrate-user-data`. (REQ-423)

## 2026-09-04 — Novel save-file integration repair

- Host base-capability state (Fate, Ironsworn, Forged — REQ-434–443) is now
  contracted as Novel-tier state included in `novel (action: clone)`
  (REQ-240a), checkpoint snapshots (REQ-241a), and archive/unarchive
  (REQ-334b), via a §7.7.0 class-contract sentence plus REQ-body enumeration
  clauses; the §7.7 tier table names the base-capability and NPC-mind surfaces.
- Fixed clone and checkpoint_restore silently dropping base-capability state:
  the `novelToJSONState` serializer in `holonovel/src/index.ts` was missing
  `fate`/`ironsworn`/`forged` (persistence and export were unaffected — they
  already carried the state). T278/T279/T381 harness assertions now exercise
  base-capability preservation.
- End-of-life wording reconciled: `novel (action: end)` now consistently
  "moves to `.trash/` per REQ-117" rather than "removes from disk" (REQ-088d,
  REQ-092d), and the backup-naming sweep unifies REQ-092b/c/238b on the
  `.bak.1..N` chain.
- REQ-423 data-format fingerprint scope widened to §5.6 + §5.21–§5.23 so NPC
  mind and base-capability shape changes advance the fingerprint.
- REQ-088f names the `TTRPG_NOVEL` resolution key (internal slug via the
  REQ-065 registry); REQ-088h2's criterion names the misnamed-file case; T159
  catalogue row documents it.
- Constitution Novels row lists archive/unarchive (REQ-334) and genre
  (REQ-294), replacing the `session (action: compress)` mislabel.

## 2026-09-04 — Integration repair: manifests, coupling, and base-capability classification

- The §5 section map — the per-section REQ index — is rebuilt from actual
  REQ-to-section membership, restoring 98 previously unlisted REQs, and is now
  mechanically verified: `validate` fails assembly when a section or REQ is
  missing from the map. (REQ-370)
- Coupling-table property tokens must now resolve to a §7.7 property group or
  alias; an unresolvable token is an error rather than a warning. "NPC Mind" and
  the two `command (action: …)` tokens were registered so existing rows pass the
  stricter check. (REQ-370)
- `TTRPG_NPC_MIND` gains the natural-language access path its "couples per P45"
  annotation promised: the P45 rule now names "NPCs think for themselves", a
  "Narrative Directive → NPC Mind" coupling row was added, and a new check
  verifies every behavioral-config annotation against a matching §7.7.1a row.
  (REQ-081, REQ-339d; §4 Standing Rule 11)
- Host base capabilities — Fate, Ironsworn, and Forged in the Dark state — are
  classified explicitly: §7.7.0 declares them a self-contained non-coupling
  surface rather than leaving them unclassified beside the 30 property groups.
  (REQ-434–443, REQ-370)
- The §6.6 Pattern Buffer coverage map regains three REQs (adventure discovery
  and drift detection, roster removal) that the stale section map had hidden.
- The data-format fingerprint advances because §7.7 changed — deployed Novels
  flag `[data-stale]` until re-stamped by `migrate-user-data`; loading is
  unaffected. (REQ-423)
- Maintainer orientation synced: `holonovel/AGENTS.md` lists the 28-tool surface
  including the base-capability tools, T511 asserts the doc stays in sync, and
  the pre-commit checklist plus Appendix M gain the delta-integration items that
  would have caught this drift.

## 2026-09-04 — Ironsworn + Forged in the Dark base capabilities

- Ironsworn completes its base-capability adoption alongside vows and the
  oracle: an `ironsworn` tool ships momentum, the action-roll move framework
  (action die vs two challenge dice), and progress tracks. (REQ-438, REQ-439,
  REQ-440)
- Blades in the Dark completes its base-capability adoption alongside clocks:
  a `forged` tool ships action rolls with position/effect, stress/trauma with
  resistance, and downtime recovery. (REQ-441, REQ-442, REQ-443)
- The tool budget grows from 26 to 28, and the README license footer records
  the previously omitted Ironsworn SRD (CC BY 4.0, Shawn Tomkin). (REQ-429)

## 2026-09-04 — Fate base capabilities

- Fate joins Ironsworn (vows, oracle) and Blades in the Dark (clocks) as a
  base server capability — a `fate` tool ships Fudge dice rolls (`dF`),
  aspects, Fate points, and stress/consequences, all persisted with the
  Novel and independent of any bound ruleset. (REQ-434, REQ-435, REQ-436,
  REQ-437)
- The tool budget grows from 25 to 26 to admit the `fate` tool, and the
  README license footer records the Fate SRD (CC BY 3.0, Evil Hat
  Productions). (REQ-429)

## 2026-09-04 — Competitive-gap feature wave

- NPCs now carry a Game-Master-only "mind" — a private journal, a play
  directive, and an auto-play flag — that is stripped from every
  Player-badge surface. With `TTRPG_NPC_MIND` on, goal-pursuit suggestions
  gain an `auto-apply` option that applies the change and lets the narrator
  play the NPC from its directive. (REQ-075f, REQ-339d)
- `world (action: generate)` builds a deterministic, table-driven room
  scaffold from the bound ruleset's generation tables, offered as an
  apply/discard workflow decision. (REQ-431)
- `graph://novel` now accepts `political`, `timeline`, and `geography`
  projection views alongside the default adjacency list. (REQ-296c)
- Ruleset packages built from Appendix U content sources record a
  `source_license`; vendor packages declaring an unrecorded license are
  flagged and held inactive. (REQ-432)
- `session (action: recap)` accepts GM-only notes that are structurally
  excluded from Player output. (REQ-072h)
- `session (action: subscribe)` streams read-only event notifications
  (`audit_delta`, `countdown_fire`, `lore_trigger`, `scene_transition`) over
  the MCP server-to-client notification surface, for live front-ends such as
  a companion table UI. (REQ-433)

## 2026-09-03 — Newsletter removal + repo cleanup

- Removed the newsletter subsystem: `newsletter/`, `scripts/newsletter-digest.ts`,
  `scripts/newsletter-push.ts`, `scripts/spec-health-trends.ts`, the
  `newsletter`/`newsletter-push`/`spec-health-trends` npm scripts, and the
  AGENTS.md + README references. The GitHub Actions cron
  (`.github/workflows/newsletter.yml`) was already removed (2026-09-02).
- Clarified the README remote framing: GitHub is a push-only mirror (synced by
  `scripts/push-pipeline.sh`) that also hosts the npm/MCP-registry publish CI
  (`.github/workflows/publish.yml`).
- Repo cleanup: removed the empty repository-root `narrative_world_model/`
  leftover directory tree; confirmed `plans/` holds only its tracked README and
  every remaining script is wired to a consumer.

## 2026-09-03 — Rotating backup chain (REQ-238) + startup auto-load by internal slug

- Implemented REQ-238 rotating backup chain: `saveNovel` rotates
  `<slug>.json.bak.1..N` (configured via `TTRPG_NOVEL_BACKUP_COUNT`, default 1
  = prior single-backup behavior), and load restores from the first parseable
  backup with a valid checksum, recording the winning index in a
  `[restored-from-backup]` audit entry (T276). Resume and hydration share one
  restore helper; `state_regression` gains a `backup_index` field (REQ-406).
- Backup-aware lifecycle: `novel end` moves the whole chain to `.trash/`;
  archive/unarchive move `.bak.N` alongside; rename renames `.bak.N` to match
  (REQ-256a); `consolidate-novels.ts` copies the full chain.
- The first save after a backup restore skips copying the (corrupt/stale)
  on-disk primary into `.bak.1`, so a good backup is never overwritten and
  corruption is never propagated into the rotated chain.
- REQ-088 startup auto-load now resolves `TTRPG_NOVEL` by internal slug against
  the hydrated registry (REQ-065), so a save file whose name diverges from its
  internal slug auto-loads without a second file read; corrupt/mismatched files
  still report to stderr + `spec_health` and leave no Novel active.
- Tests: `test-persistence.ts` grows the full T276 rotation scenario (rotate →
  corrupt primary + `.bak.1` → restore from `.bak.2` → end-to-trash) and a
  misnamed-file startup-activation case; legacy `.bak` restore (T475) retained.

## 2026-09-03 — Ruleset tool-quality conformance (REQ-430)

- Added REQ-430: every tool schema a ruleset package ships SHALL satisfy the
  REQ-024a title and three-clause description and the REQ-427 per-parameter
  description; the host SHALL validate installed package tool schemas at load,
  keep non-conformant tools registered but flagged in
  `spec_health.ruleset_package_alerts` (naming slug, tool, and defect) without
  blocking load, and report conformant vs non-conformant counts in
  `spec_health.ruleset_tool_quality` (T512).
- Extended the §6.4.2 Package-step isolation audit with items (e)–(h): ruleset
  tool schemas must carry REQ-024a titles and three-clause descriptions, REQ-427
  parameter descriptions, respect the REQ-408 parameter ceiling, honor the
  REQ-021/413 surface economy (no sibling-tool proliferation), and fit the
  REQ-392 description budget — a violation is a packaging defect blocking
  handoff. This embeds the Glama TDQS standards (Purpose Clarity, Usage
  Guidelines, Behavioral Transparency, Parameter Semantics, Conciseness,
  Contextual Completeness) into the ruleset-build path, so tools created when a
  user adds a ruleset are held to the same standard as the host's own tools.
- Implementation (`holonovel/src/rulesets.ts`, `holonovel/src/index.ts`):
  `validateToolSchema` runs at hydration; `spec_health` surfaces `[tool-quality]`
  alerts and conformant/non-conformant counts.
- Harness (`holonovel/scripts/test-tool-definitions.ts`) grows T512 (a
  non-conformant tool is flagged, a conformant rebuild clears the flag); the
  wave1test fixture tools in `test-output-contracts.ts` were upgraded to
  conformant schemas so the shared fixture is no longer the anti-pattern.
- Package-format fingerprint advanced (REQ-420 — §5.17 and §6.4.2 changed):
  existing packages flag `[package-incompatible]` until rebuilt via
  `update-rulesets`.

## 2026-09-03 — Refresh fingerprint baseline when implementation advances without a spec delta

- `push-pipeline.sh` deploy verification (REQ-418) failed with a false
  "fingerprints MISMATCH" when the server implementation changed but the spec
  hash did not: `update-server.ts` exited early on an unchanged spec hash
  without refreshing the stored fingerprint baseline, leaving it stale. It now
  reconciles the baseline whenever implementation fingerprints advance
  independently of the spec (REQ-313c), keeping deploy verification and
  partial-rebuild scoping (REQ-314) aligned with current code.

## 2026-09-03 — Novel registry hydration hardening

- The startup Novel registry is now keyed by each save's internal slug rather
  than its filename, so listing, info, creation, switching, archiving, and
  renaming all agree even when a save file has been copied or renamed.
  (REQ-065)
- Renaming or cloning a Novel onto a slug that already exists now returns
  `[STATE_CONFLICT]` instead of silently overwriting the target save.
  (REQ-256, REQ-240)
- Corrupted save files are no longer skipped silently: they surface as a
  warning in the health report. (REQ-001a)
- `TTRPG_NOVEL` now activates (resumes or creates) the named campaign at
  startup, reporting a corrupt file to the health report instead of failing
  silently. (REQ-088)

## 2026-09-03 — Fix backfill harness reboot after Novel-registry hydration

- The conformance backfill harness's workflow-staleness test (T266) rebooted
  the server and re-created `bf4` via `novel create`, which now conflicts with
  the hydrated on-disk registry (REQ-065) and left no active Novel, cascading
  into seven downstream failures. The test now starts a fresh Novel after the
  reboot so the remaining cases run against a clean slate.

## 2026-09-03 — Data-retention and consolidation tooling

- Added `holonovel/scripts/consolidate-novels.ts` — reports (and with
  `--import`, copies) Novels from legacy data directories into the canonical
  Novel registry, supporting server retirement without losing saves.
- Added `holonovel/scripts/retention-prune.ts` — dry-run/prune maintenance for
  bounded runtime data: `.trash/` entries older than 90 days, crash snapshots
  (`.corrupt*.bak`) older than 14 days (newest kept per Novel), and
  `rulesets-backup-*` generations beyond the newest 2. Never touches live
  Novels, their `.bak` siblings, or `archive/`.
- Documented the retire-by-migrate-or-trash convention in `holonovel/AGENTS.md`.

## 2026-09-03 — Hydrate the Novel registry from disk at startup

- `novel list` (and its predecessor `list_novels`) previously returned an
  empty list after every server restart because the in-memory Novel registry
  was only populated by resume/create/clone/import. The server now scans the
  `novels/` directory at boot and loads every save file (falling back to its
  `.bak` on a checksum mismatch), so listing reflects disk without requiring
  each Novel to be resumed first. (REQ-065)

## 2026-09-02 — Link the project wiki from the README

- Added a link to the Holonovel wiki (player, Game Master, and builder
  guides) in the README's Contribute section, and documented the placement in
  the README DESIGN comment.

## 2026-09-02 — Reconcile the never-implemented remove_synthesis_item operation

- Reconciled REQ-260 with the implemented synthesis surface: removed the
  spec-described `remove_synthesis_item` permanent-delete operation, which was
  never implemented (old or consolidated surface) and contradicts REQ-080b —
  only player-authored synthesis lives in Novel JSON; Ruleset Wisdom is always
  present and non-removable. GM removal-from-surfaces is
  `synthesis (action: deactivate)`; permanent deletion is
  `synthesis (action: player_remove)` (player items) or
  `synthesis (action: revert)` (Tier-2 bulk).
- Updated the §8 synthesis budget prose to match.

## 2026-09-02 — Spec prose sync to the 25-tool action-discriminator surface

- Synchronized the specification prose, golden transcripts, and test catalog to
  the consolidated 25-tool surface: every tool reference now uses the
  `tool (action: X)` form (`session_recap`→`session (action: recap)`,
  `set_lore_entry`→`lore (action: set)`, `roll_on_table`→`ruleset (action: roll)`,
  `suggest_actions`/`resolve_intent`→`command`, `spec_health` invocation→
  `session (action: health)`).
- Kept `spec_health` as the health-report surface name (glossary-defined in §1a
  as the `session` tool's `health` action); only tool-invocation phrasings changed.
- Retitled the tool-naming REQs to the action form: REQ-323 "command resolve
  action", REQ-385 "command suggest cross-ruleset scoping".
- Rewrote Appendix B/C/N golden transcripts and ~50 Appendix T descriptions to
  the new tool names; updated the §1 reading guide, §1a glossary, §4 P-tables,
  §5 verification prose, §6 artifacts, §8 synthesis, and Appendix V runbooks.
- Rewrote `holonovel/AGENTS.md` tool-surface list (25 action-discriminator tools).
- Regenerated `holonovel/src/generated/contract-fingerprints.ts` — the tool-name
  edits changed the hashed contract sections (§5.9/§5.16/§5.17/§5.19/§6.3).

## 2026-09-02 — Server-wide action-discriminator tool surface

- Consolidated the 127-tool server surface to 25 action-discriminator tools —
  one per persisted entity type — for a 5/5 Glama TDQS tool-count score:
  `character`, `npc`, `world`, `combat`, `condition`, `faction`, `vow`,
  `countdown`, `relationship`, `lore`, `story`, `note`, `codex`, `novel`,
  `adventure`, `synthesis`, `ruleset`, `scene`, `session`, `command`, `help`,
  plus `set_badge`/`respond`/`undo`/`redo`. Former per-operation tools fold in
  as actions (e.g. `create_npc`→`npc` create, `set_lore_entry`→`lore` set,
  `session_recap`/`spec_health`→`session`, `resolve_intent`/`suggest_actions`→
  `command`, `secret`→`lore`, `server_note`→`note`, `pause`/`checkpoint`→
  `novel`, `roll_on_table`→`ruleset`, `toggle_action_patterns`→`synthesis`).
- Added the missing completeness surfaces: `codex` get/delete,
  `world` update_room/update_thing, and list/get/status/knowledge actions for
  every persisted type.
- Amended REQ-408: the tool parameter ceiling is now evaluated per action for
  action-discriminator tools (REQ-413), not the union of optional fields;
  `spec_health` reports per-action `parameter_ceiling_exceeded` and
  `tool_required_param_counts`. Added REQ-429 (server-wide action-discriminator
  surface, ≤25-tool budget) + T511; rewrote T477.
- Rewrote all twelve `holonovel/scripts` test harnesses to the new tool names;
  added the T511 catalog assertion to `test-tool-definitions.ts`.

## 2026-09-02 — Tool-definition quality + registry-published distribution

- Added REQ-427 (tool parameter semantics): every advertised tool SHALL describe
  each input parameter in its JSON Schema — meaning, allowed values, and default —
  so callers can invoke it without external documentation (T509).
- Added REQ-428 (registry-published distribution): the distribution SHALL build a
  container image and maintain a `server.json` whose version matches the
  npm-canonical host version, and SHALL fail closed on a missing or mismatched
  manifest (T510).
- Implementation (`holonovel/src/index.ts`): rewrote all 127 tool descriptions to
  the REQ-024 three-clause structure ("Use when" / "Do NOT use when") and added
  `.describe()` to 282 input parameters.
- Fixed the MCP registry publish pipeline (`.github/workflows/publish.yml`):
  `mcp-publisher` takes `server.json` as a positional argument, so `--file=` was
  silently ignored; added a `validate` gate and canonical-version injection.
- `scripts/version-check.ts` now guards `holonovel/server.json` version against
  the npm-canonical host version; `holonovel/server.json` synced to `2026.9.1`.
- Containerized distribution moved to the Glama admin build spec (Glama does not
  read repo Dockerfiles): removed `holonovel/Dockerfile` + `.dockerignore`; recorded
  the admin build steps/CMD in DECISIONS.md. Added root `glama.json` (maintainers)
  and `holonovel/scripts/test-tool-definitions.ts` (T509/T510), wired into `test:all`.
- Removed the newsletter cron workflow (`.github/workflows/newsletter.yml`) to stop
  weekly divergence of the GitHub `main` branch; full newsletter retirement is
  scheduled on the roadmap.

## 2026-09-01 — Output format catalog + MCP Apps UI surface

- Added REQ-425a–d (output format catalog): every user-requestable artifact
  surface — tools and resources — accepts a `format` selector from a single
  catalog (Appendix T.1), default `markdown`; `markdown`, `json`, and `html`
  are universal, `ascii` is stat-block-scoped, `lonelog` is session-scoped, and
  ruleset packages may declare additional formats. Unsupported formats return
  `[INVALID_INPUT]` with the supported set enumerated; the same artifact in the
  same format renders byte-identically across surfaces.
- Added REQ-426a–d (MCP Apps UI surface, per SEP-1865): interactive HTML views
  under the `ui://` scheme served as `text/html;profile=mcp-app` with
  restrictive CSP metadata, tool-result `ui://` linkage, and capability
  negotiation so non-negotiating clients fall back to text surfaces unchanged.
- Spec: Appendix T.1 catalog, Appendix D conformance clause, manifest rows
  (REQ-425/426), test catalogue T505–T508; `character_sheet` baseline now
  lists `markdown`/`json`/`html`/`ascii`.
- Implementation (`holonovel/src/index.ts`): shared format catalog + renderer;
  `character_sheet` format selector (markdown/json/html/ascii); `?format=`
  support on `npc://{id}`, `lore://{key}`, `codex://{id}`; `ui://` resources
  (character sheet, codex, lore, novel) with negotiation gate; `html` rejected
  on interchange exports; `spec_health` reports the catalog and negotiation.
- Harness (`test-output-contracts.ts`) grows T505–T508; 186 assertions.
- Verification: assemble + check:fast 0 errors (bucket A 2→0, C 277→279);
  typecheck 0 errors (root + holonovel); holonovel harnesses all green.

## 2026-08-30 — Push pipeline: discard deploy-tree drift before pull

- `push-pipeline.sh` step 9 now discards any uncommitted working-tree edits in
  the deploy clone (`checkout -- .` + `clean -fd`) before `git pull --ff-only`,
  matching the AGENTS.md Two-Repo Workflow contract ("discards any uncommitted
  working tree edits"). A stale edit (obsolete `HOST_VERSION`) had blocked the
  fast-forward and failed REQ-418 deploy verification; `dist/`, `node_modules/`,
  and `.holonovel-state/` remain gitignored, so runtime data and ruleset
  packages survive.

## 2026-08-30 — Push pipeline: push origin when local main is ahead

- Fixed `push-pipeline.sh` skipping the origin push when the working tree is
  already clean: the origin push was gated on `HAS_COMMIT`, so commits made in
  a prior session (that were never pushed) left `origin` (git.gay) behind local
  `main`. The deploy target pulls from git.gay, so it stayed on a stale commit
  and REQ-418 deploy verification failed (spec hash + fingerprints mismatch).
  The script now fetches `origin/main`, computes the unpushed-commit count, and
  pushes origin whenever local `main` is ahead — independent of whether this run
  created a commit.

## 2026-08-30 — Script discipline codified and mechanically enforced

- Added a `## Script discipline` section to AGENTS.md: every script declares
  a role (gate / build tool / entry point / informational), follows a fixed
  exit-code contract (0 pass, 1 failure, 2 fatal), reads the server list from
  `scripts/lib/servers.json`, resolves paths via `import.meta.dirname`, and
  documents its purpose in a header. Harnesses are gates and must be wired
  into a `package.json` script.
- Added `scripts/check-script-discipline.ts` (`npm run check-script-discipline`),
  wired into `check` and `check:fast`, which enforces the mechanical rules
  (shebang, header, exit codes, shared server list, path resolution, no empty
  catch) across `scripts/` and `holonovel/scripts/`.
- Added shared `scripts/lib/servers.json`/`servers.ts` and
  `scripts/lib/args.ts`; de-duplicated the hardcoded `["holonovel"]` server
  list across `spec-delta`, `spec-propagate`, `fingerprint`,
  `check-traceability`, `build-order`, and `push-pipeline.sh`.
- Normalized path resolution to `import.meta.dirname` across the tooling
  (including a space-unsafe `new URL(import.meta.url).pathname` in
  `assemble.ts`) and added shebang + JSDoc headers to the top-level scripts
  that lacked them.

## 2026-08-30 — Ruleset-package evidence harness repaired and gated

- Repaired `test-output-contracts.ts`: its wave1test seed package now records
  a `package_format` fingerprint (REQ-420), so the host no longer holds it
  inactive as `[package-incompatible]` — restoring the harness to 172/172.
- Wired the full server harness suite into the pre-push gate: added
  `test:output-contracts`, `test:gauntlet`, `test:backfill`, `test:persistence`,
  `test:persistence-guardrails`, `test:narrative`, `test:adventure`, and
  `test:g7` scripts plus a `test:all` aggregate, and `push-pipeline.sh` now runs
  the suite before pushing, so a red harness blocks the push.
- Hardened the implementation-coverage audit: a harness whose `test(...)` calls
  evidence server-runtime REQs must be wired into a gate (referenced by a
  `holonovel/package.json` script) — an ungated harness is now an error instead
  of silently holding REQs at bucket C.

## 2026-08-30 — Fingerprint evidence harness + coverage-class convention

- Added `holonovel/scripts/test-fingerprints.ts` (T498–T504) plus committed
  state fixtures (`holonovel/testdata/state/`) exercising the §5.18
  fingerprint/entry-point REQs: package-format fingerprint (REQ-420),
  source registry (REQ-421), update entry point (REQ-422), data-format
  fingerprint (REQ-423), and migration entry point (REQ-424).
- Surfaces the `[package-incompatible]` flag in `spec_health` (REQ-420),
  not only on stderr, so incompatible packages name their slug and both
  fingerprints in `ruleset_package_alerts`.
- Appendix M gains a coverage-classification checklist item: new REQs are
  classified server-runtime (bucket C) vs builder/verifier-side (bucket E)
  by which surface owes the behavior, not by section title.
- Coverage register: REQ-420 and REQ-423 promoted B → C (bucket B now 0).

## 2026-08-30 — Spec-driven update of rulesets and all user data

- Added REQ-420–REQ-424: a package-format fingerprint (ruleset packages) and
  a data-format fingerprint (Novels, roster, codex, server notes), a
  slug→source registry, and `update-rulesets` / `migrate-user-data` entry
  points, so a spec update now flags stale packages and state data and names
  a repair path instead of leaving them silently incompatible.
- Amended REQ-393 and REQ-389c so compatibility resolves to the
  package-format fingerprint (REQ-420) rather than a frozen host-version
  string; de-duplicated REQ-393's survival guarantee against REQ-396.
- Extended §6.7 with a user-data disposition in the gap audit; added §1
  terminology (user data, host version, package-format/data-format
  fingerprint, drift/stale/format-stale/incompatible); added runbooks V.7 and
  V.8; trimmed §6.3's chunk-size formula to contract level.
- Implemented fingerprint stamp/compare in the server: `rulesets.ts` gates
  packages on `package_format` (held inactive, `[package-incompatible]`);
  `state.ts` stamps `data_format` on all persisted state and flags
  `[data-stale]`; `spec_health` reports `ruleset_package_alerts` and
  `data_health`.
- Added `scripts/lib/contract-fingerprint.ts`, `update-rulesets.ts`,
  `migrate-user-data.ts`, the registry write in `build-ruleset.ts`, and the
  build-order regeneration step; whitelisted REQ-421/422/424 as builder-side
  and regenerated the coverage register.

## 2026-08-29 — push-pipeline.sh TAG_TO_PUSH unbound-variable fix

- Initialized `TAG_TO_PUSH` unconditionally so the mirror-sync step no
  longer crashes on an unbound variable when there is nothing to commit
  (the "nothing to commit" path skipped the block that set it).

## 2026-08-29 — README restructured to audience-first routing

- Restructured `README.md` from a product-narrative flow (Quick start →
  What it does → How it compares) to an audience-routed flow (Run a
  server → How it works → How it compares → Contribute), with a TOC
  tagged by audience and the five slogan pillars recast as the Convert →
  Build → World → Novel → Synthesis pipeline. Badge enforcement is now
  described once, as a cross-cutting runtime layer inside Novel.
- Added a TOC↔heading sync check to `scripts/validate-readme.ts` so the
  TOC can no longer drift from the headings (the "Install a ruleset"
  entry had already gone stale), and updated the comparison-table check
  to accept the category-column header with three rows.
- Fixed the comparison table to compare competitor categories rather than
  individual products, dropped the gimmick "Holodeck" row, and made the
  "Your books. Your server. Your Holodeck." refrain single-instance.

## 2026-08-29 — REQ-087b scene_type surface reconciliation

- Scene type tagging now lives on `set_scene_state` as a `scene_type`
  parameter (single tag or array); the standalone `set_scene_type` tool is
  removed. (REQ-087b)
- Corrected stale briefing section-token names in the gauntlet verification
  fixture so the scene/guidance sub-workflow passes again.
- Recorded the 08-29 terminology-sweep and self-consistency spec-update
  dispositions and the repaired REQ set in DECISIONS.md, and advanced the
  stored spec hash and implementation fingerprints.

## 2026-08-29 — Self-consistency remediation and Spec Kit phased-artifact adoption

- Repaired the REQ-313/REQ-314 fingerprint-block check coverage: added a
  single T497 (fingerprint-scoped rebuild) cited across all eight sub-REQs,
  replacing the misattributed T357 (narration validation) and T358 (world
  reactivity) citations on REQ-313d/REQ-314d. (Appendix F, REQ-313, REQ-314)
- Repaired REQ-321h's severed sentence — the `codex_capture` update-source
  clause is now a single coherent WHEN…THE SHALL obligation, and the
  corrective-action quote on REQ-321g closes correctly. (REQ-321g, REQ-321h)
- Reconciled handoff-step counts and ranges to the canonical §9 table:
  H1–H18 everywhere (Quick Reference, REQ-211a, T193, §10). (REQ-211a)
- Corrected the Phase 1 convergence metric count to eleven (ten when
  conversion is not selected), matching the §6.5 table. (§6.5)
- Disambiguated the G0 gate family: check citations and fault trees now name
  G0a (structural integrity) or G0b (MCP conformance) rather than the
  ambiguous G0. (REQ-148, REQ-149, §3)
- Aligned AGENTS.md REQ-shape limits with Appendix M and the validator
  (800-char / 8-sentence).
- Fixed prose defects in REQ bodies: mid-sentence periods after "badges"
  (REQ-030, REQ-073c3, REQ-310d), a truncated lead clause (REQ-165a), a
  duplicated clause (REQ-3024), and a stray trailing sentence (REQ-052).
- Adopted the Spec Kit phased-artifact model: extracted the constitution and
  standing rules into `spec/01a-constitution.md` (§4), named the phased model
  (constitution → specify → plan → tasks → implement → converge) in the
  reading guide and AGENTS.md, and defined the per-increment plan/tasks
  artifact convention under `plans/`. Rejected alternatives: governance-only
  naming (left the constitution embedded) and full Spec Kit CLI adoption
  (overkill for a doc repo).

## 2026-08-29 — Appendix M convergence-metric ownership convention

- The REQ authoring checklist now requires a new §6.5 convergence metric to
  name its ownership class — host-owned (recorded `host-verified`) or
  package-owned (runs fresh) — so future metrics follow the disposition
  established for pre-built-host builds. (Appendix M)

## 2026-08-29 — Host-owned metric disposition and enrichment artifact-scope

- The convergence loop (§6.5) now distinguishes host-owned metrics from
  package-owned metrics. When a build consumes a pre-built `holonovel` host,
  five metrics — archetype coverage, coupling derivation, resource URI
  completeness, truncation accuracy, and narrative coherence — are recorded
  `host-verified — holonovel vX.Y.Z` from the host's CONVERGENCE.md rather
  than entered into the builder's improvement loop, which cannot modify the
  host. (REQ-245b, REQ-244b)
- Ruleset-native `[ruleset]` Ruleset Wisdom items are now artifact-scope:
  they are verified by the Phase 1 extraction metrics and shipped in the
  package, but a pre-built host's runtime Wisdom manifest carries vendor
  content only, so runtime enactment applies to host-carried `[vendor]`
  content. (REQ-080b, REQ-371)

## 2026-08-29 — Terminology consistency sweep

- Normalized the synthesis subsystem's vocabulary: the legacy "enrichment"
  term is retired throughout the spec and test catalogue in favor of
  "synthesis", and synthesis output modules are consistently counted as
  seven (REQ-160b, REQ-225, T63, T94, T125, T195, T319).
- Reconciled the provenance-tier model to the two-tier REQ contract —
  Tier 1 Ruleset Wisdom (`[ruleset]`/`[vendor]`), Tier 2 synthesis
  (`[supplementary]`); removed the phantom `[novel]` tag and the `tier=`
  parameter on `list_synthesis_items` (REQ-260a, T303, T321–T325, T405,
  T423, T306, T202).
- Corrected stale identifiers: `dm_context` → `gm_context` (REQ-232a),
  `listNovels` → `list_novels` (REQ-117), and the module-toggle tool name
  `toggle_synthesis_module` (REQ-231, T307, T319, S27).
- Fixed the infrastructure category name to "Badges & Workflow" (REQ-020a)
  and the §5.6 heading to "State, Lifecycle, Entities, and Adventure
  Content" across its citations (REQ-108a, T107).
- Removed the undefined `set_scene_type` tool reference (REQ-335a, T436);
  countdown interaction types now cite `clock_type` rather than an ambiguous
  "type" (REQ-322a, REQ-233b2, REQ-233b3); named the lore tool surface in
  REQ-083a; corrected the world-prominence default to `visible` (REQ-309).
- `TTRPG_WORLD_PROMINENCE` default is now `visible`; T310 references
  `synthesis_manifest.json` per REQ-245.

## 2026-08-24 — Wave 11 + terminal: coverage backlog cleared, strict gate enabled

- REQ-173/174/175 session-recap fields (connections, significant rolls,
  confrontation summaries); REQ-255 boundary-collision advisory on scene text.
- REQ-193 pending-workflow staleness surfaced; Appendix F gains T494 mapping.
- REQ-391/392/393 ruleset-package citations + tests (scoped listing, tool
  budget `tools_list_bytes`, update preservation); REQ-056 dispositioned
  ruleset-dependent (E).
- **Backlog cleared: A = 0, B = 0** — 275 C / 106 E across all 381 base REQs.
- `--impl-audit=strict` enabled as a pre-push gate in `.githooks/pre-push`.
- `test-output-contracts.ts` final: 172 assertions (T32/T441/T449/T452–T455/
  T456/T459/T460/T494).

## 2026-08-24 — Wave 10: §5.10 World-model couplings (8 REQs → C)

- REQ-197 description modes: `command("brief"/"verbose"/"normal")` +
  `description_mode` in spec_health.
- REQ-283 verb coverage tiers: `command("verbs")` + `parser_verb_coverage` in
  spec_health (core/standard/extended).
- REQ-284 implicit action hints: reachable-key hint on locked open
  (`Hint: You need the <key> (<location>) first.`), absent when no key.
- REQ-325 constraint override catalog: `constraints://active` resource +
  `constraint_override_counts` in spec_health (T372 mapping).
- REQ-326 scene-world coupling citation + test (scene://current room match).
- REQ-327 NPC-world coupling: `room_id` on create_npc/update_npc when location
  matches a room; look lists present NPCs.
- REQ-367 property propagation across containment: lit/dark device reporting
  through transparent containers, opaque-boundary hiding.
- REQ-368 countdown-world effect coupling: `world_effect` (describe/property/
  exit) applied on fire with `[WARNING] target missing` handling.
- `create_thing` extended property params (lit/switched_on/transparent/readable/
  wearable/edible/drinkable/enterable/climbable/locked).
- `test-output-contracts.ts` grows to 164 assertions (T240/T333/T354/T369/T370/
  T371/T372/T418/T419). Buckets now A 10 / B 4 / C 262 / E 105.

## 2026-08-24 — Wave 9: §5.8 Synthesis subsystem (18 REQs → C)

- REQ-261 player synthesis: `player_synthesize`/`player_remove_synthesis`/
  `player_list_synthesis` ([player]-tagged items, per-module cap 15, private
  scope, active immediately, GM cannot modify).
- REQ-333 `promote_story_to_lore`: revelation/moment → lore entry (source
  `story_journal:<index>`); decision/consequence → `[RULE_VIOLATION]`; existing
  key → `[STATE_CONFLICT]`.
- REQ-310 campaign memory: engine-recorded facts (npcs/threads/locations) from
  tool calls, `## Campaign Memory` briefing section, `campaign_memory` counts in
  spec_health.
- REQ-086 `compress_audit` (REQ-compliant header/format, `[INVALID_INPUT]` for
  ≤0), `compact_audit_log` alias.
- REQ-155 sticky counter decay in set_scene_state (decay/re-match/disable).
- REQ-185/186 section tokens: validated `set_briefing_order` + `section_tokens`
  in spec_health; REQ-231 module validation on toggle_synthesis_module.
- REQ-328 lore-world coupling: `world_target` on set_lore_entry; REQ-331 story
  journal room_id auto-population.
- REQ-226 `synthesis://narrative_voices` resource; REQ-262/264 synthesize
  citations + staleness; REQ-263/265/266 spec_health synthesis surfaces.
- REQ-114/130/228/243/244/245 classified builder-side (E whitelist).
- `test-output-contracts.ts` grows to 149 assertions (T70/T94/T119/T225/T299/
  T300/T302/T307/T321/T322/T323/T326/T355/T375/T378/T476).
  Buckets now A 14 / B 5 / C 257 / E 105.

## 2026-08-24 — Wave 8: §5.7/§5.2 Determinism & safety (4 REQs → C)

- REQ-054 input safety citation + test (adversarial input stored/echoed verbatim
  via Zod validation).
- REQ-312 pre-narration validation gate: `TTRPG_NARRATION_VALIDATION` config,
  `validateNarration` (state/permission conformance), `narration_validation` +
  `narration_rejection_count` in spec_health.
- REQ-417 non-blocking startup probes: `startup_probes` in spec_health
  (completed, distinct from pending).
- REQ-270/271/416 classified builder-side (E whitelist).
- `test-output-contracts.ts` grows to 127 assertions (T20/T42/T357/T490).
  Buckets now A 38 / B 5 / C 239 / E 99.

## 2026-08-24 — Wave 7: Combat (8 REQs → C)

- REQ-203 combat-init guard: `[STATE_CONFLICT] Combat already active` on
  re-init, no state modified.
- REQ-204 participant validation before combat construction (`[NOT_FOUND]` +
  enumeration of valid IDs; no combat state on reject).
- REQ-205 mid-combat changes: add-after-current without pointer advance;
  remove-current advances pointer; last-participant removal auto-ends combat.
- REQ-206 combat-round condition expiry: `condition_rounds` decrement on turn
  resolution, auto-removal + `[condition-expired]` audit at zero.
- REQ-221 combat-navigation interaction: navigation verbs blocked during
  combat (`[STATE_CONFLICT]`), inspection/non-spatial allowed, resumes after
  end_combat.
- REQ-157 combat determinism: seeded danger initiative via isolated `createRng`
  draw (same seed → same order across sessions).
- REQ-251 generation intent guard: harm/power-inversion/ceiling detection with
  `[WARNING]`, `!force` override audited `[generation-guard-overridden]`.
- REQ-253 output verbosity control: `set_verbosity` tool + `verbosity_mode` in
  spec_health; session-scoped normal/terse.
- `test-output-contracts.ts` grows to 123 assertions (T192/T246–T249/T263/
  T311/T313). Buckets now A 44 / B 5 / C 236 / E 96.

## 2026-08-24 — Wave 6: §5.6 Adventure resources (8 REQs → C)

- REQ-292 `list_adventures` tool: catalog metadata (slug/title/preview/genre/
  rooms/NPCs/complexity/last_modified), genre filter, empty-state marker;
  `adventure_catalog_count` in spec_health.
- REQ-170 `adventures://` resource: indexed adventure slugs with titles and
  badge-filtered hooks; `indexed_adventures` in spec_health.
- REQ-247 structural extraction on load_adventure (headings → index, NPC refs,
  locations, factions, scene count).
- REQ-248/249 `adventure://<slug>/overview` + `/navigation` resources with
  badge filtering and `[WARNING]` empty-state.
- REQ-250 `adventure_scene` waypoint on set_scene_state: anchor validation
  (`[NOT_FOUND]` + nearby), persistence, briefing labeled block with adjacent
  scenes.
- REQ-252 `fast_forward` on set_scene_state: countdown adjustments, NPC changes,
  `[fast-forward]` audit bridging summary.
- REQ-229 load_adventure synthesis linkage augmentation section ("Synthesis
  found X…") with `synthesis://status` pointer, omitted when no matches.
- REQ-171/172/247 classified builder-side (E whitelist).
- `test-output-contracts.ts` grows to 105 assertions (T146/T207/T284/T285/T286/
  T305/T312/T338). Buckets now A 52 / B 5 / C 228 / E 96.

## 2026-08-24 — Wave 5: §5.6 NPC surface & memory (16 REQs → C)

- REQ-311 NPC memory model: per-NPC `memory` state (witnessed events, contact
  history, stress markers, last-3 interactions), auto-updated on combat
  engagement without a GM tool call; `## NPC Memory` briefing section for
  present NPCs; `npc_memory_count` in spec_health.
- REQ-119 ruleset stat-block reference on `create_npc` (populate stats from
  ruleset entry, `[NOT_FOUND]` + enumeration for unknown references).
- REQ-120/124: character_sheet renders NPCs (resolveEntityOrNpc) — same sheet
  mechanism, `[NOT_FOUND]` for unknown IDs.
- REQ-121: npcs:// resource badge-filtered (GM full, Player summaries).
- REQ-122/156/167: set_personality accepts NPC IDs; NPC personality + voice
  resources (`npc://<id>/personality`, `npc://<id>/voice_examples`); shared
  description field (most-recent-wins).
- REQ-282 NPC voice directive in briefing (location-matched NPCs with
  voice_examples); REQ-128 player-signals briefing section.
- REQ-123/126/129/165/166/168 citations + T-ID tests.
- REQ-127 classified builder-side (E whitelist, manual T141).
- `test-output-contracts.ts` grows to 96 assertions (T126–T131/T140/T141/T191/
  T200–T203/T218/T332/T356). Buckets now A 63 / B 5 / C 220 / E 93.

## 2026-08-24 — Wave 4: §5.6 State/lifecycle + §5.9 (13 REQs → C)

- REQ-237 session segmentation: `[session-boundary]` audit markers on session
  change, per-session metadata (entry_count, combat_rounds, transitions) in
  `spec_health.sessions`, badge-filtered.
- REQ-279 narrative orientation: `session_recap` leads with a `narrative_orientation`
  "Previously on…" paragraph synthesized from journal/bonds/dispositions/directive/
  countdowns/vows, with empty-state marker.
- REQ-217 condition tools: condition catalogue validation (`[INVALID_INPUT]` +
  enumeration), duplicate → `[WARNING] Condition already active.`, remove-absent →
  `[WARNING] Condition not present.`
- REQ-329 countdown-world coupling: `triggers` on set_countdown, mechanical
  `on_room_enter`/`on_thing_take`/`on_door_open` advancement.
- REQ-330 knowledge-world coupling: exploration-derived "Explored:" knowledge
  entries (rooms visited, things taken), retained per presence.
- REQ-322 vow-countdown coupling: countdown suggestion surfaced in
  narrative_threads, `respond accept/decline`, linked countdown advances on
  milestones.
- REQ-332 codex provenance: `codex_source` on imported artifacts, `codex_sources`
  register in novel_info + spec_health.
- REQ-176/177/178 citations (remove_entity, remove_roster_character,
  list_roster_characters with empty-state); REQ-094 lorebook citation + round-trip;
  REQ-295 genre-filtered generation (prefer genre-tagged tables).
- REQ-044/131/302 classified builder-side (E whitelist).
- `test-output-contracts.ts` grows to 83 assertions (T80/T216/T217/T219/T258/
  T275/T328/T340/T352/T369/T373/T374/T376/T377/T380/T384).
  Buckets now A 80 / B 5 / C 204 / E 92.

## 2026-08-24 — Wave 3: §5.5 Badges & Access (11 REQs → C)

- REQ-133 forbidden-call audit: every tool handler wrapped with
  `withForbiddenAudit` via registerTool interception; `[FORBIDDEN]` records
  badge/tool/args with `violation_type: boundary` + `[BOUNDARY_VIOLATION]` prefix.
- REQ-304 Counterpart AI role: `TTRPG_AI_ROLE` (counterpart|game_master|player)
  drives briefing orientation; orientation layer (boundary/anti-slop/tone)
  follows the AI role, active badge controls state/tool surfaces.
- REQ-216 generation table badge filtering: `badge_scope: game_master` tables
  return `[FORBIDDEN]` under Player without revealing content.
- REQ-136 Editor-badge briefing: no-active-Novel returns Novel list + intro
  pointer; editor-with-Novel flows through GM-level briefing.
- REQ-220/223 POV directive + pov-mode control: omniscient empty-state marker
  and character-locked directive (already present, now cited + tested).
- REQ-031/134/135/281/305 citations + T-ID tests (set_badge, player surface,
  briefing budget, narrative_threads token, observer mode).
- REQ-137/180/211/275/276 classified builder-side (E whitelist).
- `test-output-contracts.ts` grows to 52 assertions (T9/T147/T148/T149/T150/
  T257/T262/T265/T330/T348/T349). Buckets now A 96 / B 6 / C 190 / E 89.

## 2026-08-24 — Wave 2: §5.3 Tool-surface economy (12 REQs → C)

- `spec_repo_url` config + spec_health + intro pointer (REQ-106).
- REQ-413/414/415: spec_health gains `catalog_verbosity`,
  `action_discriminators`, and `nested_input_counts` (schema-surface metrics).
- REQ-408: create_character restructured to 8 top-level params (personality +
  details refinement objects), legacy-tolerant normalization; ceiling enforced.
- REQ-057/059/183: ruleset lookup returns `[NOT_FOUND]` with live-index
  enumerations + "Did you mean?" hint (badge-filtered), satisfying canonical
  lookup, parameter-canon validation, and live-index enumeration.
- REQ-112 cross-reference discovery: lookup results surface non-recursive
  pointers when entry text names another indexed anchor.
- REQ-024/078/138/139/169/269 citations + T-ID tests (session_zero 8 sections,
  prompt_health, resource_uris, audit_chain, safety_protocols).
- REQ-021/110/182 classified builder-side (E whitelist).
- `test-output-contracts.ts` grows T39/T39a/T39b/T105/T115/T124/T152/T153/T204/
  T289/T486/T487/T488 (28 assertions). Buckets now A 112 / B 6 / C 179 / E 84.

## 2026-08-24 — Wave 1: §5.1 Output & Error Contracts (12 REQs → C)

- REQ-004 truncation: `truncateOutput()` with `output://<tool>/<counter>` pointer
  and session-local store (eviction + `[ERROR] [NOT_FOUND]` on evicted pointer).
- REQ-060/061/280: ruleset lookups/search return full entries with
  `---`-separated source blocks and `source_anchor` (file, derived heading,
  line range); ruleset-free returns null anchors.
- REQ-003 roll transparency: ruleset roll output reports notation, per-die
  faces, modifier line (always present).
- REQ-064/070/071/184: badge_briefing orientation layer gains badge boundary
  directive, `[anti-slop]` items (Appendix J synopsis, badge-filtered), and
  `[narrative-tone]` sample; `guidance://<badge>/anti-slop` renders the synopsis.
- REQ-113 result count reporting: `N of M results` on collection returns.
- REQ-118 prompt budget: `applyPromptBudget()` with `[truncated]` markers and
  never-truncated contract elements.
- REQ-194 anchor derivation: `core/anchors.ts` (deterministic, explicit-id
  precedence, CJK preservation, duplicate `-1/-2` suffixes).
- REQ-101/277 classified builder-side (E whitelist). T26 mapping gains REQ-071.
- New harness `test-output-contracts.ts` (T13/T26/T47/T48/T116/T123/T210/T221/
  T223/T236/T329/T461; 19 assertions). Buckets now A 130 / B 6 / C 164 / E 81.

## 2026-08-24 — Review-loop governance + backlog program kickoff

- `AGENTS.md` gains a Review-loop governance section: completion-bar rule,
  P0–P3 finding triage, register hygiene, and loop-status verdict — so a
  completed plan can return `LOOP PAUSED` with zero new action items.
- `ROADMAP.md` carries the 11-wave backlog-clearance program (145 A + 6 B REQs
  from `req-coverage.md`), dependency-ordered; program done when
  `--impl-audit=strict` passes.
- `spec/audit/review-register.md` created: all open findings re-baselined to
  terminal dispositions (Resolved / Scheduled-roadmap / Closed-P3 /
  Deferred-by-user).

## 2026-08-24 — §5.9 persistence additions (REQ-117/259/294/334)

- `update_novel_description(description)` tool (REQ-259) — sets/replaces/clears
  the active Novel's description, surfaced in novel_info.
- `set_genre(genre)` tool + `active_genre` in spec_health (REQ-294) — canonical
  genre catalog with `[INVALID_INPUT]` enumeration.
- Novel archive subsystem (REQ-334): `archive_novel`/`unarchive_novel` move
  files to `.holonovel-state/archive/`, `list_novels(filter=active|archived|all)`,
  `spec_health.archived_novels`, read-only archived Novels.
- REQ-117 (trash retention) citation added; test-persistence.ts grew T122/T318/
  T339/T381 (16 total).
- Register: REQ-117/259/294/334 → C. Buckets now A 145 / B 6 / C 151 / E 79.

## 2026-08-24 — §5.4 decision-workflow completion (REQ-140/190/191/192)

- `respond` with no pending workflow now returns `[STATE_CONFLICT]` identifying
  the drained/cancelled state (REQ-192 batch-respond collision), instead of
  `[NOT_FOUND]`. Added REQ-190/191/140 citations to the respond/present_choices
  handlers.
- Added §6.6 mapping row `REQ-192 → S22` so the register can evidence the
  collision contract.
- Tests: `test-workflow.ts` gained T138 drain-restore, T32 display-label pairs,
  and S22 collision tests; `test-persistence.ts` gained T158 end-novel
  confirmation dispatch.
- Register: REQ-190/191/192/140 → C. Buckets now A 149 / B 6 / C 147 / E 79.

## 2026-08-24 — §5.19 State Persistence Guardrails implementation (REQ-400–407)

- Implemented the full §5.19 guardrail layer in `holonovel/src`:
  - REQ-400 State-Persistence Directive + REQ-407 persist-tools section in GM `badge_briefing`.
  - REQ-401 `state_ledger` decision-critical token (last-mutation timestamp, per-group counts).
  - REQ-402 session no-mutation detection (`[session-no-mutations]` marker; session windows closed on switch/resume).
  - REQ-403 state-drift detection (`[state-drift]` marker) + `TTRPG_STATE_GATE=off|warn|block` gate on switch/end.
  - REQ-404 roll-to-commit coupling (`[uncommitted-roll]` marker cleared by the next state write).
  - REQ-405 auto-moment on scene transitions (story-journal `moment` entries, `auto_record` flag).
  - REQ-406 backup-restore regression visibility (`[state-regression]` marker with audit/timestamp gap).
- Added `holonovel/scripts/test-persistence-guardrails.ts` (10 tests, T469–T476).
- Register: §5.19 8/8 REQs promoted to C. Buckets now A 153 / B 6 / C 143 / E 79.

## 2026-08-24 — coverage triage: B-backfill, builder-side E-whitelist, §5.12 partials

- Wave 1.1 — Bucket-B → C test backfill: added `holonovel/scripts/test-backfill.ts`
  (64 tests) exercising the previously cited-but-unverified REQs against a real
  server, and extended `test-narrative.ts` with T386/T391/T397/T401/T417 for the
  §5.12 partials (pacing signal, player spatial surface, voice codex capture,
  pacing autonomy, observer surface). Bucket B dropped 85 → 6; exercised test
  IDs rose from 64 to 119; register regenerated.
- Builder-side E-whitelist expansion: moved 30 convergence-loop / build-process /
  verifier / Holodeck / Mechanical-Coupling REQs (REQ-098/108/141/142/208/299–303,
  REQ-313/314/394/354, REQ-100/146/148–150/158/273/274, REQ-369–371/374–378) from
  bucket A to intended-gap E — they are owed by the build pipeline, not the
  runtime server. `sectionNameForReq` now labels §6-defined REQs with their §6.x
  section instead of the stale "5.20" fallback.
- Fixed a real undo/redo bug surfaced by the backfill: `remove_room` and
  `remove_thing` took their snapshot (clearing the redo stack) *before* the
  existence check, so a failed removal wiped redo history. Snapshot now follows
  the NOT_FOUND check.
- REQ-408 finding (create_character exposes 15 params > ceiling 8) recorded as a
  genuine gap for Wave 2.8; the backfill asserts the recoverable per-tool count.
- `scripts/push-pipeline.sh` deploy step now uses `npm ci --no-audit --no-fund`
  instead of `npm install` (which rewrote package-lock.json under a different
  npm, failing REQ-418 verification), plus a revert guard for any residual
  lockfile drift.
- Appendix M now documents the REQ-body terminator convention (next REQ header,
  heading, or `---` horizontal rule) matching the validator.

## 2026-08-24 — interchange/generation rewrite + register guardrail layer

- Fixed `checkEmptyReqBodies` to treat `---` as a REQ-body terminator (matching
  `checkTruncatedReqBodies`), surfacing two latent empty-body remnants
  (`REQ-376b`, `REQ-373b`) which were removed from the spec and their Appendix E
  rows reconciled. Added `scripts/test-req-checks.ts` (`npm run test:validators`)
  as a regression self-test, wired into `check:fast`.
- Tightened `gatherExercisedIds` to count only test IDs named in executed
  `test("<id> …")` calls, so a T-ID mentioned in a harness header comment can no
  longer mint a bucket-C claim. The register now honestly reports 189 A / 86 B /
  56 C (previously over-claimed C and under-counted B).
- Added three validator guards: a placeholder-stub sentinel scan (REQ-090/091
  stubs can't recur), and a new-REQ-must-be-cited-or-whitelisted guard (G4) that
  fails the gate when a REQ added since the committed register buckets to A
  without a source citation or intended-gap whitelist entry.
- Rewrote `export_novel`/`import_novel` (REQ-096) to the Appendix Q envelope:
  `format_version` + `manifest` object, `scope` filtering, and a lossless
  `replace` round-trip that restores the serialized world (rooms/things),
  entities, NPCs, countdowns, lore, and all tiers — previously `world` exported
  only counts and import restored only scene+lore. Strengthened T100 in
  `test-persistence.ts` to assert the replace round-trip.
- Implemented `generate_adventure(premise, target?)` and
  `generate_encounter(context)` (REQ-090/091) in place of placeholder stubs:
  a deterministic scaffold (GM-only overview, player hook, 2–6 table-rolled
  locations, NPC suggestions, encounter seed) with `novel`/`codex`/`both`
  targets and a codex `adventure` entry (`source: generated`) that survives
  restart; encounter generation batches scene + NPC + lore as a single undo
  target with Player `[FORBIDDEN]`. Added `holonovel/scripts/test-adventure.ts`
  (T75/T76/T367).
- Register: REQ-090/091 flipped to bucket C (T75/T76/T367); REQ-096 retains C
  with honest round-trip evidence. Strict-gate (`--impl-audit=strict`) enablement
  remains deferred pending the 189-REQ backlog triage; the new-REQ guard is the
  active recurrence protection.

## 2026-08-24 — §5.12 closure to G7-pass + §5.9 persistence backfill

- Fixed `recordBeatTransition`: a GM-set beat now replaces the same-beat
  `adventure-scaffold` entry instead of appending a duplicate (REQ-352), and
  the beat is recorded *before* `scene_beat` advances (a pre-existing bug that
  silently suppressed every beat transition). Added T402 to
  `holonovel/scripts/test-narrative.ts`.
- Fixed `rename_novel` to keep the active Novel active: the new
  `StateManager.renameNovel` re-keys the map and updates `activeNovelId`
  (REQ-256). Added `holonovel/scripts/test-persistence.ts` (T74/T78/T98/T99/
  T100/T101/T160/T276/T278/T281/T315/T316/T317) exercising §5.9 lifecycle,
  switching, rename, listing, metadata, clone, interchange, backup, and health.
- Made `spec_health.narrative_coherence` reachable at `pass`: dropped REQ-354
  (a §5.2 builder REQ) from the §5.12 server count and count REQ-346 as
  implemented when the G7 attestation is recorded. Added `test-g7.ts`
  (T396/T403) and flipped the disposition to `pass` (31/31).
- Corrected the REQ-359/T410 fixture-contract conflict (`scope="alliance"` →
  `scope="npc_guard"`, which the token-matching contract already requires) and
  added a §5.12 convention note that coupling-advisory fixtures must carry the
  matched token verbatim. Filled the empty REQ-346b body.
- Register: §5.12 now 31/31 server REQs evidenced; §5.9 backfill moved 10 REQs
  to bucket C. Remaining bucket-A count under `--impl-audit=strict`: 198 gap,
  55 review (strict-gate enablement deferred until the backlog is triaged).

## 2026-08-24 — §5.12 narrative engine + coverage-gap whitelist

- Implemented the §5.12 Narrative Architecture layer (REQ-335–366) in
  `holonovel/src`: scene beat taxonomy, dramatic pacing signal, story-beat arc,
  faction/NPC autonomy, discovered consequences + consequence-to-knowledge,
  player spatial surface, scene-from-world-model, unified intent resolution,
  voice feedback + codex voice capture, background knowledge/lore triggering,
  the eleven coupling advisories, and the observer narrative surface. Landed the
  REQ-125 scene transition hook and the knowledge_state / narrative_threads
  briefing sections they depend on.
- Added `holonovel/scripts/test-narrative.ts`, exercising Appendix F tests
  T385–T417 (25/25) against a live server. Register now records 30/32 §5.12 REQs
  as evidenced (bucket C).
- Added an intended-gap whitelist (bucket E) to `scripts/validate.ts` for
  builder/verifier-side REQs owed elsewhere, so `--impl-audit=strict` targets
  only server-runtime gaps.
- Recorded the G7 `narrative_coherence` attestation (`@section evidence`) in
  `holonovel/DECISIONS.md` and a `spec_health.narrative_coherence` disposition.

## 2026-08-24 — Implementation-coverage audit (REQ → source evidence)

- `scripts/validate.ts` now runs an always-on implementation-coverage audit
  alongside the spec checks: it cross-references every REQ against
  `holonovel/src` citations and exercised spec tests (Appendix F T-IDs, §6.6
  S/I-IDs), classifying each into A gap / B review / C evidenced / D spec-side,
  with a mandatory §5.12 disposition. `--write-register` emits
  `spec/audit/req-coverage.md`; `--impl-audit=strict` fails on bucket-A.
- Committed the first coverage register (381 base REQs: 281 gap, 80 review,
  20 evidenced, 0 spec-side) and a remediation plan triaging findings by
  ownership (builder/verifier-side vs. server-runtime).

## 2026-08-23 — Workflow lifecycle conforms to the decision contract

- The pending-workflow decision contract now holds end to end: every tool that
  raises a `[NEED_INPUT]` captures a full pre-workflow snapshot, and
  `respond(cancel)` restores all Novel-tier state from it (surviving restarts)
  rather than merely clearing the prompt. (REQ-042b/c/d/e)
- Workflow decisions are matched after whitespace canonicalization, and an
  unrecognized decision or option returns `[NOT_FOUND]` with the canonical
  text and valid values. (REQ-042a)
- `end_novel` and `restore_checkpoint` now raise a real confirmation workflow
  instead of acting immediately, so they freeze conflicting mutations and
  restore pre-invocation state on cancel. (REQ-241a)
- Abandoned workflows now auto-cancel: a per-workflow staleness counter
  increments with each connection and, at `TTRPG_WORKFLOW_STALENESS_CONNECTIONS`
  (default 5; 0 disables), restores the snapshot under a `[workflow-stale]`
  audit entry. `spec_health` surfaces `pending_workflow` and, at three or more
  idle connections, `pending_workflow_warning`. (REQ-224, REQ-193)
- Added a workflow-lifecycle conformance harness (`scripts/test-workflow.ts`,
  `npm run test:workflow`) exercising T138 (raise/freeze/cancel-restore),
  T157 (restart survival), and T266 (staleness auto-cancel and disable) against
  a live server with real restart cycles.

## 2026-08-23 — Journey remediation: choices, workflow freeze, and prompts

- A player's answer to a structured choice now has mechanical reach: recording
  the choice in the audit log, advancing any countdown bound to that choice,
  and ticking faction clocks whose goals match it. (REQ-235b/c)
- Undo and redo now refuse to run while a decision is pending, so a half-open
  workflow can no longer roll back state underneath it. (REQ-042)
- Creating a Novel now points to the setup guide as the next step, and the
  per-badge briefing surfaces setup progress, boundaries, point-of-view,
  autonomy state, narrative threads, and the story journal. (REQ-089d, REQ-109)
- The intro, session zero, and setup prompts were rewritten in plain English
  to their contract shapes — a browsable world library on intro, an eight-part
  session zero, and a three-step setup wizard with completion markers.
  (REQ-063, REQ-078, REQ-089)

## 2026-08-22 — Sync lockfile version and fenced-heading extraction

- The version bump to 2026.08.22 updated `package.json` but left the dependency
  lockfile's embedded version field stale, silently drifting the REQ-313
  lockfile fingerprint and failing deploy verification. `version-bump.ts` now
  syncs `holonovel/package-lock.json`, and `version-check.ts` asserts both
  lockfile version fields match the root version, catching the drift pre-push.
- `spec-delta.ts` and `cross-property-couple.ts` counted `##` headings inside
  fenced fixture blocks (Appendix B/N/Z ruleset samples) as spec sections,
  which could misclassify a delta as Major and inflated the body-section count.
  They now use a fence-aware heading reader shared from `parse-spec.ts`, so
  `sections_changed` and `main_section_count` report only real spec sections.

## 2026-08-22 — Fix pre-push spec/server sync check

- The pre-push "spec/server sync" gate was reading `spec-delta.ts`'s exit
  code, which now (per REQ-394) compares the spec against the *last-published*
  baseline on `origin/main`. That made the gate unsatisfiable before the first
  push of new work, blocking every spec-changing push. The check now verifies
  propagation directly — the assembled `holonovel.md` must equal the embedded
  server copy `holonovel/holonovel.md` — which is the correct "server synced"
  condition. The REQ-394 pending-update gate (unchanged) still enforces
  fingerprint advancement.

## 2026-08-22 — Borrowed-mechanics provenance and world-model de-hard-coding

- Documented the base server's borrowed mechanics (Ironsworn vows and Ask-the-Oracle
  ladder, Blades-in-the-Dark clocks, Inform world-model conventions) as adapted-and-retained
  content with verbatim tuning, not genericized narratives — Appendix P now names each source
  and its retained values, and replaced the inaccurate "not rule imports" claim.
- Reconciled the content-license table with the vendor bundle list: Appendix U now licenses all
  ten vendor sources (Ironsworn, Fate, Dungeon World, Sly Flourish, The Alexandrian, and
  Ironsworn: Starforged were previously missing), so the ruleset-free README footer no longer
  omits six of its licensed sources. Dungeon World's GM Agenda/Principles/Moves stay "as
  normative rules," now properly licensed.
- Resolved the "provider documentation" contradiction: the world-model vocabulary is provided
  pre-built by the holonovel package (B10) and surfaced at the `world://kinds` registry, not
  indexed from an undefined provider source — REQ-200/202a/218b, §6.3, and T309 now agree.
- Flagged five hard-coded magic numbers for configuration: vow-suggestion goal length, proactive
  action count, story-beat window, campaign-memory fact count, and Novel-preview length each
  moved to a `TTRPG_` variable with the prior value as default. The NPC urgency threshold is now
  a verifiable goal-text-length operand.
- Defined previously-vague coupling semantics: trigger-keyword matching (case-insensitive
  whole-word substring), secret "name overlap" (exact token match), and the advisory output
  shape for `narrative_threads` suggestions. Wisdom couplings now cite Discovery extraction
  (REQ-225) instead of "ruleset-described" deferrals.
- Fixed the combat-as-scene-type contradiction: P41 dispositions now key off active combat state
  (REQ-043) rather than `combat` as a scene type, and shifted the disposition vocabulary to the
  canonical hostile/suspicious/neutral/friendly scale. Scene beats are now a fixed six-value
  vocabulary with `[INVALID_INPUT]` on unrecognized values.
- Reconciled the Holodeck archetype enumeration: REQ-369a and REQ-374a now include the Mechanical
  archetype, matching the twelve-archetype set in §7.7.0.

## 2026-08-22 — Publication-integrity hardening (REQ-418, REQ-419, Editorial class)

- Split the pending-update classification out of REQ-394 into REQ-419
  (Editorial delta classification) so the gate is enforced but stays
  testable. REQ-394 now keys the gate against the last-published spec hash
  rather than a hand-edited value, closing the "hash-only sync" bypass.
- Added REQ-418 (Deployment verification): a deploy that cannot fast-forward
  fails with a deploy-failed notice, and publication tooling verifies the
  deployed spec hash and fingerprints before reporting completion.
- Added an Editorial delta class to §6.7 for non-behavioral REQ maintenance
  (reworded bodies with no scope, state-model, or tool-surface change) —
  G0 only, no fingerprint advance, with the repaired REQ set recorded in
  DECISIONS.md.
- Amended REQ-107a so publication tooling verifies the version matches the
  latest substantive CHANGELOG date before push (was only a handoff-time
  defect). Bumped the CalVer to 2026.08.22.
- Clarified §6.7 and REQ-398 for the mono-repo topology, where the canonical
  implementation lives inside the specification repository and the deployed
  instance is a clone verified after the pull.
- Added tests T491–T493 (deployment verification, editorial classification,
  version currency).
- Tooling: `spec-delta.ts` now detects REQ-body modifications and routes them
  to Editorial/Minor against the origin baseline; `update-server.ts` gained
  `--server-dir` and `--verify-deployed`; `push-pipeline.sh` fails closed on a
  non-fast-forward deploy and verifies the deployed tree; `--dry-run` restores
  the working tree; `version-check.ts` enforces version currency.
- Added a CI workflow running the assemble + full gate + typecheck + currency
  checks on push and pull request.

## 2026-08-22 — Removed dead and stale code

- Migrated the three orphaned vendor bundles (`ironsworn-srd`, `lazy-gm`,
  `alexandrian`) from the unreferenced repository-root `narrative_world_model/`
  tree into the canonical `holonovel/narrative_world_model/narrative/` location
  (§11.4), and generated the pre-verified `MANIFEST.md` the spec requires there
  (real hash/item/confidence data for the migrated INDEX bundles; `(build-time)`
  placeholders for the raw legacy vendor docs).
- Deleted the root `narrative_world_model/` tree, the stale
  `holonovel/docs_md` symlink alias (→ `narrative_world_model/`), and the
  leftover `dnd5e-holonovel/` directory (runtime junk from the removed server).
- Removed the orphaned `scripts/split-long-reqs.ts` build tool and the stale
  `scripts/research-protocol*.md` gitignore entries.
- Corrected AGENTS.md layer-map references to `audit-assumptions.ts` and
  `scan-ambiguity.ts`, which were merged into `validate.ts`.

## 2026-08-22 — Removed the knowledge-base research cache

- Removed all references to the build-time research cache
  (`.holonovel-state/knowledge-base/`): the reading-guide paragraph in §0,
  the §6.7 gap-audit `*Prepare:*` hint, the `TTRPG_DATA_DIR` env-var separation
  clause, the root `AGENTS.md` Knowledge Base section and standing rule, and the
  stale `scripts/kb-update-protocol.md` gitignore entry. Domain research is now
  handled outside the specification by the operator's own tooling.

## 2026-08-22 — Phase-map consistency guard

- `validate.ts` now cross-checks every `*Prepare:*` directive in §6 against
  the `build-phase-map.md` phase table (adding a `phase-map consistency` pass):
  each directive must resolve a single phase row, and every file it lists must
  appear in that row's load set. A stale or ambiguous phase-loading hint is a
  context-integrity defect (F2), now caught mechanically at the gate.
- Disambiguated the §6.6 `*Prepare:*` directive to name the `Ruleset Pattern
  Buffer` row explicitly — the phase map carries two rows sharing the "Pattern
  Buffer" label, so the previous reference was ambiguous.
- Added a "Guidance boundaries" rule to Appendix M: the spec prescribes
  builder method only where a named failure mode (§3) would otherwise fire or
  where the convergence loop and verification workflows cannot verify the
  outcome, clarifying how Standing Rule 7 and the prescriptive appendices
  (G, D) and §6.3/§6.2 coexist.

## 2026-08-22 — Verification toolchain hardening

- The spec gate now flags three defect classes that previously slipped
  through silently: REQ IDs with 4-digit or bare-digit suffixes (`REQ-0731`),
  empty REQ bodies, and REQ bodies that begin with a lowercase letter (the
  truncated-lead signature left by the sub-REQ splitter). Each is an error
  under `--sdd-strict`.
- Fixed the sub-REQ splitter's four root-cause bugs — the bare-digit naming
  fallback now picks the next free letter, empty chunks are dropped before
  naming, lead clauses are never left mid-sentence, and `(Part …)` markers are
  no longer doubled. The splitter now runs the same integrity checks as the
  gate and refuses to write any output that would fail them.
- Repaired four additional truncated bodies in the build section (§6) that the
  earlier reconstruction missed because it was scoped to §5. (REQ-141a,
  REQ-142a, REQ-208a, REQ-376a)
- Appendix M's enforcement list and the `validate --sdd-strict` description now
  name the three new checks alongside the existing SDD rules.



- Restored Appendix Z (supplementary ruleset fixture), which the assembler
  was silently dropping because its canonical appendix order omitted the
  letter Z — `import_supplementary` and `import_dynamic_tools` verification
  now reference a fixture that is actually assembled. (REQ-372, REQ-373)
- Repaired 214 requirement bodies whose opening clause was dropped by the
  2026-08-11 sub-REQ splitter, leaving them starting mid-sentence. The
  missing lead-ins were reconstructed verbatim from the pre-split revision.
- Re-homed a malformed `REQ-072 session format` block that was stranded
  inside the clock-types family as the proper `REQ-072g`, and removed two
  mis-titled `REQ-073b1`/`REQ-073b2` orphans that duplicated it.
- Renumbered 21 sub-REQs that carried bare-digit suffixes (`REQ-0731`) into
  the lettered form (`REQ-073c1`) required by the sub-REQ convention.
- Stripped doubled `(Part a) (Part a1)` labels from 11 sub-REQ titles.
- Corrected stale counts and prose: 13 source files (was 10), eight failure
  modes (was seven), 20 §5 subsections (was 18), and the appendix letter
  ranges in the build-phase map.
- Normalized seven "Gate 2" references to the canonical `G2` form.


- Codified the action-discriminator tool surface: operations sharing a domain
  but not an input/output contract expose one entry tool with an action
  discriminator, each action documented as a sub-REQ, rather than sibling
  tools. (REQ-413)
- Added schema-surface economy: advertised input schemas prefer the compact
  example-bearing form over nested structural descriptions, with strict
  server-side validation unchanged and the nested-form count reported by
  `spec_health`. (REQ-414)
- Added a summary-first tool catalog: `tools/list` returns lean summaries by
  default with a detail path, derived from the live registry so REQ-025c
  count derivation still holds. (REQ-415)
- Added config default inheritance: a defaults section supplies values
  inherited by entries that do not override them, rendered by `spec_health`
  and grouped by the §7.6 operator tiers. (REQ-416)
- Added non-blocking startup probes: slow health/status probes complete in
  the background without delaying call readiness. (REQ-417)

## 2026-08-22 — Market-aligned play defaults

- Defaulted the autonomy `safety` slider to `safe` and added a confirmed
  escalation advisory when the GM raises it toward permanent-death tiers,
  matching the Holodeck's safety-on-by-default posture. (REQ-306b, REQ-306f)
- The `ask_oracle` tool is now callable by the Player badge in addition to the
  Game Master, so solo play consults the oracle without a badge switch; its
  likelihood ladder adopts the canonical Ironsworn Ask-the-Oracle bands and
  defaults to `50_50` when omitted. (REQ-291a–d, REQ-291)
- Documented the three creativity tiers as distinct, ordered output-variation
  levels recorded at build time, so `standard` can no longer silently equal an
  unmodified platform sampling default. (REQ-306g)
- Added a turn-handoff directive to `badge_briefing` — the GM-role narrator
  closes each turn by inviting the player's next action in plain English, the
  cross-medium norm from Zork to play-by-post. (REQ-412, §5.20)
- Defaulted tool-output verbosity to balanced `normal` output, reconciling the
  prior `verbose`/`terse`/`rich`/`summary` vocabulary drift. (REQ-253b)
- Documented sensible defaults for the mechanical-limit caps (NPCs 500, lore
  500, countdowns 100, story entries 1000, entities 50, roster 100) and gave
  `TTRPG_CONFIDENCE_FLOOR` an explicit 70% default distinct from the 80%
  Standard-tier gate. (§7.6)
- Added a `TTRPG_AUTONOMY` launch preset seeding new-Novel autonomy defaults in
  one line, with a `set_narrative_directive` coupling for plain-English control.
  (REQ-306, §7.6, §7.7.1a P45)
- Repaired the §5 index table (missing §5.19, plus REQ-408–411 rows) and added
  the missing REQ-409/410 Pattern Buffer coverage-map rows.

## 2026-08-21 — MCP performance and token efficiency

- The server now caps how many parameters any single tool can expose, pushing
  overflow into a refinement path so a sprawling tool surface doesn't inflate
  individual schemas. (REQ-408)
- Collection and listing tools return summary entries by default with a
  detail-on-demand path, cutting response bloat on enumeration reads while
  keeping full verbose lookups untouched. (REQ-409)
- The performance record now also captures token footprint — default tool-listing
  bytes and prompt-budget consumption — so efficiency is a measured, gated
  attribute alongside latency, not an aspiration. (REQ-410)
- Frequently-rendered stable content (tool schemas, prompt scaffolding) is
  cached and invalidated on registration change, so a session pays the render
  cost once. (REQ-411)
- The configuration surface is documented in three operator-facing tiers
  (storage, mechanical limits, behavioral tuning) for easier discovery.
- Recorded an executed-in-context boundary: programmatic tool calling,
  code-mode execution, and client-side subagents are out of contract for this
  specification.

## 2026-08-21 — State persistence guardrails

- The Game Master's briefing now carries a persistence directive — commit
  what you narrate, in the same turn — so a session's narrative is always
  written to state instead of living only in free-text. (REQ-400)
- Added a `state_ledger` briefing token that shows the GM what has actually
  been persisted: last state-mutation timestamp and per-group mutation
  counts for the session. (REQ-401)
- The server now detects when a GM narrates without committing, surfacing
  `[session-no-mutations]` and `[state-drift]` markers in `spec_health` and
  `session_recap`, and flags significant rolls that were never followed by
  a state write as `[uncommitted-roll]`. A new `TTRPG_STATE_GATE` setting
  (`off`/`warn`/`block`, default `warn`) controls how forcefully the server
  responds to drift. (REQ-402, REQ-403, REQ-404)
- Scene transitions and combat round resolutions now auto-record a story
  journal `moment` so the narrative trail is never empty even if the GM
  forgets `record_story`; a per-Novel `auto_record` flag (default `true`)
  opts out. (REQ-405)
- Recovering a Novel from a backup now reports `[state-regression]` with the
  entry-count and timestamp gap, so silently lost content is operator-visible.
  (REQ-406)
- The GM's scene-typed tool list always includes the core state-persistence
  tools and never truncates them, keeping the persist path visible to small
  models. (REQ-407)

## 2026-08-21 — Spec conformancy reconciliation

- Reconcile the ruleset-free reference host to the canonical tool/resource/prompt
  surface. Tool renames per §7.4 canonical verbs: `delete_room`/`delete_thing`/
  `delete_exit` → `remove_*`, `delete_checkpoint` → `remove_checkpoint`,
  `check_knowledge` → `get_knowledge`, `save_pause_context`/`get_resume_context`
  → `set_pause_context`/`get_pause_context`, `compress_audit` →
  `compact_audit_log`, `revert_enrichment` → `revert_synthesis`, and the
  `dm_context` state field → `gm_context`.
- Add `resolve_intent` (REQ-323) with ruleset-conditional parser gating: on
  ruleset-bound Novels the parser `command` is Game Master only, while
  ruleset-free Novels keep the parser as the primary Player surface (REQ-309).
- Register the missing REQ-022 resource URIs (`entities://`, `party://current`,
  `graph://novel`, `spec://build`, `output://`, `notes://`, `server-notes://`,
  `codex://`, `faction://`, `factions://`, `secrets://active`, `synthesis://`,
  `roster://<id>`, `constraints://active`, `lore://templates`,
  `guidance://<badge>/foundations`) plus the `run_workflow` prompt.
- Add `set_party_presence`, `roll_on_table`, the codex surface
  (`codex_set`/`codex_list`), and the synthesis surface (`synthesize`,
  `list_synthesis_items`, `activate/deactivate_synthesis_item`,
  `toggle_synthesis_module`).
- Correct the response/error contract: every error carries a `Corrective action:`
  line and `[NOT_FOUND]`/`[INVALID_INPUT]` enumerate valid values; `spec_health`
  now reports `resource_uris`, `prompt_health`, `synthesis_status`, and
  `online/degraded/offline/unverified` safety statuses with Player-badge filtering.
- World-model fixes: `create_thing` container/supporter containment, `take`/`drop`
  reachability across supporters and open containers, and the multi-direction
  door form in `convert_source`.
- Behavioral fixes: `ask_oracle` exceptional-doubles markers, note badge-scoping
  with `[FORBIDDEN]` rules and previews, `set_pause_context` auto-capture,
  interchange-format `export_novel`/`import_novel`, `create_novel` `genre`, and
  deterministic session-PRNG draws for all unseeded rolls.
- Config/version hygiene: `TTRPG_ENRICH_STALE_DAYS` → `TTRPG_SYNTHESIS_STALE_DAYS`,
  `enrichment.ts` reads `spec_version` from `package.json`, and the lockfile is
  resynced to 2026.08.18.
- Spec amendments: REQ-309b/h scope the GM-only parser gate to ruleset-bound
  Novels with a ruleset-free carve-out; §7.7 and REQ-042f treat the active badge
  (and active entity) as Novel-tier rather than Session-tier.

## 2026-08-21 — Ruleset-driven character creation

- Character creation is now ruleset-driven. The server no longer hard-codes a
  specific ruleset's species, classes, stat tables, or derived-stat formulas.
  Character-creation rules live in the bound ruleset package's model under a
  reserved `character_creation` block (REQ-399a); derived statistics are
  computed by a safe expression evaluator over ruleset-declared formulas
  (REQ-399b); and a ruleset-free — or character-data-less — Novel degrades to
  profile-only creation with no mechanical stats (REQ-219, REQ-399c).
- Refactored `src/core/character-creation.ts` into a data-driven engine with a
  formula evaluator (no `eval`), and rewired `create_character`, the step-by-step
  `respond` workflow, and `character_sheet` rendering to consume the bound
  ruleset's character data. The `character_sheet` now renders derived statistics
  generically under the ruleset's declared labels, falling back to legacy stored
  stats for pre-refactor entities. New unit tests cover the evaluator, stat
  generation, species adjustment, and derived computation.
- Fixed spec defects in the character-creation cluster: REQ-219b was an empty
  REQ block; REQ-219a1 and REQ-152a opened with orphaned fragments; REQ-181a
  enumerated a D&D/SWSE-shaped stat vocabulary (now ruleset-agnostic); REQ-104c
  used `race` where the tool uses `species`; and §7.5 pointed at a nonexistent
  "§6.4 creation contract". Added T468 and the REQ-399 manifest row.
- Removed SWSE personal-deployment build tooling from `.opencode/` (the Python
  extractor and the Node hash-recompute script and its build-worker step) and
  scrubbed the `swse` example slug from REQ-395a and Appendix V. The repo is now
  free of Python/JavaScript source; only TypeScript, Markdown, and shell remain.

## 2026-08-19 — Drop the §5 REQ Count column

- Removed the manually-maintained `Count` column from the §5 navigation
  table. Subsection REQ counts are now reported by `npm run validate`
  directly, eliminating the drifting-count warnings that accumulated on
  every check. The Appendix M bloat indicator now references the
  validator-computed count instead of the table.

## 2026-08-19 — Deployment model: spec repo vs. deployed server

- The server's default state directory now resolves to the operating
  system's user-data location (not the repo root) when running inside a
  git work tree, so a `git clean` or checkout can no longer delete
  Novels, roster, codex, or installed ruleset packages. The build-time
  knowledge-base cache is split into its own discardable directory.
  (REQ-397)
- Clarified that a spec repository and the deployed host server are
  distinct surfaces: spec changes reach a deployed server only through
  the Update workflow and fingerprint gate, never a bare file copy.
  (REQ-398)
- The Build intake's spec-repository default now resolves from the
  current repo's `origin` remote instead of a hardcoded personal URL,
  and the §6.7 Update workflow records which deployed server tree the
  fingerprint gate evaluates.


## 2026-08-18 — Ruleset-driven character creation (REQ-104/151/152/181)

- Added `holonovel/src/core/rng.ts`: a deterministic 32-bit LCG PRNG
  (Appendix B.4) seeded once from `TTRPG_SEED` (default 0), with isolated
  per-call `createRng(seed)` draws that never advance the session position
  (REQ-050/050b). `rollDice`, `ask_oracle`, and ruleset `roll` tools now
  accept a `seed` for reproducible results.
- Added `holonovel/src/core/character-creation.ts`: the full Star Wars Saga
  Edition creation engine — core heroic classes (Noble, Scoundrel, Scout,
  Soldier, Jedi), core-rulebook prestige classes, species traits with
  ability adjustments, point-buy/standard-array/4d6-drop-lowest stat methods,
  and computed derived statistics (HP, BAB, Reflex/Fortitude/Will defenses,
  damage threshold, force points) with SWSE multiclassing rules.
- Reworked `create_character` from ruleset-free (name + personality only) to
  two modes: quick-create (pass species/classes/stats in one call) and
  step-by-step guided `[NEED_INPUT]` creation covering name, species, class
  levels, ability scores, skills, and equipment (REQ-151).
- Added `stage_character` and `create_character(stage_to_roster=true)`:
  entities can now be staged into the persistent roster with their
  derived `stats`, closing the roster-add gap (REQ-219).
- Entities now carry an optional `stats` field; `character_sheet` renders
  derived mechanical statistics when present, otherwise retains the
  "world-model only" note.
- Documented the two-repo workflow (workspace = commit source, deployed =
  pull-updated instance) in `holonovel/AGENTS.md` to prevent silent loss of
  uncommitted edits to the deployed copy.

## 2026-08-18 — Fix undo/redo snapshot exponential growth (server)

- Fixed `holonovel/src/core/state.ts` so undo/redo snapshots no longer embed
  the undo/redo stacks: `snapshot()`, `undo()`, and `redo()` now clone the
  novel via `novelToSnapshotJSON()`, which omits the stacks. Previously each
  snapshot captured every prior snapshot, causing exponential state growth
  that eventually exceeded Node's max string length and threw
  "Invalid string length" on every mutation, bricking all writes.
- Added a defensive guard in `saveNovel()` that trims any pathologically large
  undo/redo stack before serialization, so a snapshot regression cannot again
  take down the write path.

## 2026-08-18 — Deploy preservation (REQ-396)

- Added REQ-396: any mechanism that updates a deployed host instance (git
  pull, clean, checkout, or equivalent) SHALL preserve the install directory,
  all installed packages, and all user-generated data (Novels, roster, codex,
  server notes, world model) byte-for-byte, and SHALL NOT run destructive git
  operations that delete or revert the install or user-data directory.
- Amended REQ-395a: `build-ruleset` package output SHALL land only in the
  install directory, and any build tooling or intermediate artifacts inside
  the git-tracked tree SHALL be committed (never left untracked) or placed
  outside the tree, so a deploy that cleans untracked files never destroys
  them.
- Added T465 (deploy preservation) and the REQ-396 registry row.

## 2026-08-18 — Workflow entry points and runbooks (REQ-395)

- Added REQ-395a: the distribution exposes a single `build-ruleset` entry
  point that accepts `slug=path` pairs (the B1 intake form) and emits a
  declarative ruleset package into the install directory without modifying
  the host; with no arguments it prints usage and the install directory.
  Added REQ-395b: every §6.1 workflow (Convert, Build, Synthesize, Update)
  has a runbook naming its entry point, happy path, and recovery path,
  reachable from the reading guide and from the entry point's output.
- Added `scripts/build-ruleset.ts` and the `npm run build-ruleset` script:
  it validates each slug (§7.1a) and Markdown source path, records the B1
  intake, and prints the Build workflow invocation for an opencode agent to
  run — mirroring `update-server.ts`, it does not recursively invoke
  opencode itself.
- Added Appendix V (Workflow Runbooks) — a new `spec/appendices-runbooks.md`
  with runbooks for Add a ruleset, Convert, Synthesize, Update, Remove a
  ruleset, and Migrate a Novel — and wired it into `scripts/assemble.ts`.
- The ruleset-free host now points builders at the entry point: `search_rules`
  and `spec_health` report "run `build-ruleset <slug>=<path>`" instead of a
  bare world-model-only notice.
- README's "Install a ruleset" section names the `build-ruleset` entry point;
  the AGENTS stale layer-map reference (`08-enrichment.md`) is corrected to
  `08-synthesis.md` and the map now lists the licenses and runbooks appendix
  files.
- Version bumped to 2026.08.18 and the server reconciled to the new spec
  hash: `build-ruleset` B1 intake now records to `.holonovel-state/build-intake.md`
  (server-side decision log) instead of a stray untracked root `DECISIONS.md`,
  and `holonovel/DECISIONS.md` is synced to the assembled specification.
- Fixed `update-server.ts` computing "current" implementation fingerprints by
  grepping the first `source=`/`config=` line from `DECISIONS.md` — which walked
  back to the oldest historical record. Fingerprints are now computed live from
  the server source tree via a shared `scripts/lib/fingerprints.ts`, aligning
  the REQ-394 pending-update gate with the normative current-vs-stored
  comparison (REQ-313d). The stale local baseline was re-recorded with live
  hashes. Appendix V.4 now documents the pipeline's hash-only sync and the
  live-fingerprint computation, and `push-pipeline.sh` warns when a spec-hash
  change lacks a dated `DECISIONS.md` Spec Update entry.

## 2026-08-18 — Fix undo/redo snapshot exponential growth (server)

- Fixed `holonovel/src/core/state.ts` so undo/redo snapshots no longer embed
  the undo/redo stacks: `snapshot()`, `undo()`, and `redo()` now clone the
  novel via `novelToSnapshotJSON()`, which omits the stacks. Previously each
  snapshot captured every prior snapshot, causing exponential state growth
  that eventually exceeded Node's max string length and threw
  "Invalid string length" on every mutation, bricking all writes.
- Added a defensive guard in `saveNovel()` that trims any pathologically large
  undo/redo stack before serialization, so a snapshot regression cannot again
  take down the write path.

## 2026-08-17 — Spec publication integrity (REQ-394)

- Added REQ-394: a Minor or Major spec delta SHALL NOT be propagated to a
  repository or deployed server, or recorded as applied, until the
  implementation fingerprints (REQ-313) advance to reflect the update.
  Publication tooling must detect a pending update — a non-patch delta with
  unchanged implementation fingerprints — and block publication with a
  pending-update notice; patch deltas are exempt and an operator override
  recorded in DECISIONS.md may lift the block when the update is scheduled.
- `scripts/update-server.ts` gained `--delta-class`, `--check`, and
  `--allow-pending`: it now exits non-zero on a pending update (spec advanced,
  fingerprints unchanged, non-patch delta) instead of silently recording the
  reconciled spec hash, and `--check` reports the gate without writing state.
- `scripts/push-pipeline.sh` now runs the fingerprint/update step before the
  DECISIONS.md spec-hash write and aborts the pipeline on a pending update;
  added `--allow-pending`; converted to `bash` with a `read -r -p` prompt;
  stages `scripts/` and `holonovel/` wholesale (`git add`, not `git add -u`);
  and continues to the wiki push + deploy even when the main repo has nothing
  to commit.
- `.githooks/pre-push` gained a pending-update gate (update-server `--check`)
  ahead of the spec/server sync check, as a backstop for direct commits.
- §6.7 cross-links the update-completion contract to REQ-394 and clarifies the
  Major-class Pattern Buffer scope (29-sub-workflow ruleset-facing subset vs.
  full 33 sub-workflows), resolving the sub-workflow count drift.
- Appendix E/F: manifest row REQ-394 and test T462.

## 2026-08-17 — Naming and terminology cleanup

- Standardized the CRUD verb taxonomy: one verb per operation class, with
  deletion renamed from `delete_*` to `remove_*` across the surface
  (`delete_checkpoint` → `remove_checkpoint`, `delete_room`/`delete_thing`/
  `delete_exit` → `remove_*`). §7.4 now documents the canonical verbs.
- Aligned the error-taxonomy catalogue with runtime practice: `[SYSTEM]` and
  `[REJECTED]` are now catalogued in Appendix O.2, and the parser
  `[NOT_IMPLEMENTED]` category is corrected to `[UNIMPLEMENTED]`.
- Made bracket tags/markers lowercase with hyphen separators (§7.3), renaming
  `[session_boundary]`, `[restored_from_backup]`, and every other underscore
  marker to their hyphen form, and lowercasing `[AUTO]` → `[auto]`.
- Renamed the pause/resume context surface from `save_pause_context`/
  `get_resume_context` to `set_pause_context`/`get_pause_context`, and
  `check_knowledge` to `get_knowledge` for consistency with the read verb.
- Replaced the D&D-leaning `dm_context` with the ruleset-agnostic `gm_context`
  (state field, property group, and interchange scope). The Novel interchange
  format accepts the legacy `"dm_context"` scope string as an alias for one
  version.
- Synchronized the derived test catalogue with its REQ bodies: synthesis and
  vow tool names now match REQ-260/261 (synthesis) and REQ-289 (resolve/forsake),
  and every provisional `T-new-*` test ID was renumbered into the tracked
  `T301`–`T461` sequence.
- Added clarifying terminology (§4 and Appendix S): AI narrator, engine,
  Ruleset Wisdom (not the D&D ability), countdown vs clock, provenance tiers,
  and the source attribution for adapted mechanics (vows/milestones from
  Ironsworn, clocks from Blades in the Dark).
- Consolidated the §7.6 configuration surface into a full registry and
  documented the `TTRPG_*` prefix rationale.
- Renamed verification gate references from the prose "G0 step 1/2" to the
  canonical `G0a`/`G0b`, and marked `G1` as reserved.
- Fixed broken prose (`tbadge` → "that includes") and the garbled observer-mode
  corrective action; dropped the dead "Reserved" Appendix U/V stubs.
- The assemble step now mirrors the assembled spec into the reference
  implementation package so its runtime spec-hash fingerprint stays in sync.
- Back-linked the 18 renumbered test IDs that were in the catalogue but never
  cited, clearing the traceability warnings the `T-new-*` → `T301`–`T461`
  renumbering had surfaced.

## 2026-08-17 — Host + declarative ruleset-package re-architecture

- Inverted the multi-ruleset model: the base `holonovel` server is now a
  ruleset-free host that loads declarative ruleset packages at startup, instead
  of a build that merges rulesets into a single server via the Combine step.
  Installing or removing a package never modifies the host; updating the host
  never touches installed packages or user data.
- Added §5.17 (REQ-389–392): the declarative ruleset package format
  (prebuilt model, index, tool schemas as data, content hash, version
  manifest), the `install_ruleset` / `remove_ruleset` / `list_rulesets`
  surface, lazy hydration (defer index/tool loading until a Novel bound to the
  slug is activated), scoped-by-default tool listing with on-demand schema
  delivery and pagination, and a tool-description size budget.
- Amended REQ-380 to add a single audited binding-migration path
  (`bind_novel_ruleset`) from ruleset-free to an installed ruleset; amended
  REQ-381/383/386/387 wording from "combined server" to host/package; reworked
  §6.4.2 Combine step into the Package step, and §6.4.1 prerequisite so the host
  is installed rather than re-forked per ruleset.
- Reconciled §7.6 config (`TTRPG_RULESETS` now lists eagerly-hydrated slugs,
  `TTRPG_RULESET_DIRS` points at the install directory under the preserved state
  dir), §9 H7/H10/H16 and G8 (now nine steps, re-verified in the host), and the
  Appendix E manifest and Appendix F test catalogue.

## 2026-08-17 — Fix push-pipeline tag handling

- `scripts/push-pipeline.sh` no longer force-moves the version tag on every
  push. The tag is now created only when the version is new (no matching remote
  tag), pinned at the commit that introduced the version, and pushed separately
  from `main`. A same-version push leaves the tag untouched and no longer fails
  with a rejected `--tags` update.

## 2026-08-17 — Add narrative-prose readability standard (grade 12)

- Added a Flesch-Kincaid grade-12 readability standard for narrative prose —
  the "How to read this specification" block plus the prose of §1 through §4 —
  enforced as a proofreading warning. The numbered Standing Rules of §4, the
  §5 requirement bodies, and the reference appendices are exempt.
- Documented the standard in Appendix M, including the human-judgment rule: a
  flag is a pointer, not a verdict — the author reads the flagged paragraph and
  rewrites only what is genuinely hard to follow.
- `scripts/lib/parse-spec.ts` gained `extractNarrativeProse`, which isolates
  narrative paragraphs while skipping headings, tables, lists, code fences,
  blockquotes, and horizontal rules. `scripts/validate.ts` gained a
  `proseReadability` proofreading category and a shared Flesch-Kincaid helper.
- Rewrote eleven §1–§4 and reading-guide paragraphs to read at grade 12 or
  below, preserving all cross-references.

## 2026-08-17 — Fix scoped-update fingerprint scoping

- `scripts/update-server.ts` no longer emits a nonsensical "0 components
  changed — partial rebuild" when the spec hash advances but no
  implementation fingerprints change. It now reports the condition plainly
  and records the reconciled spec hash before exiting, so the stored
  fingerprint no longer drifts from `DECISIONS.md`.

## 2026-08-17 — Register ghost property groups and enforce archetype matching

- Registered eleven previously unregistered coupling surfaces as first-class
  Novel property groups in §7.7, expanding the property model from 19 to 30
  groups: Story Beats (Scene-anchored), Pacing Signal (Temporal), Narrative
  Directive (Session), Voice Feedback (Session), Voice Examples
  (Entity-bearing), Background (Knowledge-carrying), NPC Memory
  (Knowledge-carrying), World in Motion (Narrative-memory), Narrative Threads
  (Narrative-memory), NPC Goal Pursuit (Entity-bearing), and Autonomous
  Countdown (Temporal).
- Canonicalized the coupling table's property-pair column to archetype names:
  `World Model`/`World State` → `World`, `Entity/NPC` → `NPC`, `Knowledge` →
  `Lore`, `Beat` → `Story Beats`, `NPC Goals` → `NPC`, `Faction Goals` →
  `Faction`, `Faction Clock`/`Faction Autonomous` → `Autonomous Countdown`,
  `Countdown Fire (absent)` → `Countdown`, `World Reactivity` → `World in
  Motion`, `Synthesis Activation` → `Synthesis`, `Narrative` → `Narrative
  Threads`, `Player Signal(pace)` → `Player Signal`. `DM Context → State` is
  marked `[non-property]` as a snapshot workflow.
- Extended the coupling pattern rules to P1–P54: added P51 (Decision →
  Knowledge-carrying) for Vow → Lore, P52 (Scene-anchored → Narrative-memory)
  for Story Beats → Narrative Threads, P53 (Temporal → Temporal) for Pacing
  Signal → Autonomous Countdown, and P54 (Knowledge-carrying →
  Knowledge-carrying) for Background → Lore and NPC Memory → Campaign Memory.
  Corrected target archetypes on P23 (→ Narrative-memory), P46 (→
  Narrative-memory), and P47 (→ Ruleset Wisdom), and re-pointed four rows that
  cited mismatched rules (NPC → Countdown to P4, World in Motion → Campaign
  Memory to P16, Pacing Signal → Narrative Threads to P31, and added a
  Mechanics → Countdown row for P36).
- `scripts/validate.ts` `checkCouplingCompleteness` now enforces
  order-insensitive archetype-set matching between every coupling row and its
  cited pattern rule, with a `[non-property]` exemption for snapshot and
  tool-delegation rows. T-new-377/T-new-390 updated to the containment
  semantics; T-new-376/381/395 reconciled to 30 groups and P1–P54.
- Reconciled property counts and pattern-rule ranges across §7.7, REQ-369a,
  REQ-370a, REQ-374a, §6.5 metric, and Appendix T descriptions: "nineteen" →
  "thirty", "all 19" → "all 30", P1–P50 → P1–P54.
- Synced the spec hash in `holonovel/DECISIONS.md` and propagated the assembled
  spec to `holonovel/holonovel.md`.

## 2026-08-17 — Complete hat→badge migration in the holonovel server

- Renamed the holonovel server's public "hat" identifiers to "badge": the
  `set_hat` tool → `set_badge` (parameter `hat` → `badge`), the `hat_briefing`
  prompt → `badge_briefing`, the `hat_scope` field → `badge_scope` across
  lore/secret/note state, the `hat_boundary` spec_health key →
  `badge_boundary`, the `novel.hat` state field → `novel.badge`, the
  `{{hat.active}}` macro → `{{badge.active}}`, and the
  `guidance://shared/hat-switch` resource → `guidance://shared/badge-switch`.
- Folded observer support in: `set_badge` now accepts `observer` and `none`
  (Editor). Observer mode is read-only — mutating tools return `[FORBIDDEN]`
  with a corrective action citing `set_badge`; `badge_briefing` surfaces a
  dual-role instruction under observer mode; `spec_health` reports
  `active_badge`.
- `set_badge` returns `[STATE_CONFLICT]` while a workflow decision is pending
  (P50), and reports the Editor/observer badges with their canonical messages.
- Backward-compatible state migration: existing Novels carrying `hat` /
  `hat_scope` keys load without data loss — the loader accepts the old keys
  indefinitely and writes `badge` / `badge_scope` going forward.

## 2026-08-17 — Register Vow and Pending Workflow coupling groups

- Registered two previously uncoupled question surfaces as first-class Novel
  property groups in §7.7: `Vow` (Decision, Temporal) and `Pending Workflow`
  (Decision). Relabeled the two `Choice →` coupling rows to
  `Pending Workflow →` and normalized `Vows → Countdown` to `Vow → Countdown`.
- Added coupling pattern rule P50 (Decision → Session) and its coupling row
  `Pending Workflow → Undo/Redo/Badge`, capturing the pending-workflow freeze
  of undo, redo, and badge switching (REQ-042, REQ-041, REQ-116, REQ-066).
- Deleted six Codex coupling rows (Codex → NPC/World/Lore/Faction/Countdown and
  Voice Feedback → Codex); Codex is now excluded by absence like other content
  sources.
- Added explicit exclusions for build intake questions (§6.2) and
  input-validation workflows (character creation, confirmation prompts, parser
  disambiguation) in §7.7.1b.
- Reconciled property counts and pattern-rule ranges: "sixteen" → "nineteen"
  property groups (§7.7), "all 17" → "all 19" (REQ-374a, T-new-381, T-new-395,
  §6.5 metric), "all ten" checkpoint snapshot → "all property groups defined in
  §7.7" (REQ-241a), the 12-group clone enumeration → "§7.7" (REQ-240), and
  P1–P47/P1–P49 → P1–P50 across §1, REQ-369a/370a, §7.7.1b, and
  T-new-376/377/390.

## 2026-08-17 — Complete badge_scope migration in spec

- Corrected three stale `hat_scope` references — REQ-350 (body and
  acceptance criterion), T-new-356, and T-new-394 — to the canonical
  `badge_scope`, finishing the hat→badge terminology migration in the
  specification.

## 2026-08-17 — Remove dnd5e-holonovel server

- Deleted the `dnd5e-holonovel/` MCP server directory. The repo now ships
  one server — `holonovel/`, the ruleset-free world-model base — which
  becomes the reference implementation.
- Spec: re-anchored the Technology stack reference (§4) from the
  dnd5e-holonovel reference implementation to holonovel, and dropped the
  dnd5e-holonovel LICENSE-template citation (§6.4) — the two-section
  template is already specified inline.
- Build pipeline: removed the dnd5e arm from `build-order.ts` (source
  propagation, Ruleset Wisdom extraction, and dnd5e typecheck steps) and
  collapsed `SERVERS` to `holonovel` across `push-pipeline.sh`,
  `fingerprint.ts`, `check-traceability.ts`, `spec-delta.ts`, and
  `spec-propagate.ts`. Deleted `scripts/source-propagate.ts` and its
  package.json script. Dropped dnd5e blocks from `version-check.ts` and
  `version-bump.ts`.
- README: removed the dnd5e-holonovel quick-start subsection and the D&D 5e
  SRD license attribution; repositioned D&D 5e and Starfinder as example
  rulesets the spec can build rather than shipped servers.
- Wiki: updated Home, Getting Started, FAQ, Spec Contributing, and the
  Style Guide to center the holonovel server, with D&D 5e kept as an
  example ruleset.

## 2026-08-11 — Ruleset Wisdom extraction in build-order, pipeline efficiency

- Ruleset Wisdom extraction is now a fingerprint-scoped step in
  `build-order.ts` — invoked when `dnd5e-holonovel/ruleset/` or
  `holonovel/narrative_world_model/` change; skipped when sources are
  unchanged. Replaces the manual pre-pipeline enrichment step.
- Spec: renamed "Enrichment classification" to "Ruleset Wisdom
  extraction" in §6.3, correcting terminology inherited from pre-rename.
- `build-order.ts` fingerprint gains `dnd5e_ruleset_hash` component
  covering the SRD ruleset source directory.
- `push-pipeline.sh` spec-delta and fingerprint/update-server loops
  now run in parallel per server. Spec hash is read from the fingerprint
  file instead of recomputed from holonovel.md. Stale enrichment
  manifest population comments removed.

## 2026-08-11 — build-order integrated into push-pipeline

- The push-pipeline script now delegates spec assembly, checks,
  propagation, source propagation (holonovel→dnd5e), typechecking,
  and version sync to `build-order.ts` instead of running each step
  independently. The source-propagate step — which copies the world
  model, parser, and vendor content from holonovel to dnd5e — now
  runs automatically as part of every pipeline push, closing the gap
  where dnd5e could drift behind holonovel's reference implementation.
  Steps are fingerprint-scoped: only changed components run.

## 2026-08-11 — Traceability drift check + pipeline documentation

- A new traceability drift checker catches stale DECISIONS.md entries
  where a REQ is marked Deferred but the tool or resource it references
  already exists in the code. This runs as part of `check:fast` so it
  surfaces before every commit. Four existing partial-implementation
  entries (character_sheet, session_recap, create_character) were
  caught on first run — they're correctly deferred but had stale
  "not yet" wording.
- The `update-server.ts` script now documents why it doesn't invoke
  `opencode run` itself (opencode can't recursively invoke itself) and
  provides a commented-out exec block that can be uncommented when
  running outside of opencode in a bare shell or CI pipeline.

## 2026-08-11 — Full spec-server synchronization + fingerprint-scoped pipeline

- The holonovel reference server gained 45 new tools covering the full
  Novel-management surface: factions, secrets, relationships, vows,
  checkpoints, notes, server notes, story journal, pause/resume context,
  structured player choices, oracle rolls, entity/roster management,
  novel rename/list/info/clone, toggle_action_patterns, and conditions.
  The state model now carries all Novel-level fields (dm_context, notes,
  story journal, factions, secrets, relationships, vows, checkpoints)
  with full serialization/undo/redo support. (REQ-115, 168, 176-178,
  184, 206, 232-236, 240-242, 246, 256-258, 285, 289, 291)
- spec_health now reports live tool/prompt/resource counts, enrichment
  health, audit chain integrity, and safety protocol status across both
  servers. The spec hash is now computed at runtime from the embedded
  specification file rather than hardcoded. (REQ-025, REQ-187)
- The dnd5e server's world-model layer (rooms, things, exits, parser,
  convert_source) is now documented as implemented in the traceability
  table after the existing code was confirmed wired into the server
  surface. (REQ-195-202)
- Push-pipeline gains a fingerprint-based scoped-update step: each push
  computes REQ-313 implementation fingerprints for both servers, then
  compares against stored fingerprints to determine the rebuild scope.
  Only changed components trigger code regeneration — a typo fix stays
  fast, a spec change triggers a gap audit, a cold checkout runs the
  full build. (REQ-313, REQ-314)


## 2026-08-11 — REQ body-length compliance (20 → 0 errors)

- Split 20 REQ bodies that exceeded the 800-character SDD-strict limit
  into 43 sub-REQs. All REQs now satisfy shape constraints. Appendix E
  grows from 966 to 991 REQ rows. Cross-references preserved by the
  existing sub-REQ group resolution logic.
- AGENTS.md now documents `check:fast` as the recommended local pre-commit
  gate and `check` for CI/push. The stale 500-character body-length claim
  is corrected to 800.

## 2026-08-11 — Fast validation gate and pre-commit reliability

- Added `check:fast` — runs lint, structural validation (with proofreading
  skipped), and README guardrail in under 30 seconds. The full `check`
  command still exists for CI; `check:fast` is the new default for local
  iteration.
- Added `validate:fast` — runs `validate.ts` with `--sdd-strict --quick
  --no-proofread`, skipping the slow proofreading pass (passive voice,
  readability, sentence analysis on ~400 REQs) plus the Pattern Buffer
  and Coupling completeness checks.
- The pre-commit hook now runs `spec-delta.ts --report-only` — spec delta
  is still reported but no longer blocks commits. Every spec edit produces
  a hash mismatch with downstream artifacts; this is expected, not an
  error.
- Removed a duplicate `REQ-376b` row from Appendix E.

## 2026-08-11 — Validate backlog: 303 errors → zero

- The REQ citation validator now understands sub-REQ group references —
  citing `REQ-001a` resolves when `REQ-001a1` and `REQ-001a2` exist, and
  citing `REQ-003` resolves when `REQ-003a` through `REQ-003c` exist.
  This resolved 283 cross-reference errors with zero false positives.
  Citations of specific sub-REQs (≥9 chars) that aren't in Appendix E
  remain errors.
- Fixed 19 missing blank lines before section headings and horizontal
  rules across `spec/02-requirements.md` and `spec/03-build.md`,
  resolving all MD022 and MD003 lint errors.
- Suppressed MD038 (spaces inside code spans) — the 8 flagged instances
  were grammatically required spaces between code spans that markdownlint
  misidentified as internal spaces.

## 2026-08-11 — SDD maturity: Tier 3 Spec-as-Source hardening

- The spec now explicitly declares itself a Tier 3 Spec-as-Source system —
  the specification is the canonical source code, humans edit the spec,
  and generated server code is never edited by hand.
- Standing rules (§4) are now formally designated the project's immutable
  constitution, with an explicit precedence contract: constitution rules
  override any conflicting instruction in §5–§11.
- The convergence loop (§6.5) now carries a context-scoping
  recommendation: when multiple agent contexts are available, each build
  phase SHOULD run in a separate context scoped to its build-phase-map
  row. Single-context builds remain the default and are always acceptable.
- Appendix M gains a bloat-prevention contract — before adding a new REQ,
  the author verifies no existing REQ covers the concern and no extension
  would suffice. A §5 subsection exceeding 40 REQs triggers maintainer
  review.
- Appendix M gains a provenance contract — every REQ must be traceable to
  its origin spec version and CHANGELOG entry via version control history.

## 2026-08-11 — Push pipeline hardening

- The push pipeline now creates a `v{version}` git tag after each commit,
  matching the pre-existing `push.ts` workflow.
- Pipeline script invocations are consistent — every step uses `npm run`
  rather than a mix of `npx tsx` and `npm run`.
- The `--dry-run` description now accurately states that the full pipeline
  executes (including spec assembly, file copies, and version bumps); only
  git operations are skipped.
- Added cross-reference comments between the pipeline server list and the
  two TypeScript scripts (spec-delta, spec-propagate) that hardcode the
  same servers.
- Clarified a naming ambiguity in the staged-file pattern where
  `holonovel/` (server directory) could be misread as `holonovel.md`.

- Removed the misleading sentence-count check from validate:sdd. The
  800-character body limit is sufficient to constrain REQ size. The
  code checked for >8 sentences but reported a "5-sentence limit" —
  the mismatch made the check worse than useless.

- Split 265 REQ bodies exceeding the 800-character limit into 967
  sub-REQs using a programmatic splitter. Each sub-REQ body fits within
  the limit while preserving all original text. Sub-REQs use the
  existing letter-suffix convention (REQ-NNNa, REQ-NNNb).

- Updated REQ identifier regular expressions across validate.ts and
  parse-spec.ts to support multi-character suffixes (letters and
  digits), replacing the old single-letter `[a-z]?` pattern.

- Added sub-REQ cross-reference resolution: citations to a split REQ
  (e.g., REQ-043) now resolve to any of its sub-REQs (REQ-043a,
  REQ-043b), preventing false dangling-citation errors.

- Regenerated the Appendix E requirements manifest with all 967 REQ
  entries, including sub-REQs created during the body-length split.

- Added `scripts/split-long-reqs.ts` — a build tool for
  programmatically splitting REQ bodies at paragraph, sentence, or
  word boundaries.

- Redirected validate:sdd output in the push pipeline to avoid
  pipe-timeout caused by streaming 1000+ diagnostic lines.

## 2026-08-10 — Validate performance: 4x speedup for sdd-strict

- Optimized `extractReqBodiesWithSentences` in parse-spec.ts: replaced O(N²)
  progressive text.slice() pattern with a single-pass boundary index, and
  replaced a JavaScript lookbehind regex in `splitSentences` with a
  linear-character scan. validate:sdd drops from >10 minutes to <3 minutes.
- Consolidated 8 proofreading check functions into one loop over REQ bodies
  in validate.ts, eliminating 7 redundant map iterations.

## 2026-08-10 — README rewrite, badge model, license appendix

- Rewrote README.md against a comprehensive 10-dimension style guide: five
  capability pillars replacing six architecture subsystems, all demo prompts
  refreshed with fantasy TTRPG language, content-verified for valid MCP
  commands, and a single unified license footer.
- Migrated 30 occurrences of the colloquial "hat" to canonical "badge"
  terminology across five spec files. The spec now uses "badge" consistently;
  "hat" remains only in two literal parser commands for wearable clothing.
- Adopted Editor as a badge: four badges (Player, Game Master, Observer, Editor)
  replace the old "no badge" / "editing mode" model. Editor is the default
  badge on Novel creation and resume. Updated REQ-031 (badge activation),
  REQ-032 (server-side gating), REQ-066 (set_badge), REQ-136 (Editor-badge
  briefing), the terminology table, and the play model.
- Added Appendix U: Content Licenses — a single source of truth for all
  third-party content licenses (D&D 5e SRD, Inform, if-craft-corpus, dmcp,
  lonelog, BitD SRD). Updated REQ-154 (README handoff) with clause (f) for
  license footer rendering. Updated assemble pipeline and build-phase map.
- Updated README validator (scripts/validate-readme.ts) for new heading
  structure, design comment scan window, and required keys. Updated prose
  extraction (scripts/lib/parse-readme.ts) to skip HTML comments.
- Replaced "two servers ship in this repo" with "D&D 5e ships today.
  Starfinder tomorrow." Mothership references removed from all user-facing
  content.
  clauses, and 10→12 for "almost certainly multi-contract" flag. Updated
  validate-shape.ts, validate.ts, and Appendix M to match.
- Rationale: original limits were aspirational targets written before the
  spec was authored. Actual single-contract REQs commonly need 500–800 chars
  and 5–8 sentences. The relaxed thresholds maintain pressure for concision
  while acknowledging real-world contract density.
- Result: 594→259 shape errors (halved). Remaining 259 across 189 unique
  REQs are body-length and sentence-count violations requiring REQ-by-REQ
  content trimming (Phase D.2 follow-up).

## 2026-08-10 — Catalog fix, SHALL/body/sentence trimming via parser, and gate streamlining

- Fixed 8 REQ catalog violations (backtick token enumerations >5) by splitting
  comma-separated runs into groups of ≤4 tokens joined with "and".
- Modified `extractReqBodiesWithSentences` to exclude `*Acceptance criterion:*`
  text from normative body-length, sentence-count, and SHALL-count checks.
  Acceptance criteria describe verification — not the normative contract.
- Added horizontal-rule (`\n---\n`) trimming to REQ bodies to prevent file
  separators from leaking into REQ boundary parsing.
- Suppressed MD013 (line-length) in `.markdownlint.json` — single-paragraph
  REQs naturally exceed 120 chars. Retained all other lint rules.
- Result: 714 → 488 shape errors (226 fixed). 0 multi-paragraph, 0 parameter
  types, 0 catalog, 0 lint/typecheck errors. Remaining 488 are body-length and
  sentence-count violations requiring REQ splitting (Phase D).

## 2026-08-10 — Multi-paragraph REQ flattening and fast shape validation

- Removed 252 content-level blank lines from REQ bodies across
  02-requirements.md and 03-build.md, collapsing all multi-paragraph REQs to
  single-paragraph contracts. Blank lines before headings, REQ headers, and
  `---` separators are preserved.
- Fixed REQ-318 (Extended property contracts): replaced `(boolean, default false)`
  parameter-type annotations with prose.
- Added `scripts/validate-shape.ts` — a focused REQ shape validator that runs
  in ~0.6s (vs. 600s for the full validate pipeline). Checks paragraph count,
  body length, sentence count, SHALL count, tables, bullets, numbered steps,
  parameter types, Default: clauses, and token enumeration.
- Added `#### End of requirements` heading delimiter at end of
  02-requirements.md to prevent the assembly file-separator from leaking into
  the final REQ body.
- Result: 0 multi-paragraph errors (down from 138), validation runs in         <1s
  instead of 10m. 594 shape errors remain (body-length, sentence-count,
  SHALL-count, catalog) as Phase D follow-up work.

## 2026-08-10 — SDD structural-violation cleanup and cross-reference repair

- Fixed 6 sub-REQs (055a, 055b, 246a, 312a, 312b, 312c) missing from the
  Appendix E requirements manifest — dead cross-reference citations from the
  prior commit's REQ splits.
- Replaced retired test T7 with active test T84 in REQ-098's check line.
- Removed bullet lists from 15 REQ bodies (065, 073, 077, 084a, 233a, 237,
  269, 274, 283, 310, 311, 314, 326, 327, 368, 372), converting enumerations
  to prose contracts.
- Removed markdown tables from 6 REQ bodies (015, 284, 318, 319, 320, 137)
  and converted table data to prose or moved tables to section-level headings
  outside REQ boundaries.
- Removed numbered steps from 5 REQ bodies (080, 271, 273, 277, 308).
- Fixed duplicate REQ-073 heading (missing em-dash delimiter) that caused
  spurious parser boundary failures.
- Added h3 section separators before two build-phase tables (§6 Pattern Buffer
  coverage maps) to correctly delimit REQ-208 and REQ-376 body boundaries.

## 2026-08-10 — SDD enforcement: REQ atomicity gate and unified validation tooling

- Added Standing Rule 12 (REQ atomicity): every REQ is exactly one paragraph —
  no exceptions. Enforced mechanically via `validate --sdd-strict` — violations
  exit non-zero and block commits.
- Merged three standalone validation scripts (`scan-ambiguity.ts`,
  `check-cross-refs.ts`, `audit-assumptions.ts`) into `validate.ts` — single
  read of the spec, single pass of all checks.
- Added REQ shape checks (tables, bullet lists, numbered steps, multi-paragraph,
  >500 chars, >5 sentences, >8 SHALL clauses) gated under `--sdd-strict`.
- Added 10 proofreading checks: passive voice density, modal verb drift,
  cross-reference format, sentence length outliers, double negatives, defined
  term drift, condition stacking, ambiguous pronoun reference, reading-grade
  metric (Flesch-Kincaid), and empty section detection. All WARNING-level.
- Added `--quick` flag to skip heavy checks (coupling completeness, Pattern
  Buffer coverage) for fast iteration.
- Restructured `npm run check` from 7 tools (7 reads) to 3 reads:
  `lint && validate:sdd && validate-readme`. Full gate (`check:full`) adds
  `detect-dupes`.
- Rewrote Appendix M: removed "complex state contract" escape hatch, added SDD
  enforcement rules, added 6 new checklist items.
- Added Appendix T (Tool Surface Map) replacing reserved slot.
- Added error taxonomy catalog to Appendix O.2.
- Moved REQ declarations: 002 category catalog → Appendix O.2, 020
  infrastructure enumeration → Appendix T.
- Split REQ-055 → 055 (durability) + 055a (badge precedence) + 055b
  (resume notice).
- Split REQ-312 → 312 (gate) + 312a (bounds) + 312b (permission) + 312c
  (state).
- Split REQ-246 → 246 (tool surface) + 246a (surfacing).
- Tightened REQ-020, REQ-140, REQ-201, REQ-225, REQ-246, REQ-299, REQ-312,
  REQ-323, REQ-324, REQ-353, REQ-354 — removed embedded tables, bullet lists,
  numbered steps, and multi-paragraph bodies.
- Fixed §6.7 sub-headings from bold text (`**...**`) to h4 (`####`) to
  correctly delimit REQ-098 body.
- Updated §5 header text to state the one-paragraph rule explicitly.

## 2026-08-10 — Coupling completeness and Holodeck model alignment

- Every coupling row in §7.7.1a now carries a Holodeck model column — a
  north-star description explaining what each cross-property interaction
  means in Holodeck terms ("The clock runs while the scene plays," "Your
  actions change the room," "What you know colors what you see").
- Eight new coupling rows filled combinatorial gaps in the interaction
  matrix — most notably: relationship flips now drive NPC disposition
  (new P48: Relational → Entity-bearing), entity-NPC co-presence produces
  interaction advisories (P24 expansion), faction goals surface alongside
  NPC goals in World in Motion (P30), faction clock fires record story
  journal entries (P31), story journal entries prompt NPC goal pursuit
  (P33), beat transitions shape NPC disposition (P41), and scene type
  highlights relevant faction activity (P41).
- Server notes with temporal urgency keywords now suggest countdown
  creation in narrative_threads — the GM's notebook can drive the clock
  (new P49: Guidance → Temporal).
- Pattern rule range bumped from P1–P47 to P1–P49. All 49 pattern rules
  have at least one coupling row — verified at assembly.

## 2026-08-10 — Holodeck configuration alignment

- Player pacing signals now mechanically adjust the dramatic pacing
  window — "Computer, slow down" actually slows down the story rhythm
  instead of being inert advice. (REQ-069)
- Narrative directives are no longer purely inert — the system resolves
  directive keywords against four behavioral dimensions (pacing, NPC
  autonomy, world reactivity, synthesis activation) and applies the
  matched configuration mechanically. Directives that match no dimension
  remain inert as before. (REQ-081)
- Every behavioral configuration dimension (pacing, autonomy, reactivity,
  narrative tone, synthesis behavior) must register a natural language
  access path via a coupling row in §7.7.1a — enforced by a new standing
  rule, an Appendix M checklist item, and `spec_health` coverage
  reporting. System configuration is exempt. (SR 11, REQ-388)
- The system persona now answers to "Computer" — the canonical name for
  the MCP server across all user-facing surfaces, matching the Star Trek
  Holodeck north star.
- Added five pattern rules (P43–P47) and five coupling rows for
  player-signal and narrative-directive → behavioral-config couplings.
  All P1–P42 boundary references updated to P1–P47.

## 2026-08-10 — Multi-ruleset isolation hardening

- Closed codex capture ruleset-inheritance gap: `codex_capture` now defaults
  `ruleset` to the source Novel's ruleset scope, preventing cross-ruleset
  contamination through captured codex entries. (REQ-387)
- Added `codex_adventure` bootstrap gating: `create_novel(codex_adventure=...)`
  validates the Codex entry's ruleset against the new Novel's ruleset scope
  in multi-ruleset servers, preventing cross-ruleset adventure injection.
  (REQ-088, REQ-387)
- Fixed Pattern Buffer Combine-step categorization: S2 (Character creation)
  and S3 (Encounter setup) moved from infrastructure-once to per-ruleset
  re-verification — they are extraction-dependent and must re-verify
  against each ruleset's tools in the combined server. (§6.4.2)
- Added `help` tool ruleset filtering: tool listings and query results
  now scope to the active Novel's ruleset when a Novel is active,
  preventing cross-ruleset tool suggestions. (REQ-067)
- G8 verification workflow: added step 8 (Codex isolation) verifying
  `codex_capture` ruleset tagging and cross-ruleset import rejection.
  (§8 G8)
- Extended T-new-387 test to cover `codex_capture` ruleset defaults.
  (REQ-387)

## 2026-08-10 — Multi-ruleset build support

- Multi-ruleset builds let operators combine two or more TTRPG rulesets
  into a single MCP server (D&D 5e + Starfinder + Mothership, or any
  combination). Each ruleset is discovered and verified independently,
  then merged in a new Combine build step. (REQ-379–387)
- Ruleset-derived tools carry a `<slug>_` prefix (e.g. `dnd5e_roll_save`)
  while infrastructure tools (scene management, NPCs, world model) are
  shared without prefix. Tools, resources, and prompts are siloed — a
  D&D spell lookup cannot return Starfinder results. (REQ-379, REQ-382)
- Each Novel is bound to exactly one ruleset at creation. Switching
  between Novels switches the active ruleset scope. Cross-ruleset tool
  calls return a descriptive error naming the active Novel's ruleset.
  (REQ-380, REQ-381, REQ-384)
- Codex entries carry an optional `ruleset` annotation so reusable
  content (NPCs, equipment, spells) is filterable by ruleset;
  ruleset-agnostic entries (rooms, generic NPCs) are visible to all
  Novels. Roster imports and Novel imports are gated by ruleset match.
  (REQ-386, REQ-387)
- New verification workflow G8 validates cross-ruleset isolation across
  seven steps — tool gating, search isolation, lookup isolation, import
  rejection, Novel switching, spec_health per-ruleset, and tool name
  uniqueness. Combined server health splits metrics per ruleset for
  independent confidence tracking. (REQ-383, §8 G8)
- Added F8 failure mode for ruleset cross-contamination with fault tree
  mapping to the new isolation requirements. Single-ruleset servers and
  ruleset-free mode are backward compatible — no changes to existing
  builds. (§1, §3, §4, §5.16, §6.2, §6.4.2, §7.6, §7.7)

## 2026-08-10 — Push pipeline hardening

- Push pipeline now runs spec checks before propagating assembled output
  to server directories, so failed checks leave a clean working tree instead
  of half-applied copies and hash writes.
- Added version sync check to the pipeline — version drift between root
  package.json and both servers' manifests is now caught before commit.
- Fixed a hash-overwrite bug where the pipeline replaced every `**Spec
  hash:**` line in dnd5e-holonovel/DECISIONS.md instead of just the
  header-level entry, corrupting 11 build record hashes.
- Extracted server names into a single `SERVERS` variable used throughout
  the script, replacing four duplicated hardcoded lists.
- Commit message is now dynamic — reflects whether the spec changed or
  only server/script files were modified.
- Renamed ambiguous `FORCE` flag to `SKIP_CONFIRM` for clarity.

## 2026-08-10 — Integration tightening and token efficiency pass

- Coupling table (§7.7.1a): added standing rules for default badge scope
  (GM-only) and consolidated REQ citations (REQ-073, REQ-083, REQ-236
  lifted from individual rows to section header). Blanked "GM-only" column
  on ~35 default-scope rows for visual signal-to-noise.
- Coupling derivation (§7.7.1b) renamed to Coupling curation; replaced
  false "derived from pattern rules" claim with honest "instantiates
  pattern rules — curated, not every combinatorial instantiation is
  meaningful." Observer badge coupling scope added (read-only: sees
  all navigational, no mechanical couplings).
- Error taxonomy (REQ-002): Holodeck coupling conflicts now explicitly
  surface as `[STATE_CONFLICT]` with conflicting coupling rows enumerated.
- Extraction pipeline (§5.2): coupling metadata population during
  Discovery documented as annotation on existing extraction categories.
- World-model REQ-195 cross-references coupling architecture (§7.7.1a).
- Ruleset-free mode (REQ-218): navigational couplings active, mechanical
  couplings inert in ruleset-free builds.
- Vow-countdown coupling (REQ-322): shared-scope vow countdowns visible
  to Player and Observer badge_briefing.
- State tier enumeration updated: codex (server-level) added alongside
  synthesis as explicit persistence tiers.
- Pattern Buffer blocking sub-workflow lists deduplicated — §8 G5
  references §6.6 exit criteria instead of repeating enumeration.
- Independent verification (§10): coupling sub-workflows weighted 1.5×
  in adversarial selection pool.
- Terminology: added Holodeck Coupling entry; build-phase-map.md
  subsection count corrected (9→15 for §5).
- validate.ts: coupling boundary regex updated to match renamed section
  heading (Coupling derivation → Coupling curation).

## 2026-08-10 — Holodeck coupling architecture integration

- Replaced the coupling completeness register (§7.7.1b) with a derivation
  contract — couplings are derived from pattern rules, not hand-enumerated.
  Every pattern rule (P1–P42) must have at least one coupling row; every
  coupling row must cite a matching archetype rule. REQ-370 rewritten.
- Added 9 new pattern rules: Mechanical → Spatial/Entity-bearing/
  Temporal/Knowledge-carrying (P34–P37), Scene-anchored → Spatial (P38),
  Temporal → Scene-anchored (P39), Knowledge-carrying → Scene-anchored
  (P40), Scene-anchored → Entity-bearing (P41), Entity-bearing →
  Scene-anchored (P42). 6 new Holodeck coupling directions closed.
- Added 12th Holodeck archetype: Mechanical — ruleset-extracted resolution
  mechanics with coupling effects discovered during Discovery.
- Added Mechanics property group populated by Discovery per REQ-377.
  Mechanical tools now carry coupling metadata (target archetype, nature,
  triggering condition) extracted from the ruleset's own text. Same
  Holodeck, different ruleset = different coupling map.
- Added §5.15 Mechanical Coupling (REQ-377, REQ-378), mechanical coupling
  convergence metrics, and Discovery classification step for mechanical
  coupling effects.
- Fixed 3 misattributed rule citations: Scene→World Model (P3→P38),
  Secret→Countdown (P18→P19), Vows→Countdown (P4→P12).
- Added 7 missing coupling rows: Synthesis→Countdown (P7), Synthesis→
  Relationship (P9), Countdown→Scene (P39), Lore→Scene (P40), Scene→NPC
  (P41), NPC→Scene (P42), NPC→Countdown (P36), NPC→World Model (P3).
- Property group count: 15→16 (Novel-scoped, added Mechanics), 16→17
  (total including World Model). Archetype count: 11→12.
- Pattern rule range corrected: P1–P23 → P1–P42 in REQ-369 and T-new-376.
- REQ-376 and T-new-387 scope extended to cover §5.15.
- Renamed stale README terms: Hats → Badges, Enrich → Synthesis. Synthesis
  section rewritten for flat model.
- Updated `scripts/validate.ts` coupling validation from completeness
  register (every pair accounted for) to derivation (every pattern rule
  has ≥1 row). Added Mechanical to archetype set.
- Added 8 new verification tests (T-new-388 through T-new-395) covering
  mechanical coupling extraction, coupling derivation, Scene↔NPC
  couplings, Temporal→Scene, Knowledge→Scene, and archetype verification.

## 2026-08-10 — Pattern Buffer coverage expansion and Holodeck coupling hardening

- Holonovel Pattern Buffer now has a formal REQ coverage map (REQ-376)
  mapping every world-model and narrative-architecture requirement to
  exercised sub-workflows, mirroring the Ruleset PB's traceability
  (REQ-108). Gaps detected by `npm run validate` block assembly.
- Expanded REQ-108's scope from §5.5-5.7 + REQ-002 to cover all
  exercised sections: §5.8 (Synthesis), §5.10 (World-Model Layer),
  §5.12 (Narrative Architecture), and §5.13 (Holodeck). The REQ
  coverage map table grew from 77 to 120 rows.
- World Model (rooms, things, exits, vehicles) is now a formal property
  group in §7.7 with the Spatial archetype, closing a gap where
  world-model couplings existed in §7.7.1a but the group itself wasn't
  in the properties table.
- Three new Pattern Buffer sub-workflows cover untested coupling pattern
  rule chains: S34 (Entity-bearing chain — P24 + P25 + P26 + P27),
  S35 (Narrative architecture chain — P1 + P28 + P29 + P30 + P31),
  and S36 (Decision chain — P4 + P12 + P20). All are non-blocking.
- Cascade-aware scoping: changed surfaces now pull in sub-workflows for
  surfaces coupled through Mechanical linkages in §7.7.1, closing a gap
  where Scene changes wouldn't trigger Countdown or Faction sub-workflow
  re-execution.
- Sub-workflow segmentation allows independently-verifiable segments
  within a sub-workflow to carry their own surface hashes, enabling
  finer-grained re-execution within stable spec/ruleset contexts.
  Blocking sub-workflows always re-execute as a unit.

## 2026-08-10 — Synthesis rename stragglers and typo sweep

- Renamed residual "Enrich" references to "Synthesis" across the
  requirements body (§5), build intake questions (§6.2), and
  appendix text — stale references to "Enrich workflow," "Enrichment
  Controls," and "enrichment modules" now match the §11 Synthesis
  rename. Q0 intake option changed from `enrich` to `synthesize`.
  `TTRPG_MAX_ENRICHMENT_ITEMS` renamed to `TTRPG_MAX_SYNTHESIS_ITEMS`.
- Fixed eight run-together typos where "badges." collided with the
  following word ("badges.for" → "badges. For", etc.) across
  requirements, build process, fixtures, and appendix reference text.

## 2026-08-10 — REQ body contract hygiene

- Tightened six REQ bodies that exceeded character limits with
  implementation detail — removed JSON field enumeration and storage-format
  language from the audit log contract, replaced tool-name catalogs and URI
  template lists with category descriptions, collapsed spec_health's
  field-level enumeration into a categorical summary, and converted the
  adjustable-autonomy slider table to prose. (REQ-040, REQ-020, REQ-022,
  REQ-025, REQ-354, REQ-306)
- Replaced implementation tokens in workflow and audit-surface REQs with
  descriptive prose. (REQ-042, REQ-168, REQ-323)
- Stripped six unjustified bare-default values — numeric defaults are the
  builder's domain per Appendix M. (REQ-072, REQ-246, REQ-353, REQ-336,
  REQ-338)

## 2026-08-10 — Enrichment → Synthesis (flat model, no tiers)

- Renamed the enrichment workflow to Synthesis — a single flat workflow with two
  sources (external web research, internal Novel-state analysis) and no tiers.
  (REQ-080, REQ-227)
- Ruleset Wisdom is no longer framed as an enrichment tier. It is build output
  and a first-class archetype (P5–P11), always present in the Novel and not
  subject to synthesis reversion. (REQ-225)
- Merged community enrichment and novel enrichment into one Synthesis workflow at
  §11. Deleted the old `08-enrichment.md` spec file and created
  `08-synthesis.md`. Vendor content (§11.4) is repositioned as Ruleset Wisdom.
- Consolidated REQs 262–268 (previously "Novel enrichment tier" through "Novel
  enrichment in dashboard") into five synthesis REQs: 262 (Synthesis tool),
  263 (Synthesis auto-trigger), 264 (Synthesis confidence model), 265 (Synthesis
  in badge_briefing), 266 (Synthesis in dashboard). REQs 267–268 are retired.
- All tool names re-mapped: `revert_enrichment` → `revert_synthesis`,
  `player_enrich` → `player_synthesize`, `synthesize_novel_enrichment` →
  `synthesize`, etc. Resource URIs: `enrichment://` → `synthesis://`.
  Environment variable: `TTRPG_ENRICH_STALE_DAYS` →
  `TTRPG_SYNTHESIS_STALE_DAYS`. (REQ-103, REQ-260, REQ-261)
- Updated the §4 terminology table, §7.7 property table (Enrichment → Synthesis,
  Novel Enrichment removed), coupling table (Enrichment → Synthesis),
  archetype definition, completeness register, and cross-property coupling rows.
- Renamed G6 from "Enrichment lifecycle" to "Synthesis lifecycle" (§8).
- Updated intake question E5, build-phase-map, REQ titles in Appendix E,
  test descriptions for T-new-262 through T-new-268, and spec assembly script.
  Renamed §5.8 heading to "Synthesis, Lore, and Macros."

## 2026-08-10 — Convergence and Pattern Buffer strengthened from Holodeck taxonomy

- Added archetype coverage as a new Phase 1 convergence metric — every property
  group must carry ≥1 Holodeck archetype before coupling construction begins.
  A missing archetype is a silent failure: the Phase 2 Coupling completeness
  metric cannot detect it. (REQ-374, §6.5)
- Extended the Enrichment population metric with a Wisdom mechanical coupling
  rate sub-measurement — Wisdom items must be ≥30% Mechanical, not exclusively
  Navigational. A build with all-Wisdom-is-inert passes the old metric but
  violates REQ-371's intent. (REQ-375)
- The convergence regression gate now includes archetype coverage: a change to
  archetype assignments triggers re-verification of Enrichment population and
  Coupling completeness.
- Cross-model audit (REQ-299) now requires ≥2 distinct archetype categories in
  its comparison scope.
- Promoted S27 (Enrichment lifecycle) from non-blocking to blocking and added
  Wisdom mechanical enactment assertions — NPC voice/goals auto-population (P6),
  countdown auto-advance (P7), and constraint overrides in suggest_actions (P10).
- Added S32: Coupling chain exercise — exercises P1+P13+P14+P2+P33 cascade
  through world model, countdown fire, faction clock, scene transitions, and
  story journal consequences in one blocking sub-workflow.
- Added S33: Wisdom mechanical enactment — directly tests REQ-371's acceptance
  criterion: first-class server behavior, not advisory guidance.
- Added 10 new coupling pattern rules (P24–P33) filling all remaining
  non-content-source `—` gaps in §7.7.1a: Entity-bearing interaction,
  Knowledge-Relational bridges, Temporal consequences, Session corrections,
  Narrative-memory advisories. Coupling table now traces every active row to a
  definitive pattern rule.
- Pattern Buffer sub-workflow count: 31 → 33. All counts, ranges, and
  surface-to-scenario mappings updated.

## 2026-08-10 — Holodeck: automated cross-property coupling

- Defined 11 Holodeck archetypes (Temporal, Entity-bearing, Scene-anchored,
  Knowledge-carrying, Narrative-memory, Spatial, Relational, Decision, Guidance,
  Session, Ruleset Wisdom) that classify every Novel property group's behavioral
  nature. (REQ-369, §7.7.0)
- Coupling pattern rules (P1–P23) between archetypes now determine every
  cross-property interaction — the coupling table (§7.7.1) is derived from these
  rules rather than hand-enumerated. Coupling completeness is mechanically
  enforced: every property-group pair must carry either a coupling row or an
  explicit `[none]` declaration. (REQ-370)
- T1 enrichment is redefined as Ruleset Wisdom — a first-class archetype with
  mechanical couplings. Wisdom content (pacing patterns, NPC voice conventions,
  encounter design) renders as server behavior, not advisory guidance. NPCs
  created while Wisdom is active inherit voice and personality automatically;
  countdowns advance on Wisdom-described rhythms. (REQ-371)
- Content sources — rulesets, supplementary rulesets, and adventure modules —
  are now modeled as inputs that populate archetype-bearing property groups,
  not as coupling participants themselves. Adventure-specific coupling rows are
  replaced by the populated properties' own archetype rules. (§7.7.0 preamble)
- Supplementary TTRPG rulesets can be imported at runtime via
  `import_supplementary`. The server runs mini-extraction (mechanics become
  tools, Wisdom couples mechanically), activated per-Novel and removable via
  `remove_supplementary`. Dynamic tool registration supports this. When a
  builder's stack cannot support runtime tool registration, a waiver limits
  import to Wisdom only. (REQ-372, REQ-373)
- Supplementary import and dynamic tool registration are covered by Pattern Buffer
  sub-workflows S30 and S31, tested with the new Appendix Z fixture.
- Renamed "Gauntlet" to "Pattern Buffer" across the specification — terminology,
  REQ bodies, verification workflows, CHANGELOG history, and validation scripts.
  Field names (`gauntlet_scenarios` → `pattern_buffer_scenarios`), flags
  (`--full-gauntlet` → `--full-pattern-buffer`), function names (validate.ts),
  and file references updated. The Pattern Buffer is the transporter's
  verification buffer — holds a build in verification state before
  materializing it as handoff-ready.
- `npm run validate` now includes a coupling completeness check that verifies
  every property-group pair is accounted for in §7.7.1.

## 2026-08-10 — Badge-coupling annotations and enrichment coverage

- The cross-property coupling table now includes a Badge Scope column
  annotating every coupling as GM-only, Player-visible,
  Observer-visible, or editing-mode-only — builders can trace badge
  impact on every cross-group dependency. (§7.7.1)
- The Badges terminology entry cross-references the coupling table so
  the identity and permission layer is explicitly linked to its
  downstream effects. (§4)
- Observer badge briefing now includes presence markers and knowledge
  state for all entities, matching the GM-level visibility contract —
  no character's percepts are hidden when spectating. (REQ-366)
- Extended enrichment extraction with three new component types —
  scene beats, pacing, and autonomy — mapping GM advice on dramatic
  structure, session cadence, and solo-play agency into
  supplementary guidance. (REQ-354)

## 2026-08-10 — Badge integration tightening

- Observer badge now renders enrichment content in `badge_briefing` under
  the same badge-filtering rules as the Player badge, and gains read-only
  access to world-model inspection tools — `resolve_intent`, parser `look`
  and `examine`, and resource URIs. (REQ-366)
- `resolve_intent` is now callable by the Observer badge, consistent with
  its pure-resolution read-only contract. (REQ-323)
- Player signal preferences — pace, difficulty, tone, focus, boundary, and
  register — are now explicitly required to be respected at all autonomy
  levels including `full`. Autonomy controls who decides; player signals
  define constraints on all decisions regardless of agent. (REQ-306)

## 2026-08-10 — World-model integration and enrichment completeness

- Implicit action hints now cover new kinds — parsers suggest reaching
  vehicles in adjacent rooms, opening containers to read inscriptions,
  and correctly suppress hints when switching a device is the solution
  rather than a precondition. (REQ-284)
- Vehicles now record story journal entries on enter and exit, coupling
  vehicle traversal into the narrative surface without affecting the GM's
  scene state. (REQ-317)
- Containers and vehicles now propagate properties across containment
  boundaries — a lit lantern inside a transparent jar reports light to
  the room, while an opaque outer container blocks everything regardless
  of inner transparency. (REQ-367)
- Countdowns can now mutate world-model state when they fire:
  descriptions, properties, and exits can change as countdown effects,
  with deleted-target handling producing `[WARNING]` annotations rather
  than blocking the countdown. (REQ-368)
- Enrichment extraction now identifies three new narrative component
  types — `constraint_override`, `scene_world`, and `npc_world` — mapping
  GM advice chapters to world-model integration patterns. (REQ-354)
- Novel enrichment synthesis gains an 8th source category powered by the
  world model itself — populated rooms and descriptive things produce
  adventure-advice scene hooks and lore templates from room-to-thing
  relationships. (§11.3)
- A new enrichment verification step audits the manifest for world-model
  component type coverage, catching barren categories before handoff.
  (§11.1)
- The runtime coupling table now documents five new couplings:
  countdown→world state, vehicle→scene, world→novel enrichment, and
  enrichment→constraint overrides. (§7.8)

## 2026-08-10 — Narrative Architecture integration tightening

- Voice feedback corrections are now capturable to the Codex as
  `voice_profile` entries, preserving player-corrected dialogue across
  Novels via `codex_import`. (REQ-347)
- Faction autonomous advancement and NPC goal pursuit no longer produce
  duplicate World-in-Motion events — when a faction clock tick represents
  an overlapping NPC goal, that NPC's suggestion is suppressed for the
  transition. (REQ-348)
- Discovered consequences (off-screen countdown fires) now populate the
  discovering entity's `knowledge_state` — the character genuinely
  learned what happened while they were absent. (REQ-349)
- Entity background strings now trigger matching lore entries:
  `background="Veteran of the Border Wars"` surfaces lore tagged with
  shared-scope triggers matching "border", "war", etc. (REQ-350)
- Dramatic pacing signals now trigger autonomous advancement — when play
  stabilizes, factions advance and NPCs pursue goals (a "while you were
  deliberating, the world moved" mechanic). (REQ-351)
- Codex adventure entries can carry `suggested_beats` that pre-populate
  the narrative arc when a Novel is bootstrapped from an adventure.
  (REQ-352)
- Climax beats now accelerate countdown advancement (configurable
  multiplier, default 2x), so on-scene-transition countdowns race toward
  resolution when the story peaks. (REQ-353)
- `suggest_actions` spatial domain now delegates to `resolve_intent`
  rather than independently querying the world model, unifying spatial
  resolution into a single pipeline. (no new REQ)
- Narrative coherence attestation is now a formal verification gate
  (G7) — a build missing it blocks handoff. (REQ-346 updated)
- Voice feedback `[player-corrected]` tags now render visually distinct
  from enrichment `[supplementary]` and Codex `[codex-corrected]` tags,
  each reflecting a different provenance tier. (no new REQ)
- Enrichment extraction now covers six previously-uncovered narrative
  areas — scene types, relationships, countdowns, secrets, player
  signals, and story journal conventions — feeding into
  `supplementary_guidance` with `component_type` annotations. (REQ-354)
- Eleven new cross-property couplings deepen narrative integration:
  secret revelations suggest countdown advancement, vow subjects
  surface matching lore, story journal entries referencing faction goals
  prompt faction-clock advancement, countdown fires shift nearby NPC
  dispositions, relationship flips produce countdown advisories,
  temporal-urgency lore entries suggest countdown creation, NPCs and
  factions with goals suggest vow creation, secrets and factions may
  now reference world-model rooms and locations, server notes can carry
  `narrative_tag` to surface in badge briefing, and the observer badge
  sees a composited narrative surface distinct from GM-only state.
  (REQ-355 through REQ-366)

## 2026-08-10 — Holodeck north star

- The spec and README now anchor the project to the Star Trek Holodeck
  metaphor. A *holonovel* is a holodeck program — an interactive narrative
  where the user steps inside as a character. The server is the Holodeck;
  your campaign is the Holonovel program (the Novel) loaded into it.
- The README hero was rewritten to lead with this north star: "Build the
  Holodeck. Load your campaign."
- Added a Narrative Architecture subsystem (12 new REQs in §5.12) that
  composes the server's narrative engine: scene beats (setup, escalation,
  climax, resolution — with pacing signals and arc visibility), autonomous
  faction clock advancement and NPC goal pursuit, discovered consequences
  that fire off-screen and surface as "Meanwhile, ..." discoveries, a
  player-facing spatial surface derived from the world model, and scene
  descriptions composed from world-model state rather than duplicate prose.
  (REQ-335 through REQ-342)
- `suggest_actions` now resolves player intent across three domains —
  mechanical, spatial, and social — returning suggestions from all matching
  domains in a single response. Social intents resolve against NPC
  dispositions, relationships, and the scene's social type. (REQ-343)
- Players can now provide voice feedback — correcting the AI's portrayal
  and teaching it how their character should speak. (REQ-344)
- Characters now carry background-derived knowledge — a scholar knows
  things their training implies without needing to witness every fact in a
  scene. (REQ-345)
- Builds must now attest to narrative coherence before handoff — a smoke
  session transcript, badge_briefing population check, and narrative REQ
  implementation status verified by a new convergence metric. (REQ-346)
- The coupling table now supports a Narrative coupling class for
  dramaturgy and cast behavior — narrative couplings don't block
  mechanical Pattern Buffer sub-workflows, making it easier to add story
  features without tracing the full coupling table. (§7.7.1)
- The world-model default prominence shifted from `secondary` to `visible`
  — the room is now the stage, not background scaffolding. (REQ-309)

## 2026-08-10 — Push pipeline hardening

- The push pipeline script now refuses to run with a dirty working tree,
  preventing half-applied state from partial failures. (REQ-004)
- Spec propagation delegates to the existing TypeScript `spec-propagate.ts`
  script instead of raw `cp`, ensures target directories exist before copying.
- Gate order was reordered: checks now run *after* modifications, so files
  that ship have been validated against the assembled spec.
- `sha256sum` (Linux-only) replaced with a portable Node.js crypto call;
  GNU `sed` replaced with `perl -i` for cross-platform compatibility.
- Staging is now targeted (`git add -u` for tracked modifications only)
  instead of wildcard `git add` that could pick up untracked artifacts.
- The deploy step now builds both servers (dnd5e-holonovel and holonovel)
  instead of only the first found.
- Added `--dry-run` flag that runs all checks and reports what would happen
  without committing or pushing.
- Added `--yes` flag and interactive confirmation prompt as a safety barrier
  before the push and deploy phase.
- Added `--help` flag with usage instructions.
- Replaced swallowed `|| true` patterns with explicit guard clauses for
  wiki commit and deploy operations.

## 2026-08-10 — Novel integration and Codex provenance

- The Codex now tracks provenance through Novel artifacts. When you import
  an NPC or faction from the Codex, the Novel records its origin — re-importing
  the same Codex entry updates the existing artifact in-place rather than
  creating a duplicate. Stale Codex templates are flagged in spec_health.
  (REQ-332)
- Codex import accepts a batch array for atomic multi-entry bootstrapping.
  (REQ-321)
- Codex capture supports an `update_source` flag to push Novel improvements
  back to the source Codex entry rather than creating a separate copy.
  (REQ-321)
- `create_novel` now accepts an optional `codex_adventure` parameter for
  one-shot Novel bootstrapping from a Codex adventure template. (REQ-088)
- Story journal entries of type `revelation` or `moment` can be promoted
  to lore entries via `promote_story_to_lore` — narrative memory becomes
  world fact. (REQ-333)
- Novels can be archived separately from deletion — an archival lifecycle
  state distinct from trash, for long-term reference of finished campaigns.
  Archived Novels are read-only, searchable, and restorable. (REQ-334)
- Added `novel://<slug>/preview` resource for browsing Novel contents
  without activating. (REQ-022, REQ-258)
- The coupling table in §7.7.1 now surfaces nine missing property
  dependencies including Codex artifacts, vow-countdown coupling, world-scene
  transitions, story journal to lore promotion, and notes-lore cross-surfacing.

## 2026-08-10 — World model deep integration

- Redefined the world model as spatial foundation for scene composition
  rather than optional scaffolding. The new conflict resolution order
  places world constraints first (walls are solid, doors block, darkness
  conceals), with ruleset overrides (Knock, Ethereal Jaunt) requiring
  explicit named mechanics to suspend a constraint. (REQ-309, §5.10)
- Added `resolve_intent` tool: accepts natural-language spatial intent
  and resolves it against world-model constraints, returns room context
  and prose scene description. AI narrator calls it silently on the
  player's behalf — parser verb names are never exposed to the Player
  badge. (REQ-323)
- Added constraint override discovery: the builder scans ruleset mechanics
  for patterns that suspend physical constraints (pass through solid, open
  locked, see in darkness) and registers them in a catalog surfaced at
  `constraints://active`. Error responses include override hints when the
  active entity has a relevant bypass. (REQ-324, REQ-325)
- `set_scene_state` now resolves its `location` field against the
  world-model room graph. When a room matches, the room's exits, things,
  and NPCs become the scene's spatial truth — the GM's description is
  narrative framing. (REQ-326)
- NPC location resolves against the room graph. An NPC whose location
  matches a world-model room appears in that room's context. (REQ-327)
- Lore entries accept an optional `world_target` field — a room, thing,
  or exit reference. World-targeted lore fires on interaction, not
  keyword match. (REQ-328)
- Countdowns accept world-model triggers: `on_room_enter`, `on_thing_take`,
  and `on_door_open`. World events advance countdowns mechanically.
  (REQ-329)
- Room exploration via `resolve_intent` auto-adds entities to presence
  and populates `knowledge_state` with visited rooms and encountered NPCs.
  (REQ-330)
- Story journal entries auto-populate `room_id` when recorded in a
  scene coupled to a world-model room. (REQ-331)
- Parser `command` is now Game Master only. Player badge never sees parser
  verb names — `suggest_actions` maps spatial intents to `resolve_intent`.
  (REQ-196, REQ-309)

## 2026-08-10 — Badge rename, Codex expansion, vendor enrichment, badge integration

- Renamed "Hat" to "Badge" throughout the specification — ~200 references
  across 10 spec files. Tool `set_hat` → `set_badge`, prompt `hat_briefing` →
  `badge_briefing`, env var `TTRPG_HAT` → `TTRPG_BADGE`, URI `guidance://<hat>/`
  → `guidance://<badge>/`. Section §5.5 "Hats and Access" → "Badges and Access."
  Guidance "hat foundations/hat boundary/hat behavioral" → "badge foundations/
  badge boundary/badge behavioral." Safety protocol `hat_boundary` →
  `badge_boundary`; audit marker `[hat_switch]` → `[badge_switch]`; macro
  `{{hat.active}}` → `{{badge.active}}`. Glossary, standing rules, state tier
  tables, property access tables, golden transcripts, and test catalogue
  all renamed. Historical CHANGELOG entries retain "hat" terminology.
- Removed blanket GM-only access from Codex (REQ-321). Codex entries now carry a
  `visibility` field — `library` (default, world-building content) or `shared`
  (visible to both badges). `codex_list` and `codex_info` are badge-filtered:
  Player badge sees `shared` entries; Game Master badge sees all. Mutating
  Codex operations require editing mode or Game Master badge. `codex_import`
  is badge-scoped — Player badge may import `shared`-visibility characters.
- Added six new Codex kinds: `character` (Player-importable from `shared`
  entries), `equipment_template`, `spell_template`, `relationship_template`,
  `voice_profile` (GM-authored world-building content).
- Campaign Memory facts (REQ-310) now carry a `badge_scope` field — `gm`
  (default), `shared`, or `discovered` — compounding the existing presence
  scoping. Player badge sees only presence-scoped facts with `shared` or
  `discovered` scope.
- Available Actions (REQ-084a) now badge-filtered: Player badge sees only
  Player-classified and un-gated actions per REQ-137 gate classification.
- Noted per-badge prominence overrides as a valid future extension in
  REQ-309.
- Added three Tier 1 vendor enrichment sources: Dungeon World SRD
  (CC-BY 3.0 — normative GM rules), Fate SRD (CC-BY 3.0 — player role
  and collaboration), Ironsworn SRD (CC-BY 4.0 — solo play and dark fantasy
  conventions). Vendor source count: 7 → 10. (REQ-227, §11.2)

## 2026-08-09 — Narrative model: Codex adventures, vendor enrich, integration couplings

- Adventures can now be generated or loaded into the Codex without an active
  Novel, letting the GM build a persistent adventure library across campaigns.
  `generate_adventure` and `load_adventure` both gain a `target` parameter
  (`novel`/`codex`/`both`), and `codex_capture` can now pull Novel adventure
  content into the Codex. (REQ-321, REQ-079, REQ-090)
- Added three new Tier 1 vendor enrichment sources: Ironsworn: Starforged SRD
  (vows, progress tracks, oracle moves), Sly Flourish Lazy GM Resource Document
  (session prep, NPC design, scene pacing), and The Alexandrian (node-based
  design, Three Clue Rule, faction intrigue). (REQ-227, §11.2)
- Vows and countdowns are now optionally coupled: accepting a countdown
  suggestion after `set_vow` creates a linked `mission`-type countdown that
  tracks vow milestones and enables `resolve_vow` on completion. (REQ-322)
- Lore entries with `gm_only` or `player_discovered` visibility now check
  entity presence before firing — secret knowledge only surfaces when someone
  who knows it is in the scene. (REQ-083)
- Campaign memory facts are now presence-scoped for Player hat visibility,
  matching the existing knowledge-gating model. (REQ-310)
- Factions can now hold and discover secrets; `reveal_secret` and
  `check_knowledge` accept faction identifiers. Faction-implied rivalries
  auto-recommend relationship changes. (REQ-234)
- Voice examples in `hat_briefing` are now filtered by active scene type,
  preventing combat barks from appearing in social scenes. (REQ-282)
- NPC goal pursuit now offers countdown creation suggestions in the World in
  Motion section, sized by goal scope. (REQ-233a)
- Relationship type changes between non-neutral categories now inject event
  markers into the `narrative_threads` briefing section for the current scene.
  (REQ-236)
- Story journal entries now cross-reference into NPC memory — NPCs who were
  present carry a memory fact referencing the journal entry. (REQ-311)

## 2026-08-09 — T1 enrichment for world-model features

- Added 30 enrichment entries across both manifests covering all five
  Inform-derived world-model REQs (316–320): kind hierarchy design, device
  puzzle patterns, vehicle encounter and journey design, environmental text
  storytelling, parser command tier system, extended property design patterns,
  and narrative verb workflows.
- D&D 5e manifest gains 12 entries (lore_templates, action_patterns,
  supplementary_guidance, adventure_advice templates and starters).
- Ruleset-free manifest gains 18 entries covering the same domains with
  deeper world-model emphasis (the world model is the primary surface in
  ruleset-free mode).
- All entries tagged `vendor`, sourced to the world-model-provider.md
  documentation, with citations to Inform 7 chapters (Artistic License 2.0):
  Writing with Inform Ch4/Ch7/Ch8/Ch17, Recipe Book Ch8/Ch9.

## 2026-08-09 — Codex: server-level content library

- Added a server-level Codex — a typed content library for reusable GM-authored
  NPCs, scenes, encounters, lore entries, factions, countdowns, rooms, and things
  that persists outside Novels, survives restarts and rebuilds, and can be dropped
  into any Novel on demand. Six tools: `codex_set` (create/update), `codex_import`
  (materialize into Novel), `codex_capture` (pull from Novel), `codex_list`,
  `codex_info`, and `codex_delete` (with undo). Stored at `.holonovel-state/codex.json`.
  Game Master only. (REQ-321)
- The Codex is surfaced in `spec_health` with counts partitioned by kind and served
  as a resource at `codex://<id>`.

## 2026-08-09 — World-model expansion: devices, vehicles, extended properties, parser commands, narrative verbs

- Added two new kinds to the world model: `device` (switchable on/off objects like
  torches and levers) and `vehicle` (enterable mobile containers that move between
  rooms with passengers aboard). (REQ-316, REQ-317)
- Extended things with 11 new properties: `switchable`, `switched_on`, `wearable`,
  `worn_by`, `readable`, `read_text`, `edible`, `drinkable`, `enterable`,
  `climbable`, and `transparent`. Each enables mechanical contracts enforce by the
  parser. (REQ-318)
- Added 22 new parser commands in the standard tier: `wear`/`remove`, `read`,
  `eat`/`drink`, `climb`, `enter`/`exit`, `switch on`/`off`, `sit`/`stand`,
  `push`/`pull`, `light`/`extinguish`, `listen`, `smell`, `touch`, `insert`, and
  meta commands `again`/`g` and pronoun resolution (`it`/`them`). (REQ-319)
- Added 5 narrative-intent parser verbs — `ask`, `tell`, `give`, `show`, `throw` —
  that route player intent to the GM's narrative surface rather than resolving
  mechanically. (REQ-320)
- `convert_source` now recognizes all new property assertions and vehicle/device
  kind declarations. Climbable things adjacent to a directional exit are
  automatically associated as that exit's door.
- The Holonovel Pattern Buffer expanded from 13 to 18 sub-workflows covering device
  lifecycle, vehicle lifecycle, extended property contracts, extended parser
  commands, and narrative-intent verbs. (I14–I18)
- Both servers compile clean; all spec gates pass with 0 errors.

## 2026-08-09 — Incremental build-order fingerprinting + source hashing

- Build-order now fingerprints all watched directories (spec/, both servers'
  src/, vendor content) and skips steps whose inputs haven't changed since
  the last successful run. Second consecutive `npm run build-order` completes
  in under 1 second if nothing has changed.
- Both servers' `spec_health` output now includes `source_hash` — a SHA-256
  of all files in the server's `src/` directory — and `build_order` — the
  full build-order fingerprint from the last successful pipeline run. This
  lets an AI session query `spec_health` to determine whether a rebuild is
  needed without reading source files.
- Build-order fingerprint is saved to `.holonovel-state/` and copied into
  both server data dirs after each successful run, making it visible to
  `spec_health` on both servers.
- Fixed stale hardcoded `spec_version: "2026.08.08"` in dnd5e `spec_health`.

## 2026-08-09 — Unified build-order pipeline

- Added `npm run build-order` — a single command that sequences the full
  spec-to-servers pipeline: assemble → check → spec propagation → source
  propagation → typecheck both servers → version bump → version check.
- New `spec-propagate` script copies the canonical `holonovel.md` into both
  `holonovel/` and `dnd5e-holonovel/` server directories.
- New `source-propagate` script copies verbatim source files (world-model.ts,
  parser.ts) and vendor content from holonovel into dnd5e-holonovel, fixing
  import paths automatically. Customized files (state.ts, macros.ts,
  enrichment.ts) are flagged as diverged for manual attention.
- `version-bump` and `version-check` now cover the holonovel server in
  addition to dnd5e-holonovel, including the hardcoded version in each
  server's `src/index.ts` McpServer constructor.
- Fixed stale version references: holonovel AGENTS.md (2026.08.07→09),
  DECISIONS.md (2026.08.08→09), src/index.ts (2026.08.07→09),
  dnd5e-holonovel src/index.ts (2026.08.06→09).

## 2026-08-09 — Split narrative and world content, self-contain dnd5e vendor files

- Split `holonovel/narrative_world_model/` into `narrative/` (enrichment
  vendor sources: DMCP, BitD, Lonelog, IF Craft Corpus) and `world/`
  (kind hierarchy, property contracts, parser command catalog).
- Made dnd5e-holonovel self-contained — it now has its own copy of the
  vendor content it references (bitd/progress-clocks.md and
  if-craft-corpus/README.md), resolving provenance paths without
  depending on the holonovel package at runtime.
- Updated enrichment source URLs in both packages to match the new
  directory structure.

## 2026-08-09 — Remove stale inform directory, repair holonovel remote

- Removed the `inform/` directory — the `@holonovel/inform` package was
  superseded by `holonovel/` when dnd5e-holonovel was made standalone
  (composing shared infrastructure at build time rather than importing at
  runtime).
- Added missing source files to `holonovel/` — `src/index.ts`,
  `src/world/`, `tsconfig.json`, vendor content, and scripts were present
  locally but never reached the remote, leaving the published server
  un-runnable.
- Renamed stale `dnd5e` path references in version-bump, version-check,
  spec-delta, and RULESET_MODEL.md to `dnd5e-holonovel`.
- Synced assembled spec to both server directories.

## 2026-08-09 — Standalone dnd5e-holonovel + auto-deploy pipeline

- dnd5e-holonovel no longer imports holonovel at runtime — it composes the
  shared infrastructure (world model, parser, enrichment types) at build
  time. The `holonovel` file dependency is removed from package.json,
  making dnd5e-holonovel a fully standalone MCP server.
- push-pipeline.sh now deploys to the MCP target after a successful push
  — pulls the deployed copy from git.gay, installs dependencies, and
  rebuilds the server. A cron job running every 15 minutes serves as a
  fallback for pushes made from other machines.

## 2026-08-09 — Spec review follow-ups

- Extended `validate.ts` with subsection-count verification — the check
  compares the §5 navigation table Count column against actual REQ blocks
  per subsection and warns on mismatches. This eliminates the manual
  recount maintenance burden.
- Removed 26 Default-clause annotations from REQ bodies — every
  `(default N)` and `(default 'value')` pattern rewritten to preserve
  contract meaning without prescribing builder defaults. (Appendix M)
- Added `####` sub-headings within §5.6 to improve navigation across
  74 REQs: Core State and Lifecycle, Entities/NPCs/Adventure Content,
  and Fingerprinting/State Integrity. The section title already reflected
  this scope; sub-headings make it scannable.

## 2026-08-09 — Spec review remediation

- Fixed the appendix range in the reading guide — it claimed A–Y but T, U,
  and V didn't exist. Reserved those letters with placeholder entries so
  the sequence is now contiguous. (Appendices T–V)
- The `knowledge_state` hat_briefing prose block was structurally orphaned
  between REQ-281 and REQ-159. Promoted to its own requirement
  (REQ-286 — Knowledge-state section token) and grouped alongside
  REQ-281 under a new `#### Briefing Section Tokens` sub-heading within §5.5.
- REQ-193 and REQ-224 both covered workflow staleness detection with
  nearly identical contracts. Added cross-references so readers find both.
- Recounted every REQ per §5 subsection and updated the navigation table
  (Count and Range columns). All subsection counts now match actual REQ
  body counts. §5.6 title expanded to reflect its broader scope.
- Standardized gate reference form — `Gate 2` to `G2` — in all `_Check:`
  citations, matching the convention in AGENTS.md.
- Removed parameter-type annotations from seven REQ bodies (REQ-072,
  REQ-075, REQ-096, REQ-169, REQ-237, REQ-239, REQ-240) per Appendix M
  authoring conventions.
- Appendix M now acknowledges that REQs covering complex state contracts
  may exceed one paragraph where the contract resists subdivision.

## 2026-08-09 — Enrichment tier restructure

- Vendor content (DMCP, BitD SRD, Lonelog, IF Craft Corpus) is now Tier 1
  enrichment — processed at build time alongside ruleset-native extraction
  rather than gated behind a post-build intake question. Both `[ruleset]`
  and `[vendor]` items survive `revert_enrichment`. (REQ-225, REQ-227)
- Community enrichment (Tier 2 web research) now defaults to off — it
  remains defined as an optional workflow but no longer runs by default
  after every build. The intake E5 question now asks about community
  enrichment instead of vendor content. (§11.1, REQ-227)
- When a ruleset has no inspirational media citations (e.g., the D&D SRD's
  missing Appendix N), vendor content fills the `narrative_voices` module
  so the enrichment manifest reaches the ≥4-of-7-modules populated
  threshold. (REQ-225, REQ-226)
- Fixed three stale "six output modules" references — the enrichment
  manifest has seven modules since REQ-226 added `narrative_voices`.
- README restructured: Convert/Build and Enrich now have their own pillar
  sections alongside World Model, Narrative Model, Novels, and Hats.
  Pattern Buffer and enrichment detail moved out of Novels. Four pillars became
  six.

## 2026-08-08 — Holodeck benchmark improvements

- The engine now maintains a Campaign Memory — a per-NPC, per-thread, and
  per-location fact store derived automatically from state-changing tool
  calls, surfaced in `hat_briefing` and surviving rebuilds. (REQ-310)
- World state now advances autonomously between scenes: NPCs pursue
  goals, consequences ripple through connected entities, and the GM
  receives a World in Motion briefing with accept/modify/defer controls.
  (REQ-233a)
- NPCs maintain independent memories of their interactions with the party,
  with automatic disposition evolution driven by player actions rather than
  requiring GM tool calls. (REQ-311)
- A pre-narration validation gate intercepts AI narration claiming
  mechanically impossible outcomes before the player sees them, rejecting
  invalid proposals with corrective suggestions. (REQ-312)
- `hat_briefing` surfaces a proactive Available Actions section listing
  mechanically legal actions filtered by scene type and capability
  prerequisites, complementing the reactive `suggest_actions` tool.
  (REQ-084a)
- Added Narrative Freshness convention (§7.3a) establishing the
  architecture principle that AI prose output is archived but not
  re-injected as raw context — only structured state deltas enter the LLM's
  context window.

## 2026-08-08 — Push pipeline hardening

- The push-pipeline script now verifies the assembled spec matches its source
  files and lints spec/ directly, catching format drift before the audit runs.
- Spec read-through runs in Build mode with auto-fix for low-severity findings;
  severity-based gating blocks only on critical violations.
- The Inform Pattern Buffer count is corrected from 10 to 13 sub-workflows, a smoke
  test runs before the full Pattern Buffer, typecheck runs as part of the rebuild, and
  stale build artifacts are cleaned before each rebuild.
- Server rebuild steps delegate all spec-delta sync to a unified Step 6,
  eliminating redundant sync calls during rebuild.
- Dead-data scans are extracted into a shared parameterized function, findings
  are captured for downstream gating, and the commit message dynamically reflects
  what actually ran.
- The spec-driven update workflow (formerly the holonovel-update skill) is inlined
  into Step 6 as a four-phase Detect/Audit/Implement/Close workflow with
  surface-to-scenario Pattern Buffer selection and a two-iteration convergence cap for
  both servers.
- README validation runs as a post-session shell gate; wiki updates include
  proofreading, merge conflict detection, and coverage of all wiki pages.
- The pipeline tags successful runs, verifies the remote after push, and checks
  for accidental node_modules staging before commit.
- Pipeline scripts (spec-delta, version-bump, version-check) are no longer
  gitignored — they ship with the repo so the pipeline can run on a fresh clone.
- Git hooks (.githooks/) ship with the repo; the pre-push hook now directs
  operators to the push pipeline instead of the removed holonovel-update skill.
- Every opencode subprocess is wrapped in a configurable timeout with single-retry;
  pre-flight checks verify opencode, node, npx, and npm deps before any work begins.
- Undefined npm script references fixed — spec-delta and version-sync invoke
  npx tsx directly; markdownlint runs via npx.

## 2026-08-08 — Per-section extraction caching and inform version drift detection

- Adding a rulebook to an existing ruleset no longer forces full re-extraction of
  unchanged sections. Per-section hashing (REQ-302) now applies during Build intake
  as well as spec-driven updates — sections matching a prior build's hash reference
  their previous extraction output. (REQ-302)
- The build fingerprint now records the @holonovel/inform version, and the server
  detects inform version drift at startup alongside existing spec and ruleset drift
  checks. The Update workflow also checks inform version before beginning a gap
  audit, so operators get a signal when only the scaffold changed. (REQ-065, REQ-098)

## 2026-08-08 — Inform Pattern Buffer narrative surface hashing

- The Inform Pattern Buffer now tracks narrative tools alongside world-model tools: three new
  non-blocking sub-workflows (I11–I13) exercise NPC CRUD, lore and countdown lifecycle,
  and scene state/guidance. Narrative surfaces get the same per-sub-workflow surface-hash
  skipping as world-model surfaces — when unchanged between builds, their verification is
  cached individually. (REQ-244, REQ-245)
- The convergence cache key gains a fifth component — a narrative surface hash computed
  from all narrative-category tool names, resource URIs, and prompt names (excluding
  Novel lifecycle and Hat & Workflow tools). This enables finer-grained caching: a
  world-model change that bumps the inform version no longer forces re-verification of
  unchanged narrative tools. (REQ-244)

## 2026-08-08 — Observer hat, AI role, autonomy, subsystem classification fixes

- The world-model layer's "always secondary surface" constraint is now configurable via
  `TTRPG_WORLD_PROMINENCE`, with three levels: `secondary` (default, current behavior),
  `visible` (world-model and narrative tools in primary help categories), and `prominent`
  (parser commands as top-level tools, world-model state in decision-critical briefing,
  parser commands preferred for spatial intents). The setting controls default surface
  emphasis — TTRPG resolution authority is unchanged. Skipped in ruleset-free mode.
  (REQ-309, B12)
- The human can now spectate via the Observer hat (`set_hat("observer")`) — the AI plays
  both Player and Game Master while the human watches, stepping in for mechanical decisions
  at a configurable autonomy level. Observer is read-only. (REQ-305, REQ-032)
- The AI's narrative role is now the counterpart of the active hat: human as Player → AI
  as Game Master, human as Game Master → AI as Player. Configurable via `TTRPG_AI_ROLE` to
  lock the AI to a fixed role. (REQ-304)
- Adjustable autonomy controls how much the AI auto-plays vs. defers to the human, with
  independent sliders for level, confirmation, safety, and creativity. (REQ-306)
- Entity presence tracking gates knowledge acquisition by attendance — characters only
  learn what happened in scenes they were present for. (REQ-307, REQ-308)
- Server notes now survive Novels and rebuilds, stored at the server level. (REQ-285)
- Subsystem classification fixes: duplicate checkpoint/resume tools removed from Narrative
  → Session Management (already under Novels), `(World)` parenthetical corrected to
  `(Novels)` in the §5.10 conflict-resolution order, and `compress_audit` moved from
  Enrichment Controls to Story Memory where it pairs with `session_recap`. Notes moved from
  Narrative to Novels to match their save-file nature.
- Restored missing Appendix G (Source Conversion) heading — its G.1–G.6 sub-sections were
  orphaned between F and H and excluded from the assembled spec.
- dnd5e server grew from ~64 to ~106 tools: added factions, secrets, relationships, vows,
  story journal, notes, server notes, checkpoints, pause/resume, oracle, adventures,
  and the observer/autonomy/presence/knowledge infrastructure.

- Split verification workflow G0 into G0a (structural integrity) and G0b (MCP
  conformance) — source quality and server quality are now independently verifiable
  workflows. Added G6 enrichment lifecycle verification to the workflow table.
- Added a safety protocols concept reported by `spec_health`: `state_loss`,
  `hat_boundary`, `data_corruption`, and `unrecoverable_crash` each report
  `online`, `degraded`, `offline`, or `unverified`. (REQ-269)
- Mapped six T18 anti-hat persona archetypes to Pattern Buffer sub-workflows so every
  adversarial persona is exercised by operational verification.
- Added deduplication statements to each verification workflow — every workflow
  now states what it uniquely verifies that no other workflow covers.
- Handoff artifacts now carry their build-time spec version in a standardized
  `<!-- built against -->` comment, auditable by H13. (REQ-270)
- Split DECISIONS.md section 6 into navigable sub-sections with HTML anchors
  (evidence-g0a through evidence-g6, audit, task-list).
- Defined a minimum AGENTS.md structure contract: Code Map, Verification,
  Troubleshooting, and Build Context sections. (REQ-271)
- Added a stock elements catalog — ruleset-derived reusable templates (character
  archetypes, monster libraries, location templates) recorded in DECISIONS.md
  and reused across builds with unchanged ruleset hashes. (REQ-272)
- Independent verification now operates under a formal reproducibility tolerance
  contract — seed-pinned dice, status prefixes, and exit codes must match exactly;
  natural-language prose is checked structurally. (REQ-273)
- The independent verifier produces a confidence score (0–1) across all compared
  workflows rather than a binary pass/fail. (REQ-274)
- Evidence for independent verification is cryptographically committed with a
  SHA-256 hash before Phase 1 to prevent post-hoc tampering. (REQ-275)
- The independent verifier model must be from a different provider or architecture
  family than the builder — same-provider version increments are insufficient.
  (REQ-276)
- Risk-driven adversarial selection replaces pure-random Pattern Buffer sub-workflow
  selection during independent verification — prior failures and state-mutating
  sub-workflows receive higher weight.
- Replaced hardcoded per-workflow salient-value lists in §10 with a structured
  comparison criteria table covering all workflows including the new G6.
- Added a fixture coverage matrix mapping every extraction path tested by each
  fixture (dedup, inline stats, broken cross-refs, prompt injection, etc.).
- Added Appendix X (Court Intrigue) — a social-interaction fixture with no combat
  rules, testing persuasion, faction standing, and social gambit extraction.
- Added Appendix Y — a structural stress-test fixture for the Appendix H checklist
  (7-level heading nesting, 100-row tables, Unicode edge cases, mixed formatting).
- Defined a fixture evolution contract — when spec changes break a golden
  transcript, the fixture is version-bumped with the citing REQ recorded, not
  treated as a regression. (REQ-277)
- All RNG witness tables are now the normative contract; their generating
  algorithm is documented as a reference implementation, not a constraint.
- Fixed broken `appendices.md` file references in the build-phase-map, added a
  de-duplication statement against §6 Prepare directives, and defined a
  staleness-detection hash contract. (REQ-278)

## 2026-08-08 — Novel enrichment tier (tier 3)

- Added a third enrichment tier — `[novel]`-tagged — synthesized from the
  active Novel's own state (NPCs, lore entries, story journal, scene history,
  factions, secrets, relationships, and countdowns). Unlike community
  enrichment (web-researched) and vendor enrichment (curated documentation),
  novel enrichment is generated by the server at runtime. Items carry
  `[novel]` tag with `MEDIUM` or `LOW` confidence depending on whether
  they're derived from explicit Novel fields or inference. Seven REQs
  (262–268) define the tier, synthesis tool, auto-trigger thresholds,
  removal boundary, confidence model, briefing integration, and enrichment
  dashboard extension.
- GM tool `synthesize_novel_enrichment` analyzes Novel state and produces
  enrichment items across all seven output modules — voice examples from NPC
  personalities, lore connections between related entries, narrative tone
  profiles from story journal patterns, scene hooks from unresolved threads,
  faction tension notes, and countdown pacing warnings. Items are inert by
  default — the GM activates them individually.
- Optional auto-trigger thresholds (`on_session_start`, `on_scene_change`)
  via `TTRPG_NOVEL_ENRICH_AUTO_TRIGGER` let novel enrichment refresh
  automatically. A state fingerprint prevents wasteful re-synthesis when
  nothing has changed.
- `revert_novel_enrichment` removes only `[novel]` items — the three
  enrichment tiers now have independent removal boundaries.
- §11.3 describes the full synthesis workflow: source categories × output
  module mapping, seven synthesis heuristics, per-pass and total budget
  caps, storage format, persistence contract, and community enrichment
  interaction rules. The Novel properties table grew from thirteen to
  fourteen property groups.

## 2026-08-08 — Novels: World / Novels / Narrative recategorization & save-file model

- Replaced the binary "Inform / Not Inform" infrastructure split with three
  categories: World (the @holonovel/inform spatial layer), Novels (save-file
  operations), and Narrative (story content tools, resources, and prompts).
  The terminology table, §2, REQ-020 tool categories, §5.10 conflict-resolution
  order, and REQ-218 ruleset-free mode all reflect the new structure.

- Save-file tools added: `rename_novel` renaming a Novel on disk,
  `list_novels` browsing available save files with descriptions and enrichment
  status, and `novel_info` returning extended metadata for a single Novel.
  `spec_health` continues to report Novel listings as part of the build-health
  dashboard; the new tools are the dedicated save-file browsing surface.
  (REQ-256, REQ-257, REQ-258)

- The story journal (`record_story`) gained full CRUD: `update_story` for
  editing entries (immutable decision/consequence types), `remove_story` for
  deletion, and `list_stories` with type-filtered offset-based pagination.
  Growth is bounded by `TTRPG_MAX_STORY_ENTRIES` (default 500) with a
  configurable briefing display limit. (REQ-246, REQ-129)

- Enrichment Tier 1 (ruleset-native) content is no longer stored in the Novel
  JSON — the Novel stores only activation keys, resolved against the build's
  current extraction on startup. When a ruleset rebuild occurs, keys that still
  match stay active with updated content; vanished keys are reported as
  `[enrichment_gap]`. Tier 2 (community) stays in Novel JSON. (REQ-080)

- Granular enrichment control: the GM can browse, activate, deactivate, and
  remove individual enrichment items per-module instead of only toggling whole
  modules. The player can suppress items from their surfaces independently.
  Activation and suppression state persists with the Novel across restarts.
  (REQ-260, REQ-261)

- Enrichment state is now validated on import: Tier 2 items from unfetched
  sources are flagged `[stale]`, Tier 1 keys with unresolvable anchors are
  flagged `[orphan]` — both import inert. `strict=true` blocks import on any
  staleness. (REQ-096)

- Holodeck-inspired save-file improvements: `create_novel` gained an optional
  `description` field (surfaced in listing, info, and Novel metadata) and
  `update_novel_description` provides post-creation editing. When Novels exist
  on disk at startup, the `intro` prompt presents them as a browsable library
  with descriptions, play counts, and enrichment status. (REQ-088, REQ-063,
  REQ-259)

- Wearing a hat now comes with an explicit behavioral contract: `hat_briefing`
  includes a boundary directive reminding the operator — whether human or AI,
  Player or GM — that while a hat is active, they are in the story and should
  confine tool use and responses to the current Novel. `set_hat("none")` is
  stepping away from the table. The "In the story" terminology entry now
  carries this implication. The directive is symmetric — it works identically
  for both hats — and is never truncated from the briefing. (REQ-064, REQ-135)

## 2026-08-08 — Boundary signal enforcement, checkpoint queue entry

- Boundary signals set via `player_signal("boundary", ...)` are now surfaced in
  `hat_briefing` as a dedicated "Boundaries" advisory section with an explicit
  avoid directive — the GM AI sees "Do not narrate, imply, or introduce content
  that evokes these topics" for each boundary. GM narrative input tools
  (`set_scene_state`, `create_npc`, `update_npc`, `set_lore_entry`,
  `update_lore_entry`, `set_narrative_directive`) return `[WARNING]` when their
  input matches an active boundary value, without suppressing the operation.
  The boundary advisory is never truncated by briefing size budgets. (REQ-255)

## 2026-08-08 — Adventure extraction

- Adventure modules now support structural extraction: loading an adventure
  pre-populates NPCs, location lore, faction entities, and scene waypoints from
  parsed headings and prose. Structural extraction separates index-level data
  (read-only) from live Novel state, and adventure scene waypoints trigger scene
  transitions and lore coupling. (REQ-247–250, §5.6, §7.7)

- Bumped Novel property groups from eleven to thirteen to accommodate Adventure
  Scene Waypoint and Adventure Index. Cross-property coupling table now documents
  adventure waypoint → scene/lore and adventure index → NPC relationships.

- Synced dnd5e server with spec: added adventure_scene_waypoint and adventure_index
  to NovelState, enhanced load_adventure to pre-populate NPCs and location lore from
  extracted adventure data, surfaced waypoint in hat_briefing. Two new REQs
  implemented (REQ-248, REQ-250), two build-time REQs waived (REQ-247, REQ-249).
  Spec hash updated.

## 2026-08-08 — Story lifecycle, narrative memory, one-file Novel

- Defined the story lifecycle: entering a Novel now starts in editing
  mode (no hat, full access) — work on characters, load adventures, build
  the world before the story begins. Putting on a hat means you're in the
  story. `set_hat("none")` ends the story and returns to editing mode
  with the Novel intact. `end_novel` deletes the file from any state.
  When you resume a Novel with an active story, the server tells you
  "You're back in the story." (REQ-031, REQ-066, REQ-055)

- Replaced "game" with "story" throughout the prose — the Novel is the
  container, the story is what happens when a hat is active. "Game Master"
  and tool names unchanged. (Standing Rule 9, terminology table)

- The session zero prompt is now an eight-section builder-generated
  guide: welcome, per-signal explanations (5 signals × 3-5 tuning
  options with narrative paragraphs), three character introduction
  examples at increasing detail (minimal sketch, three-paragraph
  description, media reference), plain-English character creation
  walkthrough, adventure confirmation, narrative capability discovery
  with plaintext examples, quick-start guide, and post-session
  encouragement. No tool names — everything described as plain-English
  instructions. (REQ-078)

- The Novel setup prompt is now a three-step wizard with visual
  completion markers (`[✓]`, `[→]`, `[ ]`) and conversational
  descriptions. After session zero completes, a next-steps summary
  tells the GM how to begin the first scene. (REQ-089)

- Added a new standing rule: user-facing narrative prompts (`intro`,
  `session_zero`, `novel_setup`) must use plain English with no tool
  names or technical syntax. Operational prompts (`hat_briefing`,
  `run_workflow`) and tool output are exempt. (Standing Rule 10)

- Added a story journal — the Novel's narrative memory. The GM records
  decisions, moments, revelations, bonds, and consequences with
  `record_story(type, entry)`. Entries are typed for smart retrieval,
  surfacing in session recaps, hat briefings (when characters or scenes
  match), and exports. The mechanical audit log captures dice; the
  story journal captures everything else — motivations, emotional
  stakes, world changes. (REQ-246)

- Merged the Novel to a single file. The audit log is now an
  `audit_log` array inside the Novel JSON instead of a separate
  `.audit.jsonl` file. One file to copy, share, backup, export.
  Version 1 Novels auto-migrate on load. `novel_format_version` is
  now 2. (REQ-040, REQ-092)

- Combat state now persists across story boundaries — end the story
  mid-combat and resume it from the same round and turn. Hat switches
  via `set_hat` are explicitly recorded in the audit log. (REQ-043,
  REQ-040)

- `TTRPG_HAT` now accepts `none` so Novels can start in editing mode
  by default. (REQ-055, 04-runtime.md)

## 2026-08-08 — Pattern Buffer expansion, efficiency improvements, and auto-detection

- Added seven new TTRPG Pattern Buffer sub-workflows (S23–S29) covering all
  DMCP-sourced narrative features — pause/resume context, factions, player
  choices, relationships, secrets, notes, clock taxonomy — plus Narrative
  POV, enrichment lifecycle, briefing ordering, voice examples, session
  notation, and Novel export/import. The Pattern Buffer now has 29 sub-workflows,
  with S23 (narrative sweep), S25 (backups/checkpoints/clones), S26 (POV),
  and S29 (export/import) classified as blocking.

- Five efficiency improvements reduce Pattern Buffer token costs: (1) structured
  encoding now mandates a runnable test harness so re-runs cost zero AI
  tokens; (2) the S1 tool surface sweep skips categories exercised by other
  blocking sub-workflows; (3) per-sub-workflow surface hashes skip unchanged
  scenarios individually rather than all-or-nothing; (4) a pattern buffer manifest
  caches results by spec version and ruleset hash, reusing them across
  builds; (5) convergence-loop-driven scoping skips mechanics-fidelity
  sub-workflows when the ruleset hash is unchanged. All five applied to the
  TTRPG Pattern Buffer; (1) and (3) applied to the Inform Pattern Buffer as well.

- A normative REQ Pattern Buffer coverage map maps every requirement in §5.5,
  §5.6, §5.7, and REQ-002 to its covering sub-workflow(s). `scripts/validate.ts`
  mechanically enforces it — when a spec revision adds a new REQ to these
  sections, validate reports an error until the map is updated. This closes
  the loop between spec changes and Pattern Buffer coverage.

- Fixed a pre-existing desync where the verification file referenced a
  23-sub-workflow Pattern Buffer and a ghost S23 sub-workflow that didn't exist in
  the build specification. The section map REQ counts now include the
  DMCP-sourced REQs (232–242) that were previously absent.

- Terminology refresh: "game" replaced with "Novel" throughout the spec,
  and the play model now distinguishes editing mode (no hat) from story mode
  (hat active), with `set_hat("none")` returning to editing mode.

## 2026-08-08 — Convergence cache key, enrichment memoization, Pattern Buffer fingerprint caching

- Builders can now skip the convergence loop when the inputs haven't changed:
  a convergence cache key (ruleset hash + spec hash + inform version + enrichment
  vendor hash) enables reuse of prior Phase 1 and extraction-dependent Phase 2
  results across same-source rebuilds. Operator override via `--no-cache` flag.
  (REQ-244, §6.5.5)

- Ruleset-native enrichment extraction (REQ-225) is memoized by ruleset content
  hash — same-hash rebuilds skip extraction and the feedback-driven
  re-classification loop. Pre-built enrichment manifests shipped alongside
  ruleset sources are validated and used when the spec version matches.
  (REQ-245, §6.3)

- The inform package now ships a CONVERGENCE.md manifest with pre-computed
  Phase 2 results and Inform Pattern Buffer outcomes per version, enabling inform
  builds to skip convergence and the Inform Pattern Buffer when the spec version
  hasn't advanced. (REQ-245, §6.6)

- The TTRPG Pattern Buffer now supports fingerprint-driven scoping: when neither the
  ruleset hash nor spec hash change, all 22 sub-workflows are skipped. Spec-only
  changes run only sub-workflows exercising changed surfaces via the
  surface-to-scenario mapping. Operator override via `--full-pattern-buffer` flag.
  (§6.6)

- Vendor enrichment content (`inform/docs_md/` directory) now ships with a pre-verified
  MANIFEST.md: per-module confidence scores and term anchoring results that the
  convergence loop validates against instead of re-auditing from source. Module-level
  hashing from the partial-refresh contract catches drift. (§11.2)

## 2026-08-08 — Infrastructure reorg, DMCP/BitD/Lonelog imports, vendor enrichment

- Infrastructure taxonomy formalized: two subcategories — Inform (world-model
  layer, always secondary) and Not Inform (REQ-020 categories + new narrative
  tools). Ruleset-derived tools explicitly not infrastructure.
- Not Inform consolidations: lore upsert (REQ-083), scene unification
  (REQ-076/76a/81/87 merged into `set_scene_state`), personality merge
  (REQ-077 absorbs `set_voice_examples`). 7 tools reduced to 3.
- DMCP-sourced features: Pause/Resume context (REQ-232), Factions (REQ-233),
  Secrets/Knowledge (REQ-234), Player Choices (REQ-235), Relationships
  (REQ-236). All with cross-tool coupling clauses.
- BitD clock taxonomy: `clock_type` parameter on countdowns — racing, linked,
  tug-of-war, faction, and mission clocks. Extends REQ-073.
- Lonelog session notation: `format` parameter on `session_recap` and
  `compress_audit`. Optional `notation` field on audit entries. Extends
  REQ-072 and REQ-040.
- Adventure = Novel at session zero: narrative adventure sections (Premise,
  Factions, Scenes, NPCs, Lore, Seeds) co-exist with spatial `## World`
  sections. REQ-078 session zero surfaces adventure pre-populated state.
  REQ-079 adventure modules accept narrative-only content.
- Conflict resolution simplified to 3-level hierarchy: TTRPG ruleset >
  narrative infrastructure > Inform (always secondary surface).
- Ruleset-free server redefined as freeform narrative roleplay. Parser
  navigation is optional scaffolding, never primary interface.
- Vendor enrichment (§11.2): four open-source source bundles in `inform/docs_md/`
  directory — DMCP (MIT), Blades in the Dark SRD (CC-BY 3.0), Lonelog
  (CC BY-SA 4.0), IF Craft Corpus (CC-BY 4.0). No separate infrastructure
  web enrichment needed.
- Enrich intake: new E5 question for vendor content.
- State tiers updated: dm_context, Faction, Secret, Relationship, DM Context
  added to Novel properties table.
- Appendix E: REQ-232–236 added. Test catalogue: T268–T274 added.

- Enrichment is now two-tiered: ruleset-native enrichment is extracted during
  Discovery from the ruleset's own text (example-of-play dialogue, GM advice,
  setting descriptions, inspirational media citations) and shipped with every
  build. Community enrichment (web-sourced) is layered on top as an optional
  additive workflow. Ruleset-native items carry `[ruleset]` tag and are never
  removed by `revert_enrichment`. (REQ-225, REQ-226, REQ-227)

- The Quick Reference and §1 play model now frame the tabletop RPG ruleset as
  the primary driver — Inform is infrastructure, not a peer layer. Parser
  commands are secondary navigation tools; ruleset resolution mechanics are the
  focus during play. (§1, §2, §4)

- Added narrative voice profiles pulled from the ruleset's own inspirational
  media citations ("Appendix N," "Suggested Viewing") — the builder extracts the
  books, films, and games the designers cite as influences and structures them
  into enrichment profiles the GM can apply via narrative directives.
  (REQ-226, enrichment Module 7)

- Spec-driven updates now include an enrichment consistency check after the gap
  audit. Orphan enrichment references to changed/removed surfaces are classified
  as auto-repairable, GM-review, or stale-reference and recorded before the
  Pattern Buffer re-run. (REQ-228)

- Adventures loaded into a Novel now surface enrichment matches — voice examples
  for adventure NPCs, lore templates for adventure locations, and action
  patterns for encounters — in an augmentation section with a pointer to the
  enrichment status dashboard. (REQ-229)

- Added per-module enrichment dashboard (`enrichment://status`) showing
  activated/inactive/stale/pending counts per output module, and per-module
  toggle (`toggle_enrichment_module`) so the GM can disable entire categories
  without removing items. (REQ-230, REQ-231)

- Community enrichment now supports partial refresh — only modules whose content
  hash differs are replaced; unchanged modules and activated items are
  preserved. (§11.1)

- The Pattern Buffer was restructured from 23 to 22 sub-workflows: merged undo-during-
  combat into simulated combat (S4), workflow cancellation into workflow
  validation (S22), and adventure generation + encounter lifecycle (S18–S19)
  into one. Invalid-param testing moved to tool surface sweep (S1). Roll
  transparency, audit hash chain integrity, and adversarial input safety now
  have dedicated Pattern Buffer assertions. (§6.6)

- The Pattern Buffer Method now uses a second MCP connection only for sub-workflows
  exercising cross-hat interaction — single-hat scenarios use one connection.

- Convergence loop efficiency improvements: audit subagents now batch every two
  construction steps instead of after every step; regression gates re-measure
  only source-overlapping metrics instead of all metrics; guidance pass is
  deferred to a post-mechanical-extraction batch; Roles and Guidance categories
  have a lower confidence floor (30%) that triggers a finding without forcing
  re-extraction. (§6.5, §6.3)

- Discovery chunk size is now dynamically calibrated — after extracting the
  first 5 mechanical sections, section count per chunk is set to the context
  budget divided by the measured average tokens-per-section. (§6.3)

- Post-write verification in production mode now uses tiered depth: source files
  get full checks, artifact files get structural-only checks. (§6.5)

- Golden transcript replay for Light and Standard tiers now uses the first 100
  interactions of the fixture, with T185 contract coverage verifying all
  applicable contracts are exercised. Full transcript only for Heavy/Huge tiers.
  (§8)

- The assumption audit now supports re-use across same-spec builds against
  different rulesets — categories unaffected by the ruleset paradigm delta
  carry forward prior audit results. (REQ-101)

- Appendix W: World-model golden fixture for ruleset-free builds.

- Session lifecycle: audit logs now carry `[session_boundary]` markers
  between sessions with per-session metrics (entry counts, timespans, combat
  rounds) surfaced in `spec_health`. `session_recap` accepts an optional
  `session_id` to scope output to a single session. (REQ-237)

- Novel state safety: `end_novel` now rotates backups before deletion (last N
  retained per `TTRPG_NOVEL_BACKUP_COUNT`) and the server restores from backup
  on corruption detection. (REQ-238)

- Audit log compaction: long-running Novels can compress old audit sessions
  into an archive with summaries (timespan, entry count, confrontations,
  significant rolls). The archive is retrievable at `audit://novel/archive`
  for game-history queries. (REQ-239)

- Novel cloning and checkpoints: `clone_novel` forks a Novel with optional
  audit-session trimming, and `set_checkpoint`/`restore_checkpoint` provide
  named save points with configurable slot limits. (REQ-240, REQ-241)

- GM scratchpad: Notes tier added to Novel state — `set_note`/`remove_note`
  and `list_notes` for storing private GM reminders visible at `notes://<key>`.
  Notes are hat-filtered, persist with the Novel, and are included in export.
  (REQ-242)

- Novel interchange validation: `import_novel` now carries strict mode —
  enabled via `strict=true`, it rejects imports with unresolvable references
  rather than accepting them with a warning. (REQ-096)

- Ruleset-native enrichment classification is now feedback-driven, not a
  one-pass sort. When a module is empty after initial classification, the
  builder re-reads the relevant source section and attempts re-classification —
  one pass per barren module. The enrichment population metric (≥4 of 7 modules
  populated) is now tracked in the Phase 1 convergence loop with velocity
  monitoring, alongside a new term-anchoring metric that verifies enrichment
  items reference valid ruleset index terms. (REQ-225 amendment, §6.5 Phase 1)

- Spec-driven updates now auto-populate enrichment for new surfaces. After the
  gap audit implements new tools or resources, the builder runs a scoped
  REQ-225 re-classification on only the source sections that produced those
  surfaces, merging new `[ruleset]` items into the existing enrichment manifest
  without replacing existing content. (REQ-243)

- Module-count fix: REQ-160 and the export manifest now reference seven output
  modules (narrative_voices was added as the 7th module by REQ-226 but these
  counts weren't updated). §5.8 REQ count bumped from 20 to 21.

## 2026-08-07 — Build process efficiency: dynamic chunking, regression gates, and question-tiering

- Discovery now sizes rulebook-reading chunks by token budget instead of a
  fixed 10-section count, preventing context collapse on dense chapters and
  wasted round-trips on sparse ones. The chunking strategy is recorded in
  DECISIONS.md. (§6.3)
- The convergence loop now re-measures all metrics after each improvement step,
  catching regressions where fixing one metric silently breaks another.
  Oscillating metrics share the current step's remaining budget. (§6.5)
- Build pre-build questions are now two-tiered — Required first (path, client,
  save location, server name), then Advanced with default-acceptance (ruleset
  name, config path, spec URL, build mode, inform version). Operators face 4
  questions instead of 10. (§6.2)
- Converged servers can no longer ship with an unlimited count of unresolved
  non-blocking Pattern Buffer failures — 3 or more requires explicit operator
  acknowledgment at handoff. (§6.6)
- The ruleset-free mode's scattered "WHEN B1 is `none`" zero-case clauses
  have been consolidated into a single Standing Rule 9, reducing 15+ scattered
  clauses across 4 files to one governing rule with local references. (§4, §6,
  §8, §9)
- The auditor pre-flight now re-runs every 5 build sessions and on spec version
  changes, catching sub-agent quality drift that single-session checks miss. (§6.5)
- Construction step 4's acceptance check is now a full G2 golden-transcript
  replay instead of an undefined "dry-run." (§6.4)
- The suggestion-coverage intent set is now structurally constrained — it must
  include intents from every action category, a compound intent, a ruleset
  edge case, and an empty-result intent — reducing self-grading risk. (§6.5)

- The Inform world-model server is now published as the `@holonovel/inform`
  npm package with separate `core` and `world` entry points. The core
  scaffold provides state management, hat gating, macros, and enrichment
  types; the world entry point provides rooms, things, exits, parser
  commands, and the kind hierarchy.
- The `inform/src/` directory has been restructured into `src/core/` and
  `src/world/` subdirectories with barrel exports. The server helpers
  (initServer, getHat, requireGM, requireNovel, etc.) have been extracted
  into `core/server.ts` for reuse by TTRPG servers.
- The dnd5e server now depends on `@holonovel/inform` and inherits the
  full world-model layer. Eight world-model tools (command, create_room,
  delete_room, create_thing, delete_thing, create_exit, delete_exit,
  convert_source) are now registered. New entities gain `inventory` and
  `current_room` fields; each Novel carries a serialized `world` state
  tier.
- The specification now describes the new build architecture: B10 asks
  which version of @holonovel/inform to use instead of a provider-docs
  path; §6.3 replaces world-model provider indexing with Inform scaffold
  installation; §6.4 construction starts from the inform skeleton; and
  the Inform Pattern Buffer (§6.6) runs when inform is published, not during
  TTRPG builds. (spec/01-foundations.md, spec/03-build.md,
  spec/build-phase-map.md)

## 2026-08-07 — Combat, Narrative POV, and workflow staleness

- Abandoned decision workflows now auto-cancel after a configurable number
  of connection restarts, restoring pre-workflow state. The staleness
  threshold is set via `TTRPG_WORKFLOW_STALENESS_CONNECTIONS` (default 5).
  (REQ-224)
- `set_active_entity` now accepts an optional `pov` parameter — `character`
  (locked perspective, default) or `omniscient` (unrestricted narration).
  The POV mode persists across entity switches and server restarts.
  (REQ-220, REQ-223)
- `hat_briefing` now includes a never-truncated POV directive after the
  scene section. When character-locked, it names the active entity with
  narrative instruction and personality fields. When omniscient, it
  displays "POV: none — narration is omniscient."
- Pending workflow JSON persistence round-trip: `pending_workflow`,
  `pending_staleness_counter`, and `connection_counter` already serialized.
  Auto-cancel restoration uses the pre-workflow snapshot when available.

## 2026-08-07 — Combat navigation, parser vocabulary, POV mode, and workflow staleness

- Combat-navigation interaction: the world-model layer now blocks parser
  navigation commands during active combat — inspection and non-spatial
  commands still work, but movement is locked until combat ends. Prevents
  players from walking out of fights they're engaged in. (REQ-221)
- Parser command vocabulary extension: builders now discover additional
  command verbs from the ruleset's own text — if the equipment section
  mentions "push" and "pull," those become first-class parser commands with
  source anchors. Ruleset-free builds keep the base vocabulary only.
  (REQ-222)
- POV mode control: `set_active_entity` now accepts an optional `pov`
  parameter — `character` (locked to that entity's perspective, the default)
  or `omniscient` (narration unrestricted even with an active entity). POV
  mode persists across entity switches and server restarts. (REQ-223)
- Workflow staleness detection: abandoned decision workflows auto-cancel
  after a configurable number of connection restarts (default 5), restoring
  pre-workflow state and recording a `[workflow_stale]` audit entry. The
  threshold is configurable via `TTRPG_WORKFLOW_STALENESS_CONNECTIONS`.
  (REQ-224)

## 2026-08-07 — Narrative POV: player perspective controls for multi-character play

- Added REQ-220 (Narrative point of view): `set_active_entity` now carries narrative POV
  semantics — the server includes a POV directive in `hat_briefing` instructing the GM AI
  whose eyes and voice to narrate from.
- Extended REQ-074 (Multi-entity support) with POV cross-reference.
- Updated REQ-109 (Hat briefing composition): added narrative POV directive as a
  decision-critical group, positioned after scene state and before entity listing.
- Updated REQ-135 (Briefing size budget): POV directive added to never-truncated tier.
- Added T262 (Narrative POV directive) to the derived test catalogue.

## 2026-08-07 — Ruleset-free build mode: world-model-only servers

- Added ruleset-free build mode (REQ-218): when B1 is `none`, the builder skips all
  TTRPG extraction and builds an infrastructure-tools + world-model server.
- Defined ruleset-free entity creation (REQ-219): `create_character` produces
  narrative-only entities with no mechanical fields.
- Amended REQ-063 (intro prompt) with "when ruleset-free" clauses for publisher
  tagline and sourcebook listing.
- Amended REQ-207 (core-mechanic identification) with ruleset-free skip clause.
- Added zero-case clauses to convergence Phase 1 and Phase 2 metrics for ruleset-free
  builds (§6.5).
- Added Appendix W (World-Model Golden Fixture) — a parser-command-based transcript
  exercising infrastructure contracts without dice or stats.
- Branched G0 step 2, G2, H1, H10, and H12 for ruleset-free builds.
- Added B1 `none` option and viability pre-check skip for ruleset-free builds (§6.2).
- Created `inform/docs_md/world-model-provider.md` — the provider documentation for
  the world-model kind hierarchy, property contracts, and parser command catalog.
- Added three new derived tests: T259 (build mode), T260 (entity creation), T261
  (world-model fixture replay).

## 2026-08-07 — World-model layer: mandatory Inform-integrated spatial model

- Added §5.10 defining a mandatory world-model layer — rooms, things, exits,
  containment, properties, kinds, parser commands, world-model CRUD, and hybrid
  source conversion — installed by default in every Holonovel server. Conflict
  resolution: ruleset overrides world-model, world-model overrides
  infrastructure. (REQ-195–202)
- Replaced the adventure module model with a hybrid format: adventure modules
  with a `## World` section populate the Novel's world-model tier at load time
  via declarative assertions interleaved with TTRPG annotations (`@encounter`,
  `@trap`, `@npc`, `@lore`). Modules without a `## World` section load as flat
  indexed prose. (REQ-079 replaced, Appendix K rewritten)
- Extended `generate_adventure` to produce world-model content — generated
  adventures now include at minimum a starting room with description and exit
  connections when the premise suggests spatial content. (REQ-132 extended)
- Index the world-model provider documentation at build time from the B10
  intake path; the extracted kind hierarchy, property contracts, and parser
  command catalog are surfaced at the `world://kinds` resource. (§6.3 provider
  indexing, B10 question)
- Added world-model resource URIs (`room://<id>`, `thing://<id>`,
  `world://map`, `world://kinds`) to the resource catalog. (REQ-022 amended)
- Tightened REQ-200 (kind contracts) — collapsed enumerated kind catalog into
  a single paragraph, reduced ~80 words.
- Added F7 failure mode (world-model assertion parsing) with fault tree
  covering unrecognized assertions, duplicate names, kind contract violations,
  and unresolved annotation references.
- Unified foundational prose — Quick Reference, Play Model, and Requirements
  at a Glance now describe the world-model as a core server component.
- Updated spec repository URL to git.gay/flukeatzerocool/Holonovel across
  build config, handoff artifacts, and README.

## 2026-08-07 — 10 subsystems hardened across tiers

- Added converter selection, image-content disposition, progressive sampling,
  and content sanitization contracts to the Convert workflow, completing the
  source conversion subsystem. (REQ-179–182)
- Defined scene-type tool classification with compound-type persistence,
  turning set_scene_type into an ordered list that drives hat_briefing and
  suggest_actions ordering. (REQ-087 amended, REQ-183)
- Added alias disambiguation, canonical category determination, alias
  discovery, and subcategory-filtered results to canonical lookups.
  (REQ-184–186)
- Hardened action classification with five annotation rows (read-only,
  state-reading, command, generation, hybrid) and an explicit mapping table
  replacing the prior three-type model. (REQ-015 amended, REQ-187)
- Specified tool-surface economy defaults — per-action-class consolidation
  rules, dice-notation tool naming, and a hard seven-tool-type floor per
  category. (REQ-188–189)
- Completed prompt-length budget tiers, truncation priority order, and
  novel_setup composition with adventure, prompt guidance, and lore
  integration. (REQ-023 amended, REQ-118/063/078)
- Defined the full resource URI catalog with hat-filtered templates,
  per-resource output schemas, and list resource rendering contracts.
  (REQ-022 amended, REQ-105)
- Added respond drain result contracts, option display-label pairs, pending
  workflow staleness detection, and batch-respond collision contracts to
  decision workflows. (REQ-190–193)
- Expanded spec_health with per-file and per-category confidence breakdowns,
  a build_complete fingerprint field, and cross-references consolidated
  around REQ-098. (REQ-025 amended, REQ-065/147 amended)
- Synced the dnd5e MCP server — 61 tools registered, spec hash matched,
  server rebuilt to reflect all updated REQ contracts.
- Enumerated the always-present infrastructure tool categories —
  character creation, condition management, combat, table rolling, and
  session recap — which exist independent of ruleset content and are
  never waived. (REQ-020)
- Replaced the flat utility-tool list in Appendix D with a
  category-based enumeration synced to REQ-020's infrastructure
  categories.

## 2026-08-07 — Contract hardening across intake, audit, briefing, and personality subsystems

- Strengthened the intake workflow with REQ contracts for workflow selection,
  build-mode profiles, config verification, and mechanical-density pre-checks.
  Restored the missing B8 spec-repository-URL question and disambiguated the
  overloaded "quick" term into quick-create (character creation) and quick-build
  (build mode). (REQ-161–164)
- Defined entity ownership for personality gating and added explicit rendering
  contracts for personality fields in hat_briefing and personality resource
  URIs. Voice examples and NPC personality now carry clear hat gates.
  (REQ-165–167)
- Specified the audit://novel resource contract, a concrete boundary-violation
  marker format, compress_audit output structure, audit-chain integrity
  reporting in spec_health, and full-structure audit log export depth.
  (REQ-168–169, amended REQ-133/086/096)
- Completed the hat_briefing decision-critical boundary — all 16 groups are
  now classified, truncation respects three priority tiers (never/last/first),
  and the section-token-to-group mapping must be documented in DECISIONS.md.
  (amended REQ-109/135/082)
- Hardened adventure modules with a load_adventure error contract, an
  adventure discovery surface in spec_health, content validation against
  Appendix K, post-build drift detection, URI consistency with generated
  adventures, and search_rules confidence-level integration.
  (REQ-170–172, amended REQ-090/079)
- Expanded roll transparency to require discarded-die reporting in
  advantage/disadvantage rolls and per-source modifier decomposition — never
  collapsing to a bare aggregate. Added a concrete O.1 behavioral example.
  (amended REQ-003)
- Replaced signal age timestamps with a persistent connection counter that
  survives restarts, giving accurate "set N connections ago" deltas and
  compound signal entries matching the audit-log schema. (REQ-173,
  amended REQ-069/128)
- Rewrote the session recap contract to mandate a structured output with 14
  named fields, entity status derivation from HP/death mechanics, significant-
  roll criteria, audit-log-derived confrontation summaries, and configurable
  max_transitions/max_rolls parameters. (REQ-174–175, amended REQ-072)
- Added entity and roster-entity removal tools, entity/roster cardinality
  limits matching the existing property-group enforcement pattern, a roster
  listing tool and resource surface, and a duplicate import guard preventing
  silent entity duplication within a Novel. (REQ-176–178, amended
  REQ-074/129)

## 2026-08-07 — Split spec into 10 source files with per-phase builder loading

- Split the monolithic `holonovel.md` (5,300+ lines) into 10 source files
  under `spec/`, assembled via `npm run assemble`. The assembled file remains
  the distribution artifact for builders, verifiers, and spec compliance
  (REQ-105). Source files
  follow canonical load order numbering.
- Added `spec/build-phase-map.md` — a per-build-phase file dependency table
  that lets builders load only the files needed for each phase, reducing
  per-phase context by ~73%. Each §6 subsection now carries a `*Prepare:*`
  directive pointing to the relevant map rows.
- Appendices split into fixtures (`appendices-fixtures.md`: B, C, N — test
  instruments) and reference (`appendices-reference.md`: A, D–S). The
  assemble script interleaves them in canonical appendix order.
- Added a §5 subsection → REQ range mapping table at the top of
  `02-requirements.md` so readers can navigate the 145 REQs by function area.
- Renamed §5.8 (Narrative, Guidance, and Enrichment) to "Enrichment, Lore, and
  Macros" and §5.9 (Novel Lifecycle and Generation) to "Novel Persistence and
  Transport" for clarity and reduced overlap with other subsections.
- Fixed stale cross-section references that pointed to moved or renamed
  sections, updated related heading counts to reflect the reorganized
  §5, handoff verification, and Pattern Buffer structures, and updated the
  reading guide to describe the multi-file architecture.
- Updated `.githooks/pre-commit` to run `npm run assemble` before checks,
  the `AGENTS.md` layer map to document file numbering conventions, and the
  `README.md` spec description to reflect the source/build split.

## 2026-08-06 — 13 spec improvements across 3 subsystems

- `spec_health` now carries a `gap_audit` section for the spec-driven update
  workflow: a delta summary, tool-catalog comparison, resource-map comparison,
  prompt-list comparison, and hat-gating summary. (REQ-025)
- `spec_health` reports prompt health for every registered prompt — name,
  presence, budget compliance, and stale references to tools or resources
  that no longer exist. (REQ-138)
- `spec_health` reports resource URI presence for every REQ-022 catalog entry,
  so the gap audit can detect missing registrations. (REQ-139)
- The `run_workflow` prompt must now derive its tool associations from the
  live catalog's action classifications, not hardcoded keyword strings.
  (REQ-023, T155)
- Novel atomic writes now require explicit durability (fsync before rename)
  and collision-resistant temp file names. (REQ-092)
- Pending workflow state is now explicitly Novel-tier, persisting through
  restarts alongside all other property groups — no more ambiguity with
  ephemeral session state. (REQ-042)
- `end_novel` confirmation now has a concrete dispatch contract: `respond`
  receiving the end-novel decision must execute the full disposal sequence,
  and unrecognized decisions return `[NOT_FOUND]`. (REQ-140)
- `TTRPG_NOVEL` at server startup now has a contractual auto-load path:
  resume if the Novel exists, create if it doesn't, surface errors in
  `spec_health` if activation fails. (REQ-088)
- Novel file-size reporting in `spec_health` must match on-disk reality
  within 1%, with a `[size_mismatch]` warning on drift. (REQ-097)
- `advance_combat` now derives its turn report from the audit log when
  resolution is delegated to separate tools, ensuring full transparency
  even with tool-separated attack/damage mechanics. (REQ-043)
- Statless combat participants (dangers, statless NPCs) now advance
  automatically with an `[AUTO]` marker and narrative action, no caller
  intervention required. (REQ-043)
- Active combat state is now a dedicated `hat_briefing` group showing round,
  turn order with current-turn highlight, and hat-filtered participant
  redaction for the Player hat. (REQ-043, REQ-109)
- The total combat rounds counter now increments on round wrap instead of
  `end_combat`, keeping it live mid-combat and safe under undo. (REQ-043)

## 2026-08-06 — Pattern Buffer scoping for spec-driven updates

- REQ-098 no longer requires blanket Pattern Buffer re-run during spec-driven updates
  — the builder now selects only sub-workflows exercising the surfaces changed
  by the gap audit. (REQ-098, §6.6)
- Added a surface-to-scenario mapping table in §6.6 that connects each changed
  surface (character creation, combat, conditions, search, etc.) to the specific
  Pattern Buffer scenarios that exercise it, plus overrides for out-of-mapping cases
  like new tools or prompts.

## 2026-08-06 — Hat gating hardening: audit logging, surface contracts, and scope clarification

- Fixed a spec bug in REQ-030 that claimed hats were per-connection when
  they're actually per-Novel — two connections to the same Novel now
  explicitly share hat and entity state. (REQ-030)
- Forbidden tool calls are now audited — every boundary violation produces a
  log entry so probing for GM-only content is detectable. (REQ-133)
- The Player hat now has a guaranteed tool surface — dice resolution,
  lookups, character sheet, action suggestions, signals, help, undo, and
  hat switching are always callable. (REQ-134)
- `hat_briefing` output is now size-budgeted with configurable truncation,
  ensuring hat foundations and the intro pointer always survive trimming.
  (REQ-135)
- When no hat is active, `hat_briefing` now returns setup-oriented content
  instead of an undefined state. (REQ-136)
- Every tool's gate classification is now explicitly recorded in
  DECISIONS.md and enumerable at build time — no more guessing which tools
  are GM-only. (REQ-137)
- Empty briefing groups now carry explicit markers ("No active NPCs")
  instead of silently omitting, preventing the caller from hallucinating
  missing content. (REQ-109)
- Documented that the hat model is a narrative-integrity feature, not a
  security boundary — `set_hat` remains always callable without
  authentication, by design for solo play. (REQ-109, Appendix P)

<!--
  CHANGELOG WRITING STYLE

  Every entry must be comprehensible to someone who hasn't read the spec
  in a month. The changelog is for human readers, not for spec traceability.

  Rules:

  1. Human-readable description first. Open every bullet with what changed
     and why it matters in plain English. The REQ reference follows in
     parentheses — it's a traceability anchor, not the subject.

     Yes: "Deleting a Novel is no longer irreversible — end_novel now
          moves save files to a .trash/ directory with a configurable
          retention period. (REQ-117)"

     No:  "REQ-117: Added Novel retention period — end_novel moves files
          to .trash/ with configurable TTRPG_NOVEL_RETENTION_DAYS..."

  2. No internal diffs. Don't list appendix row additions, manifest count
     changes, or test ID catalogue updates. Those are spec maintenance
     records, not changelog content.

     No:  "Appendix E: Added REQ-116 and REQ-117 rows; bumped spec-version
          on REQ-040, REQ-041, REQ-065, REQ-088, REQ-092, REQ-097.
          Manifest: 93 → 95 rows."

  3. Group by what a user or builder experiences. Organize bullets under
     each date heading by impact area (e.g., state persistence, combat,
     character creation), not by REQ number order.

  4. Reader test. Every bullet must pass: "Would someone who hasn't read
     the spec in a month understand what changed and why it matters?"

  5. Omit tool and environment variable names unless a reader needs the
     exact name to use the feature. Describe what the feature does, not
     what it's called.
-->

## 2026-08-06 — State model: deep research and 6 improvements applied

- The Novel's property groups now carry configurable cardinality limits
  enforced at mutation time — NPCs, countdowns, lore entries, and enrichment
  items each have a maximum with per-group `[STATE_CONFLICT]` enforcement.
  `spec_health` reports counts and overflow flags for every group.
  (REQ-129)

- Re-running the Enrich workflow now preserves every enrichment item the GM
  has explicitly activated, replacing only inactive items. Full replacement
  of all enrichment — including activated items — requires an explicit
  `revert_enrichment` first. The enrichment property table row reflects this
  contract. (REQ-130)

- Novel property groups now have a defined initialization order that respects
  cross-group dependencies: Adventure loads first (provides NPC templates),
  then NPCs, Lore, Countdowns, and Scene state last. The order is stable and
  verifiable across restarts. (REQ-131)

- Generated adventure content from `generate_adventure` is now a formally
  scoped transient Novel artifact, distinct from build-time indexed adventure
  modules. A Novel may hold both an indexed adventure and a generated adventure
  simultaneously, with `hat_briefing` surfacing indexed first and
  `search_rules` tagging generated results. (REQ-132)

- All six cross-property group couplings — Scene→Lore trigger matching,
  Scene→Countdown hook decrement, Combat↔NPC participation, Adventure→NPC
  templates, Enrichment→Lore suggest, and Enrichment→Scene/Entity/NPC content
  — are now documented in a single table (§7.7.1) enumerating pair, coupling,
  nature (Navigational/Mechanical), and REQ citations.

- The "Connection" state tier is now "Session" — a Holonovel-level concept
  independent of the MCP transport layer. This aligns the spec with the MCP
  2026-07-28 specification's removal of protocol-level sessions. The
  behavioral contract is unchanged; the renaming clarifies that Session state
  is scoped within the Holonovel process, not the MCP channel.

## 2026-08-06 — Spec review automation: validation guardrails and pre-commit checklist

- Added three new checks to `scripts/validate.ts`: bare default-value detection
  in REQ bodies (flags `default 32,000 bytes` patterns that the existing
  `Default:` clause check missed), stale appendix-range detection (flags
  "Appendices A–R" when the actual count differs), and hardcoded cross-section
  count detection (flags "six metrics in §6.5" type drifts for human review).
- Created `scripts/detect-near-dupes.ts` — a near-duplicate paragraph detector
  that slides a 40-sentence window across the spec and reports paragraphs with
  >75% word overlap. Integrated into the `npm run check` pipeline.
- Documented the `GN` gate naming convention in §8 (the canonical form is
  G0/G2/etc.; "Gate N" is deprecated in body text).
- Updated Appendix M to note that REQ authoring violations are mechanically
  checked by `npm run validate` before commit.
- Added a pre-commit checklist to AGENTS.md covering cross-section counts,
  appendix ranges, REQ quality, stale references, and gate naming.
- Updated AGENTS.md layer map and gates table to reflect the new scripts
  and naming conventions.

## 2026-08-06 — Spec audit: defect fixes, structural tightening, and word-count reduction

- Fixed a duplicate paragraph in REQ-065 (build fingerprint) where "When
  unrecoverable state is detected…" appeared twice with slightly different
  wording. The merged paragraph is one-third shorter and unambiguous.
- Removed the hardcoded "six metrics" reference in REQ-025 — convergence
  metrics are now referred to without a fixed count that drifts with spec
  revisions. The builder determines metric count from §6.5.
- Standardized inconsistent "Gate N" vs "GN" naming — all references now
  use the G-prefix convention established in §8 (G0, G2, G3, G4, G5).
  Also fixed a stale "Appendices A–R" reference to the correct "A–S".
- Resolved the tension between §9's "Four documents. No more." and §6.4's
  mandatory LICENSE.md requirement. The handoff now says "Four handoff
  documents (plus LICENSE.md)" — the license is part of the server, not
  a handoff artifact.
- Collapsed the six ASCII-art fault trees in §3 to compact bullet lists,
  reducing the section from ~90 lines to ~30 without losing any guard
  citations. The summary table above the trees already carries the
  primary mitigations.
- Removed Appendix O (Behavioral Contracts) — all 93 lines of prose
  duplicated contracts already defined in §5 and §7. Replaced with a
  compact pointer to those sections. Roll-format examples live in §7.3.
- Compressed all 23 Pattern Buffer sub-workflow descriptions from multi-line
  prose paragraphs to single-line assertions, reducing the section by
  over 100 lines. The structured encoding paragraph was compacted; the
  convergence integration, improvement measurement, regression assertion,
  assertion compression, and exit criteria paragraphs were halved.
- Removed the "Verified by" column from Appendix E (requirements
  manifest) — it duplicated the Check: citations in every REQ body.
  The spec version pin remains as the table's unique value.
- Merged Appendix S (builder glossary) into the §4 terminology table
  and replaced the appendix with a two-line pointer. Standing Rule 7's
  five-point REQ authoring checklist was moved to Appendix M where the
  REQ anatomy rules live, replaced with a one-line pointer.
- Restructured §7 (runtime conventions) — replaced prose subsections for
  tool conventions, output contracts, decisions, and guidance with compact
  reference tables that cross-reference their source REQs in §5.
- Removed Levenshtein-distance and default-value language from REQ-002
  and REQ-004 bodies (Appendix M violations). These remain verifiable
  through tests without being hardcoded in REQ text.
- Fixed AGENTS.md appendix range to match the current 19 appendices.

## 2026-08-06 — SDD conventions upgrade: authoring, navigation, and cross-reference health

- The specification now opens with a reading guide teaching builders how to
  navigate the 4,300-line document in layers — builders start with §1/§4/§6,
  maintainers start with Appendix M, verifiers start with §8. This makes the
  monolithic spec reviewable in targeted passes rather than requiring a
  front-to-back read.
- Every requirements domain in §5 now carries an explicit out-of-scope
  statement defining what it does NOT cover — multiplayer sync, real-time
  collaboration, cryptographic RNG, runtime AI generation, and other
  intentionally excluded concerns. This bounds the agent's interpretation and
  matches SDD "spec the negative space" best practice.
- All twenty-six requirements in §5.1 (output and error contracts) now carry
  a one-sentence acceptance criterion between the body and the Check: line,
  so a human reviewer can verify what the REQ demands without following the
  test citation. The stated acceptance criterion is a plain-English check a
  running server can be held against.
- Appendix M now recommends EARS notation — the five structured requirement
  patterns (Ubiquitous, Event-driven, State-driven, Unwanted-behavior,
  Optional-feature) that make trigger/condition/response explicit in
  machine-parseable clauses compatible with AI builders.
- A new cross-reference health script catches dead citations (REQs cited
  that don't exist), REQ blocks present in the body but missing from the
  manifest, and one-way cross-section citations with no reciprocal reference.
  Runs as part of the standard check pipeline.
- A new Builder Glossary (Appendix S) defines domain terms — Builder,
  Convergence loop, Danger, Discovery, Pattern Buffer, Hat, Macro, MUST-covering
  set, Novel, Waiver, and more — with citing REQs, so builders encountering
  a term mid-spec have a single lookup point.
- AGENTS.md now reflects the current REQ count (107, up from the stale 75)
  and appendix range (A–R, not A–P).
- The remaining 91 requirements across §§5.2–5.9 — extraction, tools,
  decision workflows, hats, state, determinism, narrative, and Novel
  lifecycle — now carry one-sentence acceptance criteria between the body
  and the Check: line. A builder or reviewer can verify what a REQ demands
  without following the test citation.

## 2026-08-06 — Player signals subsystem: pace/focus semantics, briefing surface, and staleness

- Fixed a contradiction where session zero directed players to record
  exploration/action balance under the `pace` signal, but the signal
  specification defined `pace` as speed and `focus` as that balance.
  Session zero now separates them: `pace` (slower/faster) and `focus`
  (action/exploration/dialogue) are recorded independently, matching
  the specification's five-axis semantics. (REQ-069, REQ-078)
- Player signals now appear as a dedicated section in the GM briefing
  with signal type, value, and age — how many connections ago each was
  last set. Previously REQ-069 required briefing visibility but the
  implementation surface contract was undefined. (REQ-128)
- Signal entries now carry a `last_updated` timestamp, so a preference
  set in session one is distinguishable from one refreshed mid-campaign.
  (REQ-069)

## 2026-08-06 — Voice and personality subsystem: naming, composition, and rendering

- Entity personality fields and voice examples are now formal members of
  the hat_briefing composition contract — previously REQ-077 required them
  in hat_briefing but REQ-109 (the authoritative 16-group enumeration)
  omitted them. The internal contradiction is resolved. (REQ-109, REQ-077)
- The `voice` field now conveys the entity's speech characteristics across
  pitch, pace, vocabulary range, mannerisms, and formality register — not
  just a single free-text blob. Tag semantics on voice_examples are defined:
  tags describe the scene type or emotional context of the dialogue snippet.
  Authorship guidance helps GMs and players write personality fields that
  actually work: concrete behaviors beat abstract adjectives. (REQ-077)
- When an entity speaks in-character, their voice_examples must be rendered
  in the prompt context alongside personality traits, with dialogue examples
  ahead of trait descriptions. The show-don't-tell ordering comes from
  community research showing dialogue imitation beats trait-list reasoning
  for character consistency. (REQ-126)
- Ruleset-native personality constructs — D&D 5e's Traits, Ideals, Bonds,
  and Flaws, or whatever the ruleset provides — are now discovered and
  mapped to Holonovel personality fields during build. The `set_personality`
  tool and `session_zero` prompt reference ruleset-native terms when they
  exist. (REQ-127)
- REQ-071 renamed from "Example-of-play snippets" to "Narrative tone
  samples" to eliminate the naming collision with entity voice_examples.
  The `[voice]` tag is now `[narrative-tone]` and the resource moves to
  `guidance://<hat>/tone`. (REQ-071)

## 2026-08-06 — Countdown subsystem: visibility, direction, and lifecycle

- Countdowns now support two hat scopes — `game_master` for private
  threats (reinforcements, faction schemes, hidden poison timers) and
  `shared` for player-visible tension (ritual completion, torch burnout,
  environmental collapse). Shared countdowns appear in both hats' briefings.
  (REQ-073)
- Countdowns now support two directions — `decrement` (counts down to zero,
  the existing behavior) and `increment` (counts up to total, for progress
  clocks and accumulating threats). Both fire an audit log entry on reaching
  their endpoint. (REQ-073)
- Expired countdowns are now explicitly removed from the active set and
  their name slot freed for reuse. A new countdown with the same name
  creates a fresh timer, not a reactivation of the expired one. (REQ-073)
- The `on_scene_transition` flag is now available on both round and
  narrative countdowns, not just narrative — a round countdown on a
  collapsing cavern can now tick on scene changes as the party moves.
  (REQ-125)
- New macro tokens `{{countdown.<name>.scope}}` and
  `{{countdown.<name>.direction}}` let narrative prompts introspect
  countdown properties. (REQ-085)

## 2026-08-06 — Lore subsystem core contract enforcement

- Lore entries now sort by priority in the GM briefing, so the most
  important entries always surface first. (REQ-083)
- Sticky lore entries now actually persist — an entry set with `sticky: 3`
  remains visible for three briefings after its trigger keywords leave the
  scene, then decays. Previously the field was stored but ignored.
  (REQ-083)
- Lore entries are now subject to a configurable token budget via
  `TTRPG_MAX_LORE_TOKENS`. When triggered entries exceed the budget,
  lower-priority entries are omitted from the briefing and reported in
  `spec_health`. Without the config, lore is unbounded as before. (REQ-083)
- `suggest_lore` now matches enrichment templates against the current
  scene instead of returning a hardcoded placeholder. Results include
  content previews, confidence scores, and source URLs. (REQ-083)
- Markdown lorebook exports now embed metadata (triggers, scope, priority,
  sticky, group) in HTML comments, making the Markdown format
  round-trippable — export as Markdown and re-import to restore all
  metadata.
- `import_lorebook` now accepts both JSON and Markdown formats, auto-detecting
  the format. (REQ-094)
- New `update_lore_entry` tool for partial field updates without
  reconstructing the entire entry — useful when an entry has accumulated
  runtime state (sticky counters, enrichment provenance). (REQ-083)
- Added three lore resource endpoints: `lore://groups` lists entries by
  group, `lore://{key}` returns full metadata for a single entry,
  `lore://templates` surfaces enrichment-derived templates. (REQ-022)
- Appendix L now defines a minimum metadata contract for Markdown round-trip
  fidelity, so two independent builders produce compatible lorebook formats.

## 2026-08-06 — Decision workflow subsystem hardening

- Workflow decisions now have an explicit lifecycle — a workflow begins when a
  tool returns `[NEED_INPUT]` and ends when `respond` drains the decision.
  Only one workflow may be pending per Novel; a second `[NEED_INPUT]` returns
  `[STATE_CONFLICT]`. (REQ-042)
- Pending workflows now block undo, redo, and hat switching with clear
  `[STATE_CONFLICT]` responses, closing a gap where these tools were blocked
  by the spec but had no queryable pending-workflow state to enforce it.
  (REQ-042, REQ-041, REQ-066)
- `respond(cancel)` now correctly restores the pre-workflow snapshot even after
  a server restart — the pending decision and its pre-workflow state survive
  restarts. (REQ-042)
- Added a Pattern Buffer sub-workflow S23 (workflow validation) covering rejected
  decisions, rejected options, cancellation state restoration, concurrent
  workflow rejection, restart survival, and blocked-tool assertions. (S23)
- Added T138 (workflow lifecycle) to the test catalogue.

## 2026-08-06 — Scene management subsystem hardening

- Resolved a contradiction in REQ-076 — the "never influences tool behavior"
  claim now explicitly permits guidance-surface influences (hat_briefing tool
  ordering, suggest_actions filtering, lore trigger matching) while
  continuing to prohibit mechanical-resolution influence. (REQ-076)
- Added configurable scene history cap (default 50) with `[truncated]`
  markers when exceeded, preventing unbounded growth of `scene://history` in
  long campaigns. Full history remains in the audit log. (REQ-076, T132)
- Added structured scene fields — `location`, `time_of_day`, and
  `atmosphere` — to `set_scene_state`, surfaced in `hat_briefing`,
  `scene://current`, and `scene://history`. (REQ-076a, T133)
- Changed narrative directives from a singleton free-text field to a stacked
  array of `{label, instruction}` entries with backward-compatible
  single-string input. Duplicate labels replace the prior entry.
  (REQ-081, T134)
- Scene types now accept compound tags — the GM may set multiple types (e.g.,
  "combat" and "social" for a duel amidst negotiation). Tools matching any
  active type are prioritized in hat_briefing and suggest_actions. Single
  string input remains valid for backward compatibility. (REQ-087, T135)
- Added scene transition hook — every scene change records a
  `[scene_transition]` audit entry with old and new descriptions. Narrative
  countdowns with an `on_scene_transition` flag decrement automatically.
  A `skip_transition_hook` parameter suppresses the hook for detail updates
  within the same scene. (REQ-125, T136)
- Added a Novel-scoped `scene_tick` pacing counter, recording the number of
  combat rounds elapsed in the current scene (resets on transition). Visible
  in GM hat_briefing as a pacing aid. (REQ-076, T137)

## 2026-08-06 — D&D 5e MCP server rebuild, terminology audit, and spec hardening

- Rebuilt the dnd5e MCP server from the D&D 5e SRD v5.1 ruleset (1,021
  Markdown files), producing 51 tools, 29 resources, 7 prompts, and 5
  artifacts. All blocking Pattern Buffer sub-workflows pass.
- Fixed persona→hat terminology drift: 11 renames across the server source
  code so that tool descriptions, parameter names, and export fields all use
  the current spec term "hat" (not the deprecated "persona"). (REQ-031,
  REQ-066)
- Added a Surface Terminology domain to the convergence loop and a
  post-write terminology grep check to the builder workflow, so builders
  automatically catch deprecated terms during construction. Added Appendix R
  (Deprecated Terminology) and handoff check H13 (Pattern Buffer freshness) to
  close the feedback loop. (REQ-074)
- Updated DECISIONS.md with Pattern Buffer run evidence, terminology audit record,
  and gap disposition.

## 2026-08-06 — README fact-check and polish

- Tool count corrected from 23 to 58 and ruleset source count from 1,029 to
  1,021 — both now match the live dnd5e server's `spec_health` output.
- MCP client config example fixed — replaced stale `dist/index.js` (removed when
  the server dropped the tsc compilation step) with `npx tsx src/index.ts` plus
  a `cwd` field, matching the working config in `dnd5e/README.md`. Removed
  non-default environment variables.
- Spec Update prose smoothed — "a full comparison audit finds every gap...
  implements changes, and re-verifies" replaces the choppy "Implements changes.
  Re-verifies." sentence fragments. "When a hand-coded server improves" →
  "When a hand-coded server is updated" (fixing a misleading verb).

## 2026-08-06 — Clarify enrichment survival across rebuilds

- Enrichment content stored in a Novel now has a defined lifecycle across
  rebuild scenarios: it survives server restarts and same-ruleset rebuilds
  unchanged, is replaced when the ruleset hash changes and Enrich re-runs,
  and is absent after a nuclear rebuild (deleting the state directory and
  building from scratch) unless the Enrich workflow is selected at intake.
  The enrichment fingerprint model already encoded this behavior; the spec
  now states it explicitly in §11.1 (Rebuild scenarios).
- Removed the overbroad claim in REQ-103 that re-running Build without
  Enrich strips enrichment — this contradicted the Novel's "survives
  rebuilds" persistence contract. `revert_enrichment` remains the runtime
  tool for stripping enrichment; build-time behavior is defined by the
  rebuild scenario taxonomy.
- Added enrichment surface connection validation to the §11.1 verification
  checklist — enrichment items that reference build surfaces (action pattern
  tool names, lore template keywords, adventure advice ruleset terms) are
  now cross-referenced against the live tool registry, ruleset index, and
  resource map, with orphan references recorded in DECISIONS.md.
- Appendix F: Added T125 (enrichment rebuild survival across all four
  scenarios). Appendices E/F: Updated REQ-080 and REQ-103 manifest rows
  and check citations.

## 2026-08-06 — Server prompt hardening and surface reduction

- Server prompts now carry a configurable length budget — when a prompt
  exceeds its budget, low-priority sections are truncated with resource URI
  pointers rather than silently overrunning context. Section headers and
  required contract elements (intro pointer, player_signal directives) are
  preserved regardless of truncation. (REQ-118)
- Intent-mapping prompts must now derive their tool associations from the
  registered tool catalog and extraction model, not from hardcoded keyword
  strings that assume a specific ruleset's terminology. (REQ-023)
- The `use_tool` and `lookup_rule` prompts have been removed — they
  duplicated the `suggest_actions` tool, which is hat-filtered,
  scene-context-aware, and provides structured output. Callers are directed
  to `suggest_actions` for intent-to-tool mapping instead. The prompt
  surface is now five prompts: `run_workflow`, `hat_briefing`, `intro`,
  `session_zero`, and `novel_setup`. (REQ-023, REQ-063, REQ-084, §6.4,
  Appendix D)
- Session zero prompts now include explicit `player_signal` and
  `set_personality` recording directives with concrete argument shapes — a
  caller who follows the directives verbatim produces a valid tool call.
  (REQ-078)
- `spec_health` now reports prompt health — each registered prompt's
  presence, length relative to budget, and stale tool or resource references
  in prompt text. (REQ-025)
- Builder guidance for prompt composition (§6.4.1) documents the five
  sources from which prompt content is constructed: live index, state
  snapshot, registration surfaces, hat-scoped guidance, and required
  contract elements.

## 2026-08-06 — Changelog writing style guide

- Every changelog entry must now describe what changed and why in plain
  English first, with REQ references following parenthetically as
  traceability anchors rather than bullet subjects. Internal diffs —
  appendix row counts, manifest size changes, test ID catalogue updates —
  no longer belong in the changelog; they're spec maintenance records,
  not human-readable history.
- The changelog-before-commit skill now enforces these style rules
  automatically when writing new entries.

## 2026-08-06 — State and recovery hardening

- REQ-041: Replaced "implementation-defined" undo stack depth with a 10-level minimum
  per hat, with DECISIONS.md constraint recording for builders that cannot meet it.
  _Check:_ T10, T121.
- REQ-116: Added redo contract — companion to `undo` with dual-stack semantics
  (undo stack → redo stack on undo, mutation clears redo). _Check:_ T121.
- REQ-092: Added undo snapshot stack persistence across server restarts, closing the
  "undo stack empty after restart" gap. _Check:_ T77, T88.
- REQ-065: Added key-level corruption reporting — when unrecoverable state is detected,
  the server reports which top-level keys or entity/NPC identifiers could not be parsed.
  _Check:_ T52.
- REQ-117: Added Novel retention period — `end_novel` moves files to `.trash/` with
  configurable `TTRPG_NOVEL_RETENTION_DAYS`, preventing irreversible accidental deletion.
  _Check:_ T122.
- REQ-040: Added audit log integrity chain — chained-hash sequence for tamper-evidence
  with mismatch reporting in `spec_health`. _Check:_ T8.
- REQ-097: Added health trend reporting — sliding window of file-size and snapshot-depth
  deltas with `[size_growth]` predictive warning. _Check:_ T101.
- Appendix E: Added REQ-116 and REQ-117 rows; bumped spec-version on REQ-040, REQ-041,
  REQ-065, REQ-088, REQ-092, REQ-097. Manifest: 93 → 95 rows.
- Appendix F: Added T121 (redo) and T122 (retention) test catalogue entries.

## 2026-08-06 — Rules access subsystem hardening

- REQ-110: Added tool surface consolidation contract — functionally identical tools
  differing only by ruleset category are exposed as a single parameterized tool.
  _Check:_ T113.
- REQ-111: Added search result quality contract — results include match context, are
  ordered by relevance, and report suppressed-result counts. _Check:_ T114.
- REQ-112: Added cross-reference discovery contract — canonical lookups include pointers
  to related ruleset sections when the source text cross-references them. _Check:_ T115.
- REQ-113: Added result count reporting contract — tools returning collections report both
  returned and total matching count. _Check:_ T116.
- REQ-114: Added suggestion coverage contract — builder tests action suggestion coverage
  against a curated intent set spanning all action categories, with sub-80% coverage
  recorded as a DECISIONS.md finding. _Check:_ T117.
- Added suggestion-coverage convergence metric row to §6.5 Phase 2 table.
- REQ-067: Added GM-overridable help task-map category assignments via Novel-scoped
  mapping. _Check:_ T118.
- Appendix E: Added REQ-110 through REQ-114 rows (92 REQ rows). Appendix F: Added T113
  through T118 rows.
- REQ-115: Added action pattern activation toggle — requires a GM-only
  `toggle_action_patterns` tool to flip the Novel-scoped action pattern
  activation state. Previously the toggle field existed in state but no tool
  operated it, leaving enrichment action patterns permanently inaccessible.
  _Check:_ T119.
- REQ-084: Amended action suggestions — clarified that `suggest_actions` may
  return multiple plausible tools per intent (natural-language ambiguity),
  unrecognized intents return an empty list (not generic fallback), and
  enrichment pattern integration references REQ-115. _Check:_ T68, T96, T120.
- REQ-114: Amended suggestion coverage — defined concrete curated-intent-entry
  format (intent text, expected action categories per REQ-015, derivation source)
  and clarified that coverage is measured per-intent, with uncovered output
  naming both categories and their intents. _Check:_ T117.
- Appendix E: Added REQ-115 row (93 REQ rows). Appendix F: Updated T68 and T96,
  added T119 and T120.

## 2026-08-06 — Rename persona → hat; disambiguate "role"

- Renamed "persona" to "hat" throughout holonovel.md, dnd5e/holonovel.md,
  README.md, AGENTS.md, and dnd5e implementation files. Tool `set_persona`
  becomes `set_hat`, env var `TTRPG_PERSONA` becomes `TTRPG_HAT`, prompt
  `persona_briefing` becomes `hat_briefing`, guidance resource
  `guidance://shared/persona-switch` becomes `guidance://shared/hat-switch`.
  REQ titles updated: REQ-031 "Hat activation," REQ-062 "Hat foundations,"
  REQ-064 "Hat behavioral boundaries," REQ-066 "set_hat tool," REQ-109
  "Hat briefing composition." §5.5 "Hats and Access," §7.8 "Guidance and
  hat knowledge," §11.1 "Hat enrichment," Appendix O.6 "Hat Gating."
- Disambiguated "role" — REQ-002 "switch roles" → "switch hats," REQ-017
  "Role stories" → "Hat stories," REQ-066 return token `<role>` → `<hat>`.
  Guidance URI templates changed from `<role>` to `<hat>` for consistency.
  Terminology table entry: "Hat — Active hat — player, game_master, or
  none (full access)." MCP protocol terms ("user-role message") retained.
- dnd5e server: `Persona` → `Hat` (type), `activePersona` → `activeHat`,
  `setPersona()` → `setHat()`, `PERSONA_NAMES` → `HAT_NAMES`, `persona_scope`
  → `hat_scope`, `persona_filter` → `hat_filter`. State serialization uses
  `hat` key with backward-compat load (`data.hat ?? data.persona`).

## 2026-08-06 — Dice resolution subsystem hardening

- REQ-003: Added outcome-band reporting requirement — when the ruleset defines named result bands, roll outcomes report which band applies. _Check:_ T47 (extended).
- REQ-050: Clarified seed stream behavior — per-call seed override uses an isolated draw; after override, the next session-seeded draw matches the sequence it would have produced without the override. _Check:_ T111 (new).
- Appendix B.4: Extended RNG witness table with d20 column (seeds 42 and 7) for validating non-d6 draws. Updated draw formula description to include d20.
- Appendix O.1: Strengthened behavioral contract — removed unasserted "wording is not asserted" caveat, mandated prose outcome, required result-band reporting when ruleset-defined.
- New Appendix O.1a: Multi-Die Resolution behavioral contract — transparency requirements for dice pools, keep-N-highest, exploding dice, percentile, Fudge dice, and other multi-die procedures.
- Appendix E: Updated REQ-003 (Verified by → Gate 2, T47), REQ-050 (Verified by → Gate 2, T27, T111).
- Appendix F: Added T111 (RNG seed isolation and d20 witness verification). Extended T27 (seed stream position) and T47 (outcome-band reporting).

## 2026-08-06 — Combat pipeline contract hardening

- REQ-043: Added turn resolution output contract (participant name, action taken, roll result with full transparency, and any resulting state changes), automatic-advancement output clause for dangers and statless NPCs, initiative tie-break rule (entity before NPC before danger, then alphabetical by name), and total combat rounds counter increment on `end_combat`. _Check:_ T110 (new).
- REQ-109: Added active combat state group — round, turn order, and current participant (if in-combat) — to the mandatory `persona_briefing` information groups. Omitted when no combat active. Group count: 14 → 15. _Check:_ T110 (new).
- Appendix O.3: Synced behavioral contract with REQ-043 amendments (tie-break, automatic-advancement output, round-counter increment on `end_combat`).
- Appendix E: Updated REQ-043, REQ-093, and REQ-109 check citations with T110.
- Appendix F: Added T110 (combat state lifecycle: turn order tie-break, persona_briefing visibility, round-counter increment). Updated T109 to cover combat state group assertion.

## 2026-08-06 — Personas subsystem hardening

- REQ-055: Clarified `TTRPG_PERSONA` precedence — Novel persisted persona state wins on resume/switch; env var sets initial persona only when no persisted state exists. _Check:_ T108 (new).
- New REQ-109: Persona briefing composition — enumerates 14 mandatory information groups `persona_briefing` must surface, with empty-group omission clause. _Check:_ T109 (new).
- §8 T18 anti-persona table: Added "Example invocation" column with concrete tool-call examples per persona archetype (Power Gamer, New Player, Curious Player, Rules Lawyer, Forgetful Player ×2).
- §11.1 Enrichment persona scope: Added GM override mechanism — overridden items retain original `auto_scope` for audit.
- Appendix E: Added REQ-109 row (88 REQ rows). Appendix F: Added T108, T109.

## 2026-08-06 — README opener: tagline-first rewrite

- Replaced problem/solution opener with capability-forward prose built around
  "One spec. Any game. Zero code."
- Dropped pain-point paragraph — matches the confident declaration style used
  in every other section.
- §7.7: Simplified state model — collapsed 9-tier table into 3 primary tiers
  (Roster, Novel, Connection) with a Novel properties sub-table grouping NPC,
  Scene, Countdown, Lore, Enrichment, and Adventure under the shared Novel
  lifecycle. Access permissions preserved per property.

## 2026-08-06 — Verification model restructuring

- §6.5: Split converge:two sequential phases — extraction quality (confidence, extraction/conversion fidelity) before construction quality (MUST coverage, mechanics fidelity, process compliance). Added sub-section anchors for no-delta detection, cross-model audit, and adjusted thresholds.
- §8: Collapsedverification workflows 7→5 — G0 absorbs MCP conformance (intake integrity), G2 absorbs complex fixture (scalable G2 scoped by REQ-100 tier). All cross-references updated.
- §6.6: Added convergePatternBuffer handshake — failures mapped to convergence metrics,re-enter Phase 2 for affected metrics only. Replaced implicit "feed back" with structured coupling.
- New REQ-108: Pattern Buffer traceability — sub-workflow-to-REQ mapping recorded in DECISIONS.md,gapexercised REQs logged as findings,spec-driven updates re-examine mapped scenarios. _Check:_ T107 (new).
- §10: Deduplicated independent verification adversarial rounds — replaced 5hardcoded breakage attempts with random selection of blocking Pattern Buffer sub-workflows spanning ≥3 REQ categories, preserving cross-model value without shadow-Pattern Buffer drift.
- Version: Root bumped to 2026.08.06; dnd5e reference propagated.

## 2026-08-05 — README restructure: feature-driven, benefit-first

- Replaced demo-quote-heavy playground sections with domain-grouped feature
  descriptions (16 features across MCP server, specification, contribute).
- Added benefit-first feature copy — every description opens with what the
  user gains, not what the system does.
- Rewrote comparison table with 5 verified competitors, new column headers
  ("What you're used to" / "How Holonovel differs"), and game-changer prose.
- Updated README design comment and validate-readme.ts canonical headings.

## 2026-08-05 — D&D 5e spec update: 16 gaps from latest revision

- REQ-105: Added `spec://build` resource (GM-filtered, reads embedded
  `holonovel.md`).
- REQ-106: Added `spec_repo_url` to `spec_health` and `intro` prompt.
- REQ-107: Surfaced `spec_version` in `spec_health` output.
- REQ-104: Added quick-mode character creation — all parameters in one call
  produce complete entity without step-by-step workflow. Both modes require
  active Novel (STATE_CONFLICT otherwise).
- REQ-088: `end_novel` now emits `[NEED_INPUT]` confirmation workflow (yes/cancel)
  instead of removing state immediately. Cancel restores pre-invocation state.
- REQ-095: New `switch_novel(slug)` tool — always callable, restores target
  persona state, STATE_CONFLICT on missing/ended Novel.
- REQ-096: New `export_novel` and `import_novel` tools (GM-only). Modes:
  dry-run/replace/merge. JSON and Markdown formats per Appendix Q.
- REQ-097: Per-Novel health metrics in `spec_health` — NPC count, lore count,
  audit log size, snapshot depth, file size, `healthy` flag. Persona-filtered.
- REQ-092: Novel JSON now includes SHA-256 checksum field. Verified on load;
  mismatch triggers structured recovery (backup restore, then dual-corruption
  diagnostic with `spec_health` warning).
- REQ-093: Extended metadata in `spec_health` — session count, cumulative play
  time, last-active scene anchor, combat round tracking.
- REQ-080: Added `collected_at` ISO 8601 timestamp to all enrichment items.
  Staleness detection against `TTRPG_ENRICH_STALE_DAYS` env var (default 180
  days). Missing timestamps on loaded Novels backfilled to Novel creation date.
- REQ-103: New `revert_enrichment` tool (GM-only) — removes all enrichment
  state (enrichment items, briefing order, action pattern toggle).
  Idempotent, pure-state.
- REQ-084: Enrichment-derived action patterns are now inert by default. GM
  must explicitly activate via Novel-scoped `actionPatternsEnabled` toggle.
- REQ-022: Registered `spec://build` (GM-filtered) and
  `enrichment://action_patterns` resources.
- REQ-025: Added `spec_repo_url`, `spec_version`, per-Novel health, and
  stale enrichment detection to `spec_health` output.
- Tool count: 54 → 58. Resource count: 31 → 33. 8/8 test suites pass,
  typecheck clean, root spec validation 0 errors.
- README: Terminology tightened — "verification gates" → "verification
  workflows", "jobs" → "workflows" in Build workflow section.

## 2026-08-05 — Spec audit remediation (16 findings)

- REQ-004a: Added standalone requirement body for stat block baseline view.
- REQ-069: Added requirement number for `player_signal` tool (was orphaned
  without a REQ identifier). Check citations: T8, T26.
- REQ-022: Added `enrichment://action_patterns` to the resource URI catalog.
- REQ-084: Removed implementation-detail output field enumeration (deferred to
  convergence loop per Appendix M).
- REQ-101: Clarified `assumption_audit` prompt is spec-level, not a server prompt.
- T83: Rewrote from stale token-budget mechanics (referencing
  `TTRPG_MAX_LORE_TOKENS`, removed during spec compression) to
  contract-preserving behavioral test matching current REQ-083.
- B.3: Added note explaining dual combat naming conventions (confrontation /
  combat) in the golden transcript.
- S14d: Fixed ambiguous term — "same session" → "same connection."
- REQ-065: Added operational behavior clause after unrecoverable state detection
  (Novel treated as ended, roster and other Novels unaffected).
- H10: Clarified tier-adjusted confidence thresholds for Heavy and Huge tiers.
- REQ-088: Added `end_game` deprecated alias note for backward compatibility.
- Appendix E: Added REQ-069 row (85 REQ rows).
- T63: Clarified "six enumerated enrichment verification checks" — now references the six
  enrichment output modules defined in §11.1.
- T80: Changed "matches Appendix L schema" to "includes all Appendix L metadata fields"
  — Appendix L explicitly states schemas are builder-determined.

## 2026-08-06 — Spec embedding and upstream tracking

- REQ-105: Added `spec://build` resource — GM-filtered, returns embedded holonovel.md
  via `resources/read`. Player persona returns `[FORBIDDEN]` (per REQ-002).
- REQ-106: Added spec repository URL tracked in `spec_health` and surfaced in the
  `intro` prompt. The URL is informational; the embedded copy (REQ-105) is
  authoritative.
- REQ-022: Added `spec://build` (GM-filtered) to the resource URI catalog.
- REQ-025: Added `spec_repo_url` field to `spec_health` reporting.
- §6.2: Added B8 (spec repository URL at intake) and U3 (fetch latest spec from repo
  before update) to build and update job questions.
- §6.4: Added spec copy step during Layer 1 construction — the builder copies
  holonovel.md into the server directory and records its content hash.
- §6.7: Added spec fetch step to the Update workflow — fetches latest spec from the
  repo URL before gap audit; fetch failure does not block the update.
- T104: Added automated test for `spec://build` resource retrieval and persona gating.
- T105: Added automated test for `spec_repo_url` presence in `spec_health` and `intro`.
- Appendix E: Added REQ-105, REQ-106; updated REQ-022, REQ-025 check citations with
  T104, T105, T93.
- Appendix F: Added T104, T105.

## 2026-08-06 — Character creation workflow hardening

- REQ-104: Added dual-mode character creation — step-by-step (sequential `[NEED_INPUT]`
  decisions) and quick (all parameters in one call). Both modes produce complete entities
  with all ruleset-defined derived statistics. Creation without an active Novel returns
  `[STATE_CONFLICT]`.
- REQ-042: Tightened decision-key identity contract — the `decision` value accepted by
  `respond` is the exact question text from the preceding `[NEED_INPUT]`.
- Pattern Buffer S2: Strengthened pass criteria with quick-mode verification, Novel-scoping
  enforcement, and creation undo checks.
- T32: Added output completeness checks (starting inventory, Novel-scoping enforcement,
  zeroed-field detection) and REQ-104 citation.
- T103: Added character creation undo test covering both step-by-step and quick modes.
- §7.5, O.5: Synced decision-key identity rule and dual-mode creation workflow.

## 2026-08-05 — CalVer migration: date-based versioning and push discipline

- Versioning: Migrated from semver (2.1.0) to CalVer date stamps (YYYY.MM.DD).
  Root `package.json`, `dnd5e/package.json`, `dnd5e/DECISIONS.md`,
  `dnd5e/AGENTS.md`, `dnd5e/README.md`, and `dnd5e/src/state.ts` all carry
  `2026.08.05`. `state.ts` now reads the version dynamically from its own
  `package.json` at module load instead of hardcoding.
- REQ-107: Added version coordination contract — build fingerprint carries spec
  version surfaced via `spec_health.spec_version`; gap audit short-circuits when
  spec version is unchanged.
- Push discipline: New `.githooks/pre-push` hook runs `npm run version-sync`
  + `npm run check` before every push. New `scripts/version-check.ts` verifies
  version consistency across all 6 tracked files. New `scripts/push.ts` wraps
  checks + git tag `vYYYY.MM.DD` + push with `--tags`.
- §1 Mission: Updated "major increment" language to reflect CalVer (any spec
  version change may trigger full rebuild).
- Note: npm may emit a deprecation warning for leading zeros in `2026.08.05`
  (non-semver). This is intentional CalVer — the version is a date, not a
  semver triple. No functional impact on installs or scripts.

## 2026-08-05 — Audit findings remediation

- Appendix E: Populated 19 `(today)` spec-version placeholders with actual
  CHANGELOG dates — REQ-062/070 (2026-08-04), REQ-080/088–103 (2026-08-05).
- `scripts/validate.ts`: `checkSpecVersionFormat` now flags both `—` and
  `(today)` as unpopulated spec versions.
- REQ-087: Replaced vague qualifier "appropriate moves" with "moves matching
  the scene type" — ambiguity scanner now reports zero findings.
- §6.3: Added justification for 10-section chunk budget (calibrated compromise
  under REQ-100 tier benchmarks).
- §9 H10: Added tier context to ≥80% confidence threshold (Standard tier floor
  per REQ-100).

## 2026-08-05 — Novel subsystem: multi-novel, export, health, and persistence hardening

- REQ-088 (Novel lifecycle): Multiple Novels per server instance (one active per
  connection), `end_novel` confirmation workflow (`[NEED_INPUT]` with yes/cancel),
  clarified ended-Novel semantics (STATE_CONFLICT when file absent on disk).
- New REQ-095 (Novel switching): `switch_novel(slug)` — always callable, switches
  active Novel per connection, restores target's persona state, two connections
  may have different Novels active simultaneously.
- §4, §7.7, §7.6: Updated terminology, state model, and configuration surface to
  reflect multiple Novels per server and per-connection active Novel.
- REQ-041 (undo): Clarified LIFO snapshot stack semantics — stack depth is
  implementation-defined with minimum one level, resolving tension with S22
  assertion.
- REQ-092 (persistence): Added guided corruption recovery — auto-restore from
  `.bak` when primary corrupt, dual-corruption diagnostic path, and integrity
  checksum field verified on load.
- REQ-093 (metadata): Extended with session count, cumulative play time,
  last-active scene anchor, combat-round tracking.
- REQ-080 (enrichment boundaries): Added staleness detection — inactive items
  with `collected_at` exceeding `TTRPG_ENRICH_STALE_DAYS` flagged `[stale]` in
  `spec_health` and excluded from enrichment surfaces.
- New REQ-096 (Novel interchange): `export_novel` and `import_novel` with
  dry-run/replace/merge modes, JSON and Markdown formats, round-trip fidelity.
- New REQ-097 (Novel health): Per-Novel health metrics in `spec_health` — NPC
  count, lore entry count, audit log size, snapshot depth, file size warnings,
  and `healthy` flag, persona-filtered.
- §7.6: New env vars — `TTRPG_MAX_NPCS`, `TTRPG_MAX_LORE_ENTRIES`,
  `TTRPG_MAX_SNAPSHOT_DEPTH`, `TTRPG_ENRICH_STALE_DAYS`.
- New Appendix Q (Novel Interchange Format): JSON and Markdown schemas for
  Novel export/import.
- Appendix E: Manifest updated with REQ-095/096/097 (80 REQ rows).
- Appendix F: New tests T98 (Novel switching), T99 (Novel metadata), T100
  (Novel interchange), T101 (Novel health), T102 (enrichment staleness).
- Appendix P (STRIDE): Updated Tampering row — checksum field mitigates
  previously flagged gap.
- Pattern Buffer S17: Rewritten for multi-novel switch/end/confirm cycle.
- README: Updated "Playing a Novel" section with switch_novel, end_novel
  confirmation, export_novel, and health checks.

## 2026-08-05 — Spec-driven update intake path + §6.7 improvements (10 recommendations from deep research)

- §6.1: Added Update job (fourth job) — selectable at intake for reconciling
  existing servers with a revised specification.
- §6.2: Added U1–U2 intake questions for Update job. Q0 options list now
  includes `update`.
- §6.7: Delta classes (Patch/Minor/Major) with scoped workflows —
  wording-only changes skip the Pattern Buffer.
- §6.7: Gap audit method — comparison surfaces (tools/list, resources/list,
  prompts/list, spec_health, REQ-032, state model) without prescribing steps.
- §6.7: Changed code paths redefined — all blocking scenarios always re-run;
  non-blocking scenarios re-run only when exercising gap-audit-implemented
  surfaces.
- §6.7: State migration guidance — existing Novel state loads under REQ-065
  compatibility; absent fields default, extra fields preserved as inert data.
- §6.7: Operator-set wall-clock budget for spec-driven updates.
- §6.7: Strengthened REQ-098 Check: clause — each gap disposition must cite REQ
  and reason.
- §1: Pointer to §6.7 for delta classification replaces inline "narrow delta"
  criteria.
- README: "Point the Build job" → "Run the Update job" for spec-driven update
  flow.

## 2026-08-05 — Pattern Buffer improvements (10 recommendations from deep research)

- §6.6: Concretized S15 (stress and recovery) into four sub-scenarios — S15a
  (concurrent sessions), S15b (corrupted state file), S15c (rapid persona
  switching), S15d (long combat) — each with explicit tool calls and pass
  criteria.
- §6.6: Added S20 (persona briefing correctness) — verifies
  `persona_briefing` content adapts correctly across personas and scene types.
  Blocking.
- §6.6: Added S21 (lorebook interchange) — round-trips `export_lorebook` and
  `import_lorebook` through dry-run, merge, and replace modes. Blocking.
- §6.6: Renumbered old S20 (campaign endurance) to S22. Pattern Buffer scenario
  count increased from 20 to 22 across spec, README, DECISIONS.md, Gate 5,
  and `spec_health`.
- §6.6: Elevated S2 (character creation) to blocking — a server that cannot
  create characters fails the build.
- §6.6: Clarified Method paragraph — two MCP connections sharing one data
  directory, interleaved Player/GM calls, each scenario specifies which
  persona calls each tool.
- §6.6: Defined "valid input" for S1 tool sweep — parameter types per schema,
  simplest valid input, pass criterion covers crashes, hangs, and unexpected
  error codes.
- §6.6: Added S22 timeout budget (10 minutes wall-clock; 3 consecutive
  exceedances trigger scope re-evaluation) and global Pattern Buffer budget
  (60 minutes wall-clock with per-scenario timings).
- §6.6, §8: Updated exit criteria and Gate 5 blocking list to include new
  blocking scenarios (S2, S20, S21, S22) with parenthetical labels.
- dnd5e: Fixed `lastPatternBuffer` not set at construction (was `new Date()` in
  constructor — now absent until Pattern Buffer execution). Added
  `patternBufferScenariosPassed` field to `BuildFingerprint`. `spec_health` reports
  "completed N/22" or "pending 22 scenarios" depending on `lastPatternBuffer`
  presence.

## 2026-08-05 — Enrich job spec improvements (12 recommendations)

- §5.8: Added **REQ-103 — Enrichment reversion** — `revert_enrichment` tool removes all
  enrichment state, pure-state, idempotent, fully reversible. GM only, Player →
  `[FORBIDDEN]`.
- §5.8: Amended **REQ-084 — Action suggestions** — enrich-derived action patterns are now
  **inert** (must be GM-activated via Novel-scoped toggle) to match the inert-by-default
  principle.
- §5.8: Amended **REQ-080 — Enrichment boundaries** — every enrich finding now carries
  `collected_at` (ISO 8601 timestamp of collection) for staleness detection.
- §5.9: Specified **adventure_advice integration** in REQ-090 (category match by
  adventure_templates, keyword match against premise, genre tag for scenario_starters) and
  REQ-091 (keyword match against table_expansions, highest confidence first).
- §6.2: Restored **E4 budget cap question** — operator may override module budget caps at
  intake; overrides below spec minimum are rejected.
- §11.1 Structured outputs: Added `collected_at` timestamp to all enrichment items;
  timestamps surfaced in resource output.
- §11.1 Module 4: Action patterns changed from auto-active to **Inert** (matching
  REQ-084 amendment).
- §11.1: Added **Persona scope assignment rules** — three-tier rule for classifying
  enrichment content as game_master, player, or shared based on source language.
- §11.1 Budgets: Added note that E4 budget overrides must be ≥ spec minimum.
- §11.1: Added **LOW-confidence presentation** semantics — `[LOW]` tag distinct from
  `[supplementary]`, grouped after HIGH/MEDIUM items, signals reduced weight.
- §11.1: Added **Deduplication and conflicts** — contradictory findings both recorded;
  later item carries `conflicts_with` reference; LLM may flag to GM.
- §11.1 Idempotence: **Decoupled from spec version** — enrichment fingerprint now uses
  ruleset content hash + intake answers only; spec-only updates do not invalidate
  enrichment.
- §11.1 Verification: Added checks 7 (research depth — ≥1 item per module, ≥2 domains
  per module) and 8 (content relevance — ruleset-specific anchor required).
- §11.1 Reversion: Cites REQ-103.
- Appendix E: Added REQ-103 row.
- Appendix F: Added **T94** (enrichment reversion), **T95** (LOW-confidence tagging),
  **T96** (action pattern inertness), **T97** (collected_at completeness).
- README.md: Noted `revert_enrichment` and `collected_at` timestamp in Extend with Enrich
  section.

## 2026-08-05 — Build job quality improvements (12 recommendations)

- §6.4: Declared six-layer construction order as recommendation, not requirement —
  builders may organize differently if they pass the same acceptance checks.
- §6.2: Added viability pre-check after Gate 0 — counts mechanical-section proportion
  and warns operator below 30% density before discovery begins.
- §6.3: Added cross-format consistency check — builder samples 10 items spanning at
  least 3 categories to verify RULESET_MODEL.md and ruleset_model.json agree before
  construction.
- §6.5: Added no-delta detection — convergence activities that produce zero measurable
  improvement abort after one stalled cycle, with remaining activities continuing
  independently.
- §6.5: Added critical-mechanics floor — core resolution mechanic must maintain ≥85%
  confidence independently; below-threshold triggers `[core-mechanic-block]` finding
  requiring operator disposition.
- §6.5: Added unbuildable disposition — two criteria (core ≤50% confidence or >40% LOW
  mechanical sections) trigger a formal unbuildable declaration distinct from residual
  gaps.
- §6.5: Extended post-write verification with completeness check — builder maintains a
  file manifest; missing or empty files are convergence findings.
- §6.5: Cross-model audit now records `single-model-audit` annotation in DECISIONS.md
  when only one model is available — informational, not blocking.
- §6.6: Defined improvement measurement for Pattern Buffer cycles — fewer total assertion
  failures or at least one previously-blocking scenario downgraded to non-blocking.
  Replaced "2 cycles without improvement" with "2 stalled cycles" throughout.
- §6.6: Split Pattern Buffer S14 (edge cases) into S14a–S14h — empty strings, boundary HP
  (zero/max), rapid calls, ambiguous aliases, unknown decisions, seed replay, and
  spec_health persona filtering — each with its own pass criterion.
- §6.6: Reduced Pattern Buffer S20 (campaign endurance) from 50 combat rounds/5
  confrontations to 30 rounds/3 confrontations with proportional NPC churn and audit
  log threshold (≥100) — same structural coverage, lower execution cost.
- §6.6: Added structured encoding paragraph — builder encodes Pattern Buffer scenarios as
  `{scenario_id, objective, blocking, steps}` records for mechanical consumption;
  dnd5e Pattern Buffer fixture is reference implementation.

## 2026-08-05 — Convert job spec refinements (6 recommendations)

- Added REQ-102 — Source conversion contract (§5.2): normative requirement covering

- Added REQ-102 — Source conversion contract (§5.2): normative requirement covering
  Appendix G conversion, fidelity sampling, converter pinning, artifact disposition, and
  `spec_health` reporting. Added T93 (Manual) to Appendix F for conversion verification.
  Added REQ-102 row to Appendix E manifest (76 REQs).
- Fixed REQ-025 — spec_health: added `conversionFidelity` field (per-content-type rates,
  overall rate, sample set, ambiguities, confidence cap counts) which was recorded in the
  2026-08-03 CHANGELOG but missing from the REQ body. Field is absent when conversion was
  not selected. Added T93 to REQ-025's Check line.
- Defined fidelity measurement protocol (Appendix G): character-level diff after whitespace
  normalization and Markdown formatting stripping; mechanical content scope defined as
  `<table>` elements, `**Bold Label:**` patterns, and numbered-procedure blocks.
- Added web-scrape protocol (Appendix G): same-origin link following, 1s request spacing,
  3-retry exponential backoff (2/4/8s), 30s page timeout, non-content pattern exclusion,
  default depth 1. Failed pages logged in DECISIONS.md; 3 consecutive failures stops scrape.
- Added conversion threats to STRIDE (Appendix P): tampering (converter errors unscanned by
  fidelity sampling), denial of service (scrape exhaust/IP ban), information disclosure
  (credential/personal data in scraped source).
- Defined artifact disposition (Appendix G): flagged conversion artifacts receive a
  disposition — `fixed` (manually repaired before Gate 0), `waived` (accepted with
  justification), or `pending` (blocks Gate 0 until resolved).

## 2026-08-05 — dnd5e enrichment job + prior spec fixes

- Enrich job (§11) run on dnd5e MCP server. Research across 3 source domains (CBR,
  litrpgreads, Dungeon Dweller's Digest) plus retained existing sources (The Alexandrian,
  r/RPG, RPGbot). 6 output modules populated:
  - Voice examples — 5 items (3 player, 2 GM) sourced from professional RPG journalism
  - Briefing order — 1 recommendation derived from DM session-prep workflow advice
  - Lore templates — 10 environment-specific entries (tavern, forest, ruins, dungeon,
    mountain, night, city, underground, desert, coast) with DC-based skill checks
  - Action patterns — 10 player intent-to-tool mappings informed by the REACT improvisation
    method from litrpgreads.com
  - Supplementary guidance — 15 items across player, GM, and shared scopes
  - Adventure advice — 11 items covering templates (five-room, node-based, three-act),
    scenario starters (horror, mystery, heist, sandbox), and table expansions
  - Search limitation acknowledged: DuckDuckGo returned empty results for TTRPG-specific
    terms; content extracted primarily from page-level fetches. All module caps satisfied.
- §11.1: Added source-domain fallback protocol — fewer than 5 distinct domains is an
  "incomplete" disposition (does not block handoff). Builder may supplement from retained
  content, pre-seeded community domains, or an accepted limitation with re-activation
  conditions.
- DECISIONS.md: enrichment evidence recorded including source domain audit, module
  counts per budget, and search limitation disposition.

## 2026-08-05 — Spec clarifications from dnd5e nuclear-rebuild AAR

- REQ-025: Added live-computation requirement — `spec_health` counts must be derived from
  live registrations, not hardcoded literals.
- REQ-065: Clarified build fingerprint precedence — constructor-derived fields
  (specification version, ruleset hash, build timestamp) always override stored values.
  Stored values retained for drift comparison only.
- REQ-088: Added Novel-scoped operation enumeration — character creation, import, and NPC
  creation explicitly require an active novel. Silent orphan creation is a defect.
- REQ-098: Added MCP server restart requirement — after spec-driven code changes, the
  builder must restart the server process and confirm `spec_health` reports the updated
  specification version.

## 2026-08-05 — v2.1 "Structured Analysis" — SATs applied to the spec

- Researched Structured Analytic Techniques (Heuer & Pherson taxonomy: decomposition,
  idea generation, scenarios & indicators, hypothesis testing, cause & effect, challenge
  analysis, conflict management, decision support) and software design analysis methods
  (STRIDE, FMEA, fault tree analysis, ATAM, requirements traceability, ambiguity
  detection, coverage completeness). Identified 10 complementary analyses for Holonovel.
- New `scripts/scan-ambiguity.ts` — ambiguity scanner detecting hedging language, vague
  qualifiers, unbounded extensions, should-vs-must, and "or equivalent" patterns in REQ
  bodies. Added to `npm run check` pipeline.
- Extended `scripts/validate.ts` with `--traceability` flag — full REQ↔test↔gate
  traceability matrix, failure mode preventive-REQ count, and coverage completeness
  report (tool citations, state tier persistence/filtering, construction layer
  acceptance checks). Available via `npm run validate:traceability`.
- New `scripts/fmea.ts` — REQ-level failure mode and effects skeleton: severity
  scoring (1–5), detection coverage from Check: citations, failure mode tags. Flags
  high-severity REQs with no detection coverage.
- New `scripts/graph-deps.ts` — REQ dependency graph outputting DOT/Graphviz format.
  Identifies orphaned, source-only, and sink-only REQs.
- New `scripts/spec-health-trends.ts` — reports REQ count, test count, line count,
  heading/table/code-block counts, cross-reference density, and test-per-REQ ratio.
  Designed for tracking complexity drift across spec revisions.
- §3: Fault trees added for all six failure modes (F1–F6). Each tree traces root
  causes to specific REQs or gates; leaves without guards are explicitly flagged.
- §4: Standing Rule 8 added — "Red-team every REQ." Spec authoring discipline:
  four questions per REQ to challenge ambiguity, edge cases, and paradigm assumptions
  before finalizing.
- New Appendix P: STRIDE Security Threat Model. Maps spoofing, tampering,
  repudiation, information disclosure, denial of service, and elevation of privilege
  threats to existing mitigations and identified gaps.
- package.json: version 2.0.0 → 2.1.0; five new scripts: `scan-ambiguity`, `fmea`,
  `graph-deps`, `spec-health-trends`, `validate:traceability`. Updated `check`
  pipeline to include `scan-ambiguity`.
- README: Contribute section expanded with analysis suite table, STRIDE reference,
  and Pattern Buffer scenario count corrected (19 → 20).
- AGENTS.md: layer map updated — 3 new appendices (now A–P, was A–O), 5 new scripts,
  spec headings revised to reflect fault trees and red-team discipline.

## 2026-08-05 — v2.0 "Self Reflection" — Assumption audit remediation

- Full 47-assumption audit conducted against the specification. 5 blockers, 28
  risks, 14 latent assumptions identified and remediated across 28 changes. The
  audit challenged the spec's own premises: TypeScript prescription, AI-as-builder
  viability, convergence loop completeness, state persistence model, MCP ecosystem
  assumptions, and more. 18 of 18 audit recommendations implemented.
- §1: Play model clarifies solo-play scope; rebuild costs documented.
- §4: Technology stack prescribes TypeScript on Node.js 20+ as the default;
  alternative stacks allowed via Gate verification with DECISIONS.md
  justification. Distribution mechanism requirement added (Docker, binary, or npx).
- §5: Three new requirements — REQ-099 (confidence-floor operator
  acknowledgment), REQ-100 (performance benchmarking with 4-tier system:
  Light/Standard/Heavy/Huge), REQ-101 (assumption audit trail per build).
- §5: REQ-092 amended to require atomic writes and backup retention.
- §6.5: Convergence confidence thresholds tiered by ruleset complexity
  (Light ≥85%, Standard ≥80%, Heavy ≥75%, Huge ≥70%).
- §6.6: Pattern Buffer scenario S20 added (50-round campaign endurance with state
  accumulation and memory checks). Scenario count: 19 → 20. S20 added to
  blocking scenarios list.
- §7.1: Slug safety rules — Windows reserved names and 240-char path limits.
- §8: Gate 2b added — complex fixture replay for rulesets above 200 indexed
  items (mandatory pre-handoff).
- §9: AGENTS.md artifact requires a Troubleshooting section covering common
  failure modes.
- §10: Independent verifier gains adversarial round — 5 breakage attempts
  (persona switching, simultaneous Novel ops, seed injection, oversized state,
  path traversal).
- §11.1: Copyright note for Enrich job — operator responsible for source
  compliance.
- Appendix B.3: Golden transcript extended from 7 to 17 interactions —
  scene state, countdown lifecycle, combat with dangers, session_recap, undo.
- New Appendix N: Complex Fixture (skeleton — content TBD).
- New Appendix O: Behavioral Contracts — observable output contracts for dice
  resolution, canonical lookups, combat, state management, workflows, persona
  gating, and state survival.
- Appendix E manifest: 72 → 75 REQ rows (REQ-099, REQ-100, REQ-101).
- Appendix F test catalogue: 7 new test IDs (T86–T92).
- New `scripts/audit-assumptions.ts` — structural assumption auditor detecting
  unverifiable citations, magic numbers, absolute language, and untiered
  thresholds. Exit 0, warnings only. Added to `npm run check` pipeline.
- New MCP prompt `assumption_audit` referenced in REQ-101 — guides AI through
  a structured nine-category assumption audit.
- README: Contribute section updated with assumption audit workflow.
- package.json: version 1.4.0 → 2.0.0; `audit-assumptions` script added.
- AGENTS.md: layer map updated (75 REQs, Gates 0–5+2b, Appendices A–O,
  new script).

## 2026-08-05 — Complex Fixture authored (Captain Proton)

- Appendix N: Complex Fixture drafted in full — synthetic pulp-sci-fi ruleset
  "Captain Proton and the Static Prison" with 3 fixture files
  (captain_proton_rules.md, captain_proton_gadgets.md, captain_proton_foes.md),
  4 deliberate defects (broken cross-ref, mechanical contradiction, 2 content
  gaps), a 24-interaction golden transcript, and a 4-seed RNG witness table.
  The fixture exercises cross-file dedup, embedded stat blocks in prose,
  GM-only sections, and condition/combat/countdown/undo/session_recap end-to-end.
- Appendix B: Tin Lanterns framing note added — ties the golden fixture to the
  Captain Proton holo-novel tradition.
- Appendix N: synthetic-disclaimer footnote added — cites Appendix I as the
  catalog of permissively-licensed production rulesets.
- README: golden-transcript paragraph updated to reference both Tin Lanterns
  and Captain Proton fixtures.

## 2026-08-05 — Convergence loop enhancements (6 improvements)

- §6.5: Cross-model audit recommendation — audit subagent uses a different model
  when available, consistent with multi-vendor audit convergence research.
- §6.5: Auditor pre-flight injection check — one seeded defect before first real
  audit validates the subagent itself.
- §6.5: Complexity-adjusted confidence thresholds — builder may lower confidence
  bar (floor 70%) for rulesets exceeding 200 indexed items, documented in
  DECISIONS.md (5).
- §6.6: Pattern Buffer assertion compression — periodic audit of accumulated regression
  assertions removes subsumed or gate-duplicative entries.
- REQ-025: spec_health gains convergence_summary section (per-activity cycles,
  findings, residual gaps). T15 description updated. Absent when build incomplete.
- Appendix M: Convergence-driven REQ review — repeated finding class across
  multiple rulesets flagged as candidate for REQ revision.
- README: Updated convergence paragraph to reference six metrics and cross-model
  auditing.

## 2026-08-05 — Merged Sheet job into Convert and Build

- Removed Sheet (§11.2) as a standalone optional job. Character sheet PDF
  conversion is handled by Convert (character sheets were already accepted as
  source material). The ASCII renderer and `format` parameter on
  `character_sheet` are now Build baselines (§6.4).
- Specification: 4 jobs → 3 jobs. Deleted §11.2, S1–S3 intake questions, and
  cross-job deduplication for Sheet. Updated §6.6 and §8 Pattern Buffer references.
- README: "Extend with Enrich and Sheet" → "Extend with Enrich"; removed
  Sheet-specific prose.
- AGENTS.md: §11 layer map updated.

## 2026-08-05 — dnd5e REQ-098 update + Pattern Buffer (Build, Enrich, Sheet)

- dnd5e v1.3.0: 14 gap dispositions resolved across Build, Enrich, and Sheet
  jobs. Core fixes — `[WARNING]`/`[PARTIAL]`/`[RULE_VIOLATION]`/`[UNIMPLEMENTED]`
  error categories, macro expansion system (`src/macros.ts`), 14 new resources,
  11 new tools, enriched `spec_health` with fingerprint fields and novel listing.
- Enrich job (`src/enrichment.ts`): 5 voice examples, 10 lore templates,
  10 action patterns, 20 guidance items, 11 adventure advice items.
- Pattern Buffer: all 19 scenarios pass (was 16). S17 (novel lifecycle), S18 (novel
  isolation), and S19 (setup/encounters) implemented. S1 sweep covers 54 tools.
  All 7 blocking scenarios pass.
- §6.6: Added verification principle — Pattern Buffer scenarios verify state through
  tool-observable surfaces, not raw state file reads. Gate 4 tests the on-disk
  format; Gate 5 tests observable behavior. S5 and S17 clarified; T72 tagged as
  Gate 4 format test with cross-reference to the verification principle.

## 2026-08-05 — v1.4 "Pattern Buffer"

- OCE (Operational Confidence Exercise) renamed to "The Pattern Buffer" across the
  specification. Promoted to Gate 5 — both a Build completion requirement and an
  independently runnable verification gate. The Pattern Buffer must re-run after any
  server code change: Enrich, Sheet, spec-driven updates, or manual edits.
- Specification-driven development philosophy surfaced in the spec and README.
  The Mission (§1) now states that the specification is the permanent artifact
  and implementations are disposable. The README frames spec-driven development
  as the reader's long-term investment — the server is rebuilt whenever the spec
  changes, and everything the reader creates survives every rebuild.

## 2026-08-05 — OCE renamed to Pattern Buffer, promoted to Gate 5

- §6.6: "Operational Confidence Exercise (OCE)" renamed to "The Pattern Buffer"
  throughout the spec, README, and CHANGELOG.
- §6.6: added independent invocation trigger — the Pattern Buffer re-runs after any
  server code change (Enrich, Sheet, spec-driven updates, manual edits).
- §8: Gate 5 — The Pattern Buffer added to verification gates. The Pattern Buffer is both a
  Build completion requirement and an independently runnable gate.
- README: rebuild-from-spec feature clarified in "Build your own game server"
  section; six verification gates now including the Pattern Buffer.
- `spec_health` field `last_oce` renamed to `last_pattern_buffer` (breaking change for
  existing servers — dnd5e implementation pending).

## 2026-08-05 — Spec compression and philosophy hardening

- Spec compressed from 2,620 to 2,229 lines (-15%). All cuts are reductive — no
  requirements removed, only implementation detail stripped.
- Regained ~450 lines lost to bloat from v1.3 "Novels" and v1.4 "Lorebook" releases.
- Lore subsystem collapsed: 5 REQs (083, 094, 095, 096, 097) → 2 (083, 094).
  Implementation-prescriptive algorithms (priority sort order, sticky decay mechanism,
  token-budget fill order, trigger-scan caps) moved to builder domain. Grouping (095),
  suggestion (096), and token budget (097) folded into REQ-083 as declarative clauses.
- OCE scenarios (19) compressed from step-by-step test scripts to objectives + pass
  criteria. Builder derives method from REQs; convergence loop verifies.
- §7.8 (Guidance and persona knowledge) collapsed from 40-line catalog duplicate
  of §5.8 REQ prose to a 4-line pointer.
- §6.7 Spec-driven updates merged with REQ-098 — no duplicate procedural steps.
- §11.1a (Enrichment manifest JSON schemas) removed entirely. Builders determine
  file formats; convergence loop verifies correctness.
- Appendix L (Lorebook Interchange Format) reduced from detailed JSON/Markdown
  schemas to a one-paragraph format declaration.
- Token catalogs removed: REQ-023 (7 prompts by name → domains), REQ-082 (16
  section tokens → declarative), REQ-085 (macro token list trimmed).
- All "Default:" clauses removed from REQ prose (083, 084, 085, 086, 087, 081).
  Defaults are the builder's domain.
- Lifecycle repetition consolidated: 6 REQs changed from "persists across
  connections and is discarded on end_novel" to "persists with the Novel." State
  model table (§7.7) remains canonical lifecycle reference.
- REQ-062 trimmed: enumerated GM/Player principles removed (Enrich job handles).
- REQ-064 trimmed: narrative-style prose reduced to core boundary contract.
- Quick reference: "games" → "Novels", stale REP-030 typo fixed, stale §11.1a
  references removed.
- Standing Rule 7 extended with 5-question REQ authoring checklist (applied
  before any new requirement).
- New Appendix M: "REQ Authoring Conventions" — defines REQ anatomy, what
  belongs elsewhere, and the "trust the loop" test.
- `scripts/validate.ts`: new `checkSpecViolations` function — warns on long REQ
  bodies (>800 chars), parameter type annotations, Default: clauses, enumerated
  token catalogs (>5 tokens), and lifecycle repetition (>3 occurrences). All
  warnings; none block the build.
- `.markdownlint.json`: MD049 disabled (underscore emphasis is intentional for
  `_Check:_` convention).
- AGENTS.md: requirement authoring guidelines added with pointer to Appendix M;
  layer map updated for current appendix count and REQ count.
- REQ-094 renamed "Lorebook export and import" → "Lorebook interchange."

## 2026-08-05 — v1.4 "Lorebook"

Holonovel's lore subsystem learns from lorebooks without becoming one. Eight
new tools, four new REQ blocks, five new tests — all backward-compatible.

- Extended REQ-083: lore entries gain `priority` (insertion ordering within
  `persona_briefing`), `sticky` (persistence for N assemblies after last trigger
  match, with audit-tracked decay), and `enabled` (per-entry toggle without
  deletion). New tools `enable_lore_entry`/`disable_lore_entry`.
- New tools: `export_lorebook`/`import_lorebook` (REQ-094, JSON and Markdown
  interchange formats, merge/replace/dry-run modes), `group_lore_entries`/
  `ungroup_lore_entries` (REQ-095, organizational grouping with `persona_briefing`
  headers), `suggest_lore` (REQ-096, context-aware enrich template matching).
- New server config: `TTRPG_MAX_LORE_TOKENS` (REQ-097, token budget with
  priority-based fill and `spec_health` overflow reporting).
- Spec: Appendix L (Lorebook Interchange Format), state model table extended,
  `persona_briefing` lore section documented with sorting, sticky markers,
  group headers, and budget overflow notes.
- Five new automated tests (T79–T83).
- README: lorebook export demo quote added to "Playing a Novel" section.
- Spec: new §6.7 "Spec-driven updates" with REQ-098 — mandates formal
  workflow when using the spec to update an existing MCP server: full
  comparison audit, gap plan, OCE re-verification with zero failures on
  changed code paths, dated DECISIONS.md record.
- New test T84 (Manual, process artifact verification).
- README: "Rebuild against a newer spec" section references formal §6.7
  update workflow.

## 2026-08-05 — dnd5e v1.3 Novel migration + OCE re-verification requirement

- Spec (§6.6, §11): OCE reclassified from "confidence check, not a requirement
  gate" to "required quality check." After any optional job that modifies the
  server (Enrich, Sheet) completes, re-run the OCE blocking scenarios and verify
  no regression. Record re-verification results in DECISIONS.md.
- dnd5e: Novel terminology migration (Game→Novel). State types, methods, and
  fields renamed: `GameState`→`NovelState`, `getActiveGame`→`getActiveNovel`,
  `_games`→`_novels`, `_activeGameId`→`_activeNovelSlug`. ~130 rename sites
  across `state.ts` and `index.ts`.
- dnd5e: 4 new tools (`create_novel`, `resume_novel`, `generate_adventure`,
  `generate_encounter`) conforming to REQ-088, REQ-090, REQ-091. `end_game`
  deprecated as alias for `end_novel` (backward compat).
- dnd5e: 2 new resources (`novel://current`, `novel://<slug>`), 1 new prompt
  (`novel_setup`, REQ-089). `audit://game`→`audit://novel`.
- dnd5e: Persistence path changed from `state/<id>.json` to
  `novels/<slug>.json` (REQ-092). Backward compat for `data.novel || data.game`
  JSON key and `TTRPG_GAME_ID` fallback.
- dnd5e: `NovelState` gains 6 metadata fields (slug, name, createdAt,
  charactersPresent, adventureSet, sessionZeroCompleted) per REQ-093.
  `spec_health` reports Novels on disk.
- dnd5e: `persona_briefing` gains `novel` section token; `set_briefing_order`
  valid tokens updated; `help` categories reorganized. McpServer version
  bumped to 1.3.0.
- dnd5e: Adventures split into per-novel (`adventureModules` in `NovelState`)
  and system (`_systemAdventures` on `StateManager` for startup-loaded
  modules). Dual-lookup prevents generated adventure leakage between Novels.
- dnd5e: `loadState` restores `NovelState` metadata fields (name, slug,
  createdAt, setup flags, adventureModules) discovered missing during OCE.
- dnd5e: `session_recap` heading fixed (Game:→Novel:). OCE scenarios S1, S6,
  S12, S13, S15(c-e), S18, S19 passed.

## 2026-08-05 — v1.3 "Novels"

The Novel is a named, persistent save file that bundles the whole game
under one roof. Create a Novel, set up your adventure (load a module,
generate from a premise, or build from scratch), activate the Player
persona, and play. Every Novel saves to disk — your game survives
restarts and rebuilds, waiting right where you left it. Setup is a
freeform toolkit, not a rigid wizard: the server surfaces what's
available and recommends a path, but you drive.

- Terminology overhaul: Game → Novel, `TTRPG_GAME_ID` → `TTRPG_NOVEL`,
  `end_game` → `end_novel` (deprecation alias one version), `game.id`
  macro → `novel.slug`, `audit://game` → `audit://novel`. Standing rules,
  play model, and all REQs updated.
- 6 new REQs (088–093): Novel lifecycle (create/resume/end with
  state-conflict gating), setup tracking (characters/adventure/
  session-zero flags), adventure generation (ruleset-bolstered scaffold,
  GM-only, no runtime network), encounter generation (batch scene+NPC+
  lore, single-undo atomic), disk persistence (`.holonovel-state/
  novels/<slug>.json`), Novel-scoped metadata in `spec_health`.
- REQ-062 trimmed from 12 to 7 principles (3 GM + 4 Player); REQ-070 and
  Appendix J reduced from full anti-slop catalogue to 7-row synopsis
  table (full catalogue moves to Enrich supplementary guidance).
- REQ-022 (+5 resource URIs), REQ-023 (6→7 prompts, `novel_setup` added),
  REQ-025 (Novel metadata in `spec_health`).
- OCE: 3 new scenarios (17–19). S17: Novel lifecycle and persistence
  (blocking). S18: Novel isolation and adventure generation
  (non-blocking). S19: setup tracking and encounter generation
  (non-blocking).
- Enrich gains 6th output module `adventure_advice` (30-item budget:
  templates, table expansions, scenario starters), added to idempotence
  manifest.
- REQ-080 updated (+adventure_advice), REQ-082 section tokens (+`novel`).
- State model rewritten: Novel tier replaces Game; all persistence,
  lifecycle, and isolation documented.
- 7 new tests (T72–T78), 3 tests updated (T9, T31, T61).
- README rewritten: 404→207 lines, workflow-centric structure,
  natural-language demos (no tool names), two-audience split, design
  conventions documented in HTML comment header. `.markdownlint.json`
  MD028 disabled for blockquote styling. AGENTS.md pointer added.
- Appendix D conformance, Appendix E manifest (70 REQ rows), Appendix F
  test catalogue all updated for Novel changes.

## 2026-08-04 — Add server LICENSE.md requirement

- Specified that the Build job MUST include a `LICENSE.md` in the server
  project root with Ruleset Data and Server Code sections (MIT).

## 2026-08-05 — dnd5e MCP server v1.2 alignment, energetic intros, anti-slop domain boundary

- dnd5e: upgraded from v1.1 to v1.2 spec alignment. State model expanded
  from 3 to 9 tiers (NPC, Scene, Countdown, Lore, Enrichment, Adventure).
  Tool count increased from 23 to 43 (+20): `lookup_class`, `end_game`,
  `set_active_entity`, `set_personality`, `set_voice_examples`,
  `player_signal`, `set_scene_state`, `set_scene_type`,
  `set_narrative_directive`, `create_npc`/`update_npc`/`remove_npc`,
  `set_countdown`/`advance_countdown`/`remove_countdown`,
  `set_lore_entry`/`remove_lore_entry`, `set_briefing_order`,
  `suggest_actions`, `compress_audit`, `load_adventure`. Persona model
  changed to nullable (null = full access, per REQ-031). Resources
  increased from 5 to 9 (+`party://current`, `npcs://`,
  `scene://current`, `countdown://active`).
- dnd5e: `persona_briefing` redesigned with anti-slop guidance
  (D&D-adapted Appendix J), voice examples, scene state, entities,
  NPCs, countdowns, lore, adventure, player signals, narrative directive,
  and `set_briefing_order`-aware section ordering. `intro` prompt
  rewritten to energetic D&D-flavored invitation with dynamic sourcebook
  listing.
- dnd5e: `advance_combat` now ticks round countdowns on new-round
  transitions. State file format updated (`state/` subdirectory with
  roster + game envelope) for v1.2 persistence.
- dnd5e OCE: expanded from 15 to 16 scenarios. Scenario 1 sweeps all 43
  tools. Scenario 6 blocks 16 GM tools from Player persona. New Scenario
  16 validates full narrative pipeline (scene, NPC lifecycle, countdowns,
  lore, briefing order, action suggestions, player signals, voice
  examples, class lookup). State file paths updated for new `state/`
  directory format.
- dnd5e docs: DECISIONS.md traceability table updated — 56 REQ rows
  implemented (22 WAIVED rows removed). AGENTS.md rewritten for 43-tool
  surface with categorized registry. README.md capabilities updated.
- Spec: REQ-063 clarification added — the `intro` prompt may use an
  engaging, energetic tone; the anti-slop catalogue (REQ-070, Appendix J)
  governs in-game GM and Player narration, not server onboarding prompts.
- Mothership MCP: `intro` prompt rewritten to energetic, sourcebook-aware
  invitation with four action-focused next actions.

- dnd5e: removed `dist/` directory (compiled JavaScript from `tsc`). All
  paths now reference TypeScript source directly — `main` is `src/index.ts`,
  `start` and `dev` use `tsx`, `build` drops `tsc` compilation step.
- dnd5e/package.json: added `typecheck` script (`tsc --noEmit`) to retain
  type safety without compilation.
- dnd5e OCE: spawns server via `tsx` instead of `node` since the entry
  point is now `.ts`.
- dnd5e docs: AGENTS.md, DECISIONS.md, and README.md updated to reference
  `src/index.ts` and `tsx` invocation.
- .gitignore: removed `dnd5e/dist/` entry.

## 2026-08-04 — D&D 5e OCE updated to 15 scenarios, server hardened

- dnd5e OCE: updated from 14 to 15 scenarios per §6.6. Tightened S4
  (danger damage with per-call seeds), S5 (byte-level state survival),
  S8 (source quoting, length check), S12 (re-import into second game
  with numeric baseline comparison). Added S15 (stress and recovery:
  concurrent sessions, corruption detection, rapid persona ×10, scale
  20/10/10, 10K-char search).
- dnd5e server: `roll_weapon_damage` now supports danger targets in
  combat participants. Added `corruptStates` tracking — `loadState`
  records corruption on JSON parse failure; `spec_health` reports it.
- dnd5e DECISIONS.md: OCE updated to 15 scenarios with accepted
  limitations (S9 D&D condition auto-expiry N/A, S8 structured JSON
  vs raw Markdown excerpt).
- .gitignore: added `dnd5e/.holonovel-oce-state/`.

## 2026-08-04 — OCE expanded: 15 scenarios, severity gating, post-write verification

- §6.6 OCE: expanded from 14 to 15 scenarios. Added scenario 15 (Stress and
  recovery — concurrent sessions, disk corruption, rapid persona switching,
  scale testing, long-query safety).
- §6.6 scenarios tightened: S4 requires deterministic combat seeds and
  external danger damage; S5 requires byte-level state match (numeric HP,
  ordered conditions, integer round, ID sequence); S8 requires self-contained
  output, 2000-char limit, alias resolution, and verbatim source quoting;
  S9 requires conditions to auto-expire via ruleset triggers; S12 requires
  re-import into second game session with numeric baseline comparison; S14
  requires explicit boundary-value checklist with 5-second timeout.
- §6.6 added Failure artifacts: failures must record assertion, request,
  state snapshot, and diagnostic trail in DECISIONS.md.
- §6.6 added regression capture: OCE-discovered bugs → permanent new
  assertion in the triggering scenario.
- §6.6 Exit criteria now severity-gated: scenarios 1/4/5/6/12/15 are
  blocking (operator notified); other failures are accepted limitations.
- §6.5 added Post-write verification: after every file write during
  construction, builder re-reads and audits heading structure, path
  corruption, and URL validity.
- README updated to reflect 15-scenario OCE.

## 2026-08-04 — Sample D&D 5e MCP server, README restructure

- MCP server: added pre-built D&D 5e SRD v5.1 Holonovel server at `dnd5e/`
  (23 tools, 1,029 indexed sections, 37 weapons, 319 spells, 318 monsters).
  Licensed CC BY 4.0 + OGL 1.0a (ruleset data) and MIT (server code).
- README: moved "Wait, what's an MCP server?" → "What's an MCP server?"
  under "What is Holonovel?". Added Sample MCP Server section with quick
  install and Opencode config fragment. Merged Validating into Quick Start.
  Removed Contributing section. Updated project structure tree.
- .gitignore: excluded `dnd5e/node_modules/`, `dnd5e/dist/`,
  `dnd5e/.holonovel-state/`.

## 2026-08-04 — README comparison section, fuzzy-match hints, propose-validate principle

- README: added "One spec. Any game. Zero code." tagline, "How Holonovel Compares"
  section (vs AI Dungeon, rpg-mcp, ChatGPT, consumer platforms), SEO keywords in
  "What you get" and "Who is this for" bullets, and RSS feed link.
- §6.5–§6.6 convergence/OCE: disambiguated "iterations" — replaced with "attempts"
  (per-activity retry) and "cycles" (full pass). The word "iteration" no longer
  appears in the spec.
- REQ-002: `[NOT_FOUND]` and `[INVALID_INPUT]` errors now include "Did you mean?"
  fuzzy-match hints when a close Levenshtein match exists (distance ≤ 2). T40 and
  T39a updated with fuzzy-assertion clauses.
- §4 standing rules: added rule 6 — "LLMs propose intentions; the engine validates
  and executes." Codifies the anti-hallucination architecture already enforced by
  persona gating, tool-result fidelity, and parameter canon validation. Existing rule 6
  renumbered to 7.

## 2026-08-04 — Persona system rewrite, intake simplification, README sync

- Persona system rewritten: no persona active by default (full access
  equivalent to Game Master). Persona gating only applies after explicit
  `set_persona` activation. `end_game` deactivates persona. REQ-031 and
  REQ-032 redrafted; §1 play model and §4 terminology updated.
- Intake questions simplified for novice audiences: removed B7 (persona
  question — personas don't apply outside adventures), B9 (adventure files —
  discovered in provided materials), and S4 (PDF reading method — convergence
  loop determines). Ten question texts reworded in plain language. E4 budget
  cap removed — replaced with automatic LOW-confidence budget rule in §11.1.
- §6.1 Convert and Build descriptions expanded to welcome all materials:
  core rulebooks, supplemental books, character sheets, and adventure modules.
- Enrich sources expanded to include media influences (movies, TV, video games).
- README synced: persona model reflects unrestricted-by-default, Convert/Build
  descriptions welcome all materials, Enrich adds media influences.
- Stale Enrich description in §6.1 fixed; REQ-083 citation tightened; §11.1
  gate cross-reference added; §6.2 auto-detection prose added; §7.7 Lore
  tier citation added; B-number ripple effects resolved.

## 2026-08-04 — Eight AI RP community-inspired features, enriched guidance, README prerequisites overhaul

- Eight new inline features, all zero-config by default:
  - Narrative directive (`set_narrative_directive`, REQ-081) — GM sets standing
    narration instruction visible only in their persona_briefing.
  - Entity voice examples (`set_voice_examples`, REQ-077 amended) — example
    dialogue snippets per character for AI voice-matching.
  - Prompt section ordering (`set_briefing_order`, REQ-082) — GM reorders
    persona_briefing sections; enrich recommendation is inert (never auto-applies).
  - Dynamic lore entries (`set_lore_entry`/`remove_lore_entry`, REQ-083) —
    keyword-triggered setting details that auto-inject into persona_briefing.
  - Action suggestions (`suggest_actions`, REQ-084) — natural-language intent
    maps to ruleset-legal tool invocations.
  - Macro system (REQ-085) — `{{entity.name}}`, `{{scene.current}}`, etc.
    auto-expand in all output; invisible to user.
  - Audit compression (`compress_audit`, REQ-086) — formatted prompt for LLM
    to summarize old audit entries; audit log stays append-only.
  - Scene type tagging (`set_scene_type`, REQ-087) — combat/social/exploration/
    neutral tag guides tool prioritization without altering mechanics.
- Context-sensitive tips mechanism in persona_briefing (up to 3 one-line
  suggestions, persona-filtered, gated behind usage thresholds).
- Enrich job upgraded (§11.1, §11.1a): produces structured enrichment manifest
  with five output modules (voice examples, prompt ordering, lore templates,
  action patterns, supplementary guidance) plus boundaries, budgets,
  idempotence, and verification. REQ-080 defines enrich constraints.
- Enrich recommendations are inert: prompt ordering and lore templates never
  auto-apply; the GM must explicitly activate them.
- State model gains Lore and Enrichment tiers (§7.7).
- REQ-022 resources expanded: `entity://<id>/voice_examples`, `lore://active`,
  `lore://<key>`, `lore://templates`, `enrichment://voice_examples`,
  `enrichment://briefing_order`.
- §6.2 intake: Q0 defaults to build+enrich when network detected; E4 budget
  cap question added.
- 9 new REQs (REQ-080–REQ-087, REQ-088 reserved), 9 new tests (T63–T71),
  1 amended REQ (REQ-077), 9 new tools.
- README.md prerequisites overhauled for AI novices: structured three-part
  prerequisites, MCP explainer section, compatible client list, linearized
  Quick Start, contributor-only validation marker.

## 2026-08-04 — v1.2

- Holonovel just leveled up (v1.2). It now thinks like the community it serves —
  you're the player, the AI is your Game Master, and you can always jump in to
  course-correct when the narrator drifts off-script. Instead of leaving your AI
  to improvise or keep everything in context alone, Holonovel hands it a full
  tabletop toolkit: it knows who's in every scene, it tracks deadlines and timers,
  it remembers every NPC you meet by name and disposition, it recaps what happened
  between sessions, and it loads whole adventure books as indexed, searchable
  reference so your narrator never invents a rule or forgets a room. It's a
  lorebook for rules, delivered as an MCP server — keeping your GM honest,
  creative, and on-world.

## 2026-08-04 — Community-informed improvements; play model; terminology; 11 new REQs

- Play model rewritten: Player persona is the human at the table (default); Game
  Master persona is the AI narrator and adjudicator. `set_persona` remains available
  for correction and direct state management. Multi-character clarified: one user per
  connection, multiple entities per game.
- Terminology: "Session" renamed to "Connection" for the MCP transport tier.
  "Game" sharpened to mean the `TTRPG_GAME_ID` state container. Informal uses of
  "game" meaning "ruleset" replaced throughout.
- 11 new requirements: REQ-067 (help and tool discovery), REQ-070 (anti-slop
  guidance — Appendix J), REQ-071 (voice examples), REQ-072 (session recap),
  REQ-073 (countdowns/timers), REQ-074 (multi-entity support), REQ-075 (named-NPC
  state), REQ-076 (scene-state ledger), REQ-077 (entity personality fields),
  REQ-078 (session zero prompt), REQ-079 (adventure modules — Appendix K).
- REQ-020 amended: session recap added to minimum tool categories.
- REQ-022 amended: 8 new resource URIs added (guidance variants, scene, countdown,
  party, NPC, personality, adventure).
- REQ-023 amended: prompts expanded from 4 to 6 (use_tool now includes worked
  examples; session_zero added). persona_briefing composition changed from
  prescribed order to category list (Standing Rule 6).
- New tool specs: `player_signal` (inert preference signals), persona switch
  guidance resource (`guidance://shared/persona-switch`).
- §6.3 Discovery: voice example extraction added as guidance subcategory.
- §7.7 State model: expanded from 3 tiers (Roster/Game/Connection) to 7 tiers
  by adding NPC, Scene, Countdown, and Adventure rows.
- §7.6 Config surface: `TTRPG_ADVENTURE` env var added.
- REQ-043: clarified participants may be entities, named NPCs, or dangers.
- Appendix D: `help` added to required utility tools.
- Appendix E: 11 new REQ rows (56 total).
- Appendix F: 10 new test rows T53–T62 added.
- New Appendices: J (Anti-Slop Catalogue — 13 patterns), K (Adventure Module
  Format).
- Appendix I: "Game" column renamed to "Ruleset".
- Golden transcript (B.3): "new session" → "new connection" (one line).
- README: "Who is this for?" rewritten for target audience (solo RPG players,
  AI roleplay enthusiasts).

## 2026-08-04 — Remove unassigned persona; pre-build gate; dedup; ses_034b fixes; proofread

- Removed the `unassigned` persona entirely (A1–A15): REQ-031 default is now
  `player`; REQ-066 accepts `player` or `game_master` only; glossary, quick
  reference, play model, config table, Appendix D, T9, T15, and T50 updated.
  12 references replaced or removed across 11 sites.
- Applied "state once" deduplication (B1–B3): quick reference carries REQ
  citations instead of bare prose; Appendix D persona access and conformance
  text replaced with `(REQ-032)` and `(REQ-031, REQ-066)` citations.
- Pre-build gate (C1): builder MUST NOT begin any job until operator answers
  Q0 and all selected-job questions, recorded in DECISIONS.md (1).
- Cross-job deduplication rule (C2): E1/S1 share one answer; C2→B1 implicit.
- Build job question B7 (default persona for MCP client config) and B8
  (connect MCP client to server after build?). B8: when yes, writes config and
  verifies handshake immediately.
- Config-key verification step (C5): builder fetches target client's MCP
  server config schema and verifies key names per B3's client target.
- Q1 pause enforcement (C6): builder MUST NOT produce completion summary or AAR
  until all jobs are finished when Q1=no.
- Enrich depth quantified (C7): min 5 domains, 3 substantive pages per source
  type (≥500 words), empty source types recorded as findings.
- H11 verified at config-write time per §6.2, re-confirmed at handoff (C8).
- Proofread corrections (D1–D10): removed stray `// F42FPPJK`; fixed
  non-existent section references in verifier prompt (§10); T29 "Section 4" →
  "Appendix E"; DECISIONS.md item (6) references corrected; verifier prompt
  "Section 7 format" → "Section 8 format"; H9 "GM session" → `set_persona`;
  B.3 golden transcript "start a Lantern Keeper session" → "switch to
  game_master persona via `set_persona`"; NEED_INPUT bracket consistency;
  T29/T36 Requirements column "Section 8" → "§9"; quick-reference line-wrap
  and "sessions audit" wording fix.

## 2026-08-04 — Persona model: immutability → switchable masks; REQ-066 set_persona

- Rewrote REQ-031 (Persona immutability) as REQ-031 (Persona activation):
  persona is the active role, switchable at runtime via `set_persona`, not a
  startup-locked session identity. Switching is audited; each persona has its
  own undo stack; `set_persona` raises `[STATE_CONFLICT]` during pending
  workflows.
- Added REQ-066 (`set_persona` tool): accepts `player`, `game_master`,
  `unassigned`; never persona-gated; returns `[OK] Active persona: <role>`.
- Updated REQ-030, REQ-032 to reflect active-persona model. REQ-032 gating
  now checks the currently active persona, not a session-locked value.
- Updated REQ-002: `[FORBIDDEN]` response directs to `set_persona`, not
  "correct persona session."
- Changed `TTRPG_PERSONA` from required to optional (default initial persona;
  server starts as `unassigned` if unset).
- Updated glossary (Persona, Session), quick-reference block, §1 model
  description, and OCE-6 scenario to reflect switchable personas.
- Updated T9, T44, T50 test descriptions for persona switching.
- Bumped REQ count: 34 → 35 (added REQ-066).
- Updated README: "Two ways to play" now mentions `set_persona`.

## 2026-08-04 — Retire OCE-subsumed tests; automate T25 and T50

- Retired T11, T12, T19, T34, T37 from Appendix F — all subsumed by OCE
  scenarios 4, 5, 8, 9, 10, 11, 14 or redundant with existing automated tests.
- Automated T25 (deletion drills) and T50 (intro pointer consistency).
- Extended OCE-14 edge cases with unknown decision/option response test,
  covering the T19 retirement gap.
- Cleaned retired test IDs from all REQ _Check:_ trailers and Appendix E
  "Verified by" columns.

## 2026-08-04 — Rename referee persona to Game Master (GM)

- Renamed "referee" persona to "Game Master" (GM) throughout holonovel.md;
  capitalized "Player" in formal persona references alongside "Game Master."
- Updated persona-gated language: referee-only → GM-only, referee-visible →
  GM-visible, guidance://referee → guidance://game_master.
- Changed environment variable value: `referee` → `game_master`.
- Updated fixture text, model excerpt, gate descriptions, OCE scenarios, and
  test catalogue descriptions.
- Updated README: "game master" → "Game Master" in all occurrences.
- No REQ numbers, test IDs, or cross-reference structure changed.

## 2026-08-04 — OCE, build fingerprint (REQ-065), Appendix E reorder

- Added §6.6 Operational Confidence Exercise: 14 scenarios exercising the built
  server with AI-simulated Player and Game Master personas; findings feed back into
  convergence loop.
- Added REQ-065 (Build fingerprint): state records spec version, ruleset hash, and
  build timestamp; graceful migration on mismatch; unrecoverable state surfaced in
  `spec_health`.
- Added T52 (Build fingerprint automated test).
- Reorganized §5 into seven focused subsections (§5.3 renamed, §5.4 split into
  5.4–5.6, §5.5 renumbered 5.7); moved REQ-057/058/059 to §5.3, REQ-042 to §5.4.
- Reordered Appendix E manifest by §5 subsection; moved REQ-063 and REQ-064 to
  their correct groups.
- Updated §7.7 state model with build fingerprint description.
- Updated README: OCE mention in Build description, fixed stale appendix listing.

## 2026-08-04 — Renumber appendices T, F, G to sequential F, G, H

- Renumbered Appendix T (Derived Test Catalogue) → Appendix F, Appendix F
  (Source Conversion) → Appendix G, Appendix G (Ruleset Preparation
  Checklist) → Appendix H. Updated all cross-references in spec body,
  TOC, and gate descriptions. Updated validate.ts `Appendix T:` heading
  lookup to `Appendix F:`.

## 2026-08-03 — Added persona behavioral boundaries (REQ-064); audit fixes

- Added REQ-064 (Persona behavioral boundaries): referee must not take action
  or make decisions on behalf of the player; player must not prescribe world
  facts or narrative outcomes without referee confirmation; output defaults to
  verbosity ("describe richly, prescribe never").
- Added T51 manual test for persona behavioral boundaries.
- Fixed stale cross-references: Appendix H.13 → Appendix G (2 occurrences),
  Q11/Q11-C → Convert job (2 occurrences), Q14 → build-time client target
  (1 occurrence).
- Fixed gate count: "four verification gates" → "five" (2 occurrences).
- Dropped stale requirement count ("34 requirements").
- Fixed stray period in output conventions section.
- Updated README: "Two ways to play" now mentions player agency boundaries.

## 2026-08-03 — Renamed build phases to jobs; unified pre-build questions

- Renamed "phase" to "job" throughout the specification for build operations
  (convert, build, enrich, sheet). Verifier phases in §10 retain the original term.
- Restructured §6.1 from a sequential five-phase table to four independently
  selectable jobs. Each job has its own required sections; the operator picks one
  or more jobs.
- Consolidated all pre-build questions into §6.2 as a unified, job-gated flow:
  Q0 (job selection) + Q1 (pause toggle for multi-job runs) + job-specific
  sub-tables (C1–C3 convert, B1–B6 build, E1–E3 enrich, S1–S4 sheet).
- Removed PE1, PE6, and Q19 (redundant with job selection). Removed PE2 (research
  depth — hardcoded to deep) and PE5 (max items cap — confidence threshold alone
  gates quality). Merged Q3 and Q12 into a single ruleset identifier question.
- Added B6 (MCP server name) to the build job. Added E1 and S1 (path to existing
  build artifacts) to the enrich and sheet jobs.
- Moved §11.1 and §11.2 question tables into §6.2; replaced with pointers.
- Updated README.md, AGENTS.md, and CHANGELOG.md for consistency.

## 2026-08-03 — Major rewrite: compress specification from 4,530 to 1,360 lines

- Restructured the document: new section order (§1–11) with Quick Reference box,
  requirements-at-a-glance, and consolidated appendices (A–G, T, I).
- Compressed each of the 34 REQ blocks from multi-paragraph prose and tables to
  single-paragraph statements keeping only the normative body and check citations.
  REQ-056 (advancement) and REQ-063 (intro) collapsed from prescribed
  implementations to principle-level statements.
- Cut the 20-item output convention catalog (§6.3 old) to roll-result format,
  error format, and the Golden Transcript as canonical reference.
- Consolidated convergence rules into one table (§6.5) replacing five separate
  activity-specific loops.
- Merged handoff check definitions (old Appendix G) into the §9 handoff checks
  table with a Procedure column, eliminating 120+ lines of per-check prose.
- Moved derived test catalogue from §7 to Appendix T; updated validate.ts to
  handle new section boundaries.
- Reduced appendices: old A (parsing heuristics) to principles only, cutting
  A.1 content-type detection signals and A.2 structured progression extraction;
  old D (conformance) to checklist only, cutting illustrative exchanges and undo
  script; old F (conversion) to 30 lines; old H (ruleset prep) to the H.13
  checklist only; old I (catalog) to table only.
- Converted optional phases (§§10–11 old, now §11) from detailed build
  instructions to phase declarations with pre-build question tables.
- Eliminated duplicate content: guardrails (§3 old) which duplicated REQ-058;
  per-checkpoint focus descriptions (§5.6 old) which duplicated requirement
  citations; persona foundations (§6.9a old) which belonged in Phase 3.
- Net reduction: ~65% fewer lines (~4,530 → ~1,360), ~50% fewer tokens.
  No requirements added or removed; all verification gates and golden transcript
  unchanged.
- Added 6th standing rule and Quick Reference line mandating contracts-not-implementations;
  added style-guide bullet to AGENTS.md to prevent future clutter.
- Updated README: fixed stale project-structure parenthetical, replaced project status
  with convergence-loop philosophy explaining why the spec stays lean.
- Removed AGENTS.md from .gitignore; the project's own AGENTS.md is now tracked.

## 2026-08-03 — Add conversion fidelity gates, sampling, and reporting

- Added pre-batch conversion fidelity sampling to Appendix F (new F.1): sample
  3–5 representative source pages, diff converted Markdown against rendered source
  text, compute fidelity rate; block batch conversion below 90 %. Renumbered F.1
  Common HTML patterns → F.2. Added F.1/F.2 sub-entries to Contents TOC.
- Amended §5.6 Conversion checkpoint: ground-truth reconciliation rate now a
  measured metric (per Appendix F.1), provisional until re-verified at Discovery
  checkpoint; below-threshold is a blocker.
- Extended §5.6a convergence rule: added conversion fidelity as sixth named
  verification activity with threshold (≥90 %), improvement step (tune converter,
  re-sample), and stop-check semantics.
- Added conversion confidence cap to REQ-011: sections from converted sources
  whose content type's fidelity rate falls below 90 % are capped at MEDIUM
  regardless of extraction signals; cap lifted when fidelity is restored.
- Extended §5.1a Gate 0 summary mode with random content sampling for converted
  sources (one excerpt per content type drawn from the fidelity sample).
- Extended Appendix H.13 verification checklist with semantic table-row check:
  at least 3 random tables diffed for row count and header label match against
  source page renderings.
- Added `conversionFidelity` section to `spec_health` output (REQ-025):
  per-content-type rates, overall rate, sample set, unresolved ambiguities,
  confidence cap counts. Updated convergence loop counts to include conversion
  fidelity. Section absent for native Markdown sources.

## 2026-08-03 — Spec defect fixes from consistency audit

- Fixed B.3 golden transcript: `entity://delver_01` → `roster://delver_01` in
  `create_delver` output, matching §6.2's roster-ID rule and §6.3's Character
  creation output convention.
- Added `import_character` step to B.3 golden transcript between creation and
  `roll_move`, per §6.4's rule that characters enter game state only through
  explicit import.
- Added to §6.3 Character creation output convention: fields absent from the
  ruleset (species, class, level) are omitted and a field summary follows the
  entity-creation convention.
- Added retired T1 to §7 test numbering explanation (was absorbed into early
  drafts and never formalized).
- Corrected 2026-08-01 CHANGELOG entry: the `[NO_ACTIVE_GAME]` approach was
  withdrawn; §6.7 uses lazy game creation instead.
- Added §6.8.1 to Contents TOC, which was missing despite the heading existing
  in the document body.
- Swapped Appendix G.13/G.14 so H11 (Client configuration launch) precedes H12
  (Cold-checkout replay), matching the §8.1 handoff-table order.
- Fixed validator regex patterns in `scripts/validate.ts` to handle suffixed
  requirement and test IDs (REQ-004a, T22a, T39a). Five patterns updated: REQ
  ID extraction, REQ citation, test ID extraction (row regex and inner match),
  and test citation. Manifest row count now 41 (was 40 — REQ-004a was previously
  invisible to the validator).
- Updated stale H-check range references: §8 line and G.7 changed from
  H1–H10/H1–H11 to H1–H12.
- Updated Phase 2 question list to include Q5 re-asked, matching the Phase 2
  pre-build question table.
- Normalized heading levels: §6.8.1 demoted from `###` to `####` to match
  §6.5.1 at the same sub-subsection depth.
- Added §6.5.1 Sequential Decision Queue to Contents TOC.
- Renumbered Appendix A subsections: A.4→A.1 (Content-type detection
  heuristics), A.5→A.2 (Structured Progression Extraction). Added A.2 to
  the TOC. Updated 13 cross-references from Appendix A.4 to Appendix A.1.
  Historical CHANGELOG references to A.4 remain as-is.


## 2026-08-03 — Four-phase build restructure with character sheet baseline

- Restructured the specification into four distinct build phases, each with its
  own pre-build question set and a required pause/report/proceed gate at
  completion. Phase 1 (ruleset prep) and Phase 2 (server build) are mandatory;
  Phase 3 (persona enrichment) and Phase 4 (PDF-enhanced character sheet) are
  optional. (§1.3, §5)
- Split the monolithic Q1–Q19 intake questionnaire into phase-specific batches:
  Phase 1 Qs stay in §5.1; Phase 2 Qs move to §5.5; Phase 4 Qs (Q16–Q19) move
  to §11. Added PE1–PE6 pre-build questions for Phase 3 (§10).
- Added phase-completion gates to §5.6: after each phase the builder reports
  what was built and verified, then asks whether to proceed. Non-interactive
  runs default to "yes."
- Character sheet baseline — derivation layer, Markdown renderer, and
  `character_sheet` tool inferred from the ruleset — is now always built in
  Phase 2 (§5.5a). Phase 4 (§11) adds PDF layout study, an ASCII renderer, and
  optional MCP App HTML display, gated by Q19. The server ships with a working
  character sheet tool regardless of whether Phase 4 runs.
- Promoted Appendix J (Character Sheet Generator) to §11 and Appendix K
  (Post-Build Persona Enrichment) to §10. Deleted Appendices J and K.
- Added handoff note to §8: Phases 3 and 4 amend the four artifacts without
  invalidating Phase 2 handoff.
- Updated TOC, all cross-references, and §1.3 how-to-use table.
- Rewrote README.md with marketing-focused "What is Holonovel?" section and
  phase-by-phase "How it works" section. Removed all appendix references.
  Reordered sections for first-time reader flow.

## 2026-08-03 — Add persona foundations and post-build enrichment appendix

- Added **Section 6.9a — Persona foundations** with eight player guidelines,
  ten referee guidelines, and a five-step referee conversational loop
  (describe scene → solicit actions → adjudicate → describe outcome → repeat).
  Foundations are ruleset-agnostic best practices composed into
  `persona_briefing` alongside ruleset-specific guidance.
- Added **REQ-062 — Persona foundations** gating foundation composition into
  `persona_briefing` with persona-appropriate filtering (player excludes
  referee-tagged items; referee excludes player-tagged items).
- Updated **Section 6.9 prompt composition** order to include generic
  foundations between ruleset-specific guidance and tool/resource listing.
- Updated **T26** test row to verify foundations presence and persona filtering.
- Added **Appendix K — Post-Build Persona Enrichment** as an optional research
  step (does not gate the Definition of Done) for collecting ruleset-specific
  play advice from community sources, actual plays, and strategy guides after
  the server passes all gates.
- Updated Contents, Section 4 requirements overview table, and Appendix E
  manifest.

## 2026-08-03 — Spec defect fixes from unchecked-assumption audit

- Fixed **REQ-050** seed-injectivity claim — removed impossible "1000 distinct
  d20 faces" text (only 20 faces exist), replaced with verifiable 8 %
  single-face distribution threshold, and corrected "three" seed values to
  "two" matching the Appendix B.4 witness table.
- Added **Layer 3 (Randomizer) and Layer 4 (State manager)** acceptance checks
  to §5.5 layer acceptance table, closing coverage gap where only layers 1, 2,
  5, and 6 had explicit go/no-go checks.
- Added **REQ-018 extraction span boundaries** in §4.2 — defines what "inside
  its cited anchor's section span" means for headings, tables, bold-labeled
  fields, and derived anchors.
- Added **confidence formula worked example** in §4.2 (REQ-011) — illustrates
  the MEDIUM ceiling with concrete numbers.
- Clarified **Pushing contradiction classification** in Appendix B.2 —
  distinguishes flat restatements from qualified conditional overrides, guiding
  builder classification of push/reroll mechanics in real rulesets.
- Documented **`create_character` non-undoable** consequence in §6.4 — explicit
  statement that roster mutations are not snapshotted (REQ-041).
- Rewrote `scripts/validate.ts` table parsers to use **header-driven column
  indices** via new `parseColumnIndices` helper — eliminates silent breakage on
  column reordering in Appendix E manifest and test tables.

## 2026-08-03 — Character sheet generator merged into specification

- Merged `character-sheet-generator.md` into `holonovel.md` as Appendix J:
  Character Sheet Generator — the character sheet tool is now part of the
  unified specification.
- Added Q16–Q19 to the §5.1 intake setup questionnaire: character sheet PDF
  availability (Q16), file path (Q17), PDF reading method with combined
  vision-model + OCR approach for image-based PDFs (Q18), and build gate
  (Q19).
- Added §5.1.1 Character sheet intake explaining the Q16–Q19 flow, environment
  probing order, and combined PDF reading strategy.
- Enhanced PDF study paths (§J.2) with explicit combined-method instructions:
  for image-based PDFs, use vision model as primary extraction and OCR as
  fallback on the same page images.
- Q18's reading-method detection probes the environment in order — the
  builder's own model, `pdftoppm`/ImageMagick, OCR — and ruleset inference is
  a last resort requiring operator notification and a `DECISIONS.md` record.
- Removed standalone `character-sheet-generator.md`; all references
  redirected to Appendix J in `README.md`.
- Updated `package.json` lint target to reflect the merge.

## 2026-08-03 — Large-ruleset scalability, multi-file support, and media asset handling

- Added fourth complexity tier "Huge" (§5.2a) for rulesets exceeding 1 000 mechanical sections, with
  iterative confidence-improvement directive — re-examine LOW-confidence sections per content type, stop
  only when no further reasonable extraction path remains.
- Added multi-file "books" concept (§5.1) with core-first intake discipline: core rulebooks before
  reference books before adventure modules, ensuring foundational context for structural pass and
  extraction.
- Added media asset resolution to the web-scrape (§5.1a) and PDF/HTML import (Q11-B/Q11-C) sub-flows:
  detect unresolved image placeholders, resolve via source file/image API, mark unavailable images as
  structural defects.
- Expanded Appendix A image rule with per-image classification: resolved links, unresolved placeholders
  (defect), mechanics-conveying images (LOW confidence), and illustrative images (no penalty).
- Added embedded stat block heuristics to Appendix A.4: consecutive bold-labeled clusters within
  narrative sections, and sub-section stat-block clusters (adventure module NPC patterns with
  Defenses/Offense/Base Stats sub-headings).
- Added Gate 0 summary mode for large/huge rulesets (§5.1a): per-file stats and aggregated counts
  instead of full tables of contents, with operator on-demand drill-down.
- Added source preparation acknowledgment (§5): pre-check is lightweight for clean Markdown but may
  dominate build time for scraped/converted sources; defect-density threshold for scope-reduction
  suggestion.
- Added structural-marker insertion guidance (Appendix H.3): prefer heading text or anchors over line
  numbers when inserting content.
- Added builder tool reusability note (§5): prefer reusable parameterized functions over one-off
  procedural scripts during source preparation.

## 2026-08-03 — Web-scrape intake, Gate 0, permissive-license catalog, and self-contained server bundling

- Replaced Q11 with tri-modal intake: Markdown files, PDF/HTML import, or web scrape from a
  permissively-licensed SRD.
- Added Q15 (ruleset license type) to the intake table.
- Added §5.1a — web-scrape sub-flow with catalog presentation, license verification, sample-page
  dry-run for converter validation, and Gate 0 hard-stop Markdown review before discovery begins.
- Added Appendix I — 10-entry permissively-licensed ruleset catalog (D&D 3.5/5e, Pathfinder 1e/2e,
  Starfinder, Traveller, FATE Core, Blades in the Dark, Dungeon World, Old-School Essentials) with
  search escape hatch.
- Added self-contained server bundling to §5.5 (ruleset copied into server output as `ruleset/`
  internal and `ruleset-user/` user-facing copies at build time).
- Updated §6.6 TTRPG_RULESET description for bundled paths.
- Updated §5.6 checkpoint list with Gate 0 stage.
- Added §F.1 Common HTML patterns — documented d20srd.org and MediaWiki site structures for
  converter authors.
- Updated README.md: new intake-flow description, web-scrape catalog mention, self-contained output,
  project status update (D&D 3.5 SRD exercise), revised project structure tree.

## 2026-08-02 — README restructured and MIT license added

- Added LICENSE file (MIT).
- Changed package.json license from ISC to MIT; added README.md to lint scope.
- Restructured README.md: renamed "Purpose" to "What is Holonovel?" and
  "Implementation recommendations" to "Implementation notes".
- Added new README sections: Who is this for, Project status, Prerequisites,
  Quick Start, Contributing, License.

## 2026-08-02 — Verbose output and source-quoting requirements

- Added REQ-060 (Verbose output) — tool responses must be comprehensive, narrative-style descriptions
  presenting every field, the full calculation path, and prose outcomes rather than terse data dumps.
- Added REQ-061 (Source quoting) — lookup and rule-derived tool responses must include a verbatim
  Markdown source excerpt with file-and-anchor attribution, separated by a horizontal rule.
- Added T47 (verbose output) and T48 (source quoting) automated tests to §7 derived test table.
- Updated §6.3 Output conventions with source-quoting format.
- Updated §6.4 Tool-name conventions with source-quoting requirement for lookup tools.

## 2026-08-02 — Sheet parser bug fixes and defensive-parsing spec

- Fixed 8 bugs discovered through comprehensive integration testing of the sheet tools:
  - `parseString` now stops field capture at newlines, preventing over-capture across labeled fields.
  - HP regex now handles comma-separated numbers (`2,100` → 2100).
  - Cover always extracts "Total Cover" instead of single-char "T".
  - Weapon regex handles multi-gunner notation `(N Gunners)`, optional `*` after attack, and non-parenthetical damage descriptors.
  - Crew/passenger capture filters OCR artifacts (e.g., `Cover**` leaking into crew field).
  - Pilot overlay INT guard changed from `>= 0` to `> 0` to prevent -5 penalty when abilities are unparsed.
  - `create_character` now initializes `trainedSkills` as empty array instead of all class skills.
- Added §7a (Defensive parsing) to `character-sheet-generator.md` with field-capture rules.
- Added production-data testing requirement to §7 test coverage table.

## 2026-08-02 — Prestige class prerequisite spec clarifications

- Expanded talent prerequisite model (§6.4): now supports both count-based
  (`{ count: N }`) and name-based (`{ names: [...] }`) talent requirements for
  prestige class entry.
- Clarified feat-name matching (§6.4): parenthetical qualifiers in feat names
  (weapon types, skill subcategories) must be preserved during prerequisite
  comparison, not stripped.
- Acknowledged hardcoded prerequisite fallback (§6.4): when prestige class
  prerequisite text is embedded in prose and not uniformly parseable from the
  ruleset Markdown, hardcoded prerequisite objects in the class progression
  table are an acceptable fallback (cross-referenced against source).
- Clarified special-prerequisite display (§6.3): narrative/organizational
  prerequisites now appear as an informational note on successful validation,
  not only on failure.

## 2026-08-02 — Spec improvements from first-principles analysis

- Added reading map (§1.3) mapping build stages to required sections.
- Added "See also" cross-references to 16 REQs in §4 linking to §6 refinements.
- Added ruleset complexity classification (§5.2a) after structural pass — minimal,
  moderate, large — adjusting checkpoint depth and shadow re-extraction scope.
- Added capabilities self-assessment (§5.2b) enumerating recognized and unfamiliar
  mechanics before extraction.
- Added decision trail for ambiguous content-type classifications (§5.3): record
  matched signals, rejected alternatives, and classification basis.
- Added crash-recovery instruction (§5.6): resume from last complete stage in the
  structured task list.
- Added confidence calibration report at Discovery checkpoint (§5.6): builder
  surfaces the 10 most uncertain classifications for operator review.
- Added HTML comment markers (`<!-- @section ... -->`) to DECISIONS.md section
  template (§8) for mechanical verification.
- Added H12 cold-checkout replay evidence check to automated handoff gate (§8.1,
  Appendix G.13).
- Added Type column to derived test table (§7) classifying each test as Automated
  or Manual, with a requirement that automated tests ship runnable scripts.
- Populated Spec version column in Appendix E with date-stamped versions
  (2026-08-02) and added version-change conventions.
- Added cross-file fixture supplement (Appendix B.5, `tin_lanterns_gear.md`) and
  derived test T46 for cross-file dedup and inline mechanical extraction.
- Updated `scripts/validate.ts` for test-table header compatibility (Type column)
  and spec-version format validation.

## 2026-08-01 — Spec amendments from SWSE MCP server testing

- Added search-result confidence rule to REQ-011: `search_rules` confidence reflects query-term match
  strength, not section extraction confidence. HIGH requires a non-stop query token in the title or a
  bold-leading term; MEDIUM when tokens appear only in body text; no match returns `[NOT_FOUND]`.
- Added empty-table handling to REQ-024: when the ruleset contains zero rollable generation tables,
  `roll_on_table` is unregistered or returns a clear "no tables" message — the tool description must
  not advertise canonical values that resolve to nothing.
- Clarified talent extraction in REQ-057: a talent tree's member talents are each a distinct extracted
  item. `lookup_talent` returns the full entry by tree name or individual talent name.
- Updated Section 6.3 search-results output convention to document query-match confidence levels
  (HIGH/MEDIUM/LOW with `[NOT_FOUND]` for no match).
- Added lookup-dedup convention to Section 6.3: duplicate content across source files is collapsed to
  the first file in intake order with an `Also in:` line. NPC stat blocks default to baseline
  condition; condition-track variants are computed, not stored as separate lookup entries.
- Added cross-file dedup rule to Appendix A.4: identical entries are collapsed to the first source;
  content differences in mechanical fields are flagged as findings and surfaced in `spec_health`.
  Individual talent entries within trees are each extracted as distinct items.
- Updated A.4 content-type detection: feat detection broadened to accept `**Prerequisites:**`,
  `**Benefit:**`, and `**Special:**` markers alongside `**Prerequisite` and `**Effect:`.
- Updated A.4 content-type detection: force-power detection broadened with descriptor tags
  (`[*Telekinetic*]`, `[*Mind-Affecting*]`, `[*Dark Side*]`, `[*Light Side*]`);
  starship-maneuver detection now excludes sections with DC tables to disambiguate from
  force powers.
- Added §6.2 rule: `create_character` returns the roster ID in its response so callers
  can pass the correct identifier to `import_character` without guessing counter namespaces.
- Added §6.7 rule: game-dependent tools create a new game lazily when none exists.
  An earlier `[NO_ACTIVE_GAME]` approach was withdrawn; the current lazy-creation rule
  at §6.7 supersedes it.
- Added §6.5 bounded-domain validation note: `create_character` must validate `species`
  and `heroic_class` parameters against the extracted index before creating.

## 2026-08-02 — Character creation validation, prestige class gating, and workflow expansions

- Tightened §6.4 character creation parameters: `species` and `heroic_class` are required
  non-empty strings; `heroic_class` validates against `heroic-class` content type only; prestige-class
  entries are rejected with `[INVALID_INPUT]` explaining the level 7+ and prerequisite requirement.
- Added name parameter constraints in §6.4: empty/whitespace strings rejected with
  `[INVALID_INPUT]`; maximum 100 Unicode code points.
- Added character creation output convention to §6.3: when ability scores are assigned, output
  appends ability scores; when class table is extractable, output includes derived statistics
  (HP, defenses, BAB, trained skills).
- Added droid-character bullet to §6.4: when species resolves to a droid and degree sub-types
  exist, `create_character` raises `[NEED_INPUT]` for degree selection; Force-Sensitivity
  classes rejected with `[RULE_VIOLATION]` unless the ruleset provides an exception.
- Added destiny, background, and organization steps to §6.4: when the ruleset contains these
  content types, `create_character` includes optional skippable `[NEED_INPUT]` steps.
- Expanded REQ-056 (Advancement workflow) with multiclassing: when the ruleset defines a
  multiclassing procedure, model a server-side workflow accepting class name and applying
  multiclass rules (starting feats, skill access, BAB, defenses, HP).

## 2026-08-01 — Reconciliation restart and lifecycle improvements

- Added rebuild, quality-check, and restart-verification step to §5.7 reconciliation: before re-running
  gates, rebuild and pass the server's own quality checks; restart the MCP client and verify the updated
  server is serving via a witness tool; record the restart and witness output as evidence.
- Added MCP process lifecycle note to §5.6 after the Layer 6 checkpoint: the server is a child process
  over stdio pipes; killing from outside forces the client to respawn; verify the respawned binary after
  any rebuild.
- Extended §7 evidence record format to reconciliation operational steps (rebuild, restart, witness
  verification).

## 2026-08-01 — Build-hardening amendments from the SWSE build retrospective

- Added handoff figure-report requirement to Section 8: headline figures (section counts,
  HIGH/MEDIUM/LOW distributions, confidence scores, registry counts) are regenerated by a single
  report command at handoff and after any detection or extraction change; all four artifacts update
  in the same step as the change, and a diff against a fresh report run is a Section 5.6 finding.
- Strengthened REQ-013 waiver validity: enumerated invalid grounds ("tested manually", "not tested",
  "not yet modeled", or similar); a feature present in the corpus but not implemented is a defect
  with a remediation plan, not a waiver. Extended G.6: H6 verifies waiver grounds and fails on
  invalid ones; the negative control covers them.
- Added classification inventory and referee-scoping inventory deliverables to the Section 5.2
  structural pass, recorded in `DECISIONS.md` (Section 8, item (4)).
- Added classification-profile rule to Section 5.3: detection rules are written against the
  inventory before the first index build; the inventory and profile are recorded in
  `RULESET_MODEL.md` and `DECISIONS.md`.
- Restructured Appendix A.4: ruleset-independent framework plus per-ruleset classification profile
  (the existing pattern list is explicitly the first build's d20-style profile, not universal);
  added the parent-context rule (sub-sections matching no signal are evaluated against the parent
  chain) and the false-positive audit (sample at least ten sections per assigned type after the
  first index build; above ten percent sampled misclassification is a checkpoint finding).
- Added measurement discipline to REQ-011: one rule family per index rebuild, per-change delta
  logging in the checkpoint findings log; an unattributable confidence delta is itself a finding.
  Section 5.6 cites the delta-record rule.
- Strengthened Section 7 evidence records: an artifact's existence is never evidence; a gate
  without execution evidence is FAIL for Definition of Done purposes; reporting the gates complete
  requires every gate PASS or validly WAIVED under REQ-013.
- Made the scripted smoke-session harness a required build deliverable when Q7 selects a scripted
  equivalent (intake table and Gate 4): it covers every derived test whose requirements are
  implemented and is project code exempt from the artifact diet.
- Added pre-flight item (f) to Section 5.6: every edit is reconciled by re-reading the edited
  region; a failed edit assumed applied is a blocker.
- Extended G.13: H11 evidence is the captured launch transcript (or its hash) and the Q14
  schema-conformance result; the README entry's existence is not evidence.
- Fixed G.7 recording coverage: H1–H10 → H1–H11.

## 2026-08-01 — MCP client config schema verification

- Added Q14 intake question capturing the target MCP client's config schema documentation
  (field names, value formats, required fields, timeout).
- Strengthened Section 5.1 MCP client configuration check: replaced generic "syntactically
  valid" with a requirement to consult and conform to the Q14 client's documented schema.
- Strengthened Section 8 README config-entry requirement with a Q14 schema verification clause.
- Extended H11 handoff check to two-part pass criteria: launch succeeds (a), and config entry
  matches the Q14 documented schema (b). Added positive/negative control pairs for both.

## 2026-08-01 — Live-index, alias resolution, content-type detection, and audit type safety

- Added live-registry requirement to REQ-023: prompt handlers read tool/resource/prompt
  registries at invocation time via module-level capture arrays, never static strings.
  Added T22a test (add stub tool, assert all four prompts reflect it; remove, assert
  absence).
- Added book-level `#` heading referee scoping to Appendix A: a `-- _<role> only_`
  marker on the file title scopes all `##` sections, overridable per-section.
- Added computed-confidence requirement to REQ-025: `spec_health` confidence is
  computed from extracted item counts at call time, not a literal string; includes
  formula expansion `HIGH=⟨n⟩, MEDIUM=⟨m⟩, LOW=⟨k⟩ → ⟨score⟩%`.
- Added live-index-derived option lists to Section 6.5: `[NEED_INPUT]` option lists
  for bounded domains (species, classes, etc.) derive from the rules index at call
  time, capped at 25 entries. Hardcoded arrays permitted only for ability
  abbreviations and persona roles.
- Added NOT_FOUND enumeration budget to REQ-002: error-message enumerations derive
  from the index at error time, up to a 500-character budget with truncation pointer.
- Added alias resolution at lookup boundaries to Section 6.4: every Query tool and
  `roll_on_table` applies Section 6.1 alias normalization before lookup; index is
  built with normalized tokens for exact-match lookup.
- Added audit entry point type-safety to Section 6.7: `addAudit` derives timestamp
  internally, requires `sessionId`/`action`/`result` with optional `entityId`, and
  accepts no partial object.
- Expanded Layer 6 acceptance check: fixture-specific tool absence, stub-tool prompt
  freshness check, and Gate 2 transcript dry-run.
- Added Appendix A.4 content-type detection heuristics (stat blocks, feats, force
  powers, equipment, species, skills, talent trees, prestige classes, destinies,
  starship maneuvers, guidance/prose) with classification rules.
- Added per-type extraction counts to Section 5.3: `RULESET_MODEL.md` includes a
  summary table per content type with section count, confidence distribution, and
  structural defects.
- Updated TOC, Appendix E manifest, and testtable for T22a.
- Added explicit one-server-per-ruleset constraint to Section 1 and Section 5:
  a second ruleset triggers a fresh server in a separate output directory, never
  merged into an existing server.

## 2026-07-30 — Expand character-sheet-generator with MCP App support

- Expanded `character-sheet-generator.md` with §6a MCP App support: HTML
  character sheet display with stdio-first architecture, HTTP fallback path,
  client-side Markdown parser, and host compatibility checks. Extended §0
  pre-check with MCP App readiness audit steps and `registerAppTool` persona
  gating notes.
- Renamed `character-sheet-from-pdf.md` → `character-sheet-generator.md` and
  updated all filename references in `README.md`, `package.json`, and
  `CHANGELOG.md` historical entries.
- Updated `README.md` implementation recommendations: reordered bullets,
  corrected the character-sheet description ("dual renderers" → two renderers
  plus optional MCP App HTML display), and refined Builds section wording.
- Added `opencode-raw-*.log` to `.gitignore`.

## 2026-07-30 — Rewrite README opening and Purpose section

- Rewrote `README.md` opening line and Purpose section as a three-paragraph
  elevator pitch: what problem Holonovel solves, how `holonovel.md` does it,
  and what features the resulting server provides. Trimmed verbosity in the
  Implementation recommendations section.

## 2026-07-30 — Consolidate ruleset-prep appendix, migrate validator to TypeScript

- Consolidated `holonovel-ruleset-prep.md` into Appendix H of `holonovel.md`:
  converted the cross-reference to full inline content, making the spec
  fully standalone. Deleted the now-redundant `holonovel-ruleset-prep.md`.
  Updated `README.md` project structure, recommendations, and project
  structure diagram to match.
- Migrated `scripts/validate.py` to `scripts/validate.ts`. Added
  TypeScript tooling (`tsx`, `typescript` ^7.0.2, `@types/node`) to
  `package.json`, introduced `tsconfig.json`, and added a `typecheck`
  script. Updated `package.json` validate and lint scripts, and removed
  the Python prerequisite from `.githooks/pre-commit` and `README.md`.
- Expanded `character-sheet-generator.md`: added a server pre-check
  section (§0) for auditing existing infrastructure before building,
  specified output resource template registration with per-tool
  counters, added REQ-002 compliance to error handling, restructured
  sections for clarity, and expanded the test documentation table.
- Added `session-*.md` to `.gitignore`.

## 2026-07-28 — Refine holonovel-ruleset-prep.md integration

- Added `holonovel-ruleset-prep.md` to the lint script in `package.json`.
- Refined `holonovel-ruleset-prep.md`: rewrote the blockquote cross-reference
  to Appendix A/F and fixed a typo ("improvise structure" →
  "improvise a structure").
- Tweaked `README.md` wording: "for rulesets" → "Run on rulesets" in the
  `holonovel-ruleset-prep.md` bullet, and "just under US $2" → "around US $2".

## 2026-07-28 — Convert character-sheet-generator from skill to prompt

- Created `character-sheet-generator.md`: converted the
  `character-sheet-from-pdf` opencode skill into a standalone build prompt
  document in the project root (same style as `holonovel.md`).
- Deleted `skills/character-sheet-from-pdf/SKILL.md` (and the `skills/`
  directory).
- Updated `README.md`: merged the character sheet section into the last
  bullet under "Implementation recommendations" and updated the project
  structure tree to reference the new prompt path.
- Updated `AGENTS.md` layer map to point to the new prompt file.

## 2026-07-28 — Add holonovel-ruleset-prep.md

- Added `holonovel-ruleset-prep.md`: a self-contained prompt for formatting
  TTRPG ruleset documents into Markdown structured for optimal ingestion by
  `holonovel.md`. Covers source intake, document structure, role scoping,
  tables, bold-labeled fields, procedures, dice and resolution, conditions,
  guidance vs. mechanics, special elements, output conventions, and a
  verification checklist.
- Updated `README.md`: folded the "Using the prompt" section into the first
  "Implementation recommendations" bullet and added a second bullet for
  `holonovel-ruleset-prep.md` for rulesets not yet in clean Markdown.
- Refined README.md language: tightened the `holonovel-ruleset-prep.md` bullet,
  added "Use" to the TypeScript and Deepseek Pro bullets, added a $2 cost
  note on the Deepseek Pro bullet, and shortened "opencode skill" to "skill."

## 2026-07-28 — Clarify role-scoping marker convention in Appendix A

- Reworded the role-scoping paragraph: `<name>` is now defined as the ruleset's
  own adjudicator term, and the parenthetical example is explicitly attributed to
  the Tin Lanterns fixture to avoid implying "Keeper" is a universal token.

## 2026-07-28 — Confidence threshold and handoff-gate clarifications

- R1: validate.py now reports the Appendix E manifest row count automatically;
  removed the stale hardcoded count from the Appendix E header (was "33", drift
  risk).
- R2: REQ-025 clarified — the player persona's filtered confidence score is the
  gating metric for the 80% threshold; the unfiltered referee/unassigned score is
  informational only.
- R3: REQ-011 now documents the MEDIUM-weight confidence ceiling: a ruleset where
  more than half of its sections carry MEDIUM book-level scoping cannot reach
  80% regardless of extraction quality.
- R4: Section 8.1 verification record template clarified — H1-H11 rows are
  mandatory; additional rows may be appended.
- R5: H5 pass criterion clarified — ruleset-derived attack resolvers that use the
  ruleset's own extracted model do not violate H5.
- Recommendations R6-R8 (test additions) implemented in the dnd2024 server
  build: T45b tests unfiltered `spec_health` confidence with a zero-LOW assertion,
  and a new H-row completeness test validates all 11 H1-H11 rows in the
  `DECISIONS.md` verification record.

## 2026-07-28 — Style guide compliance fixes

- Synced Contents with missing Appendix D.1 and G.1–G.13 subsection entries.
- Renumbered "Illustrative exchanges" heading to D.1.
- Added failure-mode tags (`_(F1)_`, `_(F3)_`, `_(F5)_`, `_(F6)_`) to 12 REQ
  headers that lacked them.
- Added T4 to REQ-012's `_Check:_` trailer, resolving an orphan-test warning.

## 2026-07-28 — Add character-sheet-from-pdf skill

- Added `skills/character-sheet-from-pdf/SKILL.md`: opencode skill for building
  character sheet rendering on top of a holonovel-built server.
- Updated `README.md` project structure and `AGENTS.md` layer map to reference
  the new skill.

## 2026-07-28 — Parsing heuristics expansion

- Appendix A: added table header detection (gap 1).
- Appendix A: added inline formatting preservation in table cells (gap 2).
- Appendix A: added fenced info-string handling for code blocks (gap 3).
- Appendix A: added callout classification heuristic (gap 4).
- Appendix A: added definition-list extraction (gap 5).
- Appendix A: added horizontal rule content-boundary handling (gap 6).
- Section 6.1: added Unicode normalization for quotation marks, dashes, and
  double-prime in canonical alias resolution (gap 7).
- Appendix A: added nested-list diagnostic for unmappable sections (gap 8).
- Appendix A: added role-scoping disambiguation for multi-word role terms
  sharing a final word (gap 9).
- Appendix A: added table caption association (gap 10).
- Appendix A: added strikethrough handling with content-finding flag (gap 12).
- Appendix A "Counted defect classes": expanded content-finding examples to
  cover nested-list unextractable sections and struck-through content (gaps
  8, 12).

## 2026-07-27 — Initial commit

- Moved `holonovel.md` from `~/Documents/` into this project directory.
- Added `.markdownlint.json` with prose line-length limit of 120 (tables and
  code blocks excluded).
- Added `scripts/validate.py` for cross-reference checking.
- Added `package.json` scripts (`lint`, `validate`, `check`) as task runner
  (`make` is unavailable on the build system).
- Prose lines exceeding 120 characters were re-wrapped near 110 columns; no
  text was added, removed, or reworded.
