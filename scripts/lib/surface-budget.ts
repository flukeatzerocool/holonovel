/**
 * surface-budget.ts — pure catalog-budget arithmetic for the surface gate.
 *
 * Extracted from `scripts/surface-budget.ts` so the over-budget decision can be
 * driven by a deliberate-failure fixture.
 *
 * Pure: no filesystem, no process state.
 */

export interface SurfaceBudgets {
  standard: number;
  small: number;
}

/** The standard projection may use at most 90% of the full baseline; small, 10%. */
export function budgetsFor(fullTokens: number): SurfaceBudgets {
  return {
    standard: Math.ceil(fullTokens * 0.9),
    small: Math.ceil(fullTokens * 0.1),
  };
}

/** Defects for a footprint whose standard or small projection exceeds its budget. */
export function budgetDefects(
  fullTokens: number,
  standardTokens: number,
  smallTokens: number,
): string[] {
  const budgets = budgetsFor(fullTokens);
  const defects: string[] = [];
  if (standardTokens > budgets.standard) {
    defects.push(`standard projection ${standardTokens} tokens exceeds budget ${budgets.standard}`);
  }
  if (smallTokens > budgets.small) {
    defects.push(`small projection ${smallTokens} tokens exceeds budget ${budgets.small}`);
  }
  return defects;
}
