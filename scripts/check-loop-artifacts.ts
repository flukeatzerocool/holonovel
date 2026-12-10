#!/usr/bin/env npx tsx
/**
 * check-loop-artifacts.ts — gate the increment artifact contract. [gate]
 *
 * Purpose: an increment under docs/plans/ must carry plan.md, tasks.md, and an
 * aar.md ending in a LOOP PAUSED / LOOP OPEN token. Without this the plan and
 * AAR are voluntary, and the loop cannot tell whether it completed. A missing
 * Done bar is a warning, not an error: the bar is a planning quality signal,
 * not a completion gate. `--lenient` downgrades a missing tasks.md/aar.md to a
 * warning so an in-flight increment does not redden the fast baseline; the full
 * gate and session:close stay strict.
 *
 * Usage: npx tsx scripts/check-loop-artifacts.ts [--json] [--lenient]
 *
 *   --lenient  Warn on a missing tasks.md/aar.md (in-flight increment); the fast
 *              gate passes this, the full gate does not, and session:close is
 *              always strict.
 *
 * Exit codes: 0 = contract satisfied (warnings allowed), 1 = errors found,
 * 2 = fatal error.
 */
import { join } from "node:path";
import { handleHelp, parseFlag, rejectUnknown } from "./lib/args.js";
import { nameProblem, plansDirs, validateIncrements } from "./lib/loop-artifacts.js";

const ROOT = join(import.meta.dirname, "..");

const USAGE = `Usage: npx tsx scripts/check-loop-artifacts.ts [--json] [--lenient]

  --json     Emit findings as JSON.
  --lenient  Warn (not error) on a missing tasks.md or aar.md.
  --help     Show this message.
`;

function main(): void {
  const argv = process.argv.slice(2);
  handleHelp(argv, USAGE);
  rejectUnknown(argv, new Set(["--json", "--lenient", "--help", "-h"]), USAGE);
  const json = parseFlag(argv, "--json");
  const lenient = parseFlag(argv, "--lenient");

  const findings = validateIncrements(ROOT, { lenient });
  const errors = findings.filter((finding) => finding.level === "error");
  const warnings = findings.filter((finding) => finding.level === "warning");

  if (json) {
    console.log(JSON.stringify({ directories: plansDirs(ROOT), findings }, null, 2));
  } else {
    for (const finding of findings) {
      const prefix = finding.level === "error" ? "ERROR" : "WARNING";
      console.error(`${prefix} ${finding.increment}: ${finding.message}`);
    }
    const naming = findings
      .map((finding) => nameProblem(finding.increment))
      .filter((problem): problem is string => problem !== null);
    for (const problem of naming) console.error(`ERROR ${problem}`);
    if (errors.length === 0 && warnings.length === 0 && naming.length === 0) {
      console.log(`PASS: loop artifacts under ${plansDirs(ROOT).join(", ")} satisfy the contract`);
    } else {
      console.log(`loop artifacts: ${errors.length} error(s), ${warnings.length} warning(s)`);
    }
  }

  process.exit(errors.length > 0 ? 1 : 0);
}

try {
  main();
} catch (error) {
  console.error(`check-loop-artifacts: fatal: ${(error as Error).message}`);
  process.exit(2);
}
