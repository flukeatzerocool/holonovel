# AGENTS.md

## Project overview

This repository holds the **Holonovel specification** — a self-contained
build specification for a narrative simulation engine whose reference adapter is
an MCP server that serves tabletop RPG rulesets from Markdown sources. The
canonical document is `holonovel.md`. This is a specification document, not an
implementation.

## Spec Kit phased model

The specification follows the Spec Kit phased-artifact model: **constitution**
(§4 Standing Rules), **specify** (`spec/` sources), **plan** and **tasks**
(per-increment artifacts under `plans/`), **implement** (§6 Build Process), and
**converge** (§6.5/§6.7). The house executable-spec conventions (gates,
traceability, golden transcript) are the quality checklist layer.

## Layer map

```
holonovel.md             Assembled specification (generated from spec/, committed)
spec/                    Source files — edit here, not holonovel.md directly
  ├── 01-foundations.md  Reading guide, mission, failure modes
  ├── 01a-constitution.md §4 standing rules and terminology
  ├── 02-requirements.md §5 requirements (the normative core)
  ├── 03-build.md        §6 build process (includes Prepare: phase-loading hints)
  ├── 04-runtime.md      §7 runtime conventions
  ├── 05-verification.md §8 verification workflows
  ├── 06-artifacts.md    §9 artifacts and handoff
  ├── 07-independent.md  §10 independent verification
  ├── 08-synthesis.md    §11 optional workflows (Synthesis)
  ├── appendices-reference.md  # Appendices heading + A, D–M, O–S, T (reference material)
  ├── appendices-fixtures.md   B, C, N, W–Z (golden, injection, complex, world, social fixtures)
  ├── appendices-licenses.md   U (content licenses)
  ├── appendices-runbooks.md   V (workflow runbooks)
  └── build-phase-map.md Build-phase-to-file dependency table (per-phase loading)
```

File numbering follows canonical load order, not section number
(e.g., `03-build.md` = third file loaded, contains §6).
README.md               Project orientation; see HTML comment at top for
                          README design conventions
docs/engine-contract.md Non-normative engine contract (state authority, turns,
                          determinism, event stream, save format, adapter seam)
docs/workflow-cadence.md  Per-session, weekly, and monthly workflow ritual
docs/publish-pipeline.md  Publication failure ledger: symptom, fix, guard, recovery
docs/plans/               Tracked historical increment archive (plan/tasks/AAR)
.holonovel-state/plans/   Local increment store for new records (git-ignored)
CHANGELOG.md            Revision history (date-headed, bulleted)
AGENTS.md               This file — AI maintainer orientation
package.json            Task runner (lint, validate, typecheck)
.markdownlint.json      Lint rules (120-char prose, ATX headings)
tsconfig.json           TypeScript configuration
scripts/validate.ts     Cross-reference checker with --traceability flag
                          (REQ citations, test IDs, TOC sync, heading separators,
                          block shape, traceability matrix, coverage completeness,
                          phase-map consistency; REQ-family _Check: coverage;
                          REQ-body content scan; ambiguity and assumption audits
                          merged here)
scripts/fmea.ts               REQ-level failure mode and effects skeleton
scripts/graph-deps.ts         REQ dependency graph (DOT/Graphviz output)
scripts/lib/parse-spec.ts     Shared parsers (readSpec, extractReqBodies, extractReqHeaders)
scripts/lib/parse-readme.ts   README structural parsers (headings, links, blockquotes)
scripts/lib/hash.ts           Shared SHA-256 helpers (sha256, hashFile)
scripts/convert-source.ts     Generic Convert entry point: PDF probe, annotate, and
                          fidelity subcommands (REQ-670)
scripts/lib/convert-pdf.ts    Shared PDF probe/annotate/fidelity helpers, Appendix G.5
                          record validation, and DECISIONS fallback parser (REQ-670)
scripts/test-convert-tooling.ts  Self-tests for the Convert PDF tooling (T825)
scripts/lib/walk.ts           Shared recursive file walker (walkFiles, walkTsFiles)
scripts/lib/similarity.ts     Shared tokenize + Jaccard for near-duplicate checks
scripts/lib/script-discipline.ts Pure script-discipline detectors (contentIssues, shellIssues)
scripts/lib/script-quality.ts Pure script-quality detectors (duplicate helpers, REQ-header predicate)
scripts/lib/phase-map-hash.ts Build-phase-map content hash (REQ-278)
scripts/lib/roadmap.ts        Shared ROADMAP.md section parser (gate view and export view)
scripts/check-script-quality.ts Script quality gate: reachability (C1) plus duplicate-helper
                          (C2), repeated-parse (C3), and parser-bypass (C4) — all gated
scripts/lib/derived-surfaces.ts  Pure Files-expected derived-surface rules
scripts/check-plan-blast-radius.ts  Gate a plan's Files expected against generated
                          surfaces and anchor libraries
scripts/test-plan-blast-radius.ts  Self-tests for the plan blast-radius checker
scripts/test-script-tooling.ts Self-tests for the discipline and quality detectors
scripts/check-roadmap.ts      Roadmap admission-rule gate: scheduled work only, plus
                           the `## Non-goals` pointer resolving to DECISIONS.md
scripts/roadmap-export.ts     Roadmap JSON export for the board importer (schema 1)
scripts/test-roadmap-export.ts Self-tests for the shared parser, export, and hash stability
scripts/validate-readme.ts    README guardrail (structure, voice, links, comparison table)
scripts/detect-near-dupes.ts   Near-duplicate paragraph detector
scripts/check-traceability.ts  DECISIONS.md traceability drift check (Deferred/Waived
                           entries cross-referenced against registered tools/resources)
