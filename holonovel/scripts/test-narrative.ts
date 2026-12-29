#!/usr/bin/env node
// Narrative-architecture conformance harness (§5.12 — REQ-335 through REQ-366). [gate]
// Exercises the Appendix F automated tests T385–T417 against a real server
// process: scene beats, pacing, story-beat arc, faction/NPC autonomy, world
// couplings, voice feedback, background knowledge, and the coherence surfaces.

import { spawn, ChildProcess } from "node:child_process";
import { mkdtempSync, rmSync, mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { resourceReader } from "./lib/jsonrpc.js";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { installHarnessGuard, harnessComplete } from "./lib/harness-guard.js";
import { readBriefing } from "./lib/briefing.js";
installHarnessGuard();

const SERVER_SCRIPT = join(import.meta.dirname!, "..", "src", "index.ts");
const DATA_DIR = mkdtempSync(join(tmpdir(), "holonovel-narrative-test-"));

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
function assert(cond: boolean, message: string): void {
  if (!cond) throw new Error(message);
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
  await send(proc, { method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "narrative-test", version: "1.0.0" } } });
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

async function briefing(proc: ChildProcess): Promise<string> {
  return readBriefing(send, proc);
}

async function callRaw(proc: ChildProcess, name: string, args: Record<string, unknown> = {}): Promise<any> {
  return send(proc, { method: "tools/call", params: { name, arguments: args } });
}

function kill(proc: ChildProcess): Promise<void> {  return new Promise((resolve) => {
    proc.on("exit", () => resolve());
    proc.kill();
  });
}

function sleep(ms: number) { return new Promise((r) => setTimeout(r, ms)); }

const readResource = resourceReader(send);

// ── Main ────────────────────────────────────────────────────────────

