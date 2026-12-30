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
import { emitPackage, surfaceFor } from "../../scripts/lib/ruleset-package.mjs";
import { normalizeAnchorKey, parseMarkdownHeadings } from "../../scripts/lib/ruleset-source.mjs";
import { searchIndex } from "../src/core/ruleset-search.js";
import { deriveAnchor } from "../src/core/anchors.js";
import { runRebuildWithGates } from "../../scripts/lib/ruleset-registry.js";
import { calculateRulesetCoverage } from "../../scripts/lib/ruleset-coverage.js";
import * as rulesetsModule from "../src/rulesets.js";
import {
  validateToolSchema,
  CORE_TOOL_GROUPS,
  CORE_TOOL_PHASES,
  APPENDIX_U_LICENSES,
} from "../src/rulesets.js";
import { PACKAGE_FORMAT } from "../src/generated/contract-fingerprints.js";
import { classifyFrontMatterZone, isColophonHeading, isFrontMatterHeading } from "../../scripts/lib/front-matter.js";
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
  return runGateWith(dir, []);
}
function runGateWith(dir: string, args: string[]): { code: number; out: string } {
  const r = spawnSync("npx", ["tsx", GATE, dir, ...args], { encoding: "utf-8" });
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
      { name: "core_mechanic", title: "Core", description: "Core mechanic. Use when: asked. Do NOT use when: rolling — use roll_check.", kind: "info", group: "table", phases: ["none", "setup", "scene", "closed"], mutation_class: "read", inputSchema: { type: "object", properties: {} } },
      { name: "roll_check", title: "Roll", description: "Roll a d100 check. Use when: checking. Do NOT use when: info — use core_mechanic.", kind: "roll", group: "resolve", phases: ["scene", "combat", "downtime"], mutation_class: "read", defaultDice: "1d100", inputSchema: { type: "object", properties: { modifier: { type: "number", description: "mod" } }, required: ["modifier"] } },
      { name: "lookup_thing", title: "Thing", description: "Look up a thing. Use when: resolving. Do NOT use when: unknown — use core_mechanic.", kind: "lookup", group: "lookup", phases: ["none", "setup", "scene", "combat", "downtime", "closed"], mutation_class: "read", collection: "things", inputSchema: { type: "object", properties: { key: { type: "string", description: "k" } }, required: ["key"] } },
      { name: "create_hero", title: "Create Hero", description: "Create a hero. Use when: starting play. Do NOT use when: looking up — use lookup_thing.", kind: "create", group: "author", phases: ["none", "setup", "scene", "closed"], mutation_class: "write", inputSchema: { type: "object", properties: { name: { type: "string", description: "name" } }, required: ["name"] } },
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
  for (const h of ["Combat", "Mecha Damage", "Pilot Veritech Fighter", "Random Hit Location", "Experience Points", "Combat Credits", "CONDITIONS"]) {
    assert(!isColophonHeading(h), `expected ruleset heading: ${h}`);
  }
  assert(isFrontMatterHeading("Table of Contents") && isFrontMatterHeading("Credits"), "front-matter heading predicate missing TOC/credits");
  const tocZone = classifyFrontMatterZone(
    [
      { page: 1, lines: [{ text: "Credits", heading: true }, { text: "ISBN 0-000-00000-0", heading: false }] },
      { page: 2, lines: [{ text: "Combat", heading: true }, { text: "Roll a die.", heading: false }] },
      { page: 3, lines: [{ text: "CREDITS", heading: true }, { text: "Starting credits buy gear.", heading: false }] },
    ],
    [
      { level: 1, title: "Credits", page: 1 },
      { level: 1, title: "Combat", page: 2 },
    ],
  );
  assert(tocZone.exclusions.get(1)?.wholePage === true, "TOC boundary did not exclude leading front-matter page");
  assert(!tocZone.exclusions.has(2) && !tocZone.exclusions.has(3), "TOC boundary excluded a body rules page");
  const noTocZone = classifyFrontMatterZone([
    { page: 1, lines: [{ text: "Credits", heading: true }, { text: "ISBN 0-000-00000-0", heading: false }] },
    { page: 2, lines: [{ text: "CREDITS", heading: true }, { text: "Starting credits buy gear.", heading: false }] },
  ]);
  assert(noTocZone.exclusions.get(1)?.wholePage === true, "leading colophon page was not excluded");
  assert(!noTocZone.exclusions.has(2), "bounded classifier dropped a rules page headed CREDITS");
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
    name: "orphan_tool", title: "Orphan", kind: "lookup", mutation_class: "read",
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
    phases: ["scene"], mutation_class: "read",
    description: "Look up. Use when: looking. Do NOT use when: not — use core_mechanic.",
    inputSchema: { type: "object", properties: { key: { type: "string", description: "k" } } },
  };
  assert(validateToolSchema(schema).some((d) => d.includes("unknown surface group")), "unknown-group not reported");
});

test("T671/REQ-578: conformant generated tool passes the surface check", () => {
  const schema: any = {
    name: "lookup_thing", title: "Thing", kind: "lookup", group: "lookup",
    phases: ["scene"], mutation_class: "read", collection: "things",
    description: "Look up a thing. Use when: resolving. Do NOT use when: unknown — use core_mechanic.",
    inputSchema: { type: "object", properties: { key: { type: "string", description: "k" } } },
  };
  assert(validateToolSchema(schema, "fixture").length === 0, validateToolSchema(schema, "fixture").join("; "));
});

test("T828/REQ-673: package tool missing or mismatched mutation_class fails validation", () => {
  const base: any = {
    name: "lookup_thing", title: "Thing", kind: "lookup", group: "lookup",
    phases: ["scene"], collection: "things",
    description: "Look up a thing. Use when: resolving. Do NOT use when: unknown — use core_mechanic.",
    inputSchema: { type: "object", properties: { key: { type: "string", description: "k" } } },
  };
  const missing = validateToolSchema(base, "fixture");
  assert(missing.includes("missing mutation_class"), `missing mutation_class not reported: ${missing.join("; ")}`);
  const wrong = validateToolSchema({ ...base, mutation_class: "write" }, "fixture");
  assert(wrong.some((d) => d.includes("mutation_class") && d.includes("read")), `kind mismatch not reported with expected class: ${wrong.join("; ")}`);
  const badCreate = validateToolSchema({ ...base, name: "create_hero", kind: "create", group: "author", mutation_class: "read" }, "fixture");
  assert(badCreate.some((d) => d.includes("mutation_class") && d.includes("write")), `create read class not rejected: ${badCreate.join("; ")}`);
  const unknown = validateToolSchema({ ...base, mutation_class: "destructive" } as any, "fixture");
  assert(unknown.some((d) => d.includes("unknown mutation_class")), `unknown mutation_class not reported: ${unknown.join("; ")}`);
  const good = validateToolSchema({ ...base, mutation_class: "read" }, "fixture");
  assert(good.length === 0, `conformant tool rejected: ${good.join("; ")}`);
});

