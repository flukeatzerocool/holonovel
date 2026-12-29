#!/usr/bin/env node
// Novel persistence and transport conformance harness (§5.9 — REQ-089/093/095/ [gate]
// 096/097/238/240/256/257/258, plus REQ-065 hydration keying and REQ-088
// startup auto-load). Exercises the Appendix F tests T31, T74, T78, T99,
// T100, T101, T108, T159, T160, T276, T278, T281, T315, T316, T317 against a live
// server: lifecycle, switching, rename, listing, metadata, interchange
// round-trip, backup rotation, clone, hydration keying, and health reporting.

import { spawn, ChildProcess } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, existsSync, readFileSync, readdirSync, statSync, utimesSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { installHarnessGuard, harnessComplete } from "./lib/harness-guard.js";
import { resourceReader } from "./lib/jsonrpc.js";
import { reconcileUserData } from "../src/core/state.js";
import { DATA_FORMAT } from "../src/generated/contract-fingerprints.js";
installHarnessGuard();

const SERVER_SCRIPT = join(import.meta.dirname!, "..", "src", "index.ts");
const DATA_DIR = mkdtempSync(join(tmpdir(), "holonovel-persistence-test-"));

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
  if (hay.toLowerCase().includes(needle.toLowerCase())) throw new Error(`expected NOT to contain "${needle}"`);
}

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
  await send(proc, { method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "persistence-test", version: "1.0.0" } } });
  proc.stdin!.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
  await new Promise((r) => setTimeout(r, 250));
  return proc;
}
async function call(proc: ChildProcess, name: string, args: Record<string, unknown> = {}): Promise<string> {
  const resp = await send(proc, { method: "tools/call", params: { name, arguments: args } });
  if (resp.error) throw new Error(`RPC error: ${JSON.stringify(resp.error)}`);
  const content = resp.result?.content ?? [];
  return content.map((c: any) => (c?.text ?? "")).join("\n");
}
async function promptText(proc: ChildProcess, name: string): Promise<string> {
  const resp = await send(proc, { method: "prompts/get", params: { name, arguments: {} } });
  if (resp.error) throw new Error(`RPC error: ${JSON.stringify(resp.error)}`);
  const messages = resp.result?.messages ?? [];
  return messages.map((m: any) => (m?.content?.text ?? "")).join("\n");
}
function kill(proc: ChildProcess): Promise<void> {
  return new Promise((resolve) => { proc.on("exit", () => resolve()); proc.kill(); });
}
const readResource = resourceReader(send);

