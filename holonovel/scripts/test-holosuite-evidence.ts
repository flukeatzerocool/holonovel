#!/usr/bin/env node
/**
 * test-holosuite-evidence.ts — self-tests for the Holosuite evidence libs. [gate]
 *
 * Covers the four pure helpers the runner relies on so the evidence contract
 * cannot regress silently: assertion recording (event/finding shape), predicate
 * resolution, assertion-derived coverage, coverage validation, and spec hashing.
 * Exit codes: 0 = pass, 1 = failure, 2 = fatal. Wired into the Holosuite gate
 * group in package.json, run-test-suite, CI, and pre-push.
 */

import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { installHarnessGuard, harnessComplete } from "./lib/harness-guard.js";
import { recordAssertion } from "./lib/eval-assertion.js";
import { parsePredicate, resolvePredicate, unresolvedPredicates } from "./lib/eval-predicate.js";
import { deriveCoverage, validateCoverage } from "./lib/eval-coverage.js";
import { specContentHash } from "./lib/eval-provenance.js";
import { wilsonInterval } from "./lib/eval-stats.js";
import { CASES, CONTRACT_MUTANTS, detectsOf, controlOf } from "./lib/holosuite-mutation.js";
import type { TierResult } from "./lib/eval-schema.js";

installHarnessGuard();

let passed = 0;
let failed = 0;
function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`PASS ${name}`);
  } catch (e: unknown) {
    failed++;
    console.error(`FAIL ${name}: ${e instanceof Error ? e.message : String(e)}`);
  }
}
function assert(cond: unknown, message: string): void {
  if (!cond) throw new Error(message);
}

