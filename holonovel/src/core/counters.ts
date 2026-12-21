// Operation counters for the responsiveness lane (REQ-586 / T686 follow-up).
// The host bumps these at the named hot-path call sites; the deterministic
// responsiveness harness reads them to detect extra full scans or serialize
// passes independently of wall-clock timing.

export const COUNTER_NAMES = [
  "belief_reconcile_scans",
  "subjective_recall_scans",
  "knowledge_index_scans",
  "save_serialize_passes",
] as const;

export type CounterName = (typeof COUNTER_NAMES)[number];

const counters: Record<CounterName, number> = {
  belief_reconcile_scans: 0,
  subjective_recall_scans: 0,
  knowledge_index_scans: 0,
  save_serialize_passes: 0,
};

export function bumpCounter(name: CounterName, amount = 1): void {
  counters[name] += amount;
}

export function readCounters(): Record<CounterName, number> {
  return { ...counters };
}
