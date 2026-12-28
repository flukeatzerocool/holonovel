// State Manager — Novels, Roster, NPCs, World Model, Snapshots, Audit, Badge Gating, Persistence
// REQ-040, REQ-041, REQ-043, REQ-055, REQ-065, REQ-073, REQ-074, REQ-075,
// REQ-076, REQ-077, REQ-079, REQ-081, REQ-082, REQ-083, REQ-084,
// REQ-088, REQ-089, REQ-090, REQ-091, REQ-092, REQ-093, REQ-095, REQ-096,
// REQ-097, REQ-116, REQ-195, REQ-198, REQ-199, REQ-218, REQ-219,
// REQ-232, REQ-233, REQ-234, REQ-236, REQ-238, REQ-239, REQ-240,
// REQ-241, REQ-242, REQ-246, REQ-256, REQ-257, REQ-258, REQ-285, REQ-289,
// REQ-335, REQ-336, REQ-337, REQ-338, REQ-339, REQ-340, REQ-341, REQ-342,
// REQ-343, REQ-344, REQ-345, REQ-347, REQ-348, REQ-349, REQ-350, REQ-351,
// REQ-352, REQ-353, REQ-355, REQ-356, REQ-357, REQ-358, REQ-359, REQ-360,
// REQ-361, REQ-362, REQ-363, REQ-364, REQ-365, REQ-366

import * as fs from "fs";
import * as path from "path";
import * as crypto from "crypto";
import * as zlib from "zlib";
import { createRng } from "./rng.js";
import { configBool, configEnum } from "./config.js";
import { snapshotDepth } from "./limits.js";
import { DATA_FORMAT } from "../generated/contract-fingerprints.js";
import { decodeCheckpointsForLoad, encodeCheckpointsForDisk } from "./checkpoint-encoding.js";
import { stateHash, STATE_HASH_PROJECTION_VERSION } from "./state-hash.js";
import { WorldModel, createEmptyWorldModel, NovelClock, defaultClock, clockFromJSON, deriveClock } from "../world/model.js";
import { normalizePerceptionRecord } from "./perception.js";
import { normalizeSubjectiveRecord, normalizeReinforcementEntry } from "./subjective.js";
import { normalizeIdentityMap } from "./identity.js";
import { bumpCounter } from "./counters.js";
import { deriveArcTier, deriveCampaignTier } from "./memory.js";
import { deriveSlug, fitSlug } from "./slug.js";
import { auditNotation } from "./lonelog.js";
import { hydrateSynthesisManifest, isEmptySynthesisStore } from "./synthesis.js";
import type { RulesetCreationWorkflowState } from "../rulesets.js";

const SPEC_VERSION: string = JSON.parse(
  fs.readFileSync(new URL("../../package.json", import.meta.url), "utf-8")
).version;

// REQ-423 — reserved envelope key carrying the data-format fingerprint and spec
// version on flat-map artifacts (roster, codex, server notes). Double-underscore
// prefix avoids collision with operator-authored keys.
const META_KEY = "__holonovel_meta";

// REQ-092e — on-disk Novel schema version. Version 1 predates the embedded
// `audit_log` (entries lived in `<slug>.audit.jsonl`); version 2 is the
// single-file shape; version 3 kept raw checkpoint objects; version 4 stores
// each checkpoint state as gzip-base64 with `state_encoding` (REQ-241d) while
// still accepting version-3 raw checkpoints. Bump this when the persisted
// schema changes incompatibly and add the matching migration branch.
export const NOVEL_FORMAT_VERSION = 4;

// REQ-092g/REQ-092e — a stored version newer than the host's is read-only
// (`[format-future]`). Exported so compatibility harnesses can assert the
// prior-host refusal predicate without version arithmetic drift.
export function isFutureFormatVersion(stored: number, host: number = NOVEL_FORMAT_VERSION): boolean {
  return stored > host;
}

/** REQ-092g — sibling backup files matching the save primary's backup pattern. */
function backupSiblingNames(filePath: string): string[] {
  const dir = path.dirname(filePath);
  const base = path.basename(filePath);
  const escaped = base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`^${escaped}(\\.bak(\\.\\d+|-\\d+)?)$`);
  try {
    return fs.readdirSync(dir)
      .filter((name) => pattern.test(name))
      .map((name) => path.join(dir, name))
      .sort()
      .map((full) => path.basename(full));
  } catch {
    // A missing/unreadable save directory has no backups to list.
    return [];
  }
}

export function formatFutureRefusal(slug: string, stored: number, filePath: string): string {
  const backups = backupSiblingNames(filePath);
  return `[ERROR] [STATE_CONFLICT] Novel '${slug}' uses on-disk format version ${stored}, newer than the host's ${NOVEL_FORMAT_VERSION}; the Novel is read-only. Save path: ${filePath}\nBackups: ${backups.length > 0 ? backups.join(", ") : "none present"}`;
}

// REQ-651 — the single definition of the automatic-startup-reconciliation
// switch. `off` means no startup write: neither the data-format reconcile nor
// the load-time Novel format migration may rewrite a persisted artifact.
export function autoMigrateEnabled(): boolean {
  return configBool("TTRPG_AUTO_MIGRATE", true);
}

// REQ-065a — the server build fingerprint: the fields persisted alongside Novel
// state so a restart can compare the stored build against the current one.
export interface BuildFingerprint {
  specVersion: string;
  specRepoUrl: string;
  specHash: string;
  sourceHash: string;
  rulesetHash: string;
  holonovelVersion: string;
  buildTimestamp: string;
  lastSpecReview?: string;
  lastPatternBuffer?: string;
}

function computeSourceHash(): string {
  try {
    const srcDir = new URL("../../src", import.meta.url).pathname;
    const h = crypto.createHash("sha256");
    const entries = fs.readdirSync(srcDir, { recursive: true }).sort();
    for (const entry of entries) {
      const p = path.join(srcDir, entry as string);
      try {
        if (fs.statSync(p).isFile()) {
          h.update(entry as string);
          h.update(fs.readFileSync(p));
        }
      } catch { /* skip */ }
    }
    return h.digest("hex");
  } catch {
    return "unavailable";
  }
}

// ── Types ──────────────────────────────────────────────────────────

export type Badge = "player" | "game_master" | "observer" | "none";

// REQ-092 — shared checksum predicate: absent on legacy writes, otherwise the
// SHA-256 of the payload excluding the checksum field.
export function novelChecksumValid(data: any): boolean {
  if (!data?._checksum) return true;
  const payload = { ...data };
  delete (payload as any)._checksum;
  const computed = crypto.createHash("sha256").update(JSON.stringify(payload)).digest("hex");
  return computed === data._checksum;
}

export function normalizeBadge(raw: unknown): Badge {
  if (raw === "player" || raw === "game_master" || raw === "observer") return raw;
  return "none"; // null, undefined, "none", and unknown values resolve to the Editor badge
}

export function normalizePlayerSignals(raw: any): Record<string, PlayerSignalEntry> {
  const out: Record<string, PlayerSignalEntry> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string") { out[key] = { value }; continue; }
    if (value && typeof value === "object") {
      const entry: PlayerSignalEntry = { value: String((value as any).value ?? "") };
      const counter = (value as any).connection_counter;
      if (typeof counter === "number" && Number.isFinite(counter)) entry.connection_counter = counter;
      const updated = (value as any).last_updated;
      if (typeof updated === "string" && updated) entry.last_updated = updated;
      out[key] = entry;
    }
  }
  return out;
}

export function migrateNovelData(data: any): any {  const out: any = { ...data };
  out.badge = normalizeBadge(data.badge ?? data.hat);
  if (data.player_signals) out.player_signals = normalizePlayerSignals(data.player_signals);
  if (data.lore) {
    out.lore = Object.fromEntries(
      Object.entries(data.lore).map(([k, v]: [string, any]) => [
        k, {
          ...v,
          badge_scope: v.badge_scope ?? v.hat_scope ?? "game_master",
          // REQ-083f — a legacy entry without visibility follows the gm_only
          // rule; known_by starts empty until a reveal records an entity.
          visibility: v.visibility ?? "gm_only",
          known_by: Array.isArray(v.known_by) ? v.known_by : [],
          // REQ-083g/083h — both fields are optional and normalize on read;
          // a removed or empty condition becomes absent, and only an explicit
          // `true` is constant. The save format stays 3 (D6).
          ...(typeof v.condition === "string" && v.condition.trim() ? { condition: v.condition.trim() } : { condition: undefined }),
          constant: v.constant === true,
        },
      ]),
    );
  }
  if (data.secrets) {
    out.secrets = data.secrets.map((s: any) => ({ ...s, badge_scope: s.badge_scope ?? s.hat_scope ?? "game_master" }));
  }
  if (data.notes) {
    out.notes = data.notes.map((n: any) => ({ ...n, badge_scope: n.badge_scope ?? n.hat_scope ?? "game_master" }));
  }
  return out;
}

// ─── REQ-424 / REQ-650 / REQ-651 — persisted-artifact reconciliation ───
// The shipped update command and the startup self-heal share this routine.
// scripts/migrate-user-data.ts is the build-time equivalent; the published
// package cannot import it (build-only files are excluded, REQ-614), so the
// runtime path lives here.
export type PersistedArtifactKind = "novel" | "roster" | "codex" | "server-notes";

export interface PersistedArtifactOutcome {
  kind: PersistedArtifactKind;
  name: string;
  outcome: "current" | "updated" | "planned" | "deferred";
  stored?: string | null;
  reason?: string;
}

interface PersistedArtifact {
  kind: PersistedArtifactKind;
  name: string;
  path: string;
  stored: string | null;
}

const STALE_META_KEY = "__holonovel_meta";
const FLAT_ARTIFACTS: ReadonlyArray<[PersistedArtifactKind, string]> = [
  ["roster", "roster.json"],
  ["codex", "codex.json"],
  ["server-notes", "server-notes.json"],
];

/** REQ-092g — decode gzip magic bytes while preserving the source compression flag. */
export function decodePersistedArtifactBytes(buf: Buffer): { text: string; compressed: boolean } {
  const compressed = buf.length > 1 && buf[0] === 0x1f && buf[1] === 0x8b;
  const text = compressed ? zlib.gunzipSync(buf).toString("utf-8") : buf.toString("utf-8");
  return { text, compressed };
}

/** REQ-092g — encode artifact text, preserving gzip when the source was compressed. */
export function encodePersistedArtifactText(text: string, compressed: boolean): Buffer {
  return compressed ? zlib.gzipSync(Buffer.from(text, "utf-8")) : Buffer.from(text, "utf-8");
}

export function findPersistedArtifacts(dataDir: string): PersistedArtifact[] {
  const artifacts: PersistedArtifact[] = [];
  const novelsDir = path.join(dataDir, "novels");
  if (fs.existsSync(novelsDir)) {
    for (const file of fs.readdirSync(novelsDir)) {
      if (!file.endsWith(".json") || file.includes(".bak")) continue;
      const p = path.join(novelsDir, file);
      try {
        const { text } = decodePersistedArtifactBytes(fs.readFileSync(p));
        const data = JSON.parse(text);
        artifacts.push({ kind: "novel", name: data.slug ?? file.replace(/\.json$/, ""), path: p, stored: data.data_format ?? null });
      } catch {
        // Unparseable artifacts are surfaced by hydration (corruptData), not here.
        artifacts.push({ kind: "novel", name: file.replace(/\.json$/, ""), path: p, stored: null });
      }
    }
  }
  for (const [kind, file] of FLAT_ARTIFACTS) {
    const p = path.join(dataDir, file);
    if (!fs.existsSync(p)) continue;
    try {
      const { text } = decodePersistedArtifactBytes(fs.readFileSync(p));
      const data = JSON.parse(text);
      artifacts.push({ kind, name: file, path: p, stored: data[STALE_META_KEY]?.data_format ?? null });
    } catch {
      artifacts.push({ kind, name: file, path: p, stored: null });
    }
  }
  return artifacts;
}

export type FreeSpaceBytesFn = (path: string, requiredBytes: number) => number | null;

/** Default free-space probe: statfs available bytes, or null when unavailable. */
export function defaultFreeSpaceBytes(path: string): number | null {
  try {
    const stats = fs.statfsSync(path);
    return Number(stats.bavail) * Number(stats.bsize);
  } catch {
    // Unsupported or unreadable filesystem: the caller skips the preflight.
    return null;
  }
}

/**
 * REQ-667 — return the refusal message when available space is below the
 * required bytes; null means proceed (a null probe skips with one warning).
 */
export function preflightFreeSpace(
  freeSpaceBytes: FreeSpaceBytesFn | undefined,
  path: string,
  requiredBytes: number,
  onUnavailable?: () => void,
): string | null {
  const probe = freeSpaceBytes ?? defaultFreeSpaceBytes;
  let available: number | null;
  try {
    available = probe(path, requiredBytes);
  } catch {
    // A failing probe is an unavailable probe; skip with the same warning.
    available = null;
  }
  if (available === null) {
    if (onUnavailable) onUnavailable();
    else process.stderr.write(`[WARNING] free-space preflight skipped at ${path}: available space unavailable\n`);
    return null;
  }
  if (available < requiredBytes) {
    return `[ERROR] [SYSTEM] Insufficient disk space at ${path}: need ${requiredBytes} bytes, available ${available} bytes. Corrective action: free disk space or choose another data/ruleset directory with TTRPG_DATA_DIR or TTRPG_RULESET_DIRS.`;
  }
  return null;
}

function prepareRestampedArtifact(artifact: PersistedArtifact): { text: string; compressed: boolean } {
  const { text: serialized, compressed } = decodePersistedArtifactBytes(fs.readFileSync(artifact.path));
  const raw = JSON.parse(serialized);
  // REQ-065 — apply the current model first; inert fields survive the spread.
  const data = artifact.kind === "novel" ? migrateNovelData(raw) : raw;
  if (artifact.kind === "novel") {
    data.data_format = DATA_FORMAT;
  } else {
    data[STALE_META_KEY] = { ...(data[STALE_META_KEY] ?? {}), data_format: DATA_FORMAT };
  }
  // REQ-092 / REQ-424 — recompute the checksum over the re-stamped payload.
  if (data._checksum !== undefined) {
    const payload = { ...data };
    delete payload._checksum;
    data._checksum = crypto.createHash("sha256").update(JSON.stringify(payload)).digest("hex");
  }
  return { text: JSON.stringify(data, null, 2) + "\n", compressed };
}

