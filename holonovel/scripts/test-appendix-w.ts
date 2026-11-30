#!/usr/bin/env node
/**
 * test-appendix-w.ts — Appendix W golden-fixture replay (G2 / T261). [gate]
 *
 * Reads the world-model fixture (W.1) and its golden transcript (W.3) out of
 * `spec/appendices-fixtures.md` and replays the transcript against a live
 * server, so the published fixture and the test cannot drift (REQ-277).
 * Asserts each interaction's status prefix and the twelve contracts W.4 claims,
 * never the prose (REQ-001, REQ-032, REQ-041, REQ-042, REQ-055, REQ-072,
 * REQ-073, REQ-092, REQ-196, REQ-198, REQ-199, REQ-201).
 *
 * Also pins the regressions this increment fixes: the movement/response
 * agreement for an open-but-locked door (REQ-196b), the `unlocked` property
 * clause (REQ-199), percent-encoded keyed resource addresses (REQ-022b), the
 * command-outcome agreement contract (REQ-196g / T799), the
 * narrative-transition agreement contract (REQ-196h / T802), the
 * base-capability agreement contract (REQ-196h / W.7), and the package-claim
 * agreement contract (REQ-196h / W.8).
 *
 * Usage: npx tsx scripts/test-appendix-w.ts
 * Exit codes: 0 = pass, 1 = a check failed, 2 = fatal (fixture unreadable).
 *
 * REQ citations: REQ-277 (fixture evolution), REQ-196/REQ-199/REQ-201 (parser,
 * property state, conversion), REQ-196g/T799 (command-outcome agreement),
 * REQ-196h/T802 (state-claim fidelity, W.6, W.7, and W.8),
 * REQ-001/REQ-032/REQ-041/REQ-042/REQ-055/REQ-072/REQ-073/REQ-092 (the remaining
 * W.4 contracts), REQ-022b (resources).
 */

