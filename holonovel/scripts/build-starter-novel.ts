#!/usr/bin/env npx tsx
/**
 * build-starter-novel.ts — emit the bundled starter Novel artifact and manifest. [build tool]
 *
 * Purpose: regenerate `content/torre-nosferatu.json` and
 * `content/torre-nosferatu.manifest.json` from the pristine source
 * `content/torre-nosferatu.source.json`, stamping the server's current
 * DATA_FORMAT (REQ-566). The source's declared `starter` block is stripped
 * from the artifact and rendered into the manifest with derived counts.
 * Emission is byte-deterministic — both committed files are freshness-gated
 * by `check-starter-freshness.ts`.
 *
 * Exit codes: 0 = written (or dry-run), 1 = build error, 2 = fatal.
 *
 * Usage: npx tsx scripts/build-starter-novel.ts [--dry-run] [--help]
 * REQ-566.
 */

import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { buildStarterArtifact, buildStarterManifest, ARTIFACT_REL, MANIFEST_REL } from "./lib/starter-novel.js";

const argv = process.argv.slice(2);
if (argv.includes("--help") || argv.includes("-h")) {
  console.log("Usage: build-starter-novel.ts [--dry-run] [--help]");
  console.log("  --dry-run  Report the targets and byte counts without writing.");
  process.exit(0);
}
const unknown = argv.filter((a) => a !== "--dry-run");
if (unknown.length > 0) {
  console.error(`Unknown flag: ${unknown[0]}`);
  process.exit(1);
}
const dryRun = argv.includes("--dry-run");

const serverDir = join(import.meta.dirname, "..");
const artifactTarget = join(serverDir, ARTIFACT_REL);
const manifestTarget = join(serverDir, MANIFEST_REL);

let artifact: string;
let manifest: string;
try {
  artifact = buildStarterArtifact(serverDir);
  manifest = buildStarterManifest(serverDir);
} catch (e) {
  console.error(`Emit failed: ${(e as Error).message}`);
  process.exit(1);
}

if (dryRun) {
  console.log(`[dry-run] would write ${artifactTarget} (${Buffer.byteLength(artifact)} bytes)`);
  console.log(`[dry-run] would write ${manifestTarget} (${Buffer.byteLength(manifest)} bytes)`);
  process.exit(0);
}

mkdirSync(join(serverDir, "content"), { recursive: true });
writeFileSync(artifactTarget, artifact);
writeFileSync(manifestTarget, manifest);
console.log(`Wrote ${artifactTarget} (${Buffer.byteLength(artifact)} bytes)`);
console.log(`Wrote ${manifestTarget} (${Buffer.byteLength(manifest)} bytes)`);
process.exit(0);
