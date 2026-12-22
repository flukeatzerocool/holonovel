#!/usr/bin/env npx tsx
/**
 * test-goal-evidence.ts — self-tests for the goal-evidence gate. [gate]
 *
 * Fixtures cover a missing goal row, a dead REQ citation, and a stale README
 * claim against the pure evaluateGoalEvidence function.
 *
 * Exit codes: 0 = pass, 1 = failure, 2 = fatal.
 */
import assert from "node:assert/strict";
import { claimBaselineId, evaluateGoalEvidence, type GoalEvidenceInput } from "./check-goal-evidence.js";

interface FixtureOverrides {
  docText?: string;
  readmeText?: string;
  baseline?: GoalEvidenceInput["baseline"];
}

function baseInput(overrides: FixtureOverrides = {}): GoalEvidenceInput {
  const readmeText = overrides.readmeText ?? "## Run a server\n\nThe server runs.\n";
  const claim = "The server runs.";
  const goalRow = "| Fidelity | F1 | REQ-001 | validate | deterministic walk | 0 defects | verified |";
  const claimRow = `| ${claim} | validate | verified |`;
  const docText =
    overrides.docText ??
    [
      "## Goals",
      "",
      "| Goal | Failure modes | REQs | Gates | Scenarios | Signal | Status |",
      "|---|---|---|---|---|---|---|",
      goalRow,
      "",
      "## README claims",
      "",
      "| Claim | Evidence | Status |",
      "|---|---|---|",
      claimRow,
      "",
    ].join("\n");
  const baseline =
    overrides.baseline ??
    ({
      version: 1,
      entries: [
        {
          id: claimBaselineId(claim),
          scope: "claim",
          goal: null,
          claim,
          gate: null,
          evidence: "validate",
          status: "verified",
          reason: "test fixture",
          increment: "E",
        },
        {
          id: "goal:fidelity",
          scope: "goal",
          goal: "Fidelity",
          claim: null,
          gate: "validate",
          evidence: null,
          status: "verified",
          reason: "test fixture",
          increment: "E",
        },
      ],
    } as GoalEvidenceInput["baseline"]);
  return {
    goals: ["Fidelity"],
    serverSuiteCommands: 67,
    fullSurfaceTokens: 31823,
    readmeText,
    docText,
    defaultsGuideText: "## Storage and paths\n\nProse.\n\n## Mechanical limits\n\nProse.\n\n## Behavioral tuning\n\nProse.\n",
    baseline,
    requirementIds: ["REQ-001"],
    appendixEIds: ["REQ-001"],
    gates: ["validate"],
    scripts: [],
    repoPaths: [],
    defaultFindings: [],
    ...overrides,
  };
}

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

test("baseline fixture passes", () => {
  const findings = evaluateGoalEvidence(baseInput());
  assert.deepEqual(findings, []);
});

test("missing goal row is named", () => {
  const input = baseInput({
    docText: [
      "## Goals",
      "",
      "| Goal | Failure modes | REQs | Gates | Scenarios | Signal | Status |",
      "|---|---|---|---|---|---|---|",
      "",
      "## README claims",
      "",
      "| Claim | Evidence | Status |",
      "|---|---|---|",
      "| The server runs. | validate | verified |",
      "",
    ].join("\n"),
  });
  const findings = evaluateGoalEvidence(input);
  assert.ok(findings.some((finding) => /missing goal row.*Fidelity/i.test(finding)), `got: ${JSON.stringify(findings)}`);
});

test("dead REQ citation is named", () => {
  const input = baseInput({
    docText: [
      "## Goals",
      "",
      "| Goal | Failure modes | REQs | Gates | Scenarios | Signal | Status |",
      "|---|---|---|---|---|---|---|",
      "| Fidelity | F1 | REQ-999 | validate | deterministic walk | 0 defects | verified |",
      "",
      "## README claims",
      "",
      "| Claim | Evidence | Status |",
      "|---|---|---|",
      "| The server runs. | validate | verified |",
      "",
    ].join("\n"),
  });
  const findings = evaluateGoalEvidence(input);
  assert.ok(findings.some((finding) => /REQ-999/.test(finding)), `got: ${JSON.stringify(findings)}`);
});

test("stale README claim is named", () => {
  const input = baseInput({
    docText: [
      "## Goals",
      "",
      "| Goal | Failure modes | REQs | Gates | Scenarios | Signal | Status |",
      "|---|---|---|---|---|---|---|",
      "| Fidelity | F1 | REQ-001 | validate | deterministic walk | 0 defects | verified |",
      "",
      "## README claims",
      "",
      "| Claim | Evidence | Status |",
      "|---|---|---|",
      "| A claim missing from the README. | evidence pending | pending |",
      "",
    ].join("\n"),
  });
  const findings = evaluateGoalEvidence(input);
  assert.ok(findings.some((finding) => /A claim missing from the README|not found in README|stale/i.test(finding)), `got: ${JSON.stringify(findings)}`);
});

test("stale server-suite command claim in a goal Signal fails", () => {
  const input = baseInput({
    docText: [
      "## Goals",
      "",
      "| Goal | Failure modes | REQs | Gates | Scenarios | Signal | Status |",
      "|---|---|---|---|---|---|---|",
      "| Fidelity | F1 | REQ-001 | validate | deterministic walk | 65-command server suite | verified |",
      "",
      "## README claims",
      "",
      "| Claim | Evidence | Status |",
      "|---|---|---|",
      "| The server runs. | validate | verified |",
      "",
    ].join("\n"),
  });
  const findings = evaluateGoalEvidence(input);
  assert.ok(findings.some((finding) => /65-command|server suite/i.test(finding)), `got: ${JSON.stringify(findings)}`);
});

test("stale full-surface token claim in a goal Signal fails", () => {
  const input = baseInput({
    docText: [
      "## Goals",
      "",
      "| Goal | Failure modes | REQs | Gates | Scenarios | Signal | Status |",
      "|---|---|---|---|---|---|---|",
      "| Fidelity | F1 | REQ-001 | validate | deterministic walk | 30658 full-surface tokens | verified |",
      "",
      "## README claims",
      "",
      "| Claim | Evidence | Status |",
      "|---|---|---|",
      "| The server runs. | validate | verified |",
      "",
    ].join("\n"),
  });
  const findings = evaluateGoalEvidence(input);
  assert.ok(findings.some((finding) => /30658|full-surface|token/i.test(finding)), `got: ${JSON.stringify(findings)}`);
});

console.log(`${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