import { readFileSync, existsSync, mkdtempSync, rmSync, cpSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { installHarnessGuard, harnessComplete } from "./lib/harness-guard.js";
import {
  assert,
  assertContains,
  assertNotContains,
  bootReplayClient,
  fencedBlockAfter,
  parseTranscript,
  type ReplayClient,
} from "./lib/transcript-replay.js";
import { convertSource, createEmptyWorldModel } from "../src/world/index.js";
import { PARSER_CATALOG } from "../src/world/model.js";

installHarnessGuard();

const SERVER_SCRIPT = join(import.meta.dirname!, "..", "src", "index.ts");
const SPEC_PATH = join(import.meta.dirname!, "..", "..", "spec", "appendices-fixtures.md");
const DATA_DIR = mkdtempSync(join(tmpdir(), "holonovel-appendix-w-"));

// ── Test bookkeeping ───────────────────────────────────────────────

let passed = 0;
let failed = 0;
async function test(name: string, fn: () => void | Promise<void>): Promise<void> {
  try { await fn(); passed++; console.log(`  PASS ${name}`); }
  catch (e: any) { failed++; console.error(`  FAIL ${name}: ${e.message}`); }
}
// ── Fixture extraction (the specification is the source) ───────────

const specText = readFileSync(SPEC_PATH, "utf-8");
const W1 = fencedBlockAfter(specText, "### W.1", "spec/appendices-fixtures.md");
const W3 = fencedBlockAfter(specText, "### W.3", "spec/appendices-fixtures.md");

// ── Transcript records ─────────────────────────────────────────────

/** Token → call. Tool tokens map to registered tools; prompts are marked. */
type Call = { kind: "tool"; name: string; args: Record<string, unknown> } | { kind: "prompt"; name: string };

function mapToken(rec: Record_): Call {
  const a = { ...rec.args };
  switch (rec.token) {
    case "novel": return { kind: "tool", name: "manage_novel", args: a };
    case "world": return { kind: "tool", name: "manage_world", args: a };
    case "scene": return { kind: "tool", name: "manage_scene", args: a };
    case "context": return { kind: "tool", name: "manage_context", args: a };
    case "session": return { kind: "tool", name: "manage_session", args: a };
    case "character": return { kind: "tool", name: "manage_character", args: a };
    case "command": return { kind: "tool", name: "run_command", args: { action: "execute", ...a } };
    case "respond": return { kind: "tool", name: "respond_decision", args: a };
    case "lore": return { kind: "tool", name: "manage_lore", args: a };
    case "countdown": return { kind: "tool", name: "manage_countdown", args: a };
    case "combat": return { kind: "tool", name: "manage_combat", args: a };
    case "npc": return { kind: "tool", name: "manage_npc", args: a };
    case "condition": return { kind: "tool", name: "manage_condition", args: a };
    case "undo": return { kind: "tool", name: "manage_history", args: { action: "undo" } };
    case "set_badge": return { kind: "tool", name: "set_badge", args: a };
    case "badge_briefing": return { kind: "prompt", name: "badge_briefing" };
    default:
      throw new Error(`unknown transcript token "${rec.token}" (expected one of novel, world, scene, context, character, command, respond, lore, countdown, combat, npc, condition, undo, set_badge, badge_briefing)`);
  }
}

// ── Minimal stdio client ───────────────────────────────────────────

type Client = ReplayClient;

async function boot(): Promise<Client> {
  return bootAt(DATA_DIR, "appendix-w");
}

async function bootAt(dataDir: string, clientName: string, env?: Record<string, string>): Promise<Client> {
  return bootReplayClient({ serverScript: SERVER_SCRIPT, dataDir, clientName, env });
}

// W.6 drives the pacing autonomy cycle, so it boots its own data directory with
// a one-call window. The ruleset-free W.1–W.5 surface stays untouched.
const W6_DATA_DIR = mkdtempSync(join(tmpdir(), "holonovel-appendix-w6-"));
const W6_ENV = { TTRPG_PACING_WINDOW: "1" };

// W.8 needs an installed package, so it boots its own data directory instead of
// widening the ruleset-free W.1–W.7 surface.
const W8_PACKAGE_DIR = join(import.meta.dirname!, "..", "testdata", "rulesets", "tin-lanterns");
function installTinLanterns(dataDir: string): void {
  const target = join(dataDir, "rulesets", "tin-lanterns");
  mkdirSync(target, { recursive: true });
  for (const file of ["manifest.json", "index.json", "model.json", "tools.json", "resources.json", "prompts.json"]) {
    cpSync(join(W8_PACKAGE_DIR, file), join(target, file));
  }
}

// ── Red tests (the regressions this increment fixes) ───────────────

/** R3 — `unlocked` must be expressible. In-process: no server needed. */
function checkUnlockedGrammar(): void {
  const src = [
    `Room A is a room. "a"`,
    `Room B is a room. "b"`,
    `The oaken door is north of Room A and south of Room B.`,
    `It is open and unlocked.`,
  ].join("\n");
  const { world, result } = convertSource(src, createEmptyWorldModel());
  assert(result.warnings.length === 0, `unexpected conversion warning: ${JSON.stringify(result.warnings[0])}`);
  const door = world.things.get("the oaken door");
  assert(!!door, "the bound door was not created");
  assert(door!.locked === false, `door.locked is ${door!.locked}, expected false`);
  assert(door!.open === true, `door.open is ${door!.open}, expected true`);
}

/** R2 — an `[OK]` move must change the entity's room. */
async function checkMoveAgreement(c: Client): Promise<void> {
  // A bound door whose declaration leaves it open but still locked.
  const src = [
    `Room A is a room. "a"`,
    `Room B is a room. "b"`,
    `The oaken door is north of Room A and south of Room B.`,
    `It is open.`,
  ].join("\n");
  await c.call("manage_novel", { action: "create", name: "r2-probe" });
  await c.call("manage_world", { action: "convert", source: src });
  await c.call("manage_character", { action: "create", name: "R2 Hero" });
  const go = await c.call("run_command", { action: "execute", command: "go north" });
  assert(go.text.startsWith("[OK]"), `move did not answer [OK]: ${go.text.slice(0, 120)}`);
  const look = await c.call("run_command", { action: "execute", command: "look" });
  assertContains(look.text, "Room B");
}

/** R4 — every advertised keyed address parses and reads. */
const KEYED_SCHEMES = [
  "identity", "npc", "lore", "room", "thing", "notes", "server-notes",
  "codex", "faction", "roster", "ui",
];
async function checkAdvertisedUris(c: Client): Promise<void> {
  await c.call("manage_novel", { action: "create", name: "r4-probe" });
  const src = [
    `The Entrance Chamber is a room. "A dusty room."`,
    `A Silver Key is in the Entrance Chamber. "A small key."`,
  ].join("\n");
  await c.call("manage_world", { action: "convert", source: src });
  await c.call("manage_character", { action: "create", name: "R4 Hero" });
  await c.call("manage_npc", { action: "create", name: "R4 Keeper" });
  await c.call("manage_lore", { action: "set", key: "r4 lore", content: "A secret." });
  await c.call("manage_note", { action: "set", key: "r4 note", content: "A note." });
  await c.call("manage_note", { action: "set_server", key: "r4 server note", content: "A server note." });
  await c.call("manage_codex", { action: "set", kind: "lore", name: "R4 Codex" });
  await c.call("manage_faction", { action: "create", name: "R4 Faction" });

  const resources = await c.listResources();
  const seen = new Set<string>();
  for (const r of resources) {
    const uri = String(r.uri ?? "");
    const scheme = uri.split(":")[0] ?? "";
    if (!KEYED_SCHEMES.includes(scheme)) continue;
    seen.add(scheme);
    let parsed: URL;
    try { parsed = new URL(uri); } catch { throw new Error(`advertised URI is not a valid URL: ${uri}`); }
    assert(parsed.protocol === `${scheme}:`, `protocol round-trip failed for ${uri}`);
    const text = await c.read(uri);
    assert(text.length > 0, `empty read for ${uri}`);
  }
  for (const scheme of ["room", "thing", "lore", "notes", "server-notes", "codex", "faction", "roster", "identity", "npc"]) {
    assert(seen.has(scheme), `no ${scheme}:// address was advertised (the fixture left that family empty)`);
  }
}

// ── Command-outcome agreement (REQ-196g / T799) ────────────────────

interface W5Row { verb: string; setup: string; command: string; expected: string; evidence: string; }

/**
 * The shared agreement-row reader (REQ-196g/T799, REQ-196h/T802). Accepts the
 * W.5 five-cell shape (id | setup | action | expected | evidence) and the W.6
 * six-cell shape (id | setup | action | expected | state | audit).
 */
export interface AgreementRow {
  id: string;
  setup: string;
  action: string;
  expected: string;
  state: string;
  audit: string;
  evidence: string;
}

function agreementSection(heading: string): string {
  const at = specText.indexOf(heading);
  if (at < 0) fatal(`${heading} heading not found`);
  // The section ends at the next heading of any level or a thematic break;
  // W.6 sits between the W.5 table and the Appendix X rule.
  const after = at + heading.length;
  const ends = [
    specText.indexOf("\n---\n", after),
    specText.indexOf("\n### ", after),
    specText.indexOf("\n#### ", after),
  ].filter((i) => i >= 0);
  const end = ends.length > 0 ? Math.min(...ends) : -1;
  return specText.slice(at, end < 0 ? undefined : end);
}

function readAgreementRows(heading: string): AgreementRow[] {
  const rows: AgreementRow[] = [];
  for (const line of agreementSection(heading).split("\n")) {
    const raw = line.trim();
    if (!raw.startsWith("|")) continue;
    const cells = raw.split("|").slice(1, -1).map((c) => c.trim().replace(/^`|`$/g, ""));
    if (cells.length < 5) continue;
    if (cells[0]!.toLowerCase() === "id" || cells[0]!.toLowerCase() === "verb" || cells[0]!.startsWith("---")) continue;
    const six = cells.length >= 6;
    rows.push({
      id: cells[0]!,
      setup: cells[1]!,
      action: cells[2]!,
      expected: cells[3]!,
      state: six ? cells[4]! : "",
      audit: six ? cells[5]! : "",
      evidence: six ? "" : cells[4]!,
    });
  }
  return rows;
}

function w5Rows(): W5Row[] {
  return readAgreementRows("#### W.5.2").map((r) => ({
    verb: r.id, setup: r.setup, command: r.action, expected: r.expected, evidence: r.evidence,
  }));
}

function slugFor(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function activeEntity(novel: any): any {
  return Object.values(novel?.entities ?? {})[0];
}

function stateShape(novel: any): string {
  const e = activeEntity(novel);
  return JSON.stringify({
    inv: e?.inventory ?? [],
    room: e?.current_room ?? null,
    sitting: e?.sitting ?? null,
    in_vehicle: e?.in_vehicle ?? null,
    things: Object.fromEntries(Object.entries(novel?.world?.things ?? {}).map(([k, t]: [string, any]) => [k, { loc: t.location, open: t.open, locked: t.locked, lit: t.lit, on: t.switched_on, worn: t.worn_by }])),
  });
}

function readNovel(slug: string): any {
  return readNovelAt(DATA_DIR, slug);
}

function readNovelAt(dataDir: string, slug: string): any {
  return JSON.parse(readFileSync(join(dataDir, "novels", `${slug}.json`), "utf8"));
}

function literal(v: string | undefined): any {
  if (v === undefined) return true;
  const s = v.trim();
  if (s === "null") return null;
  if (s === "true") return true;
  if (s === "false") return false;
  return s.replace(/^"|"$/g, "");
}

function predicateHolds(p: string, novel: any, audit: string, command: string): boolean {
  const e = activeEntity(novel);
  let m: RegExpMatchArray | null;
  if (p === "audit") return audit.includes(command);
  if ((m = p.match(/^not inventory\["(.*)"\]$/))) return !(e?.inventory ?? []).includes(m[1]!);
  if ((m = p.match(/^inventory\["(.*)"\]$/))) return (e?.inventory ?? []).includes(m[1]!);
  if ((m = p.match(/^thing\["(.*)"\]\.(\w+)(?:=(.*))?$/))) {
    const t = novel?.world?.things?.[m[1]!];
    if (!t) return false;
    if (m[3] === undefined) return Boolean(t[m[2]!]);
    return t[m[2]!] === literal(m[3]);
  }
  if ((m = p.match(/^entity\.(\w+)(?:=(.*))?$/))) {
    if (m[2] === undefined) return Boolean(e?.[m[1]!]);
    return (e?.[m[1]!] ?? null) === literal(m[2]);
  }
  if ((m = p.match(/^room\["(.*)"\]$/))) return String(e?.current_room ?? "").toLowerCase() === m[1]!.toLowerCase();
  return false;
}


// REQ-283d / T807 — the W.5.3 disposition table and the fixture declaration it
// describes must be the same set, and the table cannot be empty.
function checkW53Dispositions(): void {
  const start = specText.indexOf("#### W.5.3");
  assert(start >= 0, "W.5.3 section exists");
  const section = specText.slice(start, specText.indexOf("\n###", start));
  const fence = section.match(/```json\n([\s\S]*?)```/);
  assert(Boolean(fence), "W.5.3 carries a fenced declaration block");
  const decl = JSON.parse(fence![1]);
  const declared = (decl.parser_verbs ?? [])
    .filter((v: any) => v.stateClaiming === true)
    .map((v: any) => v.verb)
    .sort();
  const rows: string[] = [];
  for (const line of section.slice(section.indexOf("| Verb |")).split("\n")) {
    const cells = line.split("|").slice(1, -1).map((c) => c.trim());
    if (cells.length !== 3) continue;
    if (cells[0]!.toLowerCase() === "verb" || /^-+$/.test(cells[0]!)) continue;
    rows.push(cells[0]!);
  }
  assert(rows.length >= 1, "W.5.3 has at least one disposition row");
  const dispositioned = [...new Set(rows)].sort();
  assert(
    JSON.stringify(dispositioned) === JSON.stringify(declared),
    `W.5.3 table ${JSON.stringify(dispositioned)} vs declaration ${JSON.stringify(declared)}`,
  );
  console.log(`  W.5.3: ${rows.length} disposition row(s), ${declared.length} claiming verb(s)`);
}

async function checkCommandAgreement(c: Client): Promise<void> {
  const source = fencedBlockAfter(specText, "#### W.5.1", "spec/appendices-fixtures.md");
  const rows = w5Rows();
  assert(rows.length >= 20, `W.5 parsed only ${rows.length} rows`);
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    const name = `W5 ${String(i + 1).padStart(2, "0")} ${row.verb}`;
    const slug = slugFor(name);
    await c.call("manage_novel", { action: "create", name });
    const conv = await c.call("manage_world", { action: "convert", source });
    assert(!conv.isError, `${row.verb}: convert failed: ${conv.text.slice(0, 120)}`);
    await c.call("manage_character", { action: "create", name: "W5 Hero" });
    if (row.verb === "give" || row.verb === "throw") {
      await c.call("manage_npc", { action: "create", name: "Ferryman", location: "The Vault" });
    }
    for (const setup of row.setup.split(";").map((s) => s.trim()).filter(Boolean)) {
      const r = await c.call("run_command", { action: "execute", command: setup });
      assert(r.text.startsWith("[OK]"), `${row.verb}: setup '${setup}' failed: ${r.text.slice(0, 120)}`);
    }
    const before = stateShape(readNovel(slug));
    const res = await c.call("run_command", { action: "execute", command: row.command });
    const prefix = res.text.match(/^\[([A-Z_]+)\]/)?.[1] ?? "";
    const [wantPrefix, ...preds] = row.expected.split(";").map((s) => s.trim()).filter(Boolean);
    assert(prefix === wantPrefix, `${row.verb} '${row.command}': expected ${wantPrefix}, got ${prefix} — ${res.text.slice(0, 160)}`);
    const after = readNovel(slug);
    if (wantPrefix === "OK") {
      const audit = await c.read("audit://novel");
      for (const p of preds) assert(predicateHolds(p, after, audit, row.command), `${row.verb}: predicate '${p}' failed — ${res.text.slice(0, 160)}`);
    } else {
      if (preds.length === 0) assert(stateShape(after) === before, `${row.verb}: refusal changed state — ${res.text.slice(0, 160)}`);
      for (const p of preds) assert(predicateHolds(p, after, "", row.command), `${row.verb}: refusal predicate '${p}' failed — ${res.text.slice(0, 160)}`);
    }
  }
  const flagged = PARSER_CATALOG.filter((cmd) => cmd.stateClaiming).map((cmd) => cmd.verb);
  for (const verb of flagged) assert(rows.some((r) => r.verb === verb), `state-claiming verb '${verb}' has no W.5 row`);
  console.log(`  W.5: ${rows.length} rows, ${flagged.length} state-claiming verbs covered`);
}

// ── Narrative-transition agreement (REQ-196h / T802) ───────────────

function parseToolCall(cell: string): { tool: string; args: Record<string, unknown> } {
  const m = cell.trim().match(/^([a-z_-]+)\((.*)\)$/s);
  if (!m) throw new Error(`unparseable tool call: ${cell.slice(0, 120)}`);
  return { tool: m[1]!, args: JSON.parse(m[2]!) };
}

function predicateValue(raw: string): unknown {
  const s = raw.trim();
  if (s === "null") return null;
  if (s === "true") return true;
  if (s === "false") return false;
  if (/^-?\d+(?:\.\d+)?$/.test(s)) return Number(s);
  return s.replace(/^"|"$/g, "");
}

function scenePredicateHolds(p: string, novel: any, reply = ""): boolean {
  let m: RegExpMatchArray | null;
  const entity = activeEntity(novel);
  if ((m = p.match(/^reply=(.*)$/))) return reply.toLowerCase().includes(m[1]!.toLowerCase());
  if ((m = p.match(/^not inventory\["(.*)"\]$/))) return !(entity?.inventory ?? []).includes(m[1]!);
  if ((m = p.match(/^inventory\["(.*)"\]$/))) return (entity?.inventory ?? []).includes(m[1]!);
  if ((m = p.match(/^thing\["(.*)"\]\.(\w+)=(.*)$/))) {
    const thing = novel?.world?.things?.[m[1]!];
    return !!thing && (thing[m[2]!] ?? null) === predicateValue(m[3]!);
  }
  if ((m = p.match(/^scene\.description=(.*)$/))) return novel.scene_description === predicateValue(m[1]!);
  if ((m = p.match(/^scene\.location=(.*)$/))) return (novel.scene_location ?? null) === predicateValue(m[1]!);
  if ((m = p.match(/^scene\.time_of_day=(.*)$/))) return (novel.scene_time_of_day ?? null) === predicateValue(m[1]!);
  if ((m = p.match(/^scene\.atmosphere=(.*)$/))) return (novel.scene_atmosphere ?? null) === predicateValue(m[1]!);
  if ((m = p.match(/^scene\.beat=(.*)$/))) return (novel.scene_beat ?? "") === predicateValue(m[1]!);
  if ((m = p.match(/^scene\.waypoint=(.*)$/))) return (novel.adventure_scene_waypoint ?? null) === predicateValue(m[1]!);
  if ((m = p.match(/^scene\.type=(.*)$/))) {
    const want = m[1]!.split(",").map((s) => s.trim());
    return JSON.stringify(novel.scene_type ?? []) === JSON.stringify(want);
  }
  if ((m = p.match(/^scene\.history\.length=(\d+)$/))) return (novel.scene_history?.length ?? 0) === Number(m[1]);
  if ((m = p.match(/^journal\.length=(\d+)$/))) return (novel.story_journal?.length ?? 0) === Number(m[1]);
  if ((m = p.match(/^npc\["(.*)"\]\.(\w+)=(.*)$/))) {
    const name = m[1];
    const field = m[2]!;
    const npc: any = Object.values(novel.npcs ?? {}).find((n: any) => n?.name === name);
    return !!npc && (npc[field] ?? null) === predicateValue(m[3]!);
  }
  if ((m = p.match(/^(countdown|lore)\["(.*)"\]\.(\w+)=(.*)$/))) {
    const bag = m[1] === "countdown" ? novel.countdowns : novel.lore;
    const rec = bag?.[m[2]!];
    return !!rec && rec[m[3]!] === predicateValue(m[4]!);
  }
  if ((m = p.match(/^faction\["(.*)"\]\.(\w+)=(.*)$/))) {
    const faction = (novel.factions ?? []).find((f: any) => f?.name === m![1]);
    return !!faction && (faction[m![2]!] ?? null) === predicateValue(m![3]!);
  }
  if ((m = p.match(/^pacing\.(fired|counter)=(.*)$/))) {
    const key = m[1] === "fired" ? "pacing_autonomy_fired" : "pacing_counter";
    return novel[key] === predicateValue(m[2]!);
  }
  if ((m = p.match(/^suggestion\["(.*)"\]=(\d+)$/))) {
    const npc: any = Object.values(novel.npcs ?? {}).find((n: any) => n?.name === m![1]);
    return !!npc && (novel.npc_goal_suggestions ?? []).filter((s: any) => s.npc_id === npc.id).length === Number(m[2]);
  }
  return false;
}

function auditPredicateHolds(p: string, novel: any): boolean {
  const m = p.match(/^audit:([\w-]+)(?:=(.*))?$/);
  if (!m) return false;
  const tool = m[1]!;
  const needle = m[2];
  return (novel.audit_log ?? []).some((e: any) =>
    e.tool === tool && (needle === undefined || String(e.args ?? "").includes(needle)));
}

/**
 * A W.6 step is a tool call, or one of two harness directives: `badge_briefing()`
 * renders the mutating briefing (so the pacing autonomy cycle runs) and
 * `restart()` kills the process, boots a fresh one against the same data
 * directory, and resumes the row's Novel. The restart returns the new client so
 * the row continues against the rebooted process.
 */
async function runW6Step(c: Client, slug: string, step: string): Promise<{ client: Client; text: string; isError: boolean }> {
  if (step.startsWith("badge_briefing(")) {
    return { client: c, text: await c.getPrompt("badge_briefing"), isError: false };
  }
  if (step.startsWith("restart(")) {
    await c.close();
    const next = await bootAt(W6_DATA_DIR, "appendix-w6", W6_ENV);
    const resumed = await next.call("manage_novel", { action: "resume", slug });
    return { client: next, text: resumed.text, isError: resumed.isError };
  }
  const spec = parseToolCall(step);
  const r = await c.call(spec.tool, spec.args);
  return { client: c, text: r.text, isError: r.isError };
}

async function checkSceneTransitionAgreement(): Promise<void> {
  const rows = readAgreementRows("#### W.6.1");
  assert(rows.length === 14, `W.6 parsed ${rows.length} rows, expected 14`);
  let c = await bootAt(W6_DATA_DIR, "appendix-w6", W6_ENV);
  try {
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]!;
      const name = `W6 ${row.id}`;
      const slug = slugFor(name);
      await c.call("manage_novel", { action: "create", name });
      await c.call("set_badge", { badge: "game_master" });
      for (const step of row.setup.split(";").map((s) => s.trim()).filter(Boolean)) {
        const out = await runW6Step(c, slug, step);
        c = out.client;
        assert(!out.isError, `${row.id}: setup ${step.slice(0, 40)} failed: ${out.text.slice(0, 160)}`);
      }
      const callSpec = parseToolCall(row.action);
      const res = await c.call(callSpec.tool, callSpec.args);
      const wantPrefix = row.expected.split(";").map((s) => s.trim()).filter(Boolean)[0]!;
      const gotPrefix = [...(res.text.match(/^((?:\[[A-Z_]+\]\s*)+)/)?.[1] ?? "").matchAll(/\[([A-Z_]+)\]/g)]
        .map((x) => x[1]!).join(" ");
      assert(gotPrefix === wantPrefix, `${row.id}: expected ${wantPrefix}, got ${gotPrefix || "(none)"} — ${res.text.slice(0, 160)}`);
      // The action's own save: the audit predicate must already be in it.
      const savedAfterAction = readNovelAt(W6_DATA_DIR, slug);
      // One saving call after the action commits any mutation a refusal leaked.
      const flush = await c.call("manage_note", { action: "set", key: `w6-flush-${i}`, content: "flush" });
      assert(!flush.isError, `${row.id}: flush save failed: ${flush.text.slice(0, 160)}`);
      const savedAfterFlush = readNovelAt(W6_DATA_DIR, slug);
      const stateBase = wantPrefix === "OK" ? savedAfterAction : savedAfterFlush;
      for (const p of row.state.split(";").map((s) => s.trim()).filter(Boolean)) {
        assert(scenePredicateHolds(p, stateBase, res.text), `${row.id}: state predicate '${p}' failed — ${JSON.stringify({ description: stateBase.scene_description, location: stateBase.scene_location, type: stateBase.scene_type, clock: stateBase.factions?.[0]?.clock, fired: stateBase.pacing_autonomy_fired })}`);
      }
      for (const p of row.audit.split(";").map((s) => s.trim()).filter(Boolean)) {
        assert(auditPredicateHolds(p, savedAfterAction), `${row.id}: audit predicate '${p}' failed against the action's save`);
      }
    }
    console.log(`  W.6: ${rows.length} rows, ${rows.filter((r) => r.expected.startsWith("ERROR")).length} refusals`);
  } finally {
    await c.close();
    try { rmSync(W6_DATA_DIR, { recursive: true, force: true }); } catch { /* best-effort temp cleanup */ }
  }
}

