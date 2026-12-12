/**
 * coverage.ts — pure coverage ratchet arithmetic.
 *
 * Pure: no filesystem, no process state. The sampled full-suite reference is
 * 94.65/80.42/97/94.65, but the weekly lane runs six suites and must be
 * measured separately.
 */

export interface CoverageMetrics {
  statements: number;
  branches: number;
  functions: number;
  lines: number;
}

export type CoverageKey = keyof CoverageMetrics;

export const COVERAGE_KEYS: CoverageKey[] = ["statements", "branches", "functions", "lines"];

/** Floors sit two percentage points below the measured sample. */
export function floorsFrom(measured: CoverageMetrics): CoverageMetrics {
  return {
    statements: Math.floor(measured.statements - 2),
    branches: Math.floor(measured.branches - 2),
    functions: Math.floor(measured.functions - 2),
    lines: Math.floor(measured.lines - 2),
  };
}

/** A metric below its floor is a defect; equality passes. */
export function coverageDefects(measured: CoverageMetrics, floors: CoverageMetrics): string[] {
  const defects: string[] = [];
  for (const key of COVERAGE_KEYS) {
    if (measured[key] < floors[key]) {
      defects.push(`${key} ${measured[key]}% is below the floor ${floors[key]}%`);
    }
  }
  return defects;
}

/** CR-15 — a full-suite write would replace the sampled lane's floors. */
export function coverageWriteRefusal(write: boolean, full: boolean): string | null {
  return write && full
    ? "refusing --write with --full: it would replace the sampled-lane floors with full-suite numbers"
    : null;
}
