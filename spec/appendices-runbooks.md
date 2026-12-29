## Appendix V: Workflow Runbooks

This appendix is the operator-facing companion to §6.1 and to the operations
around it. It holds ten runbooks. Four are the §6.1 workflows — Build (V.1),
Convert (V.2), Synthesize (V.3), and Update (V.4). Six are the operations those
workflows invoke or that maintain the installation — remove a ruleset (V.5),
migrate a Novel (V.6), update a ruleset (V.7), migrate user data (V.8), proofread
the specification (V.9), and exchange an artifact (V.10). Each runbook gives the
entry point that starts it, the happy path to completion, and the recovery path
when a step fails. Read the runbook you need before the workflow's full §6
sections — they are the "how do I actually run this" index into the normative
text.

Two entry points print a pointer to this appendix when invoked without valid
arguments: `build-ruleset` (V.1) and `update-rulesets` (V.7). The other entry
points name their own usage and the workflow they start; V.4, V.8, and V.10 are
reached through §6.7, the Update job, or the `manage_artifact` action surface.

### V.1 Add a ruleset (Build)

**Entry point.** `npm run build-ruleset <slug>=<path>` (the B1 intake form), or
invoke the Build workflow directly on the builder with a `slug=path` pair. A
durable parts directory (`index/model/tools/resources/prompts` plus
`ruleset.json`) is accepted directly; the one built-in emitter
(`node scripts/emit-ruleset-package.mjs --parts <dir> --slug <slug> --out <dir>`)
emits, gates, installs, and records its recipe (REQ-671).

**Command map.**

| Command | Purpose |
|---|---|
| `npm run build-ruleset <slug>=<path>` | Intake a source or durable-parts directory, emit, gate, install, and record the recipe |
| `node scripts/emit-ruleset-package.mjs --parts <dir> --slug <slug> --out <dir>` | Built-in durable-parts emitter: emit, gate, install, and record the recipe |
| `npm run ruleset:check -- <package-dir> [--source <source.md>] [--record <record.json>]` | Combined package gate before handoff (schema, model with source anchors, ruleset-free replay; adds conversion-evidence verification with `--record`) |
| `npm run build:covered-package` | Emit the covered reference fixture package |
| `npm run check-fixture-emitter` | Freshness-gate the covered reference fixture emission |
| `manage_ruleset (action: reload)` | Refresh changed package content and add or hide slugs in the running host |
| `manage_ruleset (action: bind)` | Bind a Novel to the installed slug |

**Source vs deployed.** Run every repository command from the workspace
source repository (`/home/fluke/Holonovel` root), never from the deployed copy
(`/home/fluke/Holonovel-deployed/holonovel`). Installed packages and runtime
data live in the deployed data directory; do not hand-copy sources or packages
between them.

**Reload before restart.** After a package is rebuilt or installed, call
`manage_ruleset (action: reload)` in the running host. Reload refreshes changed
package content and adds or hides slugs live, and warns `restart_required`
only when a tool schema digest changed; restart the host only then (REQ-672).

**Build record.** Every emit attempt from `build-ruleset` and `update` appends one
schema-1 JSON line to `<dataDir>/build-jobs.jsonl` (REQ-671). The fields are
`schema_version: 1`, `outcome` (`ok` or `failed`), `slug`, `recipe` (ordered
`{path, role}` entries), `source_hash` (durable-parts hash, source-directory
hash, or literal `missing`), `content_hash` (string or `null`), `package_format`,
`counts` (`{index, tools, collections}` where `collections` sums object-valued
model keys excluding `info`, `creation`, `parser_verbs`, and `prompt_inputs`),
`gates` (`{name, status, defect?}` entries), `converter` (`{name}` or `null`),
optional `coverage` (`source_anchors`, `covered`, `percent`, `uncovered_sample`,
`table_candidates`, `tables_represented`, `tables_excluded`; report-only, REQ-675),
`reason` (string or `null`), and `recorded_at` (ISO timestamp). The success
variant (`outcome: "ok"`) carries the staged manifest hash and counts and three
passing gates. The gate-failure variant records all three gate results with the
failing gate's `defect` and the staged hash/counts when a manifest exists, else
`null` and zero counts. The emitter-failure variant records `gates: []`,
`content_hash: null`, zero counts, and a `reason` naming the emitter exit or
metadata error. Recording is observational: a write error is reported on stderr
and never changes the emit outcome.

