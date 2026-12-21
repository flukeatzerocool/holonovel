// responsiveness.ts — deterministic large-state fixture, event-loop drift probe,
// and baseline comparison for the responsiveness lane. No network, no live user
// state; the fixture lives in a temporary data directory removed in finally.

import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import { readCounters } from "../../src/core/counters.js";

const STARTER_ARTIFACT = join(import.meta.dirname, "..", "..", "content", "torre-nosferatu.json");
const FIXED_TIME = "2026-01-01T00:00:00.000Z";

export const FIXTURE_MINIMUMS = {
  rooms: 100,
  things: 100,
  npcs: 100,
  story_entries: 1_000,
  event_log_entries: 10_000,
  evidence_records: 1_000,
  subjective_memories: 2_000,
  checkpoints: 100,
} as const;

export const SCAN_COUNTER_KEYS = [
  "belief_reconcile_scans",
  "subjective_recall_scans",
  "knowledge_index_scans",
  "save_serialize_passes",
] as const;

export type ScanCounterKey = (typeof SCAN_COUNTER_KEYS)[number];

export interface ScanCounters extends Record<ScanCounterKey, number> {}

export interface ResponsivenessMeasurement {
  event_loop_drift_ms: number;
  sync_save_ms: number;
  scan_counters: ScanCounters;
}

export interface ResponsivenessBaseline {
  version: 1;
  reason: string;
  measured: ResponsivenessMeasurement;
  thresholds: ResponsivenessMeasurement;
}

export const EVENT_LOOP_DRIFT_FLOOR_MS = 250;
export const SYNC_SAVE_FLOOR_MS = 500;

export interface DriftProbe {
  stop(): number;
  current(): number;
}

export function startEventLoopDriftProbe(intervalMs = 10): DriftProbe {
  let previous = performance.now();
  let maxDrift = 0;
  const timer = setInterval(() => {
    const now = performance.now();
    const drift = now - previous - intervalMs;
    if (drift > maxDrift) maxDrift = drift;
    previous = now;
  }, intervalMs);
  return {
    stop(): number {
      clearInterval(timer);
      return Math.round(maxDrift);
    },
    current(): number {
      return Math.round(maxDrift);
    },
  };
}

export function busyLoop(ms: number): void {
  const end = performance.now() + ms;
  let sink = 0;
  while (performance.now() < end) {
    sink = Math.sqrt(++sink);
  }
  if (sink < 0) console.error(sink);
}

