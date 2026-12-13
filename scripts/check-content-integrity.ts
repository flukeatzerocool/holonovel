#!/usr/bin/env npx tsx
/**
 * check-content-integrity.ts — gate: the packaged starter Novel's references,
 * clocks, hazards, and state agree. [gate]
 *
 * Checks the emitted artifact (`holonovel/content/torre-nosferatu.json`):
 * NPC and faction places resolve to rooms; story beats carry no stale place
 * phrases; thing locations resolve; countdown world effects target existing
 * rooms/things and never overwrite an authored room description; increment
 * clocks do not start full; candle state matches the description; every key
 * opens a door; a promised container is openable; every hazard is bound to an
 * active resource and an active snuff clock.
 *
 * Usage: npx tsx scripts/check-content-integrity.ts [--json] [--help]
 * Exit codes: 0 = pass, 1 = finding, 2 = fatal.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { handleHelp, parseFlag, rejectUnknown } from "./lib/args.js";
import { auditContent } from "./lib/content-integrity.js";

const ROOT = join(import.meta.dirname, "..");
const ARTIFACT = join(ROOT, "holonovel", "content", "torre-nosferatu.json");
const USAGE = `check-content-integrity — starter Novel reference and state gate

Usage:
  npx tsx scripts/check-content-integrity.ts [--json] [--help]

Exit codes: 0 = pass; 1 = finding; 2 = fatal.
`;

const argv = process.argv.slice(2);
handleHelp(argv, USAGE);
rejectUnknown(argv, new Set(["--json"]), USAGE);
const json = parseFlag(argv, "--json");

try {
  const artifact = JSON.parse(readFileSync(ARTIFACT, "utf-8"));
  const report = auditContent(artifact);
  if (json) {
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  } else {
    console.log(
      `content-integrity: ${report.findings.length} finding(s) across ${report.checked.rooms} rooms, ` +
        `${report.checked.things} things, ${report.checked.npcs} NPCs, ${report.checked.countdowns} countdowns`,
    );
    for (const finding of report.findings) {
      console.log(`  [${finding.code}] ${finding.path}: ${finding.message}`);
    }
  }
  process.exit(report.findings.length === 0 ? 0 : 1);
} catch (error) {
  console.error(`content-integrity: ${(error as Error).message}`);
  process.exit(2);
}
