#!/usr/bin/env npx tsx
/**
 * aip-ledger.ts — pure schema checks for the AIP run ledger. [library]
 *
 * The harness writes one JSONL record per cycle; this validator is the repo
 * contract for a committed sample or fixture. It rejects secrets, prompts, and
 * card text by allowlisting the record keys.
 */

export interface AipLedgerRecord {
  schema: 1;
  program: string;
  phase: "plan" | "plan-review" | "implement" | "verify" | "cycle";
  started_at: string;
  ended_at: string;
  duration_ms: number;
  counts: Record<string, number>;
  failures: number;
  notes: number;
}

const PHASES = new Set(["plan", "plan-review", "implement", "verify", "cycle"]);
const KEYS = new Set(["schema", "program", "phase", "started_at", "ended_at", "duration_ms", "counts", "failures", "notes"]);

export function validateLedgerRecord(value: unknown): string[] {
  const errors: string[] = [];
  if (typeof value !== "object" || value === null || Array.isArray(value)) return ["record is not an object"];
  const record = value as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (!KEYS.has(key)) errors.push(`unexpected key '${key}' (no prompts, comments, tokens, or card text)`);
  }
  if (record.schema !== 1) errors.push("schema must be 1");
  if (typeof record.program !== "string" || record.program.length === 0) errors.push("program must be a non-empty string");
  if (typeof record.phase !== "string" || !PHASES.has(record.phase)) errors.push("phase is not a known phase");
  for (const field of ["started_at", "ended_at"]) {
    const value = record[field];
    if (typeof value !== "string" || Number.isNaN(Date.parse(value))) errors.push(`${field} must be an ISO timestamp`);
  }
  if (typeof record.duration_ms !== "number" || !Number.isFinite(record.duration_ms) || record.duration_ms < 0) {
    errors.push("duration_ms must be a non-negative number");
  }
  if (typeof record.counts !== "object" || record.counts === null || Array.isArray(record.counts)) {
    errors.push("counts must be an object");
  } else {
    for (const [key, count] of Object.entries(record.counts as Record<string, unknown>)) {
      if (typeof count !== "number" || !Number.isFinite(count) || count < 0) errors.push(`count '${key}' must be a non-negative number`);
    }
  }
  for (const field of ["failures", "notes"]) {
    if (typeof record[field] !== "number" || !Number.isFinite(record[field]) || (record[field] as number) < 0) {
      errors.push(`${field} must be a non-negative number`);
    }
  }
  return errors;
}