scripts/check-req-index.ts     Verify or regenerate the DECISIONS.md §9(3) requirement index
                           from Appendix E and each REQ's `_Check:` citation (T29)
scripts/lib/req-index.ts       Pure requirement-index builder, renderer, and marker checks
scripts/update-server.ts  Fingerprint-scoped Update workflow invoker (§6.7)
scripts/update.ts         Unified Update entry point: rebuilds stale packages through
                          their recorded emitters and migrates stale user data (REQ-395c)
scripts/lib/ruleset-registry.ts  Shared source-registry schema/load/save, installed-package
                          scan, staleness predicate, and emitter resolution (REQ-421)
scripts/loop-audit.ts     Measures the session and publication loops; writes
                          spec/audit/loop-audit.md; --check is a trailing-window gate
scripts/check-loop-artifacts.ts  Gate: docs/plans increments carry plan/tasks/AAR
                          and a LOOP terminal token
scripts/session-close.ts  Close a session: derive the subject from the CHANGELOG
                          heading, check the AAR, run fast gates, commit
scripts/lib/loop-artifacts.ts   Shared increment discovery/validation
scripts/lib/gate-manifest.ts    The single gate manifest (runner, doc table, cost)
scripts/lib/gate-run-manifest.ts  Run manifest keyed on tree + content hash; the
                          hooks read it instead of environment markers
scripts/lib/hook-events.ts      Local hook invocation log for the loop audit
scripts/gate-cost-report.ts     Per-gate cost and automatic retirement candidates
scripts/weekly.ts         Weekly sweep: full gate, pipeline harness, loop audit,
                          gate cost, advisory upstream-pins step, registers,
                          markers → spec/audit/weekly-<date>.md
scripts/lib/upstream-pins.ts  Pure upstream pin register parser and due-date check
scripts/check-upstream-pins.ts  Gate: upstream pin register schema and COF pin-table parse
scripts/check-gate-table.ts     Gate: AGENTS.md gate table equals the manifest
scripts/test-push-pipeline.ts   Hermetic publication-pipeline harness (scratch
                          repo, bare remote, deploy clone)
scripts/publish/preflight.ts    Publication preconditions, before any file write
scripts/publish/steps.ts        Ordered, resumable publication step registry
scripts/publish/run.ts          Pipeline driver (--from/--only/--stage/--resume)
holonovel/scripts/generate-world-provider.ts  Emit the world-model provider
                          document from schema constants (REQ-200, REQ-202a);
                          `--check` is a freshness gate
holonovel/scripts/test-world-provider.ts      Gate the `world://kinds` payload
                          (kinds, property contracts, parser catalog)
scripts/lib/package-manifest.ts  Pure published-package manifest assertions (REQ-614)
scripts/check-package-manifest.ts  Static package-manifest gate (REQ-614)
scripts/test-package-manifest.ts   Self-tests for the manifest gate
holonovel/scripts/prepare-package.mjs  Stage the assembled spec and verify runtime
                          artifacts before packing (REQ-105, REQ-614)
holonovel/scripts/clean-dist.mjs  Clean the compiled output before packing
holonovel/scripts/test-data-dir.ts  Portable data-directory harness (REQ-613)
holonovel/scripts/smoke-package.ts  Packed-artifact MCP smoke gate (REQ-614)
```

## Convert/Build command map

These are the canonical commands for adding, converting, rebuilding, and
checking a ruleset. Run them from the workspace source repository
(`/home/fluke/Holonovel` root), never from the deployed copy
(`/home/fluke/Holonovel-deployed/holonovel`); installed packages and runtime
data live in the deployed data directory, and sources or packages are never
hand-copied between the two. Root scripts run as `npm run <script>`; the
holonovel-only harnesses run as `npm --prefix holonovel run <script>`.

| Command | Purpose | Where it runs |
|---|---|---|
| `npm run convert-source probe` / `annotate` / `fidelity` | Probe a PDF, write annotated Markdown, and emit the Appendix G.5 conversion record | Source repository root (root script) |
| `npm run convert-source combine -- --out <combined.md> <label>=<md>...` | Combine annotated books with label-prefixed anchors and links | Source repository root (root script) |
| `npm run convert-source fetch -- <url> --out <dir>` | Download a web snapshot, annotated Markdown, and handoff records | Source repository root (root script) |
| `npm run convert-source web-fidelity -- <snapshot> --converted <md> --out <json>` | Emit report-only HTML fidelity metrics | Source repository root (root script) |
| `docs/ruleset-evaluation.md` + `docs/ruleset-evaluation-template.json` | Blind/holdout evaluation protocol and synthetic question-bank template | Repository docs (reference) |
| `npx tsx holonovel/scripts/check-conversion-evidence.ts --strict --record <record.json>` | Verify the structured conversion evidence | Source repository root |
| `npm run build-ruleset <slug>=<path>` | Intake a source, web URL/snapshot, or durable-parts directory, emit, gate, install, and record the recipe | Source repository root (root script) |
| `node scripts/emit-ruleset-package.mjs --parts <dir> --slug <slug> --out <dir>` | Invoke the built-in durable-parts emitter directly | Source repository root |
| `npm run ruleset:check -- <package-dir> [--source <source.md>] [--record <record.json>]` | Run the combined package gate (schema, model anchors, ruleset-free replay; conversion evidence with `--record`) | Source repository root (root script) |
| `npm run update-rulesets` | Print the per-package compatibility report | Source repository root (root script) |
| `npm run update -- --packages-only` | Reconcile stale packages and user data | Source repository root (root script) |
| `npm run test:convert-tooling` | Self-tests for the `convert-source` tooling | Source repository root (root script) |
| `npm run test:convert-build-pipeline` | End-to-end durable-parts emit, gate, install, reload, and build-record harness | Source repository root (root script) |
| `npm run test:spec-tooling` | Self-tests for the spec and operator tooling | Source repository root (root script) |
| `npm --prefix holonovel run test:all` | Run the server harness suite | Source repository root (workspace script) |

After a package is rebuilt or installed, call `manage_ruleset (action: reload)`
in the running host. Reload refreshes changed package content and adds or hides
slugs live; restart the host only when reload warns `restart_required` because
a tool schema digest changed. Appendix V.1, V.2, and V.7 carry the full runbook
command maps.

## Conventions

### Commits

Commit messages follow the CHANGELOG.md style: a date-stamped heading with
bulleted entries. Each bullet describes a coherent change group.

Push to origin: `git push origin main`.

### Prose

- Wrapped near 110 columns (markdownlint enforces a 120-char limit, tables
  and code blocks excluded).
- ATX headings (`##`, `###`), not setext.
- Top-level sections separated by `---` horizontal rules.

