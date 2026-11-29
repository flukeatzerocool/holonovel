#!/usr/bin/env npx tsx
/**
 * check-aar-performance.ts — gate the AAR performance section. [gate]
 *
 * Applies the stable-section rule from `--since` (default 2026-11-29) so the
 * legacy 2026-11-28 AARs are not retroactively failed.
 * Exit codes: 0 = pass, 1 = findings or bad input, 2 = fatal.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { aarDate, checkAarPerformance } from "./lib/aar-performance.js";

const ROOT = join(import.meta.dirname, "..");
const USAGE = `Usage: npx tsx scripts/check-aar-performance.ts [--since YYYY-MM-DD] [--all] [--json]

  --since  Apply the rule to AARs dated on or after this day (default 2026-11-29).
  --all    Apply to every AAR, including legacy increments.
  --json   Print a schema-1 JSON object.
  --help   Show this message.`;

const args = process.argv.slice(2);
let since: string | null = "2026-11-29";
let json = false;
for (const arg of args) {
  if (arg === "--help" || arg === "-h") { console.log(USAGE); process.exit(0); }
  if (arg === "--json") { json = true; continue; }
  if (arg === "--all") { since = null; continue; }
  if (arg === "--since") {
    const index = args.indexOf(arg);
    const value = args[index + 1];
    if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) { console.error("check-aar-performance: --since needs YYYY-MM-DD"); process.exit(1); }
    since = value;
    continue;
  }
  if (arg.startsWith("--")) { console.error(`check-aar-performance: unknown argument ${arg}`); process.exit(1); }
}

const dir = join(ROOT, "docs", "plans");
const findings: Array<{ increment: string; errors: string[] }> = [];
for (const name of readdirSync(dir).filter((entry) => /^\d{4}-\d{2}-\d{2}-/.test(entry))) {
  const aar = join(dir, name, "aar.md");
  if (!existsSync(aar)) continue;
  const date = aarDate(`${name}/aar.md`) ?? name.slice(0, 10);
  if (since !== null && date < since) continue;
  const errors = checkAarPerformance(readFileSync(aar, "utf8"));
  if (errors.length > 0) findings.push({ increment: name, errors });
}

if (json) {
  console.log(JSON.stringify({ schema: 1, findings }, null, 2));
} else if (findings.length === 0) {
  console.log(`aar performance: PASS (since ${since ?? "all"})`);
} else {
  console.error(`aar performance: ${findings.length} finding(s)`);
  for (const finding of findings) for (const error of finding.errors) console.error(`  ${finding.increment}: ${error}`);
}
process.exit(findings.length === 0 ? 0 : 1);
