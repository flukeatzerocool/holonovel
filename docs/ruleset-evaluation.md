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
3. Assign each question to `blind` or `holdout` in the pre-registered bank.
   The builder sees only the blind split; the holdout split stays sealed.
4. Run the blind split with instrumentation (see §4), have the judge score it
   against the source pages, and write the blind report and its SHA-256.
5. Open the holdout split only after the blind report is sealed, run the same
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

- `run_id`, `date`, model identity, harness version, ruleset source hash, and
  question-bank hash;
- cleared environment variables and the out-of-repo run root;
- tool-call count and extraction wall time, input/output tokens, and peak RSS
  (for example from `process.resourceUsage().maxRSS` or `/usr/bin/time -v`);
- search `k`, the per-query hit list, recall@k and MRR;
- conversion fidelity record and diagnostics-sidecar paths plus the coverage
  object (`source_anchors`, `covered`, `percent`, `uncovered_sample`, table
  counts);
- per-question answers, source anchors, judge score, and disposition.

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
names (`schema_version`, `run_id`, `extraction`, `search`, `conversion`,
`answers`). Keep manifests and any commercial evaluation data outside the
repository; only synthetic fixtures or aggregate, license-safe measurements
enter `holonovel/DECISIONS.md` and `CHANGELOG.md`.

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
