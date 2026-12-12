// starter-novel.ts — shared emit logic for the bundled starter Novel.
//
// buildStarterArtifact reads the pristine source, stamps it with the server's
// authoritative DATA_FORMAT and package version (no `_checksum` — absent is
// valid per state.ts REQ-092), and returns the artifact text with recursively
// sorted keys so emission is byte-deterministic. The build tool and the
// freshness gate both import this so emit and compare stay one implementation.
//
// It also derives the opening workflow snapshot from the source state: a
// workflow cancel (or staleness auto-cancel) restores the authored world and
// active entity instead of a stale, empty snapshot. The derivation is
// deterministic and matches novelToSnapshotJSON (no undo/redo stacks).
//
// The source carries one top-level `starter` metadata block (the declared
// tower configuration). `buildStarterArtifact` deletes it before emission —
// the served Novel never sees it — and `buildStarterManifest` renders it into
// `content/torre-nosferatu.manifest.json` with the counted fields derived from
// the same source read. The build tool writes both; the freshness gate compares
// both.
//
// REQ-566.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DATA_FORMAT } from "../../src/generated/contract-fingerprints.js";

export const STARTER_SLUG = "torre-nosferatu";
export const SOURCE_REL = join("content", `${STARTER_SLUG}.source.json`);
export const ARTIFACT_REL = join("content", `${STARTER_SLUG}.json`);
export const MANIFEST_REL = join("content", `${STARTER_SLUG}.manifest.json`);

/** The probe nouns a room-owned object may be named for. */
export const PROBE_NAMED_NOUNS = ["portrait", "mirror", "candle", "table", "stair", "key"] as const;

export interface StarterFloor {
  name: string;
  key: string;
  door: string;
  door_direction: "down" | "out";
  stair: string;
  landing: string;
  main: string;
  hazard: string | null;
  key_room: string;
  wax_room: string;
  wax: string;
  page_room: string;
  matches?: { room: string; thing: string };
}

export interface StarterBlock {
  places: string[];
  floors: StarterFloor[];
  start: string;
  goal: string;
  antechamber: string;
  balance: { minWax: number; maxWax: number; minMatches: number; maxMatches: number };
  probe_nouns: string[];
  probe_sample: string[];
  opening_option: string;
  match_rooms: Array<{ floor: string; room: string; thing: string }>;
  match_things: string[];
  extra_pages: string[];
}

interface ManifestRoom {
  name: string;
  things: number;
  probe_named: number;
}

export interface StarterManifest {
  schema: number;
  slug: string;
  counts: {
    rooms: number;
    things: number;
    npcs: number;
    lore: number;
    secrets: number;
    countdowns: number;
    pages: number;
    relationships: number;
    candle: { start: number; total: number; bundle_increment: number };
  };
  hazards: { total: number; encounter: number; trap: number; faces: number };
  rooms: ManifestRoom[];
  starter: StarterBlock;
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      out[key] = sortKeys((value as Record<string, unknown>)[key]);
    }
    return out;
  }
  return value;
}

function readSource(serverDir: string): Record<string, any> {
  return JSON.parse(readFileSync(join(serverDir, SOURCE_REL), "utf-8")) as Record<string, any>;
}

export function serverVersion(serverDir: string): string {
  return JSON.parse(readFileSync(join(serverDir, "package.json"), "utf-8")).version;
}

export function readStarterBlock(serverDir: string): StarterBlock {
  const starter = readSource(serverDir).starter as StarterBlock | undefined;
  if (!starter) {
    throw new Error(`source is missing the top-level 'starter' block: ${SOURCE_REL}`);
  }
  return starter;
}

function deriveOpeningSnapshot(source: Record<string, unknown>): void {
  const pending = source.pending_workflow as { snapshot?: { state?: unknown } } | undefined;
  const snapshot = pending?.snapshot;
  if (!snapshot) return;
  const state = JSON.parse(JSON.stringify(source)) as Record<string, unknown>;
  delete state._checksum;
  delete state.data_format;
  delete state.spec_version;
  delete state.undo_stacks;
  delete state.redo_stacks;
  delete state.starter;
  state.pending_workflow = null;
  snapshot.state = state;
}