**Happy path.**

1. Run `build-ruleset example=/abs/path/to/books` to confirm intake and record the
   build in `DECISIONS.md`. When the slug has a committed emitter or the input
   is a durable parts directory with `ruleset.json` (REQ-563, REQ-671),
   `build-ruleset` emits the package immediately through the resolved emitter —
   committed emitters keep precedence and receive the durable metadata on
   staging before gates — and exits; the steps below apply only when extraction
   is still pending. The recipe is recorded in the source registry
   automatically; never hand-edit `ruleset-registry.json`/`build-intake.md` or
   copy package files into the install inbox. The covered reference fixture is
   emitted with `npm run build:covered-package` and freshness-gated by
   `npm run check-fixture-emitter`.
2. Discovery (§6.3): identify the ruleset name, subsystems, and cover books in
   the source; reject source that is incomplete or unrecoverable.
3. Construction (§6.4): write the ruleset profile, maps, and tables.
4. Package step (§6.4.2): emit the declarative package (REQ-389) to the install
   directory, then run the combined package gate before handoff:
   `npm run ruleset:check -- <package-dir> --source <source.md> [--record <record.json>]`.
   It runs the three checks — `check-ruleset-package` (REQ-430 tool schemas and
   aggregate budget), `check-ruleset-model` (REQ-559/REQ-559a/REQ-551 model
   shape, anchor and cross-reference resolution, and optional-dice default), and
   the ruleset-free replay `test-ruleset-nonovel --package` (REQ-560/REQ-559a) —
   and adds `check-conversion-evidence --strict --record <record.json>` as a
   fourth check when `--record` is supplied; it forwards each failing check's
   output and names a `fix:` remedy for every defect. Pass `--source` for a
   converted package (its absence fails the model gate); a non-converted package
   warns when `--source` is omitted. A schema or model defect blocks handoff;
   duplicate entry/table names are advisory only.
5. Verify (§6.5): run the convergence loop until no blocking findings remain.
6. Call `manage_ruleset (action: reload)` so the running host scans the install
   directory, refreshes changed package content, and adds or hides slugs live;
   restart the host only when reload warns `restart_required` because a tool
   schema digest changed (REQ-420, REQ-672).
7. Bind a Novel to the slug (`manage_ruleset (action: bind)`) and confirm the slug's tools
   serve without re-parsing source Markdown.

**Recovery.**

- Intake rejects the path: point at a directory that exists and contains
  Markdown, or a durable parts directory carrying all five parts plus a valid
  `ruleset.json` (required `name`; optional `source_license`, `creator`,
  `attribution`, `source_workflow`, `converted_source`, `converter`, `built_at`;
  unknown keys fail naming the key), then re-run
  `npm run build-ruleset <slug>=<path>`. The entry point names the failure.
- A durable emission fails a gate or the schema: fix the named `ruleset.json`
  key or part and re-run `npm run build-ruleset <slug>=<path>` or the built-in
  emitter `node scripts/emit-ruleset-package.mjs --parts <dir> --slug <slug> --out <dir>`,
  then run `npm run ruleset:check -- <package-dir>`. A direct invocation gates
  before installing, removes failed output, and leaves the installed target
  untouched; do not copy files into the inbox or edit the registry by hand.
- Discovery flags unrecoverable source: fix or supply the source, then re-run
  `npm run build-ruleset <slug>=<path>` — do not waive a subsystem (convergence
  finds gaps, it does not waive them).
- Package step fails the manifest hash check: re-emit with
  `npm run build-ruleset <slug>=<path>`, re-run
  `npm run ruleset:check -- <package-dir> --source <source.md>` (add
  `--record <record.json>` to verify conversion evidence in the same pass), and
  confirm the manifest matches the indexed content before install.