test("T828/REQ-673: explicit non-default host-derived fields are rejected", () => {
  const base: any = {
    name: "lookup_thing", title: "Thing", kind: "lookup", group: "lookup",
    phases: ["scene"], mutation_class: "read", collection: "things",
    description: "Look up a thing. Use when: resolving. Do NOT use when: unknown — use core_mechanic.",
    inputSchema: { type: "object", properties: { key: { type: "string", description: "k" } } },
  };
  const cases: Array<[string, Record<string, unknown>]> = [
    ["entry", { entry: true }],
    ["ruleset", { ruleset: "other-slug" }],
    ["preconditions", { preconditions: ["combat_active"] }],
    ["successors", { successors: ["manage_scene.set"] }],
    ["edges", { edges: ["resolve:scene"] }],
  ];
  for (const [field, extra] of cases) {
    const defects = validateToolSchema({ ...base, ...extra }, "fixture");
    assert(defects.some((d) => d.includes("non-default host field") && d.includes(field)), `${field}: non-default value not rejected: ${defects.join("; ")}`);
  }
  const defaults = validateToolSchema({
    ...base, entry: false, ruleset: "fixture", preconditions: [], successors: [], edges: [],
  }, "fixture");
  assert(defaults.length === 0, `default explicit values rejected: ${defaults.join("; ")}`);
});

test("T828/REQ-673: host derives default surface fields from a package declaration", () => {
  const derived = (rulesetsModule as any).deriveRulesetToolSurface({
    name: "lookup_thing", title: "Thing", kind: "lookup", group: "lookup",
    phases: ["scene"], mutation_class: "read", collection: "things",
    description: "Look up a thing. Use when: resolving. Do NOT use when: unknown — use core_mechanic.",
    inputSchema: { type: "object", properties: { key: { type: "string", description: "k" } } },
  } as any, "fixture");
  assert(derived.group === "lookup", `group not derived: ${derived.group}`);
  assert(JSON.stringify(derived.phases) === JSON.stringify(["scene"]), `phases not carried: ${JSON.stringify(derived.phases)}`);
  assert(derived.mutation_class === "read", `mutation_class not carried: ${derived.mutation_class}`);
  assert(derived.entry === false, `entry must derive false: ${derived.entry}`);
  assert(derived.ruleset === "fixture", `ruleset must derive the slug: ${derived.ruleset}`);
  for (const field of ["preconditions", "successors", "edges"] as const) {
    assert(Array.isArray(derived[field]) && derived[field].length === 0, `${field} must derive empty: ${JSON.stringify(derived[field])}`);
  }
});

test("T828/REQ-673: over-ten package group is refused while a one-tool group passes", () => {
  const over = Array.from({ length: 11 }, (_, i) => ({ name: `lookup_${i}`, group: "lookup" } as any));
  const defects = (rulesetsModule as any).validatePackageGroupBalance(over);
  assert(defects.length === 1, `expected one over-ten defect, got ${JSON.stringify(defects)}`);
  assert(defects[0].group === "lookup" && defects[0].count === 11, `defect must name group and count: ${JSON.stringify(defects[0])}`);
  assert(defects[0].defect.includes("lookup") && defects[0].defect.includes("11"), `defect text must name group and count: ${defects[0].defect}`);
  const oneToolGroup = [{ name: "only_one", group: "lookup" } as any];
  assert((rulesetsModule as any).validatePackageGroupBalance(oneToolGroup).length === 0, "packages must permit a one-tool group");
});