async function main() {
  console.log("=== Novel persistence / transport conformance (§5.9) ===\n");

  {
    const proc = await boot();
    await call(proc, "manage_novel", { action: "create",  name: "first", description: "A first novel." });
    await call(proc, "set_badge", { badge: "game_master" });

    await test("T74: create_novel surfaces novel_setup as the recommended next step", async () => {
      const resp = await call(proc, "manage_novel", { action: "create",  name: "extra", description: "setup check" });
      assertContains(resp, "novel_setup");
      await call(proc, "manage_novel", { action: "switch",  slug: "first" });
    });

    await test("T316/T257: list_novels lists created Novels", async () => {
      const list = await call(proc, "manage_novel", { action: "list" });
      assertContains(list, "first");
    });

    await test("T317/T258: novel_info returns metadata", async () => {
      const info = await call(proc, "manage_novel", { action: "info" });
      assertContains(info, "first");
      assertContains(info, "A first novel.");
    });

    await test("T315/T256: rename_novel changes slug and persists", async () => {
      await call(proc, "manage_novel", { action: "rename",  new_slug: "renamed" });
      const info = await call(proc, "manage_novel", { action: "info" });
      assertContains(info, "renamed");
    });

    await test("T278/T240: clone_novel creates an independent copy", async () => {
      await call(proc, "manage_world", { action: "create_thing",  name: "sword", description: "A sharp blade." });
      await call(proc, "resolve_mechanic", { action: "fate_point",  op: "spend",  entity_id: "pc_1",  amount: 1 });
      const npcCreate = await call(proc, "manage_npc", { action: "create", name: "Clonekeeper", mind: { directive: "Guard the fork's secret.", auto_play: true } });
      const npcId = npcCreate.match(/\((\w+)\)/)?.[1];
      await call(proc, "manage_archive", { action: "clone",  source_slug: "renamed", new_name: "fork" });
      const list = await call(proc, "manage_novel", { action: "list" });
      assertContains(list, "fork");
      assertContains(list, "renamed");
      await call(proc, "manage_novel", { action: "switch",  slug: "fork" });
      const forkFate = JSON.parse(await call(proc, "resolve_mechanic", { action: "fate_point",  op: "list" }));
      const forkPc1 = forkFate.find((f: any) => f.entity_id === "pc_1");
      if (!forkPc1 || forkPc1.fate_points !== 2) throw new Error(`clone dropped base-capability state: ${JSON.stringify(forkFate)}`);
      if (npcId) {
        const forkNpc = await call(proc, "manage_npc", { action: "get", npc_id: npcId });
        assertContains(forkNpc, "mind");
        assertContains(forkNpc, "Guard the fork's secret.");
      }
      // REQ-240a / §7.7.0a — the clone carries the registry's clone surfaces.
      const forkNovel = JSON.parse(readFileSync(join(DATA_DIR, "novels", "fork.json"), "utf8"));
      for (const key of ["world", "npcs", "gm_context", "social_cast", "combat"]) {
        if (!(key in forkNovel)) throw new Error(`clone is missing ${key}`);
      }
      await call(proc, "manage_novel", { action: "switch",  slug: "renamed" });
    });

    await test("T696/REQ-589: ruling ledger survives export and clone", async () => {
      await call(proc, "manage_synthesis", { action: "run" });
      const rec = JSON.parse(await call(proc, "manage_synthesis", { action: "record_ruling", query: "Is the gate locked?", ruling: "Yes, the gate is locked.", module: "voice_examples" }));
      if (rec.id !== "ruling_1") throw new Error(`expected ruling_1, got ${rec.id}`);
      const exported = JSON.parse(await call(proc, "manage_archive", { action: "export", format: "json" }));
      if ((exported.novel?.ruling_ledger ?? []).length !== 1) throw new Error("export dropped the ruling ledger");
      await call(proc, "manage_archive", { action: "clone", source_slug: "renamed", new_name: "ledger-fork" });
      await call(proc, "manage_novel", { action: "switch", slug: "ledger-fork" });
      const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      if (health.ruling_ledger_count !== 1) throw new Error(`clone dropped the ruling ledger: ${health.ruling_ledger_count}`);
      await call(proc, "manage_novel", { action: "switch", slug: "renamed" });
    });

    await test("T315/T278: rename and clone onto an existing slug return [STATE_CONFLICT]", async () => {
      // rename active "renamed" onto existing "fork" must refuse (REQ-256).
      const renameConflict = await call(proc, "manage_novel", { action: "rename",  new_slug: "fork" });
      assertContains(renameConflict, "[STATE_CONFLICT]");
      const info = JSON.parse(await call(proc, "manage_novel", { action: "info" }));
      if (info.slug !== "renamed") throw new Error(`rename conflict altered active slug: ${info.slug}`);
      // clone "renamed" onto existing "fork" must refuse (REQ-240).
      const cloneConflict = await call(proc, "manage_archive", { action: "clone",  source_slug: "renamed", new_name: "fork" });
      assertContains(cloneConflict, "[STATE_CONFLICT]");
      const still = await call(proc, "manage_novel", { action: "info",  slug: "fork" });
      assertContains(still, "fork");
    });

    await test("T100/T281: export produces a valid interchange manifest; import validates", async () => {
      const exported = await call(proc, "manage_archive", { action: "export",  format: "json" });
      const parsed = JSON.parse(exported); // must be parseable JSON
      assertContains(exported, "\"slug\"");
      assertContains(exported, "\"name\"");
      // REQ-096n / §7.7.0a — a full export carries story state and excludes
      // per-role undo history. Red until the export stops serializing them.
      for (const key of ["undo_stacks", "redo_stacks"]) {
        if (key in parsed.novel) throw new Error(`export carries ${key}`);
      }
      for (const key of ["world", "npcs", "gm_context", "social_cast", "combat"]) {
        if (!(key in parsed.novel)) throw new Error(`export is missing ${key}`);
      }
      // Appendix Q envelope: format_version (integer) + manifest object.
      assertContains(exported, "\"format_version\"");
      assertContains(exported, "\"manifest\"");
      assertContains(exported, "\"novel\"");
      const dryrun = await call(proc, "manage_archive", { action: "import",  data: exported, mode: "dry-run" });
      assertContains(dryrun, "valid manifest");
    });

    await test("T691/REQ-096g/j: integrity envelope present and legacy bundle warns", async () => {
      const exported = await call(proc, "manage_archive", { action: "export",  format: "json" });
      const bundle = JSON.parse(exported);
      assertContains(exported, "\"integrity\"");
      for (const field of ["payload_hash", "state_hash", "audit_hash"]) {
        if (typeof bundle.integrity?.[field] !== "string") throw new Error(`T691 integrity missing ${field}`);
      }
      if (bundle.integrity.algorithm !== "sha256") throw new Error("T691 integrity algorithm is not sha256");
      const verify = await call(proc, "manage_diagnostics", { action: "verify" });
      const liveHash = verify.match(/live state hash: ([0-9a-f]+)/)?.[1];
      if (!liveHash) throw new Error(`T691 could not read the live state hash: ${verify.slice(0, 200)}`);
      if (bundle.integrity.state_hash !== liveHash) {
        throw new Error(`T691 integrity.state_hash ${bundle.integrity.state_hash} does not equal the live state hash ${liveHash}`);
      }
      const clean = await call(proc, "manage_archive", { action: "import",  data: exported, mode: "dry-run" });
      assertNotContains(clean, "[integrity-mismatch]");
      const legacy = JSON.parse(exported);
      delete legacy.integrity;
      const legacyRes = await call(proc, "manage_archive", { action: "import",  data: JSON.stringify(legacy), mode: "dry-run" });
      assertContains(legacyRes, "[integrity-absent]");
    });

    await test("T100: replace-import round-trip restores world and entities", async () => {
      // Populate a novel with world model + NPC + countdown + lore.
      await call(proc, "manage_world", { action: "create_room",  name: "throne room", description: "A grand hall." });
      await call(proc, "manage_world", { action: "create_thing",  name: "throne", description: "An ornate seat." });
      await call(proc, "manage_world", { action: "create_room",  name: "antechamber", description: "A narrow way." });
      await call(proc, "manage_world", { action: "create_exit",  direction: "north", room_a: "throne room", room_b: "antechamber" });
      await call(proc, "manage_npc", { action: "create",  name: "Chancellor", description: "A wary official.", disposition: "neutral" });
      await call(proc, "manage_countdown", { action: "set",  name: "court adjourns", ticks: 5, type: "narrative", scope: "throne room" });
      await call(proc, "manage_lore", { action: "set",  key: "the_crown", content: "The crown is a forgery.", triggers: ["the_crown"] });

      const before = JSON.parse(await call(proc, "manage_archive", { action: "export",  format: "json" }));
      const roomsBefore = Object.keys(before.novel.world.rooms).sort();
      const thingsBefore = Object.keys(before.novel.world.things).sort();
      const exitsBefore = before.novel.world.rooms["throne room"].exits;
      const npcsBefore = Object.keys(before.novel.npcs).sort();
      const loreBefore = Object.keys(before.novel.lore).sort();
      const countdownsBefore = Object.keys(before.novel.countdowns).sort();
      assertContains(roomsBefore.join(","), "throne room");
      assertContains(thingsBefore.join(","), "throne");
      if (!exitsBefore || Object.keys(exitsBefore).length === 0) {
        throw new Error("export dropped room exits");
      }

      // Replace-import the export back and re-export — tiers must survive.
      await call(proc, "manage_archive", { action: "import",  data: JSON.stringify(before), mode: "replace" });
      const after = JSON.parse(await call(proc, "manage_archive", { action: "export",  format: "json" }));
      if (JSON.stringify(Object.keys(after.novel.world.rooms).sort()) !== JSON.stringify(roomsBefore)) {
        throw new Error(`round-trip rooms mismatch: before=${roomsBefore} after=${Object.keys(after.novel.world.rooms).sort()}`);
      }
      if (JSON.stringify(Object.keys(after.novel.world.things).sort()) !== JSON.stringify(thingsBefore)) {
        throw new Error("round-trip things mismatch");
      }
      const exitsAfter = after.novel.world.rooms["throne room"].exits;
      if (JSON.stringify(exitsAfter) !== JSON.stringify(exitsBefore)) {
        throw new Error(`round-trip exits mismatch: before=${JSON.stringify(exitsBefore)} after=${JSON.stringify(exitsAfter)}`);
      }
      if (JSON.stringify(Object.keys(after.novel.npcs).sort()) !== JSON.stringify(npcsBefore)) {
        throw new Error("round-trip npcs mismatch");
      }
      if (JSON.stringify(Object.keys(after.novel.lore).sort()) !== JSON.stringify(loreBefore)) {
        throw new Error("round-trip lore mismatch");
      }
      if (JSON.stringify(Object.keys(after.novel.countdowns).sort()) !== JSON.stringify(countdownsBefore)) {
        throw new Error("round-trip countdowns mismatch");
      }
    });

    await test("T694/REQ-096j: full-scope round-trip preserves state_hash", async () => {
      const before = JSON.parse(await call(proc, "manage_archive", { action: "export",  format: "json" }));
      await call(proc, "manage_archive", { action: "import",  data: JSON.stringify(before), mode: "replace" });
      const after = JSON.parse(await call(proc, "manage_archive", { action: "export",  format: "json" }));
      if (before.integrity.state_hash !== after.integrity.state_hash) {
        throw new Error(`T694 state_hash drifted across round-trip: ${before.integrity.state_hash} -> ${after.integrity.state_hash}`);
      }
      if (before.integrity.payload_hash === after.integrity.payload_hash) {
        throw new Error("T694 payload_hash did not change even though import appends audit entries");
      }
    });

    await test("T733/REQ-615: Novel provenance round-trips, leaves state_hash alone, and refuses tamper", async () => {
      const setRes = await call(proc, "manage_novel", { action: "provenance", creator: "Ada Example", attribution: "Played at Table One", license: "CC BY 4.0" });
      assertContains(setRes, "Ada Example");
      const info = JSON.parse(await call(proc, "manage_novel", { action: "info" }));
      if (info.provenance?.creator !== "Ada Example" || info.provenance?.license !== "CC BY 4.0") {
        throw new Error(`info did not report provenance: ${JSON.stringify(info.provenance)}`);
      }
      const before = JSON.parse(await call(proc, "manage_archive", { action: "export", format: "json" }));
      await call(proc, "manage_novel", { action: "create", name: "provenance-target" });
      await call(proc, "manage_archive", { action: "import", data: JSON.stringify(before), mode: "replace" });
      const roundtripInfo = JSON.parse(await call(proc, "manage_novel", { action: "info" }));
      if (roundtripInfo.provenance?.creator !== "Ada Example" || roundtripInfo.provenance?.attribution !== "Played at Table One") {
        throw new Error(`round-trip lost provenance: ${JSON.stringify(roundtripInfo.provenance)}`);
      }
      const after = JSON.parse(await call(proc, "manage_archive", { action: "export", format: "json" }));
      if (before.integrity.state_hash !== after.integrity.state_hash) {
        throw new Error("provenance changed the canonical state hash");
      }
      const tampered = JSON.parse(JSON.stringify(before));
      tampered.novel.metadata.provenance.creator = "Mallory";
      const refused = await call(proc, "manage_archive", { action: "import", data: JSON.stringify(tampered), mode: "replace", strict: true });
      assertContains(refused, "[STATE_CONFLICT]");
      const still = JSON.parse(await call(proc, "manage_novel", { action: "info" }));
      if (still.provenance?.creator !== "Ada Example") throw new Error("tampered import mutated state");
      await call(proc, "manage_novel", { action: "switch", slug: "renamed" });
    });

    await test("T100/REQ-096j: replace-import into a fresh Novel preserves event log and perceptions", async () => {
      await call(proc, "manage_belief", { action: "perception_record", entity_id: "pc_1", perception_entity_id: "pc_1", perception_summary: "saw the gate", perception_kind: "observation" });
      await call(proc, "manage_diagnostics", { action: "event", text: "player says hello", source: "player" });
      const before = JSON.parse(await call(proc, "manage_archive", { action: "export", format: "json" }));
      const beforePerception = (before.novel.perception_ledger ?? []).length;
      const beforeEvents = (before.novel.event_log ?? []).length;
      if (beforePerception < 1 || beforeEvents < 1) throw new Error("fixture did not populate event/perception state");
      if (!(before.manifest.property_groups_present ?? []).includes("perception_ledger")) throw new Error("manifest did not list perception_ledger");
      const rh = before.manifest.ruleset_hash;
      if (rh !== null && !/^[0-9a-f]{64}$/.test(rh)) throw new Error(`ruleset_hash is not a SHA-256: ${rh}`);
      await call(proc, "manage_novel", { action: "create", name: "restore-target" });
      await call(proc, "manage_archive", { action: "import", data: JSON.stringify(before), mode: "replace" });
      const after = JSON.parse(await call(proc, "manage_archive", { action: "export", format: "json" }));
      if ((after.novel.perception_ledger ?? []).length !== beforePerception) throw new Error("replace-import dropped perceptions");
      if ((after.novel.event_log ?? []).length !== beforeEvents) throw new Error("replace-import dropped the event log");
      await call(proc, "manage_novel", { action: "switch", slug: "renamed" });
    });

    await test("T240/REQ-240a: clone preserves campaign memory and compression state", async () => {
      await call(proc, "manage_npc", { action: "create", name: "Memorykeeper" });
      await call(proc, "manage_scene", { action: "set", description: "A memory scene." });
      const before = JSON.parse(await call(proc, "manage_archive", { action: "export", format: "json" }));
      if ((before.novel.campaign_memory ?? []).length < 1) throw new Error("campaign memory fixture empty");
      await call(proc, "manage_archive", { action: "clone", source_slug: "renamed", new_name: "memory-fork" });
      await call(proc, "manage_novel", { action: "switch", slug: "memory-fork" });
      const clone = JSON.parse(await call(proc, "manage_archive", { action: "export", format: "json" }));
      if ((clone.novel.campaign_memory ?? []).length !== (before.novel.campaign_memory ?? []).length) throw new Error("clone dropped campaign memory");
      if (!clone.novel.compression_ladder) throw new Error("clone dropped the compression ladder");
      await call(proc, "manage_novel", { action: "switch", slug: "renamed" });
    });

    await test("T693/REQ-096b: player scope omits GM-only tiers and imports safely", async () => {
      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_novel", { action: "create",  name: "player bundle" });
      await call(proc, "manage_lore", { action: "set",  key: "gm-secret", content: "the butler did it", badge_scope: "game_master" });
      await call(proc, "manage_lore", { action: "set",  key: "shared-fact", content: "the town is walled", badge_scope: "shared", visibility: "shared" });
      await call(proc, "manage_note", { action: "set",  key: "gm-note", content: "hidden plan" });
      await call(proc, "manage_npc", { action: "create",  name: "Spymaster", mind: { private_journal: ["secret thought"] } });
      const playerBundle = JSON.parse(await call(proc, "manage_archive", { action: "export",  format: "json", scope: "player" }));
      const pn = playerBundle.novel;
      for (const key of ["audit_log", "audit_archive", "gm_context", "secrets", "narrative_directive", "generated_adventure"]) {
        if (key in pn) throw new Error(`T693 player scope leaked tier '${key}'`);
      }
      if (pn.lore?.["gm-secret"]) throw new Error("T693 player scope leaked GM-only lore");
      if (!pn.lore?.["shared-fact"]) throw new Error("T693 player scope dropped shared lore");
      if ((pn.notes ?? []).some((n: any) => n.badge_scope === "game_master")) throw new Error("T693 player scope leaked a GM-only note");
      for (const npc of Object.values(pn.npcs ?? {}) as any[]) {
        if (npc?.mind) throw new Error("T693 player scope leaked an NPC mind");
      }
      const merged = await call(proc, "manage_archive", { action: "import",  data: JSON.stringify(playerBundle), mode: "merge" });
      assertContains(merged, "imported");
      const replaced = await call(proc, "manage_archive", { action: "import",  data: JSON.stringify(playerBundle), mode: "replace" });
      assertContains(replaced, "[player-scope-import]");
      const strictReplace = await call(proc, "manage_archive", { action: "import",  data: JSON.stringify(playerBundle), mode: "replace", strict: true });
      assertContains(strictReplace, "[STATE_CONFLICT]");
      await call(proc, "manage_novel", { action: "switch",  slug: "renamed" });
    });

    await test("T78/T99: metadata in spec_health lists Novels", async () => {
      const health = await call(proc, "manage_diagnostics", { action: "health" });
      assertContains(health, "novel");
    });

    await test("T101/T160: spec_health reports novel health", async () => {
      const health = await call(proc, "manage_diagnostics", { action: "health" });
      assertContains(health, "health");
    });

    await test("T98: switch_novel activates another Novel", async () => {
      await call(proc, "manage_novel", { action: "create",  name: "second" });
      await call(proc, "manage_novel", { action: "switch",  slug: "second" });
      const info = await call(proc, "manage_novel", { action: "info" });
      assertContains(info, "second");
    });

    await test("T276/T238: mutations persist and backup rotation does not corrupt state", async () => {
      for (let i = 0; i < 5; i++) await call(proc, "manage_note", { action: "set",  key: `note-${i}`, content: `content ${i}` });
      const list = await call(proc, "manage_note", { action: "list" });
      assertContains(list, "note-4");
    });

    await test("T158/REQ-140: end_novel confirmation dispatch removes the Novel", async () => {
      await call(proc, "manage_novel", { action: "create",  name: "dispatch-me" });
      const confirm = await call(proc, "manage_novel", { action: "end" });
      assertContains(confirm, "[NEED_INPUT]");
      await call(proc, "respond_decision", { decision: "end_novel", option: "yes" });
      // After disposal, resume of the removed slug is a STATE_CONFLICT.
      const resume = await call(proc, "manage_novel", { action: "resume",  slug: "dispatch-me" });
      assertContains(resume, "[STATE_CONFLICT]");
      // Restore a working novel for subsequent tests.
      await call(proc, "manage_novel", { action: "create",  name: "restore-novel" });
    });

    await test("T158/REQ-140: the disposal is recorded in the audit log before the file moves", async () => {
      await call(proc, "manage_novel", { action: "create",  name: "audited-end" });
      const info = JSON.parse(await call(proc, "manage_novel", { action: "info" }));
      const slug = info.slug;
      let errBuf = "";
      const onErr = (d: Buffer) => { errBuf += d.toString(); };
      proc.stderr!.on("data", onErr);
      await call(proc, "manage_novel", { action: "end" });
      await call(proc, "respond_decision", { decision: "end_novel", option: "yes" });
      proc.stderr!.off("data", onErr);
      // Restore an active Novel before asserting, so a red assertion cannot
      // strand the later tests without one.
      await call(proc, "manage_novel", { action: "create",  name: "restore-novel-2" });
      // The trashed primary carries the record; `.bak.N` copies hold the
      // previous save and must not be selected.
      const trashDir = join(DATA_DIR, ".trash");
      const entry = readdirSync(trashDir).filter((f) =>
        f.startsWith(`${slug}-`) && f.endsWith(".json") && !f.includes(".bak") && !f.startsWith("archived-"))[0];
      if (!entry) throw new Error(`no trashed primary for ${slug} in ${readdirSync(trashDir).join(", ")}`);
      const payload = JSON.parse(readFileSync(join(trashDir, entry), "utf-8"));
      const last = payload.audit_log[payload.audit_log.length - 1];
      if (last?.tool !== "end_novel") throw new Error(`last audit entry is ${JSON.stringify(last)}`);
      if (last.security_event !== true) throw new Error("disposal entry is not marked as a security event");
      if (!errBuf.includes(entry)) throw new Error(`stderr did not name the trash path: ${errBuf.slice(-300)}`);
    });

    await test("T318/REQ-259: update_novel_description sets, surfaces, and clears", async () => {
      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_novel", { action: "description",  description: "A new premise." });
      const info = JSON.parse(await call(proc, "manage_novel", { action: "info" }));
      if (info.description !== "A new premise.") throw new Error(`desc not set: ${info.description}`);
      await call(proc, "manage_novel", { action: "description",  description: "" });
      const info2 = JSON.parse(await call(proc, "manage_novel", { action: "info" }));
      if (info2.description !== "") throw new Error("empty string did not clear description");
    });

    await test("T339/REQ-294: genre declaration surfaces in novel_info and spec_health", async () => {
      await call(proc, "manage_novel", { action: "create",  name: "genre-novel" });
      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_novel", { action: "genre",  genre: "noir" });
      const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      if (health.active_genre !== "noir") throw new Error(`active_genre missing: ${health.active_genre}`);
      const info = JSON.parse(await call(proc, "manage_novel", { action: "info" }));
      if (info.genre !== "noir") throw new Error(`genre not in novel_info: ${info.genre}`);
      await call(proc, "manage_novel", { action: "genre",  genre: "gothic_horror" });
      const gothic = JSON.parse(await call(proc, "manage_novel", { action: "info" }));
      if (gothic.genre !== "gothic_horror") throw new Error(`gothic_horror is not a canonical genre: ${gothic.genre}`);
      const bad = await call(proc, "manage_novel", { action: "genre",  genre: "invalid_genre" });
      assertContains(bad, "[INVALID_INPUT]");
    });

    await test("T122/REQ-117: ended Novel moves to trash and is unresumable", async () => {
      await call(proc, "manage_novel", { action: "create",  name: "trash-me" });
      await call(proc, "manage_novel", { action: "end" });
      await call(proc, "respond_decision", { decision: "end_novel", option: "yes" });
      const resume = await call(proc, "manage_novel", { action: "resume",  slug: "trash-me" });
      assertContains(resume, "[STATE_CONFLICT]");
      await call(proc, "manage_novel", { action: "create",  name: "restore-novel" });
    });

    await test("T381/REQ-334: archive/unarchive Novel lifecycle", async () => {
      await call(proc, "manage_novel", { action: "create",  name: "archive-me" });
      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_world", { action: "create_room",  name: "archived-room", description: "d" });
      await call(proc, "resolve_mechanic", { action: "fate_point",  op: "spend",  entity_id: "pc_1",  amount: 1 });
      const npcCreate = await call(proc, "manage_npc", { action: "create", name: "Archivist", mind: { directive: "Keep the archive sealed." } });
      const npcId = npcCreate.match(/\((\w+)\)/)?.[1];
      // REQ-334a — archiving the active Novel is refused; the caller must switch.
      const refused = await call(proc, "manage_archive", { action: "archive",  slug: "archive-me" });
      assertContains(refused, "[STATE_CONFLICT]");
      await call(proc, "manage_novel", { action: "switch",  slug: "restore-novel" });
      await call(proc, "manage_archive", { action: "archive",  slug: "archive-me" });
      const active = await call(proc, "manage_novel", { action: "list" });
      if (active.includes("archive-me")) throw new Error("archived novel still listed as active");
      const archived = await call(proc, "manage_novel", { action: "list",  filter: "archived" });
      assertContains(archived, "archive-me");
      const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      if (!JSON.stringify(health.archived_novels).includes("archive-me")) throw new Error("archived_novels missing");
      const resume = await call(proc, "manage_novel", { action: "resume",  slug: "archive-me" });
      assertContains(resume, "[STATE_CONFLICT]");
      await call(proc, "manage_archive", { action: "unarchive",  slug: "archive-me" });
      const info = JSON.parse(await call(proc, "manage_novel", { action: "info" }));
      if (info.slug !== "archive-me") throw new Error("unarchive did not restore active novel");
      const fateAfter = JSON.parse(await call(proc, "resolve_mechanic", { action: "fate_point",  op: "list" }));
      const pc1 = fateAfter.find((f: any) => f.entity_id === "pc_1");
      if (!pc1 || pc1.fate_points !== 2) throw new Error(`archive/unarchive dropped base-capability state: ${JSON.stringify(fateAfter)}`);
      if (npcId) {
        const npcAfter = await call(proc, "manage_npc", { action: "get", npc_id: npcId });
        assertContains(npcAfter, "Keep the archive sealed.");
      }
      // REQ-334b / §7.7.0a — the restore carries the archive surfaces.
      const restored = JSON.parse(readFileSync(join(DATA_DIR, "novels", "archive-me.json"), "utf8"));
      for (const key of ["world", "npcs", "gm_context", "social_cast", "combat"]) {
        if (!(key in restored)) throw new Error(`unarchive is missing ${key}`);
      }
    });

    await test("T381/REQ-334b: archiving over an existing archived slug is refused", async () => {
      await call(proc, "manage_novel", { action: "create", name: "dup-archive" });
      await call(proc, "manage_novel", { action: "switch", slug: "restore-novel" });
      await call(proc, "manage_archive", { action: "archive", slug: "dup-archive" });
      const archivedPath = join(DATA_DIR, "archive", "dup-archive.json");
      const firstCopy = readFileSync(archivedPath, "utf-8");
      // The slug is free again once archived, so a same-slug Novel can be made.
      await call(proc, "manage_novel", { action: "create", name: "dup-archive" });
      await call(proc, "manage_novel", { action: "switch", slug: "restore-novel" });
      const refused = await call(proc, "manage_archive", { action: "archive", slug: "dup-archive" });
      assertContains(refused, "[STATE_CONFLICT]");
      assertContains(refused, "rename");
      if (readFileSync(archivedPath, "utf-8") !== firstCopy) {
        throw new Error("refused archive still replaced the archived copy");
      }
      // Renaming the live Novel frees the slug; the archived copy stays intact.
      await call(proc, "manage_novel", { action: "switch", slug: "dup-archive" });
      await call(proc, "manage_novel", { action: "rename", new_slug: "dup-archive-2" });
      await call(proc, "manage_novel", { action: "switch", slug: "restore-novel" });
      const okArchive = await call(proc, "manage_archive", { action: "archive", slug: "dup-archive-2" });
      assertContains(okArchive, "[OK]");
      const archivedList = await call(proc, "manage_novel", { action: "list", filter: "archived" });
      assertContains(archivedList, "dup-archive");
      assertContains(archivedList, "dup-archive-2");
      if (readFileSync(archivedPath, "utf-8") !== firstCopy) {
        throw new Error("the original archived copy changed after the renamed Novel was archived");
      }
    });

    await kill(proc);
  }

  // ── REQ-065 hydration keying + REQ-088 startup auto-load ─────────
  {
    const dir = mkdtempSync(join(tmpdir(), "holonovel-hydration-test-"));
    mkdirSync(join(dir, "novels"), { recursive: true });
    const meta = { created: new Date().toISOString(), modified: new Date().toISOString(), session_count: 0 };

    // B — a save file whose filename diverges from its internal slug.
    writeFileSync(join(dir, "novels", "misnamed.json"), JSON.stringify({ slug: "real-slug", name: "real-slug", badge: "game_master", metadata: meta }));

    let proc = await boot({ TTRPG_DATA_DIR: dir });
    await test("B/REQ-065: hydration keys the registry by internal slug, not filename", async () => {
      const list = await call(proc, "manage_novel", { action: "list" });
      assertContains(list, "real-slug");
      const info = JSON.parse(await call(proc, "manage_novel", { action: "info",  slug: "real-slug" }));
      if (info.slug !== "real-slug") throw new Error("info by internal slug did not resolve");
      const dup = await call(proc, "manage_novel", { action: "create",  name: "Real Slug" });
      assertContains(dup, "[STATE_CONFLICT]");
      await call(proc, "manage_novel", { action: "switch",  slug: "real-slug" });
      const list2 = JSON.parse(await call(proc, "manage_novel", { action: "list" }));
      const matches = list2.filter((r: any) => r.slug === "real-slug").length;
      if (matches !== 1) throw new Error(`real-slug listed ${matches} times`);
    });
    await kill(proc);

    // T159d — a save file whose filename diverges from its internal slug is
    // auto-loadable at startup when TTRPG_NOVEL names the internal slug
    // (map-based activation, REQ-088/REQ-065).
    proc = await boot({ TTRPG_DATA_DIR: dir, TTRPG_NOVEL: "real-slug" });
    await test("T159/REQ-088: TTRPG_NOVEL activates a misnamed save by internal slug", async () => {
      const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      if (health.active_novel !== "real-slug") throw new Error(`misnamed startup novel not active: ${health.active_novel}`);
      const mutated = await call(proc, "manage_countdown", { action: "set", name: "misnamed-clock", ticks: 2 });
      if (mutated.includes("[ERROR]")) throw new Error(`mutation on a misnamed Novel failed: ${mutated.slice(0, 120)}`);
      if (!existsSync(join(dir, "novels", "misnamed.json"))) {
        throw new Error("save relocated the misnamed Novel instead of writing back to its file");
      }
    });
    await kill(proc);
    if (existsSync(join(dir, "novels", "real-slug.json"))) {
      throw new Error("map activation created a second save file instead of activating the misnamed one");
    }

    // T159a — resume an existing Novel at startup.
    writeFileSync(join(dir, "novels", "auto-slug.json"), JSON.stringify({ slug: "auto-slug", name: "auto-slug", badge: "game_master", metadata: meta }));
    proc = await boot({ TTRPG_DATA_DIR: dir, TTRPG_NOVEL: "auto-slug" });
    await test("T159/REQ-088: TTRPG_NOVEL resumes an existing Novel before any tool call", async () => {
      const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      if (health.active_novel !== "auto-slug") throw new Error(`startup novel not active: ${health.active_novel}`);
    });
    await kill(proc);

    // T159b — create a missing Novel at startup.
    proc = await boot({ TTRPG_DATA_DIR: dir, TTRPG_NOVEL: "brand-new" });
    await test("T159/REQ-088: TTRPG_NOVEL creates a missing Novel before any tool call", async () => {
      const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      if (health.active_novel !== "brand-new") throw new Error(`created startup novel not active: ${health.active_novel}`);
    });
    await kill(proc);

    // T159c — corrupt file: error to stderr + spec_health, no active Novel.
    writeFileSync(join(dir, "novels", "bad.json"), "{ not valid json ");
    await test("T159/REQ-088: corrupt TTRPG_NOVEL reports to stderr + spec_health, no active Novel", async () => {
      const p = spawn("npx", ["tsx", SERVER_SCRIPT], {
        env: { ...process.env, TTRPG_DATA_DIR: dir, TTRPG_NOVEL: "bad" },
        stdio: ["pipe", "pipe", "pipe"],
      });
      let errBuf = "";
      p.stderr!.on("data", (d: Buffer) => { errBuf += d.toString(); });
      attach(p);
      await send(p, { method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "persistence-test", version: "1.0.0" } } });
      p.stdin!.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
      await new Promise((r) => setTimeout(r, 250));
      const health = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
      if (health.active_novel !== null) throw new Error(`corrupt startup novel became active: ${health.active_novel}`);
      const corrupted = Object.keys(health.data_health?.corrupted ?? {});
      if (!corrupted.includes("bad")) throw new Error(`corrupted slug not surfaced: ${JSON.stringify(health.data_health)}`);
      if (!errBuf.toLowerCase().includes("activation failed")) throw new Error(`stderr did not report activation failure: ${errBuf}`);
      await kill(p);
    });

    rmSync(dir, { recursive: true, force: true });
  }

  // ── REQ-238/T276: rotating backup chain restore ──────────────────
  {
    const dir = mkdtempSync(join(tmpdir(), "holonovel-rotation-test-"));
    const novelsDir = join(dir, "novels");
    mkdirSync(novelsDir, { recursive: true });

    // Boot with rotation enabled, create + mutate to build the chain.
    let proc = await boot({ TTRPG_DATA_DIR: dir, TTRPG_NOVEL_BACKUP_COUNT: "3", TTRPG_NOVEL: "rot" });
    await call(proc, "set_badge", { badge: "game_master" });
    for (let i = 0; i < 12; i++) await call(proc, "manage_note", { action: "set",  key: `n${i}`, content: `c${i}` });

    await test("T276/REQ-238: rotation produces .bak.1/.bak.2/.bak.3 with descending mtimes", async () => {
      for (const idx of [1, 2, 3]) {
        if (!existsSync(join(novelsDir, `rot.json.bak.${idx}`))) throw new Error(`missing rot.json.bak.${idx}`);
      }
      const m1 = statSync(join(novelsDir, "rot.json.bak.1")).mtimeMs;
      const m2 = statSync(join(novelsDir, "rot.json.bak.2")).mtimeMs;
      const m3 = statSync(join(novelsDir, "rot.json.bak.3")).mtimeMs;
      if (!(m1 > m2 && m2 > m3)) throw new Error(`backup mtimes not descending: ${m1} ${m2} ${m3}`);
    });
    await test("F/REQ-667: spec_health.data_health.backup_inventory reports the four locations", async () => {
      const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      const inv = health.data_health?.backup_inventory;
      if (!inv || !Array.isArray(inv.locations) || inv.locations.length !== 4) {
        throw new Error(`missing/!4 backup inventory: ${JSON.stringify(inv)}`);
      }
      if (inv.locations[0].path !== novelsDir) throw new Error(`location 1 path ${inv.locations[0].path}`);
      if (inv.locations[1].path !== dir) throw new Error(`location 2 path ${inv.locations[1].path}`);
      if (inv.locations[2].path !== join(dir, "rulesets")) throw new Error(`location 3 path ${inv.locations[2].path}`);
      if (inv.locations[3].path !== join(dir, "inbox")) throw new Error(`location 4 path ${inv.locations[3].path}`);
      if (inv.locations[0].count < 3) throw new Error(`expected >=3 novel backups, got ${inv.locations[0].count}`);
      if (!inv.locations[0].names.includes("rot.json.bak.1")) throw new Error(`names missing rot.json.bak.1: ${JSON.stringify(inv.locations[0].names)}`);
      if (!inv.locations[0].oldest?.endsWith("Z") || !inv.locations[0].newest?.endsWith("Z")) {
        throw new Error(`timestamps not UTC Z: ${JSON.stringify(inv.locations[0])}`);
      }
      const total = inv.locations.reduce((n: number, l: any) => n + l.count, 0);
      if (inv.count !== total) throw new Error(`top count ${inv.count} != ${total}`);
      const bytes = inv.locations.reduce((n: number, l: any) => n + l.bytes, 0);
      if (inv.total_bytes !== bytes) throw new Error(`top bytes ${inv.total_bytes} != ${bytes}`);
    });
    await kill(proc);

    // Corrupt the primary and .bak.1 (bad checksums), leaving .bak.2 valid.
    const corruptChecksum = (p: string) => {
      const data = JSON.parse(readFileSync(p, "utf-8"));
      data._checksum = "deadbeef0000000000000000000000000000000000000000000000000000";
      writeFileSync(p, JSON.stringify(data));
    };
    corruptChecksum(join(novelsDir, "rot.json"));
    corruptChecksum(join(novelsDir, "rot.json.bak.1"));

    proc = await boot({ TTRPG_DATA_DIR: dir, TTRPG_NOVEL_BACKUP_COUNT: "3", TTRPG_NOVEL: "rot" });
    await test("T276/REQ-238: corrupt primary + .bak.1 restores from .bak.2 with audited index", async () => {
      const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      if (health.active_novel !== "rot") throw new Error(`restored startup novel not active: ${health.active_novel}`);
      // Force a save so the restored state (with its resume audit entry) lands
      // on disk, then inspect the audit log directly.
      await call(proc, "manage_note", { action: "set",  key: "after-restore", content: "ok" });
      const onDisk = JSON.parse(readFileSync(join(novelsDir, "rot.json"), "utf-8"));
      const entry = (onDisk.audit_log ?? []).find((e: any) => e.tool === "resume_novel" && e.args && e.args.includes("restored_from_backup"));
      if (!entry) throw new Error("no [restored-from-backup] audit entry");
      if (!entry.args.includes('"restored_from_backup":2')) throw new Error(`audit did not name backup index 2: ${entry.args}`);
    });

    // End the Novel: the primary and all backups must move to .trash/.
    await test("T276/REQ-238: novel end moves primary + all backups to trash", async () => {
      const confirm = await call(proc, "manage_novel", { action: "end" });
      assertContains(confirm, "[NEED_INPUT]");
      await call(proc, "respond_decision", { decision: "end_novel", option: "yes" });
      if (existsSync(join(novelsDir, "rot.json"))) throw new Error("primary not removed from novels dir");
      for (const idx of [1, 2, 3]) {
        if (existsSync(join(novelsDir, `rot.json.bak.${idx}`))) throw new Error(`backup .bak.${idx} not removed from novels dir`);
      }
      const trashDir = join(dir, ".trash");
      if (!existsSync(trashDir)) throw new Error("no .trash dir after end");
      const trashed = readdirSync(trashDir).filter((f) => f.startsWith("rot-"));
      // Primary + three backups = at least four trashed files.
      if (trashed.length < 4) throw new Error(`expected >= 4 trashed files, got ${trashed.length}: ${trashed.join(", ")}`);
    });
    await kill(proc);
    rmSync(dir, { recursive: true, force: true });
  }

  {
    // Cross-process entity-id + create_exit guard regression (P0 fixes).
    const dir = mkdtempSync(join(tmpdir(), "holonovel-reboot-ids-"));
    let proc = await boot({ TTRPG_DATA_DIR: dir });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_novel", { action: "create",  name: "reboot party" });
    const pc1 = await call(proc, "manage_character", { action: "create",  name: "Alpha" });
    const id1 = pc1.match(/character_\d+/)?.[0];
    await kill(proc);

    proc = await boot({ TTRPG_DATA_DIR: dir, TTRPG_NOVEL: "reboot-party" });
    await call(proc, "set_badge", { badge: "game_master" });
    await test("entity ids do not collide across a restart (party of 2)", async () => {
      const pc2 = await call(proc, "manage_character", { action: "create",  name: "Beta" });
      const id2 = pc2.match(/character_\d+/)?.[0];
      if (!id1 || !id2) throw new Error(`could not read entity ids: ${JSON.stringify({ id1, id2 })}`);
      if (id1 === id2) throw new Error(`entity id collision across restart: ${id1}`);
      const novel = JSON.parse(readFileSync(join(dir, "novels", "reboot-party.json"), "utf-8"));
      const names = Object.values(novel.entities ?? {}).map((e: any) => e.name);
      if (names.length !== 2) throw new Error(`expected 2 party members, got ${names.length}: ${names.join(",")}`);
    });
    await test("create_exit without direction returns [ERROR] [INVALID_INPUT], not a raw TypeError", async () => {
      await call(proc, "manage_world", { action: "create_room",  name: "A" });
      await call(proc, "manage_world", { action: "create_room",  name: "B" });
      const r = await call(proc, "manage_world", { action: "create_exit",  room_a: "A", room_b: "B" });
      assertContains(r, "[INVALID_INPUT]");
      assertNotContains(r, "toLowerCase");
      const r2 = await call(proc, "manage_world", { action: "create_exit",  room_a: "A", room_b: "B", direction: "north" });
      assertContains(r2, "[OK]");
    });
    await kill(proc);
    rmSync(dir, { recursive: true, force: true });
  }

  {
    // REQ-076b3 / REQ-075c — a Novel saved before the scene tick and NPC depth
    // metadata existed loads with defined defaults instead of undefined.
    const dir = mkdtempSync(join(tmpdir(), "holonovel-old-save-"));
    let proc = await boot({ TTRPG_DATA_DIR: dir });
    await call(proc, "set_badge", { badge: "game_master" });
    await call(proc, "manage_novel", { action: "create",  name: "old save" });
    await call(proc, "manage_npc", { action: "create",  name: "Keeper", location: "Hall" });
    await call(proc, "manage_scene", { action: "set",  location: "Hall", description: "The Hall" });
    await kill(proc);

    const file = join(dir, "novels", "old-save.json");
    const data = JSON.parse(readFileSync(file, "utf-8"));
    delete data.scene_tick;
    for (const npc of Object.values(data.npcs ?? {}) as any[]) {
      delete npc.appearance_count;
      delete npc.first_seen;
      delete npc.last_seen;
      delete npc.appearance_scenes;
      delete npc.appearance_sessions;
    }
    writeFileSync(file, JSON.stringify(data, null, 2));

    proc = await boot({ TTRPG_DATA_DIR: dir, TTRPG_NOVEL: "old-save", TTRPG_BADGE: "game_master" });
    await call(proc, "set_badge", { badge: "game_master" });
    await test("T57/REQ-076b3: a pre-scene_tick save loads at tick 0 and renders", async () => {
      const brief = await promptText(proc, "badge_briefing");
      assertContains(brief, "Scene tick:** 0");
      assertContains(brief, "Keeper");
      assertNotContains(brief, "undefined");
    });
    await test("T56/REQ-075c: a pre-metadata NPC renders without a depth marker and gains one on appearance", async () => {
      const before = await promptText(proc, "badge_briefing");
      assertNotContains(before, "[recurring]");
      await call(proc, "manage_scene", { action: "set",  location: "Hall", description: "The Hall at dusk" });
      const after = await promptText(proc, "badge_briefing");
      assertContains(after, "Keeper");
      assertNotContains(after, "undefined");
    });
    await kill(proc);
    rmSync(dir, { recursive: true, force: true });
  }

  {
    // TTRPG_NOVEL_RETENTION_DAYS — expired .trash entries are purged at startup.
    const dir = mkdtempSync(join(tmpdir(), "holonovel-retention-days-"));
    let proc = await boot({ TTRPG_DATA_DIR: dir });
    await call(proc, "manage_novel", { action: "create",  name: "expire-me" });
    await call(proc, "manage_novel", { action: "end" });
    await call(proc, "respond_decision", { decision: "end_novel", option: "yes" });
    await kill(proc);

    const trash = join(dir, ".trash");
    const files = existsSync(trash) ? readdirSync(trash).filter((f) => f.startsWith("expire-me")) : [];
    const threeDaysAgo = (Date.now() - 3 * 86400_000) / 1000;
    for (const f of files) utimesSync(join(trash, f), threeDaysAgo, threeDaysAgo);

    proc = await boot({ TTRPG_DATA_DIR: dir, TTRPG_NOVEL_RETENTION_DAYS: "1" });
    await test("T122/REQ-238: TTRPG_NOVEL_RETENTION_DAYS purges expired trash at startup", async () => {
      const remaining = existsSync(trash) ? readdirSync(trash).filter((f) => f.startsWith("expire-me")) : [];
      if (remaining.length !== 0) throw new Error(`expired trash not purged: ${remaining.join(", ")}`);
    });
    await kill(proc);
    rmSync(dir, { recursive: true, force: true });
  }

  // ── REQ-065a/b + REQ-187 — build-fingerprint drift on restart ─────
  {
    const dir = mkdtempSync(join(tmpdir(), "holonovel-drift-test-"));
    let proc = await boot({ TTRPG_DATA_DIR: dir });
    await test("T226/REQ-187: fresh start persists the fingerprint with no drift", async () => {
      const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      if (health.spec_hash_current !== true) throw new Error(`spec_hash_current should be true on a fresh start, got ${health.spec_hash_current}`);
      if ((health.build_drift ?? []).length !== 0) throw new Error(`fresh start reported drift: ${JSON.stringify(health.build_drift)}`);
      if (!existsSync(join(dir, "build-fingerprint.json"))) throw new Error("build-fingerprint.json was not written to the state dir");
    });
    await kill(proc);

    // Simulate a prior build whose stored fingerprint differs from the current
    // embedded spec and ruleset set.
    const fpPath = join(dir, "build-fingerprint.json");
    const fp = JSON.parse(readFileSync(fpPath, "utf-8"));
    fp.specHash = "0".repeat(64);
    fp.specVersion = "2000.01.01";
    fp.rulesetHash = "prior-ruleset";
    writeFileSync(fpPath, JSON.stringify(fp, null, 2) + "\n");

    proc = await boot({ TTRPG_DATA_DIR: dir });
    await test("T17/REQ-044 + T224/REQ-065: startup drift comparison reports spec, version, and ruleset drift", async () => {
      const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      if (health.spec_hash_current !== false) throw new Error("spec_hash_current should be false after drift");
      if (health.spec_hash !== "0".repeat(64)) throw new Error("spec_hash should report the stored value (REQ-187a)");
      const drift = (health.build_drift ?? []).join("\n");
      assertContains(drift, "[spec-drift]");
      assertContains(drift, "[spec-version-drift]");
      assertContains(drift, "[ruleset-drift]");
      assertContains(drift, "stored=");
      assertContains(drift, "current=");
    });
    await kill(proc);
    rmSync(dir, { recursive: true, force: true });
  }

  // ── REQ-601 — projection migration for a pre-version-2 digest ─────
  {
    const dir = mkdtempSync(join(tmpdir(), "holonovel-projection-test-"));
    mkdirSync(join(dir, "novels"), { recursive: true });
    const meta = { created: new Date().toISOString(), modified: new Date().toISOString(), session_count: 0, state_hash: "0".repeat(64) };
    writeFileSync(join(dir, "novels", "legacy-hash.json"), JSON.stringify({ slug: "legacy-hash", name: "legacy-hash", badge: "game_master", metadata: meta }));
    const proc = await boot({ TTRPG_DATA_DIR: dir, TTRPG_NOVEL: "legacy-hash" });
    await test("T712/REQ-601: a version-1 digest migrates on load", async () => {
      const verify = await call(proc, "manage_diagnostics", { action: "verify" });
      assertContains(verify, "State verification: clean");
      assertContains(verify, "projection: v3");
    });
    await test("T712/REQ-601: the next save stamps the current projection", async () => {
      await call(proc, "set_badge", { badge: "game_master" });
      const saved = JSON.parse(readFileSync(join(dir, "novels", "legacy-hash.json"), "utf-8"));
      if (saved.metadata.state_hash_projection !== 3) {
        throw new Error(`save did not stamp projection v3: ${saved.metadata.state_hash_projection}`);
      }
    });
    await kill(proc);
    rmSync(dir, { recursive: true, force: true });
  }

  // ── R4/R6: session fields and unknown top-level keys survive a restart ──
  {
    const proc = await boot({ TTRPG_SESSION_ID: "sess-r4" });
    await call(proc, "manage_novel", { action: "create", name: "field-save" });
    await call(proc, "set_badge", { badge: "game_master" });
    const payload = JSON.parse(await call(proc, "manage_archive", { action: "export", format: "json" }));
    payload.novel.active_session_id = "sess-r4";
    payload.novel.pending_vow_countdown_suggestion = { vow_name: "v", countdown_name: "c", tick_count: 3, scope: "shared" };
    payload.novel.codex_sources = [{ id: "cx-1", kind: "lore", imported_at: "2026-01-01T00:00:00.000Z", codex_modified_at: "2026-01-01T00:00:00.000Z" }];
    payload.novel.future_field = { marker: "keep-me" };
    const imported = await call(proc, "manage_archive", { action: "import", data: JSON.stringify(payload), mode: "replace" });
    if (imported.includes("[ERROR]")) throw new Error(`fixture import failed: ${imported.slice(0, 200)}`);
    await kill(proc);

    const resumed = await boot({ TTRPG_SESSION_ID: "sess-r4" });
    await call(resumed, "manage_novel", { action: "resume", slug: "field-save" });
    await call(resumed, "manage_lore", { action: "set", key: "r4", content: "x" });
    await test("R4/R6: session fields and unknown top-level keys survive save/reload", async () => {
      const after = JSON.parse(await call(resumed, "manage_archive", { action: "export", format: "json" }));
      if (after.novel.active_session_id !== "sess-r4") throw new Error(`active_session_id lost: ${after.novel.active_session_id}`);
      if (after.novel.pending_vow_countdown_suggestion?.tick_count !== 3) throw new Error("pending_vow_countdown_suggestion lost");
      if (after.novel.codex_sources?.[0]?.id !== "cx-1") throw new Error("codex_sources lost");
      if (after.novel.future_field?.marker !== "keep-me") throw new Error("unknown top-level field lost");
    });
    await kill(resumed);
  }

  {
    const proc = await boot({ TTRPG_PACING_WINDOW: "3" });
    await call(proc, "manage_novel", { action: "create", name: "paced" });
    await call(proc, "set_badge", { badge: "game_master" });
    for (let i = 0; i < 4; i += 1) await call(proc, "manage_diagnostics", { action: "health" });
    const before = await promptText(proc, "badge_briefing");
    const signal = before.match(/\[pacing\] Scene stabilized — (\d+) actions since last transition/);
    await test("REQ-336: rename carries the pacing session to the new slug", async () => {
      if (!signal || Number(signal[1]) <= 3) throw new Error(`pacing signal missing before rename: ${signal?.[1] ?? before.slice(0, 160)}`);
      await call(proc, "manage_novel", { action: "rename", new_slug: "paced-renamed" });
      const after = await promptText(proc, "badge_briefing");
      const moved = after.match(/\[pacing\] Scene stabilized — (\d+) actions since last transition/);
      if (!moved || Number(moved[1]) < Number(signal[1])) {
        throw new Error(`pacing count was lost on rename: ${signal[1]} -> ${moved?.[1] ?? "absent"}`);
      }
    });
    await kill(proc);
  }

  // ── T31/T108 — Novel isolation and badge precedence (REQ-055/055a/055b) ──
  {
    const proc = await boot();
    await test("T31/REQ-055: Novels isolate entities and the roster survives an end", async () => {
      await call(proc, "manage_novel", { action: "create", name: "iso-a" });
      await call(proc, "set_badge", { badge: "game_master" });
      const created = await call(proc, "manage_character", { action: "create", name: "Iso", stage_to_roster: true });
      const id = created.match(/Entity id ([a-z0-9_]+)/i)?.[1] ?? created.match(/as (character_\d+)/i)?.[1];
      if (!id) throw new Error(`create did not report an entity id: ${created.slice(0, 200)}`);
      const roster = await call(proc, "manage_character", { action: "roster_list" });
      assertContains(roster, "Iso");

      await call(proc, "manage_novel", { action: "create", name: "iso-b" });
      const crossSheet = await call(proc, "manage_character", { action: "sheet", entity_id: id });
      assertContains(crossSheet, "[NOT_FOUND]");

      await call(proc, "manage_novel", { action: "switch", slug: "iso-a" });
      await call(proc, "manage_novel", { action: "end" });
      const confirmed = await call(proc, "respond_decision", { decision: "end_novel", option: "yes" });
      assertContains(confirmed, "[OK]");
      const rosterAfter = await call(proc, "manage_character", { action: "roster_list" });
      assertContains(rosterAfter, "Iso");
      const ended = await call(proc, "manage_novel", { action: "resume", slug: "iso-a" });
      assertContains(ended, "[STATE_CONFLICT]");
    });
    await kill(proc);

    const setup = await boot();
    await call(setup, "manage_novel", { action: "create", name: "badge-a" });
    await call(setup, "set_badge", { badge: "game_master" });
    await call(setup, "manage_novel", { action: "create", name: "badge-b" });
    await kill(setup);

    await test("T108/REQ-055a: a persisted badge beats TTRPG_BADGE on resume", async () => {
      const p = await boot({ TTRPG_BADGE: "player" });
      try {
        const resumed = await call(p, "manage_novel", { action: "resume", slug: "badge-a" });
        assertContains(resumed, "Game Master badge active.");
        const health = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
        if (health.active_badge !== "game_master") throw new Error(`persisted badge not honored: ${health.active_badge}`);
      } finally {
        await kill(p);
      }
    });

    await test("T108/REQ-055a/REQ-055b: TTRPG_BADGE seeds an unbadged Novel and the notice names it", async () => {
      const p = await boot({ TTRPG_BADGE: "player" });
      try {
        const resumed = await call(p, "manage_novel", { action: "resume", slug: "badge-b" });
        assertContains(resumed, "Player badge active.");
        const health = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
        if (health.active_badge !== "player") throw new Error(`env badge not applied: ${health.active_badge}`);
      } finally {
        await kill(p);
      }
    });

    await test("T108/REQ-055a: a switch restores each Novel's own badge", async () => {
      const p = await boot({ TTRPG_BADGE: "player" });
      try {
        await call(p, "manage_novel", { action: "resume", slug: "badge-a" });
        await call(p, "manage_novel", { action: "switch", slug: "badge-b" });
        let health = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
        if (health.active_badge !== "player") throw new Error(`badge-b badge wrong: ${health.active_badge}`);
        await call(p, "manage_novel", { action: "switch", slug: "badge-a" });
        health = JSON.parse(await call(p, "manage_diagnostics", { action: "health" }));
        if (health.active_badge !== "game_master") throw new Error(`badge-a badge wrong: ${health.active_badge}`);
      } finally {
        await kill(p);
      }
    });
  }

  // ── §5.6 personality, signal, and citation remediation ──

  await test("T211/REQ-069c/REQ-173: a signal survives restart and its age advances", async () => {
    const brief = async (proc: ChildProcess): Promise<string> => {
      const r = await send(proc, { method: "prompts/get", params: { name: "badge_briefing", arguments: {} } });
      return ((r.result?.messages ?? []) as any[]).map((m: any) => m.content?.text ?? "").join("\n");
    };
    let proc = await boot();
    await call(proc, "manage_novel", { action: "create", name: "t211-novel" });
    await call(proc, "set_badge", { badge: "player" });
    await call(proc, "manage_character", { action: "signal", signal: "tone", value: "darker" });
    await call(proc, "set_badge", { badge: "game_master" });
    assertContains(await brief(proc), "tone: darker (set this connection)");
    await kill(proc);
    proc = await boot();
    await call(proc, "manage_novel", { action: "resume", slug: "t211-novel" });
    await call(proc, "set_badge", { badge: "game_master" });
    assertContains(await brief(proc), "tone: darker (set 1 connection ago)");
    await call(proc, "set_badge", { badge: "player" });
    await call(proc, "manage_character", { action: "signal", signal: "pace", value: "faster" });
    await kill(proc);
    proc = await boot();
    await call(proc, "manage_novel", { action: "resume", slug: "t211-novel" });
    await call(proc, "set_badge", { badge: "game_master" });
    const after = await brief(proc);
    assertContains(after, "tone: darker (set 2 connections ago)");
    assertContains(after, "pace: faster (set 1 connection ago)");
    await kill(proc);
  });

  // ── REQ-447/REQ-140: audit capacity refuses the disposal ──────────
  {
    const dir = mkdtempSync(join(tmpdir(), "holonovel-audit-cap-test-"));
    let p = await boot({ TTRPG_DATA_DIR: dir });
    await call(p, "manage_novel", { action: "create",  name: "capacity-novel" });
    await call(p, "manage_novel", { action: "end" });
    const info = JSON.parse(await call(p, "manage_novel", { action: "info" }));
    const slug = info.slug;
    await kill(p);
    // The disposal needs three free slots (session-boundary marker, record,
    // compensation), so a cap two above the current length must refuse.
    const before = JSON.parse(readFileSync(join(dir, "novels", `${slug}.json`), "utf-8"));
    const cap = (before.audit_log?.length ?? 0) + 2;
    p = await boot({ TTRPG_DATA_DIR: dir, TTRPG_AUDIT_MAX_ENTRIES: String(cap) });
    await call(p, "manage_novel", { action: "resume", slug });
    await test("T158/REQ-447: an at-capacity audit log refuses the disposal and keeps the Novel", async () => {
      const res = await call(p, "respond_decision", { decision: "end_novel", option: "yes" });
      assertContains(res, "[ERROR] [STATE_CONFLICT]");
      assertContains(res, "capacity");
      if (!existsSync(join(dir, "novels", `${slug}.json`))) throw new Error("Novel file was disposed despite the capacity refusal");
    });
    await kill(p);
    rmSync(dir, { recursive: true, force: true });
  }

  await test("T77/REQ-092g: a mutating tool call refuses a future-format Novel and leaves bytes untouched", async () => {
    const dir = mkdtempSync(join(tmpdir(), "holonovel-future-save-test-"));
    mkdirSync(join(dir, "novels"), { recursive: true });
    const primary = join(dir, "novels", "future-save.json");
    writeFileSync(
      primary,
      JSON.stringify(
        {
          slug: "future-save",
          name: "future-save",
          badge: "game_master",
          ruleset: null,
          novel_format_version: 5,
          data_format: DATA_FORMAT,
          entities: {},
          npcs: {},
          world: { rooms: {}, things: {} },
          metadata: { created: "2026-01-01T00:00:00.000Z", modified: "2026-01-01T00:00:00.000Z", session_count: 0, total_combat_rounds: 0, last_scene_anchor: "", sessions: [] },
        },
        null,
        2,
      ) + "\n",
    );
    const backup = `${primary}.bak.1`;
    writeFileSync(backup, "backup");
    const beforePrimary = readFileSync(primary);
    const beforeBackup = readFileSync(backup);
    const proc = await boot({ TTRPG_DATA_DIR: dir, TTRPG_NOVEL: "future-save", TTRPG_STARTER_NOVEL: "off" });
    try {
      const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      if (health.data_health?.format_future?.["future-save"] !== 5) {
        throw new Error(`format_future missing: ${JSON.stringify(health.data_health?.format_future)}`);
      }
      const list = await call(proc, "manage_novel", { action: "list" });
      assertContains(list, "future-save");
      const refused = await call(proc, "manage_note", { action: "set", key: "n1", content: "x" });
      assertContains(refused, "[ERROR] [STATE_CONFLICT]");
      assertContains(refused, primary);
      assertContains(refused, "Backups: future-save.json.bak.1");
      if (!readFileSync(primary).equals(beforePrimary)) throw new Error("future Novel primary changed");
      if (!readFileSync(backup).equals(beforeBackup)) throw new Error("existing backup changed");
      for (const file of readdirSync(join(dir, "novels"))) {
        if (file !== "future-save.json" && file !== "future-save.json.bak.1") {
          throw new Error(`unexpected new backup/file created: ${file}`);
        }
      }
    } finally {
      await kill(proc);
      rmSync(dir, { recursive: true, force: true });
    }
  });

  await test("T77/REQ-092e: a v4 save is current, not future", async () => {
    const dir = mkdtempSync(join(tmpdir(), "holonovel-v4-current-test-"));
    mkdirSync(join(dir, "novels"), { recursive: true });
    const proc = await boot({ TTRPG_DATA_DIR: dir, TTRPG_STARTER_NOVEL: "off" });
    try {
      await call(proc, "manage_novel", { action: "create", name: "current-v4" });
      const file = readdirSync(join(dir, "novels")).find((name) => name.endsWith(".json"));
      if (!file) throw new Error("no saved Novel file created");
      const payload = JSON.parse(readFileSync(join(dir, "novels", file), "utf-8"));
      if (payload.novel_format_version !== 4) {
        throw new Error(`expected current v4 save, got ${payload.novel_format_version}`);
      }
      const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
      if (health.data_health?.format_future?.[payload.slug] !== undefined) {
        throw new Error(`v4 save flagged future: ${JSON.stringify(health.data_health?.format_future)}`);
      }
    } finally {
      await kill(proc);
      rmSync(dir, { recursive: true, force: true });
    }
  });

  await test("F/REQ-667: injected free-space refusal leaves bytes unchanged", () => {
    const dir = mkdtempSync(join(tmpdir(), "holonovel-free-space-test-"));
    try {
      const path = join(dir, "roster.json");
      writeFileSync(path, JSON.stringify({ hero: { name: "Old" }, __holonovel_meta: { data_format: "old" } }, null, 2) + "\n");
      const before = readFileSync(path);
      const refused = reconcileUserData(dir, { apply: true, freeSpaceBytes: () => 0 });
      if (!readFileSync(path).equals(before)) throw new Error("bytes changed on free-space refusal");
      if (!refused.some((o) => o.outcome === "deferred" && /Insufficient disk space/.test(o.reason ?? ""))) {
        throw new Error(`expected deferred refusal: ${JSON.stringify(refused)}`);
      }
      const fallback = reconcileUserData(dir, { apply: true, freeSpaceBytes: () => null });
      if (!fallback.some((o) => o.outcome === "updated")) throw new Error(`null probe should skip preflight: ${JSON.stringify(fallback)}`);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  // ── T72: Novel lifecycle create/state-file/restart/end/resume ───────
  {
    const dir = mkdtempSync(join(tmpdir(), "holonovel-t72-life-"));
    let proc = await boot({ TTRPG_DATA_DIR: dir, TTRPG_STARTER_NOVEL: "off" });
    const stop = async (): Promise<void> => {
      if (proc.exitCode === null) await kill(proc);
    };
    try {
      await test("T72/REQ-088h2: Novel lifecycle create, state file, restart, end, resume, duplicate, and no-active refusal", async () => {
        await call(proc, "set_badge", { badge: "game_master" });
        await call(proc, "manage_novel", { action: "create", name: "t72-life" });
        await call(proc, "manage_character", { action: "create", name: "Hero" });
        await call(proc, "manage_npc", { action: "create", name: "Innkeeper" });
        await call(proc, "manage_scene", { action: "set", description: "The hearth glows." });
        const savePath = join(dir, "novels", "t72-life.json");
        if (!existsSync(savePath)) throw new Error("novel save file missing under novels/");
        const dup = await call(proc, "manage_novel", { action: "create", name: "t72-life" });
        assertContains(dup, "[STATE_CONFLICT]");

        await stop();
        proc = await boot({ TTRPG_DATA_DIR: dir, TTRPG_NOVEL: "t72-life" });
        await call(proc, "set_badge", { badge: "game_master" });
        const ents = JSON.parse(await readResource(proc, "entities://?format=json"));
        assertContains(JSON.stringify(ents), "Hero");
        const npcs = await call(proc, "manage_npc", { action: "list" });
        assertContains(npcs, "Innkeeper");
        const info = JSON.parse(await call(proc, "manage_novel", { action: "info" }));
        assertContains(String(info.scene ?? ""), "hearth glows");

        const confirm = await call(proc, "manage_novel", { action: "end" });
        assertContains(confirm, "[NEED_INPUT]");
        await call(proc, "respond_decision", { decision: "end_novel", option: "yes" });
        if (existsSync(join(dir, "novels", "t72-life.json"))) throw new Error("save still present in novels/ after end");
        const trashDir = join(dir, ".trash");
        const trashed = existsSync(trashDir) && readdirSync(trashDir).some((f) => f.startsWith("t72-life-"));
        if (!trashed) throw new Error("ended save not moved to .trash/");
        const resume = await call(proc, "manage_novel", { action: "resume", slug: "t72-life" });
        assertContains(resume, "[STATE_CONFLICT]");

        await stop();
        proc = await boot({ TTRPG_DATA_DIR: dir, TTRPG_STARTER_NOVEL: "off" });
        const out = await call(proc, "manage_scene", { action: "set", description: "orphan" });
        assertContains(out, "[STATE_CONFLICT]");
      });
    } finally {
      await stop();
      rmSync(dir, { recursive: true, force: true });
    }
  }

  // ── T73: Novel isolation via entities:// and generated-adventure scope ──
  {
    const dir = mkdtempSync(join(tmpdir(), "holonovel-t73-isolation-"));
    const proc = await boot({ TTRPG_DATA_DIR: dir, TTRPG_STARTER_NOVEL: "off" });
    try {
      await call(proc, "set_badge", { badge: "game_master" });
      await call(proc, "manage_novel", { action: "create", name: "iso-a" });
      await call(proc, "manage_character", { action: "create", name: "Alpha" });
      await call(proc, "manage_adventure", { action: "generate", premise: "The dragon hoard" });

      await test("T73/REQ-088h2: Novel isolation via entities:// and generated-adventure scoping", async () => {
        const entsA = JSON.parse(await readResource(proc, "entities://?format=json"));
        assertContains(JSON.stringify(entsA), "Alpha");
        const saveA = JSON.parse(readFileSync(join(dir, "novels", "iso-a.json"), "utf-8"));
        if (!saveA.generated_adventure) throw new Error("iso-a save missing generated_adventure");
        await call(proc, "manage_novel", { action: "create", name: "iso-b" });
        const entsB = JSON.parse(await readResource(proc, "entities://?format=json"));
        if (Object.keys(entsB).length !== 0) throw new Error(`iso-b entities not isolated: ${JSON.stringify(entsB)}`);
        const saveB = JSON.parse(readFileSync(join(dir, "novels", "iso-b.json"), "utf-8"));
        if (saveB.generated_adventure) throw new Error("iso-b inherited generated_adventure");
        await call(proc, "manage_novel", { action: "resume", slug: "iso-a" });
        const restored = JSON.parse(await readResource(proc, "entities://?format=json"));
        assertContains(JSON.stringify(restored), "Alpha");
      });
    } finally {
      await kill(proc);
      rmSync(dir, { recursive: true, force: true });
    }
  }

  harnessComplete();
  console.log(`\n${passed} passed, ${failed} failed`);
  rmSync(DATA_DIR, { recursive: true, force: true });
  if (failed > 0) process.exit(1);
  process.exit(0);
}

main().catch((e) => { console.error("Fatal:", e); process.exit(2); });
