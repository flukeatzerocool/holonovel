#!/usr/bin/env npx tsx
/**
 * test-clean-tmp.ts — self-tests for the temp-root reaper and registry. [gate]
 *
 * Exit codes: 0 = pass, 1 = failure, 2 = fatal.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, utimesSync } from "node:fs";
import { join } from "node:path";
import { TEMP_PREFIXES, isContained, mkTempRoot, withTempRoot } from "./lib/temp.js";

const ROOT = join(import.meta.dirname, "..");
const SCRIPT = join(ROOT, "scripts", "clean-tmp.ts");
let passed = 0;
let failed = 0;
async function test(name: string, fn: () => void | Promise<void>): Promise<void> {
  try {
    await fn();
    passed++;
    console.log(`  PASS ${name}`);
  } catch (error) {
    failed++;
    console.error(`  FAIL ${name}: ${(error as Error).message}`);
  }
}
function run(args: string[]): { status: number; out: string } {
  const result = spawnSync("npx", ["tsx", SCRIPT, ...args], { cwd: ROOT, encoding: "utf-8", timeout: 60_000 });
  return { status: result.status ?? -1, out: `${result.stdout ?? ""}${result.stderr ?? ""}` };
}

await withTempRoot("clean-tmp-test-", async (root) => {
    const oldDir = join(root, "plan-prune-test-old");
    const recentDir = join(root, "plan-prune-test-recent");
    const otherDir = join(root, "unrelated-old");
    const outside = mkTempRoot("clean-tmp-test-");
    mkdirSync(oldDir);
    mkdirSync(recentDir);
    mkdirSync(otherDir);
    const oldTime = new Date(Date.now() - 61 * 60_000);
    const recentTime = new Date(Date.now() - 59 * 60_000);
    utimesSync(oldDir, oldTime, oldTime);
    utimesSync(recentDir, recentTime, recentTime);
    utimesSync(otherDir, oldTime, oldTime);
    symlinkSync(outside, join(root, "plan-prune-test-link"));

    await test("dry-run selects 61-minute old matching root and keeps 59-minute/recent/nonmatching", () => {
      const result = run(["--tmpdir", root]);
      assert.equal(result.status, 0, result.out);
      assert.match(result.out, /eligible plan-prune-test-old/);
      assert.ok(!result.out.includes("plan-prune-test-recent"));
      assert.ok(!result.out.includes("unrelated-old"));
      assert.ok(existsSync(oldDir), "dry-run removed a directory");
      assert.ok(!result.out.includes("plan-prune-test-link"), "symlink was selected");
    });

    await test("dry-run wins when combined with --apply", () => {
      const result = run(["--tmpdir", root, "--apply", "--dry-run"]);
      assert.equal(result.status, 0, result.out);
      assert.ok(existsSync(oldDir), "--apply --dry-run removed a directory");
      assert.match(result.out, /dry-run wins/);
    });

    await test("--apply removes only eligible matching roots", () => {
      const result = run(["--tmpdir", root, "--apply"]);
      assert.equal(result.status, 0, result.out);
      assert.ok(!existsSync(oldDir), "old matching root was not removed");
      assert.ok(existsSync(recentDir), "recent root was removed");
      assert.ok(existsSync(otherDir), "non-matching root was removed");
      assert.ok(existsSync(outside), "outside directory was removed");
    });

    await test("--all ignores age and still removes only matching contained roots", () => {
      const result = run(["--tmpdir", root, "--all", "--apply"]);
      assert.equal(result.status, 0, result.out);
      assert.ok(!existsSync(recentDir), "--all did not remove recent matching root");
      assert.ok(existsSync(otherDir), "--all removed a non-matching root");
    });

    await test("containment rejects paths outside the root", () => {
      assert.equal(isContained(outside, root), false);
      const result = run(["--tmpdir", root, "--all"]);
      assert.equal(result.status, 0, result.out);
    });
    rmSync(outside, { recursive: true, force: true });
  });

await test("registry refuses an unregistered prefix before creating a directory", async () => {
  assert.throws(() => mkTempRoot("holonovel-" as any), /not registered/);
  await withTempRoot("clean-tmp-test-", (dir) => {
    assert.ok(dir.includes("clean-tmp-test-"));
  });
});

await test("every holonovel local temp prefix is registered in the root registry", () => {
  const localPath = join(ROOT, "holonovel", "scripts", "lib", "temp.ts");
  assert.ok(existsSync(localPath), "holonovel local temp helper is missing");
  const text = readFileSync(localPath, "utf-8");
  const array = text.match(/TEMP_PREFIXES\s*=\s*\[([\s\S]*?)\]/);
  assert.ok(array, "local temp helper has no TEMP_PREFIXES");
  const local = [...array![1]!.matchAll(/"([^"]+)"/g)].map((match) => match[1]!);
  assert.ok(local.length > 0, "local temp prefix list is empty");
  for (const prefix of local) {
    assert.ok((TEMP_PREFIXES as readonly string[]).includes(prefix), `prefix '${prefix}' is not registered in scripts/lib/temp.ts`);
  }
});

await test("test-validate-readme cleans its fixture root through the registered helper", () => {
  const text = readFileSync(join(ROOT, "scripts", "test-validate-readme.ts"), "utf-8");
  assert.match(text, /(?:mkTempRoot|withTempRoot)\("validate-readme-fixture-"/);
  assert.ok(!/join\(tmpdir\(\)/.test(text), "test-validate-readme still writes unregistered os.tmpdir() paths");
});

await test("unknown flag exits 1", () => {
  assert.equal(run(["--bogus"]).status, 1);
});

console.log(`${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