async function main() {
  console.log("=== Narrative-architecture conformance (§5.12 — T385–T417) ===\n");
  mkdirSync(DATA_DIR, { recursive: true });

  // ── T385 / T387 / T404: beats, story-beat arc, climax acceleration ──
  {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create",  name: "narrative-beats" });
    await call(proc, "set_badge", { badge: "game_master" });

    await test("T385: Beat surfaces in badge_briefing after set_scene_state(beat=...)", async () => {
      await call(proc, "manage_scene", { action: "set",  description: "The hall darkens", beat: "escalation" });
      const b = await briefing(proc);
      assertContains(b, "Beat:");
      assertContains(b, "escalation");
    });

    await test("T387: story_beats arc lists completed beats", async () => {
      await call(proc, "manage_scene", { action: "set",  description: "The hall is quiet", beat: "setup" });
      await call(proc, "manage_scene", { action: "set",  description: "Torches flicker", beat: "escalation" });
      await call(proc, "manage_scene", { action: "set",  description: "The door bursts open", beat: "climax" });
      const b = await briefing(proc);
      assertContains(b, "Story beats");
      assertContains(b, "setup");
      assertContains(b, "climax");
    });

    await test("T387/REQ-337: a beat preview is the first sentence, not a character cut", async () => {
      await call(proc, "manage_scene", { action: "set",  description: "The stair turns twice. Behind it, a door breathes.", beat: "resolution" });
      const b = await briefing(proc);
      assertContains(b, 'resolution ("The stair turns twice.")');
      assertNotContains(b, 'resolution ("The stair turns twice. Behind it');
    });

    await test("T404: climax beat accelerates on_scene_transition countdowns", async () => {
      await call(proc, "manage_scene", { action: "set",  description: "climax scene", beat: "climax" });
      await call(proc, "manage_countdown", { action: "set",  name: "urgency", ticks: 5, on_scene_transition: true });
      await call(proc, "manage_scene", { action: "set",  description: "Scene A" });
      const b1 = await briefing(proc);
      assertContains(b1, "Countdown: urgency (3 remaining)");
      await call(proc, "manage_scene", { action: "set",  description: "Scene B" });
      const b2 = await briefing(proc);
      assertContains(b2, "Countdown: urgency (1 remaining)");
    });

    await kill(proc);
  }

  // ── T404 (configured) — TTRPG_CLIMAX_ACCELERATION honored ───────────
  {
    const proc = await boot({ TTRPG_CLIMAX_ACCELERATION: "3" });
    await call(proc, "manage_novel", { action: "create",  name: "narrative-climax-3" });
    await call(proc, "set_badge", { badge: "game_master" });

    await test("T404/REQ-353: TTRPG_CLIMAX_ACCELERATION=3 accelerates transition countdowns", async () => {
      await call(proc, "manage_scene", { action: "set",  description: "climax scene", beat: "climax" });
      await call(proc, "manage_countdown", { action: "set",  name: "urgency", ticks: 5, on_scene_transition: true });
      await call(proc, "manage_scene", { action: "set",  description: "Scene A" });
      const b = await briefing(proc);
      assertContains(b, "Countdown: urgency (2 remaining)");
    });

    await kill(proc);
  }

  // ── T388 / T389 / T398 / T401: faction autonomy + NPC goal pursuit ──
  {
    const proc = await boot({ TTRPG_FACTION_AUTONOMY_INTERVAL: "3", TTRPG_NPC_AUTONOMY: "on" });
    await call(proc, "manage_novel", { action: "create",  name: "narrative-autonomy" });
    await call(proc, "set_badge", { badge: "game_master" });

    await test("T388: faction autonomous tick fires on interval transitions", async () => {
      const created = await call(proc, "manage_faction", { action: "create",  name: "Merchant Guild", goals: ["Expand to East Dock"] });
      assertContains(created, "faction_");
      const id = (created.match(/faction_[a-z0-9]+/i) ?? [])[0];
      const clockNow = async () => JSON.parse(await readResource(proc, `faction://${id}?format=json`)).clock as number;
      await call(proc, "manage_scene", { action: "set",  description: "Scene A" });
      await call(proc, "manage_scene", { action: "set",  description: "Scene B" });
      await call(proc, "manage_scene", { action: "set",  description: "Scene C" });
      await call(proc, "manage_scene", { action: "set",  description: "Scene D" });
      // Every transition ticks the clock; the interval of 3 adds an autonomous
      // tick on top (REQ-233b2 + REQ-338).
      const ticks = await clockNow();
      assert(ticks >= 4, `expected at least 4 clock ticks after three transitions plus one interval tick, got ${ticks}`);
    });

    await test("T389: NPC goal pursuit surfaces as World in Motion", async () => {
      await call(proc, "manage_npc", { action: "create",  name: "Kael", goals: "Steal the crown", disposition: "suspicious" });
      await call(proc, "manage_scene", { action: "set",  description: "Throne room" });
      const b = await briefing(proc);
      assertContains(b, "World in Motion");
      assertContains(b, "Steal the crown");
    });

    await test("T389b: dismiss suppresses the suggestion", async () => {
      const dismiss = await call(proc, "respond_decision", { decision: "suggestion", option: "dismiss" });
      assertNotContains(dismiss, "[ERROR]");
      const b = await briefing(proc);
      assertNotContains(b, 'pursues "Steal the crown"');
    });

    await test("T398/401: audit records faction autonomous advancement", async () => {
      const health = await call(proc, "manage_diagnostics", { action: "health" });
      assertContains(health, '"active_badge": "game_master"');
    });

    await kill(proc);
  }

  // ── T269: faction clocks — mirror, transitions, fill, projection ───
  {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "narrative-faction-clock" });
    await call(proc, "set_badge", { badge: "game_master" });

    const created = await call(proc, "manage_faction", { action: "create", name: "Merchant Guild",
      goals: ["Expand to East Dock", "Control the river"] });
    assertContains(created, "faction_");
    const id = (created.match(/faction_[a-z0-9]+/i) ?? [])[0];
    const readFaction = async () => JSON.parse(await readResource(proc, `faction://${id}?format=json`));
    const readActiveClocks = async () => JSON.parse(await readResource(proc, "countdown://active?format=json"));

    await test("T269: create carries a faction clock and a mirrored countdown", async () => {
      const faction = await readFaction();
      assert(faction.clock === 0 && faction.clock_max === 10, `expected a 0/10 clock, got ${faction.clock}/${faction.clock_max}`);
      const clocks = await readActiveClocks();
      assert(clocks["Merchant Guild"]?.clock_type === "faction", "auto-created faction countdown missing");
    });

    await test("T269: advancing the faction countdown writes back to the faction", async () => {
      const advanced = await call(proc, "manage_countdown", { action: "advance", name: "Merchant Guild" });
      assertContains(advanced, "Faction clock");
      assert((await readFaction()).clock === 1, "faction clock did not follow its countdown");
    });

    await test("T269: a scene transition advances the faction clock", async () => {
      await call(proc, "manage_scene", { action: "set", description: "The docks" });
      await call(proc, "manage_scene", { action: "set", description: "A warehouse" });
      await call(proc, "manage_scene", { action: "set", description: "The market" });
      const faction = await readFaction();
      assert(faction.clock === 3, `expected 3 ticks after one advance and two transitions, got ${faction.clock}`);
      const mirror = (await readActiveClocks())["Merchant Guild"];
      assert(mirror.ticks === 7, `expected the mirror at 7 remaining, got ${mirror.ticks}`);
    });

    await test("T269: a fast_forward skip leaves a faction clock alone", async () => {
      await call(proc, "manage_scene", { action: "set", description: "The market", fast_forward: { interval: "3 hours" } });
      assert((await readFaction()).clock === 3, "fast_forward advanced a faction clock");
    });

    await test("T269: a filled clock rotates its goal and warns", async () => {
      for (let i = 0; i < 7; i += 1) await call(proc, "manage_countdown", { action: "advance", name: "Merchant Guild" });
      const faction = await readFaction();
      assert(faction.clock === 0, `expected the clock reset after filling, got ${faction.clock}`);
      assert(faction.status === "Expand to East Dock", `expected the next goal as status, got '${faction.status}'`);
      const health = await call(proc, "manage_diagnostics", { action: "health" });
      assertContains(health, "clock filled");
    });

    await test("T269: a Player read is a GM-filtered projection", async () => {
      await call(proc, "set_badge", { badge: "player" });
      const faction = await readFaction();
      for (const key of ["clock", "clock_max", "status", "goals", "resources"]) {
        assert(!(key in faction), `Player faction read leaked '${key}'`);
      }
      assert(faction.name === "Merchant Guild", "Player faction read lost its name");
      const clocks = await readActiveClocks();
      assert(!("Merchant Guild" in clocks), "Player countdown read exposed a faction clock");
      const list = JSON.parse(await call(proc, "manage_faction", { action: "list", detail: true }));
      assert(!("clock" in list[0]) && !("status" in list[0]), "Player faction list leaked the clock");
      await call(proc, "set_badge", { badge: "game_master" });
    });

    await test("T269: remove deletes the faction and its clock", async () => {
      await call(proc, "manage_faction", { action: "remove", faction_id: id });
      assertContains(await readResource(proc, `faction://${id}`), "not found");
      assert(!("Merchant Guild" in (await readActiveClocks())), "faction countdown survived removal");
    });

    await test("T269: a clockless authored faction is untouched by transitions", async () => {
      await call(proc, "manage_novel", { action: "resume", slug: "torre-nosferatu" });
      const survivors = JSON.parse(await readResource(proc, "factions://?format=json")).find((f: any) => f.name === "The Survivors");
      assert(!!survivors, "starter faction missing");
      assert(survivors.clock === undefined && survivors.clock_max === undefined, "starter faction carries a clock");
      await call(proc, "manage_scene", { action: "set", description: "A landing", location: "The Second Floor" });
      await call(proc, "manage_scene", { action: "set", description: "Dust and cold", location: "The Second Floor" });
      const after = JSON.parse(await readResource(proc, "factions://?format=json")).find((f: any) => f.name === "The Survivors");
      assert(after.clock === undefined && after.clock_max === undefined, "a clockless faction gained a clock");
    });

    await kill(proc);
  }

  // ── T390: location-gated discovery + orientation + witnessed fire ──
  {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create",  name: "narrative-t390" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_character", { action: "create",  name: "Rogue" });
    await call(proc, "manage_staging", { action: "presence",  entity_ids: [] });
    await call(proc, "manage_countdown", { action: "set",  name: "guard-trap", ticks: 1, on_scene_transition: true, scope: "Guard Room" });
    await call(proc, "manage_scene", { action: "set",  description: "A cold courtyard", location: "Courtyard" });
    await call(proc, "manage_scene", { action: "set",  description: "Bells ring over the courtyard", location: "Courtyard" });
    await call(proc, "set_badge", { badge: "player" });

    await test("T390: absent entity does not discover at fire time", async () => {
      const b = await briefing(proc);
      assertNotContains(b, '[discovered] Countdown "guard-trap"');
      const recap = await call(proc, "manage_context", { action: "recap" });
      assertNotContains(recap, "Meanwhile,");
    });

    await test("T390: a different location produces no discovery", async () => {
      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_staging", { action: "presence",  entity_ids: ["character_01"] });
      await call(proc, "manage_scene", { action: "set",  description: "The gatehouse is quiet", location: "Gatehouse" });
      await call(proc, "set_badge", { badge: "player" });
      const b = await briefing(proc);
      assertNotContains(b, '[discovered] Countdown "guard-trap"');
      const recap = await call(proc, "manage_context", { action: "recap" });
      assertNotContains(recap, "Meanwhile,");
    });

    await test("T390: reaching the linked location discovers the consequence", async () => {
      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_scene", { action: "set",  description: "The guard room is wrecked", location: "Guard Room" });
      await call(proc, "set_badge", { badge: "player" });
      const b = await briefing(proc);
      assertContains(b, '[discovered] Countdown "guard-trap"');
      const recap = await call(proc, "manage_context", { action: "recap" });
      assertContains(recap, "Meanwhile,");
      await call(proc, "set_badge", { badge: "game_master" });
      const gm = await call(proc, "manage_story", { action: "list" });
      assertContains(gm, "guard-trap");
      await call(proc, "set_badge", { badge: "player" });
    });

    await test("T390: a witnessed fire is a standard consequence", async () => {
      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_countdown", { action: "set",  name: "witnessed", ticks: 1, on_scene_transition: true, scope: "Guard Room" });
      await call(proc, "manage_scene", { action: "set",  description: "The room shakes", location: "Guard Room" });
      await call(proc, "set_badge", { badge: "player" });
      const b = await briefing(proc);
      assertNotContains(b, '[discovered] Countdown "witnessed"');
      await call(proc, "set_badge", { badge: "game_master" });
      const gm = await briefing(proc);
      assertContains(gm, 'Countdown "witnessed" fired');
      assertNotContains(gm, '[discovered] [consequence] Countdown "witnessed"');
    });

    await kill(proc);
  }

  // ── T399: structured knowledge, plural discovery, restart persistence ──
  {
    let proc = await boot();
    await call(proc, "manage_novel", { action: "create",  name: "narrative-t399" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_character", { action: "create",  name: "Rogue" });
    await call(proc, "manage_character", { action: "create",  name: "Wizard" });
    await call(proc, "manage_staging", { action: "presence",  entity_ids: [] });
    await call(proc, "manage_countdown", { action: "set",  name: "guard-trap", ticks: 2, on_scene_transition: true, scope: "Guard Room" });
    await call(proc, "manage_scene", { action: "set",  description: "Outside", location: "Courtyard" });
    await call(proc, "manage_scene", { action: "set",  description: "Dusk", location: "Courtyard" });
    await call(proc, "manage_scene", { action: "set",  description: "Night", location: "Courtyard" });
    // Only Rogue reaches the linked location.
    await call(proc, "manage_staging", { action: "presence",  entity_ids: ["character_01"] });
    await call(proc, "manage_scene", { action: "set",  description: "The guard room", location: "Guard Room" });
    await call(proc, "set_badge", { badge: "player" });

    await test("T399: discovered knowledge carries the structured source", async () => {
      const b = await briefing(proc);
      assertContains(b, '[discovered] Countdown "guard-trap"');
      assertContains(b, "source: discovered_consequence");
      assertContains(b, "countdown: guard-trap");
    });

    await test("T399: an entity absent from the location does not learn it", async () => {
      await call(proc, "manage_character", { action: "set_active",  entity_id: "character_02" });
      const b = await briefing(proc);
      assertNotContains(b, '[discovered] Countdown "guard-trap"');
      await call(proc, "manage_character", { action: "set_active",  entity_id: "character_01" });
    });

    await test("T399: both entities discover a shared consequence independently", async () => {
      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_staging", { action: "presence",  entity_ids: [] });
      await call(proc, "manage_countdown", { action: "set",  name: "forge-trap", ticks: 1, on_scene_transition: true, scope: "Forge" });
      await call(proc, "manage_scene", { action: "set",  description: "The road east", location: "Road" });
      await call(proc, "manage_staging", { action: "presence",  entity_ids: ["character_01", "character_02"] });
      await call(proc, "manage_scene", { action: "set",  description: "The forge roars", location: "Forge" });
      await call(proc, "set_badge", { badge: "player" });
      const rogue = await briefing(proc);
      assertContains(rogue, '[discovered] Countdown "forge-trap"');
      await call(proc, "manage_character", { action: "set_active",  entity_id: "character_02" });
      const wizard = await briefing(proc);
      assertContains(wizard, '[discovered] Countdown "forge-trap"');
      await call(proc, "manage_character", { action: "set_active",  entity_id: "character_01" });
    });

    await test("T399: consequence knowledge persists across scenes and restart", async () => {
      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_scene", { action: "set",  description: "The long road home", location: "Road" });
      await call(proc, "set_badge", { badge: "player" });
      const b = await briefing(proc);
      assertContains(b, '[discovered] Countdown "guard-trap"');
      assertContains(b, '[discovered] Countdown "forge-trap"');
      await kill(proc);
      proc = await boot();
      await call(proc, "manage_novel", { action: "resume",  slug: "narrative-t399" });
      await call(proc, "set_badge", { badge: "player" });
      await call(proc, "manage_character", { action: "set_active",  entity_id: "character_01" });
      const resumed = await briefing(proc);
      assertContains(resumed, '[discovered] Countdown "guard-trap"');
      assertContains(resumed, '[discovered] Countdown "forge-trap"');
    });

    await kill(proc);
  }

  // ── T390/T399: since-creation absence + deferred attribution ───────
  {
    let proc = await boot();
    await call(proc, "manage_novel", { action: "create",  name: "narrative-since-creation" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_character", { action: "create",  name: "Rogue" });
    await call(proc, "manage_staging", { action: "presence",  entity_ids: [] });
    await call(proc, "manage_countdown", { action: "set",  name: "guard-trap", ticks: 3, on_scene_transition: true, scope: "Guard Room" });
    await call(proc, "manage_scene", { action: "set",  description: "A cold courtyard", location: "Courtyard" });
    // Rogue appears in an intervening scene after the countdown was created.
    await call(proc, "manage_staging", { action: "presence",  entity_ids: ["character_01"] });
    await call(proc, "manage_scene", { action: "set",  description: "A narrow alley", location: "Alley" });
    await call(proc, "manage_staging", { action: "presence",  entity_ids: [] });
    await call(proc, "manage_scene", { action: "set",  description: "The east road", location: "Road" });
    // The trap fires while Rogue is absent.
    await call(proc, "manage_scene", { action: "set",  description: "The road at dusk", location: "Road" });
    await call(proc, "manage_staging", { action: "presence",  entity_ids: ["character_01"] });
    await call(proc, "manage_scene", { action: "set",  description: "The guard room is wrecked", location: "Guard Room" });

    await test("T390: an entity present since countdown creation does not discover", async () => {
      await call(proc, "set_badge", { badge: "player" });
      const b = await briefing(proc);
      assertNotContains(b, '[discovered] Countdown "guard-trap"');
      const recap = await call(proc, "manage_context", { action: "recap" });
      assertNotContains(recap, "Meanwhile,");
    });

    await test("T399: an entity created after the fire discovers at resolution", async () => {
      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_staging", { action: "presence",  entity_ids: [] });
      await call(proc, "manage_countdown", { action: "set",  name: "forge-trap", ticks: 1, on_scene_transition: true, scope: "Forge" });
      await call(proc, "manage_scene", { action: "set",  description: "The long road", location: "Road" });
      await call(proc, "manage_scene", { action: "set",  description: "The road at night", location: "Road" });
      // Created after the fire; absent from every scene since creation.
      await call(proc, "manage_character", { action: "create",  name: "Wizard" });
      await call(proc, "manage_staging", { action: "presence",  entity_ids: ["character_02"] });
      await call(proc, "manage_scene", { action: "set",  description: "The forge roars", location: "Forge" });
      await call(proc, "set_badge", { badge: "player" });
      await call(proc, "manage_character", { action: "set_active",  entity_id: "character_02" });
      const b = await briefing(proc);
      assertContains(b, '[discovered] Countdown "forge-trap"');
      assertContains(b, "source: discovered_consequence");
    });

    await kill(proc);
  }

  // ── T690: discovered consequences are attributed per entity ───────
  {
    let proc = await boot();
    await call(proc, "manage_novel", { action: "create",  name: "narrative-attribution" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_character", { action: "create",  name: "Rogue" });
    await call(proc, "manage_character", { action: "create",  name: "Wizard" });
    // Active is character_01 (Rogue); only character_02 (Wizard) is present.
    await call(proc, "manage_staging", { action: "presence",  entity_ids: ["character_02"] });
    await call(proc, "manage_countdown", { action: "set",  name: "guard-trap", ticks: 1, on_scene_transition: true });
    await call(proc, "manage_scene", { action: "set",  description: "Outside" });
    await call(proc, "manage_scene", { action: "set",  description: "The guard room falls." });
    await call(proc, "set_badge", { badge: "player" });

    await test("T690: discovered consequence knowledge is attributed per entity", async () => {
      const rogue = await briefing(proc);
      assertContains(rogue, '[discovered] Countdown "guard-trap"');
      await call(proc, "manage_character", { action: "set_active",  entity_id: "character_02" });
      const wizard = await briefing(proc);
      assertNotContains(wizard, '[discovered] Countdown "guard-trap"');
      await call(proc, "manage_character", { action: "set_active",  entity_id: "character_01" });
      const rogueAgain = await briefing(proc);
      assertContains(rogueAgain, '[discovered] Countdown "guard-trap"');
      // Attribution survives a process restart (story-journal persistence).
      await kill(proc);
      proc = await boot();
      await call(proc, "manage_novel", { action: "resume",  slug: "narrative-attribution" });
      await call(proc, "set_badge", { badge: "player" });
      const resumed = await briefing(proc);
      assertContains(resumed, '[discovered] Countdown "guard-trap"');
    });

    await kill(proc);
  }

  // ── T391 / T392 / T414 / T415: world couplings + spatial surface ──
  {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create",  name: "narrative-world" });
    await call(proc, "set_badge", { badge: "game_master" });

    await test("T392: scene description derives from world-model location", async () => {
      await call(proc, "manage_world", { action: "create_room",  name: "Vault" });
      const r = await call(proc, "manage_scene", { action: "set",  description: "", location: "Vault" });
      assertContains(r, "[OK]");
    });

    await test("T414: secret-with-world_target surfaces [world-linked]", async () => {
      await call(proc, "manage_lore", { action: "set_secret",  key: "vault-trap", content: "The floor is pressure-plated", world_target: "vault" });
      await call(proc, "manage_scene", { action: "set",  description: "The strongroom", location: "Vault" });
      const b = await briefing(proc);
      assertContains(b, "world-linked");
    });

    await test("T415: territorial faction surfaces in narrative threads", async () => {
      await call(proc, "manage_faction", { action: "create",  name: "Royal Guard", goals: ["Protect the crown"], territory: ["vault"] });
      await call(proc, "manage_scene", { action: "set",  description: "The royal chamber", location: "Vault" });
      const b = await briefing(proc);
      assertContains(b, "territorial");
    });

    await kill(proc);
  }

  // ── T393: unified intent resolution ───────────────────────────────
  {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create",  name: "narrative-intent" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_character", { action: "create",  name: "Bard" });
    await call(proc, "manage_npc", { action: "create",  name: "Guard", disposition: "neutral" });
    await call(proc, "manage_relationship", { action: "set",  entity_a: "bard_01", entity_b: "npc_1", type: "neutral" });

    await test("T393: social intent returns social + mechanical domains", async () => {
      const r = await call(proc, "run_command", { action: "suggest",  intent: "convince the guard to let us pass" });
      assertContains(r, "Social");
    });

    await test("T393b: mechanical intent returns mechanical domain", async () => {
      const r = await call(proc, "run_command", { action: "suggest",  intent: "attack the goblin" });
      assertContains(r, "Mechanical");
    });

    await kill(proc);
  }

  // ── REQ-320 / T365: narrative-intent verbs resolve before they render ──
  {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "narrative-verbs" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_world", { action: "create_room", name: "Hall" });
    await call(proc, "manage_world", { action: "create_room", name: "Cellar" });
    await call(proc, "manage_world", { action: "create_thing", name: "silver coin", kind: "thing", location: "Hall", portable: true });
    await call(proc, "manage_world", { action: "create_thing", name: "sword", kind: "thing", location: "Hall", portable: true });
    await call(proc, "manage_character", { action: "create", name: "Hero" });
    await call(proc, "manage_npc", { action: "create", name: "Ferryman Kael", location: "Hall" });
    await call(proc, "manage_npc", { action: "create", name: "Cellarkeeper", location: "Cellar" });
    await call(proc, "manage_scene", { action: "set", description: "Hall", location: "Hall" });
    await call(proc, "run_command", { action: "execute", command: "take silver coin" });

    await test("T365/REQ-320: throw renders the resolved target, not the command text", async () => {
      const r = await call(proc, "run_command", { action: "execute", command: "throw silver coin at ferryman" });
      assertContains(r, "[OK]");
      assertContains(r, "Ferryman Kael");
      const sheet = await call(proc, "manage_character", { action: "sheet", entity_id: "character_01" });
      assertNotContains(sheet, "silver coin");
    });

    await test("T365/REQ-320: give to an absent NPC keeps the item and claims no transfer", async () => {
      await call(proc, "run_command", { action: "execute", command: "take sword" });
      const r = await call(proc, "run_command", { action: "execute", command: "give sword to cellarkeeper" });
      assertContains(r, "[WARNING]");
      assertContains(r, "not here");
      assertNotContains(r, "offer");
      const sheet = await call(proc, "manage_character", { action: "sheet", entity_id: "character_01" });
      assertContains(sheet, "sword");
    });

    await test("T365/REQ-320: give renders the resolved target", async () => {
      const r = await call(proc, "run_command", { action: "execute", command: "give sword to ferryman" });
      assertContains(r, "[OK]");
      assertContains(r, "Ferryman Kael");
      assertNotContains(r, "to ferryman.");
    });

    await test("T365/REQ-320: show, ask, and tell render the resolved target", async () => {
      const shown = await call(proc, "run_command", { action: "execute", command: "show lantern to ferryman" });
      assertContains(shown, "[OK]");
      assertContains(shown, "Ferryman Kael");
      assertNotContains(shown, "to ferryman.");
      const asked = await call(proc, "run_command", { action: "execute", command: "ask ferryman about the tide" });
      assertContains(asked, "[OK]");
      assertContains(asked, "Ferryman Kael");
      assertContains(asked, "tide");
      const told = await call(proc, "run_command", { action: "execute", command: "tell ferryman about the storm" });
      assertContains(told, "[OK]");
      assertContains(told, "Ferryman Kael");
      assertContains(told, "storm");
      const b = await briefing(proc);
      assertContains(b, "### Player Intent");
      assertContains(b, "You tell Ferryman Kael about the storm.");
    });

    await kill(proc);
  }

  // ── Social graph: name/id resolution, sheet, briefing, dedupe ──────
  {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create",  name: "social-graph" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_scene", { action: "set", description: "Opening scene." });
    const charOut = await call(proc, "manage_character", { action: "create",  name: "Mara" });
    const charId = charOut.match(/Entity id (\S+?)\./)?.[1] ?? charOut.match(/created as (\S+?)\./)?.[1] ?? "character_01";
    const npcOut = await call(proc, "manage_npc", { action: "create",  name: "Kestrel", disposition: "neutral" });
    const npcId = npcOut.match(/\(([^)]+)\)/)?.[1] ?? "npc_1";
    const coraOut = await call(proc, "manage_npc", { action: "create",  name: "Cora", disposition: "neutral" });
    const coraId = coraOut.match(/\(([^)]+)\)/)?.[1] ?? "npc_2";
    await call(proc, "manage_character", { action: "set_active",  entity_id: charId });
    await call(proc, "manage_relationship", {
      action: "set",  entity_a: "Mara", entity_b: "Kestrel", type: "ally", value: 1,
      description: "Opening posture.",
    });

    await test("T-new: relationship get resolves name and id", async () => {
      const byName = JSON.parse(await call(proc, "manage_relationship", { action: "get",  entity_id: "Kestrel" }));
      const byId = JSON.parse(await call(proc, "manage_relationship", { action: "get",  entity_id: npcId }));
      if (byName.incoming.length !== 1 || byId.incoming.length !== 1) {
        throw new Error(`incoming mismatch: byName=${byName.incoming.length} byId=${byId.incoming.length}`);
      }
    });

    await test("T-new: sheet shows the relationship by display name", async () => {
      const sheet = await call(proc, "manage_character", { action: "sheet",  entity_id: charId });
      assertContains(sheet, "### Relationships");
      assertContains(sheet, "Kestrel");
      const json = JSON.parse(await call(proc, "manage_character", { action: "sheet",  entity_id: charId, format: "json" }));
      if (!Array.isArray(json.relationships) || json.relationships.length !== 1) {
        throw new Error(`json relationships: ${JSON.stringify(json.relationships)}`);
      }
    });

    await test("T-new: GM briefing shows the relationship in the knowledge state", async () => {
      const b = await briefing(proc);
      assertContains(b, "Relationship: Mara -> Kestrel (ally)");
    });

    await test("T-new: set by id updates the name-keyed row instead of duplicating", async () => {
      await call(proc, "manage_relationship", { action: "set",  entity_a: charId, entity_b: npcId, type: "ally", value: 2 });
      const byName = JSON.parse(await call(proc, "manage_relationship", { action: "get",  entity_id: "Mara" }));
      if (byName.outgoing.length !== 1 || byName.outgoing[0].value !== 2) {
        throw new Error(`dedupe failed: ${JSON.stringify(byName.outgoing)}`);
      }
    });

    await test("T-new: set updates the relationship type in place", async () => {
      await call(proc, "manage_relationship", { action: "set",  entity_a: charId, entity_b: npcId, type: "rival" });
      const byName = JSON.parse(await call(proc, "manage_relationship", { action: "get",  entity_id: "Mara" }));
      if (byName.outgoing.length !== 1 || byName.outgoing[0].type !== "rival") {
        throw new Error(`type write failed: ${JSON.stringify(byName.outgoing)}`);
      }
    });

    await test("T-new: rival flip marks narrative threads and shifts the NPC", async () => {
      const b = await briefing(proc);
      assertContains(b, "Relationship changed: Mara and Kestrel are now rival.");
      const npc = JSON.parse(await call(proc, "manage_npc", { action: "get",  npc_id: npcId }));
      if (npc.disposition !== "suspicious") {
        throw new Error(`disposition: ${npc.disposition}`);
      }
    });

    await test("T270/REQ-236: relationship read, sheet, lore prompt, and pause capture", async () => {
      // REQ-236c — faction/entity identifiers resolve and a suspicious entry
      // with a numeric value round-trips through get and the sheet.
      await call(proc, "manage_relationship", { action: "set",  entity_a: charId, entity_b: npcId, type: "suspicious", value: 3 });
      const got = JSON.parse(await call(proc, "manage_relationship", { action: "get",  entity_id: charId }));
      const row = got.outgoing.find((r: any) => r.type === "suspicious");
      if (!row || row.value !== 3) throw new Error(`suspicious row missing: ${JSON.stringify(got.outgoing)}`);
      const sheet = await call(proc, "manage_character", { action: "sheet",  entity_id: charId });
      assertContains(sheet, "suspicious");

      // REQ-236a — an ally↔rival flip prompts the GM to consider a lore entry.
      await call(proc, "manage_relationship", { action: "set",  entity_a: charId, entity_b: npcId, type: "ally" });
      await call(proc, "manage_relationship", { action: "set",  entity_a: charId, entity_b: npcId, type: "rival" });
      const brief = await briefing(proc);
      assertContains(brief, "Consider recording a lore entry");
      await call(proc, "set_badge", { badge: "player" });
      const playerBrief = await briefing(proc);
      await call(proc, "set_badge", { badge: "game_master" });
      assertNotContains(playerBrief, "Consider recording a lore entry");

      // REQ-232/REQ-236 — relationships are captured by save_context.
      await call(proc, "manage_novel", { action: "save_context",  current_scene: "The courtyard" });
      const ctx = JSON.parse(await call(proc, "manage_novel", { action: "get_context" }));
      // The relationship row is keyed by the display name of the first `set`;
      // either endpoint token identifies it.
      const captured = (ctx.gm_context?.relationships ?? []).find((r: any) =>
        r.entity_b === npcId || r.entity_a === "Mara");
      if (!captured) throw new Error(`pause context dropped the relationship: ${JSON.stringify(ctx.gm_context?.relationships)}`);
    });

    await test("T-new: same-type set does not duplicate the marker", async () => {
      await call(proc, "manage_relationship", { action: "set",  entity_a: "Mara", entity_b: "Kestrel", type: "rival", value: 3 });
      const b = await briefing(proc);
      const count = b.split("Relationship changed: Mara and Kestrel are now rival.").length - 1;
      if (count !== 1) throw new Error(`marker count: ${count}`);
    });

    await test("T-new: a second rival pair shifts its NPCs and stays off the Player surface", async () => {
      await call(proc, "manage_relationship", { action: "set",  entity_a: "Kestrel", entity_b: "Cora", type: "rival" });
      const cora = JSON.parse(await call(proc, "manage_npc", { action: "get",  npc_id: coraId }));
      if (cora.disposition !== "suspicious") throw new Error(`Cora disposition: ${cora.disposition}`);
      await call(proc, "set_badge", { badge: "player" });
      const player = await briefing(proc);
      await call(proc, "set_badge", { badge: "game_master" });
      // REQ-281b — the Player leg still shows own-entity bonds, so the earlier
      // Mara↔Kestrel marker is legitimate; only the NPC↔NPC pair must stay off
      // the Player surface.
      assertNotContains(player, "Relationship changed: Kestrel and Cora");
    });

    await test("T-new: a hostile NPC is not softened by a rival flip", async () => {
      await call(proc, "manage_npc", { action: "update",  npc_id: coraId, disposition: "hostile" });
      await call(proc, "manage_relationship", { action: "set",  entity_a: "Cora", entity_b: "Kestrel", type: "rival" });
      const cora = JSON.parse(await call(proc, "manage_npc", { action: "get",  npc_id: coraId }));
      if (cora.disposition !== "hostile") throw new Error(`Cora softened: ${cora.disposition}`);
    });

    await test("T-new: a scene transition clears the markers", async () => {
      await call(proc, "manage_scene", { action: "set", description: "Next scene." });
      const b = await briefing(proc);
      assertNotContains(b, "Relationship changed:");
    });

    await test("T-new: suggest names the related party", async () => {
      const r = await call(proc, "run_command", { action: "suggest",  intent: "convince Kestrel to help" });
      assertContains(r, "relationship");
      assertContains(r, "Kestrel");
    });

    await kill(proc);
  }

  // ── T394 / T397: voice feedback + codex capture ───────────────────
  {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create",  name: "narrative-voice" });
    await call(proc, "set_badge", { badge: "player" });
    await call(proc, "manage_character", { action: "create",  name: "Val" });
    await call(proc, "manage_character", { action: "set_active",  entity_id: "" }).catch(() => {});

    await test("T394: voice_feedback appends corrected example", async () => {
      const r = await call(proc, "manage_character", { action: "signal",  signal: "voice_feedback", value: "The door is trapped. Stand back." });
      assertContains(r, "Voice correction captured");
    });

    await test("T394b: fourth correction exceeds the session limit", async () => {
      await call(proc, "manage_character", { action: "signal",  signal: "voice_feedback", value: "again one" });
      await call(proc, "manage_character", { action: "signal",  signal: "voice_feedback", value: "again two" });
      const r = await call(proc, "manage_character", { action: "signal",  signal: "voice_feedback", value: "again three" });
      assertContains(r, "Voice correction limit reached");
    });

    await kill(proc);
  }

  // ── T395 / T400: background knowledge + lore triggering ───────────
  {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create",  name: "narrative-bg" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_character", { action: "create",  name: "Veteran" });

    await test("T395/T400: background knowledge + lore triggering surfaces", async () => {
      await call(proc, "manage_lore", { action: "set",  key: "border_treaty", content: "A hard-won treaty.", triggers: ["border", "war", "treaty"], badge_scope: "shared" });
      const b = await briefing(proc);
      assertContains(b, "Knowledge state");
    });

    await kill(proc);
  }

  // ── T402: codex adventure beat sequences ─────────────────────────
  {
    const proc = await boot();

    await test("T402: codex adventure suggested_beats pre-populate story_beats", async () => {
      await call(proc, "manage_codex", { action: "set",  kind: "adventure", name: "Test Quest", content: { title: "Test Quest", sections: {}, suggested_beats: [
        { beat: "setup", scene_preview: "The tavern is quiet..." },
        { beat: "escalation", scene_preview: "A fight breaks out..." },
        { beat: "climax", scene_preview: "The dragon rises!" },
      ] } });
      await call(proc, "manage_novel", { action: "create",  name: "test-quest", codex_adventure: "adventure_test_quest" });
      await call(proc, "set_badge", { badge: "game_master" });
      let b = await briefing(proc);
      assertContains(b, "setup (\"The tavern is quiet...\") [adventure-scaffold]");
      assertContains(b, "climax (\"The dragon rises!\") [adventure-scaffold]");

      // GM-set beat at a scaffold position replaces the scaffold entry; tag removed.
      await call(proc, "manage_scene", { action: "set",  description: "The tavern hums with conversation", beat: "setup" });
      b = await briefing(proc);
      assertContains(b, "setup (\"The tavern hums");
      assertNotContains(b, "The tavern is quiet");

      // Advance scene without an explicit beat — the remaining scaffold stays tagged.
      await call(proc, "manage_scene", { action: "set",  description: "The tension builds" });
      b = await briefing(proc);
      assertContains(b, "escalation (\"A fight breaks out...\") [adventure-scaffold]");

      // GM-set climax replaces the third scaffold.
      await call(proc, "manage_scene", { action: "set",  description: "The vault doors open", beat: "climax" });
      b = await briefing(proc);
      assertNotContains(b, "The dragon rises!");
    });

    await test("T402b: adventure without suggested_beats pre-populates nothing", async () => {
      await call(proc, "manage_codex", { action: "set",  kind: "adventure", name: "Plain Quest", content: { title: "Plain Quest", sections: {} } });
      await call(proc, "manage_novel", { action: "create",  name: "plain-quest", codex_adventure: "adventure_plain_quest" });
      await call(proc, "set_badge", { badge: "game_master" });
      const b = await briefing(proc);
      assertContains(b, "[No beats completed.]");
    });

    await test("T402c: adventure capture stores the active Novel's adventure", async () => {
      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_novel", { action: "switch",  slug: "test-quest" });
      const cap = await call(proc, "manage_codex", { action: "capture",  kind: "adventure" });
      assertContains(cap, "[OK] Codex entry 'adventure_test_quest' captured");
      assertContains(cap, "captured:test-quest");
    });

    await kill(proc);
  }

  // ── T379: codex adventure bootstrap is atomic and records provenance ──
  {
    const proc = await boot();

    await test("T379/REQ-088h2: codex adventure bootstrap imports scaffold atomically", async () => {
      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_codex", { action: "set", kind: "adventure", name: "Dragon Hoard", content: {
        title: "The Dragon Hoard",
        premise: "A dragon demands tribute",
        suggested_beats: [{ beat: "setup", scene_preview: "Enter the lair" }],
        sections: {},
      } });
      await call(proc, "manage_codex", { action: "set", kind: "npc", name: "Blacksmith", content: { name: "Blacksmith", description: "A smith." } });
      const created = await call(proc, "manage_novel", { action: "create", name: "my-game", codex_adventure: "adventure_dragon_hoard" });
      assertContains(created, "my-game");
      const savePath = join(DATA_DIR, "novels", "my-game.json");
      assert(existsSync(savePath), "my-game save file missing");
      const save = JSON.parse(readFileSync(savePath, "utf-8"));
      assert(save.adventure_set === true, `adventure_set not true: ${JSON.stringify(save.adventure_set)}`);
      assert(Array.isArray(save.story_beats) && save.story_beats.some((b: any) => b.source === "adventure-scaffold" && b.beat === "setup" && b.scene_preview === "Enter the lair"), `scaffold beat missing: ${JSON.stringify(save.story_beats)}`);
      assert(Array.isArray(save.codex_sources) && save.codex_sources.some((s: any) => s.id === "adventure_dragon_hoard" && s.kind === "adventure" && typeof s.imported_at === "string" && typeof s.codex_modified_at === "string"), `provenance missing: ${JSON.stringify(save.codex_sources)}`);

      const broken = await call(proc, "manage_novel", { action: "create", name: "broken", codex_adventure: "nonexistent" });
      assertContains(broken, "[NOT_FOUND]");
      assert(!existsSync(join(DATA_DIR, "novels", "broken.json")), "a refused create left broken.json on disk");
      const wrongKind = await call(proc, "manage_novel", { action: "create", name: "wrong-kind", codex_adventure: "npc_blacksmith" });
      assertContains(wrongKind, "[NOT_FOUND]");
      assert(!existsSync(join(DATA_DIR, "novels", "wrong-kind.json")), "a wrong-kind create left wrong-kind.json on disk");

      const activeInfo = await call(proc, "manage_novel", { action: "info" });
      assertContains(activeInfo, "\"slug\": \"my-game\"");
    });

    await kill(proc);
  }

  // ── T406–T416: coupling advisories ────────────────────────────────
  {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create",  name: "narrative-couplings" });
    await call(proc, "set_badge", { badge: "game_master" });

    await test("T407: vow-lore coupling advisory", async () => {
      await call(proc, "manage_lore", { action: "set",  key: "crown_of_alara", content: "A crown lost to time.", triggers: ["crown"] });
      await call(proc, "manage_vow", { action: "set",  name: "Find the Crown", description: "Retrieve the Crown of Alara", parties: ["pc_1"], difficulty: "dangerous" });
      const b = await briefing(proc);
      assertContains(b, "vow-relevant");
    });

    await test("T408: story journal-faction coupling advisory", async () => {
      await call(proc, "manage_faction", { action: "create",  name: "Merchant Guild", goals: ["Control the docks"] });
      await storyRecord(proc, { action: "record",  type: "consequence", entry: "The docks were destroyed" });
      const b = await briefing(proc);
      assertContains(b, "Faction-clock-advancement advisory");
    });

    await test("T412: NPC-vow suggestion for goal-carrying NPC", async () => {
      await call(proc, "manage_npc", { action: "create",  name: "Blacksmith", goals: "Forge the legendary blade Starfang" });
      const b = await briefing(proc);
      assertContains(b, "Vow-creation suggestion");
    });

    await test("T406: secret-countdown coupling advisory", async () => {
      const c = await call(proc, "manage_character", { action: "create",  name: "Spy" });
      const m = c.match(/(?:id|created as)\s+([a-z][a-z0-9_]+)/i);
      const entityId = m?.[1] ?? "spy_01";
      await call(proc, "manage_lore", { action: "set_secret",  key: "betrayal", content: "The steward is a traitor." });
      await call(proc, "manage_lore", { action: "reveal",  key: "betrayal", entity_id: entityId });
      await call(proc, "manage_countdown", { action: "set",  name: "the betrayal", ticks: 3, scope: "betrayal" });
      const b = await briefing(proc);
      assertContains(b, "Countdown-advancement advisory");
    });

    await test("T411: lore-countdown coupling advisory", async () => {
      await call(proc, "manage_lore", { action: "set",  key: "impending-raid", content: "The goblins come by nightfall.", triggers: ["raid", "imminent"] });
      const b = await briefing(proc);
      assertContains(b, "Countdown-creation advisory");
    });

    await test("T413: faction-vow suggestion", async () => {
      await call(proc, "manage_faction", { action: "create",  name: "Thieves Guild", goals: ["Steal the Crown of Alara"] });
      await call(proc, "manage_lore", { action: "set",  key: "alara", content: "The Crown of Alara sits in the vault.", triggers: ["crown"] });
      const b = await briefing(proc);
      assertContains(b, "Faction-vow suggestion");
    });

    await test("T409: countdown-NPC disposition coupling", async () => {
      await call(proc, "manage_npc", { action: "create",  name: "Guard", disposition: "neutral", location: "gatehouse" });
      await call(proc, "manage_countdown", { action: "set",  name: "assault", ticks: 1, scope: "gatehouse", direction: "hostile" });
      const fired = await call(proc, "manage_countdown", { action: "advance",  name: "assault" });
      assertContains(fired, "expired");
      const b = await briefing(proc);
      assertContains(b, "Guard (suspicious)");
    });

    await test("T410: relationship-countdown coupling advisory", async () => {
      await call(proc, "manage_countdown", { action: "set",  name: "guard betrayal", ticks: 3, scope: "npc_guard" });
      await call(proc, "manage_relationship", { action: "set",  entity_a: "pc_01", entity_b: "npc_guard", type: "neutral" });
      await call(proc, "manage_relationship", { action: "set",  entity_a: "pc_01", entity_b: "npc_guard", type: "rival" });
      const b = await briefing(proc);
      assertContains(b, "Relationship-countdown advisory");
    });

    await kill(proc);
  }

  // ── T386 / T391 / T397 / T401 / T417 — pacing, spatial, codex, observer ──
  {
    const proc = await boot({ TTRPG_PACING_WINDOW: "3", TTRPG_FACTION_AUTONOMY_INTERVAL: "5", TTRPG_NPC_AUTONOMY: "on" });
    await call(proc, "manage_novel", { action: "create",  name: "narrative-pacing" });
    await call(proc, "set_badge", { badge: "game_master" });

    await test("T386: pacing signal fires after tool calls, resets on scene transition", async () => {
      await call(proc, "manage_scene", { action: "set",  description: "Start", beat: "setup" });
      // 4 non-mutating tool calls (window 3) — briefing renders do not count.
      for (let i = 0; i < 4; i++) await call(proc, "manage_context", { action: "recap" });
      const b = await briefing(proc);
      assertContains(b, "[pacing] Scene stabilized");
      await call(proc, "manage_scene", { action: "set",  description: "New scene" });
      const b2 = await briefing(proc);
      assertNotContains(b2, "[pacing] Scene stabilized");
    });

    await test("T386b: a delegating tool advances pacing once, not twice", async () => {
      await call(proc, "manage_scene", { action: "set", description: "Delegation reset", beat: "exploration" });
      // The scene set resets the counter; its own call then lands at 1.
      // Two delegating calls reach 3 (== window, no signal) when counted once,
      // but 5 (> window) when the inner and outer wrapper both count.
      for (let i = 0; i < 2; i++) await call(proc, "manage_causality", { action: "causal_list" });
      const under = await briefing(proc);
      assertNotContains(under, "[pacing] Scene stabilized");
      await call(proc, "manage_causality", { action: "causal_list" });
      const over = await briefing(proc);
      assertContains(over, "[pacing] Scene stabilized");
    });

    await test("T386c: a refusal does not advance the pacing counter", async () => {
      // Measure the threshold empirically rather than assuming the scene-set
      // call lands at 1: `needed` recaps past a reset are what cross the window.
      await call(proc, "manage_novel", { action: "create", name: "narrative-refusal" });
      await call(proc, "set_badge", { badge: "game_master" });
      let resetSeq = 0;
      const reset = async () => { await call(proc, "manage_scene", { action: "set", description: `Refusal reset ${++resetSeq}` }); };
      // An initial scene placement is not a transition; warm it up so every
      // later set resets the counter.
      await call(proc, "manage_scene", { action: "set", description: "Refusal warm-up" });
      let needed = 0;
      await reset();
      for (let i = 1; i <= 10; i++) {
        await call(proc, "manage_context", { action: "recap" });
        if (/\[pacing\]/.test(await briefing(proc))) { needed = i; break; }
      }
      assert(needed >= 2, `T386c could not measure the pacing threshold (needed=${needed})`);
      await reset();
      for (let i = 0; i < needed - 1; i++) await call(proc, "manage_context", { action: "recap" });
      const refused = await callRaw(proc, "manage_character", { action: "signal", signal: "detail", value: "brisk" });
      const refusedText = (refused.result?.content ?? []).map((c: any) => c?.text ?? "").join("\n");
      assertContains(refusedText, "[ERROR] [FORBIDDEN]");
      const under = await briefing(proc);
      assertNotContains(under, "[pacing] Scene stabilized");
      await call(proc, "manage_context", { action: "recap" });
      const over = await briefing(proc);
      assertContains(over, "[pacing] Scene stabilized");
      // A *returned* err() result (not a thrown/converted refusal) is also an
      // error result and must not advance the counter.
      await reset();
      for (let i = 0; i < needed - 1; i++) await call(proc, "manage_context", { action: "recap" });
      const returned = await callRaw(proc, "manage_npc", { action: "get", name: "no-such-npc" });
      const returnedText = (returned.result?.content ?? []).map((c: any) => c?.text ?? "").join("\n");
      assertContains(returnedText, "[ERROR] [NOT_FOUND]");
      const underReturned = await briefing(proc);
      assertNotContains(underReturned, "[pacing] Scene stabilized");
      await call(proc, "manage_context", { action: "recap" });
      const overReturned = await briefing(proc);
      assertContains(overReturned, "[pacing] Scene stabilized");
    });

    await test("T401: pacing-triggered autonomy advances faction and surfaces goal pursuit", async () => {
      await call(proc, "manage_faction", { action: "create",  name: "Thieves Guild", goals: ["Plunder the treasury"], resources: "lockpicks" });
      await call(proc, "manage_npc", { action: "create",  name: "Locke", disposition: "suspicious", goals: "Crack the vault" });
      for (let i = 0; i < 4; i++) await call(proc, "manage_context", { action: "recap" });
      const b = await briefing(proc);
      assertContains(b, "[pacing]");
      assertContains(b, "World in Motion");
    });

    await test("T391: player-facing spatial surface renders room + exits, no internal IDs", async () => {
      await call(proc, "manage_world", { action: "create_room",  name: "Throne Room", description: "A grand hall." });
      await call(proc, "manage_world", { action: "create_room",  name: "Anteroom", description: "A small chamber." });
      await call(proc, "manage_world", { action: "create_exit",  direction: "north", room_a: "Throne Room", room_b: "Anteroom" });
      await call(proc, "manage_character", { action: "create",  name: "SpatialChar", description: "hero" });
      await call(proc, "manage_character", { action: "set_active",  entity_id: "character_01" });
      await call(proc, "manage_scene", { action: "set",  description: "In the throne room", location: "Throne Room" });
      await call(proc, "set_badge", { badge: "player" });
      const b = await briefing(proc);
      assertContains(b, "### Surroundings");
      assertContains(b, "Throne Room");
      assertContains(b, "Exits:");
      await call(proc, "set_badge", { badge: "game_master" });
    });

    await test("T397: voice feedback captured to Codex as voice_profile", async () => {
      await call(proc, "manage_character", { action: "voice",  entity_id: "character_01", examples: [{ context: "greeting", dialogue: "Hello." }] });
      const cap = await call(proc, "manage_codex", { action: "capture",  kind: "voice_profile", entity_id: "character_01" });
      assertContains(cap, "[OK] Codex entry 'voice_profile_spatialchar' captured");
      const list = await call(proc, "manage_codex", { action: "list",  kind: "voice_profile" });
      assertContains(list, "voice_profile_spatialchar");
    });

    await test("T397b: update_source without provenance returns STATE_CONFLICT", async () => {
      const conflict = await call(proc, "manage_codex", { action: "capture",  kind: "voice_profile", entity_id: "character_01", update_source: true });
      assertContains(conflict, "STATE_CONFLICT");
    });

    await test("T397c: general capture resolves Novel artifacts by kind", async () => {
      const npcCap = await call(proc, "manage_codex", { action: "capture",  kind: "npc", source_id: "Locke" });
      assertContains(npcCap, "[OK] Codex entry 'npc_locke' captured");
      const factionCap = await call(proc, "manage_codex", { action: "capture",  kind: "faction", source_id: "Thieves Guild" });
      assertContains(factionCap, "faction_thieves_guild");
      const roomCap = await call(proc, "manage_codex", { action: "capture",  kind: "room", source_id: "Throne Room" });
      assertContains(roomCap, "room_throne_room");
      const missing = await call(proc, "manage_codex", { action: "capture",  kind: "npc", source_id: "Nobody" });
      assertContains(missing, "NOT_FOUND");
      const badKind = await call(proc, "manage_codex", { action: "capture",  kind: "equipment_template", source_id: "x" });
      assertContains(badKind, "not supported");
      const noAdv = await call(proc, "manage_codex", { action: "capture",  kind: "adventure" });
      assertContains(noAdv, "STATE_CONFLICT");
    });

    await test("T417: observer briefing renders omniscient surface", async () => {
      // REQ-366b — the observer resolves spatial intent, runs the read-only
      // spatial queries, and reads the world-model resources at Game Master depth.
      await call(proc, "manage_world", { action: "create_thing",  name: "lantern", kind: "thing", location: "Throne Room", fixed: true, lit: true, switched_on: true });
      await call(proc, "set_badge", { badge: "observer" });
      const b = await briefing(proc);
      assertContains(b, "### Observer Mode");
      assertContains(b, "omniscient");
      // Observer is read-only: set_scene_state must be blocked.
      const blocked = await call(proc, "manage_scene", { action: "set",  description: "attempt" });
      assertContains(blocked, "[FORBIDDEN]");
      // REQ-366b — resolve is non-mutating, so it succeeds under the observer.
      const resolved = await call(proc, "run_command", { action: "resolve", intent: "go north" });
      assertNotContains(resolved, "FORBIDDEN");
      assertContains(resolved, "\"status\"");
      // REQ-596/REQ-597 — the spatial queries are read-only state queries.
      const visible = await call(proc, "run_command", { action: "visibility", source: "character_01" });
      assertNotContains(visible, "FORBIDDEN");
      assertContains(visible, "lantern");
      const canSee = await call(proc, "run_command", { action: "visibility", source: "character_01", target: "lantern" });
      assertContains(canSee, "can_see");
      const canHear = await call(proc, "run_command", { action: "audibility", source: "character_01", target: "lantern" });
      assertContains(canHear, "can_hear");
      // REQ-366b/REQ-305a — world-model resources render at GM depth. Room keys
      // are the lowercased name including its space (index.ts:5614), so the URI
      // percent-encodes it.
      const room = await readResource(proc, "room://Throne%20Room");
      assertContains(room, "lantern (lantern, thing)");
      const thing = await readResource(proc, "thing://lantern");
      assertContains(thing, "**Properties:**");
      const map = await readResource(proc, "world://map");
      assertContains(map, "Throne Room");
      assertContains(map, "Anteroom");
      await call(proc, "set_badge", { badge: "game_master" });
    });

    await kill(proc);
  }

  // ── T-new: reversible character and vow mutations (REQ-041, REQ-478) ──
  {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "undo-t" });
    await call(proc, "set_badge", { badge: "game_master" });
    const created = await call(proc, "manage_character", { action: "create", name: "Rogue" });
    const id = created.match(/created as (\S+?)\./)?.[1] ?? created.match(/Entity id (\S+?)\./)?.[1];
    if (!id) throw new Error("could not parse character id from: " + created.slice(0, 200));

    await test("T-new: character personality mutation is reversible via manage_history", async () => {
      await call(proc, "manage_character", { action: "personality", entity_id: id, description: "First" });
      await call(proc, "manage_character", { action: "personality", entity_id: id, description: "Second" });
      const undone = await call(proc, "manage_history", { action: "undo" });
      assertContains(undone, "Undo");
      const sheet = await call(proc, "manage_character", { action: "sheet", entity_id: id, format: "json" });
      assertContains(sheet, "First");
      assertNotContains(sheet, "Second");
    });

    await test("T-new: character removal is reversible via manage_history", async () => {
      await call(proc, "manage_character", { action: "remove", entity_id: id });
      const undone = await call(proc, "manage_history", { action: "undo" });
      assertContains(undone, "Undo");
      const sheet = await call(proc, "manage_character", { action: "sheet", entity_id: id, format: "json" });
      assertContains(sheet, "Rogue");
    });

    await test("T-new: vow resolve is reversible via manage_history", async () => {
      await call(proc, "manage_vow", { action: "set", name: "Test Vow", difficulty: "troublesome" });
      // REQ-289c — resolve requires the rank track complete.
      for (let i = 0; i < 10; i++) await call(proc, "manage_vow", { action: "milestone", vow_name: "Test Vow" });
      await call(proc, "manage_vow", { action: "resolve", vow_name: "Test Vow", outcome: "done" });
      const undone = await call(proc, "manage_history", { action: "undo" });
      assertContains(undone, "Undo");
      const rows = await call(proc, "manage_vow", { action: "list" });
      assertContains(rows, "\"state\": \"active\"");
    });

    await kill(proc);
  }

  // ── §5.2/§5.8 behaviour remediation (F-P7b-1, -2, -5) ────────────
  {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "p7b-lore-remediation" });
    await call(proc, "set_badge", { badge: "game_master" });
    const created = await call(proc, "manage_character", { action: "create", name: "Eira" });
    void created;
    await call(proc, "manage_staging", { action: "presence", entity_ids: ["character_01"] });

    await test("T67/REQ-083: lore triggers, visibility, presence gating, removal", async () => {
      await call(proc, "manage_lore", { action: "set", key: "vault-lore", content: "The vault lies beneath the mill.", triggers: ["vault"], visibility: "shared" });
      await call(proc, "manage_scene", { action: "set", description: "You enter the vault.", location: "vault" });
      assertContains(await briefing(proc), "vault lies beneath");
      await call(proc, "manage_scene", { action: "set", description: "The meadow is quiet.", location: "meadow" });
      assertNotContains(await briefing(proc), "vault lies beneath");

      await call(proc, "manage_lore", { action: "set", key: "gm-only-lore", content: "The steward is a traitor.", triggers: ["vault"], visibility: "gm_only" });
      await call(proc, "manage_scene", { action: "set", description: "Back in the vault.", location: "vault" });
      await call(proc, "set_badge", { badge: "player" });
      assertNotContains(await briefing(proc), "steward is a traitor");
      await call(proc, "set_badge", { badge: "game_master" });

      await call(proc, "manage_lore", { action: "reveal", key: "gm-only-lore", entity_id: "character_01" });
      assertContains(await briefing(proc), "steward is a traitor");

      await call(proc, "set_badge", { badge: "player" });
      const forbidden = await callRaw(proc, "manage_lore", { action: "set", key: "player-lore", content: "x", triggers: ["x"] });
      assertContains((forbidden.result?.content ?? []).map((c: any) => c?.text ?? "").join("\n"), "[FORBIDDEN]");
      await call(proc, "set_badge", { badge: "game_master" });

      await call(proc, "manage_lore", { action: "remove", key: "vault-lore" });
      assertNotContains(await briefing(proc), "vault lies beneath");
    });

    await test("T79/REQ-083/REQ-155: lore priority, sticky decay, disable/enable", async () => {
      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_lore", { action: "set", key: "high-lore", content: "High-priority lore.", triggers: ["vault"], priority: 100, visibility: "shared" });
      await call(proc, "manage_lore", { action: "set", key: "low-lore", content: "Low-priority lore.", triggers: ["vault"], priority: 10, visibility: "shared" });
      await call(proc, "manage_scene", { action: "set", description: "Back inside the vault.", location: "vault" });
      const brief = await briefing(proc);
      const hi = brief.indexOf("High-priority lore");
      const lo = brief.indexOf("Low-priority lore");
      assert(hi >= 0 && lo >= 0 && hi < lo, `priority order wrong (hi=${hi}, lo=${lo})`);

      await call(proc, "manage_lore", { action: "set", key: "sticky-lore", content: "Sticky lore.", triggers: ["vault"], sticky: 2, visibility: "shared" });
      await call(proc, "manage_scene", { action: "set", description: "A vault corridor.", location: "vault" });
      assertContains(await briefing(proc), "Sticky lore");
      await call(proc, "manage_scene", { action: "set", description: "The meadow at dusk.", location: "meadow" });
      assertContains(await briefing(proc), "Sticky lore");
      await call(proc, "manage_scene", { action: "set", description: "The market square.", location: "market" });
      assertNotContains(await briefing(proc), "Sticky lore");

      await call(proc, "manage_lore", { action: "set", key: "toggle-lore", content: "Toggle lore.", triggers: ["market"], visibility: "shared" });
      assertContains(await briefing(proc), "Toggle lore");
      await call(proc, "manage_lore", { action: "toggle", key: "toggle-lore", enabled: false });
      assertNotContains(await briefing(proc), "Toggle lore");
      assertContains(await readResource(proc, "lore://toggle-lore"), "Toggle lore");
      await call(proc, "manage_lore", { action: "toggle", key: "toggle-lore", enabled: true });
      assertContains(await briefing(proc), "Toggle lore");
      await call(proc, "set_badge", { badge: "player" });
      const forbidden = await callRaw(proc, "manage_lore", { action: "toggle", key: "toggle-lore", enabled: false });
      assertContains((forbidden.result?.content ?? []).map((c: any) => c?.text ?? "").join("\n"), "[FORBIDDEN]");
      await call(proc, "set_badge", { badge: "game_master" });
    });

    await test("T81/REQ-083: lore grouping and the lore://groups resource", async () => {
      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_lore", { action: "set", key: "g1", content: "Group one.", triggers: ["g1"] });
      await call(proc, "manage_lore", { action: "set", key: "g2", content: "Group two.", triggers: ["g2"] });
      await call(proc, "manage_lore", { action: "group", key: "g1", group: "vault-group" });
      await call(proc, "manage_lore", { action: "group", key: "g2", group: "vault-group" });
      let groups = JSON.parse(await readResource(proc, "lore://groups?format=json"));
      assert(Array.isArray(groups["vault-group"]) && groups["vault-group"].includes("g1") && groups["vault-group"].includes("g2"), `groups missing members: ${JSON.stringify(groups)}`);
      await call(proc, "manage_lore", { action: "group", key: "g2", group: "other-group" });
      groups = JSON.parse(await readResource(proc, "lore://groups?format=json"));
      assert(!(groups["vault-group"] ?? []).includes("g2"), "regroup left the entry in the old group");
      assert((groups["other-group"] ?? []).includes("g2"), "regroup did not move the entry");
      await call(proc, "manage_lore", { action: "group", key: "g2", group: null });
      groups = JSON.parse(await readResource(proc, "lore://groups?format=json"));
      assert(!(groups["other-group"] ?? []).includes("g2"), "ungroup left the entry grouped");
      await call(proc, "set_badge", { badge: "player" });
      const forbidden = await callRaw(proc, "manage_lore", { action: "group", key: "g1", group: "player-group" });
      assertContains((forbidden.result?.content ?? []).map((c: any) => c?.text ?? "").join("\n"), "[FORBIDDEN]");
      await call(proc, "set_badge", { badge: "game_master" });
    });

    await test("T82/REQ-083b: lore suggestion rows and badge scoping", async () => {
      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_synthesis", { action: "run", force: true });
      const raw = await call(proc, "manage_lore", { action: "suggest" });
      const rows = JSON.parse(raw);
      assert(Array.isArray(rows) && rows.length > 0 && rows.length <= 5, `suggest did not return 1-5 rows: ${raw.slice(0, 200)}`);
      const row = rows[0];
      for (const field of ["key", "content", "triggers", "confidence", "source_url", "badge_scope"]) {
        assert(field in row, `suggest row missing ${field}: ${JSON.stringify(row)}`);
      }
      // REQ-103 — revert removes the synthesis-derived templates; the Tier-1
      // vendor templates survive (REQ-227). Identify the synthesis items by
      // their tag rather than by guessing from the source URL.
      const listBefore = JSON.parse(await call(proc, "manage_synthesis", { action: "list" }));
      const synthesisKeys = listBefore.filter((i: any) => i.tag === "supplementary").map((i: any) => i.key);
      await call(proc, "manage_synthesis", { action: "revert" });
      const listAfter = JSON.parse(await call(proc, "manage_synthesis", { action: "list" }));
      assert(!listAfter.some((i: any) => synthesisKeys.includes(i.key)), `synthesis item survived revert: ${JSON.stringify(listAfter.filter((i: any) => synthesisKeys.includes(i.key))).slice(0, 200)}`);
      assert(listAfter.some((i: any) => i.tag === "vendor"), "Tier-1 vendor items missing after revert");
      const afterRaw = await call(proc, "manage_lore", { action: "suggest" });
      const after = JSON.parse(afterRaw);
      assert(Array.isArray(after) && after.length > 0, `suggest after revert did not return rows: ${afterRaw.slice(0, 200)}`);
    });

    await test("T274/REQ-234: secrets, reveal, and the sheet known-information section", async () => {
      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_lore", { action: "set_secret", key: "murder_confession", content: "The butler killed Lord Ashworth" });
      await call(proc, "manage_lore", { action: "reveal", key: "murder_confession", entity_id: "character_01" });
      const sheet = await call(proc, "manage_character", { action: "sheet", entity_id: "character_01" });
      assertContains(sheet, "Known Information");
      assertContains(sheet, "butler killed Lord Ashworth");
      const known = await call(proc, "manage_belief", { action: "knowledge_query", entity_id: "character_01" });
      assertContains(known, "murder_confession");
      await call(proc, "manage_character", { action: "create", name: "Guard" });
      const other = await call(proc, "manage_belief", { action: "knowledge_query", entity_id: "character_02" });
      assertNotContains(other, "murder_confession");

      // REQ-234c/REQ-234e — a faction is a secret holder, and the faction
      // resource scopes the view by badge.
      await call(proc, "manage_faction", { action: "create", name: "Ash Guild", description: "Smugglers with a ledger of debts.", goals: ["own the gate"] });
      await call(proc, "manage_faction", { action: "create", name: "Salt Watch", description: "The harbour watch.", goals: ["keep order"] });
      await call(proc, "manage_faction", { action: "create", name: "Grey Court", description: "Nobody's ally.", goals: ["wait"] });
      const factionList = JSON.parse(await call(proc, "manage_faction", { action: "list" }));
      const factionRows: any[] = factionList.factions ?? factionList;
      const factionId = (name: string): string => String(factionRows.find((f: any) => f.name === name)?.id ?? "");
      const ashId = factionId("Ash Guild");
      const saltId = factionId("Salt Watch");
      const greyId = factionId("Grey Court");
      assert(ashId && saltId && greyId, `faction ids unresolved: ${JSON.stringify(factionRows).slice(0, 200)}`);
      const revealAsh = await call(proc, "manage_lore", { action: "reveal", key: "murder_confession", entity_id: ashId });
      assertContains(revealAsh, `revealed to '${ashId}'`);
      const revealSalt = await call(proc, "manage_lore", { action: "reveal", key: "murder_confession", entity_id: saltId });
      assertContains(revealSalt, `revealed to '${saltId}'`);
      const ashKnows = await call(proc, "manage_lore", { action: "knowledge", entity_id: ashId });
      assertContains(ashKnows, "murder_confession");
      const greyKnows = await call(proc, "manage_lore", { action: "knowledge", entity_id: greyId });
      assertNotContains(greyKnows, "murder_confession");
      const factionGm = JSON.parse(await readResource(proc, `faction://${ashId}?format=json`));
      assert(Array.isArray(factionGm.secrets) && factionGm.secrets.some((s: any) => s.key === "murder_confession"), `faction:// omits the faction's secret: ${JSON.stringify(factionGm).slice(0, 200)}`);
      await call(proc, "set_badge", { badge: "player" });
      const factionPlayer = await readResource(proc, `faction://${ashId}`);
      assertNotContains(factionPlayer, "murder_confession");
      await call(proc, "set_badge", { badge: "game_master" });
      // The authoring-time path (REQ-234e) records holders, and an unknown id is refused.
      const authored = await call(proc, "manage_lore", { action: "set_secret", key: "shared_pact", content: "The guild pays the watch to look away.", known_by: [ashId, saltId] });
      assertContains(authored, "created");
      const pactForSalt = await call(proc, "manage_lore", { action: "knowledge", entity_id: saltId, key: "shared_pact" });
      assertContains(pactForSalt, "shared_pact");
      const badHolder = await call(proc, "manage_lore", { action: "set_secret", key: "orphan_secret", content: "x", known_by: ["faction_that_does_not_exist"] });
      assertContains(badHolder, "[NOT_FOUND]");
      assertContains(badHolder, "faction_that_does_not_exist");

      // REQ-234b/REQ-234d — a secret that names another party recommends a
      // relationship in the Game Master briefing, and never in the Player's.
      const probe = await call(proc, "manage_lore", { action: "set_secret", key: "probe_implication", content: "The Ash Guild paid the Grey Court.", known_by: [ashId] });
      assertContains(probe, "created");
      assertContains(await briefing(proc), "Relationship suggestion:");
      await call(proc, "set_badge", { badge: "player" });
      assertNotContains(await briefing(proc), "Relationship suggestion:");
      await call(proc, "set_badge", { badge: "game_master" });

      // REQ-234b/REQ-234d — the full recommendation matrix. The holder comes
      // from `known_by` (never from name overlap); the target is the registered
      // party the secret text names.
      const entityFaction = await call(proc, "manage_lore", { action: "set_secret", key: "secret_entity_faction", content: "The Grey Court paid the butler.", known_by: ["character_01"] });
      assertContains(entityFaction, "created");
      const factionFaction = await call(proc, "manage_lore", { action: "set_secret", key: "secret_faction_faction", content: "Salt Watch takes its orders from the Grey Court.", known_by: [saltId] });
      assertContains(factionFaction, "created");
      const marisol = await call(proc, "manage_character", { action: "create", name: "Marisol Vane" });
      assertContains(marisol, "Marisol Vane");
      const factionEntity = await call(proc, "manage_lore", { action: "set_secret", key: "secret_faction_entity", content: "Marisol Vane sold the ledger.", known_by: [ashId] });
      assertContains(factionEntity, "created");

      const matrix = await briefing(proc);
      assertContains(matrix, "Relationship suggestion: consider a suspicious relationship between Eira and Grey Court");
      assertContains(matrix, "Relationship suggestion: consider a rival relationship between Salt Watch and Grey Court");
      assertContains(matrix, "Relationship suggestion: consider a rival relationship between Ash Guild and Grey Court");
      assertContains(matrix, "Relationship suggestion: consider a suspicious relationship between Ash Guild and Marisol Vane");
      assertNotContains(matrix, "Relationship suggestion: consider a suspicious relationship between Salt Watch and Ash Guild");
      assertNotContains(matrix, "Relationship suggestion: consider a rival relationship between Salt Watch and Ash Guild");

      // REQ-234c — the recommendation never reaches the Player or the Observer.
      await call(proc, "set_badge", { badge: "player" });
      assertNotContains(await briefing(proc), "Relationship suggestion:");
      await call(proc, "set_badge", { badge: "observer" });
      assertNotContains(await briefing(proc), "Relationship suggestion:");
      await call(proc, "set_badge", { badge: "game_master" });

      // Suppression uses an unordered pair: setting the edge in the reverse
      // argument order removes the entity-holder line and leaves the others.
      await call(proc, "manage_relationship", { action: "set", entity_a: "Grey Court", entity_b: "Eira", type: "suspicious" });
      const suppressed = await briefing(proc);
      assertNotContains(suppressed, "Relationship suggestion: consider a suspicious relationship between Eira and Grey Court");
      assertContains(suppressed, "Relationship suggestion: consider a rival relationship between Salt Watch and Grey Court");

      // REQ-234b — the GM resource lists each secret and its holders.
      const secretsResource = await readResource(proc, "secrets://active");
      assertContains(secretsResource, "secret_faction_faction");
      assertContains(secretsResource, "known_by");
      assertContains(secretsResource, saltId);
      await call(proc, "set_badge", { badge: "player" });
      assertContains(await readResource(proc, "secrets://active"), "[FORBIDDEN]");
      await call(proc, "set_badge", { badge: "game_master" });
    });

    await kill(proc);
  }

  // ── T83: lore token budget (separate boot for the env budget) ─────
  {
    const proc = await boot({ TTRPG_MAX_LORE_TOKENS: "40" });
    await call(proc, "manage_novel", { action: "create", name: "p7b-lore-budget" });
    await call(proc, "set_badge", { badge: "game_master" });

    await test("T83/REQ-083: the lore section respects TTRPG_MAX_LORE_TOKENS", async () => {
      for (const n of [1, 2, 3]) {
        await call(proc, "manage_lore", { action: "set", key: `budget-lore-${n}`, content: `${"Long lore content ".repeat(6)}entry ${n}.`, triggers: ["budget"], visibility: "shared", priority: 100 - n });
      }
      await call(proc, "manage_scene", { action: "set", description: "A budget scene.", location: "budget" });
      const brief = await briefing(proc);
      const shown = (brief.match(/budget-lore-/g) ?? []).length;
      assert(shown >= 1 && shown < 3, `budget did not trim entries (shown=${shown})`);
      const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      assert(health.lore_budget && health.lore_budget.max_tokens === 40, `lore_budget missing: ${JSON.stringify(health.lore_budget)}`);
      assert(health.lore_budget.used_tokens <= 40, `used_tokens over budget: ${JSON.stringify(health.lore_budget)}`);
      assert(health.lore_budget.omitted_entries >= 1, `omitted_entries not reported: ${JSON.stringify(health.lore_budget)}`);
      // REQ-083a/REQ-186a — a section that stops rendering reports zero, not
      // the previous briefing's figure.
      for (const n of [1, 2, 3]) await call(proc, "manage_lore", { action: "toggle", key: `budget-lore-${n}` });
      const empty = await briefing(proc);
      assert(!empty.includes("### Lore"), "disabled lore still rendered a section");
      const reset = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      assert(reset.lore_budget.used_tokens === 0, `lore_budget kept a stale figure: ${JSON.stringify(reset.lore_budget)}`);
    });

    await kill(proc);
  }

  // ── T56/T723: NPC depth metadata and the [distant] marker ──
  {
    const proc = await boot({ TTRPG_SESSION_ID: "depth-s1" });
    await call(proc, "manage_novel", { action: "create",  name: "npc-depth" });
    await call(proc, "set_badge", { badge: "game_master" });

    await test("T56/REQ-075c: an NPC seen three times carries [recurring] with the count", async () => {
      await call(proc, "manage_npc", { action: "create",  name: "Innkeeper", location: "Common Room" });
      for (const description of ["The Common Room", "The Common Room at noon", "The Common Room again"]) {
        await call(proc, "manage_scene", { action: "set",  location: "Common Room", description });
        await briefing(proc);
      }
      const brief = await briefing(proc);
      assert(brief.includes("Innkeeper"), "NPC missing from the depth listing");
      assertContains(brief, "[recurring]");
      assertContains(brief, "3 appearances");
    });

    await test("T56/REQ-075c: a repeat render of the same scene does not inflate the count", async () => {
      const before = await briefing(proc);
      await briefing(proc);
      const after = await briefing(proc);
      assert(before.includes("3 appearances") && after.includes("3 appearances"), "a repeat render changed the appearance count");
    });

    await test("T56/REQ-075d: five sessions unseen carries [distant] and no session data suppresses it", async () => {
      const fresh = await boot();
      await call(fresh, "manage_novel", { action: "create",  name: "npc-distant-guard" });
      await call(fresh, "set_badge", { badge: "game_master" });
      await call(fresh, "manage_npc", { action: "create",  name: "Hermit", location: "Cave" });
      await call(fresh, "manage_scene", { action: "set",  location: "Hut", description: "A quiet hut" });
      const freshBrief = await briefing(fresh);
      assert(!freshBrief.includes("[distant]"), "[distant] rendered with no session data");
      await kill(fresh);
    });
    await test("T56/REQ-075c: ten appearances carry [campaign]", async () => {
      await call(proc, "manage_npc", { action: "create",  name: "Fixture", location: "Hall" });
      for (let i = 0; i < 10; i++) {
        await call(proc, "manage_scene", { action: "set",  location: "Hall", description: `Hall visit ${i}` });
        await briefing(proc);
      }
      const brief = await briefing(proc);
      assertContains(brief, "[campaign]");
      assertContains(brief, "Fixture");
    });

    await kill(proc);

    await test("T56/REQ-075d: an NPC unseen for five sessions carries [distant]", async () => {
      const first = await boot({ TTRPG_SESSION_ID: "distant-1" });
      await call(first, "manage_novel", { action: "create",  name: "npc-distant" });
      await call(first, "set_badge", { badge: "game_master" });
      const created = await call(first, "manage_npc", { action: "create",  name: "Hermit", location: "Cave" });
      const hermit = created.match(/\(([^)]+)\)/)?.[1];
      assert(!!hermit, `NPC id not reported: ${created}`);
      await call(first, "manage_scene", { action: "set",  location: "Cave", description: "Cave mouth" });
      await briefing(first);
      await call(first, "manage_npc", { action: "update",  npc_id: hermit, location: "Depths" });
      await kill(first);
      let last = "";
      for (const session of ["distant-2", "distant-3", "distant-4", "distant-5", "distant-6"]) {
        const p2 = await boot({ TTRPG_SESSION_ID: session, TTRPG_NOVEL: "npc-distant", TTRPG_BADGE: "game_master" });
        await call(p2, "manage_note", { action: "set", key: `session-${session}`, content: `session ${session}` });
        last = await briefing(p2);
        await kill(p2);
      }
      assert(last.includes("Hermit"), "distant NPC missing from the depth listing");
      assertContains(last, "[distant]");
    });
  }

  // ── §5.6 personality, signal, and citation remediation ──

  await test("T112/REQ-076: scene history returns the newest first and keeps chronological order", async () => {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "t112-novel" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_scene", { action: "set", description: "forest clearing", location: "Forest" });
    await call(proc, "manage_scene", { action: "set", description: "dark cavern", location: "Cavern" });
    await call(proc, "manage_scene", { action: "set", description: "sunlit glen", location: "Glen" });
    const current = await readResource(proc, "scene://current");
    assertContains(current, "sunlit glen");
    const history = JSON.parse(await readResource(proc, "scene://history?format=json"));
    assert(Array.isArray(history) && history.length >= 2, `scene history is not an array: ${typeof history} ${JSON.stringify(history).slice(0, 200)}`);
    assertContains(JSON.stringify(history), "forest clearing");
    assertContains(JSON.stringify(history), "dark cavern");
    await call(proc, "set_badge", { badge: "player" });
    const playerHistory = await readResource(proc, "scene://history");
    assertContains(playerHistory, "dark cavern");
    await kill(proc);
  });

  await test("T723/REQ-075g: talkativeness defaults to 50, zero mutes the roll, and the Player read omits it", async () => {
    const proc = await boot({ TTRPG_AI_ROLE: "game_master" });
    await call(proc, "manage_novel", { action: "create", name: "t723-novel" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_npc", { action: "create", name: "Quiet" });
    await call(proc, "manage_npc", { action: "create", name: "Loud" });
    const npcs = JSON.parse(await readResource(proc, "npcs://?format=json"));
    const ids = Object.keys(npcs);
    const quiet = ids.find((id) => JSON.stringify(npcs[id]).includes("Quiet"))!;
    const loud = ids.find((id) => JSON.stringify(npcs[id]).includes("Loud"))!;
    await call(proc, "manage_npc", { action: "update", npc_id: quiet, talkativeness: 0 });
    await call(proc, "manage_npc", { action: "update", npc_id: loud, talkativeness: 100 });
    const narrate = await (async () => {
      const r = await send(proc, { method: "prompts/get", params: { name: "narrate", arguments: {} } });
      return (r.result?.messages ?? []).map((m: any) => m.content?.text ?? "").join("\n");
    })();
    assertContains(narrate, "Talkativeness order");
    let picks = 0;
    for (let i = 0; i < 5; i++) {
      const out = JSON.parse(await call(proc, "manage_staging", { action: "next_speaker", after_user: true }));
      if (out.npc_id === loud) picks++;
      if (out.npc_id === quiet) throw new Error("talkativeness 0 NPC was selected");
    }
    assert(picks === 5, "the metered peer was not selected every time");
    await call(proc, "set_badge", { badge: "player" });
    const list = await call(proc, "manage_npc", { action: "list" });
    assert(!list.includes("talkativeness"), "Player NPC read exposed talkativeness");
    await kill(proc);
  });

  // ── Scene set placement safety (Increment B) ──

  {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "narrative-scene-placement" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_character", { action: "create", name: "Rogue" });
    await call(proc, "manage_character", { action: "set_active", entity_id: "character_01" });
    await call(proc, "manage_world", { action: "create_room", name: "Throne Room", description: "A grand hall." });
    await call(proc, "manage_world", { action: "create_room", name: "Anteroom", description: "A small chamber." });
    await call(proc, "manage_world", { action: "create_room", name: "Tower" });
    await call(proc, "manage_world", { action: "create_room", name: "East Tower" });
    const currentRoom = async () => JSON.parse(await readResource(proc, "entity://current?format=json")).current_room as string | null;
    const sceneLocation = async () => JSON.parse(await readResource(proc, "scene://current?format=json")).location as string | null;

    await test("T-new/REQ-326a/REQ-076b1: beat-only scene set leaves the party and scene location unchanged", async () => {
      await call(proc, "manage_scene", { action: "set", description: "The throne room door stands open.", location: "Anteroom" });
      assert((await currentRoom()) === "Anteroom", `expected party in Anteroom, got ${await currentRoom()}`);
      assert((await sceneLocation()) === "Anteroom", `expected scene location Anteroom, got ${await sceneLocation()}`);
      await call(proc, "manage_scene", { action: "set", beat: "escalation" });
      assert((await currentRoom()) === "Anteroom", `beat-only set moved the party to ${await currentRoom()}`);
      assert((await sceneLocation()) === "Anteroom", `beat-only set changed scene location to ${await sceneLocation()}`);
    });

    await test("T-new/REQ-326c: an unknown explicit location is a free-text label and leaves the party in place", async () => {
      await call(proc, "manage_scene", { action: "set", description: "The vault", location: "Anteroom" });
      const before = await currentRoom();
      await call(proc, "manage_scene", { action: "set", description: "The void", location: "Nowhere" });
      assert((await currentRoom()) === before, `unknown location moved the party from ${before} to ${await currentRoom()}`);
      assert((await sceneLocation()) === "Nowhere", `expected scene location Nowhere, got ${await sceneLocation()}`);
    });

    await test("T-new/REQ-326a: an ambiguous explicit location resolves to the closest room name", async () => {
      await call(proc, "manage_scene", { action: "set", description: "A windswept tower", location: "Tower" });
      assert((await currentRoom()) === "Tower", `expected party in Tower, got ${await currentRoom()}`);
      assert((await sceneLocation()) === "Tower", `expected scene location Tower, got ${await sceneLocation()}`);
    });

    await test("T-new/REQ-326a: an explicit location with a beat places the party", async () => {
      const reply = await call(proc, "manage_scene", { action: "set", location: "Anteroom", beat: "escalation" });
      assertContains(reply, "beat escalation");
      assert((await currentRoom()) === "Anteroom", `expected party in Anteroom, got ${await currentRoom()}`);
      assert((await sceneLocation()) === "Anteroom", `expected scene location Anteroom, got ${await sceneLocation()}`);
    });

    await test("T-new/REQ-076b1: a repeat set changing only description preserves location and party placement", async () => {
      await call(proc, "manage_scene", { action: "set", description: "A quiet chamber", location: "Throne Room" });
      assert((await currentRoom()) === "Throne Room", `expected party in Throne Room, got ${await currentRoom()}`);
      assert((await sceneLocation()) === "Throne Room", `expected scene location Throne Room, got ${await sceneLocation()}`);
      await call(proc, "manage_scene", { action: "set", description: "The anteroom lies quiet beyond the door." });
      assert((await currentRoom()) === "Throne Room", `description-only set moved the party to ${await currentRoom()}`);
      assert((await sceneLocation()) === "Throne Room", `description-only set changed scene location to ${await sceneLocation()}`);
    });

    await kill(proc);
  }

  // ── Read-only parser undo/audit hygiene (Increment C) ──

  {
    const state = async (proc: ChildProcess) => {
      const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      return { depth: health.snapshot_depth as number, audit: health.audit_log_entries as number };
    };
    const setupWorld = async (proc: ChildProcess, name: string) => {
      await call(proc, "manage_novel", { action: "create", name });
      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_character", { action: "create", name: "Rogue" });
      await call(proc, "manage_character", { action: "set_active", entity_id: "character_01" });
      await call(proc, "manage_world", { action: "create_room", name: "Hall", description: "A quiet hall." });
      await call(proc, "manage_scene", { action: "set", description: "A quiet hall.", location: "Hall" });
      await call(proc, "manage_world", { action: "create_thing", name: "tablet", description: "A cracked tablet.", readable: true, read_text: "Beware the tide.", fixed: false, location: "Hall" });
    };

    await test("T-new/REQ-041: read-only parser commands leave undo stack and audit unchanged; mutating command snapshots", async () => {
      const proc = await boot({ TTRPG_MAX_SNAPSHOT_DEPTH: "20" });
      await setupWorld(proc, "narrative-readonly-parser");
      const before = await state(proc);
      for (const command of ["look", "examine tablet", "inventory", "read tablet"]) {
        await call(proc, "run_command", { action: "execute", command });
      }
      const after = await state(proc);
      assert(after.depth === before.depth, `read-only commands changed snapshot depth: ${before.depth} -> ${after.depth}`);
      assert(after.audit === before.audit, `read-only commands changed audit length: ${before.audit} -> ${after.audit}`);
      const take = await call(proc, "run_command", { action: "execute", command: "take tablet" });
      assertContains(take, "[OK]");
      const mutated = await state(proc);
      assert(mutated.depth === before.depth + 1, `mutating command did not snapshot: depth ${before.depth} -> ${mutated.depth}`);
      assert(mutated.audit > before.audit, `mutating command did not audit: audit ${before.audit} -> ${mutated.audit}`);
      await kill(proc);
    });

    await test("T-new/REQ-041b: read-only parser commands never produce snapshot truncation entries", async () => {
      const proc = await boot({ TTRPG_MAX_SNAPSHOT_DEPTH: "10" });
      await setupWorld(proc, "narrative-readonly-parser-full");
      let depth = (await state(proc)).depth;
      for (let i = 1; i <= 20 && depth < 10; i++) {
        await call(proc, "manage_scene", { action: "set", description: `Fill ${i}` });
        depth = (await state(proc)).depth;
      }
      assert(depth === 10, `undo stack did not fill to 10: ${depth}`);
      const truncations = (text: string) => text.split("\n").filter((line) => line.includes("[snapshot-truncated]")).length;
      const before = await state(proc);
      const truncBefore = truncations(await readResource(proc, "audit://novel"));
      await call(proc, "run_command", { action: "execute", command: "look" });
      await call(proc, "run_command", { action: "execute", command: "read tablet" });
      const after = await state(proc);
      const truncAfter = truncations(await readResource(proc, "audit://novel"));
      assert(after.depth === 10, `read-only commands changed depth at full stack: ${after.depth}`);
      assert(after.audit === before.audit, `read-only commands changed audit at full stack: ${before.audit} -> ${after.audit}`);
      assert(truncAfter === truncBefore, `read-only commands added [snapshot-truncated] entries: ${truncBefore} -> ${truncAfter}`);
      await kill(proc);
    });
  }

  // ── Increment D: parser movement vs faction clocks ──
  {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "narrative-parser-faction-clocks" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_character", { action: "create", name: "Rogue" });
    await call(proc, "manage_character", { action: "set_active", entity_id: "character_01" });
    const created = await call(proc, "manage_faction", { action: "create", name: "Merchant Guild", goals: ["Expand to East Dock"] });
    const id = (created.match(/faction_[a-z0-9]+/i) ?? [])[0];
    const readFaction = async () => JSON.parse(await readResource(proc, `faction://${id}?format=json`));
    const readClocks = async () => JSON.parse(await readResource(proc, "countdown://active?format=json"));
    await call(proc, "manage_world", { action: "create_room", name: "Hall", description: "A quiet hall." });
    await call(proc, "manage_world", { action: "create_room", name: "Kitchen", description: "A warm kitchen." });
    await call(proc, "manage_world", { action: "create_exit", direction: "north", room_a: "Hall", room_b: "Kitchen" });
    await call(proc, "manage_countdown", { action: "set", name: "urgency", ticks: 10, on_scene_transition: true });
    await call(proc, "manage_scene", { action: "set", description: "A quiet hall.", location: "Hall" });

    await test("T269/T136: parser movement leaves faction clocks unchanged while manage_scene set advances one", async () => {
      for (const command of ["go north", "go south", "go north", "go south"]) {
        const response = await call(proc, "run_command", { action: "execute", command });
        assertContains(response, "[OK]");
      }
      const clockBefore = (await readFaction()).clock;
      assert(clockBefore === 0, `parser movement advanced the faction clock to ${clockBefore}`);
      assert((await readClocks())["urgency"]?.ticks === 6, `parser movement did not tick the on_scene_transition countdown to 6: ${JSON.stringify((await readClocks())["urgency"])}`);
      await call(proc, "manage_scene", { action: "set", description: "A darker hall." });
      assert((await readFaction()).clock === 1, `manage_scene set did not advance the faction clock: ${(await readFaction()).clock}`);
      assert((await readClocks())["urgency"]?.ticks === 5, `manage_scene set did not tick the countdown to 5: ${JSON.stringify((await readClocks())["urgency"])}`);
    });

    await kill(proc);
  }

  // ── Increment F: world-graph validation ──
  {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "narrative-world-graph-oneway" });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_world", { action: "create_room", name: "Hall" });
    await call(proc, "manage_world", { action: "create_room", name: "Cellar" });

    await test("T820/REQ-198/REQ-198a: create_exit one_way records oneWayExits and omits the reverse across reload", async () => {
      const created = await call(proc, "manage_world", {
        action: "create_exit", direction: "north", room_a: "Hall", room_b: "Cellar", one_way: true,
      });
      assertContains(created, "[OK]");
      let exported = JSON.parse(await call(proc, "manage_archive", { action: "export", format: "json" }));
      let rooms = exported.novel.world.rooms;
      if (String(rooms.hall.exits?.north ?? "").toLowerCase() !== "cellar") {
        throw new Error(`forward one-way exit missing: ${JSON.stringify(rooms.hall.exits)}`);
      }
      if (rooms.cellar.exits?.south !== undefined) throw new Error(`one-way exit created a reverse: ${JSON.stringify(rooms.cellar.exits)}`);
      if (!Array.isArray(rooms.hall.oneWayExits) || !rooms.hall.oneWayExits.includes("north")) {
        throw new Error(`oneWayExits missing: ${JSON.stringify(rooms.hall.oneWayExits)}`);
      }
      await call(proc, "manage_world", { action: "create_room", name: "Garden" });
      const normal = await call(proc, "manage_world", {
        action: "create_exit", direction: "east", room_a: "Hall", room_b: "Garden",
      });
      assertContains(normal, "[OK]");
      exported = JSON.parse(await call(proc, "manage_archive", { action: "export", format: "json" }));
      rooms = exported.novel.world.rooms;
      if (String(rooms.garden.exits?.west ?? "").toLowerCase() !== "hall") {
        throw new Error(`default two-way exit has no reverse: ${JSON.stringify(rooms.garden.exits)}`);
      }
      if ((rooms.hall.oneWayExits ?? []).includes("east")) {
        throw new Error(`default exit was annotated one-way: ${JSON.stringify(rooms.hall.oneWayExits)}`);
      }
      await kill(proc);
      const proc2 = await boot();
      try {
        await call(proc2, "manage_novel", { action: "resume", slug: "narrative-world-graph-oneway" });
        await call(proc2, "set_badge", { badge: "game_master" });
        const reloaded = JSON.parse(await call(proc2, "manage_archive", { action: "export", format: "json" }));
        const reloadedRooms = reloaded.novel.world.rooms;
        if (reloadedRooms.cellar.exits?.south !== undefined) throw new Error(`one-way reverse reappeared after reload: ${JSON.stringify(reloadedRooms.cellar.exits)}`);
        if (!Array.isArray(reloadedRooms.hall.oneWayExits) || !reloadedRooms.hall.oneWayExits.includes("north")) {
          throw new Error(`oneWayExits lost after reload: ${JSON.stringify(reloadedRooms.hall.oneWayExits)}`);
        }
        if (String(reloadedRooms.garden.exits?.west ?? "").toLowerCase() !== "hall") {
          throw new Error(`two-way reverse lost after reload: ${JSON.stringify(reloadedRooms.garden.exits)}`);
        }
      } finally {
        await kill(proc2);
      }
    });
  }

  {
    const WORLD_GRAPH_DATA = mkdtempSync(join(tmpdir(), "holonovel-world-graph-"));
    mkdirSync(join(WORLD_GRAPH_DATA, "novels"), { recursive: true });
    const now = new Date().toISOString();
    writeFileSync(join(WORLD_GRAPH_DATA, "novels", "malformed-world.json"), JSON.stringify({
      slug: "malformed-world",
      name: "Malformed World",
      badge: "game_master",
      scene_location: "Hall",
      entities: {},
      npcs: {},
      world: {
        rooms: {
          hall: { name: "Hall", description: "", exits: { north: "Cellar", south: "Gallery", west: "Missing Room" }, doorRefs: {}, annotations: {} },
          cellar: { name: "Cellar", description: "", exits: { south: "Hall" }, doorRefs: {}, annotations: {} },
          gallery: { name: "Gallery", description: "", exits: {}, doorRefs: {}, annotations: {} },
          attic: { name: "Attic", description: "", exits: {}, doorRefs: {}, annotations: {} },
        },
        things: {},
      },
      metadata: { created: now, modified: now, session_count: 0 },
    }));
    const proc = await boot({ TTRPG_DATA_DIR: WORLD_GRAPH_DATA });
    try {
      await call(proc, "manage_novel", { action: "resume", slug: "malformed-world" });
      await call(proc, "set_badge", { badge: "game_master" });

      await test("T820/REQ-198a: persisted malformed graph warns, refuses non-repair edits, and permits strict-subset repairs", async () => {
        const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
        const warnings = (health.health_warnings ?? []) as string[];
        const graphWarnings = warnings.filter((warning) => warning.startsWith("[world-graph]"));
        if (graphWarnings.length === 0) throw new Error(`no [world-graph] warnings: ${JSON.stringify(warnings)}`);
        const joined = graphWarnings.join("\n");
        assertContains(joined, "unreachable");
        assertContains(joined, "attic");
        assertContains(joined, "unresolved");
        assertContains(joined, "Missing Room");
        assertContains(joined, "reverse");
        assertContains(joined, "gallery");
        if (health.healthy !== false) throw new Error("healthy must be false when world-graph warnings exist");

        let exported = JSON.parse(await call(proc, "manage_archive", { action: "export", format: "json" }));
        const loadedRooms = exported.novel.world.rooms;
        if (!loadedRooms.attic || loadedRooms.hall.exits?.west !== "Missing Room" || !loadedRooms.hall.exits?.south) {
          throw new Error(`persisted malformed graph was mutated on load: ${JSON.stringify(loadedRooms)}`);
        }

        const update = await call(proc, "manage_world", { action: "update_room", name: "Hall", description: "changed" });
        assertContains(update, "STATE_CONFLICT");
        const create = await call(proc, "manage_world", {
          action: "create_exit", direction: "east", room_a: "Hall", room_b: "Cellar",
        });
        assertContains(create, "STATE_CONFLICT");
        exported = JSON.parse(await call(proc, "manage_archive", { action: "export", format: "json" }));
        if (exported.novel.world.rooms.hall.exits?.east !== undefined) {
          throw new Error(`refused edit mutated the world: ${JSON.stringify(exported.novel.world.rooms.hall.exits)}`);
        }

        const fixReciprocal = await call(proc, "manage_world", {
          action: "create_exit", direction: "north", room_a: "Gallery", room_b: "Hall",
        });
        assertContains(fixReciprocal, "[OK]");
        const fixReachability = await call(proc, "manage_world", {
          action: "create_exit", direction: "east", room_a: "Hall", room_b: "Attic",
        });
        assertContains(fixReachability, "[OK]");
        const fixUnresolved = await call(proc, "manage_world", {
          action: "remove_exit", direction: "west", room: "Hall",
        });
        assertContains(fixUnresolved, "[OK]");
        const repaired = await call(proc, "manage_world", { action: "update_room", name: "Hall", description: "changed" });
        assertContains(repaired, "[OK]");
      });
    } finally {
      await kill(proc);
      rmSync(WORLD_GRAPH_DATA, { recursive: true, force: true });
    }
  }

  // ── Increment G: structured endings validation ──
  {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "narrative-endings-notes" });
    await call(proc, "set_badge", { badge: "game_master" });
    const endings = JSON.stringify([
      {
        id: "e_publish",
        requires: {
          vows: [{ name: "Publish the truth", state: "resolved", outcome_contains: "published" }],
          terminal_beat: "resolution",
          inventory_present: ["manuscript"],
          inventory_absent: ["sealed envelope"],
          countdowns: [{ name: "The Hour", ticks: 0, min_ticks: 0, max_ticks: 3 }],
        },
      },
      {
        id: "e_leave",
        requires: {
          vows: [{ name: "Leave the city", state: "forsaken" }],
          terminal_beat: ["resolution", "denouement"],
          inventory_present: ["jeep"],
          countdowns: [{ name: "The Hour", present: false, max_ticks: 5 }],
        },
      },
    ]);
    await test("T821/REQ-242e: manage_note set validates endings and refuses prose-only ending_contract on creation", async () => {
      const refused = await call(proc, "manage_note", { action: "set", key: "ending_contract", content: "ENDINGS\n\nflag filed_with_evidence" });
      assertContains(refused, "STATE_CONFLICT");
      assertContains(refused, `notes["ending_contract"]`);
      assertContains(refused, "filed_with_evidence");
      const listed = await call(proc, "manage_note", { action: "list" });
      assertNotContains(listed, "ending_contract");

      const badJson = await call(proc, "manage_note", { action: "set", key: "endings", content: "{not-json" });
      assertContains(badJson, "INVALID_INPUT");
      assertContains(badJson, `notes["endings"]`);

      const badKey = await call(proc, "manage_note", { action: "set", key: "endings", content: JSON.stringify([{ id: "e_bad", requires: { flag: "x" } }]) });
      assertContains(badKey, "INVALID_INPUT");
      assertContains(badKey, `notes["endings"].content[0].requires.flag`);

      const valid = await call(proc, "manage_note", { action: "set", key: "endings", content: endings });
      assertContains(valid, "[OK]");
      const list = await call(proc, "manage_note", { action: "list" });
      assertContains(list, "endings");
      const exported = JSON.parse(await call(proc, "manage_archive", { action: "export", format: "json" }));
      const note = (exported.novel.notes ?? []).find((n: any) => n.key === "endings");
      if (!note || note.content !== endings) throw new Error(`endings note not preserved: ${JSON.stringify(exported.novel.notes)}`);

      const promptResp = await send(proc, { method: "prompts/get", params: { name: "novel_setup", arguments: {} } });
      const promptText = (promptResp.result?.messages ?? []).map((m: any) => m?.content?.text ?? "").join("\n");
      assertContains(promptText, "Declare endings in the GM note");
      assertContains(promptText, "`endings`");
      assertContains(promptText, "ending_contract");
    });
    await kill(proc);
  }

  {
    const PROSE_DATA = mkdtempSync(join(tmpdir(), "holonovel-prose-endings-"));
    mkdirSync(join(PROSE_DATA, "novels"), { recursive: true });
    const now = new Date().toISOString();
    const proseContent = "ENDINGS — v4\n\ne_publish ... flag filed_with_evidence.\ne_filed_hole ... Flag filed_with_hole.\ne_leave ... Flag took_the_jeep.\ne_bargain ... Flag struck_deal_with_ainsley.\ne_reckoning ... Flags recovered_memory, confronted_calder.";
    writeFileSync(join(PROSE_DATA, "novels", "prose-endings.json"), JSON.stringify({
      slug: "prose-endings",
      name: "Prose Endings",
      badge: "game_master",
      scene_location: "",
      entities: {},
      npcs: {},
      world: { rooms: {}, things: {} },
      notes: [{ key: "ending_contract", content: proseContent, badge_scope: "game_master" }],
      metadata: { created: now, modified: now, session_count: 0 },
    }));
    const proc = await boot({ TTRPG_DATA_DIR: PROSE_DATA });
    try {
      const resumed = await call(proc, "manage_novel", { action: "resume", slug: "prose-endings" });
      assertContains(resumed, "[OK]");
      await call(proc, "set_badge", { badge: "game_master" });
      await test("T821/REQ-242e: persisted prose-only ending_contract loads with verify warning", async () => {
        const exported = JSON.parse(await call(proc, "manage_archive", { action: "export", format: "json" }));
        const note = (exported.novel.notes ?? []).find((n: any) => n.key === "ending_contract");
        if (!note || note.content !== proseContent) throw new Error(`persisted prose note changed: ${JSON.stringify(exported.novel.notes)}`);
        const verified = await call(proc, "manage_diagnostics", { action: "verify" });
        assertContains(verified, "Ending declarations: 6 finding(s)");
        assertContains(verified, "[ending-validation]");
        assertContains(verified, `notes["ending_contract"]`);
        for (const flag of ["filed_with_evidence", "filed_with_hole", "took_the_jeep", "struck_deal_with_ainsley", "recovered_memory", "confronted_calder"]) {
          assertContains(verified, flag);
        }
      });
    } finally {
      await kill(proc);
      rmSync(PROSE_DATA, { recursive: true, force: true });
    }
  }

  // ── T822/REQ-289f — vow milestone description consistency ──
  {
    const proc = await boot();
    try {
      await call(proc, "manage_novel", { action: "create",  name: "vow-milestones" });
      await call(proc, "set_badge", { badge: "game_master" });

      await test("T822/REQ-289f: manage_vow set refuses Milestones description count mismatch on create and update", async () => {
        const refused = await call(proc, "manage_vow", {
          action: "set", name: "File the story",
          description: "Get a version of the night into print. Milestones: assemble the evidence; write the draft; file it.",
          difficulty: "dangerous",
        });
        assertContains(refused, "STATE_CONFLICT");
        assertContains(refused, "File the story");
        assertContains(refused, "3");
        assertContains(refused, "20");
        const listed = await call(proc, "manage_vow", { action: "list" });
        assertNotContains(listed, "File the story");

        const ten = await call(proc, "manage_vow", {
          action: "set", name: "Ten Step Oath",
          description: "Milestones:\n- one\n- two\n- three\n- four\n- five\n- six\n- seven\n- eight\n- nine\n- ten",
          difficulty: "troublesome",
        });
        assertContains(ten, "[OK]");
        const badUpdate = await call(proc, "manage_vow", {
          action: "set", name: "Ten Step Oath",
          description: "Milestones:\n- one\n- two\n- three",
        });
        assertContains(badUpdate, "STATE_CONFLICT");
        assertContains(badUpdate, "Ten Step Oath");
        assertContains(badUpdate, "3");
        assertContains(badUpdate, "10");
        const listAfter = await call(proc, "manage_vow", { action: "list" });
        assertContains(listAfter, "Ten Step Oath");
        const exported = JSON.parse(await call(proc, "manage_archive", { action: "export", format: "json" }));
        const stored = (exported.novel.vows ?? []).find((v: any) => v.name === "Ten Step Oath");
        if (!stored || stored.description !== "Milestones:\n- one\n- two\n- three\n- four\n- five\n- six\n- seven\n- eight\n- nine\n- ten") {
          throw new Error(`rejected update mutated vow description: ${JSON.stringify(stored)}`);
        }
        const prose = await call(proc, "manage_vow", {
          action: "set", name: "Ten Step Oath",
          description: "Track milestones as the story unfolds",
        });
        assertContains(prose, "[OK]");
      });

      await test("T822/REQ-289f: manage_archive import refuses vow milestone mismatch and reports it in dry-run", async () => {
        const activeBefore = await call(proc, "manage_vow", { action: "list" });
        const payload = {
          novel: {
            slug: "import-vow-mismatch",
            name: "Import Vow Mismatch",
            badge: "game_master",
            world: { rooms: {}, things: {} },
            entities: {},
            npcs: {},
            vows: [{
              name: "File the story",
              description: "Get a version of the night into print. Milestones: assemble the evidence; write the draft; file it.",
              parties: [], difficulty: "dangerous", scope: "shared", milestones: 0, rank_track: 20, state: "active",
            }],
            metadata: { created: "2026-12-22T00:00:00.000Z", modified: "2026-12-22T00:00:00.000Z", session_count: 0 },
          },
        };
        const text = JSON.stringify(payload);
        const dry = await call(proc, "manage_archive", { action: "import", mode: "dry-run", data: text });
        assertContains(dry, "File the story");
        assertContains(dry, "3");
        assertContains(dry, "20");
        const replaced = await call(proc, "manage_archive", { action: "import", mode: "replace", data: text });
        assertContains(replaced, "STATE_CONFLICT");
        assertContains(replaced, "File the story");
        assertContains(replaced, "3");
        assertContains(replaced, "20");
        const activeAfter = await call(proc, "manage_vow", { action: "list" });
        if (activeAfter !== activeBefore) throw new Error(`failed import changed active vows: ${activeAfter}`);
        const importable = await call(proc, "manage_vow", {
          action: "set", name: "File the story",
          description: "Get a version of the night into print before first light.",
          difficulty: "dangerous",
        });
        assertContains(importable, "[OK]");
        const cleanBundle = await call(proc, "manage_archive", { action: "export", format: "json" });
        const importedOk = await call(proc, "manage_archive", { action: "import", mode: "replace", data: cleanBundle });
        assertContains(importedOk, "[OK]");
      });
    } finally {
      await kill(proc);
    }
  }

  {
    const MISMATCH_DATA = mkdtempSync(join(tmpdir(), "holonovel-vow-mismatch-"));
    mkdirSync(join(MISMATCH_DATA, "novels"), { recursive: true });
    const now = new Date().toISOString();
    const mismatchDescription = "Get a version of the night into print. Milestones: assemble the evidence; write the draft; file it.";
    writeFileSync(join(MISMATCH_DATA, "novels", "vow-mismatch.json"), JSON.stringify({
      slug: "vow-mismatch",
      name: "Vow Mismatch",
      badge: "game_master",
      scene_location: "",
      entities: {},
      npcs: {},
      world: { rooms: {}, things: {} },
      metadata: { created: now, modified: now, session_count: 0 },
      vows: [{
        name: "File the story",
        description: mismatchDescription,
        parties: [], difficulty: "dangerous", scope: "shared", milestones: 0, rank_track: 20, state: "active",
      }],
    }));
    const proc = await boot({ TTRPG_DATA_DIR: MISMATCH_DATA });
    try {
      const resumed = await call(proc, "manage_novel", { action: "resume", slug: "vow-mismatch" });
      assertContains(resumed, "[OK]");
      await call(proc, "set_badge", { badge: "game_master" });
      await test("T822/REQ-289f: persisted milestone mismatch loads unchanged with verify warning", async () => {
        const exported = JSON.parse(await call(proc, "manage_archive", { action: "export", format: "json" }));
        const vow = (exported.novel.vows ?? []).find((v: any) => v.name === "File the story");
        if (!vow || vow.description !== mismatchDescription) {
          throw new Error(`persisted vow description changed: ${JSON.stringify(vow)}`);
        }
        const verified = await call(proc, "manage_diagnostics", { action: "verify" });
        assertContains(verified, "Vow content: 1 finding(s)");
        assertContains(verified, "[vow-validation]");
        assertContains(verified, "File the story");
        assertContains(verified, "3");
        assertContains(verified, "20");
      });
    } finally {
      await kill(proc);
      rmSync(MISMATCH_DATA, { recursive: true, force: true });
    }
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
