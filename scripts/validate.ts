#!/usr/bin/env npx tsx
/**
 * validate.ts — cross-reference checker for the assembled spec. [gate]
 *
 * Runs REQ integrity, shape, spec-violation, ambiguity, cross-reference,
 * assumption, coupling, phase-map, and implementation-coverage audits in one
 * pass. Exit codes: 0 = pass, 1 = one or more error-class findings.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { execFileSync } from "node:child_process";
import {
  readSpec,
  extractReqBodies,
  extractReqHeaders,
  findDuplicateReqIds,
  extractReqBodiesWithSentences,
  extractTerminology,
  extractNarrativeProse,
  extractReferenceProse,
  splitSentences,
  type ReqBodyEntry,
} from "./lib/parse-spec.js";
import {
  checkReqIdGrammar,
  checkEmptyReqBodies,
  checkTruncatedReqBodies,
  checkDecisionsCitations,
  checkPropertyGroupCount,
  checkBuildPhaseMapCounts,
  checkFamilyCheckCoverage,
  checkReqProceduralContent,
  checkReqDefaultClauses,
  checkReqWorkedExamples,
  checkReqThresholds,
  checkBaseCapabilityDefaults,
  checkNewBucketB,
  checkReqSentenceCount,
  checkIndependentVerificationCoverage,
  checkLicenseSourceParity,
  checkHarnessTitleIds,
  checkHarnessCommentIds,
  CHECK_MARKERS,
  extractCheckCitations,
  checkReqEvidenceLinkage,
  checkEvidenceRecordContract,
  diffLinkageBaseline,
  baselinedBucketCFindings,
  LINKAGE_CLASSES,
  type LinkageBaselineEntry,
  labelsFromContent,
  unresolvedPatternRuleTokens,
  parseSurfaceRegistry,
  unresolvedArchetypeExamples,
  unresolvedCouplingTokens,
  unresolvedRegistryLifecycle,
  extractSection,
} from "./lib/req-checks.js";
import { walkTsFiles as walkTsFilesRaw } from "./lib/walk.js";
import { computeSpecContentHash, readPhaseMapHash } from "./lib/phase-map-hash.js";
import { parseSubworkflowMap } from "./lib/subworkflow.js";
import { expandReqCitations } from "./lib/req-citations.js";
import { auditDefaults } from "./lib/config-defaults.js";
import { auditBranchCoverage, buildBranchBaseline, extractBranchTagBindings, type BranchCoverageBaseline } from "./lib/clause-coverage.js";

const __dirname = import.meta.dirname;

const sddStrict = process.argv.includes("--sdd-strict");
const quick = process.argv.includes("--quick");
const traceability = process.argv.includes("--traceability");

// ─── Utilities ──────────────────────────────────────────────────────────

function stripMarkdownFormatting(raw: string): string {
  let s = raw;
  s = s.replace(/`([^`]+)`/g, "$1");
  s = s.replace(/\*\*([^*]+)\*\*/g, "$1");
  s = s.replace(/\*([^*]+)\*/g, "$1");
  s = s.replace(/__([^_]+)__/g, "$1");
  s = s.replace(/_([^_]+)_/g, "$1");
  s = s.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
  return s.trim();
}

function parseColumnIndices(headerLine: string, requiredCols: string[]): Map<string, number> | string {
  const cols = headerLine.split("|").map((s) => s.trim()).filter((s) => s.length > 0);
  const map = new Map<string, number>();
  for (const name of requiredCols) {
    const idx = cols.indexOf(name);
    if (idx === -1) return `Column '${name}' not found in header: ${headerLine.trim()}`;
    map.set(name, idx);
  }
  return map;
}

// ─── REQ Index & Manifest ───────────────────────────────────────────────

function extractReqIndex(text: string): Map<string, string> {
  const reqs = new Map<string, string>();
  let inTable = false;
  let colMap: Map<string, number> | null = null;
  for (const line of text.split("\n")) {
    if (line.trim().startsWith("| REQ     | Title")) {
      inTable = true;
      const result = parseColumnIndices(line, ["REQ", "Title"]);
      if (typeof result === "string") { console.error(`ERROR: ${result}`); process.exit(1); }
      colMap = result;
      continue;
    }
    if (inTable) {
      if (line.trim().startsWith("| -------")) continue;
      const cells = line.split("|").map((s) => s.trim()).filter((_, i) => i > 0);
      if (colMap && cells.length >= Math.max(...colMap.values()) + 1) {
        const reqId = cells[colMap.get("REQ")!];
        const title = cells[colMap.get("Title")!];
        if (/^REQ-\d{3}[a-z0-9]*$/.test(reqId)) reqs.set(reqId, title);
      } else if (!line.trim().startsWith("|")) break;
    }
  }
  return reqs;
}

function extractTestIds(text: string): Set<string> {
  const tests = new Set<string>();
  let inTable = false;
  for (const line of text.split("\n")) {
    if (line.trim().startsWith("| #   | Test") || line.trim().startsWith("| #     | Type")) { inTable = true; continue; }
    if (inTable) {
      if (line.trim().startsWith("| ---")) continue;
      const m = line.match(/^\|\s*((?:T\d+[a-z0-9]*)(?:\s*,\s*(?:T\d+[a-z0-9]*))*)\s*\|/);
      if (m) { for (const tid of m[1].matchAll(/T\d+[a-z0-9]*/g)) tests.add(tid[0]); }
      else if (!line.trim().startsWith("| T")) break;
    }
  }
  return tests;
}

