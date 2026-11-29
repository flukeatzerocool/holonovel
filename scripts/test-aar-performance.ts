#!/usr/bin/env npx tsx
/**
 * test-aar-performance.ts — self-tests for the AAR performance rule. [gate]
 *
 * Exit codes: 0 = all cases pass, 1 = a case fails.
 */
import assert from "node:assert/strict";
import { checkAarPerformance } from "./lib/aar-performance.js";

let passed = 0;
let failed = 0;
function test(name: string, fn: () => void): void {
  try { fn(); passed++; console.log(`  PASS ${name}`); }
  catch (error) { failed++; console.error(`  FAIL ${name}: ${(error as Error).message}`); }
}

test("a complete section passes", () => {
  assert.deepEqual(checkAarPerformance("## Session performance\n\n- **Planning-phase intervention.** None.\n"), []);
});

test("a missing section fails", () => {
  assert.ok(checkAarPerformance("## 5. What went right\n\n- **Planning-phase intervention.** None.\n").some((e) => e.includes("Session performance")));
});

test("a missing planning line fails", () => {
  assert.ok(checkAarPerformance("## Session performance\n\n- Cost.\n").some((e) => e.includes("Planning-phase intervention")));
});

test("the heading is case-insensitive", () => {
  assert.deepEqual(checkAarPerformance("## session performance\n\nPlanning-phase intervention: 1.\n"), []);
});

console.log(`aar performance self-tests: ${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