// ── Base-capability agreement (REQ-196h / W.7) ─────────────────────

/**
 * W.7 state predicates: the base-capability stores plus a `reply=` fragment,
 * so a handler that reports its input instead of the committed value fails.
 */
function claimPredicateHolds(p: string, novel: any, reply: string): boolean {
  let m: RegExpMatchArray | null;
  if ((m = p.match(/^reply=(.*)$/))) return reply.toLowerCase().includes(m[1]!.toLowerCase());
  if ((m = p.match(/^fate\.stress\["(.*)"\]=absent$/))) return !(m![1]! in (novel.fate?.stress ?? {}));
  if ((m = p.match(/^fate\.stress\["(.*)"\]\.(\w+)=(.*)$/))) return novel.fate?.stress?.[m[1]!]?.[m[2]!] === predicateValue(m[3]!);
  if ((m = p.match(/^fate\.fate_points\["(.*)"\]=(\d+)$/))) return novel.fate?.fate_points?.[m[1]!] === Number(m[2]);
  if ((m = p.match(/^ironsworn\.momentum\["(.*)"\]=(\d+)$/))) return novel.ironsworn?.momentum?.[m[1]!] === Number(m[2]);
  if ((m = p.match(/^ironsworn\.progress\["(.*)"\]\.(\w+)=(.*)$/))) {
    const name = m[1]!;
    const field = m[2]!;
    const want = predicateValue(m[3]!);
    const track = (novel.ironsworn?.progress_tracks ?? []).find((t: any) => t.name === name);
    return !!track && track[field] === want;
  }
  if ((m = p.match(/^forged\.characters\["(.*)"\]=absent$/))) return !(m[1]! in (novel.forged?.characters ?? {}));
  if ((m = p.match(/^forged\.characters\["(.*)"\]\.(\w+)=(.*)$/))) return novel.forged?.characters?.[m[1]!]?.[m[2]!] === predicateValue(m[3]!);
  return false;
}

