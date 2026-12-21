#!/usr/bin/env npx tsx
/**
 * test-session-audit.ts — self-tests for the read-only session-log audit. [gate]
 *
 * Builds a temporary SQLite fixture with sentinel strings in raw arguments,
 * output, prompts, paths, and URLs; asserts exact derived counts/schema, and
 * that no sentinel text reaches the JSON or text report.
 *
 * Exit codes: 0 = pass, 1 = failure, 2 = fatal.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

const ROOT = join(import.meta.dirname, "..");
const SCRIPT = join(ROOT, "holonovel", "scripts", "audit-session-logs.ts");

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

function run(args: string[]): { status: number; out: string } {
  const result = spawnSync("npx", ["tsx", SCRIPT, ...args], { cwd: ROOT, encoding: "utf-8", timeout: 60_000 });
  return { status: result.status ?? -1, out: `${result.stdout ?? ""}${result.stderr ?? ""}` };
}

const dir = mkdtempSync(join(tmpdir(), "session-audit-"));
const dbPath = join(dir, "opencode.db");
const missingPath = join(dir, "missing.db");
try {
  const db = new DatabaseSync(dbPath);
  db.exec("CREATE TABLE part (id TEXT, message_id TEXT, session_id TEXT, time_created INTEGER, time_updated INTEGER, data TEXT)");
  const anchor = 1_800_000_000_000;
  const insert = db.prepare("INSERT INTO part (id, message_id, session_id, time_created, time_updated, data) VALUES (?, ?, ?, ?, ?, ?)");
  const row = (id: string, session: string, time: number, data: any): void => {
    insert.run(id, `m-${id}`, session, time, time, JSON.stringify(data));
  };
  row("old", "sess-a", anchor - 46 * 86400000, {
    type: "tool", tool: "manage_novel", state: { input: JSON.stringify({ action: "list", secret: "SENTINEL_ARG" }), output: "[OK] No old", time: { start: 1, end: 2 } },
  });
  row("a1", "sess-a", anchor - 3000, {
    type: "tool", tool: "manage_novel", state: { input: JSON.stringify({ action: "list", secret: "SENTINEL_ARG" }), output: "[OK] No Novels found.\nSENTINEL_OUTPUT", time: { start: 1000, end: 1120 } },
  });
  row("a2", "sess-a", anchor - 2000, {
    type: "tool", tool: "manage_novel", state: { input: { action: "list" }, output: "[OK] Listed.\nSENTINEL_PATH /tmp/SENTINEL", time: { start: 200, end: 280 } },
  });
  row("b1", "sess-b", anchor - 1500, {
    type: "tool", tool: "manage_ruleset", state: { input: JSON.stringify({ action: "search", query: "SENTINEL_QUERY" }), output: "[ERROR] [NOT_FOUND] nothing SENTINEL_OUT\nhttps://SENTINEL_URL.example/private", time: { start: 100, end: 350 } },
  });
  row("b2", "sess-b", anchor - 1000, {
    type: "tool", tool: "manage_note", state: { input: JSON.stringify({ action: "bogus_ACTION", key: "SENTINEL_KEY" }), output: "[OK] output://SENTINEL_URL [truncated] SENTINEL_PATH" },
  });
  row("b3", "sess-b", anchor - 900, {
    type: "tool", tool: "other_tool", state: { input: "{}", output: "SENTINEL_OTHER" },
  });
  row("p1", "sess-a", anchor - 800, {
    type: "text", tool: "manage_novel", text: "SENTINEL_PROMPT", state: { output: "SENTINEL_PROMPT" },
  });
  db.close();

  const hashA = createHash("sha256").update("sess-a").digest("hex").slice(0, 8);
  const hashB = createHash("sha256").update("sess-b").digest("hex").slice(0, 8);

  test("the JSON report has exact counts, schema fields, and no sentinel text", () => {
    const result = run(["--db", dbPath, "--json"]);
    assert.equal(result.status, 0, `exit ${result.status}: ${result.out.slice(0, 300)}`);
    for (const sentinel of ["SENTINEL_ARG", "SENTINEL_OUTPUT", "SENTINEL_QUERY", "SENTINEL_OUT", "SENTINEL_URL", "SENTINEL_PATH", "SENTINEL_KEY", "SENTINEL_PROMPT", "SENTINEL_OTHER"]) {
      assert.ok(!result.out.includes(sentinel), `leaked ${sentinel}`);
    }
    const report = JSON.parse(result.out);
    assert.deepEqual(Object.keys(report).sort(), ["percentiles", "rows", "sessions"]);
    assert.equal(report.rows.length, 4);
    const rowKeys = ["action", "error_class", "is_empty", "is_repeat", "latency_ms", "prefix", "session", "tool", "truncated"];
    for (const row of report.rows) assert.deepEqual(Object.keys(row).sort(), rowKeys);
    assert.deepEqual(report.percentiles, { p50: 120, p95: 250 });
    assert.deepEqual(report.sessions[hashA], { calls: 2, errors: 0, empty: 1, repeats: 1, truncations: 0 });
    assert.deepEqual(report.sessions[hashB], { calls: 2, errors: 1, empty: 0, repeats: 0, truncations: 1 });
    assert.equal(report.rows[0].tool, "manage_novel");
    assert.equal(report.rows[0].action, "list");
    assert.equal(report.rows[0].prefix, "[OK]");
    assert.equal(report.rows[0].error_class, "ok");
    assert.equal(report.rows[0].is_empty, true);
    assert.equal(report.rows[0].latency_ms, 120);
    assert.equal(report.rows[0].is_repeat, false);
    assert.equal(report.rows[1].is_repeat, true);
    assert.equal(report.rows[2].error_class, "NOT_FOUND");
    assert.equal(report.rows[3].action, "unknown");
    assert.equal(report.rows[3].latency_ms, null);
    assert.equal(report.rows[3].truncated, true);
  });

  test("the text report matches the fixed line format and leaks nothing", () => {
    const result = run(["--db", dbPath, "--days", "45"]);
    assert.equal(result.status, 0, `exit ${result.status}: ${result.out.slice(0, 300)}`);
    for (const sentinel of ["SENTINEL_ARG", "SENTINEL_OUTPUT", "SENTINEL_QUERY", "SENTINEL_OUT", "SENTINEL_URL", "SENTINEL_PATH", "SENTINEL_KEY", "SENTINEL_PROMPT"]) {
      assert.ok(!result.out.includes(sentinel), `leaked ${sentinel}`);
    }
    assert.match(result.out, new RegExp(`session ${hashA} calls=2 errors=0 empty=1 repeats=1 truncations=0`));
    assert.match(result.out, new RegExp(`session ${hashB} calls=2 errors=1 empty=0 repeats=0 truncations=1`));
    assert.match(result.out, /latency p50=120 p95=250/);
  });

  test("a missing database or unknown flag exits 1 and creates no file", () => {
    const missing = run(["--db", missingPath, "--json"]);
    assert.equal(missing.status, 1);
    assert.ok(!existsSync(missingPath), "missing database path was created");
    const unknown = run(["--db", dbPath, "--bogus"]);
    assert.equal(unknown.status, 1);
  });
} finally {
  rmSync(dir, { recursive: true, force: true });
}

console.log(`${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
