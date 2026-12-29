#!/usr/bin/env node
// test-req-checks.ts — validator self-test. [gate]
// Guards the REQ-integrity checks against regression.
// Exercises checkEmptyReqBodies / checkTruncatedReqBodies against synthetic
// fixtures, including the `---`-terminated empty-body case (the F1 finding).

import { readFileSync } from "node:fs";
import type { LinkageFinding, SurfaceRegistryEntry } from "./lib/req-checks.js";
import { checkNewBucketB, CHECK_MARKERS, extractCheckCitations, checkReqEvidenceLinkage, checkEvidenceRecordContract, diffLinkageBaseline, baselinedBucketCFindings, LINKAGE_CLASSES, labelsFromContent } from "./lib/req-checks.js";
import { checkEmptyReqBodies, checkTruncatedReqBodies, checkReqIdGrammar, checkDecisionsCitations, checkPropertyGroupCount, checkBuildPhaseMapCounts, checkFamilyCheckCoverage, checkReqProceduralContent, checkReqDefaultClauses, checkReqWorkedExamples, checkReqThresholds, checkBaseCapabilityDefaults, checkIndependentVerificationCoverage, checkLicenseSourceParity, checkToolTokenDrift, checkReqSentenceCount, checkHarnessTitleIds, checkHarnessCommentIds, unresolvedPatternRuleTokens, parseSurfaceRegistry, unresolvedArchetypeExamples, unresolvedCouplingTokens, unresolvedRegistryLifecycle } from "./lib/req-checks.js";
import { extractReferenceProse, extractActionBindings, findDuplicateReqIds, extractReqBodiesWithSentences } from "./lib/parse-spec.js";
import { extractAppendixM, decideGuardedRuleChange } from "./lib/guarded-rule.js";
import { parseFindings, checkReviewFindings, checkProofreadDispositions } from "./lib/register-checks.js";
import { auditDefaults, parseSpecDefault } from "./lib/config-defaults.js";
import { auditBranchCoverage, branchSlug, reqBodyHash, type BranchCoverageBaseline, type BranchTag } from "./lib/clause-coverage.js";

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
  try { fn(); passed++; console.log(`  PASS ${name}`); }
  catch (e: any) { failed++; console.error(`  FAIL ${name}: ${e.message}`); }
}

// An empty REQ body terminated by `---` must be flagged as empty.
const EMPTY_TILDA = [
  "**REQ-900a — Empty body followed by rule (Part a).**",
  "",
  "---",
  "",
  "**REQ-900b — Has a body (Part b).**",
  "The server SHALL do something. _Check:_ T999.",
].join("\n");

// A REQ with a proper body before `---` must NOT be flagged empty.
const FULL_BODY = [
  "**REQ-901a — Proper body (Part a).**",
  "The server SHALL render a widget. _Check:_ T998.",
  "",
  "---",
].join("\n");

console.log("=== REQ-integrity validator self-test ===\n");

test("empty body terminated by --- is flagged empty", () => {
  const issues = checkEmptyReqBodies(EMPTY_TILDA);
  if (!issues.some(i => i.includes("REQ-900a"))) {
    throw new Error(`expected REQ-900a to be flagged empty; got: ${JSON.stringify(issues)}`);
  }
});

test("full body before --- is NOT flagged empty", () => {
  const issues = checkEmptyReqBodies(FULL_BODY);
  if (issues.some(i => i.includes("REQ-901a"))) {
    throw new Error(`REQ-901a wrongly flagged empty: ${JSON.stringify(issues)}`);
  }
});

test("truncated lower-case lead clause detected", () => {
  const text = [
    "**REQ-902a — Truncated (Part a).**",
    "the server SHALL render. _Check:_ T997.",
  ].join("\n");
  const issues = checkTruncatedReqBodies(text);
  if (!issues.some(i => i.includes("REQ-902a"))) {
    throw new Error(`expected REQ-902a truncated lead; got: ${JSON.stringify(issues)}`);
  }
});

test("REQ ID grammar accepts canonical 3-digit IDs", () => {
  const issues = checkReqIdGrammar("Refer to REQ-903 without more. Also REQ-001.");
  if (issues.length !== 0) throw new Error(`unexpected grammar issues: ${JSON.stringify(issues)}`);
});

test("REQ ID grammar rejects 4-digit and malformed suffixes", () => {
  const issues = checkReqIdGrammar("Use REQ-9001 and REQ-1234a.");
  if (!issues.some((i) => i.includes("REQ-9001"))) throw new Error(`expected REQ-9001 flag; got: ${JSON.stringify(issues)}`);
  if (!issues.some((i) => i.includes("REQ-1234a"))) throw new Error(`expected REQ-1234a flag; got: ${JSON.stringify(issues)}`);
});

test("DECISIONS.md (0) citation is flagged", () => {
  const text = "**REQ-904a — Cites undefined section (Part a).**\nThe builder records in DECISIONS.md (0) the audit. _Check:_ T996.";
  const issues = checkDecisionsCitations(text);
  if (!issues.some(i => i.includes("REQ-904a"))) {
    throw new Error(`expected REQ-904a DECISIONS.md (0) flag; got: ${JSON.stringify(issues)}`);
  }
});

test("DECISIONS.md (5) citation passes", () => {
  const text = "**REQ-905a — Cites valid section (Part a).**\nThe builder records in DECISIONS.md (5) the waiver. _Check:_ T995.";
  const issues = checkDecisionsCitations(text);
  if (issues.length !== 0) throw new Error(`unexpected citation issues: ${JSON.stringify(issues)}`);
});

test("stated property-group count mismatching the §7.7 table is flagged", () => {
  const table = "| Property | Archetypes |\n| --- | --- |\n| A | Temporal |\n| B | Spatial |\n";
  const issues = checkPropertyGroupCount(table + "\nAll 30 property groups are classified.");
  if (!issues.some(i => i.includes("30") && i.includes("2"))) {
    throw new Error(`expected a count mismatch; got: ${JSON.stringify(issues)}`);
  }
});

test("stated property-group count matching the table passes", () => {
  const table = "| Property | Archetypes |\n| --- | --- |\n| A | Temporal |\n| B | Spatial |\n";
  const issues = checkPropertyGroupCount(table + "\nAll 2 property groups are classified.");
  if (issues.length !== 0) throw new Error(`unexpected property-group count issues: ${JSON.stringify(issues)}`);
});

test("§7.7 section reference is not a property-group count", () => {
  const table = "| Property | Archetypes |\n| --- | --- |\n| A | Temporal |\n";
  const issues = checkPropertyGroupCount(table + "\nThe §7.7 property groups interact through coupling contracts.");
  if (issues.length !== 0) throw new Error(`false positive on §7.7 reference: ${JSON.stringify(issues)}`);
});

test("build-phase-map subsection-count mismatch is flagged", () => {
  const map = "| 3 | 02-requirements.md | §5: all REQs, 24 subsections |";
  const spec = "### 5.1 One\n### 5.2 Two\n### 5.3 Three\n";
  const issues = checkBuildPhaseMapCounts(map, spec);
  if (!issues.some(i => i.includes("24") && i.includes("3"))) {
    throw new Error(`expected a subsection-count mismatch; got: ${JSON.stringify(issues)}`);
  }
});

test("build-phase-map subsection-count match passes", () => {
  const map = "| 3 | 02-requirements.md | §5: all REQs, 3 subsections |";
  const spec = "### 5.1 One\n### 5.2 Two\n### 5.3 Three\n";
  const issues = checkBuildPhaseMapCounts(map, spec);
  if (issues.length !== 0) throw new Error(`unexpected subsection-count issues: ${JSON.stringify(issues)}`);
});

const REF_PROSE = [
  "### How to read this specification",
  "",
  "Read this specification in layers and never front to back.",
  "",
  "## 5. Requirements",
  "",
  "**REQ-906a — Sample (Part a).**",
  "The server SHALL render a watchamacallit widget.",
  "",
  "### 6.1 Workflow",
  "",
  "The builder runs the workflow before discovery begins.",
  "",
  "## Appendix Z: Reference",
  "",
  "This appendix summarizes the reference material for operators.",
].join("\n");

