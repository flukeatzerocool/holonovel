/**
 * transcript-replay.ts — shared golden-transcript parser and stdio replay client.
 *
 * Role: library module (no gate of its own). Appendix W and the B/N/X replay
 * harness read a transcript out of `spec/appendices-fixtures.md`, parse records
 * by structure, execute them against a live server, and compare the leading
 * bracket run. Keeping the parser and client here prevents three copies of the
 * same logic (REQ-277; `check-script-quality` C2).
 *
 * Exit codes: not an entry point.
 */

import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";

// ── Assertions ─────────────────────────────────────────────────────

export function assert(cond: boolean, message: string): void {
  if (!cond) throw new Error(message);
}

export function assertContains(hay: string, needle: string): void {
  if (!hay.toLowerCase().includes(needle.toLowerCase()))
    throw new Error(`expected to contain "${needle}", got: ${hay.substring(0, 300)}`);
}

export function assertNotContains(hay: string, needle: string): void {
  if (hay.toLowerCase().includes(needle.toLowerCase()))
    throw new Error(`expected NOT to contain "${needle}", got: ${hay.substring(0, 300)}`);
}

export function fatal(message: string): never {
  console.error(`FATAL: ${message}`);
  process.exit(2);
}

// ── Fixture extraction (the specification is the source) ───────────

export function fencedBlockAfter(spec: string, heading: string, specLabel: string): string {
  const at = spec.indexOf(heading);
  if (at < 0) fatal(`${specLabel}: heading "${heading}" not found`);
  const open = spec.indexOf("```", at);
  if (open < 0) fatal(`${specLabel}: no fenced block after "${heading}"`);
  const bodyStart = spec.indexOf("\n", open) + 1;
  if (bodyStart <= 0) fatal(`${specLabel}: unterminated fence after "${heading}"`);
  const close = spec.indexOf("```", bodyStart);
  if (close < 0) fatal(`${specLabel}: no closing fence for "${heading}"`);
  return spec.slice(bodyStart, close);
}

// ── Transcript records ─────────────────────────────────────────────

export interface TranscriptRecord {
  /** Short token as written in the transcript (novel, world, command, …). */
  token: string;
  args: Record<string, unknown>;
  /** Leading bracket run the transcript expects, or null for a prompt record. */
  expected: string[] | null;
  /** First response line, for diagnostics. */
  expectedText: string;
  /** Raw response lines, joined with newlines (capture mode). */
  responseText: string;
  /** Nearest `#` comment line before the request, if any. */
  comment: string | null;
}

/**
 * Parse a transcript by structure: a request starts at `→` and absorbs
 * continuation lines until the accumulated JSON parses; its response runs to
 * the next `→` or the end, with `#` comment and blank lines stripped.
 * Continuations join with a single space — the fixture wraps a JSON string
 * across lines.
 *
 * A `#` line immediately before a request is attached as `comment`, so a
 * harness can read a class marker without confusing it with response prose.
 */
export function parseTranscript(block: string, label = "transcript"): TranscriptRecord[] {
  const lines = block.split("\n");
  const records: TranscriptRecord[] = [];
  let pendingComment: string | null = null;
  let i = 0;
  while (i < lines.length) {
    const line = lines[i]!;
    if (line.trimStart().startsWith("→")) {
      const startLine = i + 1;
      const recordComment = pendingComment;
      pendingComment = null;
      let jsonText = line.slice(line.indexOf("→") + 1).trim();
      const token = jsonText.split(/\s+/)[0] ?? "";
      jsonText = jsonText.slice(token.length).trim();
      i++;
      let args: Record<string, unknown> | null = null;
      while (true) {
        try {
          args = JSON.parse(jsonText) as Record<string, unknown>;
          break;
        } catch {
          if (i >= lines.length)
            fatal(`${label}:${startLine}: request JSON never parses: ${jsonText.slice(0, 120)}`);
          jsonText += " " + lines[i]!.trim();
          i++;
        }
      }
      // Response: from here to the next `→`, skipping comment and blank lines.
      const response: string[] = [];
      while (i < lines.length && !lines[i]!.trimStart().startsWith("→")) {
        const l = lines[i]!.trim();
        if (l && !l.startsWith("#")) response.push(l);
        else if (l.startsWith("#")) pendingComment = l;
        i++;
      }
      const first = response[0] ?? "";
      const m = first.match(/^((?:\[[A-Z_]+\]\s*)+)/);
      records.push({
        token,
        args,
        expected: m ? [...m[1]!.matchAll(/\[([A-Z_]+)\]/g)].map((x) => x[1]!) : null,
        expectedText: first,
        responseText: response.join("\n"),
        comment: recordComment,
      });
    } else {
      const l = line.trim();
      if (l.startsWith("#")) pendingComment = l;
      i++;
    }
  }
  return records;
}

