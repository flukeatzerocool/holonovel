#!/usr/bin/env npx tsx
/**
 * check-ruleset.ts — combined package gate for a built ruleset package. [gate]
 *
 * Runs the three package checks in one pass over `<package-dir>`:
 *   - `check-ruleset-package` (REQ-430 tool schemas and aggregate budget)
 *   - `check-ruleset-model` (REQ-559/REQ-559a model contract and optional-dice
 *     default)
 *   - `test-ruleset-nonovel --package` (REQ-560 ruleset-free replay and
 *     REQ-559a optional-dice replay check)
 *
 * Each failing gate's output is forwarded verbatim, every defect names a
 * remedy, and a PASS/FAIL summary is printed. Implements REQ-430, REQ-559,
 * REQ-559a, REQ-560.
 *
 * Usage: npx tsx scripts/check-ruleset.ts <package-dir>
 * Exit codes: 0 = all checks pass, 1 = one or more checks fail or unknown
 * flag, 2 = fatal (missing directory or usage error).
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { handleHelp, rejectUnknown } from "./lib/args.js";

const USAGE =
  "Usage: check-ruleset <package-dir>\n" +
  "Runs check-ruleset-package (REQ-430), check-ruleset-model (REQ-559/REQ-559a),\n" +
  "and test-ruleset-nonovel --package (REQ-560/REQ-559a), forwarding failing output.\n";

handleHelp(process.argv.slice(2), USAGE);
const argv = process.argv.slice(2);
rejectUnknown(argv, new Set(["--help", "-h"]), USAGE);

const dir = argv.find((arg) => !arg.startsWith("-"));
if (!dir) {
  process.stderr.write("FATAL: no package directory given — usage: check-ruleset <package-dir>\n");
  process.exit(2);
}
if (!existsSync(dir)) {
  process.stderr.write(`FATAL: package directory '${dir}' not found\n`);
  process.exit(2);
}

const ROOT = join(import.meta.dirname, "..");
const gates: Array<[string, string, string[]]> = [
  ["check-ruleset-package", join(ROOT, "scripts", "check-ruleset-package.ts"), [dir]],
  ["check-ruleset-model", join(ROOT, "scripts", "check-ruleset-model.ts"), [dir]],
  ["test-ruleset-nonovel", join(ROOT, "holonovel", "scripts", "test-ruleset-nonovel.ts"), ["--package", dir]],
];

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