test("T828/REQ-673: surfaceFor authors the kind-matched mutation_class", () => {
  for (const kind of ["lookup", "search", "info", "roll", "table"] as const) {
    assert(surfaceFor({ kind } as any).mutation_class === "read", `${kind} must declare mutation_class read`);
  }
  const created = surfaceFor({ kind: "create" } as any);
  assert(created.mutation_class === "write", `create must declare mutation_class write: ${JSON.stringify(created)}`);
  assert(created.group === "author", `create must stay in author group: ${created.group}`);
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

test("T660/REQ-567: host under-two group balance stays enforced for host proxies", () => {
  const { defs, registry } = surfaceFixture();
  defs.tools = defs.tools.filter((t: any) => t.name !== "lookup_b");
  delete registry.actions["lookup_b.run"];
  const r = runSurfaceGate("under-two", defs, registry);
  assert(r.code === 1, `expected exit 1, got ${r.code}: ${r.out}`);
  assert(r.out.includes("group lookup: 1 tools, outside 2–10"), `missing under-two host defect: ${r.out}`);
});

test("T660/REQ-567: host one-entry-per-group stays enforced (zero entries fails)", () => {
  const { defs, registry } = surfaceFixture();
  registry.actions["lookup_a.run"].entry = false;
  const r = runSurfaceGate("zero-entry", defs, registry);
  assert(r.code === 1, `expected exit 1, got ${r.code}: ${r.out}`);
  assert(r.out.includes("group lookup: expected exactly one entry action, found 0"), `missing zero-entry host defect: ${r.out}`);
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

// T638/REQ-551 — structural anchors, cross-references, source-heading
// resolution, source-policy gating, and excluded-table registration. The
// converted fixture carries derived anchors ("Dice", "notes", collision anchor
// "notes-1") and a source markdown file whose repeated "Notes" heading proves
// the collision-safe `deriveAnchor` path.
function writeSource(name: string, headings: string[]): string {
  const file = join(TMP, name);
  writeFileSync(file, `${headings.map((h) => `## ${h}\n`).join("\n")}`);
  return file;
}

function convertedParts(): any {
  const p: any = goodParts();
  p.packageFormat = PACKAGE_FORMAT;
  p.sourceWorkflow = "convert";
  p.index = [
    { id: "thing-1", anchor: "Dice", source_file: "f.md", content: "x", confidence: "HIGH" },
    { id: "notes-1", anchor: "notes", source_file: "f.md", content: "n", confidence: "HIGH" },
    { id: "notes-2", anchor: "notes-1", source_file: "f.md", content: "n2", confidence: "HIGH" },
  ];
  p.model.things["thing-1"].source_anchor = "Dice";
  p.model.generation_tables["gen-1"].structure_verified = true;
  return p;
}

function writeConvertedSource(name: string, headings = ["Dice", "Notes", "Notes"]): string {
  return writeSource(name, headings);
}

test("T638/REQ-551: converted package without --source fails; with a source file or directory passes", () => {
  const dir = join(TMP, "convert-source-policy");
  emitPackage(dir, convertedParts());
  const without = runGate(dir);
  assert(without.code === 1, `converted package without --source must fail, got ${without.code}: ${without.out}`);
  assert(without.out.includes("--source"), `missing-source finding does not name --source: ${without.out}`);
  assert(without.out.includes("fix:"), `missing-source finding lacks a remedy: ${without.out}`);

  const sourceFile = writeConvertedSource("converted-source-file.md");
  const withFile = runGateWith(dir, ["--source", sourceFile]);
  assert(withFile.code === 0, `--source file must resolve the converted fixture, got ${withFile.code}: ${withFile.out}`);

  const sourceDir = join(TMP, "converted-source-dir");
  mkdirSync(sourceDir, { recursive: true });
  writeFileSync(join(sourceDir, "f.md"), readFileSync(sourceFile, "utf-8"));
  const withDir = runGateWith(dir, ["--source", sourceDir]);
  assert(withDir.code === 0, `--source directory must resolve source_file f.md, got ${withDir.code}: ${withDir.out}`);
});

test("T638/REQ-551: missing source heading, source file, or model anchor fails naming entry, anchor/file, and fix", () => {
  const dir = join(TMP, "convert-missing-anchor");
  emitPackage(dir, convertedParts());
  const missingHeading = writeConvertedSource("missing-anchor-source.md", ["Notes", "Notes"]);
  const r = runGateWith(dir, ["--source", missingHeading]);
  assert(r.code === 1, `missing source heading must fail, got ${r.code}: ${r.out}`);
  assert(r.out.includes("thing-1"), `missing-heading finding omits the entry: ${r.out}`);
  assert(r.out.includes("Dice"), `missing-heading finding omits the anchor: ${r.out}`);
  assert(r.out.includes("fix:"), `missing-heading finding lacks a remedy: ${r.out}`);

  const sourceDir = join(TMP, "missing-anchor-dir");
  mkdirSync(sourceDir, { recursive: true });
  writeFileSync(join(sourceDir, "other.md"), "## Dice\n## Notes\n## Notes\n");
  const missingFile = runGateWith(dir, ["--source", sourceDir]);
  assert(missingFile.code === 1, `missing source file must fail, got ${missingFile.code}: ${missingFile.out}`);
  assert(missingFile.out.includes("f.md"), `missing-file finding omits the file: ${missingFile.out}`);
  assert(missingFile.out.includes("fix:"), `missing-file finding lacks a remedy: ${missingFile.out}`);

  const badModel = convertedParts();
  badModel.model.things["thing-1"].source_anchor = "ghost-anchor";
  const badDir = join(TMP, "convert-missing-model-anchor");
  emitPackage(badDir, badModel);
  const modelRun = runGateWith(badDir, ["--source", missingHeading]);
  assert(modelRun.code === 1, `unresolved model source_anchor must fail, got ${modelRun.code}: ${modelRun.out}`);
  assert(modelRun.out.includes("thing-1") && modelRun.out.includes("ghost-anchor"), `model anchor finding omits entry/anchor: ${modelRun.out}`);
  assert(modelRun.out.includes("fix:"), `model anchor finding lacks a remedy: ${modelRun.out}`);
});

// @branch REQ-551 references
// @branch REQ-551 cross-refs
test("T638/REQ-551: open cross_refs/references id fails naming entry and id; closed ids pass", () => {
  const source = writeConvertedSource("cross-ref-source.md");

  const openRefs = convertedParts();
  openRefs.model.things["thing-1"].cross_refs = ["ghost-id"];
  const refsDir = join(TMP, "convert-open-cross-refs");
  emitPackage(refsDir, openRefs);
  const refsRun = runGateWith(refsDir, ["--source", source]);
  assert(refsRun.code === 1, `open cross_refs must fail, got ${refsRun.code}: ${refsRun.out}`);
  assert(refsRun.out.includes("thing-1") && refsRun.out.includes("ghost-id"), `cross_refs finding omits entry/id: ${refsRun.out}`);
  assert(refsRun.out.includes("fix:"), `cross_refs finding lacks a remedy: ${refsRun.out}`);

  const openReferences = convertedParts();
  openReferences.model.info.core_mechanic.references = ["ghost-id"];
  const referencesDir = join(TMP, "convert-open-references");
  emitPackage(referencesDir, openReferences);
  const referencesRun = runGateWith(referencesDir, ["--source", source]);
  assert(referencesRun.code === 1, `open references must fail, got ${referencesRun.code}: ${referencesRun.out}`);
  assert(referencesRun.out.includes("core_mechanic") && referencesRun.out.includes("ghost-id"), `references finding omits entry/id: ${referencesRun.out}`);
  assert(referencesRun.out.includes("fix:"), `references finding lacks a remedy: ${referencesRun.out}`);

  const closed = convertedParts();
  closed.model.things["thing-1"].references = ["thing-1", { id: "notes-1" }];
  closed.model.things["thing-1"].cross_refs = ["notes-2"];
  const closedDir = join(TMP, "convert-closed-refs");
  emitPackage(closedDir, closed);
  const closedRun = runGateWith(closedDir, ["--source", source]);
  assert(closedRun.code === 0, `closed references/cross_refs must pass, got ${closedRun.code}: ${closedRun.out}`);
});

test("T638/REQ-551: non-converted package warns without --source and checks source with it", () => {
  const dir = join(TMP, "nonconverted-source-policy");
  emitPackage(dir, goodParts());
  const plain = runGate(dir);
  assert(plain.code === 0, `non-converted package without --source must stay conformant, got ${plain.code}: ${plain.out}`);
  assert(/warn/i.test(plain.out) && /skipp?ed/i.test(plain.out), `non-converted run omits the source-skip warning: ${plain.out}`);
  assert(plain.out.includes("--source"), `source-skip warning omits --source: ${plain.out}`);

  const source = writeSource("nonconverted-source.md", ["Thing"]);
  const checked = runGateWith(dir, ["--source", source]);
  assert(checked.code === 0, `non-converted package with matching --source must pass, got ${checked.code}: ${checked.out}`);

  const badParts = goodParts();
  badParts.index[0].anchor = "Nope";
  const badDir = join(TMP, "nonconverted-bad-source");
  emitPackage(badDir, badParts);
  const bad = runGateWith(badDir, ["--source", source]);
  assert(bad.code === 1, `non-converted package with unmatched --source must fail, got ${bad.code}: ${bad.out}`);
  assert(bad.out.includes("Nope") && bad.out.includes("fix:"), `non-converted source failure omits anchor/remedy: ${bad.out}`);
});

test("T638/REQ-551: excluded table is rejected only when a tool registers that collection (default tables)", () => {
  const source = writeConvertedSource("excluded-collection-source.md");
  const base = convertedParts();
  base.model.tables = {
    "tbl-1": { name: "Excluded Table", structure_excluded: "merged rows" },
  };
  const unrelatedTool = {
    name: "gen_table", title: "Gen Table",
    description: "Roll on the generation table. Use when: rolling. Do NOT use when: other — use core_mechanic.",
    kind: "table", group: "table", phases: ["scene"], mutation_class: "read", collection: "generation_tables",
    inputSchema: { type: "object", properties: {} },
  };
  const unrelated = JSON.parse(JSON.stringify(base));
  unrelated.tools.push(unrelatedTool);
  const unrelatedDir = join(TMP, "excluded-table-unrelated-collection");
  emitPackage(unrelatedDir, unrelated);
  const unrelatedRun = runGateWith(unrelatedDir, ["--source", source]);
  assert(unrelatedRun.code === 0, `unrelated table tool must not reject excluded tables: ${unrelatedRun.code} ${unrelatedRun.out}`);

  const defaultTool = { ...unrelatedTool, name: "default_table", title: "Default Table" };
  delete (defaultTool as any).collection;
  const defaultParts = JSON.parse(JSON.stringify(base));
  defaultParts.tools.push(defaultTool);
  const defaultDir = join(TMP, "excluded-table-default-collection");
  emitPackage(defaultDir, defaultParts);
  const defaultRun = runGateWith(defaultDir, ["--source", source]);
  assert(defaultRun.code === 1, `table tool with default tables collection must reject excluded table: ${defaultRun.code} ${defaultRun.out}`);
  assert(defaultRun.out.includes("tbl-1") && defaultRun.out.includes("fix:"), `default-table failure omits entry/remedy: ${defaultRun.out}`);
});

test("T638/REQ-551: converted excluded table passes unregistered and fails when registered by a tool", () => {
  const source = writeConvertedSource("excluded-table-source.md");
  const unregistered = convertedParts();
  delete unregistered.model.generation_tables["gen-1"].structure_verified;
  unregistered.model.generation_tables["gen-1"].structure_excluded = "merged column in source table";
  const okDir = join(TMP, "excluded-table-unregistered");
  emitPackage(okDir, unregistered);
  const ok = runGateWith(okDir, ["--source", source]);
  assert(ok.code === 0, `excluded unregistered table must pass, got ${ok.code}: ${ok.out}`);

  const tableTool = convertedParts();
  delete tableTool.model.generation_tables["gen-1"].structure_verified;
  tableTool.model.generation_tables["gen-1"].structure_excluded = "merged column in source table";
  tableTool.tools.push({
    name: "gen_table", title: "Gen Table",
    description: "Roll on the generation table. Use when: rolling. Do NOT use when: other — use core_mechanic.",
    kind: "table", group: "table", phases: ["scene"], collection: "generation_tables",
    inputSchema: { type: "object", properties: {} },
  });
  const tableDir = join(TMP, "excluded-table-registered-table");
  emitPackage(tableDir, tableTool);
  const tableRun = runGateWith(tableDir, ["--source", source]);
  assert(tableRun.code === 1, `excluded table registered by a table tool must fail, got ${tableRun.code}: ${tableRun.out}`);
  assert(tableRun.out.includes("gen-1") && tableRun.out.includes("fix:"), `excluded-table failure omits entry/remedy: ${tableRun.out}`);

  const lookupTool = convertedParts();
  delete lookupTool.model.generation_tables["gen-1"].structure_verified;
  lookupTool.model.generation_tables["gen-1"].structure_excluded = "merged column in source table";
  lookupTool.tools.push({
    name: "lookup_gen", title: "Lookup Gen",
    description: "Look up a generation table row. Use when: resolving. Do NOT use when: other — use core_mechanic.",
    kind: "lookup", group: "lookup", phases: ["scene"], collection: "generation_tables",
    inputSchema: { type: "object", properties: { key: { type: "string", description: "k" } }, required: ["key"] },
  });
  const lookupDir = join(TMP, "excluded-table-registered-lookup");
  emitPackage(lookupDir, lookupTool);
  const lookupRun = runGateWith(lookupDir, ["--source", source]);
  assert(lookupRun.code === 1, `excluded table registered by a lookup tool must fail, got ${lookupRun.code}: ${lookupRun.out}`);
  assert(lookupRun.out.includes("gen-1") && lookupRun.out.includes("fix:"), `excluded-table lookup failure omits entry/remedy: ${lookupRun.out}`);
});

test("T638/REQ-551: ruleset:check forwards --source and --record and rejects unknown flags", () => {
  const dir = join(TMP, "ruleset-check-source");
  emitPackage(dir, convertedParts());
  const source = writeConvertedSource("ruleset-check-source.md");

  const without = spawnSync("npx", ["tsx", CHECK_RULESET, dir], { cwd: REPO_ROOT, encoding: "utf-8" });
  const withoutOut = `${without.stdout ?? ""}${without.stderr ?? ""}`;
  assert(without.status === 1, `converted package without --source must fail ruleset:check, got ${without.status}: ${withoutOut}`);
  assert(withoutOut.includes("--source"), `ruleset:check failure omits --source: ${withoutOut}`);

  const withSource = spawnSync("npx", ["tsx", CHECK_RULESET, dir, "--source", source], { cwd: REPO_ROOT, encoding: "utf-8" });
  const withSourceOut = `${withSource.stdout ?? ""}${withSource.stderr ?? ""}`;
  assert(withSource.status === 0, `ruleset:check --source must pass the converted fixture, got ${withSource.status}: ${withSourceOut}`);
  assert(withSourceOut.includes("3/3 checks passed"), `ruleset:check summary changed unexpectedly: ${withSourceOut}`);

  const recordPath = join(TMP, "ruleset-check-record.json");
  writeFileSync(recordPath, JSON.stringify({ schema_version: 1 }, null, 2));
  const withRecord = spawnSync("npx", ["tsx", CHECK_RULESET, dir, "--source", source, "--record", recordPath], { cwd: REPO_ROOT, encoding: "utf-8" });
  const withRecordOut = `${withRecord.stdout ?? ""}${withRecord.stderr ?? ""}`;
  assert(withRecord.status === 1, `bad --record must fail ruleset:check, got ${withRecord.status}: ${withRecordOut}`);
  assert(withRecordOut.includes("check-conversion-evidence"), `--record gate not named: ${withRecordOut}`);
  assert(withRecordOut.includes("structured record"), `conversion-evidence failure not forwarded: ${withRecordOut}`);

  const badFlag = spawnSync("npx", ["tsx", CHECK_RULESET, dir, "--bogus"], { cwd: REPO_ROOT, encoding: "utf-8" });
  const badFlagOut = `${badFlag.stdout ?? ""}${badFlag.stderr ?? ""}`;
  assert(badFlag.status === 1, `unknown flag must exit 1, got ${badFlag.status}: ${badFlagOut}`);
  assert(badFlagOut.includes("unknown flag"), `unknown-flag diagnostic missing: ${badFlagOut}`);
});

test("T830/REQ-675: duplicate anchor IDs across indexed source files fail naming anchor and files", () => {
  const p: any = convertedParts();
  p.index = [
    { id: "a-warning", anchor: "content-warning", source_file: "a.md", content: "a", confidence: "HIGH" },
    { id: "b-warning", anchor: "content-warning", source_file: "b.md", content: "b", confidence: "HIGH" },
  ];
  delete p.model.things["thing-1"].source_anchor;
  const dir = join(TMP, "duplicate-anchors");
  emitPackage(dir, p);
  const sourceDir = join(TMP, "duplicate-anchors-source");
  mkdirSync(sourceDir, { recursive: true });
  writeFileSync(join(sourceDir, "a.md"), "# Content Warning {#content-warning}\n");
  writeFileSync(join(sourceDir, "b.md"), "# Content Warning {#content-warning}\n");
  const r = runGateWith(dir, ["--source", sourceDir]);
  assert(r.code === 1, `duplicate anchor across files must fail, got ${r.code}: ${r.out}`);
  assert(r.out.includes("content-warning") && r.out.includes("a.md") && r.out.includes("b.md"), `duplicate finding omits anchor/files: ${r.out}`);
  assert(r.out.includes("fix:"), `duplicate finding lacks a remedy: ${r.out}`);
});

test("T830/REQ-675: coverage report and JSON print counts/sample without gating low coverage", () => {
  const p: any = convertedParts();
  delete p.model.generation_tables["gen-1"].structure_verified;
  p.model.generation_tables["gen-1"].structure_excluded = "merged column";
  const dir = join(TMP, "coverage-report");
  emitPackage(dir, p);
  const source = join(TMP, "coverage-report-source.md");
  writeFileSync(
    source,
    "## Dice\n\n| Roll | Result |\n| --- | --- |\n| 1 | Head |\n\n## Notes\n\n## Notes\n\n## Unused One\n\n## Unused Two\n",
  );
  const normal = runGateWith(dir, ["--source", source]);
  assert(normal.code === 0, `coverage must be report-only, got ${normal.code}: ${normal.out}`);
  assert(
    normal.out.includes("coverage: 3 of 5 source anchors indexed; 2 uncovered") &&
      normal.out.includes("unused-one") &&
      normal.out.includes("tables: 0 represented, 1 excluded of 1 candidates"),
    `coverage report text wrong: ${normal.out}`,
  );
  const jsonRun = runGateWith(dir, ["--source", source, "--json"]);
  assert(jsonRun.code === 0, `coverage JSON must pass, got ${jsonRun.code}: ${jsonRun.out}`);
  const coverage = JSON.parse(jsonRun.out);
  assert(
    coverage.source_anchors === 5 &&
      coverage.covered === 3 &&
      coverage.percent === 60 &&
      Array.isArray(coverage.uncovered_sample) &&
      coverage.uncovered_sample.some((item: string) => item.includes("unused-one")) &&
      coverage.table_candidates === 1 &&
      coverage.tables_represented === 0 &&
      coverage.tables_excluded === 1,
    `coverage JSON wrong: ${JSON.stringify(coverage)}`,
  );
  const check = spawnSync("npx", ["tsx", CHECK_RULESET, dir, "--source", source], { cwd: REPO_ROOT, encoding: "utf-8" });
  const checkOut = `${check.stdout ?? ""}${check.stderr ?? ""}`;
  assert(check.status === 0 && checkOut.includes("coverage:"), `ruleset:check did not print coverage: ${checkOut}`);
});

test("T685/REQ-585: a converted table marked verified passes", () => {
  const parts: any = goodParts();
  parts.model.generation_tables["gen-1"].structure_verified = true;
  const dir = join(TMP, "convert-verified");
  emitPackage(dir, { ...parts, sourceWorkflow: "convert" });
  const r = runGateWith(dir, ["--source", writeSource("convert-verified-source.md", ["Thing"])]);
  assert(r.code === 0, `expected exit 0, got ${r.code}: ${r.out}`);
});

test("T685/REQ-585: a converted table excluded with a reason passes", () => {
  const parts: any = goodParts();
  parts.model.generation_tables["gen-1"].structure_excluded = "merged column in source table";
  const dir = join(TMP, "convert-excluded");
  emitPackage(dir, { ...parts, sourceWorkflow: "convert" });
  const r = runGateWith(dir, ["--source", writeSource("convert-excluded-source.md", ["Thing"])]);
  assert(r.code === 0, `expected exit 0, got ${r.code}: ${r.out}`);
});

test("T685/REQ-585: an unmarked converted table fails naming it", () => {
  const parts: any = goodParts();
  const dir = join(TMP, "convert-unmarked");
  emitPackage(dir, { ...parts, sourceWorkflow: "convert" });
  const r = runGateWith(dir, ["--source", writeSource("convert-unmarked-source.md", ["Thing"])]);
  assert(r.code === 1, `expected exit 1, got ${r.code}: ${r.out}`);
  assert(r.out.includes("generation_tables 'gen-1' has no structure verification"), `missing converted-table defect: ${r.out}`);
});

test("T689/REQ-563+REQ-578: emitter declares surfaces and is deterministic at a fixed timestamp", () => {
  const base = join(TMP, "swse-base");
  emitPackage(base, goodParts());
  // Strip surface declarations so the emitter's injection is observable.
  const toolsPath = join(base, "tools.json");
  const stripped = JSON.parse(readFileSync(toolsPath, "utf-8"));
  for (const t of stripped) { delete t.group; delete t.phases; delete t.mutation_class; }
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
  assert(
    emitted.every((t: any) => t.mutation_class === (t.kind === "create" ? "write" : "read")),
    `emitter did not author the kind-matched mutation_class: ${JSON.stringify(emitted.map((t: any) => [t.kind, t.mutation_class]))}`,
  );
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
  opts: { metadata?: Record<string, any> | null; converted?: string; tools?: any[]; index?: any[]; decisions?: string } = {},
): string {
  const dir = join(TMP, `durable-${name}`);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const parts: Record<string, any> = {
    "index.json": opts.index ?? fixturePartFile("index.json"),
    "model.json": fixturePartFile("model.json"),
    "tools.json": opts.tools ?? fixturePartFile("tools.json"),
    "resources.json": fixturePartFile("resources.json"),
    "prompts.json": fixturePartFile("prompts.json"),
  };
  for (const [file, value] of Object.entries(parts)) {
    writeFileSync(join(dir, file), JSON.stringify(value, null, 2) + "\n");
  }
  if (opts.converted !== undefined) writeFileSync(join(dir, "converted.md"), opts.converted);
  if (opts.decisions !== undefined) writeFileSync(join(dir, "DECISIONS.md"), opts.decisions);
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


test("T360/REQ-315a: shared source parser derives anchors in parity with the server", () => {
  const markdown = "# Combat\n\n## Attack Roll\n\n## Notes\n\n## Notes\n\n## *Keeper only* Secret {#secret-id}\n";
  const parsed = parseMarkdownHeadings(markdown);
  const existing = new Set<string>();
  for (const heading of parsed) {
    assert(heading.anchor === deriveAnchor(heading.raw_heading, undefined, existing), `anchor drift for '${heading.raw_heading}': ${heading.anchor}`);
  }
  for (const value of ["Dice", "Combat > Attack Roll", "attack-roll", "{#secret-id}", "Notes"]) {
    assert(normalizeAnchorKey(value) === rulesetsModule.normalizeSearchAnchor(value), `normalizer drift for '${value}'`);
  }
});

test("T360/REQ-315a: build-time index generation covers every converted heading and waives justified omissions", () => {
  const source = "# Chapter One\n\nIntro text.\n\n## Ability Scores\n\nRoll abilities.\n\n## Combat\n\nCombat overview.\n\n### Attack Roll\n\nRoll d20.\n\n## Notes\n\nFirst note.\n\n## Notes\n\nSecond note.\n\n## Colophon\n\nPublisher mark.\n";
  const parts = makeDurableParts("converted-index", {
    metadata: { name: "Converted Index Fixture", converted_source: "converted.md" },
    converted: source,
    index: [{ id: "legacy-attack", anchor: "Combat > Attack Roll", source_file: "converted.md", content: "Legacy attack roll entry.", category: "concepts", confidence: "HIGH" }],
    decisions: "- Search omission: Colophon — publisher colophon exempt under the Convert waiver.\n",
  });
  const out = join(TMP, "durable-converted-index-out");
  const r = runBuiltInEmitter(["--parts", parts, "--slug", "convertedidx", "--out", out, "--staged", "--json"]);
  assert(r.status === 0, `converted index emission failed: ${r.stdout}${r.stderr}`);
  const index = JSON.parse(readFileSync(join(out, "index.json"), "utf-8"));
  const manifest = JSON.parse(readFileSync(join(out, "manifest.json"), "utf-8"));
  const anchors = index.map((entry: any) => entry.anchor);
  assert(anchors.includes("Combat > Attack Roll"), `legacy heading-path anchor dropped: ${anchors.join(",")}`);
  assert(anchors.includes("ability-scores") && anchors.includes("combat") && anchors.includes("notes") && anchors.includes("notes-1"), `missing generated heading anchors: ${anchors.join(",")}`);
  assert(!anchors.includes("attack-roll"), `legacy heading path did not cover Attack Roll: ${anchors.join(",")}`);
  assert(!anchors.includes("colophon"), `justified omission was indexed: ${anchors.join(",")}`);
  const ability = index.find((entry: any) => entry.anchor === "ability-scores");
  assert(ability?.content?.includes("Roll abilities."), `generated entry lost heading body: ${JSON.stringify(ability)}`);
  assert(ability?.heading_path === "Chapter One > Ability Scores", `generated entry missing heading path: ${JSON.stringify(ability)}`);
  assert(/^\d+-\d+$/.test(String(ability?.line_range ?? "")), `generated entry missing line range: ${JSON.stringify(ability)}`);
  const legacy = index.find((entry: any) => entry.anchor === "Combat > Attack Roll");
  assert(legacy?.heading_path?.endsWith("Attack Roll") && /^\d+-\d+$/.test(String(legacy?.line_range ?? "")), `existing legacy entry not enriched with heading path/line range: ${JSON.stringify(legacy)}`);
  const coverage = manifest.search_index_coverage;
  assert(coverage?.declared === true && coverage?.coverage_pct === 100, `coverage declaration wrong: ${JSON.stringify(coverage)}`);
  assert(coverage.source_headings === 7 && coverage.indexed === 6 && coverage.waived.length === 1, `coverage counts wrong: ${JSON.stringify(coverage)}`);
  assert(coverage.waived[0].heading === "Colophon" && coverage.waived[0].reason.includes("waiver"), `waiver not surfaced: ${JSON.stringify(coverage.waived)}`);
  for (const heading of parseMarkdownHeadings(source)) {
    if (heading.text === "Colophon") {
      assert(!coverage.unmapped_sections?.includes("Colophon"), "waived heading counted as uncovered");
      continue;
    }
    const hits = searchIndex(index, heading.text, 10);
    assert(hits.some((hit: any) => normalizeAnchorKey(hit.anchor) === normalizeAnchorKey(heading.anchor)), `heading '${heading.text}' not searchable by heading text: ${hits.map((h: any) => h.anchor).join(",")}`);
  }
});

test("T360/REQ-585+REQ-675: converted tables emit structurally or excluded; preamble and omitted-heading tables are not candidates", () => {
  const source = "| Preamble | Table |\n| --- | --- |\n| p | q |\n\n## Dice\n\n| Roll | Result |\n| --- | --- |\n| 1 | Head |\n| 2 | Body |\n\n| d6 | Extra |\n| --- | --- |\n| 1 | One |\n\n## Broken\n\n| A | B | C |\n| --- | --- | --- |\n| 1 | 2 | 3 |\n| 4 | 5 |\n\n## Omitted\n\n| X | Y |\n| --- | --- |\n| 1 | 2 |\n";
  const decisions = "- Search omission: Omitted — waived by the synthetic conversion waiver.\n";
  const parts = makeDurableParts("converted-tables", {
    metadata: { name: "Converted Tables Fixture", converted_source: "converted.md" },
    converted: source,
    index: [],
    decisions,
  });
  const out = join(TMP, "durable-converted-tables-out");
  const r = runBuiltInEmitter(["--parts", parts, "--slug", "convertedtables", "--out", out, "--staged", "--json"]);
  assert(r.status === 0, `converted table emission failed: ${r.stdout}${r.stderr}`);
  const model = JSON.parse(readFileSync(join(out, "model.json"), "utf-8"));
  const index = JSON.parse(readFileSync(join(out, "index.json"), "utf-8"));
  const tables = model.tables ?? {};
  const keys = Object.keys(tables);
  assert(keys.length === 3, `expected three candidate tables, got ${keys.join(",")}`);
  const verified = Object.values(tables).find((entry: any) => entry.name === "Dice") as any;
  assert(verified?.structure_verified === true && JSON.stringify(verified.headers) === JSON.stringify(["Roll", "Result"]) && verified.rows.length === 2, `consistent table not emitted structurally: ${JSON.stringify(verified)}`);
  const second = Object.values(tables).find((entry: any) => entry.name === "Dice (table 2)") as any;
  assert(second?.structure_verified === true && JSON.stringify(second.headers) === JSON.stringify(["d6", "Extra"]), `second table under one heading dropped: ${JSON.stringify(second)}`);
  const excluded = Object.values(tables).find((entry: any) => entry.name === "Broken") as any;
  assert(typeof excluded?.structure_excluded === "string" && excluded.structure_excluded.includes("inconsistent table rows") && excluded.structure_excluded.includes("row 2 has 2 column(s), expected 3"), `inconsistent table not explicitly excluded: ${JSON.stringify(excluded)}`);
  assert(!keys.some((key) => key.includes("omitted")) && !keys.some((key) => key.includes("preamble")), `excluded table candidates emitted: ${keys.join(",")}`);
  const coverage = calculateRulesetCoverage({
    sources: [{ name: "converted.md", markdown: source }],
    index,
    model,
    decisionsText: decisions,
  });
  assert(coverage.table_candidates === 3 && coverage.tables_represented === 2 && coverage.tables_excluded === 1, `coverage counts do not align: ${JSON.stringify(coverage)}`);
  const gate = runGateWith(out, ["--source", join(out, "converted-source.md")]);
  assert(gate.code === 0, `emitted converted tables should pass the model gate: ${gate.code} ${gate.out}`);
});

test("T360/REQ-315a: an unjustified search omission refuses emission naming the heading", () => {
  const parts = makeDurableParts("converted-unjustified", {
    metadata: { name: "Unjustified Omission Fixture", converted_source: "converted.md" },
    converted: "## Combat\n\nCombat rules.\n\n## Colophon\n\nPublisher mark.\n",
    decisions: "- Search omission: Colophon\n",
  });
  const out = join(TMP, "durable-converted-unjustified-out");
  const r = runBuiltInEmitter(["--parts", parts, "--slug", "unjustidx", "--out", out, "--staged"]);
  assert(r.status === 1, `unjustified omission must fail, got ${r.status}: ${r.stdout}${r.stderr}`);
  assert(r.stderr.includes("Colophon") && /justification/i.test(r.stderr), `unjustified omission not named: ${r.stderr}`);
  assert(!existsSync(out), "unjustified omission wrote package output");
});

test("T638/REQ-551: legacy heading-path anchors resolve by normalized matching", () => {
  const dir = join(TMP, "convert-legacy-path");
  const p = convertedParts();
  p.index = [
    { id: "thing-1", anchor: "Chapter > Dice", source_file: "f.md", content: "x", confidence: "HIGH" },
    { id: "notes-1", anchor: "notes", source_file: "f.md", content: "n", confidence: "HIGH" },
    { id: "notes-2", anchor: "notes-1", source_file: "f.md", content: "n2", confidence: "HIGH" },
  ];
  p.model.things["thing-1"].source_anchor = "Chapter > Dice";
  emitPackage(dir, p);
  const source = writeConvertedSource("legacy-path-source.md");
  const r = runGateWith(dir, ["--source", source]);
  assert(r.code === 0, `legacy heading-path anchor must resolve, got ${r.code}: ${r.out}`);
});

test("T360/REQ-315a: model gate rejects a declared heading missing from the shipped index", () => {
  const p = convertedParts();
  p.index = [
    { id: "thing-1", anchor: "Dice", source_file: "f.md", content: "x", confidence: "HIGH" },
    { id: "notes-1", anchor: "notes", source_file: "f.md", content: "n", confidence: "HIGH" },
    { id: "notes-2", anchor: "notes-1", source_file: "f.md", content: "n2", confidence: "HIGH" },
  ];
  p.searchIndexCoverage = {
    declared: true,
    source_headings: 4,
    indexed: 3,
    waived: [],
    coverage_pct: 75,
    headings: [
      { heading: "Dice", anchor: "dice" },
      { heading: "Notes", anchor: "notes" },
      { heading: "Notes", anchor: "notes-1" },
      { heading: "Ability Scores", anchor: "ability-scores" },
    ],
  };
  const dir = join(TMP, "coverage-missing-heading");
  emitPackage(dir, p);
  const source = writeConvertedSource("coverage-missing-source.md", ["Dice", "Notes", "Notes", "Ability Scores"]);
  const r = runGateWith(dir, ["--source", source]);
  assert(r.code === 1, `declared coverage gap must fail, got ${r.code}: ${r.out}`);
  assert(r.out.includes("Ability Scores") && r.out.includes("missing declared heading"), `coverage gap not named: ${r.out}`);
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

test("T542/REQ-452: OCR scan floor and confidence are coupled", () => {
  const CONVERSION_GATE = join(REPO_ROOT, "holonovel", "scripts", "check-conversion-evidence.ts");
  const runRecord = (record: any) => {
    const file = join(TMP, `ocr-record-${Math.random().toString(36).slice(2)}.json`);
    writeFileSync(file, JSON.stringify(record, null, 2));
    const r = spawnSync("npx", ["tsx", CONVERSION_GATE, "--strict", "--record", file], { encoding: "utf-8" });
    return { code: r.status ?? -1, out: `${r.stdout ?? ""}${r.stderr ?? ""}` };
  };

  const lowNoOcr = conversionRecordFixture();
  lowNoOcr.ocr = { used: false, confidence: null, mean_chars_per_page: 120 };
  const lowRun = runRecord(lowNoOcr);
  assert(lowRun.code === 1, `below-floor scan without OCR must fail strict: ${lowRun.out}`);
  assert(lowRun.out.includes("ocr") && /floor|200/.test(lowRun.out), `OCR floor failure not named: ${lowRun.out}`);

  const lowOcr = conversionRecordFixture();
  lowOcr.ocr = { used: true, confidence: 82, mean_chars_per_page: 120 };
  const ocrRun = runRecord(lowOcr);
  assert(ocrRun.code === 0, `below-floor scan with OCR confidence 82 must pass strict: ${ocrRun.out}`);

  const nullConfidence = conversionRecordFixture();
  nullConfidence.ocr = { used: true, confidence: null, mean_chars_per_page: 120 };
  const nullRun = runRecord(nullConfidence);
  assert(nullRun.code === 1, `OCR used with null confidence must fail strict: ${nullRun.out}`);
  assert(nullRun.out.includes("ocr.confidence"), `OCR confidence failure not named: ${nullRun.out}`);

  const strayConfidence = conversionRecordFixture();
  strayConfidence.ocr = { used: false, confidence: 80, mean_chars_per_page: 1200 };
  const strayRun = runRecord(strayConfidence);
  assert(strayRun.code === 1, `ocr.used false with a confidence must fail strict: ${strayRun.out}`);
  assert(strayRun.out.includes("ocr.confidence"), `stray OCR confidence failure not named: ${strayRun.out}`);
});

test("T542/REQ-452: DECISIONS cross-converter disagreements require a disposition", () => {
  const CONVERSION_GATE = join(REPO_ROOT, "holonovel", "scripts", "check-conversion-evidence.ts");
  const runDecisions = (text: string) => {
    const file = join(TMP, `decisions-cross-${Math.random().toString(36).slice(2)}.md`);
    writeFileSync(file, text);
    const r = spawnSync("npx", ["tsx", CONVERSION_GATE, "--strict", "--decisions", file], { encoding: "utf-8" });
    return { code: r.status ?? -1, out: `${r.stdout ?? ""}${r.stderr ?? ""}` };
  };

  const unresolved = runDecisions(
    decisionsFallbackFixture({ cross: "cross-converter: poppler vs PyMuPDF, 3 disagreements" }),
  );
  assert(unresolved.code === 1, `unresolved cross-converter disagreements must fail strict: ${unresolved.out}`);
  assert(unresolved.out.includes("disposition"), `disposition finding not named: ${unresolved.out}`);
  assert(unresolved.out.includes("3 disagreements"), `offending line not named: ${unresolved.out}`);

  const resolved = runDecisions(
    decisionsFallbackFixture({ cross: "cross-converter: poppler vs PyMuPDF, 3 disagreements waived after review" }),
  );
  assert(resolved.code === 0, `dispositioned disagreements must pass strict: ${resolved.out}`);
});

test("T542/REQ-452: --record takes precedence over DECISIONS, and hand-authored needs justification", () => {
  const CONVERSION_GATE = join(REPO_ROOT, "holonovel", "scripts", "check-conversion-evidence.ts");
  const run = (args: string[]) => {
    const r = spawnSync("npx", ["tsx", CONVERSION_GATE, ...args], { encoding: "utf-8" });
    return { code: r.status ?? -1, out: `${r.stdout ?? ""}${r.stderr ?? ""}` };
  };

  const badDecisions = join(TMP, "precedence-bad-decisions.md");
  writeFileSync(badDecisions, decisionsFallbackFixture({ omitTrial: true }));
  const goodDecisions = join(TMP, "precedence-good-decisions.md");
  writeFileSync(goodDecisions, decisionsFallbackFixture());
  const goodRecord = join(TMP, "precedence-good-record.json");
  writeFileSync(goodRecord, JSON.stringify(conversionRecordFixture(), null, 2));
  const badRecordObj = conversionRecordFixture();
  badRecordObj.pages = [];
  const badRecord = join(TMP, "precedence-bad-record.json");
  writeFileSync(badRecord, JSON.stringify(badRecordObj, null, 2));

  const recordWins = run(["--strict", "--decisions", badDecisions, "--record", goodRecord]);
  assert(recordWins.code === 0, `valid --record must take precedence over bad DECISIONS: ${recordWins.out}`);

  const recordFails = run(["--strict", "--decisions", goodDecisions, "--record", badRecord]);
  assert(recordFails.code === 1, `invalid --record must fail even with good DECISIONS: ${recordFails.out}`);

  const handAuthored = conversionRecordFixture();
  handAuthored.provenance = "hand-authored";
  handAuthored.justification = "   ";
  const handFile = join(TMP, "precedence-hand-authored.json");
  writeFileSync(handFile, JSON.stringify(handAuthored, null, 2));
  const handRun = run(["--strict", "--record", handFile]);
  assert(handRun.code === 1, `hand-authored record with blank justification must fail strict: ${handRun.out}`);
  assert(handRun.out.includes("justification"), `hand-authored justification failure not named: ${handRun.out}`);

  const handGood = conversionRecordFixture();
  handGood.provenance = "hand-authored";
  handGood.justification = "Manually reconciled against the scanned table on page 2.";
  const handGoodFile = join(TMP, "precedence-hand-authored-good.json");
  writeFileSync(handGoodFile, JSON.stringify(handGood, null, 2));
  const handGoodRun = run(["--strict", "--record", handGoodFile]);
  assert(handGoodRun.code === 0, `justified hand-authored record must pass strict: ${handGoodRun.out}`);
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