export function generateSyntheticFixture(dataDir: string): Record<keyof typeof FIXTURE_MINIMUMS, number> {
  const novel = JSON.parse(readFileSync(STARTER_ARTIFACT, "utf-8"));
  const slug = "responsiveness-fixture";
  novel.slug = slug;
  novel.name = "Responsiveness Fixture";
  novel.badge = "game_master";
  novel.ruleset = null;
  novel.active_entity_id = "character_01";

  novel.world = novel.world ?? { rooms: {}, things: {} };
  const rooms: Record<string, any> = novel.world.rooms ?? {};
  let roomIndex = Object.keys(rooms).length;
  while (Object.keys(rooms).length < FIXTURE_MINIMUMS.rooms) {
    const id = `probe-room-${roomIndex}`;
    rooms[id] = {
      name: `Probe Room ${roomIndex}`,
      description: "A synthetic responsiveness room.",
      exits: {},
      doorRefs: {},
      annotations: {},
    };
    roomIndex++;
  }
  novel.world.rooms = rooms;

  const things: Record<string, any> = novel.world.things ?? {};
  const roomIds = Object.keys(rooms);
  let thingIndex = Object.keys(things).length;
  while (Object.keys(things).length < FIXTURE_MINIMUMS.things) {
    const id = `probe-thing-${thingIndex}`;
    things[id] = {
      name: `Probe Thing ${thingIndex}`,
      description: "A synthetic responsiveness thing.",
      kind: "thing",
      location: roomIds[thingIndex % roomIds.length],
      locationType: "room",
      portable: true,
      openable: false,
      open: false,
      lockable: false,
      locked: false,
      lit: false,
      switchable: false,
      switched_on: false,
      enterable: false,
      wearable: false,
      worn_by: null,
      readable: false,
      read_text: null,
      edible: false,
      drinkable: false,
      climbable: false,
      transparent: false,
      annotations: {},
    };
    thingIndex++;
  }
  novel.world.things = things;

  const npcs: Record<string, any> = novel.npcs ?? {};
  let npcIndex = Object.keys(npcs).length;
  while (Object.keys(npcs).length < FIXTURE_MINIMUMS.npcs) {
    const id = `npc-probe-${npcIndex}`;
    npcs[id] = {
      id,
      name: `Probe NPC ${npcIndex}`,
      description: "A synthetic responsiveness NPC.",
      location: "The Spire",
      conditions: [],
      condition_rounds: {},
    };
    npcIndex++;
  }
  novel.npcs = npcs;

  const story: any[] = Array.isArray(novel.story_journal) ? novel.story_journal : [];
  while (story.length < FIXTURE_MINIMUMS.story_entries) {
    const index = story.length;
    story.push({
      index,
      type: "moment",
      entry: `Probe story entry ${index}`,
      scene_anchor: "",
      entity_ids: ["character_01"],
      timestamp: FIXED_TIME,
    });
  }
  novel.story_journal = story;

  const events: any[] = [];
  for (let i = 0; i < FIXTURE_MINIMUMS.event_log_entries; i++) {
    events.push({
      ordinal: i + 1,
      source: "system",
      kind: "probe",
      text: `Probe event ${i + 1}`,
      at: FIXED_TIME,
    });
  }
  novel.event_log = events;

  const evidence: any[] = [];
  for (let i = 0; i < FIXTURE_MINIMUMS.evidence_records; i++) {
    evidence.push({
      id: `ev-${i + 1}`,
      entity_id: "character_01",
      subject: `probe-subject-${i % 25}`,
      predicate: i % 3 === 0 ? "mood" : "knows",
      object: `probe-object-${i % 40}`,
      polarity: i % 2 === 0 ? "positive" : "negative",
      status: "active",
      weight: 0.5,
      source: `probe-source-${i % 10}`,
      source_ordinals: [i + 1],
      at: FIXED_TIME,
    });
  }
  novel.evidence = evidence;

  const memories: any[] = [];
  for (let i = 0; i < FIXTURE_MINIMUMS.subjective_memories; i++) {
    memories.push({
      id: `sm-${i + 1}`,
      entity_id: "character_01",
      event_ordinal: i + 1,
      gist: `Probe memory ${i + 1}`,
      claim: {
        subject: "I",
        predicate: "remember",
        object: `probe ${i + 1}`,
        polarity: "positive",
      },
      felt_then: "calm",
      salience: 0.5,
      origin: "witnessed",
      disclosure: "open",
      at: FIXED_TIME,
    });
  }
  novel.subjective_memory = memories;

  const checkpoints: any[] = [];
  for (let i = 0; i < FIXTURE_MINIMUMS.checkpoints; i++) {
    checkpoints.push({
      label: `probe-${i + 1}`,
      timestamp: FIXED_TIME,
      ordinal: i + 1,
      state: {},
    });
  }
  novel.checkpoints = checkpoints;

  const counts = {
    rooms: Object.keys(rooms).length,
    things: Object.keys(things).length,
    npcs: Object.keys(npcs).length,
    story_entries: story.length,
    event_log_entries: events.length,
    evidence_records: evidence.length,
    subjective_memories: memories.length,
    checkpoints: checkpoints.length,
  };
  for (const key of Object.keys(FIXTURE_MINIMUMS) as Array<keyof typeof FIXTURE_MINIMUMS>) {
    if (counts[key] < FIXTURE_MINIMUMS[key]) {
      throw new Error(`responsiveness fixture ${key} is ${counts[key]} (minimum ${FIXTURE_MINIMUMS[key]})`);
    }
  }

  const novelsDir = join(dataDir, "novels");
  mkdirSync(novelsDir, { recursive: true });
  writeFileSync(join(novelsDir, `${slug}.json`), `${JSON.stringify(novel)}\n`, "utf-8");
  return counts;
}

function textOf(result: any): string {
  return (result?.content ?? []).map((part: any) => part?.text ?? "").join("\n");
}

function assertOk(label: string, result: any): void {
  if (result?.isError) {
    throw new Error(`${label} failed: ${textOf(result).slice(0, 300)}`);
  }
}

