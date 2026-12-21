#!/usr/bin/env node
/**
 * test-responsiveness.ts — deterministic responsiveness lane. [gate]
 *
 * Proves a deliberately blocking callback fails the event-loop drift probe,
 * then measures the synthetic large-state fixture and enforces the committed
 * spec/audit/responsiveness-baseline.json thresholds.
 *
 * Usage: tsx scripts/test-responsiveness.ts [--write-baseline --reason <text>]
 * Exit codes: 0 = pass, 1 = assertion/baseline failure, 2 = fatal error.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  busyLoop,
  compareBaseline,
  maxMeasurements,
  measureResponsivenessLane,
  renderBaseline,
  SCAN_COUNTER_KEYS,
  startEventLoopDriftProbe,
  thresholdsFor,
  type ResponsivenessBaseline,
  type ResponsivenessMeasurement,
} from "./lib/responsiveness.js";
import { installHarnessGuard, harnessComplete } from "./lib/harness-guard.js";
installHarnessGuard();

const ROOT = join(import.meta.dirname, "..");
const BASELINE_PATH = join(ROOT, "..", "spec", "audit", "responsiveness-baseline.json");
const SELF = join(import.meta.dirname, "test-responsiveness.ts");

const USAGE = `Usage: tsx scripts/test-responsiveness.ts [--write-baseline --reason <text>]

  --write-baseline  Measure twice (third on divergence) and write the baseline
  --reason <text>   Required with --write-baseline
  --help            Show this message.
`;

function parseArgs(argv: string[]): { writeBaseline: boolean; reason: string | null; measureJson: boolean } {
  if (argv.includes("--help") || argv.includes("-h")) {
    console.log(USAGE);
    process.exit(0);
  }
  let writeBaseline = false;
  let reason: string | null = null;
  let measureJson = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg === "--write-baseline") writeBaseline = true;
    else if (arg === "--measure-json") measureJson = true;
    else if (arg === "--reason") {
      const value = argv[++i];
      if (!value) {
        console.error("test-responsiveness: --reason needs text");
        process.exit(1);
      }
      reason = value;
    } else {
      console.error(`test-responsiveness: unknown argument ${arg}`);
      process.exit(1);
    }
  }
  if (writeBaseline && (!reason || reason.trim() === "")) {
    console.error("test-responsiveness: --write-baseline requires --reason <text>");
    process.exit(1);
  }
  return { writeBaseline, reason, measureJson };
}

async function blockingFixture(): Promise<void> {
  const probe = startEventLoopDriftProbe(10);
  busyLoop(300);
  await new Promise((resolve) => setTimeout(resolve, 30));
  const drift = probe.stop();
  if (drift <= 250) {
    console.error(`FAIL blocking_fixture: event-loop drift ${drift} ms is not above 250 ms`);
    process.exit(1);
  }
  console.log(`PASS blocking_fixture event_loop_drift_ms=${drift}`);
}

function describeMeasurement(label: string, m: ResponsivenessMeasurement): string {
  return `${label} drift=${m.event_loop_drift_ms} save=${m.sync_save_ms} ${SCAN_COUNTER_KEYS.map((k) => `${k}=${m.scan_counters[k]}`).join(" ")}`;
}

function measureChild(): ResponsivenessMeasurement {
  const run = spawnSync("npx", ["tsx", SELF, "--measure-json"], {
    cwd: ROOT,
    encoding: "utf-8",
    env: process.env,
    timeout: 180_000,
  });
  if (run.status !== 0) {
    throw new Error(`measurement child failed (status ${run.status}): ${(run.stderr ?? "").slice(-400)}`);
  }
  const line = (run.stdout ?? "").trim().split("\n").reverse().find((entry) => entry.startsWith("{"));
  if (!line) throw new Error(`measurement child produced no JSON: ${(run.stdout ?? "").slice(-200)}`);
  return JSON.parse(line) as ResponsivenessMeasurement;
}

async function main(): Promise<void> {
  const { writeBaseline, reason, measureJson } = parseArgs(process.argv.slice(2));

  if (measureJson) {
    // This child is measured once by the writer; the blocking fixture is not
    // part of the measurement and runs in the parent.
    const measured = await measureResponsivenessLane();
    console.log(JSON.stringify(measured));
    harnessComplete();
    return;
  }

  await blockingFixture();
  const measured = await measureResponsivenessLane();
  console.log(describeMeasurement("measured", measured));

  if (writeBaseline) {
    const runs: ResponsivenessMeasurement[] = [measured, measureChild()];
    if (JSON.stringify(runs[0]) !== JSON.stringify(runs[1])) runs.push(measureChild());
    const stable = maxMeasurements(runs);
    const reasonText = `${reason} [runs: ${runs.map((run, index) => describeMeasurement(`run${index + 1}`, run)).join("; ")}]`;
    const baseline: ResponsivenessBaseline = {
      version: 1,
      reason: reasonText,
      measured: stable,
      thresholds: thresholdsFor(stable),
    };
    writeFileSync(BASELINE_PATH, renderBaseline(baseline), "utf-8");
    console.log(`wrote ${BASELINE_PATH}`);
    console.log(renderBaseline(baseline).trimEnd());
    harnessComplete();
    return;
  }

  if (!existsSync(BASELINE_PATH)) {
    console.error(`FAIL baseline missing: ${BASELINE_PATH}`);
    process.exit(1);
  }
  const baseline = JSON.parse(readFileSync(BASELINE_PATH, "utf-8")) as ResponsivenessBaseline;
  const findings = compareBaseline(measured, baseline);
  if (findings.length > 0) {
    for (const finding of findings) console.error(`FAIL ${finding}`);
    process.exit(1);
  }
  console.log("PASS responsiveness baseline thresholds");
  harnessComplete();
}

try {
  await main();
} catch (error) {
  console.error(`test-responsiveness: fatal: ${(error as Error).message}`);
  process.exit(2);
}
