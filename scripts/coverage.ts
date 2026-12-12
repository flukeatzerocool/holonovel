#!/usr/bin/env npx tsx
/**
 * coverage.ts — weekly coverage lane and ratchet. [informational; gate with --check]
 *
 * Purpose: measure the server's coverage over a sampled harness set and fail
 * when a metric falls below the committed floor. The sample is the practical
 * weekly lane; the full suite is available with `--full` but produces several
 * gigabytes of raw data and needs a raised heap.
 *
 * Usage: npx tsx scripts/coverage.ts [--check] [--write] [--full] [--json] [--keep] [--help]
 * Exit codes: 0 = above the floors or written, 1 = below a floor or a missing
 * baseline, 2 = fatal (run or read failure).
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { handleHelp, parseFlag, rejectUnknown } from "./lib/args.js";
import { coverageDefects, coverageWriteRefusal, floorsFrom, type CoverageMetrics } from "./lib/coverage.js";

const ROOT = join(import.meta.dirname, "..");
const SERVER = join(ROOT, "holonovel");
const BASELINE = join(ROOT, "spec", "audit", "coverage-baseline.json");
const SUMMARY = join(SERVER, "coverage", "coverage-summary.json");
const C8 = join(ROOT, "node_modules", ".bin", "c8");
const SAMPLE = [
  "test:golden-replay",
  "test:holosuite-novel",
  "test:appendix-w",
  "test:memory-recall",
  "test:security",
  "test:persistence",
];

const USAGE = `Usage: npx tsx scripts/coverage.ts [--check] [--write] [--full] [--json] [--keep]

  --check   Compare the measured lane to the committed floors (default).
  --write   Record the measured lane and the floors.
  --full    Run the full server suite instead of the six-suite sample.
  --json    Print the measured metrics and defects as JSON.
  --keep    Keep the raw coverage directory.
  --help    Show this message.
`;

interface Baseline {
  measured: CoverageMetrics;
  floors: CoverageMetrics;
  sample: string[];
  note: string;
}

function run(): void {
  const full = parseFlag(process.argv.slice(2), "--full");
  const script = full
    ? "npx tsx scripts/run-test-suite.ts"
    : SAMPLE.map((name) => `npm run ${name}`).join(" && ");
  const result = spawnSync(
    C8,
    ["--all", "--include=src/**", "--reporter=json-summary", "--reporter=text-summary", "--clean=true", "sh", "-c", script],
    {
      cwd: SERVER,
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "inherit"],
      env: { ...process.env, NODE_OPTIONS: "--max-old-space-size=8192" },
    },
  );
  process.stdout.write(result.stdout ?? "");
  if (result.status !== 0) {
    console.error(`coverage: the measured run failed (exit ${result.status ?? "signal"})`);
    process.exit(1);
  }
}

function measure(): CoverageMetrics {
  if (!existsSync(SUMMARY)) {
    console.error("coverage: c8 produced no coverage-summary.json");
    process.exit(2);
  }
  const total = JSON.parse(readFileSync(SUMMARY, "utf-8")).total as Record<string, { pct: number }>;
  return {
    statements: total.statements?.pct ?? 0,
    branches: total.branches?.pct ?? 0,
    functions: total.functions?.pct ?? 0,
    lines: total.lines?.pct ?? 0,
  };
}

function main(): void {
  const argv = process.argv.slice(2);
  handleHelp(argv, USAGE);
  rejectUnknown(argv, new Set(["--check", "--write", "--full", "--json", "--keep", "--help", "-h"]), USAGE);
  const write = parseFlag(argv, "--write");
  const json = parseFlag(argv, "--json");
  const keep = parseFlag(argv, "--keep");
  const full = parseFlag(argv, "--full");
  const refusal = coverageWriteRefusal(write, full);
  if (refusal) {
    console.error(`coverage: ${refusal}`);
    process.exit(1);
  }

  run();
  const measured = measure();
  const floors = floorsFrom(measured);
  const defects = write ? [] : coverageDefects(measured, readBaseline().floors);

  if (write) {
    const baseline: Baseline = {
      measured,
      floors,
      sample: full ? ["full-suite"] : SAMPLE,
      note: "Two points below the measured sampled lane. The full-suite reference is 94.65/80.42/97/94.65; do not use it as the sampled floor.",
    };
    writeFileSync(BASELINE, `${JSON.stringify(baseline, null, 2)}\n`);
    console.log(`coverage: wrote ${BASELINE} (${JSON.stringify(measured)})`);
  }

  if (json) {
    process.stdout.write(`${JSON.stringify({ measured, floors, defects }, null, 2)}\n`);
  } else if (defects.length > 0) {
    for (const defect of defects) console.error(`coverage: ${defect}`);
  } else if (!write) {
    console.log(`coverage: PASS — ${JSON.stringify(measured)} against the committed floors`);
  }

  if (!keep) rmSync(join(SERVER, "coverage"), { recursive: true, force: true });
  process.exit(defects.length > 0 ? 1 : 0);
}

function readBaseline(): Baseline {
  if (!existsSync(BASELINE)) {
    console.error(`coverage: no baseline at ${BASELINE}; run with --write`);
    process.exit(1);
  }
  return JSON.parse(readFileSync(BASELINE, "utf-8")) as Baseline;
}

try {
  main();
} catch (error) {
  console.error(`coverage: fatal: ${(error as Error).message}`);
  process.exit(2);
}