- The running host reports a package-incompatible or stale slug: verify with
  `npm run ruleset:check -- <package-dir> --source <source.md>`, then call
  `manage_ruleset (action: reload)`. If reload warns `restart_required`, restart
  the host and confirm the slug with `manage_ruleset (action: list)`.

### V.2 Convert

**Entry point.** The Convert workflow (§6.1), selected by the operator; the
builder asks only Convert's questions and validates structure (Appendix G, H).

**Command map.**

| Command | Purpose |
|---|---|
| `npm run convert-source probe -- <source.pdf>` | Probe text layers, columns, tables, encryption, scan/OCR need, and TOC bookmarks |
| `npm run convert-source annotate -- <source.pdf> --out <converted.md>` | Write annotated Markdown with page comments, anchors, and table candidates |
| `npm run convert-source combine -- --out <combined.md> <label>=<md>...` | Combine annotated Markdown with label-prefixed anchors and links plus provenance |
| `npm run convert-source fetch -- <url> --out <dir>` | Download a web source snapshot, annotated Markdown, and `DECISIONS.web.md` (REQ-676) |
| `npm run convert-source web-fidelity -- <snapshot> --converted <md> --out <json>` | Emit report-only HTML fidelity metrics (REQ-676) |
| `npm run convert-source fidelity -- ... --out <record.json>` | Emit the Appendix G.5 structured conversion record |
| `npx tsx holonovel/scripts/check-conversion-evidence.ts --strict --record <record.json>` | Verify the structured conversion evidence |
| `npm run build-ruleset <slug>=<dir>` | Emit a durable-parts directory into an installed package |
| `npm run build-ruleset <slug>=<url>` | Fetch a web source (or use a snapshot directory) and record it for the Build workflow (REQ-676) |
| `npm run ruleset:check -- <package-dir> [--source <source.md>] [--record <record.json>]` | Combined package gate before handoff, with source-anchor and conversion-evidence checks |
| `npm run test:convert-tooling` | Self-tests for the `convert-source` tooling |

**Source vs deployed.** Run every repository command from the workspace
source repository (`/home/fluke/Holonovel` root), never from the deployed copy
(`/home/fluke/Holonovel-deployed/holonovel`). Installed packages and runtime
data live in the deployed data directory; do not hand-copy sources or packages
between them.

**Reload before restart.** After a package is rebuilt or installed, call
`manage_ruleset (action: reload)` in the running host. Reload refreshes changed
package content and adds or hides slugs live, and warns `restart_required`
only when a tool schema digest changed; restart the host only then (REQ-672).

**Evaluation protocol.** For a repeatable blind/holdout comparison follow
`docs/ruleset-evaluation.md` with the synthetic
`docs/ruleset-evaluation-template.json` question-bank template: isolate the
run outside the repository, clear `TTRPG_NOVEL`, `TTRPG_RULESETS`, and
`TTRPG_RULESET_DIRS`, verify facts against the source pages independently of
the converted index, and record timing/token/peak-RSS, search recall@k/MRR,
conversion fidelity, coverage, and the run manifest.

**Happy path.**

**Two-pass extraction.** Pass 1 probes and annotates the source: record
headings, derived anchors, and table candidates (`probe`, then `annotate`).
Pass 2 measures fidelity and cross-verifies the converter, then closes the
structured anchors in the package model before Build (`fidelity`, then the
combined gate). Do not begin Build until pass 2 resolves every anchor and
excluded table.

1. Name the PDF/HTML/web source and the target ruleset.
2. Pass 1 — probe a PDF source for hidden text layers, columns, tables,
   encryption, scan/OCR need, and TOC bookmarks:
   `npm run convert-source probe -- <source.pdf>`.
3. Pass 1 — convert each source to Markdown, preserving structure and
   headings. For a PDF, write annotated Markdown with page comments, unique
   anchors, and table candidates (source unchanged):
   `npm run convert-source annotate -- <source.pdf> --out <converted.md>`.
   For a multi-book source, combine the annotated Markdown with unique labels
   (`[a-z0-9-]+`) and label-prefixed anchors/links:
   `npm run convert-source combine -- --out <combined.md> psg=<psg.md> wom=<wom.md>`.
   For a web source, fetch the snapshot, annotated Markdown, and handoff records
   with `npm run convert-source fetch -- <url> --out <dir>` (or pass the saved
   snapshot directory to `build-ruleset <slug>=<dir>`); append
   `DECISIONS.web.md` to the artifact DECISIONS.md.
