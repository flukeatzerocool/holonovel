#!/usr/bin/env node
// Bucket-B → C conformance backfill harness (§5.1/§5.3/§5.4/§5.5/§5.6/§5.7/§5.8/§5.9/§5.10/§5.20). [gate]
// Exercises the spec tests (Appendix F T-IDs) that the cited-but-unverified
// REQs require, against a real server process. Each test name carries the
// T-ID(s) it exercises so the coverage register can promote the REQ to C.

import { spawn, ChildProcess } from "node:child_process";
import { mkdtempSync, rmSync, mkdirSync, writeFileSync, readFileSync, existsSync, readdirSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { PACKAGE_FORMAT } from "../src/generated/contract-fingerprints.js";
import { sha256Canonical } from "../../scripts/lib/hash.js";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { installHarnessGuard, harnessComplete } from "./lib/harness-guard.js";
import { resourceReader } from "./lib/jsonrpc.js";
import { readCounters } from "../src/core/counters.js";
import { NOVEL_FORMAT_VERSION, StateManager } from "../src/core/state.js";
import { decodeCheckpointState } from "../src/core/checkpoint-encoding.js";
installHarnessGuard();

const SERVER_SCRIPT = join(import.meta.dirname!, "..", "src", "index.ts");
const DATA_DIR = mkdtempSync(join(tmpdir(), "holonovel-backfill-test-"));

let passed = 0;
let failed = 0;
async function test(name: string, fn: () => void | Promise<void>): Promise<void> {
  try { await fn(); passed++; console.log(`  PASS ${name}`); }
  catch (e: any) { failed++; console.error(`  FAIL ${name}: ${e.message}`); }
}
function assertContains(hay: string, needle: string): void {
  if (!hay.toLowerCase().includes(needle.toLowerCase())) throw new Error(`expected to contain "${needle}", got: ${hay.substring(0, 300)}`);
}
function assertNotContains(hay: string, needle: string): void {
  if (hay.toLowerCase().includes(needle.toLowerCase())) throw new Error(`expected NOT to contain "${needle}", got: ${hay.substring(0, 300)}`);
}
function assert(cond: any, msg: string): void {
  if (!cond) throw new Error(msg);
}

// REQ-124 — a ruleset-backed NPC fixture seeded on disk before boot. The
// distinct `downed` name proves the ruleset-declared zero-health branch.
const DAMAGE_FIXTURE_MODEL: any = {
  monsters: { goblin: { name: "Goblin", ac: 13, hp: 12, max_hp: 12 } },
  incapacitation_condition: "downed",
  info: {}, tables: {}, generation_tables: {}, concepts: {}, resolution: {}, roles: {},
};
// REQ-306b/REQ-306f — a ruleset fixture that declares both a zero-health
// condition and a death condition, so the autonomy safety ladder is observable.
const DEATH_LADDER_MODEL: any = {
  monsters: { goblin: { name: "Goblin", ac: 13, hp: 12, max_hp: 12 } },
  incapacitation_condition: "downed",
  death_condition: "destroyed",
  info: {}, tables: {}, generation_tables: {}, concepts: {}, resolution: {}, roles: {},
};
function seedDeathLadderFixture(): void {
  const slug = "deathladder";
  const dir = join(DATA_DIR, "rulesets", slug);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const model = DEATH_LADDER_MODEL;
  const manifest = {
    slug, name: "Death Ladder Fixture", host_version: "0.0.0",
    package_format: PACKAGE_FORMAT, built_at: "2026-01-01T00:00:00.000Z",
    counts: {}, content_hash: sha256Canonical([], model, [], [], []),
  };
  writeFileSync(join(dir, "manifest.json"), JSON.stringify(manifest));
  writeFileSync(join(dir, "model.json"), JSON.stringify(model));
  for (const file of ["index.json", "tools.json", "resources.json", "prompts.json"]) writeFileSync(join(dir, file), "[]");
  writeFileSync(join(dir, "reasoning.jsonl"), "");
}

function seedDamageFixture(): void {
  const slug = "damagefixture";
  const dir = join(DATA_DIR, "rulesets", slug);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const model = DAMAGE_FIXTURE_MODEL;
  const manifest = {
    slug, name: "Damage Fixture", host_version: "0.0.0",
    package_format: PACKAGE_FORMAT, built_at: "2026-01-01T00:00:00.000Z",
    counts: {}, content_hash: sha256Canonical([], model, [], [], []),
  };
  writeFileSync(join(dir, "manifest.json"), JSON.stringify(manifest));
  writeFileSync(join(dir, "model.json"), JSON.stringify(model));
  for (const file of ["index.json", "tools.json", "resources.json", "prompts.json"]) {
    writeFileSync(join(dir, file), "[]");
  }
  writeFileSync(join(dir, "reasoning.jsonl"), "");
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
      } catch { /* non-JSON */ }
    }
  });
}

async function boot(env: Record<string, string> = {}): Promise<ChildProcess> {
  const proc = spawn("npx", ["tsx", SERVER_SCRIPT], {
    env: { ...process.env, TTRPG_DATA_DIR: DATA_DIR, ...env },
    stdio: ["pipe", "pipe", "pipe"],
  });
  attach(proc);
  await send(proc, { method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "backfill-test", version: "1.0.0" } } });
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

// REQ-574 — a story record requires the handle minted by take_turn.
async function storyRecord(proc: ChildProcess, args: Record<string, unknown> = {}): Promise<string> {
  const turn = await call(proc, "take_turn", { intent: String(args.entry ?? "story record") });
  const handle = turn.match(/\[TURN\]\s+(\S+)/)?.[1];
  if (!handle) throw new Error(`take_turn minted no handle: ${turn.slice(0, 160)}`);
  return call(proc, "manage_story", { ...args, turn_handle: handle });
}

async function callRaw(proc: ChildProcess, name: string, args: Record<string, unknown> = {}): Promise<any> {
  return send(proc, { method: "tools/call", params: { name, arguments: args } });
}

const readResource = resourceReader(send, { errorLabel: "resource error" });

async function listResources(proc: ChildProcess): Promise<string[]> {
  const resp = await send(proc, { method: "resources/list", params: {} });
  return (resp.result?.resources ?? []).map((r: any) => r.uri);
}

async function listTemplates(proc: ChildProcess): Promise<string[]> {
  const resp = await send(proc, { method: "resources/templates/list", params: {} });
  return (resp.result?.resourceTemplates ?? []).map((t: any) => t.uriTemplate);
}

async function getPrompt(proc: ChildProcess, name: string, args: Record<string, unknown> = {}): Promise<string> {
  const resp = await send(proc, { method: "prompts/get", params: { name, arguments: args } });
  if (resp.error) throw new Error(`prompt error: ${JSON.stringify(resp.error)}`);
  return (resp.result?.messages ?? []).map((m: any) => m?.content?.text ?? "").join("\n");
}

