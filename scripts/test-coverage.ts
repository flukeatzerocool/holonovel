#!/usr/bin/env npx tsx
/**
 * test-coverage.ts — self-tests for the coverage ratchet. [gate]
 *
 * Guards `scripts/lib/coverage.ts`: the floors sit two points below the measured
 * lane, equality passes, and a metric one point below its floor fails. Wired
 * into `check` and `check:fast`; reads nothing and writes nothing.
 *
 * Exit codes: 0 = pass, 1 = assertion failure, 2 = fatal.
 */
import { coverageDefects, coverageWriteRefusal, floorsFrom, type CoverageMetrics } from "./lib/coverage.js";

let passed = 0;
let failed = 0;

function check(ok: boolean, label: string): void {
  if (ok) {
    passed++;
    console.log(`  PASS ${label}`);
  } else {
    failed++;
    console.error(`  FAIL ${label}`);
  }
}

function main(): void {
  const measured: CoverageMetrics = { statements: 70, branches: 65, functions: 75, lines: 70 };
  const floors = floorsFrom(measured);
  check(
    floors.statements === 68 && floors.branches === 63 && floors.functions === 73 && floors.lines === 68,
    "the floors sit two points below the measured lane",
  );
  check(coverageDefects(measured, floors).length === 0, "the measured lane is above its floors");
  check(coverageDefects(floors, floors).length === 0, "a metric exactly at its floor passes");
  check(
    coverageDefects({ ...measured, branches: floors.branches - 1 }, floors).length === 1,
    "a branch one point below its floor fails",
  );
  check(
    coverageDefects({ ...measured, statements: floors.statements - 1, lines: floors.lines - 1 }, floors).length === 2,
    "every breached metric is named",
  );

  check(coverageWriteRefusal(true, true) !== null, "a full-suite write is refused");
  check(coverageWriteRefusal(false, true) === null, "a full-suite check is allowed");
  check(coverageWriteRefusal(true, false) === null, "a sampled write is allowed");

  console.log(`\ncoverage self-tests: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

try {
  main();
} catch (error) {
  console.error(`test-coverage: fatal: ${(error as Error).message}`);
  process.exit(2);
}
