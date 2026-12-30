// ruleset-coverage.ts — pure source-anchor and table coverage calculator
// (REQ-675, T830).
//
// Coverage is report-only: callers print or record these counts and never gate
// on a threshold here. Source anchors come from derived Markdown headings when
// sources are available, otherwise from index entries. Covered means the anchor
// is represented by the index or referenced by a model/tool entry.

import { basename } from "node:path";
import { normalizeAnchorKey, parseMarkdownHeadings, parseMarkdownTables, parseSearchOmissions } from "./ruleset-source.mjs";

export interface CoverageSource {
  name: string;
  markdown: string;
}

export interface RulesetCoverageInput {
  sources?: CoverageSource[];
  index?: unknown[];
  model?: unknown;
  tools?: unknown[];
  // REQ-315a — durable-parts DECISIONS.md omission records exclude their
  // heading's tables from the candidate count.
  decisionsText?: string;
}

export interface RulesetCoverage {
  source_anchors: number;
  covered: number;
  percent: number;
  uncovered_sample: string[];
  table_candidates: number;
  tables_represented: number;
  tables_excluded: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function sourceHeadingAnchors(source: CoverageSource): Array<{ key: string; anchor: string }> {
  const file = basename(source.name).toLowerCase();
  return parseMarkdownHeadings(source.markdown).map((heading) => {
    const anchor = heading.anchor.toLowerCase();
    return { key: `${file}#${anchor}`, anchor };
  });
}

function collectReferencedAnchors(value: unknown, out: Set<string>, depth = 0): void {
  if (depth > 8 || !isRecord(value)) return;
  for (const [key, child] of Object.entries(value)) {
    if (["source_anchor", "anchor", "id", "key"].includes(key) && typeof child === "string" && child.trim()) {
      out.add(child.trim().toLowerCase());
      out.add(normalizeAnchorKey(child));
    }
    if (isRecord(child)) collectReferencedAnchors(child, out, depth + 1);
    else if (Array.isArray(child)) {
      for (const item of child) if (isRecord(item)) collectReferencedAnchors(item, out, depth + 1);
    }
  }
}

export function calculateRulesetCoverage(input: RulesetCoverageInput): RulesetCoverage {
  const index = Array.isArray(input.index) ? input.index.filter(isRecord) : [];
  const sources = Array.isArray(input.sources) ? input.sources : [];
  const model = isRecord(input.model) ? input.model : {};

  const referenced = new Set<string>();
  collectReferencedAnchors(input.model, referenced);
  collectReferencedAnchors(input.tools, referenced);
  for (const coll of Object.values(model)) {
    if (!isRecord(coll)) continue;
    for (const key of Object.keys(coll)) referenced.add(key.toLowerCase());
  }

  const indexCovered = new Set<string>();
  for (const entry of index) {
    const anchor = typeof entry.anchor === "string" ? entry.anchor.trim().toLowerCase() : "";
    const id = typeof entry.id === "string" ? entry.id.trim().toLowerCase() : "";
    const file = typeof entry.source_file === "string" ? basename(entry.source_file).toLowerCase() : "";
    if (anchor) {
      indexCovered.add(anchor);
      const normalized = normalizeAnchorKey(anchor);
      indexCovered.add(normalized);
      if (file) {
        indexCovered.add(`${file}#${anchor}`);
        indexCovered.add(`${file}#${normalized}`);
      }
    }
    if (id) indexCovered.add(id);
  }

  const omittedAnchors = new Set(
    parseSearchOmissions(input.decisionsText ?? "").map((omission) => omission.anchor),
  );
  const tableIsCandidate = (heading: { text: string; anchor: string } | null): boolean => {
    if (!heading) return false;
    if (omittedAnchors.has(normalizeAnchorKey(heading.anchor))) return false;
    if (omittedAnchors.has(normalizeAnchorKey(heading.text))) return false;
    return true;
  };
  let candidates: Array<{ key: string; anchor: string; label: string }>;
  let tableCandidates = 0;
  if (sources.length > 0) {
    candidates = [];
    for (const source of sources) {
      const file = basename(source.name).toLowerCase();
      for (const item of sourceHeadingAnchors(source)) {
        candidates.push({ key: item.key, anchor: item.anchor, label: `${file}#${item.anchor}` });
      }
      for (const table of parseMarkdownTables(source.markdown)) {
        if (tableIsCandidate(table.heading)) tableCandidates++;
      }
    }
  } else {
    candidates = index.map((entry) => {
      const anchor = typeof entry.anchor === "string" ? entry.anchor.trim().toLowerCase() : "";
      const id = typeof entry.id === "string" ? entry.id.trim().toLowerCase() : "";
      const label = anchor || id || "unknown";
      return { key: anchor || id, anchor: anchor || id, label };
    });
  }

  const seen = new Set<string>();
  const uniqueCandidates = candidates.filter((candidate) => {
    if (!candidate.key || seen.has(candidate.key)) return false;
    seen.add(candidate.key);
    return true;
  });
  const uncovered: string[] = [];
  let covered = 0;
  for (const candidate of uniqueCandidates) {
    const isCovered = sources.length > 0
      ? indexCovered.has(candidate.key) || indexCovered.has(candidate.anchor) || referenced.has(candidate.anchor)
      : referenced.has(candidate.anchor) || referenced.has(candidate.label) || indexCovered.has(candidate.anchor);
    if (isCovered) covered++;
    else uncovered.push(candidate.label);
  }
  uncovered.sort();
  const sourceAnchors = uniqueCandidates.length;
  const percent = sourceAnchors === 0 ? 100 : round2((covered / sourceAnchors) * 100);

  let tablesRepresented = 0;
  let tablesExcluded = 0;
  for (const collName of ["tables", "generation_tables"]) {
    const coll = model[collName];
    if (!isRecord(coll)) continue;
    for (const entry of Object.values(coll)) {
      if (!isRecord(entry)) continue;
      if (typeof entry.structure_excluded === "string" && entry.structure_excluded.trim()) tablesExcluded++;
      else tablesRepresented++;
    }
  }

  return {
    source_anchors: sourceAnchors,
    covered,
    percent,
    uncovered_sample: uncovered.slice(0, 10),
    table_candidates: tableCandidates,
    tables_represented: tablesRepresented,
    tables_excluded: tablesExcluded,
  };
}
