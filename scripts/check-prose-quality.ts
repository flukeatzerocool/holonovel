#!/usr/bin/env npx tsx
/**
 * check-prose-quality.ts — gate: the packaged starter Novel's prose metrics
 * and promise recall. [gate]
 *
 * Reads `holonovel/content/torre-nosferatu.json` and the reviewed baseline
 * `spec/audit/prose-quality-baseline.json`. Exact baseline matches are
 * suppressed; any new finding fails. `--write-baseline` regenerates the
 * reviewed baseline from the current artifact.
 *
 * Usage: npx tsx scripts/check-prose-quality.ts [--json|--write-baseline] [--help]
 * Exit codes: 0 = pass, 1 = new finding, 2 = fatal.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { handleHelp, parseFlag, rejectUnknown } from "./lib/args.js";
import { auditProse, THRESHOLDS, type ProseFinding } from "./lib/prose-quality.js";

const ROOT = join(import.meta.dirname, "..");
const ARTIFACT = join(ROOT, "holonovel", "content", "torre-nosferatu.json");
const BASELINE = join(ROOT, "spec", "audit", "prose-quality-baseline.json");
const USAGE = `check-prose-quality — starter Novel prose and promise gate

Usage:
  npx tsx scripts/check-prose-quality.ts [--json] [--write-baseline] [--help]

Without a baseline every finding is new. With a reviewed baseline, exact
matches are suppressed and only new findings fail.

Exit codes: 0 = pass; 1 = new finding; 2 = fatal.
`;

const argv = process.argv.slice(2);
handleHelp(argv, USAGE);
rejectUnknown(argv, new Set(["--json", "--write-baseline"]), USAGE);
const json = parseFlag(argv, "--json");
const writeBaseline = parseFlag(argv, "--write-baseline");

function key(finding: ProseFinding): string {
  return `${finding.code}\u0000${finding.path}\u0000${finding.message}`;
}

try {
  const artifact = JSON.parse(readFileSync(ARTIFACT, "utf-8"));
  const report = auditProse(artifact);

  if (writeBaseline) {
    mkdirSync(join(ROOT, "spec", "audit"), { recursive: true });
    const baseline = {
      version: 1,
      thresholds: THRESHOLDS,
      findings: [...report.findings].sort((a, b) => key(a).localeCompare(key(b))),
    };
    writeFileSync(BASELINE, `${JSON.stringify(baseline, null, 2)}\n`);
    console.log(`prose-quality: wrote ${baseline.findings.length} finding(s) to ${BASELINE}`);
    process.exit(0);
  }

  const baselined = new Set<string>();
  if (existsSync(BASELINE)) {
    const baseline = JSON.parse(readFileSync(BASELINE, "utf-8")) as { findings?: ProseFinding[] };
    for (const finding of baseline.findings ?? []) baselined.add(key(finding));
  }
  const fresh = report.findings.filter((finding) => !baselined.has(key(finding)));

  if (json) {
    process.stdout.write(`${JSON.stringify({ metrics: report.metrics, findings: report.findings, new_findings: fresh }, null, 2)}\n`);
  } else {
    console.log(
      `prose-quality: ${report.metrics.rooms} rooms, ${report.metrics.things} things, ` +
        `${report.metrics.proseWords} authored words, boilerplate ${(report.metrics.boilerplateShare * 100).toFixed(1)}%, ` +
        `duplicates ${(report.metrics.duplicateShare * 100).toFixed(1)}%, negative ${report.metrics.negativePer1k.toFixed(1)}/1k, ` +
        `triads ${report.metrics.triadsPer1k.toFixed(1)}/1k, article openings ${(report.metrics.articleOpeningShare * 100).toFixed(1)}%, ` +
        `second person ${report.metrics.secondPersonRooms}/${report.metrics.rooms}, promise recall ${(report.metrics.promiseRecall * 100).toFixed(1)}%`,
    );
    for (const finding of fresh) console.log(`  [${finding.code}] ${finding.path}: ${finding.message}`);
    if (fresh.length === 0) console.log("  no new findings");
  }
  process.exit(fresh.length === 0 ? 0 : 1);
} catch (error) {
  console.error(`prose-quality: ${(error as Error).message}`);
  process.exit(2);
}
