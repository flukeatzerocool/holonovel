#!/usr/bin/env node
// Tool-definition quality harness (REQ-427, REQ-024), registry-published [gate]
// distribution guard (REQ-428), server-wide action-discriminator surface
// guard (REQ-429), ruleset tool-quality conformance guard (REQ-430), and the
// gate-classification table guard (REQ-137a/REQ-137b) and the Holodeck
// behavioral-config discovery guard (REQ-388). Exercises T151, T450, T509,
// T510, T511, T512, T644–T648, and T679–T680.
//
// T644 (REQ-552): deterministic TDQS conformance over the live registered
// surface, reported in spec_health.tdqs.
// T645 (REQ-553): the missing, tautological, and annotation-contradicting hard
// gates each fail conformance.
// T646 (REQ-554): the four server-coherence proxies, one naming convention, no
// undisambiguated overlap.
// T647 (REQ-555): invocation cost over the required subtree and shadow
// candidates.
// T648 (REQ-430): the build-time ruleset package conformance gate refuses a
// non-conformant tools.json and passes a conformant one.
//
// T509 (REQ-427 + REQ-024): boots a ruleset-free host and asserts every
// registered tool's description carries the three-clause structure (summary,
// "Use when:", "Do NOT use when:") and that every advertised input parameter
// carries a non-empty description in its JSON Schema.
//
// T642 (REQ-024c + REQ-548b): asserts the tool-definition authoring standard —
// no schema-restating parameter enumeration, a title at least as long as the
// tool name, a description within the recorded byte budget, and a documented
// output-schema field set.
//
// T510 (REQ-428): asserts holonovel/server.json's version and package version
// equal the npm-canonical host version, and that the root version-check gate
// passes against the committed manifest.
//
// T511 (REQ-429): asserts the registered tool catalog equals the recorded tool
// budget, one per persisted entity type, and that every persisted type carries
// a list/get/info/status/knowledge action on its entity tool.
//
// T512 (REQ-430): seeds a fixture package with one conformant and one
// non-conformant tool schema, and asserts the host registers both, flags the
// non-conformant one in spec_health.ruleset_package_alerts naming slug/tool/
// defect, reports conformant/non-conformant counts, and clears the flag after
// a conformant rebuild.
//
// Exit codes: 0 = pass, 1 = one or more assertions failed.

import { spawn, spawnSync, ChildProcess } from "node:child_process";
import { mkdtempSync, readFileSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { PACKAGE_FORMAT } from "../src/generated/contract-fingerprints.js";
import { sha256Canonical } from "../../scripts/lib/hash.js";
import { validateManifest, unsupportedKeywords } from "../../scripts/lib/server-manifest.js";
import { applyHardGates, shadowCandidates, computeContextSignals, scoreTool, computeTier } from "../src/core/tdqs.js";
import { installHarnessGuard, harnessComplete } from "./lib/harness-guard.js";
import { recordedDescriptionBudget } from "./lib/tool-budget.js";
installHarnessGuard();

const ROOT = join(import.meta.dirname!, "..", "..");
const SERVER_SCRIPT = join(import.meta.dirname!, "..", "src", "index.ts");
const DATA_DIR = mkdtempSync(join(tmpdir(), "holonovel-tooldef-"));

// REQ-429 — the recorded tool budget in DECISIONS.md is the single source of
// truth for the catalog size; read it rather than hardcoding a count.
function recordedToolBudget(): number {
  const md = readFileSync(join(ROOT, "holonovel", "DECISIONS.md"), "utf-8");
  const m = md.match(/\*\*Recorded tool budget:\*\*\s*(\d+)/);
  if (!m) throw new Error("DECISIONS.md is missing the REQ-429 'Recorded tool budget' line");
  return parseInt(m[1], 10);
}

// REQ-024c — the description-size budget recorded in DECISIONS.md is the
// single source of truth; read it rather than hardcoding a byte count.
// The parser lives in ./lib/tool-budget.ts so T459 shares it.

let passed = 0;
let failed = 0;
async function test(name: string, fn: () => void | Promise<void>): Promise<void> {
  try { await fn(); passed++; console.log(`  PASS ${name}`); }
  catch (e: any) { failed++; console.error(`  FAIL ${name}: ${e.message}`); }
}
function assert(cond: boolean, msg: string): void {
  if (!cond) throw new Error(msg);
}

// ── MCP client ────────────────────────────────────────────────────────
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
      let m: any;
      try { m = JSON.parse(line); } catch { continue; }
      if (m.id !== undefined && pending.has(m.id)) { pending.get(m.id)!(m); pending.delete(m.id); }
    }
  });
}
async function boot(extraEnv: Record<string, string> = {}): Promise<ChildProcess> {
  const proc = spawn("npx", ["tsx", SERVER_SCRIPT], {
    env: { ...process.env, TTRPG_DATA_DIR: DATA_DIR, ...extraEnv },
    stdio: ["pipe", "pipe", "pipe"],
  });
  attach(proc);
  await send(proc, { method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "tooldef", version: "1" } } });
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

// REQ-430 — seed a fixture package under the data dir before boot. The content
// hash matches the host's algorithm (sha256 over the five canonical files in
// order), so the package passes integrity validation.
function packageContentHash(index: any[], model: any, tools: any[], resources: any[], prompts: any[]): string {
  return sha256Canonical(index, model, tools, resources, prompts);
}