test("reference prose excludes REQ bodies and the §0–§4 narrative range", () => {
  const paragraphs = extractReferenceProse(REF_PROSE);
  const joined = paragraphs.map((p) => p.paragraph).join(" ");
  if (joined.includes("watchamacallit")) {
    throw new Error("REQ body leaked into reference prose");
  }
  if (joined.includes("never front to back")) {
    throw new Error("§0–§4 narrative range leaked into reference prose");
  }
});

test("reference prose includes §6 and appendix paragraphs", () => {
  const paragraphs = extractReferenceProse(REF_PROSE);
  const joined = paragraphs.map((p) => p.paragraph).join(" ");
  if (!joined.includes("runs the workflow before discovery")) {
    throw new Error(`§6 prose missing from reference prose; got: ${JSON.stringify(paragraphs)}`);
  }
  if (!joined.includes("summarizes the reference material")) {
    throw new Error(`appendix prose missing from reference prose; got: ${JSON.stringify(paragraphs)}`);
  }
});

test("action bindings: named parameters are extracted", () => {
  const text = "**REQ-910a — Compress (Part a).**\n`manage_context (action: compress, max_entries)` renders a prompt. _Check:_ T1.";
  const b = extractActionBindings(text);
  if (b.length !== 1 || b[0].tool !== "manage_context" || b[0].action !== "compress" || b[0].params.join(",") !== "max_entries") {
    throw new Error(`unexpected bindings: ${JSON.stringify(b)}`);
  }
});

test("action bindings: optional `?` parameter is normalized", () => {
  const text = "**REQ-911a — Compact (Part a).**\n`manage_context (action: compress, sessions?)` compacts. _Check:_ T2.";
  const b = extractActionBindings(text);
  if (b.length !== 1 || b[0].params.join(",") !== "sessions") {
    throw new Error(`unexpected bindings: ${JSON.stringify(b)}`);
  }
});

test("action bindings: positional arguments are ignored", () => {
  const text = "**REQ-912a — Search (Part a).**\n`manage_ruleset (action: search, \"grapple\")` searches. _Check:_ T3.";
  const b = extractActionBindings(text);
  if (b.length !== 1 || b[0].params.length !== 0) {
    throw new Error(`unexpected bindings: ${JSON.stringify(b)}`);
  }
});

test("action bindings: an action list yields one binding per action", () => {
  const text = "**REQ-913a — Import (Part a).**\n`manage_ruleset (action: import_supplementary/remove_supplementary)` imports. _Check:_ T4.";
  const b = extractActionBindings(text);
  if (b.length !== 2 || b.map((x) => x.action).sort().join(",") !== "import_supplementary,remove_supplementary") {
    throw new Error(`unexpected bindings: ${JSON.stringify(b)}`);
  }
});

test("action bindings: acceptance-criterion calls are not bindings", () => {
  const text = [
    "**REQ-914a — Body (Part a).**",
    "The server SHALL do work.",
    "*Acceptance criterion:* `manage_context (action: compress, max_entries)` renders a prompt.",
    "_Check:_ T5.",
  ].join("\n");
  const b = extractActionBindings(text);
  if (b.length !== 0) throw new Error(`expected no bindings; got: ${JSON.stringify(b)}`);
});

// ── Register-structure checks ──

test("review findings: a multi-line finding keeps its date", () => {
  const md = [
    "## Resolved",
    "",
    "- **A finding** (terminology sweep,",
    "  2026-09-07): fixed.",
  ].join("\n");
  const issues = checkReviewFindings(parseFindings(md), "");
  if (issues.some((i) => !i.startsWith("INFO:"))) {
    throw new Error(`expected no structural issue; got ${JSON.stringify(issues)}`);
  }
});

test("review findings: bullet before any disposition heading is flagged", () => {
  const md = ["# Register", "", "- **Orphan finding**: no section."].join("\n");
  const issues = checkReviewFindings(parseFindings(md), "");
  if (!issues.some((i) => i.includes("outside a disposition section"))) {
    throw new Error(`expected outside-section flag; got ${JSON.stringify(issues)}`);
  }
});

test("review findings: Scheduled-roadmap traces to ROADMAP.md", () => {
  const md = ["## Scheduled-roadmap", "", "- **Thing** (2026-09-26): REQ-321f stays."].join("\n");
  const issues = checkReviewFindings(parseFindings(md), "# Roadmap\n\n## Scheduled — other\n");
  if (!issues.some((i) => i.includes("ROADMAP.md has no matching entry"))) {
    throw new Error(`expected traceability flag; got ${JSON.stringify(issues)}`);
  }
});

test("review findings: a Scheduled-roadmap finding must name a roadmap section", () => {
  const md = ["## Scheduled-roadmap", "", "- **Thing** (2026-09-26): no target named."].join("\n");
  const issues = checkReviewFindings(parseFindings(md), "# Roadmap\n\n## Something else (P2)\n\n- x\n");
  if (!issues.some((i) => i.includes("names no ROADMAP.md section title"))) {
    throw new Error(`expected a missing-title flag; got ${JSON.stringify(issues)}`);
  }
  const named = ["## Scheduled-roadmap", "", "- **Thing** (2026-09-26): the queue item."].join("\n");
  const ok = checkReviewFindings(parseFindings(named), "# Roadmap\n\n## Thing (P2)\n\n- x\n");
  if (ok.some((i) => i.includes("names no ROADMAP.md section title"))) {
    throw new Error(`a named section was flagged: ${JSON.stringify(ok)}`);
  }
});

test("proofread dispositions: allowed tokens pass, others flag", () => {
  const ok = "| PR-1 | `spec/x.md:1` | Fix. | Fixed — done. |";
  const bad = "| PR-2 | `spec/x.md:2` | Fix. | Maybe later. |";
  const issues = checkProofreadDispositions([ok, bad].join("\n"));
  if (issues.length !== 1 || !issues[0].startsWith("PR-2")) {
    throw new Error(`expected only PR-2 flagged; got ${JSON.stringify(issues)}`);
  }
});

// ── REQ-body content scans ──

test("family check coverage: family without _Check is flagged", () => {
  const text = "**REQ-903a — No check (Part a).**\nThe server SHALL render.";
  const issues = checkFamilyCheckCoverage(text);
  if (!issues.some((i) => i.includes("REQ-903"))) {
    throw new Error(`expected REQ-903 family flagged; got ${JSON.stringify(issues)}`);
  }
});

test("family check coverage: family with a check on a later part passes", () => {
  const text = [
    "**REQ-904a — No check here (Part a).**",
    "The server SHALL render.",
    "**REQ-904b — Check here (Part b).**",
    "The server SHALL persist. _Check:_ T996.",
  ].join("\n");
  const issues = checkFamilyCheckCoverage(text);
  if (issues.some((i) => i.includes("REQ-904"))) {
    throw new Error(`REQ-904 wrongly flagged; got ${JSON.stringify(issues)}`);
  }
});

test("procedural scan: ordered criterion is flagged", () => {
  const text = "**REQ-905a — Algorithm (Part a).**\nCriterion (a) is the primary section. _Check:_ T995.";
  const issues = checkReqProceduralContent(text);
  if (!issues.some((i) => i.includes("REQ-905a"))) {
    throw new Error(`expected REQ-905a procedural flag; got ${JSON.stringify(issues)}`);
  }
});

test("procedural scan: moved tier-pack and verdict ladders are flagged", () => {
  const pack = "**REQ-905b — Pack (Part b).**\nThe server SHALL pack tiers in priority order. _Check:_ T995.";
  const verdict = "**REQ-905c — Verdict (Part c).**\nNo shared content tokens → `unsupported`; otherwise `pass`. _Check:_ T995.";
  const packIssues = checkReqProceduralContent(pack);
  const verdictIssues = checkReqProceduralContent(verdict);
  if (!packIssues.some((i) => i.includes("REQ-905b"))) throw new Error(`expected REQ-905b procedural flag; got ${JSON.stringify(packIssues)}`);
  if (!verdictIssues.some((i) => i.includes("REQ-905c"))) throw new Error(`expected REQ-905c procedural flag; got ${JSON.stringify(verdictIssues)}`);
});

test("default-clause scan: parenthetical numeric default is flagged", () => {
  const text = "**REQ-905d — Default (Part d).**\nThe cap is `TTRPG_CAP` (default 10). _Check:_ T995.";
  const issues = checkReqDefaultClauses(text);
  if (!issues.some((i) => i.includes("REQ-905d"))) {
    throw new Error(`expected REQ-905d default-clause flag; got ${JSON.stringify(issues)}`);
  }
});

