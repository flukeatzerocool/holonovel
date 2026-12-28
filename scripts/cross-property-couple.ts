#!/usr/bin/env npx tsx
/**
 * cross-property-couple.ts — refresh README and wiki from spec-derived properties. [build tool]
 *
 * Extracts REQ counts, appendix ranges, gate lists, and section counts from
 * the assembled spec and writes them into README.md and the wiki. Exit codes:
 * 0 = refreshed, 1 = a referenced property or command was missing.
 */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, basename } from "node:path";
import { handleHelp, parseFlag } from "./lib/args.js";
import {
  extractProperties,
  findStaleMarkers,
  injectMarkers,
  README_PATH,
  WIKI_DIR,
  PKG_PATH,
} from "./lib/spec-properties.js";

const root = join(import.meta.dirname, "..");

function getWikiPageFiles(): string[] {
  if (!existsSync(WIKI_DIR)) return [];
  return readdirSync(WIKI_DIR)
    .filter((f) => f.endsWith(".md") && !f.startsWith("_"))
    .sort();
}

function validateWikiManifest(): { ok: boolean; issues: string[] } {
  const issues: string[] = [];
  const sidebarPath = join(WIKI_DIR, "_Sidebar.md");

  if (!existsSync(sidebarPath)) {
    return { ok: true, issues: [] };
  }

  const sidebar = readFileSync(sidebarPath, "utf-8");
  const pageFiles = getWikiPageFiles();

  const pageNames = pageFiles.map((f) => basename(f, ".md"));

  const sidebarLinks = [...sidebar.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)]
    .map((m) => m[2].replace(/\.md$/, ""));

  const sidebarSet = new Set(sidebarLinks);

  for (const name of pageNames) {
    if (!sidebarSet.has(name)) {
      issues.push(`Wiki page '${name}.md' not listed in _Sidebar.md`);
    }
  }

  for (const link of sidebarLinks) {
    if (link === "https://git.gay/flukeatzerocool/Holonovel") continue;
    if (!pageNames.includes(link)) {
      issues.push(`Sidebar links to '${link}' but no matching .md file found`);
    }
  }

  return { ok: issues.length === 0, issues };
}

function validateReadmeCommandTable(): { ok: boolean; issues: string[] } {
  const issues: string[] = [];

  if (!existsSync(README_PATH)) {
    return { ok: true, issues: [] };
  }

  const readme = readFileSync(README_PATH, "utf-8");
  const pkg = JSON.parse(readFileSync(PKG_PATH, "utf-8"));
  const pkgScripts = Object.keys(pkg.scripts);

  const tableCmdPattern = /`npm run (\S+)`/g;
  for (const match of readme.matchAll(tableCmdPattern)) {
    const cmd = match[1];
    if (!pkgScripts.includes(cmd)) {
      issues.push(`README references 'npm run ${cmd}' — not found in package.json scripts`);
    }
  }

  return { ok: issues.length === 0, issues };
}

function validateWikiCommandTable(filePath: string): { ok: boolean; issues: string[] } {
  const issues: string[] = [];
  if (!existsSync(filePath)) return { ok: true, issues: [] };

  const content = readFileSync(filePath, "utf-8");
  const pkg = JSON.parse(readFileSync(PKG_PATH, "utf-8"));
  const pkgScripts = Object.keys(pkg.scripts);

  const tableCmdPattern = /`npm run (\S+)`/g;
  for (const match of content.matchAll(tableCmdPattern)) {
    const cmd = match[1];
    if (!pkgScripts.includes(cmd)) {
      issues.push(`${basename(filePath)} references 'npm run ${cmd}' — not found in package.json scripts`);
    }
  }

  return { ok: issues.length === 0, issues };
}

const USAGE = `Usage: npx tsx scripts/cross-property-couple.ts [--check] [--include-wiki]

  --check         Verify @spec markers match the spec-derived values; report
                  drift and exit 1 without writing.
  --include-wiki  Also check wiki pages under .holonovel-state/wiki (off by
                  default: the wiki is a separate repo the push pipeline
                  refreshes, so it is not a commit-gate surface).
  --help, -h      Show this message.

Exit codes: 0 = refreshed / markers fresh, 1 = a property, command, or marker
was missing or stale.
`;

