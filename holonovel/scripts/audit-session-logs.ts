#!/usr/bin/env -S npx tsx
/**
 * audit-session-logs.ts — read-only local opencode session audit. [informational]
 *
 * Summarizes Holonovel tool calls from the local opencode SQLite database with
 * a fixed leak-free field set. Never writes the database; never prints raw
 * arguments, outputs, prompts, paths, or URLs.
 *
 * Usage: tsx scripts/audit-session-logs.ts [--db <path>] [--days <n>] [--tool <slug>] [--json] [--help]
 * Exit codes: 0 = report, 1 = bad arguments or missing/unreadable database, 2 = fatal.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { handleHelp, parseFlag, parseValueFlag, rejectUnknown } from "../../scripts/lib/args.js";

const DEFAULT_DB = join(homedir(), ".local", "share", "opencode", "opencode.db");
const DEFS_PATH = join(import.meta.dirname, "..", "tool-definitions.json");
const USAGE = `Usage: tsx scripts/audit-session-logs.ts [--db <path>] [--days <n>] [--tool <slug>] [--json] [--help]

  --db <path>     SQLite database (default: ~/.local/share/opencode/opencode.db)
  --days <n>      Window anchored at max(part.time_created) (default: 45)
  --tool <slug>   Exact Holonovel tool name filter
  --json          JSON report
  --help          Show this message.

Exit codes: 0 = report, 1 = bad arguments or unreadable database, 2 = fatal.
`;

const ERROR_CLASSES = new Set(["FORBIDDEN", "NOT_FOUND", "INVALID_INPUT", "STATE_CONFLICT", "RULE_VIOLATION", "UNIMPLEMENTED", "MISSING_PARAM", "SYSTEM"]);
const PREFIX_MAP: Record<string, string> = { OK: "ok", WARNING: "warning", NEED_INPUT: "need_input", PARTIAL: "partial" };

interface ToolDefs {
  tools?: Array<{ name?: string; action_enum?: string[] }>;
  surface_names?: { tools?: string[] };
}

function loadTools(): { names: Set<string>; actions: Map<string, Set<string>> } {
  const defs = JSON.parse(readFileSync(DEFS_PATH, "utf-8")) as ToolDefs;
  const actions = new Map<string, Set<string>>();
  for (const tool of defs.tools ?? []) {
    if (typeof tool.name === "string") actions.set(tool.name, new Set(tool.action_enum ?? []));
  }
  const names = new Set<string>((defs.surface_names?.tools ?? []).filter((name): name is string => typeof name === "string"));
  for (const name of actions.keys()) names.add(name);
  return { names, actions };
}

function parseInput(raw: unknown): Record<string, any> | null {
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }
  return raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, any>) : null;
}

function classifyPrefix(output: string): string {
  const first = output.trimStart().split("\n")[0] ?? "";
  const match = first.match(/^\[(OK|ERROR|WARNING|NEED_INPUT|PARTIAL)\]/);
  return match ? match[1]! : "unknown";
}

function classifyError(prefixToken: string, output: string): string {
  if (prefixToken === "ERROR") {
    const first = output.trimStart().split("\n")[0] ?? "";
    const tokens = [...first.matchAll(/\[([A-Z_]+)\]/g)].map((match) => match[1]!);
    const second = tokens[1];
    return second && ERROR_CLASSES.has(second) ? second : "unknown";
  }
  return PREFIX_MAP[prefixToken] ?? "unknown";
}

function nearestRank(sorted: number[], p: number): number | null {
  if (sorted.length === 0) return null;
  const rank = Math.min(sorted.length, Math.max(1, Math.ceil((p / 100) * sorted.length)));
  return sorted[rank - 1]!;
}

interface AuditRow {
  session: string;
  tool: string;
  action: string;
  prefix: string;
  error_class: string;
  is_empty: boolean;
  latency_ms: number | null;
  is_repeat: boolean;
  truncated: boolean;
}

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  handleHelp(argv, USAGE);
  rejectUnknown(argv, new Set(["--db", "--days", "--tool", "--json", "--help", "-h"]), USAGE, new Set(["--db", "--days", "--tool"]));
  const dbPath = parseValueFlag(argv, "--db") ?? DEFAULT_DB;
  const daysRaw = parseValueFlag(argv, "--days");
  const days = daysRaw === null ? 45 : Number(daysRaw);
  if (!Number.isFinite(days) || days < 0) {
    console.error("audit-session-logs: --days must be a non-negative number");
    process.exit(1);
  }
  const toolFilter = parseValueFlag(argv, "--tool");
  const json = parseFlag(argv, "--json");
  if (!existsSync(dbPath)) {
    console.error(`audit-session-logs: database not found: ${dbPath}`);
    process.exit(1);
  }

  let DatabaseSync: any;
  try {
    ({ DatabaseSync } = await import("node:sqlite"));
  } catch (error) {
    console.error(`audit-session-logs: node:sqlite unavailable: ${(error as Error).message}`);
    process.exit(2);
  }
  let db: any;
  try {
    db = new DatabaseSync(dbPath, { readOnly: true });
  } catch (error) {
    console.error(`audit-session-logs: unreadable database: ${(error as Error).message}`);
    process.exit(1);
  }

  try {
    const { names, actions } = loadTools();
    const anchorRow = db.prepare("SELECT MAX(time_created) AS anchor FROM part").get() as { anchor?: number | null } | undefined;
    const anchor = anchorRow?.anchor ?? null;
    const selected: Array<{ session_id: string; time_created: number; data: any }> = [];
    if (anchor !== null) {
      const cutoff = anchor - days * 86400000;
      const rows = db.prepare(
        "SELECT session_id, time_created, data FROM part WHERE json_extract(data, '$.type') = 'tool' AND time_created >= ? ORDER BY session_id ASC, time_created ASC, rowid ASC",
      ).all(cutoff) as Array<{ session_id: string; time_created: number; data: string }>;
      for (const row of rows) {
        let data: any;
        try {
          data = JSON.parse(row.data);
        } catch {
          continue;
        }
        const tool = String(data?.tool ?? "");
        if (!names.has(tool)) continue;
        if (toolFilter && tool !== toolFilter) continue;
        selected.push({ session_id: String(row.session_id ?? ""), time_created: Number(row.time_created ?? 0), data });
      }
    }

    const rows: AuditRow[] = [];
    const sessions: Record<string, { calls: number; errors: number; empty: number; repeats: number; truncations: number }> = {};
    const latencies: number[] = [];
    const lastBySession = new Map<string, { tool: string; action: string }>();
    for (const item of selected) {
      const data = item.data;
      const tool = String(data.tool ?? "");
      const state = data.state && typeof data.state === "object" ? data.state : {};
      const input = parseInput(state.input);
      const rawAction = input && typeof input.action === "string" ? input.action : null;
      const action = rawAction && actions.get(tool)?.has(rawAction) ? rawAction : "unknown";
      const output = typeof state.output === "string" ? state.output : "";
      const prefixToken = classifyPrefix(output);
      const prefix = prefixToken === "unknown" ? "unknown" : `[${prefixToken}]`;
      const firstLine = output.trimStart().split("\n")[0] ?? "";
      const is_empty = output.includes("no_results_reason") || /^(?:\[OK\])?\s*(?:No |None|Nothing|0 )/i.test(firstLine);
      const start = state.time && typeof state.time === "object" ? state.time.start : undefined;
      const end = state.time && typeof state.time === "object" ? state.time.end : undefined;
      const latency_ms = typeof start === "number" && typeof end === "number" ? Math.round(end - start) : null;
      if (latency_ms !== null) latencies.push(latency_ms);
      const truncated = output.includes("output://") || output.includes("[truncated]");
      const session = createHash("sha256").update(item.session_id).digest("hex").slice(0, 8);
      const previous = lastBySession.get(item.session_id);
      const is_repeat = Boolean(previous && previous.tool === tool && previous.action === action);
      lastBySession.set(item.session_id, { tool, action });
      const row: AuditRow = {
        session,
        tool,
        action,
        prefix,
        error_class: classifyError(prefixToken, output),
        is_empty,
        latency_ms,
        is_repeat,
        truncated,
      };
      rows.push(row);
      const counters = sessions[session] ?? { calls: 0, errors: 0, empty: 0, repeats: 0, truncations: 0 };
      counters.calls += 1;
      if (prefix === "[ERROR]") counters.errors += 1;
      if (is_empty) counters.empty += 1;
      if (is_repeat) counters.repeats += 1;
      if (truncated) counters.truncations += 1;
      sessions[session] = counters;
    }
    const sortedSessions = Object.fromEntries(Object.keys(sessions).sort().map((key) => [key, sessions[key]!]));
    const sortedLatencies = [...latencies].sort((a, b) => a - b);
    const report = {
      rows,
      sessions: sortedSessions,
      percentiles: { p50: nearestRank(sortedLatencies, 50), p95: nearestRank(sortedLatencies, 95) },
    };

    if (json) {
      console.log(JSON.stringify(report, null, 2));
      return;
    }
    for (const [session, counters] of Object.entries(sortedSessions)) {
      console.log(`session ${session} calls=${counters.calls} errors=${counters.errors} empty=${counters.empty} repeats=${counters.repeats} truncations=${counters.truncations}`);
    }
    console.log(`latency p50=${report.percentiles.p50 ?? "null"} p95=${report.percentiles.p95 ?? "null"}`);
    for (const row of rows) {
      console.log(
        `${row.session} ${row.tool} ${row.action} ${row.prefix} ${row.error_class} ${row.is_empty} ${row.latency_ms ?? "null"} ${row.is_repeat} ${row.truncated}`,
      );
    }
  } finally {
    db.close();
  }
}

try {
  await main();
} catch (error) {
  console.error(`audit-session-logs: fatal: ${(error as Error).message}`);
  process.exit(2);
}