### Spec editing

- Edit files in `spec/`. Run `npm run assemble` before committing.
- Do NOT edit `holonovel.md` directly — it is generated by assemble and
  will be overwritten.
- The `build-phase-map.md` file maps each build phase to the spec files
  it depends on. Update it when adding or moving sections.

### Branch-coverage tags

A test that covers an `or`-joined or `WHEN` branch carries a comment
`// @branch REQ-NNN <slug>` immediately before the `test(...)` call in a
`holonovel/scripts/**/*.ts` or `scripts/test-*.ts` file; the tag binds to the
next test and covers only when the test-name prefix before `:` carries the
REQ's `_Check:_` T-ID or the exact `REQ-NNN` token. Refresh the reviewed
baseline for unchanged REQs with
`npx tsx scripts/validate.ts --write-branch-baseline --reason "<text>"`.

### New-REQ checklist

When adding a new requirement, answer these four questions in its plan:

1. What does it serve (goal/failure)?
2. Who uses it (audience/badge)?
3. What happens on shipped defaults?
4. What does the user read on failure (error/notice)?

### Measured defaults

A cost, latency, recall, token, or quality-default change records before/after
figures and the rejected alternative in `holonovel/DECISIONS.md` and
`CHANGELOG.md`.

### Wiki mirror

The wiki is a separate git clone at `.holonovel-state/wiki` (untracked by
this repo). It has two remotes: `origin` (`git@git.gay:.../Holonovel.wiki.git`,
branch `main`, canonical) and `github`
(`https://github.com/flukeatzerocool/holonovel.wiki.git`). A fresh clone must
re-add the `github` remote once:

```sh
git -C .holonovel-state/wiki remote add github \
  https://github.com/flukeatzerocool/holonovel.wiki.git
```

`push-pipeline.sh` step 8b mirrors the wiki to GitHub by force-pushing local
`main` to the GitHub wiki's default `master` ref (GitHub wiki repos do not use
`main`). The push is non-fatal, and the GitHub wiki is a strict read-only
mirror — direct GitHub-side edits are discarded on the next sync. Initialize
the GitHub wiki (create its first page in the web UI) before the first mirror
push; until then `.wiki.git` does not exist and the push warns.

### Requirements

- Canonical form: `**REQ-NNN — Title.**` followed by body ending in
  `*Check:*` or `_Check:_`.
- The spec states contracts, not implementations. Before adding detail, ask:
  could the convergence loop catch this? If yes, cut it.
- Apply the authoring checklist in Appendix M before committing any
  new or modified REQ.
- Appendix M defines what belongs in a REQ vs. what belongs elsewhere
  (builder, convergence loop, gates).
- `npm run validate:sdd` checks REQ block integrity, REQ shape (one
  paragraph, no tables/bullets/steps, 8-sentence limit per Appendix M), spec
  violations (800-character body limit, parameter types, Default: clauses,
  enumerated catalogs), ambiguity
  (hedging, vague qualifiers), cross-references (dead citations, orphan REQs),
  assumptions (magic numbers, absolute language, untiered thresholds), REQ ID
  grammar (no 4-digit or bare-digit suffixes), empty REQ bodies, truncated
  bodies (lowercase-start signature), and proofreading quality (passive voice,
  modal drift, cross-ref format, sentence length, double negatives, term drift,
  condition stacking, pronoun ambiguity, readability grade, empty sections).
  All run in a single pass. Shape violations and spec violations are ERRORS
  under --sdd-strict; proofreading checks are WARNINGS.

## Agent Operating Routine

The maintainer's habits are fixed; the routine maps ordinary requests to the
commands that already exist, so an agent does not choose a different path each
session. These mappings are the standing agreement.

- **"commit"** — run `npm run session:close`. It derives the subject from the
  top CHANGELOG heading, verifies the increment's AAR, runs the fast suite, and
  commits. A spec increment stays one commit; a non-spec session is split by
  concern (`pipeline → server → config → misc → docs`, docs last). Report the
  commit list. Stop and report rather than commit a failing tree.
- **"push" / "commit and push" / "ship"** — run `./scripts/push-pipeline.sh`.
  A bare "push" is explicit authorization to publish; a bare "commit" is not.