function extractHeadings(text: string): [number, string][] {
  const headings: [number, string][] = [];
  let inBlock = false;
  for (const line of text.split("\n")) {
    if (line.trim().startsWith("```")) { inBlock = !inBlock; continue; }
    if (inBlock) continue;
    const m = line.match(/^(#{1,4})\s+(.+)/);
    if (m) headings.push([m[1].length, stripMarkdownFormatting(m[2])]);
  }
  return headings;
}

function extractTocEntries(text: string): string[] {
  const entries: string[] = [];
  let inToc = false;
  for (const line of text.split("\n")) {
    if (line.trim() === "## Contents") { inToc = true; continue; }
    if (inToc) {
      if (line.trim().startsWith("##") && !line.trim().startsWith("###")) break;
      const m = line.match(/^\s*-\s*\[(.+?)\]\(/);
      if (m) entries.push(stripMarkdownFormatting(m[1]));
    }
  }
  return entries;
}

function findReqCitations(text: string): Set<string> {
  const appendixEStart = text.indexOf("## Appendix E:");
  const beforeApx = appendixEStart !== -1 ? text.slice(0, appendixEStart) : text;
  let afterApx = appendixEStart !== -1 ? text.slice(appendixEStart) : "";
  const manifestStart = afterApx.indexOf("| REQ     | Title");
  if (manifestStart !== -1) {
    const manifestEnd = afterApx.indexOf("\n\n", manifestStart);
    if (manifestEnd !== -1) afterApx = afterApx.slice(manifestEnd);
  }
  const combined = beforeApx + afterApx;
  return new Set(Array.from(combined.matchAll(/\b(REQ-\d{3}[a-z0-9]*)\b/g), (m) => m[1]));
}

function findTestCitations(text: string): Set<string> {
  const gatesStart = /^## 8\./m.exec(text)?.index ?? -1;
  const gatesEnd = /^## 9\./m.exec(text)?.index ?? -1;
  let combined: string;
  if (gatesStart !== -1 && gatesEnd !== -1) combined = text.slice(0, gatesStart) + text.slice(gatesEnd);
  else combined = text;
  const aptStart = combined.indexOf("## Appendix F:");
  const aptEnd = combined.indexOf("\n##", aptStart + 1);
  if (aptStart !== -1) combined = combined.slice(0, aptStart) + (aptEnd !== -1 ? combined.slice(aptEnd) : "");
  return new Set(Array.from(combined.matchAll(/\b(T\d+[a-z0-9]*)\b/g), (m) => m[1]));
}

// ─── REQ Block Integrity ────────────────────────────────────────────────

function checkReqBlocks(text: string): string[] {
  const issues: string[] = [];
  for (const { id, body } of extractReqBodies(text).values()) {
    // Only family-base REQs carry the _Check: trailer; sub-REQs (REQ-101a)
    // inherit their family's, which checkFamilyCheckCoverage validates.
    if (!/^REQ-\d{3}$/.test(id)) continue;
    if (!CHECK_MARKERS.some((m) => body.includes(m))) {
      issues.push(`${id}: missing Check: trailer`);
    }
  }
  return issues;
}

// ─── Spec Violations ────────────────────────────────────────────────────

function checkSpecViolations(text: string): string[] {
  const issues: string[] = [];
  for (const { id: reqId, body } of extractReqBodies(text).values()) {
    const limit = 800;
    if (body.length > limit) {
      issues.push(`${reqId}: body exceeds ${limit}-char limit (${body.length})`);
    }
    if (/\(string[,) ]|\(integer[,) ]|\(boolean[,) ]|\(float[,) ]|\(number[,) ]/.test(body)) {
      issues.push(`${reqId}: contains parameter type annotations`);
    }
    if (/Default:\s/.test(body)) {
      issues.push(`${reqId}: contains 'Default:' clause — defaults are builder's domain`);
    }
    if (/\bdefault\s+\d[\d,]*\s*(?:bytes|seconds|minutes|entries|items|MB|KB|ms)\b/i.test(body)) {
      issues.push(`${reqId}: contains bare default value with unit`);
    }

    const enumerated = body.match(/`[^`]+`(,\s*`[^`]+`)*/g);
    if (enumerated) {
      for (const list of enumerated) {
        const count = (list.match(/`/g) || []).length / 2;
        if (count > 5) { issues.push(`${reqId}: enumerated ${count} tokens — catalog-as-requirement`); break; }
      }
    }
  }

  const lifecycleMatches = text.match(/survives connection restarts|persists across connections and is discarded/g);
  if (lifecycleMatches && lifecycleMatches.length > 3) {
    issues.push(`lifecycle pattern appears ${lifecycleMatches.length} times — consider consolidating`);
  }
  return issues;
}

// ─── REQ Shape Checks (SDD Strict) ─────────────────────────────────────

function checkReqShape(reqs: Map<string, ReqBodyEntry>): string[] {
  const issues: string[] = [];

  for (const [reqId, entry] of reqs) {
    const body = entry.body;

    if (entry.paragraphCount > 1) {
      issues.push(`${reqId}: spans ${entry.paragraphCount} paragraphs — split into sub-REQs`);
    }

    const tableInBody = body.split("\n").some((l) => !l.trim().startsWith("```") && l.trim().startsWith("|") && l.trim().endsWith("|"));
    if (tableInBody) {
      issues.push(`${reqId}: contains markdown table — move to appendix or §6`);
    }

    const bulletInBody = body.split("\n").some((l) => /^\s*-\s/.test(l) && !l.startsWith("```"));
    if (bulletInBody) {
      issues.push(`${reqId}: contains bullet list — move enumeration to appendix`);
    }

    const numberedInBody = body.split("\n").some((l) => /^\s*\d+\.\s/.test(l) && !l.startsWith("```"));
    if (numberedInBody) {
      issues.push(`${reqId}: contains numbered steps — move procedure to §6`);
    }

    const shallCount = (body.match(/\bSHALL\b/g) || []).length;
    if (shallCount > 12) {
      issues.push(`${reqId}: ${shallCount} SHALL clauses — almost certainly multi-contract`);
    } else if (shallCount > 8) {
      issues.push(`${reqId}: ${shallCount} SHALL clauses — review for splitting`);
    }
  }

  issues.push(...checkReqSentenceCount(reqs));

  return issues;
}

// ─── Ambiguity Scan (merged from scan-ambiguity.ts) ─────────────────────

interface Pattern {
  label: string;
  regex: RegExp;
}

function checkAmbiguity(reqBodies: Map<string, { id: string; body: string }>): string[] {
  const issues: string[] = [];

  const patterns: Pattern[] = [
    { label: "vague qualifier", regex: /\b(appropriate|suitable|reasonable|proper)(?:\s+level|\s+amount)?\b/gi },
    { label: "hedge word", regex: /\b(typically|generally|usually|normally|often)\b/gi },
    { label: "unbounded extension", regex: /\b(as needed|if necessary|when required)\b/gi },
    { label: "vague applicability", regex: /\b(as appropriate|where applicable|if applicable|where appropriate)\b/gi },
    { label: "open-ended list", regex: /\b(and the like|etc\.)\b/gi },
    { label: "should (ambiguous obligation)", regex: /\bshould\b/gi },
    { label: "or equivalent", regex: /\bor equivalent\b/gi },
    { label: "sufficiently", regex: /\bsufficiently\b/gi },
  ];

  for (const [reqId, { body }] of reqBodies) {
    for (const { label, regex } of patterns) {
      for (const m of body.matchAll(new RegExp(regex.source, regex.flags))) {
        const ctx = body.slice(Math.max(0, (m.index ?? 0) - 30), (m.index ?? 0) + (m[0]?.length ?? 0) + 30).replace(/\n/g, " ");
        issues.push(`${reqId} — ${label}: "${m[0]}" …${ctx}…`);
      }
    }
  }
  return issues;
}

// ─── Cross-Reference Audit (merged from check-cross-refs.ts) ────────────

function parseManifest(text: string): Set<string> {
  const manifest = new Set<string>();
  const startIdx = text.indexOf("## Appendix E: Requirements Manifest");
  if (startIdx < 0) return manifest;
  const rest = text.slice(startIdx);
  const endMatch = rest.slice("## Appendix E: Requirements Manifest".length).match(/\n##\s/);
  const section = endMatch ? rest.slice(0, rest.indexOf(endMatch[0])) : rest;
  for (const line of section.split("\n")) {
    const m = line.match(/^\|\s*(REQ-\d{3}[a-z0-9]*)\b/);
    if (m) manifest.add(m[1]);
  }
  return manifest;
}

function sectionNameForReq(reqId: string, text: string): string {
  const sections = text.match(/^### (?:5\.\d+ .+|6\.\d+ .+|10\.\d+ .+|11\.\d+ .+)$/gm) || [];
  const reqIdx = text.indexOf(`**${reqId}`);
  if (reqIdx < 0) return "unknown";
  let nearest = "unknown";
  let minDist = Infinity;
  for (const sec of sections) {
    const idx = text.indexOf(sec);
    if (idx < reqIdx && reqIdx - idx < minDist) {
      minDist = reqIdx - idx;
      nearest = sec.replace(/^### /, "");
    }
  }
  return nearest;
}

function checkCrossRefs(text: string): string[] {
  const issues: string[] = [];
  const manifest = parseManifest(text);
  const defined = new Set(extractReqBodies(text).keys());

  const allReqs = new Set([...manifest, ...defined]);
  const citedRe = /\bREQ-(\d{3}[a-z0-9]*)\b/g;
  const allReqsSorted = [...allReqs].sort();
  function hasSubReq(prefix: string): boolean {
    return allReqsSorted.some((r) => r.startsWith(prefix) && r !== prefix);
  }
  for (const cm of text.matchAll(citedRe)) {
    const r = cm[0];
    if (!allReqs.has(r) && !hasSubReq(r) && !cm[1].startsWith("0")) {
      issues.push(`dangling citation: ${r} at position ${cm.index} — not in manifest or REQ headers`);
    }
  }

  for (const r of manifest) {
    if (!defined.has(r)) {
      issues.push(`orphan REQ: ${r} in Appendix E manifest but no REQ header found`);
    }
  }
  return issues;
}

// ─── Evidence-Home Parity ───────────────────────────────────────────────

function checkEvidenceHomes(text: string): string[] {
  const issues: string[] = [];
  const sec8 = text.match(/## 8\. Verification Workflows[\s\S]*?(?=## 9\.)/)?.[0] ?? "";
  const gateRe = /^\|\s*(G\d+[ab]?)\s+\|/gm;
  const gates = new Set<string>();
  for (const g of sec8.matchAll(gateRe)) gates.add(g[1]);

  const sec9 = text.match(/## 9\. Artifacts and Handoff[\s\S]*?(?=## 10\.)/)?.[0] ?? "";
  const evidenceRe = /evidence-g(\d+[ab]?)/g;
  const homes = new Set<string>();
  for (const e of sec9.matchAll(evidenceRe)) homes.add(e[1]);

  for (const gate of gates) {
    if (gate === "G7") {
      if (!/narrative_coherence/.test(sec9)) {
        issues.push("G7 has no declared evidence home in §9 (narrative_coherence attestation per REQ-346)");
      }
      continue;
    }
    const suffix = gate.replace(/^G/, "").toLowerCase();
    if (!homes.has(suffix)) {
      issues.push(`${gate} has no declared evidence home in §9 (missing @section evidence-${suffix})`);
    }
  }
  return issues;
}

// ─── Acceptance-Criterion Assertability ─────────────────────────────────
// (Rejected — the assertion-verb heuristic fired ~86 false positives against
// legitimate descriptive acceptance criteria; not reliable enough to ship.)

// ─── Assumption Audit (merged from audit-assumptions.ts) ────────────────

function checkAssumptions(text: string): string[] {
  const issues: string[] = [];

  const arxiv = text.match(/\(arXiv:\d{4}\.\d{4,5}\)|\(arXiv:\d{4}\.\d{4,5}\)/g);
  if (arxiv) {
    for (const c of arxiv) issues.push(`unverifiable citation: ${c}`);
  }

  const magicPatterns: { pattern: RegExp; label: string }[] = [
    { pattern: /(?<![.\d])(10|5|3)\s+(mechanical|extracts?|chunks?|sections?)\b/i, label: "chunk/attempt count" },
    { pattern: /(cold start|startup).*≤\s*(\d+)\s*seconds/i, label: "startup threshold" },
    { pattern: /\b(200|1000)\s*(indexed|mechanical|sections|items)/i, label: "indexed-item threshold" },
  ];
  for (const { pattern, label } of magicPatterns) {
    const matches = text.matchAll(new RegExp(pattern.source, "gi"));
    for (const m of matches) {
      if (m.index === undefined) continue;
      // Skip table rows — test-catalogue descriptions and metric tables are not
      // untracked prose assumptions (mirrors the absolute-language table skip).
      const lStart = text.lastIndexOf("\n", m.index) + 1;
      const lEnd = text.indexOf("\n", m.index);
      const l = text.slice(lStart, lEnd === -1 ? text.length : lEnd).trimStart();
      if (l.startsWith("|")) continue;
      const ctx = text.slice(Math.max(0, m.index - 40), m.index + (m[0]?.length ?? 0) + 40).replace(/\n/g, " ");
      if (!/because|rationale|basis|empirical|measured|calibrated/i.test(ctx)) {
        issues.push(`magic number (${label}): "${m[0]}" near: …${ctx}…`);
      }
    }
  }

  const absPattern = /\b(must always|can never|the only|without exception)\b/gi;
  const lines = text.split("\n");
  let inReq = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/\*\*REQ-\d{3}/.test(line)) inReq = true;
    if (inReq && /[*_]Check:[*_]/.test(line)) inReq = false;
    if (inReq) continue;
    if (line.includes("`") || line.startsWith("|") || line.startsWith("#") || line.startsWith(">") || line.startsWith("- ")) continue;
    const absMatch = line.match(absPattern);
    if (absMatch) issues.push(`absolute language — "${absMatch[0]}" on line ${i + 1}`);
  }

  const unqualified = text.matchAll(/(?<!Light|Standard|Heavy|Huge|tiered\s)≥\s*(80|90)\%/g);
  for (const m of unqualified) {
    if (m.index === undefined) continue;
    // Skip thresholds in table cells — they are structured gate-definition
    // rows (Appendix G/H metrics tables), not untracked prose assumptions.
    const lineStart = text.lastIndexOf("\n", m.index) + 1;
    const lineEnd = text.indexOf("\n", m.index);
    const line = text.slice(lineStart, lineEnd === -1 ? text.length : lineEnd).trimStart();
    if (line.startsWith("|")) continue;
    const ctx = text.slice(Math.max(0, m.index - 80), m.index + 40).replace(/\n/g, " ");
    if (!/tier|complexity|gate|threshold|normative|REQ-100|Light|Standard|Heavy|Huge/i.test(ctx)) {
      issues.push(`untiered threshold: "≥ ${m[1]}%" — context: …${ctx}…`);
    }
  }

  return issues;
}

// ─── Proofreading: Consolidated ──────────────────────────────────────────

interface ProofreadingIssues {
  passive: string[];
  modal: string[];
  xref: string[];
  doubleNeg: string[];
  sentLen: string[];
  condStack: string[];
  emptySec: string[];
  pronoun: string[];
  termDrift: string[];
  readability: string[];
  proseReadability: string[];
  referenceProse: string[];
  referenceSentLen: string[];
  referenceCondStack: string[];
}

function emptyIssues(): ProofreadingIssues {
  return { passive: [], modal: [], xref: [], doubleNeg: [], sentLen: [], condStack: [], emptySec: [], pronoun: [], termDrift: [], readability: [], proseReadability: [], referenceProse: [], referenceSentLen: [], referenceCondStack: [] };
}

function fleschKincaidGrade(words: string[], sentences: string[]): number {
  if (words.length === 0 || sentences.length === 0) return 0;
  const syllables = words.reduce((sum, w) => sum + countSyllables(w), 0);
  return 0.39 * (words.length / sentences.length) + 11.8 * (syllables / words.length) - 15.59;
}

function consolidateProofreading(text: string, reqs: Map<string, ReqBodyEntry>, terms: { term: string; canonical: string }[]): ProofreadingIssues {
  const issues = emptyIssues();

  // ── Cross-reference format (text-level) ──
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith("```") || line.startsWith("|") || line.startsWith("#")) continue;
    if (/req\s+\d{3}/i.test(line) && !/REQ-\d{3}/.test(line)) {
      issues.xref.push(`line ${i + 1}: non-canonical REQ reference — use "REQ-NNN"`);
    }
    if (/section\s+\d/i.test(line) && !/^##\s/.test(line) && !/^\s*-/.test(line)) {
      issues.xref.push(`line ${i + 1}: non-canonical section reference — use "§N"`);
    }
  }

  // ── Empty sections (text-level) ──
  let lastHeading = "";
  let lastHeadingLine = 0;
  let lastHeadingLevel = 0;
  let nonBlankLines = 0;
  let hruleSinceHeading = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith("```")) {
      // A fenced code block is content (fixture payloads, YAML/JSON examples).
      nonBlankLines++;
      while (i + 1 < lines.length && !lines[++i].startsWith("```"));
      continue;
    }
    const hMatch = /^(#{2,4})\s+/.exec(line);
    if (hMatch && !line.includes("Contents")) {
      if (lastHeading && nonBlankLines === 0) {
        // A heading whose first child is a deeper subheading is a structural
        // container ("6. The Build Process" before "6.1"); a heading closed by
        // a "---" divider ("End of requirements" before "6. The Build Process")
        // is a section terminator, not an empty section.
        const curLevel = hMatch[1].length;
        if (curLevel <= lastHeadingLevel && !hruleSinceHeading) {
          issues.emptySec.push(`empty section: line ${lastHeadingLine} "${lastHeading}" — no prose content`);
        }
      }
      lastHeading = line.trim().replace(/^#+\s*/, "");
      lastHeadingLine = i + 1;
      lastHeadingLevel = hMatch[1].length;
      nonBlankLines = 0;
      hruleSinceHeading = false;
      continue;
    }
    if (line.trim().length > 0 && line.trim().startsWith("---")) {
      hruleSinceHeading = true;
      continue;
    }
    if (line.trim().length > 0) nonBlankLines++;
  }

  // ── Per-REQ checks (single loop) ──
  const passiveRe = /\b(is|are|was|were|been|being)\s+(\w+(?:ed|en|t)|built|made|found|known|seen|taken|given)\b/i;
  const dnRe = /\b(not\s+fail|not\s+omit|never\s+not|not\s+absent|not\s+missing)\b/gi;
  const initialPronounRe = /^(It|This|That|These|Those)\s/i;
  const pronounDensityRe = /\b(it|they|them|this|that|these|those)\b/gi;
  const termSet = new Set(terms.map((t) => t.term.toLowerCase()));

  for (const [reqId, entry] of reqs) {
    const body = entry.body;
    const sentences = entry.sentences;
    if (sentences.length === 0) continue;
    const words = body.split(/\s+/).filter((w) => w.length > 0);

    // Passive voice
    let passiveCount = 0;
    for (const s of sentences) { if (passiveRe.test(s)) passiveCount++; }
    const passivePct = passiveCount / sentences.length;
    if (passivePct > 0.4) issues.passive.push(`${reqId}: ${passiveCount}/${sentences.length} sentences passive (${Math.round(passivePct * 100)}%)`);

    // Modal drift
    const mustMatch = body.match(/\bmust\b/gi);
    const willMatch = body.match(/\bwill\b/gi);
    const shouldMatch = body.match(/\bshould\b/gi);
    if ((mustMatch || willMatch || shouldMatch) && /\bSHALL\b/.test(body)) {
      const parts: string[] = [];
      if (mustMatch) parts.push(`"must" (${mustMatch.length})`);
      if (willMatch) parts.push(`"will" (${willMatch.length})`);
      if (shouldMatch) parts.push(`"should" (${shouldMatch.length})`);
      issues.modal.push(`${reqId}: ${parts.join(", ")} alongside SHALL — consider standardizing to SHALL`);
    }

    // Double negatives
    const dnMatch = body.match(dnRe);
    if (dnMatch) issues.doubleNeg.push(`${reqId}: double negative "${dnMatch[0]}" — simplify`);

    // Sentence length
    const wordCounts = sentences.map((s) => s.split(/\s+/).filter((w) => w.length > 0).length);
    const veryLong = wordCounts.filter((w) => w > 45);
    const allLong = wordCounts.every((w) => w > 30);
    if (veryLong.length > 0) {
      issues.sentLen.push(`${reqId}: ${veryLong.length} sentence(s) exceed 45 words (max ${Math.max(...wordCounts)})`);
    } else if (allLong && wordCounts.length > 1) {
      issues.sentLen.push(`${reqId}: all ${wordCounts.length} sentences >30 words — monotonous density`);
    }

    // Condition stacking
    for (const s of sentences) {
      const conjunctions = (s.match(/\b(and|or)\b/gi) || []).length;
      const conditionals = (s.match(/\b(if|when|while|unless)\b/gi) || []).length;
      if (conjunctions > 3 || conditionals > 2) {
        issues.condStack.push(`${reqId}: sentence with ${conjunctions} conjunctions, ${conditionals} conditionals — multiple contracts`);
        break;
      }
    }

    // Pronoun ambiguity
    for (const s of sentences) {
      if (initialPronounRe.test(s)) {
        issues.pronoun.push(`${reqId}: sentence starts with ambiguous pronoun "${s.slice(0, 30)}…"`);
        break;
      }
      const sWords = s.split(/\s+/).filter((w) => w.length > 0);
      const pronounCount = (s.match(pronounDensityRe) || []).length;
      if (sWords.length > 0 && pronounCount / sWords.length > 0.2) {
        issues.pronoun.push(`${reqId}: pronoun density ${Math.round(pronounCount / sWords.length * 100)}% — ambiguous referents`);
        break;
      }
    }

    // Term drift
    for (const w of words) {
      const clean = w.replace(/[`*_,.()]/g, "").toLowerCase();
      if (termSet.has(clean) && w !== w.toLowerCase() && w.includes("_")) {
        const canonical = terms.find((t) => t.term.toLowerCase() === clean)?.canonical;
        if (canonical && w !== canonical) {
          issues.termDrift.push(`${reqId}: term "${w}" drifts from canonical "${canonical}"`);
          break;
        }
      }
    }

    // Readability (Flesch-Kincaid) — prose only. Strip backtick code
    // identifiers so mandated technical tokens (`assumption_audit`,
    // `[NOT_FOUND]`) do not inflate a prose-quality heuristic. Ceiling
    // 18 (graduate-level) — a normative build spec legitimately reads at
    // this level; a lower bar would press the editor to degrade mandated
    // technical vocabulary to satisfy a prose heuristic.
    const proseWords = body.replace(/`[^`]+`/g, " ").split(/\s+/).filter((w) => w.length > 0);
    if (proseWords.length > 0) {
      const grade = fleschKincaidGrade(proseWords, sentences);
      if (grade > 18) issues.readability.push(`${reqId}: Flesch-Kincaid grade ${grade.toFixed(1)} — exceeds grade 18`);
    }
  }

  // ── Narrative prose readability (text-level) ──
  for (const p of extractNarrativeProse(text)) {
    const words = p.paragraph.replace(/`[^`]+`/g, " ").split(/\s+/).filter((w) => w.length > 0);
    const sentences = splitSentences(p.paragraph);
    if (words.length === 0 || sentences.length === 0) continue;
    const grade = fleschKincaidGrade(words, sentences);
    if (grade > 12) issues.proseReadability.push(`${p.section} (line ${p.line}): Flesch-Kincaid grade ${grade.toFixed(1)} — exceeds grade 12`);
  }

  // ── Reference prose readability (appendices, §5 preamble, §6–§11) ──
  // Widens proofreading beyond the §0–§4 narrative range and REQ bodies.
  // Uses the normative-build ceiling (grade 18), matching REQ bodies; the
  // stricter grade-12 bar applies only to the §0–§4 reading-guide narrative.
  // Sentence length and condition stacking are structural clarity signals and
  // apply here too; passive voice is not flagged in descriptive reference prose.
  for (const p of extractReferenceProse(text)) {
    const words = p.paragraph.replace(/`[^`]+`/g, " ").split(/\s+/).filter((w) => w.length > 0);
    const sentences = splitSentences(p.paragraph);
    if (words.length === 0 || sentences.length === 0) continue;
    const grade = fleschKincaidGrade(words, sentences);
    if (grade > 18) issues.referenceProse.push(`${p.section} (line ${p.line}): Flesch-Kincaid grade ${grade.toFixed(1)} — exceeds grade 18`);
    const wordCounts = sentences.map((s) => s.split(/\s+/).filter((w) => w.length > 0).length);
    const veryLong = wordCounts.filter((w) => w > 45);
    if (veryLong.length > 0) {
      issues.referenceSentLen.push(`${p.section} (line ${p.line}): ${veryLong.length} sentence(s) exceed 45 words (max ${Math.max(...wordCounts)})`);
    }
    for (const s of sentences) {
      const conjunctions = (s.match(/\b(and|or)\b/gi) || []).length;
      const conditionals = (s.match(/\b(if|when|while|unless)\b/gi) || []).length;
      if (conjunctions > 3 || conditionals > 2) {
        issues.referenceCondStack.push(`${p.section} (line ${p.line}): sentence with ${conjunctions} conjunctions, ${conditionals} conditionals`);
        break;
      }
    }
  }

  return issues;
}

function countSyllables(word: string): number {
  word = word.toLowerCase().replace(/[^a-z]/g, "");
  if (word.length <= 3) return 1;
  const groups = word.match(/[aeiouy]+/g) || [];
  let count = groups.length;
  if (word.endsWith("e") && count > 1) count--;
  return Math.max(1, count);
}

// ─── Separators & Structural ────────────────────────────────────────────

function checkSeparators(text: string): string[] {
  const issues: string[] = [];
  let inBlock = false;
  let pastAppendices = false;
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim().startsWith("```")) { inBlock = !inBlock; continue; }
    if (inBlock) continue;
    if (/^#\s+Appendices/.test(line)) { pastAppendices = true; continue; }
    if (pastAppendices) continue;
    if (/^#{2}\s+Contents/.test(line)) continue;
    if (/^#{1,4}\s+/.test(line) && i > 0) {
      let prev = i - 1;
      while (prev >= 0 && !lines[prev].trim()) prev--;
      if (prev >= 0 && lines[prev].trim() !== "---") {
        if (line.startsWith("## ")) issues.push(`Line ${i + 1}: heading '${line.trim()}' not preceded by ---`);
      }
    }
  }
  return issues;
}

function checkSpecVersionFormat(text: string): string[] {
  const issues: string[] = [];
  let inTable = false;
  let reqColIdx: number | null = null;
  let specColIdx: number | null = null;
  for (const line of text.split("\n")) {
    if (line.trim().startsWith("| REQ     | Title")) {
      inTable = true;
      const result = parseColumnIndices(line, ["REQ", "Spec version"]);
      if (typeof result === "string") { console.error(`ERROR: ${result}`); process.exit(1); }
      reqColIdx = result.get("REQ")!;
      specColIdx = result.get("Spec version")!;
      continue;
    }
    if (inTable) {
      if (line.trim().startsWith("| -------")) continue;
      const cells = line.split("|").map((s) => s.trim()).filter((_, i) => i > 0);
      if (reqColIdx !== null && specColIdx !== null && cells.length > specColIdx) {
        const reqId = cells[reqColIdx];
        const version = cells[specColIdx];
        if (/^REQ-\d{3}$/.test(reqId) && (version === "\u2014" || version === "(today)")) {
          issues.push(`${reqId}: Spec version not populated`);
        }
      } else if (!line.trim().startsWith("|")) break;
    }
  }
  return issues;
}

function checkAppendixRange(text: string): string[] {
  const issues: string[] = [];
  const appendixHeadings = [...text.matchAll(/^## Appendix ([A-Z]):/gm)];
  if (appendixHeadings.length === 0) return issues;
  const highestLetter = appendixHeadings.map((h) => h[1]).sort().pop()!;
  let inBlock = false;
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim().startsWith("```")) { inBlock = !inBlock; continue; }
    if (inBlock) continue;
    if (/^## Appendix [A-Z]/.test(line.trim())) continue;
    if (/- \[Appendix [A-Z]/.test(line.trim())) continue;
    const match = line.match(/Appendices\s+([A-Z])–([A-Z])\b/);
    if (match && match[2] !== highestLetter) {
      issues.push(`Line ${i + 1}: stale appendix range "${match[0]}" — actual highest is "Appendix ${highestLetter}"`);
    }
  }
  return issues;
}

function checkStaleCounts(text: string): string[] {
  const issues: string[] = [];
  const words = "one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve";
  const nouns = "metric|phase|step|category|domain|subsection|workflow|property|group|verification";
  const re = new RegExp(`\\b(${words})\\s+(${nouns})s?\\s+in\\s+(§\\d|Section\\s+\\d|Appendix\\s+[A-Z])`, "gi");
  let inBlock = false;
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim().startsWith("```")) { inBlock = !inBlock; continue; }
    if (inBlock) continue;
    for (const m of line.matchAll(re)) {
      issues.push(`Line ${i + 1}: hardcoded count "${m[0]}" — verify actual count`);
    }
  }
  return issues;
}

function checkStaleGateReferences(text: string): string[] {
  const issues: string[] = [];
  const workflowsStart = text.indexOf("## 8. Verification Workflows");
  if (workflowsStart === -1) return issues;
  const workflowsEnd = text.indexOf("\n## ", workflowsStart + 1);
  const workflowsSection = text.slice(workflowsStart, workflowsEnd !== -1 ? workflowsEnd : undefined);
  const canonicalWorkflows = new Set<string>();
  const workflowRe = /\|\s*(G\d+[a-z0-9]*)\s*\|/g;
  for (const tableMatch of workflowsSection.matchAll(workflowRe)) canonicalWorkflows.add(tableMatch[1]);

  const lines = text.split("\n");
  let inBlock = false;
  let skip = false;
  let staleCount = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim().startsWith("```")) { inBlock = !inBlock; continue; }
    if (inBlock) continue;
    if (skip) { if (/^##\s/.test(line)) skip = false; continue; }
    if (line.trim() === "## 8. Verification Workflows") { skip = true; continue; }

    for (const gm of line.matchAll(/Gate\s+(\d+[a-z0-9]*)\b/gi)) {
      const gateId = "G" + gm[1].toUpperCase();
      if (!canonicalWorkflows.has(gateId)) {
        if (staleCount === 0) issues.push("Stale verification workflow references found:");
        issues.push(`  - Line ${i + 1}: "${gm[0]}" — no matching workflow in §8`);
        staleCount++;
      }
    }
  }
  return issues;
}

function reportSectionCounts(text: string): void {
  const counts = new Map<string, number>();
  let currentSection = "";
  for (const line of text.split("\n")) {
    const h = line.match(/^### (5\.\d+) /);
    if (h) { currentSection = h[1]; continue; }
    if (line.match(/^(## |---$)/)) { currentSection = ""; continue; }
    if (line.match(/^### /)) { currentSection = ""; continue; }
    if (currentSection && line.match(/^\*\*REQ-\d{3}/)) {
      counts.set(currentSection, (counts.get(currentSection) || 0) + 1);
    }
  }
  if (counts.size === 0) return;
  const summary = [...counts.keys()].sort().map((s) => `${s}=${counts.get(s)}`).join(", ");
  console.log(`Section REQ counts: ${summary}`);
}

// ─── Traceability & Coverage ────────────────────────────────────────────

function generateTraceability(text: string, reqIndex: Map<string, string>): void {
  const reqs = [...reqIndex.keys()].sort();
  const testIds = extractTestIds(text);

  console.log("\n=== TRACEABILITY MATRIX ===\n");

  const reqTests = new Map<string, Set<string>>();
  for (const reqId of reqs) reqTests.set(reqId, new Set());

  for (const [tid] of testIds) {
    for (const reqId of reqs) {
      if (text.includes(reqId) && text.includes(tid)) {
        const reqBody = text.substring(text.indexOf(`**${reqId}`), text.indexOf(`**${reqId}`) + 500);
        if (reqBody.includes(tid)) reqTests.get(reqId)!.add(tid);
      }
    }
  }

  const reqsWithoutTests: string[] = [];
  for (const reqId of reqs) {
    const re = new RegExp(`\\*\\*${reqId.replace(/[a-z]$/, "")}[a-z0-9]*\\s+—\\s+(.+?)\\.\\*\\*`);
    const m = text.match(re);
    const title = m ? m[1] : "";
    const checkMatch = text.slice(text.indexOf(`**${reqId}`), text.indexOf(`**${reqId}`) + 2000).match(/[*_]Check:[*_]\s*(.+)/);
    const checks = checkMatch ? checkMatch[1].trim() : "none";
    if (checks === "none") reqsWithoutTests.push(`${reqId} (${title})`);
  }

  if (reqsWithoutTests.length > 0) {
    console.log(`REQs with no Check: citations (${reqsWithoutTests.length}):`);
    for (const r of reqsWithoutTests) console.log(`  - ${r}`);
  } else {
    console.log("PASS: All REQs have at least one Check: citation");
  }
  console.log("");

  const testReqCount = new Map<string, number>();
  for (const tid of testIds) testReqCount.set(tid, 0);
  for (const [_reqId, tests] of reqTests) {
    for (const tid of tests) testReqCount.set(tid, (testReqCount.get(tid) || 0) + 1);
  }
  const uncitedTestsList = [...testReqCount.entries()].filter(([_, count]) => count === 0).map(([tid]) => tid).sort();
  if (uncitedTestsList.length > 0) {
    console.log(`Test IDs not cited in any REQ body (${uncitedTestsList.length}):`);
    for (const tid of uncitedTestsList) console.log(`  - ${tid}`);
  } else {
    console.log("PASS: All test IDs are cited in at least one REQ body");
  }
  console.log("");

  const gateNames = ["Gate 0", "Gate 1", "Gate 2", "Gate 2b", "Gate 3", "Gate 4", "Gate 5"];
  const gateSections: { name: string; start: number; end: number }[] = [];
  for (const gate of gateNames) {
    const startIdx = text.indexOf(`**${gate}`);
    if (startIdx !== -1) {
      const endIdx = text.indexOf("\n**Gate", startIdx + 1);
      const effectiveEnd = endIdx !== -1 ? endIdx : text.indexOf("\n---", startIdx);
      gateSections.push({ name: gate, start: startIdx, end: effectiveEnd !== -1 ? effectiveEnd : text.length });
    }
  }

  console.log("Gate → REQ coverage:");
  for (const { name, start, end } of gateSections) {
    const covered = new Set(reqs.filter((reqId) => text.slice(start, end).includes(reqId)));
    console.log(`  ${name}: ${covered.size} REQs — ${[...covered].sort().join(", ")}`);
  }
  console.log("");

  const fmTags = [1, 2, 3, 4, 5, 6, 7, 8];
  console.log("Failure mode → preventive REQ count:");
  for (const fm of fmTags) {
    const pattern = new RegExp(`\\(F${fm}\\)`);
    const coveredReqs = reqs.filter((reqId) =>
      pattern.test(text.slice(text.indexOf(`**${reqId}`), text.indexOf(`**${reqId}`) + 2000))
    );
    console.log(`  F${fm}: ${coveredReqs.length} REQs`);
  }
  console.log("\n=== END TRACEABILITY MATRIX ===\n");
}

function checkCoverageCompleteness(text: string): string[] {
  const issues: string[] = [];
  const stateTiers = ["Roster", "Novel", "Connection", "NPC", "Scene", "Countdown", "Lore", "Enrichment", "Adventure"];
  for (const tier of stateTiers) {
    const inStateTable = text.match(new RegExp(`\\|\\s*${tier}\\s*\\|`));
    if (inStateTable) {
      const hasPersistenceReq = text.includes("REQ-092") || text.includes("REQ-055");
      const hasFilteringReq = text.includes("REQ-032");
      if (!hasPersistenceReq && tier !== "Connection") issues.push(`State tier '${tier}' — no persistence REQ citation found nearby`);
      if (!hasFilteringReq && tier !== "Connection") issues.push(`State tier '${tier}' — no hat-filtering REQ citation found nearby`);
    }
  }
  return issues;
}

function checkPatternBufferCoverageMap(text: string, reqIndex: Map<string, string>): string[] {
  const issues: string[] = [];
  const coverageStart = text.indexOf("**REQ Pattern Buffer coverage map.**");
  if (coverageStart === -1) { issues.push("ERROR: REQ Pattern Buffer coverage map not found in §6.6"); return issues; }
  const coverageEnd = text.indexOf("**Fingerprint-driven Pattern Buffer scoping.**", coverageStart);
  if (coverageEnd === -1) { issues.push("ERROR: REQ Pattern Buffer coverage map table not found"); return issues; }
  const mapSection = text.slice(coverageStart, coverageEnd);
  const mapReqs = new Set<string>();
  for (const match of mapSection.matchAll(/\| REQ-(\d{3}[a-z0-9]*)\s*\|/g)) mapReqs.add("REQ-" + match[1]);
  if (mapReqs.size === 0) { issues.push("ERROR: REQ Pattern Buffer coverage map contains no REQ entries"); return issues; }

  const sectionMapStart = text.indexOf("| §       | Title");
  if (sectionMapStart === -1) { issues.push("ERROR: §5 section map not found"); return issues; }
  const sectionMapEnd = text.indexOf("\n### 5.1", sectionMapStart);
  if (sectionMapEnd === -1) { issues.push("ERROR: §5.1 heading not found after section map"); return issues; }
  const sectionMap = text.slice(sectionMapStart, sectionMapEnd);
  const coveredSections = ["5.5", "5.6", "5.7", "5.8", "5.10", "5.12", "5.13"];
  const familyIds = new Set<string>();
  for (const line of sectionMap.split("\n")) {
    for (const sec of coveredSections) {
      if (!line.includes(`| ${sec}`)) continue;
      for (const r of line.matchAll(/(\d{3})–(\d{3})/g)) {
        const lo = parseInt(r[1], 10);
        const hi = parseInt(r[2], 10);
        if (!Number.isNaN(lo) && !Number.isNaN(hi)) {
          for (let n = lo; n <= hi; n++) familyIds.add(String(n).padStart(3, "0"));
        }
      }
      for (const r of line.matchAll(/\b(\d{3})\b/g)) familyIds.add(r[1]);
    }
  }
  const familyCovered = (fam: string) =>
    [...mapReqs].some((k) => k === `REQ-${fam}` || (k.startsWith(`REQ-${fam}`) && k.length > `REQ-${fam}`.length));
  for (const fam of [...familyIds].sort()) {
    if (!familyCovered(fam)) issues.push(`ERROR: T538 — REQ-${fam} in a Pattern Buffer covered section but missing from the coverage map`);
  }
  const reqKeys = [...reqIndex.keys()];
  for (const r of [...mapReqs].sort()) {
    // A coverage-map ID may name a requirement family (e.g. REQ-040) whose
    // leaf sub-parts (REQ-040a–d) live in Appendix E. Accept the family form
    // when a longer sub-REQ exists with that prefix — the same prefix-fallback
    // applied to REQ citations elsewhere, so family-level coverage is valid.
    const defined = reqIndex.has(r) || (r.length < 9 && reqKeys.some((k) => k.startsWith(r) && k.length > r.length));
    if (!defined) issues.push(`WARNING: ${r} in Pattern Buffer coverage map but not in Appendix E`);
  }

  // Direction (b): every defined sub-workflow that does not merge into another
  // carries at least one map row transitively via its covered-section REQs;
  // no separate enumeration — merged stubs (S10/S11) and non-covered sections
  // (§5.3 lookups) are intentionally out of scope for the row requirement.
  if (familyIds.size === 0) issues.push("ERROR: Could not extract covered-section REQs from section map");
  return issues;
}

function checkSection52CoverageMap(text: string, reqIndex: Map<string, string>): string[] {
  const issues: string[] = [];
  const coverageStart = text.indexOf("#### §5.2 REQ coverage map");
  if (coverageStart === -1) { issues.push("ERROR: §5.2 REQ coverage map not found"); return issues; }
  const coverageEnd = text.indexOf("### 5.3", coverageStart);
  if (coverageEnd === -1) { issues.push("ERROR: T543 — §5.2 coverage map table terminator (§5.3) not found"); return issues; }
  const mapSection = text.slice(coverageStart, coverageEnd);
  const mapReqs = new Set<string>();
  for (const match of mapSection.matchAll(/\| REQ-(\d{3}[a-z0-9]*)\s*\|/g)) mapReqs.add("REQ-" + match[1]);
  if (mapReqs.size === 0) { issues.push("ERROR: T543 — §5.2 REQ coverage map contains no REQ entries"); return issues; }

  const sectionMapStart = text.indexOf("| §       | Title");
  if (sectionMapStart === -1) { issues.push("ERROR: §5 section map not found"); return issues; }
  const sectionMapEnd = text.indexOf("\n### 5.1", sectionMapStart);
  if (sectionMapEnd === -1) { issues.push("ERROR: §5.1 heading not found after section map"); return issues; }
  const sectionMap = text.slice(sectionMapStart, sectionMapEnd);
  const familyIds = new Set<string>();
  for (const line of sectionMap.split("\n")) {
    if (!line.includes("| 5.2 ")) continue;
    for (const r of line.matchAll(/(\d{3})–(\d{3})/g)) {
      const lo = parseInt(r[1], 10);
      const hi = parseInt(r[2], 10);
      if (!Number.isNaN(lo) && !Number.isNaN(hi)) {
        for (let n = lo; n <= hi; n++) familyIds.add(String(n).padStart(3, "0"));
      }
    }
    for (const r of line.matchAll(/\b(\d{3})\b/g)) familyIds.add(r[1]);
  }
  const familyCovered = (fam: string) =>
    [...mapReqs].some((k) => k === `REQ-${fam}` || (k.startsWith(`REQ-${fam}`) && k.length > `REQ-${fam}`.length));
  for (const fam of [...familyIds].sort()) {
    if (!familyCovered(fam)) issues.push(`ERROR: REQ-${fam} in §5.2 but missing from the §5.2 coverage map`);
  }
  const reqKeys = [...reqIndex.keys()];
  for (const r of [...mapReqs].sort()) {
    const defined = reqIndex.has(r) || (r.length < 9 && reqKeys.some((k) => k.startsWith(r) && k.length > r.length));
    if (!defined) issues.push(`WARNING: ${r} in §5.2 coverage map but not in Appendix E`);
  }
  if (familyIds.size === 0) issues.push("ERROR: Could not extract §5.2 REQs from section map");
  return issues;
}

function checkPatternBufferBlockingParity(text: string): string[] {
  const issues: string[] = [];
  const listStart = text.indexOf("1. **Tool surface sweep**");
  const listEnd = text.indexOf("**REQ-108a", listStart);
  const req141i = text.indexOf("**REQ-141i");
  const req141j = text.indexOf("**REQ-141j", req141i);
  if (listStart === -1 || listEnd === -1 || req141i === -1 || req141j === -1) {
    issues.push("ERROR: Could not locate §6.6 sub-workflow list or REQ-141i for blocking-parity check");
    return issues;
  }
  const proseBlocking = new Set<number>();
  for (const item of text.slice(listStart, listEnd).split(/(?=\n\d+\. \*\*)/)) {
    const m = item.match(/(\d+)\. \*\*/);
    if (!m) continue;
    if (/\(Blocking\.\)/.test(item)) proseBlocking.add(parseInt(m[1], 10));
  }
  const body = text.slice(req141i, req141j);
  const listM = body.match(/Failures in sub-workflows ([0-9][0-9, a-z]*) are blocking/);
  if (!listM) { issues.push("ERROR: Could not parse REQ-141i blocking list"); return issues; }
  const listBlocking = new Set<number>();
  for (const tok of listM[1].replace(/\s*and\s*/g, ",").split(",")) {
    const n = parseInt(tok.trim(), 10);
    if (!Number.isNaN(n)) listBlocking.add(n);
  }
  for (const n of [...proseBlocking].sort((a, b) => a - b)) {
    if (!listBlocking.has(n)) issues.push(`ERROR: T540 — S${n} is marked (Blocking.) in §6.6 prose but absent from the REQ-141i blocking list`);
  }
  for (const n of [...listBlocking].sort((a, b) => a - b)) {
    if (!proseBlocking.has(n)) issues.push(`ERROR: S${n} is in the REQ-141i blocking list but not marked (Blocking.) in §6.6 prose`);
  }
  return issues;
}

function checkCouplingCompleteness(text: string): string[] {
  const issues: string[] = [];
  const VALID_ARCHETYPES = new Set(["Temporal", "Entity-bearing", "Scene-anchored", "Knowledge-carrying", "Narrative-memory", "Spatial", "Relational", "Decision", "Guidance", "Session", "Ruleset Wisdom", "Mechanical"]);
  const CONTENT_SOURCE_MARKER = "[content source]";
  const NON_PROPERTY_MARKER = "[non-property]";

  const propsMatch = text.match(/\*\*Novel properties\.\*\*[\s\S]*?(?=\nDangers and non-entity)/);
  const propsText = propsMatch ? propsMatch[0] : "";
  if (!propsText) { issues.push("ERROR: §7.7 Novel properties table not found"); return issues; }

  const propLines = propsText.split("\n");
  const propGroups: { name: string; archetypes: string[] }[] = [];
  let inPropTable = false;
  for (const line of propLines) {
    if (line.includes("| Property |") && line.includes("Archetypes")) { inPropTable = true; continue; }
    if (inPropTable && line.startsWith("|") && line.includes("|")) {
      // REQ-374b — positional parse: keep empty cells so a missing archetype is
      // observable instead of shifting the GM-access cell into cols[1].
      const cols = line.split("|").map((s) => s.trim());
      while (cols.length > 0 && cols[0] === "") cols.shift();
      while (cols.length > 0 && cols[cols.length - 1] === "") cols.pop();
      const isSeparator = cols.length > 0 && (cols[0].startsWith("-") || cols[0] === "Property");
      if (!isSeparator && cols.length > 0 && cols.length < 4) {
        issues.push(`ERROR: T420 — §7.7 property row "${cols[0]}" does not carry four columns`);
      }
      if (cols.length >= 2) {
        const name = cols[0];
        const archetypeStr = cols[1];
        if (name && !name.startsWith("-") && name !== "Property") {
          let archetypes: string[];
          if (archetypeStr.includes(CONTENT_SOURCE_MARKER)) archetypes = [CONTENT_SOURCE_MARKER];
          else {
            archetypes = archetypeStr.split(",").map((s) => s.trim()).filter(Boolean);
            if (archetypes.length === 0) {
              issues.push(`ERROR: T420/T425 — property group "${name}" carries no archetype in §7.7`);
            }
            for (const a of archetypes) {
              if (!VALID_ARCHETYPES.has(a)) issues.push(`WARNING: Property "${name}" has unrecognized archetype "${a}"`);
            }
          }
          propGroups.push({ name, archetypes });
        }
      }
    }
    if (inPropTable && !line.startsWith("|")) break;
  }
  if (propGroups.length === 0) { issues.push("ERROR: No property groups found in §7.7 table"); return issues; }

  const registry = parseSurfaceRegistry(text);
  const registryArchetypes: Record<string, string[]> = Object.fromEntries(
    [...registry].map(([surface, entry]) => [surface, entry.archetypes]),
  );
  const resolveArchetypes = (token: string): string[] | null => {
    const t = token.trim();
    const group = propGroups.find((g) => g.name === t);
    if (group) return group.archetypes;
    const surface = registry.get(t);
    if (surface) return surface.archetypes;
    return null;
  };

  // T439 — the table's archetype vocabulary is the §7.7.0 twelve, plus the
  // content-source marker. A stray token or a missing archetype is a defect.
  const declaredArchetypes = new Set(
    propGroups.flatMap((g) => g.archetypes.filter((a) => a !== CONTENT_SOURCE_MARKER)),
  );
  const missingVocab = [...VALID_ARCHETYPES].filter((a) => !declaredArchetypes.has(a)).sort();
  const extraVocab = [...declaredArchetypes].filter((a) => !VALID_ARCHETYPES.has(a)).sort();
  if (missingVocab.length > 0 || extraVocab.length > 0) {
    issues.push(`ERROR: T439 — §7.7 property archetypes [${[...declaredArchetypes].sort().join(", ")}] differ from the §7.7.0 twelve-archetype vocabulary [${[...VALID_ARCHETYPES].sort().join(", ")}]`);
  }

  const couplingMatch = text.match(/##### 7\.7\.1a Active couplings[\s\S]*?(?=##### 7\.7\.1b Coupling curation)/);
  const couplingSection = couplingMatch ? couplingMatch[0] : "";
  const couplingPairs = new Set<string>();
  const couplingRows: { pair: string; patternRule: string }[] = [];
  if (couplingSection) {
    let inCouplingTable = false;
    for (const line of couplingSection.split("\n")) {
      if (line.includes("| Property pair |") && line.includes("Pattern Rule")) { inCouplingTable = true; continue; }
      if (inCouplingTable && line.startsWith("|") && line.includes("|")) {
        const cols = line.split("|").map((s) => s.trim()).filter(Boolean);
        if (cols.length >= 2) {
          const pair = cols[0];
          const patternRule = cols[1] || "";
          if (pair && !pair.startsWith("-") && pair !== "Property pair") {
            const normalized = pair.replace(/\s*[↔→]\s*/g, "→").replace(/\s+/g, " ").trim();
            couplingPairs.add(normalized);
            couplingRows.push({ pair: normalized, patternRule });
            if (patternRule && patternRule !== "—" && !/^P\d+/.test(patternRule)) {
              issues.push(`ERROR: Coupling row "${pair}" has invalid Pattern Rule "${patternRule}"`);
            }
          }
        }
      }
      if (inCouplingTable && !line.startsWith("|") && line.trim().length > 0) break;
    }
  }

  // T814/T815/T816 — the derived-chain predicates. T815 reports every unresolved
  // coupling token once; the archetype-mismatch loop below skips a null resolve so
  // the same defect is not reported twice.
  for (const issue of unresolvedArchetypeExamples(text)) issues.push(issue);
  for (const issue of unresolvedCouplingTokens(text)) issues.push(issue);
  for (const issue of unresolvedRegistryLifecycle(registry)) issues.push(issue);

  const patternMatch = text.match(/\*\*Coupling pattern rules\.\*\*[\s\S]*?(?=#### 7\.7\.1 Cross-property coupling)/);
  const patternSection = patternMatch ? patternMatch[0] : "";
  const patternRules = new Set<string>();
  const patternRuleArchetypes = new Map<string, { src: string[]; tgt: string[]; srcText: string; tgtText: string }>();
  if (patternSection) {
    let inPatternTable = false;
    for (const line of patternSection.split("\n")) {
      if (line.includes("| Rule |") && line.includes("Source archetype")) { inPatternTable = true; continue; }
      if (inPatternTable && line.startsWith("|") && (line.includes("→") || line.includes("↔"))) {
        const cols = line.split("|").map((s) => s.trim()).filter(Boolean);
        if (cols.length >= 2) {
          const ruleName = cols[0];
          if (!ruleName.startsWith("—") && ruleName.length > 0) {
            patternRules.add(ruleName);
            const parts = cols[1].split(/[↔→]/).map((s) => s.trim());
            if (parts.length >= 2) {
              const srcText = parts[0];
              const tgtText = parts[1];
              const src = srcText.split("+").map((s) => s.trim()).filter(Boolean);
              const tgt = tgtText.split("+").map((s) => s.trim()).filter(Boolean);
              patternRuleArchetypes.set(ruleName, { src, tgt, srcText, tgtText });
            }
          }
        }
      }
      if (inPatternTable && !line.startsWith("|") && line.trim().length > 0) break;
    }
  }

  // REQ-370a — a pattern rule's source/target tokens must name archetypes the
  // vocabulary defines (or a declared alias), or the rule can never match.
  const vocabularyIssues = unresolvedPatternRuleTokens(
    [...patternRuleArchetypes].map(([rule, r]) => ({ rule, srcTokens: r.src, tgtTokens: r.tgt })),
    VALID_ARCHETYPES,
    registryArchetypes,
  );
  for (const { rule, token } of vocabularyIssues) {
    issues.push(`ERROR: Pattern rule ${rule} has archetype token "${token}" outside the §7.7.0 vocabulary`);
  }

  const usedRules = new Set<string>();
  for (const row of couplingRows) { if (row.patternRule !== "—") usedRules.add(row.patternRule); }

  let orphanedRules = 0;
  for (const rule of patternRules) {
    if (!usedRules.has(rule)) { issues.push(`ERROR: T435 — Pattern rule ${rule} has zero coupling rows in §7.7.1a`); orphanedRules++; }
  }
  for (const rule of usedRules) {
    if (!patternRules.has(rule)) issues.push(`WARNING: Coupling rows cite undefined pattern rule ${rule}`);
  }

  let mismatches = 0;
  for (const row of couplingRows) {
    if (!row.patternRule || row.patternRule === "—") continue;
    const rule = patternRuleArchetypes.get(row.patternRule);
    if (!rule) continue;
    if (row.pair.includes(NON_PROPERTY_MARKER)) continue;
    const parts = row.pair.split("→");
    if (parts.length !== 2) continue;
    const srcArch = resolveArchetypes(parts[0]);
    const tgtArch = resolveArchetypes(parts[1]);
    if (!srcArch || !tgtArch) continue; // reported by unresolvedCouplingTokens (T815)
    // §7.7.1a pairs are unordered: the row arrow names the interaction, not
    // the pattern rule's src→tgt direction, so validate the archetype set as a
    // whole rather than side-by-side (CR-5 reviewed and closed as stale).
    const union = new Set([...srcArch, ...tgtArch]);
    const srcOk = rule.src.every((a) => union.has(a));
    const tgtOk = rule.tgt.some((a) => union.has(a));
    if (!srcOk || !tgtOk) {
      issues.push(`ERROR: T421 — Coupling row "${row.pair}" cites ${row.patternRule} (${rule.srcText} → ${rule.tgtText}) but property archetypes [${[...union].join(", ")}] do not match`);
      mismatches++;
    }
  }
  if (mismatches > 0) console.log(`  ${mismatches} coupling row(s) with mismatched archetype rule`);

  // T420/T439 — every taxonomy archetype is used by at least one coupling row.
  // Group-level orphans are not defects: §7.7.1b states the table is curated,
  // and content-source groups never participate in coupling derivation.
  const usedArchetypes = new Set<string>();
  for (const pair of couplingPairs) {
    if (pair.includes(NON_PROPERTY_MARKER)) continue;
    for (const token of pair.split("→")) {
      const arch = resolveArchetypes(token);
      if (!arch) continue;
      for (const a of arch) if (a !== CONTENT_SOURCE_MARKER) usedArchetypes.add(a);
    }
  }
  for (const archetype of [...VALID_ARCHETYPES].sort()) {
    if (!usedArchetypes.has(archetype)) {
      issues.push(`ERROR: T420/T439 — archetype "${archetype}" is used by no coupling row in §7.7.1a`);
    }
  }
  const withArchetype = propGroups.filter((g) => g.archetypes.length > 0).length;
  console.log(`T425 — Archetype assignment completeness: ${withArchetype}/${propGroups.length} property groups carry ≥1 archetype; ${usedArchetypes.size}/${VALID_ARCHETYPES.size} archetypes used`);

  const populatedRules = patternRules.size - orphanedRules;
  console.log(`T434 — Coupling derivation: ${populatedRules}/${patternRules.size} pattern rules have ≥1 coupling row`);
  if (orphanedRules > 0) console.log(`  ${orphanedRules} orphaned pattern rule(s) with zero coupling rows`);
  else console.log("PASS: All pattern rules have ≥1 coupling row");
  return issues;
}

// §5 section-map completeness: every §5.x heading has a row, and every REQ's
// base ID appears in its section's row (explicit, sub-part, or via range).
function checkSectionIndexCompleteness(text: string): string[] {
  const issues: string[] = [];
  const tableStart = text.indexOf("| §       | Title");
  if (tableStart === -1) { issues.push("ERROR: §5 section map not found"); return issues; }
  const tableEnd = text.indexOf("\n### 5.1", tableStart);
  if (tableEnd === -1) { issues.push("ERROR: §5.1 heading not found after section map"); return issues; }
  const tableText = text.slice(tableStart, tableEnd);

  const rowBases = new Map<string, Set<string>>();
  for (const line of tableText.split("\n")) {
    const secMatch = line.match(/^\|\s*(5\.\d+)\s*\|/);
    if (!secMatch) continue;
    const sec = secMatch[1];
    const bases = new Set<string>();
    for (const m of line.matchAll(/(\d{3}[a-z0-9]*)(?:\s*–\s*(\d{3}[a-z0-9]*))?/g)) {
      const a = m[1];
      const b = m[2];
      if (b) {
        const an = a.slice(0, 3);
        const bn = b.slice(0, 3);
        const aNum = parseInt(an);
        const bNum = parseInt(bn);
        if (!Number.isNaN(aNum) && !Number.isNaN(bNum) && /^\d{3}$/.test(a) && /^\d{3}$/.test(b)) {
          for (let n = Math.min(aNum, bNum); n <= Math.max(aNum, bNum); n++) bases.add(String(n).padStart(3, "0"));
        } else {
          bases.add(an);
          bases.add(bn);
        }
      } else {
        bases.add(a.slice(0, 3));
      }
    }
    rowBases.set(sec, bases);
  }

  const headings: { sec: string; pos: number }[] = [];
  for (const m of text.matchAll(/^### (5\.\d+)\b/gm)) headings.push({ sec: m[1], pos: m.index! });
  const endMarker = text.indexOf("#### End of requirements");
  const finalEnd = endMarker === -1 ? text.length : endMarker;

  for (let i = 0; i < headings.length; i++) {
    const { sec, pos } = headings[i];
    const rowSet = rowBases.get(sec);
    if (!rowSet) { issues.push(`ERROR: §${sec} has no row in the §5 section map`); continue; }
    const spanEnd = i + 1 < headings.length ? headings[i + 1].pos : finalEnd;
    const span = text.slice(pos, spanEnd);
    for (const { id } of extractReqHeaders(span)) {
      const base = id.slice(4, 7);
      if (!rowSet.has(base)) issues.push(`ERROR: ${id} in §${sec} missing from the §5 section map row`);
    }
  }

  for (const sec of rowBases.keys()) {
    if (!headings.some((h) => h.sec === sec)) issues.push(`ERROR: §5 section map row '${sec}' has no matching heading`);
  }

  return issues;
}

// §7.6 behavioral-config annotations must name a P-rule that a §7.7.1a
// coupling row both cites and ties to the same variable (Standing Rule 11).
function checkConfigCouplingAnnotations(text: string): string[] {
  const issues: string[] = [];
  const cfgStart = text.indexOf("### 7.6 Configuration surface");
  if (cfgStart === -1) { issues.push("ERROR: §7.6 Configuration surface not found"); return issues; }
  const cfgEnd = text.indexOf("### 7.7 State model", cfgStart);
  if (cfgEnd === -1) { issues.push("ERROR: §7.7 State model not found after §7.6"); return issues; }
  const cfgText = text.slice(cfgStart, cfgEnd);

  const couplingStart = text.indexOf("##### 7.7.1a Active couplings");
  const couplingEndMarker = text.indexOf("##### 7.7.1b", couplingStart);
  const couplingText = couplingStart === -1 ? "" : text.slice(couplingStart, couplingEndMarker === -1 ? text.length : couplingEndMarker);

  const configAliases: Record<string, string[]> = { TTRPG_AUTONOMY: ["manage_staging (action: autonomy)"] };

  // Standing Rule 11 — a plain `Behavioral` config needs a natural-language
  // path, i.e. a coupling row whose source archetype is Session. Parse the
  // §7.7.0 pattern-rule table to know which rules have a Session source.
  const sessionRules = new Set<string>();
  const rulesStart = text.indexOf("| Rule | Source archetype");
  const rulesEnd = text.indexOf("##### 7.7.1", rulesStart === -1 ? 0 : rulesStart);
  if (rulesStart !== -1) {
    const rulesText = text.slice(rulesStart, rulesEnd === -1 ? text.length : rulesEnd);
    for (const line of rulesText.split("\n")) {
      const m = line.match(/^\|\s*(P\d+)\s*\|\s*([^|]+?)\s*\|/);
      if (m && m[2].includes("Session")) sessionRules.add(m[1]);
    }
  }

  for (const line of cfgText.split("\n")) {
    const m = line.match(/^\|\s*`(TTRPG_\w+)`\s*\|/);
    if (!m) continue;
    const variable = m[1];
    if (!line.includes("Behavioral")) continue;
    const mechanical = /Behavioral\s*\(mechanical\)/.test(line);
    const couples = line.match(/couples per\s+(?:§7\.7\.1a\s+)?([P\d\s/]+)/);
    if (!couples) {
      issues.push(`ERROR: §7.6 ${variable} annotated "Behavioral" without a "couples per P<rule>" annotation`);
      continue;
    }
    if (couples[0].includes("§7.7.1a")) {
      issues.push(`ERROR: §7.6 ${variable} uses the non-canonical "couples per §7.7.1a P<rule>" form; use "couples per P<rule>"`);
    }
    const rules = [...couples[1].matchAll(/P\d+/g)].map((r) => r[0]);
    if (rules.length === 0) continue;
    const names = configAliases[variable] ?? [variable];
    for (const rule of rules) {
      const found = couplingText.split("\n").some((l) => l.includes(`| ${rule} |`) && names.some((n) => l.includes(n)));
      if (!found) issues.push(`ERROR: §7.6 ${variable} annotated "couples per ${rule}" but no §7.7.1a row cites ${rule} and names ${variable}`);
      if (!mechanical && !sessionRules.has(rule)) {
        issues.push(`ERROR: §7.6 ${variable} is annotated plain "Behavioral" but couples per ${rule}, whose source archetype is not Session; annotate "Behavioral (mechanical)" or add a Session-source path (Standing Rule 11)`);
      }
    }
  }

  return issues;
}

// ─── Prepare:* ↔ build-phase-map consistency ───────────────────────────────

function checkPreparePhaseMap(): string[] {
  const issues: string[] = [];
  const repo = path.resolve(__dirname, "..");
  const buildMd = path.join(repo, "spec", "03-build.md");
  const mapMd = path.join(repo, "spec", "build-phase-map.md");
  if (!fs.existsSync(buildMd) || !fs.existsSync(mapMd)) {
    return [`phase-map consistency: one of spec/03-build.md, spec/build-phase-map.md not found`];
  }

  const normalize = (s: string) => s.replace(/\s*\(§[\d.]*\)\s*$/, "").trim();

  // Parse build-phase-map.md rows: label -> Files-to-load cell.
  const mapRows = new Map<string, string>();
  let inMapTable = false;
  for (const line of fs.readFileSync(mapMd, "utf8").split("\n")) {
    if (line.includes("| Build Phase") || line.includes("| Build phase")) { inMapTable = true; continue; }
    if (inMapTable) {
      if (line.trim().startsWith("|------") || line.trim().startsWith("| -------")) continue;
      const cells = line.split("|").map((c) => c.trim()).filter((c) => c.length > 0);
      if (cells.length >= 2) mapRows.set(normalize(cells[0]), cells[1]);
      else if (line.trim() && !line.trim().startsWith("|")) break;
    }
  }

  // Parse *Prepare:* directives in 03-build.md.
  const prepareRe = /\*Prepare:\*\s*Load files from `build-phase-map\.md`\s+(.+?)\s+row:\s*(.*)$/;
  let found = 0;
  for (const line of fs.readFileSync(buildMd, "utf8").split("\n")) {
    const m = line.match(prepareRe);
    if (!m) continue;
    found++;
    const rowLabel = normalize(m[1]);
    const filesPart = m[2].trim().replace(/\s*\.$/, "");
    const rowFiles = mapRows.get(rowLabel);
    if (rowFiles === undefined) {
      issues.push(`Prepare directive references unknown phase-map row "${rowLabel}"`);
      continue;
    }
    // Each file token listed must appear in the referenced row's files cell.
    const listed = filesPart.split(",").map((t) => t.trim()).filter((t) => t.length > 0);
    for (const tok of listed) {
      if (!rowFiles.includes(tok)) {
        issues.push(`Prepare directive (${rowLabel}) lists "${tok}" not present in phase-map row`);
      }
    }
  }

  if (found === 0) {
    issues.push("No *Prepare:* directives found in spec/03-build.md");
  }
  return issues;
}

// ─── Implementation Coverage Audit (REQ → holonovel source) ─────────────
//
// Cross-references every spec REQ against the shipped server implementation
// (`holonovel/`): a REQ is "source-cited" if its ID appears in a `holonovel/src`
// file, and "evidenced" if a spec test (Appendix F T-ID) or Pattern Buffer
// sub-workflow (S-ID / I-ID) that exercises it is itself declared by an
// implementation harness (`holonovel/scripts/*.ts`). Classification:
//
//   A — certain gap:  no source citation anywhere.
//   B — needs review: source-cited but no exercised test maps to it.
//   C — evidenced:     source-cited AND an exercised test maps to it.
//   D — spec-side:     REQ body has no `Check:` test citation.
//
// §5.12 narrative REQs additionally emit a mandatory one-line disposition
// (implemented / partial / gap) per REQ-346.

const IMPL_SRC_DIR = path.resolve(__dirname, "..", "holonovel", "src");

// REQ-278: the build-phase map records a SHA-256 of the spec sources it
// references; a mismatch means the map is stale (run `npm run assemble`).
function checkPhaseMapHash(): string[] {
  const recorded = readPhaseMapHash();
  if (recorded === null) {
    return ["spec/build-phase-map.md carries no content hash — run `npm run assemble`"];
  }
  const current = computeSpecContentHash();
  if (recorded !== current) {
    return [
      `T298 — spec/build-phase-map.md content hash is stale (recorded ${recorded.slice(0, 12)}…, current ${current.slice(0, 12)}…) — run \`npm run assemble\``,
    ];
  }
  return [];
}
const IMPL_SCRIPTS_DIR = path.resolve(__dirname, "..", "holonovel", "scripts");

// Walked once at module load; every audit below shares these file lists.
const IMPL_SRC_FILES = walkTsFilesRaw(IMPL_SRC_DIR);
const IMPL_SCRIPTS_FILES = walkTsFilesRaw(IMPL_SCRIPTS_DIR);
// Root spec tooling asserts through `check(...)` and issue-list checks that
// return `string[]`; both shapes are admitted by labelsFromContent.
const ROOT_SCRIPT_FILES = walkTsFilesRaw(__dirname);

function gatherSourceCites(): Set<string> {
  const cites = new Set<string>();
  for (const f of IMPL_SRC_FILES) {
    let content = "";
    try { content = fs.readFileSync(f, "utf-8"); } catch { continue; }
    for (const id of expandReqCitations(content)) cites.add(id);
  }
  return cites;
}

function gatherExercisedIds(): Set<string> {
  const ids = new Set<string>();
  for (const f of IMPL_SCRIPTS_FILES) {
    let content = "";
    try { content = fs.readFileSync(f, "utf-8"); } catch { continue; }
    // Count only IDs named in an executed `test("<name>", ...)` call, not
    // every [TIS]\d+ token that happens to appear in a header comment. A test
    // name may carry several IDs joined by `/` (e.g. "T100/T281/T096: ...").
    for (const m of content.matchAll(/\btest\s*\(\s*["'`]([^"'`]+)["'`]/g)) {
      for (const id of m[1].matchAll(/\b([TIS]\d+[a-z0-9]*)\b/g)) ids.add(id[1]);
    }
  }
  // Builder-side REQs are evidenced by root spec tooling, whose assertions use
  // the label and issue-list shapes; the server package keeps the test-name scan.
  for (const f of ROOT_SCRIPT_FILES) {
    let content = "";
    try { content = fs.readFileSync(f, "utf-8"); } catch { continue; }
    for (const id of labelsFromContent(content)) ids.add(id);
  }
  return ids;
}

// REQ-141m (harness fail-loud): a test harness that spawns a process must
// import the shared guard and signal completion, so a crashed child that
// abandons a pending call cannot drain the event loop and masquerade as a
// silent pass. Mechanized so the guard cannot be dropped from a new harness.
function checkHarnessFailLoud(): string[] {
  const issues: string[] = [];
  for (const f of IMPL_SCRIPTS_FILES) {
    const base = path.basename(f);
    if (!/^test-.*\.ts$/.test(base)) continue;
    let content = "";
    try { content = fs.readFileSync(f, "utf-8"); } catch { continue; }
    if (!/\bspawn\s*\(/.test(content)) continue;
    if (!content.includes("harness-guard")) {
      issues.push(`harness '${base}' spawns a process but does not import ./lib/harness-guard.js (REQ-141m)`);
      continue;
    }
    if (!content.includes("installHarnessGuard()")) {
      issues.push(`harness '${base}' does not call installHarnessGuard() (REQ-141m)`);
    }
    if (!content.includes("harnessComplete()")) {
      issues.push(`harness '${base}' does not call harnessComplete() (REQ-141m)`);
    }
  }
  return issues;
}

// A harness whose `test("...")` calls contribute exercised T/S/I IDs must be
// wired into a gate — its basename must appear in a `scripts` entry of
// holonovel/package.json. This prevents an ungated (or silently broken) harness
// from holding REQs at bucket C (coverage integrity).
function checkHarnessGating(): string[] {
  const issues: string[] = [];
  const pkgPath = path.resolve(__dirname, "..", "holonovel", "package.json");
  let pkgScripts: string[] = [];
  try {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
    pkgScripts = Object.values(pkg.scripts ?? {}) as string[];
  } catch {
    return [`holonovel/package.json unreadable — cannot verify harness gating`];
  }
  const gated = new Set<string>();
  for (const script of pkgScripts) {
    for (const m of script.matchAll(/\bscripts\/([^/\s]+\.ts)\b/g)) gated.add(m[1]);
  }
  for (const f of IMPL_SCRIPTS_FILES) {
    let content = "";
    try { content = fs.readFileSync(f, "utf-8"); } catch { continue; }
    if (!/\btest\s*\(\s*["'`][^"'`]+["'`]/.test(content)) continue;
    const base = path.basename(f);
    if (!gated.has(base)) {
      issues.push(`harness '${base}' carries exercised test IDs but is not wired into a gate (no holonovel/package.json script references it)`);
    }
  }
  return issues;
}

// REQ-113 evidence-integrity guard (spec-code comparison SC-6): a harness
// `test("…")` name that carries more than four T/S/I IDs bundles unrelated
// contracts into one executed name. Every bundled ID counts as exercised, so
// bucket C overstates evidence (e.g. T116's only occurrence is the redo test).
// Warning only — the accepted grouping convention is a judgement call, so this
// flags the review candidate rather than failing the gate.
const MAX_IDS_PER_TEST_NAME = 4;
function checkTestNameInflation(): string[] {
  const issues: string[] = [];
  for (const f of IMPL_SCRIPTS_FILES) {
    let content = "";
    try { content = fs.readFileSync(f, "utf-8"); } catch { continue; }
    for (const m of content.matchAll(/\btest\s*\(\s*["'`]([^"'`]+)["'`]/g)) {
      const ids = [...m[1].slice(0, m[1].indexOf(":") === -1 ? m[1].length : m[1].indexOf(":")).matchAll(/\b([TIS]\d+[a-z0-9]*)\b/g)].map((x) => x[1]);
      if (ids.length > MAX_IDS_PER_TEST_NAME) {
        issues.push(`over-stuffed test name in ${path.basename(f)}: "${m[1].slice(0, 60)}…" carries ${ids.length} IDs`);
      }
    }
  }
  return issues;
}

// Harness test names with their pre-colon (prefix) IDs and all IDs. Shared by
// the bundled-evidence ratchet (B2), the direct-test guard (B3), and the
// Appendix F assertion check (B4). Each harness file is read once; the source
// text rides along for the comment-token scan so a second parse is never made.
interface HarnessTest { file: string; name: string; prefix: string[]; all: string[]; }
interface HarnessSource { file: string; text: string; tests: HarnessTest[]; }
let harnessSourcesCache: HarnessSource[] | null = null;
function collectHarnessSources(): HarnessSource[] {
  if (harnessSourcesCache) return harnessSourcesCache;
  const sources: HarnessSource[] = [];
  for (const f of IMPL_SCRIPTS_FILES) {
    let content = "";
    try { content = fs.readFileSync(f, "utf-8"); } catch { continue; }
    const file = path.basename(f);
    const tests: HarnessTest[] = [];
    for (const m of content.matchAll(/\btest\s*\(\s*["'`]([^"'`]+)["'`]/g)) {
      const name = m[1];
      const colon = name.indexOf(":");
      const prefix = colon === -1 ? name : name.slice(0, colon);
      tests.push({
        file,
        name,
        prefix: [...prefix.matchAll(/\b([TIS]\d+[a-z0-9]*)\b/g)].map((x) => x[1]),
        all: [...name.matchAll(/\b([TIS]\d+[a-z0-9]*)\b/g)].map((x) => x[1]),
      });
    }
    sources.push({ file, text: content, tests });
  }
  harnessSourcesCache = sources;
  return sources;
}
// REQ bodies are parsed by the coverage audit and by the linkage check; one
// memo keeps a second pass over the same text out of the hot path.
let reqBodiesCache: { text: string; bodies: Map<string, { id: string; body: string }> } | null = null;
function getReqBodies(text: string): Map<string, { id: string; body: string }> {
  if (reqBodiesCache && reqBodiesCache.text === text) return reqBodiesCache.bodies;
  const bodies = extractReqBodies(text);
  reqBodiesCache = { text, bodies };
  return bodies;
}

function collectHarnessTestNames(): HarnessTest[] {
  return collectHarnessSources().flatMap((source) => source.tests);
}

// B2 (REQ-113 evidence integrity): a bucket-C REQ whose only exercised evidence
// is a bundled test name — the ID appears after a colon and the REQ's own ID is
// not in the name prefix — is a false-C candidate, ratcheted by baseline.
function checkBundledEvidence(rows: CoverageRow[], names: HarnessTest[]): string[] {
  const issues: string[] = [];
  for (const row of rows) {
    if (row.bucket !== "C") continue;
    for (const id of row.exercisedTests) {
      const occ = names.filter((n) => n.all.includes(id));
      if (occ.length === 0) continue;
      const direct = occ.some((n) => n.prefix.includes(id) || n.prefix.some((p) => p === row.reqId));
      if (!direct) {
        issues.push(`${row.reqId}: exercised ID ${id} appears only in a bundled test name where ${row.reqId} is not the prefix ("${occ[0].name.slice(0, 50)}…" in ${occ[0].file})`);
      }
    }
  }
  return issues;
}

// B3 (direct-test guard): a REQ newly added since the committed register that
// buckets to C must have at least one exercised test whose name PREFIX carries
// its ID — a bundled suffix is not evidence for a new contract.
function checkDirectEvidenceForNewReqs(rows: CoverageRow[], knownReqs: Set<string>, names: HarnessTest[]): string[] {
  const issues: string[] = [];
  for (const row of rows) {
    if (row.bucket !== "C" || knownReqs.has(row.reqId)) continue;
    // Direct evidence is a test whose name prefix carries the REQ's own ID, or
    // one of the exercised check IDs the REQ cites in its `_Check:_` line (the
    // T-id map is the spec's own REQ→check binding). Requiring the literal
    // `REQ-NNN` in the prefix made the artifact depend on register write order.
    const direct = names.some((n) => n.prefix.includes(row.reqId)
      || row.exercisedTests.some((t) => n.prefix.includes(t)));
    if (!direct) {
      issues.push(`new bucket-C REQ ${row.reqId} has no direct test (its ID, or a cited check ID, must appear in a test-name prefix)`);
    }
  }
  return issues;
}

// B1 (config-surface parity): every TTRPG_* read in holonovel/src is declared
// in the §7.6 table or dispositioned in DECISIONS.md, and every declared var is
// read or dispositioned. Closes the config-drift class the spec↔code audit found.
const DECISIONS_PATH = path.resolve(__dirname, "..", "holonovel", "DECISIONS.md");
function declaredConfigVars(text: string): Set<string> {
  const out = new Set<string>();
  for (const line of text.split("\n")) {
    const m = line.match(/^\|\s*`(TTRPG_[A-Z0-9_]+)`\s*\|/);
    if (m) out.add(m[1]);
  }
  return out;
}
function codeConfigVars(): Set<string> {
  const out = new Set<string>();
  for (const f of IMPL_SRC_FILES) {
    let c = "";
    try { c = fs.readFileSync(f, "utf-8"); } catch { continue; }
    for (const m of c.matchAll(/\bTTRPG_[A-Z0-9_]+\b/g)) out.add(m[0]);
  }
  return out;
}
function dispositionedConfigVars(): Set<string> {
  const out = new Set<string>();
  let c = "";
  try { c = fs.readFileSync(DECISIONS_PATH, "utf-8"); } catch { return out; }
  let inTable = false;
  for (const line of c.split("\n")) {
    if (/^## Intended-gap configuration dispositions/.test(line)) { inTable = true; continue; }
    if (inTable && /^## /.test(line)) inTable = false;
    if (inTable) {
      const m = line.match(/^\|\s*`(TTRPG_[A-Z0-9_]+)`\s*\|/);
      if (m) out.add(m[1]);
    }
  }
  return out;
}
function checkConfigSurfaceParity(text: string): string[] {
  const declared = declaredConfigVars(text);
  const code = codeConfigVars();
  const dispositioned = dispositionedConfigVars();
  const issues: string[] = [];
  for (const v of code) {
    if (!declared.has(v) && !dispositioned.has(v)) {
      issues.push(`config-surface: ${v} is read in holonovel/src but not declared in §7.6 nor dispositioned in DECISIONS.md`);
    }
  }
  for (const v of declared) {
    if (!code.has(v) && !dispositioned.has(v)) {
      issues.push(`config-surface: ${v} is declared in §7.6 but never read in holonovel/src nor dispositioned in DECISIONS.md`);
    }
  }
  return issues;
}

// B4 (Appendix F assertion alignment): when an exercised test's Appendix F
// definition names a TTRPG_* variable, some harness must reference it — a test
// spec that requires a config the harness never sets is nominal evidence.
function parseAppendixFTestText(text: string): Map<string, { kind: string; desc: string }> {
  const map = new Map<string, { kind: string; desc: string }>();
  const start = text.indexOf("| #     | Type     | Test");
  if (start === -1) return map;
  const end = text.indexOf("\n##", start + 1);
  const slice = end === -1 ? text.slice(start) : text.slice(start, end);
  for (const line of slice.split("\n")) {
    const cells = line.split("|");
    if (cells.length < 5) continue;
    const tid = cells[1].trim();
    if (!/^T\d+[a-z0-9]*$/.test(tid)) continue;
    map.set(tid, { kind: cells[2].trim(), desc: cells[3] });
  }
  return map;
}
// §7.6 declares each config var with a trailing class ("Build-time.",
// "Presentation.", "Behavioral", ...). Build-time and informational vars are
// baked/static — a server-runtime harness cannot set them — so they are not
// expected to appear in a harness. Presentation vars remain in scope (they are
// read at runtime). Builder-side settings are dispositioned in DECISIONS.md.
function nonHarnessAssertionVars(text: string): Set<string> {
  const out = new Set<string>();
  for (const line of text.split("\n")) {
    const cells = line.split("|");
    if (cells.length < 4) continue;
    const name = cells[1].trim().replace(/`/g, "");
    if (!/^TTRPG_[A-Z0-9_]+$/.test(name)) continue;
    const desc = cells[3] ?? "";
    if (/build-time|informational/i.test(desc)) out.add(name);
  }
  try {
    const d = fs.readFileSync(DECISIONS_PATH, "utf-8");
    for (const m of d.matchAll(/^\|\s*`?(TTRPG_[A-Z0-9_]+)`?\s*\|\s*Builder-side\b/gm)) out.add(m[1]);
  } catch {
    // DECISIONS.md absent (scratch checkout): skip builder-side exclusions.
  }
  return out;
}

function checkAppendixFAssertions(text: string, exercisedIds: Set<string>): string[] {
  const defs = parseAppendixFTestText(text);
  const excluded = nonHarnessAssertionVars(text);
  // All TTRPG_* tokens referenced anywhere under holonovel/scripts.
  const harnessVars = new Set<string>();
  for (const f of IMPL_SCRIPTS_FILES) {
    let c = "";
    try { c = fs.readFileSync(f, "utf-8"); } catch { continue; }
    for (const m of c.matchAll(/\bTTRPG_[A-Z0-9_]+\b/g)) harnessVars.add(m[0]);
  }
  const issues: string[] = [];
  for (const tid of exercisedIds) {
    const row = defs.get(tid);
    if (!row) continue;
    for (const m of row.desc.matchAll(/\bTTRPG_[A-Z0-9_]+\b/g)) {
      if (excluded.has(m[0])) continue;
      if (!harnessVars.has(m[0])) {
        issues.push(`Appendix F ${tid} names ${m[0]} but no harness references it`);
      }
    }
  }
  return issues;
}

// B2 ratchet baseline: recorded in spec/audit/conformance-baseline.json. A
// count above the baseline is an error (no new nominal evidence); below is fine.
const BASELINE_PATH = path.resolve(__dirname, "..", "spec", "audit", "conformance-baseline.json");
interface ConformanceBaseline { bundledOnlyBucketC: number; appendixFAssertionMiss: number; }
function loadBaseline(): ConformanceBaseline | null {
  try { return JSON.parse(fs.readFileSync(BASELINE_PATH, "utf-8")); } catch { return null; }
}
function saveBaseline(b: ConformanceBaseline): void {
  fs.mkdirSync(path.dirname(BASELINE_PATH), { recursive: true });
  fs.writeFileSync(BASELINE_PATH, JSON.stringify(b, null, 2) + "\n");
}
function applyRatchet(name: string, current: number, baseline: number | undefined): string | null {
  if (baseline === undefined) return null;
  if (current > baseline) return `${name}: ${current} exceeds the recorded baseline of ${baseline} — new nominal evidence is not allowed`;
  return null;
}

// Reviewed per-row dispositions for the REQ evidence-linkage check. A missing or
// malformed file fails closed: every finding is unbaselined, so the gate errors
// rather than passing an empty set. The file's `classes` array must mirror
// LINKAGE_CLASSES, so the taxonomy cannot drift silently.
const LINKAGE_BASELINE_PATH = path.resolve(__dirname, "..", "spec", "audit", "evidence-linkage-baseline.json");

function loadLinkageBaseline(file: string): { entries: LinkageBaselineEntry[]; issue: string | null } {
  let raw: unknown;
  try {
    raw = JSON.parse(fs.readFileSync(file, "utf-8"));
  } catch {
    return { entries: [], issue: `spec/audit/evidence-linkage-baseline.json is missing or unreadable — every linkage finding counts as unbaselined` };
  }
  if (typeof raw !== "object" || raw === null) return { entries: [], issue: "spec/audit/evidence-linkage-baseline.json is not an object" };
  const record = raw as { classes?: unknown; entries?: unknown };
  if (!Array.isArray(record.entries)) return { entries: [], issue: "spec/audit/evidence-linkage-baseline.json has no 'entries' array" };
  const classes = Array.isArray(record.classes) ? record.classes.map(String) : [];
  const drift = classes.length !== LINKAGE_CLASSES.length || LINKAGE_CLASSES.some((c) => !classes.includes(c));
  const entries = record.entries
    .filter((e): e is Record<string, unknown> => typeof e === "object" && e !== null)
    .map((e) => ({ req: String(e.req ?? ""), tid: String(e.tid ?? ""), class: String(e.class ?? ""), evidence: String(e.evidence ?? "") }));
  return { entries, issue: drift ? `spec/audit/evidence-linkage-baseline.json 'classes' array does not mirror LINKAGE_CLASSES (${LINKAGE_CLASSES.join(", ")})` : null };
}

function writeLinkageBaseline(file: string, entries: LinkageBaselineEntry[]): void {
  const payload = {
    schema_version: 1,
    purpose: "Reviewed dispositions for REQ evidence-linkage rows that no committed artifact can assert.",
    classes: [...LINKAGE_CLASSES],
    entries,
  };
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(payload, null, 2) + "\n");
}

// Placeholder-stub detection (REQ-090/091 guard). Returns the stub sentinel
// strings still present in the server source. A registered tool body that
// returns a sentinel string (e.g. "(Placeholder" or "no ruleset mechanics
// available") is a placeholder implementation and must not ship.
const PLACEHOLDER_SENTINELS = [
  "(Placeholder",
  "(placeholder",
  "Placeholder —",
  "no ruleset mechanics available",
  "world model must be populated with convert_source",
];

function checkPlaceholderStubs(): string[] {
  const issues: string[] = [];
  const indexFile = path.join(IMPL_SRC_DIR, "index.ts");
  let content = "";
  try { content = fs.readFileSync(indexFile, "utf-8"); } catch { return issues; }
  for (const sentinel of PLACEHOLDER_SENTINELS) {
    if (content.includes(sentinel)) issues.push(`placeholder stub sentinel present in holonovel/src/index.ts: "${sentinel}"`);
  }
  return issues;
}

// Return the set of base REQ IDs recorded in the committed coverage register.
// Used by the G4 guard to distinguish a pre-existing gap (already triaged and
// committed) from a REQ first introduced by the current change.
// Read the committed baseline from HEAD, not the working tree: the freshness
// gate forces the working register equal to the live audit, so a working-tree
// read would let a same-change `--write-register` silently admit a new gap.
function readCommittedRegisterText(): string {
  const rel = "spec/audit/req-coverage.md";
  try {
    return execFileSync("git", ["show", `HEAD:${rel}`], {
      cwd: path.resolve(__dirname, ".."),
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "ignore"],
    });
  } catch {
    // No git or HEAD (fresh/shallow checkout): fall back to the working file.
    try { return fs.readFileSync(path.resolve(__dirname, "..", rel), "utf-8"); } catch { return ""; }
  }
}

function readCommittedRegisterBReqs(): Set<string> {
  const reqs = new Set<string>();
  const content = readCommittedRegisterText();
  for (const line of content.split("\n")) {
    const m = line.match(/^\|\s*(REQ-\d{3})\s*\|[^|]*\|[^|]*\|\s*([A-E])\s*\|/);
    if (m && m[2] === "B") reqs.add(m[1]);
  }
  return reqs;
}

function readCommittedRegisterReqs(): Set<string> {
  const reqs = new Set<string>();
  const content = readCommittedRegisterText();
  for (const line of content.split("\n")) {
    const m = line.match(/^\|\s*(REQ-\d{3})\s*\|/);
    if (m) reqs.add(m[1]);
  }
  return reqs;
}

// Appendix F test table: `| T3 | Manual | <desc> | REQ-024, REQ-021 |`.
function parseAppendixFReqTests(text: string): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  const start = text.indexOf("| #     | Type     | Test");
  if (start === -1) return map;
  const end = text.indexOf("\n##", start + 1);
  const slice = end === -1 ? text.slice(start) : text.slice(start, end);
  for (const line of slice.split("\n")) {
    const m = line.match(/^\|\s*(T\d+[a-z0-9]*)\s+\|[^|]*\|.*\|\s*([^|\n]+)\s*\|$/);
    if (!m) continue;
    const tid = m[1];
    const reqsCell = m[2];
    for (const rm of reqsCell.matchAll(/\bREQ-(\d{3}[a-z0-9]*)\b/g)) {
      const r = "REQ-" + rm[1];
      if (!map.has(r)) map.set(r, new Set());
      map.get(r)!.add(tid);
    }
  }
  return map;
}

// §6.6 sub-workflow-to-REQ mapping: `| REQ-197 | I1, I4 | Room CRUD |` is
// parsed by scripts/lib/subworkflow.ts.

function reqNumeric(reqId: string): number {
  const m = reqId.match(/^REQ-(\d{3})/);
  return m ? parseInt(m[1], 10) : 0;
}

function baseReq(reqId: string): string {
  const m = reqId.match(/^REQ-\d{3}/);
  return m ? m[0] : reqId;
}

// REQ-454 — a whitelisted REQ that is cited in server source must carry a
// recorded disposition naming the builder/verifier surface that owes it, or
// be removed from the whitelist. Without a disposition, a server-runtime
// contract can hide behind the builder/verifier exemption (the REQ-067 mode).
const INTENDED_GAP_CITED_DISPOSITIONS: Record<string, string> = {
  "REQ-354": "§5.2 builder-side; cited in a negative comment explaining it is not server-side",
  "REQ-379": "ruleset package format is build-defined; the server consumes it but the REQ is owed by the build pipeline",
  "REQ-180": "truncation-budget units — DECISIONS.md build record; cited in an intro/build comment",
  "REQ-127": "ruleset-native personality mapping — RULESET_MODEL.md build record",
  "REQ-247": "adventure structure extraction — §6.3 discovery heuristic",
  "REQ-171": "adventure content validation — §6.3 builder-side index (generate-adventure-index); the server reads the artifact and surfaces [malformed-adventure] in spec_health",
  "REQ-172": "adventure content drift detection — build-time hashes are compared at startup; the server surfaces the [adventure-drift] diagnostic without blocking",
  "REQ-225": "Ruleset Wisdom extraction — build-time; cited for build-time provenance in wisdom.ts",
  "REQ-212": "generation-table extraction — build-time; cited in the ruleset table header",
  "REQ-214": "table classification — build-time extraction of generation vs lookup tables; cited in the additional-tools header alongside REQ-213",
  "REQ-373": "terminal builder-scope non-goal — the reference holonovel build statically registers ruleset-derived tools by design (the MCP SDK's runtime registration is acknowledged and deliberately unused); recorded in DECISIONS.md and exercised by T424's waiver branch; no re-activation trigger",
  "REQ-123": "§5.6 builder-defined NPC stat fields — derived from a ruleset's own stat-block conventions at discovery; the ruleset-free reference host's package format carries no stat-block schema, so the NPC surface exposes narrative fields only. Re-activate with a stat-block ruleset (spec-code comparison SC-6)",
  "REQ-187": "spec-content-hash computation is builder-side; the runtime stored-hash read and spec_hash_current surfacing (REQ-187a/b) are implemented in holonovel/src (index.ts build-fingerprint load, core/state.ts loadBuildFingerprint, 2026-09-30)",
  "REQ-210": "§5.2 extraction badge scope (REQ-210c) is builder-side; the server only consumes the declared entry field (index.ts rulesetEntryVisible, 2026-11-14)",
  "REQ-015": "action classification is builder-side; the runtime intent prompt derives from the live registry, not a build classification (prompt-composition selectToolsForIntent, 2026-11-28)",
  "REQ-130": "synthesis rebuild contract — the runtime implements REQ-130a/c (partial refresh preserves activated items; full replacement requires revert) in core/synthesis.ts; REQ-130b's DECISIONS.md replacement record is the builder-side half this citation names (2026-11-15)",
};
function checkIntendedGapDispositions(sourceCites: Set<string>, reqIds?: Set<string>): string[] {
  const issues: string[] = [];
  for (const id of INTENDED_GAP_REQS) {
    const cited = [...sourceCites].some((c) => baseReq(c) === id);
    if (!cited) continue;
    if (!(id in INTENDED_GAP_CITED_DISPOSITIONS)) {
      issues.push(`ERROR: T544/REQ-454 — whitelisted REQ ${id} is cited in server source but has no disposition; remove it from INTENDED_GAP_REQS or add a disposition`);
    }
  }
  if (reqIds) {
    for (const id of Object.keys(INTENDED_GAP_CITED_DISPOSITIONS)) {
      const exists = [...reqIds].some((req) => req === id || req.startsWith(id));
      if (!exists) issues.push(`ERROR: stale intended-gap disposition ${id} — REQ no longer exists`);
      else if (!INTENDED_GAP_REQS.has(id)) issues.push(`ERROR: stale intended-gap disposition ${id} — REQ is no longer whitelisted or is already evidenced`);
    }
  }
  return issues;
}

interface CoverageRow {
  reqId: string;
  title: string;
  section: string;
  bucket: "A" | "B" | "C" | "D" | "E";
  subParts: string[];
  exercisedTests: string[];
  disposition?: string;
}

// Roll sub-part REQs (REQ-042a, REQ-346a1) up to their base 3-digit REQ, so the
// register keys on the 381 base REQs and sub-parts contribute their evidence:
// a base REQ is "cited" if it or any sub-part is cited, "evidenced" if a spec
// test/sub-workflow mapped to it or any sub-part is exercised, and "Check:-bearing"
// if it or any sub-part carries a Check: citation.
// REQ-346 — canonical §5.12 REQ list for the narrative_coherence disposition.
// Intended-gap whitelist: REQs owed by the builder/verifier pipeline (§5.2
// extraction/confidence, §5.14 content sources, §5.16 multi-ruleset build,
// §5.17/§5.18 ruleset packages / workflow entry points, and the build-tooling
// subset of §5.3), not by the runtime `holonovel/src` server. Their absence
// from server source is correct, so they are exempt from `--impl-audit=strict`.
const INTENDED_GAP_REQS = new Set([
  "REQ-010", "REQ-011", "REQ-013", "REQ-014", "REQ-015", "REQ-016",
  "REQ-017", "REQ-018", "REQ-099", "REQ-102", "REQ-111", "REQ-147", "REQ-153",
  "REQ-154", "REQ-207", "REQ-209", "REQ-210", "REQ-212", "REQ-214", "REQ-215",
  "REQ-225", "REQ-272", "REQ-315", "REQ-324",
  // §5.3 build-tooling subset (2026-09-08 triage): intake workflow (REQ-161),
  // build-mode profiles (REQ-162), client config verification (REQ-163),
  // viability pre-check (REQ-164), spec content hash (REQ-187), and
  // build-phase-map staleness (REQ-278) are build-time tooling owed by
  // scripts/ and the build pipeline, not the runtime `holonovel/src` server.
  // REQ-067 (help tool) was removed from this list 2026-09-08 — it is
  // server-runtime and cited in holonovel/src (see REQ-454).
  "REQ-161", "REQ-162", "REQ-163", "REQ-164", "REQ-187", "REQ-278",
  // REQ-676 web source conversion and Build intake is builder-side tooling
  // (scripts/convert-source.ts, scripts/build-ruleset.ts), not server runtime.
  "REQ-676",
  // REQ-107 version coordination is a build-time DECISIONS.md record.
  // REQ-388 holodeck_config was implemented 2026-09-25 — removed from this list.
  "REQ-107",
  // REQ-372 (supplementary import, Wisdom-only) is now server-runtime and
  // cited — NOT whitelisted. REQ-373 (dynamic tool registration) is a terminal
  // builder-scope non-goal: the reference stack registers MCP tools statically
  // by design, so the REQ is never implemented and has no re-activation trigger
  // — see INTENDED_GAP_CITED_DISPOSITIONS.
  "REQ-373",
  "REQ-379", "REQ-382",
  // REQ-383–REQ-387 became server-runtime on 2026-11-10 (§5.16/§5.17 surface
  // remediation): per-ruleset health, audited switching, suggest scoping,
  // import/export validation, and the codex ruleset axis are cited in
  // holonovel/src, so they are NOT whitelisted (see REQ-454).
  "REQ-395", "REQ-396", "REQ-398", "REQ-418", "REQ-419",
  // REQ-397 moved to server-runtime on 2026-11-10: `spec_health.state_location`
  // and the startup `[state-in-tree]` warning cite it in holonovel/src
  // (F-P6b-8 remediation), so it is NOT whitelisted (see REQ-454).
  // §5.18 update/migration entry points are build-tooling contracts
  // (scripts/update-rulesets.ts, scripts/migrate-user-data.ts, and the
  // build-ruleset registry), not runtime server behavior. REQ-420 and REQ-423
  // are server-runtime (fingerprint stamp/compare) and are cited in
  // holonovel/src — they are NOT whitelisted. REQ-424 moved to server-runtime
  // on 2026-11-08: the shipped `holonovel update` command now implements the
  // migration at runtime (REQ-650), so it is no longer a builder-side gap.
  "REQ-421", "REQ-422", "REQ-428",
  // REQ-556 (Update-workflow user-data reconciliation) is a §6.7 workflow
  // contract owed by the update pipeline and scripts/migrate-user-data.ts,
  // not runtime server behavior. REQ-557 (supplement-build provenance) is the
  // §5.17 supplement-overlay contract owed by the build pipeline
  // (scripts/build-ruleset.ts and the ruleset-build assets).
  "REQ-556", "REQ-557",
  // §5.2/§5.18 package gates (2026-10-05): package model contract
  // (scripts/check-ruleset-model.ts), build-time replay (test harnesses),
  // deterministic emission (scripts/lib/ruleset-package.mjs), and the Convert
  // front-matter exclusion (scripts/lib/front-matter.ts) are builder-side
  // contracts owed by scripts/ and the Build/Convert workflows — not runtime
  // `holonovel/src` behavior.
  "REQ-559", "REQ-560", "REQ-561", "REQ-562",
  // Intent/selection pipeline additions (2026-10-21): extraction-stage
  // user-goal classification, derived routing text, converted-table fidelity,
  // and the end-to-end performance record are builder-side contracts owed by
  // the Build/Convert workflows and scripts/, not runtime `holonovel/src`.
  "REQ-582", "REQ-584", "REQ-585",
  // REQ-593 (recall probes) and REQ-658 (comparable benchmark) are
  // verifier-harness contracts owed by holonovel/scripts/test-memory-recall.ts,
  // not runtime server behavior.
  "REQ-593",
  "REQ-658",
  // REQ-619 (E6 artifact provenance) is the reference-package emitter
  // contract owed by scripts/ruleset-builds/*/build-package.mjs, not runtime
  // server behavior. REQ-615–618 are server-runtime and cited in holonovel/src.
  "REQ-619",
  // §5.18 emitter mandate + automation (2026-10-10): the committed package
  // emitter (REQ-563) and Update-workflow tool-quality remediation (REQ-564) are
  // builder-side contracts owed by the ruleset-build assets and the update
  // pipeline, not runtime `holonovel/src` behavior.
  "REQ-563", "REQ-564",
  // Builder/verifier-side additions (2026-08-24 triage): convergence-loop and
  // build-process REQs (§6.3), fingerprint/update/publication tooling, gates,
  // and Holodeck/Mechanical Coupling checks. All are owed by the build pipeline
  // or verification tooling, not the runtime `holonovel/src` server.
  "REQ-098", "REQ-108", "REQ-141", "REQ-142", "REQ-208",
  "REQ-299", "REQ-300", "REQ-301", "REQ-303",
  "REQ-313", "REQ-314", "REQ-394",
  // Vendor-manifest verification is verifier tooling (the §11.4 MANIFEST.md
  // checker), not server-runtime behavior.
  "REQ-451",
  // Conversion evidence verification (REQ-452), the §5.2 evidence-map
  // parity contract (REQ-453), and the intended-gap whitelist-discipline
  // guard (REQ-454) are builder/verifier tooling, not server-runtime
  // behavior.
  "REQ-452", "REQ-453", "REQ-454",
  // Source conversion tooling (REQ-670) is the generic Convert entry point
  // and Appendix G record validator owed by scripts/convert-source.ts and
  // scripts/lib/convert-pdf.ts, not runtime `holonovel/src` behavior.
  "REQ-670",
  // Durable-parts package emission (REQ-671) is repository build tooling owed
  // by scripts/emit-ruleset-package.mjs, ruleset-package.mjs, and
  // ruleset-registry.ts, not runtime `holonovel/src` behavior.
  "REQ-671",
  // Extraction coverage accounting (REQ-675) is builder/verifier tooling owed
  // by scripts/lib/ruleset-coverage.ts, check-ruleset-model.ts, and build
  // records, not runtime `holonovel/src` behavior.
  "REQ-675",
  // Lean-narrator integration (2026-09-26): extraction structural verification
  // (REQ-551) and extractor divergence flags (REQ-551a) are builder/verifier
  // pipeline contracts owed by the build tooling, not the runtime server.
  "REQ-551",
  "REQ-100", "REQ-146", "REQ-148", "REQ-149", "REQ-150",
  "REQ-158", "REQ-273", "REQ-274", "REQ-354",
  "REQ-369", "REQ-370", "REQ-371", "REQ-374", "REQ-375", "REQ-376",
  "REQ-377", "REQ-378",
  // §5.1 builder-side (2026-08-24 wave-1 triage): assumption-audit prompt is a
  // spec-level build-pipeline prompt (REQ-101); fixture-evolution is a
  // maintainer/verifier contract, not server-runtime (REQ-277).
  "REQ-101", "REQ-277",
  // §5.3 builder-side (2026-08-24 wave-2 triage): tool-surface economy and
  // consolidation are extraction-driven build decisions (REQ-021, REQ-110);
  // bounded-domain parameter documentation is a DECISIONS.md build record
  // (REQ-182). None are owed by the runtime `holonovel/src` server.
  "REQ-021", "REQ-110", "REQ-182",
  // §5.5 builder-side (2026-08-24 wave-3 triage): truncation-budget units are
  // a DECISIONS.md build record (REQ-180); evidence-record fields, evidence hash
  // commitment, and verifier model criteria are §10 independent-verification
  // contracts (REQ-211, REQ-275, REQ-276). Not owed by the runtime server.
  // REQ-137 gate classification was implemented 2026-09-25 (REQ-137b tools/list
  // filter) — removed from this list.
  "REQ-180", "REQ-211", "REQ-275", "REQ-276",
  // §5.6/§5.9 builder-side (2026-08-24 wave-4 triage): ruleset hash recording,
  // per-section content hashing, and Novel initialization order are build-time
  // DECISIONS.md records (§5.6/§5.9). Not owed by the runtime server.
  "REQ-044", "REQ-131", "REQ-302",
  // §5.6 builder-side (2026-08-24 wave-5 triage): ruleset-native personality
  // mapping is a RULESET_MODEL.md build record requiring a ruleset with native
  // constructs (REQ-127, exercised by manual T141). Not owed by the ruleset-free
  // runtime server.
  "REQ-127",
  // §5.6 builder-side (2026-08-24 wave-6 triage): adventure content validation
  // and drift detection are discovery/build-time processes (REQ-171, REQ-172);
  // adventure structure extraction is a §6.3 discovery heuristic (REQ-247).
  "REQ-171", "REQ-172", "REQ-247",
  // §5.2/§5.7 builder-side (2026-08-24 wave-8 triage): artifact version
  // identification and AGENTS.md structure are build records (REQ-270,
  // REQ-271); config default inheritance is a DECISIONS.md config-surface
  // record (REQ-416). Not owed by the runtime server.
  "REQ-270", "REQ-271", "REQ-416",
  // §5.8 builder-side (2026-08-24 wave-9 triage): suggestion-coverage audit
  // (REQ-114), synthesis rebuild contract (REQ-130), spec-driven update
  // consistency/population (REQ-228, REQ-243), convergence cache key (REQ-244),
  // and pre-computed synthesis manifest (REQ-245) are all build-time
  // DECISIONS.md/CONVERGENCE.md processes. Not owed by the runtime server.
  "REQ-114", "REQ-130", "REQ-228", "REQ-243", "REQ-244", "REQ-245",
  // §5.4 ruleset-dependent (2026-08-24 wave-11 disposition): the advancement
  // workflow (REQ-056) requires a ruleset with defined progression/leveling
  // tables; the workflow pattern itself is covered by character creation
  // (REQ-104). Not owed by the ruleset-free runtime server.
  "REQ-056",
  // §5.6 ruleset-dependent (spec-code comparison 2026-09-25, SC-6): builder-
  // defined NPC stat fields are derived from a ruleset's stat-block conventions
  // during discovery; the ruleset-free reference host's package format carries
  // no stat-block schema, so its NPC create/update surface exposes narrative
  // fields only. T130's only harness occurrence was the personality bundle,
  // which asserted nothing about stat fields — REQ-123 was a false bucket C.
  "REQ-123",
]);

function checkImplCoverage(text: string, reqIndex: Map<string, string>, sourceCites: Set<string>, exercisedIds: Set<string>): CoverageRow[] {
  const appF = parseAppendixFReqTests(text);
  const subMap = parseSubworkflowMap(text);
  const bodies = getReqBodies(text);

  // Collapse the REQ index to base REQs, remembering sub-parts.
  const baseMap = new Map<string, { title: string; subParts: string[] }>();
  for (const [reqId, title] of reqIndex) {
    const base = baseReq(reqId);
    if (!baseMap.has(base)) baseMap.set(base, { title: base === reqId ? title : title, subParts: [] });
    const entry = baseMap.get(base)!;
    if (reqId !== base) entry.subParts.push(reqId);
    else if (entry.title !== title) { /* keep first title */ }
  }

  const rows: CoverageRow[] = [];
  for (const [base, { title, subParts }] of baseMap) {
    const ids = [base, ...subParts];
    const cited = ids.some((id) => sourceCites.has(id));

    const specTests = new Set<string>();
    for (const id of ids) {
      for (const t of appF.get(id) ?? []) specTests.add(t);
      for (const t of subMap.get(id) ?? []) specTests.add(t);
    }
    const exercised = [...specTests].filter((t) => exercisedIds.has(t));

    const hasCheck = ids.some((id) => {
      const b = bodies.get(id)?.body ?? "";
      return CHECK_MARKERS.some((m) => b.includes(m));
    });

    let bucket: "A" | "B" | "C" | "D" | "E";
    if (!INTENDED_GAP_REQS.has(base)) {
      if (!cited) bucket = "A";
      else if (exercised.length > 0) bucket = "C";
      else bucket = "B";
      if (!hasCheck && bucket === "B") bucket = "D";
    } else {
      bucket = "E";
    }

    const section = sectionNameForReq(base, text);
    let disposition: string | undefined;
    if (section.startsWith("5.12")) {
      disposition = bucket === "A" ? "gap" : bucket === "B" ? "partial" : "implemented";
    }

    rows.push({
      reqId: base,
      title,
      section,
      bucket,
      subParts,
      exercisedTests: exercised,
      disposition,
    });
  }
  return rows;
}

// Render the register deterministically: no wall-clock stamp, so the committed
// artifact can be freshness-gated by byte comparison. The only provenance line
// is the spec hash, which changes with spec content, not with time or version.
function renderCoverageRegister(rows: CoverageRow[], specHash: string | null): string {
  const lines: string[] = [];
  lines.push("# REQ Coverage Register");
  lines.push("");
  if (specHash) lines.push(`Spec hash: ${specHash}`);
  lines.push("");
  lines.push("Bucket legend: A = certain gap (no source citation) · B = needs review (cited, no exercised test) · C = evidenced (cited + exercised) · D = spec-side (no `Check:` citation) · E = intended gap (builder/verifier-side, exempt from strict).");
  lines.push("");
  lines.push("| REQ | Title | Section | Bucket | Exercised tests | §5.12 disposition |");
  lines.push("|-----|-------|---------|--------|-----------------|-------------------|");
  for (const r of [...rows].sort((a, b) => reqNumeric(a.reqId) - reqNumeric(b.reqId))) {
    const title = r.subParts.length > 0 ? `${r.title} (${r.subParts.length} sub-part${r.subParts.length > 1 ? "s" : ""})` : r.title;
    lines.push(`| ${r.reqId} | ${title} | ${r.section} | ${r.bucket} | ${r.exercisedTests.join(", ") || "—"} | ${r.disposition ?? "—"} |`);
  }
  lines.push("");
  return lines.join("\n") + "\n";
}

function writeCoverageRegister(rows: CoverageRow[], specHash: string | null): string {
  const outDir = path.resolve(__dirname, "..", "spec", "audit");
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, "req-coverage.md");
  fs.writeFileSync(outPath, renderCoverageRegister(rows, specHash));
  return outPath;
}

// Freshness gate: the committed register must equal what the current audit
// renders. A stale register means a REQ, citation, or test-evidence change
// landed without regenerating the tracking surface (G4/B3 read it as baseline).
function checkCoverageRegisterFresh(rendered: string): string | null {
  const regPath = path.resolve(__dirname, "..", "spec", "audit", "req-coverage.md");
  let committed = "";
  try { committed = fs.readFileSync(regPath, "utf-8"); } catch { return "spec/audit/req-coverage.md is missing"; }
  if (committed !== rendered) {
    return "spec/audit/req-coverage.md is stale — regenerate with `npm run validate -- --write-register`";
  }
  return null;
}

// ─── Main ────────────────────────────────────────────────────────────────

// AGENTS.md's layer map must name every appendix, so the maintainer map cannot
// silently drift as appendices move between spec files.
function checkAgentsMapFreshness(): string[] {
  const issues: string[] = [];
  const agentsPath = path.resolve(__dirname, "..", "AGENTS.md");
  if (!fs.existsSync(agentsPath)) return issues;
  const specDir = path.resolve(__dirname, "..", "spec");
  const actual = new Set<string>();
  for (const name of fs.readdirSync(specDir)) {
    if (!/^appendices-.*\.md$/.test(name)) continue;
    for (const m of fs.readFileSync(path.join(specDir, name), "utf-8").matchAll(/^## Appendix ([A-Z]):/gm)) {
      actual.add(m[1]);
    }
  }
  const declared = new Set<string>();
  for (const line of fs.readFileSync(agentsPath, "utf-8").split("\n")) {
    if (!line.includes("appendices-")) continue;
    for (const m of line.matchAll(/([A-Z])\s*[–-]\s*([A-Z])/g)) {
      for (let c = m[1].charCodeAt(0); c <= m[2].charCodeAt(0); c++) declared.add(String.fromCharCode(c));
    }
    for (const m of line.matchAll(/\b([A-Z])\b/g)) declared.add(m[1]);
  }
  for (const l of [...actual].sort()) {
    if (!declared.has(l)) issues.push(`Appendix ${l} exists in the spec but is not named in the AGENTS.md layer map`);
  }
  return issues;
}

// REQ-153 / REQ-154a/b: the handoff documents are committed artifacts, so their
// required sections and footer are checkable here rather than by a live drill.
const HANDOFF_CLASSES = [
  { phrase: "config mismatch", marker: "mcpServers" },
  { phrase: "corrupted state file", marker: ".bak" },
  { phrase: "badge confusion", marker: "set_badge" },
  { phrase: "missing environment variables", marker: "TTRPG_" },
];

function handoffCommand(block: string): string | null {
  for (const m of block.matchAll(/`([^`]+)`/g)) {
    const cmd = m[1].trim();
    if (/^(npm run |npx tsx )/.test(cmd)) return cmd;
  }
  return null;
}

function checkHandoffDocs(text: string): string[] {
  const issues: string[] = [];
  const serverDir = path.resolve(__dirname, "..", "holonovel");

  // T186 — AGENTS.md troubleshooting (REQ-153).
  const agentsPath = path.join(serverDir, "AGENTS.md");
  let agents = "";
  try { agents = fs.readFileSync(agentsPath, "utf-8"); } catch { return [`ERROR: T186 — holonovel/AGENTS.md unreadable`]; }
  const sectionStart = agents.indexOf("\n## Troubleshooting");
  if (sectionStart === -1) {
    issues.push("ERROR: T186 — holonovel/AGENTS.md has no '## Troubleshooting' section");
  } else {
    const next = agents.indexOf("\n## ", sectionStart + 1);
    const section = agents.slice(sectionStart, next === -1 ? undefined : next);
    const blocks = section.split(/^### /m).slice(1);
    for (const cls of HANDOFF_CLASSES) {
      const block = blocks.find((b) => b.toLowerCase().includes(cls.phrase));
      if (!block) {
        issues.push(`ERROR: T186 — Troubleshooting has no '${cls.phrase}' subsection`);
        continue;
      }
      if (!block.toLowerCase().includes(cls.marker.toLowerCase())) {
        issues.push(`ERROR: T186 — '${cls.phrase}' subsection carries no recovery step (expected ${cls.marker})`);
      }
      const cmd = handoffCommand(block);
      if (cmd === null) {
        issues.push(`ERROR: T186 — '${cls.phrase}' subsection carries no verification command`);
      } else {
        const named = cmd.match(/holonovel\/scripts\/([\w.-]+\.ts)/);
        if (named && !fs.existsSync(path.join(serverDir, "scripts", named[1]))) {
          issues.push(`ERROR: T186 — '${cls.phrase}' verification command names missing ${named[0]}`);
        }
      }
    }
  }

  // T187 — README handoff content (REQ-154a/b).
  const readmePath = path.join(serverDir, "README.md");
  let readme = "";
  try { readme = fs.readFileSync(readmePath, "utf-8"); } catch { return [...issues, `ERROR: T187 — holonovel/README.md unreadable`]; }
  if (!/^## (Requirements|Install|Prerequisites|Setup)/m.test(readme)) issues.push("ERROR: T187 — README has no prerequisites/setup section");
  const jsonBlocks = [...readme.matchAll(/```json\n([\s\S]*?)```/g)].map((m) => m[1]);
  if (!jsonBlocks.some((b) => b.includes('"mcpServers"') && b.includes('"command"') && b.includes('"args"'))) {
    issues.push("ERROR: T187 — README has no mcpServers block with command and args");
  }
  if (!/(TTRPG_SEED|Deterministic PRNG seed)/i.test(readme)) issues.push("ERROR: T187 — README does not state the RNG continuity contract");
  if (!/badge/i.test(readme)) issues.push("ERROR: T187 — README does not describe the badge model");
  if (!/(## Data|persistence|survives restart)/i.test(readme)) issues.push("ERROR: T187 — README does not describe the state model");

  const licenseStart = readme.search(/^## License$/m);
  if (licenseStart === -1) {
    issues.push("ERROR: T187 — README has no '## License' section");
  } else {
    const license = readme.slice(licenseStart);
    if (!/^Canonical origin:/m.test(license)) issues.push("ERROR: T187 — License lacks the canonical-origin line");
    if (!/\bMIT\b/.test(license)) issues.push("ERROR: T187 — License lacks the MIT statement");
    if (!license.includes("Built from:")) issues.push("ERROR: T187 — License lacks the literal 'Built from:' lead-in");
    if (!/\[RSS\]\(https?:/.test(license)) issues.push("ERROR: T187 — License lacks the RSS link");
    if (!/Last updated: \d{4}-\d{2}-\d{2}/.test(license)) issues.push("ERROR: T187 — License lacks the last-updated date");

    const uStart = text.indexOf("## Appendix U");
    if (uStart === -1) {
      issues.push("ERROR: T187 — Appendix U content licenses not found in the assembled spec");
    } else {
      const uNext = text.indexOf("\n## Appendix ", uStart + 1);
      const appendixU = text.slice(uStart, uNext === -1 ? undefined : uNext);
      const sources = [...appendixU.matchAll(/^\| ([^|]+?) \| [^|]+ \| [^|]+ \| [^|]+ \|$/gm)]
        .map((m) => m[1].trim())
        .filter((s) => s !== "Source");
      for (const source of sources) {
        if (!license.includes(source)) issues.push(`ERROR: T187 — License is missing the Appendix U source '${source}'`);
      }
    }
  }
  return issues;
}

// T205 (REQ-082b) — the DECISIONS.md section-token mapping must agree with the
// runtime briefing registry that `spec_health.section_tokens` and the
// `[INVALID_INPUT]` enumeration are built from. The two layer values are the
// ones the table uses today; a third is a deliberate fail-loud signal that the
// check needs amending, not a silent pass.
const BRIEFING_LAYERS = new Set(["critical", "supplementary"]);

function checkBriefingTokenRegistry(): string[] {
  const issues: string[] = [];
  const serverDir = path.resolve(__dirname, "..", "holonovel");

  let decisions = "";
  try { decisions = fs.readFileSync(path.join(serverDir, "DECISIONS.md"), "utf-8"); }
  catch { return ["ERROR: T205 — holonovel/DECISIONS.md unreadable"]; }
  const lines = decisions.split("\n");
  const headerAt = lines.findIndex((l) =>
    /^\|\s*#\s*\|\s*Token\s*\|\s*REQ-109 group\s*\|\s*Layer\s*\|/.test(l));
  if (headerAt === -1) {
    return ["ERROR: T205 — holonovel/DECISIONS.md carries no '# | Token | REQ-109 group | Layer' table"];
  }
  const documented: Array<{ n: number; token: string }> = [];
  for (let i = headerAt + 1; i < lines.length; i++) {
    const line = lines[i]!;
    if (!line.startsWith("|")) break;
    const cells = line.split("|").map((c) => c.trim());
    if (cells.length < 6 || /^:?-+:?$/.test(cells[1]!)) continue;
    const n = Number(cells[1]);
    const token = (cells[2] ?? "").replace(/`/g, "");
    if (!Number.isInteger(n) || !token) {
      issues.push(`ERROR: T205 — DECISIONS.md table row ${i + 1} carries no numeric '#' or no token`);
      continue;
    }
    if (!cells[3]) issues.push(`ERROR: T205 — DECISIONS.md row '${token}' carries no REQ-109 group label`);
    if (!BRIEFING_LAYERS.has(cells[4] ?? "")) {
      issues.push(`ERROR: T205 — DECISIONS.md row '${token}' carries layer '${cells[4]}' outside critical/supplementary`);
    }
    documented.push({ n, token });
  }
  if (documented.length === 0) return [...issues, "ERROR: T205 — the DECISIONS.md token table carries no rows"];
  if (documented.some((row, k) => row.n !== k + 1)) {
    issues.push("ERROR: T205 — the DECISIONS.md '#' column is not contiguous 1..N");
  }

  let src = "";
  try {
    const root = path.join(serverDir, "src");
    src = fs.readFileSync(path.join(root, "index.ts"), "utf-8") + "\n" + fs.readFileSync(path.join(root, "core", "server-helpers.ts"), "utf-8") + "\n" + fs.readFileSync(path.join(root, "tools", "diagnostics.ts"), "utf-8");
  } catch { return [...issues, "ERROR: T205 — holonovel/src/index.ts or src/core/server-helpers.ts unreadable"]; }
  const sectionsAt = src.indexOf("const BRIEFING_SECTIONS");
  const viewAt = src.indexOf("const BRIEFING_VIEW_TOKENS");
  const byTokenAt = src.indexOf("const BRIEFING_BY_TOKEN");
  if (sectionsAt === -1 || viewAt === -1 || byTokenAt === -1 || !(sectionsAt < viewAt && viewAt < byTokenAt)) {
    return [...issues, "ERROR: T205 — the briefing registry markers (BRIEFING_SECTIONS / BRIEFING_VIEW_TOKENS / BRIEFING_BY_TOKEN) are missing or out of order"];
  }
  const sections = [...src.slice(sectionsAt, viewAt).matchAll(/^\s+token:\s*"([^"]+)",?\s*$/gm)]
    .map((m) => m[1]!);
  const views = [...src.slice(viewAt, byTokenAt).matchAll(/token:\s*"([^"]+)"/g)].map((m) => m[1]!);
  if (sections.length === 0) {
    return [...issues, "ERROR: T205 — the BRIEFING_SECTIONS registry body carries no token literals"];
  }
  const threadAt = sections.indexOf("narrative_threads");
  if (threadAt === -1) {
    // Req-186a inserts the view tokens after this section only; without it the
    // set the server builds is not the set the table could be compared against.
    return [...issues, "ERROR: T205 — the registry has no narrative_threads section, so the view tokens are not composed and the comparison would be false"];
  }
  const runtime = [...sections];
  runtime.splice(threadAt + 1, 0, ...views);
  if (JSON.stringify(documented.map((row) => row.token)) !== JSON.stringify(runtime)) {
    issues.push("ERROR: T205 — the DECISIONS.md token table order or set differs from the runtime briefing registry order");
  }

  // Clause (e): the unknown-token rejection enumerates the same identifier. A
  // static read can only see the interpolation, not that the value reaches a
  // client — the live drill is recorded as unclaimed in dispositions.md.
  const rejection = src.match(/^.*INVALID_INPUT.*[Uu]nknown section token.*$/m);
  if (!rejection) issues.push("ERROR: T205 — the unknown-token rejection message is absent");
  else if (!rejection[0].includes("VALID_BRIEFING_TOKENS")) {
    issues.push("ERROR: T205 — the unknown-token rejection does not enumerate VALID_BRIEFING_TOKENS");
  }
  return issues;
}

// T297 (REQ-277) — the fixture RNG witness tables and the golden transcript's
// seed-pinned dice must reproduce the generator Appendix B.4 documents:
// `state ← (state × 1664525 + 1013904223) mod 2³²`, dN draw `⌊next() × N⌋ + 1`.
function witnessDraws(seed: number, count: number, faces: number): number[] {
  const out: number[] = [];
  let state = seed;
  for (let i = 0; i < count; i++) {
    state = (state * 1664525 + 1013904223) % 4294967296;
    out.push(Math.floor((state / 4294967296) * faces) + 1);
  }
  return out;
}

function witnessRegion(text: string, heading: string): string | null {
  const at = text.indexOf(heading);
  if (at === -1) return null;
  const rest = text.slice(at + heading.length);
  const stop = rest.search(/^### |^---/m);
  return stop === -1 ? rest : rest.slice(0, stop);
}

function checkFixtureWitness(text: string): string[] {
  const issues: string[] = [];
  const regions: Array<{ name: string; body: string }> = [];
  for (const [name, heading] of [["B.4", "### B.4 "], ["N.4", "### N.4 "]] as const) {
    const body = witnessRegion(text, heading);
    if (body === null) { issues.push(`ERROR: T297 — Appendix ${name} RNG witness region is absent`); continue; }
    regions.push({ name, body });
  }

  let rows = 0;
  for (const region of regions) {
    const lines = region.body.split("\n");
    const headerAt = lines.findIndex((l) => /^\|\s*Seed\s*\|/i.test(l));
    if (headerAt === -1) { issues.push(`ERROR: T297 — Appendix ${region.name} carries no '| Seed |' header`); continue; }
    const columns = lines[headerAt]!.split("|").map((c) => c.trim()).slice(2, -1);
    const faces: number[] = [];
    for (const column of columns) {
      const m = column.match(/d(\d+)/i);
      if (!m) { issues.push(`ERROR: T297 — Appendix ${region.name} column '${column}' names no die`); faces.push(0); continue; }
      faces.push(Number(m[1]));
    }
    for (let i = headerAt + 1; i < lines.length; i++) {
      const line = lines[i]!;
      if (!line.startsWith("|")) break;
      const cells = line.split("|").map((c) => c.trim());
      if (cells.length < 3 || /^:?-+:?$/.test(cells[1]!)) continue;
      const seed = Number(cells[1]);
      if (!Number.isInteger(seed)) { issues.push(`ERROR: T297 — Appendix ${region.name} row has no numeric seed`); continue; }
      rows++;
      for (let c = 0; c < faces.length; c++) {
        const want = faces[c]!;
        const listed = (cells[c + 2] ?? "").split(",").map((s) => Number(s.trim())).filter((n) => Number.isFinite(n));
        if (want === 0) continue;
        if (want !== 6 && want !== 20) {
          issues.push(`ERROR: T297 — Appendix ${region.name} seed ${seed} names d${want}; the check implements d6 and d20 only`);
          continue;
        }
        const expected = witnessDraws(seed, listed.length, want);
        if (JSON.stringify(expected) !== JSON.stringify(listed)) {
          issues.push(`ERROR: T297 — Appendix ${region.name} seed ${seed} d${want} row reads [${listed.join(", ")}]; the generator yields [${expected.join(", ")}]`);
        }
      }
    }
  }
  if (rows === 0) issues.push("ERROR: T297 — no witness rows were read from the fixture appendices");

  // Transcript arrays: nearest-preceding `"seed": N` within the same response
  // block. Every bracketed array in the B.3 transcript is a d6 roll today; the
  // die size is pinned rather than inferred, so an unsupported die is loud.
  let arrays = 0;
  const seedRe = /"seed"\s*:\s*(\d+)/g;
  for (const m of text.matchAll(seedRe)) {
    const seed = Number(m[1]);
    const window = text.slice(m.index! + m[0].length, m.index! + m[0].length + 400);
    const die = window.match(/\b(\d+)d(\d+)\b/);
    const dice = window.match(/\[(\d+(?:\s*,\s*\d+)+)\]/);
    if (!dice) continue;
    const listed = dice[1]!.split(",").map((s) => Number(s.trim()));
    if (listed.length < 2) continue;
    arrays++;
    if (die && Number(die[2]) !== 6) {
      issues.push(`ERROR: T297 — a transcript roll under seed ${seed} names d${die[2]}; the check pins d6 for transcript arrays`);
      continue;
    }
    const expected = witnessDraws(seed, listed.length, 6);
    if (JSON.stringify(expected) !== JSON.stringify(listed)) {
      issues.push(`ERROR: T297 — the transcript die array under seed ${seed} reads [${listed.join(", ")}]; the generator yields [${expected.join(", ")}]`);
    }
  }
  if (arrays === 0) issues.push("ERROR: T297 — no seed-pinned transcript die array was read");
  return issues;
}

const BRANCH_BASELINE_PATH = path.resolve(__dirname, "..", "spec", "audit", "branch-coverage-baseline.json");

function branchBaseRef(): string {
  const argv = process.argv.slice(2);
  const index = argv.indexOf("--base");
  const flag = index >= 0 && index + 1 < argv.length ? argv[index + 1]! : null;
  return flag ?? process.env.HOLONOVEL_VALIDATE_BASE ?? "HEAD";
}

function loadBaseSpec(ref: string): string {
  try {
    return execFileSync("git", ["show", `${ref}:holonovel.md`], { cwd: path.resolve(__dirname, ".."), encoding: "utf-8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] });
  } catch {
    console.error(`ERROR: cannot read base spec at ${ref}:holonovel.md — pass --base <ref> or set HOLONOVEL_VALIDATE_BASE`);
    process.exit(2);
  }
}

function loadBranchTags() {
  const files: Array<{ path: string; text: string }> = [];
  const root = path.resolve(__dirname, "..");
  for (const dir of [path.join(root, "holonovel", "scripts"), path.join(root, "scripts")]) {
    for (const file of walkTsFilesRaw(dir)) {
      files.push({ path: path.relative(root, file).split(path.sep).join("/"), text: fs.readFileSync(file, "utf-8") });
    }
  }
  return extractBranchTagBindings(files);
}

function loadBranchBaseline(): BranchCoverageBaseline {
  if (!fs.existsSync(BRANCH_BASELINE_PATH)) return { version: 1, entries: {} };
  return JSON.parse(fs.readFileSync(BRANCH_BASELINE_PATH, "utf-8")) as BranchCoverageBaseline;
}

function branchAuditResult(text: string) {
  const ref = branchBaseRef();
  const baseSpec = loadBaseSpec(ref);
  return auditBranchCoverage({ currentSpec: text, baseSpec, tags: loadBranchTags(), baseline: loadBranchBaseline() });
}

function main(): void {
  const text = readSpec();
  const branchWrite = process.argv.includes("--write-branch-baseline");
  const branchReport = process.argv.includes("--branch-report");
  if (branchWrite) {
    const reasonIndex = process.argv.indexOf("--reason");
    const reason = reasonIndex >= 0 && reasonIndex + 1 < process.argv.length ? process.argv[reasonIndex + 1] : null;
    if (!reason || !reason.trim()) {
      console.error("validate: --write-branch-baseline requires --reason <text>");
      process.exit(1);
    }
    const baseSpec = loadBaseSpec(branchBaseRef());
    const built = buildBranchBaseline({
      currentSpec: text,
      baseSpec,
      tags: loadBranchTags(),
      reason,
      existing: loadBranchBaseline(),
    });
    fs.mkdirSync(path.dirname(BRANCH_BASELINE_PATH), { recursive: true });
    fs.writeFileSync(BRANCH_BASELINE_PATH, `${JSON.stringify(built.baseline, null, 2)}\n`);
    console.log(`branch-coverage baseline written: ${Object.keys(built.baseline.entries).length} REQ entries`);
    if (built.removed.length > 0) console.log(`removed need-tag/obsolete entries: ${built.removed.join(", ")}`);
    process.exit(0);
  }
  if (branchReport) {
    const result = branchAuditResult(text);
    for (const finding of result.findings) console.log(`BRANCH: ${finding}`);
    console.log(`branch-coverage report: ${result.findings.length} finding(s), ${Object.keys(result.unbound).length} REQ(s) with unbound branches`);
    process.exit(0);
  }
  let errors = 0;
  let warnings = 0;

  const reqIndex = extractReqIndex(text);
  const citedReqs = findReqCitations(text);

  // A cited REQ is valid if it exists in Appendix E OR (for group references
  // ≤8 chars like REQ-001a or REQ-003) a longer sub-REQ exists with that prefix.
  // Full sub-REQ IDs (≥9 chars) that are not in the manifest remain errors.
  const reqKeys = [...reqIndex.keys()];
  const isDefined = (cited: string): boolean => {
    if (reqIndex.has(cited)) return true;
    if (cited.length < 9) return reqKeys.some((k) => k.startsWith(cited) && k.length > cited.length);
    return false;
  };
  const undefinedReqs = new Set([...citedReqs].filter((r) => !isDefined(r)));
  const uncitedReqs = new Set([...reqIndex.keys()].filter((r) => !citedReqs.has(r)));

  console.log("=== REQ MANIFEST ===\n");
  if (undefinedReqs.size > 0) {
    for (const r of [...undefinedReqs].sort()) console.log(`ERROR: ${r} cited but not defined in Appendix E`);
    errors += undefinedReqs.size;
  }
  if (uncitedReqs.size > 0) {
    for (const r of [...uncitedReqs].sort()) console.log(`WARNING: ${r} defined in Appendix E but never cited`);
    warnings += uncitedReqs.size;
  }
  if (undefinedReqs.size === 0 && uncitedReqs.size === 0) console.log("PASS: All REQ citations resolve; all defined REQs are cited");
  console.log(`PASS: Appendix E manifest contains ${reqIndex.size} REQ rows`);

  const branchIssues = branchAuditResult(text).findings;
  if (branchIssues.length > 0) {
    console.log("\n=== BRANCH COVERAGE ===\n");
    for (const issue of branchIssues) console.log(`ERROR: ${issue}`);
    errors += branchIssues.length;
  } else {
    console.log("PASS: Branch coverage tags and baseline are current");
  }

  const testIds = extractTestIds(text);
  const citedTests = findTestCitations(text);
  const undefinedTests = new Set([...citedTests].filter((t) => !testIds.has(t)));
  const uncitedTests = new Set([...testIds].filter((t) => !citedTests.has(t)));

  if (undefinedTests.size > 0) {
    for (const t of [...undefinedTests].sort()) console.log(`ERROR: ${t} cited but not in Section 7 test table`);
    errors += undefinedTests.size;
  }
  if (uncitedTests.size > 0) {
    for (const t of [...uncitedTests].sort()) console.log(`WARNING: ${t} in Section 7 but never cited elsewhere`);
    warnings += uncitedTests.size;
  }
  if (undefinedTests.size === 0 && uncitedTests.size === 0) console.log("PASS: All test ID citations resolve; all test IDs are cited");

  const headings = extractHeadings(text);
  const tocEntries = extractTocEntries(text);
  const headingTextsSet = new Set(headings.map((h) => h[1]));
  const tocSet = new Set(tocEntries);
  const missingHeadings = [...tocSet].filter((h) => !headingTextsSet.has(h)).sort();
  if (missingHeadings.length > 0) {
    for (const entry of missingHeadings) console.log(`ERROR: TOC entry '${entry}' not found in headings`);
    errors += missingHeadings.length;
  } else console.log("PASS: All TOC entries resolve to headings");

  console.log("\n=== REQ BLOCK INTEGRITY ===\n");
  const grammarIssues = checkReqIdGrammar(text);
  if (grammarIssues.length > 0) { for (const issue of grammarIssues) console.log(`ERROR: ${issue}`); errors += grammarIssues.length; }
  else console.log("PASS: All REQ IDs conform to REQ-NNN / REQ-NNNl / REQ-NNNlN grammar");

  const duplicateReqIds = findDuplicateReqIds(text);
  if (duplicateReqIds.length > 0) {
    for (const id of duplicateReqIds) console.log(`ERROR: duplicate REQ header: ${id} — extractReqBodies keeps only the last body`);
    errors += duplicateReqIds.length;
  } else console.log("PASS: No duplicate REQ headers");

  const emptyBodyIssues = checkEmptyReqBodies(text);
  if (emptyBodyIssues.length > 0) { for (const issue of emptyBodyIssues) console.log(`ERROR: ${issue}`); errors += emptyBodyIssues.length; }
  else console.log("PASS: No REQ blocks with empty bodies");

  const truncBodyIssues = checkTruncatedReqBodies(text);
  if (truncBodyIssues.length > 0) { for (const issue of truncBodyIssues) console.log(`ERROR: ${issue}`); errors += truncBodyIssues.length; }
  else console.log("PASS: No REQ bodies begin with a lowercase letter (truncated lead)");

  const decisionsCiteIssues = checkDecisionsCitations(text);
  if (decisionsCiteIssues.length > 0) { for (const issue of decisionsCiteIssues) console.log(`ERROR: ${issue}`); errors += decisionsCiteIssues.length; }
  else console.log("PASS: All DECISIONS.md section citations resolve to §9 sections (1)–(6)");

  const blockIssues = checkReqBlocks(text);
  if (blockIssues.length > 0) { for (const issue of blockIssues) console.log(`ERROR: ${issue}`); errors += blockIssues.length; }
  else console.log("PASS: All requirement blocks follow canonical shape");

  console.log("\n=== REQ SHAPE (SDD STRICT) ===\n");
  const reqsWithSentences = extractReqBodiesWithSentences(text);
  const shapeIssues = checkReqShape(reqsWithSentences);
  if (shapeIssues.length > 0) {
    for (const issue of shapeIssues) {
      const isSoft = issue.includes("review for splitting");
      if (sddStrict && !isSoft) { console.log(`ERROR: ${issue}`); errors++; }
      else { console.log(`WARNING: ${issue}`); warnings++; }
    }
  } else if (sddStrict) { console.log("PASS: All REQs satisfy SDD shape constraints"); }

  console.log("\n=== SPEC AUTHORING VIOLATIONS ===\n");
  const specViolations = checkSpecViolations(text);
  if (specViolations.length > 0) {
    for (const issue of specViolations) {
      if (sddStrict) { console.log(`ERROR: ${issue}`); errors++; }
      else { console.log(`WARNING: ${issue}`); warnings++; }
    }
  } else { console.log("PASS: No spec authoring violations detected"); }

  console.log("\n=== REQ FAMILY CHECK COVERAGE ===\n");
  const familyCheckIssues = checkFamilyCheckCoverage(text);
  if (familyCheckIssues.length > 0) {
    for (const issue of familyCheckIssues) console.log(`ERROR: ${issue}`);
    errors += familyCheckIssues.length;
  } else { console.log("PASS: Every REQ family carries a _Check: trailer"); }

  console.log("\n=== REQ-BODY CONTENT SCAN ===\n");
  const proceduralIssues = checkReqProceduralContent(text);
  const defaultClauseIssues = checkReqDefaultClauses(text);
  const workedExampleIssues = checkReqWorkedExamples(text);
  const thresholdIssues = checkReqThresholds(text);
  for (const issue of proceduralIssues) console.log(`ERROR: ${issue}`);
  for (const issue of defaultClauseIssues) console.log(`ERROR: ${issue}`);
  for (const issue of workedExampleIssues) console.log(`ERROR: ${issue}`);
  for (const issue of thresholdIssues) console.log(`ERROR: ${issue}`);
  errors += proceduralIssues.length + defaultClauseIssues.length + workedExampleIssues.length + thresholdIssues.length;
  if (proceduralIssues.length + defaultClauseIssues.length + workedExampleIssues.length + thresholdIssues.length === 0) {
    console.log("PASS: No procedural, default-clause, worked-example, or unbounded-threshold content in REQ bodies");
  } else {
    console.log(`REQ-body content scan: ${proceduralIssues.length} procedural, ${defaultClauseIssues.length} default-clause, ${workedExampleIssues.length} worked-example, ${thresholdIssues.length} unbounded-threshold`);
  }

  console.log("\n=== AMBIGUITY SCAN ===\n");
  const ambiguityIssues = checkAmbiguity(reqsWithSentences);
  if (ambiguityIssues.length > 0) {
    for (const issue of ambiguityIssues) console.log(`WARNING: ${issue}`);
    warnings += ambiguityIssues.length;
  } else { console.log("PASS: No ambiguous or hedging language detected in REQ bodies"); }

  console.log("\n=== CROSS-REFERENCE AUDIT ===\n");
  const xrefIssues = checkCrossRefs(text);
  if (xrefIssues.length > 0) {
    for (const issue of xrefIssues) console.log(`ERROR: ${issue}`);
    errors += xrefIssues.length;
  } else { console.log("PASS: No dangling citations or orphan REQs"); }

  console.log("\n=== EVIDENCE-HOME PARITY ===\n");
  const evidenceIssues = checkEvidenceHomes(text);
  if (evidenceIssues.length > 0) {
    for (const issue of evidenceIssues) console.log(`ERROR: ${issue}`);
    errors += evidenceIssues.length;
  } else { console.log("PASS: Every §8 workflow has a declared evidence home in §9"); }

  console.log("\n=== ASSUMPTION AUDIT ===\n");
  const assumptionIssues = checkAssumptions(text);
  if (assumptionIssues.length > 0) {
    for (const issue of assumptionIssues) console.log(`WARNING: ${issue}`);
    warnings += assumptionIssues.length;
  } else { console.log("PASS: No structural assumption patterns detected"); }

  const terms = extractTerminology(text);

  const noProofread = process.argv.includes("--no-proofread");
  let proofreadTotal = 0;

  console.log("\n=== PROOFREADING ===\n");
  if (noProofread) {
    console.log("SKIPPED: proofreading disabled (--no-proofread)");
  } else {
    const proof = consolidateProofreading(text, reqsWithSentences, terms);
    proofreadTotal = Object.values(proof).reduce((n, arr) => n + arr.length, 0);

  const proofCats: [string[], string, string][] = [
    [proof.passive, "PASS: Passive voice within threshold", "WARNING"],
    [proof.modal, "PASS: Modal verb consistency", "WARNING"],
    [proof.xref, "PASS: Cross-reference format consistent", "WARNING"],
    [proof.doubleNeg, "PASS: No double negatives detected", "WARNING"],
    [proof.sentLen, "PASS: Sentence length within bounds", "WARNING"],
    [proof.condStack, "PASS: No condition stacking detected", "WARNING"],
    [proof.emptySec, "PASS: No empty sections detected", "WARNING"],
    [proof.pronoun, "PASS: No ambiguous pronoun references", "WARNING"],
    [proof.termDrift, "PASS: Term usage consistent with Terminology table", "WARNING"],
    [proof.readability, "PASS: Readability within grade threshold", "WARNING"],
    [proof.proseReadability, "PASS: Narrative prose within grade-12 threshold", "WARNING"],
    [proof.referenceProse, "PASS: Reference prose within grade-18 threshold", "WARNING"],
    [proof.referenceSentLen, "PASS: Reference prose sentence length within limit", "WARNING"],
    [proof.referenceCondStack, "PASS: Reference prose condition stacking within limit", "WARNING"],
  ];
  for (const [iss, passMsg, level] of proofCats) {
    if (iss.length > 0) {
      for (const i of iss) console.log(`${level}: ${i}`);
      warnings += iss.length;
    } else { console.log(passMsg); }
  }
  }

  const sepIssues = checkSeparators(text);
  if (sepIssues.length > 0) { for (const issue of sepIssues) console.log(`WARNING: ${issue}`); warnings += sepIssues.length; }
  else console.log("PASS: All sections separated by ---");

  const versionIssues = checkSpecVersionFormat(text);
  if (versionIssues.length > 0) { for (const issue of versionIssues) console.log(`ERROR: ${issue}`); errors += versionIssues.length; }
  else console.log("PASS: All REQ spec versions populated");

  const staleRefIssues = checkStaleGateReferences(text);
  if (staleRefIssues.length > 0) { for (const issue of staleRefIssues) console.log(`WARNING: ${issue}`); warnings += staleRefIssues.length; }

  const indepIssues = checkIndependentVerificationCoverage(text);
  if (indepIssues.length > 0) {
    for (const issue of indepIssues) {
      if (sddStrict) { console.log(`ERROR: ${issue}`); errors++; }
      else { console.log(`WARNING: ${issue}`); warnings++; }
    }
  } else console.log("PASS: §10 executes every §8 verification workflow");

  // Source-license parity: Appendix U ↔ §11.4 table ↔ vendor tree ↔ README.
  try {
    const narrativeDir = path.resolve(import.meta.dirname, "..", "holonovel", "narrative_world_model", "narrative");
    const manifestPath = path.resolve(import.meta.dirname, "..", "holonovel", "narrative_world_model", "MANIFEST.md");
    const readmePath = path.resolve(import.meta.dirname, "..", "README.md");
    const uRows = text.split("\n").flatMap((line) => {
      const cells = line.split("|").map((c) => c.trim());
      if (cells.length !== 6) return [];
      const kind = cells[2];
      if (!["Narrative frameworks", "Ruleset data", "World model conventions", "Borrowed mechanics"].includes(kind)) return [];
      return [{ source: cells[1], kind, license: cells[3], copyright: cells[4] }];
    });
    const s114 = extractSection(text, /^###\s*11\.4\s/);
    const s114Rows = s114.split("\n").flatMap((line) => {
      const cells = line.split("|").map((c) => c.trim());
      if (cells.length !== 5) return [];
      if (!/^[A-Za-z]/.test(cells[1])) return [];
      if (/^(Source|Dungeon World SRD)$/.test(cells[1]) && cells[1] === "Source") return [];
      return [{ source: cells[1] }];
    });
    // Header-indexed: the manifest gains columns (the Source URL provenance
    // column, REQ-451a), so a positional cell count would silently drop rows.
    const manifestLines = fs.readFileSync(manifestPath, "utf-8").split("\n");
    const manifestHeader = manifestLines.find((line) => /^\|\s*Source\s*\|/.test(line));
    const manifestCols = new Map<string, number>();
    if (manifestHeader) {
      manifestHeader.split("|").map((c) => c.trim()).forEach((c, i) => {
        if (c) manifestCols.set(c.toLowerCase(), i);
      });
    }
    const manifestRows = manifestCols.has("source") && manifestCols.has("file")
      ? manifestLines.flatMap((line) => {
          if (!line.startsWith("|") || /^\|[\s-]+\|/.test(line)) return [];
          const cells = line.split("|").map((c) => c.trim());
          const source = cells[manifestCols.get("source")!] ?? "";
          const file = cells[manifestCols.get("file")!] ?? "";
          if (!source || !file || source.toLowerCase() === "source") return [];
          return [{ source, module: cells[manifestCols.get("module")!] ?? "", file }];
        })
      : [];
    const vendorDirs = fs.readdirSync(narrativeDir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => ({ name: d.name, hasLicense: fs.existsSync(path.join(narrativeDir, d.name, "LICENSE")) }));
    const footer: string[] = [];
    const lines = fs.readFileSync(readmePath, "utf-8").split("\n");
    const licenseHeading = lines.findIndex((l) => /^##\s+License\b/.test(l.trim()));
    const startLine = lines.findIndex((l, i) =>
      (licenseHeading === -1 || i > licenseHeading) && l.includes("Built from:"));
    if (startLine >= 0) {
      const bulletSources: string[] = [];
      for (let i = startLine + 1; i < lines.length; i++) {
        const trimmed = lines[i].trim();
        if (/^\[RSS\]/.test(trimmed) || trimmed.includes("Last updated:")) break;
        if (/^-\s+/.test(trimmed)) bulletSources.push(trimmed.replace(/^-\s+/, ""));
      }
      if (bulletSources.length > 0) {
        footer.push(...bulletSources);
      } else {
        const chunks: string[] = [];
        for (let i = startLine; i < lines.length; i++) {
          if (i > startLine && (/^\[RSS\]/.test(lines[i].trim()) || lines[i].includes("Last updated:"))) break;
          const chunk = i === startLine
            ? lines[i].slice(lines[i].indexOf("Built from:") + "Built from:".length)
            : lines[i];
          if (i > startLine && !chunk.trim()) break;
          chunks.push(chunk.trim());
        }
        const joined = chunks.join(" ").replace(/\.$/, "");
        const split = (s: string): string[] => {
          const out: string[] = [];
          let depth = 0, cur = "";
          for (const ch of s) {
            if (ch === "(") depth++;
            if (ch === ")") depth = Math.max(0, depth - 1);
            if (ch === "," && depth === 0) { out.push(cur); cur = ""; } else cur += ch;
          }
          out.push(cur);
          return out;
        };
        for (let part of split(joined)) {
          part = part.replace(/^and\s+/i, "").trim();
          if (part) footer.push(part);
        }
      }
    }
    const licenseIssues = checkLicenseSourceParity({ uRows, s114Rows, manifestRows, vendorDirs, readmeSources: footer });
    if (licenseIssues.length > 0) {
      for (const issue of licenseIssues) {
        if (sddStrict) { console.log(`ERROR: ${issue}`); errors++; }
        else { console.log(`WARNING: ${issue}`); warnings++; }
      }
    } else console.log("PASS: Appendix U, §11.4, vendor tree, and README agree");
  } catch (e: any) {
    if (sddStrict) {
      console.log(`ERROR: license-source parity check failed: ${e?.message ?? e}`);
      errors++;
    } else {
      console.log(`WARNING: license-source parity check skipped: ${e?.message ?? e}`);
      warnings++;
    }
  }

  const appendixIssues = checkAppendixRange(text);
  if (appendixIssues.length > 0) { for (const issue of appendixIssues) console.log(`WARNING: ${issue}`); warnings += appendixIssues.length; }

  const countIssues = checkStaleCounts(text);
  if (countIssues.length > 0) { for (const issue of countIssues) console.log(`WARNING: ${issue}`); warnings += countIssues.length; }

  const propGroupCountIssues = checkPropertyGroupCount(text);
  if (propGroupCountIssues.length > 0) { for (const issue of propGroupCountIssues) console.log(`WARNING: ${issue}`); warnings += propGroupCountIssues.length; }

  const phaseMapCountIssues = checkBuildPhaseMapCounts(
    fs.readFileSync(path.resolve(import.meta.dirname, "..", "spec", "build-phase-map.md"), "utf-8"),
    fs.readFileSync(path.resolve(import.meta.dirname, "..", "spec", "02-requirements.md"), "utf-8"),
  );
  if (phaseMapCountIssues.length > 0) { for (const issue of phaseMapCountIssues) console.log(`WARNING: ${issue}`); warnings += phaseMapCountIssues.length; }

  const phaseMapHashIssues = checkPhaseMapHash();
  if (phaseMapHashIssues.length > 0) { for (const issue of phaseMapHashIssues) console.log(`WARNING: ${issue}`); warnings += phaseMapHashIssues.length; }
  else { console.log("PASS: build-phase-map content hash is current"); }

  console.log("\n=== BASE-CAPABILITY DEFAULTS ===\n");
  const baseCapIssues = checkBaseCapabilityDefaults(text);
  if (baseCapIssues.length > 0) {
    for (const issue of baseCapIssues) console.log(`ERROR: ${issue}`);
    errors += baseCapIssues.length;
  } else { console.log("PASS: No default values in §5.21–§5.23 REQ bodies (Appendix O.11 owns tuning)"); }

  const agentsMapIssues = checkAgentsMapFreshness();
  if (agentsMapIssues.length > 0) { for (const issue of agentsMapIssues) console.log(`WARNING: ${issue}`); warnings += agentsMapIssues.length; }
  else { console.log("PASS: AGENTS.md layer map names every appendix"); }

  const handoffIssues = checkHandoffDocs(text);
  if (handoffIssues.length > 0) { for (const issue of handoffIssues) console.log(issue); errors += handoffIssues.length; }
  else { console.log("PASS: handoff documents satisfy REQ-153 and REQ-154a/b"); }

  const briefingIssues = checkBriefingTokenRegistry();
  if (briefingIssues.length > 0) { for (const issue of briefingIssues) console.log(issue); errors += briefingIssues.length; }
  else { console.log("PASS: the DECISIONS.md briefing token table agrees with the runtime registry (REQ-082b)"); }

  const witnessIssues = checkFixtureWitness(text);
  if (witnessIssues.length > 0) { for (const issue of witnessIssues) console.log(issue); errors += witnessIssues.length; }
  else { console.log("PASS: the fixture witness tables and transcript dice reproduce the generator (REQ-277)"); }

  reportSectionCounts(text);

  const phaseMapIssues = checkPreparePhaseMap();
  console.log("\n=== PHASE-MAP CONSISTENCY ===\n");
  if (phaseMapIssues.length > 0) {
    for (const issue of phaseMapIssues) console.log(`ERROR: ${issue}`);
    errors += phaseMapIssues.length;
  } else { console.log("PASS: All *Prepare:* directives resolve to build-phase-map rows"); }

  if (traceability) {
    generateTraceability(text, reqIndex);
    const coverageIssues = checkCoverageCompleteness(text);
    if (coverageIssues.length > 0) {
      console.log("\n=== COVERAGE COMPLETENESS ===\n");
      for (const issue of coverageIssues) console.log(`WARNING: ${issue}`);
      warnings += coverageIssues.length;
    }
  }

  if (!quick) {
    const patternBufferCoverageIssues = checkPatternBufferCoverageMap(text, reqIndex);
    if (patternBufferCoverageIssues.length > 0) {
      console.log("\n=== PATTERN BUFFER REQ COVERAGE MAP ===\n");
      for (const issue of patternBufferCoverageIssues) {
        if (issue.startsWith("ERROR")) { console.log(issue); errors++; }
        else { console.log(issue); warnings++; }
      }
    }

    const section52CoverageIssues = checkSection52CoverageMap(text, reqIndex);
    if (section52CoverageIssues.length > 0) {
      console.log("\n=== §5.2 REQ COVERAGE MAP ===\n");
      for (const issue of section52CoverageIssues) {
        if (issue.startsWith("ERROR")) { console.log(issue); errors++; }
        else { console.log(issue); warnings++; }
      }
    }

    const patternBufferBlockingIssues = checkPatternBufferBlockingParity(text);
    if (patternBufferBlockingIssues.length > 0) {
      console.log("\n=== PATTERN BUFFER BLOCKING PARITY ===\n");
      for (const issue of patternBufferBlockingIssues) {
        if (issue.startsWith("ERROR")) { console.log(issue); errors++; }
        else { console.log(issue); warnings++; }
      }
    }

    const couplingIssues = checkCouplingCompleteness(text);
    if (couplingIssues.length > 0) {
      console.log("\n=== COUPLING COMPLETENESS ===\n");
      for (const issue of couplingIssues) {
        if (issue.startsWith("ERROR")) { console.log(issue); errors++; }
        else { console.log(issue); warnings++; }
      }
    }

    const indexIssues = checkSectionIndexCompleteness(text);
    if (indexIssues.length > 0) {
      console.log("\n=== §5 SECTION MAP COMPLETENESS ===\n");
      for (const issue of indexIssues) {
        if (issue.startsWith("ERROR")) { console.log(issue); errors++; }
        else { console.log(issue); warnings++; }
      }
    }

    const configAnnotationIssues = checkConfigCouplingAnnotations(text);
    if (configAnnotationIssues.length > 0) {
      console.log("\n=== CONFIG COUPLING ANNOTATIONS ===\n");
      for (const issue of configAnnotationIssues) {
        if (issue.startsWith("ERROR")) { console.log(issue); errors++; }
        else { console.log(issue); warnings++; }
      }
    }
  }

  // ── Implementation Coverage Audit (always-on) ───────────────────────
  console.log("\n=== IMPLEMENTATION COVERAGE AUDIT ===\n");
  const sourceCites = gatherSourceCites();
  const exercisedIds = gatherExercisedIds();
  const implRows = checkImplCoverage(text, reqIndex, sourceCites, exercisedIds);

  // ── REQ evidence linkage (REQ-158b family, report-only) ─────────────
  // A cited T-ID is evidence only if its Appendix F row kind admits it. Every
  // finding counts into `warnings` while only the first ten print, so the
  // aggregate proves 122 were found rather than 10 printed.
  let decisionsText: string | null = null;
  try {
    decisionsText = fs.readFileSync(DECISIONS_PATH, "utf-8");
  } catch {
    // Absent in a scratch checkout: skip the Manual rule rather than
    // re-labelling every Manual citation as undocumented.
    decisionsText = null;
  }
  const evidenceRecordIssues = checkEvidenceRecordContract(decisionsText);
  if (evidenceRecordIssues.length > 0) {
    for (const issue of evidenceRecordIssues) console.log(`ERROR: ${issue}`);
    errors += evidenceRecordIssues.length;
  } else console.log("PASS: Evidence record field contract (T253)");
  const linkage = checkReqEvidenceLinkage({
    citations: extractCheckCitations(getReqBodies(text)),
    rows: parseAppendixFTestText(text),
    exercised: exercisedIds,
    decisionsText,
  });
  const cmp = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
  const linkageSorted = [...linkage].sort((a, b) => cmp(a.reqId, b.reqId) || cmp(a.tid, b.tid));
  const writeLinkageBaselineFlag = process.argv.includes("--write-linkage-baseline");
  if (writeLinkageBaselineFlag) {
    const prior = loadLinkageBaseline(LINKAGE_BASELINE_PATH);
    const priorByKey = new Map(prior.entries.map((e) => [`${e.req}|${e.tid}`, e]));
    const next: LinkageBaselineEntry[] = linkageSorted.map((f) =>
      priorByKey.get(`${f.reqId}|${f.tid}`) ?? { req: f.reqId, tid: f.tid, class: "unclassified", evidence: "" });
    for (const key of priorByKey.keys()) {
      if (!linkageSorted.some((f) => `${f.reqId}|${f.tid}` === key)) console.log(`Dropped baseline entry ${key} (no longer a finding)`);
    }
    writeLinkageBaseline(LINKAGE_BASELINE_PATH, next);
    console.log(`Baseline written: ${next.length} entries`);
  }
  const loadedBaseline = loadLinkageBaseline(LINKAGE_BASELINE_PATH);
  const linkDiff = diffLinkageBaseline(linkage, loadedBaseline.entries);
  if (loadedBaseline.issue) { console.log(`ERROR: ${loadedBaseline.issue}`); errors++; }
  for (const issue of linkDiff.invalid) { console.log(`ERROR: REQ-EVIDENCE baseline ${issue}`); errors++; }
  for (const key of linkDiff.stale) { console.log(`ERROR: REQ-EVIDENCE baseline ${key} — no matching finding; delete the entry`); errors++; }
  for (const f of linkDiff.unbaselined.slice(0, 10)) console.log(`ERROR: REQ-EVIDENCE ${f.reqId} — ${f.tid} — ${f.verdict} (not in the reviewed baseline)`);
  errors += linkDiff.unbaselined.length;
  const bucketCReqs = new Set(implRows.filter((r) => r.bucket === "C").map((r) => r.reqId));
  const bucketCBaseline = baselinedBucketCFindings(
    linkage,
    loadedBaseline.entries,
    (reqId) => bucketCReqs.has(baseReq(reqId)),
  );
  for (const f of bucketCBaseline) {
    console.log(`ERROR: REQ-EVIDENCE ${f.reqId} — ${f.tid} — baselined automated-unexercised finding on a bucket-C REQ`);
    errors++;
  }
  const baselinedCount = linkage.length - linkDiff.unbaselined.length;
  console.log(`REQ evidence linkage: ${baselinedCount} baselined, ${linkDiff.unbaselined.length} unbaselined finding(s)`);

  const bucketCounts: Record<string, number> = { A: 0, B: 0, C: 0, D: 0, E: 0 };
  for (const r of implRows) bucketCounts[r.bucket]++;

  const implStrict = process.argv.includes("--impl-audit=strict") || process.env.HOLONOVEL_IMPL_STRICT === "1";
  const writeRegister = process.argv.includes("--write-register");
  const writeBaseline = process.argv.includes("--write-baseline");

  const stubIssues = checkPlaceholderStubs();
  if (stubIssues.length > 0) { for (const issue of stubIssues) console.log(`ERROR: ${issue}`); errors += stubIssues.length; }
  else console.log("PASS: No placeholder stub sentinels in server source");

  const gatingIssues = checkHarnessGating();
  if (gatingIssues.length > 0) { for (const issue of gatingIssues) console.log(`ERROR: ${issue}`); errors += gatingIssues.length; }
  else console.log("PASS: Every exercised harness is wired into a gate");

  const failLoudIssues = checkHarnessFailLoud();
  if (failLoudIssues.length > 0) { for (const issue of failLoudIssues) console.log(`ERROR: ${issue}`); errors += failLoudIssues.length; }
  else console.log("PASS: Every spawning harness installs the fail-loud guard (REQ-141m)");

  const inflationIssues = checkTestNameInflation();
  if (inflationIssues.length > 0) {
    // SC-6 — over-stuffed test names inflate bucket-C evidence. Under
    // --impl-audit=strict this is an error, not a warning.
    if (implStrict) { for (const issue of inflationIssues) console.log(`ERROR: ${issue}`); errors += inflationIssues.length; }
    else { for (const issue of inflationIssues) console.log(`WARNING: ${issue}`); warnings += inflationIssues.length; }
  } else console.log("PASS: No over-stuffed test names (<= 4 IDs per name)");

  const titleIdIssues = checkHarnessTitleIds(new Set(parseAppendixFTestText(text).keys()), collectHarnessTestNames());
  if (titleIdIssues.length > 0) {
    // A title ID that resolves nowhere is nominal evidence; under
    // --sdd-strict it is an error, matching the shape checks.
    if (sddStrict) { for (const issue of titleIdIssues) console.log(`ERROR: ${issue}`); errors += titleIdIssues.length; }
    else { for (const issue of titleIdIssues) console.log(`WARNING: ${issue}`); warnings += titleIdIssues.length; }
  } else console.log("PASS: Every harness title ID resolves to the Appendix F catalogue");

  // A zero-padded ID is never an identifier (Appendix F's preamble), whether it
  // appears in a test title or in a section-banner comment.
  const commentIdIssues = checkHarnessCommentIds(collectHarnessSources());
  if (commentIdIssues.length > 0) {
    if (sddStrict) { for (const issue of commentIdIssues) console.log(`ERROR: ${issue}`); errors += commentIdIssues.length; }
    else { for (const issue of commentIdIssues) console.log(`WARNING: ${issue}`); warnings += commentIdIssues.length; }
  } else console.log("PASS: No zero-padded test ID in a harness comment");

  // B2/B4 — nominal-evidence ratchet. Bundled-only bucket-C evidence and
  // Appendix F assertion misses are warnings, but their counts may not rise
  // above the recorded baseline (no new nominal evidence).
  const harnessNames = collectHarnessTestNames();
  const bundledIssues = checkBundledEvidence(implRows, harnessNames);
  const appendixFIssues = checkAppendixFAssertions(text, exercisedIds);
  const baseline = loadBaseline();
  if (writeBaseline) {
    saveBaseline({ bundledOnlyBucketC: bundledIssues.length, appendixFAssertionMiss: appendixFIssues.length });
    console.log(`Baseline written: bundledOnlyBucketC=${bundledIssues.length}, appendixFAssertionMiss=${appendixFIssues.length}`);
  }
  for (const issue of bundledIssues) console.log(`WARNING: bundled-only evidence — ${issue}`);
  for (const issue of appendixFIssues) console.log(`WARNING: Appendix F assertion miss — ${issue}`);
  warnings += bundledIssues.length + appendixFIssues.length;
  const bundledRatchet = applyRatchet("bundled-only bucket-C evidence", bundledIssues.length, baseline?.bundledOnlyBucketC);
  const appendixRatchet = applyRatchet("Appendix F assertion misses", appendixFIssues.length, baseline?.appendixFAssertionMiss);
  if (bundledRatchet) { console.log(`ERROR: ${bundledRatchet}`); errors++; }
  if (appendixRatchet) { console.log(`ERROR: ${appendixRatchet}`); errors++; }
  if (bundledIssues.length === 0 && appendixFIssues.length === 0) console.log("PASS: No bundled-only or assertion-miss evidence");

  // B1 — config-surface parity: every runtime config read is declared or
  // dispositioned, and every declared runtime config is read or dispositioned.
  const configSurfaceIssues = checkConfigSurfaceParity(text);
  if (configSurfaceIssues.length > 0) {
    for (const issue of configSurfaceIssues) console.log(`ERROR: ${issue}`);
    errors += configSurfaceIssues.length;
  } else console.log("PASS: Config surface parity (§7.6 ↔ holonovel/src)");

  const defaultParityIssues = auditDefaults();
  if (defaultParityIssues.length > 0) {
    for (const finding of defaultParityIssues) console.log(`ERROR: config-defaults: ${finding.message}`);
    errors += defaultParityIssues.length;
  } else console.log("PASS: §7.6 explicit defaults match holonovel/src");

  const intendedGapIssues = checkIntendedGapDispositions(sourceCites, new Set(reqIndex.keys()));
  if (intendedGapIssues.length > 0) { for (const issue of intendedGapIssues) console.log(issue); errors += intendedGapIssues.length; }
  else console.log("PASS: No server-cited REQ in the intended-gap whitelist");

  // G4 — new REQs must be cited or whitelisted. A REQ whose base ID appears in
  // the spec but not in the committed coverage register is "new since baseline";
  // if it buckets to A (no source citation, not an intended gap), that is an
  // un-cited addition and fails the gate until the implementing source carries
  // its REQ-NNN citation or the REQ is added to the intended-gap whitelist.
  const knownReqs = readCommittedRegisterReqs();
  const newGapIssues: string[] = [];
  for (const r of implRows) {
    if (r.bucket !== "A") continue;
    if (INTENDED_GAP_REQS.has(r.reqId)) continue;
    if (!knownReqs.has(r.reqId)) newGapIssues.push(`${r.reqId} ${r.title}`);
  }
  if (newGapIssues.length > 0) {
    for (const issue of newGapIssues) console.log(`ERROR: new-REQ-gap (uncited, not whitelisted, not in committed register): ${issue}`);
    errors += newGapIssues.length;
  } else {
    console.log("PASS: No un-cited REQs newly added since the committed register");
  }

  // B5 — a REQ that newly buckets to B (cited, no exercised test) is a
  // coverage regression. Existing B rows are tolerated until their evidence
  // lands; after the register is regenerated at B=0, any B fails.
  const committedB = readCommittedRegisterBReqs();
  const newBIssues = checkNewBucketB(implRows, committedB);
  if (newBIssues.length > 0) {
    for (const issue of newBIssues) console.log(`ERROR: ${issue}`);
    errors += newBIssues.length;
  } else {
    console.log("PASS: No new bucket-B REQs");
  }

  // B3 — a REQ new since the committed register that buckets to C must have a
  // direct test (its ID in a test-name prefix), not merely a bundled mention.
  const directEvidenceIssues = checkDirectEvidenceForNewReqs(implRows, knownReqs, harnessNames);
  if (directEvidenceIssues.length > 0) {
    for (const issue of directEvidenceIssues) console.log(`ERROR: ${issue}`);
    errors += directEvidenceIssues.length;
  } else {
    console.log("PASS: New bucket-C REQs carry direct test evidence");
  }

  console.log(`Source-cited REQs: ${sourceCites.size}; exercised test IDs: ${exercisedIds.size}; total REQs: ${implRows.length}`);
  console.log(`Buckets → A (gap): ${bucketCounts.A}, B (review): ${bucketCounts.B}, C (evidenced): ${bucketCounts.C}, D (spec-side): ${bucketCounts.D}, E (intended-gap): ${bucketCounts.E}`);

  for (const r of implRows) {
    if (r.bucket === "C" || r.bucket === "E") continue;
    const extra = r.disposition ? ` [§5.12 ${r.disposition}]` : "";
    console.log(`  ${r.bucket === "A" ? "GAP" : r.bucket === "B" ? "REVIEW" : "SPEC-SIDE"}: ${r.reqId} ${r.title}${extra}`);
    if (implStrict && r.bucket === "A") errors++;
    else if (r.bucket === "A" || r.bucket === "B" || r.bucket === "D") warnings++;
  }

  const specHashMatch = text.match(/Spec hash:\s*([0-9a-f]{64})/i);
  const specHash = specHashMatch ? specHashMatch[1] : null;
  if (writeRegister) {
    const outPath = writeCoverageRegister(implRows, specHash);
    console.log(`Register written: ${outPath}`);
  } else {
    const staleRegister = checkCoverageRegisterFresh(renderCoverageRegister(implRows, specHash));
    if (staleRegister) { console.log(`ERROR: ${staleRegister}`); errors++; }
    else console.log("PASS: Coverage register is current");
  }

  if (!noProofread) {
    try {
      const registerPath = path.resolve(import.meta.dirname, "..", "spec", "audit", "proofread-register.md");
      const register = fs.readFileSync(registerPath, "utf-8");
      const recorded = [...register.matchAll(/0 errors, (\d+) warnings/g)];
      const last = recorded.length ? Number(recorded[recorded.length - 1][1]) : null;
      if (last === null) {
        console.log("NOTE: proofread register has no recorded warning count");
      } else if (last !== proofreadTotal) {
        console.log(`WARNING: proofread register records ${last} warnings; live run produced ${proofreadTotal}`);
      } else {
        console.log(`PASS: proofread register matches live warning count (${proofreadTotal})`);
      }
    } catch (e: any) {
      console.log(`NOTE: proofread-register freshness check skipped: ${e?.message ?? e}`);
    }
  }

  console.log(`\n${errors} error(s), ${warnings} warning(s)`);
  if (errors > 0) process.exit(1);
}

main();