export async function measureResponsivenessLane(): Promise<ResponsivenessMeasurement> {
  const dataDir = mkdtempSync(join(tmpdir(), "holonovel-responsiveness-"));
  const savedEnv = {
    TTRPG_DATA_DIR: process.env.TTRPG_DATA_DIR,
    TTRPG_STARTER_NOVEL: process.env.TTRPG_STARTER_NOVEL,
    TTRPG_SEED: process.env.TTRPG_SEED,
    TTRPG_BELIEF_RECONCILIATION: process.env.TTRPG_BELIEF_RECONCILIATION,
  };
  try {
    generateSyntheticFixture(dataDir);
    process.env.TTRPG_DATA_DIR = dataDir;
    process.env.TTRPG_STARTER_NOVEL = "off";
    process.env.TTRPG_SEED = "1";
    process.env.TTRPG_BELIEF_RECONCILIATION = "true";
    const { createEngine } = await import("../../src/engine.js");
    const engine = await createEngine();
    try {
      assertOk("resume", await engine.tools.call("manage_novel", { action: "resume", slug: "responsiveness-fixture" }));
      await engine.tools.call("set_badge", { badge: "game_master" });
      assertOk("index_build", await engine.tools.call("manage_knowledge", { action: "index_build" }));
      assertOk(
        "warm-up scene set",
        await engine.tools.call("manage_scene", {
          action: "set",
          description: "responsiveness warm-up",
          skip_transition_hook: true,
        }),
      );

      const before = readCounters();
      const probe = startEventLoopDriftProbe(10);
      assertOk(
        "reconcile",
        await engine.tools.call("manage_belief", { action: "reconcile", entity_id: "character_01" }),
      );
      assertOk(
        "subjective_list",
        await engine.tools.call("manage_belief", { action: "subjective_list" }),
      );
      assertOk(
        "index_search",
        await engine.tools.call("manage_knowledge", { action: "index_search", query: "probe", limit: 5 }),
      );
      const saveStart = performance.now();
      assertOk(
        "sync save",
        await engine.tools.call("manage_scene", {
          action: "set",
          description: "responsiveness probe",
          skip_transition_hook: true,
        }),
      );
      const syncSaveMs = Math.round(performance.now() - saveStart);
      await new Promise((resolve) => setTimeout(resolve, 30));
      const drift = probe.stop();
      const after = readCounters();
      const scanCounters = {} as ScanCounters;
      for (const key of SCAN_COUNTER_KEYS) {
        scanCounters[key] = after[key] - before[key];
      }
      return {
        event_loop_drift_ms: drift,
        sync_save_ms: syncSaveMs,
        scan_counters: scanCounters,
      };
    } finally {
      engine.close();
    }
  } finally {
    rmSync(dataDir, { recursive: true, force: true });
    for (const [key, value] of Object.entries(savedEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

export function thresholdsFor(measured: ResponsivenessMeasurement): ResponsivenessMeasurement {
  return {
    event_loop_drift_ms: Math.max(EVENT_LOOP_DRIFT_FLOOR_MS, Math.ceil(measured.event_loop_drift_ms * 1.5)),
    sync_save_ms: Math.max(SYNC_SAVE_FLOOR_MS, Math.ceil(measured.sync_save_ms * 1.5)),
    scan_counters: { ...measured.scan_counters },
  };
}

export function maxMeasurements(runs: ResponsivenessMeasurement[]): ResponsivenessMeasurement {
  const first = runs[0]!;
  const max: ResponsivenessMeasurement = {
    event_loop_drift_ms: first.event_loop_drift_ms,
    sync_save_ms: first.sync_save_ms,
    scan_counters: { ...first.scan_counters },
  };
  for (const run of runs.slice(1)) {
    max.event_loop_drift_ms = Math.max(max.event_loop_drift_ms, run.event_loop_drift_ms);
    max.sync_save_ms = Math.max(max.sync_save_ms, run.sync_save_ms);
    for (const key of SCAN_COUNTER_KEYS) {
      max.scan_counters[key] = Math.max(max.scan_counters[key], run.scan_counters[key]);
    }
  }
  return max;
}

export function compareBaseline(
  measured: ResponsivenessMeasurement,
  baseline: ResponsivenessBaseline,
): string[] {
  const findings: string[] = [];
  if (measured.event_loop_drift_ms > baseline.thresholds.event_loop_drift_ms) {
    findings.push(
      `event_loop_drift_ms ${measured.event_loop_drift_ms} exceeds threshold ${baseline.thresholds.event_loop_drift_ms}`,
    );
  }
  if (measured.sync_save_ms > baseline.thresholds.sync_save_ms) {
    findings.push(`sync_save_ms ${measured.sync_save_ms} exceeds threshold ${baseline.thresholds.sync_save_ms}`);
  }
  for (const key of SCAN_COUNTER_KEYS) {
    const threshold = baseline.thresholds.scan_counters?.[key];
    if (typeof threshold !== "number") {
      findings.push(`baseline thresholds.scan_counters.${key} is missing`);
      continue;
    }
    if (measured.scan_counters[key] > threshold) {
      findings.push(`scan_counters.${key} ${measured.scan_counters[key]} exceeds threshold ${threshold}`);
    }
  }
  return findings;
}

export function renderBaseline(baseline: ResponsivenessBaseline): string {
  return `${JSON.stringify(baseline, null, 2)}\n`;
}