function main(): void {
  handleHelp(process.argv, USAGE);
  const checkMode = parseFlag(process.argv, "--check");
  const includeWiki = parseFlag(process.argv, "--include-wiki");
  const { props, errors: propertyErrors } = extractProperties();
  const errors: string[] = [...propertyErrors];
  const warnings: string[] = [];

  console.log("=== Spec properties ===\n");

  console.log(`  REQ count:         ${props.req_count}`);
  console.log(`  Line count:        ${props.line_count}`);
  console.log(`  Appendix range:    ${props.appendix_range}`);
  console.log(`  Body sections:     ${props.main_section_count}`);
  console.log(`  Verification gates: ${props.verification_workflow_count} (${props.gate_list})`);
  console.log(`  Tool surface:      ${props.tool_count} tools, ${props.prompt_count} host prompts`);
  console.log(`  Version:           ${props.version}`);
  console.log(`  Date:              ${props.date}`);

  if (propertyErrors.length > 0) {
    for (const e of propertyErrors) console.error(`  FAIL  ${e}`);
    console.error(`\n${propertyErrors.length} property extraction error(s).`);
    process.exit(1);
  }

  if (checkMode) {
    console.log("\n=== Checking markers ===\n");
    const wikiFiles = includeWiki ? getWikiPageFiles().map((f) => join(WIKI_DIR, f)) : [];
    const filesToCheck = [README_PATH, ...wikiFiles].filter(existsSync);
    for (const fp of filesToCheck) {
      for (const s of findStaleMarkers(fp, props)) {
        console.log(
          `  STALE  ${fp.replace(root + "/", "")}: @spec:${s.prop} = ${s.actual ?? "(missing)"}, expected ${s.expected}`
        );
        errors.push(`stale @spec:${s.prop} in ${fp}`);
      }
    }
    if (errors.length === 0) {
      console.log(`  OK   ${filesToCheck.length} file(s): all @spec markers match`);
      process.exit(0);
    }
    console.log(`\n${errors.length} stale marker(s). Run \`npm run refresh-properties\` to update.`);
    process.exit(1);
  }

  console.log("\n=== Injecting markers ===\n");

  if (existsSync(README_PATH)) {
    const r = injectMarkers(README_PATH, props);
    if (!r.matched) {
      console.log(`  info  README.md — no markers found`);
    } else if (!r.changed) {
      console.log(`  info  README.md — markers up to date`);
    }
  }

  const pageFiles = getWikiPageFiles();
  let wikiChanged = 0;
  let wikiMatched = 0;
  for (const file of pageFiles) {
    const fp = join(WIKI_DIR, file);
    const r = injectMarkers(fp, props);
    if (r.changed) wikiChanged++;
    if (r.matched) wikiMatched++;
  }
  if (wikiMatched === 0) {
    console.log(`  info  wiki/ — no markers found in ${pageFiles.length} pages`);
  } else if (wikiChanged === 0) {
    console.log(`  info  wiki/ — markers up to date in ${wikiMatched} pages`);
  }

  console.log("\n=== Wiki manifest validation ===\n");

  const manifest = validateWikiManifest();
  if (manifest.ok) {
    console.log(`  OK   _Sidebar.md: ${getWikiPageFiles().length} pages listed`);
  } else {
    for (const issue of manifest.issues) {
      console.log(`  FAIL  ${issue}`);
      errors.push(issue);
    }
  }

  console.log("\n=== Command table validation ===\n");

  const readmeCmds = validateReadmeCommandTable();
  if (readmeCmds.ok) {
    console.log("  OK   README.md: command references match package.json");
  } else {
    for (const issue of readmeCmds.issues) {
      console.log(`  FAIL  ${issue}`);
      errors.push(issue);
    }
  }

  const specContribPath = join(WIKI_DIR, "Spec-Contributing.md");
  if (existsSync(specContribPath)) {
    const wikiCmds = validateWikiCommandTable(specContribPath);
    if (wikiCmds.ok) {
      console.log("  OK   Spec-Contributing.md: command references match package.json");
    } else {
      for (const issue of wikiCmds.issues) {
        console.log(`  FAIL  ${issue}`);
        errors.push(issue);
      }
    }
  }

  console.log();

  if (errors.length > 0) {
    console.error(`${errors.length} error(s), ${warnings.length} warning(s)`);
    process.exit(1);
  }

  console.log(`Cross-property coupling complete. 0 errors.`);
  process.exit(0);
}

main();
