#!/usr/bin/env npx tsx
/**
 * check-upgrade-compat.ts — previous-release compatibility gate. [gate]
 *
 * Compares the current tree with the latest release tag (or snapshot dirs) for
 * removed surface items without compatibility declarations, removed required
 * parameters, and format bumps without changed fixtures. §7.6 default changes
 * are informational.
 *
 * Usage: npx tsx scripts/check-upgrade-compat.ts [--from <ref>]
 *          [--previous-dir <path> --current-dir <path>] [--report] [--help]
 * Exit codes: 0 = pass/report, 1 = error finding or bad input, 2 = fatal.
 */
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { handleHelp, parseFlag, parseValueFlag, rejectUnknown } from "./lib/args.js";
import { compareSnapshots, latestReleaseTag, loadSnapshotFromDir, loadSnapshotFromGit, type UpgradeSnapshot } from "./lib/upgrade-compat.js";

const ROOT = resolve(import.meta.dirname, "..");
const USAGE = `Usage: npx tsx scripts/check-upgrade-compat.ts [--from <ref>]
         [--previous-dir <path> --current-dir <path>] [--report] [--help]

  --from <ref>          Previous release ref (default: latest v* tag)
  --previous-dir <path> Previous snapshot directory
  --current-dir <path>  Current snapshot directory
  --report              Print findings and exit 0
  --help                Show this message.

Exit codes: 0 = pass/report, 1 = error finding or bad input, 2 = fatal.
`;

function main(): void {
  const argv = process.argv.slice(2);
  handleHelp(argv, USAGE);
  rejectUnknown(
    argv,
    new Set(["--from", "--previous-dir", "--current-dir", "--report", "--help", "-h"]),
    USAGE,
    new Set(["--from", "--previous-dir", "--current-dir"]),
  );
  const report = parseFlag(argv, "--report");
  const previousDir = parseValueFlag(argv, "--previous-dir");
  const currentDir = parseValueFlag(argv, "--current-dir");
  if ((previousDir && !currentDir) || (!previousDir && currentDir)) {
    console.error("check-upgrade-compat: --previous-dir and --current-dir must be supplied together");
    process.exit(1);
  }

  let previous: UpgradeSnapshot;
  let current: UpgradeSnapshot;
  try {
    if (previousDir && currentDir) {
      previous = loadSnapshotFromDir(resolve(previousDir));
      current = loadSnapshotFromDir(resolve(currentDir));
    } else {
      const from = parseValueFlag(argv, "--from") ?? latestReleaseTag(ROOT);
      if (!from) {
        console.error(
          "check-upgrade-compat: no release tag (v*) available; fetch tags with `git fetch --tags --force origin` or pass --from <ref> or --previous-dir/--current-dir",
        );
        process.exit(1);
      }
      try {
        execFileSync("git", ["rev-parse", "--verify", `${from}^{commit}`], { cwd: ROOT, stdio: "ignore" });
      } catch {
        console.error(
          `check-upgrade-compat: ref '${from}' does not resolve; fetch tags with \`git fetch --tags --force origin\` or pass --from <ref>`,
        );
        process.exit(1);
      }
      previous = loadSnapshotFromGit(from, ROOT);
      current = loadSnapshotFromDir(ROOT);
    }
  } catch (error) {
    console.error(`check-upgrade-compat: ${(error as Error).message}`);
    process.exit(1);
  }

  const findings = compareSnapshots(previous, current);
  for (const finding of findings) {
    console.log(`${finding.level === "error" ? "ERROR" : "INFO"}: ${finding.code}: ${finding.message}`);
  }
  const errors = findings.filter((finding) => finding.level === "error");
  if (errors.length > 0) {
    console.log(`upgrade-compat: ${errors.length} error(s), ${findings.length - errors.length} info`);
    if (!report) process.exit(1);
    return;
  }
  console.log(`upgrade-compat: PASS (${findings.length} info)`);
}

try {
  main();
} catch (error) {
  console.error(`check-upgrade-compat: fatal: ${(error as Error).message}`);
  process.exit(2);
}