test("default-clause scan: a behavioral default statement is not a parenthetical numeric default", () => {
  const text = "**REQ-905e — Default (Part e).**\nThe server SHALL default to `game_master`. _Check:_ T995.";
  const issues = checkReqDefaultClauses(text);
  if (issues.length !== 0) throw new Error(`unexpected default-clause flag; got ${JSON.stringify(issues)}`);
});

test("worked-example scan: arithmetic in body is flagged", () => {
  const text = "**REQ-906a — Example (Part a).**\nOverall = (10 × 1.0) / 20 = 80%. _Check:_ T994.";
  const issues = checkReqWorkedExamples(text);
  if (!issues.some((i) => i.includes("REQ-906a"))) {
    throw new Error(`expected REQ-906a worked-example flag; got ${JSON.stringify(issues)}`);
  }
});

test("threshold scan: percentage without a reference is flagged, with a reference is not", () => {
  const bad = "**REQ-907a — Threshold (Part a).**\nAt least 80% coverage. _Check:_ T993.";
  const good = "**REQ-907b — Threshold (Part b).**\nAt least the §6.5 coverage threshold. _Check:_ T993.";
  if (!checkReqThresholds(bad).some((i) => i.includes("REQ-907a"))) {
    throw new Error("expected REQ-907a threshold flag");
  }
  if (checkReqThresholds(good).some((i) => i.includes("REQ-907b"))) {
    throw new Error("REQ-907b wrongly flagged despite §6.5 reference");
  }
});

test("threshold scan: bare 'Confidence' no longer suppresses the scan", () => {
  const text = "**REQ-908b — Threshold (Part b).**\nConfidence below 80% blocks the build. _Check:_ T989.";
  if (!checkReqThresholds(text).some((i) => i.includes("REQ-908b"))) {
    throw new Error("expected REQ-908b flagged; bare 'Confidence' must not skip the scan");
  }
});

test("threshold scan: an Appendix H fidelity reference is accepted", () => {
  const text = "**REQ-908c — Threshold (Part c).**\nBelow the Appendix H fidelity threshold. _Check:_ T988.";
  if (checkReqThresholds(text).some((i) => i.includes("REQ-908c"))) {
    throw new Error("REQ-908c wrongly flagged despite Appendix H reference");
  }
});

test("base-capability defaults: a default in §5.21 is flagged", () => {
  const text = [
    "### 5.21 Fate Base Capabilities",
    "**REQ-908a — Default (Part a).**",
    "Momentum defaults to +2. _Check:_ T992.",
    "### 5.24 Temporal Event Log and Branching",
  ].join("\n");
  const issues = checkBaseCapabilityDefaults(text);
  if (!issues.some((i) => i.includes("REQ-908a"))) {
    throw new Error(`expected REQ-908a default flag; got ${JSON.stringify(issues)}`);
  }
});

const O11_FIXTURE_TAIL = [
  "### 5.24 Temporal Event Log and Branching",
  "**O.11 — Base-capability tuning values:**",
  "| Capability | Setting | Value |",
  "| --- | --- | --- |",
  "| Ironsworn | Progress track boxes | 10 |",
  "---",
];

test("base-capability defaults: a restated O.11 value without a citation is flagged", () => {
  const text = [
    "### 5.21 Fate Base Capabilities",
    "**REQ-909a — Restates (Part a).**",
    "The track holds ten boxes. _Check:_ T991.",
    ...O11_FIXTURE_TAIL,
  ].join("\n");
  const issues = checkBaseCapabilityDefaults(text);
  if (!issues.some((i) => i.includes("REQ-909a"))) {
    throw new Error(`expected REQ-909a restatement flag; got ${JSON.stringify(issues)}`);
  }
});

test("base-capability defaults: a restated value citing Appendix O passes", () => {
  const text = [
    "### 5.21 Fate Base Capabilities",
    "**REQ-910a — Cites (Part a).**",
    "The track holds ten boxes, per Appendix O. _Check:_ T990.",
    ...O11_FIXTURE_TAIL,
  ].join("\n");
  const issues = checkBaseCapabilityDefaults(text);
  if (issues.some((i) => i.includes("REQ-910a"))) {
    throw new Error(`REQ-910a wrongly flagged despite Appendix O citation; got ${JSON.stringify(issues)}`);
  }
});

// ── Guarded-rule-change helpers ──

test("guarded-rule: Appendix M slice ends before Appendix N", () => {
  const text = "## Appendix M:\nrule\n\n## Appendix N:\nnext\n";
  const m = extractAppendixM(text);
  if (m === null || !m.includes("rule") || m.includes("next")) {
    throw new Error(`unexpected slice: ${JSON.stringify(m)}`);
  }
});

test("guarded-rule: co-change without acknowledgment is blocked", () => {
  const decision = decideGuardedRuleChange({ ruleChanged: true, validatorChanged: true, registerAcknowledges: false });
  if (decision === null) throw new Error("expected a failure message");
});

test("guarded-rule: co-change with a register acknowledgment passes", () => {
  const decision = decideGuardedRuleChange({ ruleChanged: true, validatorChanged: true, registerAcknowledges: true });
  if (decision !== null) throw new Error(`unexpected failure: ${decision}`);
});

test("guarded-rule: a one-sided change passes", () => {
  for (const input of [
    { ruleChanged: true, validatorChanged: false, registerAcknowledges: false },
    { ruleChanged: false, validatorChanged: true, registerAcknowledges: false },
  ]) {
    if (decideGuardedRuleChange(input) !== null) throw new Error(`unexpected failure for ${JSON.stringify(input)}`);
  }
});

test("new bucket-B: an existing B row is tolerated", () => {
  const issues = checkNewBucketB([{ reqId: "REQ-568", title: "Known", bucket: "B" }], new Set(["REQ-568"]));
  if (issues.length !== 0) throw new Error(`unexpected issues: ${JSON.stringify(issues)}`);
});

test("new bucket-B: a newly classified B row fails", () => {
  const issues = checkNewBucketB([{ reqId: "REQ-999", title: "New", bucket: "B" }], new Set());
  if (!issues.some((i) => i.includes("REQ-999"))) throw new Error(`expected REQ-999 to fail; got ${JSON.stringify(issues)}`);
});

test("new bucket-B: A, C, and E rows are ignored", () => {
  const issues = checkNewBucketB([
    { reqId: "REQ-901", title: "Gap", bucket: "A" },
    { reqId: "REQ-902", title: "Evidenced", bucket: "C" },
    { reqId: "REQ-903", title: "Builder", bucket: "E" },
  ], new Set());
  if (issues.length !== 0) throw new Error(`unexpected issues: ${JSON.stringify(issues)}`);
});


test("§10 coverage: a prompt that omits G0a and G5–G8 fails", () => {
  const text = [
    "## 8. Verification Workflows",
    "| Workflow | Scope |",
    "| G0a | Ruleset |",
    "| G0b | Ruleset |",
    "| G2 | Fixture |",
    "| G5 | Ruleset |",
    "",
    "## 10. Independent Verification",
    "2. Execute verification workflows G0b through G4; record evidence.",
    "",
    "| Workflow | Fields |",
    "| G0a | x |",
    "| G0b | x |",
    "| G2 | x |",
    "| G5 | x |",
    "",
    "## 11. Next",
  ].join("\n");
  const issues = checkIndependentVerificationCoverage(text);
  if (!issues.some((i) => i.includes("missing g0a") && i.includes("g5"))) {
    throw new Error(`expected Phase-1 coverage failure; got ${JSON.stringify(issues)}`);
  }
});

test("§10 coverage: a full prompt with reserved G1 parenthetical passes", () => {
  const text = [
    "## 8. Verification Workflows",
    "| Workflow | Scope |",
    "| G0a | Ruleset |",
    "| G0b | Ruleset |",
    "| G2 | Fixture |",
    "| G5 | Ruleset |",
    "",
    "## 10. Independent Verification",
    "2. Execute verification workflows G0a, G0b, and G2 through G5 (G1 is reserved); record evidence.",
    "",
    "| Workflow | Fields |",
    "| G0a | x |",
    "| G0b | x |",
    "| G2 | x |",
    "| G5 | x |",
    "",
    "## 11. Next",
  ].join("\n");
  const issues = checkIndependentVerificationCoverage(text);
  if (issues.length !== 0) throw new Error(`unexpected issues: ${JSON.stringify(issues)}`);
});

