#!/usr/bin/env npx tsx
/**
 * check-fixture-emitter.ts — fixture-package freshness gate (REQ-563). [gate]
 *
 * Runs every committed emitter under `scripts/ruleset-builds/<slug>/` with
 * `--check`: each emits into a temp directory and compares all six files with
 * its committed package. The set of emitters and the set of packages under
 * `holonovel/testdata/rulesets/` must be in bijection, so a package without an
 * emitter (or an emitter without a package) is a finding. Any drift fails the
 * gate with the stale file names and the remedy, so a fresh clone cannot carry
 * a package that its own emitter no longer produces.
 *
 * "Fixture" denotes the synthetic Appendix B/N/X fixtures, not a single
 * directory.
 *
 * Usage: npx tsx scripts/check-fixture-emitter.ts
 * Exit codes: 0 = every committed package is current, 1 = drift/refusal or
 * bijection finding, 2 = fatal.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const buildsDir = join(root, "scripts", "ruleset-builds");
const packagesDir = join(root, "holonovel", "testdata", "rulesets");

function subdirs(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => {
      try {
        return statSync(join(dir, name)).isDirectory();
      } catch {
        // A vanished entry is not a package directory.
        return false;
      }
    })
    .sort();
}

const emitters = subdirs(buildsDir).filter((slug) => existsSync(join(buildsDir, slug, "build-package.mjs")));
const packages = subdirs(packagesDir);
let failed = false;

for (const slug of emitters) {
  if (!packages.includes(slug)) {
    console.error(
      `check-fixture-emitter: emitter '${slug}' has no package under holonovel/testdata/rulesets/${slug}`,
    );
    failed = true;
    continue;
  }
  const result = spawnSync("node", [join(buildsDir, slug, "build-package.mjs"), "--check"], {
    cwd: root,
    encoding: "utf-8",
  });
  process.stdout.write(result.stdout ?? "");
  process.stderr.write(result.stderr ?? "");
  if (result.error) {
    console.error(`check-fixture-emitter: ${result.error.message}`);
    process.exit(2);
  }
  if (result.status !== 0) failed = true;
}

for (const slug of packages) {
  if (!emitters.includes(slug)) {
    console.error(
      `check-fixture-emitter: package '${slug}' has no emitter at scripts/ruleset-builds/${slug}/build-package.mjs`,
    );
    failed = true;
  }
}

if (failed) process.exit(1);
console.log(`PASS: ${emitters.length} emitted package(s) current`);
process.exit(0);
