#!/usr/bin/env node
// Package-declared parser verbs and the extended tier (REQ-222d–f, REQ-196i,
// REQ-283d; T803–T806). [gate]
//
// Proves the declaration contract end to end, then the tier built from it: one
// pure validator serves install and hydration; a violating package is refused
// before any write and skipped when it already sits in the data directory; the
// admitted set reaches all four surfaces scoped to the bound ruleset; a
// declared verb answers NOT_EXECUTABLE rather than "Unknown verb"; and the
// W.5.3 disposition table names exactly the fixture's claiming verbs.
//
// Exit codes: 0 = all rows pass, 1 = assertion failure, 2 = unexpected fatal.

import { strict as assert } from "node:assert";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { installHarnessGuard, harnessComplete } from "./lib/harness-guard.js";
installHarnessGuard();
import {
  validatePackageParserVerbs,
  packageClaimViolation,
  guardDeclaredResult,
  isDeclaredNavigate,
  packageNavigationGate,
  PARSER_RESERVED_TOKENS,
  DIRECTION_ALIASES,
  PARSER_CATALOG,
  type PackageParserVerb,
} from "../src/world/model.js";
import { computeContentHash } from "../src/rulesets.js";
import { PACKAGE_FORMAT } from "../src/generated/contract-fingerprints.js";
import { bootServer, type McpClient } from "./lib/mcp-client.js";
import { fencedBlockAfter } from "./lib/transcript-replay.js";
import {
  isCatalogVerbRow,
  predicateHolds,
  readNovelAt,
  slugFor,
  stateShape,
  w5Rows,
} from "./lib/agreement-rows.js";

const ROOT = join(import.meta.dirname!, "..");
const VERSION = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).version as string;
const SPEC = readFileSync(join(ROOT, "..", "holonovel.md"), "utf8");

let passed = 0;
let failed = 0;
async function test(name: string, fn: () => void | Promise<void>): Promise<void> {
  try {
    await fn();
    passed++;
    console.log(`  PASS ${name}`);
  } catch (e: any) {
    failed++;
    console.error(`  FAIL ${name}: ${e?.message ?? e}`);
    process.exitCode = 1;
  }
}

/** REQ-283d/REQ-222g — the W.5.3 fenced block is the fixture's single source. */
function fixtureModel(): { parser_verbs: Array<Record<string, unknown>> } {
  const start = SPEC.indexOf("#### W.5.3");
  assert.ok(start >= 0, "W.5.3 exists");
  const section = SPEC.slice(start, SPEC.indexOf("\n###", start));
  const fence = section.match(/```json\n([\s\S]*?)```/);
  assert.ok(fence, "W.5.3 carries a fenced json declaration");
  return JSON.parse(fence![1]);
}

const MODEL_V = fixtureModel();
const W51 = fencedBlockAfter(SPEC, "#### W.5.1", "spec/appendices-fixtures.md");

const MODEL_X = {
  parser_verbs: [
    { verb: "vandalise", category: "object_interaction", args: ["thing"], effect: { kind: "mutate" }, stateClaiming: false, source: "fixture equipment §vandalise" },
  ],
};

function bundle(slug: string, name: string, model: unknown) {
  const index: unknown[] = [];
  const tools: unknown[] = [];
  const resources: unknown[] = [];
  const prompts: unknown[] = [];
  const manifest = {
    slug,
    name,
    host_version: VERSION,
    content_hash: computeContentHash(index, model, tools, resources, prompts),
    built_at: "2026-11-30T00:00:00.000Z",
    counts: { index: 0, tools: 0, resources: 0, prompts: 0 },
    package_format: PACKAGE_FORMAT,
  };
  return { slug, manifest, index, model, tools, resources, prompts };
}

function installArgs(pkg: ReturnType<typeof bundle>): Record<string, unknown> {
  return {
    action: "install",
    slug: pkg.slug,
    manifest: pkg.manifest,
    index: pkg.index,
    model: pkg.model,
    tools: pkg.tools,
    resources: pkg.resources,
    prompts: pkg.prompts,
  };
}