const EIGHT = [
  ["ifcraftcorpus", "if-craft-corpus", "IF Craft Corpus"],
  ["dmcp", "dmcp", "DMCP"],
  ["lonelog", "lonelog", "Lonelog"],
  ["bitd", "bitd", "BitD SRD"],
  ["ironswornsrd", "ironsworn-srd", "Ironsworn: Starforged SRD"],
  ["lazygm", "lazy-gm", "Sly Flourish Lazy GM Resource Document"],
  ["alexandrian", "alexandrian", "The Alexandrian"],
  ["dungeonworld", "dungeon-world", "Dungeon World SRD"],
];

function licenseFixture() {
  return {
    uRows: EIGHT.map(([, , source]) => ({ source, kind: "Narrative frameworks", license: "CC", copyright: "x" })),
    s114Rows: EIGHT.map(([, , source]) => ({ source })),
    manifestRows: EIGHT.map(([, dir]) => ({ source: dir, module: "supplementary_guidance", file: `${dir}/INDEX.md` })),
    vendorDirs: EIGHT.map(([, dir]) => ({ name: dir, hasLicense: true })),
    readmeSources: EIGHT.map(([, , source]) => source),
  };
}

test("license parity: a complete set passes", () => {
  const issues = checkLicenseSourceParity(licenseFixture());
  if (issues.length !== 0) throw new Error(`unexpected issues: ${JSON.stringify(issues)}`);
});

test("license parity: a missing LICENSE fails", () => {
  const fx = licenseFixture();
  fx.vendorDirs[0] = { name: fx.vendorDirs[0].name, hasLicense: false };
  const issues = checkLicenseSourceParity(fx);
  if (!issues.some((i) => i.includes("no LICENSE"))) throw new Error(`expected LICENSE failure; got ${JSON.stringify(issues)}`);
});

test("license parity: an unlisted directory fails", () => {
  const fx = licenseFixture();
  fx.vendorDirs.push({ name: "extra-source", hasLicense: true });
  const issues = checkLicenseSourceParity(fx);
  if (!issues.some((i) => i.includes("extra-source"))) throw new Error(`expected unlisted-directory failure; got ${JSON.stringify(issues)}`);
});

test("license parity: a README miss fails", () => {
  const fx = licenseFixture();
  fx.readmeSources = fx.readmeSources.slice(1);
  const issues = checkLicenseSourceParity(fx);
  if (!issues.some((i) => i.includes("missing from footer"))) throw new Error(`expected README failure; got ${JSON.stringify(issues)}`);
});

test("base-capability scan errors when its section anchors are missing", () => {
  const issues = checkBaseCapabilityDefaults("## Nothing here");
  if (!issues.some((i) => i.includes("cannot locate §5.21"))) {
    throw new Error(`expected a missing-anchor error; got ${JSON.stringify(issues)}`);
  }
});

test("duplicate REQ headers are detected", () => {
  const text = [
    "**REQ-901 — First title.**",
    "Body one. _Check:_ T1.",
    "",
    "**REQ-901 — Second title.**",
    "Body two. _Check:_ T2.",
  ].join("\n");
  const dupes = findDuplicateReqIds(text);
  if (!dupes.includes("REQ-901")) throw new Error(`expected REQ-901 duplicate; got ${JSON.stringify(dupes)}`);
});

test("unique REQ headers produce no duplicate finding", () => {
  const text = "**REQ-902 — A.**\nBody. _Check:_ T1.\n\n**REQ-903 — B.**\nBody. _Check:_ T2.";
  const dupes = findDuplicateReqIds(text);
  if (dupes.length !== 0) throw new Error(`unexpected duplicates: ${JSON.stringify(dupes)}`);
});

// REQ-309's rename left bare `command` tokens in normative bodies. The detector
// must flag the tool token, not the MCP client-config key or plain English.
test("checkToolTokenDrift flags a bare command tool token", () => {
  const issues = checkToolTokenDrift(
    [{ id: "REQ-910", body: "The `command` tool resolves spatial intent." }],
    new Set(),
  );
  if (issues.length !== 1) throw new Error(`expected 1 issue; got ${JSON.stringify(issues)}`);
  if (!issues[0].includes("REQ-910")) throw new Error(`issue does not name the REQ: ${issues[0]}`);
});

test("checkToolTokenDrift flags a command invocation", () => {
  const issues = checkToolTokenDrift(
    [{ id: "REQ-911", body: "Assert `command(\"look\")` returns the room name." }],
    new Set(),
  );
  if (issues.length !== 1) throw new Error(`expected 1 issue; got ${JSON.stringify(issues)}`);
});

test("checkToolTokenDrift ignores the MCP client-config command key", () => {
  const body = "Assert `mcpServers` JSON block present with `command`/`args`/`env` fields.";
  const issues = checkToolTokenDrift([{ id: "REQ-912", body }], new Set());
  if (issues.length !== 0) throw new Error(`config key flagged: ${JSON.stringify(issues)}`);
});

test("checkToolTokenDrift ignores plain English prose", () => {
  const body = "The parser command catalog SHALL classify every registered command verb.";
  const issues = checkToolTokenDrift([{ id: "REQ-913", body }], new Set());
  if (issues.length !== 0) throw new Error(`prose flagged: ${JSON.stringify(issues)}`);
});

test("checkToolTokenDrift honours the allowlist", () => {
  const bodies = [{ id: "REQ-914", body: "The `command` tool resolves spatial intent." }];
  const issues = checkToolTokenDrift(bodies, new Set(["REQ-914"]));
  if (issues.length !== 0) throw new Error(`allowlisted body flagged: ${JSON.stringify(issues)}`);
});

// ─── REQ sentence-count predicate (REQ shape, F-U1-3) ──────────────────

function sentenceFixture(id: string, count: number, acSentences = 0): string {
  const sentences = Array.from({ length: count }, (_, i) => `Clause ${i + 1} holds.`);
  const lines = [`**${id} — Fixture body (Part a).**`, sentences.join(" ")];
  if (acSentences > 0) {
    const ac = Array.from({ length: acSentences }, (_, i) => `Check ${i + 1} passes.`).join(" ");
    lines.push(`*Acceptance criterion:* ${ac}`);
  }
  return lines.join("\n");
}

test("nine counted sentences are flagged", () => {
  const reqs = extractReqBodiesWithSentences(sentenceFixture("REQ-915", 9));
  const issues = checkReqSentenceCount(reqs);
  if (!issues.some((i) => i.includes("REQ-915"))) {
    throw new Error(`expected REQ-915 flagged; got ${JSON.stringify(issues)}`);
  }
});

test("eight counted sentences pass", () => {
  const reqs = extractReqBodiesWithSentences(sentenceFixture("REQ-916", 8));
  const issues = checkReqSentenceCount(reqs);
  if (issues.length !== 0) throw new Error(`REQ-916 wrongly flagged: ${JSON.stringify(issues)}`);
});

test("acceptance-criterion sentences are not counted", () => {
  const reqs = extractReqBodiesWithSentences(sentenceFixture("REQ-917", 8, 3));
  const issues = checkReqSentenceCount(reqs);
  if (issues.length !== 0) throw new Error(`REQ-917 wrongly flagged: ${JSON.stringify(issues)}`);
});

test("the sentence issue does not use the soft-band phrase", () => {
  const reqs = extractReqBodiesWithSentences(sentenceFixture("REQ-918", 9));
  const issues = checkReqSentenceCount(reqs);
  if (issues.some((i) => i.includes("review for splitting"))) {
    throw new Error(`sentence issue would be downgraded to a warning: ${JSON.stringify(issues)}`);
  }
});

test("pattern-rule archetype tokens resolve against the vocabulary", () => {
  const valid = new Set(["Temporal", "Session", "Scene-anchored", "Knowledge-carrying"]);
  const aliases: Record<string, string[]> = { "NPC Autonomy": ["Entity-bearing"] };
  const rules = [
    { rule: "P1", srcTokens: ["Temporal"], tgtTokens: ["Session"] },
    { rule: "P17", srcTokens: ["Session"], tgtTokens: ["Scene-anchored", "Knowledge-carrying"] },
    { rule: "P45", srcTokens: ["Session"], tgtTokens: ["NPC Autonomy"] },
  ];
  const issues = unresolvedPatternRuleTokens(rules, valid, aliases);
  if (issues.length !== 0) throw new Error(`valid and composite tokens wrongly flagged: ${JSON.stringify(issues)}`);
});

