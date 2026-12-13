#!/usr/bin/env npx tsx
/**
 * test-content-integrity.ts — self-tests for the content-integrity gate. [gate]
 *
 * Guards each finding class with a fixture: NPC/faction/story places, thing
 * locations, describe overwrites, full increment clocks, candle state, dead and
 * misdescribed keys, promised containers, and hazards bound to an inactive
 * clock. A clean fixture must produce no findings.
 *
 * Usage: npx tsx scripts/test-content-integrity.ts
 * Exit codes: 0 = pass, 1 = assertion failure, 2 = fatal.
 */
import { auditContent } from "./lib/content-integrity.js";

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
        "a room": { name: "A Room", description: "A room.", exits: {}, annotations: {} },
      },
      things: {
        "real key": {
          name: "Real Key",
          description: "An iron key, cold and heavier than its size.",
          location: "A Room",
          locationType: "room",
          kind: "thing",
        },
        door: {
          name: "A Door",
          description: "A door.",
          location: "A Room",
          locationType: "room",
          kind: "door",
          key: "Real Key",
        },
      },
    },
    npcs: { n: { id: "n", name: "N", location: "A Room" } },
    factions: [],
    story_beats: [],
    countdowns: {
      "The Candle": { name: "The Candle", direction: "decrement", ticks: 21, total: 42 },
    },
  };
}

test("clean artifact has no findings", () => {
  const report = auditContent(cleanArtifact());
  assert(report.findings.length === 0, `expected 0 findings, got ${report.findings.length}: ${JSON.stringify(report.findings)}`);
});

test("broken artifact reports every guarded class", () => {
  const artifact = cleanArtifact();
  artifact.npcs.bad = { id: "bad", name: "Bad", location: "Nowhere" };
  artifact.factions.push({ id: "f", name: "F", territory: ["The Second Floor"] });
  artifact.story_beats.push({ beat: "climax", scene_preview: "The dead lantern waits." });
  artifact.world.things.lost = {
    name: "Lost",
    description: "Lost.",
    location: "Nowhere",
    locationType: "room",
    kind: "thing",
  };
  artifact.countdowns.Dread = {
    name: "Dread",
    direction: "increment",
    ticks: 8,
    total: 8,
    world_effect: { type: "describe", target: "A Room", value: "Weather." },
  };
  artifact.world.things.cold = {
    name: "Cold Candle",
    description: "A candle, its flame small and steady in the draft.",
    location: "A Room",
    locationType: "room",
    kind: "thing",
    lit: false,
  };
  artifact.world.things.painted = {
    name: "Painted Key",
    description: "An iron key, cold and heavier than its size.",
    location: "A Room",
    locationType: "room",
    kind: "thing",
  };
  artifact.world.things.dead = {
    name: "Muster Key",
    description: "An iron key, cold and heavier than its size.",
    location: "A Room",
    locationType: "room",
    kind: "thing",
  };
  artifact.world.things.jar = {
    name: "Key Jar",
    description: "The key jar is glass, sealed with wax, and the key inside is visible.",
    location: "A Room",
    locationType: "room",
    kind: "thing",
    openable: false,
  };
  artifact.world.rooms["a room"].annotations = { trap: { resource: "The Candle", snuff: "Dread" } };

  const codes = new Set(auditContent(artifact).findings.map((finding) => finding.code));
  for (const code of [
    "npc-location",
    "faction-territory",
    "story-beat-stale",
    "thing-location",
    "clock-start",
    "describe-overwrite",
    "candle-state",
    "dead-key",
    "key-state",
    "container-promise",
    "hazard-snuff",
  ]) {
    assert(codes.has(code), `missing finding code '${code}'; got ${[...codes].join(", ")}`);
  }
});

test("a hazard on an active clock has no finding", () => {
  const artifact = cleanArtifact();
  artifact.countdowns.Dread = { name: "Dread", direction: "increment", ticks: 3, total: 9 };
  artifact.world.rooms["a room"].annotations = { trap: { resource: "The Candle", snuff: "Dread" } };
  const report = auditContent(artifact);
  assert(report.findings.length === 0, `expected 0 findings, got ${JSON.stringify(report.findings)}`);
});

test("a missing hazard resource is reported", () => {
  const artifact = cleanArtifact();
  artifact.world.rooms["a room"].annotations = { encounter: { resource: "No Such Clock" } };
  const codes = new Set(auditContent(artifact).findings.map((finding) => finding.code));
  assert(codes.has("hazard-resource"), "missing hazard-resource");
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
