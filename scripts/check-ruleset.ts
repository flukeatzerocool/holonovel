#!/usr/bin/env npx tsx
/**
 * check-ruleset.ts — combined package gate for a built ruleset package. [gate]
 *
 * Runs the three package checks in one pass over `<package-dir>`:
 *   - `check-ruleset-package` (REQ-430 tool schemas and aggregate budget)
 *   - `check-ruleset-model` (REQ-559/REQ-559a/REQ-551 model contract, structural
 *     anchor/cross-reference checks, and optional-dice default)
 *   - `test-ruleset-nonovel --package` (REQ-560 ruleset-free replay and
 *     REQ-559a optional-dice replay check)
 *
 * `--source <path>` forwards the source Markdown file or directory to the model
 * gate's anchor resolution. `--record <path>` adds a fourth check,
 * `check-conversion-evidence --strict --record <path>` (REQ-452), whose output
 * is forwarded verbatim. Relative `--source`/`--record` paths resolve to
 * absolute paths before forwarding.
 *
 * Each failing gate's output is forwarded verbatim, every defect names a
 * remedy, and a PASS/FAIL summary is printed. Implements REQ-430, REQ-452,
 * REQ-551, REQ-559, REQ-559a, REQ-560.
 *
 * Usage: npx tsx scripts/check-ruleset.ts <package-dir> [--source <file-or-dir>] [--record <record.json>]
 * Exit codes: 0 = all checks pass, 1 = one or more checks fail, unknown flag,
 * or missing flag value, 2 = fatal (missing directory or usage error).
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { handleHelp, parseValueFlag, rejectUnknown } from "./lib/args.js";

const USAGE =
  "Usage: check-ruleset <package-dir> [--source <file-or-dir>] [--record <record.json>]\n" +
  "Runs check-ruleset-package (REQ-430), check-ruleset-model (REQ-559/REQ-559a/REQ-551),\n" +
  "and test-ruleset-nonovel --package (REQ-560/REQ-559a), forwarding failing output.\n" +
  "  --source <path>  forward source Markdown file or directory to check-ruleset-model\n" +
  "  --record <path>  also run check-conversion-evidence --strict --record <path> (REQ-452)\n";

handleHelp(process.argv.slice(2), USAGE);
const argv = process.argv.slice(2);
rejectUnknown(
  argv,
  new Set(["--source", "--record", "--help", "-h"]),
  USAGE,
  new Set(["--source", "--record"]),
);
const sourceFlag = argv.includes("--source") ? parseValueFlag(argv, "--source") : null;
if (argv.includes("--source") && (sourceFlag === null || sourceFlag.trim() === "")) {
  process.stderr.write("missing value for --source — usage: check-ruleset <package-dir> [--source <file-or-dir>] [--record <record.json>]\n");
  process.exit(1);
}
const recordFlag = argv.includes("--record") ? parseValueFlag(argv, "--record") : null;
if (argv.includes("--record") && (recordFlag === null || recordFlag.trim() === "")) {
  process.stderr.write("missing value for --record — usage: check-ruleset <package-dir> [--source <file-or-dir>] [--record <record.json>]\n");
  process.exit(1);
}

const dir = argv.find((arg) => !arg.startsWith("-") && arg !== sourceFlag && arg !== recordFlag);
if (!dir) {
  process.stderr.write("FATAL: no package directory given — usage: check-ruleset <package-dir>\n");
  process.exit(2);
}
if (!existsSync(dir)) {
  process.stderr.write(`FATAL: package directory '${dir}' not found\n`);
  process.exit(2);
}

const ROOT = join(import.meta.dirname, "..");
const modelArgs = [dir];
if (sourceFlag) modelArgs.push("--source", resolve(process.cwd(), sourceFlag));
const gates: Array<[string, string, string[]]> = [
  ["check-ruleset-package", join(ROOT, "scripts", "check-ruleset-package.ts"), [dir]],
  ["check-ruleset-model", join(ROOT, "scripts", "check-ruleset-model.ts"), modelArgs],
  ["test-ruleset-nonovel", join(ROOT, "holonovel", "scripts", "test-ruleset-nonovel.ts"), ["--package", dir]],
];
if (recordFlag) {
  gates.push([
    "check-conversion-evidence",
    join(ROOT, "holonovel", "scripts", "check-conversion-evidence.ts"),
    ["--strict", "--record", resolve(process.cwd(), recordFlag)],
  ]);
}

let failed = 0;
for (const [name, script, args] of gates) {
  const result = spawnSync("npx", ["tsx", script, ...args], { cwd: ROOT, encoding: "utf-8" });
  const passed = result.status === 0;
  if (!passed) failed++;
  process.stdout.write(`== ${name}: ${passed ? "PASS" : "FAIL"} ==\n`);
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
}

if (failed > 0) {
  process.stderr.write(
    `ruleset:check: FAIL (${failed}/${gates.length} checks failed) — fix the named defects and re-emit the package\n`,
  );
  process.exit(1);
}
process.stdout.write(`ruleset:check: PASS (${gates.length}/${gates.length} checks passed)\n`);
process.exit(0);
