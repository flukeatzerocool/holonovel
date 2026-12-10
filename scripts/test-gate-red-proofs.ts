#!/usr/bin/env npx tsx
/**
 * test-gate-red-proofs.ts — deliberate-failure fixtures for four gates. [gate]
 *
 * Each case feeds the gate's pure decision the input it must reject, so a gate
 * that silently stops asserting is caught here rather than by a later drift:
 * `action-conflicts`, `surface-budget`, `check-registers`, and the
 * `compare-spec-code --gate` / `--dedicated --gate` verdicts.
 *
 * Deterministic; no filesystem or network. Wired into `check` and `check:fast`.
 * Exit codes: 0 = pass, 1 = assertion failure, 2 = fatal.
 */
import { baselineKey, candidateGroups, unbaselinedCandidates } from "./lib/action-conflicts.js";
import { budgetDefects, budgetsFor } from "./lib/surface-budget.js";
import { conformanceGateVerdict, dedicatedGateVerdict } from "./lib/conformance-gate.js";
import { checkReviewFindings, parseFindings } from "./lib/register-checks.js";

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
  // ── action-conflicts ──────────────────────────────────────────────────
  const disjoint = candidateGroups([
    { reqId: "REQ-001", tool: "manage_demo", action: "set", params: ["alpha"] },
    { reqId: "REQ-002", tool: "manage_demo", action: "set", params: ["beta"] },
  ]);
  check(disjoint.length === 1, "action-conflicts: disjoint parameters produce a candidate");
  const shared = candidateGroups([
    { reqId: "REQ-001", tool: "manage_demo", action: "set", params: ["alpha"] },
    { reqId: "REQ-002", tool: "manage_demo", action: "set", params: ["alpha"] },
  ]);
  check(shared.length === 0, "action-conflicts: a shared parameter is not a conflict");
  const baseline = new Set([baselineKey("manage_demo", "set")]);
  check(unbaselinedCandidates(disjoint, baseline).length === 0, "action-conflicts: the baseline suppresses a known group");
  check(unbaselinedCandidates(disjoint, new Set()).length === 1, "action-conflicts: an unbaselined group is caught");

  // ── surface-budget ───────────────────────────────────────────────────
  check(budgetsFor(1000).standard === 900 && budgetsFor(1000).small === 100, "surface-budget: budgets are 90%/10% of full");
  check(budgetDefects(1000, 900, 100).length === 0, "surface-budget: at budget passes");
  check(budgetDefects(1000, 901, 100).length === 1, "surface-budget: over standard fails");
  check(budgetDefects(1000, 900, 101).length === 1, "surface-budget: over small fails");

  // ── check-registers ──────────────────────────────────────────────────
  const clean = parseFindings("## Resolved\n\n- **F1 — fixed 2026-12-10.** ok\n");
  check(
    checkReviewFindings(clean, "").filter((issue) => !issue.startsWith("INFO")).length === 0,
    "check-registers: a dispositioned finding passes",
  );
  const unknown = parseFindings("## Unknown\n\n- **F1 — x**\n");
  check(
    checkReviewFindings(unknown, "").some((issue) => issue.includes("outside a disposition section")),
    "check-registers: a finding outside a disposition section fails",
  );
  const scheduled = parseFindings("## Scheduled-roadmap\n\n- **F1 — 2026-12-10.** cite REQ-999\n");
  check(
    checkReviewFindings(scheduled, "no matching entry").some((issue) => issue.includes("REQ-999")),
    "check-registers: a Scheduled-roadmap finding with no roadmap entry fails",
  );

  // ── compare-spec-code --gate ─────────────────────────────────────────
  check(!conformanceGateVerdict(1).ok && conformanceGateVerdict(0).ok, "conformance gate: count 1 fails, 0 passes");
  check(!dedicatedGateVerdict(1).ok && dedicatedGateVerdict(0).ok, "dedicated gate: count 1 fails, 0 passes");

  console.log(`\ngate red-proofs: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

try {
  main();
} catch (error) {
  console.error(`gate red-proofs: fatal: ${(error as Error).message}`);
  process.exit(2);
}
