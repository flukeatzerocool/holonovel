// wiki-checks.ts — pure deterministic checks for the Holonovel wiki clone. [library]
//
// Each check takes explicit inputs so temp-root fixtures can exercise it. Only
// fixed facts are gated (markers, catalog freshness, links, labels, citations,
// required anchors, install parity, and exact banned claims).

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { scanMarkers, type SpecProperties } from "./spec-properties.js";
import {
  HOST_PROMPTS,
  extractToolsRegion,
  renderToolsRegion,
  type ToolsDefinitions,
} from "./wiki-tools.js";
import { WIKI_TOOL_GROUPS } from "./wiki-tool-groups.js";

export interface WikiFile {
  path: string;
  text: string;
}

export interface WikiCheckResult {
  name: string;
  ok: boolean;
  findings: string[];
}

const TYPE_LABEL_RE = /^\*\*(Tutorial|How-to|Reference|Explanation)\.\*\*/;

const TYPE_EXEMPT = new Set(["Home.md", "Style-Guide.md", "_Sidebar.md"]);

const BANNED_CLAIMS: { phrase: string; reason: string }[] = [
  { phrase: "D&D 5e ships today", reason: "no ruleset ships with the base server" },
  { phrase: "Starfinder tomorrow", reason: "unshipped ruleset promise" },
  { phrase: "ships five prompts", reason: "the server ships six host prompts" },
  { phrase: ".holonovel-state/novels/torre-nosferatu", reason: "default data dir is the per-OS user-data location" },
  { phrase: ".holonovel-state/starter-seeded", reason: "default data dir is the per-OS user-data location" },
];

function pageName(path: string): string {
  return basename(path);
}

function pageType(text: string): string | null {
  const head = text.split("\n").slice(0, 12);
  for (const line of head) {
    const m = line.match(TYPE_LABEL_RE);
    if (m) return m[1];
  }
  return null;
}

export function validateWikiManifest(wikiDir: string): { ok: boolean; issues: string[] } {
  const issues: string[] = [];
  const sidebarPath = join(wikiDir, "_Sidebar.md");
  if (!existsSync(sidebarPath)) return { ok: true, issues: [] };
  const sidebar = readFileSync(sidebarPath, "utf-8");
  const pageNames = readdirSync(wikiDir)
    .filter((f) => f.endsWith(".md") && !f.startsWith("_"))
    .map((f) => basename(f, ".md"))
    .sort();
  const sidebarLinks = [...sidebar.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)]
    .map((m) => m[2].replace(/\.md$/, ""))
    .filter((link) => !/^[a-z]+:/i.test(link));
  const sidebarSet = new Set(sidebarLinks);
  for (const name of pageNames) {
    if (!sidebarSet.has(name)) issues.push(`Wiki page '${name}.md' not listed in _Sidebar.md`);
  }
  for (const link of sidebarLinks) {
    if (!pageNames.includes(link)) issues.push(`Sidebar links to '${link}' but no matching .md file found`);
  }
  return { ok: issues.length === 0, issues };
}

export function checkPageTypes(files: WikiFile[]): WikiCheckResult {
  const findings: string[] = [];
  for (const file of files) {
    const name = pageName(file.path);
    if (TYPE_EXEMPT.has(name)) continue;
    if (!pageType(file.text)) {
      findings.push(`${name}: missing Diátaxis label (Tutorial/How-to/Reference/Explanation) in the first 12 lines`);
    }
  }
  return { name: "page-types", ok: findings.length === 0, findings };
}

export function checkCitationPolicy(files: WikiFile[]): WikiCheckResult {
  const findings: string[] = [];
  for (const file of files) {
    const type = pageType(file.text);
    if (!type || !["Tutorial", "How-to", "Explanation"].includes(type)) continue;
    const tokens = new Set<string>();
    for (const m of file.text.matchAll(/REQ-\d+[a-z]?/g)) tokens.add(m[0]);
    for (const m of file.text.matchAll(/spec §\s*\d+(?:\.\d+)*/g)) tokens.add(m[0]);
    for (const m of file.text.matchAll(/(?<!spec )§\s*\d+(?:\.\d+)*/g)) tokens.add(m[0].trim());
    if (tokens.size > 0) {
      findings.push(`${pageName(file.path)} (${type}): internal citation(s): ${[...tokens].sort().join(", ")}`);
    }
  }
  return { name: "citation-policy", ok: findings.length === 0, findings };
}

export function checkRequiredNotices(files: WikiFile[], _wikiDir: string): WikiCheckResult {
  const findings: string[] = [];
  const byName = new Map(files.map((f) => [pageName(f.path), f]));
  const requireAnchor = (name: string, anchor: string): void => {
    const file = byName.get(name);
    if (!file) findings.push(`${name}: page missing`);
    else if (!file.text.includes(anchor)) findings.push(`${name}: missing ${anchor}`);
  };
  requireAnchor("Home.md", "<!-- wiki:is-for-me -->");
  for (const name of ["Character-Creation.md", "Combat.md", "Playing-the-Game.md"]) {
    requireAnchor(name, "<!-- wiki:requires-ruleset -->");
  }
  requireAnchor("Game-Mastering.md", "<!-- wiki:solo-play -->");
  for (const name of ["Example-Session.md", "Preparing-a-Session.md"]) {
    const file = byName.get(name);
    if (!file) findings.push(`${name}: new page missing`);
    else if (!pageType(file.text)) findings.push(`${name}: page has no Diátaxis label`);
  }
  return { name: "required-notices", ok: findings.length === 0, findings };
}

