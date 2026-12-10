# Baseline red-proofs

A committed baseline or a baseline-backed gate is only a safeguard if it can
fail. Each row names the deliberate-failure fixture that proves the gate rejects
the condition it exists to catch. A gate added without a row is a review
finding; a gate whose fixture stops asserting is caught by the fixture's own
self-test.

| Gate / baseline | Fixture | Assertion |
|---|---|---|
| `action-conflicts` | `scripts/test-gate-red-proofs.ts` | disjoint parameters produce a candidate; a shared parameter does not; the baseline suppresses; an unbaselined group is caught |
| `surface-budget` | `scripts/test-gate-red-proofs.ts` | at budget passes; over standard and over small fail |
| `check-registers` | `scripts/test-gate-red-proofs.ts` | a finding outside a disposition section fails; a `Scheduled-roadmap` finding with no roadmap entry fails |
| `compare-spec-code --gate` / `--dedicated --gate` | `scripts/test-gate-red-proofs.ts` | count 1 fails; count 0 passes |
| `evidence-linkage` | `scripts/test-req-checks.ts` | an unbaselined, stale, or invalid entry is reported |
| `loop-artifact` | `scripts/test-loop-artifacts.ts` | an oversized plan or AAR is reported; a pre-since increment is ignored |
| `performance-record` | `scripts/test-spec-tooling.ts` | a missing term and an unreasoned waiver are rejected |
| `tool-surface` | `holonovel/scripts/test-surface-guards.ts` | canonical and compatibility counts match the baseline |
| `script-quality` | `scripts/test-script-tooling.ts` | the detectors reject known-violation fixtures and accept clean ones |
| `lint:ts` | `scripts/test-script-tooling.ts` | the fixture fails the rule set by name; the gate passes with it present |
