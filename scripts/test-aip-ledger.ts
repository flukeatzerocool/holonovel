#!/usr/bin/env npx tsx
/**
 * test-aip-ledger.ts — self-tests for the AIP run-ledger schema. [gate]
 *
 * Exit codes: 0 = all cases pass, 1 = a case fails.
 */
import assert from "node:assert/strict";
import { validateLedgerRecord } from "./lib/aip-ledger.js";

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

const valid = {
  schema: 1,
  program: "holonovel",
  phase: "cycle",
  started_at: "2026-11-29T00:00:00.000Z",
  ended_at: "2026-11-29T00:01:00.000Z",
  duration_ms: 60000,
  counts: { planned: 1, claimed: 1, advanced: 0 },
  failures: 0,
  notes: 2,
};

test("a valid cycle record passes", () => {
  assert.deepEqual(validateLedgerRecord(valid), []);
});

test("a missing field fails", () => {
  const { failures, ...rest } = valid;
  assert.ok(validateLedgerRecord(rest).some((error) => error.includes("failures")));
});

test("an unknown phase fails", () => {
  assert.ok(validateLedgerRecord({ ...valid, phase: "review" }).some((error) => error.includes("phase")));
});

test("a negative duration fails", () => {
  assert.ok(validateLedgerRecord({ ...valid, duration_ms: -1 }).some((error) => error.includes("duration_ms")));
});

test("a secret-bearing extra key is refused", () => {
  assert.ok(validateLedgerRecord({ ...valid, token: "redacted" }).some((error) => error.includes("unexpected key")));
});

test("a non-numeric count fails", () => {
  assert.ok(validateLedgerRecord({ ...valid, counts: { claimed: "one" } }).some((error) => error.includes("count")));
});

console.log(`aip ledger self-tests: ${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
