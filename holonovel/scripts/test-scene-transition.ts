#!/usr/bin/env npx tsx
/**
 * test-scene-transition.ts — scene-transition state-claim agreement (T802). [gate]
 *
 * REQ-196h — a tool action that asserts a persistent change commits it before
 * the reply, and a refusal leaves every store unchanged. This harness drives
 * `manage_scene (action: set)` against a live server and reads the committed
 * Novel JSON from disk, so it observes the save rather than the reply.
 *
 * The red case is the demonstrated defect: a scene set refused for an invalid
 * scene type or waypoint used to rewrite description, history, location, and
 * NPC appearances, and the next saving call persisted the refused change.
 *
 * Usage: npx tsx scripts/test-scene-transition.ts
 * Exit codes: 0 = pass, 1 = a check failed, 2 = fatal (server unreadable).
 *
 * REQ citations: REQ-196h (state-claim fidelity), T802 (its acceptance test),
 * REQ-076/REQ-081 (scene state), REQ-087a (scene-type catalog),
 * REQ-250b (adventure waypoint), REQ-252a (fast-forward), REQ-126 (lore sticky).
 */

import { spawn, ChildProcess } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { installHarnessGuard, harnessComplete } from "./lib/harness-guard.js";

installHarnessGuard();

const SERVER_SCRIPT = join(import.meta.dirname!, "..", "src", "index.ts");
const DATA_DIR = mkdtempSync(join(tmpdir(), "holonovel-scene-transition-"));

