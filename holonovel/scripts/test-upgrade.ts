#!/usr/bin/env node
/**
 * test-upgrade.ts — upgrade compatibility, backup inventory, and free-space preflight. [gate]
 *
 * Exercises prior-format fixture loads (v1 sidecar, v2, v3, gzip, flat
 * artifacts, old package manifest), the four-location backup inventory, and
 * the injected free-space refusal seam (bytes unchanged).
 *
 * Exit codes: 0 = pass, 1 = failure, 2 = fatal.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import { delimiter, join, resolve } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { DATA_FORMAT, PACKAGE_FORMAT } from "../src/generated/contract-fingerprints.js";
import { backupInventory, isFutureFormatVersion, NOVEL_FORMAT_VERSION, reconcileUserData, StateManager } from "../src/core/state.js";
import { decodeCheckpointState } from "../src/core/checkpoint-encoding.js";
import { computeContentHash, upgradeInstalledPackage } from "../src/rulesets.js";
import { mkTempRoot } from "./lib/temp.js";

const ROOT = join(import.meta.dirname, "..");
const FIXTURES = resolve(ROOT, "..", "scripts", "fixtures", "upgrade");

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
function assert(condition: unknown, message: string): void {
  if (!condition) throw new Error(message);
}

function fixture(name: string): any {
  return JSON.parse(readFileSync(join(FIXTURES, name), "utf-8"));
}

const tempDirs: string[] = [];
function tempDir(suffix: string): string {
  const dir = mkTempRoot("holonovel-upgrade-", suffix);
  tempDirs.push(dir);
  return dir;
}

try {
  test("v1 Novel with a valid audit sidecar migrates and adopts the log", () => {
    const dir = tempDir("v1-");
    mkdirSync(join(dir, "novels"), { recursive: true });
    const payload = fixture("novel-v1-sidecar.json");
    const sidecar = (payload.audit_log as any[]).map((entry) => JSON.stringify(entry)).join("\n") + "\n";
    writeFileSync(join(dir, "novels", "v1-novel.audit.jsonl"), sidecar);
    writeFileSync(join(dir, "novels", "v1-novel.json"), JSON.stringify(payload));
    const state = new StateManager(dir);
    const novel = state.resumeNovel("v1-novel");
    assert(novel.slug === "v1-novel", "v1 slug lost");
    assert(novel.format_version === NOVEL_FORMAT_VERSION, "v1 format not migrated");
    assert((novel.audit_log?.length ?? 0) >= 2, "v1 audit sidecar not adopted");
  });

  test("v2 Novel migrates legacy lore fields to the current model", () => {
    const dir = tempDir("v2-");
    mkdirSync(join(dir, "novels"), { recursive: true });
    writeFileSync(join(dir, "novels", "v2-novel.json"), JSON.stringify(fixture("novel-v2.json")));
    const state = new StateManager(dir);
    const novel = state.resumeNovel("v2-novel");
    assert(novel.slug === "v2-novel", "v2 slug lost");
    assert(novel.lore.get("k")?.badge_scope === "player", "v2 lore hat_scope did not migrate");
    assert(novel.format_version === NOVEL_FORMAT_VERSION, "v2 format not migrated");
  });

  test("v3 Novel loads unchanged", () => {
    const dir = tempDir("v3-");
    mkdirSync(join(dir, "novels"), { recursive: true });
    writeFileSync(join(dir, "novels", "v3-novel.json"), JSON.stringify(fixture("novel-v3.json")));
    const state = new StateManager(dir);
    const novel = state.resumeNovel("v3-novel");
    assert(novel.lore.get("k")?.content === "kept", "v3 lore content lost");
  });

  test("v3 gzip Novel loads by magic bytes", () => {
    const dir = tempDir("v3gz-");
    mkdirSync(join(dir, "novels"), { recursive: true });
    const wrapper = fixture("novel-v3-gzip.json");
    const bytes = gunzipSync(Buffer.from(wrapper.payload, "base64"));
    writeFileSync(join(dir, "novels", "v3-gzip.json"), bytes);
    const state = new StateManager(dir);
    const novel = state.resumeNovel("v3-gzip");
    assert(novel.slug === "v3-novel", "gzip Novel slug not read");
  });

  test("old flat artifacts re-stamp to the current data format", () => {
    const dir = tempDir("flat-");
    copyFileSync(join(FIXTURES, "roster-old.json"), join(dir, "roster.json"));
    copyFileSync(join(FIXTURES, "codex-old.json"), join(dir, "codex.json"));
    copyFileSync(join(FIXTURES, "server-notes-old.json"), join(dir, "server-notes.json"));
    const outcomes = reconcileUserData(dir, { apply: true });
    assert(outcomes.every((outcome) => outcome.outcome === "updated"), `not all updated: ${JSON.stringify(outcomes)}`);
    for (const [file, key] of [["roster.json", "hero"], ["codex.json", "oldentry"], ["server-notes.json", "note"]] as const) {
      const data = JSON.parse(readFileSync(join(dir, file), "utf-8"));
      assert(Boolean(data[key]), `${file} lost its payload`);
      assert(data.__holonovel_meta?.data_format === DATA_FORMAT, `${file} was not re-stamped`);
    }
  });

  test("T817/REQ-667b: free-space refusal leaves stale artifact bytes unchanged", () => {
    const dir = tempDir("space-");
    const path = join(dir, "roster.json");
    copyFileSync(join(FIXTURES, "roster-old.json"), path);
    const before = readFileSync(path);
    const outcomes = reconcileUserData(dir, { apply: true, freeSpaceBytes: () => 0 });
    assert(readFileSync(path).equals(before), "bytes changed despite insufficient space");
    assert(
      outcomes.some((outcome) => outcome.outcome === "deferred" && /Insufficient disk space/.test(outcome.reason ?? "")),
      `expected deferred refusal: ${JSON.stringify(outcomes)}`,
    );
  });

  test("old package manifest upgrades only with space and leaves bytes on refusal", () => {
    const dir = tempDir("pkg-");
    const installDir = join(dir, "rulesets");
    const pkgDir = join(installDir, "oldpkg");
    mkdirSync(pkgDir, { recursive: true });
    const content = { index: [] as any[], model: {} as any, tools: [] as any[], resources: [] as any[], prompts: [] as any[] };
    writeFileSync(join(pkgDir, "index.json"), JSON.stringify(content.index));
    writeFileSync(join(pkgDir, "model.json"), JSON.stringify(content.model));
    writeFileSync(join(pkgDir, "tools.json"), JSON.stringify(content.tools));
    writeFileSync(join(pkgDir, "resources.json"), JSON.stringify(content.resources));
    writeFileSync(join(pkgDir, "prompts.json"), JSON.stringify(content.prompts));
    const manifest = fixture("package-old-manifest.json");
    manifest.content_hash = computeContentHash(content.index, content.model, content.tools, content.resources, content.prompts);
    writeFileSync(join(pkgDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
    const before = readFileSync(join(pkgDir, "manifest.json"));

    const refused = upgradeInstalledPackage(installDir, "oldpkg", { apply: true, hostVersion: "test", freeSpaceBytes: () => 0 });
    assert(refused.outcome === "deferred" && /Insufficient disk space/.test(refused.reason ?? ""), `expected refusal: ${JSON.stringify(refused)}`);
    assert(readFileSync(join(pkgDir, "manifest.json")).equals(before), "manifest changed on refusal");

    const upgraded = upgradeInstalledPackage(installDir, "oldpkg", { apply: true, hostVersion: "test", freeSpaceBytes: () => null });
    assert(upgraded.outcome === "updated", `expected updated: ${JSON.stringify(upgraded)}`);
    const manifestAfter = JSON.parse(readFileSync(join(pkgDir, "manifest.json"), "utf-8"));
    assert(manifestAfter.package_format === PACKAGE_FORMAT, "package format not updated");
    const backups = readdirSync(dir).filter((name) => name.startsWith("rulesets-backup-oldpkg-"));
    assert(backups.length === 1, `expected one backup dir, got ${backups.length}`);
  });

  test("T828/REQ-673: legacy surface defect migrates alert-only while a real defect defers", () => {
    const seed = (slug: string, tool: any): { dir: string; installDir: string } => {
      const dir = tempDir(`pkg-${slug}-`);
      const installDir = join(dir, "rulesets");
      const pkgDir = join(installDir, slug);
      mkdirSync(pkgDir, { recursive: true });
      const content = { index: [] as any[], model: {} as any, tools: [tool], resources: [] as any[], prompts: [] as any[] };
      for (const [name, value] of Object.entries({
        "index.json": content.index, "model.json": content.model, "tools.json": content.tools,
        "resources.json": content.resources, "prompts.json": content.prompts,
      })) writeFileSync(join(pkgDir, name), JSON.stringify(value));
      const manifest = fixture("package-old-manifest.json");
      manifest.slug = slug;
      manifest.content_hash = computeContentHash(content.index, content.model, content.tools, content.resources, content.prompts);
      writeFileSync(join(pkgDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
      return { dir, installDir };
    };
    const legacyTool = {
      name: "legacy_lookup", title: "Legacy Lookup",
      description: "Look up a legacy entry. Use when: testing migration. Do NOT use when: another entry is needed.",
      kind: "lookup", group: "lookup", phases: ["scene"], collection: "concepts",
      inputSchema: { type: "object", properties: { key: { type: "string", description: "Entry key." } } },
    };
    const legacy = seed("legacymigrate", legacyTool);
    const migrated = upgradeInstalledPackage(legacy.installDir, "legacymigrate", { apply: true, hostVersion: "test", freeSpaceBytes: () => null });
    assert(migrated.outcome === "updated", `legacy missing mutation_class should migrate alert-only: ${JSON.stringify(migrated)}`);

    const broken = seed("brokenmigrate", { ...legacyTool, title: "", mutation_class: "read" });
    const deferred = upgradeInstalledPackage(broken.installDir, "brokenmigrate", { apply: true, hostVersion: "test", freeSpaceBytes: () => null });
    assert(deferred.outcome === "deferred" && /missing title/.test(deferred.reason ?? ""), `real defect should defer: ${JSON.stringify(deferred)}`);
  });

  test("T817/REQ-667a: a compressed stale v3 Novel is updated, stays compressed, and loads", () => {
    const dir = tempDir("gzip-stale-");
    mkdirSync(join(dir, "novels"), { recursive: true });
    const wrapper = fixture("novel-v3-gzip.json");
    const payload = JSON.parse(gunzipSync(Buffer.from(wrapper.payload, "base64")).toString("utf-8"));
    payload.slug = "gzip-stale";
    payload.name = "gzip-stale";
    payload.data_format = "stale-data-format";
    const primary = join(dir, "novels", "gzip-stale.json");
    writeFileSync(primary, gzipSync(Buffer.from(JSON.stringify(payload), "utf-8")));
    const outcomes = reconcileUserData(dir, { apply: true });
    const outcome = outcomes.find((o) => o.name === "gzip-stale");
    assert(outcome?.outcome === "updated", `expected updated: ${JSON.stringify(outcomes)}`);
    const after = readFileSync(primary);
    assert(after.length > 1 && after[0] === 0x1f && after[1] === 0x8b, "rewritten Novel lost gzip magic bytes");
    const decoded = JSON.parse(gunzipSync(after).toString("utf-8"));
    assert(decoded.data_format === DATA_FORMAT, "compressed Novel was not re-stamped");
    const state = new StateManager(dir);
    const novel = state.resumeNovel("gzip-stale");
    assert(novel.slug === "gzip-stale", "compressed migrated Novel did not load");
  });

  test("T817/REQ-092g: a compressed future-format Novel is deferred with STATE_CONFLICT and unchanged", () => {
    const dir = tempDir("gzip-future-");
    mkdirSync(join(dir, "novels"), { recursive: true });
    const payload = fixture("novel-v3.json");
    payload.slug = "future-gzip";
    payload.name = "future-gzip";
    payload.novel_format_version = 5;
    payload.data_format = "stale-data-format";
    const primary = join(dir, "novels", "future-gzip.json");
    writeFileSync(primary, gzipSync(Buffer.from(JSON.stringify(payload, null, 2) + "\n", "utf-8")));
    const backup = `${primary}.bak.1`;
    writeFileSync(backup, "backup");
    const beforePrimary = readFileSync(primary);
    const beforeBackup = readFileSync(backup);
    const outcomes = reconcileUserData(dir, { apply: true });
    const outcome = outcomes.find((o) => o.name === "future-gzip");
    assert(outcome?.outcome === "deferred", `expected deferred: ${JSON.stringify(outcomes)}`);
    assert(outcome.reason?.includes("[STATE_CONFLICT]") === true, `missing STATE_CONFLICT: ${outcome.reason}`);
    assert(outcome.reason?.includes(primary) === true, `refusal did not name save path: ${outcome.reason}`);
    assert(outcome.reason?.includes("Backups: future-gzip.json.bak.1") === true, `refusal did not list backup: ${outcome.reason}`);
    assert(readFileSync(primary).equals(beforePrimary), "compressed future Novel bytes changed");
    assert(readFileSync(backup).equals(beforeBackup), "future Novel backup changed");
  });

  test("T817/REQ-667a: backup inventory counts mixed plain and compressed novel backups", () => {
    const dir = tempDir("mixed-backups-");
    const novels = join(dir, "novels");
    mkdirSync(novels, { recursive: true });
    const plain = Buffer.from("plain-backup", "utf-8");
    const compressed = gzipSync(Buffer.from("compressed-backup", "utf-8"));
    writeFileSync(join(novels, "a.json.bak.1"), plain);
    writeFileSync(join(novels, "b.json.bak.1"), compressed);
    const inventory = backupInventory(dir, join(dir, "rulesets-alt"));
    assert(inventory.locations[0]!.count === 2, `novels count ${inventory.locations[0]!.count}`);
    assert(inventory.locations[0]!.bytes === plain.length + compressed.length, `novels bytes ${inventory.locations[0]!.bytes}`);
    assert(inventory.locations[0]!.names.join(",") === "a.json.bak.1,b.json.bak.1", `names ${inventory.locations[0]!.names.join(",")}`);
  });

  test("T77/REQ-092g: a future-format Novel stays read-only and byte-identical", () => {
    const dir = tempDir("future-");
    mkdirSync(join(dir, "novels"), { recursive: true });
    const payload = fixture("novel-v3.json");
    payload.slug = "future-novel";
    payload.name = "future-novel";
    payload.novel_format_version = 5;
    const primary = join(dir, "novels", "future-novel.json");
    writeFileSync(primary, JSON.stringify(payload, null, 2) + "\n");
    const backupPath = `${primary}.bak.1`;
    writeFileSync(backupPath, "backup");
    const beforePrimary = readFileSync(primary);
    const beforeBackup = readFileSync(backupPath);
    const state = new StateManager(dir);
    const novel = state.resumeNovel("future-novel");
    assert(novel.slug === "future-novel", "future Novel did not load");
    assert(state.formatFuture.get("future-novel") === 5, "format-future marker missing");
    assert(readFileSync(primary).equals(beforePrimary), "future Novel bytes changed on load");
    let message = "";
    try {
      state.saveNovel(novel);
    } catch (error) {
      message = (error as Error).message;
    }
    assert(message.includes("[ERROR] [STATE_CONFLICT]"), `refusal prefix missing: ${message}`);
    assert(message.includes(primary), `refusal did not name save path: ${message}`);
    assert(message.includes("Backups: future-novel.json.bak.1"), `refusal did not list backup: ${message}`);
    assert(readFileSync(primary).equals(beforePrimary), "future Novel bytes changed on refused save");
    assert(readFileSync(backupPath).equals(beforeBackup), "backup changed on refused save");
    assert(!existsSync(`${primary}.bak-1`), "a new backup was created on refusal");
  });

  test("T77/REQ-092g: startup reconciliation refuses a future-format Novel", () => {
    const dir = tempDir("future-reconcile-");
    mkdirSync(join(dir, "novels"), { recursive: true });
    const payload = fixture("novel-v3.json");
    payload.slug = "future-reconcile";
    payload.name = "future-reconcile";
    payload.novel_format_version = 5;
    payload.data_format = "stale-data-format";
    const path = join(dir, "novels", "future-reconcile.json");
    writeFileSync(path, JSON.stringify(payload, null, 2) + "\n");
    const before = readFileSync(path);
    const outcomes = reconcileUserData(dir, { apply: true });
    const outcome = outcomes.find((o) => o.name === "future-reconcile");
    assert(Boolean(outcome), `future novel omitted from reconciliation: ${JSON.stringify(outcomes)}`);
    assert(outcome!.outcome === "deferred", `expected deferred: ${JSON.stringify(outcome)}`);
    assert(/STATE_CONFLICT/.test(outcome!.reason ?? ""), `missing STATE_CONFLICT: ${outcome!.reason}`);
    assert(readFileSync(path).equals(before), "future Novel bytes changed on startup reconciliation");
    assert(!existsSync(`${path}.bak-1`), "startup reconciliation created a backup");
  });

  test("T817/REQ-667a: a ruleset directory path containing the platform delimiter is treated as one path", () => {
    const dir = tempDir("delimiter-");
    const rulesetsPath = join(dir, `rulesets${delimiter}alt`);
    mkdirSync(rulesetsPath, { recursive: true });
    const inventory = backupInventory(dir, rulesetsPath);
    assert(inventory.locations[2]!.path === rulesetsPath, `expected single path '${rulesetsPath}', got '${inventory.locations[2]!.path}'`);
  });

  test("T817/REQ-667b: a null free-space probe over multiple artifacts warns once", () => {
    const dir = tempDir("warn-once-");
    copyFileSync(join(FIXTURES, "roster-old.json"), join(dir, "roster.json"));
    copyFileSync(join(FIXTURES, "codex-old.json"), join(dir, "codex.json"));
    const originalWrite = process.stderr.write;
    let captured = "";
    (process.stderr as any).write = (chunk: any): boolean => {
      captured += String(chunk);
      return true;
    };
    let outcomes: ReturnType<typeof reconcileUserData> = [];
    try {
      outcomes = reconcileUserData(dir, { apply: true, freeSpaceBytes: () => null });
    } finally {
      (process.stderr as any).write = originalWrite;
    }
    assert(outcomes.length === 2, `expected two processed artifacts: ${JSON.stringify(outcomes)}`);
    const warnings = captured.split("\n").filter((line) => line.includes("free-space preflight skipped"));
    assert(warnings.length === 1, `expected exactly one warning, got ${warnings.length}: ${captured}`);
  });

  test("v4 encoded checkpoint fixture loads and decodes on the v4 host", () => {
    const dir = tempDir("v4-");
    mkdirSync(join(dir, "novels"), { recursive: true });
    const payload = fixture("novel-v4.json");
    writeFileSync(join(dir, "novels", "v4-novel.json"), JSON.stringify(payload));
    const state = new StateManager(dir);
    const novel = state.resumeNovel("v4-novel");
    assert(NOVEL_FORMAT_VERSION === 4, `expected host format 4, got ${NOVEL_FORMAT_VERSION}`);
    assert(novel.format_version === NOVEL_FORMAT_VERSION, "v4 format not kept");
    assert(novel.lore.get("k")?.content === "kept", "v4 lore content lost");
    const cp = novel.checkpoints.find((entry: any) => entry.label === "v4-encoded");
    assert(Boolean(cp), "v4 checkpoint missing");
    assert(cp!.state?.scene_description === "Encoded v4 checkpoint state.", "v4 checkpoint state not decoded");
    assert(!Object.hasOwn(cp as any, "state_encoding"), "decoded checkpoint kept state_encoding");
  });

  test("v3 raw checkpoint loads on the v4 host and re-encodes on the next save", () => {
    const dir = tempDir("v3raw-");
    mkdirSync(join(dir, "novels"), { recursive: true });
    const payload = fixture("novel-v3.json");
    payload.slug = "v3-raw";
    payload.name = "v3-raw";
    payload.checkpoints = [{
      label: "legacy",
      timestamp: "2026-01-01T00:00:00.000Z",
      ordinal: 1,
      state: {
        slug: "v3-raw",
        scene_description: "Raw legacy state.",
        world: { rooms: {}, things: {} },
        npcs: {},
        gm_context: {},
      },
    }];
    const path = join(dir, "novels", "v3-raw.json");
    writeFileSync(path, JSON.stringify(payload));
    const state = new StateManager(dir);
    const novel = state.resumeNovel("v3-raw");
    assert(novel.format_version === NOVEL_FORMAT_VERSION, "v3 not migrated to current format");
    const cp = novel.checkpoints.find((entry: any) => entry.label === "legacy");
    assert(cp?.state?.scene_description === "Raw legacy state.", "raw checkpoint state lost on load");
    const onDisk = JSON.parse(readFileSync(path, "utf-8"));
    assert(onDisk.novel_format_version === 4, `re-encoded save version not 4: ${onDisk.novel_format_version}`);
    const migrated = onDisk.checkpoints.find((entry: any) => entry.label === "legacy");
    assert(migrated?.state_encoding === "gzip-base64", "v3 raw checkpoint not encoded on next save");
    assert(typeof migrated?.state === "string", "encoded checkpoint state is not a string");
    assert(decodeCheckpointState(migrated, "checkpoints[0].state").scene_description === "Raw legacy state.", "re-encoded state does not round-trip");
  });

  test("isFutureFormatVersion marks v4 future for a v3 host and v5 for a v4 host", () => {
    assert(isFutureFormatVersion(4, 3) === true, "v4 must be future to a v3 host");
    assert(isFutureFormatVersion(4, 4) === false, "v4 must not be future to a v4 host");
    assert(isFutureFormatVersion(3, 4) === false, "v3 must not be future to a v4 host");
    assert(isFutureFormatVersion(5, 4) === true, "v5 must be future to a v4 host");
  });

  test("v4 save backup rotation and reconcile preserve encoded checkpoints", () => {
    const dir = tempDir("v4-backup-");
    mkdirSync(join(dir, "novels"), { recursive: true });
    const payload = fixture("novel-v4.json");
    payload.slug = "v4-backup";
    payload.name = "v4-backup";
    payload.data_format = DATA_FORMAT;
    const path = join(dir, "novels", "v4-backup.json");
    writeFileSync(path, JSON.stringify(payload));
    const state = new StateManager(dir);
    const novel = state.resumeNovel("v4-backup");
    state.saveNovel(novel);
    assert(existsSync(`${path}.bak.1`), "backup rotation did not create .bak.1");
    const backupRaw = JSON.parse(readFileSync(`${path}.bak.1`, "utf-8"));
    assert(backupRaw.novel_format_version === 4, "backup lost format version 4");
    const backupCp = backupRaw.checkpoints.find((entry: any) => entry.label === "v4-encoded");
    assert(backupCp?.state_encoding === "gzip-base64" && typeof backupCp.state === "string", "backup checkpoints not encoded");

    const stale = fixture("novel-v4.json");
    stale.slug = "v4-reconcile";
    stale.name = "v4-reconcile";
    stale.data_format = "stale-data-format";
    stale._checksum = "stale-checksum";
    const stalePath = join(dir, "novels", "v4-reconcile.json");
    writeFileSync(stalePath, JSON.stringify(stale));
    const outcomes = reconcileUserData(dir, { apply: true });
    const outcome = outcomes.find((o) => o.name === "v4-reconcile");
    assert(outcome?.outcome === "updated", `expected reconcile update: ${JSON.stringify(outcomes)}`);
    const reconciled = JSON.parse(readFileSync(stalePath, "utf-8"));
    assert(reconciled.data_format === DATA_FORMAT, "reconcile did not re-stamp data_format");
    assert(reconciled.novel_format_version === 4, "reconcile changed the format version");
    const reconciledCp = reconciled.checkpoints.find((entry: any) => entry.label === "v4-encoded");
    assert(reconciledCp?.state_encoding === "gzip-base64", "reconcile dropped checkpoint encoding");
    assert(decodeCheckpointState(reconciledCp, "checkpoints[0].state").scene_description === "Encoded v4 checkpoint state.", "reconciled checkpoint state did not decode");
    const expectedPayload = { ...reconciled };
    delete expectedPayload._checksum;
    const expectedChecksum = createHash("sha256").update(JSON.stringify(expectedPayload)).digest("hex");
    assert(reconciled._checksum === expectedChecksum, "reconcile did not recompute the checksum");
  });

  test("T817/REQ-667a: backup inventory reports the four locations and skips symlinks", () => {
    const dir = tempDir("inventory-");
    const novels = join(dir, "novels");
    const rulesets = join(dir, "rulesets-alt");
    const backupDir = join(rulesets, "rulesets-backup-oldpkg-1");
    mkdirSync(novels, { recursive: true });
    mkdirSync(backupDir, { recursive: true });
    mkdirSync(join(dir, "inbox"), { recursive: true });
    writeFileSync(join(novels, "a.json.bak-1"), "12345");
    writeFileSync(join(novels, "a.json.gz.bak.2"), "1234567");
    writeFileSync(join(dir, "roster.json.bak.1"), "12");
    writeFileSync(join(backupDir, "manifest.json"), "123456789");
    writeFileSync(join(dir, "inbox", "pack.json.bak"), "123");
    writeFileSync(join(rulesets, "pkg.json.bak"), "1234");
    const old = new Date("2026-01-01T00:00:00.000Z");
    const newer = new Date("2026-02-01T00:00:00.000Z");
    utimesSync(join(novels, "a.json.bak-1"), old, old);
    utimesSync(join(backupDir), newer, newer);
    symlinkSync(join(novels, "a.json.bak-1"), join(novels, "link.json.bak"));

    const inventory = backupInventory(dir, rulesets);
    assert(inventory.locations.length === 4, "expected four locations");
    assert(inventory.locations[0]!.path === novels, "location 1 is novels");
    assert(inventory.locations[1]!.path === dir, "location 2 is dataDir");
    assert(inventory.locations[2]!.path === rulesets, "location 3 is ruleset dir");
    assert(inventory.locations[3]!.path === join(dir, "inbox"), "location 4 is inbox");
    assert(inventory.locations[0]!.count === 2, `novels count ${inventory.locations[0]!.count}`);
    assert(inventory.locations[0]!.bytes === 12, `novels bytes ${inventory.locations[0]!.bytes}`);
    assert(inventory.locations[0]!.oldest === old.toISOString(), "oldest timestamp wrong");
    assert(inventory.locations[0]!.newest?.endsWith("Z"), "newest timestamp not UTC Z");
    assert(inventory.locations[2]!.names.includes("rulesets-backup-oldpkg-1"), "ruleset backup dir missing");
    assert(inventory.locations[2]!.bytes >= 9 + 4, "ruleset backup bytes not counted");
    assert(inventory.count === 6, `total count ${inventory.count}`);
    assert(inventory.total_bytes === 5 + 7 + 2 + 9 + 3 + 4, `total bytes ${inventory.total_bytes}`);
    assert(inventory.locations.every((location) => location.names.length <= 10), "names cap exceeded");
  });
} finally {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
}

console.log(`${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