export function buildStarterArtifact(serverDir: string): string {
  const source = readSource(serverDir);
  delete source._checksum;
  // The declared tower block is manifest input, never served state.
  delete source.starter;
  deriveOpeningSnapshot(source);
  source.data_format = DATA_FORMAT;
  source.spec_version = serverVersion(serverDir);
  return JSON.stringify(sortKeys(source), null, 2) + "\n";
}

function countProbeNamed(things: Record<string, any>[]): number {
  return things.filter((thing) => {
    const name = String(thing?.name ?? "").toLowerCase();
    return PROBE_NAMED_NOUNS.some((noun) => name.includes(noun));
  }).length;
}

function deriveCandle(source: Record<string, any>): StarterManifest["counts"]["candle"] {
  const entries = Object.entries(source.countdowns ?? {}) as Array<[string, any]>;
  const candle = entries.find(([key, cd]) => key === "The Candle" || cd?.name === "The Candle")?.[1];
  if (!candle) throw new Error("source has no 'The Candle' countdown");
  return {
    start: Number(candle.ticks ?? 0),
    total: Number(candle.total ?? 0),
    bundle_increment: Number(candle.survival?.bundle_increment ?? 0),
  };
}

function deriveHazards(rooms: Record<string, any>[]): StarterManifest["hazards"] {
  const trapRooms = rooms.filter((room) => room?.annotations?.trap);
  const encounterRooms = rooms.filter((room) => room?.annotations?.encounter);
  const faces = new Set<number>();
  for (const room of trapRooms) faces.add(Number(room.annotations.trap.faces));
  if (faces.size > 1) {
    throw new Error(`trap annotations disagree on faces: ${[...faces].sort((a, b) => a - b).join(", ")}`);
  }
  return {
    total: trapRooms.length + encounterRooms.length,
    encounter: encounterRooms.length,
    trap: trapRooms.length,
    faces: faces.size === 1 ? [...faces][0]! : 0,
  };
}

function deriveRooms(source: Record<string, any>): ManifestRoom[] {
  const things = Object.values(source.world?.things ?? {}) as Record<string, any>[];
  const carried = new Set<string>();
  for (const entity of Object.values(source.entities ?? {}) as Record<string, any>[]) {
    for (const item of entity?.inventory ?? []) {
      const name = typeof item === "string" ? item : String(item?.name ?? "");
      if (name) carried.add(name.toLowerCase());
    }
  }
  return (Object.values(source.world?.rooms ?? {}) as Record<string, any>[])
    .map((room) => {
      const name = String(room?.name ?? "");
      const located = things.filter((thing) => {
        if (String(thing?.location ?? "") !== name) return false;
        if (thing?.annotations?.kit || thing?.annotations?.carried) return false;
        const key = String(thing?.name ?? "").toLowerCase();
        return !carried.has(key);
      });
      return { name, things: located.length, probe_named: countProbeNamed(located) };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function buildStarterManifest(serverDir: string): string {
  const source = readSource(serverDir);
  const starter = source.starter as StarterBlock | undefined;
  if (!starter) {
    throw new Error(`source is missing the top-level 'starter' block: ${SOURCE_REL}`);
  }
  const things = Object.values(source.world?.things ?? {}) as Record<string, any>[];
  const rooms = Object.values(source.world?.rooms ?? {}) as Record<string, any>[];

  const manifest: StarterManifest = {
    schema: 1,
    slug: String(source.slug ?? STARTER_SLUG),
    counts: {
      rooms: rooms.length,
      things: things.length,
      npcs: Object.keys(source.npcs ?? {}).length,
      lore: Object.keys(source.lore ?? {}).length,
      secrets: (source.secrets ?? []).length,
      countdowns: Object.keys(source.countdowns ?? {}).length,
      pages: things.filter((thing) => /^Page — /.test(String(thing?.name ?? ""))).length,
      relationships: (source.relationships ?? []).length,
      candle: deriveCandle(source),
    },
    hazards: deriveHazards(rooms),
    rooms: deriveRooms(source),
    starter,
  };
  return JSON.stringify(sortKeys(manifest), null, 2) + "\n";
}

// Freshness comparison drops `spec_version` (advances every CalVer release) and
// `_checksum` (absent by construction); everything else, including DATA_FORMAT,
// must match.
export function canonicalStarter(artifactText: string): string {
  const data = JSON.parse(artifactText) as Record<string, unknown>;
  delete data.spec_version;
  delete data._checksum;
  return JSON.stringify(sortKeys(data), null, 2) + "\n";
}
