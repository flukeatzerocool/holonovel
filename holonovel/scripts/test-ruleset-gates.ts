#!/usr/bin/env npx tsx
/**
 * test-ruleset-gates.ts — self-tests for the ruleset package gates. [gate]
 *
 * T652 (REQ-559): `check-ruleset-model` passes a conformant package and fails a
 * package whose info tool has no backing model entry, whose table keeps only an
 * auto-generated key, or whose roll tool's defaultDice contradicts its
 * description.
 * T654 (REQ-561): two emissions of identical package parts with a fixed
 * timestamp are byte-identical and yield the same content hash.
 *
 * Exit codes: 0 = pass, 1 = one or more assertions failed.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, renameSync, rmSync, cpSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { emitPackage } from "../../scripts/lib/ruleset-package.mjs";
import { runRebuildWithGates } from "../../scripts/lib/ruleset-registry.js";
import { validateToolSchema, CORE_TOOL_GROUPS, CORE_TOOL_PHASES, APPENDIX_U_LICENSES } from "../src/rulesets.js";
import { PACKAGE_FORMAT } from "../src/generated/contract-fingerprints.js";
import { isColophonHeading } from "../../scripts/lib/front-matter.js";
import { installHarnessGuard, harnessComplete } from "./lib/harness-guard.js";
installHarnessGuard();

const GATE = join(import.meta.dirname, "..", "..", "scripts", "check-ruleset-model.ts");
const CHECK_RULESET = join(import.meta.dirname, "..", "..", "scripts", "check-ruleset.ts");
const NONOVEL_HARNESS = join(import.meta.dirname, "test-ruleset-nonovel.ts");
let passed = 0, failed = 0;
function test(name: string, fn: () => void): void {
  try { fn(); passed++; console.log(`  PASS ${name}`); }
  catch (e: any) { failed++; console.error(`  FAIL ${name}: ${e.message}`); }
}
function assert(cond: boolean, msg: string): void { if (!cond) throw new Error(msg); }

function runGate(dir: string): { code: number; out: string } {
  const r = spawnSync("npx", ["tsx", GATE, dir], { encoding: "utf-8" });
  return { code: r.status ?? -1, out: (r.stdout ?? "") + (r.stderr ?? "") };
}

const TMP = mkdtempSync(join(tmpdir(), "holonovel-ruleset-gates-"));

// T689/T737 — the reference server ships no per-book build assets, so the
// emitter contract is exercised by a neutral stub generated into TMP. The stub
// runs through the shared build kit, so surface injection, fixed-timestamp
// determinism, and provenance handling remain the behaviour under test.
const STUB_DIR = join(TMP, "emitter");
mkdirSync(STUB_DIR, { recursive: true });
const STUB_PROVENANCE = join(STUB_DIR, "provenance.json");
writeFileSync(STUB_PROVENANCE, JSON.stringify({ creator: "Fixture creator", attribution: "Fixture attribution" }, null, 2) + "\n");
const KIT_PATH = join(import.meta.dirname, "..", "..", "scripts", "lib", "ruleset-build-kit.mjs");
const REPO_ROOT = join(import.meta.dirname, "..", "..");
const STUB = join(STUB_DIR, "build-package.mjs");
writeFileSync(STUB, `import * as fs from "node:fs";
import * as path from "node:path";
import { parseBuildArgs, readJson, readPackageFormat, readHostVersion, sanitizeReadOnlyDescription, surfaceFor, buildTimestamp, writePackageFiles } from ${JSON.stringify(KIT_PATH)};

const HERE = import.meta.dirname;
const REPO_ROOT = ${JSON.stringify(REPO_ROOT)};
const PROVENANCE_PATH = path.join(HERE, "provenance.json");
const PROVENANCE = fs.existsSync(PROVENANCE_PATH) ? readJson(PROVENANCE_PATH) : {};

const opts = parseBuildArgs(process.argv.slice(2), {
  baseline: "baselineDir", out: "out", "dry-run": "dryRun", "no-backup": "noBackup",
});
const baselineDir = path.resolve(opts.baselineDir);
const outDir = path.resolve(opts.out);
const files = {};
for (const f of ["manifest.json", "index.json", "model.json", "tools.json", "resources.json", "prompts.json"]) {
  if (f !== "manifest.json") files[f] = readJson(path.join(baselineDir, f));
}
files["tools.json"] = files["tools.json"].map((t) => ({ ...t, ...surfaceFor(t), description: sanitizeReadOnlyDescription(t.description) }));
files["manifest.json"] = {
  slug: "fixture", name: "Fixture package", host_version: readHostVersion(REPO_ROOT),
  content_hash: "fixture", built_at: buildTimestamp(), counts: {},
  package_format: readPackageFormat(REPO_ROOT),
  ...(PROVENANCE.creator ? { creator: PROVENANCE.creator } : {}),
  ...(PROVENANCE.attribution ? { attribution: PROVENANCE.attribution } : {}),
};
writePackageFiles(outDir, files);
process.exit(0);
`);

function goodParts() {
  return {
    slug: "fixturegate", name: "Gate Fixture", hostVersion: "0.0.0", packageFormat: "test",
    index: [{ id: "thing-1", anchor: "Thing", source_file: "f.md", content: "x", confidence: "HIGH" }],
    model: {
      things: { "thing-1": { name: "Thing", content: "x" } },
      info: { core_mechanic: { name: "Core", content: "Roll d100." } },
      tables: {}, generation_tables: { "gen-1": { name: "Random Hit Location", rows: [["01", "Head"]] } },
      concepts: {}, resolution: {}, roles: {},
      creation: {
        create_hero: {
          entity: "Hero",
          id_prefix: "hero",
          steps: [
            { id: "stat-array", question: "Assign +4, +3, +2, and +1.", options: [{ value: "might-forward", label: "Might +4", grant: { Might: 4, Nerve: 3 } }] },
            { id: "boon", question: "Choose one boon.", options: [{ value: "ace-pilot", label: "Ace Pilot" }] },
          ],
          stats: { Peril: "0/8" },
        },
      },
    },
    tools: [
      { name: "core_mechanic", title: "Core", description: "Core mechanic. Use when: asked. Do NOT use when: rolling — use roll_check.", kind: "info", group: "table", phases: ["none", "setup", "scene", "closed"], inputSchema: { type: "object", properties: {} } },
      { name: "roll_check", title: "Roll", description: "Roll a d100 check. Use when: checking. Do NOT use when: info — use core_mechanic.", kind: "roll", group: "resolve", phases: ["scene", "combat", "downtime"], defaultDice: "1d100", inputSchema: { type: "object", properties: { modifier: { type: "number", description: "mod" } }, required: ["modifier"] } },
      { name: "lookup_thing", title: "Thing", description: "Look up a thing. Use when: resolving. Do NOT use when: unknown — use core_mechanic.", kind: "lookup", group: "lookup", phases: ["none", "setup", "scene", "combat", "downtime", "closed"], collection: "things", inputSchema: { type: "object", properties: { key: { type: "string", description: "k" } }, required: ["key"] } },
      { name: "create_hero", title: "Create Hero", description: "Create a hero. Use when: starting play. Do NOT use when: looking up — use lookup_thing.", kind: "create", group: "author", phases: ["none", "setup", "scene", "closed"], inputSchema: { type: "object", properties: { name: { type: "string", description: "name" } }, required: ["name"] } },
    ],
  };
}

// T802/REQ-196h — a declared create whose grant is overlaid by a static default
// must report the stored value. The fixture gives `Grit: 5` in the step grant and
// `Grit: 3` in the declaration's static stats; the host overlays static stats, so
// the stored entry is Grit 3. A reply built from the inputs reports both, which is
// the defect this row pins.
function fidelityParts(): any {
  const parts: any = goodParts();
  parts.slug = "fidelity";
  parts.name = "Create Fidelity Fixture";
  parts.packageFormat = PACKAGE_FORMAT;
  parts.model.creation.create_hero = {
    entity: "Hero",
    id_prefix: "hero",
    steps: [
      {
        id: "stat-array",
        question: "Assign the array.",
        options: [{ value: "strong", label: "Strong", grant: { Grit: 5, Nerve: 2 } }],
      },
    ],
    stats: { Grit: 3, Harm: "0/6" },
  };
  return parts;
}

async function testAsync(name: string, fn: () => Promise<void>): Promise<void> {
  try { await fn(); passed++; console.log(`  PASS ${name}`); }
  catch (e: any) { failed++; console.error(`  FAIL ${name}: ${e.message}`); }
}

function textOf(result: any): string {
  return (result?.content ?? [])
    .filter((c: any) => c?.type === "text")
    .map((c: any) => c.text)
    .join("\n");
}

test("T652/REQ-559: conformant package passes the model gate", () => {
  const dir = join(TMP, "good");
  emitPackage(dir, goodParts());
  const r = runGate(dir);
  assert(r.code === 0, `expected exit 0, got ${r.code}: ${r.out}`);
});

test("T652/REQ-559: info tool with no backing entry fails", () => {
  const dir = join(TMP, "bad-info");
  const p = goodParts();
  (p.tools as any[]).push({ name: "orphan_info", title: "Orphan", description: "Orphan info. Use when: test. Do NOT use when: real — use core_mechanic.", kind: "info", inputSchema: { type: "object", properties: {} } });
  emitPackage(dir, p);
  const r = runGate(dir);
  assert(r.code === 1, `expected exit 1, got ${r.code}`);
  assert(r.out.includes("orphan_info") && r.out.includes("no backing model entry"), `finding not reported: ${r.out}`);
});

test("T652/REQ-559: generated table key with no name fails", () => {
  const dir = join(TMP, "bad-table");
  const p = goodParts();
  (p.model.generation_tables as any)["file-md-headers-8"] = { headers: ["a", "b"], rows: [["1", "x"]] };
  emitPackage(dir, p);
  const r = runGate(dir);
  assert(r.code === 1, `expected exit 1, got ${r.code}`);
  assert(r.out.includes("no human 'name'"), `finding not reported: ${r.out}`);
});

test("T652/REQ-559: roll defaultDice contradicting the description fails", () => {
  const dir = join(TMP, "bad-dice");
  const p = goodParts();
  (p.tools as any[])[1].defaultDice = "1d20";
  emitPackage(dir, p);
  const r = runGate(dir);
  assert(r.code === 1, `expected exit 1, got ${r.code}`);
  assert(r.out.includes("does not match"), `finding not reported: ${r.out}`);
});

test("T652/REQ-559: create tool with no declaration fails", () => {
  const dir = join(TMP, "bad-create-missing");
  const p = goodParts();
  delete (p.model.creation as any).create_hero;
  emitPackage(dir, p);
  const r = runGate(dir);
  assert(r.code === 1, `expected exit 1, got ${r.code}`);
  assert(r.out.includes("no model.creation['create_hero']"), `finding not reported: ${r.out}`);
});

test("T652/REQ-559: duplicate creation step id fails", () => {
  const dir = join(TMP, "bad-create-dup");
  const p = goodParts();
  (p.model.creation.create_hero.steps as any[])[1].id = "stat-array";
  emitPackage(dir, p);
  const r = runGate(dir);
  assert(r.code === 1, `expected exit 1, got ${r.code}`);
  assert(r.out.includes("duplicate step id 'stat-array'"), `finding not reported: ${r.out}`);
});

test("T652/REQ-559: creation option missing a label fails", () => {
  const dir = join(TMP, "bad-create-option");
  const p = goodParts();
  delete (p.model.creation.create_hero.steps as any[])[1].options[0].label;
  emitPackage(dir, p);
  const r = runGate(dir);
  assert(r.code === 1, `expected exit 1, got ${r.code}`);
  assert(r.out.includes("has an option with no label"), `finding not reported: ${r.out}`);
});

test("T652/REQ-559: malformed creation id_prefix fails", () => {
  const dir = join(TMP, "bad-create-prefix");
  const p = goodParts();
  (p.model.creation.create_hero as any).id_prefix = "Hero_1";
  emitPackage(dir, p);
  const r = runGate(dir);
  assert(r.code === 1, `expected exit 1, got ${r.code}`);
  assert(r.out.includes("id_prefix 'Hero_1' is not kebab-cased"), `finding not reported: ${r.out}`);
});

// T652/REQ-559a — a roll tool whose dice/notation input is optional must declare
// defaultDice; required-dice and no-dice roll tools may omit it.
function optionalDiceParts(mode: "optional" | "required" | "none", prop: "dice" | "notation" = "dice") {
  const p = goodParts();
  p.packageFormat = PACKAGE_FORMAT;
  const roll = (p.tools as any[])[1];
  delete roll.defaultDice;
  if (mode === "none") return p;
  roll.inputSchema.properties[prop] = { type: "string", description: "Optional dice notation; defaults to 1d100." };
  if (mode === "required") roll.inputSchema.required = ["modifier", prop];
  return p;
}

// @branch REQ-559a dice
test("T652/REQ-559a: optional-dice roll tool without defaultDice fails naming the remedy", () => {
  const dir = join(TMP, "optional-dice-missing");
  emitPackage(dir, optionalDiceParts("optional", "dice"));
  const r = runGate(dir);
  assert(r.code === 1, `expected exit 1, got ${r.code}: ${r.out}`);
  assert(r.out.includes("roll_check"), `offending tool not named: ${r.out}`);
  assert(r.out.includes("defaultDice"), `missing defaultDice not named: ${r.out}`);
  assert(r.out.includes("fix:"), `remedy missing: ${r.out}`);
});

// @branch REQ-559a notation
test("T652/REQ-559a: optional-notation roll tool without defaultDice fails naming the remedy", () => {
  const dir = join(TMP, "optional-notation-missing");
  emitPackage(dir, optionalDiceParts("optional", "notation"));
  const r = runGate(dir);
  assert(r.code === 1, `expected exit 1, got ${r.code}: ${r.out}`);
  assert(r.out.includes("roll_check"), `offending tool not named: ${r.out}`);
  assert(r.out.includes("defaultDice"), `missing defaultDice not named: ${r.out}`);
  assert(r.out.includes("fix:"), `remedy missing: ${r.out}`);
});

test("T652/REQ-559a: required-dice and no-dice roll tools may omit defaultDice", () => {
  for (const mode of ["required", "none"] as const) {
    const dir = join(TMP, `optional-dice-${mode}`);
    emitPackage(dir, optionalDiceParts(mode));
    const r = runGate(dir);
    assert(r.code === 0, `${mode}-dice roll tool should pass, got ${r.code}: ${r.out}`);
  }
});

test("T652/REQ-559: every model-gate failure names its remedy", () => {
  const cases: Array<[string, (p: any) => void]> = [
    // (each case below must fail with a fix: remedy on every violation line)
    ["info", (p) => (p.tools as any[]).push({ name: "orphan_info", title: "Orphan", description: "Orphan info. Use when: test. Do NOT use when: real — use core_mechanic.", kind: "info", group: "table", phases: ["scene"], inputSchema: { type: "object", properties: {} } })],
    ["table", (p) => { (p.model.generation_tables as any)["file-md-headers-8"] = { headers: ["a", "b"], rows: [["1", "x"]] }; }],
    ["dice", (p) => { (p.tools as any[])[1].defaultDice = "1d20"; }],
    ["create", (p) => { delete (p.model.creation as any).create_hero; }],
    ["goal", (p) => { (p.tools as any[])[2] = { ...(p.tools as any[])[2], user_goal: "resolve", group: "lookup" }; }],
    ["optional-dice", (p) => { const roll = (p.tools as any[])[1]; delete roll.defaultDice; roll.inputSchema.properties.dice = { type: "string", description: "Optional dice." }; }],
    ["converted", (p) => { p.sourceWorkflow = "convert"; }],
  ];
  for (const [label, mutate] of cases) {
    const p: any = goodParts();
    mutate(p);
    const dir = join(TMP, `remedy-${label}`);
    emitPackage(dir, p);
    const r = runGate(dir);
    assert(r.code === 1, `${label}: expected exit 1, got ${r.code}: ${r.out}`);
    const lines = r.out.split("\n").filter((line) => /^(?:FAIL|REPORT): /.test(line));
    assert(lines.length > 0, `${label}: no violation line: ${r.out}`);
    assert(lines.every((line) => line.includes("fix:")), `${label}: violation lacks remedy: ${r.out}`);
  }
});

test("T653/REQ-560+REQ-559a: ruleset:check runs the three package checks and passes captain-proton", () => {
  const dir = join(REPO_ROOT, "holonovel", "testdata", "rulesets", "captain-proton");
  const r = spawnSync("npx", ["tsx", CHECK_RULESET, dir], { cwd: REPO_ROOT, encoding: "utf-8" });
  const out = `${r.stdout ?? ""}${r.stderr ?? ""}`;
  assert(r.status === 0, `ruleset:check failed for captain-proton: ${out}`);
  for (const name of ["check-ruleset-package", "check-ruleset-model", "test-ruleset-nonovel"]) {
    assert(out.includes(name), `ruleset:check output omits ${name}: ${out}`);
  }
  assert(out.includes("replay:"), `ruleset:check did not run the replay: ${out}`);
});

test("T653/REQ-560+REQ-559a: ruleset:check forwards failing gate output and names remedies", () => {
  const p: any = goodParts();
  p.packageFormat = PACKAGE_FORMAT;
  const roll = p.tools[1];
  delete roll.defaultDice;
  roll.inputSchema.properties.dice = { type: "string", description: "Optional dice notation." };
  p.tools.push({
    name: "orphan_info", title: "Orphan Info",
    description: "An info tool with no backing model entry. Use when: testing. Do NOT use when: real — use core_mechanic.",
    kind: "info", group: "table", phases: ["scene"],
    inputSchema: { type: "object", properties: {} },
  });
  const dir = join(TMP, "ruleset-check-defective");
  emitPackage(dir, p);
  const r = spawnSync("npx", ["tsx", CHECK_RULESET, dir], { cwd: REPO_ROOT, encoding: "utf-8" });
  const out = `${r.stdout ?? ""}${r.stderr ?? ""}`;
  assert(r.status === 1, `defective package should fail ruleset:check, got ${r.status}: ${out}`);
  assert(out.includes("roll_check") && out.includes("defaultDice"), `model failure not forwarded: ${out}`);
  assert(out.includes("orphan_info"), `replay failure not forwarded: ${out}`);
  assert(out.includes("fix:"), `failing output lacks remedies: ${out}`);
});

test("T653/REQ-559a+REQ-560: external replay rejects an optional-dice roll tool without defaultDice naming the fix", () => {
  const dir = join(TMP, "replay-optional-dice");
  emitPackage(dir, optionalDiceParts("optional"));
  const r = spawnSync("npx", ["tsx", NONOVEL_HARNESS, "--package", dir], { cwd: REPO_ROOT, encoding: "utf-8" });
  const out = `${r.stdout ?? ""}${r.stderr ?? ""}`;
  assert(r.status === 1, `expected replay failure, got ${r.status}: ${out}`);
  assert(out.includes("roll_check"), `replay failure omits the tool: ${out}`);
  assert(out.includes("defaultDice") && out.includes("fix:"), `replay failure omits the fix: ${out}`);
});

test("T655/REQ-562: colophon headings are excluded, ruleset headings kept", () => {
  for (const h of ["Credits", "Senior Editor: Alex Marciniszyn", "Ninth Printing — October 1992", "ISBN 0-916211-00-0", "Chief Artist: Kevin Long", "Typography: Maryann Siembieda", "Acknowledgments"]) {
    assert(isColophonHeading(h), `expected colophon: ${h}`);
  }
  for (const h of ["Combat", "Mecha Damage", "Pilot Veritech Fighter", "Random Hit Location", "Experience Points"]) {
    assert(!isColophonHeading(h), `expected ruleset heading: ${h}`);
  }
});

test("T654/REQ-561: two emissions of identical parts are byte-identical", () => {
  const a = join(TMP, "emit-a"), b = join(TMP, "emit-b");
  const parts = goodParts();
  const ha = emitPackage(a, parts);
  const hb = emitPackage(b, parts);
  assert(ha === hb, `content hash differs: ${ha} vs ${hb}`);
  for (const f of ["manifest.json", "index.json", "model.json", "tools.json", "resources.json", "prompts.json"]) {
    const ca = readFileSync(join(a, f), "utf-8"), cb = readFileSync(join(b, f), "utf-8");
    assert(ca === cb, `${f} differs between emissions`);
  }
});

test("T671/REQ-578: generated tool with no surface group fails", () => {
  const schema: any = {
    name: "orphan_tool", title: "Orphan", kind: "lookup",
    description: "Look up. Use when: looking. Do NOT use when: not — use core_mechanic.",
    inputSchema: { type: "object", properties: { key: { type: "string", description: "k" } } },
  };
  const defects = validateToolSchema(schema);
  assert(defects.includes("missing surface group"), `missing-group not reported: ${defects.join("; ")}`);
  assert(defects.includes("missing surface phases"), `missing-phases not reported: ${defects.join("; ")}`);
});

test("T671/REQ-578: unknown surface group fails", () => {
  const schema: any = {
    name: "bad_group", title: "Bad", kind: "lookup", group: "adventure",
    phases: ["scene"],
    description: "Look up. Use when: looking. Do NOT use when: not — use core_mechanic.",
    inputSchema: { type: "object", properties: { key: { type: "string", description: "k" } } },
  };
  assert(validateToolSchema(schema).some((d) => d.includes("unknown surface group")), "unknown-group not reported");
});

test("T671/REQ-578: conformant generated tool passes the surface check", () => {
  const schema: any = {
    name: "lookup_thing", title: "Thing", kind: "lookup", group: "lookup",
    phases: ["scene"], collection: "things",
    description: "Look up a thing. Use when: resolving. Do NOT use when: unknown — use core_mechanic.",
    inputSchema: { type: "object", properties: { key: { type: "string", description: "k" } } },
  };
  assert(validateToolSchema(schema).length === 0, validateToolSchema(schema).join("; "));
});

// ── T660 (REQ-567) — tool-surface registry fixture gate ──────────────
const SURFACE_GATE = join(import.meta.dirname, "..", "..", "scripts", "check-tool-surface.ts");
const SURFACE_TAXONOMY = {
  groups: [...CORE_TOOL_GROUPS],
  phases: [...CORE_TOOL_PHASES],
  mutation_classes: ["read", "write", "destructive", "idempotent"],
};
function surfaceDeclaration(group: string, entry = false): any {
  return { group, phases: ["scene"], entry, mutation_class: "read", ruleset: null, preconditions: [], successors: [], edges: [] };
}
function surfaceFixture(): { defs: any; registry: any } {
  const tools: any[] = [];
  const actions: Record<string, any> = {};
  for (const group of CORE_TOOL_GROUPS) {
    for (const suffix of ["a", "b"]) {
      const name = `${group}_${suffix}`;
      tools.push({ name, action_enum: ["run"] });
      actions[`${name}.run`] = surfaceDeclaration(group, suffix === "a");
    }
  }
  return { defs: { tools, tools_list_bytes: 400 }, registry: { schema_version: 1, taxonomy: SURFACE_TAXONOMY, actions } };
}
function runSurfaceGate(name: string, defs: any, registry: any): { code: number; out: string } {
  const defsPath = join(TMP, `${name}-defs.json`);
  const registryPath = join(TMP, `${name}-registry.json`);
  writeFileSync(defsPath, JSON.stringify(defs));
  writeFileSync(registryPath, JSON.stringify(registry));
  const r = spawnSync("npx", ["tsx", SURFACE_GATE, "--defs", defsPath, "--registry", registryPath], { encoding: "utf-8" });
  return { code: r.status ?? -1, out: (r.stdout ?? "") + (r.stderr ?? "") };
}

test("T660/REQ-567: a conformant fixture registry passes check-tool-surface", () => {
  const { defs, registry } = surfaceFixture();
  const r = runSurfaceGate("conformant", defs, registry);
  assert(r.code === 0, `expected exit 0, got ${r.code}: ${r.out}`);
  assert(r.out.includes("check-tool-surface: PASS"), `unexpected output: ${r.out}`);
});

test("T660/REQ-567: an unregistered action fails naming the action", () => {
  const { defs, registry } = surfaceFixture();
  delete registry.actions["table_a.run"];
  const r = runSurfaceGate("ungrouped", defs, registry);
  assert(r.code === 1, `expected exit 1, got ${r.code}: ${r.out}`);
  assert(r.out.includes("unregistered action: table_a.run"), `missing unregistered-action defect: ${r.out}`);
});

test("T660/REQ-567: a duplicated entry declaration fails naming the group", () => {
  const { defs, registry } = surfaceFixture();
  registry.actions["lookup_b.run"].entry = true;
  const r = runSurfaceGate("duplicate", defs, registry);
  assert(r.code === 1, `expected exit 1, got ${r.code}: ${r.out}`);
  assert(r.out.includes("group lookup: expected exactly one entry action"), `missing duplicate-entry defect: ${r.out}`);
});

test("T660/REQ-567: an unknown surface term fails naming the term", () => {
  const { defs, registry } = surfaceFixture();
  registry.actions["resolve_a.run"].group = "adventure";
  const r = runSurfaceGate("unknown", defs, registry);
  assert(r.code === 1, `expected exit 1, got ${r.code}: ${r.out}`);
  assert(r.out.includes("unknown group adventure"), `missing unknown-group defect: ${r.out}`);
});

test("T681/REQ-582: an action grouped against its recorded user goal fails", () => {
  const parts: any = goodParts();
  parts.tools[2] = { ...parts.tools[2], user_goal: "resolve", group: "lookup" };
  const dir = join(TMP, "goal-mismatch");
  emitPackage(dir, parts);
  const r = runGate(dir);
  assert(r.code === 1, `expected exit 1, got ${r.code}: ${r.out}`);
  assert(r.out.includes("records user goal 'resolve'"), `missing goal mismatch: ${r.out}`);
});

test("T684/REQ-584: a description that omits its recorded goal fails", () => {
  const parts: any = goodParts();
  parts.tools[2] = { ...parts.tools[2], user_goal: "lookup", description: "Look up a thing. Use when: resolving. Do NOT use when: unknown — use core_mechanic." };
  const dir = join(TMP, "goal-text");
  emitPackage(dir, parts);
  const r = runGate(dir);
  assert(r.code === 1, `expected exit 1, got ${r.code}: ${r.out}`);
  assert(r.out.includes("does not name its recorded user goal 'lookup'"), `missing routing-text defect: ${r.out}`);
});

test("T681/REQ-582: a goal-matched action with routing text passes", () => {
  const parts: any = goodParts();
  parts.tools[2] = { ...parts.tools[2], user_goal: "lookup", group: "lookup", description: "Look up a thing (lookup). Use when: resolving. Do NOT use when: unknown — use core_mechanic." };
  const dir = join(TMP, "goal-good");
  emitPackage(dir, parts);
  const r = runGate(dir);
  assert(r.code === 0, `expected exit 0, got ${r.code}: ${r.out}`);
});

test("T685/REQ-585: a converted table marked verified passes", () => {
  const parts: any = goodParts();
  parts.model.generation_tables["gen-1"].structure_verified = true;
  const dir = join(TMP, "convert-verified");
  emitPackage(dir, { ...parts, sourceWorkflow: "convert" });
  const r = runGate(dir);
  assert(r.code === 0, `expected exit 0, got ${r.code}: ${r.out}`);
});

test("T685/REQ-585: a converted table excluded with a reason passes", () => {
  const parts: any = goodParts();
  parts.model.generation_tables["gen-1"].structure_excluded = "merged column in source table";
  const dir = join(TMP, "convert-excluded");
  emitPackage(dir, { ...parts, sourceWorkflow: "convert" });
  const r = runGate(dir);
  assert(r.code === 0, `expected exit 0, got ${r.code}: ${r.out}`);
});

test("T685/REQ-585: an unmarked converted table fails naming it", () => {
  const parts: any = goodParts();
  const dir = join(TMP, "convert-unmarked");
  emitPackage(dir, { ...parts, sourceWorkflow: "convert" });
  const r = runGate(dir);
  assert(r.code === 1, `expected exit 1, got ${r.code}: ${r.out}`);
  assert(r.out.includes("generation_tables 'gen-1' has no structure verification"), `missing converted-table defect: ${r.out}`);
});

test("T689/REQ-563+REQ-578: emitter declares surfaces and is deterministic at a fixed timestamp", () => {
  const base = join(TMP, "swse-base");
  emitPackage(base, goodParts());
  // Strip surface declarations so the emitter's injection is observable.
  const toolsPath = join(base, "tools.json");
  const stripped = JSON.parse(readFileSync(toolsPath, "utf-8"));
  for (const t of stripped) { delete t.group; delete t.phases; }
  writeFileSync(toolsPath, JSON.stringify(stripped, null, 2) + "\n");

  const emitter = STUB;
  const env = { ...process.env, HOLONOVEL_BUILD_TIMESTAMP: "2020-01-01T00:00:00.000Z" };
  const outs = [join(TMP, "swse-emit-a"), join(TMP, "swse-emit-b")];
  for (const out of outs) {
    const r = spawnSync("node", [emitter, "--baseline", base, "--out", out, "--no-backup"], { encoding: "utf-8", env });
    assert(r.status === 0, `emitter failed: ${(r.stderr ?? "") + (r.stdout ?? "")}`);
  }
  const emitted = JSON.parse(readFileSync(join(outs[0], "tools.json"), "utf-8"));
  assert(emitted.every((t: any) => t.group && Array.isArray(t.phases) && t.phases.length > 0), "emitter did not declare surfaces");
  for (const f of ["manifest.json", "index.json", "model.json", "tools.json", "resources.json", "prompts.json"]) {
    assert(readFileSync(join(outs[0], f), "utf-8") === readFileSync(join(outs[1], f), "utf-8"), `${f} differs between emissions`);
  }
});

// ── T826/REQ-671 — built-in durable-parts emitter ─────────────────────
const EMITTER_PATH = join(REPO_ROOT, "scripts", "emit-ruleset-package.mjs");
const COMMITTED_FIXTURE_DIR = join(REPO_ROOT, "holonovel", "testdata", "rulesets", "fixture");
const COMMITTED_EMITTER = join(REPO_ROOT, "scripts", "ruleset-builds", "fixture", "build-package.mjs");

function fixturePartFile(name: string): any {
  return JSON.parse(readFileSync(join(COMMITTED_FIXTURE_DIR, name), "utf-8"));
}

function makeDurableParts(
  name: string,
  opts: { metadata?: Record<string, any> | null; converted?: string; tools?: any[] } = {},
): string {
  const dir = join(TMP, `durable-${name}`);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const parts: Record<string, any> = {
    "index.json": fixturePartFile("index.json"),
    "model.json": fixturePartFile("model.json"),
    "tools.json": opts.tools ?? fixturePartFile("tools.json"),
    "resources.json": fixturePartFile("resources.json"),
    "prompts.json": fixturePartFile("prompts.json"),
  };
  for (const [file, value] of Object.entries(parts)) {
    writeFileSync(join(dir, file), JSON.stringify(value, null, 2) + "\n");
  }
  if (opts.converted !== undefined) writeFileSync(join(dir, "converted.md"), opts.converted);
  if (opts.metadata !== null) {
    const metadata = opts.metadata ?? { name: "Durable Fixture" };
    writeFileSync(join(dir, "ruleset.json"), JSON.stringify(metadata, null, 2) + "\n");
  }
  return dir;
}

function runBuiltInEmitter(args: string[], env: Record<string, string> = {}) {
  const r = spawnSync("node", [EMITTER_PATH, ...args], {
    cwd: REPO_ROOT,
    encoding: "utf-8",
    env: { ...process.env, HOLONOVEL_BUILD_TIMESTAMP: "2020-01-01T00:00:00.000Z", ...env },
  });
  return { status: r.status ?? -1, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
}

function expectedCollections(model: Record<string, any>): number {
  return Object.entries(model)
    .filter(([key, value]) => !["info", "creation", "parser_verbs", "prompt_inputs"].includes(key)
      && value && typeof value === "object" && !Array.isArray(value))
    .reduce((sum, [, value]) => sum + Object.keys(value as Record<string, any>).length, 0);
}

test("T826/REQ-671: built-in emitter prints usage and rejects unknown flags", () => {
  const help = runBuiltInEmitter(["--help"]);
  assert(help.status === 0, `--help exited ${help.status}: ${help.stderr}`);
  for (const flag of ["--parts", "--out", "--staged"]) {
    assert(help.stdout.includes(flag), `usage omits ${flag}: ${help.stdout}`);
  }
  const bad = runBuiltInEmitter(["--bogus"]);
  assert(bad.status === 1, `unknown flag exited ${bad.status}, expected 1`);
  assert(bad.stderr.includes("unknown flag"), `unknown flag not named: ${bad.stderr}`);
});

test("T826/REQ-671: built-in emitter emits metadata with deterministic content hash and counts", () => {
  const parts = makeDurableParts("ok", {
    metadata: {
      name: "Durable OK Fixture",
      creator: "Durable Creator",
      attribution: "Durable Attribution",
      source_license: "CC BY 4.0",
      converter: "poppler",
      source_workflow: "markdown",
      built_at: "2026-01-01T00:00:00.000Z",
    },
  });
  const out = join(TMP, "durable-ok-out");
  const direct = runBuiltInEmitter(["--parts", parts, "--slug", "durableok", "--out", out, "--no-backup"]);
  assert(direct.status === 0, `built-in emitter failed: ${direct.stdout} ${direct.stderr}`);
  assert(direct.stdout.trim().startsWith("OK"), `success line must begin OK: ${direct.stdout}`);
  const manifest = JSON.parse(readFileSync(join(out, "manifest.json"), "utf-8"));
  assert(manifest.slug === "durableok", `slug mismatch: ${manifest.slug}`);
  assert(manifest.name === "Durable OK Fixture", `name mismatch: ${manifest.name}`);
  assert(manifest.creator === "Durable Creator", `creator missing: ${manifest.creator}`);
  assert(manifest.attribution === "Durable Attribution", `attribution missing: ${manifest.attribution}`);
  assert(manifest.source_license === "CC BY 4.0", `license missing: ${manifest.source_license}`);
  assert(manifest.converter === "poppler", `converter missing: ${manifest.converter}`);
  assert(manifest.source_workflow === "markdown", `workflow missing: ${manifest.source_workflow}`);
  assert(manifest.built_at === "2026-01-01T00:00:00.000Z", `built_at not honored: ${manifest.built_at}`);
  assert(manifest.package_format === PACKAGE_FORMAT, "package_format mismatch");
  const model = JSON.parse(readFileSync(join(parts, "model.json"), "utf-8"));
  const expectedCounts = { index: 0, tools: 0, collections: expectedCollections(model) };
  assert(JSON.stringify(manifest.counts) === JSON.stringify(expectedCounts),
    `counts mismatch: ${JSON.stringify(manifest.counts)} vs ${JSON.stringify(expectedCounts)}`);

  const dry = runBuiltInEmitter(["--parts", parts, "--slug", "durableok", "--out", join(TMP, "durable-ok-dry"), "--dry-run", "--json"]);
  assert(dry.status === 0, `dry run failed: ${dry.stdout} ${dry.stderr}`);
  const dryReport = JSON.parse(dry.stdout.trim().split("\n").pop() ?? "{}");
  assert(dryReport.content_hash === manifest.content_hash, "dry-run hash differs from emission");
  assert(JSON.stringify(dryReport.counts) === JSON.stringify(expectedCounts), "dry-run counts differ");

  const stagedOut = join(TMP, "durable-ok-staged");
  const staged = runBuiltInEmitter(["--parts", parts, "--slug", "durableok", "--out", stagedOut, "--staged", "--json"]);
  assert(staged.status === 0, `staged emission failed: ${staged.stdout} ${staged.stderr}`);
  const report = JSON.parse(staged.stdout.trim().split("\n").pop() ?? "{}");
  assert(report.content_hash === manifest.content_hash, "staged hash differs from direct emission");
  for (const f of ["manifest.json", "index.json", "model.json", "tools.json", "resources.json", "prompts.json"]) {
    assert(readFileSync(join(stagedOut, f), "utf-8") === readFileSync(join(out, f), "utf-8"), `${f} is not byte-identical`);
  }
});

test("T826/REQ-671: ruleset.json schema rejects missing name, unknown keys, bad workflow, and bad converted_source", () => {
  const cases: Array<[string, Record<string, any>, string[]]> = [
    ["missing-name", {}, ["name"]],
    ["unknown-key", { name: "X", bogus: 1 }, ["bogus"]],
    ["bad-license", { name: "X", source_license: "Proprietary" }, ["Proprietary"]],
    ["bad-workflow", { name: "X", source_workflow: "pdf" }, ["source_workflow"]],
    ["absolute-source", { name: "X", converted_source: "/etc/hosts" }, ["converted_source"]],
    ["missing-source", { name: "X", converted_source: "missing.md" }, ["missing.md"]],
    ["escaping-source", { name: "X", converted_source: "../outside.md" }, ["converted_source"]],
    ["conflicting-source", { name: "X", source_workflow: "markdown", converted_source: "converted.md" }, ["converted.md"]],
  ];
  for (const [name, metadata, needles] of cases) {
    const parts = makeDurableParts(`schema-${name}`, {
      metadata,
      converted: name === "conflicting-source" ? "# Converted\n" : undefined,
    });
    const out = join(TMP, `durable-schema-${name}-out`);
    const r = runBuiltInEmitter(["--parts", parts, "--out", out, "--dry-run", "--json"]);
    assert(r.status === 1, `${name}: expected exit 1, got ${r.status}: ${r.stdout}${r.stderr}`);
    const combined = `${r.stdout}${r.stderr}`;
    for (const needle of needles) assert(combined.includes(needle), `${name}: diagnostic omits ${needle}: ${combined}`);
    assert(!existsSync(out), `${name}: dry run wrote output`);
  }
});

test("T826/REQ-671: converted_source is copied and sets convert workflow", () => {
  const parts = makeDurableParts("converted", {
    metadata: { name: "Converted Fixture", converted_source: "converted.md" },
    converted: "# Converted source\n",
  });
  const out = join(TMP, "durable-converted-out");
  const r = runBuiltInEmitter(["--parts", parts, "--out", out, "--staged", "--json"]);
  assert(r.status === 0, `converted emission failed: ${r.stdout} ${r.stderr}`);
  assert(readFileSync(join(out, "converted-source.md"), "utf-8") === "# Converted source\n", "converted source not copied");
  const manifest = JSON.parse(readFileSync(join(out, "manifest.json"), "utf-8"));
  assert(manifest.converted_source === "converted-source.md", `converted_source not recorded: ${manifest.converted_source}`);
  assert(manifest.source_workflow === "convert", `workflow not set to convert: ${manifest.source_workflow}`);
});

test("T826/REQ-671: --staged is pure and skips gates and backups", () => {
  const badTool = [{ name: "bad_tool", title: "Bad Tool", kind: "lookup", inputSchema: { type: "object", properties: {} } }];
  const parts = makeDurableParts("staged-pure", { metadata: { name: "Staged Pure" }, tools: badTool });
  const out = join(TMP, "durable-staged-pure-out");
  const r = runBuiltInEmitter(["--parts", parts, "--slug", "datagedpure", "--out", out, "--staged"]);
  assert(r.status === 0, `staged emission must skip gates: ${r.stdout} ${r.stderr}`);
  assert(existsSync(join(out, "manifest.json")), "staged output missing manifest");
  const siblings = readdirSync(TMP).filter((f) => f.includes(".staging-"));
  assert(siblings.length === 0, `staging directories left behind: ${siblings.join(", ")}`);
});

test("T826/REQ-671: direct invocation gates and removes output naming the defect", () => {
  const badTool = [{ name: "bad_tool", title: "Bad Tool", kind: "lookup", inputSchema: { type: "object", properties: {} } }];
  const parts = makeDurableParts("gate-refusal", { metadata: { name: "Gate Refusal" }, tools: badTool });
  const out = join(TMP, "durable-gate-refusal-out");
  const r = runBuiltInEmitter(["--parts", parts, "--out", out, "--no-backup"]);
  assert(r.status === 1, `expected gate refusal exit 1, got ${r.status}: ${r.stdout}${r.stderr}`);
  const combined = `${r.stdout}${r.stderr}`;
  assert(combined.includes("bad_tool"), `defect not named: ${combined}`);
  assert(!existsSync(out), "failed direct invocation left output behind");
});

test("T826/REQ-671: runRebuildWithGates returns per-gate results, content hash, and counts", () => {
  const installDir = join(TMP, "rbg-install");
  mkdirSync(installDir, { recursive: true });
  const parts = makeDurableParts("rbg-ok", { metadata: { name: "RBG Fixture" } });
  const slug = "rbgfixture";
  const target = join(installDir, slug);
  const result = runRebuildWithGates({
    root: REPO_ROOT, installDir, slug, emitter: EMITTER_PATH,
    args: ["--parts", parts, "--slug", slug, "--out", target],
  });
  assert(result.ok === true, `rebuild failed: ${result.reason}`);
  assert(Array.isArray(result.gates) && result.gates.length === 3, `expected three gate results: ${JSON.stringify(result.gates)}`);
  assert(result.gates.every((g) => g.status === "pass"), `expected all gates pass: ${JSON.stringify(result.gates)}`);
  const manifest = JSON.parse(readFileSync(join(target, "manifest.json"), "utf-8"));
  assert(result.content_hash === manifest.content_hash, "result omitted the content hash");
  assert(JSON.stringify(result.counts) === JSON.stringify(manifest.counts), "result omitted counts");
  assert(typeof result.counts.collections === "number", "counts.collections missing");
});

test("T826/REQ-671: a failed staged rebuild leaves the installed target untouched", () => {
  const installDir = join(TMP, "rbg-fail-install");
  const slug = "rbgfail";
  const target = join(installDir, slug);
  mkdirSync(target, { recursive: true });
  const prior = JSON.stringify({ slug, name: "Prior", package_format: "old", content_hash: "old" }, null, 2) + "\n";
  writeFileSync(join(target, "manifest.json"), prior);
  const badTool = [{ name: "bad_tool", title: "Bad Tool", kind: "lookup", inputSchema: { type: "object", properties: {} } }];
  const parts = makeDurableParts("rbg-fail", { metadata: { name: "RBG Fail" }, tools: badTool });
  const result = runRebuildWithGates({
    root: REPO_ROOT, installDir, slug, emitter: EMITTER_PATH,
    args: ["--parts", parts, "--slug", slug, "--out", target],
  });
  assert(result.ok === false, "defective rebuild must fail");
  assert(String(result.reason).includes("bad_tool"), `reason does not name the defect: ${result.reason}`);
  assert(Array.isArray(result.gates) && result.gates.some((g) => g.status === "fail"), "per-gate failure missing");
  assert(readFileSync(join(target, "manifest.json"), "utf-8") === prior, "installed target was mutated on failure");
  const staging = readdirSync(installDir).filter((f) => f.includes(".staging-"));
  assert(staging.length === 0, `staging directory left behind: ${staging.join(", ")}`);
});

test("T826/REQ-671: metadata is applied to a committed-emitter staging before gates", () => {
  const installDir = join(TMP, "committed-meta-install");
  const slug = "fixture";
  const target = join(installDir, slug);
  const metaDir = join(TMP, "committed-meta-parts");
  mkdirSync(metaDir, { recursive: true });
  writeFileSync(join(metaDir, "converted.md"), "# Converted for staging\n");
  const result = runRebuildWithGates({
    root: REPO_ROOT, installDir, slug, emitter: COMMITTED_EMITTER,
    args: ["--out", target],
    metadata: {
      name: "Metadata Override",
      creator: "Meta Creator",
      attribution: "Meta Attribution",
      source_license: "CC BY 4.0",
      converted_source: "converted.md",
      source_workflow: "convert",
      built_at: "2026-02-02T00:00:00.000Z",
    },
    metadataDir: metaDir,
  });
  assert(result.ok === true, `committed-emitter rebuild failed: ${result.reason}`);
  const manifest = JSON.parse(readFileSync(join(target, "manifest.json"), "utf-8"));
  assert(manifest.creator === "Meta Creator", `creator not applied: ${manifest.creator}`);
  assert(manifest.attribution === "Meta Attribution", `attribution not applied: ${manifest.attribution}`);
  assert(manifest.source_license === "CC BY 4.0", `license not applied: ${manifest.source_license}`);
  assert(manifest.converted_source === "converted-source.md", `converted_source not applied: ${manifest.converted_source}`);
  assert(manifest.source_workflow === "convert", `workflow not applied: ${manifest.source_workflow}`);
  assert(manifest.name === "Metadata Override", `name not applied: ${manifest.name}`);
  assert(readFileSync(join(target, "converted-source.md"), "utf-8") === "# Converted for staging\n", "converted source not copied to staging");
  const fixtureManifest = fixturePartFile("manifest.json");
  assert(manifest.content_hash === fixtureManifest.content_hash, "committed emitter did not keep precedence");
});

test("T826/REQ-671: committed fixture emitter --check and --staged purity", () => {
  const check = spawnSync("node", [COMMITTED_EMITTER, "--check"], { cwd: REPO_ROOT, encoding: "utf-8" });
  assert((check.status ?? -1) === 0, `fixture --check failed: ${(check.stdout ?? "")}${(check.stderr ?? "")}`);

  const stagedOut = join(TMP, "fixture-staged");
  const staged = spawnSync("node", [COMMITTED_EMITTER, "--out", stagedOut, "--staged"], { cwd: REPO_ROOT, encoding: "utf-8" });
  assert((staged.status ?? -1) === 0, `fixture --staged failed: ${(staged.stdout ?? "")}${(staged.stderr ?? "")}`);
  for (const f of ["manifest.json", "index.json", "model.json", "tools.json", "resources.json", "prompts.json"]) {
    assert(readFileSync(join(stagedOut, f), "utf-8") === readFileSync(join(COMMITTED_FIXTURE_DIR, f), "utf-8"),
      `staged fixture ${f} is not byte-identical`);
  }

  const badBase = join(TMP, "fixture-staged-defect");
  cpSync(COMMITTED_FIXTURE_DIR, badBase, { recursive: true });
  writeFileSync(join(badBase, "tools.json"), JSON.stringify([{
    name: "bad_tool", title: "Bad Tool", kind: "lookup", inputSchema: { type: "object", properties: {} },
  }], null, 2) + "\n");
  const stagedBadOut = join(TMP, "fixture-staged-defect-out");
  const stagedBad = spawnSync("node", [COMMITTED_EMITTER, "--baseline", badBase, "--out", stagedBadOut, "--staged"], { cwd: REPO_ROOT, encoding: "utf-8" });
  assert((stagedBad.status ?? -1) === 0, `staged fixture must skip gates: ${(stagedBad.stdout ?? "")}${(stagedBad.stderr ?? "")}`);
});

test("T656/REQ-563: the committed fixture emitter reproduces all six files byte-identically", () => {
  const repo = join(import.meta.dirname, "..", "..");
  const emitter = join(repo, "scripts", "ruleset-builds", "fixture", "build-package.mjs");
  const current = spawnSync("node", [emitter, "--check"], { cwd: repo, encoding: "utf-8" });
  assert(current.status === 0, `fresh emission drifted: ${(current.stdout ?? "")}${(current.stderr ?? "")}`);

  // A defective copy is refused by the emitter, naming the defect.
  const base = join(TMP, "fixture-defect");
  cpSync(join(repo, "holonovel", "testdata", "rulesets", "fixture"), base, { recursive: true });
  writeFileSync(join(base, "tools.json"), JSON.stringify([{
    name: "bad_tool", title: "Bad Tool", kind: "lookup",
    inputSchema: { type: "object", properties: {} },
  }], null, 2) + "\n");
  const bad = spawnSync("node", [emitter, "--baseline", base, "--out", join(TMP, "fixture-defect-out"), "--no-backup"], { cwd: repo, encoding: "utf-8" });
  assert(bad.status !== 0, "emitter accepted a gate-defective package");
  assert(/bad_tool/.test(`${bad.stdout ?? ""}${bad.stderr ?? ""}`), `defect not named: ${(bad.stdout ?? "")}${(bad.stderr ?? "")}`);
});

test("T737/REQ-619: reference emitter populates creator/attribution from its provenance record", () => {
  const base = join(TMP, "swse-prov-base");
  emitPackage(base, goodParts());
  const toolsPath = join(base, "tools.json");
  const stripped = JSON.parse(readFileSync(toolsPath, "utf-8"));
  for (const t of stripped) { delete t.group; delete t.phases; }
  writeFileSync(toolsPath, JSON.stringify(stripped, null, 2) + "\n");

  const emitter = STUB;
  const provPath = STUB_PROVENANCE;
  const expected = JSON.parse(readFileSync(provPath, "utf-8"));
  const env = { ...process.env, HOLONOVEL_BUILD_TIMESTAMP: "2020-01-01T00:00:00.000Z" };
  const out = join(TMP, "swse-prov-out");
  const r = spawnSync("node", [emitter, "--baseline", base, "--out", out, "--no-backup"], { encoding: "utf-8", env });
  assert(r.status === 0, `emitter failed: ${(r.stderr ?? "") + (r.stdout ?? "")}`);
  const manifest = JSON.parse(readFileSync(join(out, "manifest.json"), "utf-8"));
  assert(manifest.creator === expected.creator, `creator not populated: ${manifest.creator}`);
  assert(manifest.attribution === expected.attribution, `attribution not populated: ${manifest.attribution}`);

  // A missing provenance record omits both fields rather than fabricating them.
  const parked = `${provPath}.test-parked`;
  renameSync(provPath, parked);
  try {
    const out2 = join(TMP, "swse-prov-out-none");
    const r2 = spawnSync("node", [emitter, "--baseline", base, "--out", out2, "--no-backup"], { encoding: "utf-8", env });
    assert(r2.status === 0, `emitter failed without provenance: ${(r2.stderr ?? "") + (r2.stdout ?? "")}`);
    const manifest2 = JSON.parse(readFileSync(join(out2, "manifest.json"), "utf-8"));
    assert(!("creator" in manifest2), "creator fabricated without a record");
    assert(!("attribution" in manifest2), "attribution fabricated without a record");
  } finally {
    renameSync(parked, provPath);
  }
});

test("REQ-432: APPENDIX_U_LICENSES matches Appendix U's license column", () => {
  const spec = readFileSync(join(import.meta.dirname, "..", "..", "spec", "appendices-licenses.md"), "utf-8");
  const declared = new Set<string>();
  for (const line of spec.split("\n")) {
    if (!line.startsWith("| ")) continue;
    const cells = line.split("|").map((c) => c.trim());
    if (cells.length < 5) continue;
    if (!["Ruleset data", "World model conventions", "Narrative frameworks", "Borrowed mechanics"].includes(cells[2])) continue;
    declared.add(cells[3]);
  }
  assert(declared.size > 0, "no Appendix U license rows parsed");
  const missing = [...declared].filter((l) => !APPENDIX_U_LICENSES.has(l));
  const extra = [...APPENDIX_U_LICENSES].filter((l) => !declared.has(l));
  assert(missing.length === 0, `license constant omits Appendix U rows: ${missing.join(", ")}`);
  assert(extra.length === 0, `license constant carries values no Appendix U row authorizes: ${extra.join(", ")}`);
});

// T541/REQ-451 — the vendor manifest gate hashes every row and fails a tampered
// or unprovenanced copy. The fixture mirrors the whole narrative tree because the
// checker resolves each row against `narrative_world_model/narrative/`; a
// manifest-only copy would fail for missing files rather than for a bad hash.
test("T541/REQ-451: vendor manifest verification passes a clean copy and fails tampered or unprovenanced rows", () => {
  const VENDOR_GATE = join(REPO_ROOT, "holonovel", "scripts", "check-vendor-manifest.ts");
  const runVendor = (root: string) => {
    const r = spawnSync("npx", ["tsx", VENDOR_GATE, "--strict", "--root", root], { encoding: "utf-8" });
    return { code: r.status ?? -1, out: `${r.stdout ?? ""}${r.stderr ?? ""}` };
  };
  const mirror = (name: string) => {
    const dir = join(TMP, name);
    cpSync(join(REPO_ROOT, "holonovel", "narrative_world_model"), join(dir, "narrative_world_model"), { recursive: true });
    return dir;
  };
  const manifestOf = (dir: string) => join(dir, "narrative_world_model", "MANIFEST.md");

  const clean = mirror("vendor-clean");
  const cleanRun = runVendor(clean);
  assert(cleanRun.code === 0, `clean strict verification failed: ${cleanRun.out.slice(-300)}`);

  const tampered = mirror("vendor-tampered");
  const hashRows = readFileSync(manifestOf(tampered), "utf-8")
    .split("\n")
    .map((line) => line.split("|").map((c) => c.trim()))
    .filter((cells) => cells.length > 11 && /^[0-9a-f]{64}$/i.test(cells[4] ?? ""));
  assert(hashRows.length > 0, "no hash-bearing manifest row found");
  const narrativeRoot = join(tampered, "narrative_world_model", "narrative");
  const target = join(narrativeRoot, hashRows[0]![3]!);
  assert(existsSync(target), `manifest names a missing source file: ${hashRows[0]![3]}`);
  writeFileSync(target, `${readFileSync(target, "utf-8")}\n`);
  const tamperedRun = runVendor(tampered);
  assert(tamperedRun.code === 1, "a modified vendor source file must fail strict verification");
  assert(tamperedRun.out.includes("MISMATCH"), "the tampered failure names the hash mismatch");

  const unprovenanced = mirror("vendor-nourl");
  writeFileSync(manifestOf(unprovenanced), readFileSync(manifestOf(unprovenanced), "utf-8").replace(/https:\/\//g, ""));
  const urlRun = runVendor(unprovenanced);
  assert(urlRun.code === 1, "a row with its https URL removed must fail strict verification");
  assert(/BADURL|missing URL/.test(urlRun.out), "the URL failure names provenance");
});

// T542/REQ-452 — conversion evidence: a ruleset-free record is waived, a
// structured record (or the defined DECISIONS.md G.5 fallback) is validated,
// unknown flags are refused, and only --strict turns findings into exit 1.
function conversionRecordFixture(): any {
  return {
    schema_version: 1,
    source_workflow: "convert",
    provenance: "tool",
    justification: "",
    converter: { name: "poppler", version: "26.08.0" },
    source: { path: "source.pdf", sha256: "a".repeat(64) },
    phase1: { page: 1, fidelity: 88 },
    reading_order: { score: 62, metric: "lcs-block-sequence" },
    ocr: { used: false, confidence: null, mean_chars_per_page: 1200 },
    pages: [
      { page: 1, content_type: "phase-1 trial", fidelity: 88, artifacts: [], disposition: "none" },
      { page: 2, content_type: "table", fidelity: 94, artifacts: ["1 merged cell expanded"], disposition: "waived" },
    ],
    artifacts: [{ page: 2, kind: "table", description: "1 merged cell expanded", disposition: "waived" }],
    cross_converter: {
      comparisons: [{ page: 1, converter: "pymupdf", disagreements: 0, disposition: "none" }],
      single_converter_justification: "",
    },
  };
}

function decisionsFallbackFixture(options: { cross?: string; extraEvidence?: string; omitTrial?: boolean } = {}): string {
  const tableRows = options.omitTrial
    ? ["| 2 | table | 94% | 1 merged cell expanded | waived |"]
    : [
        "| 1 | phase-1 trial | 88% | — | — |",
        "| 2 | table | 94% | 1 merged cell expanded | waived |",
      ];
  return [
    "# Decisions",
    "",
    "<!-- @section versions -->",
    "converter: poppler 26.08.0",
    "",
    "<!-- @section waivers -->",
    "artifact disposition: fixed",
    options.cross ?? "cross-converter: poppler vs PyMuPDF, 0 disagreements",
    "Justification: phase-1 trial sampled page 1 and content types 2-3",
    "Reading order: 62% block-sequence agreement",
    "",
    "<!-- @section evidence -->",
    "| Page | Content type | Fidelity % | Artifacts | Disposition |",
    "| ---- | ------------ | ---------- | --------- | ----------- |",
    ...tableRows,
    options.extraEvidence ?? "",
    "",
  ].join("\n");
}

test("T542/REQ-452: conversion evidence waives a record-free build", () => {
  const CONVERSION_GATE = join(REPO_ROOT, "holonovel", "scripts", "check-conversion-evidence.ts");
  const runConversion = (args: string[]) => {
    const r = spawnSync("npx", ["tsx", CONVERSION_GATE, ...args], { encoding: "utf-8" });
    return { code: r.status ?? -1, out: `${r.stdout ?? ""}${r.stderr ?? ""}` };
  };
  const waived = join(TMP, "decisions-waived.md");
  writeFileSync(waived, "# Decisions\n\nNo conversion records for this build.\n");
  const waivedRun = runConversion(["--strict", "--decisions", waived]);
  assert(waivedRun.code === 0, "a ruleset-free record must be waived, not failed");
  assert(waivedRun.out.includes("conversion not selected"), "the waived path announces itself");
});

test("T542/REQ-452: unknown flags are rejected with exit 1", () => {
  const CONVERSION_GATE = join(REPO_ROOT, "holonovel", "scripts", "check-conversion-evidence.ts");
  const r = spawnSync("npx", ["tsx", CONVERSION_GATE, "--bogus-flag"], { encoding: "utf-8" });
  const out = `${r.stdout ?? ""}${r.stderr ?? ""}`;
  assert((r.status ?? -1) === 1, `expected exit 1 for unknown flag, got ${r.status}: ${out}`);
  assert(out.includes("unknown flag"), `unknown-flag diagnostic missing: ${out}`);
});

test("T542/REQ-452: a conformant structured DECISIONS G.5 fallback passes", () => {
  const CONVERSION_GATE = join(REPO_ROOT, "holonovel", "scripts", "check-conversion-evidence.ts");
  const good = join(TMP, "decisions-structured-good.md");
  writeFileSync(good, decisionsFallbackFixture());
  const r = spawnSync("npx", ["tsx", CONVERSION_GATE, "--strict", "--decisions", good], { encoding: "utf-8" });
  const out = `${r.stdout ?? ""}${r.stderr ?? ""}`;
  assert((r.status ?? -1) === 0, `structured G.5 fallback must pass strict: ${out}`);
});

test("T542/REQ-452: DECISIONS fallback accepts [single-converter] and ignores threshold prose", () => {
  const CONVERSION_GATE = join(REPO_ROOT, "holonovel", "scripts", "check-conversion-evidence.ts");
  const single = join(TMP, "decisions-single-converter.md");
  writeFileSync(
    single,
    decisionsFallbackFixture({
      cross: "[single-converter] only poppler is available on this host",
      extraEvidence: "Note: the content threshold is 90% and trial threshold is 70%; Reading order: 41% block-sequence agreement.",
    }),
  );
  const r = spawnSync("npx", ["tsx", CONVERSION_GATE, "--strict", "--decisions", single], { encoding: "utf-8" });
  const out = `${r.stdout ?? ""}${r.stderr ?? ""}`;
  assert((r.status ?? -1) === 0, `single-converter and threshold prose must not fail: ${out}`);
});

test("T542/REQ-452: DECISIONS fallback requires a phase-1 trial row and a justification line", () => {
  const CONVERSION_GATE = join(REPO_ROOT, "holonovel", "scripts", "check-conversion-evidence.ts");
  const noTrial = join(TMP, "decisions-no-trial.md");
  writeFileSync(noTrial, decisionsFallbackFixture({ omitTrial: true }));
  const r1 = spawnSync("npx", ["tsx", CONVERSION_GATE, "--strict", "--decisions", noTrial], { encoding: "utf-8" });
  const out1 = `${r1.stdout ?? ""}${r1.stderr ?? ""}`;
  assert((r1.status ?? -1) === 1, `missing phase-1 trial row must fail strict: ${out1}`);
  assert(out1.includes("phase-1 trial"), `phase-1 trial finding not named: ${out1}`);

  const noJustification = join(TMP, "decisions-no-justification.md");
  writeFileSync(
    noJustification,
    decisionsFallbackFixture().replace("Justification: phase-1 trial sampled page 1 and content types 2-3", "Justification:"),
  );
  const r2 = spawnSync("npx", ["tsx", CONVERSION_GATE, "--strict", "--decisions", noJustification], { encoding: "utf-8" });
  const out2 = `${r2.stdout ?? ""}${r2.stderr ?? ""}`;
  assert((r2.status ?? -1) === 1, `empty justification line must fail strict: ${out2}`);
  assert(out2.includes("Justification"), `justification finding not named: ${out2}`);
});

test("T542/REQ-452: structured --record validates fields, thresholds, dispositions, and provenance", () => {
  const CONVERSION_GATE = join(REPO_ROOT, "holonovel", "scripts", "check-conversion-evidence.ts");
  const runRecord = (record: any, extraArgs: string[] = ["--strict"]) => {
    const file = join(TMP, `record-${Math.random().toString(36).slice(2)}.json`);
    writeFileSync(file, JSON.stringify(record, null, 2));
    const r = spawnSync("npx", ["tsx", CONVERSION_GATE, ...extraArgs, "--record", file], { encoding: "utf-8" });
    return { code: r.status ?? -1, out: `${r.stdout ?? ""}${r.stderr ?? ""}` };
  };

  const good = runRecord(conversionRecordFixture());
  assert(good.code === 0, `valid structured record must pass strict: ${good.out}`);

  const missing = conversionRecordFixture();
  delete missing.pages;
  const missingRun = runRecord(missing);
  assert(missingRun.code === 1, `missing pages must fail strict: ${missingRun.out}`);

  const wrongType = conversionRecordFixture();
  wrongType.converter = "poppler";
  const wrongTypeRun = runRecord(wrongType);
  assert(wrongTypeRun.code === 1, `wrong converter type must fail strict: ${wrongTypeRun.out}`);

  const emptyArray = conversionRecordFixture();
  emptyArray.pages = [];
  const emptyRun = runRecord(emptyArray);
  assert(emptyRun.code === 1, `empty pages array must fail strict: ${emptyRun.out}`);

  const noCross = conversionRecordFixture();
  noCross.cross_converter = { comparisons: [], single_converter_justification: "" };
  const noCrossRun = runRecord(noCross);
  assert(noCrossRun.code === 1, `empty comparisons without justification must fail strict: ${noCrossRun.out}`);

  const pending = conversionRecordFixture();
  pending.pages[1].disposition = "pending";
  const pendingRun = runRecord(pending);
  assert(pendingRun.code === 1, `pending disposition must fail strict: ${pendingRun.out}`);

  const lowFidelity = conversionRecordFixture();
  lowFidelity.pages[1].fidelity = 85;
  const lowRun = runRecord(lowFidelity);
  assert(lowRun.code === 1, `content fidelity below 90% must fail strict: ${lowRun.out}`);
  assert(lowRun.out.includes("content-fidelity"), `fidelity failure names the content bar: ${lowRun.out}`);

  const lowPhase1 = conversionRecordFixture();
  lowPhase1.phase1.fidelity = 60;
  const lowPhase1Run = runRecord(lowPhase1);
  assert(lowPhase1Run.code === 1, `Phase-1 fidelity below 70% must fail strict: ${lowPhase1Run.out}`);

  const handAuthored = conversionRecordFixture();
  handAuthored.provenance = "hand-authored";
  handAuthored.justification = "";
  const handRun = runRecord(handAuthored);
  assert(handRun.code === 1, `hand-authored record without justification must fail strict: ${handRun.out}`);
  assert(handRun.out.includes("justification"), `hand-authored failure names the justification: ${handRun.out}`);

  const lowReadingOrder = conversionRecordFixture();
  lowReadingOrder.reading_order.score = 5;
  const lowReadingOrderRun = runRecord(lowReadingOrder);
  assert(lowReadingOrderRun.code === 0, `reading-order score must not be compared to fidelity thresholds: ${lowReadingOrderRun.out}`);

  const nonStrict = conversionRecordFixture();
  nonStrict.pages = [];
  const nonStrictRun = runRecord(nonStrict, []);
  assert(nonStrictRun.code === 0, `without --strict findings must exit 0: ${nonStrictRun.out}`);
  assert(nonStrictRun.out.includes("FAIL"), `report-only run prints FAIL lines: ${nonStrictRun.out}`);

  const missingRecord = join(TMP, "record-missing.json");
  const missingFile = spawnSync("npx", ["tsx", CONVERSION_GATE, "--strict", "--record", missingRecord], { encoding: "utf-8" });
  assert((missingFile.status ?? -1) === 2, `missing --record input must exit 2, got ${missingFile.status}`);
});

// T802/REQ-196h — red row for I5. A declared create reports the stored roster
// entry, so a static default that overlays a grant is reported once, at its
// stored value, instead of echoing the input grant.
await testAsync("T802/REQ-196h: a declared create reports the stored grant, not the input", async () => {
  const parts = fidelityParts();
  const pkgDir = join(TMP, "create-fidelity");
  emitPackage(pkgDir, parts);

  const dataDir = join(TMP, "create-fidelity-data");
  const target = join(dataDir, "rulesets", parts.slug);
  mkdirSync(target, { recursive: true });
  for (const f of ["manifest.json", "index.json", "model.json", "tools.json", "resources.json", "prompts.json"]) {
    cpSync(join(pkgDir, f), join(target, f));
  }

  // The data directory is read when the server module first evaluates, so set it
  // before the dynamic import and never import the server entry earlier.
  process.env.TTRPG_DATA_DIR = dataDir;
  process.env.TTRPG_STARTER_NOVEL = "off";
  const { createEngine } = await import("../src/engine.js");
  const engine = await createEngine();
  try {
    await engine.tools.call("manage_novel", { action: "create", name: "Create Fidelity" });
    await engine.tools.call("set_badge", { badge: "game_master" });
    const raised = textOf(await engine.tools.call("fidelity_create_hero", { name: "Grit" }));
    assert(raised.includes("stat-array"), `first step not raised: ${raised.slice(0, 160)}`);
    const done = textOf(await engine.tools.call("respond_decision", { decision: "stat-array", option: "strong" }));
    assert(done.startsWith("[OK]"), `create did not succeed: ${done.slice(0, 160)}`);
    assert(!done.includes("Grit +5"), `reply echoes the input grant instead of the stored default: ${done}`);
    assert(done.includes("Grit 3"), `reply omits the stored default: ${done}`);
    assert(done.includes("Nerve +2"), `reply omits the stored grant: ${done}`);
    assert(done.includes("Harm 0/6"), `reply omits the static stat: ${done}`);
  } finally {
    engine.close();
  }
});

console.log(`\n${passed} passed, ${failed} failed`);
rmSync(TMP, { recursive: true, force: true });
if (failed === 0) harnessComplete();
process.exit(failed > 0 ? 1 : 0);
