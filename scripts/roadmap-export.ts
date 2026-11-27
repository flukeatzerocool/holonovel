#!/usr/bin/env npx tsx
/**
 * roadmap-export.ts — emit ROADMAP.md as schema-1 JSON. [build tool]
 *
 * Purpose: one stable JSON view of the scheduled roadmap for the board
 * importer. The section key is the full heading with the trailing priority
 * suffix removed; the hash covers the raw section (comments, fences, and
 * subheadings included), so any in-section edit is visible. Without `--out`
 * the command writes to stdout, which is also its dry run.
 *
 * Usage: npx tsx scripts/roadmap-export.ts [--out <path>] [--help]
 * Exit codes: 0 = pass, 1 = usage or write failure, 2 = fatal read failure.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { handleHelp, rejectUnknown } from "./lib/args.js";
import { parseRoadmap } from "./lib/roadmap.js";

const ROOT = join(import.meta.dirname, "..");
const ROADMAP = join(ROOT, "ROADMAP.md");

const USAGE = `Usage: npx tsx scripts/roadmap-export.ts [--out <path>] [--help]

Emits { schema: 1, sections: [...] } for every ## section except
## Non-goals. stdout is the default; --out creates parent directories and
writes the same bytes.

Exit codes: 0 = pass, 1 = usage or write failure, 2 = fatal read failure.
`;

function main(): void {
  const argv = process.argv.slice(2);
  handleHelp(argv, USAGE);
  rejectUnknown(argv, new Set(["--out", "--help", "-h"]), USAGE, new Set(["--out"]));

  const outIndex = argv.indexOf("--out");
  const out = outIndex === -1 ? null : (argv[outIndex + 1] ?? null);
  if (outIndex !== -1 && (out === null || out.startsWith("--"))) {
    process.stderr.write("roadmap-export: --out needs a path\n");
    process.exit(1);
  }

  let text: string;
  try {
    text = readFileSync(ROADMAP, "utf8");
  } catch (error) {
    process.stderr.write(`roadmap-export: cannot read ${ROADMAP}: ${(error as Error).message}\n`);
    process.exit(2);
    return;
  }

  const { sections } = parseRoadmap(text);
  const value = {
    schema: 1,
    sections: sections.map(({ title, key, priority, prioritySource, trigger, bullets, sha256 }) => ({
      title,
      key,
      priority,
      prioritySource,
      trigger,
      bullets,
      sha256,
    })),
  };
  const bytes = `${JSON.stringify(value, null, 2)}\n`;

  if (out === null) {
    process.stdout.write(bytes);
    return;
  }
  try {
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, bytes, "utf8");
  } catch (error) {
    process.stderr.write(`roadmap-export: cannot write ${out}: ${(error as Error).message}\n`);
    process.exit(1);
  }
}

try {
  main();
} catch (error) {
  process.stderr.write(`roadmap-export: fatal: ${(error as Error).message}\n`);
  process.exit(2);
}