function seedTQPackage(tools: any[], slug = "tqtest", malformedToolsBody?: string, corruptHash = false): void {
  const dir = join(DATA_DIR, "rulesets", slug);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const index: any[] = [];
  const model: Record<string, any> = {};
  const resources: any[] = [];
  const prompts: any[] = [];
  const manifest = {
    slug,
    name: slug === "tqtest" ? "Tool Quality Test" : `Tool Quality Test (${slug})`,
    host_version: "0.0.0",
    package_format: PACKAGE_FORMAT,
    content_hash: corruptHash ? "0".repeat(64) : packageContentHash(index, model, tools, resources, prompts),
    built_at: new Date().toISOString(),
    counts: {},
  };
  writeFileSync(join(dir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  writeFileSync(join(dir, "index.json"), JSON.stringify(index, null, 2) + "\n");
  writeFileSync(join(dir, "model.json"), JSON.stringify(model, null, 2) + "\n");
  writeFileSync(join(dir, "tools.json"), malformedToolsBody ?? JSON.stringify(tools, null, 2) + "\n");
  writeFileSync(join(dir, "resources.json"), JSON.stringify(resources, null, 2) + "\n");
  writeFileSync(join(dir, "prompts.json"), JSON.stringify(prompts, null, 2) + "\n");
}

function npmCanonical(v: string): string {
  return v.split(".").map((p, i) => (i === 0 ? p : String(parseInt(p, 10)))).join(".");
}

async function main() {
  console.log("=== Tool-definition quality (T509) + registry distribution (T510) ===\n");

  // ── T509 ────────────────────────────────────────────────────────────
  const proc = await boot();
  const listResp = await send(proc, { method: "tools/list", params: {} });
  const tools: any[] = listResp.result?.tools ?? [];
  const budget = recordedToolBudget();
  assert(tools.length === budget, `expected the recorded tool budget of ${budget}, got ${tools.length}`);

  // ── T511 (REQ-429): every persisted entity type has a read/enumerate action.
  await test("T511/REQ-429: server-wide action-discriminator surface within the recorded tool budget", () => {
    const toolNames = new Set(tools.map((t) => t.name));
    const requiredEntityTools = ["manage_novel", "manage_character", "manage_npc", "manage_world", "manage_faction", "manage_vow", "manage_countdown", "manage_lore", "manage_story", "manage_note", "manage_codex", "manage_combat", "manage_condition", "manage_relationship", "resolve_mechanic", "manage_belief", "manage_identity", "manage_knowledge", "manage_agent", "manage_context"];
    for (const name of requiredEntityTools) {
      assert(toolNames.has(name), `missing entity tool '${name}'`);
    }
    const readActionHints: Record<string, string[]> = {
      manage_novel: ["info", "list"], manage_character: ["sheet", "roster_list"], manage_npc: ["list", "get"],
      manage_world: ["list", "get"], manage_faction: ["list"], manage_vow: ["list"], manage_countdown: ["list"],
      manage_lore: ["list", "get"], manage_story: ["list"], manage_note: ["list"], manage_codex: ["list", "get"],
      manage_combat: ["status"], manage_condition: ["list"], manage_relationship: ["get"], resolve_mechanic: ["fate_roll", "fate_aspect", "fate_point", "fate_stress", "ironsworn_momentum", "ironsworn_move", "ironsworn_progress", "forged_action_roll", "forged_stress", "forged_downtime", "roll"],
      manage_belief: ["list", "get", "perception_list"], manage_identity: ["list", "snapshot"],
      manage_knowledge: ["index_status", "index_list", "graph_status", "graph_get", "graph_nodes", "graph_edges"],
      manage_agent: ["list", "get"], manage_context: ["discover"],
    };
    for (const [name, actions] of Object.entries(readActionHints)) {
      const tool = tools.find((t) => t.name === name);
      const props: Record<string, any> = (tool?.inputSchema && typeof tool.inputSchema === "object") ? (tool.inputSchema.properties ?? {}) : {};
      const actionEnum: string[] = props.action?.enum ?? [];
      for (const a of actions) {
        assert(actionEnum.includes(a), `${name} action enum missing '${a}'`);
      }
    }

    // Docs-as-code: the maintainer orientation must reflect the live surface.
    const agentsMd = readFileSync(join(ROOT, "holonovel", "AGENTS.md"), "utf-8");
    const docCount = agentsMd.match(/(\d+)\s+action-discriminator tools/);
    assert(docCount !== null, "holonovel/AGENTS.md is missing the tool-surface count line");
    assert(parseInt(docCount![1], 10) === tools.length, `holonovel/AGENTS.md tool count (${docCount![1]}) drifted from the live surface (${tools.length})`);
  });

  let toolsWithDescription = 0;
  let describedParams = 0;
  const violations: string[] = [];

  for (const t of tools) {
    const desc = typeof t.description === "string" ? t.description : "";
    if (!desc.includes("Use when") || !desc.includes("Do NOT use")) {
      violations.push(`${t.name}: description missing three-clause structure`);
    } else {
      toolsWithDescription++;
    }
    const props = (t.inputSchema && typeof t.inputSchema === "object" && t.inputSchema.properties) || {};
    for (const [key, prop] of Object.entries(props)) {
      const p = prop as any;
      if (!p || typeof p.description !== "string" || p.description.trim() === "") {
        violations.push(`${t.name}.${key}: parameter missing description`);
      } else {
        describedParams++;
      }
    }
  }

  await test(`T509/REQ-427+REQ-024: all ${tools.length} tools carry three-clause descriptions and described parameters`, () => {
    assert(violations.length === 0, `${violations.length} violations:\n  ${violations.slice(0, 20).join("\n  ")}`);
    assert(toolsWithDescription === tools.length, "not every tool has a three-clause description");
  });
  console.log(`    (${toolsWithDescription}/${tools.length} tools conformant; ${describedParams} parameters described)`);

  // ── T642 (REQ-024c, REQ-548b): tool-definition authoring standard — no
  // schema-restating parameter enumeration, title length, description budget,
  // and documented output-schema fields.
  await test(`T642/REQ-024c+REQ-548b: all ${tools.length} tools meet the authoring standard`, async () => {
    const budget = recordedDescriptionBudget();
    const defects: string[] = [];
    for (const t of tools) {
      const desc = typeof t.description === "string" ? t.description : "";
      const title = typeof t.title === "string" ? t.title : "";
      const bytes = Buffer.byteLength(desc, "utf-8");
      if (desc.includes("Parameters by action")) defects.push(`${t.name}: restates schema parameters (REQ-024c)`);
      if (bytes > budget) defects.push(`${t.name}: description ${bytes}B exceeds budget ${budget}B`);
      if (title.length < t.name.length) defects.push(`${t.name}: title '${title}' shorter than name`);
      const out: any = t.outputSchema;
      const props: Record<string, any> = out && typeof out === "object" ? (out.properties ?? {}) : {};
      if (Object.keys(props).length === 0) defects.push(`${t.name}: output schema has no documented fields`);
      for (const [k, v] of Object.entries(props)) {
        const d = v?.description;
        if (typeof d !== "string" || d.trim() === "") defects.push(`${t.name}: output field '${k}' undocumented`);
      }
    }
    assert(defects.length === 0, `${defects.length} authoring-standard defects:\n  ${defects.slice(0, 20).join("\n  ")}`);
    console.log(`    (${tools.length} tools within ${budget}B budget; output fields documented)`);
    // REQ-450/REQ-025 — runtime mirror of the static lint, reported in spec_health.
    const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
    const q = health.host_tool_quality;
    assert(q && typeof q.checked === "number", "spec_health.host_tool_quality missing");
    assert(q.defective === 0, `host tool quality defects: ${JSON.stringify(q.defects)}`);
  });

  // ── T644 (REQ-552): deterministic TDQS conformance over the live surface.
  await test(`T644/REQ-552: spec_health.tdqs reports every registered tool at or above the passing tier`, async () => {
    const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
    const t = health.tdqs;
    assert(t && typeof t === "object", "spec_health.tdqs missing (REQ-552)");
    assert(t.tool_count === tools.length, `tdqs.tool_count ${t.tool_count} != registered ${tools.length}`);
    assert(typeof t.mean_tdqs === "number" && typeof t.min_tdqs === "number", "tdqs mean/min missing");
    assert(["A", "B", "C", "D", "F"].includes(t.description_quality_tier), `bad tier '${t.description_quality_tier}'`);
    assert(Array.isArray(t.below_passing) && t.below_passing.length === 0, `tools below passing tier: ${JSON.stringify(t.below_passing)}`);
    assert(t.hard_gate_defects && typeof t.hard_gate_defects === "object", "tdqs.hard_gate_defects missing");
  });

  // ── T679 (REQ-552): the deterministic proxies are reported and the
  // authoritative external score is recorded; no proxy-5.0 tautology.
  await test(`T679/REQ-552: proxies are reported and the external score record is present`, async () => {
    const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
    const t = health.tdqs;
    assert(typeof t.mean_tdqs === "number" && typeof t.min_tdqs === "number", "tdqs mean/min missing");
    assert(["A", "B", "C", "D", "F"].includes(t.description_quality_tier), `bad tier '${t.description_quality_tier}'`);
    assert(t.coherence && typeof t.coherence.disambiguation === "number", "coherence proxies missing");
    const siblings = tools.map((tool) => tool.name);
    const scores = tools.map((tool) => scoreTool(tool, siblings, recordedDescriptionBudget()));
    assert(scores.length === tools.length, "static proxy did not cover every tool");
    assert(scores.every((score) => score.tdqs >= 3), `tools below the passing tier: ${scores.filter((s) => s.tdqs < 3).map((s) => s.name).join(", ")}`);
    const scoreboard = JSON.parse(readFileSync(join(ROOT, "spec", "audit", "tdqs-scoreboard.json"), "utf-8"));
    assert(Array.isArray(scoreboard.captures) && scoreboard.captures.length > 0, "external TDQS scoreboard is missing captures");
    const captured = scoreboard.captures.at(-1).tool_count;
    assert(Number.isInteger(captured) && captured > 0, "external TDQS scoreboard capture has no tool count");
    // REQ-552 — the live surface matches the recorded budget; an external
    // capture predates later surface changes until it is re-evaluated, so a
    // stale count is reported rather than treated as a live-surface defect.
    const decisions = readFileSync(join(ROOT, "holonovel", "DECISIONS.md"), "utf-8");
    const budget = decisions.match(/\*\*Recorded tool budget:\*\* (\d+) listed/);
    assert(budget !== null, "holonovel/DECISIONS.md is missing the recorded tool budget line");
    assert(parseInt(budget![1], 10) === tools.length, `recorded tool budget (${budget![1]}) disagrees with the live surface (${tools.length})`);
    if (captured !== tools.length) {
      console.log(`  (external TDQS capture records ${captured} tools; live surface ${tools.length} — re-capture pending)`);
    }
  });

  await test(`T680/REQ-552: live and static proxies agree`, async () => {
    const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
    const siblings = tools.map((tool) => tool.name);
    const scores = tools.map((tool) => scoreTool(tool, siblings, recordedDescriptionBudget()));
    const mean = Number((scores.reduce((sum, score) => sum + score.tdqs, 0) / scores.length).toFixed(1));
    const min = Math.min(...scores.map((score) => score.tdqs));
    assert(health.tdqs.mean_tdqs === mean, `live mean ${health.tdqs.mean_tdqs} != static ${mean}`);
    assert(health.tdqs.min_tdqs === min, `live min ${health.tdqs.min_tdqs} != static ${min}`);
  });

  await test("T730/REQ-552: the committed external TDQS scoreboard validates", () => {
    const result = spawnSync("npx", ["tsx", join(ROOT, "scripts", "check-tdqs-scoreboard.ts")], { cwd: ROOT, encoding: "utf-8" });
    assert(result.status === 0, `tdqs-scoreboard gate failed: ${result.stdout ?? ""}${result.stderr ?? ""}`);
  });

  // ── T645 (REQ-553): hard gates — missing, tautological, contradiction.
  await test("T645/REQ-553: missing, tautological, and annotation-contradicting definitions fail the hard gates", () => {
    const missing = applyHardGates({ name: "no_desc", description: "  " });
    assert(missing.some((f) => f.gate === "No Description"), "missing description not flagged");
    assert(missing.every((f) => typeof f.remedy === "string" && f.remedy.length > 0), "missing description lacks a remedy");
    const tautology = applyHardGates({ name: "manage_note", description: "manage_note" });
    assert(tautology.some((f) => f.gate === "Tautological Description"), "tautology not flagged");
    assert(tautology.every((f) => typeof f.remedy === "string" && f.remedy.length > 0), "tautology lacks a remedy");
    const contradiction = applyHardGates({ name: "lookup_spell", description: "Creates a new record.", annotations: { readOnlyHint: true } });
    assert(contradiction.some((f) => f.gate === "Annotation Contradiction"), "annotation contradiction not flagged");
    assert(contradiction.every((f) => f.remedy.includes("align")), "contradiction lacks an alignment remedy");
  });

  // T645/REQ-553 — truthful mutation detection: negation, semicolon clauses,
  // listed descriptive compounds, makes/mutates predicates, and sentence-scoped
  // read-only claims.
  await test("T645/REQ-553: negation, compounds, and sentence-scoped claims are evaluated truthfully", () => {
    const readOnly = (description: string) =>
      applyHardGates({ name: "lookup_thing", description, annotations: { readOnlyHint: true } });
    const writing = (description: string) =>
      applyHardGates({ name: "manage_note", description, annotations: { readOnlyHint: false } });
    for (const description of [
      "Reads the table and persists nothing.",
      "Returns the install location of the package.",
      "Does not create records.",
      "Writes no state; reads the index.",
      "Does not create records; reads the table.",
      "Lists installed packages without updating state.",
      "Mutates no Novel state.",
    ]) {
      assert(readOnly(description).length === 0, `read-only description flagged: ${description}: ${JSON.stringify(readOnly(description))}`);
    }
    for (const description of [
      "Makes a new record.",
      "Mutates the state.",
      "Does not write; updates state.",
      "Returns records and makes a new record.",
    ]) {
      assert(readOnly(description).some((f) => f.gate === "Annotation Contradiction"), `mutation not flagged: ${description}`);
    }
    for (const description of ["This tool is read-only.", "This operation is read-only.", "Does not mutate state."]) {
      assert(writing(description).some((f) => f.gate === "Annotation Contradiction"), `read-only claim not flagged: ${description}`);
    }
    for (const description of ["Read-only actions (list) do not mutate state."]) {
      assert(writing(description).length === 0, `guard description flagged: ${description}: ${JSON.stringify(writing(description))}`);
    }
  });

  await test("T645/REQ-553: conformant and guard definitions stay green", () => {
    assert(applyHardGates({ name: "manage_note", description: "Set a note. Use when: recording. Do NOT use when: manage_lore.", annotations: { readOnlyHint: false } }).length === 0, "conformant definition flagged");
    assert(applyHardGates({ name: "manage_note", description: "Returns the list; list is read-only.", annotations: { readOnlyHint: false } }).length === 0, "list read-only guard flagged");
    assert(applyHardGates({ name: "lookup_thing", description: "This tool is read-only.", annotations: { readOnlyHint: true } }).length === 0, "truthful read-only claim flagged");
  });

  // ── T646 (REQ-554): server tool-surface coherence proxies.
  await test("T646/REQ-554: coherence proxies report one naming convention and no undisambiguated overlap", async () => {
    const health = JSON.parse(await call(proc, "manage_diagnostics", { action: "health" }));
    const c = health.tdqs?.coherence;
    assert(c && typeof c === "object", "spec_health.tdqs.coherence missing (REQ-554)");
    for (const k of ["disambiguation", "namingConsistency", "toolCountAppropriateness", "completeness", "coherence"]) {
      assert(typeof c[k] === "number", `coherence.${k} missing`);
    }
    assert(c.namingConsistency === 5, `naming consistency ${c.namingConsistency}/5 — a host name deviates from verb_noun`);
    assert(Array.isArray(c.overlappingPairs) && c.overlappingPairs.length === 0, `overlapping pairs: ${JSON.stringify(c.overlappingPairs)}`);
    assert(Array.isArray(c.mutualPairs), "coherence mutualPairs missing");
    assert(Array.isArray(c.unresolvedPairs) && c.unresolvedPairs.length === 0, `unresolved mutual pairs: ${JSON.stringify(c.unresolvedPairs)}`);
  });

  // ── T647 (REQ-555): invocation cost and shadow candidates.
  await test("T647/REQ-555: shadow candidates derive from required-subtree invocation cost", () => {
    const cheap = { name: "get_stat", description: "Return a single stat for a player and season.", inputSchema: { type: "object", required: ["a", "b", "c", "d"], properties: { a: { type: "string" }, b: { type: "string" }, c: { type: "string" }, d: { type: "string" } } } };
    const expensive = { name: "query_panel", description: "Return a single stat for a player and season, with qualifiers.", inputSchema: { type: "object", required: ["sel"], properties: { sel: { type: "object", required: ["population", "window", "measure", "operation"], properties: { population: { type: "string" }, window: { type: "string" }, measure: { type: "object", required: ["kind"], properties: { kind: { type: "string" } } }, operation: { type: "string" } } } } } };
    assert(computeContextSignals(cheap).invocationCost === 4, "flat four-scalar cost should be 4");
    assert(computeContextSignals(expensive).invocationCost > computeContextSignals(cheap).invocationCost, "nested query should cost more");
    const risks = shadowCandidates([cheap, expensive]);
    assert(risks.length === 1 && risks[0].tool === "query_panel" && risks[0].cheaperSibling === "get_stat", `expected query_panel shadowed by get_stat, got ${JSON.stringify(risks)}`);
    const nonOverlap = shadowCandidates([cheap, { ...expensive, description: "Aggregate measure variance across windows." }]);
    assert(nonOverlap.length === 0, `non-overlapping pair should report no risk, got ${JSON.stringify(nonOverlap)}`);
  });

  // ── T151 (REQ-137a/REQ-137b): the DECISIONS.md gate-classification table
  // enumerates every registered tool exactly once with a valid gate, and the
  // badge-filtered `tools/list` output matches the table's Gate column.
  await test("T151/REQ-137a+REQ-137b+REQ-032c: gate table covers the registry; tools/list is badge-filtered", async () => {
    const md = readFileSync(join(ROOT, "holonovel", "DECISIONS.md"), "utf-8");
    const start = md.indexOf("## Gate classification");
    assert(start !== -1, "DECISIONS.md is missing the '## Gate classification' section");
    const nextHeading = md.indexOf("\n### ", start + 1);
    const section = nextHeading === -1 ? md.slice(start) : md.slice(start, nextHeading);
    const rows = new Map<string, string>();
    for (const line of section.split("\n")) {
      const m = line.match(/^\|\s*`([^`]+)`\s*\|\s*([^|]+?)\s*\|/);
      if (m) rows.set(m[1], m[2].trim());
    }
    const valid = new Set(["un-gated", "GM-only", "Player"]);
    for (const [name, gate] of rows) {
      assert(valid.has(gate), `${name} has invalid gate '${gate}'`);
    }
    for (const t of tools) {
      assert(rows.has(t.name), `gate-classification table missing '${t.name}'`);
    }
    assert(rows.size === tools.length, `gate table has ${rows.size} rows for ${tools.length} tools`);
    assert(rows.get("set_badge") === "un-gated", "set_badge must be un-gated");
    const playerOnly = [...rows].filter(([, g]) => g === "Player").map(([n]) => n);
    const gmOnly = new Set([...rows].filter(([, g]) => g === "GM-only").map(([n]) => n));
    for (const n of playerOnly) assert(!gmOnly.has(n), `${n} classified as both Player-only and GM-only`);

    // REQ-137b — tools/list filtering. Badge state lives on the active Novel.
    await call(proc, "manage_novel", { action: "create", name: "t151-gate" });
    await call(proc, "set_badge", { badge: "player" });
    const playerNames = new Set(((await send(proc, { method: "tools/list", params: {} })).result?.tools ?? []).map((t: any) => t.name));
    for (const n of gmOnly) assert(!playerNames.has(n), `Player tools/list must exclude GM-only '${n}'`);
    assert(playerNames.has("set_badge"), "set_badge must appear in Player tools/list");
    await call(proc, "set_badge", { badge: "game_master" });
    const gmNames = new Set(((await send(proc, { method: "tools/list", params: {} })).result?.tools ?? []).map((t: any) => t.name));
    for (const n of gmOnly) assert(gmNames.has(n), `GM tools/list must include GM-only '${n}'`);
    assert(gmNames.size === tools.length, `GM tools/list has ${gmNames.size} tools, expected ${tools.length}`);

    // REQ-032c — Observer tools/list is the read-only subset: every listed tool
    // holds at least one registry-read action, or is the always-callable
    // set_badge.
    await call(proc, "set_badge", { badge: "observer" });
    const observerNames = new Set(((await send(proc, { method: "tools/list", params: {} })).result?.tools ?? []).map((t: any) => t.name));
    assert(observerNames.has("set_badge"), "set_badge must appear in Observer tools/list");
    for (const n of ["take_turn", "manage_context", "manage_character", "manage_npc"]) {
      assert(observerNames.has(n), `Observer tools/list must include read tool '${n}'`);
    }
    for (const n of ["manage_scene", "manage_history", "open_session", "close_session", "respond_decision", "manage_staging"]) {
      assert(!observerNames.has(n), `Observer tools/list must exclude write-only tool '${n}'`);
    }
    assert(observerNames.size < gmNames.size, "Observer tools/list must be a strict subset of the GM catalog");
    const surface = JSON.parse(readFileSync(join(process.cwd(), "tool-surface-registry.json"), "utf-8"));
    for (const n of observerNames) {
      if (n === "set_badge") continue;
      const hasRead = Object.entries(surface.actions).some(([k, v]: any) => (k === n || k.startsWith(`${n}.`)) && v.mutation_class === "read");
      assert(hasRead, `Observer tools/list listed '${n}' with no read action`);
    }
    await call(proc, "set_badge", { badge: "game_master" });
  });

  proc.kill("SIGKILL");

  // ── T512 ────────────────────────────────────────────────────────────
  const badLookup = {
    name: "bad_lookup", title: "",
    description: "Look up.",
    kind: "lookup", group: "lookup", phases: ["none", "setup", "scene", "combat", "downtime", "closed"], mutation_class: "read", collection: "concepts",
    inputSchema: { type: "object", properties: { key: { type: "string" } } },
  };
  const goodRoll = {
    name: "good_roll", title: "Roll Check",
    description: "Roll a check. Use when: resolving a check. Do NOT use when: looking things up.",
    kind: "roll", group: "resolve", phases: ["scene", "combat", "downtime"], mutation_class: "read",
    inputSchema: { type: "object", properties: { dice: { type: "string", description: "Dice notation, e.g. 1d20." } } },
  };

  seedTQPackage([badLookup, goodRoll]);
  const proc2 = await boot();
  const list2 = await send(proc2, { method: "tools/list", params: { _meta: { scope: "all" } } });
  const names2 = new Set(((list2.result?.tools ?? []) as any[]).map((t: any) => t.name));
  const health = JSON.parse(await call(proc2, "manage_diagnostics", { action: "health" }));

  await test("T512/REQ-430: non-conformant ruleset tool flagged in spec_health without blocking registration", () => {
    assert(names2.has("tqtest_bad_lookup"), "bad_lookup tool not registered");
    assert(names2.has("tqtest_good_roll"), "good_roll tool not registered");
    const alerts: any[] = health.ruleset_package_alerts ?? [];
    const tq = alerts.filter((a) => String(a.reason ?? "").startsWith("[tool-quality]"));
    const bad = tq.find((a) => String(a.reason).includes("bad_lookup"));
    if (!bad) throw new Error(`bad_lookup not flagged: ${JSON.stringify(tq)}`);
    if (!String(bad.reason).includes("missing")) throw new Error(`flag lacks a defect: ${JSON.stringify(bad)}`);
    const counts = health.ruleset_tool_quality;
    if (!counts || counts.conformant !== 1 || counts.non_conformant !== 1) {
      throw new Error(`unexpected tool-quality counts: ${JSON.stringify(counts)}`);
    }
  });
  proc2.kill("SIGKILL");

  // Re-seed conformant (fix the bad tool) and assert the flag clears.
  seedTQPackage([
    { ...badLookup, title: "Bad Lookup Fixed", description: "Look up. Use when: needing an entry. Do NOT use when: rolling.", inputSchema: { type: "object", properties: { key: { type: "string", description: "The entry key." } } } },
    goodRoll,
  ]);
  const proc3 = await boot();
  const health3 = JSON.parse(await call(proc3, "manage_diagnostics", { action: "health" }));
  await test("T512/REQ-430: conformant rebuild clears the tool-quality flag", () => {
    const counts = health3.ruleset_tool_quality;
    if (!counts || counts.conformant !== 2 || counts.non_conformant !== 0) {
      throw new Error(`flag did not clear: ${JSON.stringify(counts)}`);
    }
    const tq = (health3.ruleset_package_alerts ?? []).filter((a: any) => String(a.reason ?? "").startsWith("[tool-quality]"));
    if (tq.length !== 0) throw new Error(`residual tool-quality alerts: ${JSON.stringify(tq)}`);
  });
  await test("T644/REQ-552: ruleset_tool_quality reports per-tool TDQS proxies and aggregates without hydration", () => {
    const rq = health3.ruleset_tool_quality;
    assert(rq && typeof rq === "object", "spec_health.ruleset_tool_quality missing");
    assert(rq.conformant === 2 && rq.non_conformant === 0, `unexpected conformant counts: ${JSON.stringify(rq)}`);
    assert(rq.tool_count === 2, `ruleset_tool_quality.tool_count ${rq.tool_count} != 2`);
    assert(typeof rq.mean_tdqs === "number" && typeof rq.min_tdqs === "number", "ruleset_tool_quality mean/min missing");
    assert(typeof rq.description_quality === "number", "ruleset_tool_quality.description_quality missing");
    assert(["A", "B", "C", "D", "F"].includes(rq.description_quality_tier), `bad description tier '${rq.description_quality_tier}'`);
    assert(rq.description_quality_tier === computeTier(rq.description_quality), "description tier disagrees with description quality");
    assert(Array.isArray(rq.below_passing) && rq.below_passing.length === 0, `ruleset tools below passing: ${JSON.stringify(rq.below_passing)}`);
    assert(rq.hard_gate_defects && Object.keys(rq.hard_gate_defects).length === 0, `ruleset hard-gate defects: ${JSON.stringify(rq.hard_gate_defects)}`);
    assert(Array.isArray(rq.tools) && rq.tools.length === 2, "ruleset_tool_quality.tools missing");
    const dimensionKeys = ["purpose_clarity", "usage_guidelines", "behavioral_transparency", "parameter_semantics", "conciseness_structure", "contextual_completeness"];
    const names = rq.tools.map((e: any) => e.name);
    assert(JSON.stringify(names) === JSON.stringify([...names].sort()), "ruleset_tool_quality.tools is not sorted by registered name");
    for (const entry of rq.tools) {
      assert(entry.slug === "tqtest", `unexpected entry slug '${entry.slug}'`);
      assert(entry.name === `tqtest_${entry.tool}`, `registered name mismatch '${entry.name}' for '${entry.tool}'`);
      assert(typeof entry.title === "string" && entry.title.length > 0, `entry title missing for ${entry.name}`);
      assert(entry.conformant === true && Array.isArray(entry.defects) && entry.defects.length === 0, `entry not conformant: ${JSON.stringify(entry)}`);
      assert(entry.scores && typeof entry.scores === "object", `entry scores missing for ${entry.name}`);
      for (const k of dimensionKeys) assert(typeof entry.scores[k] === "number", `entry ${entry.name} missing proxy ${k}`);
      assert(typeof entry.tdqs === "number" && typeof entry.tier === "string", `entry score/tier missing for ${entry.name}`);
      assert(entry.tier <= "B", `entry ${entry.name} tier ${entry.tier} below passing`);
      assert(Array.isArray(entry.smells) && Array.isArray(entry.hard_gates), `entry smells/hard_gates missing for ${entry.name}`);
    }
    const mean = Math.round((rq.tools.reduce((s: number, e: any) => s + e.tdqs, 0) / rq.tools.length) * 10) / 10;
    const min = Math.min(...rq.tools.map((e: any) => e.tdqs));
    assert(rq.mean_tdqs === mean, `mean_tdqs ${rq.mean_tdqs} != ${mean}`);
    assert(rq.min_tdqs === min, `min_tdqs ${rq.min_tdqs} != ${min}`);
    const pkg = rq.packages?.tqtest;
    assert(pkg && pkg.slug === "tqtest", "ruleset_tool_quality.packages.tqtest missing");
    assert(pkg.tool_count === 2 && pkg.conformant === 2 && pkg.non_conformant === 0, `unexpected tqtest package breakdown: ${JSON.stringify(pkg)}`);
    assert(pkg.mean_tdqs === rq.mean_tdqs && pkg.min_tdqs === rq.min_tdqs, "tqtest package aggregates disagree with top level");
    assert(pkg.description_quality === rq.description_quality && pkg.description_quality_tier === rq.description_quality_tier, "tqtest package description quality disagrees with top level");
    assert(Array.isArray(pkg.below_passing) && pkg.below_passing.length === 0, `tqtest package below passing: ${JSON.stringify(pkg.below_passing)}`);
    assert(pkg.hard_gate_defects && Object.keys(pkg.hard_gate_defects).length === 0, `tqtest package hard-gate defects: ${JSON.stringify(pkg.hard_gate_defects)}`);
    assert(Array.isArray(pkg.tools) && pkg.tools.length === 2, "tqtest package tools missing");
    assert(Array.isArray(rq.load_errors) && rq.load_errors.length === 0, `unexpected load errors: ${JSON.stringify(rq.load_errors)}`);
  });
  proc3.kill("SIGKILL");

  // T644/T646 — test-only weak fixture and malformed package.
  const weakTool = {
    name: "weak_one", title: "Weak Tool", description: "weak_one", kind: "lookup",
    group: "lookup", phases: ["none", "setup", "scene", "combat", "downtime", "closed"], mutation_class: "read",
    inputSchema: { type: "object", properties: { key: { type: "string" } } },
  };
  seedTQPackage([weakTool], "tqweak");
  seedTQPackage([], "tqbroken", "{ not valid json");
  const proc4 = await boot();
  const health4 = JSON.parse(await call(proc4, "manage_diagnostics", { action: "health" }));

  await test("T644/REQ-552: weak ruleset fixture falls below passing with a distinct tool-quality alert", () => {
    const rq = health4.ruleset_tool_quality;
    const weakName = "tqweak_weak_one";
    assert(rq && typeof rq === "object", "spec_health.ruleset_tool_quality missing");
    assert(Array.isArray(rq.tools) && rq.tools.length === 3, `expected 3 ruleset tools, got ${JSON.stringify(rq.tools?.length)}`);
    assert(Array.isArray(rq.below_passing) && rq.below_passing.includes(weakName), `weak tool not in below_passing: ${JSON.stringify(rq.below_passing)}`);
    assert(Array.isArray(rq.hard_gate_defects?.[weakName]) && rq.hard_gate_defects[weakName].length > 0, "weak tool hard-gate defects missing");
    const entry = rq.tools.find((e: any) => e.name === weakName);
    assert(entry, "weak tool entry missing");
    assert(entry.tier > "B", `weak tool tier ${entry.tier} is passing`);
    assert(entry.conformant === false && Array.isArray(entry.defects) && entry.defects.length > 0, "weak tool not flagged non-conformant");
    assert(Array.isArray(entry.smells) && entry.smells.length > 0, "weak tool smells missing");
    assert(Array.isArray(entry.hard_gates) && entry.hard_gates.some((g: any) => g.gate === "Tautological Description"), "weak tool tautology hard gate missing");
    assert(typeof entry.tdqs === "number" && typeof entry.tier === "string", "weak tool score/tier missing");
    assert(rq.conformant === 2 && rq.non_conformant === 1, `unexpected aggregate conformant counts: ${JSON.stringify({ conformant: rq.conformant, non_conformant: rq.non_conformant })}`);
    const pkg = rq.packages?.tqweak;
    assert(pkg && pkg.slug === "tqweak", "tqweak package breakdown missing");
    assert(pkg.tool_count === 1 && pkg.conformant === 0 && pkg.non_conformant === 1, `unexpected tqweak breakdown: ${JSON.stringify(pkg)}`);
    assert(Array.isArray(pkg.below_passing) && pkg.below_passing.includes(weakName), "weak tool missing from package below_passing");
    assert(Array.isArray(pkg.hard_gate_defects?.[weakName]) && pkg.hard_gate_defects[weakName].length > 0, "weak tool missing from package hard_gate_defects");
    const alerts = (health4.ruleset_package_alerts ?? []).filter((a: any) => a.slug === "tqweak" && String(a.reason ?? "").startsWith("[tool-quality]"));
    assert(alerts.length === 1 && String(alerts[0].reason).includes("weak_one"), `weak tool-quality alert missing: ${JSON.stringify(alerts)}`);
  });

  await test("T644/REQ-552: malformed ruleset tools.json yields one load-error alert and load_errors entry", () => {
    const alerts = health4.ruleset_package_alerts ?? [];
    const brokenLoad = alerts.filter((a: any) => a.slug === "tqbroken" && String(a.reason ?? "").startsWith("[load-rejected]"));
    assert(brokenLoad.length === 1, `expected one load-rejected alert for tqbroken, got ${JSON.stringify(brokenLoad)}`);
    assert(String(brokenLoad[0].reason).includes("tqbroken") && String(brokenLoad[0].reason).includes("tools.json"), `load-error alert does not name slug and tools.json: ${JSON.stringify(brokenLoad[0])}`);
    const brokenQuality = alerts.filter((a: any) => a.slug === "tqbroken" && String(a.reason ?? "").startsWith("[tool-quality]"));
    assert(brokenQuality.length === 0, `malformed package emitted a tool-quality alert: ${JSON.stringify(brokenQuality)}`);
    const rq = health4.ruleset_tool_quality;
    assert(Array.isArray(rq?.load_errors), "ruleset_tool_quality.load_errors missing");
    const errors = rq.load_errors.filter((e: any) => e.slug === "tqbroken");
    assert(errors.length === 1 && String(errors[0].reason).includes("tools.json"), `tqbroken load_errors entry missing: ${JSON.stringify(rq.load_errors)}`);
    assert(rq.load_errors.every((e: any, i: number, arr: any[]) => i === 0 || String(arr[i - 1].slug) <= String(e.slug)), "load_errors is not sorted by slug");
  });

  await test("T646/REQ-554: ruleset tools stay out of host-scoped spec_health.tdqs", () => {
    const t = health4.tdqs;
    assert(t && t.scope === "host", `spec_health.tdqs.scope '${t?.scope}' is not host`);
    assert(t.tool_count === tools.length, `host tdqs.tool_count ${t.tool_count} != host tools ${tools.length}`);
    const rulesetNames = (health4.ruleset_tool_quality?.tools ?? []).map((e: any) => e.name) as string[];
    assert(rulesetNames.length === 3, `expected 3 ruleset tools in report, got ${rulesetNames.length}`);
    for (const slug of ["tqtest", "tqweak", "tqbroken"]) {
      const prefix = `${slug}_`;
      assert(!t.below_passing.some((n: string) => n.startsWith(prefix)), `ruleset tool leaked into host below_passing: ${JSON.stringify(t.below_passing)}`);
      assert(!Object.keys(t.hard_gate_defects ?? {}).some((n) => n.startsWith(prefix)), `ruleset tool leaked into host hard_gate_defects: ${JSON.stringify(Object.keys(t.hard_gate_defects ?? {}))}`);
    }
    assert(!rulesetNames.some((n) => t.below_passing.includes(n)), "ruleset tool leaked into host below_passing");
    assert(!rulesetNames.some((n) => n in (t.hard_gate_defects ?? {})), "ruleset tool leaked into host hard_gate_defects");
  });
  proc4.kill("SIGKILL");

  // ── T648 (REQ-430): build-time ruleset package conformance gate.
  await test("T648/REQ-430: the package gate refuses a non-conformant tools.json and passes a conformant one", () => {
    const gate = join(ROOT, "scripts", "check-ruleset-package.ts");
    const badDir = mkdtempSync(join(tmpdir(), "holonovel-ruleset-bad-"));
    const goodDir = mkdtempSync(join(tmpdir(), "holonovel-ruleset-good-"));
    writeFileSync(join(badDir, "tools.json"), JSON.stringify([
      { name: "lookup_spell", title: "Spells", description: "Look up a spell. Use when: casting. Do NOT use when: rolling.", kind: "lookup", group: "lookup", phases: ["none", "setup", "scene", "combat", "downtime", "closed"], mutation_class: "read", inputSchema: { type: "object", properties: { key: { type: "string" } } } },
    ]));
    writeFileSync(join(goodDir, "tools.json"), JSON.stringify([
      { name: "lookup_spell", title: "Spells", description: "Look up a spell. Use when: casting. Do NOT use when: rolling.", kind: "lookup", group: "lookup", phases: ["none", "setup", "scene", "combat", "downtime", "closed"], mutation_class: "read", inputSchema: { type: "object", properties: { key: { type: "string", description: "The spell key." } } } },
    ]));
    const bad = spawnSync("npx", ["tsx", gate, badDir], { cwd: ROOT, encoding: "utf-8" });
    assert(bad.status === 1, `non-conformant package should exit 1, got ${bad.status}: ${bad.stdout}${bad.stderr}`);
    assert(String(bad.stderr).includes("lookup_spell"), "gate did not name the offending tool");
    const badFailLines = String(bad.stderr).split("\n").filter((line) => line.startsWith("FAIL: "));
    assert(badFailLines.length > 0, `package gate printed no FAIL line: ${bad.stderr}`);
    assert(badFailLines.every((line) => line.includes("fix:")), `package gate failure lacks a remedy: ${bad.stderr}`);
    const good = spawnSync("npx", ["tsx", gate, goodDir], { cwd: ROOT, encoding: "utf-8" });
    assert(good.status === 0, `conformant package should exit 0, got ${good.status}: ${good.stdout}${good.stderr}`);
    // REQ-430 — the aggregate package budget is a hard gate: a tiny configured
    // budget refuses an otherwise conformant package.
    const over = spawnSync("npx", ["tsx", gate, goodDir], { cwd: ROOT, encoding: "utf-8", env: { ...process.env, TTRPG_PACKAGE_TOOL_BUDGET: "5" } });
    assert(over.status === 1, `over-budget package should exit 1, got ${over.status}`);
    assert(String(over.stderr).includes("aggregate tool budget"), "gate did not name the aggregate budget defect");
    assert(String(over.stderr).includes("fix:"), `aggregate budget failure lacks a remedy: ${over.stderr}`);
    // REQ-673 — missing mutation_class and an over-ten group both refuse with a remedy.
    const missingDir = mkdtempSync(join(tmpdir(), "holonovel-ruleset-missing-mc-"));
    writeFileSync(join(missingDir, "tools.json"), JSON.stringify([
      { name: "lookup_spell", title: "Spells", description: "Look up a spell. Use when: casting. Do NOT use when: rolling.", kind: "lookup", group: "lookup", phases: ["none", "setup", "scene", "combat", "downtime", "closed"], inputSchema: { type: "object", properties: { key: { type: "string", description: "The spell key." } } } },
    ]));
    const missing = spawnSync("npx", ["tsx", gate, missingDir], { cwd: ROOT, encoding: "utf-8" });
    assert(missing.status === 1, `missing mutation_class should exit 1, got ${missing.status}: ${missing.stderr}`);
    assert(String(missing.stderr).includes("lookup_spell") && String(missing.stderr).includes("mutation_class"), `gate did not name tool and mutation_class: ${missing.stderr}`);
    assert(String(missing.stderr).split("\n").filter((l) => l.startsWith("FAIL: ")).every((l) => l.includes("fix:")), `missing mutation_class failure lacks a remedy: ${missing.stderr}`);
    const overDir = mkdtempSync(join(tmpdir(), "holonovel-ruleset-over-ten-"));
    const overTools = Array.from({ length: 11 }, (_, i) => ({
      name: `over_${i}`, title: `Over Tool ${i}`,
      description: `Look up over entry ${i}. Use when: testing group balance ${i}. Do NOT use when: another entry is needed — use over_0.`,
      kind: "lookup", group: "lookup", phases: ["none", "setup", "scene", "combat", "downtime", "closed"], mutation_class: "read",
      inputSchema: { type: "object", properties: { key: { type: "string", description: "Entry key." } } },
    }));
    writeFileSync(join(overDir, "tools.json"), JSON.stringify(overTools));
    const overTen = spawnSync("npx", ["tsx", gate, overDir], { cwd: ROOT, encoding: "utf-8" });
    assert(overTen.status === 1, `over-ten group should exit 1, got ${overTen.status}: ${overTen.stderr}`);
    assert(String(overTen.stderr).includes("lookup") && String(overTen.stderr).includes("11"), `gate did not name group and count: ${overTen.stderr}`);
    assert(String(overTen.stderr).split("\n").filter((l) => l.startsWith("FAIL: ")).every((l) => l.includes("fix:")), `over-ten failure lacks a remedy: ${overTen.stderr}`);
  });

  // ── T828/REQ-673 — package surface declarations, legacy load, over-ten. ──
  const legacyTool = {
    name: "legacy_lookup", title: "Legacy Lookup",
    description: "Look up a legacy entry. Use when: testing a legacy package. Do NOT use when: rolling a check — use legacy_lookup.",
    kind: "lookup", group: "lookup", phases: ["none", "setup", "scene", "combat", "downtime", "closed"], collection: "concepts",
    inputSchema: { type: "object", properties: { key: { type: "string", description: "Entry key." } } },
  };
  seedTQPackage([legacyTool], "tqlegacy");
  const overTenTools = Array.from({ length: 11 }, (_, i) => ({
    name: `over_${i}`, title: `Over Tool ${i}`,
    description: `Look up over entry ${i}. Use when: testing group balance ${i}. Do NOT use when: another entry is needed — use over_0.`,
    kind: "lookup", group: "lookup", phases: ["none", "setup", "scene", "combat", "downtime", "closed"], mutation_class: "read",
    inputSchema: { type: "object", properties: { key: { type: "string", description: "Entry key." } } },
  }));
  seedTQPackage(overTenTools, "tqover");
  seedTQPackage([{ ...legacyTool, name: "broken_removal", title: "Broken Removal" }], "tqbrokenrem", "{ not valid json");
  seedTQPackage([{ ...legacyTool, name: "corrupt_lookup", title: "Corrupt Lookup", mutation_class: "read" }], "tqcorruptrem", undefined, true);
  const proc5 = await boot();
  const health5 = JSON.parse(await call(proc5, "manage_diagnostics", { action: "health" }));

  await test("T828/REQ-673: legacy package missing mutation_class loads and is flagged without hydration", () => {
    assert(health5.rulesets_hydrated === 0, `health call hydrated packages: ${health5.rulesets_hydrated}`);
    assert(health5.ruleset_tool_quality?.packages?.tqlegacy, "legacy package did not load into tool-quality report");
    const alerts = (health5.ruleset_package_alerts ?? []).filter((a: any) => a.slug === "tqlegacy");
    assert(alerts.some((a: any) => String(a.reason).startsWith("[tool-quality]") && String(a.reason).includes("legacy_lookup") && String(a.reason).includes("missing mutation_class")), `legacy missing mutation_class not flagged: ${JSON.stringify(alerts)}`);
    const rebuilds = (health5.legacy_package_rebuilds ?? []).filter((a: any) => a.slug === "tqlegacy");
    assert(rebuilds.length > 0 && rebuilds.some((a: any) => a.tool === "legacy_lookup"), `legacy package not in legacy_package_rebuilds: ${JSON.stringify(health5.legacy_package_rebuilds)}`);
  });

  await test("T828/REQ-673: over-ten package loads flagged without blocking and is not a legacy rebuild", () => {
    assert(health5.rulesets_hydrated === 0, `over-ten health result hydrated packages: ${health5.rulesets_hydrated}`);
    const pkg = health5.ruleset_tool_quality?.packages?.tqover;
    assert(pkg && pkg.tool_count === 11, `over-ten package not loaded: ${JSON.stringify(pkg)}`);
    const alerts = (health5.ruleset_package_alerts ?? []).filter((a: any) => a.slug === "tqover");
    const groupAlert = alerts.find((a: any) => String(a.reason).startsWith("[tool-quality]") && String(a.reason).includes("lookup") && String(a.reason).includes("11"));
    assert(groupAlert, `over-ten group alert missing: ${JSON.stringify(alerts)}`);
    const rebuilds = (health5.legacy_package_rebuilds ?? []).filter((a: any) => a.slug === "tqover");
    assert(rebuilds.length === 0, `over-ten package wrongly reported as a legacy rebuild: ${JSON.stringify(rebuilds)}`);
  });

  await test("T828/REQ-673: removing flagged packages clears alerts and load failures", async () => {
    // Trigger a hydration failure so loadFailures records the corrupt package.
    const attempted = await call(proc5, "tqcorruptrem_corrupt_lookup", { key: "missing" });
    assert(attempted.includes("[STATE_CONFLICT]"), `corrupt package call did not refuse: ${attempted.slice(0, 160)}`);
    const before = JSON.parse(await call(proc5, "manage_diagnostics", { action: "health" }));
    assert((before.ruleset_package_alerts ?? []).some((a: any) => a.slug === "tqcorruptrem" && String(a.reason).startsWith("[load-rejected]")), "corrupt package load failure not flagged");
    assert((before.ruleset_tool_quality?.load_errors ?? []).some((e: any) => e.slug === "tqbrokenrem"), "malformed tools.json load error not reported");
    for (const slug of ["tqlegacy", "tqover", "tqbrokenrem", "tqcorruptrem"]) {
      const out = await call(proc5, "manage_ruleset", { action: "remove", slug });
      assert(out.includes("removed"), `remove ${slug} failed: ${out.slice(0, 160)}`);
    }
    const after = JSON.parse(await call(proc5, "manage_diagnostics", { action: "health" }));
    for (const slug of ["tqlegacy", "tqover", "tqbrokenrem", "tqcorruptrem"]) {
      assert(!(after.ruleset_package_alerts ?? []).some((a: any) => a.slug === slug), `stale alert remained after removing ${slug}: ${JSON.stringify((after.ruleset_package_alerts ?? []).filter((a: any) => a.slug === slug))}`);
      assert(!(after.legacy_package_rebuilds ?? []).some((a: any) => a.slug === slug), `stale legacy rebuild remained after removing ${slug}`);
      assert(!(after.ruleset_tool_quality?.load_errors ?? []).some((e: any) => e.slug === slug), `stale load error remained after removing ${slug}`);
      assert(!after.ruleset_tool_quality?.packages?.[slug], `stale package quality remained after removing ${slug}`);
    }
  });
  proc5.kill("SIGKILL");

  // ── T450 (REQ-388a–d) ───────────────────────────────────────────────
  const procT450 = await boot({ TTRPG_PACING_WINDOW: "6", TTRPG_NPC_AUTONOMY: "off", TTRPG_WORLD_REACTIVITY: "on" });
  const health450 = JSON.parse(await call(procT450, "manage_diagnostics", { action: "health" }));
  await test("T450/REQ-388: holodeck_config reports behavioral-config coverage", () => {
    const hc = health450.holodeck_config;
    assert(hc, "spec_health is missing holodeck_config");
    const specMd = readFileSync(join(ROOT, "holonovel.md"), "utf-8");
    const cfgStart = specMd.indexOf("### 7.6 Configuration surface");
    const cfgEnd = specMd.indexOf("### 7.7 State model", cfgStart);
    const behavioralCount = specMd.slice(cfgStart, cfgEnd).split("\n")
      .filter((l) => /^\|\s*`TTRPG_\w+`\s*\|/.test(l) && l.includes("Behavioral")).length;
    assert(hc.behavioral_total === behavioralCount, `behavioral_total ${hc.behavioral_total} != §7.6 count ${behavioralCount}`);
    assert(hc.behavioral_coupled === hc.behavioral_total, "behavioral_coupled must equal behavioral_total");
    assert(Array.isArray(hc.uncoupled) && hc.uncoupled.length === 0, "uncoupled must be empty");
    const paths = hc.natural_language_paths ?? {};
    for (const v of ["pacing_window", "npc_autonomy", "npc_mind", "world_reactivity", "story_beat_window", "campaign_memory_max_facts", "auto_record", "max_available_actions", "narration_validation", "state_gate"]) {
      assert(typeof paths[v] === "string" && paths[v].length > 0, `natural_language_paths missing ${v}`);
    }
    for (const v of ["belief_reconciliation", "belief_accept_threshold", "belief_decision_margin", "causal_validation", "causal_latent_transitions", "agent_autonomy", "climax_acceleration", "faction_autonomy_interval", "npc_urgency_threshold", "vow_suggestion_goal_min_chars"]) {
      assert(!(v in paths), `natural_language_paths must exclude mechanically-coupled ${v}`);
    }
    for (const v of ["max_npcs", "data_dir", "world_prominence", "novel_preview_chars"]) {
      assert(!(v in paths), `system/presentation ${v} must be absent`);
    }
  });
  procT450.kill("SIGKILL");

  // ── T510 ────────────────────────────────────────────────────────────
  const pkgJson = JSON.parse(readFileSync(join(ROOT, "holonovel", "package.json"), "utf-8"));
  const serverJson = JSON.parse(readFileSync(join(ROOT, "holonovel", "server.json"), "utf-8"));

  await test("T510/REQ-428: server.json version equals npm-canonical host version", () => {
    const canonical = npmCanonical(pkgJson.version);
    assert(serverJson.version === canonical, `server.json version ${serverJson.version} != canonical ${canonical}`);
    assert(serverJson.packages?.[0]?.version === canonical, `server.json package version mismatch`);
  });

  await test("T510/REQ-428: version-check gate passes against the committed manifest", () => {
    const r = spawnSync("npx", ["tsx", join(ROOT, "scripts", "version-check.ts")], {
      encoding: "utf-8",
      timeout: 30000,
    });
    assert(r.status === 0, `version-check exit ${r.status}: ${(r.stderr ?? "").slice(0, 500)}`);
  });

  // T510/REQ-428 — schema validation, not only version equality. The committed
  // manifest must satisfy the vendored registry schema, and each mutation must
  // be refused with a named error.
  const schema = JSON.parse(readFileSync(join(ROOT, "holonovel", "schemas", "mcp-server.schema.json"), "utf-8"));
  const mutate = (fn: (doc: typeof serverJson) => void): typeof serverJson => {
    const copy = JSON.parse(JSON.stringify(serverJson));
    fn(copy);
    return copy;
  };
  const cases: Array<[string, typeof serverJson, RegExp]> = [
    ["missing required name", mutate((doc) => { delete doc.name; }), /missing required 'name'/],
    ["non-string version", mutate((doc) => { doc.version = 7; }), /expected string/],
    ["transport outside the enum", mutate((doc) => { doc.packages[0].transport.type = "carrier-pigeon"; }), /not one of|does not match/],
  ];

  await test("T510/REQ-428: server.json validates against the vendored registry schema", () => {
    const result = validateManifest(serverJson, schema);
    assert(result.ok, `server.json invalid: ${result.errors.slice(0, 3).join("; ")}`);
    const unsupported = unsupportedKeywords(schema);
    assert(unsupported.length === 0, `schema uses unimplemented keys: ${unsupported.join(", ")}`);
  });

  for (const [label, doc, expected] of cases) {
    await test(`T510/REQ-428: schema validation refuses ${label}`, () => {
      const result = validateManifest(doc, schema);
      assert(!result.ok, "mutation unexpectedly validated");
      assert(result.errors.some((error) => expected.test(error)), `no named error: ${result.errors.join("; ")}`);
    });
  }

  await test("T510/REQ-428: the schema gate refuses an invalid manifest", () => {
    const scratch = mkdtempSync(join(tmpdir(), "manifest-gate-"));
    try {
      mkdirSync(join(scratch, "holonovel", "schemas"), { recursive: true });
      writeFileSync(join(scratch, "holonovel", "schemas", "mcp-server.schema.json"), JSON.stringify(schema));
      writeFileSync(join(scratch, "holonovel", "server.json"), JSON.stringify(cases[0][1]));
      const r = spawnSync("npx", ["tsx", join(ROOT, "scripts", "check-server-manifest.ts"), "--root", scratch], {
        encoding: "utf-8",
        timeout: 30000,
      });
      assert(r.status === 1, `expected exit 1, got ${r.status}`);
      assert(/missing required 'name'/.test(r.stderr ?? ""), `gate did not name the defect: ${r.stderr}`);
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
  });

  harnessComplete();
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

main();
