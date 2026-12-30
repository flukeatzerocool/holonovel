#!/usr/bin/env npx tsx
/**
 * aip-ledger.ts — pure schema checks for the AIP run ledger. [library]
 *
 * The harness writes one JSONL record per cycle; this validator is the repo
 * contract for a committed sample or fixture. It rejects secrets, prompts, and
 * card text by allowlisting the record keys.
 */

export interface AipLedgerUsage {
  input_tokens: number;
  output_tokens: number;
  reasoning_tokens: number;
  cache_read_tokens: number;
  cache_write_tokens: number;
  cost?: number;
}

export interface AipLedgerCard {
  task_id: number;
  plan_revisions?: number;
  plan_review_failures?: number;
  implementer_blocks?: number;
  attempts_restored?: number;
  verifier_skipped?: number;
  verifier_runs?: number;
  auto_accepted?: number;
  stalled?: number;
}

export interface AipLedgerRecord {
  schema: 1;
  program: string;
  phase: "plan" | "plan-review" | "implement" | "verify" | "cycle";
  task_id?: number;
  started_at: string;
  ended_at: string;
  duration_ms: number;
  counts: Record<string, number>;
  cards?: AipLedgerCard[];
  failures: number;
  notes: number;
  mode?: "full-aip" | "preplanned" | "direct-fallback";
  reason?: string;
  failure_classes?: Record<string, number>;
  usage?: AipLedgerUsage;
}

const PHASES = new Set(["plan", "plan-review", "implement", "verify", "cycle"]);
const MODES = new Set(["full-aip", "preplanned", "direct-fallback"]);
const KEYS = new Set([
  "schema",
  "program",
  "phase",
  "task_id",
  "started_at",
  "ended_at",
  "duration_ms",
  "counts",
  "cards",
  "failures",
  "notes",
  "mode",
  "reason",
  "failure_classes",
  "usage",
]);
const LEDGER_CARD_METRIC_KEYS = [
  "plan_revisions",
  "plan_review_failures",
  "implementer_blocks",
  "attempts_restored",
  "verifier_skipped",
  "verifier_runs",
  "auto_accepted",
  "stalled",
] as const;
const LEDGER_CARD_KEYS = new Set<string>(["task_id", ...LEDGER_CARD_METRIC_KEYS]);
const USAGE_KEYS = new Set([
  "input_tokens",
  "output_tokens",
  "reasoning_tokens",
  "cache_read_tokens",
  "cache_write_tokens",
  "cost",
]);
const REQUIRED_USAGE_KEYS = [
  "input_tokens",
  "output_tokens",
  "reasoning_tokens",
  "cache_read_tokens",
  "cache_write_tokens",
] as const;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNonNegative(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

export function validateLedgerRecord(value: unknown): string[] {
  const errors: string[] = [];
  if (!isPlainObject(value)) return ["record is not an object"];
  const record = value;
  for (const key of Object.keys(record)) {
    if (!KEYS.has(key)) errors.push(`unexpected key '${key}' (no prompts, comments, tokens, or card text)`);
  }
  if (record.schema !== 1) errors.push("schema must be 1");
  if (typeof record.program !== "string" || record.program.length === 0) errors.push("program must be a non-empty string");
  if (typeof record.phase !== "string" || !PHASES.has(record.phase)) errors.push("phase is not a known phase");
  if (record.task_id !== undefined) {
    if (
      typeof record.task_id !== "number" ||
      !Number.isFinite(record.task_id) ||
      !Number.isInteger(record.task_id) ||
      record.task_id < 0
    ) {
      errors.push("task_id must be a finite non-negative integer");
    }
  }
  for (const field of ["started_at", "ended_at"]) {
    const value = record[field];
    if (typeof value !== "string" || Number.isNaN(Date.parse(value))) errors.push(`${field} must be an ISO timestamp`);
  }
  if (typeof record.duration_ms !== "number" || !Number.isFinite(record.duration_ms) || record.duration_ms < 0) {
    errors.push("duration_ms must be a non-negative number");
  }
  if (!isPlainObject(record.counts)) {
    errors.push("counts must be an object");
  } else {
    for (const [key, count] of Object.entries(record.counts)) {
      if (key === "task_id") {
        errors.push("counts.task_id is not allowed; task_id is top-level only");
        continue;
      }
      if (typeof count !== "number" || !Number.isFinite(count) || count < 0) errors.push(`count '${key}' must be a non-negative number`);
    }
  }
  for (const field of ["failures", "notes"]) {
    if (!isFiniteNonNegative(record[field])) {
      errors.push(`${field} must be a non-negative number`);
    }
  }
  if (record.mode !== undefined) {
    if (typeof record.mode !== "string" || !MODES.has(record.mode)) {
      errors.push("mode must be full-aip, preplanned, or direct-fallback");
    }
  }
  if (record.cards !== undefined) {
    if (!Array.isArray(record.cards)) {
      errors.push("cards must be an array");
    } else {
      for (const [index, card] of record.cards.entries()) {
        if (!isPlainObject(card)) {
          errors.push(`cards[${index}] must be an object`);
          continue;
        }
        for (const key of Object.keys(card)) {
          if (!LEDGER_CARD_KEYS.has(key)) errors.push(`cards[${index}] has unexpected key '${key}'`);
        }
        if (
          typeof card.task_id !== "number" ||
          !Number.isFinite(card.task_id) ||
          !Number.isInteger(card.task_id) ||
          card.task_id <= 0
        ) {
          errors.push(`cards[${index}].task_id must be a positive integer`);
        }
        for (const metric of LEDGER_CARD_METRIC_KEYS) {
          if (card[metric] !== undefined && !isFiniteNonNegative(card[metric])) {
            errors.push(`cards[${index}].${metric} must be a finite non-negative number`);
          }
        }
      }
    }
  }
  if (record.reason !== undefined) {
    if (
      typeof record.reason !== "string" ||
      record.reason.length > 500 ||
      record.reason.includes("tk_") ||
      record.reason.includes("Bearer ")
    ) {
      errors.push("reason must be a string of length <=500 without tk_ tokens or Bearer");
    }
  }
  if (record.failure_classes !== undefined) {
    if (!isPlainObject(record.failure_classes)) {
      errors.push("failure_classes must be an object");
    } else {
      for (const [key, count] of Object.entries(record.failure_classes)) {
        if (key.length === 0) errors.push("failure_classes keys must be non-empty strings");
        if (!isFiniteNonNegative(count)) {
          errors.push(`failure_classes '${key}' must be a finite non-negative number`);
        }
      }
    }
  }
  if (record.usage !== undefined) {
    if (!isPlainObject(record.usage)) {
      errors.push("usage must be an object");
    } else {
      for (const key of Object.keys(record.usage)) {
        if (!USAGE_KEYS.has(key)) errors.push(`usage has unexpected key '${key}'`);
      }
      for (const key of REQUIRED_USAGE_KEYS) {
        if (!isFiniteNonNegative(record.usage[key])) {
          errors.push(`usage.${key} must be a finite non-negative number`);
        }
      }
      if (record.usage.cost !== undefined && !isFiniteNonNegative(record.usage.cost)) {
        errors.push("usage.cost must be a finite non-negative number");
      }
    }
  }
  return errors;
}
