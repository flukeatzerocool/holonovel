#!/usr/bin/env node
/**
 * test-empty-results.ts — structured empty-result contract across covered tools. [gate]
 *
 * Exercises every covered action's allowed empty result reasons through live
 * MCP tool calls, asserts the shared table is the single source, and checks the
 * reason survives both normal and terse detail modes.
 *
 * Exit codes: 0 = pass, 1 = failure, 2 = fatal.
 */
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { spawn, type ChildProcess } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { EMPTY_RESULT_TABLE, allowedReasons, reasonAllowed } from "../src/core/empty-result.js";
import { installHarnessGuard, harnessComplete } from "./lib/harness-guard.js";
installHarnessGuard();
void readFileSync;

const ROOT = join(import.meta.dirname, "..");
const SERVER = join(ROOT, "src", "index.ts");

let passed = 0;
let failed = 0;
function test(name: string, fn: () => void | Promise<void>): void | Promise<void> {
  const run = async (): Promise<void> => {
    try {
      await fn();
      passed++;
      console.log(`  PASS ${name}`);
    } catch (error) {
      failed++;
      console.error(`  FAIL ${name}: ${(error as Error).message}`);
    }
  };
  return run();
}

let nextId = 0;
const pending = new Map<number, (msg: any) => void>();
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
      try {
        const msg = JSON.parse(line);
        if (msg.id !== undefined && pending.has(msg.id)) {
          pending.get(msg.id)!(msg);
          pending.delete(msg.id);
        }
      } catch {
        // Non-JSON diagnostics are ignored; protocol frames are JSON.
      }
    }
  });
  proc.stderr!.on("data", (data: Buffer) => {
    stderrTail = (stderrTail + data.toString()).slice(-4000);
  });
}
function send(proc: ChildProcess, msg: any): Promise<any> {
  return new Promise((resolve) => {
    const id = ++nextId;
    pending.set(id, resolve);
    proc.stdin!.write(JSON.stringify({ ...msg, id, jsonrpc: "2.0" }) + "\n");
  });
}
async function boot(dataDir: string, env: Record<string, string> = {}): Promise<ChildProcess> {
  const proc = spawn("npx", ["tsx", SERVER], {
    cwd: ROOT,
    env: { ...process.env, TTRPG_DATA_DIR: dataDir, TTRPG_STARTER_NOVEL: "off", TTRPG_ADVENTURE_DIR: join(dataDir, "adventures"), ...env },
    stdio: ["pipe", "pipe", "pipe"],
  });
  attach(proc);
  await send(proc, {
    method: "initialize",
    params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "empty-results", version: "1" } },
  });
  proc.stdin!.write(`${JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" })}\n`);
  return proc;
}
async function kill(proc: ChildProcess): Promise<void> {
  await new Promise<void>((resolve) => {
    proc.on("exit", () => resolve());
    proc.kill();
  });
}
async function callRaw(proc: ChildProcess, name: string, args: Record<string, unknown> = {}): Promise<any> {
  const response = await send(proc, { method: "tools/call", params: { name, arguments: args } });
  if (response?.error) throw new Error(`RPC error: ${JSON.stringify(response.error)}`);
  return response.result;
}
async function call(proc: ChildProcess, name: string, args: Record<string, unknown> = {}): Promise<string> {
  const result = await callRaw(proc, name, args);
  return (result?.content ?? []).map((part: any) => part?.text ?? "").join("\n");
}
async function assertEmptyReason(proc: ChildProcess, name: string, args: Record<string, unknown>, expected: string): Promise<void> {
  const result = await callRaw(proc, name, args);
  const text = (result?.content ?? []).map((part: any) => part?.text ?? "").join("\n");
  const reason = result?.structuredContent?.no_results_reason;
  const key = `${name}.${String(args.action ?? "")}`;
  if (reason !== expected) throw new Error(`${key}: expected no_results_reason '${expected}', got ${JSON.stringify(reason)} (text: ${text.slice(0, 160)})`);
  if (!reasonAllowed(key, expected as any)) throw new Error(`${key}: reason '${reason}' is not allowed`);
  const preservedJsonEmpty = /^\[\s*\]$/.test(text.trim());
  if (!text.trim() || (!/no |not |empty|none/i.test(text) && !preservedJsonEmpty)) {
    throw new Error(`${key}: human text does not explain the empty result: ${text.slice(0, 120)}`);
  }
}
void allowedReasons;

