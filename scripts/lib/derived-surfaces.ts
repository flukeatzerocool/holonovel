#!/usr/bin/env npx tsx
/**
 * derived-surfaces.ts — pure rules for plan Files-expected completeness. [library]
 *
 * The rules are deterministic: a plan that names a trigger path must also name
 * the derived surfaces that trigger regenerates. No heuristics, no repository
 * scan here; the caller supplies the parsed plan text and the optional exclude
 * set.
 */

export interface PlanFiles {
  expected: string[];
  excluded: string[];
}

export interface DerivedFinding {
  plan: string;
  missing: string[];
  rule: string;
}

const PATH_RE = /^(?:\.?[\w.-]+\/)*[\w.-]+\.(?:md|ts|tsx|mjs|json|yml|yaml)$|^\.gitignore$/;

/** Parse `## Files expected` and `## Files excluded` bullets. */
export function parsePlanFiles(text: string): PlanFiles {
  const section = (heading: string): string[] => {
    const block = text.split(/^##[ \t]+/m).find((part) => part.split("\n", 1)[0]!.trim().toLowerCase() === heading.toLowerCase());
    if (!block) return [];
    const body = block.split("\n").slice(1).join("\n");
    return [...body.matchAll(/`([^`\n]+)`/g)]
      .map((m) => m[1].trim().replace(/[.,;:]$/, ""))
      .filter((path) => PATH_RE.test(path));
  };
  return { expected: [...new Set(section("Files expected"))], excluded: [...new Set(section("Files excluded"))] };
}

const SPEC_SURFACES = [
  "holonovel.md",
  "spec/build-phase-map.md",
  "holonovel/src/generated/g7-attestation.ts",
  "spec/audit/req-coverage.md",
  "holonovel/DECISIONS.md",
];
const VERSION_SURFACES = [
  "package.json",
  "holonovel/package.json",
  "holonovel/package-lock.json",
  "holonovel/server.json",
  "holonovel/src/index.ts",
  "holonovel/AGENTS.md",
  "holonovel/DECISIONS.md",
];
const ANCHOR_SURFACES = [
  "holonovel/scripts/lib/holosuite-adversarial.ts",
  "holonovel/scripts/lib/holosuite-conformance.ts",
  "holonovel/scripts/lib/holosuite-invariants.ts",
  "holonovel/scripts/lib/holosuite-novel.ts",
];
const STARTER_SURFACES = [
  "holonovel/content/torre-nosferatu.json",
  "holonovel/content/torre-nosferatu.manifest.json",
];
const RULESET_PACKAGE_FILES = [
  "manifest.json",
  "index.json",
  "model.json",
  "tools.json",
  "resources.json",
  "prompts.json",
];
const RULESET_PACKAGE_RE = /^holonovel\/testdata\/rulesets\/([^/]+)\/[^/]+\.json$/;

function isSpecSource(path: string): boolean {
  return path === "holonovel.md" || /^spec\/(?!audit\/).+\.md$/.test(path);
}

function isVersionSurface(path: string): boolean {
  return path === "holonovel/package.json" || path === "holonovel/server.json";
}

function isIndexStructural(path: string): boolean {
  return path === "holonovel/src/core/state.ts" || /^holonovel\/src\/tools\//.test(path);
}

/** Return the derived surfaces a plan must also name, minus explicit exclusions. */
export function missingDerivedSurfaces(expected: string[], excluded: string[] = []): DerivedFinding[] {
  const present = new Set(expected);
  const skip = new Set(excluded);
  const findings: DerivedFinding[] = [];
  const add = (rule: string, surfaces: string[]) => {
    const missing = surfaces.filter((surface) => !present.has(surface) && !skip.has(surface));
    if (missing.length > 0) findings.push({ plan: "", missing, rule });
  };

  if (expected.some(isSpecSource)) {
    add("spec edit", SPEC_SURFACES);
    add("spec edit starter freshness", STARTER_SURFACES);
  }
  if (expected.some(isVersionSurface)) add("version bump", VERSION_SURFACES);
  if (present.has("holonovel/src/index.ts") && expected.some(isIndexStructural)) add("index line shift", ANCHOR_SURFACES);
  if (expected.some((path) => /^holonovel\/content\/.+\.json$/.test(path))) add("starter rebuild", STARTER_SURFACES);
  const packages = new Set<string>();
  for (const path of expected) {
    const match = RULESET_PACKAGE_RE.exec(path);
    if (match?.[1]) packages.add(match[1]);
  }
  for (const name of packages) {
    const missing = RULESET_PACKAGE_FILES.filter(
      (file) => !present.has(`holonovel/testdata/rulesets/${name}/${file}`) && !skip.has(`holonovel/testdata/rulesets/${name}/${file}`),
    ).map((file) => `holonovel/testdata/rulesets/${name}/${file}`);
    if (missing.length > 0) findings.push({ plan: "", missing, rule: "ruleset fixture package" });
  }
  return findings;
}

export function dateOfPlan(planPath: string): string | null {
  const match = planPath.match(/docs\/plans\/(\d{4}-\d{2}-\d{2})-/);
  return match ? match[1] : null;
}

export function shouldCheck(planPath: string, since: string | null): boolean {
  if (!since) return true;
  const date = dateOfPlan(planPath);
  return date === null || date >= since;
}
