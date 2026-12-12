// loop-artifacts.ts — increment artifact discovery and validation.
//
// Shared by scripts/check-loop-artifacts.ts (gate) and scripts/session-close.ts
// (entry point) so the contract is defined once. Pure filesystem reads; no git,
// no writes.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";

/** The tracked archive; kept for the existing increments. */
export const INCREMENTS_DIR = "docs/plans";
/** The local store for new working papers (git-ignored). */
export const LOCAL_STORE_DIR = ".holonovel-state/plans";

/**
 * The stores to read, local first. `HOLONOVEL_PLANS_DIR` overrides the local
 * root; the tracked archive is always read so the historical contract remains
 * gated in CI. On a name collision the local record wins.
 */
export function plansDirs(root: string): string[] {
  const local = process.env.HOLONOVEL_PLANS_DIR?.trim() || LOCAL_STORE_DIR;
  return [resolve(root, local), resolve(root, INCREMENTS_DIR)];
}

export type Level = "error" | "warning";
export type TokenSource = "terminal" | "fallback" | "none";

export interface Finding {
  increment: string;
  level: Level;
  message: string;
}

export interface Increment {
  name: string;
  dir: string;
  hasPlan: boolean;
  hasTasks: boolean;
  hasAar: boolean;
  loopToken: "LOOP PAUSED" | "LOOP OPEN" | null;
  tokenSource: TokenSource;
  doneBar: string | null;
}

/**
 * The terminal token is the last line whose only content is `LOOP PAUSED` or
 * `LOOP OPEN`, optionally backticked and/or with a trailing period. An earlier
 * prose mention is not terminal. A record with no standalone token falls back
 * to its last textual mention and is reported as a warning by the gate.
 */
export function terminalToken(aar: string): { token: Increment["loopToken"]; source: TokenSource } {
  const standalone = /^[ \t]*`?(LOOP (PAUSED|OPEN))`?[.]?[ \t]*$/gm;
  const matches = [...aar.matchAll(standalone)];
  if (matches.length > 0) {
    return {
      token: matches[matches.length - 1][1] as Increment["loopToken"],
      source: "terminal",
    };
  }
  const fallback = aar.match(/LOOP PAUSED|LOOP OPEN/);
  return fallback
    ? { token: fallback[0] as Increment["loopToken"], source: "fallback" }
    : { token: null, source: "none" };
}

/** Read one increment store directory (the archive or the local store). */
export function listIncrementsAt(base: string): Increment[] {
  if (!existsSync(base)) return [];
  const dirs = readdirSync(base, { withFileTypes: true }).filter((entry) => entry.isDirectory());
  return dirs.map((dir) => {
    const path = join(base, dir.name);
    const planPath = join(path, "plan.md");
    const tasksPath = join(path, "tasks.md");
    const aarPath = join(path, "aar.md");
    const hasPlan = existsSync(planPath);
    const hasTasks = existsSync(tasksPath);
    const hasAar = existsSync(aarPath);
    const aar = hasAar ? readFileSync(aarPath, "utf-8") : "";
    const plan = hasPlan ? readFileSync(planPath, "utf-8") : "";
    const { token, source } = terminalToken(aar);
    const doneBar = plan.match(/\*\*Done bar:?\*\*\s*(.+)/i);
    return {
      name: dir.name,
      dir: path,
      hasPlan,
      hasTasks,
      hasAar,
      loopToken: token,
      tokenSource: source,
      doneBar: doneBar?.[1]?.trim() ?? null,
    };
  }).sort((a, b) => a.name.localeCompare(b.name));
}

export function listIncrements(root: string): Increment[] {
  const byName = new Map<string, Increment>();
  for (const base of plansDirs(root)) {
    for (const increment of listIncrementsAt(base)) {
      if (!byName.has(increment.name)) byName.set(increment.name, increment);
    }
  }
  return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function validateIncrements(
  root: string,
  options: { requirePausedFor?: string; lenient?: boolean } = {},
): Finding[] {
  const findings: Finding[] = [];
  // In-flight increments may legitimately lack tasks.md or aar.md; the fast gate
  // warns so a freshly created directory never reddens the baseline, while the
  // full gate and session:close (both strict) keep them as errors.
  const inFlight = options.lenient ? "warning" : "error";
  for (const increment of listIncrements(root)) {
    if (!increment.hasPlan) {
      findings.push({ increment: increment.name, level: "error", message: "missing plan.md" });
    }
    if (!increment.hasTasks) {
      findings.push({ increment: increment.name, level: inFlight, message: "missing tasks.md" });
    }
    if (!increment.hasAar) {
      findings.push({ increment: increment.name, level: inFlight, message: "missing aar.md" });
      continue;
    }
    if (!increment.loopToken) {
      findings.push({
        increment: increment.name,
        level: "error",
        message: "aar.md has no LOOP PAUSED / LOOP OPEN terminal token",
      });
      continue;
    }
    if (increment.tokenSource === "fallback") {
      findings.push({
        increment: increment.name,
        level: "warning",
        message:
          "aar.md has no standalone terminal token; using the last textual mention",
      });
    }
    if (
      increment.loopToken === "LOOP OPEN" &&
      options.requirePausedFor === increment.name
    ) {
      findings.push({
        increment: increment.name,
        level: "error",
        message:
          "aar.md reports LOOP OPEN — give every finding a terminal disposition, then re-run after-action-report",
      });
    }
    if (increment.hasPlan && !increment.doneBar) {
      findings.push({
        increment: increment.name,
        level: "warning",
        message: "plan.md has no **Done bar:** line",
      });
    }
  }
  return findings;
}

export function nameProblem(name: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/.test(name)) {
    return "increment directory must be <YYYY-MM-DD>-<slug> (lowercase, hyphenated)";
  }
  return null;
}
