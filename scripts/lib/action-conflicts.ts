/**
 * action-conflicts.ts — pure candidate grouping for the action-contract gate.
 *
 * Extracted from `scripts/action-conflicts.ts` so the gate's decision can be
 * driven by a deliberate-failure fixture. The heuristic groups bindings by
 * tool/action and flags a pair whose named-parameter sets are disjoint.
 *
 * Pure: no filesystem, no process state.
 */
import type { ActionBinding } from "./parse-spec.js";

export interface ConflictPair {
  reqA: string;
  paramsA: string[];
  reqB: string;
  paramsB: string[];
}

export interface ConflictCandidate {
  tool: string;
  action: string;
  pairs: ConflictPair[];
}

export function baselineKey(tool: string, action: string): string {
  return `${tool}\u0000${action}`;
}

/** Group bindings by tool/action and return the pairs with disjoint parameters. */
export function candidateGroups(bindings: ActionBinding[]): ConflictCandidate[] {
  const groups = new Map<string, Map<string, Set<string>>>();
  for (const binding of bindings) {
    const key = baselineKey(binding.tool, binding.action);
    if (!groups.has(key)) groups.set(key, new Map());
    const reqs = groups.get(key)!;
    if (!reqs.has(binding.reqId)) reqs.set(binding.reqId, new Set());
    for (const param of binding.params) reqs.get(binding.reqId)!.add(param);
  }

  const candidates: ConflictCandidate[] = [];
  for (const [key, reqs] of [...groups.entries()].sort()) {
    const named = [...reqs.entries()].filter(([, params]) => params.size > 0);
    const pairs: ConflictPair[] = [];
    for (let i = 0; i < named.length; i++) {
      for (let j = i + 1; j < named.length; j++) {
        const [reqA, paramsA] = named[i]!;
        const [reqB, paramsB] = named[j]!;
        if (![...paramsA].some((param) => paramsB.has(param))) {
          pairs.push({
            reqA,
            paramsA: [...paramsA].sort(),
            reqB,
            paramsB: [...paramsB].sort(),
          });
        }
      }
    }
    if (pairs.length > 0) {
      const [tool, action] = key.split("\u0000");
      candidates.push({ tool: tool!, action: action!, pairs });
    }
  }
  return candidates;
}

/** Candidates whose tool/action is not dispositioned in the baseline. */
export function unbaselinedCandidates(
  candidates: ConflictCandidate[],
  baseline: Set<string>,
): ConflictCandidate[] {
  return candidates.filter((candidate) => !baseline.has(baselineKey(candidate.tool, candidate.action)));
}