4. Pass 2 — validate structure against Appendix G (source conversion) and
   Appendix H (preparation checklist). `check-ruleset-model` prints the
   report-only coverage line and fails duplicate anchor IDs across indexed
   source files naming the anchor and both files (run `combine` to disambiguate
   books); `--json` prints the coverage report as JSON.
5. Pass 2 — emit the Appendix G.5 structured record (supply `--comparison`
   rows or a `--single-converter-justification`, and `--artifact` rows as
   needed):
   `npm run convert-source fidelity -- <source.pdf> --converted <converted.md> --out <record.json> --single-converter-justification "<reason>"`.
6. Pass 2 — verify the conversion evidence and the package anchors together:
   `npm run ruleset:check -- <package-dir> --source <converted.md> --record <record.json>`
   (or `npx tsx holonovel/scripts/check-conversion-evidence.ts --strict --record <record.json>`
   for the record alone, or the DECISIONS.md G.5 table fallback when no
   structured record exists).
7. Confirm the converted Markdown is Build-ready before handing off to the
   Build workflow.
8. When the converted source is assembled into durable parts, write
   `ruleset.json` beside the five part files: `name` is required, and the
   relative `converted_source` path sets `source_workflow: convert` and is
   copied to `converted-source.md` by the built-in emitter (a missing, absolute,
   escaping, or markdown-conflicting path fails). Emit through
   `build-ruleset <slug>=<dir>` or the built-in emitter; its recipe is recorded
   automatically — never hand-edit the registry or copy package files into the
   install inbox.

**Recovery.**

- A converter drops headings or tables: re-run
  `npm run convert-source annotate -- <source.pdf> --out <converted.md>` with a
  validated converter (Appendix G.6 cross-verifies converters) rather than
  hand-editing the output.
- A missing PDF utility fails with exit 1 naming the missing tool: install it
  or use the poppler fallback path (optional PyMuPDF only adds TOC bookmarks),
  then re-run `npm run convert-source probe -- <source.pdf>`.
- No second converter is available: re-run `convert-source fidelity` with a
  non-empty `--single-converter-justification`; a hand-authored record needs
  `--provenance hand-authored --justification "<reason>"`. A rejected record
  names the failing field or threshold — fix the record and re-run
  `npx tsx holonovel/scripts/check-conversion-evidence.ts --strict --record <record.json>`.
- The model gate reports a missing `--source`, unresolved anchor, open
  cross-reference, registered excluded table, or duplicate anchor across
  indexed source files: run `npm run ruleset:check -- <package-dir> --source <converted.md>`
  (the emitter falls back to `<package-dir>/converted-source.md` when present),
  fix the named entry or heading (or combine books with `convert-source combine`
  to prefix anchors), and re-check.
- A durable-parts emission fails `ruleset.json` schema validation: fix the
  offending key or path and re-run
  `npm run build-ruleset <slug>=<dir>` or the built-in emitter, whose direct
  invocation removes failed output and leaves the installed package untouched;
  confirm with `npm run ruleset:check -- <package-dir> --source <converted.md> [--record <record.json>]`,
  then call `manage_ruleset (action: reload)` and restart only if reload warns
  `restart_required`.

### V.3 Synthesize

**Entry point.** The Synthesize workflow (§6.1), optional; feeds §11.1.

**Happy path.**

After a server builds cleanly, run Synthesize to add community play advice and
structured synthesis (§11.1); keep it separate from the normative server so it
can be re-run without touching verification.

**Recovery.**

Synthesis produces a contradiction with core rules: discard the synthesis, not
the core — §11.1 material never overrides Discovered ruleset substance.

### V.4 Update

**Entry point.** `npm run update-server` (scripts/update-server.ts), or the
Update workflow (§6.7) driven manually.

**Happy path.**