async function checkClaimAgreement(c: Client): Promise<void> {
  const rows = readAgreementRows("#### W.7.1");
  assert(rows.length >= 8 && rows.length <= 10, `W.7 parsed ${rows.length} rows, expected 8–10`);
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    const name = `W7 ${row.id}`;
    const slug = slugFor(name);
    await c.call("manage_novel", { action: "create", name });
    await c.call("set_badge", { badge: "game_master" });
    for (const step of row.setup.split(";").map((s) => s.trim()).filter(Boolean)) {
      const setup = parseToolCall(step);
      const r = await c.call(setup.tool, setup.args);
      assert(!r.isError, `${row.id}: setup ${setup.tool} failed: ${r.text.slice(0, 160)}`);
    }
    const callSpec = parseToolCall(row.action);
    const res = await c.call(callSpec.tool, callSpec.args);
    const wantPrefix = row.expected.split(";").map((s) => s.trim()).filter(Boolean)[0]!;
    const gotPrefix = [...(res.text.match(/^((?:\[[A-Z_]+\]\s*)+)/)?.[1] ?? "").matchAll(/\[([A-Z_]+)\]/g)]
      .map((x) => x[1]!).join(" ");
    assert(gotPrefix === wantPrefix, `${row.id}: expected ${wantPrefix}, got ${gotPrefix || "(none)"} — ${res.text.slice(0, 160)}`);
    // The action's own save: the audit predicate must already be in it.
    const savedAfterAction = readNovel(slug);
    // One saving call after the action commits any mutation a refusal leaked.
    const flush = await c.call("manage_note", { action: "set", key: `w7-flush-${i}`, content: "flush" });
    assert(!flush.isError, `${row.id}: flush save failed: ${flush.text.slice(0, 160)}`);
    const savedAfterFlush = readNovel(slug);
    const stateBase = wantPrefix === "OK" ? savedAfterAction : savedAfterFlush;
    for (const p of row.state.split(";").map((s) => s.trim()).filter(Boolean)) {
      assert(claimPredicateHolds(p, stateBase, res.text), `${row.id}: state predicate '${p}' failed — ${res.text.slice(0, 160)}`);
    }
    for (const p of row.audit.split(";").map((s) => s.trim()).filter(Boolean)) {
      assert(auditPredicateHolds(p, savedAfterAction), `${row.id}: audit predicate '${p}' failed against the action's save`);
    }
  }
  console.log(`  W.7: ${rows.length} rows, ${rows.filter((r) => r.expected.startsWith("ERROR")).length} refusals`);
}

