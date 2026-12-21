#!/usr/bin/env npx tsx
/**
 * benchmark-host.ts — measure the reference host and refresh the performance
 * record (REQ-586 / T686). [build tool]
 *
 * Boots one reference host with a temporary data directory, measures cold
 * start to the health response and the mean of five search calls, and either
 * prints the measurement or writes spec/audit/performance-record.json.
 *
 * Usage: npx tsx scripts/benchmark-host.ts [--update] [--dry-run] [--date <YYYY-MM-DD>]
 *          [--reason <text>] [--install-dir <dir>] [--json] [--help]
 * Exit codes: 0 = report/update ok, 1 = bad input or ruleset error, 2 = fatal.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { performance } from "node:perf_hooks";
import { handleHelp, parseFlag, parseValueFlag, rejectUnknown } from "./lib/args.js";
import { hashFile } from "./lib/hash.js";

const ROOT = join(import.meta.dirname, "..");
const SERVER_SCRIPT = join(ROOT, "holonovel", "src", "index.ts");
const RECORD_PATH = join(ROOT, "spec", "audit", "performance-record.json");
const SPEC_PATH = join(ROOT, "holonovel.md");
const DEFS_PATH = join(ROOT, "holonovel", "tool-definitions.json");
const EMPTY_SHA256 = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";
const QUERIES = ["attack", "damage", "condition", "movement", "equipment"];
const TERM_KEYS = [
  "conversion_fidelity",
  "extraction_completeness",
  "tool_selection_coverage",
  "mean_calls_per_intent",
  "catalog_tokens",
  "tools_list_bytes",
  "prompt_tokens",
  "cold_start_ms",
  "query_latency_ms",
];

const USAGE = `Usage: npx tsx scripts/benchmark-host.ts [--update] [--dry-run] [--date <YYYY-MM-DD>]
         [--reason <text>] [--install-dir <dir>] [--json] [--help]

  --update             Write the performance record (requires --date and --reason)
  --dry-run            Print the planned record without writing
  --date <YYYY-MM-DD>  Measurement date recorded with --update
  --reason <text>      Reason recorded with --update
  --install-dir <dir>  Measure with the lexicographically first ruleset package
  --json               Emit JSON instead of text lines
  --help               Show this message.
`;

let msgId = 0;
const pending = new Map<number, { resolve: (m: any) => void; reject: (e: Error) => void }>();
let buffer = "";
let stderrTail = "";

function attach(proc: ChildProcess): void {
  buffer = "";
  stderrTail = "";
  proc.stdout!.on("data", (data: Buffer) => {
    buffer += data.toString();
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.trim()) continue;
      let message: any;
      try {
        message = JSON.parse(line);
      } catch {
        // Non-JSON diagnostic output on stdout is ignored; MCP frames are JSON.
        continue;
      }
      if (message.id !== undefined && pending.has(message.id)) {
        pending.get(message.id)!.resolve(message);
        pending.delete(message.id);
      }
    }
  });
  proc.stderr!.on("data", (data: Buffer) => {
    stderrTail = (stderrTail + data.toString()).slice(-8000);
  });
  proc.on("exit", (code, signal) => {
    const error = new Error(`server exited (${code ?? signal}) before responding; stderr: ${stderrTail.slice(-500)}`);
    for (const entry of pending.values()) entry.reject(error);
    pending.clear();
  });
  proc.on("error", (error) => {
    for (const entry of pending.values()) entry.reject(error);
    pending.clear();
  });
}

function send(proc: ChildProcess, message: Record<string, unknown>, timeoutMs = 120000): Promise<any> {
  return new Promise((resolvePromise, reject) => {
    const id = ++msgId;
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`MCP request timed out after ${timeoutMs}ms; stderr: ${stderrTail.slice(-500)}`));
    }, timeoutMs);
    pending.set(id, {
      resolve: (response: any) => {
        clearTimeout(timer);
        resolvePromise(response);
      },
      reject: (error: Error) => {
        clearTimeout(timer);
        reject(error);
      },
    });
    proc.stdin!.write(`${JSON.stringify({ ...message, id, jsonrpc: "2.0" })}\n`);
  });
}

function sortDeep(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortDeep);
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      out[key] = sortDeep((value as Record<string, unknown>)[key]);
    }
    return out;
  }
  return value;
}

interface RulesetChoice {
  scope: "ruleset-free" | "package";
  slug: string | null;
  installDir: string | null;
  contentHash: string;
}

function chooseRuleset(installDirFlag: string | null, existing: Record<string, any> | null): RulesetChoice {
  if (!installDirFlag) {
    if (existing?.measurement?.ruleset_scope === "package") {
      const recorded = existing.measurement.install_dir ?? "<dir>";
      console.error(`benchmark-host: existing record is package-scoped; pass --install-dir ${recorded}`);
      process.exit(1);
    }
    return { scope: "ruleset-free", slug: null, installDir: null, contentHash: EMPTY_SHA256 };
  }
  const dir = resolve(process.cwd(), installDirFlag);
  if (!existsSync(dir)) {
    console.error(`benchmark-host: install directory not found: ${dir}`);
    process.exit(1);
  }
  const candidates = readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(dir, entry.name, "manifest.json")))
    .map((entry) => entry.name)
    .sort();
  if (candidates.length === 0) {
    console.error(`benchmark-host: no immediate subdirectory with manifest.json under ${dir}`);
    process.exit(1);
  }
  const slug = candidates[0]!;
  let manifest: Record<string, any>;
  try {
    manifest = JSON.parse(readFileSync(join(dir, slug, "manifest.json"), "utf-8"));
  } catch (error) {
    console.error(`benchmark-host: unreadable manifest for ${slug}: ${(error as Error).message}`);
    process.exit(1);
  }
  if (typeof manifest.content_hash !== "string" || manifest.content_hash.length === 0) {
    console.error(`benchmark-host: manifest for ${slug} has no content_hash`);
    process.exit(1);
  }
  return { scope: "package", slug, installDir: dir, contentHash: manifest.content_hash };
}

async function measure(ruleset: RulesetChoice): Promise<{
  cold_start_ms: number;
  query_latency_ms: number;
  tools_list_bytes: number;
  catalog_tokens: number;
  measurement_scope: "ruleset-free" | "package";
  measurement_slug: string | null;
}> {
  const defs = JSON.parse(readFileSync(DEFS_PATH, "utf-8")) as Record<string, any>;
  const toolsBytes = defs.tools_list_bytes;
  const catalogTokens = defs.surface_footprint?.profiles?.full?.tokens;
  if (typeof toolsBytes !== "number" || typeof catalogTokens !== "number") {
    throw new Error("tool-definitions.json is missing tools_list_bytes or surface_footprint.profiles.full.tokens");
  }
  const dataDir = mkdtempSync(join(tmpdir(), "benchmark-host-"));
  const env: NodeJS.ProcessEnv = { ...process.env, TTRPG_DATA_DIR: dataDir };
  if (ruleset.scope === "package" && ruleset.installDir && ruleset.slug) {
    env.TTRPG_RULESET_DIRS = ruleset.installDir;
    env.TTRPG_RULESETS = ruleset.slug;
  }
  let proc: ChildProcess | null = null;
  try {
    const startedAt = performance.now();
    proc = spawn("npx", ["tsx", SERVER_SCRIPT], {
      cwd: join(ROOT, "holonovel"),
      env,
      stdio: ["pipe", "pipe", "pipe"],
    });
    attach(proc);
    await send(proc, {
      method: "initialize",
      params: {
        protocolVersion: "2024-11-05",
        capabilities: {},
        clientInfo: { name: "benchmark-host", version: "1" },
      },
    });
    proc.stdin!.write(`${JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" })}\n`);
    await send(proc, {
      method: "tools/call",
      params: { name: "manage_diagnostics", arguments: { action: "health" } },
    });
    const coldStartMs = Math.round(performance.now() - startedAt);

    let total = 0;
    for (const query of QUERIES) {
      const queryStart = performance.now();
      await send(proc, {
        method: "tools/call",
        params: { name: "manage_ruleset", arguments: { action: "search", query } },
      });
      total += performance.now() - queryStart;
    }
    const queryLatencyMs = Math.round(total / QUERIES.length);
    return {
      cold_start_ms: coldStartMs,
      query_latency_ms: queryLatencyMs,
      tools_list_bytes: toolsBytes,
      catalog_tokens: catalogTokens,
      measurement_scope: ruleset.scope,
      measurement_slug: ruleset.slug,
    };
  } finally {
    if (proc) {
      try {
        proc.kill("SIGKILL");
      } catch {
        // Already exited; a double kill is a no-op.
      }
    }
    rmSync(dataDir, { recursive: true, force: true });
  }
}

function printPlain(report: Record<string, unknown>): void {
  console.log(`measurement_scope: ${String(report.measurement_scope)}`);
  console.log(`measurement_slug: ${report.measurement_slug === null ? "null" : String(report.measurement_slug)}`);
  console.log(`cold_start_ms: ${String(report.cold_start_ms)}`);
  console.log(`query_latency_ms: ${String(report.query_latency_ms)}`);
  console.log(`tools_list_bytes: ${String(report.tools_list_bytes)}`);
  console.log(`catalog_tokens: ${String(report.catalog_tokens)}`);
}

function printRecordText(record: Record<string, any>): void {
  console.log(`measured_at: ${String(record.measured_at)}`);
  console.log(`reason: ${String(record.reason)}`);
  console.log(`measurement_scope: ${String(record.measurement.ruleset_scope)}`);
  console.log(`measurement_slug: ${record.measurement.slug === null ? "null" : String(record.measurement.slug)}`);
  for (const key of TERM_KEYS) {
    const value = record.terms[key];
    console.log(`${key}: ${value !== null && typeof value === "object" ? JSON.stringify(value) : String(value)}`);
  }
}

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  handleHelp(argv, USAGE);
  rejectUnknown(
    argv,
    new Set(["--update", "--dry-run", "--date", "--reason", "--install-dir", "--json", "--help", "-h"]),
    USAGE,
    new Set(["--date", "--reason", "--install-dir"]),
  );
  const update = parseFlag(argv, "--update");
  const dryRun = parseFlag(argv, "--dry-run");
  const asJson = parseFlag(argv, "--json");
  const date = parseValueFlag(argv, "--date");
  const reason = parseValueFlag(argv, "--reason");
  const installDirFlag = parseValueFlag(argv, "--install-dir");

  if (update) {
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      console.error("benchmark-host: --update requires --date <YYYY-MM-DD>");
      process.exit(1);
    }
    if (!reason || reason.trim() === "") {
      console.error("benchmark-host: --update requires --reason <text>");
      process.exit(1);
    }
  }

  let existing: Record<string, any> | null = null;
  if (existsSync(RECORD_PATH)) {
    try {
      existing = JSON.parse(readFileSync(RECORD_PATH, "utf-8"));
    } catch (error) {
      console.error(`benchmark-host: unreadable existing record: ${(error as Error).message}`);
      process.exit(2);
    }
  }

  const ruleset = chooseRuleset(installDirFlag, existing);
  const report = await measure(ruleset);
  const writeMode = update && !dryRun;

  if (!update) {
    if (asJson) {
      console.log(JSON.stringify(sortDeep(report), null, 2));
    } else {
      printPlain(report);
    }
    return;
  }

  if (!existing) {
    console.error(`benchmark-host: existing record not found: ${RECORD_PATH}`);
    process.exit(1);
  }
  const planned = sortDeep({
    ...existing,
    schema_version: existing.schema_version ?? 1,
    scope: existing.scope ?? "reference-host",
    measured_at: date,
    environment: `Linux ${process.arch}; Node ${process.version}; ${
      ruleset.scope === "package" ? `ruleset package ${ruleset.slug}` : "ruleset-free"
    } measurement; default surface ${report.tools_list_bytes} bytes / ${report.catalog_tokens} tokens`,
    spec_hash: hashFile(SPEC_PATH),
    ruleset_content_hash: ruleset.contentHash,
    hash_method: `spec_hash is the SHA-256 of the assembled holonovel.md (host SPEC_HASH); ruleset_content_hash is ${
      ruleset.scope === "package" ? "the package content hash" : "the SHA-256 of the empty string (ruleset-free)"
    }`,
    terms: {
      conversion_fidelity: existing.terms?.conversion_fidelity,
      extraction_completeness: existing.terms?.extraction_completeness,
      tool_selection_coverage: existing.terms?.tool_selection_coverage,
      mean_calls_per_intent: existing.terms?.mean_calls_per_intent,
      catalog_tokens: report.catalog_tokens,
      tools_list_bytes: report.tools_list_bytes,
      prompt_tokens: existing.terms?.prompt_tokens,
      cold_start_ms: report.cold_start_ms,
      query_latency_ms: report.query_latency_ms,
    },
    measurement: {
      ruleset_scope: ruleset.scope,
      slug: ruleset.slug,
      install_dir: ruleset.installDir,
    },
    reason,
  }) as Record<string, any>;

  if (writeMode) {
    writeFileSync(RECORD_PATH, `${JSON.stringify(planned, null, 2)}\n`);
  }
  if (asJson) {
    console.log(JSON.stringify(planned, null, 2));
  } else {
    printRecordText(planned);
  }
}

try {
  await main();
} catch (error) {
  console.error(`benchmark-host: fatal: ${(error as Error).message}`);
  process.exit(2);
}