export function checkInstallParity(
  files: WikiFile[],
  expectedEngineMajor: string,
  readmeText: string,
): WikiCheckResult {
  const findings: string[] = [];
  const byName = new Map(files.map((f) => [pageName(f.path), f]));
  const requireIncludes = (name: string, needle: string): void => {
    const file = byName.get(name);
    if (!file) findings.push(`${name}: page missing`);
    else if (!file.text.includes(needle)) findings.push(`${name}: missing "${needle}"`);
  };
  requireIncludes("Getting-Started.md", "npx -y holonovel");
  requireIncludes("Getting-Started.md", '"mcpServers"');
  requireIncludes("FAQ.md", "npx -y holonovel");
  requireIncludes("Building-a-Server.md", `Node.js ${expectedEngineMajor}`);
  if (!readmeText.includes("npx -y holonovel")) findings.push("README.md: missing packaged install command");
  if (!new RegExp(`Node\\.js ${expectedEngineMajor}`).test(readmeText)) {
    findings.push(`README.md: does not state Node.js ${expectedEngineMajor}`);
  }
  for (const file of files) {
    for (const m of file.text.matchAll(/\bNode(?:\.js)?\s+(\d+)/g)) {
      if (m[1] !== expectedEngineMajor) {
        findings.push(`${pageName(file.path)}: states Node ${m[1]}, server package requires Node ${expectedEngineMajor}`);
      }
    }
  }
  return { name: "install-parity", ok: findings.length === 0, findings };
}

export function checkBannedClaims(files: WikiFile[]): WikiCheckResult {
  const findings: string[] = [];
  for (const file of files) {
    const lines = file.text.split("\n");
    for (const claim of BANNED_CLAIMS) {
      lines.forEach((line, index) => {
        if (line.includes(claim.phrase)) {
          findings.push(`${pageName(file.path)}:${index + 1}: "${claim.phrase}" (${claim.reason})`);
        }
      });
    }
  }
  return { name: "banned-claims", ok: findings.length === 0, findings };
}

export function checkToolsFreshness(
  files: WikiFile[],
  props: SpecProperties,
  defs: ToolsDefinitions,
): WikiCheckResult {
  const findings: string[] = [];
  const toolsFile = files.find((f) => pageName(f.path) === "Tools.md");
  if (!toolsFile) return { name: "tools-freshness", ok: false, findings: ["Tools.md: page missing"] };
  const region = extractToolsRegion(toolsFile.text);
  if (!region.found) {
    return {
      name: "tools-freshness",
      ok: false,
      findings: ["Tools.md: missing @wiki:tools marker pair"],
    };
  }
  if (HOST_PROMPTS.length !== props.prompt_count) {
    findings.push(`HOST_PROMPTS has ${HOST_PROMPTS.length} entries, expected ${props.prompt_count}`);
  }
  let expected: string;
  try {
    expected = renderToolsRegion(props, defs, WIKI_TOOL_GROUPS).trim();
  } catch (e) {
    return { name: "tools-freshness", ok: false, findings: [(e as Error).message] };
  }
  if (region.body.trim() !== expected) {
    findings.push("Tools.md: generated catalog region is stale — run `npm run render-wiki-tools`");
  }
  return { name: "tools-freshness", ok: findings.length === 0, findings };
}

export function checkMarkers(files: WikiFile[], props: SpecProperties): WikiCheckResult {
  const findings: string[] = [];
  for (const file of files) {
    for (const s of scanMarkers(file.text, props)) {
      findings.push(
        `${pageName(file.path)}: @spec:${s.prop} = ${s.actual ?? "(missing)"}, expected ${s.expected}`,
      );
    }
  }
  return { name: "markers", ok: findings.length === 0, findings };
}

export interface WikiCheckInput {
  files: WikiFile[];
  wikiDir: string;
  props: SpecProperties;
  toolDefinitions: ToolsDefinitions;
  expectedEngineMajor: string;
  readmeText: string;
}

export function runWikiChecks(input: WikiCheckInput): WikiCheckResult[] {
  const manifest = validateWikiManifest(input.wikiDir);
  const sidebar: WikiCheckResult = {
    name: "sidebar-manifest",
    ok: manifest.ok,
    findings: manifest.issues,
  };
  return [
    sidebar,
    checkPageTypes(input.files),
    checkCitationPolicy(input.files),
    checkRequiredNotices(input.files, input.wikiDir),
    checkInstallParity(input.files, input.expectedEngineMajor, input.readmeText),
    checkBannedClaims(input.files),
    checkToolsFreshness(input.files, input.props, input.toolDefinitions),
    checkMarkers(input.files, input.props),
  ];
}