test("an archetype token outside the vocabulary fails and names its rule", () => {
  const valid = new Set(["Temporal", "Session"]);
  const issues = unresolvedPatternRuleTokens(
    [{ rule: "P60", srcTokens: ["Session"], tgtTokens: ["Surface"] }],
    valid,
    {},
  );
  if (issues.length !== 1) throw new Error(`expected one issue, got: ${JSON.stringify(issues)}`);
  if (issues[0].rule !== "P60" || issues[0].token !== "Surface") {
    throw new Error(`issue names the wrong rule/token: ${JSON.stringify(issues[0])}`);
  }
});

// ─── T814–T816: surface registry derived-chain checks (REQ-370c) ────────────

function registryFixture(rows: string): Map<string, SurfaceRegistryEntry> {
  const text = [
    "##### 7.7.0a Surface registry",
    "| Surface | Kind | Archetypes | Lifecycle |",
    "|---|---|---|---|",
    rows,
    "#### 7.7.1 Cross-property coupling",
  ].join("\n");
  return parseSurfaceRegistry(text);
}

test("T814: an archetype-example cell naming an unknown surface fails", () => {
  const text = [
    "**Novel properties.**",
    "| Property | Archetypes | GM Access | Notes |",
    "|---|---|---|---|",
    "| Scene | Scene-anchored | GM | |",
    "Dangers and non-entity",
    "##### 7.7.0a Surface registry",
    "| Surface | Kind | Archetypes | Lifecycle |",
    "|---|---|---|---|",
    "| Badge state | Novel state | Session | clone |",
    "",
    "#### 7.7.1 Cross-property coupling",
    "| Archetype | Definition | Example property groups |",
    "|---|---|---|",
    "| Temporal | Progresses | Scene, Faction clock |",
  ].join("\n");
  const issues = unresolvedArchetypeExamples(text);
  if (!issues.some((i) => i.includes("T814") && i.includes("Faction clock"))) {
    throw new Error(`unknown example not flagged: ${JSON.stringify(issues)}`);
  }
  const ok = text.replace("Scene, Faction clock", "Scene, Badge state");
  if (unresolvedArchetypeExamples(ok).length !== 0) {
    throw new Error(`resolvable example wrongly flagged: ${JSON.stringify(unresolvedArchetypeExamples(ok))}`);
  }
});

test("T815: a coupling token resolving to no table fails, [non-property] exempt", () => {
  const text = [
    "**Novel properties.**",
    "| Property | Archetypes | GM Access | Notes |",
    "|---|---|---|---|",
    "| Scene | Scene-anchored | GM | |",
    "Dangers and non-entity",
    "##### 7.7.0a Surface registry",
    "| Surface | Kind | Archetypes | Lifecycle |",
    "|---|---|---|---|",
    "| Combat state | sub-surface of entity | Entity-bearing | clone |",
    "",
    "#### 7.7.1",
    "##### 7.7.1a Active couplings",
    "| Property pair | Pattern Rule | Coupling | Holodeck model | Badge Scope | Nature | REQs |",
    "|---|---|---|---|---|---|---|",
    "| Scene → Combat state | P24 | x | y | — | Mechanical | REQ-1 |",
    "| Scene → Surface | P1 | x | y | — | Mechanical | REQ-1 |",
    "| Foo [non-property] → Surface | P1 | x | y | — | Mechanical | REQ-1 |",
    "##### 7.7.1b Coupling curation",
  ].join("\n");
  const issues = unresolvedCouplingTokens(text);
  if (!issues.some((i) => i.includes("T815") && i.includes("Surface"))) {
    throw new Error(`unknown coupling token not flagged: ${JSON.stringify(issues)}`);
  }
  if (issues.length !== 1) {
    throw new Error(`[non-property] row not skipped or extra issue: ${JSON.stringify(issues)}`);
  }
});

test("T816: a registry row with no lifecycle token fails", () => {
  const registry = registryFixture("| Combat state | sub-surface of entity | Entity-bearing | |");
  const issues = unresolvedRegistryLifecycle(registry);
  if (!issues.some((i) => i.includes("T816") && i.includes("no lifecycle token"))) {
    throw new Error(`empty lifecycle not flagged: ${JSON.stringify(issues)}`);
  }
});

test("T816: an unknown lifecycle token fails", () => {
  const registry = registryFixture("| Social cast | state surface | — | archive, teleport |");
  const issues = unresolvedRegistryLifecycle(registry);
  if (!issues.some((i) => i.includes("T816") && i.includes("teleport"))) {
    throw new Error(`unknown token not flagged: ${JSON.stringify(issues)}`);
  }
});

test("T816: a well-formed registry passes without a requirement literal", () => {
  const registry = registryFixture(
    [
      "| Combat state | sub-surface of entity | Entity-bearing | clone |",
      "| Social cast | state surface | — | archive |",
    ].join("\n"),
  );
  const issues = unresolvedRegistryLifecycle(registry);
  if (issues.length !== 0) throw new Error(`well-formed registry flagged: ${JSON.stringify(issues)}`);
});

test("a harness title ID must resolve to the catalogue or a suffixed parent", () => {
  const catalogue = new Set(["T20", "T138", "T477"]);
  const ok = checkHarnessTitleIds(catalogue, [
    { file: "ok.ts", name: "T20: direct row", all: ["T20"] },
    { file: "ok.ts", name: "T138a: suffixed refinement", all: ["T138a"] },
    { file: "ok.ts", name: "S22: session token is out of scope", all: ["S22"] },
  ]);
  if (ok.length !== 0) throw new Error(`valid titles wrongly flagged: ${JSON.stringify(ok)}`);
  const padded = checkHarnessTitleIds(catalogue, [{ file: "bad.ts", name: "T020: padded", all: ["T020"] }]);
  if (padded.length !== 1 || !padded[0].includes("zero-padded")) throw new Error(`padded ID not caught: ${JSON.stringify(padded)}`);
  const orphan = checkHarnessTitleIds(catalogue, [{ file: "bad.ts", name: "T783: no parent", all: ["T783"] }]);
  if (orphan.length !== 1 || !orphan[0].includes("no Appendix F row")) throw new Error(`orphan ID not caught: ${JSON.stringify(orphan)}`);
  const collision = checkHarnessTitleIds(catalogue, [{ file: "bad.ts", name: "T408: wrong row", all: ["T408"] }]);
  if (collision.length !== 1) throw new Error(`unresolved collision not caught: ${JSON.stringify(collision)}`);
});

test("a zero-padded ID in a harness comment is caught, and a real one is not", () => {
  const text = [
    "  // ── T056/T723: NPC depth metadata ──",   // padded: report line 1
    "  // ── T56/T723: fixed banner ──",          // real pair: ignore
    "    await test(\"T274/REQ-234: known information\", async () => {});", // title: title pass, not this one
    "  // REQ-083d and T274 legitimately named in prose",
  ].join("\n");
  const issues = checkHarnessCommentIds([{ file: "narrative.ts", text }]);
  if (issues.length !== 1) throw new Error(`expected exactly one finding: ${JSON.stringify(issues)}`);
  if (!issues[0].includes("T056") || !issues[0].endsWith("narrative.ts:1")) {
    throw new Error(`finding does not name the token and line: ${issues[0]}`);
  }
  // A padded title is still the title pass's finding, and this pass sees it too.
  const both = checkHarnessTitleIds(new Set(["T20"]), [{ file: "bad.ts", name: "T020: padded", all: ["T020"] }]);
  if (both.length !== 1 || !both[0].includes("zero-padded")) throw new Error(`title pass lost the padded case: ${JSON.stringify(both)}`);
});


// ─── REQ evidence linkage (report-only) ─────────────────────────────────
const LINKAGE_ROWS = new Map([
  ["T900", { kind: "Automated" }],
  ["T901", { kind: "Manual" }],
  ["T902", { kind: "Gate" }],
]);

