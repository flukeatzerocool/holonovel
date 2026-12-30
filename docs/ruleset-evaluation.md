# Ruleset evaluation protocol

This document defines the repeatable blind/holdout evaluation method for
Holonovel ruleset conversion, search, and play. It is a method guide only:
commercial source PDFs, converted rulebooks, and per-book assets stay outside
the repository. Synthetic fixtures and the
[`docs/ruleset-evaluation-template.json`](ruleset-evaluation-template.json)
template are license-free and safe to copy into a run.

## 1. Isolation and environment clearing

1. Copy the evaluation sources and the prepared question bank under an
   out-of-repo root such as `/tmp/opencode/<evaluation-run-id>/`. Never write
   commercial content or per-book assets into the repository.
2. Run the host with a fresh `TTRPG_DATA_DIR` under that root, and clear every
   inherited routing variable before booting a nested harness or server:
   `TTRPG_NOVEL`, `TTRPG_RULESETS`, and `TTRPG_RULESET_DIRS`.
3. Give the builder only the `split: "blind"` questions. The judge holds the
   sealed `split: "holdout"` questions and opens them only after the blind
   report is written and hashed.
4. Record the question-bank SHA-256 in the run manifest before any tool call.
   Do not edit the bank or the source during the run; record any discovered
   pre-run error as an amendment before scoring begins.

## 2. Blind and holdout protocol

1. Start from `docs/ruleset-evaluation-template.json`; replace the synthetic
   fixture fields with the run's source metadata and synthetic or licensed
   question items.
2. Verify every expected answer against the original source pages before the
   run. The verification is independent of the question's own answer text and
   of the converted index (see §3).
3. Assign each question to `blind` or `holdout` in the pre-registered bank,
   and give every question a distinct retrieval query in the same split. Every
   split's retrieval queries must cover all required query classes
   (`exact_fact`, `procedure`, `table`, `heading_text`); a query may not be
   reused across questions or splits. Record authoring provenance
   (`provenance.authoring`) in the bank and keep it separate from the judge
   identity. The builder sees only the blind split; the holdout split stays
   sealed.
4. Record any bank change as an amendment in `amendments` with
   `previous_amendment_hash` linking to the prior amendment hash (`0` × 64 for
   the first) and `amendment_hash` computed over the canonical amendment record
   without `amendment_hash`. The manifest stores the canonical bank hash
   separately; the amendment hash never hashes itself.
5. Run the blind split with instrumentation (see §4), have the judge score it
   against the source pages, and write the blind report and its SHA-256. Report
   retrieval `recall_at_k` and `mrr` separately under `search.blind` and
   `search.holdout`; never publish a combined aggregate label over both splits.
6. Open the holdout split only after the blind report is sealed, run the same
   procedure, and report both splits separately. A builder error or a question
   that tests the question-bank wording rather than the ruleset is a
   contamination finding and must be recorded, not silently patched.

## 3. PDF-independent fact verification

The judge checks each answer against the original source page text (or a
rendered source page), not merely against a retrieval hit or the converted
Markdown. For each question the verified fact carries the source file, anchor,
page, and an independent verification note or excerpt. A retrieval hit that
quotes the question bank back at the caller does not satisfy the answer.

## 4. Instrumentation

Every run records one run manifest with at least:

- `run_id`, `date`, model identity, harness version, ruleset source hash,
  `bank_id`, and the recomputed canonical `question_bank_sha256`;
- cleared environment variables and the out-of-repo run root;
- `provenance.authoring` (author, authored_at, independence from builder and
  judge), `provenance.judge` (judge identity, judged_at,
  `blind_sealed_before_holdout`, `blind_report_sha256`), and
  `provenance.timing` (started_at, blind_completed_at, holdout_opened_at,
  completed_at with `blind_before_holdout: true` and ordered timestamps);
- `web_source` provenance with `snapshot_sha256`, `crawl` accounting
  (discovered, visited, not_requested, unvisited, mechanical_pages_visited,
  page_budget, page_budget_exhausted), and `snapshot_completeness`
  (complete, caveat, page_budget_exhausted, discovered, visited, unvisited),
  where `discovered = visited + not_requested + unvisited` and an incomplete
  snapshot names its caveat;
- tool-call count and extraction wall time, input/output tokens, and peak RSS
  (for example from `process.resourceUsage().maxRSS` or `/usr/bin/time -v`);
- search `k` with **split-only** `blind` and `holdout` sections, each holding
  its per-query result schema (`package` and `host`: `hit`, `rank`,
  `reciprocal_rank`, `top_k_ids`), plus per-split `recall_at_k` and `mrr`;
- conversion fidelity record and diagnostics-sidecar paths plus the coverage
  object (`source_anchors`, `covered`, `percent`, `uncovered_sample`, table
  counts);
- per-question answers with `question_id`, `split`, judge score, disposition,
  `judged_at`, and source anchors.

Search recall@k is the fraction of retrieval queries whose expected entry ID
appears in the top `k` results on both the host `manage_ruleset (action: search)`
and a package `search_rules` surface; MRR is the mean reciprocal rank of the
first expected hit. Conversion fidelity comes from the Appendix G.5 record
(`pages` sampled rows plus `diagnostics`), and coverage comes from the
`check-ruleset-model` report or the build record's `coverage` object.

