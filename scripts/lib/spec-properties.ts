// spec-properties.ts — spec-derived @spec: property extraction and marker helpers. [library]
//
// Pure helpers shared by scripts/cross-property-couple.ts and scripts/check-wiki.ts.
// A missing or unparseable surface source returns an error instead of zero.

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { extractReqBodies, extractH2Headings } from "./parse-spec.js";

const root = join(import.meta.dirname, "..", "..");

export const SPEC_PATH = join(root, "holonovel.md");
export const README_PATH = join(root, "README.md");
export const WIKI_DIR = join(root, ".holonovel-state", "wiki");
export const PKG_PATH = join(root, "package.json");
export const SERVER_AGENTS_PATH = join(root, "holonovel", "AGENTS.md");
export const TOOL_DEFINITIONS_PATH = join(root, "holonovel", "tool-definitions.json");
export const SERVER_INDEX_PATH = join(root, "holonovel", "src", "index.ts");

export interface SpecProperties {
  req_count: number;
  line_count: number;
  appendix_range: string;
  main_section_count: number;
  gate_list: string;
  verification_workflow_count: number;
  version: string;
  date: string;
  tool_count: number;
  prompt_count: number;
  [key: string]: string | number;
}

export interface SurfaceExtraction {
  tool_count: number;
  prompt_count: number;
  prompt_names: string[];
  errors: string[];
}

export interface PropertyExtraction {
  props: SpecProperties;
  errors: string[];
}

