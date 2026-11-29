#!/usr/bin/env npx tsx
/**
 * check-plan-blast-radius.ts — gate a plan's Files-expected against derived
 * surfaces. [gate]
 *
 * Purpose: catch the recurring plan gap where a plan names a trigger path but
 * omits the generated artifacts or anchor libraries that trigger rewrites.
 * Exit codes: 0 = no findings, 1 = findings (or bad input), 2 = fatal.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { missingDerivedSurfaces, parsePlanFiles, shouldCheck, type DerivedFinding } from "./lib/derived-surfaces.js";

const ROOT = join(import.meta.dirname, "..");
const USAGE = `Usage: npx tsx scripts/check-plan-blast-radius.ts [--plan <path>]... [--all] [--since YYYY-MM-DD] [--base <ref>] [--json]

  --plan    Plan artifact to check; repeatable.
  --all     Check every docs/plans/*/plan.md.
  --since   Skip plans whose directory date is earlier than this.
  --base    Also flag changed paths outside Files expected since this ref.
  --json    Print a schema-1 JSON object.
  --help    Show this message.`;

function fail(message: string): never {
  console.error(`check-plan-blast-radius: ${message}`);
  process.exit(1);
}

const args = process.argv.slice(2);
let plans: string[] = [];
let all = false;
let since: string | null = null;
let base: string | null = null;
let json = false;
for (let i = 0; i < args.length; i++) {
  const arg = args[i]!;
  if (arg === "--help" || arg === "-h") {
    console.log(USAGE);
    process.exit(0);
  }
  if (arg === "--all") { all = true; continue; }
  if (arg === "--json") { json = true; continue; }
  if (arg === "--plan") {
    const value = args[++i];
    if (!value) fail("--plan needs a path");
    plans.push(value);
    continue;
  }
  if (arg === "--since") {
    const value = args[++i];
    if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) fail("--since needs YYYY-MM-DD");
    since = value;
    continue;
  }
  if (arg === "--base") {
    const value = args[++i];
    if (!value) fail("--base needs a ref");
    base = value;
    continue;
  }
  fail(`unknown argument ${arg}`);
}

if (all) {
  const dir = join(ROOT, "docs", "plans");
  plans = readdirSync(dir)
    .filter((name) => /^\d{4}-\d{2}-\d{2}-/.test(name))
    .map((name) => join(dir, name, "plan.md"))
    .filter((path) => existsSync(path));
}
if (plans.length === 0) fail("no plan given; use --plan <path> or --all");

let changed: string[] = [];
if (base) {
  try {
    changed = execFileSync("git", ["diff", "--name-only", `${base}..HEAD`], { cwd: ROOT, encoding: "utf8" })
      .split("\n")
      .filter(Boolean);
  } catch {
    fail(`cannot diff --base ${base}`);
  }
}

const findings: DerivedFinding[] = [];
for (const plan of plans) {
  if (!shouldCheck(plan, since)) continue;
  const text = readFileSync(plan, "utf8");
  const files = parsePlanFiles(text);
  if (files.expected.length === 0) continue;
  for (const finding of missingDerivedSurfaces(files.expected, files.excluded)) {
    findings.push({ ...finding, plan });
  }
  if (base) {
    const outside = changed.filter((path) => !files.expected.includes(path) && !files.excluded.includes(path));
    if (outside.length > 0) findings.push({ plan, missing: outside, rule: `changed outside Files expected since ${base}` });
  }
}

if (json) {
  console.log(JSON.stringify({ schema: 1, findings }, null, 2));
} else if (findings.length === 0) {
  console.log(`plan blast radius: PASS (${plans.length} plan(s))`);
} else {
  console.error(`plan blast radius: ${findings.length} finding(s)`);
  for (const finding of findings) {
    console.error(`  ${finding.plan}: ${finding.rule}`);
    for (const path of finding.missing) console.error(`    missing: ${path}`);
  }
}
process.exit(findings.length === 0 ? 0 : 1);