/** The full leading bracket run in a response, e.g. `["ERROR","RULE_VIOLATION"]`. */
export function leadingRun(text: string): string[] {
  const m = text.match(/^((?:\[[A-Z_]+\]\s*)+)/);
  return m ? [...m[1]!.matchAll(/\[([A-Z_]+)\]/g)].map((x) => x[1]!) : [];
}

// ── Minimal stdio client ───────────────────────────────────────────

export interface ReplayClient {
  call(name: string, args?: Record<string, unknown>): Promise<{ text: string; isError: boolean }>;
  listResources(): Promise<Array<{ uri: string } & Record<string, unknown>>>;
  read(uri: string): Promise<string>;
  getPrompt(name: string, args?: Record<string, string>): Promise<string>;
  /** The raw JSON-RPC exchange, for methods the convenience wrappers do not cover. */
  send(method: string, params: Record<string, unknown>): Promise<any>;
  /** The `initialize` result's advertised capabilities. */
  capabilities: Record<string, any>;
  close(): Promise<void>;
}

export interface BootOptions {
  serverScript: string;
  dataDir: string;
  /** Extra environment for the spawned server; merged over `process.env`. */
  env?: Record<string, string | undefined>;
  clientName?: string;
  /** Client capabilities sent at `initialize`; the Apps client negotiates here. */
  capabilities?: Record<string, unknown>;
}

export async function bootReplayClient(options: BootOptions): Promise<ReplayClient> {
  if (!existsSync(options.serverScript)) fatal(`server script not found: ${options.serverScript}`);
  const proc: ChildProcess = spawn("npx", ["tsx", options.serverScript], {
    env: { ...process.env, TTRPG_DATA_DIR: options.dataDir, ...options.env },
    stdio: ["pipe", "pipe", "pipe"],
  });
  let buf = "";
  let id = 0;
  const pending = new Map<number, (v: any) => void>();
  let stderr = "";
  proc.stdout!.on("data", (d: Buffer) => {
    buf += d.toString();
    const lines = buf.split("\n");
    buf = lines.pop() ?? "";
    for (const l of lines) {
      if (!l.trim()) continue;
      let m: any;
      try {
        m = JSON.parse(l);
      } catch {
        continue;
      }
      if (m.id !== undefined && pending.has(m.id)) {
        pending.get(m.id)!(m);
        pending.delete(m.id);
      }
    }
  });
  proc.stderr!.on("data", (d: Buffer) => {
    stderr = (stderr + d.toString()).slice(-4000);
  });
  proc.on("exit", (code) => {
    for (const [k, resolve] of pending) {
      pending.delete(k);
      resolve({ error: { message: `server exited (${code}); ${stderr.slice(-300)}` } });
    }
  });
  const send = (method: string, params: Record<string, unknown>): Promise<any> =>
    new Promise((resolve) => {
      const msgId = ++id;
      pending.set(msgId, resolve);
      proc.stdin!.write(JSON.stringify({ jsonrpc: "2.0", id: msgId, method, params }) + "\n");
    });
  const init = await send("initialize", {
    protocolVersion: "2025-06-18",
    capabilities: options.capabilities ?? {},
    clientInfo: { name: options.clientName ?? "transcript-replay", version: "1" },
  });
  if (init.error) fatal(`initialize failed: ${init.error.message}`);
  proc.stdin!.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
  const capabilities = (init.result?.capabilities ?? {}) as Record<string, any>;

  return {
    send,
    capabilities,
    async call(name, args = {}) {
      const raw = await send("tools/call", { name, arguments: args });
      if (raw.error) return { text: raw.error.message ?? "RPC error", isError: true };
      const text = (raw.result?.content ?? []).map((c: any) => c.text ?? "").join("\n");
      return { text, isError: raw.result?.isError === true };
    },
    async listResources() {
      const raw = await send("resources/list", {});
      if (raw.error) throw new Error(`resources/list: ${raw.error.message}`);
      return raw.result?.resources ?? [];
    },
    async read(uri) {
      const raw = await send("resources/read", { uri });
      if (raw.error) throw new Error(`resources/read ${uri}: ${JSON.stringify(raw.error)}`);
      return (raw.result?.contents ?? []).map((c: any) => c?.text ?? "").join("\n");
    },
    async getPrompt(name, args = {}) {
      const raw = await send("prompts/get", { name, arguments: args });
      if (raw.error) throw new Error(`prompts/get ${name}: ${raw.error.message}`);
      return (raw.result?.messages ?? []).map((m: any) => m?.content?.text ?? "").join("\n");
    },
    async close() {
      proc.kill("SIGKILL");
      await new Promise((r) => setTimeout(r, 100));
    },
  };
}
