/**
 * conformance-gate.ts — pure verdicts for the spec-to-code conformance gates.
 *
 * Extracted from `scripts/compare-spec-code.ts` so the `--gate` and
 * `--dedicated --gate` failure decisions can be driven by a deliberate-failure
 * fixture.
 *
 * Pure: no filesystem, no process state.
 */

export interface GateVerdict {
  ok: boolean;
  message: string;
}

/** `--gate`: fails when any REQ's sole evidence is a bundled test name. */
export function conformanceGateVerdict(count: number): GateVerdict {
  return count > 0
    ? { ok: false, message: `FAIL: ${count} bundle-dependent REQ(s)` }
    : { ok: true, message: "PASS: no bundle-dependent REQs" };
}

/** `--dedicated --gate`: fails when a bucket-C REQ has no dedicated test. */
export function dedicatedGateVerdict(count: number): GateVerdict {
  return count > 0
    ? { ok: false, message: `FAIL: ${count} REQ(s) with no dedicated evidence` }
    : { ok: true, message: "PASS: every bucket-C REQ has dedicated evidence" };
}
