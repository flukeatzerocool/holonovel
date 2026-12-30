#!/usr/bin/env npx tsx
/**
 * test-spec-tooling.ts — self-tests for the spec-delta and compare-spec-code
 * flags added by the 2026-09-27 conformance follow-up. [gate]
 *
 * Guards `spec-delta --base` and `compare-spec-code --dedicated`/`--bundles`
 * against regression. Deterministic; reads the working tree and git refs only,
 * no network. Wired into `check` and `check:fast`.
 *
 * Exit codes: 0 = pass, 1 = assertion failure, 2 = fatal.
 */
import { mkTempRoot } from "./lib/temp.js";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { readSpec, extractReqBodies, extractReqHeaders, changedReqBodies, extractAppendixERows } from "./lib/parse-spec.js";
import { ReqIndexDataError, buildReqIndex, markerFinding, renderReqIndexRegion, replaceReqIndexRegion } from "./lib/req-index.js";
import { parseRecordedBudgets } from "./lib/surface-record.js";
import { hasUnfilledVerification, hasFingerprintDelta, isLegacyDeltaExempt, isPlaceholderVerification, renderFingerprintDelta } from "./lib/spec-update.js";
import { hashFile } from "./lib/hash.js";
import { classifyDelta, hasEditorialDisposition, reqFamily } from "./lib/spec-delta-classify.js";
import { sameRemote } from "./lib/remote-url.js";
import { parseAppendices } from "./lib/appendices.js";
import { specCopyFindings } from "./lib/spec-copy.js";
import { SERVERS } from "./lib/servers.js";
import {
  REQUIRED_PIN_NAMES,
  duePins,
  parseCofPin,
  parsePinsJson,
  runCheckCli,
  validatePinSet,
} from "./lib/upstream-pins.js";

const root = join(import.meta.dirname, "..");
const SPEC_TEXT = readSpec();
let passed = 0;
let failed = 0;

function check(ok: boolean, label: string): void {
  if (ok) { passed++; console.log(`  PASS ${label}`); }
  else { failed++; console.error(`  FAIL ${label}`); }
}

function run(args: string[]): string {
  return execFileSync("npx", ["tsx", ...args], { cwd: root, encoding: "utf-8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] });
}
function runCode(args: string[]): { code: number; out: string } {
  try {
    return { code: 0, out: run(args) };
  } catch (e: any) {
    return { code: Number(e?.status ?? -1), out: `${e?.stdout ?? ""}${e?.stderr ?? ""}` };
  }
}

// A hermetic fixture repository. The self-test must not depend on this
// checkout's history: a depth-1 CI clone has no ancestor, so a history walk
// degrades to HEAD and the delta assertions fail on a delta they cannot see
// (recurrence: 2026-10-31, publish run 41234740196). Two commits with different
// assembled specs give every checkout a real `--base` target.
interface DeltaFixture { dir: string; base: string; modifiedReq: string }

function buildDeltaFixture(): DeltaFixture {
  const dir = mkTempRoot("spec-delta-fixture-");
  const spec = (body: string): string =>
    `# Fixture Spec\n\n## 5. Requirements\n\n**REQ-999 — Fixture requirement.** ${body}\n\n*Check:* fixture.\n`;
  const writeSpec = (body: string): void => {
    writeFileSync(join(dir, "holonovel.md"), body);
    mkdirSync(join(dir, "holonovel"), { recursive: true });
    const hash = createHash("sha256").update(readFileSync(join(dir, "holonovel.md"))).digest("hex");
    writeFileSync(join(dir, "holonovel", "DECISIONS.md"), `# Decisions\n\n**Spec hash:** ${hash}\n`);
  };
  writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "fixture", version: "0.0.0" }));
  const git = (args: string[]): void => {
    execFileSync("git", args, { cwd: dir, stdio: "ignore" });
  };
  git(["init", "-b", "main"]);
  git(["config", "user.email", "fixture@example.invalid"]);
  git(["config", "user.name", "Fixture"]);
  writeSpec(spec("Original body."));
  git(["add", "-A"]);
  git(["commit", "-m", "fixture A"]);
  writeSpec(spec("Edited body."));
  git(["add", "-A"]);
  git(["commit", "-m", "fixture B"]);
  return { dir, base: "HEAD~1", modifiedReq: "999" };
}


// ── Evaluation run-manifest validator (REQ-676 / R-2, R-3, R-4, E-2) ────────
// Owned here so the operational `--validate-manifest --bank` mode and its
// self-tests share one implementation. The canonical bank hash is SHA-256 over
// recursively key-sorted JSON; each amendment hash covers the amendment record
// without `amendment_hash`, so the chain is non-self-referential.
const EVAL_QUERY_CLASSES = ["exact_fact", "procedure", "table", "heading_text"] as const;
const EVAL_SPLITS = ["blind", "holdout"] as const;
const EVAL_ZERO_HASH = "0".repeat(64);

function canonicalEvaluationJson(value: unknown): string {
  const normalize = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(normalize);
    if (node && typeof node === "object") {
      const out: Record<string, unknown> = {};
      for (const key of Object.keys(node as Record<string, unknown>).sort()) {
        out[key] = normalize((node as Record<string, unknown>)[key]);
      }
      return out;
    }
    return node;
  };
  return JSON.stringify(normalize(value));
}

