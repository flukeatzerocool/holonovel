#!/usr/bin/env npx tsx
/**
 * test-roadmap-export.ts — self-tests for the shared parser and JSON export.
 * [gate]
 *
 * Guards the boundary rule (`splitRoadmap`), the gate view (`gateSections`),
 * the export view (`parseRoadmap`), the byte-stable CLI, and hash sensitivity.
 * The exact section count is asserted on a fixture; the live ROADMAP.md is
 * checked for gate/export parity and a parser-derived count, so adding a
 * roadmap section does not break this gate.
 *
 * Usage: npx tsx scripts/test-roadmap-export.ts
 * Exit codes: 0 = pass, 1 = assertion failure, 2 = fatal.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gateSections, parseRoadmap, splitRoadmap } from "./lib/roadmap.js";

const ROOT = join(import.meta.dirname, "..");
const FIXTURE = `# Fixture

<!-- above the first section -->

## Alpha (P1)

- one
  continued

**Trigger:** starts now
continues here.

## Beta

- two

### Subheading

- ignored after subheading

<!-- an in-section comment -->

\`\`\`
## not a section
- fenced bullet
\`\`\`

**Trigger:** beta closes

## Non-goals

Pointer to DECISIONS.md.
`;

let passed = 0;
let failed = 0;

function check(ok: boolean, label: string): void {
  if (ok) {
    passed += 1;
    console.log(`  PASS ${label}`);
  } else {
    failed += 1;
    console.error(`  FAIL ${label}`);
  }
}

function hashesByTitle(text: string): Map<string, string> {
  return new Map(parseRoadmap(text).sections.map((section) => [section.title, section.sha256]));
}

function main(): void {
  const raw = splitRoadmap(FIXTURE);
  check(raw.length === 3, "splitRoadmap counts three ## sections");
  check(raw[0]?.title === "Alpha (P1)", "splitRoadmap keeps the full heading");

  const parsed = parseRoadmap(FIXTURE);
  check(parsed.sections.length === 2, "parseRoadmap excludes Non-goals from sections");
  check(parsed.nonGoals?.title === "Non-goals", "parseRoadmap returns Non-goals out of band");

  const alpha = parsed.sections[0];
  const beta = parsed.sections[1];
  check(alpha?.key === "Alpha", "the key drops the priority suffix");
  check(alpha?.priority === "P1" && alpha.prioritySource === "suffix", "a suffix sets priority/source");
  check(beta?.priority === "P2" && beta.prioritySource === "default", "an unmarked section defaults to P2");
  check(
    alpha?.trigger === "starts now continues here.",
    "the trigger folds continuation lines at column zero",
  );
  check(beta?.trigger === "beta closes", "the trigger survives a subheading below it");
  check(alpha?.bullets.length === 1 && alpha.bullets[0]?.includes("continued"), "bullet continuations fold in");
  check(beta?.bullets.length === 1 && beta.bullets[0] === "- two", "a ### stops the gate bullet scan");

  const gate = gateSections(FIXTURE);
  check(gate[0]?.sha256 === alpha?.sha256, "gate and export share the raw hash");
  check(gate[2]?.sha256 === parsed.nonGoals?.sha256, "Non-goals carries a hash too");

  const base = hashesByTitle(FIXTURE);
  const mutations: Array<[string, string, string]> = [
    ["date", "Alpha (P1)", "Alpha 2026-11-28 (P1)"],
    ["body", "- two", "- two changed"],
    ["subheading", "### Subheading", "### Subheading changed"],
    ["comment", "<!-- an in-section comment -->", "<!-- a changed comment -->"],
    ["fence", "## not a section", "## still not a section"],
  ];
  for (const [label, from, to] of mutations) {
    const mutated = FIXTURE.replace(from, to);
    const next = hashesByTitle(mutated);
    check(
      [...base].some(([title, hash]) => next.get(title) !== hash),
      `a ${label} edit changes the hash`,
    );
  }
  const above = hashesByTitle(`<!-- a new comment above -->\n${FIXTURE}`);
  check(
    [...base].every(([title, hash]) => above.get(title) === hash),
    "a comment above the first section does not change a hash",
  );

  const live = readFileSync(join(ROOT, "ROADMAP.md"), "utf8");
  const liveParsed = parseRoadmap(live);
  const liveGate = gateSections(live);
  const liveSet = new Set(
    [...liveParsed.sections, ...(liveParsed.nonGoals ? [liveParsed.nonGoals] : [])].map(
      (section) => `${section.line}\t${section.title}\t${section.sha256}`,
    ),
  );
  const gateSet = new Set(liveGate.map((section) => `${section.line}\t${section.title}\t${section.sha256}`));
  check(
    liveSet.size === gateSet.size && [...liveSet].every((key) => gateSet.has(key)),
    "gate/export parity on the live ROADMAP.md",
  );
  // An empty roadmap is valid: nothing is scheduled. What must hold is that
  // every section the parser does find carries a key and a raw hash.
  check(
    liveParsed.sections.every(
      (section) => section.key !== "" && /^[0-9a-f]{64}$/.test(section.sha256),
    ),
    "every live export section carries a key and hash (count is parser-derived)",
  );

  const cli = ["tsx", "scripts/roadmap-export.ts"];
  const run = (): string =>
    execFileSync("npx", cli, { cwd: ROOT, encoding: "utf8", maxBuffer: 8 * 1024 * 1024 });
  const first = run();
  const second = run();
  check(first === second, "two CLI runs are byte-identical");
  check(first === `${JSON.stringify(JSON.parse(first), null, 2)}\n`, "output is the canonical 2-space JSON");

  const dir = mkdtempSync(join(tmpdir(), "roadmap-export-"));
  try {
    const out = join(dir, "nested", "roadmap.json");
    execFileSync("npx", [...cli, "--out", out], { cwd: ROOT, encoding: "utf8" });
    check(readFileSync(out, "utf8") === first, "--out writes the same bytes as stdout");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }

  const help = spawnSync("npx", [...cli, "--help"], { cwd: ROOT, encoding: "utf8" });
  check(help.status === 0, "--help exits 0");
  const unknown = spawnSync("npx", [...cli, "--nope"], { cwd: ROOT, encoding: "utf8" });
  check(unknown.status === 1, "an unknown flag exits 1");
}

try {
  main();
} catch (error) {
  console.error(`  FATAL ${(error as Error).message}`);
  process.exit(2);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
