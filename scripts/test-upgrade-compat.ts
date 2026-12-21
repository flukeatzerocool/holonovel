#!/usr/bin/env npx tsx
/**
 * test-upgrade-compat.ts — self-tests for the upgrade compatibility gate. [gate]
 *
 * Covers removed surface items and required parameters, format bumps without a
 * changed fixture, a compatible replacement that resolves, CalVer-only changes,
 * and a §7.6 default change reported informationally.
 *
 * Exit codes: 0 = pass, 1 = failure, 2 = fatal.
 */
import assert from "node:assert/strict";
import { compareSnapshots, type UpgradeSnapshot } from "./lib/upgrade-compat.js";

function snapshot(overrides: Partial<UpgradeSnapshot> = {}): UpgradeSnapshot {
  const base: UpgradeSnapshot = {
    packageVersion: "2026.12.13",
    runtimeSpec: [
      "### 7.6 Configuration surface",
      "",
      "| Environment variable | Required | Meaning |",
      "| -------------------- | -------- | ------- |",
      "| `TTRPG_PROBE` | No | Probe limit (default 5). |",
      "",
      "### 7.7 State model",
    ].join("\n"),
    toolDefinitions: {
      tools: [
        { name: "manage_probe", action_enum: ["get", "set"], required: ["action"], params: { action: "", key: "", value: "" } },
      ],
      hidden_aliases: [],
    },
    registry: { schema_version: 1, taxonomy: {}, actions: { "manage_probe.get": { compatibility: undefined }, "manage_probe.set": {} } },
    stateSource: "export const NOVEL_FORMAT_VERSION = 3;\n",
    fingerprintsSource: 'export const DATA_FORMAT = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";\nexport const PACKAGE_FORMAT = "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";\n',
    novelFormatVersion: 3,
    dataFormat: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    packageFormat: "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
    fixtures: {
      "novel-v3.json": "{\"version\":3}\n",
      "roster-old.json": "{\"roster\":1}\n",
      "codex-old.json": "{\"codex\":1}\n",
      "server-notes-old.json": "{\"notes\":1}\n",
      "package-old-manifest.json": "{\"package_format\":\"old\"}\n",
    },
  };
  return { ...base, ...overrides };
}

let passed = 0;
let failed = 0;
function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`  PASS ${name}`);
  } catch (error) {
    failed++;
    console.error(`  FAIL ${name}: ${(error as Error).message}`);
  }
}

test("identical snapshots have no findings", () => {
  assert.deepEqual(compareSnapshots(snapshot(), snapshot()), []);
});

test("a removed action without a compatibility declaration fails", () => {
  const previous = snapshot();
  const current = snapshot({
    toolDefinitions: { tools: [{ name: "manage_probe", action_enum: ["get"], required: ["action"], params: { action: "", key: "" } }], hidden_aliases: [] },
    registry: { schema_version: 1, taxonomy: {}, actions: { "manage_probe.get": {} } },
  });
  const findings = compareSnapshots(previous, current);
  assert.ok(findings.some((f) => f.level === "error" && f.code === "removed_surface_item" && f.message.includes("manage_probe.set")), JSON.stringify(findings));
});

test("a removed action with a resolving compatibility replacement passes", () => {
  const previous = snapshot();
  const current = snapshot({
    toolDefinitions: {
      tools: [{ name: "manage_probe", action_enum: ["get"], required: ["action"], params: { action: "", key: "" } }],
      hidden_aliases: [],
    },
    registry: {
      schema_version: 1,
      taxonomy: {},
      actions: {
        "manage_probe.get": {},
        "manage_probe.set": { compatibility: { replacement: "manage_probe.get", retired: true } },
      },
    },
  });
  const findings = compareSnapshots(previous, current);
  assert.deepEqual(findings.filter((f) => f.level === "error"), []);
});

test("a removed required parameter without a declaration fails", () => {
  const previous = snapshot({
    toolDefinitions: {
      tools: [{ name: "manage_probe", action_enum: ["get", "set"], required: ["action", "old_required"], params: { action: "", key: "", old_required: "" } }],
      hidden_aliases: [],
    },
  });
  const current = snapshot();
  const findings = compareSnapshots(previous, current);
  assert.ok(findings.some((f) => f.level === "error" && f.code === "removed_required_parameter" && f.message.includes("manage_probe.old_required")), JSON.stringify(findings));
});

test("a novel format bump without a changed fixture fails and with one passes", () => {
  const previous = snapshot();
  const bumped = snapshot({
    stateSource: "export const NOVEL_FORMAT_VERSION = 4;\n",
    novelFormatVersion: 4,
  });
  assert.ok(compareSnapshots(previous, bumped).some((f) => f.level === "error" && f.code === "format_bump_without_fixture"));
  const withFixture = snapshot({
    stateSource: "export const NOVEL_FORMAT_VERSION = 4;\n",
    novelFormatVersion: 4,
    fixtures: { ...previous.fixtures, "novel-v3.json": "{\"version\":4}\n" },
  });
  assert.deepEqual(compareSnapshots(previous, withFixture).filter((f) => f.level === "error"), []);
});

test("DATA_FORMAT and PACKAGE_FORMAT bumps require changed fixtures", () => {
  const previous = snapshot();
  const dataBump = snapshot({
    dataFormat: "cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc",
    fingerprintsSource: 'export const DATA_FORMAT = "cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc";\nexport const PACKAGE_FORMAT = "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";\n',
  });
  assert.ok(compareSnapshots(previous, dataBump).some((f) => f.level === "error" && f.code === "format_bump_without_fixture"));
  const dataWithFixture = snapshot({
    dataFormat: dataBump.dataFormat,
    fingerprintsSource: dataBump.fingerprintsSource,
    fixtures: { ...previous.fixtures, "roster-old.json": "{\"roster\":2}\n" },
  });
  assert.deepEqual(compareSnapshots(previous, dataWithFixture).filter((f) => f.level === "error"), []);
  const pkgBump = snapshot({
    packageFormat: "dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd",
    fingerprintsSource: 'export const DATA_FORMAT = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";\nexport const PACKAGE_FORMAT = "dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd";\n',
  });
  assert.ok(compareSnapshots(previous, pkgBump).some((f) => f.level === "error" && f.code === "format_bump_without_fixture"));
  const pkgWithFixture = snapshot({
    packageFormat: pkgBump.packageFormat,
    fingerprintsSource: pkgBump.fingerprintsSource,
    fixtures: { ...previous.fixtures, "package-old-manifest.json": "{\"package_format\":\"older\"}\n" },
  });
  assert.deepEqual(compareSnapshots(previous, pkgWithFixture).filter((f) => f.level === "error"), []);
});

test("a CalVer version change alone does not fail", () => {
  const findings = compareSnapshots(snapshot(), snapshot({ packageVersion: "2026.12.21" }));
  assert.deepEqual(findings.filter((f) => f.level === "error"), []);
});

test("a changed §7.6 default alone is informational", () => {
  const runtimeSpec = snapshot().runtimeSpec.replace("(default 5)", "(default 6)");
  const findings = compareSnapshots(snapshot(), snapshot({ runtimeSpec }));
  assert.ok(findings.some((f) => f.level === "info" && f.code === "default_changed" && f.message.includes("TTRPG_PROBE")));
  assert.deepEqual(findings.filter((f) => f.level === "error"), []);
});

console.log(`${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
