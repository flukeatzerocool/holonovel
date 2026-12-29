#!/usr/bin/env node
// Workflow-lifecycle conformance harness (REQ-042, REQ-193, REQ-224, P50). [gate]
// Exercises T138 (raise/freeze/cancel-restore/resolve), T157 (restart survival),
// T266 (staleness auto-cancel), and T103 (character-creation undo, REQ-104c)
// against a real server process, including spawn/kill/respawn cycles against a
// shared data directory.

import { spawn, ChildProcess } from "node:child_process";
import { mkdtempSync, rmSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { computeContentHash } from "../src/rulesets.js";
import { jsonSchemaToZod } from "../src/tools/ruleset-surface.js";
import { PACKAGE_FORMAT } from "../src/generated/contract-fingerprints.js";
import { installHarnessGuard, harnessComplete } from "./lib/harness-guard.js";
installHarnessGuard();

const SERVER_SCRIPT = join(import.meta.dirname!, "..", "src", "index.ts");
const DATA_DIR = mkdtempSync(join(tmpdir(), "holonovel-workflow-test-"));

let passed = 0;
let failed = 0;
async function test(name: string, fn: () => void | Promise<void>): Promise<void> {
  try { await fn(); passed++; console.log(`  PASS ${name}`); }
  catch (e: any) { failed++; console.error(`  FAIL ${name}: ${e.message}`); }
}
function assertContains(hay: string, needle: string): void {
  if (!hay.toLowerCase().includes(needle.toLowerCase())) throw new Error(`expected to contain "${needle}", got: ${hay.substring(0, 300)}`);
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
  await send(proc, { method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "workflow-test", version: "1.0.0" } } });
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

async function raw(proc: ChildProcess, name: string, args: Record<string, unknown> = {}): Promise<any> {
  const resp = await send(proc, { method: "tools/call", params: { name, arguments: args } });
  if (resp.error) throw new Error(`RPC error: ${JSON.stringify(resp.error)}`);
  return resp.result ?? {};
}

async function renderBriefing(proc: ChildProcess): Promise<string> {
  const resp = await send(proc, { method: "prompts/get", params: { name: "badge_briefing", arguments: {} } });
  const messages = resp.result?.messages ?? [];
  return messages.map((m: any) => m?.content?.text ?? "").join("\n");
}

function kill(proc: ChildProcess): Promise<void> {
  return new Promise((resolve) => {
    proc.on("exit", () => resolve());
    proc.kill();
  });
}

function sleep(ms: number) { return new Promise((r) => setTimeout(r, ms)); }

function persistedRosterEntry(dataDir: string, name: string): any {
  const roster = JSON.parse(readFileSync(join(dataDir, "roster.json"), "utf-8"));
  const entry = Object.values(roster).find(
    (value: any) => value && typeof value === "object" && value.name === name,
  );
  if (!entry) throw new Error(`roster entry '${name}' was not persisted`);
  return entry;
}

