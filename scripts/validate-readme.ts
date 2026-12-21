#!/usr/bin/env npx tsx
/**
 * validate-readme.ts — README guardrail. [gate]
 *
 * Verifies README structure, voice, links, and comparison table against the
 * README DESIGN comment. Exit codes: 0 = pass, 1 = an error-class finding.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readReadme, extractHeadings, extractLinks, extractBulletLists, proseOnly, proseLines, slugify } from "./lib/parse-readme.js";
import { handleHelp, parseValueFlag, rejectUnknown } from "./lib/args.js";
import { jaccard } from "./lib/similarity.js";

const ROOT = join(import.meta.dirname, "..");
const DEFAULT_DEFS = join(ROOT, "holonovel", "tool-definitions.json");
const USAGE = `Usage: npx tsx scripts/validate-readme.ts [--readme <path>] [--defs <path>]

  --readme <path>  README file to validate (default: repository README.md)
  --defs <path>    tool-definitions artifact (default: holonovel/tool-definitions.json)
  --help           Show this message.
`;

interface Issue {
  line?: number;
  error: boolean;
  msg: string;
}

interface ToolDefinitions {
  surface_names?: { tools?: unknown };
  hidden_aliases?: Array<{ name?: unknown }>;
}

function loadProseSigns(defsPath: string): string[] {
  let parsed: ToolDefinitions;
  try {
    parsed = JSON.parse(readFileSync(defsPath, "utf-8")) as ToolDefinitions;
  } catch (error) {
    throw new Error(`cannot read tool definitions at ${defsPath}: ${(error as Error).message}`);
  }
  const tools = parsed.surface_names?.tools;
  if (!Array.isArray(tools) || tools.some((name) => typeof name !== "string")) {
    throw new Error(`tool definitions at ${defsPath} are missing surface_names.tools`);
  }
  const aliases = (parsed.hidden_aliases ?? []).map((alias) => alias?.name).filter(
    (name): name is string => typeof name === "string" && name.length > 0,
  );
  return [...new Set([...tools, ...aliases])];
}

function codeSpanRanges(line: string): Array<[number, number]> {
  const ranges: Array<[number, number]> = [];
  for (const match of line.matchAll(/`[^`]*`/g)) {
    const start = match.index ?? 0;
    ranges.push([start, start + match[0].length]);
  }
  return ranges;
}

function checkToolNamesInProse(text: string, toolNames: string[]): Issue[] {
  const issues: Issue[] = [];
  const plines = proseLines(text);
  const patterns = toolNames.map((name) => ({
    name,
    pattern: new RegExp(
      `(?<![A-Za-z0-9_])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![A-Za-z0-9_])`,
      "g",
    ),
  }));

  for (const { line, content } of plines) {
    const spans = codeSpanRanges(content);
    for (const { name, pattern } of patterns) {
      let inProse = false;
      for (const match of content.matchAll(pattern)) {
        const index = match.index ?? 0;
        if (spans.some(([start, end]) => index >= start && index < end)) continue;
        inProse = true;
        break;
      }
      if (inProse) {
        issues.push({
          line,
          error: true,
          msg: `Tool name '${name}' in prose at line ${line} — use natural-language prompts instead`,
        });
      }
    }
  }

  return issues;
}

function checkDesignComment(text: string): Issue[] {
  const issues: Issue[] = [];
  const lines = text.split("\n");
  let commentStart = -1;
  let commentEnd = -1;
  for (let i = 0; i < Math.min(lines.length, 200); i++) {
    if (lines[i].trim().startsWith("<!--")) commentStart = i;
    if (lines[i].trim().endsWith("-->") && commentStart !== -1) {
      commentEnd = i;
      break;
    }
  }
  if (commentStart === -1) {
    issues.push({ error: true, msg: "README DESIGN HTML comment missing — must appear within first 60 lines" });
    return issues;
  }
  if (commentStart === -1 || commentEnd === -1 || commentEnd - commentStart < 3) {
    issues.push({ error: true, msg: "README DESIGN HTML comment is too short — missing expected design rules" });
    return issues;
  }
  const commentBody = lines.slice(commentStart, commentEnd + 1).join("\n");
  const requiredKeys = ["Product principle.", "Voice.", "Plain English", "Structure.", "Audience split."];
  for (const key of requiredKeys) {
    if (!commentBody.includes(key)) {
      issues.push({ error: true, msg: `README DESIGN comment missing '${key}' section` });
    }
  }
  if (!commentBody.includes("No repetition.")) {
    issues.push({ error: false, msg: "README DESIGN comment missing 'No repetition.' clause" });
  }
  return issues;
}

function checkHeadingOrder(text: string): Issue[] {
  const issues: Issue[] = [];
  const headings = extractHeadings(text);

  if (headings.length === 0) {
    issues.push({ error: true, msg: "No ATX headings found" });
    return issues;
  }

  const h1 = headings[0];
  if (h1.level !== 1 || !h1.title.startsWith("Holonovel")) {
    issues.push({ line: h1.line, error: true, msg: `First heading must be '# Holonovel', got '# ${h1.title}'` });
  }

  const expected: { level: number; title: string }[] = [
    { level: 1, title: "Holonovel" },
    { level: 2, title: "Table of contents" },
    { level: 2, title: "Run a server" },
    { level: 2, title: "How it works" },
    { level: 2, title: "How it compares" },
    { level: 2, title: "Contributing" },
    { level: 2, title: "License" },
  ];

  let expIdx = 0;
  const headingTitles = headings.map((h) => h.title);
  for (let i = 0; i < headings.length && expIdx < expected.length; i++) {
    if (headings[i].title === expected[expIdx].title) {
      if (headings[i].level !== expected[expIdx].level) {
        issues.push({
          line: headings[i].line,
          error: true,
          msg: `Heading '${headings[i].title}' is h${headings[i].level}, expected h${expected[expIdx].level}`,
        });
      }
      expIdx++;
    }
  }

  if (expIdx < expected.length) {
    const missing = expected.slice(expIdx).map((e) => `'${e.title}'`).join(", ");
    issues.push({ error: true, msg: `Missing expected section(s): ${missing}` });
  }

  for (const h of headings) {
    if (h.level === 3) continue;
    if (!expected.some((e) => e.title === h.title) && !headingTitles.slice(0, headings.indexOf(h)).includes(h.title)) {
      issues.push({
        line: h.line,
        error: false,
        msg: `Unexpected h2 heading '${h.title}' — not in canonical section list`,
      });
    }
  }

  return issues;
}

function checkNoSetextHeadings(text: string): Issue[] {
  const issues: Issue[] = [];
  let previousLine = "";
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (/^=+$/.test(trimmed) && previousLine.trim().length > 0 && !previousLine.trim().startsWith("```")) {
      issues.push({ line: i, error: true, msg: `Setext h1 heading (===) at line ${i + 1} — use ATX instead` });
    }
    if (/^-{3,}$/.test(trimmed) && previousLine.trim().length > 0 && !previousLine.trim().startsWith("```")) {
      issues.push({ line: i, error: true, msg: `Possible setext h2 heading (---) at line ${i + 1} — use ATX instead` });
    }
    previousLine = lines[i];
  }
  return issues;
}

function checkFeatureLists(text: string): Issue[] {
  const issues: Issue[] = [];
  const lists = extractBulletLists(text);

  // Two bulleted lists are mandated by the README DESIGN comment and are not
  // feature lists: the Table of contents (navigation) and the License
  // attribution list (sources, not features). Exempt both line ranges.
  const lines = text.split("\n");
  const sectionRange = (heading: string): { start: number; end: number } => {
    let start = -1;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].trim().startsWith(heading)) {
        start = i + 1;
        continue;
      }
      if (start !== -1 && /^##\s/.test(lines[i])) return { start, end: i + 1 };
    }
    return { start, end: lines.length };
  };
  const toc = sectionRange("## Table of contents");
  const license = sectionRange("## License");

  for (const list of lists) {
    if (list.items.length >= 3) {
      const inToc = toc.start !== -1 && list.startLine >= toc.start && list.startLine < toc.end;
      const inLicense = license.start !== -1 && list.startLine >= license.start && list.startLine < license.end;
      if (inToc || inLicense) continue;
      issues.push({
        line: list.startLine,
        error: false,
        msg: `${list.items.length}-item bullet list at line ${list.startLine} — may be a feature list; 'No feature lists.' per design comment`,
      });
    }
  }

  return issues;
}

function checkInternalLinks(text: string): Issue[] {
  const issues: Issue[] = [];
  const links = extractLinks(text);
  const headings = extractHeadings(text);
  const headingSlugs = new Set(headings.map((h) => slugify(h.title)));

  for (const link of links) {
    if (link.url.startsWith("#") && link.url.length > 1) {
      const targetSlug = link.url.slice(1);
      if (!headingSlugs.has(targetSlug)) {
        issues.push({
          line: link.line,
          error: true,
          msg: `Internal link '#${targetSlug}' at line ${link.line} does not match any heading slug`,
        });
      }
    }
  }

  return issues;
}

function checkVoiceDrift(text: string): Issue[] {
  const issues: Issue[] = [];
  const plines = proseLines(text);
  const firstPersonRe = /\b(we|us|I)\b/g;

  for (const { line, content } of plines) {
    if (content.trim().startsWith(">")) continue;
    for (const match of content.matchAll(firstPersonRe)) {
      const ctx = content.slice(Math.max(0, match.index - 20), match.index + match[0].length + 20);
      issues.push({
        line,
        error: false,
        msg: `First-person '${match[1]}' at line ${line} — design comment specifies direct address ('you'): "...${ctx}..."`,
      });
    }
  }

  return issues;
}

function checkNearDuplicates(text: string): Issue[] {
  const issues: Issue[] = [];
  const prose = proseOnly(text);
  const sentences = prose.split(/(?<=[.!?])\s+/);

  for (let i = 0; i < sentences.length; i++) {
    const aWords = new Set(sentences[i].toLowerCase().split(/\s+/).filter((w) => w.length > 3));
    for (let j = i + 1; j < sentences.length; j++) {
      const bWords = new Set(sentences[j].toLowerCase().split(/\s+/).filter((w) => w.length > 3));
      if (aWords.size === 0 || bWords.size === 0) continue;
      const jac = jaccard(aWords, bWords);
      if (jac >= 0.7) {
        issues.push({
          error: false,
          msg: `Near-duplicate sentences (${(jac * 100).toFixed(0)}% word overlap): "${sentences[i].slice(0, 80)}" ≈ "${sentences[j].slice(0, 80)}"`,
        });
        break;
      }
    }
  }

  return issues;
}

function checkExternalLinks(text: string): Issue[] {
  const issues: Issue[] = [];
  const links = extractLinks(text);
  const externals = links.filter((l) => l.url.startsWith("http"));

  if (externals.length === 0) {
    issues.push({ error: false, msg: "No external links found — verify manually" });
    return issues;
  }

  const urlCounts = new Map<string, number>();
  const domains = new Set<string>();
  for (const link of externals) {
    try {
      const url = new URL(link.url);
      domains.add(url.hostname);
      urlCounts.set(link.url, (urlCounts.get(link.url) || 0) + 1);
    } catch {
      issues.push({ line: link.line, error: false, msg: `Potentially malformed external URL '${link.url}' at line ${link.line}` });
    }
  }

  for (const [url, count] of urlCounts) {
    if (count > 1) {
      issues.push({ error: false, msg: `URL '${url}' linked ${count} times — verify deduplication` });
    }
  }

  if (domains.size < 2) {
    issues.push({ error: false, msg: `Only ${domains.size} external domain(s) referenced — verify scope` });
  }

  return issues;
}

function checkComparisonTable(text: string): Issue[] {
  const issues: Issue[] = [];
  const compareIdx = text.indexOf("## How it compares");
  if (compareIdx === -1) {
    issues.push({ error: true, msg: "'## How it compares' section not found" });
    return issues;
  }

  const nextHeadingRe = /^##\s/m;
  const nextMatch = text.slice(compareIdx + 1).match(nextHeadingRe);
  const section = nextMatch ? text.slice(compareIdx, compareIdx + nextMatch.index!) : text.slice(compareIdx);

  const lines = section.split("\n");
  let headerFound = false;
  let colCount = 0;
  let rowCount = 0;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("| Category") && trimmed.includes("Holonovel")) {
      headerFound = true;
      colCount = trimmed.split("|").filter((c) => c.trim().length > 0).length;
      continue;
    }
    if (trimmed.startsWith("| ---")) continue;
    if (trimmed.startsWith("|") && headerFound && trimmed.length > 2) {
      const cols = trimmed.split("|").filter((c) => c.trim().length > 0);
      if (cols.length !== colCount) {
        issues.push({ error: false, msg: `Comparison table row has ${cols.length} columns, expected ${colCount}` });
      }
      rowCount++;
    }
  }

  if (!headerFound) {
    issues.push({ error: true, msg: "Comparison table header not found — expected 'Category | What you're used to | How Holonovel differs'" });
  }

  if (rowCount < 3) {
    issues.push({ error: false, msg: `Comparison table has ${rowCount} data rows — expected at least 3` });
  }

  return issues;
}

function checkSectionLengths(text: string): Issue[] {
  const issues: Issue[] = [];
  const headings = extractHeadings(text);
  const lines = text.split("\n");

  for (let i = 0; i < headings.length; i++) {
    if (headings[i].level === 3) continue;

    const startLine = headings[i].line;
    let endLine = lines.length;
    let hasSub = false;
    const boundary = headings[i].level === 1 ? 6 : headings[i].level;
    for (let k = i + 1; k < headings.length; k++) {
      if (headings[k].level === 3) hasSub = true;
      if (headings[k].level <= boundary) {
        endLine = headings[k].line - 1;
        break;
      }
    }

    let wordCount = 0;
    let inBlock = false;
    for (let j = startLine - 1; j < endLine; j++) {
      if (lines[j].trim().startsWith("```")) {
        inBlock = !inBlock;
        continue;
      }
      if (inBlock) continue;
      const trimmed = lines[j].trim();
      if (trimmed.startsWith(">")) continue;
      if (/^\s*\|/.test(lines[j])) continue;
      if (/^\s*<!--/.test(lines[j])) continue;
      wordCount += trimmed.split(/\s+/).filter((w) => w.length > 0).length;
    }

    if (headings[i].title === "Holonovel") {
      if (wordCount > 200) {
        issues.push({ error: false, msg: `Hero section is ${wordCount} words — may be growing too long (suggest ≤200)` });
      }
      continue;
    }

    const hasTable = lines.slice(startLine - 1, endLine).some((l) => /^\s*\|.*\|/.test(l));
    if (wordCount < 30 && !hasTable) {
      issues.push({ error: false, msg: `Section '${headings[i].title}' is ${wordCount} words — may be underdeveloped (suggest ≥30)` });
    }
    if (wordCount > 350 && !hasSub) {
      issues.push({ error: false, msg: `Section '${headings[i].title}' is ${wordCount} words — may be growing too long (suggest ≤350)` });
    }
  }

  return issues;
}

function checkWordBudget(text: string): Issue[] {
  const issues: Issue[] = [];
  const lines = text.split("\n");

  // Design comment range (excluded — author guidance, not prose).
  let commentStart = -1;
  let commentEnd = -1;
  let inComment = false;
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!inComment && trimmed.startsWith("<!--")) {
      commentStart = i;
      inComment = true;
      if (trimmed.endsWith("-->")) {
        commentEnd = i;
        break;
      }
      continue;
    }
    if (inComment && trimmed.endsWith("-->")) {
      commentEnd = i;
      break;
    }
  }

  // Table of contents range (excluded — navigation, not prose).
  let tocStart = -1;
  let tocEnd = lines.length;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim().startsWith("## Table of contents")) {
      tocStart = i;
      continue;
    }
    if (tocStart !== -1 && /^##\s/.test(lines[i].trim())) {
      tocEnd = i;
      break;
    }
  }

  // Footer range (excluded — attribution, RSS, date).
  let lastHeading = -1;
  for (let i = 0; i < lines.length; i++) {
    if (/^#{1,3}\s+/.test(lines[i])) lastHeading = i;
  }
  let footerStart = -1;
  for (let i = lastHeading + 1; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (trimmed.startsWith("Canonical origin:") || trimmed.startsWith("License:")) {
      footerStart = i;
      break;
    }
  }

  let words = 0;
  let inBlock = false;
  for (let i = 0; i < lines.length; i++) {
    if (i >= commentStart && i <= commentEnd) continue;
    if (tocStart !== -1 && i >= tocStart && i < tocEnd) continue;
    if (footerStart !== -1 && i >= footerStart) continue;
    const trimmed = lines[i].trim();
    if (trimmed.startsWith("```")) {
      inBlock = !inBlock;
      continue;
    }
    if (inBlock) continue;
    if (trimmed.startsWith(">")) continue;
    if (/^\s*\|/.test(lines[i])) continue;
    words += trimmed.split(/\s+/).filter((w) => w.length > 0).length;
  }

  if (words > 1600) {
    issues.push({
      error: true,
      msg: `README prose is ${words} words — exceeds the 1,600-word budget (README DESIGN 'Word budget.')`,
    });
  }

  return issues;
}

function checkTocSync(text: string): Issue[] {
  const issues: Issue[] = [];
  const headings = extractHeadings(text);
  const headingSlugs = headings
    .filter((h) => h.level >= 2 && h.title !== "Table of contents")
    .map((h) => ({ title: h.title, slug: slugify(h.title) }));

  const tocIdx = text.indexOf("## Table of contents");
  if (tocIdx === -1) {
    issues.push({ error: true, msg: "'## Table of contents' section not found" });
    return issues;
  }
  const afterToc = text.slice(tocIdx + "## Table of contents".length);
  const nextH2 = afterToc.search(/^##\s/m);
  const tocBlock = nextH2 === -1 ? afterToc : afterToc.slice(0, nextH2);

  const tocSlugs = extractLinks(tocBlock)
    .filter((l) => l.url.startsWith("#") && l.url.length > 1)
    .map((l) => l.url.slice(1));

  for (const { title, slug } of headingSlugs) {
    if (!tocSlugs.includes(slug)) {
      issues.push({ error: true, msg: `Heading '${title}' (anchor '#${slug}') missing from Table of contents` });
    }
  }
  for (const slug of tocSlugs) {
    if (!headingSlugs.some((h) => h.slug === slug)) {
      issues.push({ error: true, msg: `TOC link '#${slug}' does not match any heading` });
    }
  }

  const audienceTags = ["operators", "evaluators"];
  for (const tag of audienceTags) {
    if (!tocBlock.includes(tag)) {
      issues.push({ error: false, msg: `TOC missing audience tag '${tag}' on an h2 entry` });
    }
  }

  return issues;
}

function main(): void {
  const argv = process.argv.slice(2);
  handleHelp(argv, USAGE);
  rejectUnknown(argv, new Set(["--readme", "--defs", "--help", "-h"]), USAGE, new Set(["--readme", "--defs"]));
  const readmePath = parseValueFlag(argv, "--readme") ?? undefined;
  const defsPath = parseValueFlag(argv, "--defs") ?? DEFAULT_DEFS;
  const proseSigns = loadProseSigns(defsPath);
  const text = readReadme(readmePath);
  let errors = 0;
  let warnings = 0;

  const checks: { name: string; run: (t: string) => Issue[]; severity: string }[] = [
    { name: "Design comment", run: checkDesignComment, severity: "hard" },
    { name: "Section heading order", run: checkHeadingOrder, severity: "hard" },
    { name: "No setext headings", run: checkNoSetextHeadings, severity: "hard" },
    { name: "Tool names in prose", run: (t) => checkToolNamesInProse(t, proseSigns), severity: "hard" },
    { name: "Feature lists", run: checkFeatureLists, severity: "soft" },
    { name: "Internal links", run: checkInternalLinks, severity: "hard" },
    { name: "TOC sync", run: checkTocSync, severity: "hard" },
    { name: "Voice drift", run: checkVoiceDrift, severity: "soft" },
    { name: "Near-duplicate sentences", run: checkNearDuplicates, severity: "soft" },
    { name: "External links", run: checkExternalLinks, severity: "soft" },
    { name: "Comparison table", run: checkComparisonTable, severity: "soft" },
    { name: "Section lengths", run: checkSectionLengths, severity: "soft" },
    { name: "Word budget", run: checkWordBudget, severity: "hard" },
  ];

  for (const { name, run, severity } of checks) {
    const issues = run(text);
    if (issues.length > 0) {
      console.log(`\n--- ${name} ---`);
      for (const issue of issues) {
        const prefix = severity === "hard" && issue.error ? "ERROR" : "WARNING";
        if (severity === "hard" && issue.error) errors++;
        else warnings++;
        console.log(`${prefix}: ${issue.msg}`);
      }
    } else {
      console.log(`PASS: ${name}`);
    }
  }

  console.log(`\n${errors} error(s), ${warnings} warning(s)`);
  if (errors > 0) {
    process.exit(1);
  }
}

main();