function sha256Evaluation(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function isHex64(value: unknown): boolean {
  return typeof value === "string" && /^[0-9a-f]{64}$/.test(value);
}

function isIsoTimestamp(value: unknown): boolean {
  return typeof value === "string" && value.trim() !== "" && Number.isFinite(Date.parse(value));
}

function isPositiveInt(value: unknown): boolean {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function isNonNegativeInt(value: unknown): boolean {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function isNonEmptyString(value: unknown): boolean {
  return typeof value === "string" && value.trim() !== "";
}

function validateEvaluationBank(bank: any, findings: string[]): void {
  if (!bank || typeof bank !== "object" || Array.isArray(bank)) {
    findings.push("bank: expected a JSON object");
    return;
  }
  if (bank.schema_version !== 1) findings.push("bank.schema_version must be 1");
  if (!isNonEmptyString(bank.bank_id)) findings.push("bank.bank_id is required");
  if (!isPositiveInt(bank.k)) findings.push("bank.k must be a positive integer");
  if (!isIsoTimestamp(bank.pre_registered_at)) findings.push("bank.pre_registered_at must be a timestamp");
  const authoring = bank.provenance?.authoring;
  if (!authoring || typeof authoring !== "object") {
    findings.push("bank.provenance.authoring is required");
  } else {
    if (!isNonEmptyString(authoring.author)) findings.push("bank.provenance.authoring.author is required");
    if (!isIsoTimestamp(authoring.authored_at)) findings.push("bank.provenance.authoring.authored_at must be a timestamp");
  }
  if (!Array.isArray(bank.questions) || bank.questions.length === 0) {
    findings.push("bank.questions must be a non-empty array");
  }
  const questions = Array.isArray(bank.questions) ? bank.questions : [];
  const questionById = new Map<string, any>();
  const splitCounts: Record<string, number> = { blind: 0, holdout: 0 };
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const label = `bank.questions[${i}]`;
    if (!q || typeof q !== "object") { findings.push(`${label}: expected an object`); continue; }
    if (!isNonEmptyString(q.id)) { findings.push(`${label}.id is required`); continue; }
    if (questionById.has(q.id)) findings.push(`${label}: duplicate question id '${q.id}'`);
    questionById.set(q.id, q);
    if (!EVAL_SPLITS.includes(q.split)) findings.push(`${label} '${q.id}': split must be blind or holdout`);
    else splitCounts[q.split] = (splitCounts[q.split] ?? 0) + 1;
    if (!isNonEmptyString(q.query)) findings.push(`${label} '${q.id}': query is required`);
    if (!isNonEmptyString(q.category)) findings.push(`${label} '${q.id}': category is required`);
    if (!q.expected_source || typeof q.expected_source !== "object") findings.push(`${label} '${q.id}': expected_source is required`);
  }
  const counts = bank.counts;
  if (!counts || typeof counts !== "object") {
    findings.push("bank.counts is required");
  } else if (counts.total !== questions.length || counts.blind !== splitCounts.blind || counts.holdout !== splitCounts.holdout) {
    findings.push(`bank.counts mismatch: declared ${JSON.stringify(counts)} vs actual total=${questions.length} blind=${splitCounts.blind} holdout=${splitCounts.holdout}`);
  }
  if (!Array.isArray(bank.retrieval_queries) || bank.retrieval_queries.length === 0) {
    findings.push("bank.retrieval_queries must be a non-empty array");
  }
  const retrieval = Array.isArray(bank.retrieval_queries) ? bank.retrieval_queries : [];
  const queryIds = new Set<string>();
  const queryTexts = new Set<string>();
  const classesBySplit: Record<string, Set<string>> = { blind: new Set(), holdout: new Set() };
  const questionsWithQuery = new Set<string>();
  for (let i = 0; i < retrieval.length; i++) {
    const rq = retrieval[i];
    const label = `bank.retrieval_queries[${i}]`;
    if (!rq || typeof rq !== "object") { findings.push(`${label}: expected an object`); continue; }
    if (!isNonEmptyString(rq.id)) { findings.push(`${label}.id is required`); continue; }
    if (queryIds.has(rq.id)) findings.push(`${label}: duplicate query id '${rq.id}'`);
    queryIds.add(rq.id);
    if (!EVAL_SPLITS.includes(rq.split)) findings.push(`${label} '${rq.id}': split must be blind or holdout`);
    const question = questionById.get(rq.question_id);
    if (!question) findings.push(`${label} '${rq.id}': question_id '${rq.question_id}' not found in bank.questions`);
    else if (question.split !== rq.split) findings.push(`${label} '${rq.id}': split '${rq.split}' does not match question split '${question.split}'`);
    else questionsWithQuery.add(`${rq.split}:${rq.question_id}`);
    if (!isNonEmptyString(rq.query)) findings.push(`${label} '${rq.id}': query text is required`);
    else {
      const normalized = rq.query.trim().toLowerCase();
      if (queryTexts.has(normalized)) findings.push(`${label} '${rq.id}': duplicate retrieval query text '${rq.query}'`);
      queryTexts.add(normalized);
    }
    if (!EVAL_QUERY_CLASSES.includes(rq.query_class)) {
      findings.push(`${label} '${rq.id}': query_class must be one of ${EVAL_QUERY_CLASSES.join(", ")}`);
    } else if (EVAL_SPLITS.includes(rq.split)) {
      classesBySplit[rq.split].add(rq.query_class);
    }
    if (!Array.isArray(rq.expected_entry_ids) || rq.expected_entry_ids.length === 0 || rq.expected_entry_ids.some((id: unknown) => !isNonEmptyString(id))) {
      findings.push(`${label} '${rq.id}': expected_entry_ids must be a non-empty string array`);
    }
    if (!isPositiveInt(rq.k)) findings.push(`${label} '${rq.id}': k must be a positive integer`);
  }
  for (const q of questions) {
    if (isNonEmptyString(q?.id) && EVAL_SPLITS.includes(q?.split) && !questionsWithQuery.has(`${q.split}:${q.id}`)) {
      findings.push(`bank question '${q.id}' (${q.split}) has no retrieval query`);
    }
  }
  for (const split of EVAL_SPLITS) {
    for (const queryClass of EVAL_QUERY_CLASSES) {
      if (!classesBySplit[split].has(queryClass)) {
        findings.push(`bank ${split} retrieval queries do not cover required query_class '${queryClass}'`);
      }
    }
  }
  // Non-self-referential amendment chain: each hash excludes its own field and
  // links to the prior hash (zero hash for the first record).
  const amendments = bank.amendments === undefined ? [] : bank.amendments;
  if (!Array.isArray(amendments)) {
    findings.push("bank.amendments must be an array when present");
  } else {
    let previous = EVAL_ZERO_HASH;
    const amendmentIds = new Set<string>();
    for (let i = 0; i < amendments.length; i++) {
      const amendment = amendments[i];
      const label = `bank.amendments[${i}]`;
      if (!amendment || typeof amendment !== "object") { findings.push(`${label}: expected an object`); continue; }
      if (!isNonEmptyString(amendment.id)) findings.push(`${label}.id is required`);
      else if (amendmentIds.has(amendment.id)) findings.push(`${label}: duplicate amendment id '${amendment.id}'`);
      else amendmentIds.add(amendment.id);
      if (!isNonEmptyString(amendment.author)) findings.push(`${label}.author is required`);
      if (!isNonEmptyString(amendment.reason)) findings.push(`${label}.reason is required`);
      if (!isIsoTimestamp(amendment.at ?? amendment.timestamp ?? amendment.date)) findings.push(`${label} must carry an ISO timestamp`);
      if (amendment.previous_amendment_hash !== previous) {
        findings.push(`${label} '${amendment.id}': previous_amendment_hash does not link to the prior amendment (self-referential or broken chain)`);
      }
      const { amendment_hash: storedHash, ...hashedBody } = amendment;
      const computed = sha256Evaluation(canonicalEvaluationJson(hashedBody));
      if (!isHex64(storedHash) || storedHash !== computed) {
        findings.push(`${label} '${amendment.id}': amendment_hash does not match the canonical record without amendment_hash`);
      }
      if (isHex64(storedHash)) previous = storedHash;
    }
  }
}

function validateEvaluationManifest(
  manifest: any,
  bank: any,
  options: { requireD2?: boolean } = {},
): string[] {
  const findings: string[] = [];
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
    return ["manifest: expected a JSON object"];
  }
  if (manifest.schema_version !== 1) findings.push("manifest.schema_version must be 1");
  for (const field of ["run_id", "date", "model", "harness_version", "ruleset_slug"]) {
    if (!isNonEmptyString(manifest[field])) findings.push(`manifest.${field} is required`);
  }
  if (!isNonEmptyString(manifest.bank_id)) findings.push("manifest.bank_id is required");
  if (!isHex64(manifest.ruleset_source_sha256)) findings.push("manifest.ruleset_source_sha256 must be a 64-hex SHA-256");
  if (!isHex64(manifest.question_bank_sha256)) findings.push("manifest.question_bank_sha256 must be a 64-hex SHA-256");
  if (!Array.isArray(manifest.env_cleared) || !["TTRPG_NOVEL", "TTRPG_RULESETS", "TTRPG_RULESET_DIRS"].every((name) => manifest.env_cleared.includes(name))) {
    findings.push("manifest.env_cleared must name TTRPG_NOVEL, TTRPG_RULESETS, and TTRPG_RULESET_DIRS");
  }
  if (!isNonNegativeInt(manifest.tool_call_count)) findings.push("manifest.tool_call_count must be a non-negative integer");
  const extraction = manifest.extraction;
  if (!extraction || typeof extraction !== "object") {
    findings.push("manifest.extraction is required");
  } else {
    for (const field of ["wall_time_ms", "tokens_in", "tokens_out", "peak_rss_mb"]) {
      if (typeof extraction[field] !== "number" || !Number.isFinite(extraction[field]) || extraction[field] < 0) {
        findings.push(`manifest.extraction.${field} must be a non-negative number`);
      }
    }
  }
  // R-4/E-2 — authoring, judge, and timing provenance.
  const provenance = manifest.provenance;
  if (!provenance || typeof provenance !== "object") {
    findings.push("manifest.provenance is required");
  } else {
    const authoring = provenance.authoring;
    const judge = provenance.judge;
    const timing = provenance.timing;
    if (!authoring || typeof authoring !== "object") {
      findings.push("manifest.provenance.authoring is required");
    } else {
      if (!isNonEmptyString(authoring.author)) findings.push("manifest.provenance.authoring.author is required");
      if (!isIsoTimestamp(authoring.authored_at)) findings.push("manifest.provenance.authoring.authored_at must be a timestamp");
      if (authoring.independent_of_builder !== true) findings.push("manifest.provenance.authoring.independent_of_builder must be true");
      if (authoring.independent_of_judge !== true) findings.push("manifest.provenance.authoring.independent_of_judge must be true");
    }
    if (!judge || typeof judge !== "object") {
      findings.push("manifest.provenance.judge is required");
    } else {
      if (!isNonEmptyString(judge.judge)) findings.push("manifest.provenance.judge.judge is required");
      if (!isIsoTimestamp(judge.judged_at)) findings.push("manifest.provenance.judge.judged_at must be a timestamp");
      if (judge.blind_sealed_before_holdout !== true) findings.push("manifest.provenance.judge.blind_sealed_before_holdout must be true");
      if (!isHex64(judge.blind_report_sha256)) findings.push("manifest.provenance.judge.blind_report_sha256 must be a 64-hex SHA-256");
      if (isNonEmptyString(authoring?.author) && isNonEmptyString(judge.judge)
        && authoring.author.trim().toLowerCase() === judge.judge.trim().toLowerCase()) {
        findings.push("manifest provenance requires separate authoring and judge identities");
      }
    }
    if (!timing || typeof timing !== "object") {
      findings.push("manifest.provenance.timing is required");
    } else {
      for (const field of ["started_at", "blind_completed_at", "holdout_opened_at", "completed_at"]) {
        if (!isIsoTimestamp(timing[field])) findings.push(`manifest.provenance.timing.${field} must be a timestamp`);
      }
      if (timing.blind_before_holdout !== true) findings.push("manifest.provenance.timing.blind_before_holdout must be true");
      if (["started_at", "blind_completed_at", "holdout_opened_at", "completed_at"].every((field) => isIsoTimestamp(timing[field]))) {
        const times = ["started_at", "blind_completed_at", "holdout_opened_at", "completed_at"].map((field) => Date.parse(timing[field]));
        if (!(times[0] <= times[1] && times[1] <= times[2] && times[2] <= times[3])) {
          findings.push("manifest.provenance.timing timestamps are out of order (started <= blind_completed <= holdout_opened <= completed required)");
        }
      }
    }
  }
  // Crawl / snapshot completeness provenance.
  const webSource = manifest.web_source;
  if (!webSource || typeof webSource !== "object") {
    findings.push("manifest.web_source is required");
  } else {
    if (!isNonEmptyString(webSource.source_url)) findings.push("manifest.web_source.source_url is required");
    if (!isHex64(webSource.snapshot_sha256)) findings.push("manifest.web_source.snapshot_sha256 must be a 64-hex SHA-256");
    const crawl = webSource.crawl;
    if (!crawl || typeof crawl !== "object") {
      findings.push("manifest.web_source.crawl is required");
    } else {
      for (const field of ["discovered", "visited", "not_requested", "unvisited", "mechanical_pages_visited", "page_budget"]) {
        if (!isNonNegativeInt(crawl[field])) findings.push(`manifest.web_source.crawl.${field} must be a non-negative integer`);
      }
      if (typeof crawl.page_budget_exhausted !== "boolean") findings.push("manifest.web_source.crawl.page_budget_exhausted must be a boolean");
      if ([crawl.discovered, crawl.visited, crawl.not_requested, crawl.unvisited].every(isNonNegativeInt)
        && crawl.discovered !== crawl.visited + crawl.not_requested + crawl.unvisited) {
        findings.push(`manifest.web_source.crawl invariant failed: discovered ${crawl.discovered} != visited ${crawl.visited} + not_requested ${crawl.not_requested} + unvisited ${crawl.unvisited}`);
      }
    }
    const completeness = webSource.snapshot_completeness;
    if (!completeness || typeof completeness !== "object") {
      findings.push("manifest.web_source.snapshot_completeness is required");
    } else {
      if (typeof completeness.complete !== "boolean") findings.push("manifest.web_source.snapshot_completeness.complete must be a boolean");
      if (typeof completeness.caveat !== "string") findings.push("manifest.web_source.snapshot_completeness.caveat is required");
      if (typeof completeness.page_budget_exhausted !== "boolean") findings.push("manifest.web_source.snapshot_completeness.page_budget_exhausted must be a boolean");
      for (const field of ["discovered", "visited", "unvisited"]) {
        if (!isNonNegativeInt(completeness[field])) findings.push(`manifest.web_source.snapshot_completeness.${field} must be a non-negative integer`);
      }
      if (completeness.complete === false && !isNonEmptyString(completeness.caveat)) {
        findings.push("manifest.web_source.snapshot_completeness.caveat is required when complete is false");
      }
      if (crawl && typeof crawl === "object") {
        for (const field of ["discovered", "visited", "unvisited"]) {
          if (completeness[field] !== crawl[field]) {
            findings.push(`manifest.web_source.snapshot_completeness.${field} (${completeness[field]}) disagrees with crawl.${field} (${crawl[field]})`);
          }
        }
        if (completeness.page_budget_exhausted !== crawl.page_budget_exhausted) {
          findings.push("manifest.web_source.snapshot_completeness.page_budget_exhausted disagrees with crawl.page_budget_exhausted");
        }
        if (crawl.page_budget_exhausted === true && completeness.complete === true) {
          findings.push("manifest.web_source.snapshot_completeness cannot be complete when the page budget was exhausted");
        }
      }
    }
  }
  // Bank validation, canonical hash recomputation, and linkage.
  validateEvaluationBank(bank, findings);
  if (bank && typeof bank === "object" && !Array.isArray(bank)) {
    const bankHash = sha256Evaluation(canonicalEvaluationJson(bank));
    if (manifest.question_bank_sha256 !== bankHash) {
      findings.push(`manifest.question_bank_sha256 does not match the canonical bank hash (${bankHash})`);
    }
    if (isNonEmptyString(bank.bank_id) && manifest.bank_id !== bank.bank_id) {
      findings.push(`manifest.bank_id '${manifest.bank_id}' does not match bank.bank_id '${bank.bank_id}'`);
    }
    const bankQueries = Array.isArray(bank.retrieval_queries) ? bank.retrieval_queries : [];
    const search = manifest.search;
    if (!search || typeof search !== "object") {
      findings.push("manifest.search is required");
    } else {
      for (const forbidden of ["queries", "recall_at_k", "mrr"]) {
        if (forbidden in search) {
          findings.push(`manifest.search.${forbidden} is forbidden: report retrieval scores per split, never as an aggregate`);
        }
      }
      for (const split of EVAL_SPLITS) {
        const section = search[split];
        if (!section || typeof section !== "object") {
          findings.push(`manifest.search.${split} is required`);
          continue;
        }
        if (!Array.isArray(section.queries)) {
          findings.push(`manifest.search.${split}.queries must be an array`);
          continue;
        }
        if (typeof section.recall_at_k !== "number" || section.recall_at_k < 0 || section.recall_at_k > 1) {
          findings.push(`manifest.search.${split}.recall_at_k must be a number in [0, 1]`);
        }
        if (typeof section.mrr !== "number" || section.mrr < 0 || section.mrr > 1) {
          findings.push(`manifest.search.${split}.mrr must be a number in [0, 1]`);
        }
        const expectedQueries = bankQueries.filter((q: any) => q?.split === split);
        const bankById = new Map<string, any>(expectedQueries.map((q: any) => [q.id, q]));
        if (options.requireD2 && section.queries.length !== 8) {
          findings.push(`manifest.search.${split}.queries count ${section.queries.length} != 8 (--require-d2)`);
        }
        if (section.queries.length !== expectedQueries.length) {
          findings.push(`manifest.search.${split}.queries count ${section.queries.length} != bank ${split} query count ${expectedQueries.length}`);
        }
        const seenQueryIds = new Set<string>();
        let bothHits = 0;
        let mrrSum = 0;
        for (let i = 0; i < section.queries.length; i++) {
          const result = section.queries[i];
          const label = `manifest.search.${split}.queries[${i}]`;
          if (!result || typeof result !== "object") { findings.push(`${label}: expected an object`); continue; }
          if (!isNonEmptyString(result.id)) { findings.push(`${label}.id is required`); continue; }
          if (seenQueryIds.has(result.id)) findings.push(`${label}: duplicate query id '${result.id}'`);
          seenQueryIds.add(result.id);
          if (result.split !== split) findings.push(`${label} '${result.id}': split '${result.split}' does not match section '${split}'`);
          const bankQuery = bankById.get(result.id);
          if (!bankQuery) {
            findings.push(`${label} '${result.id}': not linked to a ${split} bank retrieval query`);
            continue;
          }
          if (result.question_id !== bankQuery.question_id) findings.push(`${label} '${result.id}': question_id does not match bank`);
          if (result.query !== bankQuery.query) findings.push(`${label} '${result.id}': query text does not match bank`);
          if (result.query_class !== bankQuery.query_class) findings.push(`${label} '${result.id}': query_class does not match bank`);
          if (result.k !== bankQuery.k) findings.push(`${label} '${result.id}': k does not match bank`);
          if (JSON.stringify(result.expected_entry_ids) !== JSON.stringify(bankQuery.expected_entry_ids)) {
            findings.push(`${label} '${result.id}': expected_entry_ids do not match bank`);
          }
          const expectedIds: string[] = Array.isArray(result.expected_entry_ids) ? result.expected_entry_ids : [];
          const validateSurface = (surfaceName: "package" | "host"): number => {
            const surface = result[surfaceName];
            const slabel = `${label} '${result.id}'.${surfaceName}`;
            if (!surface || typeof surface !== "object") { findings.push(`${slabel} is required`); return 0; }
            if (typeof surface.hit !== "boolean") findings.push(`${slabel}.hit must be a boolean`);
            if (!Array.isArray(surface.top_k_ids) || surface.top_k_ids.some((id: unknown) => typeof id !== "string")) {
              findings.push(`${slabel}.top_k_ids must be a string array`);
            }
            if (!(surface.rank === null || (typeof surface.rank === "number" && Number.isInteger(surface.rank)))) {
              findings.push(`${slabel}.rank must be an integer or null`);
            }
            if (typeof surface.reciprocal_rank !== "number" || surface.reciprocal_rank < 0 || surface.reciprocal_rank > 1) {
              findings.push(`${slabel}.reciprocal_rank must be a number in [0, 1]`);
            }
            if (Array.isArray(surface.top_k_ids) && isPositiveInt(result.k) && surface.top_k_ids.length > result.k) {
              findings.push(`${slabel}.top_k_ids length exceeds k`);
            }
            const topIds: string[] = Array.isArray(surface.top_k_ids) ? surface.top_k_ids : [];
            const firstIndex = topIds.findIndex((id) => expectedIds.includes(id));
            const computedHit = firstIndex >= 0;
            if (surface.hit !== computedHit) findings.push(`${slabel}.hit does not match expected_entry_ids in top_k_ids`);
            if (computedHit) {
              if (surface.rank !== firstIndex + 1) findings.push(`${slabel}.rank must equal the first expected hit position ${firstIndex + 1}`);
              if (typeof surface.reciprocal_rank === "number" && Math.abs(surface.reciprocal_rank - 1 / (firstIndex + 1)) > 1e-6) {
                findings.push(`${slabel}.reciprocal_rank must equal 1/rank`);
              }
            } else {
              if (surface.rank !== null) findings.push(`${slabel}.rank must be null when hit is false`);
              if (typeof surface.reciprocal_rank === "number" && surface.reciprocal_rank !== 0) findings.push(`${slabel}.reciprocal_rank must be 0 when hit is false`);
            }
            return computedHit ? 1 : 0;
          };
          const pkgHit = validateSurface("package");
          const hostHit = validateSurface("host");
          const both = pkgHit === 1 && hostHit === 1;
          if (both) bothHits++;
          mrrSum += both
            ? Math.min(Number(result.package?.reciprocal_rank ?? 0), Number(result.host?.reciprocal_rank ?? 0))
            : 0;
        }
        for (const bankQuery of expectedQueries) {
          if (!seenQueryIds.has(bankQuery.id)) findings.push(`manifest.search.${split} missing bank query '${bankQuery.id}'`);
        }
        if (section.queries.length > 0) {
          const expectedRecall = bothHits / section.queries.length;
          const expectedMrr = mrrSum / section.queries.length;
          if (typeof section.recall_at_k === "number" && Math.abs(section.recall_at_k - expectedRecall) > 1e-6) {
            findings.push(`manifest.search.${split}.recall_at_k ${section.recall_at_k} != recomputed ${expectedRecall}`);
          }
          if (typeof section.mrr === "number" && Math.abs(section.mrr - expectedMrr) > 1e-6) {
            findings.push(`manifest.search.${split}.mrr ${section.mrr} != recomputed ${expectedMrr}`);
          }
        }
      }
    }
    if (!Array.isArray(manifest.answers)) {
      findings.push("manifest.answers must be an array");
    } else {
      const bankQuestions = Array.isArray(bank.questions) ? bank.questions : [];
      const answered = new Set<string>();
      const expectedByQuestion = new Map<string, any>(bankQuestions.map((q: any) => [q.id, q]));
      for (let i = 0; i < manifest.answers.length; i++) {
        const answer = manifest.answers[i];
        const label = `manifest.answers[${i}]`;
        if (!answer || typeof answer !== "object") { findings.push(`${label}: expected an object`); continue; }
        const question = expectedByQuestion.get(answer.question_id);
        if (!question) { findings.push(`${label}: question_id '${answer.question_id}' not found in bank`); continue; }
        if (answer.split !== question.split) findings.push(`${label}: split '${answer.split}' does not match bank question split '${question.split}'`);
        if (answered.has(answer.question_id)) findings.push(`${label}: duplicate answer for question '${answer.question_id}'`);
        answered.add(answer.question_id);
        if (typeof answer.score !== "number" || answer.score < 0 || answer.score > 1) findings.push(`${label}.score must be a number in [0, 1]`);
        if (!isNonEmptyString(answer.disposition)) findings.push(`${label}.disposition is required`);
        if (!isIsoTimestamp(answer.judged_at)) findings.push(`${label}.judged_at must be a timestamp`);
        if (!Array.isArray(answer.source_anchors) || answer.source_anchors.length === 0 || answer.source_anchors.some((a: unknown) => !isNonEmptyString(a))) {
          findings.push(`${label}.source_anchors must be a non-empty string array`);
        }
      }
      for (const q of bankQuestions) {
        if (isNonEmptyString(q?.id) && !answered.has(q.id)) findings.push(`manifest.answers missing bank question '${q.id}'`);
      }
      if (options.requireD2) {
        for (const split of EVAL_SPLITS) {
          const splitAnswers = manifest.answers.filter((a: any) => a?.split === split);
          if (splitAnswers.length !== 8) findings.push(`manifest.answers ${split} count ${splitAnswers.length} != 8 (--require-d2)`);
        }
        for (const split of EVAL_SPLITS) {
          const splitQuestions = (Array.isArray(bank?.questions) ? bank.questions : []).filter((q: any) => q?.split === split);
          if (splitQuestions.length !== 8) findings.push(`bank ${split} question count ${splitQuestions.length} != 8 (--require-d2)`);
          const splitQueries = bankQueries.filter((q: any) => q?.split === split);
          if (splitQueries.length !== 8) findings.push(`bank ${split} retrieval query count ${splitQueries.length} != 8 (--require-d2)`);
        }
      }
    }
  }
  return findings;
}

const VALIDATE_MANIFEST_USAGE = `Usage: npx tsx scripts/test-spec-tooling.ts --validate-manifest <manifest.json> --bank <bank.json> [--require-d2] [--json] [--help]

  --validate-manifest <file>  Run manifest to validate against its question bank
  --bank <file>               Question bank JSON (questions + retrieval queries)
  --require-d2                Require the corrected-pilot D2 shape (8 per split)
  --json                      Print { valid, findings } as JSON on stdout
  --help, -h                  Show this message`;

function runValidateManifestCli(argv: string[]): number {
  let manifestPath = "";
  let bankPath = "";
  let requireD2 = false;
  let jsonOut = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg === "--help" || arg === "-h") {
      console.log(VALIDATE_MANIFEST_USAGE);
      return 0;
    }
    if (arg === "--validate-manifest") {
      const value = argv[++i];
      if (!value || value.startsWith("--")) { console.error("test-spec-tooling: --validate-manifest requires a file"); return 1; }
      manifestPath = value;
      continue;
    }
    if (arg === "--bank") {
      const value = argv[++i];
      if (!value || value.startsWith("--")) { console.error("test-spec-tooling: --bank requires a file"); return 1; }
      bankPath = value;
      continue;
    }
    if (arg === "--require-d2") { requireD2 = true; continue; }
    if (arg === "--json") { jsonOut = true; continue; }
    console.error(`test-spec-tooling: unknown flag '${arg}'`);
    console.error(VALIDATE_MANIFEST_USAGE);
    return 1;
  }
  if (!manifestPath) { console.error("test-spec-tooling: --validate-manifest <manifest.json> is required"); return 1; }
  if (!bankPath) { console.error("test-spec-tooling: --bank <bank.json> is required"); return 1; }
  let manifest: unknown;
  let bank: unknown;
  try {
    manifest = JSON.parse(readFileSync(manifestPath, "utf-8"));
  } catch (error) {
    console.error(`test-spec-tooling: cannot read manifest '${manifestPath}': ${(error as Error).message}`);
    return 1;
  }
  try {
    bank = JSON.parse(readFileSync(bankPath, "utf-8"));
  } catch (error) {
    console.error(`test-spec-tooling: cannot read bank '${bankPath}': ${(error as Error).message}`);
    return 1;
  }
  const findings = validateEvaluationManifest(manifest, bank, { requireD2 });
  if (jsonOut) {
    console.log(JSON.stringify({ valid: findings.length === 0, findings }, null, 2));
  } else if (findings.length > 0) {
    console.error(`manifest validation failed (${findings.length} finding(s)):`);
    for (const finding of findings) console.error(`  - ${finding}`);
  } else {
    console.log(`PASS: manifest '${manifestPath}' matches bank '${bankPath}'${requireD2 ? " (D2: 8 per split)" : ""}`);
  }
  return findings.length === 0 ? 0 : 1;
}