- **"plan" / "build"** — run `npm run status` and `npm run check:fast` first
  and report the baseline. A red baseline is fixed first, as its own commit,
  never folded into the feature work.
- **"status" / "what's left"** — `npm run status`.
- **Session shape** — one increment per session, restart near 100 k tokens, and
  review the delta rather than the corpus (`docs/workflow-cadence.md`, "Four
  rules that keep the session cheap").
- **Split limits** — a spec increment is one commit. A non-spec session splits
  by concern; keep the series at five commits or fewer (print the planned
  grouping above that) and under roughly 300 changed lines per commit unless
  the change is genuinely atomic. `--single` is an explicit opt-out, not the
  default.

## Script discipline

All scripts in this repository — the spec tooling in `scripts/`, the server
harnesses in `holonovel/scripts/`, the shell entry points (`push-pipeline.sh`,
`.githooks/`), and CI workflow steps — follow one discipline. These rules apply
to new scripts and to modifications of existing scripts.

**Roles.** Every script declares one of four roles in its header: gate (exits
non-zero on failure; wired into a gate), build tool (mutates tracked artifacts
in a deterministic order), entry point (implements a §6.7 REQ contract and
carries the REQ citation), or informational (reports findings, exits 0). A
harness is a gate role; it must be wired into a `package.json` script
(`checkHarnessGating` enforces this).

**Mechanically enforced (`npm run check-script-discipline`, wired into
`check:fast` and `check`; the detectors live in
`scripts/lib/script-discipline.ts` and are self-tested by
`test-script-tooling`):**

- Every top-level script starts with a shebang (`#!/usr/bin/env npx tsx` for
  TS, `#!/usr/bin/env node` for `.mjs` and harnesses, `#!/bin/sh`/`#!/usr/bin/env bash`
  for shell) and a JSDoc header naming the script's role, purpose, exit-code
  contract, and REQ citations (when it implements a spec contract).
- Every script header declares one of the four roles — `[gate]`,
  `[build tool]`, `[entry point]`, or `[informational]` (compound qualifiers
  such as `[informational; gate with --gate]` are allowed).
- Exit codes: 0 = pass, 1 = gate/check failure or build error, 2 = fatal
  unexpected error. No other exit codes.
- Server list: no literal `["holonovel"]` arrays. Read `SERVERS` from
  `scripts/lib/servers.json` (shared by TS and bash).
- Path resolution: use `import.meta.dirname` to derive repo-root paths; no
  `fileURLToPath(import.meta.url)` boilerplate.
- Empty `catch {}` blocks carry a comment explaining why the error is safely
  ignored.
- Shell entry points (`scripts/**/*.sh`, `.githooks/pre-commit`,
  `.githooks/pre-push`) start with an allowed shebang (`#!/usr/bin/env bash`
  or `#!/bin/sh`), carry a header comment, set `set -euo pipefail`, use only
  exit codes 0–2, and gate color on a TTY (`[[ -t 1 ]]`/`isatty`).

**Conventions (documented, not mechanically checked):**

- stdout carries the result payload; stderr carries diagnostics, warnings,
  and progress. Machine-readable output goes to stdout (`--json` where the
  script emits JSON).
- Flag-taking scripts implement `--help`/`-h` (usage to stdout, exit 0) and
  reject unknown flags (diagnostic to stderr, exit 1). Scripts with more than
  one flag parse through `scripts/lib/args.ts`.
- Deterministic by default: no wall-clock-dependent output, no network, no
  hidden state. Mutating scripts offer `--dry-run` (or document why not). A
  generated artifact that is committed and freshness-gated SHALL be
  byte-deterministic — no wall-clock or version stamp the gate cannot
  reproduce; carry provenance in the spec hash, not the run time.
- REQ traceability: a script implementing a spec contract cites the REQ ID in
  its header; a behavioral change to a gate requires a CHANGELOG entry and a
  re-run of the gates it feeds.
- Existing-check discovery: before adding a gate, harness, or pattern-based
  check, confirm no existing script covers its finding class — extend rather
  than duplicate (`action-conflicts.ts` already covers action-contract
  conflicts; `checkSectionIndexCompleteness` covers §5 map coverage).
  `check-script-quality` (detectors in `scripts/lib/script-quality.ts`) gates
  reachability (C1), duplicate helpers (C2), repeated parses (C3), and
  REQ-header-shape parser bypasses (C4); a finding is suppressed only by a
  reviewed exception in `spec/audit/script-quality-baseline.json`, and the
  detectors are self-tested by `test-script-tooling`.
- Shell discipline: `set -euo pipefail`, a case-based flag parser, `--help`,
  color only on TTY. CI workflow steps rely on script exit codes and never
  swallow them. (Shebang, header, `set -euo pipefail`, exit codes, the
  color-on-TTY guard, and unused color declarations are mechanically enforced;
  the flag parser and `--help` remain conventions.) `check-script-discipline`
  runs `shellcheck -S warning` over `scripts/push-pipeline.sh` and the three
  git hooks (`pre-commit`, `pre-push`, `commit-msg`) whenever the tool is
  installed, so a dead declaration fails locally before publication; a missing
  `shellcheck` is a notice, not a failure, and stays out of the local
  prerequisites. CI runs the same command unconditionally and remains the
  authority.

## Gates

Run before committing or after any change to `spec/`. Use `check:fast` for
local iteration; save `check` (full proofreading pass) for CI and pre-push:

```sh
npm run assemble && npm run check:fast
```

Capture the exit code of the un-piped command. A piped `check:fast` (e.g.
`| tail`) discards the aggregate exit status, so a sub-job's "0 errors" can
mask a sibling failure (fingerprint-stale, marker drift). The trailing
`check:fast: PASS` / `check:fast: FAIL` line is the tell.

The gate list is the manifest in `scripts/run-gates.ts` — `check` and
`check:fast` both delegate to it, so the two modes cannot drift. Fast mode
buffers each parallel gate's output and prints per-gate `PASS` lines; full mode
runs sequentially and stops at the first failure. Both modes gate
`action-conflicts` with `--check` and run root `typecheck` (`scripts/**/*.ts`).

The roadmap admission rule is gated by `check-roadmap` in both modes:
`ROADMAP.md` holds scheduled work only (1–3 bullets and a `**Trigger:**` per
section), and its `## Non-goals` section is a pointer only — no bullets, at
most three lines — that must resolve to the stable `## Non-goals` list in
`holonovel/DECISIONS.md`, whose every entry cites a governing REQ.

This runs (the table is generated from the gate manifest):

<!-- gate-manifest:start — generated by `npm run gates -- --list --format=md`; do not edit by hand -->
| Gate | fast | full | What it checks |
|---|---|---|---|
| `lint` | yes | yes | Markdown style rules on the assembled spec and README |
| `validate` | yes | yes | REQ integrity, shape, ambiguity, cross-references, coverage audit |
| `test:validators` | yes | yes | Self-tests for the REQ validator checks |
| `check-goal-evidence` | yes | yes | §1 goal-evidence matrix, README claim audit, and §7.6 default parity |
| `test:goal-evidence` | yes | yes | Self-tests for the goal-evidence gate |
| `check-upgrade-compat` | yes | yes | Previous-release surface and format compatibility |
| `test:upgrade-compat` | yes | yes | Self-tests for the upgrade compatibility gate |
| `test:session-audit` | yes | yes | Self-tests for the read-only session-log audit |
| `test:clean-tmp` | yes | yes | Self-tests for the root-script temp-root reaper |
| `check-context-audit` | yes | yes | Context audit table and generated page match the requireNovel() call sites (REQ-661) |
| `test:spec-tooling` | yes | yes | Self-tests for spec-delta and assembly tooling |
| `test:script-tooling` | yes | yes | Self-tests for the script discipline and quality detectors |
| `lint:ts` | yes | yes | Biome correctness and suspicious lint over scripts and the whole server |
| `test:gate-red-proofs` | yes | yes | Deliberate-failure fixtures for four baseline-backed gates |
| `test:coverage` | yes | yes | Self-tests for the coverage ratchet arithmetic |
| `test:plan-prune` | yes | yes | Self-tests for the local increment retention decisions |
| `test:plan-blast-radius` | yes | yes | Self-tests for the plan Files-expected derived-surface checker |
| `check-aar-performance` | yes | yes | AARs dated 2026-11-29+ carry a Session performance section and planning-intervention line |
| `test:workflows` | yes | yes | Self-tests for the CI workflow pin and job-hygiene detectors |
| `test:commit-plan` | yes | yes | Self-tests for the session commit planner and subject hook |
| `test:ruleset-gates` | yes | yes | Self-tests for the ruleset package gates |
| `test:ruleset-reload` | yes | yes | Ruleset reload action classification and live verification (REQ-672) |
| `test:convert-tooling` | yes | yes | Self-tests for generic Convert PDF tooling and conversion record validation (REQ-670) |
| `test:convert-build-pipeline` | yes | yes | End-to-end durable-parts emit, gate, install, reload, and build-record harness (REQ-671) |
| `test:world-provider` | yes | yes | Gate the world://kinds provider payload |
| `test:data-dir` | yes | yes | Portable data directory and in-work-tree state warning (REQ-397/REQ-613) |
| `check-server-manifest` | yes | yes | Registry manifest schema validation (REQ-428) |
| `check-container-image` | no | yes | Container image builds and starts the host (REQ-428) |
| `check-world-provider` | yes | yes | Generated world-provider document freshness |
| `check-g7-attestation` | yes | yes | G7 §5.12 disposition table and attested-parent data freshness |
| `check-adventure-index` | yes | yes | Adventure module index and DECISIONS table freshness |
| `validate-readme` | yes | yes | README structure, voice, links, and comparison table |
| `test:validate-readme` | yes | yes | Self-tests for live-surface README validation |
| `check-script-discipline` | yes | yes | Script shebang, role header, exit codes, path and shell rules |
| `check-script-quality` | yes | yes | Reachability, duplicate helpers, repeated parses, parser bypass |
| `check-workflows` | yes | yes | CI workflow hygiene rules |
| `check-upstream-pins` | yes | yes | Upstream pin register schema and COF pin-table parseability |
| `check-roadmap` | yes | yes | ROADMAP.md holds scheduled work only; the Non-goals pointer resolves |
| `test:roadmap-export` | yes | yes | Self-tests for the roadmap parser, export, and byte-stable hash |
| `check-traceability` | yes | yes | DECISIONS.md register drift against registered tools |
| `check-req-index` | yes | yes | DECISIONS.md requirement index covers every Appendix E REQ exactly once (T29; spec §9 item 3) |
| `check-markers` | yes | yes | README @spec: marker freshness |
| `check-wiki` | yes | yes | Wiki markers, tool catalog, links, labels, citations, and install parity match server facts |
| `test:wiki-gate` | yes | yes | Self-tests for the wiki checks, property extractor, and tool catalog renderer |
| `check-registers` | yes | yes | Review and proofread register structure and dispositions |
| `check-fingerprint-sync` | yes | yes | Committed contract fingerprints match the spec |
| `check-tool-definitions-sync` | yes | yes | Generated tool definitions match their source |
| `tool-definitions-lint` | yes | yes | Tool description quality rules |
| `check-tool-surface` | yes | yes | Tool surface counts match the documented surface |
| `surface-budget` | yes | yes | Tool surface stays inside the declared budget |
| `surface-replay` | yes | yes | Recorded surface replays still resolve |
| `check-performance-record` | yes | yes | Performance record freshness |
| `check-tdqs-scoreboard` | yes | yes | TDQS scoreboard consistency |
| `tool-citation-check` | yes | yes | Tool citations resolve to spec identifiers |
| `check-reference-server-cleanliness` | yes | yes | Reference server stays inside the content boundary |
| `check-vendor-manifest` | yes | yes | Vendored content hashes match the manifest |
| `check-starter-freshness` | yes | yes | Starter Novel artifacts are current |
| `check-content-integrity` | yes | yes | Starter Novel references, clocks, hazards, and state agree |
| `check-prose-quality` | yes | yes | Starter Novel prose metrics, promise recall, and room POV |
| `test:content-integrity` | yes | yes | Self-tests for the content-integrity gate |
| `test:prose-quality` | yes | yes | Self-tests for the prose-quality gate |
| `check-play-quality` | yes | yes | Deterministic play-quality metrics against the committed baseline |
| `test:play-quality` | yes | yes | Self-tests for the play-quality baseline gate |
| `check-fixture-emitter` | yes | yes | Covered reference package re-emits byte-identically |
| `test:conformance` | yes | yes | G0b MCP conformance (Appendix D) against the Appendix W fixture |
| `test:artifact-registry` | yes | yes | Artifact admission, registry, and the refusal corpus |
| `test:all` | no | yes | Server harness suite: 67 commands incl. the Pattern Buffer, harness guard, and G0b conformance |
| `test:loop-artifacts` | yes | yes | Self-tests for the increment artifact contract |
| `test:holosuite-mutation` (advisory) | yes | yes | Holosuite mutation-audit catch rate (report-only) |
| `check-package-manifest` | yes | yes | Published package manifest assertions |
| `test:package-manifest` | yes | yes | Self-tests for the package manifest gate |
| `check:conformance` | yes | yes | Spec-to-code bundle dependence |
| `action-conflicts` | yes | yes | Action contract conflicts across tools |
| `check-gate-table` | yes | yes | AGENTS.md gate table matches the manifest |
| `check-loop-artifacts` | yes | yes | Increment plan/tasks/AAR contract in the local store and archive |
| `check-spec-copy` | no | yes | The untracked package spec copy matches the assembled spec |
| `test:pipeline` | no | yes | Hermetic publication-pipeline harness |
| `check-anchors` | yes | yes | Evidence anchors resolve by identity; fix-anchors repaths a move declared by --offset |
| `test:anchor-tooling` | yes | yes | Self-tests for the anchor resolver and refresh-predicates |
| `typecheck` | yes | yes | TypeScript type checking |

<!-- gate-manifest:end -->

`test:all` is full-only: it runs the 60-command server harness suite (about three
minutes at 4-way concurrency) and covers the Pattern Buffer, the harness guard,
and the six Holosuite tiers; `test:holosuite-mutation` is advisory and publishes
the method-audit catch rate without ever blocking. Both are protected from the
retirement policy, so a green streak cannot downgrade them.


Also available separately:

| Command              | What it checks                                    |
|----------------------|---------------------------------------------------|
| `npm run typecheck`  | TypeScript type checking (`tsc --noEmit`) — included in `check`/`check:fast` |
| `npm run gates -- --list` | Print the gate manifest (`scripts/run-gates.ts`) |
| `npm run build-order` | Assemble + check + propagate + source-propagate + typecheck + version sync — the holonovel→dnd5e pipeline (fingerprint-scoped) |
| `npm run test:package-smoke` | Pack, install in isolation, MCP handshake, spec hash, starter seeding, and per-OS data-directory placement (REQ-614) |
| `npm run check`      | Full gate including proofreading pass (passive voice, readability, sentence analysis) and the validator self-tests — use for CI and pre-push |
| `npm run check:full` | Full gate including near-duplicate detection (`detect-dupes`) |
| `npm run validate:sdd` | Full validation including proofreading |
| `npm run validate:quick` | Fast iteration — skips heavy coupling/patterning checks |
| `npm run check:conformance` | Bundle-dependence gate (`compare-spec-code --gate`) |
| `npm run check:conformance -- --dedicated` | Conformance-evidence report: bucket-C REQs whose exercised evidence is entirely shared with other REQs (the REQ-321d false-C class). Report-only — the detector over-flags on the current corpus |
| `npm run spec-delta -- --base <ref>` | Classify the spec delta against a specific git ref instead of `origin/main` |

## CI-only checks

The `gates` job in `.github/workflows/ci.yml` runs checks the local manifest
cannot hold. A green `check:fast` therefore does not imply a green CI run, and
`gate-cost-report` does not see these costs. `check-workflows` reconciles the
workflow against this table: every `run:` step must be a manifest gate, setup, a
build tool, or one of the rows below (keyed `<job>/<step name>`).

| Step | Why it is CI-only |
|---|---|
| `gates/Shell script lint (entry points)` | `shellcheck` is a local prerequisite the manifest treats as optional; CI installs it unconditionally |
| `gates/Version consistency + currency (REQ-107a)` | Validates the publish-time version surface, not the working tree contract |
| `gates/Pending-update gate smoke (REQ-394 / T462)` | Report-only smoke of the publication gate; the blocking form runs in the push pipeline |
| `gates/Fetch release tags for upgrade compatibility` | The compatibility gate needs the latest release tag; CI fetches tags explicitly |
| `gates/Audit root dependencies` | Requires the npm registry (network), which the manifest forbids; audits all dependencies |
| `gates/Audit server dependencies` | Same audit (all dependencies) against the server package |
| `gates/Packed-artifact smoke (REQ-614)` | Packs and installs the server in an isolated prefix — minutes of work, not a local gate |
| `container/Build the container image (REQ-428)` | Needs a Docker daemon |
| `container/Start the host from the image` | Runs the built image |

Setup (`npm ci` ×2) and the build tool (`npm run assemble`) are classified by
their own class and need no table row.

The implementation-coverage audit runs unconditionally inside every `validate`
invocation. Three optional flags extend it:

- `npm run validate -- --write-register` — regenerate `spec/audit/req-coverage.md`.
- `--write-linkage-baseline` — regenerate
  `spec/audit/evidence-linkage-baseline.json`, the reviewed per-row dispositions
  for evidence-linkage rows that no committed artifact can assert. New keys are
  written as `class: "unclassified"` with empty evidence, so an unclassified
  regeneration fails the gate until a maintainer assigns a disposition class and
  an evidence string. The linkage check is error-mode: any unbaselined finding, a
  stale entry, or an entry whose class is outside `LINKAGE_CLASSES` fails
  `validate`.
- `HOLONOVEL_IMPL_STRICT=1` — promote bucket-A (gap) REQs to errors. The push
  pipeline exports it before build-order, so the single `check` pass is strict;
  `.githooks/pre-push` runs the same strict check for a direct push and skips it
  when `HOLONOVEL_PIPELINE_STRICT=1` is set. Passes when every server-runtime
  REQ is evidenced and builder-side REQs are whitelisted.

All must pass with 0 errors. Warnings (proofreading quality, stale appendix
ranges, hardcoded cross-section counts) are informational.

`npm run build-order` re-runs the full `check` gate when `spec/`, `scripts/`,
`holonovel/src`, `holonovel/scripts`, the server package files, or `.githooks`
change (a validator or harness change is a review-surface change), adds an
informational near-duplicate scan, and prints the check summary
(`N error(s), M warning(s)` plus `WARNING:` findings) instead of swallowing it.
Its fingerprints include untracked non-ignored files, so a new source file
triggers the gate before it is committed.

`push-pipeline.sh` refuses to run off `main`, holds an advisory `flock` on
`.holonovel-state/push-pipeline.lock`, aborts when any untracked non-ignored
file exists (staging uses `git add -A`, so leftovers would be swept in;
`--allow-untracked` opts in when the change authors new files), and fails closed
when `git fetch origin main` fails (`--allow-stale-base` or `--no-push` opts
out). It runs the server harness suite when any server path changed (src,
scripts, content, bin, package files, tsconfig, world-model vendor) — not only
when the spec delta is minor/major. A failed real run reports the dirty paths
and the recovery command instead of silently leaving the next run blocked. Its
commit message is the top dated CHANGELOG entry, falling back to the mechanical
summary only when no entry parses. `--allow-pending` requires a dated
`- **Pending-update override:** <server> <YYYY-MM-DD> — <reason>` line in the
server's DECISIONS.md (REQ-394). `main` and the release tag push atomically; the
deploy clone must be on `main` and must land exactly on published `origin/main`
(REQ-418).

`.githooks/pre-commit` runs `npm run check-guarded-rule-change`: a change that
edits Appendix M's authoring rules and, in the same staged diff, the validator
patterns that enforce them (`scripts/lib/req-checks.ts`, `scripts/validate.ts`)
is blocked unless it adds a `spec/audit/review-register.md` entry naming the
rule. `--base <ref>` scans `<ref>..HEAD` for an opt-in CI/PR run.

`scripts/push-pipeline.sh` syncs the `**Spec hash:**` line in
`holonovel/DECISIONS.md` and, before it, runs `scripts/spec-update-record.ts`
to insert the dated `### Holonovel Spec Update — <date>` narrative entry
(delta class and changed-surface summary prefilled from the CHANGELOG; the
Verification line is prefilled with the completed gate evidence, and an
operator-authored line is preserved — Appendix V.4). The entry is keyed by a
`@spec-update:<hash>` marker, so an unchanged spec re-run is a no-op. Step 5b
runs `spec-update-record.ts --check` and blocks publication when an unpublished
delta has no dated entry **or its Verification line is still the scaffolded
placeholder**; REQ-394's pending-update gate stays the hard block.

## Review-loop governance

The improvement loop terminates; it does not spiral. A completed plan is
**clean** when its AAR returns `LOOP PAUSED` with zero new action items and
the coverage backlog itself is cleared (bucket-A reflects intended coverage;
`--impl-audit=strict` passes).

- **Completion bar.** Every plan states its own done-bar — what must pass and
  what must close for *this* plan to be done. Bars are session-achievable.
- **Derived-chain red test.** A plan that adds or changes a derived chain or a
  validity window states a red test that exercises supersession with different
  objects before implementation. A chain keyed on the object makes supersession
  unreachable; the test is the cheapest way to catch that.
  "Execute all <unbounded backlog>" is not a bar; plan-review rejects it. The
  AAR judges against the plan's declared bar, never an idealized zero-backlog
  state.
- **Finding triage (P0–P3).** P0 = demonstrated wrong output or gate failure
  — fix in-session. P1 = normative REQ unevidenced and unscheduled — schedule
  on ROADMAP.md. P2 = improvement preventing a *demonstrated* failure —
  bounded, else downgraded. P3 = informational (open-ended "audit X", "worth
  a guard" with no demonstrated recurrence) — record-and-close, no action.
  "Audit X" is P3 unless a failure is demonstrated.
- **Register hygiene.** Findings live in `spec/audit/review-register.md` with
  terminal dispositions: `Resolved` / `Scheduled-roadmap` / `Closed-P3` /
  `Deferred-by-user`. The REQ-coverage register (`spec/audit/req-coverage.md`)
  and ROADMAP.md are the tracking surfaces; the AAR references them and never
  restates them as recommendations. A plan that retires or renames a ROADMAP
  entry updates the matching Scheduled-roadmap row in the same increment
  (`check-registers` gates the cross-reference).
- **Finding evidence.** A finding cites the predicate it rests on — the
  `file:line` of the condition — not a gate's emitted message. A finding raised
  from a message alone is provisional until the predicate is confirmed; a
  gate's success or failure message is not itself evidence.
- **External skill maintenance.** The harness skills (`build-review`,
  `plan-review`, and the rest) live outside this repo. Route every edit through
  the `skill-improvement-loop` and version it in the skill's own front matter,
  so a harness change is a reviewed, traceable step rather than an ad-hoc edit
  discovered mid-session.
- **Loop status.** Every AAR ends with `LOOP PAUSED` or `LOOP OPEN`; the
  definition of both lives in `docs/plans/README.md` under "AAR terminal
  tokens" — do not restate it here. When PAUSED, the AAR lists zero new action
  items; the next plan comes from ROADMAP.md or a direct user request — never
  from "AAR recommendations."

## Before committing spec changes

`npm run assemble && npm run check:fast` (above) covers REQ shape,
violations, cross-references, and assumptions. Manually verify the
remaining items before committing:

- [ ] Cross-section counts match their targets (e.g., §6.5 metric count
      matches REQ-025 text); the §7.7 prose carries no hardcoded property-group
      count and the build-phase-map §5-subsection count matches the actual
      `### 5.N` headings (both guarded by `npm run validate`)
- [ ] Appendix ranges like "Appendices A–X" match the actual appendix count
- [ ] Renamed headings or appendices are followed by a spec-wide grep
      for stale references
- [ ] Gate/workflow references use `GN` form (not "Gate N") outside §8
- [ ] The §5 section map lists every REQ in its section (verified by
      `validate:sdd`; `check:fast` skips this)
- [ ] build-phase-map file-index counts (subsections, appendices) match the
      current spec
- [ ] Edits touching §5.9, §5.16–5.17, §6.3, §6.4.2, §7.7, §5.19, or
      Appendix Q re-run fingerprint regeneration (`npm run build-order`);
      `check-fingerprint-sync` (wired into pre-commit, `check`, `check:fast`)
      fails the commit when the committed `contract-fingerprints.ts` is stale
- [ ] New coupling rows cite property tokens that resolve to §7.7 property
      groups or the alias map; behavioral-config annotations name a P-rule
      backed by a §7.7.1a row naming that config
- [ ] New Novel-persisted state is a §7.7 property group or a declared
      non-coupling surface (Appendix M); a non-property-group Novel-tier
      surface is named in the §7.7.0 class contract and the
      clone/checkpoint/archive enumerations (REQ-240a/241a/334b)
- [ ] New tools' mutations are audited (REQ-040a), their dice-resolution
      actions tracked as significant rolls (REQ-174) and covered by the
      roll-to-commit marker (REQ-404); new state surfaces are named in the
      §5.19 guardrail enumerations (REQ-400/407); new tools are classified in
      the DECISIONS.md gate-classification table (REQ-137a)
- [ ] `holonovel/AGENTS.md` tool-surface list and counts match `tools/list`
- [ ] `npm run test:package-smoke` passes before a publish (packed artifact,
      spec hash, starter seeding, per-OS data directory; REQ-614)
- [ ] After the last spec or description edit, run the regeneration sequence in
      order: `check-tool-definitions-sync` (regenerate when it reports drift) →
      `surface-budget --write` when the footprint moved → refresh the DECISIONS
      action/token counts → `npm --prefix holonovel run build:starter-novel`
      when freshness fails → `npm run build-order` (or `npm run version-bump`) —
      the CalVer, AGENTS.md, DECISIONS.md, index.ts, lockfile, and server.json
      advance together (REQ-107a)
- [ ] README `@spec:` markers and the coverage register are current — both are
      gated by `check:fast`/`check` (`check-markers`; the coverage-register
      freshness check inside `validate`); regenerate with
      `npm run refresh-properties` and `npm run validate -- --write-register`
- [ ] For a spec-changing push, the `### Holonovel Spec Update — <date>` entry
      exists and its verification line is filled — the push pipeline generates
      the scaffold (`npm run spec-update-record`); see Appendix V.4
- [ ] A cost, latency, recall, token, or quality-default change records
      before/after figures and the rejected alternative in
      `holonovel/DECISIONS.md` and `CHANGELOG.md`
- [ ] README License section lists any newly borrowed mechanics source

Prerequisites: Node.js 24+ (for `markdownlint-cli`, `tsx`, and `typescript`).
