#!/usr/bin/env npx tsx
/**
 * clean-tmp.ts — reap stale root-script temp roots safely. [build tool]
 *
 * Usage: npx tsx scripts/clean-tmp.ts [--dry-run] [--apply] [--older-than <minutes>]
 *          [--all] [--tmpdir <path>] [--help]
 * Exit codes: 0 = report/apply ok, 1 = bad input, 2 = fatal.
 */
import { lstatSync, readdirSync, realpathSync, rmSync, type Stats } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { handleHelp, parseFlag, parseValueFlag, rejectUnknown } from "./lib/args.js";
import { TEMP_PREFIXES, isContained, isRegisteredPrefix } from "./lib/temp.js";

const USAGE = `Usage: npx tsx scripts/clean-tmp.ts [--dry-run] [--apply] [--older-than <minutes>]
         [--all] [--tmpdir <path>] [--help]

  --dry-run             Report only (default; wins when combined with --apply)
  --apply               Remove eligible directories
  --older-than <minutes> Minimum age (default: 60)
  --all                 Ignore age (still requires matching prefix and containment)
  --tmpdir <path>       Scan root (default: os.tmpdir())
  --help                Show this message.
`;

interface Candidate {
  name: string;
  path: string;
  ageMinutes: number;
}

function main(): void {
  const argv = process.argv.slice(2);
  handleHelp(argv, USAGE);
  rejectUnknown(argv, new Set(["--dry-run", "--apply", "--older-than", "--all", "--tmpdir", "--help", "-h"]), USAGE, new Set(["--older-than", "--tmpdir"]));
  const dryRunFlag = parseFlag(argv, "--dry-run");
  const applyFlag = parseFlag(argv, "--apply");
  const all = parseFlag(argv, "--all");
  const olderRaw = parseValueFlag(argv, "--older-than");
  const olderMinutes = olderRaw === null ? 60 : Number(olderRaw);
  if (!Number.isFinite(olderMinutes) || olderMinutes < 0) {
    console.error("clean-tmp: --older-than must be a non-negative number of minutes");
    process.exit(1);
  }
  const scanRoot = resolve(parseValueFlag(argv, "--tmpdir") ?? tmpdir());
  const rootReal = realpathSync(scanRoot);
  const dryRun = dryRunFlag || !applyFlag;
  const cutoff = Date.now() - olderMinutes * 60_000;
  const candidates: Candidate[] = [];
  for (const entry of readdirSync(rootReal, { withFileTypes: true })) {
    if (entry.isSymbolicLink() || !entry.isDirectory()) continue;
    if (!isRegisteredPrefix(entry.name) && !TEMP_PREFIXES.some((prefix) => entry.name.startsWith(prefix))) continue;
    const full = join(rootReal, entry.name);
    let stat: Stats;
    try {
      stat = lstatSync(full);
    } catch {
      continue;
    }
    if (stat.isSymbolicLink() || !stat.isDirectory()) continue;
    let real: string;
    try {
      real = realpathSync(full);
    } catch {
      continue;
    }
    if (!isContained(real, rootReal)) continue;
    if (!all && stat.mtimeMs >= cutoff) continue;
    candidates.push({ name: entry.name, path: full, ageMinutes: Math.round((Date.now() - stat.mtimeMs) / 60_000) });
  }
  candidates.sort((a, b) => a.name.localeCompare(b.name));
  for (const candidate of candidates) {
    if (dryRun) {
      console.log(`eligible ${candidate.name} age=${candidate.ageMinutes}m`);
    } else {
      rmSync(candidate.path, { recursive: true, force: true });
      console.log(`removed ${candidate.name}`);
    }
  }
  console.log(`${dryRun ? "dry-run" : "apply"}: ${candidates.length} eligible root(s)${applyFlag && dryRunFlag ? " (dry-run wins over --apply)" : ""}`);
}

try {
  main();
} catch (error) {
  console.error(`clean-tmp: fatal: ${(error as Error).message}`);
  process.exit(2);
}