// ── Package-claim agreement (REQ-196h / W.8) ───────────────────────

/**
 * W.8 state predicates: the committed server-level roster plus the reply text,
 * so a create reply rebuilt from the step inputs fails the row.
 */
function readRoster(dataDir: string): any {
  const path = join(dataDir, "roster.json");
  return existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : {};
}

function rosterEntry(roster: any, name: string): any {
  return Object.values(roster ?? {}).find((entry: any) => entry && entry.name === name);
}

function packagePredicateHolds(p: string, novel: any, roster: any, reply: string): boolean {
  let m: RegExpMatchArray | null;
  if ((m = p.match(/^reply=(.*)$/))) return reply.toLowerCase().includes(m[1]!.toLowerCase());
  if ((m = p.match(/^roster\["(.*)"\]=absent$/))) return !rosterEntry(roster, m[1]!);
  if ((m = p.match(/^roster\["(.*)"\]\.([\w.]+)=(.*)$/))) {
    const entry = rosterEntry(roster, m[1]!);
    if (!entry) return false;
    let value: any = entry;
    for (const part of m[2]!.split(".")) value = value?.[part];
    return value === predicateValue(m[3]!);
  }
  return false;
}

async function checkPackageClaimAgreement(c: Client, dataDir: string): Promise<void> {
  const rows = readAgreementRows("#### W.8.1");
  assert(rows.length === 3, `W.8 parsed ${rows.length} rows, expected 3`);
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    const name = `W8 ${row.id}`;
    const slug = slugFor(name);
    await c.call("manage_novel", { action: "create", name });
    await c.call("set_badge", { badge: "game_master" });
    for (const step of row.setup.split(";").map((s) => s.trim()).filter(Boolean)) {
      const setup = parseToolCall(step);
      const r = await c.call(setup.tool, setup.args);
      assert(!r.isError, `${row.id}: setup ${setup.tool} failed: ${r.text.slice(0, 160)}`);
    }
    const callSpec = parseToolCall(row.action);
    const res = await c.call(callSpec.tool, callSpec.args);
    const wantPrefix = row.expected.split(";").map((s) => s.trim()).filter(Boolean)[0]!;
    const gotPrefix = [...(res.text.match(/^((?:\[[A-Z_]+\]\s*)+)/)?.[1] ?? "").matchAll(/\[([A-Z_]+)\]/g)]
      .map((x) => x[1]!).join(" ");
    assert(gotPrefix === wantPrefix, `${row.id}: expected ${wantPrefix}, got ${gotPrefix || "(none)"} — ${res.text.slice(0, 160)}`);
    // The action's own save: the audit predicate must already be in it.
    const savedAfterAction = readNovelAt(dataDir, slug);
    // One saving call after the action commits any mutation a refusal leaked.
    const flush = await c.call("manage_note", { action: "set", key: `w8-flush-${i}`, content: "flush" });
    assert(!flush.isError, `${row.id}: flush save failed: ${flush.text.slice(0, 160)}`);
    const savedAfterFlush = readNovelAt(dataDir, slug);
    const stateBase = wantPrefix === "OK" ? savedAfterAction : savedAfterFlush;
    const roster = readRoster(dataDir);
    for (const p of row.state.split(";").map((s) => s.trim()).filter(Boolean)) {
      assert(packagePredicateHolds(p, stateBase, roster, res.text), `${row.id}: state predicate '${p}' failed — ${res.text.slice(0, 160)}`);
    }
    for (const p of row.audit.split(";").map((s) => s.trim()).filter(Boolean)) {
      assert(auditPredicateHolds(p, savedAfterAction), `${row.id}: audit predicate '${p}' failed against the action's save`);
    }
  }
  console.log(`  W.8: ${rows.length} rows, ${rows.filter((r) => r.expected.startsWith("ERROR")).length} refusals`);
}

