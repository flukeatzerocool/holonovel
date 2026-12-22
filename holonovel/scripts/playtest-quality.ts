#!/usr/bin/env node
/**
 * playtest-quality.ts — deterministic play-quality walk driver. [gate]
 *
 * Replays scripts/fixtures/quality/deterministic-walk.json against a temporary
 * copy of the bundled tower and prints the stable JSON metric sheet consumed
 * by scripts/check-play-quality.ts. No model calls and no timestamps.
 *
 * Usage: tsx scripts/playtest-quality.ts [--artifact <path>] [--walk <path>]
 * Exit codes: 0 = sheet emitted, 1 = bad input/walk error, 2 = fatal error.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import {
  anchorPresent,
  classifyResult,
  escapeCompletion,
  fingerprintBreaks,
  hazardAudit,
  probeSample,
  roomDrift,
  roomSet,
  runSheet,
  stateDelta,
  stateFingerprint,
  unrecoveredDefects,
} from "./lib/playtest-lib.js";
import { installHarnessGuard, harnessComplete } from "./lib/harness-guard.js";
installHarnessGuard();

const ROOT = join(import.meta.dirname, "..");
const DEFAULT_ARTIFACT = join(ROOT, "content", "torre-nosferatu.json");
const DEFAULT_WALK = join(ROOT, "..", "scripts", "fixtures", "quality", "deterministic-walk.json");
const SERVER_SCRIPT = join(ROOT, "src", "index.ts");

const USAGE = `Usage: tsx scripts/playtest-quality.ts [--artifact <path>] [--walk <path>] [--help]

Exit codes: 0 = sheet emitted, 1 = bad input/walk error, 2 = fatal error.
`;

interface WalkStep {
  agent: "gm" | "player";
  tool: string;
  args: Record<string, unknown>;
}

interface WalkFixture {
  version: number;
  seed: number;
  skipped_rooms: string[];
  examine_count: number;
  steps: WalkStep[];
}

let nextId = 0;
const pending = new Map<number, { resolve: (value: any) => void; reject: (error: Error) => void }>();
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
        // Non-JSON diagnostics are ignored; MCP frames are JSON.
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

function send(proc: ChildProcess, message: Record<string, unknown>, timeoutMs = 120_000): Promise<any> {
  return new Promise((resolvePromise, reject) => {
    const id = ++nextId;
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

async function call(proc: ChildProcess, name: string, args: Record<string, unknown>): Promise<{ text: string; isError: boolean }> {
  const response = await send(proc, { method: "tools/call", params: { name, arguments: args } });
  if (response?.error) return { text: `[RPC_ERROR] ${JSON.stringify(response.error)}`, isError: true };
  const text = (response?.result?.content ?? []).map((part: any) => part?.text ?? "").join("\n");
  return { text, isError: response?.result?.isError === true };
}

function parseArgs(argv: string[]): { artifact: string; walk: string } {
  if (argv.includes("--help") || argv.includes("-h")) {
    console.log(USAGE);
    process.exit(0);
  }
  let artifact = DEFAULT_ARTIFACT;
  let walk = DEFAULT_WALK;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg === "--artifact" || arg === "--walk") {
      const value = argv[++i];
      if (!value || value.startsWith("--")) {
        console.error(`playtest-quality: ${arg} needs a path`);
        process.exit(1);
      }
      if (arg === "--artifact") artifact = value;
      else walk = value;
    } else {
      console.error(`playtest-quality: unknown argument ${arg}`);
      process.exit(1);
    }
  }
  return { artifact: resolve(artifact), walk: resolve(walk) };
}

function readJson(path: string): any {
  return JSON.parse(readFileSync(path, "utf-8"));
}

function countdownTicks(novel: any): Record<string, number> | null {
  if (!novel?.countdowns) return null;
  return Object.fromEntries(
    Object.entries(novel.countdowns).map(([name, cd]: [string, any]) => [name, Number(cd?.ticks ?? cd?.remaining ?? 0)]),
  );
}

function dispositions(novel: any): Record<string, string> | null {
  if (!novel?.npcs) return null;
  return Object.fromEntries(
    Object.values(novel.npcs).map((npc: any) => [String(npc?.name ?? ""), String(npc?.disposition ?? "")]),
  );
}

async function main(): Promise<void> {
  const { artifact: artifactPath, walk: walkPath } = parseArgs(process.argv.slice(2));
  let artifact: any;
  let walk: WalkFixture;
  try {
    artifact = readJson(artifactPath);
    walk = readJson(walkPath) as WalkFixture;
  } catch (error) {
    console.error(`playtest-quality: unreadable input: ${(error as Error).message}`);
    process.exit(1);
  }
  if (!Array.isArray(walk.steps) || typeof walk.examine_count !== "number" || !Array.isArray(walk.skipped_rooms)) {
    console.error("playtest-quality: walk fixture is missing steps, examine_count, or skipped_rooms");
    process.exit(1);
  }
  const artifactSha = createHash("sha256").update(readFileSync(artifactPath)).digest("hex");
  const slug = String(artifact.slug ?? "torre-nosferatu");
  const dataDir = mkdtempSync(join(tmpdir(), "holonovel-play-quality-"));
  const novelPath = join(dataDir, "novels", `${slug}.json`);
  let proc: ChildProcess | null = null;
  try {
    mkdirSync(join(dataDir, "novels"), { recursive: true });
    copyFileSync(artifactPath, novelPath);
    proc = spawn("npx", ["tsx", SERVER_SCRIPT], {
      cwd: ROOT,
      env: {
        ...process.env,
        TTRPG_DATA_DIR: dataDir,
        TTRPG_STARTER_NOVEL: "off",
        TTRPG_SEED: String(walk.seed ?? 1),
        TTRPG_LOG_LEVEL: "error",
      },
      stdio: ["pipe", "pipe", "pipe"],
    });
    attach(proc);
    await send(proc, {
      method: "initialize",
      params: {
        protocolVersion: "2024-11-05",
        capabilities: {},
        clientInfo: { name: "playtest-quality", version: "1" },
      },
    });
    proc.stdin!.write(`${JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" })}\n`);
    const resume = await call(proc, "manage_novel", { action: "resume", slug });
    if (resume.isError) {
      console.error(`playtest-quality: resume failed: ${resume.text.slice(0, 300)}`);
      process.exit(1);
    }

    const transcript: any[] = [];
    for (let i = 0; i < walk.steps.length; i++) {
      const step = walk.steps[i]!;
      const badge = step.agent === "gm" ? "game_master" : "player";
      const before = readJson(novelPath);
      const preFp = stateFingerprint(before);
      const roomsBefore = roomSet(before);
      const result = await call(proc, step.tool, step.args);
      const after = readJson(novelPath);
      const postFp = stateFingerprint(after);
      const roomsAfter = roomSet(after);
      const classified = classifyResult(result.text, result.isError);
      const tool = step.tool;
      const isLookup = /(^|_)lookup_|_search_rules$/.test(tool) || (tool === "manage_ruleset" && step.args?.action === "search");
      transcript.push({
        t: i + 1,
        agent: step.agent,
        badge,
        tool,
        args: step.args,
        prefix: classified.prefix,
        error_class: classified.error_class,
        mcp_error: classified.mcp_error,
        result: result.text.slice(0, 4000),
        pre_fp: preFp,
        post_fp: postFp,
        rooms_before: roomsBefore,
        rooms_after: roomsAfter,
        active_room: after?.entities?.[after?.active_entity_id]?.current_room ?? null,
        state_delta: stateDelta(before, after),
        countdowns_after: countdownTicks(after),
        dispositions_after: dispositions(after),
        lookup: isLookup ? { tool, anchor_present: anchorPresent(result.text) } : null,
      });
    }

    const examineRecords = transcript.filter(
      (record) => record.tool === "run_command" && /^examine\b/i.test(String(record.args?.command ?? "")),
    );
    const examineCount = examineRecords.length;
    if (examineCount !== walk.examine_count) {
      console.error(`playtest-quality: walk examine_count ${walk.examine_count} does not match transcript examine count ${examineCount}`);
      process.exitCode = 1;
      return;
    }
    const examinedRooms = [
      ...new Set(
        examineRecords
          .map((record) => record.active_room)
          .filter((room): room is string => typeof room === "string" && room.length > 0),
      ),
    ].sort();
    const roomNames = new Set(roomSet(artifact).map((room) => room.toLowerCase()));
    const examinedLower = new Set(examinedRooms.map((room) => room.toLowerCase()));
    for (const skipped of walk.skipped_rooms) {
      if (typeof skipped !== "string" || !roomNames.has(skipped.toLowerCase())) {
        console.error(`playtest-quality: skipped_rooms entry '${String(skipped)}' is not a room in the artifact`);
        process.exitCode = 1;
        return;
      }
      if (examinedLower.has(skipped.toLowerCase())) {
        console.error(`playtest-quality: skipped_rooms entry '${skipped}' was examined in the transcript`);
        process.exitCode = 1;
        return;
      }
    }
    const probes = probeSample(transcript, artifact, examinedRooms);
    const sheet = runSheet(transcript, roomSet(artifact), artifact);
    const lookups = transcript.filter((record) => record.lookup);
    const anchorHits = lookups.filter((record) => record.lookup.anchor_present === true).length;
    const metrics = {
      escape_completion: escapeCompletion(artifact),
      unrecovered_defect_turns: unrecoveredDefects(transcript).length,
      fingerprint_breaks: fingerprintBreaks(transcript).length,
      room_drift: roomDrift(transcript).length,
      anchor_ratio: lookups.length > 0 ? anchorHits / lookups.length : 1,
      unique_answers: probes.distinct_answers,
      player_driven_changes_per_10_turns: sheet.survivors.per_ten_measured_turns,
      bound_hazards: hazardAudit(artifact).hazards,
    };
    const orderedMetrics = Object.fromEntries(
      Object.keys(metrics)
        .sort()
        .map((key) => [key, metrics[key as keyof typeof metrics]]),
    );
    const output = {
      artifact_sha256: artifactSha,
      examine_count: examineCount,
      skipped_rooms: [...walk.skipped_rooms].sort(),
      metrics: orderedMetrics,
    };
    console.log(JSON.stringify(output, null, 2));
    harnessComplete();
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

try {
  await main();
} catch (error) {
  console.error(`playtest-quality: fatal: ${(error as Error).message}`);
  process.exit(2);
}