const ROOT = mkdtempSync(join(tmpdir(), "holosuite-evidence-"));
try {
  const source = join(ROOT, "ok.ts");
  writeFileSync(source, "const a = 1;\nexport function f() {}\n}\n// comment\nconst foobar = 1;\n");

  test("recordAssertion emits one event and counts a pass", () => {
    const ctx = { findings: [], events: [], passed: 0, failed: 0 };
    const ok = recordAssertion(ctx, "t", { name: "check", ok: true, detail: "fine", step: 1, req: ["REQ-001"], predicate: "ok.ts:2#f" });
    assert(ok, "expected the assertion to return true");
    assert(ctx.passed === 1 && ctx.failed === 0, "expected one pass and no failure");
    assert(ctx.events.length === 1, "expected one event");
    const event = ctx.events[0] as { tool: string; req_ids: string[]; predicate?: string; is_error: boolean };
    assert(event.tool === "assertion", "event tool should be 'assertion'");
    assert(event.req_ids.join(",") === "REQ-001", "event should carry the REQ ids");
    assert(event.predicate === "ok.ts:2#f", "event should carry the predicate");
    assert(event.is_error === false, "passing event should not be an error");
    assert(ctx.findings.length === 0, "passing assertion should not emit a finding");
  });

  test("recordAssertion emits a finding with the requested severity on failure", () => {
    const ctx = { findings: [], events: [], passed: 0, failed: 0 };
    const ok = recordAssertion(ctx, "t", { name: "bad", ok: false, detail: "broke", step: 2, req: ["REQ-002"], predicate: "ok.ts:1#a", severity: "P0" });
    assert(!ok, "expected the assertion to return false");
    assert(ctx.failed === 1, "expected one failure");
    assert(ctx.findings.length === 1, "expected one finding");
    const finding = ctx.findings[0] as { class: string; severity: string; tier: string; target: string };
    assert(finding.class === "bad" && finding.severity === "P0", "finding should carry class and severity");
    assert(finding.tier === "t" && finding.target === "REQ-002", "finding should carry tier and target");
    assert(ctx.events[0]!.is_error === true, "failing event should be an error");
  });

  test("parsePredicate accepts path:line#symbol and rejects malformed input", () => {
    assert(parsePredicate("a/b.ts:12#f")?.line === 12, "should parse line 12");
    assert(parsePredicate("a/b.ts:12#f")?.symbol === "f", "should parse symbol f");
    assert(parsePredicate("a/b.ts:12") === null, "missing symbol should be rejected");
    assert(parsePredicate("a/b.ts#f") === null, "missing line should be rejected");
    assert(parsePredicate("a/b.ts:0#f") === null, "line 0 should be rejected");
    assert(parsePredicate("a/b.ts:12#not a symbol") === null, "malformed symbol should be rejected");
  });

  test("resolvePredicate accepts a real code line and its symbol", () => {
    assert(resolvePredicate("ok.ts:2#f", ROOT).ok, "line 2 with symbol f should resolve");
  });

  test("resolvePredicate rejects missing, out-of-range, closing, and comment lines", () => {
    assert(!resolvePredicate("missing.ts:1#f", ROOT).ok, "missing file should fail");
    assert(!resolvePredicate("ok.ts:99#f", ROOT).ok, "past-EOF line should fail");
    assert(!resolvePredicate("ok.ts:3#f", ROOT).ok, "closing brace should fail");
    assert(!resolvePredicate("ok.ts:4#f", ROOT).ok, "comment-only line should fail");
    assert(!resolvePredicate("../ok.ts:1#f", ROOT).ok, "escaping path should fail");
  });

  test("resolvePredicate rejects a line that does not contain the symbol", () => {
    assert(!resolvePredicate("ok.ts:1#f", ROOT).ok, "wrong line for the symbol should fail");
    assert(!resolvePredicate("ok.ts:2#g", ROOT).ok, "wrong symbol for the line should fail");
    assert(resolvePredicate("ok.ts:1#a", ROOT).ok, "line 1 does contain symbol a");
    assert(!resolvePredicate("ok.ts:5#foo", ROOT).ok, "symbol must match a token, not a substring");
  });

  test("unresolvedPredicates validates record-event predicates, not only assertions", () => {
    const stale = unresolvedPredicates(
      [],
      [{ tool: "manage_scene", predicate: "ok.ts:9#f", step: 1, req_ids: ["REQ-001"] }],
      ROOT,
    );
    assert(stale.has("ok.ts:9#f"), "a stale record-event predicate was not reported");
    const valid = unresolvedPredicates(
      [],
      [{ tool: "manage_scene", predicate: "ok.ts:2#f", step: 1, req_ids: ["REQ-001"] }],
      ROOT,
    );
    assert(valid.size === 0, "a valid record-event predicate was reported");
    const finding = unresolvedPredicates([{ predicate: "ok.ts:1#f", step: 2, target: "REQ-002" }], [], ROOT);
    assert(finding.has("ok.ts:1#f"), "a stale finding predicate was not reported");
  });

  test("deriveCoverage counts assertion events only", () => {
    const results: TierResult[] = [
      {
        tier: "t1",
        passed: 1,
        failed: 0,
        findings: [],
        events: [
          { tier: "t1", step: 1, role: "assertion", badge: null, tool: "assertion", args: {}, prefix: "[OK]", error_class: "ok", is_error: false, mcp_error: false, latency_ms: 0, req_ids: ["REQ-001"] },
          { tier: "t1", step: 2, role: "prober", badge: null, tool: "manage_novel", args: {}, prefix: "[OK]", error_class: "ok", is_error: false, mcp_error: false, latency_ms: 0, req_ids: ["REQ-999"] },
        ],
      },
    ];
    const coverage = deriveCoverage(results);
    assert(coverage["REQ-001"]?.join(",") === "t1", "assertion REQ should be covered");
    assert(coverage["REQ-999"] === undefined, "non-assertion event must not create coverage");
  });

  test("validateCoverage reports unknown and unasserted declarations", () => {
    const results: TierResult[] = [
      {
        tier: "t1",
        passed: 1,
        failed: 0,
        findings: [],
        events: [
          { tier: "t1", step: 1, role: "assertion", badge: null, tool: "assertion", args: {}, prefix: "[OK]", error_class: "ok", is_error: false, mcp_error: false, latency_ms: 0, req_ids: ["REQ-001"] },
        ],
      },
    ];
    const result = validateCoverage({ t1: ["REQ-001", "REQ-002", "REQ-999"] }, results, new Set(["REQ-001", "REQ-002"]));
    assert(result.unknown.length === 1 && result.unknown[0]!.req === "REQ-999", "unknown declaration should be reported");
    assert(result.unasserted.some((entry) => entry.req === "REQ-002"), "unasserted declaration should be reported");
  });

  test("specContentHash is stable and falls back to null", () => {
    const spec = join(ROOT, "spec.md");
    writeFileSync(spec, "**REQ-001 — Test.**\n");
    assert(specContentHash(spec) === specContentHash(spec), "hash should be stable");
    assert(specContentHash(join(ROOT, "nope.md")) === null, "missing spec should be null");
  });

  test("wilsonInterval matches its known values", () => {
    const check = (caught: number, seeded: number, low: number, high: number, width: number) => {
      const ci = wilsonInterval(caught, seeded);
      assert(ci !== null, `${caught}/${seeded} should produce an interval`);
      assert(ci!.low === low && ci!.high === high, `${caught}/${seeded} bounds should be [${low}, ${high}], got [${ci!.low}, ${ci!.high}]`);
      assert(ci!.width === width, `${caught}/${seeded} width should be ${width}, got ${ci!.width}`);
    };
    check(52, 52, 0.9312, 1, 0.0688);
    check(35, 35, 0.9011, 1, 0.0989);
    check(34, 35, 0.8547, 0.9949, 0.1403);
    check(22, 22, 0.8513, 1, 0.1487);
    check(12, 12, 0.7575, 1, 0.2425);
    check(7, 7, 0.6457, 1, 0.3543);
    check(0, 35, 0, 0.0989, 0.0989);
    assert(wilsonInterval(0, 0) === null, "an empty sample has no interval");
  });

  test("mutation audit: every seeded case observes its fault and passes its control", () => {
    const seeded = CASES.filter((c) => c.derived);
    assert(seeded.length === 52, `expected 52 seeded cases, got ${seeded.length}`);
    const failures: string[] = [];
    for (const c of seeded) {
      if (!detectsOf(c)) failures.push(`${c.id} missed its fault`);
      if (!controlOf(c)) failures.push(`${c.id} failed its control`);
    }
    assert(failures.length === 0, `seeded cases failed: ${failures.join("; ")}`);
    const uncounted = CASES.filter((c) => !c.derived);
    assert(uncounted.length === 2, `expected 2 uncounted cases, got ${uncounted.length}`);
    for (const c of uncounted) {
      assert(detectsOf(c), `${c.id} should still observe its seeded fault`);
      assert(controlOf(c), `${c.id} should keep a clean control`);
    }
  });

  test("mutation audit: a broken clean side fails its control", () => {
    const evidenceCase = CASES.find((c) => c.kind === "evidence" && c.id === "coupling_failure");
    assert(evidenceCase && evidenceCase.kind === "evidence", "coupling_failure should be an evidence case");
    if (evidenceCase && evidenceCase.kind === "evidence") {
      const broken = { ...evidenceCase, clean: evidenceCase.fault };
      assert(controlOf(broken) === false, "supplying the fault fixture as clean must fail the control");
    }
    const brokenPredicate = { ...CONTRACT_MUTANTS[0]!, kind: "predicate" as const, stratum: "contract" as const, lens: null, derived: true, clean: () => false };
    assert(controlOf(brokenPredicate) === false, "a clean thunk returning false must fail the control");
  });

  test("mutation audit: composition and stratum tallies match the seeded set", () => {
    const seeded = CASES.filter((c) => c.derived);
    const tally: Record<string, number> = {};
    for (const c of seeded) tally[c.stratum] = (tally[c.stratum] ?? 0) + 1;
    assert(tally.lens === 22 && tally.lane === 2 && tally.invariant === 3 && tally.contract === 25, `unexpected composition ${JSON.stringify(tally)}`);
    assert(new Set(CONTRACT_MUTANTS.map((c) => c.branch)).size === CONTRACT_MUTANTS.length, "contract branch keys must be unique");
  });

  test("mutation audit: every lens case is derived, branched, and unique per lens", () => {
    const lensCases = CASES.filter((c) => c.stratum === "lens");
    assert(lensCases.every((c) => c.derived), "no lens mutant may be ORACLE_DERIVED");
    const branches = lensCases.map((c) => c.branch);
    assert(branches.every((b): b is string => typeof b === "string" && b.length > 0), "every lens case needs a branch key");
    assert(new Set(branches).size === branches.length, "lens branch keys must be unique");
    const byLens: Record<string, number> = {};
    for (const c of lensCases) byLens[c.lens ?? ""] = (byLens[c.lens ?? ""] ?? 0) + 1;
    const deterministic = Object.entries(byLens).filter(([lens]) => lens !== "wrong_tool");
    assert(deterministic.length === 8, `expected the eight deterministic lenses, got ${deterministic.map(([l]) => l).join(",")}`);
    for (const [lens, count] of deterministic) assert(count >= 2, `${lens} has only ${count} branch(es)`);
  });
} finally {
  rmSync(ROOT, { recursive: true, force: true });
}

harnessComplete();
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
