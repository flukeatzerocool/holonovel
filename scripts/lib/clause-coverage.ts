// clause-coverage.ts — branch-level coverage detector and tag-binding audit
// for REQ bodies. Pure over supplied spec text, tag bindings, and baseline.

import { createHash } from "node:crypto";
import { extractReqBodies } from "./parse-spec.js";

export interface BranchFinding {
  reqId: string;
  kind: "or" | "when";
  slug: string;
}

export interface BranchTag {
  req: string;
  slug: string;
  testName: string;
  file: string;
}

export interface BranchBaselineEntry {
  slug: string;
  reason: string;
  bodyHash: string;
}

export interface BranchCoverageBaseline {
  version: number;
  entries: Record<string, BranchBaselineEntry[]>;
}

export interface BranchAuditResult {
  findings: string[];
  unbound: Record<string, BranchFinding[]>;
}

export function branchSlug(text: string): string {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function cleanAlternative(text: string): string {
  return String(text)
    .trim()
    .replace(/^(?:a|an|the)\s+/i, "")
    .replace(/^[\s"'`(]*(.*?)[\s"'`).,;:]*$/s, "$1")
    .trim();
}

export function normalizeReqBody(body: string): string {
  return body.replace(/\s+/g, " ").trim();
}

/** Normalized-body hash used to invalidate a baseline exemption on any REQ edit. */
export function reqBodyHash(body: string): string {
  return createHash("sha256").update(normalizeReqBody(body)).digest("hex");
}

function splitSentencesForBranches(body: string): string[] {
  return body
    .replace(/\s+/g, " ")
    .trim()
    .split(/(?<=[.!?])\s+(?=[A-Z`(])/)
    .filter(Boolean);
}

export function detectReqBranches(reqId: string, body: string): BranchFinding[] {
  const out: BranchFinding[] = [];
  const seen = new Map<string, number>();
  const add = (kind: "or" | "when", raw: string): void => {
    const base = branchSlug(raw);
    if (!base) return;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    out.push({ reqId, kind, slug: count === 0 ? base : `${base}-${count}` });
  };
  for (const sentence of splitSentencesForBranches(body)) {
    if (!/\bSHALL\b/.test(sentence)) continue;
    const orPatterns = [
      /`([^`]+)`\s+or\s+`([^`]+)`/g,
      /either\s+`?([A-Za-z0-9_ -]+?)`?\s+or\s+`?([A-Za-z0-9_ -]+?)`?(?=[\s,.;:]|$)/g,
    ];
    for (const pattern of orPatterns) {
      for (const match of sentence.matchAll(pattern)) {
        add("or", cleanAlternative(match[1]!));
        add("or", cleanAlternative(match[2]!));
      }
    }
    for (const match of sentence.matchAll(/\bWHEN\b([\s\S]*)$/g)) {
      add("when", match[0]);
    }
  }
  return out;
}

export function extractBranchTagBindings(files: Array<{ path: string; text: string }>): BranchTag[] {
  const out: BranchTag[] = [];
  for (const file of files) {
    const allowed = /^holonovel\/scripts\/.*\.ts$/.test(file.path) || /^scripts\/test-[^/]*\.ts$/.test(file.path);
    if (!allowed) continue;
    const lines = file.text.split("\n");
    for (let i = 0; i < lines.length; i++) {
      const tag = lines[i]!.match(/^\s*\/\/\s*@branch\s+(REQ-\d{3}[a-z0-9]*)\s+(\S+)\s*$/);
      if (!tag) continue;
      let testName: string | null = null;
      for (let j = i + 1; j < lines.length; j++) {
        const test = lines[j]!.match(/\b(?:test|it)\(\s*["'`]([^"'`]+)["'`]/);
        if (test) {
          testName = test[1]!;
          break;
        }
      }
      if (testName) out.push({ req: tag[1]!, slug: tag[2]!, testName, file: file.path });
    }
  }
  return out;
}

function checkIdsForBody(body: string): string[] {
  const marker = body.search(/(?:\*|_)Check:(?:\*|_)/i);
  if (marker === -1) return [];
  return [...body.slice(marker).matchAll(/\bT\d+[a-z]?\b/g)].map((match) => match[0]);
}

function tagCovers(tag: BranchTag, finding: BranchFinding, checkIds: string[]): boolean {
  if (tag.req !== finding.reqId || tag.slug !== finding.slug) return false;
  const prefix = tag.testName.split(":")[0] ?? tag.testName;
  if (checkIds.some((id) => prefix.includes(id))) return true;
  return new RegExp(`\\b${finding.reqId}\\b`).test(prefix);
}

export function auditBranchCoverage(input: {
  currentSpec: string;
  baseSpec: string;
  tags: BranchTag[];
  baseline: BranchCoverageBaseline;
}): BranchAuditResult {
  const findings: string[] = [];
  const unbound: Record<string, BranchFinding[]> = {};
  const currentBodies = extractReqBodies(input.currentSpec);
  const baseBodies = extractReqBodies(input.baseSpec);
  const baselineEntries = input.baseline?.entries ?? {};
  if (input.baseline && input.baseline.version !== 1) findings.push("branch-coverage baseline version must be 1");

  for (const [reqId, { body }] of currentBodies) {
    const branches = detectReqBranches(reqId, body);
    const baseBody = baseBodies.get(reqId)?.body;
    const changed = baseBody === undefined || normalizeReqBody(baseBody) !== normalizeReqBody(body);
    const baseEntries = baselineEntries[reqId] ?? [];
    const branchSlugs = new Set(branches.map((branch) => branch.slug));
    const bodyHash = reqBodyHash(body);

    for (const entry of baseEntries) {
      if (!entry.reason?.trim()) findings.push(`${reqId}: branch coverage baseline entry '${entry.slug}' has no reason`);
      if (typeof entry.bodyHash !== "string" || entry.bodyHash.trim() === "") {
        findings.push(`${reqId}: branch coverage baseline entry '${entry.slug}' has no body hash — regenerate with --write-branch-baseline`);
      } else if (entry.bodyHash !== bodyHash) {
        findings.push(`${reqId}: stale branch coverage baseline entry '${entry.slug}' — REQ body hash mismatch, add branch tags`);
      }
      if (changed) {
        findings.push(`${reqId}: stale branch coverage baseline entry '${entry.slug}' — REQ changed or new, add branch tags`);
      } else if (branches.length === 0) {
        findings.push(`${reqId}: stale branch coverage baseline entry '${entry.slug}' — REQ has no branch`);
      } else if (!branchSlugs.has(entry.slug)) {
        findings.push(`${reqId}: stale branch coverage baseline entry '${entry.slug}' — branch no longer present`);
      }
    }

    if (branches.length === 0) continue;
    const checkIds = checkIdsForBody(body);
    const missing: BranchFinding[] = [];
    for (const branch of branches) {
      const coveredByTag = input.tags.some((tag) => tagCovers(tag, branch, checkIds));
      if (coveredByTag) continue;
      if (!changed && baseEntries.some((entry) => entry.slug === branch.slug)) continue;
      missing.push(branch);
    }
    if (missing.length > 0) {
      unbound[reqId] = missing;
      for (const branch of missing) {
        findings.push(
          changed
            ? `${reqId}: changed/new REQ branch '${branch.slug}' has no matching @branch tag on a test naming its T-ID or REQ ID`
            : `${reqId}: unbound branch '${branch.slug}' has no matching @branch tag and no baseline entry`,
        );
      }
    }
  }

  for (const reqId of Object.keys(baselineEntries).sort()) {
    if (!currentBodies.has(reqId)) findings.push(`${reqId}: stale branch coverage baseline entry — REQ no longer exists`);
  }
  return { findings, unbound };
}

export function buildBranchBaseline(input: {
  currentSpec: string;
  baseSpec: string;
  tags: BranchTag[];
  reason: string;
  existing?: BranchCoverageBaseline;
}): { baseline: BranchCoverageBaseline; removed: string[] } {
  const od: BranchFinding[] = [];
  void od;
  const currentBodies = extractReqBodies(input.currentSpec);
  const baseBodies = extractReqBodies(input.baseSpec);
  const existing = input.existing?.entries ?? {};
  const entries: Record<string, BranchBaselineEntry[]> = {};
  const removed: string[] = [];
  for (const [reqId, { body }] of currentBodies) {
    const baseBody = baseBodies.get(reqId)?.body;
    const changed = baseBody === undefined || normalizeReqBody(baseBody) !== normalizeReqBody(body);
    if (changed) {
      if (existing[reqId]) removed.push(reqId);
      continue;
    }
    const branches = detectReqBranches(reqId, body);
    if (branches.length === 0) {
      if (existing[reqId]) removed.push(reqId);
      continue;
    }
    const checkIds = checkIdsForBody(body);
    const bodyHash = reqBodyHash(body);
    const prior = new Map<string, string>();
    for (const entry of existing[reqId] ?? []) prior.set(entry.slug, entry.reason);
    const rows: BranchBaselineEntry[] = [];
    const seen = new Set<string>();
    for (const branch of branches) {
      if (seen.has(branch.slug)) continue;
      seen.add(branch.slug);
      if (input.tags.some((tag) => tagCovers(tag, branch, checkIds))) continue;
      rows.push({ slug: branch.slug, reason: prior.get(branch.slug) || input.reason, bodyHash });
    }
    if (rows.length > 0) {
      rows.sort((a, b) => a.slug.localeCompare(b.slug));
      entries[reqId] = rows;
    } else if (existing[reqId]) {
      removed.push(reqId);
    }
  }
  for (const reqId of Object.keys(existing)) {
    if (!currentBodies.has(reqId) && !removed.includes(reqId)) removed.push(reqId);
  }
  const sorted = Object.fromEntries(Object.keys(entries).sort().map((reqId) => [reqId, entries[reqId]!]));
  return { baseline: { version: 1, entries: sorted }, removed };
}
