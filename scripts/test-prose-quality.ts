#!/usr/bin/env npx tsx
/**
 * test-prose-quality.ts — self-tests for the prose-quality gate. [gate]
 *
 * Guards the boilerplate, duplicate-sentence, negative-parallelism, triad,
 * article-opening, room-POV, and promise-recall metrics with a clean fixture
 * and a broken fixture.
 *
 * Usage: npx tsx scripts/test-prose-quality.ts
 * Exit codes: 0 = pass, 1 = assertion failure, 2 = fatal.
 */
import { auditProse } from "./lib/prose-quality.js";

let passed = 0;
let failed = 0;
function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`PASS ${name}`);
  } catch (error) {
    failed++;
    console.error(`FAIL ${name}: ${(error as Error).message}`);
  }
}
function assert(condition: unknown, message: string): void {
  if (!condition) throw new Error(message);
}

function cleanArtifact(): any {
  return {
    world: {
      rooms: {
        a: { name: "A", description: "You stand in a cold room." },
        b: { name: "B", description: "You listen at the stair." },
      },
      things: {
        cup: { name: "Brass Cup", description: "Brass cup, dented." },
        nail: { name: "Iron Nail", description: "Iron nail, bent." },
      },
    },
    npcs: {},
    lore: {},
    secrets: [],
  };
}

test("clean artifact has no findings", () => {
  const report = auditProse(cleanArtifact());
  assert(report.findings.length === 0, `expected 0 findings, got ${JSON.stringify(report.findings)}`);
  assert(report.metrics.boilerplateShare === 0, "no boilerplate");
  assert(report.metrics.secondPersonShare === 1, "both rooms are second person");
});

test("broken artifact reports every guarded class", () => {
  const artifact = cleanArtifact();
  artifact.world.rooms.a = { name: "A", description: "The hall promises a curtain." };
  artifact.world.rooms.b = { name: "B", description: "The wall is not stone; it is a patience." };
  artifact.world.rooms.c = { name: "C", description: "The table is wood, iron, and bone." };
  artifact.world.things = {
    one: { name: "One", description: "A candle, its flame small and steady in the draft.", location: "A" },
    two: { name: "Two", description: "A candle, its flame small and steady in the draft.", location: "A" },
    three: { name: "Three", description: "A candle, its flame small and steady in the draft.", location: "B" },
    four: { name: "Four", description: "A candle, its flame small and steady in the draft.", location: "C" },
  };
  const report = auditProse(artifact);
  const codes = new Set(report.findings.map((finding) => finding.code));
  for (const code of [
    "boilerplate-share",
    "negative-parallelism",
    "triad-density",
    "article-openings",
    "room-pov",
    "promise-miss",
    "promise-recall",
  ]) {
    assert(codes.has(code), `missing finding code '${code}'; got ${[...codes].join(", ")}`);
  }
  assert(report.metrics.promiseMisses >= 1, "the curtain is unmodeled");
  assert(report.metrics.boilerplateObjects === 4, "four boilerplate objects");
});

test("authored prose count excludes boilerplate things", () => {
  const artifact = cleanArtifact();
  artifact.world.things.cup = { name: "Brass Cup", description: "A candle, its flame small and steady in the draft.", location: "A" };
  artifact.world.things.nail = { name: "Iron Nail", description: "A candle, its flame small and steady in the draft.", location: "A" };
  artifact.world.things.one = { name: "One", description: "A candle, its flame small and steady in the draft.", location: "A" };
  const report = auditProse(artifact);
  assert(report.metrics.boilerplateObjects === 3, "three boilerplate objects");
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