function makeEvaluationFixture(perSplit = 8): { bank: any; manifest: any } {
  const classes = [...EVAL_QUERY_CLASSES];
  const questions: any[] = [];
  const queries: any[] = [];
  const answers: any[] = [];
  let qn = 0;
  let rn = 0;
  for (const split of EVAL_SPLITS) {
    for (let i = 0; i < perSplit; i++) {
      qn++;
      rn++;
      const qid = `q-${String(qn).padStart(3, "0")}`;
      const rid = `r-${String(rn).padStart(3, "0")}`;
      const expectedId = `synthetic-entry-${String(rn).padStart(3, "0")}`;
      questions.push({
        id: qid,
        split,
        category: classes[i % classes.length],
        query: `${split} question ${i + 1}: how does synthetic rule ${qn} resolve?`,
        expected_answer_terms: [`synthetic answer ${qn}`],
        expected_source: { file: "synthetic.md", anchor: `synthetic-${qn}` },
        forbidden_terms: ["question-bank-only"],
        rubric: { correct_points: 1, partial_points: 0, require_source_citation: true },
      });
      queries.push({
        id: rid,
        split,
        question_id: qid,
        query: `${split} retrieval query ${i + 1} for synthetic rule ${qn}`,
        query_class: classes[i % classes.length],
        expected_entry_ids: [expectedId],
        k: 8,
      });
      answers.push({
        question_id: qid,
        split,
        answer: `synthetic answer ${qn}`,
        source_anchors: [`synthetic.md#synthetic-${qn}`],
        score: 1,
        disposition: "correct",
        judged_at: split === "blind" ? "2026-12-29T01:00:00.000Z" : "2026-12-29T01:35:00.000Z",
      });
    }
  }
  const blind = perSplit;
  const total = perSplit * 2;
  const amendment1: any = {
    id: "am-001",
    author: "synthetic-author",
    at: "2026-12-29T00:05:00.000Z",
    reason: "initial synthetic amendment",
    changes: ["questions"],
    previous_amendment_hash: EVAL_ZERO_HASH,
  };
  amendment1.amendment_hash = sha256Evaluation(canonicalEvaluationJson(amendment1));
  const amendment2: any = {
    id: "am-002",
    author: "synthetic-author",
    at: "2026-12-29T00:10:00.000Z",
    reason: "second synthetic amendment",
    changes: ["retrieval_queries"],
    previous_amendment_hash: amendment1.amendment_hash,
  };
  amendment2.amendment_hash = sha256Evaluation(canonicalEvaluationJson(amendment2));
  const bank: any = {
    schema_version: 1,
    bank_id: "synthetic-bank-001",
    k: 8,
    pre_registered_at: "2026-12-29T00:00:00.000Z",
    counts: { total, blind, holdout: blind },
    provenance: {
      authoring: { author: "synthetic-author", authored_at: "2026-12-29T00:00:00.000Z" },
    },
    questions,
    retrieval_queries: queries,
    amendments: [amendment1, amendment2],
  };
  const bankHash = sha256Evaluation(canonicalEvaluationJson(bank));
  const searchSection = (split: "blind" | "holdout") => {
    const splitQueries = queries.filter((q) => q.split === split).map((q) => ({
      id: q.id,
      split: q.split,
      question_id: q.question_id,
      query: q.query,
      query_class: q.query_class,
      expected_entry_ids: q.expected_entry_ids,
      k: q.k,
      package: { hit: true, rank: 1, reciprocal_rank: 1, top_k_ids: [...q.expected_entry_ids] },
      host: { hit: true, rank: 1, reciprocal_rank: 1, top_k_ids: [...q.expected_entry_ids] },
    }));
    return { recall_at_k: 1, mrr: 1, queries: splitQueries };
  };
  const manifest: any = {
    schema_version: 1,
    run_id: "synthetic-run-001",
    date: "2026-12-29",
    model: "synthetic-model",
    harness_version: "2026.12.29",
    bank_id: bank.bank_id,
    ruleset_slug: "synthetic-fixture",
    ruleset_source_sha256: "a".repeat(64),
    question_bank_sha256: bankHash,
    split: "blind",
    env_cleared: ["TTRPG_NOVEL", "TTRPG_RULESETS", "TTRPG_RULESET_DIRS"],
    tool_call_count: total,
    provenance: {
      authoring: {
        author: "synthetic-author",
        authored_at: "2026-12-29T00:00:00.000Z",
        independent_of_builder: true,
        independent_of_judge: true,
      },
      judge: {
        judge: "synthetic-judge",
        judged_at: "2026-12-29T01:30:00.000Z",
        blind_sealed_before_holdout: true,
        blind_report_sha256: "b".repeat(64),
      },
      timing: {
        started_at: "2026-12-29T00:20:00.000Z",
        blind_completed_at: "2026-12-29T01:00:00.000Z",
        holdout_opened_at: "2026-12-29T01:05:00.000Z",
        completed_at: "2026-12-29T01:40:00.000Z",
        blind_before_holdout: true,
      },
    },
    web_source: {
      source_url: "https://example.test/synthetic-srd/",
      snapshot_sha256: "a".repeat(64),
      crawl: {
        discovered: 12,
        visited: 10,
        not_requested: 1,
        unvisited: 1,
        mechanical_pages_visited: 8,
        page_budget: 200,
        page_budget_exhausted: false,
      },
      snapshot_completeness: {
        complete: true,
        caveat: "synthetic fixture snapshot is complete within declared limits",
        page_budget_exhausted: false,
        discovered: 12,
        visited: 10,
        unvisited: 1,
      },
    },
    extraction: { wall_time_ms: 10, tokens_in: 0, tokens_out: 0, peak_rss_mb: 50 },
    search: { k: 8, blind: searchSection("blind"), holdout: searchSection("holdout") },
    conversion: {
      fidelity_record: "run/fidelity.json",
      diagnostics_sidecar: "run/fidelity.diagnostics.json",
      html_fidelity: "run/web-fidelity.json",
      coverage: { source_anchors: 3, covered: 3, percent: 100, uncovered_sample: [] },
    },
    answers,
  };
  return { bank, manifest };
}