export function extractServerSurface(): SurfaceExtraction {
  const errors: string[] = [];
  let toolCount = 0;
  let promptNames: string[] = [];

  if (existsSync(TOOL_DEFINITIONS_PATH)) {
    try {
      const defs = JSON.parse(readFileSync(TOOL_DEFINITIONS_PATH, "utf-8")) as {
        tool_count?: number;
        tools?: unknown[];
      };
      const declared = Number(defs.tool_count);
      const actual = Array.isArray(defs.tools) ? defs.tools.length : 0;
      if (!Number.isInteger(declared) || declared <= 0) {
        errors.push(`tool-definitions.json has no positive tool_count (got ${String(defs.tool_count)})`);
      } else if (declared !== actual) {
        errors.push(`tool-definitions.json tool_count ${declared} does not equal tools.length ${actual}`);
      } else {
        toolCount = declared;
      }
    } catch (e) {
      errors.push(`tool-definitions.json could not be parsed: ${(e as Error).message}`);
    }
  } else {
    errors.push(`missing ${TOOL_DEFINITIONS_PATH}`);
  }

  if (existsSync(SERVER_INDEX_PATH)) {
    try {
      const source = readFileSync(SERVER_INDEX_PATH, "utf-8");
      const names = new Set<string>();
      for (const m of source.matchAll(/server\.prompt\(\s*"([a-z0-9_]+)"/g)) names.add(m[1]);
      promptNames = [...names].sort();
      if (promptNames.length === 0) {
        errors.push(`no server.prompt("<name>") registrations found in holonovel/src/index.ts`);
      }
    } catch (e) {
      errors.push(`holonovel/src/index.ts could not be read: ${(e as Error).message}`);
    }
  } else {
    errors.push(`missing ${SERVER_INDEX_PATH}`);
  }

  return {
    tool_count: toolCount,
    prompt_count: promptNames.length,
    prompt_names: promptNames,
    errors,
  };
}

export function extractProperties(): PropertyExtraction {
  const spec = readFileSync(SPEC_PATH, "utf-8");
  const pkg = JSON.parse(readFileSync(PKG_PATH, "utf-8"));
  const surface = extractServerSurface();
  const errors = [...surface.errors];

  const reqCount = new Set(
    [...extractReqBodies(spec).keys()].map((id) => id.replace(/[a-z]\d*$/, "")),
  ).size;

  const lines = spec.split("\n");
  const lineCount = lines.length;

  const appendixLetters = [...spec.matchAll(/^## Appendix ([A-Z]):/gm)]
    .map((m) => m[1])
    .sort();
  const appendixRange = appendixLetters.length > 0
    ? `${appendixLetters[0]}–${appendixLetters[appendixLetters.length - 1]}`
    : "none";

  const allH2s = extractH2Headings(spec);
  const mainSections = allH2s.filter((h) => !h.startsWith("Appendix ") && !h.startsWith("Contents"));
  const mainSectionCount = mainSections.length;

  const gateMatches = [...spec.matchAll(/\b(G\d+[a-z]?)\b/g)];
  const uniqueGates = new Set(gateMatches.map((m) => m[1]));
  const gatesArray = [...uniqueGates].sort((a, b) => {
    const aNum = parseInt(a.match(/\d+/)?.[0] ?? "0", 10);
    const bNum = parseInt(b.match(/\d+/)?.[0] ?? "0", 10);
    if (aNum !== bNum) return aNum - bNum;
    return (a.match(/[a-z]/)?.[0] ?? "").localeCompare(b.match(/[a-z]/)?.[0] ?? "");
  });
  const gateList = gatesArray.join(", ");
  const verificationWorkflowCount = gatesArray.length;

  const version = pkg.version as string;
  const date = version.replace(/\./g, "-");

  return {
    props: {
      req_count: reqCount,
      line_count: lineCount,
      appendix_range: appendixRange,
      main_section_count: mainSectionCount,
      gate_list: gateList,
      verification_workflow_count: verificationWorkflowCount,
      version,
      date,
      tool_count: surface.tool_count,
      prompt_count: surface.prompt_count,
    },
    errors,
  };
}

function formatNumber(n: number): string {
  return n.toLocaleString("en-US");
}

export function propertyDisplay(name: string, value: string | number): string {
  switch (name) {
    case "line_count":
    case "req_count":
      return formatNumber(Number(value));
    default:
      return String(value);
  }
}

// Value-token grammar per property. Alternation order matters: gate_list and
// appendix_range precede the bare numeric token so their leading characters
// (G, A–Z) are not swallowed by `\d[\d,]*`; date and version precede numeric so
// a version string like 2026.09.04 is not truncated at the first dot.
const VALUE_TOKEN =
  `G\\d+[a-z]?(?:,\\s*G\\d+[a-z]?)*` +
  `|[A-Z]–[A-Z]` +
  `|\\d{4}-\\d{2}-\\d{2}` +
  `|\\d+\\.\\d+\\.\\d+` +
  `|\\d[\\d,]*`;

export const MARKER_PATTERN = `<!--\\s*@spec:(\\w+)\\s*-->( ?)((?:${VALUE_TOKEN}))?`;

// Compare the marker values in a file against the expected property values
// without writing. Unknown or retired property names (including resource_count)
// are reported instead of skipped, so a stale marker cannot pass silently.
export function scanMarkers(
  content: string,
  props: SpecProperties,
): { prop: string; expected: string; actual: string | undefined }[] {
  const stale: { prop: string; expected: string; actual: string | undefined }[] = [];
  for (const m of content.matchAll(new RegExp(MARKER_PATTERN, "g"))) {
    const propName = m[1];
    if (!(propName in props)) {
      stale.push({ prop: propName, expected: "unknown or retired @spec property", actual: m[3] });
      continue;
    }
    const expected = propertyDisplay(propName, props[propName]);
    if (m[3] !== expected) stale.push({ prop: propName, expected, actual: m[3] });
  }
  return stale;
}

export function findStaleMarkers(
  filePath: string,
  props: SpecProperties,
): { prop: string; expected: string; actual: string | undefined }[] {
  return scanMarkers(readFileSync(filePath, "utf-8"), props);
}

// Idempotent marker injection. A marker `<!-- @spec:NAME -->` persists; the
// value lives immediately after it. On first injection the value is inserted
// between the marker and the following prose; on later runs the existing value
// (captured by the grammar above) is swapped only when it differs, so repeated
// pipeline runs produce no churn. The single optional space between `-->` and
// the value (present in the hand-authored template, absent once injected) is
// preserved so inline prose stays correctly spaced.
export function injectMarkers(
  filePath: string,
  props: SpecProperties,
): { changed: boolean; matched: boolean } {
  const content = readFileSync(filePath, "utf-8");

  const markerRe = new RegExp(MARKER_PATTERN, "g");
  let changed = false;
  let matched = false;

  const updated = content.replace(markerRe, (match, propName: string, gap: string, existing?: string) => {
    matched = true;
    if (!(propName in props)) return match;
    const value = propertyDisplay(propName, props[propName]);
    if (existing === value) return match;
    changed = true;
    return `<!-- @spec:${propName} -->${value}${gap}`;
  });

  if (changed) {
    writeFileSync(filePath, updated);
    const rel = filePath.replace(root + "/", "");
    console.log(`  OK   ${rel}`);
  }
  return { changed, matched };
}
