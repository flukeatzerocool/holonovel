#!/usr/bin/env npx tsx
/**
 * check-req-index.ts — verify or regenerate the DECISIONS.md requirement index.
 * [gate; build tool]
 *
 * Builds the §9 item (3) index from the assembled spec: one row per Appendix E
 * requirement, in appendix order, with that requirement's own `_Check:`
 * citation as evidence. `--check` (default) fails on drift, a missing or
 * half-present marker pair, an id-set divergence, or an unresolvable test id.
 * `--write` validates first, then replaces the marker-to-marker span.
 *
 * Implements T29's row and test-resolution clauses (spec/appendices-reference.md
 * T29; spec §9 item 3, spec/06-artifacts.md). T29's waived-test cross-reference
 * belongs to H6 and is not performed here.
 *
 * Usage: npx tsx scripts/check-req-index.ts [--check | --write]
 * Exit codes: 0 = current / written, 1 = drift, finding, or missing input,
 *             2 = unexpected exception.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { handleHelp, parseFlag, rejectUnknown } from "./lib/args.js";
import {
  MIN_ROWS,
  ReqIndexDataError,
  buildReqIndex,
  markerFinding,
  renderReqIndexRegion,
  replaceReqIndexRegion,
} from "./lib/req-index.js";

const root = join(import.meta.dirname, "..");
const SPEC = join(root, "holonovel.md");
const DECISIONS = join(root, "holonovel", "DECISIONS.md");

const USAGE = `Usage: npx tsx scripts/check-req-index.ts [--check | --write]

  --check      Verify the index is current (default). Exit 1 on drift.
  --write      Regenerate the marker-to-marker span, after validating.
  --help, -h   Show this message.

Exit codes: 0 = current / written, 1 = drift, finding, or missing input,
            2 = unexpected exception.
`;

function readInput(path: string): string {
  if (!existsSync(path)) {
    console.error(`missing input: ${path}`);
    process.exit(1);
  }
  try {
    return readFileSync(path, "utf-8");
  } catch {
    console.error(`missing input: ${path}`);
    process.exit(1);
  }
}

function main(): void {
  handleHelp(process.argv, USAGE);
  rejectUnknown(process.argv, new Set(["--check", "--write", "--help", "-h"]), USAGE);
  const write = parseFlag(process.argv, "--write");

  const spec = readInput(SPEC);
  const doc = readInput(DECISIONS);

  let expected: string;
  try {
    const { rows, findings } = buildReqIndex(spec);
    if (findings.length > 0) {
      for (const finding of findings) console.error(`  ${finding}`);
      console.error(`${findings.length} req-index finding(s)`);
      process.exit(1);
    }
    if (rows.length < MIN_ROWS) {
      console.error(`Appendix E row count ${rows.length} is below MIN_ROWS ${MIN_ROWS}`);
      process.exit(1);
    }

    const problem = markerFinding(doc);
    if (problem) {
      console.error(problem.message);
      console.error(problem.action);
      process.exit(1);
    }

    expected = replaceReqIndexRegion(doc, renderReqIndexRegion(rows));

    if (write) {
      if (expected !== doc) writeFileSync(DECISIONS, expected);
      console.log(`req-index: wrote ${rows.length} rows`);
      return;
    }

    if (expected !== doc) {
      const actualLines = doc.split("\n");
      const expectedLines = expected.split("\n");
      let i = 0;
      while (i < actualLines.length && i < expectedLines.length && actualLines[i] === expectedLines[i]) i++;
      console.error(`req-index drift at line ${i + 1}:`);
      console.error(`  expected: ${expectedLines[i] ?? "(end of file)"}`);
      console.error(`  actual:   ${actualLines[i] ?? "(end of file)"}`);
      console.error("npm run check-req-index -- --write");
      process.exit(1);
    }

    console.log(`req-index: ${rows.length} rows current`);
  } catch (error) {
    if (error instanceof ReqIndexDataError) {
      console.error(error.message);
      process.exit(1);
    }
    console.error(error);
    process.exit(2);
  }
}

main();