function main(): void {
  // REQ-098/F5 — spec-delta --base classifies against the given ref, and the
  // test proves it honored that ref (a self-comparison would report "none").
  const fixture = buildDeltaFixture();
  const delta = run(["scripts/spec-delta.ts", "--root", fixture.dir, "--base", fixture.base, "--report-only"]);
  const deltaJson = JSON.parse(delta.slice(delta.indexOf("{")));
  check(["none", "patch", "editorial", "minor", "major"].includes(deltaJson.classification), "spec-delta --base emits a valid classification");
  check(deltaJson.classification !== "none", `spec-delta --base ${fixture.base} detects the real delta`);
  check(deltaJson.requirements_changed.modified.includes(fixture.modifiedReq), `spec-delta --base ${fixture.base} reports modified REQs`);
  check(typeof deltaJson.current_hash === "string" && deltaJson.current_hash.length === 64, "spec-delta --base emits a SHA-256 current_hash");
  rmSync(fixture.dir, { recursive: true, force: true });

  // CR-4 — REQ family extraction keeps the numeric prefix and the major
  // triggers fire for a state-model REQ edit.
  check(reqFamily("030") === "030", "reqFamily keeps a bare numeric id");
  check(reqFamily("395c") === "395", "reqFamily strips a letter suffix");
  const shape = (modified: string[], editorial = false) => ({ added: [], removed: [], modified, sectionsChanged: [], editorial });
  check(classifyDelta(shape(["030"])) === "major", "a state-model REQ edit classifies major");
  check(classifyDelta(shape(["104"])) === "major", "a tool-surface REQ edit classifies major");
  check(classifyDelta(shape(["999"])) === "minor", "an unrelated REQ edit classifies minor");
  check(classifyDelta(shape(["999"], true)) === "editorial", "an editorial disposition classifies editorial");
  check(classifyDelta(shape([])) === "patch", "an empty delta classifies patch");

  // T492/REQ-419 + REQ-394 — a body-only delta is never patch; only a
  // disposition that names the repaired REQ set makes it editorial, and a
  // disposition cannot lower a state-model or tool-surface body change out of
  // the major class. A minority/small delta still trips REQ-394's pending gate
  // when the fingerprints did not advance (T462, T84e); that half is not
  // re-asserted here.
  const editorialDecisions = "| Delta class | editorial |\n| Repaired REQ set | REQ-999 |\n";
  const shortDecisions = "| Delta class | editorial |\n| Repaired REQ set | REQ-777 |\n";
  check(hasEditorialDisposition(editorialDecisions, ["999"]), "a disposition naming the REQ set is accepted");
  check(!hasEditorialDisposition(shortDecisions, ["999"]), "a disposition naming a different REQ set is rejected");
  check(!hasEditorialDisposition("| Delta class | minor |\n| Repaired REQ set | REQ-999 |\n", ["999"]), "a minor-class row is not an Editorial disposition");
  check(
    classifyDelta(shape(["999"], hasEditorialDisposition(editorialDecisions, ["999"]))) === "editorial",
    "T492/REQ-419: a body-only delta with a naming disposition classifies editorial",
  );
  check(
    classifyDelta(shape(["999"], hasEditorialDisposition(shortDecisions, ["999"]))) === "minor",
    "T492/REQ-419: a disposition that omits the repaired REQ set cannot classify editorial",
  );
  check(
    classifyDelta(shape(["025"], hasEditorialDisposition("| Delta class | editorial |\n| Repaired REQ set | REQ-025 |\n", ["025"]))) === "major",
    "T492/REQ-419: a disposition cannot lower a tool-surface body change below major",
  );

  // F1 (2026-10-31) — remote identity ignores spelling. The first pair is the
  // exact mismatch that aborted a real deploy (REQ-418).
  check(sameRemote("git@git.gay:flukeatzerocool/Holonovel.git", "ssh://git@git.gay/flukeatzerocool/Holonovel.git"), "remote identity: scp and ssh:// forms of one remote match");
  check(sameRemote("git@github.com:x/y.git", "https://github.com/x/y"), "remote identity: https and scp forms match");
  check(sameRemote("ssh://git@host:22/g/p.git", "ssh://git@host/g/p"), "remote identity: default ssh port is ignored");
  check(sameRemote("https://host/g/p/", "https://host/g/p.git"), "remote identity: trailing slash and .git suffix are ignored");
  check(!sameRemote("git@host:a/b.git", "git@host:a/c.git"), "remote identity: different paths differ");
  check(!sameRemote("git@host:a/b.git", "git@other:a/b.git"), "remote identity: different hosts differ");
  check(!sameRemote("ssh://git@host:2222/g/p", "ssh://git@host/g/p"), "remote identity: non-default port differs");
  check(!sameRemote("", "git@host:a/b.git"), "remote identity: an empty side never matches");

  // F3 — the dedicated-evidence report renders with a parseable count.
  const dedicated = run(["scripts/compare-spec-code.ts", "--dedicated"]);
  check(dedicated.includes("Dedicated-evidence report"), "compare-spec-code --dedicated emits the report header");
  check(/no dedicated exercised test: \d+/.test(dedicated), "dedicated report carries a count");

  // REQ-429/REQ-571 — the DECISIONS budget header parses and rejects drift.
  const recordMd = [
    "**Recorded tool budget:** 36 listed (225 canonical actions; 3 retired hidden tools + 1 retired hidden action carrying 50 tombstone declarations) (REQ-429, REQ-581)",
    "",
    "**Recorded surface budgets:** full 27,910 tokens; standard 24,409; small 1,230; estimator UTF-8 bytes / 4, rounded up (REQ-571, Appendix T.3)",
  ].join("\n");
  const record = parseRecordedBudgets(recordMd);
  check(record?.canonical === 225 && record?.compatibility === 50, "recorded tool budget parses canonical and compatibility counts");
  check(record?.full === 27910 && record?.standard === 24409 && record?.small === 1230, "recorded surface budgets parse with comma separators");
  check(parseRecordedBudgets("no budget lines") === null, "missing budget lines return null");

  // SC-6 — the bundle report runs and reports a count.
  const bundles = run(["scripts/compare-spec-code.ts", "--bundles"]);
  check(/Bundle-dependent REQs \(\d+\)/.test(bundles), "compare-spec-code --bundles reports a count");

  // REQ-419 — the shared body parser captures the full REQ body past the
  // `*Acceptance criterion:*` emphasis, so a body edit cannot classify patch.
  const baseSpec = [
    "**REQ-900 — Alpha.**",
    "The system SHALL do alpha.",
    "*Acceptance criterion:* alpha happens. _Check:_ T900.",
    "",
    "**REQ-901 — Beta.**",
    "The system SHALL do beta.",
    "*Acceptance criterion:* beta happens. _Check:_ T901.",
  ].join("\n");
  const editedSpec = baseSpec.replace("alpha happens", "alpha always happens");
  const changed = changedReqBodies(editedSpec, baseSpec);
  check(changed.length === 1 && changed[0] === "900", "REQ-body edit inside an acceptance criterion is detected (REQ-419)");
  check(changedReqBodies(baseSpec, baseSpec).length === 0, "identical specs report no REQ-body changes");
  check(changedReqBodies(baseSpec, editedSpec).length === 1, "REQ-body diff is symmetric");

  // The shared parser must cover every canonical REQ header in the assembled spec.
  const spec = SPEC_TEXT;
  const headerCount = extractReqHeaders(spec).length;
  check(extractReqBodies(spec).size === headerCount, `body parser covers every REQ header (${extractReqBodies(spec).size}/${headerCount})`);

  // T686 (REQ-586) — the performance-record gate accepts a complete record and
  // rejects a missing term or an unreasoned waiver.
  const perfDir = mkTempRoot("perf-record-");
  const specFixture = join(perfDir, "spec.md");
  writeFileSync(specFixture, "fixture spec\n");
  const perfSpecHash = createHash("sha256").update(readFileSync(specFixture)).digest("hex");
  const defsFixture = join(perfDir, "defs.json");
  writeFileSync(defsFixture, JSON.stringify({ tools_list_bytes: 103424, surface_footprint: { profiles: { full: { tokens: 25856 } } } }));
  const checkArgs = (recordPath: string): string[] => [
    "scripts/check-performance-record.ts",
    recordPath,
    "--spec",
    specFixture,
    "--defs",
    defsFixture,
  ];
  const goodRecord = {
    schema_version: 1,
    scope: "reference-host",
    measured_at: "2026-10-21",
    environment: "linux x86_64, node 24, 16GB",
    spec_hash: perfSpecHash,
    ruleset_content_hash: "b".repeat(64),
    terms: {
      conversion_fidelity: { waived: "authored Markdown source" },
      extraction_completeness: 0.97,
      tool_selection_coverage: 0.93,
      mean_calls_per_intent: 1.0,
      catalog_tokens: 25856,
      tools_list_bytes: 103424,
      prompt_tokens: 1234,
      cold_start_ms: 850,
      query_latency_ms: 12,
    },
  };
  const write = (name: string, value: any): string => {
    const path = join(perfDir, name);
    writeFileSync(path, JSON.stringify(value, null, 2));
    return path;
  };
  const good = runCode(checkArgs(write("good.json", goodRecord)));
  check(good.code === 0, "performance-record gate accepts a complete record");
  const missing = JSON.parse(JSON.stringify(goodRecord));
  delete missing.terms.prompt_tokens;
  const missingRun = runCode(checkArgs(write("missing.json", missing)));
  check(missingRun.code === 1 && missingRun.out.includes("missing term 'prompt_tokens'"), "performance-record gate rejects a missing term");
  const unreasoned = JSON.parse(JSON.stringify(goodRecord));
  unreasoned.terms.conversion_fidelity = { waived: "" };
  const unreasonedRun = runCode(checkArgs(write("unreasoned.json", unreasoned)));
  check(unreasonedRun.code === 1 && unreasonedRun.out.includes("waiver without a reason"), "performance-record gate rejects an unreasoned waiver");
  const stale = JSON.parse(JSON.stringify(goodRecord));
  stale.spec_hash = "c".repeat(64);
  stale.terms.tools_list_bytes = goodRecord.terms.tools_list_bytes + 1;
  const staleRun = runCode(["scripts/check-performance-record.ts", write("stale.json", stale)]);
  check(
    staleRun.code === 1 &&
      staleRun.out.includes("spec_hash") &&
      staleRun.out.includes("tools_list_bytes") &&
      staleRun.out.includes("npm run benchmark-host -- --update"),
    "performance-record gate rejects stale spec hash and tool footprint with remediation",
  );
  rmSync(perfDir, { recursive: true, force: true });

  // T730 (REQ-552) — the external TDQS scoreboard gate accepts a consistent
  // capture and rejects one whose overall score contradicts the formula.
  const scoreDir = mkTempRoot("tdqs-score-");
  const goodCapture = {
    schema_version: 1,
    captures: [{
      captured_at: "2026-10-25T16:45:00-04:00",
      source: "https://glama.ai/mcp/servers/example/server",
      server: "example/server",
      tool_count: 1,
      overall: 5.0,
      tier: "A",
      description_quality: 5.0,
      coherence: 5.0,
      dimensions: {
        disambiguation: 5,
        naming_consistency: 5,
        tool_count_appropriateness: 5,
        completeness: 5,
      },
      justifications: {
        disambiguation: "All tools are distinct.",
        naming_consistency: "One verb_noun convention.",
        tool_count_appropriateness: "Well scoped.",
        completeness: "Full lifecycle coverage.",
      },
      tools: [{
        name: "manage_example",
        tdqs: 5.0,
        tier: "A",
        dimensions: {
          purpose_clarity: 5,
          usage_guidelines: 5,
          behavioral_transparency: 5,
          parameter_semantics: 5,
          conciseness_structure: 5,
          contextual_completeness: 5,
        },
      }],
    }],
  };
  const writeScore = (name: string, value: any): string => {
    const path = join(scoreDir, name);
    writeFileSync(path, JSON.stringify(value, null, 2));
    return path;
  };
  const goodScore = runCode(["scripts/check-tdqs-scoreboard.ts", writeScore("good.json", goodCapture)]);
  check(goodScore.code === 0, "tdqs-scoreboard gate accepts a consistent capture");
  const badOverall = JSON.parse(JSON.stringify(goodCapture));
  badOverall.captures[0].overall = 4.0;
  const badOverallRun = runCode(["scripts/check-tdqs-scoreboard.ts", writeScore("bad-overall.json", badOverall)]);
  check(
    badOverallRun.code === 1 && badOverallRun.out.includes("disagrees with the 0.7/0.3 formula"),
    "tdqs-scoreboard gate rejects an inconsistent overall score",
  );
  const duplicateTool = JSON.parse(JSON.stringify(goodCapture));
  duplicateTool.captures[0].tools.push({ ...duplicateTool.captures[0].tools[0] });
  duplicateTool.captures[0].tool_count = 2;
  const duplicateRun = runCode(["scripts/check-tdqs-scoreboard.ts", writeScore("duplicate.json", duplicateTool)]);
  check(duplicateRun.code === 1 && duplicateRun.out.includes("duplicate name"), "tdqs-scoreboard gate rejects duplicate tool records");
  rmSync(scoreDir, { recursive: true, force: true });

  // CR-4 — the Spec Update Verification line is gated, not scaffold-only.
  const marker = "c".repeat(64);
  const specUpdateRecord = [
    "### Holonovel Spec Update — 2026-01-01 (test)",
    "",
    "- **Verification:** _fill after running the gates (assemble, check, test:all, fingerprint advance) per Appendix V.4._",
    "",
    `<!-- @spec-update:${marker} -->`,
    "",
  ].join("\n");
  check(isPlaceholderVerification("_fill after running the gates per V.4_"), "placeholder verification is detected");
  check(!isPlaceholderVerification("`npm run check` 0 errors"), "a real verification line is accepted");
  check(hasUnfilledVerification(specUpdateRecord, marker, "2026-01-01"), "unfilled entry fails the record check");
  check(!hasUnfilledVerification(specUpdateRecord.replace(/_fill after running the gates[^_]*_/, "done"), marker, "2026-01-01"), "filled entry passes the record check");

  // REQ-313a / REQ-314b — the fingerprint delta bullet and its renderer.
  const componentHash = "a".repeat(64);
  const deltaRecord = {
    spec_hash: marker,
    prior_spec_hash: "b".repeat(64),
    changed: ["source", "surfaces"],
    unchanged: ["config", "lockfile", "extraction"],
    changed_count: 2,
    scoping: "partial" as const,
    deferred: false,
    dispositions: [
      { req: "REQ-032c", disposition: "implemented" as const, evidence: "bucket C (cited, exercised)" },
      { req: "REQ-075j", disposition: "waived" as const, evidence: "bucket E (intended gap, no exercised test)" },
    ],
    reused: ["config", "lockfile", "extraction"],
    current: { source: componentHash, config: componentHash, lockfile: componentHash, extraction: componentHash, surfaces: componentHash },
    prior: { source: componentHash, config: componentHash, lockfile: componentHash, extraction: componentHash, surfaces: componentHash },
  };
  const rendered = renderFingerprintDelta(deltaRecord);
  check(hasFingerprintDelta(rendered), "rendered fingerprint delta carries the gated bullet");
  check(rendered.includes("scoping") || rendered.includes("partial"), "rendered delta names the scoping decision");
  check(rendered.includes("reconciliation record (2 changed REQ)") && !rendered.includes("update invoked"), "rendered delta records the evidence kind, not an invocation");
  check(rendered.includes("| REQ | Disposition | Evidence |") && rendered.includes("| REQ-032c | implemented |") && rendered.includes("| REQ-075j | waived |"), "rendered delta carries the disposition table");
  check(rendered.includes("changed: source, surfaces") && rendered.includes("unchanged: config, lockfile, extraction"), "rendered delta lists changed and unchanged components");
  check(rendered.includes("reused: config, lockfile, extraction"), "rendered delta lists the reused components");
  // REQ-313a — the five component hashes beside the build fingerprint.
  check(rendered.includes("| Component | Prior | Current |"), "rendered delta carries the component-hash table");
  check(rendered.includes(`| extraction | \`${componentHash.slice(0, 16)}…\` | \`${componentHash.slice(0, 16)}…\` |`), "the table clips each hash to a readable prefix");
  const sentinelRendered = renderFingerprintDelta({ ...deltaRecord, current: { ...deltaRecord.current, extraction: "sentinel" } });
  check(sentinelRendered.includes("| extraction |") && sentinelRendered.includes("| sentinel |"), "a sentinel is rendered verbatim, not clipped");
  const coldRendered = renderFingerprintDelta({ ...deltaRecord, prior: null });
  check(coldRendered.includes("| source | none |"), "a cold seed renders an empty prior column");
  // REQ-314b — the advice line is optional, so an older record still renders.
  check(!rendered.includes("Scoping advice"), "a record without advice renders no advice line");
  check(renderFingerprintDelta({ ...deltaRecord, advice: "typecheck then Pattern Buffer" }).includes("- **Scoping advice:** typecheck then Pattern Buffer"), "a record with advice renders the advice line");
  check(!hasFingerprintDelta("- **Verification:** done"), "an entry without the bullet fails the delta predicate");
  check(isLegacyDeltaExempt("f4bc3d04d34a9629b7d13d5e56194a044e5eb51ccb8c6ec66a3cb612f0697e69"), "the pre-rule publication is grandfathered");
  check(!isLegacyDeltaExempt("d".repeat(64)), "an unrelated hash is not grandfathered");

  // CR-8 — one spec-hash implementation shared with the pipeline and hooks.
  const specHash = run(["scripts/spec-hash.ts"]).trim();
  check(specHash === hashFile(join(root, "holonovel.md")), "spec-hash matches the shared hashFile implementation");
  const embeddedHash = run(["scripts/spec-hash.ts", "--file", "holonovel/holonovel.md"]).trim();
  check(embeddedHash === hashFile(join(root, "holonovel", "holonovel.md")), "spec-hash --file hashes the embedded copy");

  // The embedded copy is generated, not tracked; `spec-copy.ts` is what keeps it
  // honest. Exercise all three states on a throwaway tree.
  const copyDir = mkTempRoot("spec-copy-");
  try {
    writeFileSync(join(copyDir, "holonovel.md"), "merged spec\n");
    mkdirSync(join(copyDir, "holonovel"), { recursive: true });
    writeFileSync(join(copyDir, "holonovel", "holonovel.md"), "merged spec\n");
    check(specCopyFindings(copyDir, SERVERS).length === 0, "spec-copy: identical copy has no finding");
    writeFileSync(join(copyDir, "holonovel", "holonovel.md"), "merged spec\nstale\n");
    const diverged = specCopyFindings(copyDir, SERVERS);
    check(diverged.length === 1 && diverged[0].reason === "diverged", "spec-copy: a one-byte divergence is reported");
    rmSync(join(copyDir, "holonovel", "holonovel.md"));
    const missing = specCopyFindings(copyDir, SERVERS);
    check(missing.length === 1 && missing[0].reason === "missing", "spec-copy: an absent copy is reported");
    rmSync(join(copyDir, "holonovel.md"));
    check(specCopyFindings(copyDir, SERVERS).length === 0, "spec-copy: no assembled spec is the caller's precondition, not a finding");
  } finally {
    rmSync(copyDir, { recursive: true, force: true });
  }

  // CR-1 — staging covers root-level tracked files and leaves the separately
  // owned wiki mirror pages unstaged.
  const stageDir = mkTempRoot("pipeline-stage-");
  const git = (args: string[]) => execFileSync("git", args, { cwd: stageDir, encoding: "utf-8" });
  try {
    git(["init", "-q"]);
    git(["config", "user.email", "test@example.invalid"]);
    git(["config", "user.name", "test"]);
    writeFileSync(join(stageDir, "AGENTS.md"), "v1\n");
    mkdirSync(join(stageDir, ".githooks"), { recursive: true });
    writeFileSync(join(stageDir, ".githooks", "pre-commit"), "v1\n");
    git(["add", "-A"]);
    git(["commit", "-qm", "init"]);
    writeFileSync(join(stageDir, "AGENTS.md"), "v2\n");
    writeFileSync(join(stageDir, ".githooks", "pre-commit"), "v2\n");
    mkdirSync(join(stageDir, ".holonovel-state", "wiki"), { recursive: true });
    writeFileSync(join(stageDir, ".holonovel-state", "wiki", "Home.md"), "mirror\n");
    git(["add", "-A", "--", "."]);
    git(["reset", "-q", "--", ".holonovel-state/wiki"]);
    const staged = git(["diff", "--cached", "--name-only"]).split("\n").filter(Boolean);
    check(staged.includes("AGENTS.md") && staged.includes(".githooks/pre-commit"), "staging includes root-level tracked files");
    check(!staged.includes(".holonovel-state/wiki/Home.md"), "staging excludes the wiki mirror pages");
  } finally {
    rmSync(stageDir, { recursive: true, force: true });
  }

  // The pipeline's own staging and remote-identity calls. The implementation
  // moved from the shell script to the step registry; the assertions follow it
  // so a regression in either surface stays detectable.
  const pipeline = readFileSync(join(root, "scripts", "push-pipeline.sh"), "utf-8");
  const steps = readFileSync(join(root, "scripts", "publish", "steps.ts"), "utf-8");
  const preflight = readFileSync(join(root, "scripts", "publish", "preflight.ts"), "utf-8");
  check(/git", \["add", "-A", "--", "\."\]/.test(steps), "pipeline stages the tracked surface with git add -A");
  check(/git", \["reset", "-q", "--", "\.holonovel-state\/wiki"\]/.test(steps), "pipeline resets the wiki mirror pages out of the index");
  check(!/"\$DEPLOY_REMOTE"\s*!=\s*"\$WORKSPACE_REMOTE"/.test(pipeline), "pipeline compares remotes by identity, not raw text (REQ-418)");
  check(/remote-url\.(ts|js)/.test(preflight), "pipeline uses the shared remote-identity helper");

  // T464/REQ-395b — every §6.1 workflow named by the requirement has an
  // Appendix V runbook carrying an entry point, a happy-path passage, and
  // recovery steps, and §0 reaches Appendix V. V.3 states its happy path as
  // prose rather than a numbered list, so the check matches the label, not a
  // list shape.
  const runbooks = readFileSync(join(root, "spec", "appendices-runbooks.md"), "utf-8");
  const readingGuide = readFileSync(join(root, "spec", "01-foundations.md"), "utf-8");
  const sections = runbooks.split(/^### /m).slice(1);
  for (const workflow of ["Convert", "Build", "Synthesize", "Update"]) {
    const section = sections.find((s) => s.split("\n")[0].includes(workflow));
    check(Boolean(section), `T464/REQ-395b: Appendix V carries a ${workflow} runbook`);
    if (!section) continue;
    for (const label of ["**Entry point.**", "**Happy path.**", "**Recovery.**"]) {
      check(section.includes(label), `T464/REQ-395b: the ${workflow} runbook carries ${label}`);
    }
  }
  check(/Appendix V \(Workflow Runbooks\)/.test(readingGuide), "T464/REQ-395b: the reading guide reaches Appendix V");

  // T464/REQ-395b — operator command map and source-vs-deployed guidance.
  // Assertions match headings and keywords only, never exact command flags.
  for (const id of ["V.1", "V.2", "V.7"]) {
    const section = sections.find((s) => s.split("\n")[0].startsWith(`${id} `));
    check(Boolean(section), `T464/REQ-395b: Appendix V carries runbook ${id}`);
    if (!section) continue;
    check(
      /Command map/i.test(section) || /\|\s*Command\s*\|/i.test(section),
      `T464/REQ-395b: ${id} carries a consolidated command map`,
    );
    check(
      /source (repository|checkout)/i.test(section) && /\bdeployed\b/i.test(section),
      `T464/REQ-395b: ${id} states source-vs-deployed`,
    );
    check(
      /reload/i.test(section) && /restart/i.test(section),
      `T464/REQ-395b: ${id} names reload before restart`,
    );
    check(
      !/no hot[- ]reload|does not hot[- ]reload/i.test(section),
      `T464/REQ-395b: ${id} does not claim no hot reload`,
    );
    const recovery = section.split("**Recovery.**")[1] ?? "";
    check(/`[^`]+`/.test(recovery), `T464/REQ-395b: ${id} recovery names a concrete command`);
  }
  const rootAgents = readFileSync(join(root, "AGENTS.md"), "utf-8");
  const serverAgents = readFileSync(join(root, "holonovel", "AGENTS.md"), "utf-8");
  for (const [name, text] of [["AGENTS.md", rootAgents], ["holonovel/AGENTS.md", serverAgents]] as const) {
    check(/Convert\/Build command map/i.test(text), `T464/REQ-395b: ${name} carries the Convert/Build command map`);
    for (const command of ["convert-source", "build-ruleset", "ruleset:check", "update-rulesets"]) {
      check(text.includes(command), `T464/REQ-395b: ${name} names ${command}`);
    }
    check(
      /source (repository|checkout)/i.test(text) && /\bdeployed\b/i.test(text),
      `T464/REQ-395b: ${name} states source-vs-deployed`,
    );
    check(/reload/i.test(text) && /restart/i.test(text), `T464/REQ-395b: ${name} names reload before restart`);
  }
  const toolDefinitions = JSON.parse(
    readFileSync(join(root, "holonovel", "tool-definitions.json"), "utf-8"),
  ) as { tools: Array<{ name: string; description: string }> };
  const manageRulesetDescription =
    toolDefinitions.tools.find((tool) => tool.name === "manage_ruleset")?.description ?? "";
  check(
    /reload/i.test(manageRulesetDescription) && /restart/i.test(manageRulesetDescription),
    "T464/REQ-395b: the manage_ruleset description names reload before restart",
  );
  check(
    /source (repository|checkout)/i.test(manageRulesetDescription) && /\bdeployed\b/i.test(manageRulesetDescription),
    "T464/REQ-395b: the manage_ruleset description states source-vs-deployed",
  );

  // Assembler appendix completeness (ROADMAP: assembled spec dropped Appendix
  // O.8–O.13). The parser slices by heading boundaries, so a continuation block
  // after an intra-appendix `---` stays with its appendix and a source preamble
  // is returned rather than discarded.
  const synthetic =
    "# Appendices\n\n## Appendix A: One\n\nbody\n\n---\n\n**A.8 — Continuation:**\n\nkept\n\n---\n\n## Appendix B: Two\n\nb\n";
  const syntheticParsed = parseAppendices(synthetic, "synthetic");
  check(syntheticParsed.header === "# Appendices", "assemble: the header is separated from the first appendix");
  check(syntheticParsed.preamble === "", "assemble: a header-only lead is not reported as a preamble");
  check(Boolean(syntheticParsed.blocks.get("A")?.includes("**A.8 — Continuation:**")), "assemble: a continuation block stays with its appendix");
  check(syntheticParsed.blocks.get("B") === "## Appendix B: Two\n\nb", "assemble: a following appendix starts at its heading");
  const reconstructed = `${syntheticParsed.header}\n\n${[...syntheticParsed.blocks.values()].join("\n\n---\n\n")}\n`;
  check(reconstructed === synthetic, "assemble: header plus blocks reconstructs the source (no discarded parts)");

  const preambleParsed = parseAppendices("## Preamble\n\nintro\n\n---\n\n## Appendix A: One\n\na\n", "preamble");
  check(preambleParsed.header === "" && preambleParsed.preamble === "## Preamble\n\nintro", "assemble: a leading non-header block is returned as the preamble");

  let duplicateThrew = false;
  try {
    parseAppendices("## Appendix A: One\n\na\n\n---\n\n## Appendix A: Again\n\nb\n", "duplicate");
  } catch {
    duplicateThrew = true;
  }
  check(duplicateThrew, "assemble: a duplicate appendix letter fails the parse");

  const referenceSource = readFileSync(join(root, "spec", "appendices-reference.md"), "utf-8");
  const oSubsections = [...referenceSource.matchAll(/^\*\*O\.(\d+) —/gm)].map((m) => m[1]);
  check(oSubsections.length > 0, "assemble: the Appendix O source defines numbered subsections");
  for (const n of oSubsections) {
    check(spec.includes(`**O.${n} —`), `assemble: the assembled spec carries Appendix O.${n}`);
  }
  check(spec.includes("Outcome opposition pairs"), "assemble: the assembled spec carries the O.13 outcome table");
  check(spec.includes("\n\n---\n\n## Fixture Coverage Matrix"), "assemble: the fixture matrix is assembled behind a single separator");
  const matrixAt = spec.indexOf("## Fixture Coverage Matrix");
  check(matrixAt > spec.indexOf("## Appendix A:") && matrixAt < spec.indexOf("## Appendix B:"), "assemble: the fixture matrix sits between Appendix A and Appendix B");

  // T493/REQ-107a — version currency, both directions. The check runs against a
  // two-file scratch root because the real tree is never stale; `--root` rebinds
  // only package.json and CHANGELOG.md, so no other file needs a fixture.
  const rootVersion = JSON.parse(readFileSync(join(root, "package.json"), "utf-8")).version as string;
  const currencyDir = mkTempRoot("version-currency-");
  try {
    writeFileSync(join(currencyDir, "package.json"), JSON.stringify({ version: rootVersion }));
    writeFileSync(join(currencyDir, "CHANGELOG.md"), "## 2099-01-01 — future entry\n");
    const stale = runCode(["scripts/version-check.ts", "--root", currencyDir]);
    check(stale.code === 1, "version-check: a version older than the latest dated entry fails");
    check(stale.out.includes("predates the latest substantive CHANGELOG entry"), "version-check: the stale failure names the currency predicate, not an unreadable file");
    writeFileSync(join(currencyDir, "CHANGELOG.md"), "## 2000-01-01 — old entry\n");
    const current = runCode(["scripts/version-check.ts", "--root", currencyDir]);
    check(current.code === 0, "version-check: a version at or past the latest dated entry passes");
    const noValue = runCode(["scripts/version-check.ts", "--root"]);
    check(noValue.code === 1 && noValue.out.includes("requires a directory"), "version-check: --root without a value is refused");
    const unknown = runCode(["scripts/version-check.ts", "--nonsense"]);
    check(unknown.code === 1 && unknown.out.includes("unknown flag"), "version-check: an unknown flag is refused");
  } finally {
    rmSync(currencyDir, { recursive: true, force: true });
  }


  // ── Requirement index (spec §9 item 3, T29) ──────────────────────────
  {
    const spec = SPEC_TEXT;
    const appendix = extractAppendixERows(spec);
    const built = buildReqIndex(spec);
    check(built.rows.length === appendix.length, `req-index: one row per Appendix E row (${built.rows.length}/${appendix.length})`);
    check(new Set(built.rows.map((r) => r.id)).size === built.rows.length, "req-index: row ids are unique");
    check(
      built.rows.every((r, i) => r.id === appendix[i].id && r.title === appendix[i].title && r.date === appendix[i].date),
      "req-index: rows follow Appendix E order and cells",
    );
    check(built.findings.length === 0, `req-index: the real spec has no findings (${built.findings.length})`);
    check(
      built.stats.total === built.rows.length &&
        built.stats.test + built.stats.nonTest + built.stats.none === built.stats.total,
      "req-index: summary counters partition the rows",
    );

    const byId = new Map(built.rows.map((r) => [r.id, r]));
    const golden: [string, string, string, string][] = [
      ["REQ-101a", "Assumption audit trail (Part a)", "2026-08-11", "—"],
      ["REQ-001", "Response contract", "2026-08-11", "G2; Appendix D"],
      ["REQ-018", "Extraction evidence", "2026-08-11", "T15; Discovery checkpoint"],
      ["REQ-024a", "Tool documentation (Part a)", "2026-08-11", "T3, T35"],
      ["REQ-183b", "Live-index-derived error enumerations (Part b)", "2026-08-11", "T39b"],
      ["REQ-089e", "Novel setup authoring phase", "2026-10-12", "T74a"],
      ["REQ-624", "Subjective memory recording", "2026-11-08", "T743, T744, T753"],
    ];
    for (const [id, title, date, evidence] of golden) {
      const row = byId.get(id);
      check(
        !!row && row.title === title && row.date === date && row.evidence === evidence,
        `req-index golden: ${id}`,
      );
    }

    const synthetic = (checkClause: string, extra = ""): string => [
      "## Appendix E: Requirements Manifest",
      "",
      "| REQ | Title | Spec version |",
      "| --- | --- | --- |",
      "| REQ-001 | One | 2026-01-01 |",
      "",
      "## Appendix F",
      "",
      "| T1 | Automated | described elsewhere (carried by T9999) | REQ-001 |",
      "",
      "## 5. Requirements",
      "",
      "**REQ-001 — One.**",
      `Body. _Check:_ ${checkClause}.`,
      extra,
    ].join("\n");

    const badId = buildReqIndex(synthetic("T9999"));
    check(badId.findings.some((f) => f.includes("T9999")), "req-index: an unresolvable test id is named");
    const descriptionOnly = buildReqIndex(synthetic("T9999"));
    check(
      descriptionOnly.findings.some((f) => f.includes("T9999 is not defined in Appendix F")),
      "req-index: an id named only in an Appendix F description cell does not resolve",
    );
    const terminated = buildReqIndex(synthetic("T1"));
    check(
      terminated.findings.every((f) => !f.includes("does not end")),
      "req-index: a terminated clause is accepted",
    );
    const noPeriod = `## Appendix E: Requirements Manifest\n\n| REQ | Title | Spec version |\n| --- | --- | --- |\n| REQ-001 | One | 2026-01-01 |\n\n## Appendix F\n\n| T1 | Automated | x | REQ-001 |\n\n## 5. Requirements\n\n**REQ-001 — One.**\nBody. _Check:_ T1\n`;
    check(
      buildReqIndex(noPeriod).findings.some((f) => f.includes("does not end with a period")),
      "req-index: an unterminated _Check: clause is named",
    );
    const duplicateHeader = `## Appendix E: Requirements Manifest\n\n| REQ | Title | Spec version |\n| --- | --- | --- |\n| REQ-001 | One | 2026-01-01 |\n\n## Appendix F\n\n| T1 | Automated | x | REQ-001 |\n\n## 5. Requirements\n\n**REQ-001 — One.**\nBody. _Check:_ T1.\n\n**REQ-001 — One again.**\nBody. _Check:_ T1.\n`;
    check(
      buildReqIndex(duplicateHeader).findings.some((f) => f.includes("duplicate §5 REQ header: REQ-001")),
      "req-index: a duplicate §5 header is named",
    );
    const missingRow = `## Appendix E: Requirements Manifest\n\n| REQ | Title | Spec version |\n| --- | --- | --- |\n| REQ-001 | One | 2026-01-01 |\n\n## Appendix F\n\n| T1 | Automated | x | REQ-001 |\n\n## 5. Requirements\n\n**REQ-001 — One.**\nBody. _Check:_ T1.\n\n**REQ-002 — Two.**\nBody. _Check:_ T1.\n`;
    check(
      buildReqIndex(missingRow).findings.some((f) => f.includes("§5 REQ REQ-002 has no Appendix E row")),
      "req-index: a §5 REQ with no Appendix E row is named",
    );

    const row = built.rows[0];
    const region = renderReqIndexRegion([row]);
    const doc = `head\n<!-- req-index:start -->\nold\n<!-- req-index:end -->\ntail\n`;
    const replaced = replaceReqIndexRegion(doc, region);
    check(replaced.startsWith("head\n") && replaced.endsWith("\ntail\n"), "req-index: replace preserves the surrounding document");
    check(replaceReqIndexRegion(replaced, region) === replaced, "req-index: a second replace is a no-op");
    check(renderReqIndexRegion(built.rows).includes(`| ${row.id} |`), "req-index: render emits the table rows");

    check(markerFinding("no markers here")?.message === "req-index markers not found", "req-index: zero markers named");
    check(
      markerFinding("<!-- req-index:start -->\nonly\n")?.message === "req-index marker pair incomplete (start 1, end 0)",
      "req-index: one marker named as incomplete",
    );
    check(
      markerFinding("<!-- req-index:start -->\n<!-- req-index:end -->\n<!-- req-index:start -->\n<!-- req-index:end -->\n")?.message ===
        "req-index marker pair duplicated (start 2, end 2)",
      "req-index: two pairs named as duplicated",
    );
    check(
      markerFinding("<!-- req-index:end -->\n<!-- req-index:start -->\n")?.message === "req-index markers out of order",
      "req-index: reversed markers named",
    );
    check(markerFinding("<!-- req-index:start -->\n<!-- req-index:end -->\n") === null, "req-index: a valid pair passes");
    let threw = false;
    try { replaceReqIndexRegion("no markers", region); } catch (e) { threw = e instanceof ReqIndexDataError; }
    check(threw, "req-index: replace refuses a document with no marker pair");
  }

  // ── Upstream pin register and due-date check (2026-12-29) ────────────
  {
    const pin = (name: string, next_review = "2027-01-29") => ({
      name,
      version: "24",
      source: `https://example.invalid/${name}`,
      reviewed_at: "2026-12-29",
      next_review,
    });
    const sixPins = REQUIRED_PIN_NAMES.map((name) => pin(name));
    const pinsJson = (payload: unknown) => JSON.stringify(payload);
    const goodPins = pinsJson({ schema_version: 1, pins: sixPins });
    const cofMarkdown = [
      "# Upstream watch",
      "",
      "| Field | Value |",
      "|---|---|",
      "| Upstream | `yannsouetre/cof` |",
      "| Reviewed version | 1.2.1 |",
      "| Reviewed commit | `102422f517b7c736a2485c0382fbf586067c976d` |",
      "| Reviewed date | 2026-12-29 |",
      "| Next review | 2027-01-29, or on a release notification |",
    ].join("\n");

    const parsed = parsePinsJson(goodPins);
    check(parsed.pins.length === 6 && parsed.errors.length === 0, "upstream pins: valid six-entry register parses");
    for (const [label, bad] of [
      ["wrong schema_version", { schema_version: 2, pins: [] }],
      ["missing pins array", { schema_version: 1 }],
      ["non-array pins", { schema_version: 1, pins: {} }],
    ] as const) {
      const result = parsePinsJson(pinsJson(bad));
      check(
        result.pins.length === 0 && result.errors.length > 0 && result.errors[0]!.includes("pins.json"),
        `upstream pins: envelope ${label} is rejected`,
      );
    }
    const brokenJson = parsePinsJson("{not json");
    check(
      brokenJson.pins.length === 0 && brokenJson.errors.some((e) => e.includes("pins.json")),
      "upstream pins: malformed JSON is rejected",
    );

    const mixed = parsePinsJson(
      pinsJson({
        schema_version: 1,
        pins: [
          pin("node"),
          { ...pin("poppler"), version: "" },
          { ...pin("tesseract"), reviewed_at: "2026-02-30" },
          { ...pin("pymupdf"), next_review: "2026-13-01" },
          pin("shellcheck"),
          pin("node"),
          pin("cof"),
        ],
      }),
    );
    check(
      mixed.pins.length === 2 && mixed.pins[0]!.name === "node" && mixed.pins[1]!.name === "shellcheck",
      "upstream pins: invalid, duplicate, and reserved entries are omitted",
    );
    check(mixed.errors.length === 5, `upstream pins: one error per omitted entry (${mixed.errors.length})`);
    const firstWins = parsePinsJson(
      pinsJson({
        schema_version: 1,
        pins: [
          { ...pin("node"), version: "first" },
          { ...pin("node"), version: "second" },
        ],
      }),
    );
    check(
      firstWins.pins.length === 1 && firstWins.pins[0]!.version === "first",
      "upstream pins: the first valid entry for a name wins",
    );

    const cof = parseCofPin(cofMarkdown);
    check(
      cof.pin !== null &&
        cof.pin.name === "cof" &&
        cof.pin.version === "1.2.1" &&
        cof.pin.source === "https://github.com/yannsouetre/cof" &&
        cof.pin.reviewed_at === "2026-12-29" &&
        cof.pin.next_review === "2027-01-29" &&
        cof.errors.length === 0,
      "upstream pins: the COF pin table parses",
    );
    const noRow = parseCofPin("# Upstream watch\n\nNo pin table here.\n");
    check(noRow.pin === null && noRow.errors.length > 0, "upstream pins: a missing COF table row errors");
    const badCofDate = parseCofPin(cofMarkdown.replace("| Reviewed date | 2026-12-29 |", "| Reviewed date | 2026-02-30 |"));
    check(badCofDate.pin === null && badCofDate.errors.length > 0, "upstream pins: an invalid COF date errors");

    check(validatePinSet(sixPins, true).length === 0, "upstream pins: a complete pin set validates");
    const missing = validatePinSet(sixPins.filter((p) => p.name !== "node"), true);
    check(missing.length === 1 && missing[0]!.includes("node"), "upstream pins: a missing required name is reported");
    const unexpected = validatePinSet([...sixPins, pin("rust")], true);
    check(
      unexpected.length === 1 && unexpected[0]!.includes("rust"),
      "upstream pins: an unexpected name is reported",
    );
    const noCof = validatePinSet(sixPins, false);
    check(noCof.length === 1 && noCof[0]!.includes("cof"), "upstream pins: an absent COF pin is reported");

    check(duePins(sixPins, "2027-01-29").length === 0, "upstream pins: the review date itself is not overdue");
    check(duePins(sixPins, "2027-01-30").length === 6, "upstream pins: the day after the review date is overdue");

    const cli = (argv: string[], files: Record<string, string>) => {
      const calls: string[] = [];
      const result = runCheckCli(argv, (path) => {
        calls.push(path);
        return files[path] ?? null;
      });
      return { ...result, calls };
    };
    const files = {
      "docs/upstream/pins.json": goodPins,
      "docs/upstream/cof.md": cofMarkdown,
    };

    const help = cli(["--help"], files);
    check(help.exitCode === 0 && help.stdout.includes("Usage:") && help.calls.length === 0, "upstream pins CLI: --help short-circuits without reading files");
    const shortHelp = cli(["-h"], files);
    check(shortHelp.exitCode === 0 && shortHelp.stdout.includes("Usage:") && shortHelp.calls.length === 0, "upstream pins CLI: -h short-circuits without reading files");
    for (const [label, argv] of [
      ["unknown flag", ["--nope"]],
      ["missing value", ["--date"]],
      ["invalid calendar date", ["--date", "2026-02-30"]],
    ] as const) {
      const bad = cli([...argv], files);
      check(
        bad.exitCode === 1 && bad.stderr.includes("Usage:") && bad.calls.length === 0,
        `upstream pins CLI: ${label} exits 1 before reading files`,
      );
    }
    const missingFile = cli([], { "docs/upstream/cof.md": cofMarkdown });
    check(
      missingFile.exitCode === 2 && missingFile.stdout === "" && missingFile.stderr.length > 0,
      "upstream pins CLI: a missing required file exits 2",
    );
    const schemaClean = cli([], files);
    check(
      schemaClean.exitCode === 0 &&
        schemaClean.stdout.includes("PASS: 7 upstream pins valid") &&
        schemaClean.calls.join(",") === "docs/upstream/pins.json,docs/upstream/cof.md",
      "upstream pins CLI: schema mode reports seven valid pins",
    );
    const schemaMalformed = cli(["--gate"], {
      "docs/upstream/pins.json": pinsJson({ schema_version: 2, pins: [] }),
      "docs/upstream/cof.md": cofMarkdown,
    });
    check(
      schemaMalformed.exitCode === 1 && schemaMalformed.stdout.includes("malformed:"),
      "upstream pins CLI: schema mode fails on malformed content (--gate ignored)",
    );
    const schemaGateClean = cli(["--gate"], files);
    check(schemaGateClean.exitCode === 0, "upstream pins CLI: --gate is ignored in schema mode");

    const overdueFiles = {
      "docs/upstream/pins.json": pinsJson({
        schema_version: 1,
        pins: sixPins.map((p) => ({ ...p, next_review: "2027-01-29" })),
      }),
      "docs/upstream/cof.md": cofMarkdown,
    };
    const overdueReport = cli(["--date", "2027-02-01"], overdueFiles);
    check(
      overdueReport.exitCode === 0 &&
        overdueReport.stdout.includes("overdue: node (next review 2027-01-29)") &&
        overdueReport.stdout.includes("overdue: cof (next review 2027-01-29)"),
      "upstream pins CLI: --date reports overdue pins and exits 0 without --gate",
    );
    const overdueGate = cli(["--date", "2027-02-01", "--gate"], overdueFiles);
    check(overdueGate.exitCode === 1, "upstream pins CLI: --date --gate exits 1 on overdue pins");
    const currentGate = cli(["--date", "2026-12-29", "--gate"], files);
    check(
      currentGate.exitCode === 0 &&
        currentGate.stdout.includes("PASS: 7 upstream pins current as of 2026-12-29"),
      "upstream pins CLI: --date --gate exits 0 when current",
    );

    const jsonOverdue = cli(["--date", "2027-02-01", "--json"], overdueFiles);
    const jsonOverdueBody = JSON.parse(jsonOverdue.stdout);
    check(
      jsonOverdue.exitCode === 0 &&
        jsonOverdue.calls.length === 2 &&
        jsonOverdueBody.schema_version === 1 &&
        jsonOverdueBody.date === "2027-02-01" &&
        jsonOverdueBody.pins.length === 7 &&
        jsonOverdueBody.pins.every((p: { overdue: boolean }) => p.overdue === true) &&
        jsonOverdueBody.overdue.length === 7 &&
        jsonOverdueBody.malformed.length === 0,
      "upstream pins CLI: --date --json emits the overdue envelope",
    );
    const schemaJson = JSON.parse(cli(["--json"], files).stdout);
    check(
      schemaJson.date === null &&
        schemaJson.overdue.length === 0 &&
        schemaJson.pins.length === 7 &&
        schemaJson.pins.every((p: { overdue: boolean }) => p.overdue === false),
      "upstream pins CLI: schema-mode --json nulls the date and overdue",
    );
    const malformedJson = JSON.parse(
      cli(["--date", "2027-02-01", "--json"], {
        "docs/upstream/pins.json": pinsJson({
          schema_version: 1,
          pins: [...sixPins.slice(0, 5), { ...pin("node"), version: "" }],
        }),
        "docs/upstream/cof.md": cofMarkdown,
      }).stdout,
    );
    check(
      malformedJson.pins.length === 6 &&
        malformedJson.malformed.length > 0 &&
        malformedJson.overdue.includes("cof"),
      "upstream pins CLI: --json includes only valid pins and reports malformed entries",
    );
  }


  // ── Evaluation manifest validator CLI and rejection corpus ────────────────
  {
    const template = JSON.parse(readFileSync(join(root, "docs", "ruleset-evaluation-template.json"), "utf-8"));
    check(
      validateEvaluationManifest(template.run_manifest_template, template.question_bank, {}).length === 0,
      "evaluation template manifest and bank validate",
    );
    const valid = makeEvaluationFixture(8);
    const fixtureDir = mkTempRoot("spec-copy-", "eval-manifest-");
    const manifestPath = join(fixtureDir, "manifest.json");
    const bankPath = join(fixtureDir, "bank.json");
    writeFileSync(manifestPath, JSON.stringify(valid.manifest, null, 2));
    writeFileSync(bankPath, JSON.stringify(valid.bank, null, 2));
    try {
      const help = runCode(["scripts/test-spec-tooling.ts", "--help"]);
      check(help.code === 0 && help.out.includes("--validate-manifest") && help.out.includes("--require-d2"), "manifest validator: --help exits 0 with usage");
      const unknown = runCode(["scripts/test-spec-tooling.ts", "--bogus"]);
      check(unknown.code === 1 && unknown.out.includes("unknown flag"), "manifest validator: unknown flag exits 1");
      const missingBank = runCode(["scripts/test-spec-tooling.ts", "--validate-manifest", manifestPath]);
      check(missingBank.code === 1 && missingBank.out.includes("--bank"), "manifest validator: missing --bank exits 1");
      const ok = runCode(["scripts/test-spec-tooling.ts", "--validate-manifest", manifestPath, "--bank", bankPath, "--require-d2", "--json"]);
      check(ok.code === 0 && JSON.parse(ok.out.slice(ok.out.indexOf("{"))).valid === true, "manifest validator: valid manifest+bank passes --require-d2");
      const clone = (value: any) => JSON.parse(JSON.stringify(value));
      const findingsFor = (mutate: (m: any, b: any) => void, opts: { requireD2?: boolean } = {}) => {
        const m = clone(valid.manifest);
        const b = clone(valid.bank);
        mutate(m, b);
        return validateEvaluationManifest(m, b, opts);
      };
      check(findingsFor((m) => { delete m.provenance.authoring.author; }).some((f) => f.includes("provenance.authoring.author")), "manifest validator: rejects missing authoring provenance");
      check(findingsFor((m) => { m.provenance.judge.judge = m.provenance.authoring.author; }).some((f) => f.includes("separate authoring and judge")), "manifest validator: rejects self-authored judge provenance");
      check(findingsFor((m) => { m.provenance.timing.holdout_opened_at = "2026-12-29T00:30:00.000Z"; }).some((f) => f.includes("out of order")), "manifest validator: rejects invalid timing order");
      check(findingsFor((m) => { m.provenance.timing.blind_before_holdout = false; }).some((f) => f.includes("blind_before_holdout")), "manifest validator: rejects unproven blind-before-holdout timing");
      check(findingsFor((m) => { delete m.web_source.crawl; }).some((f) => f.includes("web_source.crawl")), "manifest validator: rejects missing crawl fields");
      check(findingsFor((m) => { m.web_source.crawl.discovered = 99; }).some((f) => f.includes("crawl invariant")), "manifest validator: rejects crawl invariant mismatch");
      check(findingsFor((m) => { m.web_source.snapshot_completeness.complete = false; m.web_source.snapshot_completeness.caveat = ""; }).some((f) => f.includes("caveat")), "manifest validator: rejects incomplete snapshot without caveat");
      check(findingsFor((m) => { delete m.search.blind.queries[0].package.top_k_ids; }).some((f) => f.includes("top_k_ids")), "manifest validator: rejects malformed query-result schema");
      check(findingsFor((m) => { m.search.blind.queries[0].host.reciprocal_rank = 0.5; }).some((f) => f.includes("reciprocal_rank")), "manifest validator: rejects inconsistent query-result rank score");
      check(findingsFor((m) => { m.search.recall_at_k = 1; }).some((f) => f.includes("aggregate")), "manifest validator: rejects aggregate retrieval label");
      check(findingsFor((_m, b) => { b.amendments[1].previous_amendment_hash = EVAL_ZERO_HASH; }).some((f) => f.includes("previous_amendment_hash")), "manifest validator: rejects broken amendment hash chain");
      check(findingsFor((_m, b) => { b.amendments[0].amendment_hash = "c".repeat(64); }).some((f) => f.includes("amendment_hash")), "manifest validator: rejects self-referential or tampered amendment hash");
      check(findingsFor((_m, b) => { b.questions[0].expected_source = undefined; }).some((f) => f.includes("expected_source")), "manifest validator: rejects bank question missing expected_source");
      check(findingsFor((m) => { m.question_bank_sha256 = "0".repeat(64); }).some((f) => f.includes("question_bank_sha256")), "manifest validator: rejects canonical bank hash mismatch");
      check(findingsFor((m) => { m.search.holdout.queries[0].split = "blind"; }).some((f) => f.includes("does not match section")), "manifest validator: rejects split-linkage mismatch");
      check(findingsFor((m) => { m.answers[0].split = "holdout"; }).some((f) => f.includes("does not match bank question split")), "manifest validator: rejects answer split mismatch");
      check(findingsFor((_m, b) => { b.retrieval_queries[1].query = b.retrieval_queries[0].query; }).some((f) => f.includes("duplicate retrieval query text")), "manifest validator: rejects duplicate retrieval queries");
      check(findingsFor((_m, b) => { b.retrieval_queries = b.retrieval_queries.filter((q: any) => !(q.split === "holdout" && q.query_class === "heading_text")); }).some((f) => f.includes("do not cover required query_class")), "manifest validator: rejects missing required query class");
      const small = makeEvaluationFixture(4);
      check(validateEvaluationManifest(small.manifest, small.bank, {}).length === 0, "manifest validator: smaller fixture validates without --require-d2");
      check(validateEvaluationManifest(small.manifest, small.bank, { requireD2: true }).some((f) => f.includes("--require-d2")), "manifest validator: --require-d2 enforces 8 per split");
    } finally {
      rmSync(fixtureDir, { recursive: true, force: true });
    }
  }

  console.log(`\nspec-tooling self-tests: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

const rawArgs = process.argv.slice(2);
if (rawArgs.length > 0) {
  try {
    process.exit(runValidateManifestCli(rawArgs));
  } catch (e: any) {
    console.error(`fatal: ${e?.message ?? e}`);
    process.exit(2);
  }
}
try {
  main();
} catch (e: any) {
  console.error(`fatal: ${e?.message ?? e}`);
  process.exit(2);
}