// ── Replay ─────────────────────────────────────────────────────────

interface Observation {
  step: number;
  token: string;
  args: Record<string, unknown>;
  prefix: string[];
  text: string;
  isError: boolean;
}

async function replay(c: Client): Promise<{ observations: Observation[]; mismatches: string[]; undoCrown: string; recap: string; afterEndRoster: string; worldMap: string; novelFileAfterCreate: boolean; novelFileAfterEnd: boolean }> {
  const records = parseTranscript(W3);
  assert(records.length > 20, `W.3 parsed only ${records.length} records — the transcript block is malformed`);
  const observations: Observation[] = [];
  const mismatches: string[] = [];
  let undoCrown = "";
  let recap = "";
  let afterEndRoster = "";
  let worldMap = "";
  let novelFileAfterCreate = false;
  let novelFileAfterEnd = false;

  for (let idx = 0; idx < records.length; idx++) {
    const rec = records[idx]!;
    const call = mapToken(rec);
    // The fixture placeholder is replaced as a parsed string value, never by
    // text substitution inside JSON (W.1 contains quotes and newlines).
    if (rec.token === "world" && rec.args.source === "<W.1 fixture text>") call.args = { ...call.args, source: W1 };
    let text: string;
    let isError = false;
    if (call.kind === "prompt") {
      text = await c.getPrompt(call.name, rec.args as Record<string, string>);
    } else {
      const res = await c.call(call.name, call.args);
      text = res.text;
      isError = res.isError;
    }
    const runMatch = text.match(/^((?:\[[A-Z_]+\]\s*)+)/);
    const run = runMatch ? [...runMatch[1]!.matchAll(/\[([A-Z_]+)\]/g)].map((x) => x[1]!) : [];
    const prefix = text.startsWith("[") ? run : [];
    observations.push({ step: idx, token: rec.token, args: rec.args, prefix, text, isError });

    if (rec.expected !== null && prefix.join(" ") !== rec.expected.join(" ")) {
      mismatches.push(`step ${idx + 1} (${rec.token} ${JSON.stringify(rec.args).slice(0, 60)}): expected ${rec.expected.join(" ")} but got ${prefix.join(" ") || "(none)"} — ${text.slice(0, 120)}`);
    }
    if (rec.expected !== null) {
      const expectError = rec.expected[0] === "ERROR";
      if (isError !== expectError) mismatches.push(`step ${idx + 1} (${rec.token}): isError=${isError} for prefix ${rec.expected.join(" ")}`);
    }

    if (rec.token === "novel" && rec.args.action === "create") {
      const slug = String(rec.args.name ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      novelFileAfterCreate = existsSync(join(DATA_DIR, "novels", `${slug}.json`));
    }
    if (rec.token === "world" && rec.args.action === "convert") worldMap = await c.read("world://map");
    if (rec.token === "undo") {
      const uri = `thing://${encodeURIComponent("the serpent crown")}`;
      try { undoCrown = await c.read(uri); }
      catch (e: any) { undoCrown = `[READ_ERROR] ${e?.message ?? e}`; }
    }
    if (rec.token === "context" && rec.args.action === "recap") recap = text;
    if (rec.token === "respond") {
      const slug = "the-serpent-crown";
      novelFileAfterEnd = existsSync(join(DATA_DIR, "novels", `${slug}.json`));
      try { afterEndRoster = await c.read("roster://current"); }
      catch (e: any) { afterEndRoster = `[READ_ERROR] ${e?.message ?? e}`; }
    }
  }
  return { observations, mismatches, undoCrown, recap, afterEndRoster, worldMap, novelFileAfterCreate, novelFileAfterEnd };
}

// ── Main ───────────────────────────────────────────────────────────

function at(observations: Observation[], pred: (o: Observation) => boolean): Observation | undefined {
  return observations.find(pred);
}

async function main(): Promise<void> {
  console.log("Appendix W golden-fixture replay (G2 / T261)");
  console.log(`  spec:   ${SPEC_PATH}`);
  console.log(`  W.1:    ${W1.split("\n").length} lines`);
  console.log(`  W.3:    ${W3.split("\n").length} lines`);

  let client: Client | null = null;
  try {
    await test("R3 (REQ-199): the grammar expresses an open, unlocked door", checkUnlockedGrammar);

    client = await boot();

    const health = await client.call("manage_diagnostics", { action: "health" });
    const specHash = health.text.match(/"spec_hash"\s*:\s*"([a-f0-9]+)"/)?.[1] ?? "unknown";

    await test("R2 (REQ-196b): an [OK] move changes the entity's room", () => checkMoveAgreement(client!));
    await test("R4 (REQ-022b): every advertised keyed address parses and reads", () => checkAdvertisedUris(client!));
    await test("R5 (T799/REQ-196g): command outcomes agree with committed state", () => checkCommandAgreement(client!));
    await test("R5b (T807/REQ-283d): W.5.3 dispositions cover the fixture declaration", () => checkW53Dispositions());
    await test("R6 (T802/REQ-196h): narrative transitions agree with committed state", () => checkSceneTransitionAgreement());
    await test("R7 (REQ-196h): base capabilities agree with committed state", () => checkClaimAgreement(client!));

    // W.8 boots its own data directory so the package surface does not widen the
    // ruleset-free W.1–W.7 fixture.
    const w8Data = mkdtempSync(join(tmpdir(), "holonovel-appendix-w8-"));
    installTinLanterns(w8Data);
    const w8Client = await bootAt(w8Data, "appendix-w8");
    try {
      await test("R8 (REQ-196h): package creation agrees with the committed roster", () => checkPackageClaimAgreement(w8Client, w8Data));
    } finally {
      await w8Client.close();
      try { rmSync(w8Data, { recursive: true, force: true }); } catch { /* best-effort temp cleanup */ }
    }

    // Fresh Novel for the transcript.
    const played = await replay(client!);

    await test("R1 (REQ-277): every transcript interaction matches its expected prefix", () => {
      if (played.mismatches.length > 0) throw new Error(played.mismatches.slice(0, 4).join(" | "));
    });

    const contractsBefore = passed;

    const obs = played.observations;
    const convert = at(obs, (o) => o.token === "world" && o.args.action === "convert");
    const blocked = at(obs, (o) => o.token === "command" && String(o.args.command).toLowerCase() === "go north" && o.prefix[0] === "WARNING");
    const openLocked = at(obs, (o) => o.token === "command" && String(o.args.command).toLowerCase().startsWith("open "));
    const xyzzy = at(obs, (o) => o.token === "command" && String(o.args.command).toLowerCase() === "xyzzy");
    const lever = at(obs, (o) => o.token === "command" && String(o.args.command).toLowerCase().startsWith("take "));
    const combat = at(obs, (o) => o.token === "combat");
    const countdownExpired = at(obs, (o) => o.token === "countdown" && o.text.toLowerCase().includes("expired"));
    const novelEnd = at(obs, (o) => o.token === "novel" && o.args.action === "end");
    const respond = at(obs, (o) => o.token === "respond");

    await test("REQ-001: prefixes and isError semantics agree on every record", () => {
      assert(played.mismatches.length === 0, `${played.mismatches.length} prefix/isError mismatch(es)`);
    });
    await test("REQ-032: badge gating refuses combat under the Player badge", () => {
      assert(!!combat, "the transcript has no combat record");
      assert(combat!.prefix.join(" ") === "ERROR FORBIDDEN", `combat answered ${combat!.prefix.join(" ")}`);
    });
    await test("REQ-041: undo restores the crown to the throne", () => {
      assertContains(played.undoCrown, "Throne Room");
    });
    await test("REQ-042: the end-Novel decision round-trips", () => {
      assert(!!novelEnd && novelEnd!.prefix.join(" ") === "NEED_INPUT", "novel end did not open a decision");
      assert(!!respond && respond!.prefix[0] === "OK", "respond did not close the decision");
    });
    await test("REQ-055: the Novel is created, played, and ended; server state still reads", () => {
      const created = at(obs, (o) => o.token === "novel" && o.args.action === "create");
      const character = at(obs, (o) => o.token === "character");
      const ended = at(obs, (o) => o.token === "novel" && o.args.action === "end");
      assert(!!created && created!.prefix[0] === "OK", "novel create did not succeed");
      assert(!!character && character!.prefix[0] === "OK", "character create did not succeed");
      assert(!!ended && ended!.prefix.join(" ") === "NEED_INPUT", "novel end did not open the confirmation");
      assert(!played.afterEndRoster.startsWith("[READ_ERROR]"), `roster read failed after the end: ${played.afterEndRoster}`);
    });
    await test("REQ-072: recap reports the active Novel and entity", () => {
      assertContains(played.recap, "Active");
    });
    await test("REQ-073: the countdown expires and is recorded", () => {
      assert(!!countdownExpired, "no countdown advance reported expiry");
    });
    await test("REQ-092: the Novel persists on create and is removed on end", () => {
      assert(played.novelFileAfterCreate, "the Novel file was missing after create");
      assert(!played.novelFileAfterEnd, "the Novel file survived the end");
    });
    await test("REQ-196: the locked door blocks, the fixed lever refuses, xyzzy enumerates", () => {
      assert(!!blocked, "no blocked move produced a [WARNING]");
      assertContains(blocked!.text, "closed and locked");
      assert(!!lever && lever!.prefix.join(" ") === "ERROR RULE_VIOLATION", "taking the fixed lever was not a rule violation");
      assert(!!xyzzy && xyzzy!.prefix.join(" ") === "ERROR UNIMPLEMENTED", "xyzzy was not [ERROR] [UNIMPLEMENTED]");
      assertContains(xyzzy!.text, "Unknown verb 'xyzzy'");
    });
    await test("REQ-198: the world model has three rooms and bidirectional exits", () => {
      assertContains(convert!.text, "3 rooms");
      assertContains(played.worldMap, "Entrance Chamber");
      assertContains(played.worldMap, "Throne Room");
    });
    await test("REQ-199: the obsidian door is closed and locked", () => {
      assert(!!openLocked && openLocked!.prefix.join(" ") === "ERROR RULE_VIOLATION", `opening the locked door answered ${openLocked?.prefix.join(" ")}`);
      assertContains(openLocked!.text, "locked");
    });
    await test("REQ-201: conversion reports the fixture's counts", () => {
      assertContains(convert!.text, "4 things");
      assertContains(convert!.text, "4 exits");
    });

    console.log("\nG2 evidence (paste into DECISIONS.md):");
    console.log(`  workflow: G2`);
    console.log(`  timestamp: ${new Date().toISOString()}`);
    console.log(`  node: ${process.version}`);
    console.log(`  platform: ${process.platform} ${process.arch}`);
    console.log(`  spec_hash: ${specHash}`);
    console.log(`  protocol: 2025-06-18`);
    console.log(`  transcript: ${obs.length} interactions replayed from spec/appendices-fixtures.md`);
    console.log(`  contracts: ${passed - contractsBefore}/${12} asserted`);
    console.log(`  coverage gaps (spec §8 G2, recorded for operator disposition): REQ-043 (no conditions in the fixture), REQ-050 (no dice in the fixture)`);
  } finally {
    if (client) await client.close();
    try { rmSync(DATA_DIR, { recursive: true, force: true }); } catch { /* best-effort temp cleanup */ }
  }

  console.log(`\n${passed} passed, ${failed} failed`);
  harnessComplete();
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((e) => { console.error(`FATAL: ${e?.message ?? e}`); process.exit(2); });