// ── T801 declared-creation fixture (REQ-042g) ───────────────────────
// A self-contained package declaring two creation workflows with different
// step ids, so a chain keyed on the workflow object (rather than the tool)
// cannot make the second declaration unreachable. Written into the run's own
// data directory (never the shared one) so the package is invisible to the
// other cases.
function installDeclaredPackage(dataDir: string): void {
  const slug = "t801";
  const model: any = {
    creation: {
      create_hero: {
        entity: "Hero",
        id_prefix: "hero",
        steps: [
          {
            id: "stat-array",
            question: "Assign +4, +3, +2, and +1 to Might, Genius, Nerve, and Dash in any order.",
            options: [
              { value: "might-forward", label: "Might +4", grant: { Might: 4, Genius: 1, Nerve: 3, Dash: 2 } },
              { value: "genius-forward", label: "Genius +4", grant: { Might: 1, Genius: 4, Nerve: 3, Dash: 2 } },
            ],
          },
          {
            id: "boon",
            question: "Choose one boon from the Boons of the Spaceways table.",
            options: [
              { value: "ace-pilot", label: "Ace Pilot" },
              { value: "iron-will", label: "Iron Will" },
            ],
          },
        ],
        stats: { Peril: "0/8" },
      },
      create_courtier: {
        entity: "Courtier",
        id_prefix: "courtier",
        steps: [
          {
            id: "stat-array",
            question: "Assign +2, +1, and 0 to Charm, Insight, and Presence in any order.",
            options: [
              { value: "charm-forward", label: "Charm +2", grant: { Charm: 2, Insight: 1, Presence: 0 } },
              { value: "insight-forward", label: "Insight +2", grant: { Charm: 1, Insight: 2, Presence: 0 } },
            ],
          },
          {
            id: "faction",
            question: "Choose the courtier's home faction.",
            options: [
              { value: "house-vale", label: "House Vale" },
              { value: "house-rye", label: "House Rye" },
            ],
          },
        ],
        stats: { Standing: "0" },
      },
      create_scout: {
        entity: "Scout",
        id_prefix: "scout",
        steps: [
          { id: "first", question: "First Nerve grant.", options: [{ value: "one", label: "One", grant: { Nerve: 1 } }] },
          { id: "second", question: "Second Nerve grant.", options: [{ value: "two", label: "Two", grant: { Nerve: 2 } }] },
        ],
        stats: {},
      },
      create_unnamed: {
        entity: "Wanderer",
        id_prefix: "wanderer",
        steps: [
          { id: "first", question: "Pick.", options: [{ value: "one", label: "One", grant: { Nerve: 1 } }] },
        ],
        stats: {},
      },
      create_broken: {
        entity: "Broken",
        id_prefix: "broken",
        steps: [
          { id: "duplicate", question: "First.", options: [{ value: "one", label: "One" }] },
          { id: "duplicate", question: "Second.", options: [{ value: "two", label: "Two" }] },
        ],
      },
    },
  };
  const tools: any[] = [
    {
      name: "create_hero", title: "Create Hero",
      description: "Create a Hero through a declared workflow. Use when: starting a Hero. Do NOT use when: creating a Courtier — use create_courtier.",
      kind: "create", group: "author", phases: ["none", "setup", "scene", "closed"], mutation_class: "write",
      inputSchema: { type: "object", properties: { name: { type: "string", description: "Hero name." } }, required: ["name"] },
    },
    {
      name: "create_courtier", title: "Create Courtier",
      description: "Create a Courtier through a declared workflow. Use when: starting a Courtier. Do NOT use when: creating a Hero — use create_hero.",
      kind: "create", group: "author", phases: ["none", "setup", "scene", "closed"], mutation_class: "write",
      inputSchema: { type: "object", properties: { name: { type: "string", description: "Courtier name." } }, required: ["name"] },
    },
    {
      name: "create_scout", title: "Create Scout",
      description: "Create a Scout through two grant steps. Use when: testing a duplicate grant. Do NOT use when: creating a Hero — use create_hero.",
      kind: "create", group: "author", phases: ["none", "setup", "scene", "closed"], mutation_class: "write",
      inputSchema: { type: "object", properties: { name: { type: "string", description: "Scout name." } }, required: ["name"] },
    },
    {
      name: "create_unnamed", title: "Create Wanderer",
      description: "Create a Wanderer with no required name. Use when: testing the refusal. Do NOT use when: creating a named character — use create_hero.",
      kind: "create", group: "author", phases: ["none", "setup", "scene", "closed"], mutation_class: "write",
      inputSchema: { type: "object", properties: { name: { type: "string", description: "Wanderer name." } } },
    },
    {
      name: "create_broken", title: "Create Broken",
      description: "A deliberately malformed declaration. Use when: testing refusal. Do NOT use when: creating a character — use create_hero.",
      kind: "create", group: "author", phases: ["none", "setup", "scene", "closed"], mutation_class: "write",
      inputSchema: { type: "object", properties: { name: { type: "string", description: "Broken name." } }, required: ["name"] },
    },
  ];
  const index: any[] = [];
  const resources: any[] = [];
  const prompts: any[] = [];
  const manifest = {
    slug,
    name: "Declared Creation Fixture (REQ-042g)",
    host_version: "0.0.0",
    package_format: PACKAGE_FORMAT,
    content_hash: computeContentHash(index, model, tools, resources, prompts),
    built_at: "2026-11-28T00:00:00.000Z",
    counts: {},
  };
  const dir = join(dataDir, "rulesets", slug);
  mkdirSync(dir, { recursive: true });
  for (const [name, obj] of Object.entries({ "manifest.json": manifest, "index.json": index, "model.json": model, "tools.json": tools, "resources.json": resources, "prompts.json": prompts })) {
    writeFileSync(join(dir, name), JSON.stringify(obj, null, 2) + "\n");
  }
}

// ── Main ────────────────────────────────────────────────────────────

