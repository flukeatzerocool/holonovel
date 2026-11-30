#!/usr/bin/env node
// Package-declared parser verbs (REQ-222d, REQ-222e, REQ-222f; T803–T805). [gate]
//
// Proves the declaration contract end to end: one pure validator serves install
// and hydration; a violating package is refused before any write and skipped
// when it already sits in the data directory; the admitted set reaches
// `world://kinds` and `spec_health`, and no package verb is dispatchable.
//
// Exit codes: 0 = all rows pass, 1 = assertion failure, 2 = unexpected fatal.

import { strict as assert } from "node:assert";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { installHarnessGuard, harnessComplete } from "./lib/harness-guard.js";
installHarnessGuard();
import { validatePackageParserVerbs } from "../src/world/model.js";
import { computeContentHash } from "../src/rulesets.js";
import { PACKAGE_FORMAT } from "../src/generated/contract-fingerprints.js";
import { bootServer, type McpClient } from "./lib/mcp-client.js";

const ROOT = join(import.meta.dirname!, "..");
const VERSION = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).version as string;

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

const MODEL_V = {
  parser_verbs: [
    { verb: "sneak", category: "navigation", args: ["direction"], effect: { kind: "navigate" }, stateClaiming: true, source: "fixture equipment §sneak" },
    { verb: "study", category: "inspection", args: ["thing"], effect: { kind: "read" }, stateClaiming: false, source: "fixture equipment §study" },
  ],
};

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

async function main(): Promise<void> {
  // T803 — the declaration contract, exercised directly.
  await test("T803/T222d: classification, duplicate, shadow, and lowercase rules", () => {
    const v = validatePackageParserVerbs(MODEL_V.parser_verbs);
    assert.equal(v.admitted.length, 2, "Model V admits two verbs");
    assert.equal(v.refusals.length, 0, "Model V refuses none");

    const x = validatePackageParserVerbs(MODEL_X.parser_verbs);
    assert.equal(x.admitted.length, 0, "Model X admits none");
    assert.equal(x.refusals.length, 1, "Model X refuses one declaration");
    assert.equal(x.refusals[0].verb, "vandalise");
    assert.equal(x.refusals[0].field, "stateClaiming", "the agreement rule names the field");

    const duplicate = validatePackageParserVerbs([...MODEL_V.parser_verbs, MODEL_V.parser_verbs[0]]);
    assert.equal(duplicate.refusals[0]?.field, "verb", "a repeated verb is refused on `verb`");

    const shadow = validatePackageParserVerbs([{ ...MODEL_V.parser_verbs[0], verb: "look" }]);
    assert.equal(shadow.refusals[0]?.field, "verb", "a base verb cannot be shadowed");

    const upper = validatePackageParserVerbs([{ ...MODEL_V.parser_verbs[0], verb: "Sneak" }]);
    assert.equal(upper.refusals[0]?.field, "verb", "a verb must be lowercase");

    const unknownKind = validatePackageParserVerbs([{ ...MODEL_V.parser_verbs[0], effect: { kind: "teleport" } }]);
    assert.equal(unknownKind.refusals[0]?.field, "effect", "an unknown effect kind is refused");

    assert.equal(validatePackageParserVerbs(undefined).refusals.length, 0, "an absent declaration is not a refusal");
  });

  // T804/T805 — install refusal, hydration skip, exposure, and dispatch.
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

  // An artifact-registry import or a copied directory bypasses install; write
  // Model X straight into the data directory and hydrate it on a fresh server.
  const xDir = join(dataDir, "rulesets", "x");
  mkdirSync(xDir, { recursive: true });
  const files: Record<string, unknown> = {
    "manifest.json": x.manifest,
    "index.json": x.index,
    "model.json": x.model,
    "tools.json": x.tools,
    "resources.json": x.resources,
    "prompts.json": x.prompts,
  };
  for (const [name, value] of Object.entries(files)) {
    writeFileSync(join(xDir, name), JSON.stringify(value, null, 2) + "\n");
  }

  const second: McpClient = await bootServer({ serverDir: ROOT, dataDir });
  try {
    await second.call("set_badge", { badge: "game_master" });
    await second.call("manage_novel", { action: "create", name: "verb-fixture" });

    // Binding is one-way per Novel, so each package gets its own Novel; the
    // hydration cache is per process, so both slugs are admitted here.
    const bindV = await second.call("manage_novel", { action: "create", name: "verb-fixture-v" })
      .then(() => second.call("manage_ruleset", { action: "bind", slug: "v" }));
    assert.ok(!bindV.isError, `binding V succeeds: ${bindV.text}`);
    const bindX = await second.call("manage_novel", { action: "create", name: "verb-fixture-x" })
      .then(() => second.call("manage_ruleset", { action: "bind", slug: "x" }));
    assert.ok(!bindX.isError, `binding X succeeds despite the skipped declaration: ${bindX.text}`);

    await test("T804/T222e: the violated declaration is skipped and recorded, and the server continues", async () => {
      const health = await second.call("manage_diagnostics", { action: "health" });
      assert.ok(!health.isError, "health answers after the skipped declaration");
    });

    await test("T805/T222f: world://kinds lists the admitted set and not the refused verb", async () => {
      const kinds = await second.readResource("world://kinds");
      assert.match(kinds, /## Package Parser Verbs/, "the section is present");
      assert.match(kinds, /sneak/, "an admitted verb is listed");
      assert.match(kinds, /study/, "the second admitted verb is listed");
      assert.doesNotMatch(kinds, /vandalise/, "the refused verb is absent");
    });

    await test("T805/T222f: health reports two admitted, one refused, and no duplicates", async () => {
      const parsed = JSON.parse((await second.call("manage_diagnostics", { action: "health" })).text);
      const reported = parsed?.package_parser_verbs;
      assert.ok(reported, "spec_health.package_parser_verbs is present");
      assert.equal(reported.admitted, 2, "two declarations admitted");
      assert.equal(reported.refused, 1, "one declaration refused");
      assert.equal(reported.refusals?.[0]?.verb, "vandalise");
      assert.equal(reported.refusals?.[0]?.field, "stateClaiming");
      assert.equal(reported.refusals?.[0]?.slug, "x");
      assert.deepEqual(reported.duplicates, [], "no cross-package duplicate");
    });

    await test("T805/T222f: the admitted verb is not dispatchable", async () => {
      await second.call("manage_world", { action: "create_room", name: "verb-room", description: "V." });
      const run = await second.call("run_command", { action: "execute", command: "sneak" });
      assert.match(run.text, /UNIMPLEMENTED/, `an admitted package verb is not in the parser: ${run.text}`);
    });

    await test("T805/T222f: a Player badge sees no package verb section", async () => {
      await second.call("set_badge", { badge: "player" });
      const kinds = await second.readResource("world://kinds");
      assert.doesNotMatch(kinds, /Package Parser Verbs/, "REQ-309b holds");
      assert.doesNotMatch(kinds, /sneak/, "no package verb name reaches a Player");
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