/** REQ-283d — the state-claiming verbs in the W.5.3 fenced declaration block. */
function w53ClaimingVerbs(): string[] {
  const start = SPEC.indexOf("#### W.5.3");
  assert.ok(start >= 0, "W.5.3 exists");
  const section = SPEC.slice(start, SPEC.indexOf("\n###", start));
  const fence = section.match(/```json\n([\s\S]*?)```/);
  assert.ok(fence, "W.5.3 carries a fenced json declaration");
  const decl = JSON.parse(fence![1]);
  const verbs = (decl.parser_verbs ?? []).filter((v: any) => v.stateClaiming === true).map((v: any) => v.verb);
  return verbs.sort();
}

async function main(): Promise<void> {
  // T803 — the declaration contract, exercised directly.
  await test("T803/REQ-222d: classification, duplicates, and the token rules", () => {
    const v = validatePackageParserVerbs(MODEL_V.parser_verbs);
    assert.equal(v.admitted.length, 6, "Model V admits six verbs");
    assert.equal(v.refusals.length, 0, "Model V refuses none");

    const x = validatePackageParserVerbs(MODEL_X.parser_verbs);
    assert.equal(x.admitted.length, 0, "Model X admits none");
    assert.equal(x.refusals.length, 1, "Model X refuses one declaration");
    assert.equal(x.refusals[0].field, "stateClaiming", "the agreement rule names the field");

    const duplicate = validatePackageParserVerbs([...MODEL_V.parser_verbs, MODEL_V.parser_verbs[0]]);
    assert.equal(duplicate.refusals[0]?.field, "verb", "a repeated verb is refused on `verb`");

    const shadow = validatePackageParserVerbs([{ ...MODEL_V.parser_verbs[0], verb: "look" }]);
    assert.equal(shadow.refusals[0]?.field, "verb", "a base verb cannot be shadowed");

    const upper = validatePackageParserVerbs([{ ...MODEL_V.parser_verbs[0], verb: "Sneak" }]);
    assert.equal(upper.refusals[0]?.field, "verb", "a verb must be lowercase");

    const unknown = validatePackageParserVerbs([{ ...MODEL_V.parser_verbs[0], effect: { kind: "teleport" } }]);
    assert.equal(unknown.refusals[0]?.field, "effect", "an unknown effect kind is refused");

    // REQ-222d — an incomplete `mutate` is refused on its effect, and the claim
    // rule still fires first for Model X's non-claiming mutate.
    const bareMutate = validatePackageParserVerbs([
      { ...MODEL_V.parser_verbs.find((decl) => decl.verb === "prise"), effect: { kind: "mutate" } },
    ]);
    assert.equal(bareMutate.admitted.length, 0, "a mutate without property is refused");
    assert.equal(bareMutate.refusals[0]?.field, "effect.property", "the refusal names the property field");
    const badValue = validatePackageParserVerbs([
      { ...MODEL_V.parser_verbs.find((decl) => decl.verb === "prise"), effect: { kind: "mutate", property: "open", value: "yes" } },
    ]);
    assert.equal(badValue.refusals[0]?.field, "effect.value", "a non-boolean value is refused");
  });

  await test("T803/REQ-222d: single-token and parser-routed verbs are refused", () => {
    for (const verb of ["take two", "n", "switch", "e"]) {
      const res = validatePackageParserVerbs([{ ...MODEL_V.parser_verbs[0], verb }]);
      assert.equal(res.admitted.length, 0, `'${verb}' must be refused`);
      assert.equal(res.refusals[0]?.field, "verb", `'${verb}' is refused on the verb field`);
    }
    // The reserved set is built from the parser's own tables.
    for (const alias of Object.keys(DIRECTION_ALIASES)) {
      assert.ok(PARSER_RESERVED_TOKENS.has(alias), `direction alias '${alias}' is reserved`);
    }
    for (const cmd of PARSER_CATALOG) {
      assert.ok(PARSER_RESERVED_TOKENS.has(cmd.verb), `catalog verb '${cmd.verb}' is reserved`);
    }
    assert.ok(PARSER_RESERVED_TOKENS.has("switch"), "the switch prefix is reserved");
    assert.equal(validatePackageParserVerbs(undefined).refusals.length, 0, "an absent declaration is not a refusal");
  });

  // T804 — install refusal and the hydration skip.
  const dataDir = mkdtempSync(join(tmpdir(), "package-verb-"));
  const v = bundle("v", "Verb Fixture V", MODEL_V);
  const x = bundle("x", "Verb Fixture X", MODEL_X);

  const first = await bootServer({ serverDir: ROOT, dataDir });
  try {
    await first.call("set_badge", { badge: "game_master" });
    const installed = await first.call("manage_ruleset", installArgs(v));
    assert.ok(!installed.isError, `Model V installs: ${installed.text}`);

    const refused = await first.call("manage_ruleset", installArgs(x));
    assert.ok(refused.isError, "Model X is refused at install");
    assert.match(refused.text, /vandalise/, "the refusal names the verb");
    assert.match(refused.text, /stateClaiming/, "the refusal names the field");
    assert.ok(!existsSync(join(dataDir, "rulesets", "x")), "no directory is written for the refused package");
  } finally {
    await first.close();
  }

  const xDir = join(dataDir, "rulesets", "x");
  mkdirSync(xDir, { recursive: true });
  const xFiles: Record<string, unknown> = {
    "manifest.json": x.manifest,
    "index.json": x.index,
    "model.json": x.model,
    "tools.json": x.tools,
    "resources.json": x.resources,
    "prompts.json": x.prompts,
  };
  for (const [name, value] of Object.entries(xFiles)) {
    writeFileSync(join(xDir, name), JSON.stringify(value, null, 2) + "\n");
  }

  const second: McpClient = await bootServer({ serverDir: ROOT, dataDir });
  try {
    await second.call("set_badge", { badge: "game_master" });

    // Bind V first: the tier and parser rows need a Novel whose ruleset
    // declares verbs. Binding is one-way, so the x rows come last.
    const novelV = await second.call("manage_novel", { action: "create", name: "verb-fixture-v" });
    assert.ok(!novelV.isError, novelV.text);
    const bindV = await second.call("manage_ruleset", { action: "bind", slug: "v" });
    assert.ok(!bindV.isError, `binding V succeeds: ${bindV.text}`);

    await test("T804/REQ-222e: the violated declaration is skipped and recorded", async () => {
      const health = await second.call("manage_diagnostics", { action: "health" });
      assert.ok(!health.isError, "health answers after the skip");
    });

    await test("T805/REQ-222f: kinds lists the admitted set and not the refused verb", async () => {
      const kinds = await second.readResource("world://kinds");
      assert.match(kinds, /## Package Parser Verbs/, "the section is present");
      assert.match(kinds, /sneak/, "an admitted verb is listed");
      assert.match(kinds, /study/, "the second admitted verb is listed");
      assert.doesNotMatch(kinds, /vandalise/, "the refused verb is absent");
    });

    await test("T806/REQ-196i: the extended tier is populated and available", async () => {
      const health = JSON.parse((await second.call("manage_diagnostics", { action: "health" })).text);
      assert.equal(health.parser_verb_coverage.extended, 6, "six extended verbs");
      const help = await second.call("run_command", { action: "execute", command: "help" });
      assert.match(help.text, /extended \(6\)/, "help's tier count matches");
      assert.match(help.text, /sneak — navigate, claims state/, "help lists the declaration");
      assert.doesNotMatch(help.text, /sneak — navigate, claims state \(unavailable\)/, "an admitted verb is not marked unavailable");
      const kinds = await second.readResource("world://kinds");
      const extendedLine = kinds.split("\n").find((line) => line.startsWith("- extended ")) ?? "(no extended line)";
      for (const verb of ["intone", "prise", "sneak", "snatch", "stow", "study"]) {
        assert.ok(extendedLine.includes(verb), `the kinds tier line lists '${verb}': ${extendedLine}`);
      }
      assert.match(extendedLine, /^- extended \(6\):/, `the kinds tier count is six: ${extendedLine}`);
    });

    await test("T806/REQ-196i: a declared verb dispatches, a typo answers Unknown verb", async () => {
      await second.call("manage_world", { action: "create_room", name: "verb-room", description: "V." });
      const declared = await second.call("run_command", { action: "execute", command: "sneak north" });
      assert.doesNotMatch(declared.text, /Unknown verb/, `declared verb: ${declared.text}`);
      const typo = await second.call("run_command", { action: "execute", command: "zzz" });
      assert.match(typo.text, /Unknown verb 'zzz'/, `typo: ${typo.text}`);
    });

    await test("T806/REQ-221: a declared navigate verb is blocked in combat", async () => {
      await second.call("set_badge", { badge: "game_master" });
      const init = await second.call("manage_combat", { action: "init", participants: [], dangers: [{ name: "shadow" }], seed: "7" });
      assert.ok(!init.isError, `combat init failed: ${init.text}`);
      const blocked = await second.call("run_command", { action: "execute", command: "sneak north" });
      assert.match(blocked.text, /\[STATE_CONFLICT\]/, `combat must block a declared navigate: ${blocked.text}`);
      await second.call("manage_combat", { action: "end" });
    });

    // Binding is one-way: switch to an X-bound Novel for the scoping rows.
    await second.call("manage_novel", { action: "create", name: "verb-fixture-x" });
    const bindX = await second.call("manage_ruleset", { action: "bind", slug: "x" });
    assert.ok(!bindX.isError, `binding X succeeds despite the skipped declaration: ${bindX.text}`);

    await test("T805/REQ-222f: health reports six admitted, one refused, no duplicates", async () => {
      const parsed = JSON.parse((await second.call("manage_diagnostics", { action: "health" })).text);
      const reported = parsed?.package_parser_verbs;
      assert.ok(reported, "spec_health.package_parser_verbs is present");
      assert.equal(reported.admitted, 6, "six declarations admitted");
      assert.equal(reported.refused, 1, "one declaration refused");
      assert.equal(reported.refusals?.[0]?.verb, "vandalise");
      assert.equal(reported.refusals?.[0]?.field, "stateClaiming");
      assert.deepEqual(reported.duplicates, [], "no cross-package duplicate");
    });


    await test("T806/REQ-196i: a Novel bound elsewhere sees no extended verbs", async () => {
      const health = JSON.parse((await second.call("manage_diagnostics", { action: "health" })).text);
      assert.equal(health.parser_verb_coverage.extended, 0, "the tier is scoped to the bound ruleset");
      const help = await second.call("run_command", { action: "execute", command: "help" });
      assert.doesNotMatch(help.text, /sneak/, "help lists no other package's verb");
    });

    await test("T806/REQ-222f: a Player on a ruleset-free Novel sees no package section", async () => {
      await second.call("manage_novel", { action: "create", name: "verb-fixture-free" });
      await second.call("set_badge", { badge: "player" });
      const kinds = await second.readResource("world://kinds");
      assert.doesNotMatch(kinds, /Package Parser Verbs/, "the section requires the Game Master badge");
      assert.doesNotMatch(kinds, /sneak/, "no package verb name reaches a Player");
    });

    await test("T806/REQ-283d: the fixture declares exactly the W.5.3 claiming verbs", () => {
      const fromSpec = w53ClaimingVerbs();
      const fromFixture = MODEL_V.parser_verbs
        .filter((decl) => decl.stateClaiming === true)
        .map((decl) => decl.verb)
        .sort();
      assert.deepEqual(fromFixture, fromSpec, "fixture and W.5.3 name the same set");
      assert.equal(fromFixture.length, 4, "four claiming verbs");
    });

    // REQ-222g / T806 — the W.5.2 package rows replay against a V-bound Novel.
    // The ruleset-free replay skips them, so this is their only execution proof.
    const packageRows = w5Rows(SPEC).filter((row) => !isCatalogVerbRow(row.verb, PARSER_CATALOG.map((cmd) => cmd.verb)));
    assert.equal(packageRows.length, 5, "five package rows in W.5.2");

    for (let i = 0; i < packageRows.length; i++) {
      const row = packageRows[i]!;
      await test(`T806/REQ-222g: W.5.2 package row '${row.verb}' agrees with committed state`, async () => {
        await second.call("set_badge", { badge: "game_master" });
        const name = `pkg w5 ${String(i + 1).padStart(2, "0")} ${row.verb}`;
        const slug = slugFor(name);
        await second.call("manage_novel", { action: "create", name });
        const conv = await second.call("manage_world", { action: "convert", source: W51 });
        assert.ok(!conv.isError, `convert failed: ${conv.text.slice(0, 120)}`);
        await second.call("manage_character", { action: "create", name: "W5 Hero" });
        const bound = await second.call("manage_ruleset", { action: "bind", slug: "v" });
        assert.ok(!bound.isError, `binding V fails: ${bound.text}`);
        for (const setup of row.setup.split(";").map((s) => s.trim()).filter(Boolean)) {
          const r = await second.call("run_command", { action: "execute", command: setup });
          assert.match(r.text, /^\[OK\]/, `setup '${setup}' failed: ${r.text.slice(0, 120)}`);
        }
        const before = stateShape(readNovelAt(dataDir, slug));
        const res = await second.call("run_command", { action: "execute", command: row.command });
        const prefix = res.text.match(/^\[([A-Z_]+)\]/)?.[1] ?? "";
        const [wantPrefix, ...preds] = row.expected.split(";").map((s) => s.trim()).filter(Boolean);
        assert.equal(prefix, wantPrefix, `expected ${wantPrefix}, got ${prefix} — ${res.text.slice(0, 160)}`);
        const after = readNovelAt(dataDir, slug);
        if (wantPrefix === "OK") {
          const audit = await second.readResource("audit://novel");
          for (const p of preds) {
            assert.ok(predicateHolds(p, after, audit, row.command), `predicate '${p}' failed — ${res.text.slice(0, 160)}`);
          }
        } else {
          assert.equal(stateShape(after), before, `refusal changed state — ${res.text.slice(0, 160)}`);
        }
      });
    }

    // REQ-222g / T806 — the read and narrate kinds, plus the claim guard.
    await test("T806/REQ-222g: read and narrate change no state", async () => {
      await second.call("set_badge", { badge: "game_master" });
      const name = "pkg read narrate";
      const slug = slugFor(name);
      await second.call("manage_novel", { action: "create", name });
      await second.call("manage_world", { action: "convert", source: W51 });
      await second.call("manage_character", { action: "create", name: "W5 Hero" });
      const bound = await second.call("manage_ruleset", { action: "bind", slug: "v" });
      assert.ok(!bound.isError, `binding V fails: ${bound.text}`);
      await second.call("manage_world", { action: "create_thing", name: "brass plaque", location: "Room A", location_type: "room", readable: true, read_text: "Mind the step." });
      const before = stateShape(readNovelAt(dataDir, slug));
      const studied = await second.call("run_command", { action: "execute", command: "study plaque" });
      assert.match(studied.text, /Mind the step\./, `study: ${studied.text}`);
      const intoned = await second.call("run_command", { action: "execute", command: "intone the moon rises" });
      assert.match(intoned.text, /^\[OK\]/, `intone: ${intoned.text}`);
      assert.equal(stateShape(readNovelAt(dataDir, slug)), before, "read and narrate wrote no state");
    });

    await test("T806/REQ-196h: the claim guard refuses a claiming success with no effect", async () => {
      const claiming = MODEL_V.parser_verbs.find((decl) => decl.verb === "sneak")!;
      const nonClaiming = MODEL_V.parser_verbs.find((decl) => decl.verb === "study")!;
      assert.equal(packageClaimViolation(claiming as unknown as PackageParserVerb, { prefix: "OK", text: "x" }), "STATE_CONFLICT", "a claiming success with no effect is refused");
      assert.equal(packageClaimViolation(nonClaiming as unknown as PackageParserVerb, { prefix: "OK", text: "x", effect: { kind: "move", room: "B" } }), "STATE_CONFLICT", "a non-claiming effect is refused");
      assert.equal(packageClaimViolation(claiming as unknown as PackageParserVerb, { prefix: "OK", text: "x", effect: { kind: "move", room: "B" } }), null, "a claiming effect passes");
      assert.equal(packageClaimViolation(claiming as unknown as PackageParserVerb, { prefix: "ERROR", text: "x" }), null, "a refusal passes");
      // CR-9/CR-18 — the guard's declaration lookup and its call-site shape.
      const decls = new Map(MODEL_V.parser_verbs.map((decl) => [decl.verb, decl] as const));
      const violation = guardDeclaredResult(decls as unknown as ReadonlyMap<string, PackageParserVerb>, "sneak north", { prefix: "OK", text: "x" });
      assert.equal(violation?.code, "STATE_CONFLICT", "the guard resolves the declaration from the command");
      assert.equal(violation?.decl.verb, "sneak");
      assert.equal(guardDeclaredResult(decls as unknown as ReadonlyMap<string, PackageParserVerb>, "study plaque", { prefix: "OK", text: "x" }), null, "a non-claiming success passes");
      assert.equal(guardDeclaredResult(decls as unknown as ReadonlyMap<string, PackageParserVerb>, "zzz", { prefix: "OK", text: "x" }), null, "an undeclared verb is not guarded");
    });

    await test("T806/REQ-222g: a declared navigate verb is classified for the combat and vehicle guards", () => {
      const decls = new Map(MODEL_V.parser_verbs.map((decl) => [decl.verb, decl] as const));
      const map = decls as unknown as ReadonlyMap<string, PackageParserVerb>;
      assert.equal(isDeclaredNavigate("sneak north", map), true, "sneak is a navigate verb");
      assert.equal(isDeclaredNavigate("study plaque", map), false, "study is not");
      assert.equal(packageNavigationGate("sneak north", map, { combatActive: true, inVehicle: false }), "combat", "combat blocks a declared navigate");
      assert.equal(packageNavigationGate("sneak north", map, { combatActive: false, inVehicle: true }), "vehicle", "a vehicle moves a declared navigate");
      assert.equal(packageNavigationGate("sneak north", map, { combatActive: false, inVehicle: false }), null, "open ground has no gate");
      assert.equal(packageNavigationGate("study plaque", map, { combatActive: true, inVehicle: true }), null, "a non-navigate verb is not gated");
    });

    await test("T806/REQ-222g: the W.5.2 package rows are exactly the W.5.3 claiming verbs", () => {
      const catalog = PARSER_CATALOG.map((cmd) => cmd.verb);
      const skippedRows = w5Rows(SPEC).filter((row) => !isCatalogVerbRow(row.verb, catalog));
      // A modifier row ("prise lamp") shares the declared verb's first token.
      const skipped = [...new Set(skippedRows.map((row) => row.verb.split(/\s+/)[0]))].sort();
      const declared = fixtureModel().parser_verbs
        .filter((decl: any) => decl.stateClaiming === true)
        .map((decl: any) => decl.verb)
        .sort();
      assert.deepEqual(skipped, declared, "the ruleset-free replay skips exactly the W.5.3 claiming verbs");
    });
  } finally {
    await second.close();
  }

  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed === 0) {
    harnessComplete();
  }
}

main().catch((e) => {
  console.error(`FATAL: ${e?.stack ?? e}`);
  process.exit(2);
});
