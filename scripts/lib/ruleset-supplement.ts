#!/usr/bin/env npx tsx
/**
 * ruleset-supplement.ts — supplement overlay and provenance helpers
 * (REQ-395a, REQ-421, REQ-557). [build tool]
 *
 * Pure part-level helpers for a supplement build: read the five durable parts,
 * merge a supplement onto a base by key (replace, never append), hash the parts
 * the same way the package emitter does, and freeze a base snapshot for
 * deterministic re-overlay. No filesystem mutation beyond the exported calls.
 */
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
// @ts-ignore — plain ESM shared helpers (no TS declaration); same module the emitter uses
import { readRulesetMetadata, validateRulesetMetadata } from "./ruleset-package.mjs";

export interface PackageParts {
  index: any[];
  model: Record<string, any>;
  tools: any[];
  resources: any[];
  prompts: any[];
}

export const PARTS_FILES = ["index.json", "model.json", "tools.json", "resources.json", "prompts.json"] as const;

export function readParts(dir: string): PackageParts {
  const read = (file: string) => JSON.parse(readFileSync(join(dir, file), "utf-8"));
  return {
    index: read("index.json"),
    model: read("model.json"),
    tools: read("tools.json"),
    resources: read("resources.json"),
    prompts: read("prompts.json"),
  };
}

// A supplement is a durable parts directory when all five files are present.
// A Markdown-only directory needs extraction and is recorded, not overlaid.
export function readSupplementParts(dir: string): PackageParts | null {
  if (!PARTS_FILES.every((file) => existsSync(join(dir, file)))) return null;
  return readParts(dir);
}

const keyOf = (entry: any, kind: "index" | "tools" | "resources" | "prompts"): string =>
  kind === "index" ? String(entry?.id ?? entry?.anchor ?? "")
    : kind === "resources" ? String(entry?.uri ?? entry?.name ?? "")
      : String(entry?.name ?? "");

// Replace-by-key: a supplement entry replaces a base entry in place, a new
// entry appends. Re-running with unchanged sources is therefore idempotent and
// never duplicates prior supplement content (REQ-557).
function mergeList(base: any[], supplement: any[], kind: "index" | "tools" | "resources" | "prompts"): any[] {
  const out = [...base];
  for (const entry of supplement) {
    const key = keyOf(entry, kind);
    const at = out.findIndex((existing) => keyOf(existing, kind) === key);
    if (at >= 0) out[at] = entry;
    else out.push(entry);
  }
  return out;
}

function mergeModel(base: Record<string, any>, supplement: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = { ...base };
  for (const [topKey, value] of Object.entries(supplement)) {
    const prior = out[topKey];
    if (value && typeof value === "object" && !Array.isArray(value)
      && prior && typeof prior === "object" && !Array.isArray(prior)) {
      out[topKey] = { ...prior, ...value };
    } else {
      out[topKey] = value;
    }
  }
  return out;
}

export function mergeParts(base: PackageParts, supplements: PackageParts[]): PackageParts {
  let merged: PackageParts = { ...base, index: [...base.index], tools: [...base.tools], resources: [...base.resources], prompts: [...base.prompts] };
  for (const supplement of supplements) {
    merged = {
      index: mergeList(merged.index, supplement.index, "index"),
      model: mergeModel(merged.model, supplement.model),
      tools: mergeList(merged.tools, supplement.tools, "tools"),
      resources: mergeList(merged.resources, supplement.resources, "resources"),
      prompts: mergeList(merged.prompts, supplement.prompts, "prompts"),
    };
  }
  return merged;
}

export function writeParts(dir: string, parts: PackageParts): void {
  mkdirSync(dir, { recursive: true });
  for (const file of PARTS_FILES) {
    const value = parts[file.replace(".json", "") as keyof PackageParts];
    writeFileSync(join(dir, file), JSON.stringify(value, null, 2) + "\n");
  }
}

// REQ-557/REQ-561 — the same canonical hash the emitter computes, over the five
// parts only.
export function hashParts(parts: PackageParts): string {
  const canonical = (obj: unknown) => JSON.stringify(JSON.parse(JSON.stringify(obj)));
  const h = createHash("sha256");
  for (const obj of [parts.index, parts.model, parts.tools, parts.resources, parts.prompts]) h.update(canonical(obj));
  return h.digest("hex");
}

// Per-file SHA-256 of a supplement source, recorded so a source change is
// visible in the registry and the provenance log.
export function hashSourceDir(dir: string): string[] {
  const hashes: string[] = [];
  const walk = (current: string, prefix: string): void => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      const abs = join(current, entry.name);
      if (entry.isDirectory()) walk(abs, rel);
      else hashes.push(`${createHash("sha256").update(readFileSync(abs)).digest("hex")}  ${rel}`);
    }
  };
  walk(dir, "");
  return hashes.sort();
}

// Freeze the pre-overlay base parts. The snapshot is the rebuild input only;
// drift is measured against the base's current emission (REQ-557).
export function snapshotBase(dataDir: string, installDir: string, slug: string): string {
  const target = join(dataDir, "ruleset-bases", slug);
  if (existsSync(join(target, "index.json"))) return target;
  mkdirSync(target, { recursive: true });
  for (const file of PARTS_FILES) cpSync(join(installDir, slug, file), join(target, file));
  for (const extra of ["ruleset.json", "converted-source.md"]) {
    const src = join(installDir, slug, extra);
    if (existsSync(src)) cpSync(src, join(target, extra));
  }
  return target;
}