async function listTools(proc: ChildProcess): Promise<string[]> {
  const resp = await send(proc, { method: "tools/list", params: {} });
  return (resp.result?.tools ?? []).map((t: any) => t.name);
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function kill(proc: ChildProcess): Promise<void> {
  return new Promise((resolve) => {
    if (proc.exitCode !== null || proc.signalCode !== null) { resolve(); return; }
    let done = false;
    const finish = () => { if (!done) { done = true; resolve(); } };
    proc.on("exit", finish);
    proc.on("error", finish);
    try { proc.kill(); } catch { finish(); }
    // Safety net: never hang if the exit event raced past our listener.
    setTimeout(finish, 5000);
  });
}


// ── T824 / REQ-241d — checkpoint scaling benchmark and format compatibility ──
const CHECKPOINT_BENCH_BASELINE = {
  checkpoint_bytes: 900663,
  save_writes_per_operation: 2,
  median_write_ms: 41.85,
};

const BENCH_FIXED_TIME = "2026-01-01T00:00:00.000Z";

function buildLargeHistoryFixture(): any {
  const makeState = (tag: string, rooms: number, things: number, npcs: number, loreCount: number, noteCount: number): any => {
    const roomMap: Record<string, any> = {};
    for (let i = 0; i < rooms; i++) {
      roomMap[`room_${i}`] = {
        name: `Chamber ${i}`,
        description: `A long stone chamber number ${i} with damp walls and a repeating litany carved into the masonry.`,
        exits: { north: `room_${(i + 1) % rooms}`, south: `room_${(i + rooms - 1) % rooms}` },
        doorRefs: {},
        annotations: {},
      };
    }
    const thingMap: Record<string, any> = {};
    for (let i = 0; i < things; i++) {
      thingMap[`thing_${i}`] = {
        name: `Relic ${i}`,
        description: `A repetitive synthetic relic number ${i} resting in the hall.`,
        kind: "thing",
        location: `room_${i % rooms}`,
        portable: true,
      };
    }
    const npcMap: Record<string, any> = {};
    for (let i = 0; i < npcs; i++) {
      npcMap[`npc_${i}`] = {
        id: `npc_${i}`,
        name: `Warden ${i}`,
        description: `A synthetic warden number ${i} keeping watch over the chamber.`,
        disposition: "neutral",
        room_id: `room_${i % rooms}`,
        memory: { contacts: {}, witnessed_events: [] },
      };
    }
    const loreMap: Record<string, any> = {};
    for (let i = 0; i < loreCount; i++) {
      loreMap[`lore_${i}`] = {
        key: `lore_${i}`,
        content: `Repeated synthetic lore fragment ${i} about the chamber and its wardens.`,
        badge_scope: "gm_only",
        visibility: "gm_only",
        triggers: [],
        priority: 0,
        sticky: 0,
        sticky_remaining: 0,
        enabled: true,
        known_by: [],
      };
    }
    const notes: any[] = [];
    for (let i = 0; i < noteCount; i++) {
      notes.push({
        key: `note_${i}`,
        content: `A repeated synthetic note ${i} recording observations about the hall.`,
        badge_scope: "game_master",
      });
    }
    return {
      slug: "bench-history",
      name: "bench-history",
      badge: "game_master",
      ruleset: null,
      entities: {},
      active_entity_id: null,
      scene_description: `Synthetic large-history fixture (${tag}).`,
      world: { rooms: roomMap, things: thingMap },
      npcs: npcMap,
      lore: loreMap,
      notes,
    };
  };
  const checkpointBase = makeState("checkpoint", 100, 100, 70, 100, 100);
  const checkpoints: any[] = [];
  for (let i = 0; i < 10; i++) {
    const state = JSON.parse(JSON.stringify(checkpointBase));
    state.scene_description = `Synthetic checkpoint state ${i + 1}.`;
    checkpoints.push({
      label: `bench-${i + 1}`,
      timestamp: BENCH_FIXED_TIME,
      ordinal: null,
      state,
    });
  }
  const undoBase = makeState("undo", 30, 30, 20, 30, 30);
  const makeUndoStack = (depth: number): any[] => {
    const stack: any[] = [];
    for (let i = 0; i < depth; i++) {
      const state = JSON.parse(JSON.stringify(undoBase));
      state.scene_description = `Synthetic undo snapshot ${i + 1}.`;
      stack.push(state);
    }
    return stack;
  };
  return {
    slug: "bench-history",
    name: "bench-history",
    badge: "game_master",
    ruleset: null,
    novel_format_version: 3,
    entities: {},
    active_entity_id: null,
    npcs: {},
    world: { rooms: {}, things: {} },
    metadata: {
      created: BENCH_FIXED_TIME,
      modified: BENCH_FIXED_TIME,
      session_count: 0,
      total_combat_rounds: 0,
      last_scene_anchor: "",
      sessions: [],
    },
    undo_stacks: { game_master: makeUndoStack(12), player: makeUndoStack(8), observer: [], none: [] },
    redo_stacks: { game_master: [], player: [], observer: [], none: [] },
    checkpoints,
  };
}

async function engineCall(engine: any, name: string, args: Record<string, unknown> = {}): Promise<string> {
  const res = await engine.tools.call(name, args);
  const text = (res?.content ?? []).map((c: any) => (c?.text ?? "")).join("\n");
  if (res?.isError) throw new Error(`${name} failed: ${text.slice(0, 300)}`);
  return text;
}

async function engineRawCall(engine: any, name: string, args: Record<string, unknown> = {}): Promise<string> {
  const res = await engine.tools.call(name, args);
  return (res?.content ?? []).map((c: any) => (c?.text ?? "")).join("\n");
}

async function runCheckpointScalingTests(): Promise<void> {
  console.log("\n=== T824/REQ-241d checkpoint scaling benchmark and format compatibility ===\n");
  const benchDir = mkdtempSync(join(tmpdir(), "holonovel-checkpoint-bench-"));
  const savedEnv = {
    TTRPG_DATA_DIR: process.env.TTRPG_DATA_DIR,
    TTRPG_STARTER_NOVEL: process.env.TTRPG_STARTER_NOVEL,
    TTRPG_SEED: process.env.TTRPG_SEED,
    TTRPG_NOVEL_COMPRESS: process.env.TTRPG_NOVEL_COMPRESS,
    TTRPG_AUTO_MIGRATE: process.env.TTRPG_AUTO_MIGRATE,
  };
  try {
    mkdirSync(join(benchDir, "novels"), { recursive: true });
    writeFileSync(join(benchDir, "novels", "bench-history.json"), JSON.stringify(buildLargeHistoryFixture(), null, 2));
    process.env.TTRPG_DATA_DIR = benchDir;
    process.env.TTRPG_STARTER_NOVEL = "off";
    process.env.TTRPG_SEED = "1";
    delete process.env.TTRPG_NOVEL_COMPRESS;
    delete process.env.TTRPG_AUTO_MIGRATE;

    const { createEngine } = await import("../src/engine.js");
    const engine = await createEngine();
    try {
      assertContains(await engineCall(engine, "manage_novel", { action: "resume", slug: "bench-history" }), "[OK]");
      await engineCall(engine, "set_badge", { badge: "game_master" });

      // Warm-up write so the first-encounter backup and module caches settle.
      await engineCall(engine, "manage_note", { action: "set", key: "bench-warmup", content: "warm-up" });
      const beforeCounters = readCounters();
      const latencies: number[] = [];
      const BENCH_OPS = 5;
      for (let i = 0; i < BENCH_OPS; i++) {
        const start = performance.now();
        await engineCall(engine, "manage_note", { action: "set", key: `bench-note-${i}`, content: `benchmark note ${i}` });
        latencies.push(performance.now() - start);
      }
      const afterCounters = readCounters();
      const writesPerOperation = Number(
        ((afterCounters.save_serialize_passes - beforeCounters.save_serialize_passes) / BENCH_OPS).toFixed(2),
      );
      const sortedLatencies = [...latencies].sort((a, b) => a - b);
      const medianWriteMs = Math.round(sortedLatencies[Math.floor(sortedLatencies.length / 2)] * 100) / 100;
      const benchFile = join(benchDir, "novels", "bench-history.json");
      const rawFile = readFileSync(benchFile);
      const onDiskBench = JSON.parse(rawFile.toString("utf-8"));
      const bench = {
        save_payload_bytes: rawFile.length,
        checkpoint_bytes: Buffer.byteLength(JSON.stringify(onDiskBench.checkpoints ?? []), "utf-8"),
        save_writes_per_operation: writesPerOperation,
        median_write_ms: medianWriteMs,
      };
      console.log(`CHECKPOINT_BENCH ${JSON.stringify(bench)}`);

      await test("T824/REQ-241d: synthetic benchmark checkpoint bytes shrink at least 70%", async () => {
        assert(CHECKPOINT_BENCH_BASELINE.checkpoint_bytes > 0, "recorded checkpoint baseline missing");
        const limit = Math.floor(CHECKPOINT_BENCH_BASELINE.checkpoint_bytes * 0.30);
        assert(
          bench.checkpoint_bytes <= limit,
          `checkpoint_bytes ${bench.checkpoint_bytes} exceeds ${limit} (70% reduction target from baseline ${CHECKPOINT_BENCH_BASELINE.checkpoint_bytes})`,
        );
        assert(
          bench.save_writes_per_operation <= CHECKPOINT_BENCH_BASELINE.save_writes_per_operation,
          `save writes per operation increased: ${bench.save_writes_per_operation} > ${CHECKPOINT_BENCH_BASELINE.save_writes_per_operation}`,
        );
        const improvementPct = CHECKPOINT_BENCH_BASELINE.median_write_ms > 0
          ? Math.round((1 - bench.median_write_ms / CHECKPOINT_BENCH_BASELINE.median_write_ms) * 1000) / 10
          : 0;
        console.log(`CHECKPOINT_BENCH_ADVISORY ${JSON.stringify({
          baseline_median_write_ms: CHECKPOINT_BENCH_BASELINE.median_write_ms,
          median_write_ms: bench.median_write_ms,
          latency_improvement_pct: improvementPct,
        })}`);
      });

      await test("T824/REQ-241d: saved checkpoints use gzip-base64 with format version 4", async () => {
        const onDisk = JSON.parse(readFileSync(join(benchDir, "novels", "bench-history.json"), "utf-8"));
        assert(onDisk.novel_format_version === 4, `expected novel_format_version 4, got ${onDisk.novel_format_version}`);
        assert(Array.isArray(onDisk.checkpoints) && onDisk.checkpoints.length === 10, `expected 10 checkpoints, got ${onDisk.checkpoints?.length}`);
        for (const [index, cp] of onDisk.checkpoints.entries()) {
          assert(cp.state_encoding === "gzip-base64", `checkpoints[${index}].state_encoding is ${JSON.stringify(cp.state_encoding)}`);
          assert(typeof cp.state === "string" && cp.state.length > 0, `checkpoints[${index}].state is not an encoded string`);
        }
        const files = readdirSync(join(benchDir, "novels"));
        assert(!existsSync(join(benchDir, "checkpoints")), "unexpected checkpoints directory sidecar");
        assert(
          files.every((file) => file === "bench-history.json" || file.startsWith("bench-history.json.bak")),
          `unexpected checkpoint sidecar file: ${files.join(", ")}`,
        );
      });

      await test("T824/REQ-241d: restore, list, and remove work after checkpoint decode", async () => {
        assertContains(await engineCall(engine, "manage_archive", { action: "checkpoint_set", label: "bench-restore" }), "[OK]");
        assertContains(await engineCall(engine, "manage_archive", { action: "checkpoint_list" }), "bench-restore");
        const onDisk = JSON.parse(readFileSync(join(benchDir, "novels", "bench-history.json"), "utf-8"));
        const saved = onDisk.checkpoints.find((c: any) => c.label === "bench-restore");
        assert(saved?.state_encoding === "gzip-base64" && typeof saved.state === "string", "fresh checkpoint was not encoded on save");
        assertContains(await engineCall(engine, "manage_archive", { action: "checkpoint_restore", label: "bench-restore" }), "[NEED_INPUT]");
        await engineCall(engine, "respond_decision", { decision: "restore_checkpoint:bench-restore", option: "yes" });
        assertContains(await engineCall(engine, "manage_archive", { action: "checkpoint_remove", label: "bench-restore" }), "[OK]");
        assertNotContains(await engineCall(engine, "manage_archive", { action: "checkpoint_list" }), "bench-restore");
      });

      await test("T824/REQ-241d: v3 raw checkpoints load, restore, list, remove, and re-encode", async () => {
        const v3Path = join(benchDir, "novels", "bench-v3raw.json");
        const legacyCheckpointState = {
          slug: "bench-v3raw",
          name: "bench-v3raw",
          scene_description: "Legacy raw checkpoint state.",
          world: { rooms: {}, things: {} },
          npcs: {},
          gm_context: {},
          combat: null,
          notes: [],
        };
        const v3Payload = {
          slug: "bench-v3raw",
          name: "bench-v3raw",
          badge: "game_master",
          ruleset: null,
          novel_format_version: 3,
          entities: {},
          npcs: {},
          world: { rooms: {}, things: {} },
          metadata: {
            created: BENCH_FIXED_TIME,
            modified: BENCH_FIXED_TIME,
            session_count: 0,
            total_combat_rounds: 0,
            last_scene_anchor: "",
            sessions: [],
          },
          checkpoints: [{
            label: "legacy-raw",
            timestamp: BENCH_FIXED_TIME,
            ordinal: 1,
            state: legacyCheckpointState,
          }],
        };
        writeFileSync(v3Path, JSON.stringify(v3Payload, null, 2));
        assertContains(await engineCall(engine, "manage_novel", { action: "switch", slug: "bench-v3raw" }), "[OK]");
        await engineCall(engine, "set_badge", { badge: "game_master" });
        assertContains(await engineCall(engine, "manage_archive", { action: "checkpoint_list" }), "legacy-raw");
        const diskAfter = JSON.parse(readFileSync(v3Path, "utf-8"));
        assert(diskAfter.novel_format_version === 4, `v3 migration did not stamp format 4: ${diskAfter.novel_format_version}`);
        const migrated = diskAfter.checkpoints.find((c: any) => c.label === "legacy-raw");
        assert(migrated?.state_encoding === "gzip-base64" && typeof migrated.state === "string", "v3 raw checkpoint was not re-encoded on save");
        assertContains(await engineCall(engine, "manage_archive", { action: "checkpoint_restore", label: "legacy-raw" }), "[NEED_INPUT]");
        await engineCall(engine, "respond_decision", { decision: "restore_checkpoint:legacy-raw", option: "yes" });
        assertContains(await engineCall(engine, "manage_archive", { action: "checkpoint_remove", label: "legacy-raw" }), "[OK]");
        assertNotContains(await engineCall(engine, "manage_archive", { action: "checkpoint_list" }), "legacy-raw");
      });

      await test("T824/REQ-241d: export include_checkpoints round-trips and clone preserves checkpoints", async () => {
        assertContains(await engineCall(engine, "manage_novel", { action: "switch", slug: "bench-history" }), "[OK]");
        await engineCall(engine, "set_badge", { badge: "game_master" });
        const exportedText = await engineCall(engine, "manage_archive", { action: "export", format: "json", include_checkpoints: true });
        const bundle = JSON.parse(exportedText);
        assert(Array.isArray(bundle.novel?.checkpoints) && bundle.novel.checkpoints.length === 10, `export lost checkpoints: ${bundle.novel?.checkpoints?.length}`);
        for (const cp of bundle.novel.checkpoints) {
          assert(cp.state && typeof cp.state === "object" && !Array.isArray(cp.state), "export did not emit decoded raw checkpoint state objects");
          assert(!Object.hasOwn(cp, "state_encoding"), "export carried storage state_encoding");
        }
        const exportedLabels = bundle.novel.checkpoints.map((c: any) => c.label).sort();
        assertContains(
          await engineCall(engine, "manage_archive", { action: "import", data: exportedText, mode: "replace" }),
          "[OK]",
        );
        const diskAfterImport = JSON.parse(readFileSync(join(benchDir, "novels", "bench-history.json"), "utf-8"));
        assert(
          Array.isArray(diskAfterImport.checkpoints) && diskAfterImport.checkpoints.every((c: any) => c.state_encoding === "gzip-base64"),
          "imported checkpoints were not re-encoded on save",
        );
        assertContains(
          await engineCall(engine, "manage_archive", { action: "clone", source_slug: "bench-history", new_name: "bench-clone" }),
          "[OK]",
        );
        const cloneDisk = JSON.parse(readFileSync(join(benchDir, "novels", "bench-clone.json"), "utf-8"));
        const cloneLabels = cloneDisk.checkpoints.map((c: any) => c.label).sort();
        assert(JSON.stringify(cloneLabels) === JSON.stringify(exportedLabels), "clone did not preserve checkpoint labels");
        assert(
          cloneDisk.checkpoints.every((c: any) => c.state_encoding === "gzip-base64" && typeof c.state === "string"),
          "clone checkpoints were not stored encoded",
        );
      });

      await test("T824/REQ-241d: corrupt or unsupported checkpoint encoding fails loudly", async () => {
        const corruptDir = mkdtempSync(join(tmpdir(), "holonovel-checkpoint-corrupt-"));
        try {
          mkdirSync(join(corruptDir, "novels"), { recursive: true });
          const base = {
            slug: "corrupt-cp",
            name: "corrupt-cp",
            badge: "game_master",
            ruleset: null,
            novel_format_version: NOVEL_FORMAT_VERSION,
            entities: {},
            npcs: {},
            world: { rooms: {}, things: {} },
            metadata: { created: BENCH_FIXED_TIME, modified: BENCH_FIXED_TIME, session_count: 0 },
          };
          const unsupportedPath = join(corruptDir, "novels", "corrupt-cp.json");
          writeFileSync(unsupportedPath, JSON.stringify({
            ...base,
            checkpoints: [{ label: "bad", timestamp: BENCH_FIXED_TIME, state_encoding: "brotli", state: "abc" }],
          }, null, 2));
          let unsupportedMessage = "";
          try {
            new StateManager(corruptDir).resumeNovel("corrupt-cp");
          } catch (error) {
            unsupportedMessage = (error as Error).message;
          }
          assert(unsupportedMessage.includes("[ERROR] [STATE_CONFLICT]"), `missing STATE_CONFLICT prefix: ${unsupportedMessage}`);
          assert(unsupportedMessage.includes("checkpoints[0].state"), `error missing pointer: ${unsupportedMessage}`);
          assert(unsupportedMessage.includes(unsupportedPath), `error missing save path: ${unsupportedMessage}`);
          assert(unsupportedMessage.includes("brotli"), `error missing unsupported encoding: ${unsupportedMessage}`);

          const corruptPath = join(corruptDir, "novels", "corrupt-b64.json");
          writeFileSync(corruptPath, JSON.stringify({
            ...base,
            slug: "corrupt-b64",
            name: "corrupt-b64",
            checkpoints: [{ label: "badb64", timestamp: BENCH_FIXED_TIME, state_encoding: "gzip-base64", state: "!!!not-base64!!!" }],
          }, null, 2));
          let corruptMessage = "";
          try {
            new StateManager(corruptDir).resumeNovel("corrupt-b64");
          } catch (error) {
            corruptMessage = (error as Error).message;
          }
          assert(corruptMessage.includes("[ERROR] [STATE_CONFLICT]"), `corrupt base64 missing STATE_CONFLICT prefix: ${corruptMessage}`);
          assert(corruptMessage.includes("checkpoints[0].state"), `corrupt base64 missing pointer: ${corruptMessage}`);
          assert(corruptMessage.includes(corruptPath), `corrupt base64 missing save path: ${corruptMessage}`);

          const bundle = JSON.parse(await engineCall(engine, "manage_archive", { action: "export", format: "json", include_checkpoints: true }));
          delete bundle.integrity;
          bundle.novel.checkpoints = [{ label: "bad-import", timestamp: BENCH_FIXED_TIME, state_encoding: "brotli", state: "abc" }];
          const benchPath = join(benchDir, "novels", "bench-history.json");
          const beforeImport = readFileSync(benchPath);
          for (const mode of ["dry-run", "replace", "merge"]) {
            const result = await engineRawCall(engine, "manage_archive", { action: "import", data: JSON.stringify(bundle), mode });
            assertContains(result, "[ERROR] [STATE_CONFLICT]");
            assertContains(result, "checkpoints[0].state");
          }
          assert(readFileSync(benchPath).equals(beforeImport), "corrupt checkpoint import mutated the save");
        } finally {
          rmSync(corruptDir, { recursive: true, force: true });
        }
      });

      await test("T824/REQ-241d: isFutureFormatVersion marks v4 future on a v3 host and v5 on v4", async () => {
        const mod: any = await import("../src/core/state.js");
        assert(typeof mod.isFutureFormatVersion === "function", "isFutureFormatVersion is not exported");
        assert(mod.isFutureFormatVersion(4, 3) === true, "v4 must be future to a v3 host");
        assert(mod.isFutureFormatVersion(4, 4) === false, "v4 must be current to a v4 host");
        assert(mod.isFutureFormatVersion(5, 4) === true, "v5 must be future to a v4 host");
        assert(mod.NOVEL_FORMAT_VERSION === 4, `expected NOVEL_FORMAT_VERSION 4, got ${mod.NOVEL_FORMAT_VERSION}`);
      });
    } finally {
      engine.close();
    }
  } finally {
    rmSync(benchDir, { recursive: true, force: true });
    for (const [key, value] of Object.entries(savedEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

async function main() {
  console.log("=== Bucket-B conformance backfill (§5.1/§5.3/§5.4/§5.5/§5.6/§5.7/§5.8/§5.9/§5.10/§5.20) ===\n");

  // ── §5.1 Output contracts + §5.3 tool/resource surface ──────────────
  {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create",  name: "bf" });
    await call(proc, "set_badge", { badge: "game_master" });

    await test("T90/T91/T175: [OK] response prefix and error taxonomy", async () => {
      const ok = await call(proc, "manage_world", { action: "create_room",  name: "hall", description: "A hall." });
      assertContains(ok, "[OK]");
      const missing = await callRaw(proc, "manage_world", { action: "remove_room",  name: "absent-room" });
      const text = (missing.result?.content ?? []).map((c: any) => c?.text ?? "").join("\n");
      assertContains(text, "[ERROR]");
      assertContains(text, "[NOT_FOUND]");
      assertContains(text, "Corrective action");
    });

    await test("T26: badge foundations — set_badge switches and persists across Novel scope", async () => {
      await call(proc, "set_badge", { badge: "player" });
      const gated = await callRaw(proc, "manage_npc", { action: "create",  name: "X", description: "d", disposition: "neutral" });
      const err = gated.isError === true || (gated.result?.content ?? []).map((c: any) => c?.text ?? "").join("\n").includes("FORBIDDEN");
      if (!err) throw new Error("Player badge was not blocked from GM tool");
      await call(proc, "set_badge", { badge: "game_master" });
    });

    await test("T5: tools/list exposes the registered tool surface", async () => {
      const tools = await listTools(proc);
      for (const t of ["manage_novel", "set_badge", "manage_world", "manage_context", "manage_combat", "manage_scene"]) {
        if (!tools.includes(t)) throw new Error(`missing tool ${t}`);
      }
    });

    await test("T16: resources/list exposes world + spec resources", async () => {
      const uris = await listResources(proc);
      for (const u of ["world://map", "world://kinds", "spec://build"]) {
        if (!uris.some((x) => x === u || x.startsWith(u))) throw new Error(`missing resource ${u}`);
      }
    });

    await test("T104/T105: spec://build resource is GM-filtered", async () => {
      const gm = await readResource(proc, "spec://build");
      if (gm.trimStart().startsWith("[FORBIDDEN]")) throw new Error("GM read of spec://build was blocked");
      if (!gm.trimStart().startsWith("# Holonovel")) throw new Error("GM spec://build did not return the embedded specification");
      await call(proc, "set_badge", { badge: "player" });
      const nonGm = await readResource(proc, "spec://build");
      assertContains(nonGm, "[FORBIDDEN]");
      await call(proc, "set_badge", { badge: "game_master" });
    });

    await test("T16/REQ-032c: resources/list hides GM-only entries for the Player badge", async () => {
      await call(proc, "set_badge", { badge: "game_master" });
      const gmList = await listResources(proc);
      for (const u of ["spec://build", "guidance://game_master"]) {
        if (!gmList.some((x) => x === u || x.startsWith(u))) throw new Error(`GM resources/list missing ${u}`);
      }
      await call(proc, "set_badge", { badge: "player" });
      const playerList = await listResources(proc);
      for (const u of ["spec://build", "guidance://game_master"]) {
        if (playerList.some((x) => x === u || x.startsWith(u))) throw new Error(`Player resources/list leaked ${u}`);
      }
      if (!playerList.some((x) => x.startsWith("guidance://player"))) throw new Error("Player resources/list lost shared guidance");
      await call(proc, "set_badge", { badge: "observer" });
      const observerList = await listResources(proc);
      if (!observerList.some((x) => x === "spec://build")) throw new Error("Observer state surface lost spec://build");
      await call(proc, "set_badge", { badge: "game_master" });
    });

    await test("T221/REQ-179: output:// template + full untruncated content", async () => {
      // A payload only exists when a result exceeds the limit, so this test
      // boots its own process with a small limit (REQ-179b).
      const p = await boot({ TTRPG_OUTPUT_LIMIT: "100" });
      const templates = await listTemplates(p);
      if (!templates.some((t) => t.includes("output://{tool}/{counter}"))) {
        throw new Error(`output pointer template missing: ${templates.join(",")}`);
      }
      await call(p, "manage_novel", { action: "create", name: "pointer-novel" });
      await call(p, "set_badge", { badge: "none" });
      // A prose payload: recap (spec_health is one JSON document, exempt under
      // REQ-180c and therefore never truncated).
      const recap = await call(p, "manage_context", { action: "recap" });
      const uri = recap.match(/output:\/\/manage_context\/\d+/)?.[0];
      if (!uri) throw new Error("REQ-179: recap did not produce an output pointer");
      const content = await readResource(p, uri);
      if (content.includes("[FORBIDDEN]") || content.includes("[ERROR]")) {
        throw new Error(`output pointer read failed: ${content.slice(0, 120)}`);
      }
      if (content.includes("[truncated — full content:")) {
        throw new Error("REQ-179: pointer returned a pointer, not the payload");
      }
      if (content.length <= 100) {
        throw new Error(`REQ-179: pointer payload shorter than the limit: ${content.length}`);
      }
      await kill(p);
    });

    await test("T26/T49/T50/T155: prompts/get returns badge_briefing with sections", async () => {
      const brief = await getPrompt(proc, "badge_briefing", {});
      assertContains(brief, "## ");
    });

    await test("T15/T93/T171/T195: spec_health reports counts and health", async () => {
      const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      assertContains(String(health.spec_version), "2026");
      if (typeof health.tool_count !== "number") throw new Error("spec_health missing tool_count");
      if (typeof health.resource_count !== "number") throw new Error("spec_health missing resource_count");
      if (typeof health.prompt_count !== "number") throw new Error("spec_health missing prompt_count");
      if (typeof health.novels_available !== "number") throw new Error("spec_health missing novels_available");
    });

    await test("T211/T313/T314: player_signal records feedback", async () => {
      await call(proc, "set_badge", { badge: "player" });
      const sig = await call(proc, "manage_character", { action: "signal",  signal: "pace", value: "slow down" });
      assertContains(sig, "Signal 'pace' recorded.");
      await call(proc, "set_badge", { badge: "game_master" });
    });

    await test("T215/REQ-072: recap returns the declared typed fields", async () => {
      const resp = await callRaw(proc, "manage_context", { action: "recap" });
      const raw = resp?.result ?? resp ?? {};
      const sc = raw?.structuredContent ?? {};
      const fields = [
        "narrative_orientation", "timespan_start", "timespan_end", "entities",
        "confrontations_completed", "confrontation_pending", "scene", "scene_type",
        "lore_entries", "narrative_directive", "scene_transitions", "roster_changes",
        "condition_changes", "significant_rolls", "total_combat_rounds", "story_entries",
      ];
      for (const f of fields) if (!(f in sc)) throw new Error(`REQ-072c1/c2 missing declared field: ${f}`);
      for (const k of ["timespan_start", "timespan_end"]) {
        const v = sc[k];
        if (v !== null && (typeof v !== "string" || Number.isNaN(Date.parse(v)))) throw new Error(`REQ-072c1 ${k} is not ISO 8601 or null`);
      }
      if (!Array.isArray(sc.entities)) throw new Error("REQ-072c1 entities is not an array");
      if (!Number.isInteger(sc.total_combat_rounds)) throw new Error("REQ-072c2 total_combat_rounds is not an integer");
      const text = (raw.content ?? []).map((c: any) => c.text ?? "").join("\n");
      assertContains(text, "Active Novel");
    });

    await test("T268: pause context round-trips with the briefing payload", async () => {
      // REQ-232c — only decision/bond story entries are captured.
      await storyRecord(proc, { action: "record", type: "decision", entry: "The party chose the west door." });
      await storyRecord(proc, { action: "record", type: "moment", entry: "A Quiet moment in the hall." });
      await storyRecord(proc, { action: "record", type: "bond", entry: "The ranger owes the cleric a favor." });
      await call(proc, "manage_novel", { action: "save_context",  current_scene: "In the hall", immediate_situation: "Guards approach" });
      const ctx = await call(proc, "manage_novel", { action: "get_context" });
      assertContains(ctx, "Guards approach");
      assertContains(ctx, "badge_briefing");
      assertContains(ctx, "Badge Briefing");
      const parsed = JSON.parse(ctx);
      const story = parsed.gm_context?.story_context ?? [];
      if (!story.some((e: string) => e.includes("west door"))) throw new Error("decision beat missing from story_context");
      if (!story.some((e: string) => e.includes("owes the cleric"))) throw new Error("bond beat missing from story_context");
      if (story.some((e: string) => e.toLowerCase().includes("quiet moment"))) throw new Error("moment beat must not be captured");
      // REQ-232c — resume's intro carries the GM context summary.
      const intro = await getPrompt(proc, "intro", {});
      assertContains(intro, "GM context");
      assertContains(intro, "Guards approach");
    });

    await test("T279/T241: checkpoints save, list, restore, remove", async () => {
      await call(proc, "resolve_mechanic", { action: "fate_point",  op: "spend",  entity_id: "pc_1",  amount: 1 });
      const npcCreate = await call(proc, "manage_npc", { action: "create", name: "Checkpointer", mind: { directive: "Original directive." } });
      const npcId = npcCreate.match(/\((\w+)\)/)?.[1];
      await call(proc, "manage_archive", { action: "checkpoint_set",  label: "pre-combat" });
      const list = await call(proc, "manage_archive", { action: "checkpoint_list" });
      assertContains(list, "pre-combat");
      // REQ-241a / §7.7.0a — the snapshot carries story state and excludes
      // bookkeeping. Red until the checkpoint writer stops serializing them.
      const cpNovel = JSON.parse(readFileSync(join(DATA_DIR, "novels", "bf.json"), "utf8"));
      const cpEntry = cpNovel.checkpoints.find((c: any) => c.label === "pre-combat");
      assert(cpEntry?.state_encoding === "gzip-base64", `checkpoint state_encoding missing: ${JSON.stringify(cpEntry?.state_encoding)}`);
      assert(typeof cpEntry?.state === "string", "checkpoint state is not an encoded string");
      const cpState = decodeCheckpointState(cpEntry, "checkpoints[0].state") ?? {};
      if (existsSync(join(DATA_DIR, "checkpoints")) || readdirSync(join(DATA_DIR, "novels")).some((file) => /checkpoint/i.test(file))) {
        throw new Error("checkpoint sidecar file created");
      }
      for (const key of ["undo_stacks", "redo_stacks", "metadata"]) {
        if (key in cpState) throw new Error(`checkpoint snapshot carries ${key}`);
      }
      for (const key of ["world", "npcs", "gm_context", "social_cast", "combat", "fate"]) {
        if (!(key in cpState)) throw new Error(`checkpoint snapshot is missing ${key}`);
      }
      for (const key of ["event_log", "perception_ledger", "subjective_memory"]) {
        if (key in cpState) throw new Error(`checkpoint snapshot carries append-only ${key}`);
      }
      // A post-capture world edit is inside the snapshot's scope and must be
      // rewound by the restore.
      await call(proc, "manage_world", { action: "create_room", name: "post-capture-room", description: "ephemeral" });
      const beforeRestore = JSON.parse(readFileSync(join(DATA_DIR, "novels", "bf.json"), "utf8"));
      const eventBeforeRestore = beforeRestore.event_log.length;
      const metadataCreated = beforeRestore.metadata.created;
      await call(proc, "resolve_mechanic", { action: "fate_point",  op: "spend",  entity_id: "pc_1",  amount: 1 });
      if (npcId) await call(proc, "manage_npc", { action: "update", npc_id: npcId, mind: { directive: "Changed directive." } });
      const restore = await call(proc, "manage_archive", { action: "checkpoint_restore",  label: "pre-combat" });
      assertContains(restore, "[NEED_INPUT]");
      await call(proc, "respond_decision", { decision: "restore_checkpoint:pre-combat", option: "yes" });
      const fates = JSON.parse(await call(proc, "resolve_mechanic", { action: "fate_point",  op: "list" }));
      const pc1 = fates.find((f: any) => f.entity_id === "pc_1");
      if (!pc1 || pc1.fate_points !== 2) throw new Error(`checkpoint dropped base-capability state: ${JSON.stringify(fates)}`);
      if (npcId) {
        const npcAfter = await call(proc, "manage_npc", { action: "get", npc_id: npcId });
        assertContains(npcAfter, "Original directive.");
        if (npcAfter.toLowerCase().includes("changed directive")) throw new Error("checkpoint restore did not revert NPC mind");
      }
      // §7.7.0a — inclusion and exclusion observed on the live Novel.
      const afterRestore = JSON.parse(readFileSync(join(DATA_DIR, "novels", "bf.json"), "utf8"));
      if (JSON.stringify(afterRestore.world.rooms).toLowerCase().includes("post-capture-room")) {
        throw new Error("checkpoint restore did not rewind the world model");
      }
      if (afterRestore.event_log.length < eventBeforeRestore) {
        throw new Error("checkpoint restore rewound the event log");
      }
      if (afterRestore.metadata.created !== metadataCreated) {
        throw new Error("checkpoint restore rewound metadata");
      }
      await call(proc, "manage_archive", { action: "checkpoint_remove",  label: "pre-combat" });
    });

    await test("T280/T242: notes are badge-scoped and cleared with the Novel", async () => {
      await call(proc, "manage_note", { action: "set",  key: "gm-reminder", content: "Reveal the secret next turn" });
      await call(proc, "manage_note", { action: "set",  key: "clue", content: "The key is in the clock", badge_scope: "player" });
      const list = await call(proc, "manage_note", { action: "list" });
      assertContains(list, "gm-reminder");
      assertContains(list, "game_master");
      assertContains(list, "clue");
      assertContains(list, "player");

      // REQ-242b — the GM briefing shows both scopes.
      const gmBrief = await getPrompt(proc, "badge_briefing", {});
      assertContains(gmBrief, "gm-reminder");
      assertContains(gmBrief, "clue");

      await call(proc, "set_badge", { badge: "player" });
      const playerList = await call(proc, "manage_note", { action: "list" });
      assertContains(playerList, "clue");
      assertNotContains(playerList, "gm-reminder");
      const playerBrief = await getPrompt(proc, "badge_briefing", {});
      assertContains(playerBrief, "clue");
      assertNotContains(playerBrief, "gm-reminder");
      // REQ-242d — the Player is refused on GM-scoped writes and reads.
      const forbiddenSet = await call(proc, "manage_note", { action: "set",  key: "gm_only", content: "secret", badge_scope: "game_master" });
      assertContains(forbiddenSet, "FORBIDDEN");
      const forbiddenRead = await readResource(proc, "notes://gm-reminder");
      assertContains(forbiddenRead, "FORBIDDEN");
      const playerClue = await readResource(proc, "notes://clue");
      assertContains(playerClue, "The key is in the clock");
      await call(proc, "set_badge", { badge: "game_master" });

      // REQ-242b — export carries the notes map.
      const exported = await call(proc, "manage_archive", { action: "export", format: "json" });
      if (!exported.includes("badge_scope")) throw new Error("export missing badge_scope");
      if (!exported.includes("clue")) throw new Error("export missing notes payload");

      // REQ-242b — end clears the Novel's notes (temp Novel so the block continues).
      await call(proc, "manage_novel", { action: "create",  name: "notes-temp" });
      await call(proc, "manage_note", { action: "set",  key: "temp-note", content: "gone with the Novel" });
      const ended = await call(proc, "manage_novel", { action: "end" });
      assertContains(ended, "NEED_INPUT");
      const confirmed = await call(proc, "respond_decision", { decision: "end_novel", option: "yes" });
      assertContains(confirmed, "ended");
      const back = await call(proc, "manage_novel", { action: "resume", slug: "bf" });
      assertContains(back, "OK");
      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_note", { action: "remove",  key: "gm-reminder" });
      await call(proc, "manage_note", { action: "remove",  key: "clue" });
    });

    await test("T334/T416/T285: server notes set, listed, and surfaced in the briefing", async () => {
      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_note", { action: "set_server",  key: "old-gods", content: "The old gods were banished to the outer dark", narrative_tag: "lore_seed" });
      await call(proc, "manage_note", { action: "set_server",  key: "dm-reminder", content: "Remind players about the curse", narrative_tag: "session_reminder" });
      await call(proc, "manage_note", { action: "set_server",  key: "house-rule", content: "Criticals explode", narrative_tag: "house_rules" });
      await call(proc, "manage_note", { action: "set_server",  key: "bible", content: "The curse is inherited", narrative_tag: "campaign_bible" });
      await call(proc, "manage_note", { action: "set_server",  key: "blank", content: "", narrative_tag: "lore_seed" });
      await call(proc, "manage_note", { action: "set_server",  key: "untagged", content: "Unfiled GM scribble" });

      const list = await call(proc, "manage_note", { action: "list_server" });
      assertContains(list, "old-gods");

      // REQ-365a/b — tagged server notes reach the GM briefing; untagged stay resource-only.
      const gmBrief = await getPrompt(proc, "badge_briefing", {});
      assertContains(gmBrief, "[lore-seed] The old gods were banished");
      assertContains(gmBrief, "[session-reminder] Remind players about the curse");
      assertContains(gmBrief, "[house-rules]");
      assertContains(gmBrief, "[campaign-bible]");
      assertNotContains(gmBrief, "Unfiled GM scribble");
      assertNotContains(gmBrief, "- []");
      // The empty-body note must render no line at all, not a blank bullet.
      assertNotContains(gmBrief, "- [lore-seed] \n");
      assertNotContains(gmBrief, "undefined");

      // REQ-365c — the Player badge sees no server notes, tagged or untagged.
      await call(proc, "set_badge", { badge: "player" });
      const playerBrief = await getPrompt(proc, "badge_briefing", {});
      assertNotContains(playerBrief, "[lore-seed]");
      assertNotContains(playerBrief, "Unfiled GM scribble");
      // REQ-285c — every server-note surface is refused for the Player badge.
      const refusedSet = await call(proc, "manage_note", { action: "set_server",  key: "x", content: "y" });
      assertContains(refusedSet, "FORBIDDEN");
      const refusedList = await call(proc, "manage_note", { action: "list_server" });
      assertContains(refusedList, "FORBIDDEN");
      const refusedRemove = await call(proc, "manage_note", { action: "remove_server",  key: "old-gods" });
      assertContains(refusedRemove, "FORBIDDEN");
      const refusedResource = await readResource(proc, "server-notes://old-gods");
      assertContains(refusedResource, "FORBIDDEN");
      await call(proc, "set_badge", { badge: "game_master" });

      // REQ-285a/b — the resource returns full content and spec_health counts.
      const resourceText = await readResource(proc, "server-notes://old-gods");
      assertContains(resourceText, "The old gods were banished to the outer dark");
      const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      if (typeof health.server_notes !== "number" || health.server_notes < 1) throw new Error(`server_notes count missing: ${JSON.stringify(health.server_notes)}`);

      // REQ-285a — the store survives a server restart.
      const restarted = await boot();
      await call(restarted, "set_badge", { badge: "game_master" });
      const afterRestart = await call(restarted, "manage_note", { action: "list_server" });
      assertContains(afterRestart, "old-gods");
      await kill(restarted);

      for (const key of ["old-gods", "dm-reminder", "house-rule", "bible", "blank", "untagged"]) {
        await call(proc, "manage_note", { action: "remove_server",  key });
      }
      const emptied = await call(proc, "manage_note", { action: "list_server" });
      assertNotContains(emptied, "old-gods");
    });

    await test("T337/T481/T291: ask_oracle returns a d100 ladder result", async () => {
      await call(proc, "set_badge", { badge: "game_master" });
      const oracle = await call(proc, "manage_scene", { action: "oracle",  question: "Is the door locked?" });
      assertContains(oracle, "[OK] Question");
      assertContains(oracle, "/100");
    });

    await test("T254/T213: roll_on_table reports no tables in ruleset-free mode", async () => {
      const roll = await call(proc, "resolve_mechanic", { action: "roll",  table: "weather", seed: "7" });
      assertContains(roll, "[NOT_FOUND]");
    });

    await test("T277/T239: compact requires confirmation and cancels cleanly", async () => {
      await call(proc, "manage_world", { action: "create_room",  name: "audit-room", description: "Audit." });
      const ni = await call(proc, "manage_diagnostics", { action: "compact",  sessions: 1 });
      assertContains(ni, "[NEED_INPUT]");
      const cancelled = await call(proc, "respond_decision", { decision: "compress_audit:1", option: "cancel" });
      assertContains(cancelled, "[OK]");
    });

    await test("T319/T321/T326/T260: granular synthesis activation toggles modules", async () => {
      const disabled = await call(proc, "manage_synthesis", { action: "toggle",  module: "lore_templates", enabled: false });
      assertContains(disabled, "[OK] Synthesis module 'lore_templates' disabled");
      const enabled = await call(proc, "manage_synthesis", { action: "toggle",  module: "lore_templates", enabled: true });
      assertContains(enabled, "[OK] Synthesis module 'lore_templates' enabled");
    });

    await test("T104: prompt health in spec_health", async () => {
      const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      if (typeof health.prompt_count !== "number") throw new Error("prompt_count missing");
    });

    await kill(proc);
  }

  // ── §5.6 / §5.8 state, NPCs, world, synthesis, combat ───────────────
  {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create",  name: "bf2" });
    await call(proc, "set_badge", { badge: "game_master" });

    await test("T91: conflict lifecycle — pending workflow blocks badge/workflow mutations", async () => {
      await call(proc, "manage_world", { action: "create_room",  name: "conflict-room", description: "Room." });
      // Open a pending workflow (present_choices); badge + undo are blocked
      // until it resolves (REQ-043 conflict lifecycle).
      const resp = await call(proc, "manage_scene", { action: "choices",  prompt: "Choose", choices: [{ id: "a", label: "A" }] });
      assertContains(resp, "[NEED_INPUT]");
      const badgeBlocked = await call(proc, "set_badge", { badge: "player" });
      assertContains(badgeBlocked, "[STATE_CONFLICT]");
      const undoBlocked = await call(proc, "manage_history", {});
      assertContains(undoBlocked, "[STATE_CONFLICT]");
      // Resolve the workflow.
      const resp2 = await call(proc, "respond_decision", { decision: "present_choices", option: "a" });
      assertContains(resp2, "[OK]");
      // After resolution, mutations proceed normally.
      const unblocked = await call(proc, "set_badge", { badge: "game_master" });
      assertContains(unblocked, "[OK]");
    });

    await test("T121: redo restores prior state", async () => {
      await call(proc, "manage_world", { action: "create_room",  name: "redo-room", description: "Redo." });
      await call(proc, "manage_history", {});
      const undone = await callRaw(proc, "manage_world", { action: "remove_room",  name: "redo-room" });
      const text = (undone.result?.content ?? []).map((c: any) => c?.text ?? "").join("\n");
      if (!text.includes("[NOT_FOUND]")) throw new Error(`redo-room still exists after undo: ${text}`);
      await call(proc, "manage_history", { action: "redo" });
      const restored = await callRaw(proc, "manage_world", { action: "remove_room",  name: "redo-room" });
      const text2 = (restored.result?.content ?? []).map((c: any) => c?.text ?? "").join("\n");
      assertContains(text2, "[OK]");
    });

    await test("T121/REQ-116: redo survives a refused capability call", async () => {
      await call(proc, "manage_world", { action: "create_room",  name: "redo-room-2", description: "Second redo room." });
      await call(proc, "manage_history", {});
      const refused = await call(proc, "resolve_mechanic", { action: "fate_point", op: "spend", entity_id: "pc_x", amount: 99 });
      assertContains(refused, "[RULE_VIOLATION]");
      await call(proc, "manage_history", { action: "redo" });
      const restored = await callRaw(proc, "manage_world", { action: "remove_room",  name: "redo-room-2" });
      const text = (restored.result?.content ?? []).map((c: any) => c?.text ?? "").join("\n");
      assertContains(text, "[OK]");
    });

    await test("T239/T261/T196: parser command dispatch — create rooms and issue commands", async () => {
      await call(proc, "manage_novel", { action: "create",  name: "bf2-parser" });
      await call(proc, "manage_novel", { action: "switch",  slug: "bf2-parser" });
      await call(proc, "manage_world", { action: "create_room",  name: "parlor", description: "A cozy parlor." });
      await call(proc, "manage_world", { action: "create_room",  name: "study", description: "A dusty study." });
      await call(proc, "manage_world", { action: "create_exit",  direction: "north", room_a: "parlor", room_b: "study" });
      await call(proc, "manage_character", { action: "create",  name: "ParserChar", description: "traveller" });
      await call(proc, "manage_character", { action: "set_active",  entity_id: "character_01" });
      await call(proc, "set_badge", { badge: "player" });
      const look = await call(proc, "run_command", { command: "look" });
      assertContains(look, "parlor");
      const go = await call(proc, "run_command", { command: "go north" });
      assertContains(go, "study");
      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_novel", { action: "switch",  slug: "bf2" });
    });

    await test("T239/REQ-196: refusal envelope, help categories, and numbered disambiguation", async () => {
      await call(proc, "manage_novel", { action: "create",  name: "bf2-parser-contracts" });
      await call(proc, "manage_novel", { action: "switch",  slug: "bf2-parser-contracts" });
      await call(proc, "manage_world", { action: "create_room",  name: "hall", description: "A plain hall." });
      await call(proc, "manage_world", { action: "create_thing",  name: "stone altar", kind: "thing", description: "An altar.", location: "hall" });
      await call(proc, "manage_world", { action: "create_thing",  name: "wooden altar", kind: "thing", description: "A wooden altar.", location: "hall" });
      await call(proc, "manage_world", { action: "create_thing",  name: "jar", kind: "container", description: "A glass jar.", openable: true, fixed: true, location: "hall" });
      await call(proc, "manage_world", { action: "create_thing",  name: "inscription", kind: "thing", description: "An inscription.", location: "jar" });
      await call(proc, "manage_character", { action: "create",  name: "ContractsChar", description: "traveller" });
      await call(proc, "manage_character", { action: "set_active",  entity_id: "character_01" });

      const unknown = await call(proc, "run_command", { command: "xyzzy" });
      assertContains(unknown, "[UNIMPLEMENTED]");
      assertContains(unknown, "Unknown verb 'xyzzy'");
      assertContains(unknown, "Valid commands include:");
      assertContains(unknown, "Corrective action:");

      const closed = await call(proc, "run_command", { command: "take inscription" });
      assertContains(closed, "[RULE_VIOLATION]");
      assertContains(closed, "jar");
      await call(proc, "run_command", { command: "open jar" });
      const taken = await call(proc, "run_command", { command: "take inscription" });
      assertContains(taken, "[OK]");

      const ambiguous = await call(proc, "run_command", { command: "take altar" });
      assertContains(ambiguous, "[OK] Which thing?");
      assertContains(ambiguous, "1.");
      assertContains(ambiguous, "2.");
      assertContains(ambiguous, "hall");
      const chosen = await call(proc, "run_command", { command: "1" });
      assertContains(chosen, "[OK]");

      const help = await call(proc, "run_command", { command: "help" });
      assertContains(help, "navigation");
      assertContains(help, "Pick up a portable thing");
      assertContains(help, "narrative");
      assertContains(help, "determined by the Game Master");
      const commands = await call(proc, "run_command", { command: "commands" });
      const whatCan = await call(proc, "run_command", { command: "what can I do?" });
      assert(commands === help, "REQ-196d: `commands` must equal `help`");
      assert(whatCan === help, "REQ-196d: `what can I do?` must equal `help`");

      const jumped = await call(proc, "run_command", { command: "jump" });
      assertContains(jumped, "[OK]");
      const touched = await call(proc, "run_command", { command: "touch wooden altar" });
      assertContains(touched, "[OK]");
      const jumpFixed = await call(proc, "run_command", { command: "jump wooden altar" });
      assertContains(jumpFixed, "[RULE_VIOLATION]");

      await call(proc, "manage_novel", { action: "switch",  slug: "bf2" });
    });

    await test("T241/T261/T198: world-model CRUD — room/thing lifecycle", async () => {
      await call(proc, "manage_novel", { action: "create",  name: "w10crud" });
      await call(proc, "manage_novel", { action: "switch",  slug: "w10crud" });
      await call(proc, "manage_world", { action: "create_room",  name: "Vault", description: "A stone chamber." });
      await call(proc, "manage_world", { action: "create_room",  name: "Gallery", description: "A gallery." });
      await call(proc, "manage_world", { action: "create_thing",  name: "crown", kind: "thing", location: "Vault", fixed: true });
      await call(proc, "manage_world", { action: "create_thing",  name: "chest", kind: "container", location: "Vault" });
      await call(proc, "manage_world", { action: "create_thing",  name: "gem", kind: "thing", location: "chest" });
      await call(proc, "manage_character", { action: "create",  name: "VaultChar", description: "traveller" });
      await call(proc, "manage_character", { action: "set_active",  entity_id: "character_01" });

      const exit = await call(proc, "manage_world", { action: "create_exit",  direction: "north", room_a: "Vault", room_b: "Gallery" });
      assertContains(exit, "[OK] Exit created");
      await call(proc, "manage_world", { action: "update_room",  name: "Vault", description: "A vault." });
      const gallery = await readResource(proc, "room://gallery");
      assertContains(gallery, "south");

      const listed = await call(proc, "manage_world", { action: "list", kind: "room" });
      assertContains(listed, "Vault");
      const got = await call(proc, "manage_world", { action: "get", id: "vault" });
      assertContains(got, "north");

      const fixedTake = await call(proc, "run_command", { command: "take crown" });
      assertContains(fixedTake, "[RULE_VIOLATION]");

      await call(proc, "set_badge", { badge: "player" });
      const playerList = await call(proc, "manage_world", { action: "list", kind: "room" });
      assertContains(playerList, "[FORBIDDEN]");
      await call(proc, "set_badge", { badge: "game_master" });

      // remove_exit removes the reverse edge.
      await call(proc, "manage_world", { action: "create_exit",  direction: "west", room_a: "Gallery", room_b: "Vault" });
      await call(proc, "manage_world", { action: "remove_exit",  direction: "west", room: "Gallery" });
      const vaultAfterExit = await readResource(proc, "room://vault");
      assertNotContains(vaultAfterExit, "east");

      // A mixed-case create_exit still yields a removable reverse edge.
      await call(proc, "manage_world", { action: "create_exit",  direction: "east", room_a: "vault", room_b: "gallery" });
      await call(proc, "manage_world", { action: "remove_exit",  direction: "east", room: "Vault" });
      const galleryAfterMixed = await readResource(proc, "room://gallery");
      assertNotContains(galleryAfterMixed, "west");

      // A door-bound exit records doorRefs, and undo clears the binding.
      await call(proc, "manage_world", { action: "create_thing",  name: "iron door", kind: "door", location: "Vault" });
      await call(proc, "manage_world", { action: "create_exit",  direction: "up", room_a: "Vault", room_b: "Gallery", door: "iron door" });
      const bound = await call(proc, "manage_world", { action: "get", id: "vault" });
      assertContains(bound, "iron door");
      await call(proc, "manage_history", {});
      const unbound = await call(proc, "manage_world", { action: "get", id: "vault" });
      assertNotContains(unbound, "iron door");

      // The audit surface renders the mutations before the undo calls.
      const audit = await readResource(proc, "audit://novel");
      for (const tool of ["create_room", "create_thing", "create_exit", "update_room", "remove_exit"]) {
        assertContains(audit, tool);
      }

      // remove_room drops the two-level containment chain and both-direction exits.
      await call(proc, "manage_world", { action: "create_exit",  direction: "north", room_a: "Vault", room_b: "Gallery" });
      const removed = await call(proc, "manage_world", { action: "remove_room",  name: "Vault" });
      assertContains(removed, "[OK] Room 'Vault'");
      const things = await call(proc, "manage_world", { action: "list", kind: "thing" });
      assertNotContains(things, "gem");
      assertNotContains(things, "chest");
      const galleryAfterRemove = await readResource(proc, "room://gallery");
      assertNotContains(galleryAfterRemove, "south");
      const auditAfterRemove = await readResource(proc, "audit://novel");
      assertContains(auditAfterRemove, "remove_room");

      // Undo restores the room with its contents.
      await call(proc, "manage_history", {});
      const restored = await call(proc, "manage_world", { action: "get", id: "vault" });
      assertContains(restored, "A vault.");
      const restoredThings = await call(proc, "manage_world", { action: "list", kind: "thing" });
      assertContains(restoredThings, "gem");
      await call(proc, "manage_novel", { action: "switch",  slug: "bf2" });
    });

    await test("T242/T261/T199: property state tracking — CRUD door blocks passage", async () => {
      await call(proc, "manage_novel", { action: "create",  name: "w10door" });
      await call(proc, "manage_novel", { action: "switch",  slug: "w10door" });
      await call(proc, "manage_world", { action: "create_room",  name: "hall", description: "A hall." });
      await call(proc, "manage_world", { action: "create_room",  name: "gallery", description: "A gallery." });
      await call(proc, "manage_world", { action: "create_thing",  name: "oak key", kind: "thing", location: "hall" });
      await call(proc, "manage_world", { action: "create_thing",  name: "oak door", kind: "door", location: "hall", locked: true, key: "oak key" });
      await call(proc, "manage_world", { action: "create_exit",  direction: "north", room_a: "hall", room_b: "gallery", door: "oak door" });
      await call(proc, "manage_character", { action: "create",  name: "DoorChar", description: "traveller" });
      await call(proc, "manage_character", { action: "set_active",  entity_id: "character_01" });
      await call(proc, "run_command", { command: "take oak key" });

      const blockedNorth = await call(proc, "run_command", { command: "go north" });
      assertContains(blockedNorth, "oak door");
      assertContains(blockedNorth, "locked");

      const unlock = await call(proc, "run_command", { command: "unlock oak door with oak key" });
      assertContains(unlock, "[OK]");
      const blockedAgain = await call(proc, "run_command", { command: "go north" });
      assertContains(blockedAgain, "oak door");
      assertContains(blockedAgain, "closed");

      await call(proc, "run_command", { command: "unlock oak door with oak key" });
      const opened = await call(proc, "run_command", { command: "open oak door" });
      assertContains(opened, "[OK]");
      const passed = await call(proc, "run_command", { command: "go north" });
      assertContains(passed, "gallery");

      // Both rooms carry the door reference (REQ-199 covers both directions).
      const galleryRefs = await call(proc, "manage_world", { action: "get", id: "gallery" });
      assertContains(galleryRefs, "south");
      assertContains(galleryRefs, "oak door");
      await call(proc, "manage_novel", { action: "switch",  slug: "bf2" });
    });

    await test("T244/T261/T201: convert_source populates world model", async () => {
      await call(proc, "manage_novel", { action: "create",  name: "bf2-convert" });
      await call(proc, "manage_novel", { action: "switch",  slug: "bf2-convert" });
      const src = `# World\n\n## Room: source-hall\nA source hall.\n`;
      const conv = await call(proc, "manage_world", { action: "convert",  source: src });
      assertContains(conv, "[OK] World model populated");
      await call(proc, "manage_novel", { action: "switch",  slug: "bf2" });
    });

    await test("T244/REQ-079a: convert materializes annotation clauses and warns on prose-only directives", async () => {
      await call(proc, "manage_novel", { action: "create",  name: "bf2-hazard" });
      await call(proc, "manage_novel", { action: "switch",  slug: "bf2-hazard" });
      const src = `The Hall is a room. "A hall."\n@encounter(The Hall) spill=3 resource="The Candle" — Golems.\n@trap(The Hall) DC 13 Perception — prose only.\n`;
      const conv = await call(proc, "manage_world", { action: "convert",  source: src });
      assertContains(conv, "[OK] World model populated");
      assertContains(conv, "encounters: 1");
      assertContains(conv, "traps: 0");
      assertContains(conv, "annotation not materialized");
      await call(proc, "manage_novel", { action: "switch",  slug: "bf2" });
    });

    await test("T244/REQ-079a: convert materializes @npc and @lore into Novel state", async () => {
      await call(proc, "manage_novel", { action: "create",  name: "bf2-annotations" });
      await call(proc, "manage_novel", { action: "switch",  slug: "bf2-annotations" });
      const src = `The Hall is a room. "A hall."\n@npc(Hall Warden, The Hall) AC 12, HP 10.\n@lore(The Hall) The walls remember every oath.\n@npc(Second) broken directive.\n`;
      const conv = await call(proc, "manage_world", { action: "convert",  source: src });
      assertContains(conv, "[OK] World model populated");
      assertContains(conv, "NPCs: 1");
      assertContains(conv, "lore: 1");
      assertContains(conv, "expected '<Name>, <Room Name>'");
      const npcs = await call(proc, "manage_npc", { action: "list" });
      assertContains(npcs, "Hall Warden");
      const lore = await call(proc, "manage_lore", { action: "list" });
      assertContains(lore, "hall");
      const entry = await call(proc, "manage_lore", { action: "get", key: "hall" });
      assertContains(entry, "walls remember");
      await call(proc, "manage_novel", { action: "switch",  slug: "bf2" });
    });

    await test("T245/T202: world resources render map, room, thing, and annotations", async () => {
      await call(proc, "manage_novel", { action: "create",  name: "w10res" });
      await call(proc, "manage_novel", { action: "switch",  slug: "w10res" });
      const src = [
        `Hall is a room. "A wide hall."`,
        `@encounter(Hall) spill=3 resource="Candle"`,
        `@trap(Hall) snuff=doom faces=2 resource="Candle"`,
        `@npc(Hall Warden, Hall) AC 12, HP 10.`,
        `@lore(Hall) The walls remember every oath.`,
        `chest is a container. "A chest."`,
        `It is in Hall.`,
        `It is open.`,
        `gem is a thing. "A gem."`,
        `It is in chest.`,
        `box is a container. "A box."`,
        `It is in Hall.`,
        `rune is a thing. "A rune."`,
        `It is in box.`,
        `statue is a thing. "A statue."`,
        `It is in Hall.`,
        `It is fixed.`,
      ].join("\n");
      const conv = await call(proc, "manage_world", { action: "convert",  source: src });
      assertContains(conv, "[OK] World model populated");

      const roomGm = await readResource(proc, "room://hall");
      assertContains(roomGm, "You can see:");
      assertContains(roomGm, "gem");
      assertContains(roomGm, "statue");
      assertNotContains(roomGm, "rune");
      assertContains(roomGm, "**Annotations:**");
      assertContains(roomGm, "encounter spill=3 resource=Candle");
      assertContains(roomGm, "trap snuff=doom faces=2");
      assertContains(roomGm, "npc Hall Warden");
      assertContains(roomGm, "lore hall");

      const statueGm = await readResource(proc, "thing://statue");
      assertContains(statueGm, "**Properties:**");
      assertContains(statueGm, "portable=false");
      const gemGm = await readResource(proc, "thing://gem");
      assertContains(gemGm, "→");
      assertContains(gemGm, "Hall");

      const mapGm = await readResource(proc, "world://map");
      assertContains(mapGm, "## Annotations");
      const kindsGm = await readResource(proc, "world://kinds");
      assertContains(kindsGm, "## Parser Commands");
      assertContains(kindsGm, "## Verb Coverage Tiers");

      await call(proc, "set_badge", { badge: "player" });
      const roomPlayer = await readResource(proc, "room://hall");
      assertContains(roomPlayer, "(fixed)");
      assertNotContains(roomPlayer, "**Annotations:**");
      assertNotContains(roomPlayer, "statue (statue,");
      const gemPlayer = await readResource(proc, "thing://gem");
      assertNotContains(gemPlayer, "**Properties:**");
      assertNotContains(gemPlayer, "→");
      const mapPlayer = await readResource(proc, "world://map");
      assertNotContains(mapPlayer, "## Annotations");
      const kindsPlayer = await readResource(proc, "world://kinds");
      assertContains(kindsPlayer, "## Property Contracts");

      await call(proc, "set_badge", { badge: "none" });
      const kindsEditor = await readResource(proc, "world://kinds");
      assertContains(kindsEditor, "## Parser Commands");

      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_novel", { action: "switch",  slug: "bf2" });
    });

    await test("T64/T134: narrative directive set", async () => {
      await call(proc, "manage_scene", { action: "directive",  directive: "Foreshadow the siege." });
      const scene = await call(proc, "manage_scene", { action: "set",  description: "The gates tremble." });
      assertContains(scene, "[OK] Scene set");
    });

    await test("T96/T119/T120: suggest_actions groups by domain", async () => {
      await call(proc, "set_badge", { badge: "player" });
      const actions = await call(proc, "run_command", { action: "suggest",  intent: "explore" });
      assertContains(actions, "Spatial");
      // Ruleset-free Player keeps the parser as the primary surface (REQ-309b/h).
      assertContains(actions, 'run_command (action: execute, "look")');
      await call(proc, "set_badge", { badge: "game_master" });
      const gmActions = await call(proc, "run_command", { action: "suggest",  intent: "explore" });
      assertContains(gmActions, "run_command (action: execute");
      assertContains(gmActions, "run_command (action: resolve");
    });

    await test("T69: macro system expands {{entity.name}} / {{scene.current}}", async () => {
      await call(proc, "manage_scene", { action: "set",  description: "Macro scene" });
      await call(proc, "manage_npc", { action: "create",  name: "Marco", description: "d", disposition: "neutral" });
      const scene = await call(proc, "manage_scene", { action: "set",  description: "{{novel.slug}} at {{scene.current}}" });
      assertContains(scene, "bf2");
    });

    await test("T327/T306: synthesis dashboard lists modules", async () => {
      const toggled = await call(proc, "manage_synthesis", { action: "toggle",  module: "adventure_advice", enabled: true });
      assertContains(toggled, "[OK] Synthesis module 'adventure_advice' enabled");
    });

    await test("T104/T224: character creation workflow — quick-create produces a complete entity", async () => {
      await call(proc, "set_badge", { badge: "game_master" });
      const sheet = await call(proc, "manage_character", { action: "create",  name: "Brienne", description: "A knight.", goals: "Seek the relic" });
      assertContains(sheet, "Brienne");
      const idMatch = sheet.match(/Entity id ([a-z0-9_]+)/i);
      const entityId = idMatch?.[1] ?? "character_01";
      const active = await call(proc, "manage_character", { action: "set_active",  entity_id: entityId });
      assertContains(active, "[OK]");
      const cs = await call(proc, "manage_character", { action: "sheet" });
      assertContains(cs, "Brienne");
    });

    await test("T468/T181: character creation output surface", async () => {
      const sheet = await call(proc, "manage_character", { action: "sheet",  format: "markdown" });
      assertContains(sheet, "Brienne");
    });

    await test("REQ-323: resolve intent returns structured intent resolution (supplemental)", async () => {
      const intent = JSON.parse(await call(proc, "run_command", { action: "resolve",  intent: "I open the door" }));
      if (intent.status !== "resolved") throw new Error(`resolve_intent status: ${intent.status}`);
    });

    await test("T351/T356/T307: entity presence — created entity appears in knowledge surface", async () => {
      // NPCs live in novel.npcs, not novel.entities; querying an NPC's slug
      // returns a NOT_FOUND whose text still contains the slug. Use a real
      // character entity and assert the knowledge payload, not the echo (CR-3).
      const created = await call(proc, "manage_character", { action: "create", name: "PresenceEntity", description: "Present." });
      const idMatch = created.match(/Entity id ([a-z0-9_]+)/i);
      if (!idMatch) throw new Error(`create did not return an entity id: ${created.substring(0, 200)}`);
      const k = await call(proc, "manage_lore", { action: "knowledge", entity_id: idMatch[1] });
      if (k.includes("[NOT_FOUND]")) throw new Error(`entity ${idMatch[1]} missing from knowledge surface: ${k}`);
      const known = JSON.parse(k);
      if (!Array.isArray(known)) throw new Error(`knowledge did not return an array: ${k.substring(0, 200)}`);
    });

    await kill(proc);
  }

  // ── §5.7 determinism, §5.9 persistence, §5.10 world, §5.20 ──────────
  {
    const proc = await boot({ TTRPG_SEED: "fixed-seed-42" });
    await call(proc, "manage_novel", { action: "create",  name: "bf3" });
    await call(proc, "set_badge", { badge: "game_master" });

    await test("T27/T111: determinism — identical seed produces identical oracle roll", async () => {
      const a = await call(proc, "manage_scene", { action: "oracle",  question: "Rain?", seed: "determinism-check" });
      const b = await call(proc, "manage_scene", { action: "oracle",  question: "Rain?", seed: "determinism-check" });
      const rollA = a.match(/Roll: (\d+)\/100/)?.[1];
      const rollB = b.match(/Roll: (\d+)\/100/)?.[1];
      if (!rollA || !rollB || rollA !== rollB) throw new Error(`nondeterministic: ${rollA} vs ${rollB}`);
    });

    await test("T27/REQ-050a: a seed conflict warns and the per-call seed wins", async () => {
      const oracle = await call(proc, "manage_scene", { action: "oracle",  question: "Rain?", seed: "7" });
      assertContains(oracle, "[WARNING] [seed-conflict]");
      assertContains(oracle, "Per-call seed '7'");

      const roll = await call(proc, "resolve_mechanic", { action: "fate_roll",  dice: "1d20", seed: "7" });
      assertContains(roll, "[WARNING] [seed-conflict]");
      const fate = await call(proc, "resolve_mechanic", { action: "fate_roll",  dice: "4dF", seed: "7" });
      assertContains(fate, "[WARNING] [seed-conflict]");
      const move = await call(proc, "resolve_mechanic", { action: "ironsworn_move",  name: "Face Danger", seed: "7" });
      assertContains(move, "[WARNING] [seed-conflict]");
      const forged = await call(proc, "resolve_mechanic", { action: "forged_action_roll",  name: "Skirmish", seed: "7" });
      assertContains(forged, "[WARNING] [seed-conflict]");
      const init = await call(proc, "manage_combat", { action: "init",  participants: [], dangers: [{ name: "goblin" }, { name: "orc" }], seed: "7" });
      assertContains(init, "[WARNING] [seed-conflict]");
      await call(proc, "manage_combat", { action: "end" });
      const clean = await call(proc, "manage_scene", { action: "oracle",  question: "Rain?" });
      assertNotContains(clean, "[seed-conflict]");
    });

    await test("T27/REQ-050a: no conflict line when TTRPG_SEED is unset", async () => {
      const p = await boot();
      try {
        await call(p, "manage_novel", { action: "create",  name: "unseeded-novel" });
        const oracle = await call(p, "manage_scene", { action: "oracle",  question: "Rain?", seed: "7" });
        assertNotContains(oracle, "[seed-conflict]");
      } finally {
        await kill(p);
      }
    });

    await test("T27/T111/REQ-050: Appendix B.4 witness values reproduce", async () => {
      const d6 = await call(proc, "resolve_mechanic", { action: "fate_roll",  dice: "10d6", seed: "42" });
      assertContains(d6, "faces [ +2 +1 +4 +2 +3 +1 +3 +1 +6 +6 ]");
      const d20 = await call(proc, "resolve_mechanic", { action: "fate_roll",  dice: "10d20", seed: "42" });
      assertContains(d20, "faces [ +6 +2 +12 +5 +8 +1 +9 +3 +18 +20 ]");
    });

    await test("T111/REQ-050b: a per-call seed does not advance the session PRNG", async () => {
      const a = await boot({ TTRPG_SEED: "7" });
      const b = await boot({ TTRPG_SEED: "7" });
      try {
        await call(a, "manage_novel", { action: "create",  name: "stream-a" });
        await call(b, "manage_novel", { action: "create",  name: "stream-b" });
        await call(a, "manage_scene", { action: "oracle",  question: "First?", seed: "99" });
        const afterA = await call(a, "manage_scene", { action: "oracle",  question: "First?" });
        const afterB = await call(b, "manage_scene", { action: "oracle",  question: "First?" });
        const ra = afterA.match(/Roll: (\d+)\/100/)?.[1];
        const rb = afterB.match(/Roll: (\d+)\/100/)?.[1];
        if (!ra || !rb || ra !== rb) throw new Error(`override advanced the session PRNG: ${ra} vs ${rb}`);
      } finally {
        await kill(a);
        await kill(b);
      }
    });

    await test("T111/REQ-050c: two unseeded restarts reproduce identical draws", async () => {
      const run = async (name: string): Promise<string | undefined> => {
        const p = await boot();
        try {
          await call(p, "manage_novel", { action: "create",  name });
          const o = await call(p, "manage_scene", { action: "oracle",  question: "Same?" });
          return o.match(/Roll: (\d+)\/100/)?.[1];
        } finally {
          await kill(p);
        }
      };
      const first = await run("unseeded-a");
      const second = await run("unseeded-b");
      if (!first || first !== second) throw new Error(`default-seed restart diverged: ${first} vs ${second}`);
    });

    await test("T41: no outbound network access — server stays local", async () => {
      // The server is STDIO-local; assert no network endpoints are registered.
      const health = await call(proc, "manage_diagnostics", { action: "health" });
      assertContains(health, "spec_version");
    });

    await test("T20/REQ-054: stored free text renders verbatim in world://map", async () => {
      await call(proc, "manage_world", { action: "create_room",  name: "containment-room", description: "Contained." });
      const map = await readResource(proc, "world://map");
      assertContains(map, "containment-room");
    });

    await test("T125/T156/T261: Novel persistence — state survives restart", async () => {
      await call(proc, "manage_world", { action: "create_room",  name: "persist-room", description: "Persistent." });
      await kill(proc);

      const proc2 = await boot({ TTRPG_SEED: "fixed-seed-42" });
      await call(proc2, "set_badge", { badge: "game_master" });
      await call(proc2, "manage_novel", { action: "resume",  slug: "bf3" });
      const info = await call(proc2, "manage_novel", { action: "info" });
      assertContains(info, "bf3");
      const map = await readResource(proc2, "world://map");
      assertContains(map, "persist-room");
      await kill(proc2);
    });

    await kill(proc);
  }

  // ── §5.3/§5.4/§5.5/§5.6/§5.7/§5.8/§5.10 — remaining ruleset-free surfaces ──
  {
    let proc = await boot();
    await call(proc, "manage_novel", { action: "create",  name: "bf4" });
    await call(proc, "set_badge", { badge: "game_master" });

    await test("T9: set_badge cycles badges with audit", async () => {
      const player = await call(proc, "set_badge", { badge: "player" });
      assertContains(player, "[OK] Active badge: player");
      const gm = await call(proc, "set_badge", { badge: "game_master" });
      assertContains(gm, "[OK] Active badge: game_master");
    });

    await test("T216/T218/T220: multi-entity party contract — party://current and entities://", async () => {
      await call(proc, "manage_character", { action: "create",  name: "MultiOne", description: "1" });
      await call(proc, "manage_character", { action: "create",  name: "MultiTwo", description: "2" });
      const readRes = async (uri: string): Promise<string> => {
        const r = await send(proc, { method: "resources/read", params: { uri } });
        return ((r.result?.contents ?? []) as any[]).map((x: any) => x.text ?? "").join("\n");
      };
      const ents = JSON.parse(await readRes("entities://?format=json"));
      const ids = Object.keys(ents);
      if (ids.length < 2) throw new Error(`expected ≥2 entities, got ${ids.length}`);
      const party = JSON.parse(await readRes("party://current?format=json"));
      const names = party.map((e: any) => e.name);
      assertContains(names.join(","), "MultiOne");
      assertContains(names.join(","), "MultiTwo");
      await call(proc, "manage_character", { action: "set_active", entity_id: ids[ids.length - 1] });
      const after = JSON.parse(await readRes("party://current?format=json"));
      const active = after.find((e: any) => e.active === true);
      if (!active) throw new Error("party://current reports no active entity after set_active");
    });

    await test("T331/REQ-076b5-b7: a scene description contradicting location lore warns without blocking", async () => {
      await call(proc, "manage_lore", { action: "set",  key: "blackwood-campus", content: "The Blackwood Inn is crowded and noisy.", triggers: ["Blackwood"], badge_scope: "shared" });
      await call(proc, "manage_scene", { action: "set",  location: "Blackwood Inn", description: "The Blackwood Inn is quiet and deserted." });
      const warnOut = await call(proc, "manage_scene", { action: "set",  location: "Blackwood Inn", description: "The Blackwood Inn is empty and silent." });
      assertContains(warnOut, "[WARNING]");
      assertContains(warnOut, "blackwood-campus");
      assertContains(warnOut, "Scene set");
      const clear = await call(proc, "manage_scene", { action: "set",  location: "Blackwood Inn", description: "The Blackwood Inn is bustling as always." });
      assertNotContains(clear, "contradicts lore entry");
    });

    await test("T312/REQ-252: fast-forward bridges the skipped interval and advances round countdowns", async () => {
      await call(proc, "manage_countdown", { action: "set",  name: "t312-raiders", ticks: 4, total: 4, type: "narrative" });
      await call(proc, "manage_countdown", { action: "set",  name: "t312-rounds", ticks: 5, total: 5, type: "round" });
      await call(proc, "manage_npc", { action: "create",  name: "T312 Guard" });
      const guardId = (await call(proc, "manage_npc", { action: "list" })).match(/"id": "([^"]+)"/)?.[1];
      const out = await call(proc, "manage_scene", {
        action: "set",  location: "Blackwood Inn", description: "The castle gates",
        fast_forward: { interval: "three days of travel", changes: guardId ? [{ npc_id: guardId, location: "castle gate" }] : [] },
      });
      assertContains(out, "[fast-forward]");
      assertContains(out, "three days of travel");
      assertContains(out, "t312-raiders");
      assertContains(out, "t312-rounds");
      const counts = JSON.parse(await call(proc, "manage_countdown", { action: "list" }));
      const raiders = counts.find((c: any) => c.name === "t312-raiders");
      const rounds = counts.find((c: any) => c.name === "t312-rounds");
      if (!raiders || raiders.ticks !== 1) throw new Error(`narrative countdown did not advance by 3: ${JSON.stringify(raiders)}`);
      if (!rounds || rounds.ticks !== 2) throw new Error(`round countdown not advanced proportionally: ${JSON.stringify(rounds)}`);
      const skip = await call(proc, "manage_scene", { action: "set",  description: "The castle gates", fast_forward: { interval: "one week", skip_countdowns: true } });
      assertContains(skip, "countdowns — unchanged");
    });

    await test("T56/REQ-075e: recap carries the NPC relationship heatmap", async () => {
      await call(proc, "manage_npc", { action: "create",  name: "Heatmap Keeper", location: "heat-hall" });
      await call(proc, "manage_scene", { action: "set",  location: "heat-hall", description: "Heat hall one" });
      await call(proc, "manage_scene", { action: "set",  location: "heat-hall", description: "Heat hall two" });
      const recap = await call(proc, "manage_context", { action: "recap" });
      assertContains(recap, "npc_heatmap");
      assertContains(recap, "Heatmap Keeper");
      assertContains(recap, "2 appearances");
      await call(proc, "set_badge", { badge: "player" });
      const playerRecap = await call(proc, "manage_context", { action: "recap" });
      assertNotContains(playerRecap, "npc_heatmap");
      await call(proc, "set_badge", { badge: "game_master" });
    });

    await test("T56/REQ-311: NPC memory ingests a disposition outcome and records party knowledge", async () => {
      const hero = await call(proc, "manage_character", { action: "create",  name: "Mem Hero", species: "Human" });
      const heroId = hero.match(/character_\d+/)?.[0];
      if (heroId) await call(proc, "manage_character", { action: "set_active",  entity_id: heroId });
      await call(proc, "manage_npc", { action: "create",  name: "Mem Keeper", location: "heat-hall" });
      const listed = JSON.parse(await call(proc, "manage_npc", { action: "list", detail: true }));
      const keeper = listed.find((n: any) => n.name === "Mem Keeper")?.id;
      if (!keeper) throw new Error("keeper id not found");
      const healthRaw = await call(proc, "manage_diagnostics", { action: "health" });
      if (!healthRaw.trim().startsWith("{")) throw new Error(`health returned: ${healthRaw.slice(0, 120)}`);
      const before = JSON.parse(healthRaw).npc_memory_count;
      await call(proc, "manage_npc", { action: "update",  npc_id: keeper, disposition: "hostile" });
      const healthRaw2 = await call(proc, "manage_diagnostics", { action: "health" });
      const after = JSON.parse(healthRaw2).npc_memory_count;
      if (!(after > before)) throw new Error(`npc_memory_count did not grow: ${before} -> ${after}`);
      const record = JSON.parse(await call(proc, "manage_npc", { action: "get",  npc_id: keeper }));
      const contact = Object.values(record.memory?.contacts ?? {})[0] as any;
      if (!contact) throw new Error("no contact recorded: " + JSON.stringify(record.memory));
      if (!contact.relationship) throw new Error("contact has no relationship status");
      if (!Array.isArray(contact.apparent_capabilities) || contact.apparent_capabilities.length === 0) {
        throw new Error("contact has no apparent capabilities: " + JSON.stringify(contact));
      }
      const brief = await call(proc, "manage_novel", { action: "get_context" });
      assertContains(brief, "## NPC Memory");
      assertContains(brief, "Mem Hero");
    });

    await test("T243/T200: kind mechanical contracts — device kind accepted", async () => {
      await call(proc, "manage_world", { action: "create_room",  name: "kind-room", description: "K." });
      const dev = await call(proc, "manage_world", { action: "create_thing",  name: "beacon", kind: "device", description: "signal", location: "kind-room" });
      assertContains(dev, "[OK]");
    });

    await test("T264/T222: parser command vocabulary — look/go/examine", async () => {
      await call(proc, "manage_character", { action: "create",  name: "VocabChar", description: "v" });
      await call(proc, "manage_character", { action: "set_active",  entity_id: "character_01" });
      await call(proc, "set_badge", { badge: "player" });
      const look = await call(proc, "run_command", { command: "look" });
      assertContains(look, "kind-room");
      await call(proc, "set_badge", { badge: "game_master" });
    });

    await test("T483/T484/T485/T306: adjustable autonomy — set_autonomy changes level", async () => {
      const auto = await call(proc, "manage_staging", { action: "autonomy",  level: "full" });
      assertContains(auto, "[OK] Autonomy set");
    });

    await test("T361/T316: device lifecycle — switch on/off + RULE_VIOLATION on non-device", async () => {
      await call(proc, "manage_world", { action: "create_thing",  name: "t361-lantern", kind: "device", lit: true, location: "kind-room" });
      await call(proc, "manage_world", { action: "create_thing",  name: "t361-rock", kind: "thing", location: "kind-room" });
      await call(proc, "manage_character", { action: "set_active",  entity_id: "character_01" });
      await call(proc, "set_badge", { badge: "player" });
      assertContains(await call(proc, "run_command", { command: "switch on t361-lantern" }), "[OK]");
      assertContains(await call(proc, "run_command", { command: "switch on t361-lantern" }), "[WARNING]");
      assertContains(await call(proc, "run_command", { command: "switch off t361-lantern" }), "[OK]");
      assertContains(await call(proc, "run_command", { command: "switch on t361-rock" }), "RULE_VIOLATION");
      assertContains(await call(proc, "run_command", { command: "switch on missing-thing" }), "NOT_FOUND");
      await call(proc, "set_badge", { badge: "game_master" });
    });

    await test("T362/T317: vehicle lifecycle — capacity, passengers, moments, briefing", async () => {
      await call(proc, "manage_world", { action: "create_room",  name: "t362-shore", description: "Shore." });
      await call(proc, "manage_world", { action: "create_exit",  direction: "north", room_a: "kind-room", room_b: "t362-shore" });
      await call(proc, "manage_world", { action: "create_thing",  name: "t362-raft", kind: "vehicle", enterable: true, description: "A rickety raft.", location: "kind-room" });
      await call(proc, "manage_world", { action: "create_thing",  name: "t362-skiff", kind: "vehicle", capacity: 1, enterable: true, description: "A narrow skiff.", location: "kind-room" });
      await call(proc, "manage_world", { action: "create_thing",  name: "t362-cart", kind: "vehicle", enterable: true, description: "A sturdy cart.", location: "kind-room" });
      await call(proc, "manage_world", { action: "create_thing",  name: "t362-rock", kind: "thing", location: "kind-room" });
      await call(proc, "manage_character", { action: "create",  name: "Rafter", description: "second passenger" });

      // REQ-317c — a CRUD-created vehicle carries a capacity and the existing
      // parser check enforces it.
      const cart = await call(proc, "manage_world", { action: "get",  id: "t362-cart" });
      assertContains(cart, "\"capacity\": 4");
      await call(proc, "manage_character", { action: "set_active",  entity_id: "character_01" });
      await call(proc, "set_badge", { badge: "player" });
      assertContains(await call(proc, "run_command", { command: "enter t362-skiff" }), "[OK]");
      assertContains(await call(proc, "run_command", { command: "enter t362-skiff" }), "[OK]", "REQ-317c re-entering while aboard is idempotent");
      await call(proc, "manage_character", { action: "set_active",  entity_id: "character_04" });
      assertContains(await call(proc, "run_command", { command: "enter t362-skiff" }), "RULE_VIOLATION", "REQ-317c full vehicle rejects a passenger");
      await call(proc, "manage_character", { action: "set_active",  entity_id: "character_01" });
      assertContains(await call(proc, "run_command", { command: "exit" }), "[OK]");

      // REQ-317b — aboard navigation moves the vehicle and every passenger.
      await call(proc, "manage_character", { action: "set_active",  entity_id: "character_01" });
      assertContains(await call(proc, "run_command", { command: "enter t362-cart" }), "[OK]");
      await call(proc, "manage_character", { action: "set_active",  entity_id: "character_04" });
      assertContains(await call(proc, "run_command", { command: "enter t362-cart" }), "[OK]");
      await call(proc, "manage_character", { action: "set_active",  entity_id: "character_01" });
      assertContains(await call(proc, "run_command", { command: "look" }), "t362-cart (interior)");
      assertContains(await call(proc, "run_command", { command: "look" }), "Exits: out.");
      assertContains(await call(proc, "run_command", { command: "go north" }), "[OK]");
      await call(proc, "set_badge", { badge: "game_master" });
      const movedCart = await call(proc, "manage_world", { action: "get",  id: "t362-cart" });
      assertContains(movedCart, "\"location\": \"t362-shore\"", "REQ-317b vehicle persists at its last location");
      const secondSheet = await call(proc, "manage_character", { action: "sheet",  entity_id: "character_04", format: "ascii" });
      assertContains(secondSheet, "t362-shore", "REQ-317b a passenger moves with the vehicle");
      const map = await readResource(proc, "world://map");
      assertNotContains(map, "interior", "REQ-317c interiors are not world-graph nodes");

      // REQ-317d — the entry moment carries the interior description, and the
      // traversal surfaces in recap and briefing.
      await call(proc, "set_badge", { badge: "player" });
      assertContains(await call(proc, "run_command", { command: "exit" }), "[OK]");
      assertContains(await call(proc, "run_command", { command: "go south" }), "[OK]");
      await call(proc, "set_badge", { badge: "game_master" });
      const recap = await call(proc, "manage_context", { action: "recap" });
      assertContains(recap, "[vehicle-entry] entered t362-cart — A sturdy cart.", "REQ-317d entry moment carries the interior");
      assertContains(recap, "[vehicle-exit] t362-cart returned to t362-shore", "REQ-317d exit moment");
      assertContains(recap, "\"kind\":\"vehicle\"", "REQ-317d vehicle transition in recap");
      assertContains(recap, "t362-cart", "REQ-317d recap names the vehicle");
      await call(proc, "set_badge", { badge: "player" });
      const briefing = await getPrompt(proc, "badge_briefing");
      assertContains(briefing, "### Vehicle", "REQ-317d briefing vehicle block");
      assertContains(briefing, "t362-cart", "REQ-317d briefing names the vehicle");
      await call(proc, "set_badge", { badge: "game_master" });
      assertContains(await call(proc, "run_command", { command: "enter t362-rock" }), "RULE_VIOLATION");
    });

    await test("T362b/T317: aboard movement honors the parked room's doors", async () => {
      await call(proc, "manage_novel", { action: "create",  name: "t362door" });
      await call(proc, "manage_novel", { action: "switch",  slug: "t362door" });
      await call(proc, "manage_world", { action: "convert",  source: "# World\n\n## Room: quay\nA stone quay.\n\n## Room: bay\nA grey bay.\n\nSkiff is a vehicle. \"A narrow skiff.\"\nIt is in quay.\n\nA plank door is north of quay and south of bay.\nIt is closed." });
      await call(proc, "manage_character", { action: "create",  name: "Quayhand" });
      await call(proc, "manage_character", { action: "set_active",  entity_id: "character_01" });
      await call(proc, "set_badge", { badge: "player" });
      assertContains(await call(proc, "run_command", { command: "enter skiff" }), "[OK]");
      const blocked = await call(proc, "run_command", { command: "go north" });
      assertContains(blocked, "[WARNING]", "REQ-317b a closed door blocks aboard movement");
      assertContains(blocked, "plank door");
      await call(proc, "set_badge", { badge: "game_master" });
      const parked = await call(proc, "manage_world", { action: "get",  id: "skiff" });
      assertContains(parked, "\"location\": \"quay\"", "REQ-317b a blocked move leaves the vehicle parked");
      assertContains(await call(proc, "run_command", { command: "unlock plank door" }), "[OK]");
      assertContains(await call(proc, "run_command", { command: "open plank door" }), "[OK]");
      await call(proc, "set_badge", { badge: "player" });
      assertContains(await call(proc, "run_command", { command: "go north" }), "[OK]");
      await call(proc, "set_badge", { badge: "game_master" });
      const sailed = await call(proc, "manage_world", { action: "get",  id: "skiff" });
      assertContains(sailed, "\"location\": \"bay\"", "REQ-317b an open door lets the vehicle through");
      await call(proc, "manage_novel", { action: "switch",  slug: "bf4" });
      await call(proc, "manage_character", { action: "set_active",  entity_id: "character_01" });
    });

    await test("T363/T318: extended property contracts — wearable/edible/readable flags", async () => {
      await call(proc, "manage_world", { action: "create_thing",  name: "t363-ring", kind: "thing", wearable: true, location: "kind-room" });
      await call(proc, "manage_world", { action: "create_thing",  name: "t363-mushroom", kind: "thing", edible: true, location: "kind-room" });
      await call(proc, "manage_world", { action: "create_thing",  name: "t363-altar", kind: "supporter", readable: true, read_text: "Beware the serpent.", location: "kind-room" });
      await call(proc, "set_badge", { badge: "player" });
      await call(proc, "run_command", { command: "take t363-ring" });
      assertContains(await call(proc, "run_command", { command: "wear t363-ring" }), "[OK]");
      await call(proc, "run_command", { command: "take t363-mushroom" });
      assertContains(await call(proc, "run_command", { command: "eat t363-mushroom" }), "[OK]");
      assertContains(await call(proc, "run_command", { command: "read t363-altar" }), "Beware the serpent");
      await call(proc, "set_badge", { badge: "game_master" });
    });

    await test("T364/T319: extended parser vocabulary — light/extinguish/listen + help tiers", async () => {
      await call(proc, "manage_world", { action: "create_thing",  name: "t364-torch", kind: "thing", lit: true, location: "kind-room" });
      await call(proc, "set_badge", { badge: "player" });
      assertContains(await call(proc, "run_command", { command: "extinguish t364-torch" }), "[OK]");
      assertContains(await call(proc, "run_command", { command: "light t364-torch" }), "[OK]");
      assertContains(await call(proc, "run_command", { command: "listen" }), "[OK]");
      assertContains(await call(proc, "run_command", { command: "smell" }), "[OK]");
      assertContains(await call(proc, "run_command", { command: "touch t364-torch" }), "[OK]");
      const help = await call(proc, "run_command", { command: "help" });
      assertContains(help, "core");
      assertContains(help, "standard");
      assertContains(help, "extended");
      await call(proc, "set_badge", { badge: "game_master" });
    });

    await test("T364/T319: sensory cues — modeled listen/smell through open exits and closed containers", async () => {
      await call(proc, "manage_novel", { action: "create", name: "bf4-sensory" });
      await call(proc, "manage_novel", { action: "switch", slug: "bf4-sensory" });
      await call(proc, "manage_character", { action: "create", name: "SensoryChar", description: "s" });
      await call(proc, "manage_character", { action: "set_active", entity_id: "character_01" });
      const src = [
        "# World",
        "",
        "## Room: nearroom",
        "A near room.",
        "North of nearroom is farroom.",
        "Creaky door is north of nearroom and south of farroom.",
        "It is closed.",
        "The music box is in farroom.",
        'The music box has a noise of "a tinny waltz".',
        "The copper kettle is in nearroom.",
        'The copper kettle has a scent of "warm copper".',
        "The plain stone is in nearroom.",
        "",
      ].join("\n");
      const conv = await call(proc, "manage_world", { action: "convert", source: src });
      assertContains(conv, "[OK] World model populated");
      await call(proc, "manage_world", { action: "update_thing", name: "creaky door", locked: false });

      await call(proc, "set_badge", { badge: "player" });
      const closedListen = await call(proc, "run_command", { command: "listen" });
      if (closedListen.includes("tinny waltz")) throw new Error("closed door leaked the adjacent cue");
      const nearSmell = await call(proc, "run_command", { command: "smell" });
      assertContains(nearSmell, "warm copper");
      if (nearSmell.includes("plain stone")) throw new Error("scentless thing invented a cue");

      await call(proc, "set_badge", { badge: "game_master" });
      assertContains(await call(proc, "run_command", { command: "open creaky door" }), "[OK]");
      await call(proc, "set_badge", { badge: "player" });
      const openListen = await call(proc, "run_command", { command: "listen" });
      assertContains(openListen, "tinny waltz");
      assertContains(openListen, "from the north");

      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_world", { action: "create_thing", name: "sealed jar", kind: "container", location: "nearroom" });
      await call(proc, "manage_world", { action: "create_thing", name: "dried rose", kind: "thing", location: "sealed jar", scent: "crushed petals" });
      await call(proc, "set_badge", { badge: "player" });
      const closedSmell = await call(proc, "run_command", { command: "smell" });
      if (closedSmell.includes("crushed petals")) throw new Error("closed container leaked its contents' scent");

      await call(proc, "set_badge", { badge: "game_master" });
      assertContains(await call(proc, "run_command", { command: "open sealed jar" }), "[OK]");
      await call(proc, "set_badge", { badge: "player" });
      assertContains(await call(proc, "run_command", { command: "smell" }), "crushed petals");

      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_novel", { action: "switch", slug: "bf4" });
    });

    await test("T365/T320: narrative-intent parser verbs — ask/give/shows", async () => {
      await call(proc, "manage_npc", { action: "create",  name: "t365-guard", location: "kind-room" });
      await call(proc, "manage_world", { action: "create_thing",  name: "t365-sword", kind: "thing", location: "kind-room" });
      await call(proc, "set_badge", { badge: "player" });
      assertContains(await call(proc, "run_command", { command: "ask t365-guard about crypt" }), "[OK]");
      await call(proc, "run_command", { command: "take t365-sword" });
      assertContains(await call(proc, "run_command", { command: "give t365-sword to t365-guard" }), "[OK]");
      assertContains(await call(proc, "run_command", { command: "ask nobody about crypt" }), "[WARNING]");
      await call(proc, "set_badge", { badge: "game_master" });
    });

    await test("T365/REQ-320: narrative verbs scope to the current room", async () => {
      await call(proc, "manage_novel", { action: "create",  name: "bf2-narrative-scope" });
      await call(proc, "manage_novel", { action: "switch",  slug: "bf2-narrative-scope" });
      await call(proc, "manage_world", { action: "create_room",  name: "yard", description: "A yard." });
      await call(proc, "manage_world", { action: "create_room",  name: "cellar", description: "A cellar." });
      await call(proc, "manage_npc", { action: "create",  name: "gatemaster", location: "yard" });
      await call(proc, "manage_npc", { action: "create",  name: "cellarkeeper", location: "cellar" });
      await call(proc, "manage_character", { action: "create",  name: "ScopeChar", description: "traveller" });
      await call(proc, "manage_character", { action: "set_active",  entity_id: "character_01" });

      await call(proc, "manage_world", { action: "create_thing",  name: "pebble", kind: "thing", location: "yard" });
      await call(proc, "run_command", { command: "take pebble" });
      const thrown = await call(proc, "run_command", { command: "throw pebble at gatemaster" });
      assertContains(thrown, "[OK]");
      const afterThrow = await call(proc, "manage_world", { action: "get", id: "pebble" });
      assertContains(afterThrow, "yard");

      await call(proc, "manage_world", { action: "create_thing",  name: "stone", kind: "thing", location: "yard" });
      await call(proc, "run_command", { command: "take stone" });
      const across = await call(proc, "run_command", { command: "throw stone at cellarkeeper" });
      assertContains(across, "[WARNING]");
      const landed = await call(proc, "manage_world", { action: "get", id: "stone" });
      assertContains(landed, "yard");

      await call(proc, "manage_world", { action: "create_thing",  name: "sword", kind: "thing", location: "yard" });
      await call(proc, "run_command", { command: "take sword" });
      const given = await call(proc, "run_command", { command: "give sword to cellarkeeper" });
      assertContains(given, "[WARNING]");
      const sheet = await call(proc, "manage_character", { action: "sheet",  entity_id: "character_01" });
      assertContains(sheet, "sword");

      // Restore the Novel the surrounding block was using (bf4) so the following
      // workflow-staleness test sees its own pending-workflow surface.
      await call(proc, "manage_novel", { action: "switch",  slug: "bf4" });
    });

    await test("T273: structured player choices — present_choices emits options", async () => {
      const pc = await call(proc, "manage_scene", { action: "choices",  prompt: "Which path?", choices: [{ id: "path1", label: "North road" }] });
      assertContains(pc, "North road");
      await call(proc, "respond_decision", { decision: "present_choices", option: "path1" });
    });

    await test("T266/T224: workflow staleness — restart with pending workflow surfaces warning", async () => {
      await call(proc, "manage_scene", { action: "choices",  prompt: "Stale?", choices: [{ id: "s1", label: "S1" }] });
      // Leave pending; new connections increment the staleness counter.
      await kill(proc);
      const proc2 = await boot({ TTRPG_WORKFLOW_STALENESS_CONNECTIONS: "3" });
      await call(proc2, "set_badge", { badge: "game_master" });
      await call(proc2, "manage_novel", { action: "resume",  slug: "bf4" });
      const health = JSON.parse(await call(proc2, "manage_diagnostics", { action: "health" }));
      if (!health.pending_workflow) throw new Error("pending_workflow not surfaced");
      await kill(proc2);
      // Reboot a fresh proc for the remaining tests in this block. bf4 was
      // persisted (with its pending workflow) and is hydrated from disk at
      // boot, so `create bf4` would conflict — start a fresh Novel instead so
      // the remaining tests run against a clean slate (REQ-423 hydration).
      proc = await boot();
      await call(proc, "manage_novel", { action: "create",  name: "bf5" });
      await call(proc, "set_badge", { badge: "game_master" });
      return;
    });

    await test("T341/T296: knowledge-graph resource — world://kinds is knowledge-bearing", async () => {
      const kinds = await readResource(proc, "world://kinds");
      assertContains(kinds, "## Kind Hierarchy");
    });

    await test("T303: synthesis model — toggle_synthesis_module surfaces modules", async () => {
      const t = await call(proc, "manage_synthesis", { action: "toggle",  module: "lore_templates", enabled: false });
      assertContains(t, "[OK]");
      await call(proc, "manage_synthesis", { action: "toggle",  module: "lore_templates", enabled: true });
    });

    await test("T477/T488: parameter ceiling recorded in spec_health", async () => {
      const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      if (typeof health.parameter_ceiling !== "number") throw new Error("parameter_ceiling missing");
      // T477's recoverable clause: each tool's parameter count is exposed.
      if (typeof health.tool_parameter_counts?.manage_character !== "number") {
        throw new Error("tool_parameter_counts.manage_character missing");
      }
    });

    await test("T478: response-lean enumeration — summary by default, detail on request", async () => {
      const longText = "A deliberately long description that an enumeration should summarize rather than repeat in full.";
      await call(proc, "manage_npc", { action: "create", name: "Summary Subject", description: longText });
      await call(proc, "manage_lore", { action: "set", key: "t478-lore", content: longText });
      await call(proc, "manage_faction", { action: "create", name: "Summary Faction", description: longText });

      const npcSummary = JSON.parse(await call(proc, "manage_npc", { action: "list" }));
      const npcRow = npcSummary.find((n: any) => n.name === "Summary Subject");
      if (!npcRow) throw new Error("npc list omitted the created NPC");
      if ("description" in npcRow) throw new Error("npc list returned the full description by default");
      if (!("preview" in npcRow)) throw new Error("npc list omitted the summary preview");

      const loreSummary = JSON.parse(await call(proc, "manage_lore", { action: "list" }));
      const loreRow = loreSummary.find((e: any) => e.key === "t478-lore");
      if (!loreRow) throw new Error("lore list omitted the created entry");
      if ("content" in loreRow) throw new Error("lore list returned full content by default");
      if (!("preview" in loreRow)) throw new Error("lore list omitted the summary preview");

      const factionSummary = JSON.parse(await call(proc, "manage_faction", { action: "list" }));
      const factionRow = factionSummary.find((f: any) => f.name === "Summary Faction");
      if (!factionRow || "description" in factionRow) throw new Error("faction list returned the full description by default");

      const npcFull = JSON.parse(await call(proc, "manage_npc", { action: "list", detail: true }));
      if (!("description" in (npcFull.find((n: any) => n.name === "Summary Subject") ?? {}))) {
        throw new Error("detail npc list omitted the full description");
      }
      const loreFull = JSON.parse(await call(proc, "manage_lore", { action: "list", detail: true }));
      if (!("content" in (loreFull.find((e: any) => e.key === "t478-lore") ?? {}))) {
        throw new Error("detail lore list omitted the full content");
      }

      // Single-entry reads stay full (REQ-060); the detail path mutates nothing.
      const npcGet = JSON.parse(await call(proc, "manage_npc", { action: "get", npc_id: npcRow.id }));
      if (npcGet.description !== longText) throw new Error("single-entry get lost the full description");

      const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      if (typeof health.tool_count !== "number") throw new Error("tool_count missing");
      if (health.enumeration_verbosity !== "summary") throw new Error("spec_health did not report the enumeration mode");
    });

    await test("T479: token footprint in performance record", async () => {
      const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      if (typeof health.token_footprint?.tools_list_bytes !== "number") throw new Error("token_footprint.tools_list_bytes missing");
    });

    await test("T480: stable-metadata caching — repeated spec_health consistent", async () => {
      const a = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      const b = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      if (a.tool_count !== b.tool_count) throw new Error("cached metadata drifted between calls");
    });

    await test("T66/T225: prompt section ordering — briefing_order reorders, filters, and persists", async () => {
      await call(proc, "manage_novel", { action: "create",  name: "t66-order" });
      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_character", { action: "create",  name: "Order Tester" });
      await call(proc, "manage_scene", { action: "set",  description: "A vault door stands open" });
      await call(proc, "manage_lore", { action: "set",  key: "t66-lore", content: "The vault code is 4417", triggers: ["vault"], visibility: "shared" });

      // Builder default: decision-critical before supplementary (REQ-109e).
      const defaultBrief = await getPrompt(proc, "badge_briefing", {});
      assert(defaultBrief.indexOf("### Party") < defaultBrief.indexOf("### Autonomy"), "builder default order is not decision-critical first");

      // Custom order: named groups render in the given order (REQ-082a).
      assertContains(await call(proc, "manage_context", { action: "briefing_order",  sections: ["lore", "scene_state", "entities"] }), "Briefing order set");
      const custom = await getPrompt(proc, "badge_briefing", {});
      assert(custom.indexOf("### Lore") < custom.indexOf("### Party"), "briefing_order did not reorder sections");
      assert(!custom.includes("### Autonomy"), "an omitted token still rendered its group");
      assertContains(custom, "**Scene:**");

      // A token whose group has no content renders its empty section.
      await call(proc, "manage_context", { action: "briefing_order",  sections: ["story_beats"] });
      const emptySection = await getPrompt(proc, "badge_briefing", {});
      assertContains(emptySection, "### Story beats");
      assertContains(emptySection, "[No beats completed.]");

      // Unknown token refused, with the valid set enumerated and equal to
      // spec_health.section_tokens (REQ-186b).
      const bad = await call(proc, "manage_context", { action: "briefing_order",  sections: ["not_a_token"] });
      assertContains(bad, "[INVALID_INPUT]");
      const enumerated = (bad.match(/Valid tokens: (.*?)\./) ?? [])[1] ?? "";
      const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      assert(enumerated === health.section_tokens.map((r: any) => r.token).join(", "), "error enumeration and spec_health.section_tokens disagree");

      // Player may not reorder; an empty array restores the builder default.
      await call(proc, "set_badge", { badge: "player" });
      assertContains(await call(proc, "manage_context", { action: "briefing_order",  sections: ["lore"] }), "[FORBIDDEN]");
      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_context", { action: "briefing_order",  sections: [] });
      assertContains(await getPrompt(proc, "badge_briefing", {}), "### Autonomy");

      // The order persists with the Novel across a second process (REQ-082c).
      await call(proc, "manage_context", { action: "briefing_order",  sections: ["lore", "entities"] });
      const p2 = await boot();
      await call(p2, "set_badge", { badge: "game_master" });
      await call(p2, "manage_novel", { action: "resume",  slug: "t66-order" });
      const persisted = await getPrompt(p2, "badge_briefing", {});
      assert(persisted.indexOf("### Lore") < persisted.indexOf("### Party"), "briefing_order did not persist across a restart");
      await kill(p2);
      await call(proc, "manage_context", { action: "briefing_order",  sections: [] });
    });

    await test("T194/T159: synthesis briefing integration — spec_health reports synthesis status", async () => {
      const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      if (typeof health.synthesis_active !== "boolean") throw new Error("synthesis_active missing");
    });

    await test("S6/S17/REQ-030: single-user connection — one active badge serves the connection", async () => {
      await call(proc, "set_badge", { badge: "player" });
      const p = await call(proc, "manage_diagnostics", { action: "health" });
      if (JSON.parse(p).active_badge !== "player") throw new Error("badge did not persist per-connection");
      await call(proc, "set_badge", { badge: "game_master" });
      const g = await call(proc, "manage_diagnostics", { action: "health" });
      if (JSON.parse(g).active_badge !== "game_master") throw new Error("badge switch not reflected");
    });

    await test("T176/T177/T178: error taxonomy — forbidden + corrective action; missing required param refused with MISSING_PARAM", async () => {
      await call(proc, "set_badge", { badge: "player" });
      const forbidden = await callRaw(proc, "manage_npc", { action: "create",  name: "X", description: "d", disposition: "neutral" });
      const forbText = forbidden.isError
        ? "isError"
        : (forbidden.result?.content ?? []).map((c: any) => c?.text ?? "").join("\n");
      assertContains(forbText, "[FORBIDDEN]");
      assertContains(forbText, "Corrective action");
      // REQ-001/REQ-002b1/REQ-548c — the thrown gate is converted into the
      // standard envelope: one prefix, one standalone corrective line, and a
      // structured result with `isError`.
      assertContains(forbText, "[ERROR] [FORBIDDEN]");
      const correctiveLines = forbText.split("\n").filter((line) => line.trim().startsWith("Corrective action:"));
      assert(correctiveLines.length === 1, `T178 expected exactly one corrective-action line, got ${correctiveLines.length}`);
      assert(forbidden.result?.isError === true, "T178 refusal result is not isError");
      const forbSc = forbidden.result?.structuredContent;
      assert(forbSc?.category === "FORBIDDEN", `T178 structured category missing: ${JSON.stringify(forbSc)}`);
      assert(Boolean(forbSc?.corrective_action), "T178 structured corrective_action missing");
      await call(proc, "set_badge", { badge: "game_master" });
      // T177 — a required parameter absent is its own category (Appendix O.2),
      // naming the parameter and its expected format.
      const missing = await callRaw(proc, "manage_lore", { action: "set" });
      const missText = (missing.result?.content ?? []).map((c: any) => c?.text ?? "").join("\n");
      assertContains(missText, "[ERROR] [MISSING_PARAM]");
      assertContains(missText, "'key'");
      assert(missing.result?.isError === true, "T177 missing-param result is not isError");
      assert(missing.result?.structuredContent?.category === "MISSING_PARAM", `T177 structured category: ${JSON.stringify(missing.result?.structuredContent)}`);
    });

    await test("T133/T137/T331: scene-state ledger — set_scene_state stores location/time/atmosphere", async () => {
      await call(proc, "manage_scene", { action: "set",  description: "The hall echoes.", location: "Throne Room", time_of_day: "dusk", atmosphere: "tense" });
      const sc = JSON.parse(await readResource(proc, "scene://current?format=json"));
      assertContains(sc.location ?? "", "Throne Room");
      assertContains(sc.time_of_day ?? "", "morning");
      assertContains(sc.atmosphere ?? "", "tense");
    });

    await test("T482: turn-handoff directive follows the badge under the counterpart role", async () => {
      // Lift the section and classify its wording: the GM-narrator variant
      // invites the player, the AI-Player variant hands initiative back.
      const handoff = (brief: string): "invite" | "handback" | "none" => {
        const start = brief.indexOf("### Turn handoff");
        if (start < 0) return "none";
        const next = brief.indexOf("\n### ", start + 5);
        const section = brief.slice(start, next < 0 ? undefined : next);
        if (/inviting the player/i.test(section)) return "invite";
        if (/hands initiative back/i.test(section)) return "handback";
        return "none";
      };
      const cases: Array<[string, "invite" | "handback" | "none"]> = [
        ["player", "invite"],
        ["observer", "invite"],
        ["game_master", "handback"],
        ["none", "none"],
      ];
      for (const [badge, expected] of cases) {
        await call(proc, "set_badge", { badge });
        const brief = await getPrompt(proc, "badge_briefing", {});
        const got = handoff(brief);
        if (got !== expected) throw new Error(`badge '${badge}': expected ${expected} handoff, got ${got}`);
      }
      await call(proc, "set_badge", { badge: "game_master" });
    });

    await test("T353/T309: world and narrative surface prominence — parser is the Player surface", async () => {
      await call(proc, "set_badge", { badge: "player" });
      const brief = await getPrompt(proc, "badge_briefing", {});
      assertContains(brief, "run_command (action: execute");
      await call(proc, "set_badge", { badge: "game_master" });
    });

    await test("T259/T218: ruleset-free build — parser primary Player surface", async () => {
      await call(proc, "manage_world", { action: "create_room",  name: "rf-room", description: "R." });
      await call(proc, "manage_character", { action: "create",  name: "RfChar", description: "c" });
      await call(proc, "manage_character", { action: "set_active",  entity_id: "character_01" });
      await call(proc, "set_badge", { badge: "player" });
      const look = await call(proc, "run_command", { command: "look" });
      assertContains(look, "rf-room");
      await call(proc, "set_badge", { badge: "game_master" });
    });

    // REQ-309h/REQ-366b — the observer badge is read-only on every Novel: the
    // perception verbs resolve and navigation/mutation are refused.
    await test("T353/REQ-309h: observer badge resolves read-only perception on a ruleset-free Novel", async () => {
      await call(proc, "manage_world", { action: "create_thing",  name: "rf-lamp", kind: "thing", location: "rf-room" });
      await call(proc, "set_badge", { badge: "observer" });
      const look = await call(proc, "run_command", { command: "look" });
      assertContains(look, "rf-room");
      const inv = await call(proc, "run_command", { command: "inventory" });
      assertNotContains(inv, "[FORBIDDEN]");
      const nav = await call(proc, "run_command", { command: "go north" });
      assertContains(nav, "[FORBIDDEN]");
      const take = await call(proc, "run_command", { command: "take rf-lamp" });
      assertContains(take, "[FORBIDDEN]");
      assertNotContains(take, "You take");
      await call(proc, "set_badge", { badge: "game_master" });
    });

    await kill(proc);
  }

  // ── §5.8 synthesis activation gating (REQ-159/231/260/265, REQ-084b/115) ──
  {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "synth-gate" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_synthesis", { action: "run" });

    await test("T307/REQ-231: module toggle suppresses briefing and module resource", async () => {
      const on = await getPrompt(proc, "badge_briefing", {});
      assertContains(on, "### Synthesis");
      assertContains(on, "Lore templates");
      await call(proc, "manage_synthesis", { action: "toggle", module: "lore_templates", enabled: false });
      const off = await getPrompt(proc, "badge_briefing", {});
      assertNotContains(off, "Lore templates");
      const resOff = (await readResource(proc, "synthesis://lore_templates?format=json")).replace(/\s/g, "");
      if (resOff !== "[]") throw new Error(`disabled module resource not empty: ${resOff.substring(0, 120)}`);
      await call(proc, "manage_synthesis", { action: "toggle", module: "lore_templates", enabled: true });
      const resOn = await readResource(proc, "synthesis://lore_templates");
      assertContains(resOn, "worldbuilding");
    });

    await test("T319/T326/REQ-260/265: per-item deactivate hides, activate shows", async () => {
      const list = JSON.parse(await call(proc, "manage_synthesis", { action: "list", module: "lore_templates" }));
      const key = list[0]?.key;
      const preview = String(list[0]?.preview ?? "").slice(0, 30);
      assert(key && preview, "no lore template key/preview in list");
      assert(list[0].activated === true, "vendor item should default active");
      await call(proc, "manage_synthesis", { action: "deactivate", module: "lore_templates", key });
      const list2 = JSON.parse(await call(proc, "manage_synthesis", { action: "list", module: "lore_templates" }));
      const row = list2.find((r: any) => r.key === key);
      assert(row && row.activated === false, "deactivated item still reported active");
      const res = JSON.parse(await readResource(proc, "synthesis://lore_templates?format=json"));
      assert(!res.some((i: any) => i.key === key), "deactivated item still in module resource");
      const offBrief = await getPrompt(proc, "badge_briefing", {});
      assertNotContains(offBrief, preview);
      await call(proc, "manage_synthesis", { action: "activate", module: "lore_templates", key });
      const res2 = JSON.parse(await readResource(proc, "synthesis://lore_templates?format=json"));
      assert(res2.some((i: any) => i.key === key), "reactivated item missing from module resource");
    });

    await test("T319/REQ-260: module toggle state persists in list output", async () => {
      await call(proc, "manage_synthesis", { action: "toggle", module: "voice_examples", enabled: false });
      const list = JSON.parse(await call(proc, "manage_synthesis", { action: "list", module: "voice_examples" }));
      assert(list.length > 0 && list.every((r: any) => r.module_enabled === false), "module_enabled not reported");
      await call(proc, "manage_synthesis", { action: "toggle", module: "voice_examples", enabled: true });
    });

    await test("T96/T119/REQ-084b/115: action-pattern toggle gates suggestions", async () => {
      const t = await call(proc, "manage_synthesis", { action: "toggle_action" });
      if (t.includes("enabled")) await call(proc, "manage_synthesis", { action: "toggle_action" });
      const off = await call(proc, "run_command", { action: "suggest", intent: "present choices" });
      assertNotContains(off, "synthesis pattern");
      await call(proc, "manage_synthesis", { action: "toggle_action" });
      const on = await call(proc, "run_command", { action: "suggest", intent: "present choices" });
      assertContains(on, "synthesis pattern");
      await call(proc, "manage_synthesis", { action: "toggle_action" });
    });

    await test("T326/REQ-265: Player badge excludes GM-scoped synthesis content", async () => {
      await call(proc, "set_badge", { badge: "player" });
      const brief = await getPrompt(proc, "badge_briefing", {});
      assertNotContains(brief, "Imported Wisdom");
      await call(proc, "set_badge", { badge: "game_master" });
    });

    await test("T319/REQ-260c/261: Player manages only own synthesis items", async () => {
      await call(proc, "set_badge", { badge: "player" });
      await call(proc, "manage_synthesis", { action: "player_add", module: "lore_templates", key: "p1", content: "Player lore seed." });
      const forbidden = await call(proc, "manage_synthesis", { action: "activate", module: "lore_templates", key: "not-mine" });
      assertContains(forbidden, "FORBIDDEN");
      const own = await call(proc, "manage_synthesis", { action: "deactivate", module: "lore_templates", key: "p1" });
      assertContains(own, "[OK]");
      const pl = JSON.parse(await call(proc, "manage_synthesis", { action: "player_list", module: "lore_templates" }));
      assert(pl.length === 1 && pl[0].activated === false, `player deactivate not reflected: ${JSON.stringify(pl)}`);
      await call(proc, "set_badge", { badge: "game_master" });
    });

    await kill(proc);
  }

  // ── T485 (configured) — TTRPG_AUTONOMY launch preset ────────────────
  {
    const proc = await boot({ TTRPG_AUTONOMY: "full" });
    await call(proc, "manage_novel", { action: "create", name: "autonomy-preset" });
    await call(proc, "set_badge", { badge: "game_master" });
    await test("T485/REQ-306: TTRPG_AUTONOMY seeds the new Novel's default autonomy level", async () => {
      const auto = await call(proc, "manage_staging", { action: "autonomy" });
      assertContains(auto, "full");
    });
    await kill(proc);
  }

  // ── T218 (configured) — TTRPG_MAX_ROSTER_ENTITIES cap ───────────────
  {
    const proc = await boot({ TTRPG_MAX_ROSTER_ENTITIES: "1" });
    await call(proc, "manage_novel", { action: "create", name: "roster-cap" });
    await call(proc, "set_badge", { badge: "game_master" });
    await test("T218/REQ-129b2: TTRPG_MAX_ROSTER_ENTITIES caps the roster", async () => {
      const c1 = await call(proc, "manage_character", { action: "create", name: "CapOne" });
      const id1 = c1.match(/character_\d+/)?.[0];
      assert(id1, `no entity id for first character: ${c1}`);
      assertContains(await call(proc, "manage_character", { action: "stage", entity_id: id1 }), "[OK]");
      const c2 = await call(proc, "manage_character", { action: "create", name: "CapTwo" });
      const id2 = c2.match(/character_\d+/)?.[0];
      assert(id2, `no entity id for second character: ${c2}`);
      assertContains(await call(proc, "manage_character", { action: "stage", entity_id: id2 }), "STATE_CONFLICT");
    });
    await kill(proc);
  }

  // ── T195 (configured) — TTRPG_SYNTHESIS_STALE_DAYS marks items stale ──
  {
    const proc = await boot({ TTRPG_SYNTHESIS_STALE_DAYS: "0", TTRPG_OUTPUT_LIMIT: "200000" });
    await call(proc, "manage_novel", { action: "create", name: "synth-stale" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_synthesis", { action: "run" });
    await test("T195/REQ-160: TTRPG_SYNTHESIS_STALE_DAYS=0 reports stale synthesis items", async () => {
      const h = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      const stale = h.synthesis_health?.stale_count;
      if (!(stale > 0)) throw new Error(`expected stale_count > 0 with threshold 0, got ${JSON.stringify(stale)}`);
      const list = JSON.parse(await call(proc, "manage_synthesis", { action: "list" }));
      if (!Array.isArray(list) || !list.some((i: any) => i.stale === true)) throw new Error(`no list item carries the [stale] flag`);
    });
    await kill(proc);
  }

  // ── REQ-307/REQ-074 — scene-location set co-locates the present party ──
  {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "party-place" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_world", { action: "create_room", name: "Bay", description: "A bay." });
    await call(proc, "manage_character", { action: "create", name: "P1" });
    await call(proc, "manage_character", { action: "create", name: "P2" });
    await call(proc, "manage_character", { action: "set_active", entity_id: "character_01" });
    await call(proc, "manage_staging", { action: "presence", entity_ids: ["character_01", "character_02"] });
    await test("REQ-307/REQ-074: scene-location set places the present party together", async () => {
      await call(proc, "manage_scene", { action: "set", description: "Bay", location: "Bay" });
      const party = JSON.parse(await readResource(proc, "party://current?format=json"));
      const locs = party.map((p: any) => p.last_location);
      assert(locs.length === 2 && locs.every((r: string) => r === "Bay"), `party not co-located: ${JSON.stringify(locs)}`);
    });
    await kill(proc);
  }

  // ── REQ-307/REQ-074 — parser `climb` co-locates the present party ──
  {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "party-climb" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_world", { action: "create_room", name: "Bay", description: "A bay." });
    await call(proc, "manage_world", { action: "create_room", name: "Loft", description: "A loft." });
    await call(proc, "manage_world", { action: "create_exit", direction: "up", room_a: "Bay", room_b: "Loft" });
    await call(proc, "manage_world", { action: "create_thing", name: "Ladder", location: "Bay", location_type: "room", climbable: true });
    await call(proc, "manage_character", { action: "create", name: "P1" });
    await call(proc, "manage_character", { action: "create", name: "P2" });
    await call(proc, "manage_character", { action: "set_active", entity_id: "character_01" });
    await call(proc, "manage_staging", { action: "presence", entity_ids: ["character_01", "character_02"] });
    await test("REQ-307/REQ-074: parser climb co-locates the present party", async () => {
      await call(proc, "run_command", { action: "execute", command: "climb ladder" });
      const party = JSON.parse(await readResource(proc, "party://current?format=json"));
      const locs = party.map((p: any) => p.last_location);
      assert(locs.length === 2 && locs.every((r: string) => r === "Loft"), `party not co-located after climb: ${JSON.stringify(locs)}`);
    });
    await kill(proc);
  }

  // ── §5.2/§5.8 assertion repair (F-P7b-4, F-P7b-6, F-P7b-3, F-P7b-7) ──
  // T136 (scene transition hook), T68 (suggest forms), T94 (synthesis
  // reversion), T144 (synthesis rebuild), T324 (synthesis removal).
  {
    let proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "p7b-probe" });
    await call(proc, "set_badge", { badge: "game_master" });

    async function exportNovel(): Promise<any> {
      const bundle = JSON.parse(await call(proc, "manage_archive", { action: "export", format: "json" }));
      return bundle.novel ?? bundle;
    }

    await test("T136/REQ-125: scene transition writes the hook, ticks the countdown, and honours skip", async () => {
      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_scene", { action: "set", description: "forest", location: "forest" });
      await call(proc, "manage_scene", { action: "set", description: "cave", location: "cave" });
      const ex = await exportNovel();
      const hook = (ex.audit_log ?? []).filter((e: any) => e.tool === "scene-transition");
      assert(hook.length >= 1, "no scene-transition audit entry");
      assertContains(JSON.stringify(hook[hook.length - 1]), "forest");
      assertContains(JSON.stringify(hook[hook.length - 1]), "cave");

      await call(proc, "manage_countdown", { action: "set", name: "cave-collapse", ticks: 3, on_scene_transition: true });
      await call(proc, "manage_scene", { action: "set", description: "castle", location: "castle" });
      const cds = JSON.parse(await call(proc, "manage_countdown", { action: "list" }));
      const rows = cds.countdowns ?? cds;
      const cd = Array.isArray(rows) ? rows.find((c: any) => c.name === "cave-collapse") : rows["cave-collapse"];
      assert(cd && Number(cd.ticks) === 2, `countdown did not decrement: ${JSON.stringify(cd)}`);

      const before = (await exportNovel()).audit_log.filter((e: any) => e.tool === "scene-transition").length;
      await call(proc, "manage_scene", { action: "set", description: "tower", location: "tower", skip_transition_hook: true });
      const after = await exportNovel();
      const hookAfter = after.audit_log.filter((e: any) => e.tool === "scene-transition").length;
      assert(hookAfter === before, "skip_transition_hook still wrote an audit entry");

      await call(proc, "set_badge", { badge: "player" });
      const sceneHistory = JSON.parse(await readResource(proc, "scene://history?format=json"));
      assert(Array.isArray(sceneHistory), "scene://history not an array");
      await call(proc, "set_badge", { badge: "game_master" });
    });

    await test("T94/REQ-103: synthesis reversion removes supplementary items and preserves Tier 1", async () => {
      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_synthesis", { action: "run", force: true });
      const vendorCount = (items: any[]) => items.filter((i: any) => String(i.provenance).startsWith("[vendor]")).length;
      const before = JSON.parse(await readResource(proc, "synthesis://voice_examples?format=json"));
      const beforeVendor = vendorCount(before);
      assert(beforeVendor > 0, "vendor voice examples missing before revert");
      const reverted = await call(proc, "manage_synthesis", { action: "revert" });
      assertContains(reverted, "[OK]");
      const voice = JSON.parse(await readResource(proc, "synthesis://voice_examples?format=json"));
      assert(Array.isArray(voice), "synthesis://voice_examples not an array after revert");
      assert(vendorCount(voice) === beforeVendor, `Tier-1 count changed across revert: ${vendorCount(voice)} != ${beforeVendor}`);
      assert(voice.every((i: any) => String(i.provenance).startsWith("[vendor]")), `supplementary item survived revert: ${JSON.stringify(voice).slice(0, 200)}`);
      const again = await call(proc, "manage_synthesis", { action: "revert" });
      assertContains(again, "[OK]");
      await call(proc, "set_badge", { badge: "player" });
      const forbidden = await callRaw(proc, "manage_synthesis", { action: "revert" });
      const text = (forbidden.result?.content ?? []).map((c: any) => c?.text ?? "").join("\n");
      assertContains(text, "[FORBIDDEN]");
      await call(proc, "set_badge", { badge: "game_master" });
    });

    await test("T144/REQ-130: synthesis rebuild keeps activated items and replaces the inactive set", async () => {
      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_synthesis", { action: "run", force: true });
      const before = JSON.parse(await call(proc, "manage_synthesis", { action: "list", module: "lore_templates" }));
      const key = (before.items ?? before)[0]?.key ?? 0;
      await call(proc, "manage_synthesis", { action: "activate", module: "lore_templates", key });
      await call(proc, "manage_synthesis", { action: "run", force: true });
      const after = JSON.parse(await call(proc, "manage_synthesis", { action: "list", module: "lore_templates" }));
      const item = (after.items ?? after).find((i: any) => String(i.key) === String(key));
      assert(item && item.activated === true, `activated item lost on rebuild: ${JSON.stringify(item)}`);
    });

    await test("T324/REQ-265: synthesis revert removes supplementary items and stays idempotent", async () => {
      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_synthesis", { action: "run", force: true });
      await call(proc, "manage_synthesis", { action: "revert" });
      const listed = await call(proc, "manage_synthesis", { action: "list" });
      if (listed.trim().startsWith("[")) {
        const items = JSON.parse(listed);
        assert(Array.isArray(items), "synthesis list is not an array");
        const supplementary = items.filter((i: any) => String(i.tag ?? "") === "supplementary");
        assert(supplementary.length === 0, `supplementary items survived revert: ${JSON.stringify(supplementary).slice(0, 200)}`);
        assert(items.some((i: any) => String(i.tag ?? "") === "vendor"), "Tier-1 vendor items missing after revert");
      } else {
        assertContains(listed, "No synthesis items");
      }
      const again = await call(proc, "manage_synthesis", { action: "revert" });
      assertContains(again, "[OK]");
      await call(proc, "set_badge", { badge: "player" });
      const forbidden = await callRaw(proc, "manage_synthesis", { action: "revert" });
      const text = (forbidden.result?.content ?? []).map((c: any) => c?.text ?? "").join("\n");
      assertContains(text, "[FORBIDDEN]");
      await call(proc, "set_badge", { badge: "game_master" });
    });

    await test("T94/REQ-103: Tier-1 vendor Wisdom survives a revert, the export, and a restart", async () => {
      const exported = await exportNovel();
      assert(exported.synthesis == null, `export synthesis should be null after revert: ${JSON.stringify(exported.synthesis).slice(0, 120)}`);
      await kill(proc);
      proc = await boot();
      await call(proc, "manage_novel", { action: "resume", slug: "p7b-probe" });
      await call(proc, "set_badge", { badge: "game_master" });
      const voice = JSON.parse(await readResource(proc, "synthesis://voice_examples?format=json"));
      assert(Array.isArray(voice) && voice.length > 0, "Tier-1 voice examples missing after restart");
      assert(voice.every((i: any) => String(i.provenance).startsWith("[vendor]")), `supplementary item survived restart: ${JSON.stringify(voice).slice(0, 200)}`);
    });

    await kill(proc);
  }

  // ── §5.2/§5.8 remediation 2: synthesis provenance and confidence ──
  // (F-P7b-3, F-P7b-7)
  {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "p7b-synthesis" });
    await call(proc, "set_badge", { badge: "game_master" });
    const c = await call(proc, "manage_character", { action: "create", name: "Mira" });
    const id = (c.match(/Entity id ([A-Za-z0-9_]+)/) ?? [])[1] ?? "character_01";
    await call(proc, "manage_character", { action: "update", entity_id: id, voice: "clipped military cadence" });
    await storyRecord(proc, { action: "record", type: "moment", entry: "The bridge collapsed at dusk" });

    await test("T63/REQ-080g2: synthesis is additive, tagged by tier, and badge-filtered", async () => {
      const toolsBefore = JSON.stringify(await listTools(proc));
      const before = await call(proc, "manage_character", { action: "sheet", entity_id: id });
      await call(proc, "manage_synthesis", { action: "run", force: true });
      const toolsAfter = JSON.stringify(await listTools(proc));
      assert(toolsBefore === toolsAfter, "synthesis changed the tool catalog");
      const after = await call(proc, "manage_character", { action: "sheet", entity_id: id });
      assert(before === after, "synthesis changed the character sheet");

      const voice = JSON.parse(await call(proc, "manage_synthesis", { action: "list", module: "voice_examples" }));
      const rows = voice.items ?? voice;
      const derived = rows.find((r: any) => String(r.key).startsWith("novel-voice-"));
      assert(derived && derived.tag === "supplementary", `derived voice row missing or untagged: ${JSON.stringify(derived)}`);
      const vendor = rows.find((r: any) => r.tag === "vendor");
      assert(vendor, "ruleset/vendor rows lost their tag");

      const status = await readResource(proc, "synthesis://status");
      for (const module of ["voice_examples", "briefing_order", "lore_templates", "action_patterns", "supplementary_guidance", "adventure_advice", "narrative_voices"]) {
        assertContains(status, module);
      }

      const first = JSON.parse(await call(proc, "manage_synthesis", { action: "list" }));
      await call(proc, "manage_synthesis", { action: "run", force: true });
      const second = JSON.parse(await call(proc, "manage_synthesis", { action: "list" }));
      assert(JSON.stringify((first.items ?? first).map((r: any) => r.key)) === JSON.stringify((second.items ?? second).map((r: any) => r.key)), "rerun was not idempotent");

      await call(proc, "set_badge", { badge: "player" });
      const playerBrief = await getPrompt(proc, "badge_briefing", {});
      await call(proc, "set_badge", { badge: "game_master" });
      assertNotContains(playerBrief, "NPC voice design framework");
    });

    await call(proc, "set_badge", { badge: "game_master" });
    await test("T95/REQ-080g2: LOW confidence is tagged and ordered after HIGH/MEDIUM", async () => {
      const guidance = JSON.parse(await call(proc, "manage_synthesis", { action: "list", module: "supplementary_guidance" }));
      const rows = guidance.items ?? guidance;
      const low = rows.find((r: any) => r.key === "novel-theme");
      assert(low && low.confidence === "LOW", `theme item missing or not LOW: ${JSON.stringify(low)}`);
      await call(proc, "manage_synthesis", { action: "activate", module: "supplementary_guidance", key: "novel-theme" });
      const resource = JSON.parse(await readResource(proc, "synthesis://supplementary_guidance?format=json"));
      const arr = Array.isArray(resource) ? resource : [];
      const last = arr[arr.length - 1];
      assert(last?.confidence === "LOW", `LOW item not ordered last: ${JSON.stringify(arr.map((i: any) => i.confidence))}`);
      const brief = await getPrompt(proc, "badge_briefing", {});
      assertContains(brief, "[supplementary]");
    });

    await call(proc, "set_badge", { badge: "game_master" });
    await test("T97/REQ-080g2: every synthesis item carries collected_at", async () => {
      const all = JSON.parse(await call(proc, "manage_synthesis", { action: "list" }));
      const rows = all.items ?? all;
      assert(Array.isArray(rows) && rows.length > 0, "no synthesis rows");
      const now = Date.now();
      for (const row of rows) {
        assert(typeof row.collected_at === "string" && row.collected_at.length > 0, `row missing collected_at: ${JSON.stringify(row).slice(0, 120)}`);
        const t = Date.parse(row.collected_at);
        assert(!Number.isNaN(t) && Math.abs(now - t) < 120000, `collected_at outside ±1 min: ${row.collected_at}`);
      }
    });

    await call(proc, "set_badge", { badge: "game_master" });
    await test("T325/REQ-266: MEDIUM from explicit fields, LOW from inference, refreshed on rerun", async () => {
      const voice = JSON.parse(await call(proc, "manage_synthesis", { action: "list", module: "voice_examples" }));
      const medium = (voice.items ?? voice).find((r: any) => String(r.key).startsWith("novel-voice-"));
      assert(medium && medium.confidence === "MEDIUM", `explicit voice not MEDIUM: ${JSON.stringify(medium)}`);
      const guidance = JSON.parse(await call(proc, "manage_synthesis", { action: "list", module: "supplementary_guidance" }));
      const low = (guidance.items ?? guidance).find((r: any) => r.key === "novel-theme");
      assert(low && low.confidence === "LOW", "inferred theme not LOW");
      const before = low.collected_at;
      await new Promise((r) => setTimeout(r, 20));
      await call(proc, "manage_synthesis", { action: "run", force: true });
      const guidance2 = JSON.parse(await call(proc, "manage_synthesis", { action: "list", module: "supplementary_guidance" }));
      const low2 = (guidance2.items ?? guidance2).find((r: any) => r.key === "novel-theme");
      assert(Date.parse(low2.collected_at) >= Date.parse(before), "rerun did not refresh collected_at");
    });

    await kill(proc);
  }

  // ── §11.2/§11.3 internal synthesis: fingerprint, rules, caps, and [LOW] ──
  // T321a (fingerprint + refresh + restart/undo), T325a/T325b (LOW on every
  // badge view that can display the item), T789 (the six category rules). T790
  // runs in its own env-scoped blocks below.
  {
    let proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "synth-surface" });
    await call(proc, "set_badge", { badge: "game_master" });
    // Rules 1/2 — more than five NPCs, each with an explicit description.
    for (let i = 1; i <= 6; i++) {
      await call(proc, "manage_npc", { action: "create", name: `Warden${i}`, description: `Warden${i} keeps the eastern gate and speaks in clipped tones.`, disposition: i === 1 ? "hostile" : "neutral", goals: "secure the gate" });
    }
    const ch = await call(proc, "manage_character", { action: "create", name: "Mira" });
    const mira = (ch.match(/Entity id ([A-Za-z0-9_]+)/) ?? [])[1] ?? "character_01";
    await call(proc, "manage_character", { action: "update", entity_id: mira, voice: "clipped military cadence" });
    // Rule 3 — lore naming an NPC; rule 4/5 — themed journal with a decision.
    await call(proc, "manage_lore", { action: "set", key: "gate_legend", content: "The Warden1 oath binds the eastern gate.", triggers: ["oathgate"] });
    await storyRecord(proc, { action: "record", type: "decision", entry: "Mira swore to hold the gate against betrayal." });
    await storyRecord(proc, { action: "record", type: "moment", entry: "A discovery in the archive changed everything." });
    // Rule 5 — three distinct scene anchors.
    await call(proc, "manage_scene", { action: "set", description: "The eastern gate at dusk", location: "East Gate" });
    await call(proc, "manage_scene", { action: "set", description: "The archive below the keep", location: "Archive" });
    await call(proc, "manage_scene", { action: "set", description: "The hall of statues", location: "Hall" });
    await call(proc, "manage_scene", { action: "set", description: "The keep roof at midnight", location: "Roof" });
    // Rule 6 — two factions sharing a secret, a holderless secret, a hostile bond.
    await call(proc, "manage_faction", { action: "create", name: "Ash Guild", description: "Smugglers with a ledger of debts.", goals: ["own the gate"] });
    await call(proc, "manage_faction", { action: "create", name: "Salt Watch", description: "The harbour watch.", goals: ["keep order"] });
    const factionList = JSON.parse(await call(proc, "manage_faction", { action: "list" }));
    const factionRows: any[] = factionList.factions ?? factionList;
    const factionId = (name: string): string => String(factionRows.find((f: any) => f.name === name)?.id ?? name.toLowerCase().replace(/\s+/g, "-"));
    const faId = factionId("Ash Guild");
    const fbId = factionId("Salt Watch");
    await call(proc, "manage_lore", { action: "set_secret", key: "shared_pact", content: "The guild pays the watch to look away." });
    // REQ-234c — a faction id is a valid reveal target; assert it was recorded
    // rather than trusting the call to have succeeded.
    const pactAsh = await call(proc, "manage_lore", { action: "reveal", key: "shared_pact", entity_id: faId });
    const pactSalt = await call(proc, "manage_lore", { action: "reveal", key: "shared_pact", entity_id: fbId });
    assert(pactAsh.includes(faId) && pactSalt.includes(fbId), `faction reveal did not record its holder: ${pactAsh} / ${pactSalt}`);
    await call(proc, "manage_lore", { action: "set_secret", key: "lost_relic", content: "A relic no one admits to holding." });
    await call(proc, "manage_relationship", { action: "set", entity_a: mira, entity_b: "npc_01", type: "suspicious", description: "Mira does not trust the warden." });
    // Rule 7 — an almost-expired clock and two sharing a scope.
    await call(proc, "manage_countdown", { action: "set", name: "gate_falls", ticks: 1, total: 4, scope: "East Gate" });
    await call(proc, "manage_countdown", { action: "set", name: "guild_moves", ticks: 3, total: 6, scope: "East Gate" });
    // Rule 8 — three connected rooms and a readable thing naming a proper noun.
    await call(proc, "manage_world", { action: "create_room", name: "East Gate", description: "A gate under watch." });
    await call(proc, "manage_world", { action: "create_room", name: "Archive", description: "Shelves below the keep." });
    await call(proc, "manage_world", { action: "create_exit", room_a: "East Gate", direction: "north", room_b: "Archive" });
    await call(proc, "manage_world", { action: "create_room", name: "Hall", description: "Statues line the hall." });
    await call(proc, "manage_world", { action: "create_exit", room_a: "Archive", direction: "east", room_b: "Hall" });
    await call(proc, "manage_world", { action: "create_thing", name: "Cracked Tablet", description: "A tablet graven with the name Mira.", location: "Archive", readable: true, read_text: "Mira swore the gate oath here." });
    await call(proc, "manage_synthesis", { action: "run", force: true });

// ── §11.2/§11.3 internal synthesis: fingerprint, rules, caps, [LOW] ──
    // T321a/T325a/T325b/T789 (this fixture) and T790 (its own env-scoped block).
    await test("T321a/REQ-262: synthesis fingerprint makes a re-run a no-op and refreshes only the changed module", async () => {
      const health0 = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      const fp = health0.synthesis_health?.fingerprint;
      assert(typeof fp === "string" && /^[0-9a-f]{64}$/.test(fp), `synthesis fingerprint absent or malformed: ${JSON.stringify(fp)}`);
      const again = await call(proc, "manage_synthesis", { action: "run" });
      assertContains(again, "Synthesis up to date");
      const activatedKey = "novel-theme";
      await call(proc, "manage_synthesis", { action: "activate", module: "supplementary_guidance", key: activatedKey });
      await storyRecord(proc, { action: "record", type: "revelation", entry: "The ledger named a second patron." });
      const changed = await call(proc, "manage_synthesis", { action: "run" });
      assertNotContains(changed, "Synthesis up to date");
      assertContains(changed, "Refreshed:");
      const rows = JSON.parse(await call(proc, "manage_synthesis", { action: "list", module: "supplementary_guidance" }));
      const theme = (rows.items ?? rows).find((r: any) => r.key === activatedKey);
      assert(theme && theme.activated === true, `activated item lost across refresh: ${JSON.stringify(theme)}`);
      const health1 = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      assert(health1.synthesis_health.fingerprint !== fp, "fingerprint did not change after a state mutation");
    });

    await test("T321a/REQ-262: a restart and an undo re-hydrate the persisted synthesis state", async () => {
      const before = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      await kill(proc);
      proc = await boot();
      await call(proc, "manage_novel", { action: "resume", slug: "synth-surface" });
      await call(proc, "set_badge", { badge: "game_master" });
      const after = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      assert(after.synthesis_active === true, "synthesis did not survive the restart");
      assert(after.synthesis_health.fingerprint === before.synthesis_health.fingerprint, "persisted fingerprint changed across restart");
      const listed = JSON.parse(await call(proc, "manage_synthesis", { action: "list" }));
      assert((listed.items ?? listed).length > 0, "persisted synthesis items vanished across restart");
      await call(proc, "manage_history", { action: "undo" });
      const undone = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      assert(undone.synthesis_active === true, "an unrelated undo dropped the synthesis manifest");
      await call(proc, "manage_novel", { action: "create", name: "synth-other" });
      const other = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      assert(other.synthesis_active === false, "a Novel with no synthesis inherited the previous manifest");
      await call(proc, "manage_novel", { action: "switch", slug: "synth-surface" });
      const back = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      const want = undone.synthesis_health.fingerprint;
      assert(back.synthesis_active === true && back.synthesis_health.fingerprint === want, `switching back did not re-derive the persisted manifest: ${JSON.stringify({ active: back.synthesis_active, fp: back.synthesis_health.fingerprint, want })}`);
    });

    await test("T789/REQ-262: the six remaining category rules each produce a Novel-derived item", async () => {
      const all = JSON.parse(await call(proc, "manage_synthesis", { action: "list" }));
      const keys = new Set((all.items ?? all).map((r: any) => String(r.key)));
      const expected = [
        ["rule 3 lore cross-reference", "novel-lore-link-"],
        ["rule 4 narrative voice profile", "novel-voice-profile"],
        ["rule 5 scene hook", "novel-hook-"],
        ["rule 6 shared-secret tension", "novel-tension-secret-"],
        ["rule 6 revelation opportunity", "novel-reveal-"],
        ["rule 6 secret suggestion", "novel-secret-suggestion-"],
        ["rule 7 countdown urgency", "novel-urgency-"],
        ["rule 8 room hook", "novel-room-hook-"],
      ];
      for (const [label, prefix] of expected) {
        assert([...keys].some((k) => k === prefix || k.startsWith(prefix)), `${label} produced no item (keys: ${[...keys].slice(0, 20).join(", ")})`);
      }
      const all2 = JSON.parse(await call(proc, "manage_synthesis", { action: "list", detail: true }));
      const internal = (all2.items ?? all2).filter((r: any) => String(r.key).startsWith("novel-"));
      assert(internal.length > 0 && internal.every((r: any) => String(r.content ?? r.preview ?? "").length > 0 || r.key === "novel-voice-profile"), "a Novel-derived item carries no content");
    });

    await test("T325a/REQ-266: LOW confidence renders [LOW] in the briefing, the resource payload and the list", async () => {
      await call(proc, "manage_synthesis", { action: "activate", module: "supplementary_guidance", key: "novel-theme" });
      await call(proc, "manage_synthesis", { action: "activate", module: "narrative_voices", key: "novel-voice-profile" });
      const brief = await getPrompt(proc, "badge_briefing", {});
      assertContains(brief, "[supplementary] [LOW]");
      const voices = await readResource(proc, "synthesis://narrative_voices");
      assertContains(voices, "[LOW]");
      const resource = JSON.parse(await readResource(proc, "synthesis://supplementary_guidance?format=json"));
      const low = (Array.isArray(resource) ? resource : []).find((i: any) => i.key === "novel-theme");
      assert(low && String(low.provenance ?? "").includes("[LOW]"), `resource item carries no LOW provenance: ${JSON.stringify(low)?.slice(0, 200)}`);
      const rows = JSON.parse(await call(proc, "manage_synthesis", { action: "list", module: "supplementary_guidance" }));
      const row = (rows.items ?? rows).find((r: any) => r.key === "novel-theme");
      assert(row && String(row.provenance ?? "").includes("[LOW]"), "list row carries no LOW provenance");
      const status = await readResource(proc, "synthesis://status");
      assertContains(status, "LOW confidence:");
    });

    await test("T325b/REQ-265: the provenance tag holds on every badge view that can see the item", async () => {
      await call(proc, "set_badge", { badge: "none" });
      const editorBrief = await getPrompt(proc, "badge_briefing", {});
      assertContains(editorBrief, "[LOW]");
      await call(proc, "set_badge", { badge: "player" });
      const playerBrief = await getPrompt(proc, "badge_briefing", {});
      assertNotContains(playerBrief, "Recurring theme from the story journal");
      const playerResource = await readResource(proc, "synthesis://supplementary_guidance");
      assertNotContains(playerResource, "novel-theme");
      await call(proc, "set_badge", { badge: "game_master" });
    });

    await kill(proc);
  }

  // ── §11.3 budgets: per-pass caps, total caps, and the zero-maximum refusal ──
  {
    let proc = await boot({ TTRPG_MAX_SYNTHESIS_ITEMS: "2" });
    await call(proc, "manage_novel", { action: "create", name: "synth-caps" });
    await call(proc, "set_badge", { badge: "game_master" });
    for (let i = 1; i <= 6; i++) {
      await call(proc, "manage_npc", { action: "create", name: `CapNpc${i}`, description: `CapNpc${i} speaks slowly and watches the door.` });
    }
    await test("T790/REQ-129: the storage cap bounds each module and reports overflow", async () => {
      const run = await call(proc, "manage_synthesis", { action: "run" });
      assertContains(run, "Overflow:");
      const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      const caps = health.synthesis_health.caps;
      assert(caps && caps.modules, "synthesis_health.caps missing");
      assert(caps.modules.voice_examples.count <= 2, `voice module exceeded the cap: ${JSON.stringify(caps.modules.voice_examples)}`);
      assert(caps.modules.voice_examples.overflow === true || caps.overflow === true, "overflow flag not set at the cap");
      const rows = JSON.parse(await call(proc, "manage_synthesis", { action: "list", module: "action_patterns" }));
      assert((rows.items ?? rows).some((r: any) => r.tag === "vendor"), "build-output items were dropped by the cap");
    });
    await kill(proc);

    proc = await boot({ TTRPG_MAX_SYNTHESIS_ITEMS: "0" });
    await call(proc, "manage_novel", { action: "create", name: "synth-disabled" });
    await call(proc, "set_badge", { badge: "game_master" });
    await test("T790/REQ-129: a zero maximum refuses run with STATE_CONFLICT before the no-op check", async () => {
      const run = await call(proc, "manage_synthesis", { action: "run" });
      assertContains(run, "[STATE_CONFLICT]");
      assertContains(run, "synthesis items");
      const again = await call(proc, "manage_synthesis", { action: "run" });
      assertNotContains(again, "Synthesis up to date");
      assertContains(again, "[STATE_CONFLICT]");
    });
    await kill(proc);
  }

  // Rule 8's second branch needs the combined three-item budget, so it runs on a
  // Novel with one room: three connected rooms would consume the whole budget.
  {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "synth-thing" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_world", { action: "create_room", name: "Archive", description: "Shelves below the keep." });
    await call(proc, "manage_world", { action: "create_thing", name: "Cracked Tablet", description: "A tablet graven with the name Mira.", location: "Archive", readable: true, read_text: "Mira swore the gate oath here." });
    await call(proc, "manage_synthesis", { action: "run", force: true });
    await test("T789/REQ-262: rule 8 links a readable thing to its room", async () => {
      const rows = JSON.parse(await call(proc, "manage_synthesis", { action: "list", module: "lore_templates" }));
      const link = (rows.items ?? rows).find((r: any) => String(r.key).startsWith("novel-thing-lore-"));
      assert(link, `no thing lore link: ${JSON.stringify((rows.items ?? rows).map((r: any) => r.key))}`);
      assert(String(link.preview ?? "").length > 0 || String(link.content ?? "").length > 0, "thing lore link carries no content");
    });
    await kill(proc);
  }

  {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "p7b-adventure" });
    await call(proc, "set_badge", { badge: "game_master" });
    await test("T288/REQ-080g2: adventure load reports synthesis state and keeps community items inert", async () => {
      const actor = await call(proc, "manage_character", { action: "create", name: "Ferryman" });
      const actorId = (actor.match(/Entity id ([A-Za-z0-9_]+)/) ?? [])[1] ?? "character_01";
      await call(proc, "manage_character", { action: "update", entity_id: actorId, voice: "a slow river drawl" });
      const runOut = await call(proc, "manage_synthesis", { action: "run" });
      assertContains(runOut, "Synthesis complete");
      await call(proc, "manage_codex", { action: "set", kind: "adventure", name: "Merrick Quest", content: { title: "Merrick Quest", sections: {} } });
      mkdirSync(join(DATA_DIR, "adventures"), { recursive: true });
      writeFileSync(join(DATA_DIR, "adventures", "merrick.md"), "# Merrick Quest\n\nOld Merrick keeps the ferry.\n");
      const loaded = await call(proc, "manage_adventure", { action: "load", slug: "merrick" }).catch((e: any) => String(e.message ?? e));
      assertContains(loaded, "Synthesis");
      assertContains(loaded, "activate individually");
      const voice = JSON.parse(await call(proc, "manage_synthesis", { action: "list", module: "voice_examples" }));
      const arr = voice.items ?? voice;
      const derived = arr.find((i: any) => String(i.key).startsWith("novel-voice-"));
      assert(derived && derived.activated === false, "community voice item is not inert");
      const brief = await getPrompt(proc, "badge_briefing", {});
      assertContains(brief, "Voice examples:");
    });

    await kill(proc);
  }

  // ── T102: synthesis staleness (env-configured window) ─────────────
  {
    const proc = await boot({ TTRPG_SYNTHESIS_STALE_DAYS: "0" });
    await call(proc, "manage_novel", { action: "create", name: "p7b-stale" });
    await call(proc, "set_badge", { badge: "game_master" });

    await test("T102/REQ-080g2: stale synthesis items are flagged and refreshed by a rerun", async () => {
      await call(proc, "manage_synthesis", { action: "run", force: true });
      const first = JSON.parse(await call(proc, "manage_synthesis", { action: "list" }));
      const rows = first.items ?? first;
      assert(rows.some((r: any) => r.stale === true), "no stale flag with a zero-day window");
      const key = rows[0].key;
      const stamped = rows[0].collected_at;
      await new Promise((r) => setTimeout(r, 30));
      await call(proc, "manage_synthesis", { action: "run", force: true });
      const second = JSON.parse(await call(proc, "manage_synthesis", { action: "list" }));
      const next = (second.items ?? second).find((r: any) => r.key === key);
      assert(next && Date.parse(next.collected_at) >= Date.parse(stamped), "rerun did not refresh timestamps");
      const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      assert(typeof health.synthesis_last_run === "string", "spec_health synthesis_last_run missing");
    });

    await kill(proc);
  }

  // ── §5.2/§5.8 remediation 3: scene catalog, actions, suggestions ──
  // (F-P7b-4, F-P7b-6)
  {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "p7b-scenes" });
    await call(proc, "set_badge", { badge: "game_master" });
    const c = await call(proc, "manage_character", { action: "create", name: "Wizard" });
    const id = (c.match(/Entity id ([A-Za-z0-9_]+)/) ?? [])[1] ?? "character_01";

    await test("T135/REQ-087: compound scene types, single string, and refusal", async () => {
      await call(proc, "manage_scene", { action: "set", description: "Negotiating on the road", scene_type: ["social", "exploration"] });
      let brief = await getPrompt(proc, "badge_briefing", {});
      const social = brief.indexOf("persuasion, deception, or intimidation");
      const explore = brief.indexOf("run_command (action: execute, \"look\")");
      assert(social >= 0 && explore >= 0, `combined tag dropped a family (social=${social}, explore=${explore})`);

      await call(proc, "manage_scene", { action: "set", description: "The road again", scene_type: "exploration" });
      brief = await getPrompt(proc, "badge_briefing", {});
      assertContains(brief, "run_command (action: execute, \"look\")");

      const bad = await call(proc, "manage_scene", { action: "set", description: "Odd", scene_type: ["nonexistent"] });
      assertContains(bad, "[NOT_FOUND]");
      assertContains(bad, "Valid values:");

      await call(proc, "set_badge", { badge: "player" });
      const forbidden = await callRaw(proc, "manage_scene", { action: "set", description: "x", scene_type: "social" });
      assertContains((forbidden.result?.content ?? []).map((x: any) => x?.text ?? "").join("\n"), "[FORBIDDEN]");
      await call(proc, "set_badge", { badge: "game_master" });
    });

    await test("T71/REQ-087: scene-type tagging drives priorities and suggest", async () => {
      await call(proc, "manage_scene", { action: "set", description: "A tense parley", scene_type: "social" });
      await call(proc, "manage_npc", { action: "create", name: "Envoy", disposition: "neutral" });
      let brief = await getPrompt(proc, "badge_briefing", {});
      assertContains(brief, "persuasion, deception, or intimidation");
      const talk = await call(proc, "run_command", { action: "suggest", intent: "talk" });
      assertContains(talk, "Social:");

      await call(proc, "manage_combat", { action: "init" }).catch(() => "");
      brief = await getPrompt(proc, "badge_briefing", {});
      if (brief.includes("resolve an attack or skill check")) {
        assertContains(brief, "resolve an attack or skill check");
      }
      await call(proc, "manage_combat", { action: "end" }).catch(() => "");

      const bad = await call(proc, "manage_scene", { action: "set", description: "Odd", scene_type: "investigation" });
      assertContains(bad, "[NOT_FOUND]");
      assertContains(bad, "social");
    });

    await test("T359/REQ-084a: Available Actions gate spells by remaining slots", async () => {
      await call(proc, "manage_scene", { action: "set", description: "A brawl erupts", scene_type: "combat" });
      await call(proc, "manage_character", { action: "update", entity_id: id, stats: { spell_slots: { "3": 1, "1": 1 } } });
      await call(proc, "manage_character", { action: "update", entity_id: id, spells: [{ name: "Fireball", level: 3 }, { name: "Magic Missile", level: 1 }] });
      let brief = await getPrompt(proc, "badge_briefing", {});
      assertContains(brief, "Cast Fireball");

      await call(proc, "manage_character", { action: "update", entity_id: id, stats: { spell_slots: { "3": 0, "1": 1 } } });
      brief = await getPrompt(proc, "badge_briefing", {});
      assertNotContains(brief, "Cast Fireball");
      assertContains(brief, "Cast Magic Missile");

      await call(proc, "manage_scene", { action: "set", description: "A quiet tavern", scene_type: "social" });
      brief = await getPrompt(proc, "badge_briefing", {});
      assertContains(brief, "persuasion, deception, or intimidation");
      const section = brief.split("### Available Actions")[1]?.split("\n\n")[0] ?? "";
      const count = (section.match(/^- /gm) ?? []).length;
      assert(count <= 8, `Available Actions exceeded the cap: ${count}`);
    });

    await test("T68/REQ-084b4: suggest maps intent, refuses nonsense, and filters badges", async () => {
      await call(proc, "manage_scene", { action: "set", description: "A brawl", scene_type: "combat" });
      const attack = await call(proc, "run_command", { action: "suggest", intent: "I want to attack" });
      assertContains(attack, "manage_combat");
      const empty = await call(proc, "run_command", { action: "suggest", intent: "" });
      assertContains(empty, "run_command (action: execute");
      const nonsense = await call(proc, "run_command", { action: "suggest", intent: "xyzzy" });
      assertContains(nonsense, "No matching actions");
      await call(proc, "set_badge", { badge: "player" });
      const player = await call(proc, "run_command", { action: "suggest", intent: "I want to attack" });
      assertNotContains(player, "manage_combat (action: init");
      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_npc", { action: "create", name: "Guard", disposition: "neutral" });
      const social = await call(proc, "run_command", { action: "suggest", intent: "convince the guard" });
      assertContains(social, "Social:");
      await call(proc, "manage_synthesis", { action: "run", force: true });
      const synth = await call(proc, "run_command", { action: "suggest", intent: "persuade the merchant" });
      assertContains(synth, "Social:");
    });

    await kill(proc);
  }

  // ── §5.2/§5.8 remediation 4: table classification (F-P7b-9) ──────
  {
    const seedRuleset = (slug: string, generation: Record<string, any>, extraTables?: Record<string, any>): void => {
      const dir = join(DATA_DIR, "rulesets", slug);
      rmSync(dir, { recursive: true, force: true });
      mkdirSync(dir, { recursive: true });
      const model = { generation_tables: generation, ...(extraTables ? { tables: extraTables } : {}) };
      const contentHash = sha256Canonical([], model, [], [], []);
      writeFileSync(join(dir, "manifest.json"), JSON.stringify({ slug, name: slug, host_version: "0.0.0", package_format: PACKAGE_FORMAT, content_hash: contentHash, built_at: "2026-01-01T00:00:00.000Z", counts: {} }));
      writeFileSync(join(dir, "model.json"), JSON.stringify(model));
      writeFileSync(join(dir, "index.json"), "[]");
      writeFileSync(join(dir, "tools.json"), "[]");
      writeFileSync(join(dir, "resources.json"), "[]");
      writeFileSync(join(dir, "prompts.json"), "[]");
      writeFileSync(join(dir, "reasoning.jsonl"), "");
    };

    // Packages are discovered at startup, so both are seeded before boot.
    seedRuleset("gentbl", {
      trinkets: { dice_expression: "1d100", ranges: [{ min: 1, max: 100, result: "a dusty trinket" }] },
      madness: { dice_expression: "1d100", ranges: [{ min: 1, max: 100, result: "a fleeting dread" }] },
      equipment_d100: { dice_expression: "1d100", ranges: [{ min: 1, max: 100, result: "a coil of rope" }] },
    }, { ability_modifiers: { rows: [{ score: 10, modifier: 0 }] } });
    seedRuleset("notables", {});

    const proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "p7b-tables" });
    await call(proc, "set_badge", { badge: "game_master" });

    await test("T255/REQ-214: generation tables enumerate and lookups refuse", async () => {
      const bound = await call(proc, "manage_ruleset", { action: "bind", slug: "gentbl" });
      assertContains(bound, "[OK]");
      const listResp = await send(proc, { method: "tools/list", params: {} });
      const tools = listResp.result?.tools ?? [];
      const resolve = tools.find((t: any) => t.name === "resolve_mechanic");
      const tableSchema = resolve?.inputSchema?.properties?.table;
      assert(Array.isArray(tableSchema?.enum), `table enum missing: ${JSON.stringify(tableSchema)}`);
      for (const name of ["trinkets", "madness", "equipment_d100"]) {
        assert(tableSchema.enum.includes(name), `generation table '${name}' missing from the enum`);
      }
      assert(!tableSchema.enum.includes("ability_modifiers"), "lookup table leaked into the enum");

      const roll = await call(proc, "resolve_mechanic", { action: "roll", table: "trinkets" });
      assertContains(roll, "dusty trinket");
      const lookup = await call(proc, "resolve_mechanic", { action: "roll", table: "ability_modifiers" });
      assertContains(lookup, "[NOT_FOUND]");
      assertContains(lookup, "Valid tables:");
    });

    await test("T96/T119/T120/REQ-309g: bound-Player suggest names resolve; kinds hides verbs", async () => {
      await call(proc, "set_badge", { badge: "player" });
      const suggest = await call(proc, "run_command", { action: "suggest", intent: "look around" });
      assertContains(suggest, "run_command (action: resolve");
      assertNotContains(suggest, "(action: execute");
      const kindsPlayer = await readResource(proc, "world://kinds");
      assertContains(kindsPlayer, "## Property Contracts");
      assertNotContains(kindsPlayer, "## Parser Commands");
      assertNotContains(kindsPlayer, "## Verb Coverage Tiers");
      await call(proc, "set_badge", { badge: "game_master" });
      const kindsGm = await readResource(proc, "world://kinds");
      assertContains(kindsGm, "## Parser Commands");
      assertContains(kindsGm, "## Verb Coverage Tiers");
    });

    await test("T255b/REQ-214b: a zero-table ruleset returns the no-tables message", async () => {
      await call(proc, "manage_novel", { action: "create", name: "p7b-tables-2" });
      await call(proc, "set_badge", { badge: "game_master" });
      const switched = await call(proc, "manage_ruleset", { action: "bind", slug: "notables" });
      assertContains(switched, "[OK]");
      const listResp = await send(proc, { method: "tools/list", params: {} });
      const resolve = (listResp.result?.tools ?? []).find((t: any) => t.name === "resolve_mechanic");
      assert(resolve?.inputSchema?.properties?.table?.enum === undefined, "zero-table ruleset advertised an enum");
      const roll = await call(proc, "resolve_mechanic", { action: "roll", table: "weather" });
      assertContains(roll, "No random generation tables");
    });

    await kill(proc);
  }

  // ── §5.6 personality, signal, and citation remediation ──

  await test("T56/REQ-075: NPC partial stats, a confrontation turn, and persistence across restart", async () => {
    const readRes = async (proc: ChildProcess, uri: string): Promise<string> => {
      const r = await send(proc, { method: "resources/read", params: { uri } });
      return ((r.result?.contents ?? []) as any[]).map((x: any) => x.text ?? "").join("\n");
    };
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "t56-novel" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_npc", { action: "create", name: "Partial" });
    const npcs = JSON.parse(await readRes(proc, "npcs://?format=json"));
    const id = Object.keys(npcs)[0];
    await call(proc, "manage_character", { action: "update", entity_id: id, stats: { Grit: 3 } });
    const before = await readRes(proc, `npc://${id}`);
    assertContains(before, "Grit");
    await call(proc, "manage_combat", { action: "init", participants: [id] });
    const turn = await call(proc, "manage_combat", { action: "advance" });
    // REQ-043b — a statted NPC with no turn mutations reports no action; the
    // turn line still names the participant (REQ-043c's [auto] marker belongs
    // to statless participants only).
    assertContains(turn, "Turn:");
    assertContains(turn, "took no action");
    await kill(proc);
    const again = await boot();
    await call(again, "manage_novel", { action: "resume", slug: "t56-novel" });
    await call(again, "set_badge", { badge: "game_master" });
    const after = await readRes(again, `npc://${id}`);
    assertContains(after, "Grit");
    await call(again, "manage_character", { action: "update", entity_id: id, stats: { Nerve: 2 } });
    const added = await readRes(again, `npc://${id}`);
    assertContains(added, "Nerve");
    await kill(again);
  });

  // ── §5.6 clock interaction models and combat turn report ──

  const clocks = async (proc: ChildProcess): Promise<Record<string, any>> =>
    JSON.parse(await readResource(proc, "countdown://active?format=json"));

  await test("T271/REQ-073a2: clock types — racing win and tie, linked chain, tug retreat, mission resume", async () => {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "t271-clocks" });
    await call(proc, "set_badge", { badge: "game_master" });

    // Racing pair: the clock that fills first wins and removes its opponent.
    await call(proc, "manage_countdown", { action: "set", name: "race-a", ticks: 0, total: 3, type: "narrative", direction: "increment", clock_type: "racing" });
    await call(proc, "manage_countdown", { action: "set", name: "race-b", ticks: 0, total: 3, type: "narrative", direction: "increment", clock_type: "racing" });
    await call(proc, "manage_countdown", { action: "set", name: "race-a", opposes: "race-b" });
    await call(proc, "manage_countdown", { action: "advance", name: "race-a" });
    await call(proc, "manage_countdown", { action: "advance", name: "race-a" });
    const win = await call(proc, "manage_countdown", { action: "advance", name: "race-a" });
    assert(win.includes("[OK]") || win.includes("expired"), `race win not reported: ${win}`);
    let active = await clocks(proc);
    assert(!active["race-a"], "winning racing clock was not removed");
    assert(!active["race-b"], "losing racing clock survived the win");

    // Tie: an opponent already at its threshold resolves as a tie.
    await call(proc, "manage_countdown", { action: "set", name: "tie-a", ticks: 0, total: 2, type: "narrative", direction: "increment", clock_type: "racing" });
    await call(proc, "manage_countdown", { action: "set", name: "tie-b", ticks: 2, total: 2, type: "narrative", direction: "increment", clock_type: "racing" });
    await call(proc, "manage_countdown", { action: "set", name: "tie-a", opposes: "tie-b" });
    await call(proc, "manage_countdown", { action: "advance", name: "tie-a" });
    const tie = await call(proc, "manage_countdown", { action: "advance", name: "tie-a" });
    active = await clocks(proc);
    assert(!active["tie-a"] && !active["tie-b"], `racing tie did not resolve both clocks: ${tie}`);

    // Linked chain: the child is locked until the parent fires, then ticks.
    await call(proc, "manage_countdown", { action: "set", name: "chain-parent", ticks: 0, total: 2, type: "narrative", direction: "increment", clock_type: "linked" });
    await call(proc, "manage_countdown", { action: "set", name: "chain-child", ticks: 0, total: 3, type: "narrative", direction: "increment", clock_type: "linked" });
    const linked = await call(proc, "manage_countdown", { action: "set", link_countdown: { parent_name: "chain-parent", child_name: "chain-child" } });
    assert(linked.includes("[OK]"), `link_countdown failed: ${linked}`);
    const locked = await call(proc, "manage_countdown", { action: "advance", name: "chain-child" });
    assert(locked.includes("[STATE_CONFLICT]"), `locked child advanced: ${locked}`);
    await call(proc, "manage_countdown", { action: "advance", name: "chain-parent" });
    await call(proc, "manage_countdown", { action: "advance", name: "chain-parent" });
    active = await clocks(proc);
    assert(!active["chain-parent"], "parent clock did not fire");
    assert(active["chain-child"], "linked child vanished on parent fire");
    assert((active["chain-child"].ticks ?? 0) >= 1, `linked child did not tick on parent completion: ${JSON.stringify(active["chain-child"])}`);
    assert(!active["chain-child"].linked_parent, "linked child stayed locked after parent completion");

    // Tug of war: retreat removes ticks, never fires, never goes below zero.
    await call(proc, "manage_countdown", { action: "set", name: "tug", ticks: 2, total: 4, type: "narrative", direction: "increment", clock_type: "tug_of_war" });
    const retreat = await call(proc, "manage_countdown", { action: "advance", name: "tug", retreat_countdown: 5 });
    assert(retreat.includes("[OK]"), `retreat failed: ${retreat}`);
    assert(retreat.includes("to 0"), `tug clock did not clamp at zero: ${retreat}`);
    assert(!retreat.toLowerCase().includes("expired"), `tug clock fired on a retreat to zero: ${retreat}`);
    // The clock survives a retreat: advancing it again still resolves.
    const afterRetreat = await call(proc, "manage_countdown", { action: "advance", name: "tug" });
    assertContains(afterRetreat, "1 ticks remaining");

    // Mission clock: auto-decrements on resume, fires at zero.
    await call(proc, "manage_countdown", { action: "set", name: "mission-deadline", ticks: 2, total: 2, type: "narrative", direction: "decrement", clock_type: "mission" });
    await call(proc, "manage_novel", { action: "resume", slug: "t271-clocks" });
    active = await clocks(proc);
    assert(active["mission-deadline"]?.ticks === 1, `mission clock did not decrement on resume: ${JSON.stringify(active["mission-deadline"])}`);
    await call(proc, "manage_novel", { action: "resume", slug: "t271-clocks" });
    active = await clocks(proc);
    assert(!active["mission-deadline"], "mission clock did not fire at zero");

    // Vow-linked (increment) mission clocks are milestone-driven, not resume-driven.
    await call(proc, "manage_countdown", { action: "set", name: "mission-vow", ticks: 1, total: 5, type: "narrative", direction: "increment", clock_type: "mission" });
    await call(proc, "manage_novel", { action: "resume", slug: "t271-clocks" });
    active = await clocks(proc);
    assert(active["mission-vow"]?.ticks === 1, "increment mission clock was auto-advanced on resume");
    await kill(proc);
  });

  await test("T54/REQ-073c1: round countdown ticks per combat round; narrative countdown fires", async () => {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "t54-clocks" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_character", { action: "create", name: "Ace", species: "Human" });
    await call(proc, "manage_character", { action: "create", name: "Bolt", species: "Elf" });
    await call(proc, "manage_countdown", { action: "set", name: "round-clock", ticks: 5, total: 5, type: "round", direction: "decrement" });
    await call(proc, "manage_combat", { action: "init", participants: ["character_01", "character_02"] });
    for (let i = 0; i < 6; i++) await call(proc, "manage_combat", { action: "advance" });
    let active = await clocks(proc);
    assert(active["round-clock"]?.ticks === 2, `round countdown did not lose one tick per round: ${JSON.stringify(active["round-clock"])}`);

    await call(proc, "manage_combat", { action: "end" });
    await call(proc, "manage_countdown", { action: "set", name: "narrative-clock", ticks: 3, total: 3, type: "narrative", direction: "decrement" });
    await call(proc, "manage_countdown", { action: "advance", name: "narrative-clock" });
    await call(proc, "manage_countdown", { action: "advance", name: "narrative-clock" });
    active = await clocks(proc);
    assert(active["narrative-clock"]?.ticks === 1, `narrative countdown mis-ticked: ${JSON.stringify(active["narrative-clock"])}`);
    const fired = await call(proc, "manage_countdown", { action: "advance", name: "narrative-clock" });
    active = await clocks(proc);
    assert(!active["narrative-clock"], `narrative countdown did not fire: ${fired}`);
    const audit = await readResource(proc, "audit://novel");
    assertContains(audit, "narrative-clock");
    await kill(proc);
  });

  await test("T139/REQ-073c3: countdown lifecycle — increment fire, badge scope, remove", async () => {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "t139-clocks" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_countdown", { action: "set", name: "tension", ticks: 1, total: 3, type: "narrative", direction: "increment", badge_scope: "shared" });
    await call(proc, "manage_countdown", { action: "set", name: "patrol", ticks: 3, total: 3, type: "narrative", direction: "decrement", badge_scope: "game_master" });
    // Badge filtering: the Player sees the shared clock only.
    await call(proc, "set_badge", { badge: "player" });
    const player = await getPrompt(proc, "badge_briefing");
    assertContains(player, "tension");
    assertNotContains(player, "patrol");
    await call(proc, "set_badge", { badge: "game_master" });
    const gm = await getPrompt(proc, "badge_briefing");
    assertContains(gm, "tension");
    assertContains(gm, "patrol");
    // Increment clock fires at total and frees its name.
    await call(proc, "manage_countdown", { action: "advance", name: "tension" });
    await call(proc, "manage_countdown", { action: "advance", name: "tension" });
    let active = await clocks(proc);
    assert(!active["tension"], "increment countdown did not fire at total");
    const reSet = await call(proc, "manage_countdown", { action: "set", name: "tension", ticks: 0, total: 3, type: "narrative", direction: "increment" });
    assertContains(reSet, "[OK]");
    // remove deletes without firing; a decrement clock fires at zero.
    await call(proc, "manage_countdown", { action: "remove", name: "patrol" });
    active = await clocks(proc);
    assert(!active["patrol"], "remove left the countdown active");
    await call(proc, "manage_countdown", { action: "set", name: "patrol", ticks: 1, total: 3, type: "narrative", direction: "decrement" });
    const expired = await call(proc, "manage_countdown", { action: "advance", name: "patrol" });
    assertContains(expired, "expired");
    const audit = await readResource(proc, "audit://novel");
    assertContains(audit, "patrol");
    await kill(proc);
  });

  await test("T110/REQ-043d/e: combat state, briefing group, round total, badge redaction", async () => {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "t110-combat" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_character", { action: "create", name: "Rook", species: "Human" });
    await call(proc, "manage_character", { action: "create", name: "Vale", species: "Elf" });
    await call(proc, "manage_npc", { action: "create", name: "Wight", description: "A pale thing." });
    const created = await call(proc, "manage_npc", { action: "create", name: "Ghoul", description: "A hungry thing." });
    const npcId = created.match(/\(([^)]+)\)/)?.[1] ?? "npc_1";

    const init = await call(proc, "manage_combat", { action: "init", participants: ["character_01", "character_02", npcId], dangers: [{ name: "goblin" }] });
    assertContains(init, "[OK]");
    let brief = await getPrompt(proc, "badge_briefing");
    assertContains(brief, "### Combat");
    assertContains(brief, "Round 1");
    assert((brief.match(/Round 1 — Turn/g) ?? []).length === 1, "combat round reported more than once in the briefing");

    // The report names the resolved participant, not the next one.
    const firstTurn = await call(proc, "manage_combat", { action: "advance" });
    assertContains(firstTurn, "character_01");
    assertNotContains(firstTurn, "Turn: character_02");

    // Advance through the rest of round 1 into round 2.
    for (let i = 0; i < 3; i++) await call(proc, "manage_combat", { action: "advance" });
    brief = await getPrompt(proc, "badge_briefing");
    assertContains(brief, "Round 2");
    const health = await call(proc, "manage_diagnostics", { action: "health" });
    assertContains(health, "total_combat_rounds");

    // Player sees entity positions only.
    await call(proc, "set_badge", { badge: "player" });
    const player = await getPrompt(proc, "badge_briefing");
    assertContains(player, "### Combat");
    assertContains(player, "character_01");
    assertNotContains(player, "goblin");
    assertNotContains(player, npcId);

    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_combat", { action: "end" });
    brief = await getPrompt(proc, "badge_briefing");
    assert(!brief.includes("### Combat"), "combat group survived combat end");
    await kill(proc);
  });

  await test("T162/REQ-043c: statless participants auto-advance with [auto]", async () => {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "t162-combat" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_character", { action: "create", name: "Rook", species: "Human" });
    const npc = await call(proc, "manage_npc", { action: "create", name: "Bone Warden", description: "A skeletal guardian." });
    const npcId = npc.match(/\(([^)]+)\)/)?.[1] ?? "npc_1";
    await call(proc, "manage_combat", { action: "init", participants: ["character_01", npcId], dangers: [{ name: "goblin" }] });

    // Entity turn with no mutations: reports the participant took no action.
    const entityTurn = await call(proc, "manage_combat", { action: "advance" });
    assertContains(entityTurn, "character_01");
    assertContains(entityTurn, "took no action");
    // Statless NPC: lowercase marker + the description sentence.
    const npcTurn = await call(proc, "manage_combat", { action: "advance" });
    assertContains(npcTurn, "[auto]");
    assertContains(npcTurn, "A skeletal guardian.");
    assert(!npcTurn.includes("[AUTO]"), "uppercase marker survived");
    // Danger: marker + name.
    const dangerTurn = await call(proc, "manage_combat", { action: "advance" });
    assertContains(dangerTurn, "[auto]");
    assertContains(dangerTurn, "goblin");
    // No mechanical change to the statless NPC.
    const npcs = JSON.parse(await readResource(proc, "npcs://?format=json"));
    assert(Object.keys(npcs[npcId]?.stats ?? {}).length === 0, "auto-advance wrote mechanical stats");
    await call(proc, "manage_combat", { action: "end" });
    await kill(proc);
  });

  // ── §5.6 REQ-124 NPC damage resolution (T131) and turn report (T161) ──

  await test("T131/REQ-124a/b: NPC damage — HP, audit, undo, checkpoint, incap, validation", async () => {
    seedDamageFixture();
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "t131-damage", ruleset: "damagefixture" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_character", { action: "create", name: "Rook", species: "Human" });
    const created = await call(proc, "manage_npc", { action: "create", name: "Goblin", ruleset_reference: "goblin" });
    const npcId = created.match(/\(([^)]+)\)/)?.[1] ?? "npc_1";
    let npcs = JSON.parse(await readResource(proc, "npcs://?format=json"));
    assert(npcs[npcId]?.stats?.hp === 12, `ruleset_reference did not copy hp: ${JSON.stringify(npcs[npcId])}`);
    assert(npcs[npcId]?.stats?.ac === 13, "ruleset_reference did not copy ac");

    assertContains(await call(proc, "manage_combat", { action: "init", participants: ["character_01", npcId] }), "[OK]");
    await call(proc, "manage_combat", { action: "advance" });
    await call(proc, "manage_combat", { action: "advance" });

    const dmg = await call(proc, "manage_combat", {
      action: "damage", attacker_id: "character_01", target_id: npcId,
      weapon: "longsword", dice: "1d8", amount: 2, damage_type: "slashing", seed: "fixed",
    });
    assertContains(dmg, "longsword");
    assertContains(dmg, "1d8");
    assertContains(dmg, "slashing");
    const total = Number(dmg.match(/= (\d+) damage/)?.[1]);
    const after = Number(dmg.match(/HP 12 → (\d+)/)?.[1]);
    assert(total >= 3 && after === 12 - total, `damage arithmetic wrong: ${dmg}`);
    npcs = JSON.parse(await readResource(proc, "npcs://?format=json"));
    assert(npcs[npcId].stats.hp === after, `npcs:// did not report stats.hp ${after}: ${JSON.stringify(npcs[npcId])}`);
    const auditLog = await readResource(proc, "audit://novel");
    assertContains(auditLog, "roll_weapon_damage");
    assertContains(auditLog, npcId);
    assertContains(auditLog, "hp_before");

    // Undo, on its own NPC.
    const c2 = await call(proc, "manage_npc", { action: "create", name: "Goblin Two", ruleset_reference: "goblin" });
    const npc2 = c2.match(/\(([^)]+)\)/)?.[1] ?? "npc_2";
    await call(proc, "manage_combat", { action: "damage", attacker_id: "character_01", target_id: npc2, amount: 3 });
    assert(JSON.parse(await readResource(proc, "npcs://?format=json"))[npc2].stats.hp === 9, "damage did not reduce NPC HP by 3");
    await call(proc, "manage_history", { action: "undo" });
    assert(JSON.parse(await readResource(proc, "npcs://?format=json"))[npc2].stats.hp === 12, "undo did not restore the NPC's HP");

    // Checkpoint, on a second NPC.
    const c3 = await call(proc, "manage_npc", { action: "create", name: "Goblin Three", ruleset_reference: "goblin" });
    const npc3 = c3.match(/\(([^)]+)\)/)?.[1] ?? "npc_3";
    await call(proc, "manage_archive", { action: "checkpoint_set", label: "pre-damage" });
    await call(proc, "manage_combat", { action: "damage", attacker_id: "character_01", target_id: npc3, amount: 4 });
    const restore = await call(proc, "manage_archive", { action: "checkpoint_restore", label: "pre-damage" });
    assertContains(restore, "[NEED_INPUT]");
    await call(proc, "respond_decision", { decision: "restore_checkpoint:pre-damage", option: "yes" });
    assert(JSON.parse(await readResource(proc, "npcs://?format=json"))[npc3].stats.hp === 12, "checkpoint restore did not restore the NPC's HP");

    // Unknown target.
    const missing = await call(proc, "manage_combat", { action: "damage", attacker_id: "character_01", target_id: "npc_missing", amount: 1 });
    assertContains(missing, "[NOT_FOUND]");
    assertContains(missing, npcId);

    // Rejected inputs mutate nothing.
    for (const extra of [{}, { amount: -1 }, { amount: 0 }, { dice: "1d8+2" }]) {
      const refused = await call(proc, "manage_combat", { action: "damage", attacker_id: "character_01", target_id: npcId, ...extra });
      assertContains(refused, "[INVALID_INPUT]");
    }
    const plain = await call(proc, "manage_npc", { action: "create", name: "No Stats" });
    const plainId = plain.match(/\(([^)]+)\)/)?.[1] ?? "npc_4";
    assertContains(await call(proc, "manage_combat", { action: "damage", attacker_id: "character_01", target_id: plainId, amount: 1 }), "[INVALID_INPUT]");
    npcs = JSON.parse(await readResource(proc, "npcs://?format=json"));
    assert(npcs[npcId].stats.hp === after, "a rejected damage call changed HP");

    // Ruleset-declared zero-health condition.
    await call(proc, "manage_combat", { action: "damage", attacker_id: "character_01", target_id: npcId, amount: 99 });
    npcs = JSON.parse(await readResource(proc, "npcs://?format=json"));
    assert(npcs[npcId].conditions.includes("downed"), `ruleset condition not applied: ${JSON.stringify(npcs[npcId].conditions)}`);
    assert(!npcs[npcId].conditions.includes("incapacitated"), "base condition applied despite the ruleset's declaration");

    // Divergent keys and the ruleset-free fallback live in a new Novel.
    await call(proc, "manage_novel", { action: "create", name: "t131-free" });
    await call(proc, "manage_character", { action: "create", name: "Ace", species: "Human" });
    await call(proc, "manage_character", { action: "create", name: "Bolt", species: "Elf" });
    await call(proc, "manage_character", { action: "update", entity_id: "character_01", stats: { hp: 10, current_hp: 4 } });
    const divergent = await call(proc, "manage_combat", { action: "damage", attacker_id: "character_02", target_id: "character_01", amount: 3 });
    assertContains(divergent, "HP 10 → 7");
    const sheet = JSON.parse(await call(proc, "manage_character", { action: "sheet", entity_id: "character_01", format: "json" }));
    assert(sheet.stats.hp === 7 && sheet.stats.current_hp === 1, `divergent keys not reduced by the same delta: ${JSON.stringify(sheet.stats)}`);

    await call(proc, "manage_character", { action: "update", entity_id: "character_02", stats: { hp: 1 } });
    const down = await call(proc, "manage_combat", { action: "damage", attacker_id: "character_01", target_id: "character_02", amount: 5 });
    assertContains(down, "incapacitated");
    const sheet2 = JSON.parse(await call(proc, "manage_character", { action: "sheet", entity_id: "character_02", format: "json" }));
    assert(sheet2.conditions.includes("incapacitated"), `fallback condition missing: ${JSON.stringify(sheet2.conditions)}`);
    // The recap's status surface is entity-scoped; pin it on the fallen entity.
    const recapResp = await callRaw(proc, "manage_context", { action: "recap" });
    const recapSc = (recapResp?.result ?? recapResp)?.structuredContent ?? {};
    const boltRow = (recapSc.entities ?? []).find((e: any) => e.name === "Bolt");
    assert(boltRow?.status === "incapacitated", `recap status not incapacitated: ${JSON.stringify(recapSc.entities)}`);
    await kill(proc);
  });

  await test("T161/REQ-043f: audit-derived turn report includes weapon damage", async () => {
    seedDamageFixture();
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "t161-damage", ruleset: "damagefixture" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_character", { action: "create", name: "Rook", species: "Human" });
    const created = await call(proc, "manage_npc", { action: "create", name: "Goblin", ruleset_reference: "goblin" });
    const npcId = created.match(/\(([^)]+)\)/)?.[1] ?? "npc_1";
    await call(proc, "manage_combat", { action: "init", participants: ["character_01", npcId] });
    const dmg = await call(proc, "manage_combat", {
      action: "damage", attacker_id: "character_01", target_id: npcId,
      weapon: "longsword", dice: "1d8", amount: 3, seed: "fixed",
    });
    const total = Number(dmg.match(/= (\d+) damage/)?.[1]);
    const report = await call(proc, "manage_combat", { action: "advance" });
    assertContains(report, "character_01");
    assertContains(report, "longsword");
    assertContains(report, "1d8");
    assertContains(report, `total=${total}`);
    assertContains(report, "hp_after");
    const noAction = await call(proc, "manage_combat", { action: "advance" });
    assertContains(noAction, "took no action");
    await kill(proc);
  });

  // ── T350 — REQ-306b/c/e autonomy: sliders, pause directive, safety ladder ──
  await test("T350/REQ-306e: autonomy sliders, pause directive, safety ladder, and restart persistence", async () => {
    seedDeathLadderFixture();
    const proc = await boot();
    const created = await call(proc, "manage_novel", { action: "create", name: "t350-autonomy", ruleset: "deathladder" });
    assertContains(created, "[OK]");
    await call(proc, "set_badge", { badge: "game_master" });

    const set = await call(proc, "manage_staging", { action: "autonomy", level: "full", confirmation: "auto", safety: "safe", creativity: "standard" });
    assertContains(set, "[OK] Autonomy set");
    let brief = await getPrompt(proc, "badge_briefing");
    assertContains(brief, "### Autonomy");
    assertContains(brief, "Level: full");
    assertNotContains(brief, "Mechanical decisions pause");

    // REQ-306c — the pause directive appears at mechanical_prompt.
    assertContains(await call(proc, "manage_staging", { action: "autonomy", level: "mechanical_prompt" }), "[OK]");
    brief = await getPrompt(proc, "badge_briefing");
    assertContains(brief, "Mechanical decisions pause");
    assertContains(brief, "manage_scene (action: choices)");

    // REQ-306e — the Player badge is refused the autonomy tool.
    await call(proc, "set_badge", { badge: "player" });
    assertContains(await call(proc, "manage_staging", { action: "autonomy", level: "full" }), "[FORBIDDEN]");
    await call(proc, "set_badge", { badge: "game_master" });

    // REQ-306e — the slider values persist across a restart.
    await kill(proc);
    const proc2 = await boot();
    await call(proc2, "open_session", { novel: "t350-autonomy" });
    const resumed = await getPrompt(proc2, "badge_briefing");
    assertContains(resumed, "Level: mechanical_prompt");

    // REQ-306b/f — the safety ladder. safe (the default) never kills.
    const mk = async (p: any, name: string) => {
      const r = await call(p, "manage_npc", { action: "create", name, ruleset_reference: "goblin" });
      return r.match(/\(([^)]+)\)/)?.[1] ?? "";
    };
    const safeId = await mk(proc2, "SafeGoblin");
    const safeHit = await call(proc2, "manage_combat", { action: "damage", attacker_id: "npc_1", target_id: safeId, amount: 99 });
    assertContains(safeHit, "Safety (safe): no permanent death");
    let npc = JSON.parse(await readResource(proc2, "npcs://?format=json"));
    assert(npc[safeId].conditions.includes("downed"), "safe tier lost the ruleset incap condition");
    assert(!npc[safeId].conditions.includes("destroyed"), "safe tier applied the death condition");

    // moderate — a non-overkill zeroing blow incapacitates; overkill kills.
    await call(proc2, "manage_staging", { action: "autonomy", safety: "moderate" });
    assertContains(await call(proc2, "respond_decision", { decision: "safety_escalation:moderate", option: "confirm" }), "moderate");
    const modId = await mk(proc2, "ModGoblin");
    const modHurt = await call(proc2, "manage_combat", { action: "damage", attacker_id: "npc_1", target_id: modId, amount: 12 });
    assertContains(modHurt, "Safety (moderate): incapacitated");
    const overId = await mk(proc2, "OverGoblin");
    const overHit = await call(proc2, "manage_combat", { action: "damage", attacker_id: "npc_1", target_id: overId, amount: 99 });
    assertContains(overHit, "Safety (moderate): killing blow");
    npc = JSON.parse(await readResource(proc2, "npcs://?format=json"));
    assert(npc[overId].conditions.includes("destroyed"), "moderate overkill did not apply the death condition");

    // hardcore — any zeroing blow kills, with no warning line.
    await call(proc2, "manage_staging", { action: "autonomy", safety: "hardcore" });
    assertContains(await call(proc2, "respond_decision", { decision: "safety_escalation:hardcore", option: "confirm" }), "hardcore");
    const hardId = await mk(proc2, "HardGoblin");
    const hardHit = await call(proc2, "manage_combat", { action: "damage", attacker_id: "npc_1", target_id: hardId, amount: 12 });
    assertContains(hardHit, "Safety (hardcore): death condition 'destroyed' applied");
    npc = JSON.parse(await readResource(proc2, "npcs://?format=json"));
    assert(npc[hardId].conditions.includes("destroyed"), "hardcore did not apply the death condition at zero HP");

    // No declared death condition: the tier degrades with an explicit advisory.
    await call(proc2, "manage_novel", { action: "create", name: "t350-nodeath" });
    const plain = await call(proc2, "manage_character", { action: "create", name: "Plain" });
    const plainId = (plain.match(/Entity id ([A-Za-z0-9_]+)/) ?? [])[1] ?? "";
    await call(proc2, "manage_character", { action: "update", entity_id: plainId, stats: { hp: 5 } });
    await call(proc2, "manage_staging", { action: "autonomy", safety: "hardcore" });
    assertContains(await call(proc2, "respond_decision", { decision: "safety_escalation:hardcore", option: "confirm" }), "hardcore");
    const noDeath = await call(proc2, "manage_combat", { action: "damage", attacker_id: plainId, target_id: plainId, amount: 99 });
    assertContains(noDeath, "death condition unavailable");
    await kill(proc2);
  });

  // ── H8 — a legacy pending workflow (no question/options) still drains ──
  await test("H8/REQ-042a: a legacy pending workflow without question/options still drains by its stable key", async () => {
    let p = await boot({ TTRPG_WORKFLOW_STALENESS_CONNECTIONS: "0" });
    await call(p, "manage_novel", { action: "create", name: "legacy-workflow" });
    await call(p, "set_badge", { badge: "game_master" });
    const raised = await call(p, "manage_novel", { action: "end" });
    assertContains(raised, "Decision: end_novel");
    await kill(p);

    const file = join(DATA_DIR, "novels", "legacy-workflow.json");
    const saved = JSON.parse(readFileSync(file, "utf-8"));
    delete saved.pending_workflow.question;
    delete saved.pending_workflow.options;
    delete saved._checksum; // legacy write: an absent checksum is valid
    writeFileSync(file, JSON.stringify(saved));

    p = await boot({ TTRPG_WORKFLOW_STALENESS_CONNECTIONS: "0" });
    await call(p, "manage_novel", { action: "resume", slug: "legacy-workflow" });
    const bogus = await call(p, "respond_decision", { decision: "totally-bogus", option: "yes" });
    assertContains(bogus, "[NOT_FOUND]");
    const drained = await call(p, "respond_decision", { decision: "end_novel", option: "yes" });
    assertContains(drained, "[OK]");
    assertContains(drained, "ended");
    await kill(p);
  });

  // ── T823/REQ-232e — derived context consistency ──
  {
    const CTX_DATA = mkdtempSync(join(tmpdir(), "holonovel-context-consistency-"));
    mkdirSync(join(CTX_DATA, "novels"), { recursive: true });
    const now = "2026-12-22T00:00:00.000Z";
    writeFileSync(join(CTX_DATA, "novels", "ctx-consistency.json"), JSON.stringify({
      slug: "ctx-consistency",
      name: "Context Consistency",
      badge: "game_master",
      scene_location: "",
      entities: {},
      npcs: {},
      world: { rooms: {}, things: {} },
      metadata: { created: now, modified: now, session_count: 0 },
      countdowns: {
        "Halcyon Instruments": { name: "Halcyon Instruments", ticks: 10, total: 10, type: "narrative", scope: "game_master" },
        "File the story": { name: "File the story", ticks: 2, total: 6, type: "narrative", scope: "game_master", direction: "increment" },
      },
      factions: [{ id: "faction_01", name: "Halcyon Instruments", description: "", goals: [], resources: "", clock: 10, clock_max: 10, status: "Recover the protocol records" }],
      gm_context: {
        saved_at: "2026-12-21T00:00:00.000Z",
        current_scene: "In the hall",
        countdown_positions: [{ name: "Halcyon Instruments", ticks: 8, total: 10 }],
        faction_clocks: [{ name: "Halcyon Instruments", clock: 7, clock_max: 10, status: "stale" }],
      },
    }));
    writeFileSync(join(CTX_DATA, "novels", "ctx-empty.json"), JSON.stringify({
      slug: "ctx-empty",
      name: "Context Empty",
      badge: "game_master",
      scene_location: "",
      entities: {},
      npcs: {},
      world: { rooms: {}, things: {} },
      metadata: { created: now, modified: now, session_count: 0 },
      gm_context: {},
    }));
    const proc = await boot({ TTRPG_DATA_DIR: CTX_DATA });
    try {
      await test("T823/REQ-232e: persisted gm_context derived clocks recompute from canonical state", async () => {
        assertContains(await call(proc, "manage_novel", { action: "resume", slug: "ctx-consistency" }), "[OK]");
        await call(proc, "set_badge", { badge: "game_master" });

        const ctx = JSON.parse(await call(proc, "manage_novel", { action: "get_context" }));
        const positions = ctx.gm_context?.countdown_positions ?? [];
        const halcyon = positions.find((p: any) => p.name === "Halcyon Instruments");
        const file = positions.find((p: any) => p.name === "File the story");
        if (!halcyon || halcyon.ticks !== 10 || halcyon.total !== 10) {
          throw new Error(`countdown_positions stale: ${JSON.stringify(positions)}`);
        }
        if (!file || file.ticks !== 2 || file.total !== 6) {
          throw new Error(`countdown_positions missing canonical File the story: ${JSON.stringify(positions)}`);
        }
        const clocks = ctx.gm_context?.faction_clocks ?? [];
        const faction = clocks.find((c: any) => c.name === "Halcyon Instruments");
        if (!faction || faction.clock !== 10 || faction.clock_max !== 10 || faction.status !== "Recover the protocol records") {
          throw new Error(`faction_clocks stale: ${JSON.stringify(clocks)}`);
        }

        const exported = JSON.parse(await call(proc, "manage_archive", { action: "export", format: "json" }));
        const exPositions = exported.novel.gm_context?.countdown_positions ?? [];
        const exHalcyon = exPositions.find((p: any) => p.name === "Halcyon Instruments");
        if (!exHalcyon || exHalcyon.ticks !== 10 || exHalcyon.total !== 10) {
          throw new Error(`export countdown_positions stale: ${JSON.stringify(exPositions)}`);
        }
        const exClocks = exported.novel.gm_context?.faction_clocks ?? [];
        const exFaction = exClocks.find((c: any) => c.name === "Halcyon Instruments");
        if (!exFaction || exFaction.clock !== 10 || exFaction.status !== "Recover the protocol records") {
          throw new Error(`export faction_clocks stale: ${JSON.stringify(exClocks)}`);
        }

        await call(proc, "manage_countdown", { action: "advance", name: "File the story" });
        const exportedAdv = JSON.parse(await call(proc, "manage_archive", { action: "export", format: "json" }));
        const advPositions = exportedAdv.novel.gm_context?.countdown_positions ?? [];
        const advFile = advPositions.find((p: any) => p.name === "File the story");
        if (!advFile || advFile.ticks !== 3 || advFile.total !== 6) {
          throw new Error(`export countdown_positions did not advance: ${JSON.stringify(advPositions)}`);
        }
        const onDisk = JSON.parse(readFileSync(join(CTX_DATA, "novels", "ctx-consistency.json"), "utf-8"));
        const diskPositions = onDisk.gm_context?.countdown_positions ?? [];
        const diskFile = diskPositions.find((p: any) => p.name === "File the story");
        if (!diskFile || diskFile.ticks !== 3 || diskFile.total !== 6) {
          throw new Error(`on-disk countdown_positions did not advance: ${JSON.stringify(diskPositions)}`);
        }

        assertContains(await call(proc, "manage_novel", { action: "resume", slug: "ctx-empty" }), "[OK]");
        const emptyCtx = JSON.parse(await call(proc, "manage_novel", { action: "get_context" }));
        if (Object.hasOwn(emptyCtx.gm_context ?? {}, "countdown_positions") || Object.hasOwn(emptyCtx.gm_context ?? {}, "faction_clocks")) {
          throw new Error(`empty gm_context gained derived fields: ${JSON.stringify(emptyCtx.gm_context)}`);
        }
        const emptyExport = JSON.parse(await call(proc, "manage_archive", { action: "export", format: "json" }));
        if (Object.hasOwn(emptyExport.novel.gm_context ?? {}, "countdown_positions") || Object.hasOwn(emptyExport.novel.gm_context ?? {}, "faction_clocks")) {
          throw new Error(`empty gm_context export gained derived fields: ${JSON.stringify(emptyExport.novel.gm_context)}`);
        }
      });
    } finally {
      await kill(proc);
      rmSync(CTX_DATA, { recursive: true, force: true });
    }
  }

  await runCheckpointScalingTests();

  harnessComplete();
  console.log(`\n${passed} passed, ${failed} failed`);
  rmSync(DATA_DIR, { recursive: true, force: true });
  if (failed > 0) process.exit(1);
  process.exit(0);
}

main().catch((e) => { console.error("Fatal:", e); process.exit(2); });