test("an unexercised Automated citation is reported", () => {
  const findings = checkReqEvidenceLinkage({
    citations: new Map([["REQ-901", ["T900"]]]),
    rows: LINKAGE_ROWS,
    exercised: new Set<string>(),
    decisionsText: "",
  });
  if (findings.length !== 1) throw new Error(`expected one finding: ${JSON.stringify(findings)}`);
  if (findings[0].verdict !== "automated-unexercised") throw new Error(`wrong verdict: ${findings[0].verdict}`);
});

test("an undocumented Manual citation is reported", () => {
  const findings = checkReqEvidenceLinkage({
    citations: new Map([["REQ-902", ["T901"]]]),
    rows: LINKAGE_ROWS,
    exercised: new Set<string>(),
    decisionsText: "T901e is a different row.",
  });
  if (findings.length !== 1 || findings[0].verdict !== "manual-undocumented") {
    throw new Error(`documented-by-prefix leak: ${JSON.stringify(findings)}`);
  }
});

test("a cited ID with no Appendix F row is reported with kind none", () => {
  const findings = checkReqEvidenceLinkage({
    citations: new Map([["REQ-903", ["T999"]]]),
    rows: LINKAGE_ROWS,
    exercised: new Set<string>(),
    decisionsText: null,
  });
  if (findings.length !== 1) throw new Error(`expected one finding: ${JSON.stringify(findings)}`);
  if (findings[0].verdict !== "no-row" || findings[0].kind !== "none") {
    throw new Error(`no-row must carry kind none: ${JSON.stringify(findings[0])}`);
  }
});

test("an unknown Appendix F kind is reported", () => {
  const findings = checkReqEvidenceLinkage({
    citations: new Map([["REQ-904", ["T902"]]]),
    rows: LINKAGE_ROWS,
    exercised: new Set<string>(),
    decisionsText: "",
  });
  if (findings.length !== 1 || findings[0].verdict !== "unknown-kind") {
    throw new Error(`Gate kind not caught: ${JSON.stringify(findings)}`);
  }
});

test("extractCheckCitations uses the last marker, de-duplicates, and keeps only T-IDs", () => {
  const body = "The server SHALL do it. _Check:_ T4, T4.\n*Check:* T9, S22.";
  const out = extractCheckCitations(new Map([["REQ-905", { body }]]));
  const ids = out.get("REQ-905") ?? [];
  if (ids.join(",") !== "T9") throw new Error(`expected [T9], got ${JSON.stringify(ids)}`);
  if (!CHECK_MARKERS.includes("*Check:*") || !CHECK_MARKERS.includes("_Check:_")) {
    throw new Error(`marker constant lost a form: ${JSON.stringify(CHECK_MARKERS)}`);
  }
});

test("an exercised Automated and a documented Manual produce no finding", () => {
  const findings = checkReqEvidenceLinkage({
    citations: new Map([["REQ-906", ["T900", "T901"]]]),
    rows: LINKAGE_ROWS,
    exercised: new Set(["T900"]),
    decisionsText: "Manual procedure for T901 is recorded here.",
  });
  if (findings.length !== 0) throw new Error(`expected no findings: ${JSON.stringify(findings)}`);
});

test("a null decisionsText skips the Manual rule", () => {
  const findings = checkReqEvidenceLinkage({
    citations: new Map([["REQ-907", ["T901"]]]),
    rows: LINKAGE_ROWS,
    exercised: new Set<string>(),
    decisionsText: null,
  });
  if (findings.length !== 0) throw new Error(`null must skip, not re-label: ${JSON.stringify(findings)}`);
});

test("labels: a test name is evidence", () => {
  const got = labelsFromContent('test("T901: widget renders", () => {});');
  if (!got.includes("T901")) throw new Error(`test name not admitted: ${JSON.stringify(got)}`);
});

test("labels: either check argument is evidence", () => {
  const condFirst = labelsFromContent('check(true, "T902: thing holds");');
  const labelFirst = labelsFromContent('check("T903: other thing", condition);');
  if (!condFirst.includes("T902")) throw new Error(`cond-first label missed: ${JSON.stringify(condFirst)}`);
  if (!labelFirst.includes("T903")) throw new Error(`label-first missed: ${JSON.stringify(labelFirst)}`);
});

test("labels: a pushed issue inside a check function is evidence", () => {
  const src = "function checkThing(text: string): string[] {\n  issues.push(`T904: missing thing`);\n  return issues;\n}";
  const got = labelsFromContent(src);
  if (!got.includes("T904")) throw new Error(`push label missed: ${JSON.stringify(got)}`);
});

test("labels: a comment is not evidence", () => {
  const got = labelsFromContent("// T905: explained in prose\nconst x = 1;");
  if (got.includes("T905")) throw new Error(`comment counted: ${JSON.stringify(got)}`);
});

test("labels: a data array and an unused literal are not evidence", () => {
  const got = labelsFromContent('const RETIRED = ["T906"];\nconst NAME = "T907";');
  if (got.includes("T906") || got.includes("T907")) throw new Error(`non-emitting literal counted: ${JSON.stringify(got)}`);
});

test("labels: a label naming another T-ID does not evidence the cited one", () => {
  const got = labelsFromContent('check(true, "T908: unrelated assertion");');
  if (got.includes("T909")) throw new Error("an absent ID cannot be derived from a sibling label");
  if (!got.includes("T908")) throw new Error(`the emitted label must be returned: ${JSON.stringify(got)}`);
});

test("labels: a regex literal containing quotes does not desync the scan", () => {
  const src = 'const RE = /["\'`]/;\ncheck(true, "T910: after the regex");';
  const got = labelsFromContent(src);
  if (!got.includes("T910")) throw new Error(`label after a regex literal missed: ${JSON.stringify(got)}`);
});


// ─── Evidence-linkage baseline diff (T253 sibling; REQ-158b family) ──────
const base = (req: string, tid: string, cls = "server-drill", evidence = "probe → result") =>
  ({ req, tid, class: cls, evidence });
const finding = (reqId: string, tid: string, verdict: LinkageFinding["verdict"] = "automated-unexercised"): LinkageFinding =>
  ({ reqId, tid, kind: "Automated", verdict });

test("baseline: a matching automated-unexercised finding is suppressed", () => {
  const d = diffLinkageBaseline([finding("REQ-901", "T900")], [base("REQ-901", "T900")]);
  if (d.unbaselined.length !== 0 || d.stale.length !== 0 || d.invalid.length !== 0) throw new Error(JSON.stringify(d));
});

test("baseline: an unbaselined automated-unexercised finding is reported", () => {
  const d = diffLinkageBaseline([finding("REQ-901", "T900")], []);
  if (d.unbaselined.length !== 1) throw new Error(`expected one: ${JSON.stringify(d)}`);
});

test("baseline: a no-row verdict cannot be suppressed even with a matching key", () => {
  const d = diffLinkageBaseline([finding("REQ-901", "T900", "no-row" as any)], [base("REQ-901", "T900")]);
  if (d.unbaselined.length !== 1) throw new Error(`a no-row finding must stay unbaselined: ${JSON.stringify(d)}`);
});

test("baseline: a stale entry is reported", () => {
  const d = diffLinkageBaseline([], [base("REQ-901", "T900")]);
  if (d.stale.join(",") !== "REQ-901|T900") throw new Error(JSON.stringify(d));
});

test("baseline: an unknown disposition class is invalid", () => {
  const d = diffLinkageBaseline([finding("REQ-901", "T900")], [base("REQ-901", "T900", "unclassified")]);
  if (d.invalid.length !== 1) throw new Error(JSON.stringify(d));
});

test("baseline: an empty evidence string is invalid", () => {
  const d = diffLinkageBaseline([finding("REQ-901", "T900")], [base("REQ-901", "T900", "operator", "  ")]);
  if (d.invalid.length !== 1) throw new Error(JSON.stringify(d));
});

test("baseline: a duplicate key is invalid", () => {
  const d = diffLinkageBaseline([finding("REQ-901", "T900")], [base("REQ-901", "T900"), base("REQ-901", "T900")]);
  if (d.invalid.length !== 1) throw new Error(JSON.stringify(d));
});

test("baseline: the class set is closed and non-empty", () => {
  if (LINKAGE_CLASSES.length < 2) throw new Error("class set collapsed");
  if (!LINKAGE_CLASSES.includes("server-drill") || !LINKAGE_CLASSES.includes("operator")) throw new Error("expected classes missing");
});

