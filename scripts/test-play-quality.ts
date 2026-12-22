#!/usr/bin/env npx tsx
/**
 * test-play-quality.ts — self-tests for the play-quality baseline gate. [gate]
 *
 * Red-proves the degradation fixture (removed exit door fails escape_completion),
 * report mode exit 0, byte-stable clean runs, tightened baseline failure, and a
 * stale artifact hash.
 *
 * Exit codes: 0 = pass, 1 = failure, 2 = fatal.
 */
import { mkTempRoot } from "./lib/temp.js";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const ARTIFACT = join(ROOT, "holonovel", "content", "torre-nosferatu.json");
const BASELINE = join(ROOT, "spec", "audit", "play-quality-baseline.json");

let passed = 0;
let failed = 0;
function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`  PASS ${name}`);
  } catch (error) {
    failed++;
    console.error(`  FAIL ${name}: ${(error as Error).message}`);
  }
}

function runGate(args: string[]): { status: number; output: string } {
  const run = spawnSync("npx", ["tsx", "scripts/check-play-quality.ts", ...args], {
    cwd: ROOT,
    encoding: "utf-8",
    timeout: 180_000,
  });
  return { status: run.status ?? -1, output: `${run.stdout ?? ""}${run.stderr ?? ""}` };
}

function sha256File(path: string): string {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

const dir = mkTempRoot("play-quality-test-");
try {
  test("removing the exit door fails escape_completion and --report exits 0", () => {
    const artifact = JSON.parse(readFileSync(ARTIFACT, "utf-8"));
    delete artifact.world.things["the exit door"];
    const degradedPath = join(dir, "degraded-tower.json");
    writeFileSync(degradedPath, `${JSON.stringify(artifact)}\n`);
    const baseline = JSON.parse(readFileSync(BASELINE, "utf-8"));
    baseline.artifact_sha256 = sha256File(degradedPath);
    const tempBaseline = join(dir, "degraded-baseline.json");
    writeFileSync(tempBaseline, `${JSON.stringify(baseline, null, 2)}\n`);

    const blocked = runGate(["--artifact", degradedPath, "--baseline", tempBaseline]);
    assert.equal(blocked.status, 1, `expected exit 1, got ${blocked.status}\n${blocked.output}`);
    assert.match(blocked.output, /violation escape_completion/);
    assert.match(blocked.output, /escape_completion/);

    const report = runGate(["--artifact", degradedPath, "--baseline", tempBaseline, "--report"]);
    assert.equal(report.status, 0, `--report should exit 0, got ${report.status}\n${report.output}`);
    assert.match(report.output, /violation escape_completion/);
  });

  test("two clean blocking runs agree byte-for-byte", () => {
    const first = runGate(["--json"]);
    const second = runGate(["--json"]);
    assert.equal(first.status, 0, `first run failed: ${first.output}`);
    assert.equal(second.status, 0, `second run failed: ${second.output}`);
    assert.equal(first.output, second.output);
  });

  test("a tightened baseline fails the named metric", () => {
    const baseline = JSON.parse(readFileSync(BASELINE, "utf-8"));
    baseline.artifact_sha256 = sha256File(ARTIFACT);
    baseline.metrics.unrecovered_defect_turns.value = -1;
    const tempBaseline = join(dir, "tightened-baseline.json");
    writeFileSync(tempBaseline, `${JSON.stringify(baseline, null, 2)}\n`);
    const result = runGate(["--baseline", tempBaseline]);
    assert.equal(result.status, 1, `expected exit 1, got ${result.status}\n${result.output}`);
    assert.match(result.output, /unrecovered_defect_turns/);
  });

  test("a walk fixture with a mismatched examine_count fails", () => {
    const walk = JSON.parse(readFileSync(join(ROOT, "scripts", "fixtures", "quality", "deterministic-walk.json"), "utf-8"));
    walk.examine_count = 28;
    const tempWalk = join(dir, "mismatched-examine-walk.json");
    writeFileSync(tempWalk, `${JSON.stringify(walk, null, 2)}\n`);
    const result = spawnSync("npx", ["tsx", "holonovel/scripts/playtest-quality.ts", "--artifact", ARTIFACT, "--walk", tempWalk], {
      cwd: ROOT,
      encoding: "utf-8",
      timeout: 180_000,
    });
    assert.equal(result.status, 1, `expected exit 1, got ${result.status}\n${result.stdout}${result.stderr}`);
    assert.match(`${result.stdout}${result.stderr}`, /examine_count/);
  });

  test("a skipped room that was actually examined fails", () => {
    const walk = JSON.parse(readFileSync(join(ROOT, "scripts", "fixtures", "quality", "deterministic-walk.json"), "utf-8"));
    const artifact = JSON.parse(readFileSync(ARTIFACT, "utf-8"));
    walk.skipped_rooms = Object.keys(artifact.world.rooms);
    const tempWalk = join(dir, "examined-skip-walk.json");
    writeFileSync(tempWalk, `${JSON.stringify(walk, null, 2)}\n`);
    const result = spawnSync("npx", ["tsx", "holonovel/scripts/playtest-quality.ts", "--artifact", ARTIFACT, "--walk", tempWalk], {
      cwd: ROOT,
      encoding: "utf-8",
      timeout: 180_000,
    });
    assert.equal(result.status, 1, `expected exit 1, got ${result.status}\n${result.stdout}${result.stderr}`);
    assert.match(`${result.stdout}${result.stderr}`, /skipped_rooms/);
  });

  test("a baseline with a different examine_count fails naming that field", () => {
    const baseline = JSON.parse(readFileSync(BASELINE, "utf-8"));
    baseline.artifact_sha256 = sha256File(ARTIFACT);
    baseline.examine_count += 1;
    const tempBaseline = join(dir, "examine-count-baseline.json");
    writeFileSync(tempBaseline, `${JSON.stringify(baseline, null, 2)}\n`);
    const result = runGate(["--baseline", tempBaseline]);
    assert.equal(result.status, 1, `expected exit 1, got ${result.status}\n${result.output}`);
    assert.match(result.output, /examine_count/);
  });

  test("the removed --json driver flag is rejected as unknown", () => {
    const result = spawnSync("npx", ["tsx", "holonovel/scripts/playtest-quality.ts", "--json"], {
      cwd: ROOT,
      encoding: "utf-8",
      timeout: 180_000,
    });
    assert.equal(result.status, 1, `expected exit 1, got ${result.status}\n${result.stdout}${result.stderr}`);
    assert.match(`${result.stdout}${result.stderr}`, /unknown argument.*--json|--json.*unknown/);
  });

  test("a stale artifact hash fails naming the stale baseline", () => {
    const baseline = JSON.parse(readFileSync(BASELINE, "utf-8"));
    baseline.artifact_sha256 = "0".repeat(64);
    const tempBaseline = join(dir, "stale-baseline.json");
    writeFileSync(tempBaseline, `${JSON.stringify(baseline, null, 2)}\n`);
    const result = runGate(["--baseline", tempBaseline]);
    assert.equal(result.status, 1, `expected exit 1, got ${result.status}\n${result.output}`);
    assert.match(result.output, /stale baseline|artifact_sha256/);
  });
} finally {
  rmSync(dir, { recursive: true, force: true });
}

console.log(`${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