// ── REQ-671 — refreshed-base resolution and metadata overlay ────────────────

export interface ResolvedBaseParts {
  dir: string;
  metadataDir: string;
  metadata: Record<string, any> | null;
  origin: "emitter" | "durable" | "snapshot";
}

function readMetaOptional(dir: string): Record<string, any> | null {
  return readRulesetMetadata(dir);
}

function isDurablePartsDir(dir: string): boolean {
  return PARTS_FILES.every((f) => existsSync(join(dir, f))) && existsSync(join(dir, "ruleset.json"));
}

function baseDurableSource(entry: any): string | null {
  const candidates: string[] = [];
  if (Array.isArray(entry?.sources)) {
    for (const src of entry.sources) if (src?.role === "new" && typeof src.path === "string") candidates.push(src.path);
  }
  if (typeof entry?.source === "string" && entry.source) candidates.push(entry.source);
  return candidates.find((p) => isDurablePartsDir(p)) ?? null;
}

// Resolve fresh base parts for a supplement overlay in order: (1) a committed
// repo emitter's `--staged` emission, (2) the base recipe's durable parts
// source, (3) the frozen snapshot.
export function resolveRefreshedBase(
  root: string,
  installDir: string,
  dataDir: string,
  slug: string,
  entry: any,
): ResolvedBaseParts {
  const repoEmitter = join(root, "scripts", "ruleset-builds", slug, "build-package.mjs");
  if (existsSync(repoEmitter)) {
    const tmpDir = join(dataDir, "tmp", `base-${slug}-${process.pid}`);
    rmSync(tmpDir, { recursive: true, force: true });
    const r = spawnSync("node", [repoEmitter, "--out", tmpDir, "--staged"], { cwd: root, encoding: "utf-8" });
    if (r.status !== 0 || !PARTS_FILES.every((f) => existsSync(join(tmpDir, f)))) {
      rmSync(tmpDir, { recursive: true, force: true });
      const detail = `${r.stdout ?? ""}${r.stderr ?? ""}`.trim().slice(-300);
      throw new Error(`base emitter failed (${slug}): ${detail}`);
    }
    let metadata = readMetaOptional(tmpDir);
    let metadataDir = tmpDir;
    if (!metadata) {
      const durable = baseDurableSource(entry);
      if (durable) {
        metadata = readMetaOptional(durable);
        if (metadata) metadataDir = durable;
      }
    }
    return { dir: tmpDir, metadataDir, metadata, origin: "emitter" };
  }
  const durable = baseDurableSource(entry);
  if (durable) {
    return { dir: durable, metadataDir: durable, metadata: readMetaOptional(durable), origin: "durable" };
  }
  const snapshot = snapshotBase(dataDir, installDir, slug);
  return { dir: snapshot, metadataDir: snapshot, metadata: readMetaOptional(snapshot), origin: "snapshot" };
}

// Merge base then supplement metadata; supplement values win.
export function mergeMetadata(
  base: Record<string, any> | null,
  supplement: Record<string, any> | null,
): Record<string, any> | null {
  if (!base && !supplement) return null;
  const out: Record<string, any> = { ...(base ?? {}) };
  for (const [key, value] of Object.entries(supplement ?? {})) {
    if (value !== undefined) out[key] = value;
  }
  if (out.converted_source) out.source_workflow = "convert";
  return out;
}

// Write the overlaid parts and merged ruleset.json into mergedDir, copying the
// effective converted_source into the work directory. Returns the metadata
// written, or null when neither side carries metadata.
export function writeOverlayParts({
  mergedDir,
  baseDir,
  baseParts,
  baseMetadata,
  baseMetadataDir,
  supplementDir,
  supplementParts,
  supplementMetadata,
}: {
  mergedDir: string;
  baseDir: string;
  baseParts: PackageParts;
  baseMetadata: Record<string, any> | null;
  baseMetadataDir: string;
  supplementDir: string;
  supplementParts: PackageParts;
  supplementMetadata: Record<string, any> | null;
}): Record<string, any> | null {
  const merged = mergeParts(baseParts, [supplementParts]);
  writeParts(mergedDir, merged);
  const mergedMetadata = mergeMetadata(baseMetadata, supplementMetadata);
  if (!mergedMetadata) return null;
  if (mergedMetadata.converted_source) {
    const origin = supplementMetadata?.converted_source
      ? supplementDir
      : baseMetadataDir;
    const src = join(origin, mergedMetadata.converted_source);
    if (!existsSync(src)) {
      throw new Error(`converted_source '${mergedMetadata.converted_source}' not found in ${origin}`);
    }
    const dest = join(mergedDir, mergedMetadata.converted_source);
    mkdirSync(dirname(dest), { recursive: true });
    cpSync(src, dest);
    mergedMetadata.source_workflow = "convert";
  }
  const normalized = validateRulesetMetadata(mergedMetadata, mergedDir);
  writeFileSync(join(mergedDir, "ruleset.json"), JSON.stringify(normalized, null, 2) + "\n");
  return normalized;
}