function writeRestampedArtifact(artifact: PersistedArtifact, backup: boolean, bytes: Buffer): void {
  if (backup) fs.copyFileSync(artifact.path, `${artifact.path}.bak-${Date.now()}`);
  const tmp = `${artifact.path}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, bytes);
  fs.renameSync(tmp, artifact.path);
}

export function reconcileUserData(
  dataDir: string,
  opts: {
    apply: boolean;
    backup?: boolean;
    freeSpaceBytes?: FreeSpaceBytesFn;
    onSpaceProbeUnavailable?: () => void;
  },
): PersistedArtifactOutcome[] {
  const out: PersistedArtifactOutcome[] = [];
  let defaultWarningEmitted = false;
  const notifyUnavailable = opts.onSpaceProbeUnavailable ?? (() => {
    if (defaultWarningEmitted) return;
    defaultWarningEmitted = true;
    process.stderr.write(`[WARNING] free-space preflight skipped at ${dataDir}: available space unavailable\n`);
  });
  for (const artifact of findPersistedArtifacts(dataDir)) {
    if (artifact.stored === DATA_FORMAT) {
      out.push({ kind: artifact.kind, name: artifact.name, outcome: "current", stored: artifact.stored });
      continue;
    }
    const reason = artifact.stored ? "data-format fingerprint mismatch" : "missing data-format fingerprint";
    if (!opts.apply) {
      out.push({ kind: artifact.kind, name: artifact.name, outcome: "planned", stored: artifact.stored, reason });
      continue;
    }
    try {
      if (artifact.kind === "novel") {
        const { text: serialized } = decodePersistedArtifactBytes(fs.readFileSync(artifact.path));
        const raw = JSON.parse(serialized);
        const storedFormat = typeof raw.novel_format_version === "number" ? raw.novel_format_version : 1;
        if (isFutureFormatVersion(storedFormat)) {
          out.push({
            kind: artifact.kind,
            name: artifact.name,
            outcome: "deferred",
            stored: artifact.stored,
            reason: formatFutureRefusal(String(raw.slug ?? artifact.name), storedFormat, artifact.path),
          });
          continue;
        }
      }
      const prepared = prepareRestampedArtifact(artifact);
      const replacement = encodePersistedArtifactText(prepared.text, prepared.compressed);
      const backupBytes = opts.backup !== false ? fs.statSync(artifact.path).size : 0;
      const requiredBytes = backupBytes + replacement.length;
      const refusal = preflightFreeSpace(opts.freeSpaceBytes, dataDir, requiredBytes, notifyUnavailable);
      if (refusal) {
        out.push({ kind: artifact.kind, name: artifact.name, outcome: "deferred", stored: artifact.stored, reason: refusal });
        continue;
      }
      writeRestampedArtifact(artifact, opts.backup !== false, replacement);
      out.push({ kind: artifact.kind, name: artifact.name, outcome: "updated", stored: artifact.stored, reason });
    } catch (e) {
      out.push({ kind: artifact.kind, name: artifact.name, outcome: "deferred", stored: artifact.stored, reason: `${reason}: ${(e as Error).message}` });
    }
  }
  return out;
}

export interface BackupLocationInventory {
  path: string;
  count: number;
  bytes: number;
  oldest: string | null;
  newest: string | null;
  names: string[];
}

export interface BackupInventory {
  count: number;
  total_bytes: number;
  locations: BackupLocationInventory[];
}

const BACKUP_FILE_PATTERN = /\.(json|json\.gz)(\.bak(\.\d+)?|\.bak-\d+)$/;
const RULESET_BACKUP_DIR_PATTERN = /^rulesets-backup-/;

function recursiveRegularBytes(dir: string): number {
  let total = 0;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    const stat = fs.lstatSync(full);
    if (stat.isSymbolicLink()) continue;
    if (stat.isDirectory()) total += recursiveRegularBytes(full);
    else if (stat.isFile()) total += stat.size;
  }
  return total;
}

/** REQ-667 — four-location backup inventory for spec_health.data_health. */
export function backupInventory(dataDir: string, rulesetDirsEnv = process.env.TTRPG_RULESET_DIRS): BackupInventory {
  const rulesetDir = (rulesetDirsEnv ?? "").trim() || path.join(dataDir, "rulesets");
  const locationPaths = [
    path.join(dataDir, "novels"),
    dataDir,
    rulesetDir,
    path.join(dataDir, "inbox"),
  ];
  const locations: BackupLocationInventory[] = [];
  for (let index = 0; index < locationPaths.length; index++) {
    const locationPath = locationPaths[index]!;
    const location: BackupLocationInventory = {
      path: locationPath,
      count: 0,
      bytes: 0,
      oldest: null,
      newest: null,
      names: [],
    };
    if (fs.existsSync(locationPath)) {
      for (const name of fs.readdirSync(locationPath)) {
        const full = path.join(locationPath, name);
        let stat: fs.Stats;
        try {
          stat = fs.lstatSync(full);
        } catch {
          continue;
        }
        if (stat.isSymbolicLink()) continue;
        if (stat.isFile() && BACKUP_FILE_PATTERN.test(name)) {
          location.count += 1;
          location.bytes += stat.size;
          location.names.push(name);
          const stamp = new Date(stat.mtimeMs).toISOString();
          if (location.oldest === null || stamp < location.oldest) location.oldest = stamp;
          if (location.newest === null || stamp > location.newest) location.newest = stamp;
        } else if (index === 2 && stat.isDirectory() && RULESET_BACKUP_DIR_PATTERN.test(name)) {
          location.count += 1;
          location.bytes += recursiveRegularBytes(full);
          location.names.push(name);
          const stamp = new Date(stat.mtimeMs).toISOString();
          if (location.oldest === null || stamp < location.oldest) location.oldest = stamp;
          if (location.newest === null || stamp > location.newest) location.newest = stamp;
        }
      }
    }
    location.names.sort();
    if (location.names.length > 10) location.names = location.names.slice(0, 10);
    locations.push(location);
  }
  return {
    count: locations.reduce((sum, location) => sum + location.count, 0),
    total_bytes: locations.reduce((sum, location) => sum + location.bytes, 0),
    locations,
  };
}

export interface NovelEntity {
  id: string;
  name: string;
  personality?: { description?: string; voice?: string; background?: string; goals?: string; persona?: string };
  voice_examples?: { context: string; dialogue: string; tag?: string; source?: "synthesis" | "codex" | "player-corrected"; source_url?: string }[];
  inventory: string[]; // thing lowercased names held
  current_room: string | null;
  conditions: string[];
  condition_rounds: Record<string, number>;
  // Ruleset-derived mechanical statistics (REQ-104/181). Populated by the
  // ruleset-driven character creation workflow. Ruleset-free: opaque storage.
  stats?: Record<string, any>;
  // REQ-330 — exploration-derived knowledge (rooms visited, things taken),
  // retained per REQ-308 regardless of current presence.
  knowledge?: { explored?: Array<{ type: "room" | "thing"; name: string; at: string }> };
  // REQ-332 — codex provenance: records which Codex entry produced this entity
  // and when (id, imported_at, codex_modified_at).
  codex_source?: { id: string; kind: string; imported_at: string; codex_modified_at: string };
  // REQ-074c — the roster entry this Novel entity was imported from. The
  // duplicate-import guard matches on this source id, not the Novel entity id,
  // so a server that re-keys imports still detects its own duplicates.
  roster_source_id?: string;
}

export interface NpcState {
  id: string;
  name: string;
  description?: string;
  disposition?: string;
location?: string;
  // REQ-327 — NPC-world coupling: room id when location matches a room.
  room_id?: string;
  personality?: { description?: string; voice?: string; background?: string; goals?: string; persona?: string };
  persona?: string; // REQ-077a — values, traits, and mannerisms.
  // REQ-282a — badge scope and display role for the voice directive. Older
  // Novels carry neither; absence means game_master scope and the "NPC" role.
  scope?: "game_master" | "shared";
  role?: string;
  talkativeness?: number; // REQ-075g — 0-100 social-scene speaking weight.
  // REQ-075c/d — depth metadata, maintained by the server, never set by the GM.
  appearance_count?: number;
  first_seen?: string;
  last_seen?: string;
  appearance_scenes?: string[]; // dedup key: one appearance per scene
  appearance_sessions?: string[]; // sessions this NPC appeared in
  voice_examples?: { context: string; dialogue: string; tag?: string; source?: "synthesis" | "codex" | "player-corrected"; source_url?: string }[];
  // REQ-075f — NPC mind: GM-only journal/directive/auto_play/identity_core/
  // shared_notes, excluded from every Player-badge surface.
  mind?: { private_journal?: string[]; directive?: string; auto_play?: boolean; identity_core?: string[]; shared_notes?: string[] };
  imported?: boolean; // REQ-075h — Character Card V3 provenance marker.
  provenance?: { source?: string | null; license?: string | null; imported_at?: string };
  conditions: string[];
  condition_rounds: Record<string, number>;
  // REQ-311 — per-NPC memory model: witnessed events, per-entity contact
  // history, emotional-state signals, and goal pursuit, persisted with Novel.
  memory?: {
    witnessed_events: Array<{ event: string; at: string }>;
    contacts: Record<string, { encounters: number; first_contact: string; last_contact: string; last_disposition: string; prior_dispositions: string[] }>;
    stress_markers: string[];
    goals?: string[];
    last_3_interactions: Array<{ entity: string; summary: string; at: string }>;
  };
  // REQ-332 — codex provenance: records which Codex entry produced this NPC
  // and when (id, imported_at, codex_modified_at).
  codex_source?: { id: string; kind: string; imported_at: string; codex_modified_at: string };
}

// REQ-083d — read-access value for a lore entry. `badge_scope` remains the
// briefing presentation priority (REQ-083e); `visibility` gates Player read
// access.
export type LoreVisibility = "gm_only" | "shared" | "player_discovered";

export interface LoreEntry {
  key: string;
  content: string;
  triggers: string[];
  badge_scope: "game_master" | "shared";
  priority: number;
  sticky: number;
  sticky_remaining: number;
  enabled: boolean;
  group?: string;
  // REQ-083d — gm_only (default), shared, or player_discovered. Entries with
  // no field follow the gm_only backward-compatibility rule (REQ-083f).
  visibility: LoreVisibility;
  // REQ-083f — entity ids that learned the entry via manage_lore (reveal).
  known_by: string[];
  // REQ-333 — provenance for promoted story journal entries.
  source?: string;
  // REQ-328 — lore-world coupling: world-model target that triggers the entry
  // on interaction instead of (or alongside) keyword match.
  world_target?: string;
  // REQ-083g — one comparison over a closed scalar state path; a fourth
  // positive activation signal beside keyword, sticky, and world target.
  condition?: string;
  // REQ-083h — always active, subject to visibility, presence, and the budget.
  constant?: boolean;
}

// REQ-622c — survival-resource annotation. The declared parameters live on the
// countdown itself; `light_thing` names the world thing whose `lit` flag is the
// resource's light, and `unit_countdown` names the clock spent per relight.
export interface SurvivalResource {
  bundle_increment?: number;
  per_use_decrement?: number;
  last_light_ticks?: number;
  light_thing?: string;
  unit_countdown?: string;
}

export interface Countdown {
  name: string;
  ticks: number;
  total: number;
  type: "round" | "narrative";
  scope?: string;
  direction?: string;
  clock_type?: "danger" | "racing" | "linked" | "tug_of_war" | "faction" | "mission";
  // REQ-073a1/a2 — clock interaction metadata. `opposes` names a racing
  // opponent (symmetric); `linked_parent` names the clock whose completion
  // unlocks this one.
  opposes?: string;
  linked_parent?: string; due_minute?: number; due_stamp?: string;
  // REQ-073 — active countdowns are badge-filtered by scope; a faction clock's
  // mirror is Game Master only.
  badge_scope?: "game_master" | "shared";
  on_scene_transition?: boolean;
  // REQ-329 — countdown-world coupling: mechanical triggers that advance the
  // countdown when the matching world-model event occurs (on_room_enter(<id>),
  // on_thing_take(<id>), on_door_open(<ref>)). Any trigger match advances one
  // tick; triggers supplement (never replace) normal advancement.
  triggers?: string[];
  // REQ-368 — countdown-world effect coupling: applied when the countdown fires.
  world_effect?: { type: "describe" | "property" | "exit"; target: string; direction?: string; destination?: string; property?: string; value?: string };
  // REQ-622c — survival-resource annotation (hazard rooms draw this down).
  survival?: SurvivalResource;
  // REQ-340a — ledger index at creation; discovery eligibility scans scenes
  // recorded at or after this index. Absent for legacy countdowns (index 0).
  created_scene_index?: number;
}

export interface CombatState {
  participants: string[];
  dangers: { name: string; ac?: number; hp?: number; max_hp?: number; initiative_bonus?: number }[];
  round: number;
  turn_order: string[];
  current_turn: number;
  active: boolean;
}

export interface AuditEntry {
  timestamp: string;
  badge: Badge;
  tool: string;
  args: string;
  output_prefix: string;
  hash: string;
  security_event?: boolean; // REQ-448 — security-relevant events carry a tag
  notation?: string; // REQ-072g — Lonelog representation alongside the raw data
}

// REQ-239 — a compacted audit session: the per-session summary that replaces
// the raw entries removed from `audit_log`.
export interface AuditArchiveSummary {
  session_id: string;
  timespan_start: string;
  timespan_end: string;
  entry_count: number;
  confrontations: number;
  significant_rolls: number;
  condition_changes: number;
  roster_changes: number;
  scene_transitions: number;
  // REQ-591 — source pointers into the append-only event log and the session
  // ids covered by the archived slice.
  source_ordinals: number[];
  source_sessions: string[];
}

// REQ-590 — a derived compression tier. Recent and session tiers are derived on
// read; arc and campaign tiers persist in the Novel.
export interface TierSummary {
  level: "arc" | "campaign";
  text: string;
  source_ordinals: number[];
  source_sessions: string[];
  source_refs: string[];
  derived_at: string;
}

// REQ-647 — one entity's folded memories. `source_refs` holds `memory:<id>`
// fold keys; they are never dereferenced, they only make a re-fold idempotent.
export interface EntityMemorySummary {
  entity_id: string;
  text: string;
  source_ordinals: number[];
  source_refs: string[];
}

export interface CompressionLadder {
  version: 1;
  arc: TierSummary[];
  campaign: TierSummary | null;
  entities?: Record<string, EntityMemorySummary>;
}

export function emptyCompressionLadder(): CompressionLadder {
  return { version: 1, arc: [], campaign: null };
}

export interface StoryEntry {
  index: number;
  type: "decision" | "moment" | "revelation" | "bond" | "consequence";
  entry: string;
  scene_anchor: string;
  entity_ids: string[];
  timestamp: string;
  discovered?: boolean; // REQ-340 — consequence fired while absent
  room_id?: string; // REQ-331 — story journal-world coupling
  pending_discovery?: boolean; // REQ-340a — discovery awaits the linked location
  discovery_scope?: string; // REQ-340a — countdown location link
  eligible_entity_ids?: string[]; // REQ-349b — entities existing at fire
  created_scene_index?: number; // REQ-340a — deferred-attribution ledger anchor
  fire_scene_index?: number; // REQ-340a — absence window ends at the fire transition
  fire_present_ids?: string[]; // REQ-340a — presence at the fire transition
  countdown_name?: string; // REQ-340a/349a — source countdown
  fired_at?: string; // REQ-340a — fire time, distinct from discovery time
}

export interface FactionState {
  id: string;
  name: string;
  description: string;
  goals: string[];
  resources: string;
  // REQ-233b1 — the progress clock is optional: a faction authored without one
  // (the descriptive case) carries goals, resources, and territory only, and
  // every clock path skips it.
  clock?: number;
  clock_max?: number;
  status: string;
  territory?: string[]; // REQ-364 — faction world coupling
}

// REQ-335/337 — scene beat taxonomy and story-beat arc sequence.
export interface StoryBeat {
  beat: string;
  scene_preview: string;
  source?: "adventure-scaffold" | "gm";
  // REQ-332 — codex provenance on adventure-scaffold beats.
  codex_source?: { id: string; kind: string; imported_at: string; codex_modified_at: string };
}

// REQ-339 — NPC goal pursuit suggestion lifecycle.
export interface GoalSuggestion {
  npc_id: string;
  text: string;
  state: "pending" | "deferred" | "dismissed" | "accepted";
}

// REQ-233a2 — a pending world change surfaced in the World in Motion section.
// Relationship, faction-fill, and secret-reveal triggers enqueue entries; the
// GM accepts, modifies, or defers them.
export interface WorldChange {
  id: string;
  source: "relationship" | "faction" | "secret";
  summary: string;
  targets: string[];
  state: "pending" | "accepted" | "deferred" | "dismissed";
  defer_count: number;
  created_at: string;
}

export interface SecretState {
  key: string;
  content: string;
  triggers: string[];
  badge_scope: "game_master" | "shared";
  known_by: string[];
  world_target?: string; // REQ-363 — world-model room ID
}

export interface Relationship {
  entity_a: string;
  entity_b: string;
  type: "ally" | "rival" | "hostile" | "neutral" | "mentor" | "dependent" | "suspicious";
  value?: number;
  description?: string;
}

export interface GMContext {
  current_scene?: string;
  immediate_situation?: string;
  pending_player_action?: string;
  short_term_plans?: string;
  long_term_plans?: string;
  active_threads?: { name: string; status: string; urgency: string; description: string }[];
  npc_attitudes?: Record<string, string>;
  player_goals?: string;
  saved_at?: string;
  // REQ-403b — the beat keys supplied by the context saves since the last
  // story-state mutation; the drift warning names them and their commit tools.
  saved_beats?: string[];
  story_context?: string[];
  active_vows?: { name: string; difficulty: string; milestone_count: number }[];
  faction_clocks?: { name: string; clock: number | null; clock_max: number | null; status: string }[];
  countdown_positions?: { name: string; ticks: number; total: number }[];
  npc_dispositions?: { name: string; disposition?: string; location?: string }[];
  relationships?: Relationship[];
}

export interface CodexEntry {
  id: string;
  kind: string;
  name: string;
  content: Record<string, any>;
  description?: string;
  tags?: string[];
  imported_at: string;
  codex_modified_at: string;
  // REQ-321f — adventure/capture provenance: `generated`, `loaded:<slug>`, or
  // `captured:<novel_slug>`; a captured entry also records its origin Novel.
  source?: string;
  source_novel?: string;
  // REQ-387a — ruleset scope: a known slug, or null for a ruleset-agnostic
  // entry. Absent on a legacy entry reads as ruleset-agnostic.
  ruleset?: string | null;
}

export interface VowState {
  name: string;
  description: string;
  parties: string[];
  difficulty: "troublesome" | "dangerous" | "formidable" | "extreme" | "epic";
  scope: "game_master" | "shared" | "faction" | "party";
  milestones: number;
  rank_track: number;
  state: "active" | "resolved" | "forsaken";
  outcome?: string;
  consequences?: string;
  reason?: string;
}

export interface NoteEntry {
  key: string;
  content: string;
  badge_scope: "game_master" | "player" | "shared";
}

export interface Checkpoint {
  label: string;
  timestamp: string;
  // REQ-241b — the newest event ordinal at capture and the snapshot digest
  // (REQ-601). Optional so pre-existing checkpoints still load.
  ordinal?: number | null;
  state_hash?: string;
  state_hash_projection?: number;
  state: any;
}

export interface ConditionState {
  conditions: string[];
  condition_rounds: Record<string, number>;
}

// REQ-435/436/437 — Fate base capabilities: aspects (scene/entity/npc tags),
// per-entity Fate points, and per-entity stress + consequences.
export interface FateState {
  aspects: Array<{ name: string; target: string }>;
  fate_points: Record<string, number>;
  stress: Record<string, { physical: number; mental: number; consequences: string[] }>;
}

export const FATE_REFRESH = 3;

export function normalizeFateState(raw: unknown): FateState {
  const r = (raw ?? {}) as Record<string, any>;
  return {
    aspects: Array.isArray(r.aspects) ? r.aspects : [],
    fate_points: (r.fate_points && typeof r.fate_points === "object") ? r.fate_points : {},
    stress: (r.stress && typeof r.stress === "object") ? r.stress : {},
  };
}

// REQ-438/439/440 — Ironsworn base capabilities: per-character momentum
// (−6..+10, default +2) and generic progress tracks (10 boxes per rank).
export interface IronswornProgressTrack {
  name: string;
  rank: "troublesome" | "dangerous" | "formidable" | "extreme" | "epic";
  ticks: number;
}
export interface IronswornState {
  momentum: Record<string, number>;
  progress_tracks: IronswornProgressTrack[];
}
export const IRONSWORN_MOMENTUM_DEFAULT = 2;
export const IRONSWORN_MOMENTUM_MIN = -6;
export const IRONSWORN_MOMENTUM_MAX = 10;
export const IRONSWORN_TRACK_BOXES = 10;

export function normalizeIronswornState(raw: unknown): IronswornState {
  const r = (raw ?? {}) as Record<string, any>;
  return {
    momentum: (r.momentum && typeof r.momentum === "object") ? r.momentum : {},
    progress_tracks: Array.isArray(r.progress_tracks) ? r.progress_tracks : [],
  };
}

// REQ-441/442/443 — Forged in the Dark base capabilities: per-character
// stress (0..8) and trauma, with resistance and downtime recovery.
export interface ForgedCharacterState {
  stress: number;
  trauma: string[];
  consequences: string[];
}
export interface ForgedState {
  characters: Record<string, ForgedCharacterState>;
}
export const FORGED_STRESS_MAX = 8;

export function normalizeForgedState(raw: unknown): ForgedState {
  const r = (raw ?? {}) as Record<string, any>;
  const source = (r.characters && typeof r.characters === "object") ? r.characters : {};
  const characters: Record<string, ForgedCharacterState> = {};
  for (const [id, value] of Object.entries(source as Record<string, any>)) {
    const c = (value ?? {}) as Record<string, any>;
    characters[id] = {
      stress: typeof c.stress === "number" ? c.stress : 0,
      trauma: Array.isArray(c.trauma) ? c.trauma.filter((t: unknown) => typeof t === "string") : [],
      consequences: Array.isArray(c.consequences) ? c.consequences.filter((t: unknown) => typeof t === "string") : [],
    };
  }
  return { characters };
}

// Pre-workflow snapshot (REQ-042b): captured when a tool raises [NEED_INPUT],
// persisted with the pending decision, and restored on respond(cancel) or
// staleness auto-cancel. `state` is a novelToSnapshotJSON clone (undo/redo
// stacks omitted); `timestamp` records when the workflow began.
export interface WorkflowSnapshot {
  timestamp: string;
  state: any;
}

export interface AutonomyState {
  level: "full" | "mechanical_prompt" | "manual";
  confirmation: "auto" | "confirm" | "prompt";
  safety: "safe" | "moderate" | "hardcore";
  creativity: "predictable" | "standard" | "chaotic";
  confirmed_safety_tiers: string[];
}

export const DEFAULT_AUTONOMY: AutonomyState = {
  level: "mechanical_prompt",
  confirmation: "prompt",
  safety: "safe",
  creativity: "standard",
  confirmed_safety_tiers: ["safe"],
};

export function normalizeAutonomy(raw: unknown): AutonomyState {
  const r = (raw ?? {}) as Record<string, unknown>;
  const level = ["full", "mechanical_prompt", "manual"].includes(r.level as string) ? r.level as AutonomyState["level"] : DEFAULT_AUTONOMY.level;
  const confirmation = ["auto", "confirm", "prompt"].includes(r.confirmation as string) ? r.confirmation as AutonomyState["confirmation"] : DEFAULT_AUTONOMY.confirmation;
  const safety = ["safe", "moderate", "hardcore"].includes(r.safety as string) ? r.safety as AutonomyState["safety"] : DEFAULT_AUTONOMY.safety;
  const creativity = ["predictable", "standard", "chaotic"].includes(r.creativity as string) ? r.creativity as AutonomyState["creativity"] : DEFAULT_AUTONOMY.creativity;
  const confirmed = Array.isArray(r.confirmed_safety_tiers) ? r.confirmed_safety_tiers as string[] : [safety];
  return { level, confirmation, safety, creativity, confirmed_safety_tiers: confirmed };
}

// REQ-306 / §7.6 — TTRPG_AUTONOMY launch preset seeds new-Novel defaults as a
// comma-separated `level,confirmation,safety,creativity` list.
export function autonomyDefaultsFromEnv(): AutonomyState {
  const raw = process.env.TTRPG_AUTONOMY;
  if (!raw) return { ...DEFAULT_AUTONOMY, confirmed_safety_tiers: ["safe"] };
  const parts = raw.split(",").map((s) => s.trim()).filter(Boolean);
  const seeded: Partial<AutonomyState> = {};
  if (parts[0]) seeded.level = parts[0] as AutonomyState["level"];
  if (parts[1]) seeded.confirmation = parts[1] as AutonomyState["confirmation"];
  if (parts[2]) seeded.safety = parts[2] as AutonomyState["safety"];
  if (parts[3]) seeded.creativity = parts[3] as AutonomyState["creativity"];
  return normalizeAutonomy({ ...DEFAULT_AUTONOMY, ...seeded });
}

// REQ-030 / REQ-055a — TTRPG_BADGE sets the initial active badge for a new or
// unbadged Novel; a persisted non-`none` badge always takes precedence on
// resume or switch. REQ-405 / §7.6 — TTRPG_AUTO_RECORD supplies the default
// auto-moment flag for a new or unflagged Novel (true unless explicitly
// "false").
export function autoRecordDefaultFromEnv(): boolean {
  return configBool("TTRPG_AUTO_RECORD", true);
}

export function initialBadgeFromEnv(): Badge {
  return configEnum<Badge>("TTRPG_BADGE", ["player", "game_master", "observer", "none"], "none");
}

export const DIFFICULTY_TRACKS: Record<string, number> = {
  troublesome: 10, dangerous: 20, formidable: 30, extreme: 40, epic: 50,
};

// REQ-589 — one recorded ruling: the question, the ruling, its cited evidence,
// and whether the GM reverted it. GM-only Novel-tier state.
export interface RulingLedgerCitation {
  module: string;
  key: string | number;
  source_url: string;
  quoted_excerpt: string;
  confidence: "HIGH" | "MEDIUM" | "LOW";
  verdict: "pass" | "weak" | "unsupported";
}

export interface RulingLedgerEntry {
  id: string;
  query: string;
  ruling: string;
  citations: RulingLedgerCitation[];
  confidence: "HIGH" | "MEDIUM" | "LOW";
  created_at: string;
  reverted: boolean;
}

export interface PlayerSignalEntry {
  // REQ-069a/b/c — the free-text value plus the connection counter at set time.
  // Older Novels stored a bare string; the load path migrates it.
  value: string;
  connection_counter?: number;
  last_updated?: string;
}

export interface NovelState {
  slug: string;
  name: string;
  ruleset: string | null;
  badge: Badge;
  entities: Map<string, NovelEntity>;
  active_entity_id: string | null;
  npcs: Map<string, NpcState>;
  scene_description: string;
  scene_location?: string;
  scene_time_of_day?: string;
  scene_atmosphere?: string;
  scene_history: { timestamp: string; description: string; location?: string; time_of_day?: string; atmosphere?: string; beat?: string; characters_present_ids?: string[] }[];
  scene_beat: string; // REQ-335 — current beat ("" = unset, renders as mid_scene)
  // REQ-076b3 — Novel-scoped pacing tick: reset on every scene transition,
  // incremented when manage_combat (action: advance) wraps a full round.
  scene_tick: number;
  scene_type: ("combat" | "social" | "exploration" | "neutral")[];
  narrative_directive: string;
  combat: CombatState | null;
  countdowns: Map<string, Countdown>;
  lore: Map<string, LoreEntry>;
  briefing_assembly_count: number;
  player_signals: Record<string, PlayerSignalEntry>;
  adventure_slug: string | null;
  generated_adventure: any | null;
  audit_log: AuditEntry[];
  // REQ-239 — per-session summaries of compacted audit entries.
  audit_archive: AuditArchiveSummary[];
  undo_stacks: Record<string, NovelState[]>;
  redo_stacks: Record<string, NovelState[]>;
  briefing_order: string[];
  action_patterns_enabled: boolean;
  session_zero_completed: boolean;
  characters_present: boolean;
  // REQ-307a — null means never declared (every imported entity present); an
  // empty array means explicitly none present (REQ-307c).
  characters_present_ids: string[] | null;
  social_cast: { strategy: "manual" | "natural" | "list" | "pooled"; order: string[]; muted: string[]; spoken: string[]; selected: string | null };
  adventure_set: boolean;
  pending_workflow:
    | { decision: string; question?: string; options?: string[]; snapshot: WorkflowSnapshot | null; payload?: any }
    | { decision: string; question?: string; options?: string[]; snapshot: WorkflowSnapshot | null; creation?: import("./character-creation.js").CreationWorkflowState | RulesetCreationWorkflowState; payload?: any }
    | null;
  connection_counter: number; // REQ-030 — single-user connection; incremented per session
  pending_staleness_counter: number;
  pov_mode: "character" | "omniscient";
  autonomy: AutonomyState;
  help_category_overrides: Record<string, string>;
  story_journal: StoryEntry[];
  factions: FactionState[];
  secrets: SecretState[];
  relationships: Relationship[];
  gm_context: GMContext;
  constraint_overrides: { type: string; name?: string; source?: string; prerequisites?: string[]; slots_remaining?: number; match_all?: boolean; entities?: string[] }[];
  // REQ-260a — per-module list of explicitly activated item keys (Tier-2 inert
  // items the GM opted in). REQ-260c/265 — explicit deactivations for items that
  // are active by default (Tier-1 vendor/ruleset, player-authored).
  synthesis_activated: Record<string, string[]>;
  synthesis_deactivated: Record<string, string[]>;
  synthesis_module_enabled: Record<string, boolean>;
  // REQ-261 — player-authored synthesis items, per module, tagged [player].
  player_synthesis: Record<string, Array<{ key: string; content: string; triggers?: string[]; badge_scope: string; created_at: string; active?: boolean }>>;
  // §11.3 — persisted internal synthesis: the fingerprint, the per-module source
  // hashes, the empty-module reasons, and the Novel-derived items only. Build
  // output (vendor/ruleset) is never stored here (REQ-080).
  synthesis: {
    fingerprint: string | null;
    module_hashes: Record<string, string>;
    empty: Record<string, string>;
    collected_at: string | null;
    modules: Record<string, any[]>;
  } | null;
  // REQ-589 — GM-only ruling ledger. Survives whole-synthesis revert.
  ruling_ledger: RulingLedgerEntry[];
  // REQ-310 — campaign memory: engine-recorded per-NPC/thread/location facts
  // derived from state-changing tool calls, surviving restart and rebuild.
  campaign_memory: Array<{ category: "npcs" | "threads" | "locations"; text: string; at: string; badge_scope: "game_master" | "shared" | "discovered"; scene: string }>;
  // REQ-590 — persisted arc/campaign compression tiers.
  compression_ladder: CompressionLadder;
  notes: NoteEntry[];
  vows: VowState[];
  checkpoints: Checkpoint[];
  description: string;
  genre: string;
  adventure_index: { npcs: Array<{ name: string; description?: string }>; locations: Array<{ name: string; description: string }>; factions: Array<{ name: string; goals?: string }>; premise: string; hooks: string[]; scene_count?: number; materialized_rooms?: string[]; provenance?: { creator?: string; attribution?: string; license?: string; content_hash?: string; signature?: string } } | null;
  adventure_scene_waypoint: string | null;
  // World-model tier
  world: WorldModel; clock: NovelClock;
  // §5.12 Narrative Architecture (REQ-335 through REQ-366)
  story_beats: StoryBeat[]; // REQ-337 — completed beat sequence
  pacing_counter: number; // REQ-336 — tool calls since last transition
  pacing_autonomy_fired: boolean; // REQ-351 — at-most-once per pacing window
  scene_transition_count: number; // REQ-338 — for faction autonomous interval
  faction_autonomous_ticks: Record<string, number>; // REQ-338 — per-faction autonomous tick count
  npc_goal_suggestions: GoalSuggestion[]; // REQ-339 — World in Motion suggestions
  world_in_motion: WorldChange[]; // REQ-233a2 — pending world changes
  voice_corrections_this_session: number; // REQ-344 — correction limit counter
  // §5.19 State Persistence Guardrails (REQ-400 through REQ-407)
  auto_record: boolean; // REQ-405 — auto-moment on transitions
  session_no_mutation_windows: string[]; // REQ-402 — sessions closed with zero mutations
  state_regression: { audit_gap: number; timestamp_gap_ms: number; recorded_at: string; backup_index?: number } | null; // REQ-406/REQ-238
  last_mutation_at: string | null; // REQ-401/403 — timestamp of last state write
  mutation_counts_by_group: Record<string, number>; // REQ-401 — per-group counts this session
  uncommitted_rolls: Array<{ roll: string; suggested_tool: string; at: string }>; // REQ-404
  // REQ-092e — on-disk Novel schema version this state was loaded from.
  format_version: number;
  // REQ-092e/092g — unknown top-level fields from a newer format version are
  // retained as inert data and re-emitted at the top level on save.
  future_fields?: Record<string, unknown>;
  metadata: {
    created: string;
    modified: string;
    session_count: number;
    total_combat_rounds: number;
    last_scene_anchor: string;
    // REQ-615 — creator rights. Travels with the interchange payload; excluded
    // from the canonical state hash (metadata is not hashed), included in
    // payload_hash.
    provenance?: { creator: string; attribution?: string; license?: string };
    // REQ-092h1 — compression state recorded for integrity verification on resume.
    compression?: boolean;
    // REQ-603 — canonical state digest of the last committed save, compared by
    // `manage_diagnostics (action: verify)`. Excluded from the digest itself.
    state_hash?: string;
    // REQ-601 — projection version that produced `state_hash`; absent = 1.
    state_hash_projection?: number;
    // REQ-237 — session segmentation: per-session metadata derived from
    // `[session-boundary]` audit markers (entry_count, combat rounds,
    // significant rolls, scene transitions, timespan).
    sessions: Array<{
      session_id: string;
      entry_count: number;
      timespan_start: string;
      timespan_end: string | null;
      combat_rounds: number;
      significant_roll_count: number;
      scene_transitions: number;
    }>;
  };
  // REQ-237 — the session id currently being written; marker emitted on change.
  active_session_id: string | null;
  // REQ-322 — pending vow-countdown creation suggestion surfaced in
  // narrative_threads; accepted via `respond accept` (auto-creates the linked
  // mission countdown) or declined via `respond decline`.
  pending_vow_countdown_suggestion: { vow_name: string; countdown_name: string; tick_count: number; scope: string } | null;
  // REQ-332 — codex provenance register for the Novel: every Codex-sourced
  // artifact, with import timestamp and the Codex entry's modified_at.
  codex_sources: Array<{ id: string; kind: string; imported_at: string; codex_modified_at: string }>;
  // REQ-435/436/437 — Fate base capabilities.
  fate: FateState;
  // REQ-438/439/440 — Ironsworn base capabilities.
  ironsworn: IronswornState;
  // REQ-441/442/443 — Forged in the Dark base capabilities.
  forged: ForgedState;
  // REQ-455/REQ-456 — Novel-scoped append-only event log: every observation
  // that enters play, with deterministic ordinal and provenance.
  event_log: import("./event-log.js").EventLogEntry[];
  // REQ-458/REQ-459 — branch lineage: parent Novel and branch point.
  branch_lineage: import("./event-log.js").BranchLineage;
  // REQ-461/REQ-465 — per-entity evidence records and reconciled belief stances.
  evidence: import("./belief.js").EvidenceRecord[];
  belief_state: import("./belief.js").BeliefRecord[];
  // REQ-486/REQ-487 — admitted objective-state values at scope coordinates.
  causal_slots: import("./causal.js").CausalSlot[];
  // REQ-484/REQ-491 — every transition proposal, admitted or refused.
  transition_ledger: import("./causal.js").TransitionRecord[];
  // REQ-372 — Novel-scoped supplementary ruleset imports. Under the recorded
  // REQ-373 dynamic-registration waiver the reference server imports Wisdom only.
  supplementary_rulesets: Array<{
    slug: string;
    source: string;
    hash: string;
    wisdom: Array<{ module: string; key: string; content: string; source_url?: string; quoted_excerpt?: string; source_snapshot?: string }>;
    imported_at: string;
  }>;
  // REQ-522 — durable NPC/agent task and action lifecycle.
  agent_tasks: import("./agent.js").AgentTask[];
  // REQ-540 — append-only per-entity perception ledger (observed, not believed).
  perception_ledger: import("./perception.js").PerceptionRecord[];
  // REQ-623 — append-only per-entity record of what a character remembers.
  subjective_memory: import("./subjective.js").SubjectiveMemoryRecord[];
  // REQ-654 — append-only reinforcement ledger; part of the memory surface.
  subjective_reinforcement: import("./subjective.js").ReinforcementEntry[];
  // REQ-473 — Novel-tier identity for Novel entities and NPCs. Roster
  // characters keep identity on the roster baseline.
  identities: Record<string, import("./identity.js").IdentityState>;
  // REQ-496/REQ-498/REQ-500 — cold knowledge corpus, access profiles, and the
  // per-entity acquisition ledger.
  corpus_documents: import("./corpus.js").CorpusDocument[];
  corpus_access: import("./corpus.js").CorpusAccess[];
  corpus_consumption: import("./corpus.js").CorpusConsumption[];
}

export interface RosterEntity extends NovelEntity {
  // Roster baselines are immutable except narrative fields (REQ-077).
  // REQ-473/REQ-476 — staged identity candidates, accepted facets, and version.
  identity: import("./identity.js").IdentityState;
  // REQ-386a — the ruleset scope the character was staged under. Additive and
  // loader-compatible: an older roster entry reads as null (untagged).
  ruleset?: string | null;
  // REQ-661 — a campaign-less creation has no Novel audit chain, so the entry
  // records its own provenance. Additive and loader-compatible.
  created_at?: string;
  created_by?: Badge | null;
}

const VALID_SCENE_TYPES = ["combat", "social", "exploration", "neutral"] as const;
type SceneType = (typeof VALID_SCENE_TYPES)[number];

function normalizeSceneType(raw: unknown): SceneType[] {
  if (!raw) return ["neutral"];
  if (Array.isArray(raw)) {
    return (raw as string[]).filter((t): t is SceneType => (VALID_SCENE_TYPES as readonly string[]).includes(t));
  }
  if (typeof raw === "string" && (VALID_SCENE_TYPES as readonly string[]).includes(raw)) {
    return [raw as SceneType];
  }
  return ["neutral"];
}

// REQ-260a — migrate older Novels that stored a single numeric/string value per
// module to the explicit key-list model. Numeric legacy values carried no item
// key, so they migrate to an empty list (nothing addressable).
function normalizeActivationMap(raw: unknown): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [module, value] of Object.entries(raw as Record<string, unknown>)) {
    if (Array.isArray(value)) out[module] = value.map(String);
    else if (typeof value === "string" && value) out[module] = [value];
  }
  return out;
}

export function worldToJSON(world: WorldModel): any {
  const rooms = Object.fromEntries(
    [...world.rooms].map(([key, room]) => {
      const { oneWayExits, ...rest } = room;
      const serialized: Record<string, unknown> = {
        ...rest,
        exits: Object.fromEntries(room.exits),
        doorRefs: Object.fromEntries(room.doorRefs),
      };
      if (Array.isArray(oneWayExits) && oneWayExits.length > 0) serialized.oneWayExits = oneWayExits;
      return [key, serialized];
    }),
  );
  return {
    rooms,
    things: Object.fromEntries(world.things),
  };
}

function worldFromJSON(data: any): WorldModel {
  const world = createEmptyWorldModel();
  if (data?.rooms) {
    for (const [key, room] of Object.entries(data.rooms)) {
      const r = room as any;
      const oneWayExits = Array.isArray(r.oneWayExits)
        ? [...new Set<string>(
            r.oneWayExits
              .filter((direction: unknown): direction is string => typeof direction === "string")
              .map((direction: string) => direction.trim().toLowerCase())
              .filter(Boolean),
          )]
        : [];
      world.rooms.set(key, {
        name: r.name,
        description: r.description || "",
        exits: new Map(Object.entries(r.exits || {})),
        doorRefs: new Map(Object.entries(r.doorRefs || {})),
        ...(oneWayExits.length > 0 ? { oneWayExits } : {}),
        annotations: r.annotations || {},
      });
    }
  }
  if (data?.things) {
    for (const [key, thing] of Object.entries(data.things)) {
      const t = thing as any;
      world.things.set(key, {
        name: t.name,
        description: t.description || "",
        kind: t.kind || "thing",
        location: t.location ?? null,
        locationType: t.locationType ?? null,
        portable: t.portable ?? true,
        openable: t.openable ?? false,
        open: t.open ?? false,
        lockable: t.lockable ?? false,
        locked: t.locked ?? false,
        lit: t.lit ?? false,
        capacity: t.capacity,
        doorConnects: t.doorConnects,
        switchable: t.switchable ?? false,
        switched_on: t.switched_on ?? false,
        enterable: t.enterable ?? false,
        vehicleInterior: t.vehicleInterior,
        vehiclePassengers: t.vehiclePassengers ?? [],
        wearable: t.wearable ?? false,
        worn_by: t.worn_by ?? null,
        readable: t.readable ?? false,
        read_text: t.read_text ?? null,
        edible: t.edible ?? false,
        drinkable: t.drinkable ?? false,
        climbable: t.climbable ?? false,
        transparent: t.transparent ?? false,
        key: t.key,
        noise: t.noise ?? null,
        scent: t.scent ?? null,
        annotations: t.annotations || {},
      });
    }
  }
  return world;
}

// ── Synthesis staleness (REQ-160) ──────────────────────────────────

// Single source for the stale cutoff and per-item predicate, shared by
// `getWisdomHealth` (the spec_health count) and the `manage_synthesis list`
// flag so the two cannot drift.
export function synthesisStaleCutoff(): number {
  const days = parseInt(process.env.TTRPG_SYNTHESIS_STALE_DAYS ?? "90", 10);
  return Date.now() - days * 86400_000;
}

export function isStaleItem(item: any, manifest: any, cutoff: number): boolean {
  const collected = item?.collected_at ?? manifest?.collected_at;
  return !!(collected && new Date(collected).getTime() < cutoff);
}

// ── State Manager ──────────────────────────────────────────────────

// REQ-447 — one corrective sentence for the audit-capacity refusal, shared by
// the append path here and the disposal pre-check in the server adapter.
export const AUDIT_CAP_CORRECTIVE =
  "Corrective action: raise TTRPG_AUDIT_MAX_ENTRIES or compact the log with manage_diagnostics (action: compact).";

export class StateManager {
  novels = new Map<string, NovelState>();
  roster = new Map<string, RosterEntity>();
  // REQ-504 — derived, session-scoped semantic index (advisory, never persisted).
  semanticIndex: import("./semantic.js").SemanticIndex | null = null;
  // REQ-510 — derived, session-scoped knowledge-graph projection (never persisted).
  knowledgeGraph: import("./graph.js").KnowledgeGraph | null = null;
  activeNovelId: string | null = null;
  // REQ-173a — count one connection per Novel per process, not per tool call.
  private connectionCounted = new Set<string>();

  buildFingerprint: BuildFingerprint;
  // REQ-065a — the fingerprint persisted at first start, retained for startup
  // drift comparison; REQ-187a — the stored spec hash read at runtime.
  storedFingerprint: BuildFingerprint | null = null;
  buildDrift: string[] = [];
  specHashCurrent = true;

  enriched = false;
  wisdomManifest: any = null;
  // §11.3 — the last hydrated `slug|fingerprint` signature, so a Novel switch,
  // undo, checkpoint restore or import re-derives the manifest exactly once.
  private synthesisHydratedFor = "none";
  maxLoreTokens: number | null = null;
  serverNotes: Map<string, { content: string; narrative_tag?: string }> = new Map();
  codex: Map<string, CodexEntry> = new Map();

  // REQ-423 — the host's current data-format fingerprint and the set of
  // persisted artifacts whose fingerprint differs (flagged [data-stale]).
  readonly dataFormat = DATA_FORMAT;
  staleData = new Map<string, string>();
  // REQ-652 — structured detail for the stale map: stored vs current
  // fingerprint and the reason. `staleData` keeps the advisory string form.
  staleDetail = new Map<string, { stored: string | null; current: string; reason: string }>();
  // REQ-092f — v1 audit sidecars whose entries were adopted into memory but not
  // yet persisted because startup reconciliation is off. The path is removed
  // only after a successful primary write carries the adopted log.
  pendingAuditSidecars = new Set<string>();
  // REQ-001a — Novels whose save file could not be loaded at hydration or
  // resume (unparseable JSON, checksum mismatch, or data-migration failure),
  // surfaced as a [WARNING] in spec_health.data_health.corrupted.
  corruptData = new Map<string, string>();
  // REQ-092c/REQ-238 — operator recovery detail for a corrupt Novel: the
  // primary path plus every backup-chain path, surfaced in
  // spec_health.data_health.corrupted_detail and stderr.
  corruptDetail = new Map<string, { reason: string; primary_path: string; backup_paths: string[] }>();
  // REQ-092g — Novels whose on-disk format version is newer than this server
  // understands, surfaced as a [format-future] marker in spec_health.
  formatFuture = new Map<string, number>();
  private formatFuturePaths = new Map<string, string>();
  // REQ-092h1 — Novels whose on-disk compression state disagrees with the
  // active TTRPG_NOVEL_COMPRESS setting, surfaced as [compression-mismatch].
  compressionMismatch = new Map<string, string>();
  // REQ-565, REQ-566 — bundled starter Novel seed outcome (seeded/skipped plus
  // provenance), surfaced in spec_health.
  starterStatus: { slug: string; seeded: boolean; skipped: string | null } = {
    slug: "torre-nosferatu",
    seeded: false,
    skipped: null,
  };
  // REQ-238 — slugs loaded from a backup this session. The first save after a
  // backup restore skips copying the (corrupt/stale) on-disk primary into
  // `.bak.1`, so a good backup is never overwritten and corruption is never
  // propagated into the rotated chain.
  private restoredThisSession = new Set<string>();
  // REQ-088 — a Novel's loaded filename may differ from its internal slug. Save
  // back to the file it came from instead of creating a second canonical file.
  private novelPaths = new Map<string, string>();

  private stateDir: string;

  constructor(stateDir: string) {
    this.stateDir = stateDir;
    this.loadServerNotes();
    this.loadCodex();
    this.buildFingerprint = {
      specVersion: SPEC_VERSION,
      specRepoUrl: "https://git.gay/flukeatzerocool/Holonovel",
      specHash: "unknown",
      sourceHash: computeSourceHash(),
      rulesetHash: "ruleset-free",
      holonovelVersion: SPEC_VERSION,
      buildTimestamp: new Date().toISOString(),
    };
    const budgetRaw = process.env.TTRPG_MAX_LORE_TOKENS;
    if (budgetRaw) {
      const budget = parseInt(budgetRaw, 10);
      if (!Number.isNaN(budget) && budget > 0) this.maxLoreTokens = budget;
    }
  }

  // REQ-065a/REQ-187a — persist the build fingerprint at first start, then
  // reload it on subsequent starts and compare field-by-field (REQ-065b). A
  // fresh state directory writes the fingerprint and reports no drift; the
  // stored file is never overwritten, so an edited embedded spec surfaces as
  // [spec-drift] on the next start.
  loadBuildFingerprint(current: BuildFingerprint): void {
    const p = path.join(this.stateDir, "build-fingerprint.json");
    if (!fs.existsSync(p)) {
      try {
        fs.writeFileSync(p, JSON.stringify(current, null, 2) + "\n", "utf-8");
      } catch { /* state dir may be read-only; drift detection is diagnostic */ }
      this.storedFingerprint = current;
      this.specHashCurrent = true;
      return;
    }
    let stored: BuildFingerprint;
    try {
      stored = JSON.parse(fs.readFileSync(p, "utf-8")) as BuildFingerprint;
    } catch {
      // Unreadable fingerprint: treat as a fresh baseline rather than fail startup.
      this.storedFingerprint = current;
      this.specHashCurrent = true;
      return;
    }
    this.storedFingerprint = stored;
    this.specHashCurrent = stored.specHash === current.specHash;
    const drift: string[] = [];
    if (stored.specVersion !== current.specVersion) drift.push(`[spec-version-drift] stored=${stored.specVersion} current=${current.specVersion}`);
    if (stored.specHash !== current.specHash) drift.push(`[spec-drift] stored=${stored.specHash} current=${current.specHash}`);
    if (stored.rulesetHash !== current.rulesetHash) drift.push(`[ruleset-drift] stored=${stored.rulesetHash} current=${current.rulesetHash}`);
    if (stored.holonovelVersion !== current.holonovelVersion) drift.push(`[holonovel-drift] stored=${stored.holonovelVersion} current=${current.holonovelVersion}`);
    this.buildDrift = drift;
  }

  get activeNovel(): NovelState | undefined {
    const novel = this.activeNovelId ? this.novels.get(this.activeNovelId) : undefined;
    // §11.3 persistence — the manifest is derived from the Novel's `synthesis`
    // key. Undo, redo, checkpoint restore and archive import replace that key
    // in place without changing the Novel object, so the signature covers the
    // stored fingerprint as well as the object identity.
    const signature = novel ? `${novel.slug}|${novel.synthesis?.fingerprint ?? "none"}` : "none";
    if (signature !== this.synthesisHydratedFor) {
      this.synthesisHydratedFor = signature;
      const hydrated = hydrateSynthesisManifest(novel);
      this.wisdomManifest = hydrated.manifest;
      this.enriched = hydrated.enriched;
    }
    return novel;
  }

  // ── Badge Gating ────────────────────────────────────────────────

  requireGM(badge: Badge): void {
    if (badge === "observer") throw new Error("[FORBIDDEN] Observer mode is read-only. Corrective action: switch badges with set_badge to interact.");
    if (badge === "player") throw new Error("[FORBIDDEN] This tool is Game Master only. Corrective action: use set_badge to switch.");
  }

  requirePlayer(badge: Badge): void {
    if (badge === "observer") throw new Error("[FORBIDDEN] Observer mode is read-only. Corrective action: switch badges with set_badge to interact.");
    if (badge === "game_master") throw new Error("[FORBIDDEN] This tool is Player only. Corrective action: use set_badge to switch.");
  }

  requireNotObserver(badge: Badge): void {
    if (badge === "observer") throw new Error("[FORBIDDEN] Observer mode is read-only. Corrective action: switch badges with set_badge to interact.");
  }

  requireNovel(): NovelState {
    const novel = this.activeNovel;
    if (!novel) {
      const slugs = [...this.novels.keys()].sort();
      const action = slugs.length > 0
        ? "call open_session (it resumes the only Novel), or manage_novel (action: resume | create)"
        : "create one with manage_novel (action: create)";
      const available = slugs.length > 0 ? ` Available: ${slugs.join(", ")}.` : "";
      throw new Error(`[STATE_CONFLICT] No active Novel. Corrective action: ${action}.${available}`);
    }
    return novel;
  }

  // ── Entity Management ─────────────────────────────────────────

  getActiveEntity(): NovelEntity | undefined {
    const novel = this.activeNovel;
    if (!novel || !novel.active_entity_id) return undefined;
    return novel.entities.get(novel.active_entity_id);
  }

  resolveEntity(entityId?: string): NovelEntity {
    const novel = this.requireNovel();
    const id = entityId ?? novel.active_entity_id;
    if (!id) throw new Error("[INVALID_INPUT] No entity_id provided and no active entity set. Corrective action: pass entity_id or call set_active_entity first.");
    const entity = novel.entities.get(id);
    if (!entity) throw new Error(`[NOT_FOUND] Entity '${id}' not found. Corrective action: list_novels or list_roster_characters to see available ids.`);
    return entity;
  }

  resolveEntityNullable(entityId?: string): NovelEntity | undefined {
    const novel = this.activeNovel;
    if (!novel) return undefined;
    const id = entityId ?? novel.active_entity_id;
    if (!id) return undefined;
    return novel.entities.get(id);
  }

  // ── Novel Lifecycle ───────────────────────────────────────────

  createNovel(name: string, ruleset: string | null = null): NovelState {
    // REQ-659 / §7.1a — core derivation, reserved-stem remap, path ceiling.
    const slug = fitSlug(deriveSlug(name), this.stateDir);
    if (this.novels.has(slug)) throw new Error(`[STATE_CONFLICT] Novel '${slug}' already exists.`);

    const novel: NovelState = {
      slug,
      name,
      ruleset: ruleset ?? null,
      badge: initialBadgeFromEnv(),
      entities: new Map(),
      active_entity_id: null,
      npcs: new Map(),
      scene_description: "",
      scene_location: undefined,
      scene_time_of_day: undefined,
      scene_atmosphere: undefined,
      scene_history: [],
      scene_beat: "",
      scene_tick: 0,
      scene_type: ["neutral"],
      narrative_directive: "",
      combat: null,
      countdowns: new Map(),
      lore: new Map(),
      briefing_assembly_count: 0,
      player_signals: {},
      adventure_slug: null,
      generated_adventure: null,
      audit_log: [],
      audit_archive: [],
      undo_stacks: { player: [], game_master: [], observer: [], none: [] },
      redo_stacks: { player: [], game_master: [], observer: [], none: [] },
      briefing_order: [],
      action_patterns_enabled: false,
      session_zero_completed: false,
      characters_present: false,
      characters_present_ids: null,
      social_cast: { strategy: "natural", order: [], muted: [], spoken: [], selected: null },
      adventure_set: false,
      pending_workflow: null,
      connection_counter: 0,
      pending_staleness_counter: 0,
      pov_mode: "character",
      autonomy: autonomyDefaultsFromEnv(),
      help_category_overrides: {},
      story_journal: [],
      factions: [],
      secrets: [],
      relationships: [],
      gm_context: {},
      constraint_overrides: [],
      synthesis_activated: {},
      synthesis_deactivated: {},
      synthesis_module_enabled: {},
      player_synthesis: {},
      synthesis: null,
      ruling_ledger: [],
      campaign_memory: [],
      compression_ladder: emptyCompressionLadder(),
      notes: [],
      vows: [],
      checkpoints: [],
      description: "",
      genre: "",
      adventure_index: null,
      adventure_scene_waypoint: null,
      world: createEmptyWorldModel(), clock: defaultClock(),
      story_beats: [],
      pacing_counter: 0,
      pacing_autonomy_fired: false,
      scene_transition_count: 0,
      faction_autonomous_ticks: {},
      npc_goal_suggestions: [],
      world_in_motion: [],
      voice_corrections_this_session: 0,
      auto_record: autoRecordDefaultFromEnv(),
      format_version: NOVEL_FORMAT_VERSION,
      session_no_mutation_windows: [],
      state_regression: null,
      last_mutation_at: null,
      mutation_counts_by_group: {},
      uncommitted_rolls: [],
      metadata: {
        created: new Date().toISOString(),
        modified: new Date().toISOString(),
        session_count: 0,
        total_combat_rounds: 0,
        last_scene_anchor: "",
        sessions: [],
      },
      active_session_id: null,
      pending_vow_countdown_suggestion: null,
      codex_sources: [],
      fate: { aspects: [], fate_points: {}, stress: {} },
      ironsworn: { momentum: {}, progress_tracks: [] },
      forged: { characters: {} },
      event_log: [],
      branch_lineage: { parent_slug: null, branch_point: null },
      evidence: [],
      belief_state: [],
      causal_slots: [],
      transition_ledger: [],
      supplementary_rulesets: [],
      agent_tasks: [],
      perception_ledger: [],
      subjective_memory: [],
      subjective_reinforcement: [],
      identities: {},
      corpus_documents: [],
      corpus_access: [],
      corpus_consumption: [],
    };

    this.novels.set(slug, novel);
    this.activeNovelId = slug;
    this.audit(novel, novel.badge, "create_novel", { name, ruleset: ruleset ?? null });
    this.saveNovel(novel);
    return novel;
  }

  // Bind a ruleset-free Novel to an installed ruleset slug (REQ-380c). One-way:
  // refuse when the Novel already carries a ruleset (a different slug or any
  // existing binding). Audited and persisted.
  bindNovelRuleset(slug: string): NovelState {
    const novel = this.activeNovel;
    if (!novel) throw new Error(`[STATE_CONFLICT] No active Novel to bind.`);
    if (novel.ruleset) {
      throw new Error(`[STATE_CONFLICT] Novel '${novel.slug}' is already bound to ruleset '${novel.ruleset}'. Binding is one-way.`);
    }
    // REQ-380c — refuse to bind over mechanics-derived state created under no
    // ruleset: the new package would reinterpret values it did not produce.
    const mechanics = this.mechanicsStatePresent(novel);
    if (mechanics) {
      throw new Error(`[STATE_CONFLICT] Novel '${novel.slug}' carries mechanics-derived state (${mechanics}), so binding to '${slug}' would reinterpret it. Corrective action: bind a Novel with no mechanics-derived state, or start a new Novel under '${slug}'.`);
    }
    novel.ruleset = slug;
    this.audit(novel, novel.badge, "bind_novel_ruleset", { slug });
    this.saveNovel(novel);
    return novel;
  }

  // REQ-380c — the mechanics-derived state a late bind would reinterpret.
  private mechanicsStatePresent(novel: NovelState): string | null {
    if (novel.combat) return "an active combat encounter";
    for (const entity of novel.entities.values()) {
      if (entity.stats && Object.keys(entity.stats).length > 0) return `entity '${entity.name}' mechanical stats`;
      if ((entity.conditions?.length ?? 0) > 0 || Object.keys(entity.condition_rounds ?? {}).length > 0) {
        return `entity '${entity.name}' conditions`;
      }
    }
    return null;
  }

  // REQ-406 — compute the content regression incurred by a backup restore:
  // the audit-log entries and wall-clock age lost relative to the corrupted
  // primary. Shared by resumeNovel and hydrateNovelsFromDisk so the two paths
  // report identical state_regression values.
  private computeStateRegression(data: any, bakData: any): { audit_gap: number; timestamp_gap_ms: number } {
    const auditGap = (data.audit_log?.length ?? 0) - (bakData.audit_log?.length ?? 0);
    const tsGap = (new Date((data.metadata?.modified ?? bakData.metadata?.modified) ?? new Date()).getTime())
      - new Date(bakData.metadata?.modified ?? new Date()).getTime();
    return { audit_gap: Math.max(0, auditGap), timestamp_gap_ms: Math.max(0, tsGap) };
  }

  // REQ-092 — a payload's checksum is valid when absent (legacy writes) or when
  // it matches the recomputed hash of the payload excluding the checksum field.
  private hasValidChecksum(data: any): boolean {
    return novelChecksumValid(data);
  }

  // REQ-092g — gzip compression toggled by TTRPG_NOVEL_COMPRESS.
  private compressionEnabled(): boolean {
    return configBool("TTRPG_NOVEL_COMPRESS", false);
  }

  // REQ-092g/h1 — read a Novel (or backup) file transparently, detecting gzip
  // by magic bytes so a compressed file loads under either setting.
  private readNovelData(filePath: string): { data: any; compressed: boolean } {
    const buf = fs.readFileSync(filePath);
    const gz = buf.length > 1 && buf[0] === 0x1f && buf[1] === 0x8b;
    const text = gz ? zlib.gunzipSync(buf).toString("utf-8") : buf.toString("utf-8");
    const data = JSON.parse(text);
    return { data, compressed: gz || data?.metadata?.compression === true };
  }

  // REQ-092h1 — a compressed Novel loaded with compression disabled warns.
  private noteCompressionMismatch(slug: string, compressed: boolean): void {
    if (compressed && !this.compressionEnabled()) {
      this.compressionMismatch.set(slug, "compressed Novel loaded with TTRPG_NOVEL_COMPRESS disabled");
    } else {
      this.compressionMismatch.delete(slug);
    }
  }

  // REQ-055a — TTRPG_BADGE seeds the active badge for a Novel where no badge
  // became active in a prior session (persisted "none"). An explicit Editor
  // badge is indistinguishable from "never set" and is overridden; the
  // rationale is recorded in DECISIONS.md. Idempotent: once applied the
  // persisted badge is non-"none", so a later switch is a no-op.
  private applyEnvBadge(novel: NovelState): boolean {
    if (this.formatFuture.has(novel.slug)) return false;
    if (novel.badge !== "none") return false;
    const seeded = initialBadgeFromEnv();
    if (seeded === "none") return false;
    novel.badge = seeded;
    this.audit(novel, seeded, "env_badge_applied", { badge: seeded });
    this.saveNovel(novel);
    return true;
  }

  // REQ-173a — one increment per Novel per process, when it becomes active.
  private countConnection(novel: NovelState): void {
    if (this.connectionCounted.has(novel.slug)) return;
    this.connectionCounted.add(novel.slug);
    novel.connection_counter = (novel.connection_counter ?? 0) + 1;
    if (this.formatFuture.has(novel.slug)) return;
    this.saveNovel(novel);
  }

  resumeNovel(slug: string): NovelState {
    const filePath = path.join(this.stateDir, "novels", `${slug}.json`);
    if (!fs.existsSync(filePath)) throw new Error(`[STATE_CONFLICT] Novel '${slug}' does not exist on disk.`);

    let data: any;
    let primaryData: any = null;
    let compressedPrimary = false;
    try {
      const read = this.readNovelData(filePath);
      data = read.data;
      primaryData = data;
      compressedPrimary = read.compressed;
    } catch {
      data = null; // structurally corrupt primary — fall through to backup restore
    }
    if (data !== null) this.noteCompressionMismatch(slug, compressedPrimary);

    // REQ-238a — restore triggers on a structural JSON error or a checksum
    // mismatch (REQ-092); the first valid backup wins and its index is audited.
    if (data === null || !this.hasValidChecksum(data)) {
      const restored = this.restoreFromBackups(filePath);
      if (restored) {
        // REQ-406 — compute the regression from the raw payloads, before the
        // loader's migration may append a [migration-missing-audit] entry.
        const regression = this.computeStateRegression(primaryData ?? restored.data, restored.data);
        const { novel: loaded } = this.loadNovelFromData(restored.data, filePath);
        loaded.state_regression = {
          ...regression,
          backup_index: restored.index,
          recorded_at: new Date().toISOString(),
        };
        this.novels.set(slug, loaded);
        this.activeNovelId = slug;
        this.novelPaths.set(slug, filePath);
        this.restoredThisSession.add(slug);
        this.audit(loaded, loaded.badge, "resume_novel", { slug, restored_from_backup: restored.index });
        this.applyEnvBadge(loaded);
        // REQ-173a — a restored Novel counts this connection once.
        if (!loaded.pending_workflow) this.countConnection(loaded);
        // REQ-224a — a workflow restored from backup ages toward auto-cancel
        // exactly like one loaded from a healthy primary.
        this.checkWorkflowStaleness(loaded);
        return loaded;
      }
      this.markCorrupt(slug, "corrupt primary, no valid backup", filePath);
      throw new Error(`[STATE_CONFLICT] Novel '${slug}' is corrupted.`);
    }

    const { novel, migrated } = this.loadNovelFromData(data, filePath);
    this.novels.set(slug, novel);
    this.activeNovelId = slug;
    this.novelPaths.set(slug, filePath);
    this.audit(novel, novel.badge, "resume_novel", { slug });
    this.applyEnvBadge(novel);
    // REQ-173a — count this connection once before any tool services it.
    if (!novel.pending_workflow) this.countConnection(novel);
    // REQ-092e/f — persist a completed format migration before any later load
    // can re-run it (the v1 JSONL has already been consumed).
    if (migrated) this.saveNovel(novel);
    this.checkWorkflowStaleness(novel);
    return novel;
  }

  // REQ-088 — activate an already-hydrated Novel by its internal slug (registry
  // key). Used by the TTRPG_NOVEL startup auto-load so a save file whose name
  // diverges from its internal slug is activated without a second file read.
  // Audits the resume and, when hydration restored from a backup, emits the
  // `[restored-from-backup]` entry naming the backup index (REQ-238/T276).
  activateHydratedNovel(slug: string): NovelState {
    const novel = this.novels.get(slug);
    if (!novel) throw new Error(`[STATE_CONFLICT] Novel '${slug}' is not hydrated.`);
    this.activeNovelId = slug;
    // REQ-173a — a hydrated startup Novel counts this connection once.
    if (!novel.pending_workflow) this.countConnection(novel);
    const restoredIndex = novel.state_regression?.backup_index ?? null;
    this.audit(novel, novel.badge, "resume_novel", restoredIndex !== null
      ? { slug, restored_from_backup: restoredIndex }
      : { slug });
    this.checkWorkflowStaleness(novel);
    return novel;
  }

  // REQ-565 — bundled starter Novel. On the first boot of a data directory that
  // holds neither the starter save nor its sentinel, copy the packaged artifact
  // into novels/ and write a sentinel so a deleted starter is not re-created.
  // Atomic, never-fatal, opt-out via TTRPG_STARTER_NOVEL=off. Runs before
  // hydration so a fresh install lists the tutorial immediately.
  seedStarterNovel(): void {
    const setting = (process.env.TTRPG_STARTER_NOVEL ?? this.starterStatus.slug).trim();
    this.starterStatus = { slug: setting, seeded: false, skipped: null };
    const lower = setting.toLowerCase();
    if (lower === "off" || lower === "none" || lower === "false") {
      this.starterStatus.skipped = "opt-out";
      return;
    }
    try {
      const sentinel = path.join(this.stateDir, "starter-seeded.json");
      const novelsDir = path.join(this.stateDir, "novels");
      const target = path.join(novelsDir, `${setting}.json`);
      if (fs.existsSync(sentinel)) {
        this.starterStatus.skipped = "already-seeded";
        return;
      }
      if (fs.existsSync(target)) {
        this.writeStarterSentinel(sentinel, setting);
        this.starterStatus.skipped = "already-present";
        return;
      }
      const asset = path.join(import.meta.dirname, "..", "..", "content", `${setting}.json`);
      if (!fs.existsSync(asset)) {
        this.starterStatus.skipped = "asset-missing";
        return;
      }
      fs.mkdirSync(novelsDir, { recursive: true });
      const tmp = `${target}.seed.tmp`;
      fs.copyFileSync(asset, tmp);
      fs.renameSync(tmp, target);
      this.writeStarterSentinel(sentinel, setting);
      this.starterStatus.seeded = true;
    } catch (e) {
      this.starterStatus.skipped = `error: ${(e as Error).message}`;
      process.stderr.write(`[holonovel] starter Novel seed failed: ${(e as Error).message}\n`);
    }
  }

  // REQ-565 — best-effort sentinel; a failed write only risks a re-seed.
  private writeStarterSentinel(sentinelPath: string, slug: string): void {
    try {
      fs.mkdirSync(this.stateDir, { recursive: true });
      const tmp = `${sentinelPath}.tmp`;
      fs.writeFileSync(
        tmp,
        JSON.stringify({ slug, seeded_at: new Date().toISOString(), version: SPEC_VERSION }, null, 2) + "\n",
        "utf-8",
      );
      fs.renameSync(tmp, sentinelPath);
    } catch { /* sentinel is best-effort; a failed write only risks a re-seed */ }
  }

  // REQ-065 — hydrate the in-memory Novel registry from the on-disk novels/
  // directory at startup so list_novels reflects disk without an explicit
  // resume. Loads each save file (falling back to its .bak on a checksum
  // mismatch) without activating a Novel, auditing, or bumping session count.
  //
  // Keying note: the registry is keyed by each Novel's *internal* slug (from
  // data.slug, falling back to the filename), so list/info/create/switch/
  // archive/rename/resume all agree even when a save file's name diverges from
  // its slug (e.g. a file copied in by consolidate-novels.ts). Duplicate
  // internal slugs resolve deterministically: the canonical `<slug>.json`
  // filename wins; otherwise the first file in sorted order is kept.
  //
  // REQ-193a/REQ-224a — hydration is not a "connection" to a Novel, so it
  // deliberately does NOT advance the pending-workflow staleness counter.
  hydrateNovelsFromDisk(): void {
    const dir = path.join(this.stateDir, "novels");
    let entries: string[];
    try {
      entries = fs.readdirSync(dir);
    } catch {
      return; // no novels dir yet — nothing to hydrate
    }
    entries = entries.filter((f) => f.endsWith(".json")).sort();
    const canonicalKeys = new Set<string>();
    for (const file of entries) {
      const fileSlug = file.slice(0, -".json".length);
      const filePath = path.join(dir, file);
      let data: any;
      let primaryData: any = null;
      let compressedPrimary = false;
      try {
        const read = this.readNovelData(filePath);
        data = read.data;
        primaryData = data;
        compressedPrimary = read.compressed;
      } catch {
        data = null; // structurally corrupt primary — fall through to backup restore
      }
      if (data !== null) this.noteCompressionMismatch(fileSlug, compressedPrimary);
      let restoredIndex: number | null = null;
      // REQ-238a — a structural JSON error or checksum mismatch triggers the
      // rotated-backup restore chain; no valid backup → the corrupt-novel path.
      if (data === null || !this.hasValidChecksum(data)) {
        const restored = this.restoreFromBackups(filePath);
        if (!restored) {
          const reason = data === null ? "unparseable JSON, no valid backup" : "checksum mismatch, no valid backup";
          this.markCorrupt(fileSlug, reason, filePath);
          continue;
        }
        data = restored.data;
        restoredIndex = restored.index;
      }
      let novel: NovelState;
      let migrated = false;
      // REQ-406 — compute the regression from the raw payloads, before the
      // loader's migration may append a [migration-missing-audit] entry.
      const regression = restoredIndex !== null ? this.computeStateRegression(primaryData ?? data, data) : null;
      try {
        const loaded = this.loadNovelFromData(data, filePath);
        novel = loaded.novel;
        migrated = loaded.migrated;
      } catch (e) {
        this.markCorrupt(fileSlug, `load failed: ${(e as Error).message}`, filePath);
        continue;
      }
      if (regression) {
        novel.state_regression = {
          ...regression,
          backup_index: restoredIndex!,
          recorded_at: new Date().toISOString(),
        };
        this.restoredThisSession.add(novel.slug);
      }
      const key = novel.slug || fileSlug;
      if (this.novels.has(key)) {
        const candidateCanonical = fileSlug === key;
        const existingCanonical = canonicalKeys.has(key);
        if (candidateCanonical && !existingCanonical) {
          this.novels.set(key, novel); // canonical filename displaces a misnamed copy
          this.novelPaths.set(key, filePath);
          canonicalKeys.add(key);
        }
        process.stderr.write(`[holonovel] hydration: duplicate slug '${key}' — skipped '${file}'.\n`);
        continue;
      }
      this.novels.set(key, novel);
      this.novelPaths.set(key, filePath);
      if (fileSlug === key) canonicalKeys.add(key);
      // REQ-092e/f — persist a completed migration unless this Novel arrived
      // through the backup-restore path (which must not rotate its chain here)
      // or startup reconciliation is switched off (REQ-651): with the switch
      // off the adopted log stays in memory and the first ordinary save
      // persists it, so the file is untouched at boot.
      if (migrated && !this.restoredThisSession.has(key) && autoMigrateEnabled()) this.saveNovel(novel);
    }
    // REQ-238 / TTRPG_NOVEL_RETENTION_DAYS — purge expired .trash entries at
    // startup. A retention of 0 (the default) disables purging.
    this.cleanupExpiredTrash();
  }

  private loadNovelFromData(data: any, filePath?: string): { novel: NovelState; migrated: boolean } {
    // REQ-423 — a Novel written under a prior (or absent) data-format
    // fingerprint is flagged [data-stale]; it still loads per REQ-065.
    if (data.data_format !== DATA_FORMAT) {
      const reason = data.data_format
        ? "data-format fingerprint mismatch"
        : "missing data-format fingerprint";
      this.staleData.set(`novel:${data.slug}`, reason);
      this.staleDetail.set(`novel:${data.slug}`, { stored: data.data_format ?? null, current: DATA_FORMAT, reason });
    }
    // REQ-092e/f/g — bring the payload to the current on-disk format before the
    // loader reads it; a v1 Novel may adopt (and delete) its JSONL audit log.
    const storedFormat = typeof data?.novel_format_version === "number" ? data.novel_format_version : 1;
    const futureFormat = isFutureFormatVersion(storedFormat);
    const migration = this.migrateNovelFormat(data, filePath);
    data = migrateNovelData(data);
    // REQ-241d — decode checkpoint states after migration; a future-format
    // payload stays untouched on load so its read-only bytes remain identical.
    const decodedCheckpoints = futureFormat
      ? (data.checkpoints ?? [])
      : decodeCheckpointsForLoad(
          data.checkpoints ?? [],
          "checkpoints",
          filePath,
          typeof data.slug === "string" ? data.slug : undefined,
        );
    const novel: NovelState = {
      slug: data.slug,
      name: data.name,
      ruleset: data.ruleset ?? null,
      badge: data.badge,
      entities: new Map(Object.entries(data.entities ?? {}) as any),
      active_entity_id: data.active_entity_id ?? null,
      npcs: new Map(Object.entries(data.npcs ?? {}) as any),
      scene_description: data.scene_description ?? "",
      scene_location: data.scene_location,
      scene_time_of_day: deriveClock(clockFromJSON(data.clock, data.scene_time_of_day)).period,
      scene_atmosphere: data.scene_atmosphere,
      scene_history: data.scene_history ?? [],
      scene_beat: data.scene_beat ?? "",
      scene_tick: typeof data.scene_tick === "number" ? data.scene_tick : 0,
      scene_type: normalizeSceneType(data.scene_type),
      narrative_directive: data.narrative_directive ?? "",
      combat: data.combat ?? null,
      countdowns: new Map(Object.entries(data.countdowns ?? {}) as any),
      lore: new Map(Object.entries(data.lore ?? {}) as any),
      briefing_assembly_count: data.briefing_assembly_count ?? 0,
      player_signals: data.player_signals ?? {},
      adventure_slug: data.adventure_slug ?? null,
      generated_adventure: data.generated_adventure ?? null,
      audit_log: data.audit_log ?? [],
      audit_archive: data.audit_archive ?? [],
      undo_stacks: {
        player: data.undo_stacks?.player ?? [],
        game_master: data.undo_stacks?.game_master ?? [],
        observer: data.undo_stacks?.observer ?? [],
        none: data.undo_stacks?.none ?? data.undo_stacks?.null ?? [],
      },
      redo_stacks: {
        player: data.redo_stacks?.player ?? [],
        game_master: data.redo_stacks?.game_master ?? [],
        observer: data.redo_stacks?.observer ?? [],
        none: data.redo_stacks?.none ?? data.redo_stacks?.null ?? [],
      },
      briefing_order: data.briefing_order ?? [],
      action_patterns_enabled: data.action_patterns_enabled ?? false,
      session_zero_completed: data.session_zero_completed ?? false,
      characters_present: data.characters_present ?? false,
      characters_present_ids: data.characters_present_ids ?? null,
      social_cast: data.social_cast ?? { strategy: "natural", order: [], muted: [], spoken: [], selected: null },
      adventure_set: data.adventure_set ?? false,
      pending_workflow: data.pending_workflow ?? null,
      connection_counter: data.connection_counter ?? 0,
      pending_staleness_counter: data.pending_staleness_counter ?? 0,
      pov_mode: data.pov_mode ?? "character",
      autonomy: normalizeAutonomy(data.autonomy),
      help_category_overrides: data.help_category_overrides ?? {},
      story_journal: data.story_journal ?? [],
      factions: data.factions ?? [],
      secrets: data.secrets ?? [],
      relationships: data.relationships ?? [],
      gm_context: data.gm_context ?? {},
      constraint_overrides: data.constraint_overrides ?? [],
      synthesis_activated: normalizeActivationMap(data.synthesis_activated),
      synthesis_deactivated: normalizeActivationMap(data.synthesis_deactivated),
      synthesis_module_enabled: data.synthesis_module_enabled ?? {},
      player_synthesis: data.player_synthesis ?? {},
      synthesis: data.synthesis ?? null,
      ruling_ledger: data.ruling_ledger ?? [],
      campaign_memory: data.campaign_memory ?? [],
      compression_ladder: data.compression_ladder ?? emptyCompressionLadder(),
      notes: data.notes ?? [],
      vows: data.vows ?? [],
      checkpoints: decodedCheckpoints,
      description: data.description ?? "",
      genre: data.genre ?? "",
      adventure_index: data.adventure_index ?? null,
      adventure_scene_waypoint: data.adventure_scene_waypoint ?? null,
      world: worldFromJSON(data.world), clock: clockFromJSON(data.clock, data.scene_time_of_day),
      story_beats: data.story_beats ?? [],
      pacing_counter: data.pacing_counter ?? 0,
      pacing_autonomy_fired: data.pacing_autonomy_fired ?? false,
      scene_transition_count: data.scene_transition_count ?? 0,
      faction_autonomous_ticks: data.faction_autonomous_ticks ?? {},
      npc_goal_suggestions: data.npc_goal_suggestions ?? [],
      world_in_motion: data.world_in_motion ?? [],
      voice_corrections_this_session: data.voice_corrections_this_session ?? 0,
      auto_record: data.auto_record ?? autoRecordDefaultFromEnv(),
      format_version: data.novel_format_version ?? 1,
      session_no_mutation_windows: data.session_no_mutation_windows ?? [],
      state_regression: data.state_regression ?? null,
      last_mutation_at: data.last_mutation_at ?? null,
      mutation_counts_by_group: data.mutation_counts_by_group ?? {},
      uncommitted_rolls: data.uncommitted_rolls ?? [],
      metadata: { ...(data.metadata ?? {}), sessions: data.metadata?.sessions ?? [] },
      active_session_id: data.active_session_id ?? null,
      pending_vow_countdown_suggestion: data.pending_vow_countdown_suggestion ?? null,
      codex_sources: data.codex_sources ?? [],
      fate: normalizeFateState(data.fate),
      ironsworn: normalizeIronswornState(data.ironsworn),
      forged: normalizeForgedState(data.forged),
      event_log: data.event_log ?? [],
      branch_lineage: data.branch_lineage ?? { parent_slug: null, branch_point: null },
      evidence: data.evidence ?? [],
      belief_state: data.belief_state ?? [],
      causal_slots: data.causal_slots ?? [],
      transition_ledger: data.transition_ledger ?? [],
      supplementary_rulesets: data.supplementary_rulesets ?? [],
      agent_tasks: data.agent_tasks ?? [],
      perception_ledger: (data.perception_ledger ?? []).map(normalizePerceptionRecord),
      subjective_memory: (data.subjective_memory ?? []).map((raw: any, index: number) => normalizeSubjectiveRecord(raw, index)),
      subjective_reinforcement: (data.subjective_reinforcement ?? []).map((raw: any, index: number) => normalizeReinforcementEntry(raw, index)),
      identities: normalizeIdentityMap(data.identities),
      corpus_documents: data.corpus_documents ?? [],
      corpus_access: data.corpus_access ?? [],
      corpus_consumption: data.corpus_consumption ?? [],
    };
    // REQ-092e/092g — retain unknown top-level fields across a load-and-save.
    (novel as any).future_fields = captureFutureFields(data, novel);
    syncDerivedGmContext(novel);
    migrateStateDigestProjection(novel);
    // REQ-092f — a v1 Novel with no usable audit sidecar keeps an empty log and
    // records why, so an operator can see the gap (never a silent discard).
    if (migration.missingAuditReason) {
      this.audit(novel, novel.badge, "migration_missing_audit", { reason: migration.missingAuditReason }, "[migration-missing-audit]");
    }
    return { novel, migrated: migration.migrated };
  }

  // REQ-092e/f/g — on-disk format version gate. Returns whether the payload was
  // migrated and, when the legacy audit sidecar is unusable, the reason the
  // [migration-missing-audit] entry records.
  private migrateNovelFormat(data: any, filePath: string | undefined): { migrated: boolean; missingAuditReason: string | null } {
    const stored = typeof data?.novel_format_version === "number" ? data.novel_format_version : 1;
    if (isFutureFormatVersion(stored)) {
      // REQ-092g — newer format: load with the graceful rules; the warning
      // stays active until the stored version matches the server's.
      const slug = data.slug ?? "(unknown)";
      this.formatFuture.set(slug, stored);
      if (filePath) this.formatFuturePaths.set(slug, filePath);
      return { migrated: false, missingAuditReason: null };
    }
    if (stored >= NOVEL_FORMAT_VERSION) return { migrated: false, missingAuditReason: null };
    if (stored >= 2) { data.novel_format_version = NOVEL_FORMAT_VERSION; return { migrated: true, missingAuditReason: null }; }
    // REQ-092f — v1 auto-migration. The sidecar is plain JSONL even when the
    // primary is compressed (compression arrived after the log was split out).
    const sidecar = filePath ? filePath.replace(/\.json$/, ".audit.jsonl") : null;
    let adopted: any[] | null = null;
    let missingAuditReason: string | null = null;
    if (sidecar && fs.existsSync(sidecar)) {
      try {
        const entries = fs.readFileSync(sidecar, "utf-8")
          .split("\n")
          .filter((line) => line.trim().length > 0)
          .map((line) => JSON.parse(line));
        if (this.auditChainBreak(entries) === -1) {
          adopted = entries;
          // REQ-092f/REQ-651 — the sidecar is removed only after a successful
          // primary write carries the adopted log, so an exit before that write
          // leaves the v1 file and its log intact for the next boot.
          this.pendingAuditSidecars.add(sidecar);
        } else {
          // Never destroy an unverified log (REQ-092c); load empty and say why.
          missingAuditReason = "chain_invalid";
        }
      } catch {
        missingAuditReason = "chain_invalid";
      }
    } else {
      missingAuditReason = "no_audit_sidecar";
    }
    data.audit_log = adopted ?? [];
    data.novel_format_version = NOVEL_FORMAT_VERSION;
    return { migrated: true, missingAuditReason };
  }

  switchNovel(slug: string): NovelState {
    if (!this.novels.has(slug) && !fs.existsSync(path.join(this.stateDir, "novels", `${slug}.json`))) {
      throw new Error(`[STATE_CONFLICT] Novel '${slug}' does not exist.`);
    }
    if (!this.novels.has(slug)) {
      return this.resumeNovel(slug);
    }
    this.activeNovelId = slug;
    const novel = this.novels.get(slug)!;
    this.applyEnvBadge(novel);
    return novel;
  }

  renameNovel(novel: NovelState, newSlug: string): NovelState {
    const oldSlug = novel.slug;
    // REQ-256 — refuse a rename onto an existing slug (in-memory or on disk)
    // rather than silently overwriting the target's save file.
    if (newSlug !== oldSlug && (this.novels.has(newSlug) || fs.existsSync(path.join(this.stateDir, "novels", `${newSlug}.json`)))) {
      throw new Error(`[STATE_CONFLICT] Novel '${newSlug}' already exists.`);
    }
    novel.slug = newSlug;
    novel.name = newSlug;
    this.novels.delete(oldSlug);
    this.novels.set(newSlug, novel);
    this.novelPaths.delete(oldSlug);
    this.novelPaths.set(newSlug, path.join(this.stateDir, "novels", `${newSlug}.json`));
    if (this.activeNovelId === oldSlug) this.activeNovelId = newSlug;
    this.audit(novel, novel.badge, "rename_novel", { from: oldSlug, to: newSlug });
    this.saveNovel(novel);
    return novel;
  }

  // REQ-088/REQ-620 — drop a Novel's recorded filename mapping when an
  // artifact is removed out-of-band (no trash move), so a later install of the
  // same slug writes the canonical `<slug>.json` instead of a stale path.
  forgetNovelPath(slug: string): void {
    this.novelPaths.delete(slug);
  }

  // REQ-117 — Novel retention period: ended Novels move to .trash/ and are
  // excluded from resume_novel; retention is configurable via
  // TTRPG_NOVEL_RETENTION_DAYS (cleanupExpiredTrash).
  // REQ-140 / REQ-117 — dispose an ended Novel. The primary rename is the
  // commit point and runs LAST: any earlier failure leaves the Novel live and
  // on disk, so the caller can report the path and keep the record truthful.
  // Returns every destination actually written.
  endNovel(novel: NovelState): { trashPaths: string[] } {
    const trashDir = path.join(this.stateDir, ".trash");
    fs.mkdirSync(trashDir, { recursive: true });
    const stamp = Date.now();
    const novelFile = path.join(this.stateDir, "novels", `${novel.slug}.json`);
    if (!fs.existsSync(novelFile)) {
      throw new Error(`[STATE_CONFLICT] Novel file is already absent; nothing to dispose.`);
    }
    const trashPaths: string[] = [];
    const move = (from: string, to: string): void => {
      try {
        fs.renameSync(from, to);
      } catch (e: any) {
        throw new Error(`[STATE_CONFLICT] Could not move '${from}' to '${to}': ${e?.message ?? e}`);
      }
      trashPaths.push(to);
    };
    // REQ-238b — move the whole backup chain (`.bak.N` + legacy `.bak`) to trash
    // alongside the primary so no orphaned backups survive an ended Novel.
    for (const bakPath of this.backupFilesOnDisk(novelFile)) {
      const suffix = bakPath.slice(novelFile.length);
      move(bakPath, path.join(trashDir, `${novel.slug}-${stamp}.json${suffix}`));
    }
    const archiveDir = path.join(this.stateDir, "archive");
    if (fs.existsSync(archiveDir)) {
      for (const entry of fs.readdirSync(archiveDir)) {
        if (entry.startsWith(`${novel.slug}-`) || entry === `${novel.slug}.json`) {
          move(path.join(archiveDir, entry), path.join(trashDir, `archived-${entry}`));
        }
      }
    }
    // Commit point: the primary leaves the live path last.
    move(novelFile, path.join(trashDir, `${novel.slug}-${stamp}.json`));
    this.novels.delete(novel.slug);
    this.novelPaths.delete(novel.slug);
    if (this.activeNovelId === novel.slug) {
      this.activeNovelId = null;
    }
    return { trashPaths };
  }

  // REQ-334 — Novel archive: move a Novel to .holonovel-state/archive/.
  // Archived Novels are read-only long-term references, never auto-deleted.
  archiveNovel(slug: string): { archived: boolean; at: string } {
    const novelFile = path.join(this.stateDir, "novels", `${slug}.json`);
    if (!fs.existsSync(novelFile)) throw new Error(`[STATE_CONFLICT] Novel '${slug}' does not exist on disk.`);
    const archiveDir = path.join(this.stateDir, "archive");
    fs.mkdirSync(archiveDir, { recursive: true });
    const target = path.join(archiveDir, `${slug}.json`);
    // REQ-334b — archived Novels are long-term reference files, never
    // auto-deleted. Refuse rather than overwrite an existing archived copy
    // (and its backup chain); a same-slug Novel can be created after the first
    // archive, so this collision is reachable.
    const collisions = [target, ...this.backupFilesOnDisk(novelFile).map((bakPath) => target + bakPath.slice(novelFile.length))]
      .filter((candidate) => fs.existsSync(candidate));
    if (collisions.length > 0) {
      throw new Error(`[STATE_CONFLICT] An archived Novel '${slug}' already exists at ${collisions[0]}. Corrective action: rename this Novel with manage_novel (action: rename) and archive the renamed slug, or unarchive the archived copy first with manage_archive (action: unarchive).`);
    }
    fs.renameSync(novelFile, target);
    // REQ-334 — move the backup chain alongside the archived primary.
    for (const bakPath of this.backupFilesOnDisk(novelFile)) {
      const suffix = bakPath.slice(novelFile.length);
      const dest = target + suffix;
      fs.renameSync(bakPath, dest);
    }
    this.novels.delete(slug);
    this.novelPaths.delete(slug);
    if (this.activeNovelId === slug) this.activeNovelId = null;
    return { archived: true, at: new Date().toISOString() };
  }

  unarchiveNovel(slug: string): NovelState {
    const archiveFile = path.join(this.stateDir, "archive", `${slug}.json`);
    if (!fs.existsSync(archiveFile)) throw new Error(`[STATE_CONFLICT] Novel '${slug}' is not archived.`);
    const novelsDir = path.join(this.stateDir, "novels");
    fs.mkdirSync(novelsDir, { recursive: true });
    const target = path.join(novelsDir, `${slug}.json`);
    if (fs.existsSync(target)) throw new Error(`[STATE_CONFLICT] Novel '${slug}' already exists as active.`);
    fs.renameSync(archiveFile, target);
    // REQ-334 — restore the backup chain alongside the unarchived primary.
    for (const bakPath of this.backupFilesOnDisk(archiveFile)) {
      const suffix = bakPath.slice(archiveFile.length);
      const dest = target + suffix;
      if (fs.existsSync(dest)) fs.unlinkSync(dest);
      fs.renameSync(bakPath, dest);
    }
    this.novelPaths.set(slug, target);
    return this.resumeNovel(slug);
  }

  archivedNovels(): Array<{ slug: string; archived_at: string }> {
    const archiveDir = path.join(this.stateDir, "archive");
    if (!fs.existsSync(archiveDir)) return [];
    return fs.readdirSync(archiveDir)
      .filter((f) => f.endsWith(".json") && !f.endsWith(".json.bak"))
      .map((f) => {
        const stat = fs.statSync(path.join(archiveDir, f));
        return { slug: f.replace(/\.json$/, ""), archived_at: stat.mtime.toISOString() };
      });
  }

  cleanupExpiredTrash(): void {
    const trashDir = path.join(this.stateDir, ".trash");
    if (!fs.existsSync(trashDir)) return;
    const retentionDays = parseInt(process.env.TTRPG_NOVEL_RETENTION_DAYS ?? "0", 10);
    if (!retentionDays || retentionDays <= 0) return;
    const cutoff = Date.now() - retentionDays * 86400_000;
    for (const entry of fs.readdirSync(trashDir)) {
      const full = path.join(trashDir, entry);
      const stat = fs.statSync(full);
      if (stat.mtimeMs < cutoff) {
        fs.unlinkSync(full);
      }
    }
  }

  // ── Snapshots, Undo, Redo ─────────────────────────────────────

  // Capture a pre-workflow snapshot (REQ-042b/d): a full Novel-state clone with
  // the workflow start timestamp. Persisted alongside the pending decision so
  // respond(cancel) or staleness auto-cancel can restore it after a restart.
  captureWorkflowSnapshot(novel: NovelState): WorkflowSnapshot {
    // The connection that raises the workflow is connection 1 for staleness
    // accounting (REQ-224, T266): the workflow survives the first N connections
    // and auto-cancels on the (N+1)th.
    novel.connection_counter = (novel.connection_counter ?? 0) + 1;
    novel.pending_staleness_counter = 1;
    return {
      timestamp: new Date().toISOString(),
      state: JSON.parse(JSON.stringify(novelToSnapshotJSON(novel))),
    };
  }

  // Restore the pre-workflow snapshot over all Novel-tier fields, clear the
  // pending workflow, and reset the staleness counter (REQ-042b, REQ-224a).
  // The audit entry is the caller's responsibility (explicit cancel vs. stale
  // differ in their entry tags). Returns the restored snapshot for audit text.
  restoreFromSnapshot(novel: NovelState, snapshot: WorkflowSnapshot | null): { timestamp: string } {
    let timestamp = snapshot?.timestamp ?? new Date().toISOString();
    if (snapshot?.state) {
      const restored = novelFromJSON(snapshot.state);
      // Preserve the undo/redo stacks and audit log from the *pre-restore*
      // novel — REQ-041 keeps workflow cancellation independent of undo, and
      // the snapshot omits stacks/bookkeeping by design.
      const undoStacks = novel.undo_stacks;
      const redoStacks = novel.redo_stacks;
      const auditLog = novel.audit_log;
      const connectionCounter = novel.connection_counter;
      applyNovelState(novel, restored, "undo");
      novel.undo_stacks = undoStacks;
      novel.redo_stacks = redoStacks;
      novel.audit_log = auditLog;
      novel.connection_counter = connectionCounter;
      timestamp = snapshot!.timestamp;
    }
    novel.pending_workflow = null;
    novel.pending_staleness_counter = 0;
    return { timestamp };
  }

  // REQ-224a/b: on each new connection to a Novel with a pending workflow,
  // increment the staleness counter. When it reaches TTRPG_WORKFLOW_STALENESS_CONNECTIONS
  // (default 5), auto-cancel with the same behavior as respond("cancel"), but
  // tagged [workflow-stale]. A threshold of 0 disables detection. Returns a
  // non-null description when an auto-cancel occurred.
  checkWorkflowStaleness(novel: NovelState): string | null {
    const threshold = parseInt(process.env.TTRPG_WORKFLOW_STALENESS_CONNECTIONS ?? "5", 10);
    if (threshold <= 0) return null;
    if (!novel.pending_workflow) return null;

    novel.connection_counter = (novel.connection_counter ?? 0) + 1;
    novel.pending_staleness_counter = (novel.pending_staleness_counter ?? 0) + 1;

    const counter = novel.pending_staleness_counter;
    const decision = novel.pending_workflow.decision;
    if (counter < threshold) {
      this.saveNovel(novel);
      return null;
    }

    // Auto-cancel: restore the pre-workflow snapshot and emit a [workflow-stale]
    // audit entry distinct from explicit cancellation (REQ-224a).
    const snapshot = novel.pending_workflow.snapshot;
    const baseline = novel.pending_staleness_counter;
    this.restoreFromSnapshot(novel, snapshot);
    // restoreFromSnapshot resets the counter; carry the value into the audit text.
    this.audit(novel, novel.badge, "workflow_stale", {
      decision,
      connections: baseline,
      timestamp: snapshot?.timestamp ?? null,
    }, "[workflow-stale]");
    this.saveNovel(novel);
    return `Workflow '${decision}' auto-cancelled after ${baseline} connections (staleness threshold ${threshold}).`;
  }

  // REQ-041a — undo reaches the newest snapshot under any badge, so snapshots
  // need a total order. The sequence lives on the snapshot clone (never in
  // live state, never in the state hash) and always exceeds every snapshot
  // currently stacked. Numbers may be recycled after a pop; a popped snapshot
  // never re-enters an undo stack, so that is harmless.
  private nextSnapshotSeq(novel: NovelState): number {
    let max = 0;
    for (const key of Object.keys(novel.undo_stacks)) {
      for (const snapshot of novel.undo_stacks[key] as any[]) {
        const seq = typeof snapshot?._snapshot_seq === "number" ? snapshot._snapshot_seq : 0;
        if (seq > max) max = seq;
      }
    }
    return max + 1;
  }

  private stampSnapshot(novel: NovelState, snapshot: any): any {
    snapshot._snapshot_seq = this.nextSnapshotSeq(novel);
    return snapshot;
  }

  // REQ-041a comparator: sequence first, then the pre-mutation timestamp carried
  // by the clone, then a fixed badge order with the caller first (legacy saves
  // carry no sequence, so they can only win when nothing stamped exists).
  private snapshotIsNewer(
    candidate: any,
    incumbent: any,
    candidateBadge: Badge,
    incumbentBadge: Badge,
    caller: Badge,
  ): boolean {
    const seq = (snapshot: any) =>
      typeof snapshot?._snapshot_seq === "number" ? snapshot._snapshot_seq : 0;
    if (seq(candidate) !== seq(incumbent)) return seq(candidate) > seq(incumbent);
    const at = (snapshot: any) => {
      const parsed = Date.parse(snapshot?.last_mutation_at ?? "");
      return Number.isFinite(parsed) ? parsed : 0;
    };
    if (at(candidate) !== at(incumbent)) return at(candidate) > at(incumbent);
    const rank = (badge: Badge) =>
      badge === caller ? 0 : 1 + (["player", "game_master", "observer", "none"] as Badge[]).indexOf(badge);
    return rank(candidateBadge) < rank(incumbentBadge);
  }

  private newestUndoSnapshot(novel: NovelState, caller: Badge): { badge: Badge; snapshot: any } | null {
    let best: { badge: Badge; snapshot: any } | null = null;
    for (const key of Object.keys(novel.undo_stacks) as Badge[]) {
      const stack = novel.undo_stacks[key];
      if (!stack || stack.length === 0) continue;
      const candidate = stack[stack.length - 1];
      if (!best || this.snapshotIsNewer(candidate, best.snapshot, key, best.badge, caller)) {
        best = { badge: key, snapshot: candidate };
      }
    }
    return best;
  }

  // REQ-196h — the mutation that follows a snapshot appends its audit entry
  // after this length, so undo can name the mutation it reverses without
  // mistaking a later bookkeeping or badge-switch entry for it.
  private mutationToolSince(novel: NovelState, from: number): string {
    const start = Math.max(0, Math.min(from, novel.audit_log.length));
    for (let i = start; i < novel.audit_log.length; i++) {
      const tool = (novel.audit_log[i] as any)?.tool;
      if (typeof tool === "string" && !tool.startsWith("[")) return tool;
    }
    return "";
  }

  private lastMutationTool(novel: NovelState): string {
    for (let i = novel.audit_log.length - 1; i >= 0; i--) {
      const tool = (novel.audit_log[i] as any)?.tool;
      if (typeof tool === "string" && !tool.startsWith("[")) return tool;
    }
    return "";
  }

  snapshot(novel: NovelState, badge: Badge): void {
    const clone = JSON.parse(JSON.stringify(novelToSnapshotJSON(novel)));
    const stackKey = badge;
    this.stampSnapshot(novel, clone);
    (clone as any)._snapshot_audit_len = novel.audit_log.length;
    novel.undo_stacks[stackKey].push(clone);
    // REQ-041/REQ-129 — stack depth from TTRPG_MAX_SNAPSHOT_DEPTH (min 10).
    const depth = snapshotDepth();
    if (novel.undo_stacks[stackKey].length > depth) {
      const discarded = novel.undo_stacks[stackKey].shift();
      // REQ-041b — record what the ceiling discarded, naming the badge and the
      // discarded snapshot's timestamp. A full audit log refuses the entry
      // rather than exceeding TTRPG_AUDIT_MAX_ENTRIES (REQ-447).
      if (!this.auditLogAtCapacity(novel)) {
        this.appendAuditEntry(
          novel,
          badge,
          "[snapshot-truncated]",
          { badge, discarded_timestamp: (discarded as any)?.last_mutation_at ?? null },
          "[snapshot-truncated]",
        );
      }
    }
    novel.redo_stacks[stackKey] = [];
  }

  undo(novel: NovelState, badge: Badge): { data: any; label: string } | null {
    // REQ-041a — the most recent mutation under any badge, not just the caller's.
    const target = this.newestUndoSnapshot(novel, badge);
    if (!target) throw new Error("[STATE_CONFLICT] Nothing to undo.");

    const current = JSON.parse(JSON.stringify(novelToSnapshotJSON(novel)));
    const restore = novel.undo_stacks[target.badge].pop()!;
    // REQ-196h — name the mutation this snapshot precedes, not a later
    // badge-switch or bookkeeping entry; the redo snapshot carries it forward.
    const label = this.mutationToolSince(novel, Number((restore as any)?._snapshot_audit_len ?? 0))
      || this.lastMutationTool(novel);
    (current as any)._undone_tool = label;
    novel.redo_stacks[badge].push(current);

    const restored = novelFromJSON(restore);
    applyNovelState(novel, restored, "undo");
    this.saveNovel(novel);
    return { data: restore, label };
  }

  redo(novel: NovelState, badge: Badge): { data: any; label: string } | null {
    const stackKey = badge;
    const stack = novel.redo_stacks[stackKey];
    if (stack.length === 0) throw new Error("[STATE_CONFLICT] Nothing to redo.");

    const current = JSON.parse(JSON.stringify(novelToSnapshotJSON(novel)));
    this.stampSnapshot(novel, current);
    novel.undo_stacks[stackKey].push(current);

    const restore = stack.pop()!;
    const label = String((restore as any)?._undone_tool ?? "") || this.lastMutationTool(novel);
    const restored = novelFromJSON(restore);
    applyNovelState(novel, restored, "undo");
    this.saveNovel(novel);
    return { data: restore, label };
  }

  // ── Audit ─────────────────────────────────────────────────────

  // REQ-447 — audit-log growth cap: TTRPG_AUDIT_MAX_ENTRIES (0 = unlimited)
  // gates append; at capacity the server refuses new mutating calls.
  auditLogCapacity(): number {
    const cap = parseInt(process.env.TTRPG_AUDIT_MAX_ENTRIES ?? "0", 10);
    return Number.isFinite(cap) && cap > 0 ? cap : 0;
  }

  auditLogAtCapacity(novel: NovelState): boolean {
    const cap = this.auditLogCapacity();
    if (cap === 0) return false;
    return novel.audit_log.length >= cap;
  }

  // REQ-448 — security-relevant events are tagged in the chained audit log.
  private static readonly SECURITY_EVENT_TOOLS = new Set([
    "set_badge", "import_novel", "export_novel", "import_codex", "import_lore",
    "install_ruleset", "remove_ruleset", "reload_rulesets", "install_artifact", "remove_artifact",
    "archive_novel", "unarchive_novel",
    "end_novel", "clone_novel", "checkpoint_set", "checkpoint_restore",
  ]);

  audit(novel: NovelState, badge: Badge, tool: string, args: any, output_prefix?: string): void {
    // REQ-447 — refuse to append once the audit log is at capacity; the
    // caller surfaces [STATE_CONFLICT] before mutating (see index.ts audit()).
    // A first call after a session change also writes the REQ-237 boundary
    // marker, so the check reserves both entries rather than letting the
    // marker consume the last slot.
    const sessionId = process.env.TTRPG_SESSION_ID ?? `session-${novel.metadata.session_count + 1}`;
    const needed = novel.active_session_id !== sessionId ? 2 : 1;
    const cap = this.auditLogCapacity();
    if (cap > 0 && novel.audit_log.length + needed > cap) {
      throw new Error(`[ERROR] [STATE_CONFLICT] Audit log at capacity (${cap} entries). ${AUDIT_CAP_CORRECTIVE}`);
    }
    // REQ-237 — session segmentation: when the session id changes (first
    // mutating call after start/resume, or a new TTRPG_SESSION_ID), emit a
    // `[session-boundary]` marker entry and open a new session record.
    if (novel.active_session_id !== sessionId) {
      const prev = novel.active_session_id;
      const now = new Date().toISOString();
      const prevSession = prev ? novel.metadata.sessions.find((s) => s.session_id === prev) : undefined;
      if (prevSession) prevSession.timespan_end = now;
      novel.active_session_id = sessionId;
      novel.metadata.sessions.push({
        session_id: sessionId,
        entry_count: 0,
        timespan_start: now,
        timespan_end: null,
        combat_rounds: 0,
        significant_roll_count: 0,
        scene_transitions: 0,
      });
      // REQ-237a — the marker carries the session id, the first mutating
      // call's timestamp, and the previous session's last mutating entry (null
      // for the first session).
      const previousEntryAt = novel.audit_log.length > 0
        ? novel.audit_log[novel.audit_log.length - 1].timestamp
        : null;
      const marker: AuditEntry & { session_id?: string } = {
        timestamp: now,
        badge,
        tool: "[session-boundary]",
        args: JSON.stringify({ session_id: sessionId, started_at: now, ended_at: previousEntryAt }),
        output_prefix: "[session-boundary]",
        hash: "",
        notation: "? session boundary",
      };
      marker.session_id = sessionId;
      marker.hash = crypto.createHash("sha256").update((novel.audit_log.length > 0 ? novel.audit_log[novel.audit_log.length - 1].hash : "00000000") + marker.tool + marker.args).digest("hex").substring(0, 8);
      novel.audit_log.push(marker as AuditEntry);
    }
    this.appendAuditEntry(novel, badge, tool, args, output_prefix);
    const cur = novel.metadata.sessions.find((s) => s.session_id === novel.active_session_id);
    if (cur) {
      cur.entry_count++;
      if (tool === "advance_combat") cur.combat_rounds++;
      if (tool === "set_scene_state") cur.scene_transitions++;
    }
  }

  // REQ-041b — append a bookkeeping entry (the snapshot-truncation marker)
  // through the same hash chain without touching session counters: the entry
  // records an eviction, not a mutation, so it must not fabricate a session
  // boundary or inflate entry_count.
  private appendAuditEntry(novel: NovelState, badge: Badge, tool: string, args: any, outputPrefix?: string): void {
    const prevHash = novel.audit_log.length > 0 ? novel.audit_log[novel.audit_log.length - 1].hash : "00000000";
    novel.audit_log.push({
      timestamp: new Date().toISOString(),
      badge,
      tool,
      args: JSON.stringify(args),
      output_prefix: outputPrefix ?? "",
      hash: crypto.createHash("sha256").update(prevHash + tool + JSON.stringify(args)).digest("hex").substring(0, 8),
      security_event: StateManager.SECURITY_EVENT_TOOLS.has(tool) || undefined,
      notation: auditNotation(tool, args),
    });
  }

  auditForbidden(badge: Badge, tool: string, args: any): void {
    const novel = this.activeNovel;
    if (!novel) return;
    // REQ-447/REQ-448 — the cap is absolute: at capacity the boundary entry
    // cannot be written. The refusal still surfaces, and
    // `spec_health.audit_at_capacity` reports the state.
    if (this.auditLogAtCapacity(novel)) return;
    const prevHash = novel.audit_log.length > 0 ? novel.audit_log[novel.audit_log.length - 1].hash : "00000000";
    const entry: AuditEntry & { violation_type?: string } = {
      timestamp: new Date().toISOString(),
      badge,
      tool,
      args: JSON.stringify(args),
      output_prefix: "[BOUNDARY_VIOLATION]",
      hash: crypto.createHash("sha256").update(prevHash + tool + JSON.stringify(args)).digest("hex").substring(0, 8),
      security_event: true,
      notation: auditNotation(tool, args),
    };
    (entry as any).violation_type = "boundary";
    novel.audit_log.push(entry as AuditEntry);
  }

  // §5.19 REQ-401/403 — record a state-mutating write for the state_ledger
  // token and drift detection. `group` groups tools into the REQ-401 per-group
  // mutation counts (scene, journal, countdown, note, personality, npc, vow).
  recordMutation(novel: NovelState, _tool: string, group: string): void {
    // REQ-449 — excessive-agency mutation ceiling: when autonomy is full+auto,
    // consecutive mutations within one turn are bounded; exceeding the ceiling
    // surfaces a [NEED_INPUT] refusal before the mutation commits.
    const refusal = this.registerAiMutation(novel);
    if (refusal) throw new Error(refusal);
    const now = new Date().toISOString();
    novel.last_mutation_at = now;
    novel.mutation_counts_by_group[group] = (novel.mutation_counts_by_group[group] ?? 0) + 1;
    // REQ-404 — a committing mutation drains pending uncommitted-roll markers.
    novel.uncommitted_rolls = [];
    // REQ-403b — and closes the drift window's beat list.
    if (novel.gm_context) novel.gm_context.saved_beats = [];
    this.saveNovel(novel);
  }

  // REQ-401/REQ-403a — a context save is ledger-visible but is NOT a
  // story-state mutation: it advances neither `last_mutation_at` (so drift
  // survives the save) nor the uncommitted-roll drain (REQ-404), and it is not
  // subject to the REQ-449 AI agency ceiling.
  recordContextSave(novel: NovelState, suppliedBeats: string[] = []): void {
    const group = "context";
    // REQ-403b — accumulate the beat keys across the open drift window, so a
    // second save does not drop the beats that opened it. recordMutation
    // clears the list, which closes the window.
    const savedAt = novel.gm_context?.saved_at;
    const windowOpen = !novel.last_mutation_at
      || (!!savedAt && new Date(savedAt).getTime() > new Date(novel.last_mutation_at).getTime());
    const prior = windowOpen ? (novel.gm_context?.saved_beats ?? []) : [];
    if (novel.gm_context) novel.gm_context.saved_beats = [...new Set([...prior, ...suppliedBeats])];
    novel.mutation_counts_by_group[group] = (novel.mutation_counts_by_group[group] ?? 0) + 1;
    this.saveNovel(novel);
  }

  // REQ-449 — per-turn AI-initiated mutation counter. Counts only when the
  // Novel's autonomy is level=full with confirmation=auto; resets on scene
  // transition or combat-round resolution (the turn boundary).
  private aiMutationCount = 0;

  private autonomyCeiling(): number {
    const raw = parseInt(process.env.TTRPG_AUTONOMY_MUTATION_CEILING ?? "0", 10);
    return Number.isFinite(raw) && raw > 0 ? raw : 0;
  }

  registerAiMutation(novel: NovelState): string | null {
    const ceiling = this.autonomyCeiling();
    if (ceiling === 0) return null;
    if (novel.autonomy.level !== "full" || novel.autonomy.confirmation !== "auto") return null;
    this.aiMutationCount += 1;
    if (this.aiMutationCount <= ceiling) return null;
    this.aiMutationCount = 0;
    return `[ERROR] [NEED_INPUT] Excessive-agency mutation ceiling reached (${ceiling} per turn). Corrective action: review the pending mutations and advance the scene or lower scene (action: autonomy) level.`;
  }

  resetAiMutationTurn(): void {
    this.aiMutationCount = 0;
  }

  // §5.19 REQ-402 — close the current session window; record a no-mutation
  // window when the session produced zero state writes.
  closeSessionWindow(novel: NovelState, sessionId: string): void {
    const hasMutation = Object.keys(novel.mutation_counts_by_group).some((g) => novel.mutation_counts_by_group[g] > 0);
    if (!hasMutation && !novel.session_no_mutation_windows.includes(sessionId)) {
      novel.session_no_mutation_windows.push(sessionId);
    }
    novel.mutation_counts_by_group = {};
    novel.metadata.session_count += 1;
    this.saveNovel(novel);
  }

  // §5.19 REQ-403b — the TTRPG_STATE_GATE setting (off|warn|block) gates
  // session-close / context tools while state drift is active.
  stateGate(): "off" | "warn" | "block" {
    const v = process.env.TTRPG_STATE_GATE ?? "off";
    return v === "warn" || v === "block" ? v : "off";
  }

  stateDriftActive(novel: NovelState): boolean {
    const savedAt = novel.gm_context?.saved_at;
    if (!savedAt) return false;
    // REQ-403a — a context save on a Novel that has never recorded a
    // story-state mutation is drift: narration advanced before anything was
    // committed.
    if (!novel.last_mutation_at) return true;
    return new Date(savedAt).getTime() > new Date(novel.last_mutation_at).getTime();
  }

  // §5.19 REQ-406 — mark a load-from-backup with the content regression gap.
  markStateRegression(novel: NovelState, auditEntryCountGap: number, timestampGapMs: number): void {
    novel.state_regression = { audit_gap: auditEntryCountGap, timestamp_gap_ms: timestampGapMs, recorded_at: new Date().toISOString() };
    this.saveNovel(novel);
  }

  // REQ-239 — compact audit entries for sessions older than the retained
  // window into per-session summaries, remove the raw entries from `audit_log`,
  // and re-anchor the live segment's hash chain so verifyAuditChain stays valid.
  // REQ-590 — derive and persist the arc/campaign tiers. Called after
  // compaction and at session close so memory is usable without manual
  // compaction (the arc tier is empty until audit_archive exists).
  refreshCompressionLadder(novel: NovelState): void {
    const derivedAt = new Date().toISOString();
    novel.compression_ladder = novel.compression_ladder ?? emptyCompressionLadder();
    novel.compression_ladder.arc = deriveArcTier(
      novel.audit_archive ?? [],
      novel.event_log ?? [],
      parseInt(process.env.TTRPG_MEMORY_ARC_SESSIONS ?? "5", 10),
      derivedAt,
    );
    novel.compression_ladder.campaign = deriveCampaignTier(
      novel,
      parseInt(process.env.TTRPG_MEMORY_CAMPAIGN_MAX_FACTS ?? "40", 10),
      derivedAt,
    );
  }

  compactAuditLog(novel: NovelState, keepSessions: number): { sessions: number; entries: number } {
    novel.audit_archive = novel.audit_archive ?? [];
    const log = novel.audit_log;
    const boundaries: number[] = [];
    for (let i = 0; i < log.length; i++) if (log[i].tool === "[session-boundary]") boundaries.push(i);
    if (boundaries.length <= keepSessions) return { sessions: 0, entries: 0 };
    const cutIndex = boundaries[boundaries.length - keepSessions];
    const archived = boundaries.slice(0, boundaries.length - keepSessions);
    const significantRoll = (t: string) =>
      t === "fate_roll" || t === "ironsworn_move" || t === "ironsworn_progress_test" ||
      t === "forged_action_roll" || (t.includes("roll") && !t.includes("table"));
    let totalEntries = 0;
    for (let b = 0; b < archived.length; b++) {
      const start = archived[b];
      const end = b + 1 < archived.length ? archived[b + 1] : cutIndex;
      const slice = log.slice(start, end);
      const body = slice.filter((e) => e.tool !== "[session-boundary]");
      let sid = `session-${b + 1}`;
      try { sid = JSON.parse(slice[0]?.args ?? "{}").session_id ?? sid; } catch { /* malformed marker args → fallback id */ }
      // REQ-591 — capture source pointers before the raw slice is deleted.
      // Event ordinals inside the archived session's timestamp span are the
      // traversal targets; an empty span yields no pointers.
      const spanStart = slice[0]?.timestamp ?? "";
      const spanEnd = slice[slice.length - 1]?.timestamp ?? "";
      // The session window runs from its boundary to the next boundary (or,
      // for the last archived session, the first live entry). Event `at`
      // timestamps can land just after the session's final audit entry, so the
      // next-boundary bound is the authoritative upper edge.
      const nextBoundary = log[end]?.timestamp ?? "";
      const sourceOrdinals = spanStart
        ? (novel.event_log ?? [])
          .filter((e) => e.at >= spanStart && (nextBoundary ? e.at < nextBoundary : e.at <= spanEnd))
          .map((e) => e.ordinal)
        : [];
      novel.audit_archive.push({
        session_id: sid,
        timespan_start: spanStart,
        timespan_end: spanEnd,
        entry_count: body.length,
        confrontations: body.filter((e) => e.tool === "end_combat").length,
        significant_rolls: body.filter((e) => significantRoll(e.tool)).length,
        condition_changes: body.filter((e) => e.tool.includes("condition")).length,
        roster_changes: body.filter((e) => e.tool.includes("roster") || e.tool === "import_character" || e.tool === "create_character").length,
        scene_transitions: body.filter((e) => e.tool === "set_scene_state").length,
        source_ordinals: sourceOrdinals,
        source_sessions: [sid],
      });
      totalEntries += slice.length;
    }
    // REQ-590 — refresh the persisted arc and campaign tiers from the archive.
    this.refreshCompressionLadder(novel);
    novel.audit_log = log.slice(cutIndex);
    let prevHash = "00000000";
    for (const e of novel.audit_log) {
      e.hash = crypto.createHash("sha256").update(prevHash + e.tool + e.args).digest("hex").substring(0, 8);
      prevHash = e.hash;
    }
    return { sessions: archived.length, entries: totalEntries };
  }

  // REQ-240b — keep only the most recent `keepSessions` sessions' audit entries.
  // Used by `manage_archive (action: clone, trim_audit_sessions)`.
  trimAuditLogToSessions(log: AuditEntry[], keepSessions: number): AuditEntry[] {
    if (!Number.isInteger(keepSessions) || keepSessions < 1) return log;
    const boundaries: number[] = [];
    for (let i = 0; i < log.length; i++) if (log[i].tool === "[session-boundary]") boundaries.push(i);
    if (boundaries.length <= keepSessions) return log;
    return log.slice(boundaries[boundaries.length - keepSessions]);
  }

  verifyAuditChain(novel: NovelState): { valid: boolean; entries: number; first_broken_index?: number } {
    const entries = novel.audit_log;
    if (entries.length === 0) return { valid: true, entries: 0 };
    const broken = this.auditChainBreak(entries);
    return broken === -1
      ? { valid: true, entries: entries.length }
      : { valid: false, entries: entries.length, first_broken_index: broken };
  }

  // REQ-092f/REQ-601 — the audit hash-chain predicate, shared by verification
  // and the v1 JSONL migration so an adopted log is judged by the same rule.
  private auditChainBreak(entries: Array<{ tool: string; args: string; hash: string }>): number {
    let prevHash = "00000000";
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      const expected = crypto.createHash("sha256").update(prevHash + entry.tool + entry.args).digest("hex").substring(0, 8);
      if (entry.hash !== expected) return i;
      prevHash = entry.hash;
    }
    return -1;
  }

  getWisdomHealth(): any {
    const manifest = this.wisdomManifest;
    if (!manifest) return {
      wisdom_active: this.enriched,
      module_counts: {},
      stale_count: 0,
      activated_count: 0,
      fingerprint: null,
    };
    const cutoff = synthesisStaleCutoff();
    let staleCount = 0;
    let activatedCount = 0;
    const moduleCounts: Record<string, number> = {};
    const modules = ["voice_examples", "briefing_order", "lore_templates", "action_patterns", "supplementary_guidance", "adventure_advice", "narrative_voices"];
    for (const mod of modules) {
      // `briefing_order` is a single object and `adventure_advice` nests three
      // arrays; the remaining modules are arrays.
      let items: any[];
      if (mod === "briefing_order") items = manifest.briefing_order ? [manifest.briefing_order] : [];
      else if (mod === "adventure_advice") {
        const adv = manifest.adventure_advice ?? {};
        items = [...(adv.templates ?? []), ...(adv.scenario_starters ?? []), ...(adv.table_expansions ?? [])];
      } else {
        const raw = manifest[mod];
        items = Array.isArray(raw) ? raw : [];
      }
      moduleCounts[mod] = items.length;
      for (const item of items) {
        // REQ-160 — an item past TTRPG_SYNTHESIS_STALE_DAYS is stale. Items
        // without their own timestamp inherit the manifest's collected_at.
        if (isStaleItem(item, manifest, cutoff)) staleCount++;
        if (item.activated) activatedCount++;
      }
    }
    return {
      wisdom_active: this.enriched,
      module_counts: moduleCounts,
      stale_count: staleCount,
      activated_count: activatedCount,
      fingerprint: manifest._fingerprint ?? null,
    };
  }

  // ── Combat ────────────────────────────────────────────────────

  initCombat(novel: NovelState, participants: string[], dangers: { name: string; ac?: number; hp?: number; max_hp?: number; initiative_bonus?: number }[], seedStr?: string): CombatState {
    // REQ-157 — combat determinism: danger initiative draws use the per-call
    // seed's isolated PRNG (createRng), not advancing the session PRNG
    // position; same seed → same danger initiative across sessions.
    const turn_order: string[] = [];
    // Simple ordering: entities first, then dangers — no initiative rolling in ruleset-free mode
    for (const pid of participants) {
      if (!turn_order.includes(pid)) turn_order.push(pid);
    }
    if (seedStr) {
      // Deterministic danger initiative from the isolated per-call draw.
      const rng = createRng(`combat:${seedStr}`);
      const seeded = [...dangers].sort((a, b) => (rng.roll(20) + (a.initiative_bonus ?? 0)) - (rng.roll(20) + (b.initiative_bonus ?? 0))).reverse();
      for (const d of seeded) {
        if (!turn_order.includes(d.name)) turn_order.push(d.name);
      }
    } else {
      for (const d of dangers) {
        if (!turn_order.includes(d.name)) turn_order.push(d.name);
      }
    }

    const combat: CombatState = {
      participants,
      dangers: dangers.map(d => ({ ...d, hp: d.max_hp ?? d.hp ?? 1, max_hp: d.max_hp ?? d.hp ?? 1 })),
      round: 1,
      turn_order,
      current_turn: 0,
      active: true,
    };
    novel.combat = combat;
    this.audit(novel, novel.badge, "init_combat", { participants, dangers });
    return combat;
  }

  advanceCombat(novel: NovelState): CombatState {
    if (!novel.combat || !novel.combat.active) throw new Error("[STATE_CONFLICT] No active combat.");

    const combat = novel.combat;
    const currentName = combat.turn_order[combat.current_turn];

    // REQ-206 — combat-round condition expiry: conditions with a round duration
    // decrement when the affected participant's turn resolves, then expire at
    // zero (audited as [condition-expired]). No duration → no auto-expiry.
    const target = novel.entities.get(currentName) ?? novel.npcs.get(currentName);
    if (target && target.condition_rounds) {
      for (const [cond, remaining] of Object.entries(target.condition_rounds)) {
        if (remaining <= 0) continue;
        target.condition_rounds[cond] = remaining - 1;
        if (target.condition_rounds[cond] <= 0) {
          delete target.condition_rounds[cond];
          target.conditions = target.conditions.filter((c) => c !== cond);
          this.audit(novel, novel.badge, "condition_expired", { entity: currentName, condition: cond, round: combat.round }, "[condition-expired]");
        }
      }
    }

    // In ruleset-free mode, everyone auto-advances
    combat.current_turn++;
    if (combat.current_turn >= combat.turn_order.length) {
      combat.current_turn = 0;
      combat.round++;
      novel.metadata.total_combat_rounds++;

      for (const [, cd] of novel.countdowns) {
        if (cd.type === "round") {
          cd.ticks--;
          if (cd.ticks <= 0) {
            this.audit(novel, novel.badge, "countdown_expired", { name: cd.name });
          }
        }
      }
      // REQ-405 — a resolved combat round appends a story-journal moment, the
      // same way a scene transition does; auto_record alone governs it.
      if (novel.auto_record) {
        const scene = novel.scene_description ?? "";
        appendStoryMoment(novel, `Combat round ${combat.round} resolved`, scene, novel.scene_location ?? null);
        this.audit(novel, novel.badge, "auto-moment", {
          round: combat.round,
          scene: scene.substring(0, 80),
          location: novel.scene_location ?? null,
        });
      }
    }

    this.audit(novel, novel.badge, "advance_combat", {
      participant: currentName,
      round: combat.round,
      turn: combat.current_turn,
      // REQ-043c — the auto-turn marker applies to statless participants only.
      statless: this.combatParticipantStatless(novel, currentName),
    });
    return combat;
  }

  // REQ-043c — a participant with no turn-defining mechanical stats: dangers,
  // and NPCs whose `stats` is absent or empty. Entities are never auto-advanced.
  combatParticipantStatless(novel: NovelState, name: string): boolean {
    if (novel.combat?.dangers.some((d) => d.name === name)) return true;
    const npc = novel.npcs.get(name);
    if (npc) return Object.keys((npc as any).stats ?? {}).length === 0;
    return false;
  }

  // REQ-043b — the audit slice for a turn starts after the last combat
  // boundary entry (init or a prior advance). No new persisted state: the log
  // already carries the boundary.
  combatTurnBoundary(novel: NovelState): number {
    for (let i = novel.audit_log.length - 1; i >= 0; i--) {
      const tool = novel.audit_log[i].tool;
      if (tool === "advance_combat" || tool === "init_combat") return i + 1;
    }
    return 0;
  }

  // REQ-043b — entries in [from, to) attributable to the reporting participant.
  // Matching is whole-token on the participant id and, for NPCs, its name, so
  // `npc_1` never matches inside `npc_10`.
  combatTurnEntries(novel: NovelState, participant: string, from: number, to: number): AuditEntry[] {
    const token = (value: string) =>
      new RegExp(`(^|[^A-Za-z0-9_])${value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![A-Za-z0-9_])`, "i");
    const names = new Set<string>([participant]);
    const npcName = novel.npcs.get(participant)?.name;
    if (npcName) names.add(npcName);
    const patterns = [...names].map(token);
    const excluded = new Set(["advance_combat", "init_combat", "auto-moment"]);
    return novel.audit_log.slice(from, to).filter((entry) =>
      !excluded.has(entry.tool)
      && patterns.some((pattern) => pattern.test(entry.args) || (entry.notation ? pattern.test(entry.notation) : false)));
  }

  // REQ-043b/c — the turn report: participant, actions, rolls with full
  // transparency, and resulting state changes, or the no-action line.
  combatTurnReport(novel: NovelState, participant: string, from: number, to: number, turn: number, round: number, turnTotal: number): string {
    const statless = this.combatParticipantStatless(novel, participant);
    const lines = [`Turn: ${participant} — Round ${round}, Turn ${turn}/${turnTotal}${statless ? " [auto]" : ""}`];
    if (statless) {
      const description = novel.npcs.get(participant)?.description?.trim();
      lines.push(`Action: ${description || `${participant} advances automatically.`}`);
      return lines.join("\n");
    }
    const entries = this.combatTurnEntries(novel, participant, from, to);
    if (entries.length === 0) {
      lines.push(`Actions: ${participant} took no action.`);
      return lines.join("\n");
    }
    lines.push(`Actions: ${[...new Set(entries.map((entry) => entry.tool))].join(", ")}`);
    const summarize = (entry: AuditEntry): string => {
      let args = entry.args;
      try {
        const parsed = JSON.parse(entry.args);
        args = Object.entries(parsed)
          .filter(([, value]) => value !== null && typeof value !== "object")
          .map(([key, value]) => `${key}=${String(value)}`)
          .join(" ") || entry.args;
      } catch { /* non-JSON args render raw */ }
      return `${entry.tool} ${args}`.slice(0, 180);
    };
    const rolls = entries.filter((entry) =>
      /roll|check|attack|damage|save|move|test/i.test(entry.tool)
      || /"(roll|total|result|damage|outcome)"/.test(entry.args));
    if (rolls.length > 0) lines.push(`Rolls: ${rolls.map(summarize).join("; ")}`);
    const changes = entries.filter((entry) =>
      /condition|damage|heal|hp|update|apply|remove/i.test(entry.tool)
      || /"(hp|conditions|entity|entity_id|target_id)"/.test(entry.args));
    if (changes.length > 0) lines.push(`State changes: ${changes.map(summarize).join("; ")}`);
    return lines.join("\n");
  }

  endCombat(novel: NovelState, outcome: string): void {
    if (!novel.combat) throw new Error("[STATE_CONFLICT] No active combat.");
    novel.combat.active = false;
    this.audit(novel, novel.badge, "end_combat", { outcome, rounds_played: novel.combat.round });
    novel.combat = null;
  }

  addCombatParticipant(novel: NovelState, participantId: string): CombatState {
    // REQ-205 — mid-combat participant changes: added participants insert after
    // the current turn without advancing the pointer; unresolved IDs → NOT_FOUND.
    if (!novel.combat || !novel.combat.active) throw new Error("[STATE_CONFLICT] No active combat.");
    if (!novel.entities.has(participantId) && !novel.npcs.has(participantId)) {
      const valid = [...novel.entities.keys(), ...novel.npcs.keys()];
      throw new Error(`[NOT_FOUND] Participant '${participantId}' not found. Valid: ${valid.join(", ") || "(none)"}`);
    }
    if (novel.combat.turn_order.includes(participantId)) {
      throw new Error(`[STATE_CONFLICT] Participant '${participantId}' is already in combat.`);
    }
    const combat = novel.combat;
    const insertIdx = combat.current_turn + 1;
    combat.turn_order.splice(insertIdx, 0, participantId);
    if (combat.current_turn >= insertIdx) {
      combat.current_turn++;
    }
    if (!combat.participants.includes(participantId)) {
      combat.participants.push(participantId);
    }
    this.audit(novel, novel.badge, "add_combat_participant", { participant_id: participantId });
    return combat;
  }

  removeCombatParticipant(novel: NovelState, participantId: string): { combat: CombatState | null; ended: boolean; outcome?: string } {
    // REQ-205b/c — removing the current participant advances the pointer before
    // removal; removing the last participant auto-triggers end_combat.
    if (!novel.combat || !novel.combat.active) throw new Error("[STATE_CONFLICT] No active combat.");
    const combat = novel.combat;
    const idx = combat.turn_order.indexOf(participantId);
    if (idx === -1) {
      throw new Error(`[NOT_FOUND] Participant '${participantId}' is not in combat.`);
    }
    if (combat.turn_order.length <= 1) {
      combat.active = false;
      this.audit(novel, novel.badge, "end_combat", { outcome: "All participants removed.", rounds_played: combat.round });
      novel.combat = null;
      return { combat: null, ended: true, outcome: "All participants removed." };
    }
    if (idx === combat.current_turn) {
      combat.current_turn = (combat.current_turn + 1) % combat.turn_order.length;
    }
    combat.turn_order.splice(idx, 1);
    if (combat.current_turn >= combat.turn_order.length) {
      combat.current_turn = 0;
    }
    if (idx < combat.current_turn) {
      combat.current_turn--;
    }
    combat.participants = combat.participants.filter(p => p !== participantId);
    this.audit(novel, novel.badge, "remove_combat_participant", { participant_id: participantId });
    return { combat, ended: false };
  }

  combatReport(novel: NovelState, badge: Badge = novel.badge): string {
    if (!novel.combat || !novel.combat.active) return "\nNone";
    const c = novel.combat;
    const gm = badge === "game_master" || badge === "none";
    const turnOrder = c.turn_order.map((name, i) => {
      const marker = i === c.current_turn ? "← current" : "";
      const isEntity = novel.entities.has(name);
      if (!gm && !isEntity) return null;
      return `  ${i + 1}. ${name}${marker}`;
    }).filter(Boolean).join("\n");
    return `\nRound ${c.round} — Turn ${c.current_turn + 1} of ${c.turn_order.length}
${turnOrder}`;
  }

  // ── World-model helpers ───────────────────────────────────────

  worldHasRooms(novel: NovelState): boolean {
    return novel.world.rooms.size > 0;
  }

  // ── Persistence ───────────────────────────────────────────────

  // REQ-238 — the number of rotated backups retained per Novel, configured via
  // TTRPG_NOVEL_BACKUP_COUNT (minimum 1; unset defaults to 1 = current behavior).
  private backupCount(): number {
    const raw = parseInt(process.env.TTRPG_NOVEL_BACKUP_COUNT ?? "1", 10);
    return Number.isFinite(raw) && raw >= 1 ? raw : 1;
  }

  // REQ-238 — ordered restore candidates: `.bak.1..N` (newest first), then a
  // legacy singular `.bak` (pre-rotation saves) accepted as the index-1 candidate.
  private backupCandidates(filePath: string): { path: string; index: number }[] {
    const candidates: { path: string; index: number }[] = [];
    for (let i = 1; i <= this.backupCount(); i++) candidates.push({ path: `${filePath}.bak.${i}`, index: i });
    candidates.push({ path: `${filePath}.bak`, index: 1 });
    return candidates;
  }

  // REQ-238/REQ-092 — restore from the first parseable backup with a valid
  // checksum. Returns the winning data plus its backup index, or null when no
  // candidate is usable (REQ-238b hands off to the existing recovery path).
  private restoreFromBackups(filePath: string): { data: any; index: number } | null {
    for (const cand of this.backupCandidates(filePath)) {
      if (!fs.existsSync(cand.path)) continue;
      try {
        const { data } = this.readNovelData(cand.path);
        if (!this.hasValidChecksum(data)) continue;
        return { data, index: cand.index };
      } catch {
        continue; // structurally corrupt or unreadable candidate — try the next
      }
    }
    return null;
  }

  // REQ-092c/REQ-238 — record a Novel that cannot be loaded and write the
  // operator-recovery stderr line (primary + every chain path). `corruptData`
  // keeps the advisory slug→reason form; `corruptDetail` carries the paths.
  markCorrupt(slug: string, reason: string, primaryPath?: string): void {
    this.corruptData.set(slug, reason);
    const primary = primaryPath ?? path.join(this.stateDir, "novels", `${slug}.json`);
    const backupPaths = this.backupFilesOnDisk(primary);
    this.corruptDetail.set(slug, { reason, primary_path: primary, backup_paths: backupPaths });
    process.stderr.write(
      `[holonovel] [corrupted-novel] '${slug}' (${reason}). Primary: ${primary}. Backup chain: ${backupPaths.length > 0 ? backupPaths.join(", ") : "(none)"}.\n`,
    );
  }

  // REQ-238 — enumerate every backup file on disk for a primary file path: the
  // rotated `<file>.bak.N` chain plus the legacy singular `<file>.bak`.
  private backupFilesOnDisk(filePath: string): string[] {
    const dir = path.dirname(filePath);
    const base = path.basename(filePath);
    const legacy = `${base}.bak`;
    const prefix = `${base}.bak.`;
    const found: string[] = [];
    let entries: string[] = [];
    try {
      entries = fs.readdirSync(dir);
    } catch {
      return found;
    }
    for (const e of entries) {
      if (e === legacy || e.startsWith(prefix)) found.push(path.join(dir, e));
    }
    return found.sort();
  }

  // REQ-601 — canonical persisted-state digest (REQ-096j exclusions plus the
  // event log, whose per-entry hashes would otherwise be self-referential).
  stateDigest(novel: NovelState): string {
    return stateHash(novelToJSON(novel));
  }

  formatFutureRefusal(slug: string): string {
    const stored = this.formatFuture.get(slug) ?? NOVEL_FORMAT_VERSION + 1;
    const filePath = this.formatFuturePaths.get(slug) ?? this.novelPaths.get(slug) ?? path.join(this.stateDir, "novels", `${slug}.json`);
    return formatFutureRefusal(slug, stored, filePath);
  }

  saveNovel(novel: NovelState): void {
    if (this.formatFuture.has(novel.slug)) {
      throw new Error(this.formatFutureRefusal(novel.slug));
    }
    bumpCounter("save_serialize_passes");
    const dir = path.join(this.stateDir, "novels");
    fs.mkdirSync(dir, { recursive: true });
    const filePath = this.novelPaths.get(novel.slug) ?? path.join(dir, `${novel.slug}.json`);
    const tmpPath = filePath + `.${process.pid}-${Date.now()}.tmp`;
    const count = this.backupCount();

    novel.metadata.modified = new Date().toISOString();
    // REQ-603 — record the committed-state digest with every save so verify can
    // compare live state against the last write without a mutation journal.
    syncDerivedGmContext(novel);
    novel.metadata.state_hash = this.stateDigest(novel);
    novel.metadata.state_hash_projection = STATE_HASH_PROJECTION_VERSION;

    // Defensive guard: the undo/redo stacks are internal bookkeeping. If they
    // have grown pathologically (e.g. a snapshot regression embedded prior
    // stacks), trim them rather than let an unbounded save brick all writes.
    const SANE_STACK_BYTES = 16 * 1024 * 1024; // 16 MiB per badge
    for (const key of Object.keys(novel.undo_stacks)) {
      const stack = novel.undo_stacks[key];
      while (stack.length > 0 && estimateJsonBytes(stack) > SANE_STACK_BYTES) {
        stack.shift();
      }
    }
    for (const key of Object.keys(novel.redo_stacks)) {
      const stack = novel.redo_stacks[key];
      while (stack.length > 0 && estimateJsonBytes(stack) > SANE_STACK_BYTES) {
        stack.shift();
      }
    }

    const json = JSON.stringify(novelToJSON(novel));
    const payload: any = JSON.parse(json);
    // REQ-423 — stamp the data-format fingerprint and spec version at write time.
    payload.data_format = DATA_FORMAT;
    payload.spec_version = SPEC_VERSION;
    // REQ-092e — the on-disk schema version the next load compares against.
    payload.novel_format_version = NOVEL_FORMAT_VERSION;
    // REQ-241d — checkpoint states are gzip-base64 on disk; the checksum below
    // covers the encoded payload while in-memory checkpoints stay decoded.
    payload.checkpoints = encodeCheckpointsForDisk(payload.checkpoints ?? []);
    // REQ-092h1 — record the compression setting in Novel metadata; it is part
    // of the checksummed payload so an integrity check covers it.
    if (!payload.metadata) payload.metadata = {};
    payload.metadata.compression = this.compressionEnabled();
    payload._checksum = crypto.createHash("sha256").update(JSON.stringify(payload)).digest("hex");

    const out = JSON.stringify(payload, null, 2);
    // REQ-238 — rotate the backup chain before committing the new primary:
    // `.bak.N-1` → `.bak.N`, … `.bak.1` → `.bak.2`, then the previous primary
    // becomes `.bak.1`. count=1 writes only `.bak.1` (the previous primary).
    if (count > 1) {
      for (let i = count - 1; i >= 1; i--) {
        const from = `${filePath}.bak.${i}`;
        const to = `${filePath}.bak.${i + 1}`;
        if (fs.existsSync(from)) {
          if (fs.existsSync(to)) fs.unlinkSync(to);
          fs.renameSync(from, to);
        }
      }
    }
    if (fs.existsSync(filePath) && !this.restoredThisSession.delete(novel.slug)) {
      fs.copyFileSync(filePath, `${filePath}.bak.1`);
    }
    // Prune backups beyond the configured chain (e.g. TTRPG_NOVEL_BACKUP_COUNT
    // lowered between runs); breaks immediately when no stale index remains.
    for (let i = count + 1; ; i++) {
      const stale = `${filePath}.bak.${i}`;
      if (!fs.existsSync(stale)) break;
      fs.unlinkSync(stale);
    }
    // REQ-092g — gzip the primary (and therefore its copied backups) when
    // TTRPG_NOVEL_COMPRESS is true.
    const outBuf = this.compressionEnabled() ? zlib.gzipSync(Buffer.from(out, "utf-8")) : Buffer.from(out, "utf-8");
    const fd = fs.openSync(tmpPath, "w");
    fs.writeFileSync(fd, outBuf);
    fs.fsyncSync(fd);
    fs.closeSync(fd);
    fs.renameSync(tmpPath, filePath);
    // REQ-092f — an adopted v1 audit log is now in the primary, so its sidecar
    // is safe to remove (the unlink is deferred to here for every path, so no
    // order can delete a log that is not yet persisted). A failed unlink leaves
    // an orphan file, never a lost log.
    const auditSidecar = filePath.replace(/\.json$/, ".audit.jsonl");
    if (this.pendingAuditSidecars.has(auditSidecar)) {
      try {
        fs.unlinkSync(auditSidecar);
      } catch { /* log already persisted; an orphan sidecar is harmless */ }
      this.pendingAuditSidecars.delete(auditSidecar);
    }
    // REQ-652 — a successful write stamps the current format, so the artifact
    // is no longer stale for this session.
    this.staleData.delete(`novel:${novel.slug}`);
    this.staleDetail.delete(`novel:${novel.slug}`);
  }

  saveRoster(): void {
    const dir = this.stateDir;
    fs.mkdirSync(dir, { recursive: true });
    const rosterData: Record<string, any> = {};
    for (const [id, entity] of this.roster) {
      rosterData[id] = {
        id: entity.id,
        name: entity.name,
        personality: entity.personality,
        voice_examples: entity.voice_examples,
        inventory: entity.inventory,
        current_room: entity.current_room,
        conditions: entity.conditions,
        condition_rounds: entity.condition_rounds,
        stats: entity.stats,
        identity: entity.identity,
        // REQ-386a / REQ-661 — the scope and provenance the loader reads.
        ruleset: entity.ruleset ?? null,
        created_at: entity.created_at ?? null,
        created_by: entity.created_by ?? null,
      };
    }
    rosterData[META_KEY] = { data_format: DATA_FORMAT, spec_version: SPEC_VERSION };
    fs.writeFileSync(path.join(dir, "roster.json"), JSON.stringify(rosterData, null, 2), "utf-8");
    this.staleData.delete("roster");
    this.staleDetail.delete("roster");
  }

  loadRoster(): void {
    const filePath = path.join(this.stateDir, "roster.json");
    if (!fs.existsSync(filePath)) return;
    const raw = fs.readFileSync(filePath, "utf-8");
    const data = JSON.parse(raw);
    this.checkFlatMeta("roster", data);
    for (const [id, entity] of Object.entries(data)) {
      if (id === META_KEY) continue;
      const e = entity as any;
      this.roster.set(id, {
        id: e.id || id,
        name: e.name,
        personality: e.personality,
        voice_examples: e.voice_examples,
        inventory: e.inventory || [],
        current_room: e.current_room || null,
        conditions: e.conditions || [],
        condition_rounds: e.condition_rounds || {},
        stats: e.stats,
        identity: e.identity ?? { character_id: e.id || id, candidates: [], facets: [], version: 0 },
        ruleset: e.ruleset ?? null,
        created_at: e.created_at ?? undefined,
        created_by: e.created_by ?? null,
      });
    }
  }

  // REQ-423 — record a [data-stale] flag for a flat-map artifact whose stamped
  // data-format fingerprint differs from (or is absent from) the host's value.
  private checkFlatMeta(artifact: string, data: Record<string, any>): void {
    const meta = data[META_KEY];
    if (!meta || meta.data_format !== DATA_FORMAT) {
      const reason = meta?.data_format
        ? "data-format fingerprint mismatch"
        : "missing data-format fingerprint";
      this.staleData.set(artifact, reason);
      this.staleDetail.set(artifact, { stored: meta?.data_format ?? null, current: DATA_FORMAT, reason });
    }
  }

  // ── Server Notes (REQ-285) ─────────────────────────────────────

  // Stage an entity into the roster (REQ-219 roster staging). Persists the
  // roster. The entity keeps its stats, personality, and inventory baseline.
  addToRoster(entity: NovelEntity, ruleset: string | null = null, meta?: { createdAt?: string; createdBy?: Badge | null }): string {
    const id = entity.id;
    this.roster.set(id, {
      id: entity.id,
      name: entity.name,
      personality: entity.personality,
      voice_examples: entity.voice_examples,
      inventory: entity.inventory || [],
      current_room: entity.current_room || null,
      conditions: entity.conditions || [],
      condition_rounds: entity.condition_rounds || {},
      stats: entity.stats,
      identity: { character_id: entity.id, candidates: [], facets: [], version: 0 },
      // REQ-386a — the roster entry records the staging Novel's ruleset scope.
      ruleset,
      // REQ-661 — provenance for a creation with no Novel audit chain.
      ...(meta?.createdAt ? { created_at: meta.createdAt } : {}),
      ...(meta?.createdBy !== undefined ? { created_by: meta.createdBy } : {}),
    });
    this.saveRoster();
    return id;
  }

  // REQ-661 — create a roster entry with no Novel: allocate the next free
  // `character_NN` from the roster itself, then reuse addToRoster so identity
  // and the ruleset scope are seeded exactly as staging seeds them.
  // REQ-042g — `idPrefix` lets a ruleset-declared creation allocate its own id
  // family (`delver_01`, `hero_01`, `courtier_01`) so it never collides with the
  // profile-only `character_NN` entity.
  createRosterEntity(
    name: string,
    personality: { description?: string; voice?: string; background?: string; goals?: string } | undefined,
    stats: Record<string, any> | undefined,
    ruleset: string | null,
    createdBy: Badge | null = null,
    idPrefix: string = "character",
  ): string {
    let next = 0;
    const idRe = new RegExp(`^${idPrefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}_(\\d+)$`);
    for (const id of this.roster.keys()) {
      const m = idRe.exec(id);
      if (m) next = Math.max(next, Number(m[1]));
    }
    const entity: NovelEntity = {
      id: `${idPrefix}_${String(next + 1).padStart(2, "0")}`,
      name,
      personality,
      inventory: [],
      current_room: null,
      conditions: [],
      condition_rounds: {},
      stats,
    };
    return this.addToRoster(entity, ruleset, { createdAt: new Date().toISOString(), createdBy });
  }

  // REQ-196h — read back a committed roster entry so a create reply can report
  // the stored stats (including defaults and coercion) instead of the inputs.
  getRosterEntry(id: string): RosterEntity | undefined {
    return this.roster.get(id);
  }

  loadServerNotes(): void {
    const filePath = path.join(this.stateDir, "server-notes.json");
    if (!fs.existsSync(filePath)) return;
    try {
      const data = JSON.parse(fs.readFileSync(filePath, "utf-8"));
      this.checkFlatMeta("server-notes", data);
      for (const [key, val] of Object.entries(data)) {
        if (key === META_KEY) continue;
        this.serverNotes.set(key, typeof val === "string" ? { content: val } : (val as { content: string; narrative_tag?: string }));
      }
    } catch { /* ignore corrupt */ }
  }

  // REQ-285a / REQ-321k — flat server stores share the Novel writer's
  // durability contract: rotate the .bak.N chain, fsync a temp file, then
  // rename it over the primary. TTRPG_NOVEL_BACKUP_COUNT governs the chain for
  // every persisted artifact, so no second behavioral config is introduced.
  private writeFlatStore(fileName: "server-notes.json" | "codex.json", payload: Record<string, any>): void {
    fs.mkdirSync(this.stateDir, { recursive: true });
    const filePath = path.join(this.stateDir, fileName);
    const count = this.backupCount();
    const out = JSON.stringify(payload, null, 2);
    if (count > 1) {
      for (let i = count - 1; i >= 1; i--) {
        const from = `${filePath}.bak.${i}`;
        const to = `${filePath}.bak.${i + 1}`;
        if (fs.existsSync(from)) {
          if (fs.existsSync(to)) fs.unlinkSync(to);
          fs.renameSync(from, to);
        }
      }
    }
    if (fs.existsSync(filePath)) fs.copyFileSync(filePath, `${filePath}.bak.1`);
    for (let i = count + 1; ; i++) {
      const stale = `${filePath}.bak.${i}`;
      if (!fs.existsSync(stale)) break;
      fs.unlinkSync(stale);
    }
    const tmpPath = `${filePath}.${process.pid}-${Date.now()}.tmp`;
    const fd = fs.openSync(tmpPath, "w");
    fs.writeFileSync(fd, out);
    fs.fsyncSync(fd);
    fs.closeSync(fd);
    fs.renameSync(tmpPath, filePath);
  }

  saveServerNotes(): void {
    const notesData: Record<string, any> = Object.fromEntries(this.serverNotes);
    notesData[META_KEY] = { data_format: DATA_FORMAT, spec_version: SPEC_VERSION };
    this.writeFlatStore("server-notes.json", notesData);
    this.staleData.delete("server-notes");
    this.staleDetail.delete("server-notes");
  }

  loadCodex(): void {
    const filePath = path.join(this.stateDir, "codex.json");
    if (!fs.existsSync(filePath)) return;
    try {
      const data = JSON.parse(fs.readFileSync(filePath, "utf-8"));
      this.checkFlatMeta("codex", data);
      for (const [id, entry] of Object.entries(data)) {
        if (id === META_KEY) continue;
        this.codex.set(id, entry as CodexEntry);
      }
    } catch { /* ignore corrupt */ }
  }

  saveCodex(): void {
    const codexData: Record<string, any> = Object.fromEntries(this.codex);
    codexData[META_KEY] = { data_format: DATA_FORMAT, spec_version: SPEC_VERSION };
    this.writeFlatStore("codex.json", codexData);
    this.staleData.delete("codex");
    this.staleDetail.delete("codex");
  }

  // ── Entity Factory (ruleset-free, REQ-219) ────────────────────

  createEntity(novel: NovelState, name: string, personality?: { description?: string; voice?: string; background?: string; goals?: string }, stats?: Record<string, any>): NovelEntity {
    // Allocate the next free id from this Novel's own entities. A process-local
    // counter restarted at character_01 on every boot and overwrote party
    // members across restarts (one tool call per process in the harness).
    let next = 0;
    for (const id of novel.entities.keys()) {
      const m = /^character_(\d+)$/.exec(id);
      if (m) next = Math.max(next, Number(m[1]));
    }
    const id = `character_${String(next + 1).padStart(2, "0")}`;
    const entity: NovelEntity = {
      id,
      name,
      personality,
      inventory: [],
      current_room: null,
      conditions: [],
      condition_rounds: {},
      stats,
    };
    return entity;
  }

  addEntity(novel: NovelState, entity: NovelEntity): void {
    novel.entities.set(entity.id, entity);
    if (!novel.active_entity_id) {
      novel.active_entity_id = entity.id;
    }
    novel.characters_present = true;
  }

}

// ── Serialization helpers ──────────────────────────────────────────

// REQ-232e — derived gm_context summaries from canonical countdown and
// faction state. Pure shape helper shared by save_context and recomputation.
export function deriveGmContextFields(novel: Pick<NovelState, "factions" | "countdowns">): {
  faction_clocks: { name: string; clock: number | null; clock_max: number | null; status: string }[];
  countdown_positions: { name: string; ticks: number; total: number }[];
} {
  return {
    faction_clocks: (Array.isArray(novel.factions) ? novel.factions : []).map((f) => ({
      name: f.name,
      clock: f.clock ?? null,
      clock_max: f.clock_max ?? null,
      status: f.status,
    })),
    countdown_positions: [...novel.countdowns.entries()].map(([name, cd]) => ({
      name,
      ticks: cd.ticks,
      total: cd.total,
    })),
  };
}

// REQ-232e — canonical state wins over a persisted gm_context summary on
// load/resume and before serialization. A never-saved empty context stays {}.
export function syncDerivedGmContext(novel: NovelState): void {
  const context = novel.gm_context;
  if (!context || typeof context !== "object") return;
  const hasDerivedField = Object.hasOwn(context, "countdown_positions") || Object.hasOwn(context, "faction_clocks");
  if (!Object.hasOwn(context, "saved_at") && !hasDerivedField) return;
  const derived = deriveGmContextFields(novel);
  context.faction_clocks = derived.faction_clocks;
  context.countdown_positions = derived.countdown_positions;
}

function novelToJSON(novel: NovelState): any {
  return {
    // Unknown fields from a newer format version ride along at the top level;
    // known fields below win on any collision.
    ...(novel.future_fields ?? {}),
    slug: novel.slug,
    name: novel.name,
    // REQ-092e — the on-disk schema version; the export manifest carries the
    // same value (Appendix T).
    novel_format_version: novel.format_version,
    ruleset: novel.ruleset,
    badge: novel.badge,
    entities: Object.fromEntries(novel.entities),
    active_entity_id: novel.active_entity_id,
    npcs: Object.fromEntries(novel.npcs),
    scene_description: novel.scene_description,
    scene_location: novel.scene_location,
    scene_time_of_day: novel.scene_time_of_day,
    scene_atmosphere: novel.scene_atmosphere,
    scene_history: novel.scene_history,
    scene_beat: novel.scene_beat,
    scene_tick: novel.scene_tick,
    scene_type: novel.scene_type,
    narrative_directive: novel.narrative_directive,
    combat: novel.combat,
    countdowns: Object.fromEntries(novel.countdowns),
    lore: Object.fromEntries(novel.lore),
    briefing_assembly_count: novel.briefing_assembly_count,
    player_signals: novel.player_signals,
    adventure_slug: novel.adventure_slug,
    generated_adventure: novel.generated_adventure,
    audit_log: novel.audit_log,
    undo_stacks: novel.undo_stacks,
    redo_stacks: novel.redo_stacks,
    briefing_order: novel.briefing_order,
    action_patterns_enabled: novel.action_patterns_enabled,
    session_zero_completed: novel.session_zero_completed,
    characters_present: novel.characters_present,
    characters_present_ids: novel.characters_present_ids,
    social_cast: novel.social_cast,
    adventure_set: novel.adventure_set,
    pending_workflow: novel.pending_workflow,
    connection_counter: novel.connection_counter,
    pending_staleness_counter: novel.pending_staleness_counter,
    pov_mode: novel.pov_mode,
    autonomy: novel.autonomy,
    help_category_overrides: novel.help_category_overrides,
    story_journal: novel.story_journal,
    factions: novel.factions,
    secrets: novel.secrets,
    relationships: novel.relationships,
    gm_context: novel.gm_context,
    constraint_overrides: novel.constraint_overrides,
    synthesis_activated: novel.synthesis_activated,
    synthesis_deactivated: novel.synthesis_deactivated,
    synthesis_module_enabled: novel.synthesis_module_enabled,
    player_synthesis: novel.player_synthesis,
    synthesis: novel.synthesis ?? null,
    ruling_ledger: novel.ruling_ledger,
    campaign_memory: novel.campaign_memory,
    compression_ladder: novel.compression_ladder,
    notes: novel.notes,
    vows: novel.vows,
    checkpoints: novel.checkpoints,
    audit_archive: novel.audit_archive,
    description: novel.description,
    genre: novel.genre,
    adventure_index: novel.adventure_index,
    adventure_scene_waypoint: novel.adventure_scene_waypoint,
    world: worldToJSON(novel.world), clock: novel.clock,
    story_beats: novel.story_beats,
    pacing_counter: novel.pacing_counter,
    pacing_autonomy_fired: novel.pacing_autonomy_fired,
    scene_transition_count: novel.scene_transition_count,
    faction_autonomous_ticks: novel.faction_autonomous_ticks,
    npc_goal_suggestions: novel.npc_goal_suggestions,
    world_in_motion: novel.world_in_motion,
    voice_corrections_this_session: novel.voice_corrections_this_session,
    auto_record: novel.auto_record,
    session_no_mutation_windows: novel.session_no_mutation_windows,
    state_regression: novel.state_regression,
    last_mutation_at: novel.last_mutation_at,
    mutation_counts_by_group: novel.mutation_counts_by_group,
    uncommitted_rolls: novel.uncommitted_rolls,
    metadata: novel.metadata,
    // REQ-055/REQ-237/REQ-332 — session segmentation, vow suggestion, and
    // Codex provenance are Novel state and must survive save/reload.
    active_session_id: novel.active_session_id,
    pending_vow_countdown_suggestion: novel.pending_vow_countdown_suggestion,
    codex_sources: novel.codex_sources,
    fate: novel.fate,
    ironsworn: novel.ironsworn,
    forged: novel.forged,
    // REQ-455/REQ-458/REQ-459 — event log and branch lineage persist with the Novel.
    event_log: novel.event_log,
    branch_lineage: novel.branch_lineage,
    // REQ-461/REQ-465 — evidence and belief state persist with the Novel.
    evidence: novel.evidence,
    belief_state: novel.belief_state,
    // REQ-486/REQ-491 — causal slots and transition ledger persist with the Novel.
    causal_slots: novel.causal_slots,
    transition_ledger: novel.transition_ledger,
    supplementary_rulesets: novel.supplementary_rulesets,
    agent_tasks: novel.agent_tasks,
    perception_ledger: novel.perception_ledger,
    subjective_memory: novel.subjective_memory,
    subjective_reinforcement: novel.subjective_reinforcement,
    // REQ-473 — the Novel-tier identity map is omitted while empty so an
    // existing Novel's canonical state hash and old checkpoints are unchanged.
    ...(Object.keys(novel.identities ?? {}).length > 0 ? { identities: novel.identities } : {}),
    // REQ-496/REQ-498/REQ-500 — corpus documents, access, and acquisitions persist.
    corpus_documents: novel.corpus_documents,
    corpus_access: novel.corpus_access,
    corpus_consumption: novel.corpus_consumption,
  };
}

// Snapshot-clone serialization: identical to novelToJSON but omits the
// undo/redo stacks, checkpoints, and append-only logs. Stacks and checkpoints
// are internal bookkeeping; embedding them in a snapshot would recursively
// capture every prior snapshot, causing exponential growth. The append-only
// logs are preserved by undo/restore rather than rolled back (REQ-456/REQ-540).
function novelToSnapshotJSON(novel: NovelState): any {
  const base = novelToJSON(novel);
  delete base.undo_stacks;
  delete base.redo_stacks;
  delete base.checkpoints;
  delete base.audit_log;
  delete base.audit_archive;
  delete base.event_log;
  delete base.perception_ledger;
  delete base.subjective_memory;
  delete base.subjective_reinforcement;
  return base;
}

// Cheap size estimate for the undo/redo stack health guard in saveNovel.
function estimateJsonBytes(value: unknown): number {
  try {
    return JSON.stringify(value).length;
  } catch {
    return Number.MAX_SAFE_INTEGER;
  }
}

// REQ-405 — append a story-journal moment entry. Shared by the scene-transition
// path (index.ts) and the combat-round path (advanceCombat) so the entry shape
// cannot drift between them.
export function appendStoryMoment(novel: NovelState, entry: string, scene: string, location?: string | null): void {
  const moment: any = {
    index: novel.story_journal.length,
    type: "moment",
    entry,
    scene_anchor: (scene ?? "").substring(0, 80),
    entity_ids: [],
    timestamp: new Date().toISOString(),
  };
  if (location) moment.room_id = location;
  novel.story_journal.push(moment);
}

// REQ-092e/092g — unknown top-level fields are retained as inert data so a
// newer format survives a load-and-save. Prototype keys and write-time envelope
// stamps are reserved: they must never re-enter state through `future_fields`
// and shift the digest. Shared by both load paths so they cannot drift.
const RESERVED_FUTURE_FIELDS = new Set(["__proto__", "constructor", "prototype", "future_fields", "data_format", "spec_version", "novel_format_version", "_checksum"]);
function captureFutureFields(data: any, known: object): Record<string, unknown> {
  const extras: Record<string, unknown> = {};
  for (const key of Object.keys(data ?? {})) {
    if (RESERVED_FUTURE_FIELDS.has(key) || Object.hasOwn(known, key)) continue;
    extras[key] = data[key];
  }
  return extras;
}

// REQ-601/REQ-602 — re-derive digests recorded under an older projection so a
// pre-version-2 Novel loads clean instead of reporting divergence. Historical
// event hashes are never recomputed; an absent version marks them version 1.
function migrateStateDigestProjection(novel: NovelState): void {
  const current = STATE_HASH_PROJECTION_VERSION;
  if (novel.metadata?.state_hash && (novel.metadata.state_hash_projection ?? 1) !== current) {
    novel.metadata.state_hash = stateHash(novelToJSON(novel));
    novel.metadata.state_hash_projection = current;
  }
  for (const checkpoint of novel.checkpoints ?? []) {
    if (typeof checkpoint.state_hash !== "string") continue;
    if ((checkpoint.state_hash_projection ?? 1) === current) continue;
    checkpoint.state_hash = stateHash(checkpoint.state);
    checkpoint.state_hash_projection = current;
  }
}

function novelFromJSON(data: any): NovelState {
  const storedFormat = typeof data?.novel_format_version === "number" ? data.novel_format_version : NOVEL_FORMAT_VERSION;
  const futureFormat = isFutureFormatVersion(storedFormat);
  data = migrateNovelData(data);
  const decodedCheckpoints = futureFormat
    ? (data.checkpoints ?? [])
    : decodeCheckpointsForLoad(
        data.checkpoints ?? [],
        "checkpoints",
        undefined,
        typeof data.slug === "string" ? data.slug : undefined,
      );
  const out: any = {
    slug: data.slug,
    name: data.name,
    ruleset: data.ruleset ?? null,
    badge: data.badge,
    entities: new Map(Object.entries(data.entities ?? {})),
    active_entity_id: data.active_entity_id ?? null,
    npcs: new Map(Object.entries(data.npcs ?? {})),
    scene_description: data.scene_description ?? "",
    scene_location: data.scene_location,
    scene_time_of_day: deriveClock(clockFromJSON(data.clock, data.scene_time_of_day)).period,
    scene_atmosphere: data.scene_atmosphere,
    scene_history: data.scene_history ?? [],
    scene_beat: data.scene_beat ?? "",
    scene_tick: typeof data.scene_tick === "number" ? data.scene_tick : 0,
    scene_type: normalizeSceneType(data.scene_type),
    narrative_directive: data.narrative_directive ?? "",
    combat: data.combat ?? null,
    countdowns: new Map(Object.entries(data.countdowns ?? {})),
    lore: new Map(Object.entries(data.lore ?? {})),
    briefing_assembly_count: data.briefing_assembly_count ?? 0,
    player_signals: data.player_signals ?? {},
    adventure_slug: data.adventure_slug ?? null,
    generated_adventure: data.generated_adventure ?? null,
    audit_log: data.audit_log ?? [],
    audit_archive: data.audit_archive ?? [],
    undo_stacks: {
      player: data.undo_stacks?.player ?? [],
      game_master: data.undo_stacks?.game_master ?? [],
      observer: data.undo_stacks?.observer ?? [],
      none: data.undo_stacks?.none ?? data.undo_stacks?.null ?? [],
    },
    redo_stacks: {
      player: data.redo_stacks?.player ?? [],
      game_master: data.redo_stacks?.game_master ?? [],
      observer: data.redo_stacks?.observer ?? [],
      none: data.redo_stacks?.none ?? data.redo_stacks?.null ?? [],
    },
    briefing_order: data.briefing_order ?? [],
    action_patterns_enabled: data.action_patterns_enabled ?? false,
    session_zero_completed: data.session_zero_completed ?? false,
    characters_present: data.characters_present ?? false,
    characters_present_ids: data.characters_present_ids ?? null,
    social_cast: data.social_cast ?? { strategy: "natural", order: [], muted: [], spoken: [], selected: null },
    adventure_set: data.adventure_set ?? false,
    pending_workflow: data.pending_workflow ?? null,
    connection_counter: data.connection_counter ?? 0,
    pending_staleness_counter: data.pending_staleness_counter ?? 0,
    pov_mode: data.pov_mode ?? "character",
    autonomy: normalizeAutonomy(data.autonomy),
    help_category_overrides: data.help_category_overrides ?? {},
    story_journal: data.story_journal ?? [],
    factions: data.factions ?? [],
    secrets: data.secrets ?? [],
    relationships: data.relationships ?? [],
    gm_context: data.gm_context ?? {},
    constraint_overrides: data.constraint_overrides ?? [],
    synthesis_activated: normalizeActivationMap(data.synthesis_activated),
    synthesis_deactivated: normalizeActivationMap(data.synthesis_deactivated),
    synthesis_module_enabled: data.synthesis_module_enabled ?? {},
    campaign_memory: data.campaign_memory ?? [],
    compression_ladder: data.compression_ladder ?? emptyCompressionLadder(),
    player_synthesis: data.player_synthesis ?? {},
    synthesis: data.synthesis ?? null,
    ruling_ledger: data.ruling_ledger ?? [],
    notes: data.notes ?? [],
    vows: data.vows ?? [],
    checkpoints: decodedCheckpoints,
    description: data.description ?? "",
    genre: data.genre ?? "",
    adventure_index: data.adventure_index ?? null,
    adventure_scene_waypoint: data.adventure_scene_waypoint ?? null,
    world: worldFromJSON(data.world), clock: clockFromJSON(data.clock, data.scene_time_of_day),
    story_beats: data.story_beats ?? [],
    pacing_counter: data.pacing_counter ?? 0,
    pacing_autonomy_fired: data.pacing_autonomy_fired ?? false,
    scene_transition_count: data.scene_transition_count ?? 0,
    faction_autonomous_ticks: data.faction_autonomous_ticks ?? {},
    npc_goal_suggestions: data.npc_goal_suggestions ?? [],
    world_in_motion: data.world_in_motion ?? [],
    voice_corrections_this_session: data.voice_corrections_this_session ?? 0,
      auto_record: data.auto_record ?? autoRecordDefaultFromEnv(),
      format_version: data.novel_format_version ?? 1,
      session_no_mutation_windows: data.session_no_mutation_windows ?? [],
      state_regression: data.state_regression ?? null,
      last_mutation_at: data.last_mutation_at ?? null,
      mutation_counts_by_group: data.mutation_counts_by_group ?? {},
      uncommitted_rolls: data.uncommitted_rolls ?? [],
      metadata: { ...(data.metadata ?? {}), sessions: data.metadata?.sessions ?? [] },
    active_session_id: data.active_session_id ?? null,
    pending_vow_countdown_suggestion: data.pending_vow_countdown_suggestion ?? null,
    codex_sources: data.codex_sources ?? [],
    fate: normalizeFateState(data.fate),
    ironsworn: normalizeIronswornState(data.ironsworn),
    forged: normalizeForgedState(data.forged),
    event_log: data.event_log ?? [],
    branch_lineage: data.branch_lineage ?? { parent_slug: null, branch_point: null },
    evidence: data.evidence ?? [],
    belief_state: data.belief_state ?? [],
    causal_slots: data.causal_slots ?? [],
    transition_ledger: data.transition_ledger ?? [],
    supplementary_rulesets: data.supplementary_rulesets ?? [],
    agent_tasks: data.agent_tasks ?? [],
    perception_ledger: (data.perception_ledger ?? []).map(normalizePerceptionRecord),
    subjective_memory: (data.subjective_memory ?? []).map((raw: any, index: number) => normalizeSubjectiveRecord(raw, index)),
    subjective_reinforcement: (data.subjective_reinforcement ?? []).map((raw: any, index: number) => normalizeReinforcementEntry(raw, index)),
    identities: normalizeIdentityMap(data.identities),
    corpus_documents: data.corpus_documents ?? [],
    corpus_access: data.corpus_access ?? [],
    corpus_consumption: data.corpus_consumption ?? [],
  };
  // REQ-092e/092g — retain unknown top-level fields as inert data so a newer
  // format version survives a load-and-save. Prototype keys are never copied.
  out.future_fields = captureFutureFields(data, out);
  syncDerivedGmContext(out as NovelState);
  migrateStateDigestProjection(out as NovelState);
  return out as NovelState;
}

// Serialize a Novel to its full interchange form (REQ-096). Returns the flat
// serialization used on disk — including actual world rooms/things, entities,
// npcs, countdowns, audit log, checkpoints, notes, and vows — so that
// export → import → export is byte-identical after a no-op import.
export function exportNovelJSON(novel: NovelState): any {
  syncDerivedGmContext(novel);
  const out = novelToJSON(novel);
  // A reverted Novel keeps a cleared store on disk so the marker survives a
  // restart; the interchange form still presents it as absent (no synthesis).
  if (isEmptySynthesisStore(out.synthesis)) out.synthesis = null;
  return out;
}

// Reconstruct a NovelState from interchange data. Mirrors the on-disk load
// path so an exported payload round-trips through import without loss.
export function importNovelJSON(data: any): NovelState {
  return novelFromJSON(data);
}

// State-copy policy. `undo` restores mutable story state while preserving the
// append-only logs and internal bookkeeping; `replace` restores a full
// interchange payload (import) including the append-only logs and checkpoints.
// Undo/redo stacks are never overwritten in either mode.
export const APPEND_ONLY_STATE_FIELDS = [
  "audit_log",
  "audit_archive",
  "event_log",
  "perception_ledger",
  "subjective_memory",
  "subjective_reinforcement",
  // REQ-246b1 — undo does not reverse story journal entries.
  "story_journal",
] as const;

export const BOOKKEEPING_STATE_FIELDS = [
  "undo_stacks",
  "redo_stacks",
  "checkpoints",
  "connection_counter",
  "pending_staleness_counter",
] as const;

export type ApplyNovelMode = "undo" | "replace" | "checkpoint";

// Overwrite every Novel-tier field of `target` from `source`. The field list is
// the serialized state's own key set, so a newly added §7.7 group cannot be
// silently omitted (the drift that lost campaign_memory/compression_ladder).
export function applyNovelState(
  target: NovelState,
  source: NovelState,
  mode: ApplyNovelMode = "undo",
): void {
  const preserve = new Set<string>(["undo_stacks", "redo_stacks", "ruleset"]);
  if (mode === "undo" || mode === "checkpoint") {
    for (const key of APPEND_ONLY_STATE_FIELDS) preserve.add(key);
    for (const key of BOOKKEEPING_STATE_FIELDS) preserve.add(key);
    // REQ-040d — a badge switch is not a state operation for undo purposes, so
    // restoring a snapshot must not hand the caller a different badge.
    preserve.add("badge");
  }
  // REQ-241a — metadata is outside the checkpoint snapshot: an old checkpoint
  // that still carries it must not rewind the live file metadata.
  if (mode === "checkpoint") preserve.add("metadata");
  const src = source as unknown as Record<string, unknown>;
  const dst = target as unknown as Record<string, unknown>;
  // REQ-627/REQ-647 — the memory store is append-only and preserved on undo, so
  // its folds must be preserved too: a fold outlives the eviction it recorded.
  const liveFoldEntities =
    mode === "undo" || mode === "checkpoint" ? target.compression_ladder?.entities : undefined;
  for (const key of Object.keys(src)) {
    if (preserve.has(key)) continue;
    dst[key] = src[key];
  }
  if ((mode === "undo" || mode === "checkpoint") && source.compression_ladder) {
    target.compression_ladder = {
      ...source.compression_ladder,
      ...(liveFoldEntities ? { entities: liveFoldEntities } : {}),
    };
  }
}

export { resolveDataDir, locateStateDir } from "./data-dir.js";
export type { DataDirOptions, StateDirLocation, StateDirSource } from "./data-dir.js";
