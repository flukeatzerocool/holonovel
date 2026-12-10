/**
 * plan-prune.ts — pure retention decisions for the local increment store.
 *
 * An increment is eligible only when it is old enough, is not cited from a
 * tracked surface, and has a dated CHANGELOG heading. Pure: no filesystem, no
 * clock; the caller supplies `today`.
 */

export interface PruneDecision {
  name: string;
  eligible: boolean;
  reason: string;
}

/** The leading `YYYY-MM-DD` of an increment directory, or null. */
export function incrementDate(name: string): string | null {
  return name.match(/^(\d{4}-\d{2}-\d{2})-/)?.[1] ?? null;
}

/** Whole days between the increment date and `today`, or null when undated. */
export function ageDays(name: string, today: string): number | null {
  const date = incrementDate(name);
  if (!date) return null;
  const start = Date.parse(`${date}T00:00:00Z`);
  const end = Date.parse(`${today}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end)) return null;
  return Math.floor((end - start) / 86_400_000);
}

export function pruneDecision(
  name: string,
  today: string,
  days: number,
  cited: boolean,
  hasChangelog: boolean,
): PruneDecision {
  const age = ageDays(name, today);
  if (age === null) return { name, eligible: false, reason: "not a dated increment" };
  if (age < days) return { name, eligible: false, reason: `${age} day(s) old (needs ${days})` };
  if (cited) return { name, eligible: false, reason: "cited from a tracked surface" };
  if (!hasChangelog) return { name, eligible: false, reason: "no dated CHANGELOG heading" };
  return { name, eligible: true, reason: `${age} day(s) old` };
}
