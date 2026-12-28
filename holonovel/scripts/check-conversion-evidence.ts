#!/usr/bin/env npx tsx
/**
 * check-conversion-evidence.ts — verify recorded conversion evidence. [gate]
 *
 * Purpose: confirm the conversion records satisfy REQ-452 / Appendix G before
 * converted content is used downstream. Verifies a structured Appendix G.5
 * record (via `--record <json>`) or the defined DECISIONS.md table fallback:
 * the converter/version pin, a G.5 table with a `phase-1 trial` row, per-content
 * fidelity ≥90% and the Phase-1 gate ≥70%, artifact dispositions (no `pending`),
 * a cross-converter or `[single-converter]` record line, and a non-empty
 * `Justification:` line. Reading-order scores and prose percentages are never
 * compared to the content-fidelity thresholds.
 *
 * Exit codes: 0 = pass (or report-only without --strict), or "conversion not
 * selected — waived"; 1 = usage error, unknown flag, or findings under
 * --strict; 2 = fatal (unreadable input).
 *
 * Usage: npx tsx scripts/check-conversion-evidence.ts [--strict]
 *          [--decisions <path>] [--record <path>]
 */

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { handleHelp, parseValueFlag, rejectUnknown } from "../../scripts/lib/args.js";
import {
  evaluateDecisionsFallback,
  validateConversionRecord,
  type ConversionCheck,
} from "../../scripts/lib/convert-pdf.js";

const ROOT = join(import.meta.dirname, "..");

const USAGE = `check-conversion-evidence.ts — verify conversion records (REQ-452).

Usage: npx tsx scripts/check-conversion-evidence.ts [--strict]
         [--decisions <path>] [--record <path>]
  --strict       exit 1 on any missing record or threshold break
  --decisions    path to DECISIONS.md (default: holonovel/DECISIONS.md)
  --record       structured Appendix G.5 JSON record (replaces DECISIONS.md)
  --help, -h     show this message
`;

const argv = process.argv.slice(2);
handleHelp(argv, USAGE);
rejectUnknown(
  argv,
  new Set(["--strict", "--decisions", "--record", "--help", "-h"]),
  USAGE,
  new Set(["--decisions", "--record"]),
);

function flagValue(flag: string): string | null {
  const value = parseValueFlag(argv, flag);
  if (argv.includes(flag) && (value === null || value.trim() === "")) {
    console.error(`missing value for ${flag}`);
    process.exit(1);
  }
  return value;
}

function readInput(path: string): string {
  if (!existsSync(path)) {
    console.error(`FATAL: cannot read ${path}`);
    process.exit(2);
  }
  try {
    return readFileSync(path, "utf-8");
  } catch {
    // Unreadable input is the fatal class for this gate.
    console.error(`FATAL: cannot read ${path}`);
    process.exit(2);
  }
}

const strict = argv.includes("--strict");
const recordPath = flagValue("--record");
const decisionsPath = flagValue("--decisions") ?? join(ROOT, "DECISIONS.md");

let checks: ConversionCheck[];
if (recordPath) {
  const text = readInput(recordPath);
  let parsed: unknown;
  let parseError: string | null = null;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    parseError = (error as Error).message;
  }
  if (parseError !== null) {
    checks = [{ label: `structured record ${recordPath} is valid JSON (${parseError})`, ok: false }];
  } else {
    const errors = validateConversionRecord(parsed);
    checks =
      errors.length === 0
        ? [{ label: `structured record ${recordPath} validates against Appendix G.5`, ok: true }]
        : errors.map((error) => ({ label: `structured record: ${error}`, ok: false }));
  }
} else {
  const text = readInput(decisionsPath);
  const fallback = evaluateDecisionsFallback(text);
  if (!fallback.selected) {
    console.log("conversion not selected — waived (no converter pin, G.5 table, or artifact disposition recorded).");
    process.exit(0);
  }
  checks = fallback.checks;
}

let failed = 0;
for (const check of checks) {
  console.log(`${check.ok ? "OK  " : "FAIL"}  ${check.label}`);
  if (!check.ok) failed++;
}

console.log(`\n${checks.length} conversion-evidence check(s): ${checks.length - failed} pass, ${failed} fail.`);
if (strict && failed > 0) {
  console.error(`conversion evidence verification FAILED: ${failed} missing or broken record(s).`);
  process.exit(1);
}
process.exit(0);