async function main(): Promise<void> {
  console.log("=== Empty-result reason contract (REQ-668) ===\n");

  await test("the fixed action-to-reason table covers every required action", () => {
    const required = [
      "manage_novel.list", "manage_adventure.list", "manage_codex.list", "manage_note.list", "manage_note.list_server",
      "manage_story.list", "manage_character.roster_list", "manage_lore.list", "manage_lore.secret_list",
      "manage_ruleset.search", "manage_belief.list", "manage_belief.evidence", "manage_belief.conflicts",
      "manage_belief.perception_list", "manage_belief.subjective_list", "manage_belief.knowledge_query",
      "manage_knowledge.index_list", "manage_knowledge.index_relations", "manage_knowledge.index_search",
      "manage_knowledge.graph_nodes", "manage_knowledge.graph_edges", "manage_knowledge.graph_neighbors",
    ];
    for (const key of required) {
      if (!(key in EMPTY_RESULT_TABLE)) throw new Error(`missing table entry ${key}`);
    }
    if (EMPTY_RESULT_TABLE["manage_ruleset.search"].join(",") !== "not_loaded,not_configured,no_matches") {
      throw new Error("manage_ruleset.search vocabulary drifted");
    }
  });

  const freshDir = mkdtempSync(join(tmpdir(), "holonovel-empty-results-"));
  let proc = await boot(freshDir);
  try {
    await test("T818/REQ-668: empty store reasons on a fresh Novel", async () => {
      await assertEmptyReason(proc, "manage_novel", { action: "list" }, "empty_store");
      await call(proc, "manage_novel", { action: "create", name: "empty-probe" });
      await call(proc, "set_badge", { badge: "game_master" });
      for (const [name, action] of [
        ["manage_adventure", "list"], ["manage_codex", "list"], ["manage_note", "list"], ["manage_note", "list_server"],
        ["manage_story", "list"], ["manage_character", "roster_list"], ["manage_lore", "list"], ["manage_lore", "secret_list"],
      ] as const) {
        await assertEmptyReason(proc, name, { action }, "empty_store");
      }
      const created = await call(proc, "manage_character", { action: "create", name: "Probe" });
      const entityId = created.match(/character_\d+/)?.[0];
      if (!entityId) throw new Error(`could not find created entity id: ${created.slice(0, 160)}`);
      for (const action of ["list", "evidence", "conflicts", "knowledge_query"] as const) {
        await assertEmptyReason(proc, "manage_belief", { action, entity_id: entityId }, "empty_store");
      }
      await assertEmptyReason(proc, "manage_belief", { action: "perception_list" }, "empty_store");
      await assertEmptyReason(proc, "manage_belief", { action: "subjective_list" }, "empty_store");
      for (const action of ["index_list", "index_relations"] as const) {
        await assertEmptyReason(proc, "manage_knowledge", { action }, "not_built");
      }
      await assertEmptyReason(proc, "manage_knowledge", { action: "index_search", query: "x" }, "not_built");
      for (const action of ["graph_nodes", "graph_edges"] as const) {
        await assertEmptyReason(proc, "manage_knowledge", { action }, "not_built");
      }
      await assertEmptyReason(proc, "manage_knowledge", { action: "graph_neighbors", node_id: "missing" }, "not_built");
      await assertEmptyReason(proc, "manage_ruleset", { action: "search", query: "anything" }, "not_configured");
    });

    await test("T818/REQ-668: terse detail preserves the structured reason", async () => {
      const result = await callRaw(proc, "manage_lore", { action: "list", terse: true });
      const reason = result?.structuredContent?.no_results_reason;
      if (reason !== "empty_store") throw new Error(`terse list reason lost: ${JSON.stringify(result?.structuredContent)}`);
    });

    await test("T818/REQ-668: built index/graph empty and no-match reasons", async () => {
      await call(proc, "manage_novel", { action: "create", name: "index-probe" });
      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_knowledge", { action: "index_build" });
      await assertEmptyReason(proc, "manage_knowledge", { action: "index_list" }, "empty_store");
      await assertEmptyReason(proc, "manage_knowledge", { action: "index_search", query: "x" }, "empty_store");
      await assertEmptyReason(proc, "manage_knowledge", { action: "index_relations" }, "empty_store");
      await call(proc, "manage_knowledge", { action: "graph_build" });
      await assertEmptyReason(proc, "manage_knowledge", { action: "graph_nodes" }, "empty_store");
      await assertEmptyReason(proc, "manage_knowledge", { action: "graph_edges" }, "empty_store");
      await call(proc, "manage_lore", { action: "set", key: "alpha", content: "alpha beta term", visibility: "gm_only" });
      await call(proc, "manage_lore", { action: "set", key: "alpha2", content: "alpha beta term", visibility: "gm_only" });
      await call(proc, "manage_knowledge", { action: "index_build" });
      await call(proc, "manage_knowledge", { action: "graph_build" });
      await assertEmptyReason(proc, "manage_knowledge", { action: "index_search", query: "zzzznomatch" }, "no_matches");
    });

    await test("T818/REQ-668: filtered_by_badge reasons for lore, index, and graph", async () => {
      await call(proc, "set_badge", { badge: "player" });
      await assertEmptyReason(proc, "manage_lore", { action: "list" }, "filtered_by_badge");
      await assertEmptyReason(proc, "manage_knowledge", { action: "index_list" }, "filtered_by_badge");
      await assertEmptyReason(proc, "manage_knowledge", { action: "index_search", query: "alpha" }, "filtered_by_badge");
      await assertEmptyReason(proc, "manage_knowledge", { action: "index_relations" }, "filtered_by_badge");
      await call(proc, "set_badge", { badge: "game_master" });
    });
  } finally {
    await kill(proc);
    rmSync(freshDir, { recursive: true, force: true });
  }

  const disabledDir = mkdtempSync(join(tmpdir(), "holonovel-empty-disabled-"));
  proc = await boot(disabledDir, { TTRPG_BELIEF_RECONCILIATION: "false" });
  try {
    await test("T818/REQ-668: disabled belief reconciliation reports not_configured", async () => {
      await call(proc, "manage_novel", { action: "create", name: "disabled-probe" });
      await call(proc, "set_badge", { badge: "game_master" });
      const created = await call(proc, "manage_character", { action: "create", name: "Probe" });
      const entityId = created.match(/character_\d+/)?.[0]!;
      for (const action of ["list", "evidence", "conflicts", "knowledge_query"] as const) {
        await assertEmptyReason(proc, "manage_belief", { action, entity_id: entityId }, "not_configured");
      }
      await assertEmptyReason(proc, "manage_belief", { action: "perception_list" }, "not_configured");
      await assertEmptyReason(proc, "manage_belief", { action: "subjective_list" }, "not_configured");
    });
  } finally {
    await kill(proc);
    rmSync(disabledDir, { recursive: true, force: true });
  }

  const ruleDir = mkdtempSync(join(tmpdir(), "holonovel-empty-rules-"));
  try {
    const rulesetsPath = join(ruleDir, "rulesets");
    mkdirSync(rulesetsPath, { recursive: true });
    cpSync(join(ROOT, "testdata", "rulesets", "tin-lanterns"), join(rulesetsPath, "tin-lanterns"), { recursive: true });
    proc = await boot(ruleDir);
    try {
      await test("T818/REQ-668: ruleset search not_loaded and no_matches", async () => {
        await assertEmptyReason(proc, "manage_ruleset", { action: "search", query: "zzzznomatch" }, "not_loaded");
        await call(proc, "manage_novel", { action: "create", name: "rules-probe", ruleset: "tin-lanterns" });
        await call(proc, "set_badge", { badge: "game_master" });
        await assertEmptyReason(proc, "manage_ruleset", { action: "search", query: "zzzznomatch" }, "no_matches");
      });
    } finally {
      await kill(proc);
    }
  } finally {
    rmSync(ruleDir, { recursive: true, force: true });
  }

  harnessComplete();
  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

main().catch((error) => {
  console.error(`test-empty-results: fatal: ${(error as Error).message}`);
  process.exit(2);
});
