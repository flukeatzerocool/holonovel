#!/usr/bin/env npx tsx
/**
 * check-starter-freshness.ts — bundled starter artifact and manifest freshness gate. [gate]
 *
 * Purpose: fail when the committed `content/torre-nosferatu.json` or
 * `content/torre-nosferatu.manifest.json` drifts from a fresh emit of its
 * source under the server's current DATA_FORMAT (REQ-566). Artifact comparison
 * ignores `spec_version` (advances every release) and `_checksum`; DATA_FORMAT
 * and all content must match. The manifest is byte-compared. Wired into
 * `check` and `check:fast`.
 *
 * Exit codes: 0 = fresh, 1 = drift, 2 = fatal (unreadable source/artifact).
 *
 * Usage: npx tsx scripts/check-starter-freshness.ts [--help]
 * REQ-566.
 */

import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import {
  buildStarterArtifact,
  buildStarterManifest,
  canonicalStarter,
  ARTIFACT_REL,
  MANIFEST_REL,
} from "./lib/starter-novel.js";

if (process.argv.includes("--help") || process.argv.includes("-h")) {
  console.log("Usage: check-starter-freshness.ts");
  console.log("  Fails when the starter artifact or manifest is stale versus a fresh emit.");
  process.exit(0);
}

const serverDir = join(import.meta.dirname, "..");
const artifactTarget = join(serverDir, ARTIFACT_REL);
const manifestTarget = join(serverDir, MANIFEST_REL);

if (!existsSync(artifactTarget)) {
  console.error(`FAIL: starter artifact missing: ${artifactTarget}`);
  console.error("      run: npm run build:starter-novel");
  process.exit(1);
}
if (!existsSync(manifestTarget)) {
  console.error(`FAIL: starter manifest missing: ${manifestTarget}`);
  console.error("      run: npm run build:starter-novel");
  process.exit(1);
}

let committedArtifact: string;
let freshArtifact: string;
let committedManifest: string;
let freshManifest: string;
try {
  committedArtifact = readFileSync(artifactTarget, "utf-8");
  freshArtifact = buildStarterArtifact(serverDir);
  committedManifest = readFileSync(manifestTarget, "utf-8");
  freshManifest = buildStarterManifest(serverDir);
} catch (e) {
  console.error(`FATAL: ${(e as Error).message}`);
  process.exit(2);
}

if (canonicalStarter(committedArtifact) !== canonicalStarter(freshArtifact)) {
  console.error("FAIL: starter artifact is stale — regenerate with: npm run build:starter-novel");
  process.exit(1);
}
if (committedManifest !== freshManifest) {
  console.error("FAIL: starter manifest is stale — regenerate with: npm run build:starter-novel");
  process.exit(1);
}

console.log("PASS: starter artifact and manifest are fresh");
process.exit(0);