1. Read §6.7, then the CHANGELOG for the spec version delta.
2. Run the gap audit against the §5 subsections the delta cites.
3. Implement the changes, then re-verify all blocking Pattern Buffer
   sub-workflows (§6.6).
4. Recompute the implementation fingerprints (REQ-313) — publication is
   blocked by REQ-394 until they advance. Implementation fingerprints are
   computed from the live server source tree (REQ-313d), never read from the
   historical fingerprint lines recorded in earlier `DECISIONS.md` entries.
5. Record the Spec Update entry in `DECISIONS.md` — delta class, changed
   surfaces, and verification — before pushing. The push pipeline generates the
   scaffold (`scripts/spec-update-record.ts`): it prefills the delta class, the
   changed-surface summary from the CHANGELOG, and the spec hash, and inserts
   the dated entry; the operator fills the verification line. The entry also
   carries the reconciliation record for the published revision: one disposition
   per REQ the delta changed — implemented, deferred, or waived — derived from
   committed evidence where it exists, with operator-authored rows only where it
   does not (REQ-394a). Step 5b blocks
   publication when an unpublished delta has no dated entry. An Editorial delta
   additionally records the repaired REQ set in the entry.
6. Record the deployed server location the gate evaluated, if it differs from
   the current working directory — the pending-update gate (REQ-394) reads
   fingerprints from the live server tree, not the spec repo.
7. After the deploy pull, verify the deployed spec hash equals the published
   hash and the deployed fingerprints match (REQ-418). A deploy that cannot
   fast-forward fails with a deploy-failed notice, not a success marker.
8. Reconcile all tiers (REQ-556): run `update` (REQ-395c) — it plans every stale
   package rebuild and artifact migration; re-run with `--apply` to rebuild each
   stale package through its recorded emitter and bring every stale Novel,
   roster, codex, and server-note artifact to the current data-format
   fingerprint. Record the per-tier outcome in `DECISIONS.md`; a tier whose
   source is unavailable is recorded deferred, never dropped. On a packaged
   install, run `holonovel update` instead of the repository entry point
   (REQ-650).

**Recovery.**

The pending-update gate blocks publication with unchanged fingerprints: advance
the fingerprints by completing the implementation, or record an operator
override in `DECISIONS.md` when the update is deliberately scheduled. Publication
also blocks when a changed REQ has no disposition: derive it from committed
evidence, or record the disposition as deferred or waived with a reason
(REQ-394a).

### V.5 Remove a ruleset

**Entry point.** `manage_ruleset (action: remove) <slug>`.

**Happy path.**

1. Confirm no active Novel is bound to the slug (REQ-389c refuses otherwise).
2. Remove the package; the host deregisters its tools and reports the change
   in `spec_health`.

**Recovery.**

`manage_ruleset (action: remove)` returns `[ERROR] [STATE_CONFLICT]` because a Novel is bound:
unbind or archive the Novel first, then retry.

### V.6 Migrate a Novel to a ruleset

**Entry point.** `manage_ruleset (action: bind) <slug>` on an existing Novel.

**Happy path.**

1. Build and install the target ruleset (§6) if it is not already installed.
2. Bind the Novel; it gains the slug's tools and the transition is audited.

**Recovery.**

The Novel is already bound to a different slug (`[ERROR] [STATE_CONFLICT]`):
the binding is one-way per REQ-380c — decide which slug the Novel should keep
before re-binding.

### V.7 Update a ruleset

**Entry point.** `npm run update-rulesets` (scripts/update-rulesets.ts) for the
compatibility report; `npm run update -- --packages-only` (scripts/update.ts,
REQ-395c) to reconcile packages and user data together; packaged installs use
`holonovel update --packages-only` (REQ-650).

**Command map.**

| Command | Purpose |
|---|---|
| `npm run update-rulesets` | Print usage, the install directory, and the per-package compatibility summary |
| `npm run update -- --packages-only` | Reconcile packages and user data together |
| `npm run build-ruleset <slug>=<path>` | Rebuild a stale slug from its recorded recipe (supplements use `<slug>+=<path>`) |
| `npm run ruleset:check -- <package-dir>` | Combined package gate for the rebuilt package |
| `manage_ruleset (action: reload)` | Refresh changed package content in the running host |
| `holonovel update --packages-only` | Reconcile packages on a packaged install (REQ-650) |

