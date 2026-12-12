#!/usr/bin/env npx tsx
/**
 * agreement-rows.ts — shared Appendix W agreement-row reader and evaluator.
 *
 * Purpose: one reader for the W.5.2 command-outcome table (REQ-196g / T799) and
 * the committed-state predicates it asserts, shared by the ruleset-free replay
 * (`test-appendix-w.ts`) and the package-verb replay
 * (`test-package-parser-verbs.ts`) so the two harnesses cannot drift
 * (REQ-283d / REQ-222g).
 *
 * Exit codes: none — pure library; the harnesses own the exit contract.
 */
// biome-ignore-all lint/suspicious/noAssignInExpressions: the predicate dispatch uses the `(m = p.match(...))` idiom deliberately; each branch returns before the next match.

import { readFileSync } from "node:fs";
import { join } from "node:path";

export interface AgreementRow {
  id: string;
  setup: string;
  action: string;
  expected: string;
  state: string;
  audit: string;
  evidence: string;
}

export interface W5Row {
  verb: string;
  setup: string;
  command: string;
  expected: string;
  evidence: string;
}

/** The section body from `heading` to the next heading or thematic break. */
export function agreementSection(specText: string, heading: string): string {
  const at = specText.indexOf(heading);
  if (at < 0) throw new Error(`${heading} heading not found`);
  const after = at + heading.length;
  const ends = [
    specText.indexOf("\n---\n", after),
    specText.indexOf("\n### ", after),
    specText.indexOf("\n#### ", after),
  ].filter((i) => i >= 0);
  const end = ends.length > 0 ? Math.min(...ends) : -1;
  return specText.slice(at, end < 0 ? undefined : end);
}

/**
 * Reads the five-cell W.5 shape (id | setup | action | expected | evidence) and
 * the six-cell W.6 shape (id | setup | action | expected | state | audit).
 */
export function readAgreementRows(specText: string, heading: string): AgreementRow[] {
  const rows: AgreementRow[] = [];
  for (const line of agreementSection(specText, heading).split("\n")) {
    const raw = line.trim();
    if (!raw.startsWith("|")) continue;
    const cells = raw.split("|").slice(1, -1).map((c) => c.trim().replace(/^`|`$/g, ""));
    if (cells.length < 5) continue;
    if (cells[0]!.toLowerCase() === "id" || cells[0]!.toLowerCase() === "verb" || cells[0]!.startsWith("---")) continue;
    const six = cells.length >= 6;
    rows.push({
      id: cells[0]!,
      setup: cells[1]!,
      action: cells[2]!,
      expected: cells[3]!,
      state: six ? cells[4]! : "",
      audit: six ? cells[5]! : "",
      evidence: six ? "" : cells[4]!,
    });
  }
  return rows;
}

export function w5Rows(specText: string): W5Row[] {
  return readAgreementRows(specText, "#### W.5.2").map((r) => ({
    verb: r.id, setup: r.setup, command: r.action, expected: r.expected, evidence: r.evidence,
  }));
}

/**
 * A W.5.2 row belongs to the ruleset-free replay when its Verb cell is a
 * catalog verb or a catalog verb plus a modifier ("put unheld", "climb no
 * exit"). A package declaration row names a verb no catalog entry routes.
 */
export function isCatalogVerbRow(verb: string, catalog: readonly string[]): boolean {
  return catalog.some((entry) => verb === entry || verb.startsWith(`${entry} `));
}

export function slugFor(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function activeEntity(novel: any): any {
  return Object.values(novel?.entities ?? {})[0];
}

export function stateShape(novel: any): string {
  const e = activeEntity(novel);
  return JSON.stringify({
    inv: e?.inventory ?? [],
    room: e?.current_room ?? null,
    sitting: e?.sitting ?? null,
    in_vehicle: e?.in_vehicle ?? null,
    things: Object.fromEntries(Object.entries(novel?.world?.things ?? {}).map(([k, t]: [string, any]) => [k, { loc: t.location, open: t.open, locked: t.locked, lit: t.lit, on: t.switched_on, worn: t.worn_by }])),
  });
}

export function readNovelAt(dataDir: string, slug: string): any {
  return JSON.parse(readFileSync(join(dataDir, "novels", `${slug}.json`), "utf8"));
}

export function literal(v: string | undefined): any {
  if (v === undefined) return true;
  const s = v.trim();
  if (s === "null") return null;
  if (s === "true") return true;
  if (s === "false") return false;
  return s.replace(/^"|"$/g, "");
}

export function predicateHolds(p: string, novel: any, audit: string, command: string): boolean {
  const e = activeEntity(novel);
  let m: RegExpMatchArray | null;
  if (p === "audit") return audit.includes(command);
  if ((m = p.match(/^not inventory\["(.*)"\]$/))) return !(e?.inventory ?? []).includes(m[1]!);
  if ((m = p.match(/^inventory\["(.*)"\]$/))) return (e?.inventory ?? []).includes(m[1]!);
  if ((m = p.match(/^thing\["(.*)"\]\.(\w+)(?:=(.*))?$/))) {
    const t = novel?.world?.things?.[m[1]!];
    if (!t) return false;
    if (m[3] === undefined) return Boolean(t[m[2]!]);
    return t[m[2]!] === literal(m[3]);
  }
  if ((m = p.match(/^entity\.(\w+)(?:=(.*))?$/))) {
    if (m[2] === undefined) return Boolean(e?.[m[1]!]);
    return (e?.[m[1]!] ?? null) === literal(m[2]);
  }
  if ((m = p.match(/^room\["(.*)"\]$/))) return String(e?.current_room ?? "").toLowerCase() === m[1]!.toLowerCase();
  return false;
}
