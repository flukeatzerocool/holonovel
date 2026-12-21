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
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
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

const dir = mkdtempSync(join(tmpdir(), "play-quality-test-"));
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