**Source vs deployed.** Run every repository command from the workspace
source repository (`/home/fluke/Holonovel` root), never from the deployed copy
(`/home/fluke/Holonovel-deployed/holonovel`). Installed packages and runtime
data live in the deployed data directory; do not hand-copy sources or packages
between them.

**Reload before restart.** After a package is rebuilt or installed, call
`manage_ruleset (action: reload)` in the running host. Reload refreshes changed
package content and adds or hides slugs live, and warns `restart_required`
only when a tool schema digest changed; restart the host only then (REQ-672).

**Happy path.**

1. Run `update-rulesets` with no arguments — it prints usage, the install
   directory, and a per-package compatibility summary listing each installed
   slug with its package-format fingerprint and whether it matches the host's
   current value (REQ-420).
2. For each stale slug, rebuild against the recorded recipe: `build-ruleset
   <slug>=<path>` — the source registry (REQ-421) defaults the path when it is
   omitted; a supplement slug rebuilds with its recipe's supplement pairs
   (`<slug>+=<path>`) per REQ-557. A rebuild stages into `<slug>.staging-<pid>`,
   runs the three package gates, and only then backs up and swaps, so a gate
   defect leaves the installed package untouched and the slug deferred by name.
3. `update-rulesets` reports a supplement slug whose recorded base content hash
   no longer matches the base's current emission, naming both hashes; re-run
   `build-ruleset <slug>+=<path>` to re-overlay against the new base.
4. Call `manage_ruleset (action: reload)` so the running host refreshes the
   rebuilt package's changed content and resources; restart the host only when
   reload warns `restart_required` because a tool schema digest changed
   (REQ-672).
5. Confirm `spec_health` no longer reports `[package-incompatible]` for the
   slug after the rebuild.

The Update job (§6.7, REQ-556) drives this runbook for every stale slug after a
host update; run it manually when only a package is stale.

**Recovery.**

- A legacy package lacks a `package_format` fingerprint: rebuild it once via
  `npm run build-ruleset <slug>=<path>` — it is flagged stale, never dropped or
  hard-blocked. Run `npm run ruleset:check -- <package-dir>`, then call
  `manage_ruleset (action: reload)` and restart only if reload warns
  `restart_required`.
- A supplement slug's recorded base content hash no longer matches: re-overlay
  with `npm run build-ruleset <slug>+=<path>`, verify with
  `npm run ruleset:check -- <package-dir>`, then call
  `manage_ruleset (action: reload)`.
- The registry has no entry for a stale slug: re-run
  `npm run build-ruleset <slug>=<path>` with the explicit source path, which
  re-records it; then verify with `npm run ruleset:check -- <package-dir>` and
  reload with `manage_ruleset (action: reload)`.

### V.8 Migrate user data

**Entry point.** `npm run migrate-user-data` (scripts/migrate-user-data.ts), or
`npm run update -- --data-only` (scripts/update.ts, REQ-395c) when reconciling
packages and user data together; on a packaged install, `holonovel update`
(REQ-650).

**Happy path.**

1. Run `migrate-user-data` in its default dry-run mode — it lists artifacts
   whose data-format fingerprint differs from the host's current value (REQ-423)
   and reports what re-stamping would change, with no side effects.
2. Re-run with the explicit migrate flag to re-serialize each stale artifact
   through the interchange round-trip (REQ-096, Appendix Q), re-stamping the
   current fingerprint while preserving inert fields and applying defaults
   (REQ-065).
3. Restart the host to load the migrated state — the host compares each
   artifact's fingerprint at startup (REQ-423) and does not hot-reload packages
   or state (REQ-420).
4. Confirm `spec_health.data_health` reports no `[data-stale]` flags after the
   migration.

The Update job (§6.7, REQ-556) invokes this runbook with the explicit migrate
flag for every stale artifact after a host update; the default dry run reports
what it would change.

**Recovery.**