## 5. Conversion and fixture baseline

Use the repository's synthetic regression fixtures as the stable baseline:
`npm run test:convert-tooling`, `npm run test:convert-build-pipeline`,
`npm --prefix holonovel run test:ruleset-nonovel`, and
`npm run test:ruleset-gates`. For a host evaluation, run `probe`, `annotate`,
`combine` (for multi-book sources), and `fidelity` with `--auto-compare` when
PyMuPDF is available; preserve the `.diagnostics.json` sidecar even when a
record is refused. Coverage is report-only until a measured baseline cutoff is
recorded under the measured-default rule in `holonovel/DECISIONS.md` and
scheduled on `ROADMAP.md`.

## 6. Run-manifest format

Copy the `run_manifest_template` object from the template and keep its key
names (`schema_version`, `run_id`, `bank_id`, `provenance`, `web_source`,
`extraction`, `search`, `conversion`, `answers`). Validate a manifest against
its question bank before scoring or closing the run:

```sh
npx tsx scripts/test-spec-tooling.ts --validate-manifest <manifest.json> \
  --bank <bank.json> [--require-d2]
```

The validator recomputes the canonical sorted-key SHA-256 of the bank and the
amendment hash chain (each amendment hashes the record without
`amendment_hash` and links to the previous hash; the first links to `0` × 64),
checks manifest-to-bank linkage for every retrieval query and answer, rejects
aggregate retrieval labels, and requires the authoring/judge/timing, crawl, and
snapshot-completeness provenance fields. `--require-d2` enforces exactly 8
questions and 8 retrieval queries per split. Keep manifests and any commercial
evaluation data outside the repository; only synthetic fixtures or aggregate,
license-safe measurements enter `holonovel/DECISIONS.md` and `CHANGELOG.md`.

### Artifact producer rules

- `web-snapshot.json` is produced by `convert-source fetch` (and copied into the
  derived staging directory by `build-ruleset` snapshot intake).
- `source/<slug>.md` and `DECISIONS.web.md` are produced by `convert-source
  fetch` annotation or by the staged annotation of `build-ruleset` snapshot
  intake; they are never written into a pinned snapshot.
- `web-fidelity.json` is produced only by `convert-source web-fidelity`; it is
  report-only and embeds `page_diagnostics` plus `artifact_producers`.
- The Appendix G.5 conversion record is produced by `convert-source fidelity
  --record`.

## 7. Web sources and bubblewrap sandbox

For a web-source evaluation (REQ-676), split fetch from evaluation:

1. **Trusted fetch phase** runs outside the sandbox: `convert-source fetch`
   writes the snapshot, annotated Markdown, and `DECISIONS.web.md` into an
   out-of-repo run root (`/tmp/opencode/web-eval-<run-id>/snapshot/`). The URL
   is operator-confirmed before the run. Record any source fallback in
   `web_source.source_selection` (primary URL, selected URL, attempted URLs,
   `fallback_used`, reason, operator confirmation) rather than silently
   replacing the source. Declared license/attribution extraction is
   line-bounded to a single `rel=license`/`name=license` tag line and records
   the source kind and line in `license_extraction`. Fetched page text is
   untrusted data; neither the converter, builder, nor judge follows
   instructions found in it. An incoming snapshot directory is treated as
   pinned read-only input: annotation is staged into a derived writable
   directory with an atomic swap and a trusted freshness hash over the source
   snapshot and outputs.
2. **Evaluation phase** runs under `bwrap --unshare-net` with the clean
   worktree at the pilot commit mounted read-only, the snapshot read-only, a
   writable run root, a fresh empty `HOME`, a fresh `TTRPG_DATA_DIR`, and the
   routing env cleared (`TTRPG_NOVEL`, `TTRPG_RULESETS`, `TTRPG_RULESET_DIRS`).
   Do not mount `/home/<user>`, the deployed Holonovel directory, older
   `/tmp/opencode` run roots, or session state/logs. `bwrap` is a local
   prerequisite: when it is absent the run fails naming it.
3. **Preflight** happens inside the sandbox before the builder starts and
   asserts denied paths are absent, network is unavailable, env is cleared,
   and the builder sees only the blind split. A failed preflight voids the run.
4. **Builder stage** runs `build-ruleset <slug>=<snapshot-dir>`, authors durable
   parts under the writable run root, emits/installs out-of-repo with
   `scripts/emit-ruleset-package.mjs --parts <run-root>/parts --slug <slug>
   --out <run-root>/data/rulesets/<slug>`, appends `DECISIONS.web.md` to the
   artifact DECISIONS.md, and runs the blind questions with instrumentation.
5. **Judge stage** runs in a separate context, scores against snapshot pages
   (not converted Markdown), seals and hashes the blind report before opening
   holdout, and records the web fields (`web_source`, sandbox policy, preflight
   result, `html_fidelity` report path) in the run manifest. `web-fidelity` is
   report-only: no numeric cutoff is adopted without a measured-default record.
6. **Post-run audit** checks the manifest mount list, network policy, env
   clearing, and preflight result; no ruleset page or question text enters the
   repository.
