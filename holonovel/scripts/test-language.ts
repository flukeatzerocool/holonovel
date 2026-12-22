#!/usr/bin/env node
/**
 * test-language.ts — output language setting harness (REQ-669 / T819). [gate]
 *
 * Exercises the TTRPG_LANGUAGE default, a non-default BCP 47 override across
 * the prompt surfaces, invalid-tag fallback with a single warning, and
 * unchanged English built-in diagnostics.
 *
 * Exit codes: 0 = pass, 1 = failure, 2 = fatal.
 */
import { mkdtempSync, rmSync } from "node:fs";
import { spawn, type ChildProcess } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { installHarnessGuard, harnessComplete } from "./lib/harness-guard.js";
installHarnessGuard();

const ROOT = join(import.meta.dirname, "..");
const SERVER = join(ROOT, "src", "index.ts");

let passed = 0;
let failed = 0;
function test(name: string, fn: () => void | Promise<void>): Promise<void> {
  return (async () => {
    try {
      await fn();
      passed++;
      console.log(`  PASS ${name}`);
    } catch (error) {
      failed++;
      console.error(`  FAIL ${name}: ${(error as Error).message}`);
    }
  })();
}

let nextId = 0;
const pending = new Map<number, (msg: any) => void>();
let buffer = "";
let stderrText = "";

function attach(proc: ChildProcess): void {
  buffer = "";
  stderrText = "";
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
        // Non-JSON server log lines are not protocol frames.
      }
    }
  });
  proc.stderr!.on("data", (data: Buffer) => {
    stderrText += data.toString();
  });
}

function send(proc: ChildProcess, msg: any): Promise<any> {
  return new Promise((resolve) => {
    const id = ++nextId;
    pending.set(id, resolve);
    proc.stdin!.write(`${JSON.stringify({ ...msg, id, jsonrpc: "2.0" })}\n`);
  });
}

async function boot(dataDir: string, env: Record<string, string> = {}): Promise<ChildProcess> {
  const proc = spawn("npx", ["tsx", SERVER], {
    cwd: ROOT,
    env: {
      ...process.env,
      TTRPG_DATA_DIR: dataDir,
      TTRPG_STARTER_NOVEL: "off",
      TTRPG_ADVENTURE_DIR: join(dataDir, "adventures"),
      ...env,
    },
    stdio: ["pipe", "pipe", "pipe"],
  });
  attach(proc);
  await send(proc, {
    method: "initialize",
    params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "language", version: "1" } },
  });
  proc.stdin!.write(`${JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" })}\n`);
  await new Promise((resolve) => setTimeout(resolve, 350));
  return proc;
}

async function kill(proc: ChildProcess): Promise<void> {
  await new Promise<void>((resolve) => {
    proc.on("exit", () => resolve());
    proc.kill();
  });
}

async function call(proc: ChildProcess, name: string, args: Record<string, unknown> = {}): Promise<any> {
  const response = await send(proc, { method: "tools/call", params: { name, arguments: args } });
  if (response?.error) throw new Error(`RPC error: ${JSON.stringify(response.error)}`);
  return response.result ?? {};
}

async function callText(proc: ChildProcess, name: string, args: Record<string, unknown> = {}): Promise<string> {
  const result = await call(proc, name, args);
  return (result?.content ?? []).map((part: any) => part?.text ?? "").join("\n");
}

function messagesText(response: any): string {
  return (response.result?.messages ?? []).map((m: any) => m.content?.text ?? "").join("\n");
}

function promptRequest(proc: ChildProcess, name: string): Promise<any> {
  return send(proc, { method: "prompts/get", params: { name, arguments: {} } });
}

async function health(proc: ChildProcess): Promise<any> {
  const text = await callText(proc, "manage_diagnostics", { action: "health" });
  return JSON.parse(text.slice(text.indexOf("{")));
}

async function main(): Promise<void> {
  console.log("=== Output language setting (REQ-669 / T819) ===\n");

  const defaultDir = mkdtempSync(join(tmpdir(), "language-default-"));
  let proc: ChildProcess | null = null;
  try {
    proc = await boot(defaultDir, { TTRPG_LANGUAGE: "" });
    const current = proc;
    await test("T819/REQ-669 default language is en-US with no added directive", async () => {
      const report = await health(current);
      if (report.language !== "en-US") throw new Error(`language=${JSON.stringify(report.language)}`);
      const intro = messagesText(await promptRequest(current, "intro"));
      const briefing = messagesText(await promptRequest(current, "badge_briefing"));
      if (intro.includes("[language]") || briefing.includes("[language]")) {
        throw new Error("default prompt output already carries a language directive");
      }
    });
  } finally {
    if (proc) await kill(proc);
    rmSync(defaultDir, { recursive: true, force: true });
  }

  const frDir = mkdtempSync(join(tmpdir(), "language-fr-"));
  try {
    proc = await boot(frDir, { TTRPG_LANGUAGE: "fr-FR" });
    const current = proc;
    await test("T819/REQ-669 fr-FR reports active language and adds the directive to prompt surfaces", async () => {
      const report = await health(current);
      if (report.language !== "fr-FR") throw new Error(`language=${JSON.stringify(report.language)}`);
      for (const prompt of ["badge_briefing", "narrate", "intro"]) {
        const text = messagesText(await promptRequest(current, prompt));
        if (!text.includes("[language]") || !text.includes("fr-FR")) {
          throw new Error(`${prompt} lacks the fr-FR language directive: ${text.slice(-200)}`);
        }
      }
    });
    await test("T819/REQ-669 built-in diagnostics stay English under a non-default language", async () => {
      const errorText = await callText(current, "manage_scene", { action: "set" });
      if (!errorText.includes("[ERROR]")) throw new Error(`expected an English error envelope, got: ${errorText.slice(0, 160)}`);
      if (errorText.includes("[language]")) throw new Error("built-in error text carries the narrative directive");
    });
  } finally {
    if (proc) await kill(proc);
    rmSync(frDir, { recursive: true, force: true });
  }

  const invalidDir = mkdtempSync(join(tmpdir(), "language-invalid-"));
  try {
    proc = await boot(invalidDir, { TTRPG_LANGUAGE: "not a valid tag!!" });
    const current = proc;
    await test("T819/REQ-669 invalid language falls back to en-US with one warning", async () => {
      const report = await health(current);
      if (report.language !== "en-US") throw new Error(`language=${JSON.stringify(report.language)}`);
      await promptRequest(current, "intro");
      const warnings = stderrText.split("\n").filter((line) => line.includes("TTRPG_LANGUAGE="));
      if (warnings.length !== 1) throw new Error(`expected one warning, got ${warnings.length}: ${stderrText}`);
    });
  } finally {
    if (proc) await kill(proc);
    rmSync(invalidDir, { recursive: true, force: true });
  }

  harnessComplete();
  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

main().catch((error) => {
  console.error(`test-language: fatal: ${(error as Error).message}`);
  process.exit(2);
});