test("baseline: a key is REQ+T-ID, so a second citing REQ is not waived", () => {
  const d = diffLinkageBaseline([finding("REQ-901", "T900"), finding("REQ-902", "T900")], [base("REQ-901", "T900")]);
  if (d.unbaselined.length !== 1 || d.unbaselined[0].reqId !== "REQ-902") throw new Error(JSON.stringify(d));
});

test("baseline bucket-C guard: a baselined automated-unexercised finding on a bucket-C REQ is returned", () => {
  const got = baselinedBucketCFindings(
    [finding("REQ-012", "T4")],
    [base("REQ-012", "T4")],
    (req) => req === "REQ-012",
  );
  if (got.length !== 1 || got[0].reqId !== "REQ-012" || got[0].tid !== "T4") throw new Error(JSON.stringify(got));
});

test("baseline bucket-C guard: the same finding on a non-bucket-C REQ is not returned", () => {
  const got = baselinedBucketCFindings(
    [finding("REQ-900", "T4")],
    [base("REQ-900", "T4")],
    (req) => req === "REQ-012",
  );
  if (got.length !== 0) throw new Error(JSON.stringify(got));
});

// ─── Evidence-record contract parser (T253) ─────────────────────────────
const RECORD = [
  "@section evidence",
  "",
  "- **Workflow** — G7 narrative-coherence attestation.",
  "- **Timestamp** — 2026-11-15T08:55Z (session close).",
  "- **Environment pins** — Node 24.x, Linux x86-64.",
  "- **Commands and output** — `npm run check:fast` → 44 passed.",
  "- **Pass/fail** — pass.",
  "- **Findings** — no blocking finding.",
  "- **(a) implementation status** — 82 of 82 bodies converged.",
  "- **spec_health.narrative_coherence** — `pass`.",
  "",
].join("\n");

test("T253: a well-formed record reports nothing", () => {
  const issues = checkEvidenceRecordContract(RECORD);
  if (issues.length !== 0) throw new Error(JSON.stringify(issues));
});

test("T253: a missing label is reported", () => {
  const issues = checkEvidenceRecordContract(RECORD.replace("- **Timestamp** — 2026-11-15T08:55Z (session close).\n", ""));
  if (!issues.some((i) => i.includes("T253") && i.includes("Timestamp"))) throw new Error(JSON.stringify(issues));
});

test("T253: a malformed timestamp is reported", () => {
  const issues = checkEvidenceRecordContract(RECORD.replace("2026-11-15T08:55Z", "15 November"));
  if (!issues.some((i) => i.includes("malformed 'Timestamp'"))) throw new Error(JSON.stringify(issues));
});

test("T253: a non-canonical workflow token is reported", () => {
  const issues = checkEvidenceRecordContract(RECORD.replace("G7 narrative", "Gold narrative"));
  if (!issues.some((i) => i.includes("canonical workflow token"))) throw new Error(JSON.stringify(issues));
});

test("T253: a non pass/fail value is reported", () => {
  const issues = checkEvidenceRecordContract(RECORD.replace("— pass.", "— maybe."));
  if (!issues.some((i) => i.includes("neither pass nor fail"))) throw new Error(JSON.stringify(issues));
});

test("T253: a missing sub-check enumeration is reported", () => {
  const issues = checkEvidenceRecordContract(RECORD.replace("- **(a) implementation status** — 82 of 82 bodies converged.\n", ""));
  if (!issues.some((i) => i.includes("no sub-check enumeration"))) throw new Error(JSON.stringify(issues));
});

test("T253: no marker is a failure, and a null text is skipped", () => {
  if (checkEvidenceRecordContract("# nothing here").length !== 1) throw new Error("a missing marker must fail");
  if (checkEvidenceRecordContract(null).length !== 0) throw new Error("a null text must skip");
});

// ── §7.6 default-value parity fixtures ──
function runtimeSpecRow(variable: string, meaning: string): string {
  return [
    "### 7.6 Configuration surface",
    "",
    "| Environment variable | Required | Meaning |",
    "| -------------------- | -------- | ------- |",
    `| \`${variable}\` | No | ${meaning} |`,
    "",
    "### 7.7 State model",
  ].join("\n");
}

test("default parity: matching code and spec default passes", () => {
  const findings = auditDefaults({
    sources: { "fixture.ts": 'const limit = configInt("TTRPG_PROBE_LIMIT", 5);' },
    runtimeSpec: runtimeSpecRow("TTRPG_PROBE_LIMIT", "Maximum probe items (default 5)."),
    exemptions: { version: 1, entries: {} },
  });
  if (findings.length !== 0) throw new Error(`unexpected findings: ${JSON.stringify(findings)}`);
});

test("default parity: mismatching code and spec default fails", () => {
  const findings = auditDefaults({
    sources: { "fixture.ts": 'const limit = configInt("TTRPG_PROBE_LIMIT", 6);' },
    runtimeSpec: runtimeSpecRow("TTRPG_PROBE_LIMIT", "Maximum probe items (default 5)."),
    exemptions: { version: 1, entries: { TTRPG_PROBE_LIMIT: { reason: "exempt" } } },
  });
  if (!findings.some((f) => f.kind === "default_mismatch" && f.variable === "TTRPG_PROBE_LIMIT")) {
    throw new Error(`expected default_mismatch; got: ${JSON.stringify(findings)}`);
  }
});

test("default parity: missing explicit default passes only when exempted with a reason", () => {
  const source = 'const flag = configBool("TTRPG_PROBE_FLAG", true);';
  const spec = runtimeSpecRow("TTRPG_PROBE_FLAG", "Enables the probe flag.");
  const exempted = auditDefaults({
    sources: { "fixture.ts": source },
    runtimeSpec: spec,
    exemptions: { version: 1, entries: { TTRPG_PROBE_FLAG: { reason: "documented behaviorally" } } },
  });
  if (exempted.length !== 0) throw new Error(`expected exempted pass; got: ${JSON.stringify(exempted)}`);
  const unlisted = auditDefaults({
    sources: { "fixture.ts": source },
    runtimeSpec: spec,
    exemptions: { version: 1, entries: {} },
  });
  if (!unlisted.some((f) => f.kind === "missing_spec_default" && f.variable === "TTRPG_PROBE_FLAG")) {
    throw new Error(`expected missing_spec_default; got: ${JSON.stringify(unlisted)}`);
  }
});

test("default parity: an envInt-style reader is audited", () => {
  const findings = auditDefaults({
    sources: { "fixture.ts": 'const limit = envInt("TTRPG_PROBE_LIMIT", 7);' },
    runtimeSpec: runtimeSpecRow("TTRPG_PROBE_LIMIT", "Maximum probe items (default 9)."),
    exemptions: { version: 1, entries: {} },
  });
  if (!findings.some((f) => f.kind === "default_mismatch" && f.variable === "TTRPG_PROBE_LIMIT")) {
    throw new Error(`expected envInt-style reader mismatch; got: ${JSON.stringify(findings)}`);
  }
});

test("default parity: a nested configInt call resolves its fallback default", () => {
  const findings = auditDefaults({
    sources: { "fixture.ts": 'const budget = configInt("TTRPG_OUTER_BUDGET", configInt("TTRPG_INNER_BUDGET", 10));' },
    runtimeSpec: [
      "### 7.6 Configuration surface",
      "",
      "| Environment variable | Required | Meaning |",
      "| -------------------- | -------- | ------- |",
      "| `TTRPG_OUTER_BUDGET` | No | Outer budget (default 11). |",
      "| `TTRPG_INNER_BUDGET` | No | Inner budget (default 10). |",
      "",
      "### 7.7 State model",
    ].join("\n"),
    exemptions: { version: 1, entries: { TTRPG_INNER_BUDGET: { reason: "legacy fallback" } } },
  });
  if (!findings.some((f) => f.kind === "default_mismatch" && f.variable === "TTRPG_OUTER_BUDGET")) {
    throw new Error(`expected nested default mismatch; got: ${JSON.stringify(findings)}`);
  }
});

