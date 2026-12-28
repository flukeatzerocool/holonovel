#!/usr/bin/env npx tsx
/**
 * update-rulesets.ts — Ruleset update entry point (REQ-422). [entry point]
 *
 * Lists installed packages whose package-format fingerprint (REQ-420) differs
 * from the host's current value or is absent, and reports each stale slug with
 * its recorded source so the Build workflow (Appendix V.7) can be run, reading
 * slug→source mappings from the source registry (REQ-421). Invoked with no
 * arguments it prints usage, the install directory, and a per-package
 * compatibility summary.
 *
 * No agent subprocess is part of this contract: the report is evidence, and the
 * operator runs the rebuild. This script prints no command string.
 */

import { join } from "node:path";
import { readAndCompute } from "./lib/contract-fingerprint.js";
import { loadRegistry, installedManifests, supplementDrifts } from "./lib/ruleset-registry.js";
import { locateStateDir } from "../holonovel/src/core/data-dir.js";

const root = join(import.meta.dirname, "..");
// REQ-397 — one resolver, so the reporter reads the same state the server uses.
const dataDir = locateStateDir(join(root, "holonovel")).dir;
const installDir = process.env.TTRPG_RULESET_DIRS ?? join(dataDir, "rulesets");

const current = readAndCompute().packageFormat;
const registry = loadRegistry(dataDir);
const packages = installedManifests(installDir);

console.log("update-rulesets — package compatibility summary");
console.log("Usage: npx tsx scripts/update-rulesets.ts  (no arguments; reports installed packages)");
console.log(`Current package-format fingerprint: ${current}`);
console.log(`Install directory: ${installDir}`);
console.log("");
for (const pkg of packages) {
  const state = pkg.package_format !== current
    ? (pkg.package_format ? "STALE (fingerprint mismatch)" : "STALE (no fingerprint)")
    : pkg.missing_surface
      ? "STALE (missing surface declaration)"
      : "current";
  console.log(`  ${pkg.slug}: ${state}`);
}

const stale = packages.filter((p) => p.package_format !== current || p.missing_surface);
console.log("");
if (stale.length === 0) {
  console.log("No stale packages — all installed packages match the current package-format fingerprint.");
} else {
  console.log(`${stale.length} stale package(s) require a rebuild (see Appendix V.7):`);
  for (const pkg of stale) {
    const source = registry[pkg.slug]?.source;
    console.log("");
    console.log(`  ${pkg.slug}${source ? ` — source: ${source}` : " — no registry entry; supply an explicit path"}`);
    console.log(`  Build workflow: pending for ${pkg.slug}=${source ?? "<path>"} — run it from Appendix V.7, then re-run this reporter.`);
  }
}

// REQ-557/REQ-671 — report supplement drift and missing installed bases via the
// shared classifier, naming each state rather than folding it into "current".
const drift: string[] = [];
for (const d of supplementDrifts(join(import.meta.dirname, ".."), installDir, registry)) {
  if (d.state === "missing-base") {
    drift.push(`  ${d.slug}: supplement missing installed base — install ${d.slug} first`);
  } else if (d.state === "changed") {
    drift.push(`  ${d.slug}: base content hash changed — recorded ${d.recorded?.slice(0, 12)}…, current ${d.current?.slice(0, 12)}… (re-run build-ruleset ${d.slug}+=<path>)`);
  } else if (d.state === "unavailable") {
    drift.push(`  ${d.slug}: base hash unavailable — ${d.reason}`);
  } else if (d.state === "no-hash") {
    drift.push(`  ${d.slug}: base hash no-hash — ${d.reason}`);
  } else if (d.state === "none") {
    drift.push(`  ${d.slug}: base hash none — ${d.reason} (re-run build-ruleset ${d.slug}+=<path>)`);
  }
}
if (drift.length > 0) {
  console.log("");
  console.log(`${drift.length} supplement base(s) drifted or unresolved:`);
  for (const line of drift) console.log(line);
}
