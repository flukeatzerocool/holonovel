#!/usr/bin/env npx tsx
/**
 * check-play-quality.ts — deterministic play-quality baseline gate. [gate]
 *
 * Runs holonovel/scripts/playtest-quality.ts over the bundled tower and the
 * committed deterministic walk, compares the sheet with
 * spec/audit/play-quality-baseline.json, and fails on any stale hash or metric
 * violation. `--report` prints the same report and exits 0; `--write-baseline`
 * records the current sheet with --reason.
 *
 * Usage: npx tsx scripts/check-play-quality.ts [--artifact <path>] [--walk <path>]
 *          [--baseline <path>] [--report] [--write-baseline --reason <text>]
 *          [--json] [--help]
 * Exit codes: 0 = pass, 1 = violation or bad input, 2 = fatal.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { handleHelp, parseFlag, parseValueFlag, rejectUnknown } from "./lib/args.js";
import { hashFile } from "./lib/hash.js";
import {
  buildBaseline,
  compareSheet,
  renderTextReport,
  type PlayQualityBaseline,
  type PlayQualitySheet,
} from "./lib/play-quality.js";

const ROOT = join(import.meta.dirname, "..");
const DEFAULT_ARTIFACT = join(ROOT, "holonovel", "content", "torre-nosferatu.json");
const DEFAULT_WALK = join(ROOT, "scripts", "fixtures", "quality", "deterministic-walk.json");
const DEFAULT_BASELINE = join(ROOT, "spec", "audit", "play-quality-baseline.json");
const PLAYTEST_LIB = join(ROOT, "holonovel", "scripts", "lib", "playtest-lib.ts");
const REQUIRED_EXPORTS = [
  "unrecoveredDefects",
  "fingerprintBreaks",
  "roomDrift",
  "anchorPresent",
  "probeSample",
  "runSheet",
  "hazardAudit",
  "reachableRooms",
  "towerSheet",
] as const;

const USAGE = `Usage: npx tsx scripts/check-play-quality.ts [--artifact <path>] [--walk <path>]
         [--baseline <path>] [--report] [--write-baseline --reason <text>]
         [--json] [--help]

Exit codes: 0 = pass, 1 = violation or bad input, 2 = fatal.
`;

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  handleHelp(argv, USAGE);
  rejectUnknown(
    argv,
    new Set(["--artifact", "--walk", "--baseline", "--report", "--write-baseline", "--reason", "--json", "--help", "-h"]),
    USAGE,
    new Set(["--artifact", "--walk", "--baseline", "--reason"]),
  );
  const report = parseFlag(argv, "--report");
  const writeBaseline = parseFlag(argv, "--write-baseline");
  const json = parseFlag(argv, "--json");
  const reason = parseValueFlag(argv, "--reason");
  const artifactPath = resolve(parseValueFlag(argv, "--artifact") ?? DEFAULT_ARTIFACT);
  const walkPath = resolve(parseValueFlag(argv, "--walk") ?? DEFAULT_WALK);
  const baselinePath = resolve(parseValueFlag(argv, "--baseline") ?? DEFAULT_BASELINE);

  if (writeBaseline && (!reason || reason.trim() === "")) {
    console.error("check-play-quality: --write-baseline requires --reason <text>");
    process.exit(1);
  }
  if (!existsSync(artifactPath)) {
    console.error(`check-play-quality: artifact not found: ${artifactPath}`);
    process.exit(2);
  }
  if (!existsSync(walkPath)) {
    console.error(`check-play-quality: walk fixture not found: ${walkPath}`);
    process.exit(2);
  }

  // First step: the named playtest-lib helpers must exist before spawning.
  const playtestLib = (await import(pathToFileURL(PLAYTEST_LIB).href)) as Record<string, unknown>;
  for (const name of REQUIRED_EXPORTS) {
    if (typeof playtestLib[name] !== "function") {
      console.error(`check-play-quality: playtest-lib is missing export '${name}'`);
      process.exit(1);
    }
  }

  const driver = spawnSync(
    "npx",
    ["tsx", "holonovel/scripts/playtest-quality.ts", "--artifact", artifactPath, "--walk", walkPath, "--json"],
    { cwd: ROOT, encoding: "utf-8", timeout: 180_000, maxBuffer: 32 * 1024 * 1024 },
  );
  if (driver.status !== 0) {
    console.error(`check-play-quality: playtest-quality failed (exit ${driver.status}): ${(driver.stderr ?? "").slice(-800)}`);
    process.exit(2);
  }
  let sheet: PlayQualitySheet;
  try {
    const text = (driver.stdout ?? "").trim();
    sheet = JSON.parse(text.slice(text.indexOf("{"))) as PlayQualitySheet;
  } catch (error) {
    console.error(`check-play-quality: unreadable playtest-quality output: ${(error as Error).message}`);
    process.exit(2);
  }

  if (writeBaseline) {
    const baseline = buildBaseline(sheet, reason!);
    mkdirSync(dirname(baselinePath), { recursive: true });
    writeFileSync(baselinePath, `${JSON.stringify(baseline, null, 2)}\n`);
    console.log(`play-quality: wrote ${baselinePath}`);
    if (json) console.log(JSON.stringify(baseline, null, 2));
    return;
  }

  if (!existsSync(baselinePath)) {
    console.error(`check-play-quality: baseline not found: ${baselinePath}`);
    process.exit(2);
  }
  let baseline: PlayQualityBaseline;
  try {
    baseline = JSON.parse(readFileSync(baselinePath, "utf-8")) as PlayQualityBaseline;
  } catch (error) {
    console.error(`check-play-quality: unreadable baseline: ${(error as Error).message}`);
    process.exit(2);
  }
  const artifactSha = hashFile(artifactPath);
  const baselineSha = hashFile(baselinePath);
  const comparison = compareSheet(sheet, baseline, artifactSha);
  if (json) {
    const metrics: Record<string, unknown> = {};
    for (const evaluation of comparison.evaluations) metrics[evaluation.metric] = evaluation.measured;
    console.log(
      JSON.stringify(
        {
          artifact_sha256: artifactSha,
          baseline_sha256: baselineSha,
          ok: comparison.ok,
          violations: comparison.violations,
          metrics,
        },
        null,
        2,
      ),
    );
  } else {
    process.stdout.write(renderTextReport(comparison));
  }
  if (report) return;
  process.exit(comparison.ok ? 0 : 1);
}

try {
  await main();
} catch (error) {
  console.error(`check-play-quality: fatal: ${(error as Error).message}`);
  process.exit(2);
}
