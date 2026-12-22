#!/usr/bin/env npx tsx
/**
 * migrate-user-data.ts — User-data migration entry point (REQ-424, REQ-556). [entry point]
 *
 * Lists persisted state artifacts whose data-format fingerprint (REQ-423)
 * differs from the host's current value or is absent. The default invocation
 * is a dry run that reports what would change with no side effects. With
 * `--apply`, each stale artifact is loaded through the host's current model
 * (REQ-065), re-serialized, stamped with the current data-format fingerprint,
 * and written atomically after the original is backed up. Inert fields are
 * preserved. A migration that fails before completing leaves the original
 * unchanged (atomic tmp+rename) and names the artifact.
 */

import { readdirSync, existsSync, readFileSync, writeFileSync, renameSync, copyFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { readAndCompute } from "./lib/contract-fingerprint.js";
import { locateStateDir } from "../holonovel/src/core/data-dir.js";

const root = join(import.meta.dirname, "..");
// REQ-397 — resolve the same state location the server uses; a legacy in-tree
// directory is still honored, but the tooling never creates one.
const dataDir = locateStateDir(join(root, "holonovel")).dir;
const current = readAndCompute().dataFormat;
const apply = process.argv.includes("--apply");

// REQ-424 — load each artifact through the host's current model. Imported
// dynamically so the spec-repo tooling does not statically pull the server
// package into its TypeScript program; the relative path resolves to the
// deployed server's model when the entry point runs from a deployed tree.
const { migrateNovelData, preflightFreeSpace, decodePersistedArtifactBytes, encodePersistedArtifactText } = (await import(
  new URL("../holonovel/src/core/state.ts", import.meta.url).href
)) as {
  migrateNovelData: (data: unknown) => any;
  preflightFreeSpace: (probe: unknown, path: string, requiredBytes: number, onUnavailable?: () => void) => string | null;
  decodePersistedArtifactBytes: (buf: Buffer) => { text: string; compressed: boolean };
  encodePersistedArtifactText: (text: string, compressed: boolean) => Buffer;
};

const META_KEY = "__holonovel_meta";

interface Artifact {
  kind: string;   // "novel", "roster", "codex", "server-notes"
  name: string;
  path: string;
  data_format?: string;
}

// The packaged starter Novel is the compatibility reference for a player's
// Torre save: a save built against an older spec or a different room count is
// warned and left untouched. The local 85-room campaign is the model.
const SHIPPED_ARTIFACT = join(root, "holonovel", "content", "torre-nosferatu.json");
const STARTER_SLUG = "torre-nosferatu";

function shippedNovelShape(): { version: string; rooms: number } | null {
  try {
    const data = JSON.parse(readFileSync(SHIPPED_ARTIFACT, "utf-8"));
    return {
      version: String(data.spec_version ?? ""),
      rooms: Object.keys(data.world?.rooms ?? {}).length,
    };
  } catch {
    // No packaged artifact (a deployed tree without content) means no predicate.
    return null;
  }
}

function novelCompatibilityWarning(data: any): string | null {
  if (String(data?.slug ?? "") !== STARTER_SLUG) return null;
  const shipped = shippedNovelShape();
  if (!shipped) return null;
  const version = String(data?.spec_version ?? "");
  const rooms = Object.keys(data?.world?.rooms ?? {}).length;
  if (version && version >= shipped.version && rooms === shipped.rooms) return null;
  return `save spec ${version || "unknown"} with ${rooms} room(s); the shipped tower is spec ${shipped.version} with ${shipped.rooms} room(s)`;
}

function findArtifacts(): Artifact[] {
  const artifacts: Artifact[] = [];
  const novelsDir = join(dataDir, "novels");
  if (existsSync(novelsDir)) {
    for (const f of readdirSync(novelsDir)) {
      if (!f.endsWith(".json")) continue;
      const p = join(novelsDir, f);
      try {
        const { text } = decodePersistedArtifactBytes(readFileSync(p));
        const data = JSON.parse(text);
        artifacts.push({ kind: "novel", name: data.slug ?? f.replace(/\.json$/, ""), path: p, data_format: data.data_format });
      } catch {
        artifacts.push({ kind: "novel", name: f.replace(/\.json$/, ""), path: p });
      }
    }
  }
  for (const [kind, filename] of [["roster", "roster.json"], ["codex", "codex.json"], ["server-notes", "server-notes.json"]] as const) {
    const p = join(dataDir, filename);
    if (!existsSync(p)) continue;
    try {
      const { text } = decodePersistedArtifactBytes(readFileSync(p));
      const data = JSON.parse(text);
      artifacts.push({ kind, name: filename, path: p, data_format: data[META_KEY]?.data_format });
    } catch {
      artifacts.push({ kind, name: filename, path: p });
    }
  }
  return artifacts;
}

let spaceWarningEmitted = false;
function onSpaceProbeUnavailable(): void {
  if (spaceWarningEmitted) return;
  spaceWarningEmitted = true;
  process.stderr.write("[WARNING] free-space preflight skipped: available space unavailable\n");
}

function reStamp(artifact: Artifact): void {
  const { text: serializedInput, compressed } = decodePersistedArtifactBytes(readFileSync(artifact.path));
  const raw = JSON.parse(serializedInput);
  // REQ-065 — apply the host's current model to the persisted payload before
  // re-serializing. migrateNovelData spreads its input, so inert fields survive.
  const data = artifact.kind === "novel" ? migrateNovelData(raw) : raw;
  if (artifact.kind === "novel") {
    data.data_format = current;
  } else {
    data[META_KEY] = { ...(data[META_KEY] ?? {}), data_format: current };
  }
  // REQ-092/REQ-424 — a checksummed artifact (Novel payloads carry `_checksum`;
  // state.ts writePayload stamps it) must have its checksum recomputed over the
  // re-stamped payload. Otherwise the host's hasValidChecksum rejects the
  // primary write and silently restores the pre-migration `.bak`, so the
  // artifact stays [data-stale] despite the re-stamp.
  if (data._checksum !== undefined) {
    const payload = { ...data };
    delete payload._checksum;
    data._checksum = createHash("sha256").update(JSON.stringify(payload)).digest("hex");
  }
  const serialized = JSON.stringify(data, null, 2) + "\n";
  const encoded = encodePersistedArtifactText(serialized, compressed);
  const requiredBytes = statSync(artifact.path).size + encoded.length;
  const refusal = preflightFreeSpace(undefined, dataDir, requiredBytes, onSpaceProbeUnavailable);
  if (refusal) throw new Error(refusal);
  copyFileSync(artifact.path, `${artifact.path}.bak-${Date.now()}`);
  const tmp = artifact.path + `.${process.pid}.tmp`;
  writeFileSync(tmp, encoded);
  renameSync(tmp, artifact.path);
}

const artifacts = findArtifacts();
const incompatible: Array<{ artifact: Artifact; reason: string }> = [];
const stale = artifacts.filter((a) => {
  if (a.kind === "novel") {
    try {
      const { text } = decodePersistedArtifactBytes(readFileSync(a.path));
      const data = JSON.parse(text);
      const reason = novelCompatibilityWarning(data);
      if (reason) {
        incompatible.push({ artifact: a, reason });
        return false;
      }
    } catch {
      // An unreadable Novel is left to the host's [STATE_CONFLICT] path.
    }
  }
  return a.data_format !== current;
});

console.log(`migrate-user-data — ${apply ? "apply" : "dry run"} (REQ-424)`);
console.log(`Current data-format fingerprint: ${current}`);
console.log(`State directory: ${dataDir}`);
console.log("");
for (const { artifact, reason } of incompatible) {
  console.log(`  [WARNING] ${artifact.kind}:${artifact.name} — ${reason}. No file was written.`);
  console.log(`    Checkpoint offered: open the Novel and run manage_archive (action: checkpoint_set) before any manual migration.`);
}
if (incompatible.length > 0) console.log("");
if (stale.length === 0 && incompatible.length === 0) {
  console.log("No stale artifacts — all persisted state matches the current data-format fingerprint.");
  process.exit(0);
}
if (stale.length === 0) {
  console.log("No stale data-format artifacts; incompatible saves were left untouched.");
  process.exit(0);
}

console.log(`${stale.length} stale artifact(s)${apply ? "" : " (dry run — re-run with --apply to re-stamp)"}:`);
let failed = false;
for (const a of stale) {
  const why = a.data_format ? "fingerprint mismatch" : "no fingerprint";
  console.log(`  ${a.kind}:${a.name} — ${why}`);
  if (apply) {
    try {
      reStamp(a);
      console.log(`    re-stamped.`);
    } catch (e: any) {
      failed = true;
      console.log(`    FAILED (original unchanged): ${e.message}`);
    }
  }
}
if (failed) process.exit(1);
