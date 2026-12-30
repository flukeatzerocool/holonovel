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

const usage = {
  input_tokens: 100,
  output_tokens: 20,
  reasoning_tokens: 5,
  cache_read_tokens: 10,
  cache_write_tokens: 0,
  cost: 0.01,
};

const card = {
  task_id: 42,
  plan_revisions: 1,
  plan_review_failures: 0,
  implementer_blocks: 0,
  attempts_restored: 0,
  verifier_skipped: 0,
  verifier_runs: 1,
  auto_accepted: 1,
  stalled: 0,
};

test("a valid cycle record passes", () => {
  assert.deepEqual(validateLedgerRecord(valid), []);
});

test("a production cycle record with mode, usage, failure_classes, cards, notes, counts passes", () => {
  const production = {
    ...valid,
    mode: "full-aip",
    usage,
    failure_classes: { "plan-review-red": 1, timeout: 0 },
    cards: [card],
    counts: {
      planned: 1,
      plan_claimed: 1,
      plan_advanced: 1,
      claimed: 2,
      advanced: 1,
      reclaimed: 0,
      plan_revisions: 1,
      plan_review_failures: 1,
      implementer_blocks: 0,
      attempts_restored: 0,
      verifier_skipped: 0,
      verifier_runs: 1,
      auto_accepted: 1,
      stalled: 0,
    },
    notes: 3,
  };
  assert.deepEqual(validateLedgerRecord(production), []);
});

test("a production phase record with task_id, mode, usage, counts baseline_runs passes", () => {
  const phase = {
    schema: 1,
    program: "holonovel",
    phase: "implement",
    task_id: 42,
    started_at: "2026-11-29T00:00:00.000Z",
    ended_at: "2026-11-29T00:00:30.000Z",
    duration_ms: 30000,
    mode: "full-aip",
    usage,
    counts: {
      shell_commands: 3,
      baseline_runs: 1,
      banned_commands: 0,
      worker_turns: 4,
    },
    failures: 0,
    notes: 0,
  };
  assert.deepEqual(validateLedgerRecord(phase), []);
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

test("task_id must be a finite non-negative integer", () => {
  assert.ok(validateLedgerRecord({ ...valid, task_id: "x" }).some((error) => error.includes("task_id")));
  assert.ok(validateLedgerRecord({ ...valid, task_id: -1 }).some((error) => error.includes("task_id")));
  assert.ok(validateLedgerRecord({ ...valid, task_id: 1.5 }).some((error) => error.includes("task_id")));
});

test("counts.task_id is rejected", () => {
  assert.ok(
    validateLedgerRecord({ ...valid, counts: { task_id: 1 } }).some((error) => error.includes("task_id")),
  );
});

test("mode must be a known execution mode", () => {
  assert.ok(validateLedgerRecord({ ...valid, mode: 123 }).some((error) => error.includes("mode")));
  assert.ok(validateLedgerRecord({ ...valid, mode: "other" }).some((error) => error.includes("mode")));
});

test("cards must be an array of allowlisted card objects", () => {
  assert.ok(validateLedgerRecord({ ...valid, cards: "x" }).some((error) => error.includes("cards")));
  assert.ok(
    validateLedgerRecord({ ...valid, cards: [{ ...card, extra: 1 }] }).some((error) => error.includes("cards")),
  );
  assert.ok(
    validateLedgerRecord({ ...valid, cards: [{ ...card, task_id: 0 }] }).some((error) => error.includes("task_id")),
  );
  assert.ok(
    validateLedgerRecord({ ...valid, cards: [{ ...card, plan_revisions: -1 }] }).some((error) => error.includes("plan_revisions")),
  );
});

test("failure_classes must be an object of non-negative numbers", () => {
  assert.ok(validateLedgerRecord({ ...valid, failure_classes: [] }).some((error) => error.includes("failure_classes")));
  assert.ok(
    validateLedgerRecord({ ...valid, failure_classes: { timeout: "x" } }).some((error) => error.includes("failure_classes")),
  );
});

test("usage must be an object with only known token keys", () => {
  assert.ok(validateLedgerRecord({ ...valid, usage: "x" }).some((error) => error.includes("usage")));
  assert.ok(
    validateLedgerRecord({ ...valid, usage: { ...usage, extra: 1 } }).some((error) => error.includes("usage")),
  );
  assert.ok(
    validateLedgerRecord({ ...valid, usage: { ...usage, input_tokens: -1 } }).some((error) => error.includes("usage")),
  );
});

test("reason rejects Bearer secrets, tk_ tokens, and overlong strings", () => {
  assert.ok(validateLedgerRecord({ ...valid, reason: "Bearer abc" }).some((error) => error.includes("reason")));
  assert.ok(validateLedgerRecord({ ...valid, reason: "leaked tk_secret" }).some((error) => error.includes("reason")));
  assert.ok(validateLedgerRecord({ ...valid, reason: "x".repeat(501) }).some((error) => error.includes("reason")));
  assert.deepEqual(validateLedgerRecord({ ...valid, reason: "board outage" }), []);
});

test("an unknown top-level key is rejected", () => {
  assert.ok(
    validateLedgerRecord({ ...valid, prompt: "secret" }).some((error) => error.includes("unexpected key")),
  );
});

console.log(`aip ledger self-tests: ${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