test("default parity: conflicting code defaults are reported", () => {
  const findings = auditDefaults({
    sources: {
      "a.ts": 'const a = configInt("TTRPG_PROBE_LIMIT", 5);',
      "b.ts": 'const b = configInt("TTRPG_PROBE_LIMIT", 6);',
    },
    runtimeSpec: runtimeSpecRow("TTRPG_PROBE_LIMIT", "Maximum probe items (default 5)."),
    exemptions: { version: 1, entries: {} },
  });
  if (!findings.some((f) => f.kind === "conflicting_code_defaults" && f.variable === "TTRPG_PROBE_LIMIT")) {
    throw new Error(`expected conflicting_code_defaults; got: ${JSON.stringify(findings)}`);
  }
});

test("default parity: a parenthetical default token is parsed, not skipped as dead code", () => {
  if (parseSpecDefault("A switch (default active) for the probe.") !== "active") {
    throw new Error("expected parenthetical default 'active' to parse");
  }
});

test("default parity: configLocale defaults are recognized", () => {
  const findings = auditDefaults({
    sources: { "fixture.ts": 'const lang = configLocale("TTRPG_PROBE_LOCALE", "en-US");' },
    runtimeSpec: runtimeSpecRow("TTRPG_PROBE_LOCALE", "Output language (default `en-US`)."),
    exemptions: { version: 1, entries: {} },
  });
  if (findings.length !== 0) throw new Error(`unexpected findings: ${JSON.stringify(findings)}`);
});

test("default parity: live §7.6 carries parseable defaults for badge, snapshot depth, and briefing tokens", () => {
  const findings = auditDefaults({
    sources: {
      "fixture.ts": [
        'const badge = configEnum("TTRPG_BADGE", ["player", "game_master", "observer", "none"], "none");',
        'const depth = configInt("TTRPG_MAX_SNAPSHOT_DEPTH", 10);',
        'const briefing = configInt("TTRPG_MAX_BRIEFING_TOKENS", configInt("TTRPG_PROMPT_BUDGET", 16000));',
      ].join("\n"),
    },
    runtimeSpec: readFileSync("spec/04-runtime.md", "utf-8"),
    exemptions: { version: 1, entries: { TTRPG_PROMPT_BUDGET: { reason: "legacy fallback" } } },
  });
  const missing = findings.filter((f) => ["TTRPG_BADGE", "TTRPG_MAX_SNAPSHOT_DEPTH", "TTRPG_MAX_BRIEFING_TOKENS"].includes(f.variable));
  if (missing.length !== 0) throw new Error(`live §7.6 defaults missing: ${JSON.stringify(missing)}`);
});


// ── J branch-coverage fixtures ──
test("branch coverage: two or branches with one tag fail, both tags pass", () => {
  const body = "The server SHALL accept `alpha` or `beta`. _Check:_ T900.";
  const currentSpec = `**REQ-900 — Branch fixture.** ${body}`;
  const baseSpec = "";
  const baseline: BranchCoverageBaseline = { version: 1, entries: {} };
  const oneTag: BranchTag[] = [{ req: "REQ-900", slug: branchSlug("alpha"), testName: "T900: alpha path", file: "scripts/test-x.ts" }];
  const failed = auditBranchCoverage({ currentSpec, baseSpec, tags: oneTag, baseline });
  if (!failed.findings.some((finding) => finding.includes("beta"))) {
    throw new Error(`expected the untagged beta branch to fail: ${JSON.stringify(failed.findings)}`);
  }
  const bothTags: BranchTag[] = [
    ...oneTag,
    { req: "REQ-900", slug: branchSlug("beta"), testName: "T900: beta path", file: "scripts/test-x.ts" },
  ];
  const passed = auditBranchCoverage({ currentSpec, baseSpec, tags: bothTags, baseline });
  if (passed.findings.length !== 0) throw new Error(`expected both tags to pass: ${JSON.stringify(passed.findings)}`);
});

test("branch coverage: a conditional WHEN branch with no named test fails", () => {
  const body = "WHEN the server starts it SHALL log a notice. _Check:_ T900.";
  const currentSpec = `**REQ-900 — Conditional fixture.** ${body}`;
  const result = auditBranchCoverage({
    currentSpec,
    baseSpec: "",
    tags: [],
    baseline: { version: 1, entries: {} },
  });
  if (!result.findings.some((finding) => finding.includes("changed/new REQ branch"))) {
    throw new Error(`expected the WHEN branch to fail: ${JSON.stringify(result.findings)}`);
  }
});

test("branch coverage: an unchanged REQ with matching body-hash entries passes", () => {
  const body = "The server SHALL accept `alpha` or `beta`. _Check:_ T900.";
  const spec = `**REQ-900 — Branch fixture.** ${body}`;
  const hash = reqBodyHash(body);
  const baseline: BranchCoverageBaseline = {
    version: 1,
    entries: {
      "REQ-900": [
        { slug: "alpha", reason: "reviewed", bodyHash: hash },
        { slug: "beta", reason: "reviewed", bodyHash: hash },
      ],
    },
  };
  const tags: BranchTag[] = [
    { req: "REQ-900", slug: "alpha", testName: "T900: alpha path", file: "scripts/test-x.ts" },
    { req: "REQ-900", slug: "beta", testName: "T900: beta path", file: "scripts/test-x.ts" },
  ];
  const result = auditBranchCoverage({ currentSpec: spec, baseSpec: spec, tags, baseline });
  if (result.findings.length !== 0) throw new Error(`expected hash-matched baseline to pass: ${JSON.stringify(result.findings)}`);
});

test("branch coverage: a body hash differing from the baseline fails even when base ref equals HEAD", () => {
  const body = "The server SHALL accept `alpha` or `beta`. _Check:_ T900.";
  const spec = `**REQ-900 — Branch fixture.** ${body}`;
  const staleHash = reqBodyHash("An older body text.");
  const baseline: BranchCoverageBaseline = {
    version: 1,
    entries: {
      "REQ-900": [
        { slug: "alpha", reason: "old", bodyHash: staleHash },
        { slug: "beta", reason: "old", bodyHash: staleHash },
      ],
    },
  };
  const tags: BranchTag[] = [
    { req: "REQ-900", slug: "alpha", testName: "T900: alpha path", file: "scripts/test-x.ts" },
    { req: "REQ-900", slug: "beta", testName: "T900: beta path", file: "scripts/test-x.ts" },
  ];
  const result = auditBranchCoverage({ currentSpec: spec, baseSpec: spec, tags, baseline });
  if (!result.findings.some((finding) => /body hash|hash mismatch/i.test(finding))) {
    throw new Error(`expected a body-hash finding: ${JSON.stringify(result.findings)}`);
  }
});

test("branch coverage: a legacy baseline entry without a body hash fails", () => {
  const body = "The server SHALL accept `alpha` or `beta`. _Check:_ T900.";
  const spec = `**REQ-900 — Branch fixture.** ${body}`;
  const baseline = {
    version: 1,
    entries: {
      "REQ-900": [
        { slug: "alpha", reason: "old" },
        { slug: "beta", reason: "old" },
      ],
    },
  } as unknown as BranchCoverageBaseline;
  const tags: BranchTag[] = [
    { req: "REQ-900", slug: "alpha", testName: "T900: alpha path", file: "scripts/test-x.ts" },
    { req: "REQ-900", slug: "beta", testName: "T900: beta path", file: "scripts/test-x.ts" },
  ];
  const result = auditBranchCoverage({ currentSpec: spec, baseSpec: spec, tags, baseline });
  if (!result.findings.some((finding) => /no body hash|missing body hash/i.test(finding))) {
    throw new Error(`expected missing body-hash finding: ${JSON.stringify(result.findings)}`);
  }
});

test("branch coverage: a stale baseline entry fails", () => {
  const body = "The server SHALL accept `alpha` or `beta`. _Check:_ T900.";
  const spec = `**REQ-900 — Branch fixture.** ${body}`;
  const result = auditBranchCoverage({
    currentSpec: spec,
    baseSpec: spec,
    tags: [],
    baseline: { version: 1, entries: { "REQ-900": [{ slug: "gone-branch", reason: "old", bodyHash: reqBodyHash(body) }] } },
  });
  if (!result.findings.some((finding) => finding.includes("stale") && finding.includes("gone-branch"))) {
    throw new Error(`expected stale baseline finding: ${JSON.stringify(result.findings)}`);
  }
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
process.exit(0);