let passed = 0;
let failed = 0;
async function test(name: string, fn: () => void | Promise<void>): Promise<void> {
  try { await fn(); passed++; console.log(`  PASS ${name}`); }
  catch (e: any) { failed++; console.error(`  FAIL ${name}: ${e.message}`); }
}
function assert(cond: boolean, message: string): void {
  if (!cond) throw new Error(message);
}
function assertEqual(actual: unknown, expected: unknown, label: string): void {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${label}: expected ${e}, got ${a}`);
}

// ── MCP client ──────────────────────────────────────────────────────

let msgId = 0;
const pending = new Map<number, (msg: any) => void>();
let buffer = "";

function send(proc: ChildProcess, msg: any): Promise<any> {
  return new Promise((resolve) => {
    const id = ++msgId;
    pending.set(id, resolve);
    proc.stdin!.write(JSON.stringify({ ...msg, id, jsonrpc: "2.0" }) + "\n");
  });
}

function attach(proc: ChildProcess): void {
  buffer = "";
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
      } catch { /* non-JSON protocol noise */ }
    }
  });
}

async function boot(): Promise<ChildProcess> {
  const proc = spawn("npx", ["tsx", SERVER_SCRIPT], {
    env: { ...process.env, TTRPG_DATA_DIR: DATA_DIR },
    stdio: ["pipe", "pipe", "pipe"],
  });
  attach(proc);
  await send(proc, { method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "scene-transition-test", version: "1.0.0" } } });
  proc.stdin!.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
  await sleep(250);
  return proc;
}

async function call(proc: ChildProcess, name: string, args: Record<string, unknown> = {}): Promise<string> {
  const resp = await send(proc, { method: "tools/call", params: { name, arguments: args } });
  if (resp.error) throw new Error(`RPC error: ${JSON.stringify(resp.error)}`);
  const content = resp.result?.content ?? [];
  return content.map((c: any) => (c?.text ?? "")).join("\n");
}

function kill(proc: ChildProcess): Promise<void> {
  return new Promise((resolve) => {
    proc.on("exit", () => resolve());
    proc.kill();
  });
}

function sleep(ms: number) { return new Promise((r) => setTimeout(r, ms)); }

// ── Committed-state reads ───────────────────────────────────────────

function slugFor(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function readSaved(slug: string): any {
  return JSON.parse(readFileSync(join(DATA_DIR, "novels", `${slug}.json`), "utf8"));
}

function npcByName(novel: any, name: string): any {
  return Object.values(novel?.npcs ?? {}).find((n: any) => n?.name === name);
}

function scenePanels(novel: any): Record<string, unknown> {
  return {
    description: novel.scene_description,
    location: novel.scene_location ?? null,
    time_of_day: novel.scene_time_of_day ?? null,
    atmosphere: novel.scene_atmosphere ?? null,
    type: novel.scene_type,
    history: novel.scene_history,
  };
}

/** The next saving call: a refused mutation leaks only when the Novel is saved. */
async function flushSave(proc: ChildProcess, slug: string): Promise<void> {
  const res = await call(proc, "manage_note", { action: "set", key: `flush-${slug}`, content: "flush" });
  assert(res.startsWith("[OK]"), `flush save failed: ${res}`);
}

async function freshNovel(proc: ChildProcess, name: string): Promise<string> {
  const res = await call(proc, "manage_novel", { action: "create", name });
  assert(res.startsWith("[OK]"), `novel create failed: ${res}`);
  const badge = await call(proc, "set_badge", { badge: "game_master" });
  assert(badge.startsWith("[OK]"), `set_badge failed: ${badge}`);
  return slugFor(name);
}

// ── Scenarios (T802) ────────────────────────────────────────────────

async function main(): Promise<void> {
  console.log("Scene-transition state-claim agreement (REQ-196h / T802)");
  let proc: ChildProcess | null = null;
  try {
    proc = await boot();

    // W6.2 — invalid scene type.
    await test("T802 W6.2 invalid scene type leaves description, history, location, and appearances unchanged", async () => {
      const slug = await freshNovel(proc!, "i1-invalid-type");
      await call(proc!, "manage_npc", { action: "create", name: "W6 Keeper", location: "Vault" });
      const seed = await call(proc!, "manage_scene", {
        action: "set", description: "Old Hall", location: "Hall",
        time_of_day: "dawn", atmosphere: "calm", scene_type: "social",
      });
      assert(seed.startsWith("[OK]"), `seed scene failed: ${seed}`);
      const before = readSaved(slug);
      const beforeNpc = npcByName(before, "W6 Keeper");
      assert(!!beforeNpc, "setup NPC missing from the save");

      const refused = await call(proc!, "manage_scene", {
        action: "set", description: "Scene B", location: "Vault",
        time_of_day: "night", atmosphere: "tense", scene_type: "nonsense",
      });
      assert(refused.startsWith("[ERROR]"), `expected a refusal, got: ${refused.slice(0, 160)}`);
      await flushSave(proc!, slug);
      const after = readSaved(slug);

      assertEqual(scenePanels(after), scenePanels(before), "scene panels");
      const afterNpc = npcByName(after, "W6 Keeper");
      assertEqual(afterNpc?.appearance_count, beforeNpc?.appearance_count, "NPC appearance_count");
      assertEqual(afterNpc?.appearance_scenes, beforeNpc?.appearance_scenes, "NPC appearance_scenes");
    });

    // W6.3 — invalid adventure waypoint.
    await test("T802 W6.3 invalid waypoint leaves description, history, location, and appearances unchanged", async () => {
      const slug = await freshNovel(proc!, "i1-invalid-waypoint");
      const loaded = await call(proc!, "manage_adventure", { action: "load", slug: "tomb-of-the-serpent-king" });
      assert(loaded.startsWith("[OK]"), `adventure load failed: ${loaded}`);
      await call(proc!, "manage_npc", { action: "create", name: "W6 Keeper", location: "Vault" });
      const seed = await call(proc!, "manage_scene", {
        action: "set", description: "Old Hall", location: "Hall",
        time_of_day: "dawn", atmosphere: "calm", scene_type: "social",
      });
      assert(seed.startsWith("[OK]"), `seed scene failed: ${seed}`);
      const before = readSaved(slug);
      const beforeNpc = npcByName(before, "W6 Keeper");

      const refused = await call(proc!, "manage_scene", {
        action: "set", description: "Scene C", location: "Vault",
        time_of_day: "night", atmosphere: "tense", adventure_scene: "No Such Hall",
      });
      assert(refused.startsWith("[ERROR]"), `expected a refusal, got: ${refused.slice(0, 160)}`);
      await flushSave(proc!, slug);
      const after = readSaved(slug);

      assertEqual(scenePanels(after), scenePanels(before), "scene panels");
      assertEqual(after.adventure_scene_waypoint, before.adventure_scene_waypoint, "adventure waypoint");
      const afterNpc = npcByName(after, "W6 Keeper");
      assertEqual(afterNpc?.appearance_count, beforeNpc?.appearance_count, "NPC appearance_count");
    });

    // W6.1 — a valid set persists every panel, and the audit entry is in the save.
    await test("T802 W6.1 a valid scene set persists every panel and its audit entry before the reply", async () => {
      const slug = await freshNovel(proc!, "i1-valid-set");
      const seed = await call(proc!, "manage_scene", { action: "set", description: "Old Hall", location: "Hall" });
      assert(seed.startsWith("[OK]"), `seed scene failed: ${seed}`);
      await flushSave(proc!, slug);
      const auditBefore = (readSaved(slug).audit_log ?? []).filter((e: any) => e.tool === "set_scene_state").length;
      const set = await call(proc!, "manage_scene", {
        action: "set", description: "The Sunlit Hall", location: "Hall",
        time_of_day: "noon", atmosphere: "bright",
        scene_type: ["social", "exploration"], beat: "escalation",
      });
      assert(set.startsWith("[OK]"), `valid scene set failed: ${set.slice(0, 160)}`);
      const saved = readSaved(slug);

      assertEqual(saved.scene_description, "The Sunlit Hall", "description");
      assertEqual(saved.scene_location, "Hall", "location");
      assertEqual(saved.scene_time_of_day, "morning", "time_of_day");
      assertEqual(saved.scene_atmosphere, "bright", "atmosphere");
      assertEqual(saved.scene_type, ["social", "exploration"], "scene_type");
      assertEqual(saved.scene_beat, "escalation", "beat");
      assertEqual(saved.scene_history.length, 1, "history length");
      assertEqual(saved.scene_history[0]?.description, "Old Hall", "history entry");

      const auditAfter = (saved.audit_log ?? []).filter((e: any) => e.tool === "set_scene_state").length;
      assertEqual(auditAfter, auditBefore + 1, "set_scene_state audit entries in the save");
    });

    // W6.4 — a valid waypoint persists.
    await test("T802 W6.4 a valid waypoint persists in the saved scene", async () => {
      const slug = await freshNovel(proc!, "i1-valid-waypoint");
      const loaded = await call(proc!, "manage_adventure", { action: "load", slug: "tomb-of-the-serpent-king" });
      assert(loaded.startsWith("[OK]"), `adventure load failed: ${loaded}`);
      await call(proc!, "manage_scene", { action: "set", description: "Old Hall" });
      const set = await call(proc!, "manage_scene", { action: "set", adventure_scene: "Hall of Statues" });
      assert(set.startsWith("[OK]"), `waypoint set failed: ${set.slice(0, 160)}`);
      const saved = readSaved(slug);
      assertEqual(saved.adventure_scene_waypoint, "Hall of Statues", "waypoint");
    });

    // W6.5 — fast-forward commits its countdown movement.
    await test("T802 W6.5 fast-forward commits countdown ticks", async () => {
      const slug = await freshNovel(proc!, "i1-fast-forward");
      await call(proc!, "manage_scene", { action: "set", description: "Old Hall" });
      await call(proc!, "manage_countdown", { action: "set", name: "w6-ritual", ticks: 5, type: "narrative" });
      const set = await call(proc!, "manage_scene", { action: "set", fast_forward: { interval: "two days" } });
      assert(set.startsWith("[OK]"), `fast-forward failed: ${set.slice(0, 160)}`);
      const saved = readSaved(slug);
      assertEqual(saved.countdowns?.["w6-ritual"]?.ticks, 3, "countdown ticks");
    });

    // W6.6 — lore stickiness follows the new scene description.
    await test("T802 W6.6 lore stickiness follows the accepted scene description", async () => {
      const slug = await freshNovel(proc!, "i1-lore-stick");
      await call(proc!, "manage_scene", { action: "set", description: "Old Hall" });
      await call(proc!, "manage_lore", {
        action: "set", key: "w6-lore", content: "Sunlit places hide the seal.",
        triggers: ["sunlit"], sticky: 2,
      });
      const set = await call(proc!, "manage_scene", { action: "set", description: "The Sunlit Vault" });
      assert(set.startsWith("[OK]"), `lore scene failed: ${set.slice(0, 160)}`);
      const saved = readSaved(slug);
      assertEqual(saved.lore?.["w6-lore"]?.sticky_remaining, 2, "lore sticky_remaining");
    });
  } finally {
    if (proc) await kill(proc);
    try { rmSync(DATA_DIR, { recursive: true, force: true }); } catch { /* best-effort temp cleanup */ }
  }

  console.log(`\n${passed} passed, ${failed} failed`);
  harnessComplete();
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((e) => { console.error(`FATAL: ${e?.message ?? e}`); process.exit(2); });