async function main() {
  console.log("=== Workflow-lifecycle conformance (REQ-042 / REQ-193 / REQ-224 / P50) ===\n");
  mkdirSync(DATA_DIR, { recursive: true });

  // ── T138: raise → freeze → cancel-restore → resolve ───────────────
  {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create",  name: "workflow-t138" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_character", { action: "create",  name: "Sentinel" });

    const raise = await call(proc, "manage_character", { action: "create" });
    assertContains(raise, "[NEED_INPUT]");

    await test("T138a: undo frozen during pending workflow", async () => {
      const r = await call(proc, "manage_history", {});
      assertContains(r, "[STATE_CONFLICT]");
    });
    await test("T138b: redo frozen during pending workflow", async () => {
      const r = await call(proc, "manage_history", { action: "redo" });
      assertContains(r, "[STATE_CONFLICT]");
    });
    await test("T138c: set_badge frozen during pending workflow", async () => {
      const r = await call(proc, "set_badge", { badge: "player" });
      assertContains(r, "[STATE_CONFLICT]");
    });
    await test("T138d: second workflow raise returns STATE_CONFLICT", async () => {
      const r = await call(proc, "manage_scene", { action: "choices",  prompt: "q", choices: [{ id: "a", label: "A" }] });
      assertContains(r, "[STATE_CONFLICT]");
    });

    await test("T138e: respond(cancel) cancels and restores pre-workflow snapshot", async () => {
      const r = await call(proc, "respond_decision", { decision: "character_creation", option: "cancel" });
      assertContains(r, "cancelled");
      // The pre-existing entity survives (it was present before the workflow).
      const sheet = await call(proc, "manage_character", { action: "sheet" });
      assertContains(sheet, "Sentinel");
    });

    await test("T138f: after cancel, a fresh workflow can be raised and resolved", async () => {
      const r = await call(proc, "manage_scene", { action: "choices",  prompt: "which path?", choices: [{ id: "north", label: "North" }, { id: "south", label: "South" }] });
      assertContains(r, "[NEED_INPUT]");
      const resolve = await call(proc, "respond_decision", { decision: "present_choices", option: "north" });
      assertContains(resolve, "north");
    });

    await test("T138/REQ-190: drained workflow restores blocked tools and clears pending", async () => {
      // After the T138f drain, undo must be callable (no pending workflow).
      const undo = await call(proc, "manage_history", {});
      if (undo.includes("A workflow decision is pending")) {
        throw new Error(`undo still blocked after drain: ${undo.substring(0, 120)}`);
      }
    });

    await test("T32/REQ-191: options render as display-label pairs (kebab, label)", async () => {
      const r = await call(proc, "manage_scene", { action: "choices",  prompt: "choose", choices: [{ id: "acrobatics", label: "Acrobatics" }, { id: "arcana", label: "Arcana" }] });
      assertContains(r, "acrobatics");
      assertContains(r, "Acrobatics");
      assertContains(r, "arcana");
    });

    // REQ-042b / REQ-191 / REQ-548d — the machine-readable option set carries
    // kebab values with display labels, a free-text option, and cancel last.
    await test("T32/REQ-548d: structured option set carries kebab value + label pairs", async () => {
      // Drain whatever the previous test raised so this assertion starts clean.
      await call(proc, "respond_decision", { decision: "present_choices", option: "cancel" });
      const res = await raw(proc, "manage_scene", { action: "choices",  prompt: "structured?", choices: [{ id: "acrobatics", label: "Acrobatics", description: "Balance" }, { id: "arcana", label: "Arcana" }] });
      const opts: Array<{ value: string; label: string }> = res.structuredContent?.options ?? [];
      const acro = opts.find((o) => o.value === "acrobatics");
      if (!acro) throw new Error(`no kebab value 'acrobatics' in ${JSON.stringify(opts)}`);
      if (acro.label !== "Acrobatics") throw new Error(`label=${acro.label}`);
      if (!opts.some((o) => o.value === "arcana" && o.label === "Arcana")) throw new Error(`arcana pair missing: ${JSON.stringify(opts)}`);
      if (!opts.some((o) => o.value === "")) throw new Error("free-text option missing");
      const last = opts[opts.length - 1];
      if (last.value !== "cancel" || last.label !== "Cancel") throw new Error(`cancel not last: ${JSON.stringify(last)}`);
      if (opts.length > 25) throw new Error(`${opts.length} options exceeds the 25 cap`);
      // Leave no workflow pending for the collision test.
      await call(proc, "respond_decision", { decision: "present_choices", option: "cancel" });
    });

    await test("S22/REQ-192: second respond on drained workflow returns STATE_CONFLICT", async () => {
      await call(proc, "manage_scene", { action: "choices",  prompt: "collide?", choices: [{ id: "a", label: "A" }] });
      const first = await call(proc, "respond_decision", { decision: "present_choices", option: "a" });
      assertContains(first, "[OK]");
      const second = await call(proc, "respond_decision", { decision: "present_choices", option: "a" });
      assertContains(second, "[STATE_CONFLICT]");
      if (second.includes("[NOT_FOUND]")) throw new Error("drained respond should be STATE_CONFLICT, not NOT_FOUND");
    });

    await kill(proc);
  }

  // ── T103: character creation undo (REQ-104c) ─────────────────────
  // Undo must reach a creation performed through either mode, be refused while
  // a creation decision is pending, and report STATE_CONFLICT on an empty
  // stack. This Novel takes exactly two snapshots (the two creations), each
  // popped by its own test, so the drained-stack assertion is exact.
  {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create",  name: "workflow-t103" });
    await call(proc, "set_badge", { badge: "game_master" });
    const rosterBefore = await call(proc, "manage_character", { action: "roster_list" });

    await test("T103/REQ-104c: undo after quick creation removes the character and leaves the roster unchanged", async () => {
      const created = await call(proc, "manage_character", { action: "create",  name: "Quick T103", species: "Human" });
      const id = created.match(/Entity id (\S+?)\./)?.[1];
      if (!id) throw new Error(`could not parse entity id from: ${created.slice(0, 200)}`);
      assertContains(await call(proc, "manage_history", { action: "undo" }), "[OK]");
      assertContains(await call(proc, "manage_character", { action: "sheet", entity_id: id }), "[NOT_FOUND]");
      const rosterAfter = await call(proc, "manage_character", { action: "roster_list" });
      if (rosterAfter !== rosterBefore) throw new Error(`roster changed across create+undo: ${rosterAfter.slice(0, 300)}`);
    });

    await test("T103/REQ-104c: undo after step-by-step creation removes the character", async () => {
      assertContains(await call(proc, "manage_character", { action: "create" }), "[NEED_INPUT]");
      const answers = ["Step T103", "Human", "Warrior 1", "10 10 10", "Perception", "Sword"];
      let last = "";
      for (const option of answers) {
        if (last.startsWith("[OK]")) break;
        last = await call(proc, "respond_decision", { decision: "character_creation", option });
      }
      if (!last.startsWith("[OK]")) throw new Error(`creation did not complete: ${last.slice(0, 200)}`);
      const id = last.match(/created as (\S+?) \(/)?.[1] ?? last.match(/created as (\S+?)\./)?.[1];
      if (!id) throw new Error(`could not parse entity id from: ${last.slice(0, 200)}`);
      assertContains(await call(proc, "manage_history", { action: "undo" }), "[OK]");
      assertContains(await call(proc, "manage_character", { action: "sheet", entity_id: id }), "[NOT_FOUND]");
      const rosterAfter = await call(proc, "manage_character", { action: "roster_list" });
      if (rosterAfter !== rosterBefore) throw new Error(`roster changed across create+undo: ${rosterAfter.slice(0, 300)}`);
    });

    await test("T103/REQ-104c: undo is refused while a creation decision is pending", async () => {
      assertContains(await call(proc, "manage_character", { action: "create" }), "[NEED_INPUT]");
      assertContains(await call(proc, "manage_history", { action: "undo" }), "[STATE_CONFLICT]");
      assertContains(await call(proc, "respond_decision", { decision: "character_creation", option: "cancel" }), "cancelled");
    });

    await test("T103/REQ-104c: undo on the drained creation stack returns STATE_CONFLICT", async () => {
      const undo = await call(proc, "manage_history", { action: "undo" });
      assertContains(undo, "[STATE_CONFLICT]");
      assertContains(undo, "Nothing to undo");
    });

    await kill(proc);
  }

  // ── T157: pending workflow survives restart; cancel restores ─────
  {
    let proc = await boot();
    await call(proc, "manage_novel", { action: "create",  name: "workflow-t157" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_character", { action: "create",  name: "PreExisting" });
    const raise = await call(proc, "manage_character", { action: "create" });
    assertContains(raise, "[NEED_INPUT]");

    await kill(proc);
    proc = await boot();
    await call(proc, "manage_novel", { action: "resume",  slug: "workflow-t157" });

    await test("T157: respond(cancel) after restart restores pre-workflow state", async () => {
      const cancel = await call(proc, "respond_decision", { decision: "character_creation", option: "cancel" });
      assertContains(cancel, "cancelled");
      const sheet = await call(proc, "manage_character", { action: "sheet" });
      assertContains(sheet, "PreExisting");
    });
    await kill(proc);
  }

  // ── T266: staleness auto-cancel (threshold) and disable (0) ───────
  {
    const THRESHOLD = "3";
    let proc = await boot({ TTRPG_WORKFLOW_STALENESS_CONNECTIONS: THRESHOLD });
    await call(proc, "manage_novel", { action: "create",  name: "workflow-t266" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_character", { action: "create",  name: "Anchor" });
    await call(proc, "manage_character", { action: "create" }); // raise workflow (connection 1)

    // Each resume after a restart is a new connection (REQ-224a).
    await kill(proc);
    proc = await boot({ TTRPG_WORKFLOW_STALENESS_CONNECTIONS: THRESHOLD });
    await call(proc, "manage_novel", { action: "resume",  slug: "workflow-t266" }); // connection 2

    await kill(proc);
    proc = await boot({ TTRPG_WORKFLOW_STALENESS_CONNECTIONS: THRESHOLD });
    await call(proc, "manage_novel", { action: "resume",  slug: "workflow-t266" }); // connection 3 → auto-cancel

    await test("T266a: staleness auto-cancels at threshold (workflow drained)", async () => {
      const health = await call(proc, "manage_diagnostics", { action: "health" });
      assertContains(health, '"active_novel": "workflow-t266"');
      // pending_workflow should be null (drained) — not report an open decision.
      const undo = await call(proc, "manage_history", {});
      // After auto-cancel, undo is callable again (no pending workflow).
      if (undo.includes("[STATE_CONFLICT] A workflow decision is pending")) {
        throw new Error(`undo still blocked by a pending workflow: ${undo.substring(0, 200)}`);
      }
    });
    await kill(proc);

    // Threshold=0 disables detection — workflow stays pending across resumes.
    proc = await boot({ TTRPG_WORKFLOW_STALENESS_CONNECTIONS: "0" });
    await call(proc, "manage_novel", { action: "create",  name: "workflow-t266b" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_character", { action: "create" });
    for (let i = 0; i < 4; i++) {
      await kill(proc);
      proc = await boot({ TTRPG_WORKFLOW_STALENESS_CONNECTIONS: "0" });
      await call(proc, "manage_novel", { action: "resume",  slug: "workflow-t266b" });
    }
    await test("T266c: threshold 0 disables auto-cancel (workflow still pending)", async () => {
      const health = await call(proc, "manage_diagnostics", { action: "health" });
      // pending_workflow still reports an open decision.
      assertContains(health, "character_creation");
    });
    await kill(proc);
  }

  // ── H8 — decision identity and option validation (REQ-042a/b, REQ-191) ──
  {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "h8-guard" });
    await call(proc, "set_badge", { badge: "game_master" });

    await test("H8/REQ-042a: a bogus decision id does not execute the pending workflow", async () => {
      const raised = await call(proc, "manage_novel", { action: "end" });
      assertContains(raised, "Decision: end_novel");
      const bogus = await call(proc, "respond_decision", { decision: "totally-bogus", option: "yes" });
      assertContains(bogus, "[NOT_FOUND]");
      const info = await call(proc, "manage_novel", { action: "info" });
      assertContains(info, "h8-guard");
      const cancel = await call(proc, "respond_decision", { decision: "end_novel", option: "cancel" });
      assertContains(cancel, "cancelled");
    });

    await test("H8/REQ-042b: an invalid option is refused; the listed empty string cancels explicitly", async () => {
      await call(proc, "manage_novel", { action: "end" });
      const bad = await call(proc, "respond_decision", { decision: "end_novel", option: "maybe" });
      assertContains(bad, "[NOT_FOUND]");
      assertContains(bad, "yes, cancel");
      const empty = await call(proc, "respond_decision", { decision: "end_novel", option: "" });
      assertContains(empty, "[OK]");
      assertContains(empty, "cancelled");
    });

    await test("H8/REQ-042a: whitespace-only decision differences are accepted", async () => {
      await call(proc, "manage_novel", { action: "end" });
      const spaced = await call(proc, "respond_decision", { decision: "  end_novel  ", option: "yes" });
      assertContains(spaced, "[OK]");
      assertContains(spaced, "ended");
    });

    await test("H8/REQ-191: the advertised kebab option value drains present_choices", async () => {
      await call(proc, "manage_novel", { action: "create", name: "h8-choices" });
      await call(proc, "set_badge", { badge: "game_master" });
      const raised = await call(proc, "manage_scene", { action: "choices", prompt: "Which way?", choices: [{ id: "take_stair", label: "Take the stair" }] });
      assertContains(raised, "present_choices");
      const drained = await call(proc, "respond_decision", { decision: "present_choices", option: "takestair" });
      assertContains(drained, "[OK]");
    });

    await kill(proc);
  }

  // ── I4/REQ-574 — turn and story-record coupling ────────────────────
  // A turn handle is required to record a story entry; taking a turn leaves an
  // open-turn marker that surfaces in the recap and at close while the process
  // is alive. The marker is session-scoped and does not survive a restart.
  {
    let proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "workflow-i4" });
    await call(proc, "set_badge", { badge: "game_master" });

    let consumed = "";
    await test("T667/REQ-574: recording a story entry without a turn handle refuses", async () => {
      const r = await call(proc, "manage_story", { action: "record", type: "moment", entry: "No turn behind this." });
      assertContains(r, "[STATE_CONFLICT]");
      assertContains(r, "take_turn");
    });

    await test("T667/REQ-574: take_turn mints a handle and record consumes it", async () => {
      const turn = await call(proc, "take_turn", { intent: "look around the hall" });
      assertContains(turn, "[TURN]");
      const handle = turn.match(/\[TURN\]\s+(\S+)/)?.[1];
      if (!handle) throw new Error(`no handle parsed: ${turn.slice(0, 160)}`);
      consumed = handle;
      const rec = await call(proc, "manage_story", { action: "record", type: "moment", entry: "The hall was quiet.", turn_handle: handle });
      assertContains(rec, "[OK]");
      const recap = await call(proc, "manage_context", { action: "recap" });
      if (recap.includes("[unrecorded-turn]")) throw new Error(`consumed turn still open: ${recap.slice(0, 200)}`);
    });

    await test("T667/REQ-574: a reused turn handle refuses", async () => {
      const replay = await call(proc, "manage_story", { action: "record", type: "moment", entry: "Replay.", turn_handle: consumed });
      assertContains(replay, "[STATE_CONFLICT]");
    });

    await test("T667/REQ-574: an unrecorded turn surfaces at close and the close still succeeds", async () => {
      const turn = await call(proc, "take_turn", { intent: "pick up the lantern" });
      const handle = turn.match(/\[TURN\]\s+(\S+)/)?.[1];
      if (!handle) throw new Error(`no handle parsed: ${turn.slice(0, 160)}`);
      const close = await call(proc, "close_session", {});
      assertContains(close, "[unrecorded-turn]");
      if (close.includes("[ERROR]")) throw new Error(`close refused instead of warning: ${close.slice(0, 200)}`);
      // Consume the open turn so the restart case starts from a clean floor.
      await call(proc, "manage_story", { action: "record", type: "moment", entry: "Lantern taken.", turn_handle: handle });
    });

    await test("T667/REQ-574: an unrecorded turn does not survive a restart", async () => {
      const turn = await call(proc, "take_turn", { intent: "listen at the door" });
      assertContains(turn, "[TURN]");
      await kill(proc);
      proc = await boot();
      await call(proc, "manage_novel", { action: "resume", slug: "workflow-i4" });
      const close = await call(proc, "close_session", {});
      if (close.includes("[unrecorded-turn]")) throw new Error(`a restart kept the open turn: ${close.slice(0, 200)}`);
    });

    await kill(proc);
  }

  // ── I6/REQ-196h — temporal commit for pacing autonomy ──────────────
  // A firing pacing window advances faction clocks and adds goal suggestions
  // while the briefing renders. The committed state must survive a restart, and
  // the restart must not re-fire the same window. TTRPG_PACING_WINDOW=1 makes a
  // handful of calls cross the threshold, so the row stays small.
  {
    let proc = await boot({ TTRPG_PACING_WINDOW: "1" });
    await call(proc, "manage_novel", { action: "create", name: "workflow-i6-clock" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_faction", { action: "create", name: "I6 Tide", goals: ["flood the harbor"] });
    // The NPC goal overlaps the faction's, so the suggestion is suppressed and
    // the firing window's only committed change is the advanced clock.
    await call(proc, "manage_npc", { action: "create", name: "I6 Watcher", location: "Vault", goals: "flood the harbor" });

    await test("T802/REQ-196h: a firing pacing window persists the advanced faction clock", async () => {
      const brief = await renderBriefing(proc);
      assertContains(brief, "[pacing]");
      await kill(proc);
      proc = await boot({ TTRPG_PACING_WINDOW: "1" });
      await call(proc, "manage_novel", { action: "resume", slug: "workflow-i6-clock" });
      const faction = await call(proc, "manage_faction", { action: "list", detail: true });
      assertContains(faction, '"clock": 1');
    });
    await kill(proc);
  }

  {
    let proc = await boot({ TTRPG_PACING_WINDOW: "1" });
    await call(proc, "manage_novel", { action: "create", name: "workflow-i6-suggest" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_faction", { action: "create", name: "I6 Harbor", goals: ["flood the harbor"] });
    await call(proc, "manage_npc", { action: "create", name: "I6 Keeper", location: "Vault", goals: "watch the tide" });

    await test("T802/REQ-196h: a firing window persists its suggestion and does not re-fire after a restart", async () => {
      const brief = await renderBriefing(proc);
      assertContains(brief, "[pacing]");
      assertContains(brief, "pursues");
      await kill(proc);
      proc = await boot({ TTRPG_PACING_WINDOW: "1" });
      await call(proc, "manage_novel", { action: "resume", slug: "workflow-i6-suggest" });
      // Resume and a read push the counter past the window again; the persisted
      // fired marker must still suppress a second autonomy cycle.
      await call(proc, "manage_faction", { action: "list" });
      assertContains(await renderBriefing(proc), "pursues");
      assertContains(await renderBriefing(proc), "pursues");
      const novel = JSON.parse(readFileSync(join(DATA_DIR, "novels", "workflow-i6-suggest.json"), "utf-8"));
      if (novel.pacing_autonomy_fired !== true) throw new Error(`pacing_autonomy_fired is ${JSON.stringify(novel.pacing_autonomy_fired)} after a restart`);
      const fired = (novel.audit_log ?? []).filter((e: any) => e.tool === "pacing-autonomy").length;
      if (fired !== 1) throw new Error(`pacing-autonomy fired ${fired} times, expected 1`);
      if ((novel.factions?.[0]?.clock ?? 0) !== 1) throw new Error(`faction clock advanced to ${novel.factions?.[0]?.clock}, expected 1`);
    });
    await kill(proc);
  }

  // ── I7/REQ-196h — observability polish ─────────────────────────────
  // An uncommitted roll is already surfaced by the recap; the close must carry
  // the same marker rather than closing over it.
  {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "workflow-i7-close" });
    await call(proc, "set_badge", { badge: "game_master" });

    await test("T802/REQ-196h: the close lists uncommitted rolls", async () => {
      const oracle = await call(proc, "manage_scene", { action: "oracle", question: "Is the door open?", likelihood: "50_50", seed: "7" });
      assertContains(oracle, "[OK]");
      const close = await call(proc, "close_session", {});
      assertContains(close, "[uncommitted-roll]");
      assertContains(close, "has no following state write");
    });
    await kill(proc);
  }

  // ── T323 (configured) — TTRPG_SYNTHESIS_AUTO_TRIGGER surfaced ───────
  {
    const proc = await boot({ TTRPG_SYNTHESIS_AUTO_TRIGGER: "on" });
    await test("T323/REQ-263: TTRPG_SYNTHESIS_AUTO_TRIGGER is surfaced in health", async () => {
      const h = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      if (h.synthesis_auto_trigger !== "on") throw new Error(`expected synthesis_auto_trigger 'on', got ${JSON.stringify(h.synthesis_auto_trigger)}`);
    });
    await kill(proc);
  }

  // ── T801 — ruleset-declared creation workflows (REQ-042g) ──────────
  // Two declaration shapes with different step ids; a per-object chain key
  // would leave the second shape unreachable.
  {
    const t801Dir = mkdtempSync(join(tmpdir(), "holonovel-t801-"));
    mkdirSync(t801Dir, { recursive: true });
    installDeclaredPackage(t801Dir);
    const proc = await boot({ TTRPG_DATA_DIR: t801Dir, TTRPG_STARTER_NOVEL: "off" });
    await call(proc, "manage_novel", { action: "create", name: "t801-hero" });

    await test("T801/REQ-427: a declared parameter description reaches the served schema", async () => {
      const listed = await send(proc, { method: "tools/list", params: { _meta: { scope: "all" } } });
      const tools = listed?.result?.tools ?? [];
      const scout = tools.find((t: any) => t.name === "t801_create_scout");
      if (!scout) throw new Error("t801_create_scout missing from scope=all");
      const desc = scout.inputSchema?.properties?.name?.description;
      if (desc !== "Scout name.") throw new Error(`served name description was ${JSON.stringify(desc)}`);
    });

    await test("T801/REQ-427: a declared default survives the optional wrap and leaves required-ness alone", () => {
      const optional = jsonSchemaToZod({
        type: "object",
        properties: { seed: { type: "string", description: "Seed value.", default: "x" } },
      });
      const parsed = optional.safeParse({});
      if (!parsed.success || parsed.data.seed !== "x") throw new Error(`declared default was not applied: ${JSON.stringify(parsed)}`);
      if (optional.shape.seed.description !== "Seed value.") throw new Error(`description lost: ${JSON.stringify(optional.shape.seed.description)}`);
      const required = jsonSchemaToZod({
        type: "object",
        properties: { name: { type: "string", default: "x" } },
        required: ["name"],
      });
      if (required.safeParse({}).success) throw new Error("a required property was relaxed by its default");
    });

    await test("T801/REQ-042g: declared create_hero raises its first step", async () => {
      const raised = await call(proc, "t801_create_hero", { name: "Buster" });
      assertContains(raised, "[NEED_INPUT]");
      assertContains(raised, "Decision: stat-array");
    });

    await test("T801/REQ-042g: the chain drains and renders the published completion line", async () => {
      const second = await call(proc, "respond_decision", { decision: "stat-array", option: "might-forward" });
      assertContains(second, "[NEED_INPUT]");
      assertContains(second, "Decision: boon");
      const done = await call(proc, "respond_decision", { decision: "boon", option: "ace-pilot" });
      assertContains(done, "[OK]");
      assertContains(done, "roster://hero_01");
      assertContains(done, "Might +4");
      assertContains(done, "Nerve +3");
      assertContains(done, "Peril 0/8");
      assertContains(done, "Boon: Ace Pilot");
      const hero = persistedRosterEntry(t801Dir, "Buster");
      if (hero.stats.Boon !== "Ace Pilot") throw new Error(`boon was not persisted: ${JSON.stringify(hero.stats)}`);
      if (hero.stats.Peril !== "0/8") throw new Error(`static stat was not persisted: ${JSON.stringify(hero.stats)}`);
      if (hero.stats.Might !== 4) throw new Error(`grant was not persisted: ${JSON.stringify(hero.stats)}`);
    });

    await test("T801/REQ-190: respond after completion returns STATE_CONFLICT", async () => {
      const after = await call(proc, "respond_decision", { decision: "boon", option: "ace-pilot" });
      assertContains(after, "[ERROR] [STATE_CONFLICT]");
    });

    await test("T801/REQ-042g: a second declaration with different step ids is reachable", async () => {
      await call(proc, "manage_novel", { action: "create", name: "t801-court" });
      const first = await call(proc, "t801_create_courtier", { name: "Vesper" });
      assertContains(first, "Decision: stat-array");
      const second = await call(proc, "respond_decision", { decision: "stat-array", option: "charm-forward" });
      assertContains(second, "Decision: faction");
      const done = await call(proc, "respond_decision", { decision: "faction", option: "house-vale" });
      assertContains(done, "[OK]");
      assertContains(done, "roster://courtier_01");
      const courtier = persistedRosterEntry(t801Dir, "Vesper");
      if (courtier.stats.Faction !== "House Vale") throw new Error(`label-only choice was not persisted: ${JSON.stringify(courtier.stats)}`);
      if (courtier.stats.Standing !== "0") throw new Error(`static stat was not persisted: ${JSON.stringify(courtier.stats)}`);
    });

    await test("T801/REQ-042h: later grants win a duplicate key", async () => {
      const raised = await call(proc, "t801_create_scout", { name: "Kit" });
      assertContains(raised, "Decision: first");
      const second = await call(proc, "respond_decision", { decision: "first", option: "one" });
      assertContains(second, "Decision: second");
      const done = await call(proc, "respond_decision", { decision: "second", option: "two" });
      assertContains(done, "roster://scout_01");
      const scout = persistedRosterEntry(t801Dir, "Kit");
      if (scout.stats.Nerve !== 2) throw new Error(`later grant did not win: ${JSON.stringify(scout.stats)}`);
    });

    await test("T801/REQ-042g: an absent name is refused, never invented", async () => {
      const r = await call(proc, "t801_create_unnamed", {});
      assertContains(r, "[MISSING_PARAM]");
      assertContains(r, "requires 'name'");
    });

    await test("T801/REQ-042h: a malformed declaration is refused", async () => {
      const broken = await call(proc, "t801_create_broken", { name: "Bad" });
      assertContains(broken, "[ERROR] [UNIMPLEMENTED]");
      assertContains(broken, "malformed");
    });

    await test("T801/REQ-042g: cancel leaves the roster byte-identical", async () => {
      const before = await call(proc, "manage_character", { action: "roster_list" });
      const raised = await call(proc, "t801_create_hero", { name: "Unused" });
      assertContains(raised, "Decision: stat-array");
      const cancelled = await call(proc, "respond_decision", { decision: "stat-array", option: "cancel" });
      assertContains(cancelled, "cancelled");
      const after = await call(proc, "manage_character", { action: "roster_list" });
      if (after !== before) throw new Error(`roster changed across cancel: ${after.slice(0, 300)}`);
    });

    await test("T801/REQ-042g: creation with no active Novel returns STATE_CONFLICT", async () => {
      await call(proc, "manage_novel", { action: "end" });
      const ended = await call(proc, "respond_decision", { decision: "end_novel", option: "yes" });
      assertContains(ended, "[OK]");
      const noNovel = await call(proc, "t801_create_hero", { name: "Nobody" });
      assertContains(noNovel, "[ERROR] [STATE_CONFLICT]");
    });

    await kill(proc);
    rmSync(t801Dir, { recursive: true, force: true });
  }

  harnessComplete();
  console.log(`\n${passed} passed, ${failed} failed`);
  rmSync(DATA_DIR, { recursive: true, force: true });
  if (failed > 0) process.exit(1);
  process.exit(0);
}

main().catch((e) => {
  console.error("Fatal:", e);
  process.exit(2);
});
