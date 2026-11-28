#!/usr/bin/env node
/**
 * build-package.mjs — Appendix N Captain Proton fixture emitter (REQ-563). [build tool]
 *
 * Emits the synthetic Appendix N fixture package
 * (`holonovel/testdata/rulesets/captain-proton`) from its committed durable
 * parts. The shared emitter entry point pins the build timestamp, reads
 * `host_version` from package.json and `package_format` from the generated
 * contract fingerprints, so a fresh clone emits the six files byte-identically
 * without an installed package (REQ-561, REQ-563).
 *
 * The package gates (REQ-430, REQ-559, REQ-560) run before any finalize, so a
 * defective package is refused naming the defect.
 *
 * Usage:
 *   node scripts/ruleset-builds/captain-proton/build-package.mjs [--out <dir>]
 *        [--baseline <dir>] [--dry-run] [--json] [--no-backup] [--check]
 *
 *   --check   Emit into a temp dir and compare all six files with the committed
 *             package; write nothing and exit 1 on any difference.
 *
 * Exit codes: 0 = emitted (or check passed), 1 = gate refusal or drift,
 * 2 = fatal (unreadable baseline, unknown flag).
 */
import { join } from "node:path";
import { runEmitterCli } from "../../lib/ruleset-build-kit.mjs";

const REPO_ROOT = join(import.meta.dirname, "..", "..", "..");
const SLUG = "captain-proton";
const BASELINE_DIR = join(REPO_ROOT, "holonovel", "testdata", "rulesets", "captain-proton");
// REQ-561 — a fixed build timestamp makes re-emission byte-identical. The
// release/version-bump step re-emits the package, so this value is provenance,
// not a wall-clock stamp.
const BUILT_AT = "2026-11-28T00:00:00.000Z";

process.exit(
  runEmitterCli({
    slug: SLUG,
    name: "Captain Proton Replay Fixture",
    repoRoot: REPO_ROOT,
    baselineDir: BASELINE_DIR,
    builtAt: BUILT_AT,
    argv: process.argv.slice(2),
  }),
);
