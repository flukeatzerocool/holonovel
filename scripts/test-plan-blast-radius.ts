#!/usr/bin/env npx tsx
/**
 * test-plan-blast-radius.ts — self-tests for the plan blast-radius checker. [gate]
 *
 * Exit codes: 0 = all cases pass, 1 = a case fails, 2 = fatal.
 */
import assert from "node:assert/strict";
import { missingDerivedSurfaces, parsePlanFiles, shouldCheck } from "./lib/derived-surfaces.js";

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

test("parses Files expected and excludes", () => {
  const files = parsePlanFiles("## Files expected\n- `spec/02-requirements.md`\n- `holonovel.md`\n\n## Files excluded\n- `holonovel.md`\n");
  assert.deepEqual(files.expected, ["spec/02-requirements.md", "holonovel.md"]);
  assert.deepEqual(files.excluded, ["holonovel.md"]);
});

test("a spec edit requires the assembled and generated surfaces", () => {
  const findings = missingDerivedSurfaces(["spec/02-requirements.md"]);
  assert.equal(findings.length, 1);
  assert.ok(findings[0]!.missing.includes("holonovel.md"));
  assert.ok(findings[0]!.missing.includes("spec/build-phase-map.md"));
  assert.ok(findings[0]!.missing.includes("holonovel/src/generated/g7-attestation.ts"));
});

test("a version bump requires the version surfaces", () => {
  const findings = missingDerivedSurfaces(["holonovel/package.json"]);
  assert.equal(findings.length, 1);
  assert.ok(findings[0]!.missing.includes("package.json"));
  assert.ok(findings[0]!.missing.includes("holonovel/server.json"));
});

test("an index shift with a structural edit requires the anchor libraries", () => {
  const findings = missingDerivedSurfaces(["holonovel/src/index.ts", "holonovel/src/core/state.ts"]);
  assert.equal(findings.length, 1);
  assert.ok(findings[0]!.missing.includes("holonovel/scripts/lib/holosuite-novel.ts"));
});

test("an explicit exclusion suppresses the required surface", () => {
  const findings = missingDerivedSurfaces(["spec/02-requirements.md"], ["holonovel.md", "spec/build-phase-map.md", "holonovel/src/generated/g7-attestation.ts", "holonovel/src/generated/contract-fingerprints.ts", "spec/audit/req-coverage.md", "holonovel/tool-definitions.json", "holonovel/DECISIONS.md"]);
  assert.equal(findings.length, 0);
});

test("a plan with no Files expected section is skipped", () => {
  const files = parsePlanFiles("## Context\nNo file list.");
  assert.deepEqual(files.expected, []);
  assert.deepEqual(files.excluded, []);
});

test("since skips earlier plans", () => {
  assert.equal(shouldCheck("docs/plans/2026-11-27-x/plan.md", "2026-11-28"), false);
  assert.equal(shouldCheck("docs/plans/2026-11-28-x/plan.md", "2026-11-28"), true);
  assert.equal(shouldCheck("docs/plans/2026-11-27-x/plan.md", null), true);
});

console.log(`plan blast radius self-tests: ${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