- A migration fails mid-round-trip: the original artifact is left unchanged and
  the failure names the artifact — inspect and retry, or leave the artifact
  stale (staleness never blocks loading, REQ-423).
- A legacy artifact lacks a fingerprint: it is flagged `[data-stale]` and
  re-stamped by the next explicit migration.

### V.9 Proofread the specification

**Entry point.** `npm run validate:sdd` (the proofreading pass in
`scripts/validate.ts`), or `npm run check:fast` for the fast gate.

**Happy path.**

1. Run `npm run validate:sdd`; record the current error and warning counts in
   `spec/audit/proofread-register.md` as the batch baseline.
2. Proofread the source files in canonical load order, one batch at a time.
   Apply five passes to each file: mechanical (spelling, punctuation,
   capitalization, hyphenation), grammar (agreement, tense, modifiers,
   fragments), terminology and style (canonical terms per §4 and Appendix S,
   retired terms per Appendix R, `GN`/`§N` forms), clarity and consistency
   (long sentences, naming drift, near-duplicates), and — for every REQ edited —
   an Appendix M re-check against the body limits.
3. Record each finding as `PR-<n>` in the register with location, correction,
   and disposition: `Fixed`, `Accepted`, `Open`, or `Deferred`.
4. Edit files under `spec/` only; run `npm run assemble && npm run check:fast`.
5. Record every accepted warning in the register with its rationale. Warnings
   are pointers, not verdicts: canonical terms, SHALL/MAY strength, and
   mandated identifiers outrank the readability score.

**Recovery.**

- A REQ edit trips a shape or readability violation: restore the contract or
  tighten the body to the Appendix M limits; if the enumeration cannot clear
  the readability bar without dropping load-bearing wording, record it as an
  accepted exception.
- An edit lands in a fingerprint-scoped section: run `npm run build-order`
  before commit. The authority is the section lists in
  `scripts/lib/contract-fingerprint.ts` — `PACKAGE_SECTIONS` and `DATA_SECTIONS` —
  which cover §5.6, §5.9, §5.16–§5.17, §5.19, §5.21–§5.28, §5.31–§5.32, §6.3,
  §6.4.2, §7.7, and Appendix Q. Do not work from a memorised list; a section
  added to either list is fingerprint-scoped the moment it lands.

### V.10 Exchange an artifact between installations

**Entry point.** `manage_artifact (action: list|install|remove|verify)`.

**Exchange formats.** A Novel pack is the Appendix Q interchange JSON produced
by `manage_archive (action: export)`. An adventure module is an Appendix K
Markdown file (with its provenance block, REQ-616). A ruleset package is the
six-file package directory (REQ-389). A codex pack is the `holonovel.codex/1`
JSON produced by `manage_codex (action: export)`.

**Happy path.**

1. On the source installation, produce the artifact: export the Novel, copy
   the adventure Markdown, emit the package with `build-ruleset`, or export the
   codex library.
2. Copy the artifact into the receiving installation's exchange inbox
   (`TTRPG_ARTIFACT_INBOX`, default `<DATA_DIR>/inbox/`). Do not copy it
   directly into a kind directory.
3. Run `manage_artifact (action: install, kind, source)`. The host verifies the
   content hash and any declared provenance (`REQ-096j`, `REQ-617`,
   `REQ-446`), writes the artifact into its kind directory, and audits the
   install. A codex pack's provenance is shape-checked, not attested.
4. Run `manage_artifact (action: list)` to confirm the entry and its integrity
   state. The artifact is also visible through its kind catalog
   (`manage_novel (action: list)`, `manage_adventure (action: list)`,
   `manage_ruleset (action: list)`); a codex pack through
   `manage_artifact (action: list, kind: codex)`.

**Recovery.**

- `[ERROR] [STATE_CONFLICT]` naming the slug: the slug already exists, or the
  declared hash does not match. Re-export from the source; never patch the
  inbox copy.
- `[ERROR] [NOT_FOUND]`: `source` is absent from the inbox. Copy the artifact
  into the inbox named in the error, then retry.
- `manage_artifact (action: verify)` reports the expected and received hashes
  for an on-disk artifact that no longer matches its declaration.
