// ruleset-registry.ts — shared source-registry helpers (REQ-421, REQ-579). [build tool]
//
// The slug→source registry lives under the server state directory (REQ-397) and
// never in the repository. This module owns the schema, load/save, the installed
// package scan, the legacy-surface staleness predicate (REQ-579), and emitter
// resolution so build-ruleset, update-rulesets, and update agree on one shape.
//
// The schema is additive over the original { source, package_format, built_at }:
// older entries load unchanged. Extra fields: `sources` (ordered recipe),
// `emitter`/`emitter_args` (the rebuild invocation), `base_content_hash` and
// `supplements` (REQ-557). No filesystem side effects beyond the exported calls.

import { readdirSync, existsSync, readFileSync, writeFileSync, appendFileSync, mkdirSync, renameSync, realpathSync, unlinkSync, cpSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { isAbsolute, join, resolve, sep } from "node:path";
import { CORE_TOOL_GROUPS } from "../../holonovel/src/rulesets.js";
import { hashParts, hashSourceDir, readParts } from "./ruleset-supplement.js";
import { calculateRulesetCoverage, type RulesetCoverage } from "./ruleset-coverage.js";

export interface RecipeSource {
  path: string;
  role: "new" | "supplement";
}

export interface RegistryEntry {
  // Absent/empty when update repairs a missing registry shape without inventing
  // a source path (REQ-671).
  source?: string;
  sources?: RecipeSource[];
  emitter?: string;
  emitter_args?: string[];
  package_format?: string;
  built_at?: string;
  base_content_hash?: string;
  supplements?: string[];
  // REQ-432a — the Appendix U license recorded at intake, so a package built
  // from a registered source can name it.
  source_license?: string;
  // REQ-676 — web-source provenance recorded at intake; declared license and
  // attribution are omitted when the snapshot has no declared value.
  source_url?: string;
  web_snapshot?: string;
  annotation_dir?: string;
  annotation_freshness_sha256?: string;
  snapshot_sha256?: string;
  declared_license?: string;
  attribution?: string;
  source_selection?: Record<string, unknown>;
  // REQ-671 — result content hash recorded after a supplement overlay.
  result_content_hash?: string;
}

function validateRegistryEntry(slug: string, value: unknown): RegistryEntry {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`Invalid ruleset registry entry '${slug}': expected an object`);
  }
  const entry = value as Record<string, unknown>;
  const requireString = (field: string, v: unknown) => {
    if (v !== undefined && typeof v !== "string") {
      throw new Error(`Invalid ruleset registry entry '${slug}': field '${field}' must be a string`);
    }
  };
  for (const field of [
    "source", "emitter", "package_format", "built_at",
    "base_content_hash", "source_license", "result_content_hash",
    "source_url", "web_snapshot", "annotation_dir", "annotation_freshness_sha256",
    "snapshot_sha256", "declared_license", "attribution",
  ]) {
    requireString(field, entry[field]);
  }
  if (entry.source_selection !== undefined) {
    if (!entry.source_selection || typeof entry.source_selection !== "object" || Array.isArray(entry.source_selection)) {
      throw new Error(`Invalid ruleset registry entry '${slug}': field 'source_selection' must be an object`);
    }
  }
  if (entry.sources !== undefined) {
    if (!Array.isArray(entry.sources)) {
      throw new Error(`Invalid ruleset registry entry '${slug}': field 'sources' must be an array`);
    }
    entry.sources.forEach((src, i) => {
      if (!src || typeof src !== "object" || Array.isArray(src)) {
        throw new Error(`Invalid ruleset registry entry '${slug}': field 'sources[${i}]' must be an object`);
      }
      const s = src as Record<string, unknown>;
      if (typeof s.path !== "string") {
        throw new Error(`Invalid ruleset registry entry '${slug}': field 'sources[${i}].path' must be a string`);
      }
      if (s.role !== "new" && s.role !== "supplement") {
        throw new Error(`Invalid ruleset registry entry '${slug}': field 'sources[${i}].role' must be 'new' or 'supplement'`);
      }
    });
  }
  if (entry.emitter_args !== undefined) {
    if (!Array.isArray(entry.emitter_args) || entry.emitter_args.some((a) => typeof a !== "string")) {
      throw new Error(`Invalid ruleset registry entry '${slug}': field 'emitter_args' must be an array of strings`);
    }
  }
  if (entry.supplements !== undefined) {
    if (!Array.isArray(entry.supplements) || entry.supplements.some((s) => typeof s !== "string")) {
      throw new Error(`Invalid ruleset registry entry '${slug}': field 'supplements' must be an array of strings`);
    }
  }
  return entry as unknown as RegistryEntry;
}

export function registryFile(dataDir: string): string {
  return join(dataDir, "ruleset-registry.json");
}

export function loadRegistry(dataDir: string): Record<string, RegistryEntry> {
  const file = registryFile(dataDir);
  // A missing registry is a fresh install; a present-but-unparseable one is
  // corruption and must not be silently replaced by an empty map (CR-18).
  if (!existsSync(file)) return {};
  let raw: string;
  try {
    raw = readFileSync(file, "utf-8");
  } catch (e) {
    throw new Error(`Cannot read ruleset registry ${file}: ${(e as Error).message}`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    throw new Error(`Corrupt ruleset registry ${file}: ${(e as Error).message}`);
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(`Corrupt ruleset registry ${file}: expected a JSON object`);
  }
  const entries: Record<string, RegistryEntry> = {};
  for (const [slug, value] of Object.entries(parsed as Record<string, unknown>)) {
    entries[slug] = validateRegistryEntry(slug, value);
  }
  return entries;
}

export function saveRegistry(dataDir: string, entries: Record<string, RegistryEntry>): void {
  mkdirSync(dataDir, { recursive: true });
  const file = registryFile(dataDir);
  const tmp = `${file}.tmp-${process.pid}`;
  try {
    writeFileSync(tmp, JSON.stringify(entries, null, 2) + "\n", "utf-8");
    renameSync(tmp, file);
  } catch (e) {
    try { unlinkSync(tmp); } catch { /* tmp may not exist; original untouched */ }
    throw e;
  }
}

// REQ-579 — a package whose tools predate the surface contract needs a rebuild
// even when its package-format fingerprint is current.
export function missingSurfaceDeclaration(installDir: string, slug: string): boolean {
  const toolsPath = join(installDir, slug, "tools.json");
  if (!existsSync(toolsPath)) return false;
  try {
    const tools = JSON.parse(readFileSync(toolsPath, "utf-8"));
    if (!Array.isArray(tools)) return false;
    return tools.some((tool: any) =>
      !tool?.group || !(CORE_TOOL_GROUPS as readonly string[]).includes(tool.group)
      || !Array.isArray(tool?.phases) || tool.phases.length === 0
      || (tool?.mutation_class !== "read" && tool?.mutation_class !== "write"));
  } catch {
    // Unreadable tools.json is not a surface defect; the host flags it at load.
    return false;
  }
}

export interface InstalledManifest {
  slug: string;
  package_format?: string;
  missing_surface: boolean;
}

export function installedManifests(installDir: string): InstalledManifest[] {
  if (!existsSync(installDir)) return [];
  const out: InstalledManifest[] = [];
  for (const entry of readdirSync(installDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const manifestPath = join(installDir, entry.name, "manifest.json");
    if (!existsSync(manifestPath)) continue;
    const missing_surface = missingSurfaceDeclaration(installDir, entry.name);
    try {
      const m = JSON.parse(readFileSync(manifestPath, "utf-8"));
      out.push({ slug: entry.name, package_format: m.package_format, missing_surface });
    } catch {
      out.push({ slug: entry.name, missing_surface });
    }
  }
  return out;
}

export interface ResolvedEmitter {
  emitter: string;
  args: string[];
}

export interface RebuildGateResult {
  name: string;
  status: "pass" | "fail";
  defect?: string;
}

export interface RebuildResult {
  ok: boolean;
  reason?: string;
  gates: RebuildGateResult[];
  content_hash?: string;
  counts?: { index: number; tools: number; collections: number };
}

export interface BaseEmissionState {
  state: "none" | "current" | "changed" | "unavailable" | "no-hash";
  recorded?: string;
  current?: string;
  reason?: string;
}

export interface SupplementDrift {
  slug: string;
  state: "missing-base" | "changed" | "unavailable" | "no-hash" | "none";
  recorded?: string;
  current?: string;
  reason?: string;
}

// REQ-671 — build-attempt record schema (version 1), one JSON line per emit
// attempt in `<dataDir>/build-jobs.jsonl` (Appendix V.1).
export interface BuildJobRecord {
  schema_version: 1;
  outcome: "ok" | "failed";
  slug: string;
  recipe: RecipeSource[];
  source_hash: string;
  content_hash: string | null;
  package_format: string;
  counts: { index: number; tools: number; collections: number };
  gates: RebuildGateResult[];
  converter: { name: string } | null;
  coverage?: RulesetCoverage;
  reason: string | null;
  recorded_at: string;
}

export interface BuildJobContext {
  dataDir: string;
  recipe: RecipeSource[];
  packageFormat?: string;
}

export function buildJobsFile(dataDir: string): string {
  return join(dataDir, "build-jobs.jsonl");
}

// One hash per source in recipe order: a durable parts directory hashes its
// five parts (raw, as `hashParts` computes); another directory hashes its
// sorted file lines; an empty or missing path is the literal `missing`; a
// multi-source recipe hashes the canonical JSON of its ordered per-source
// hashes.
export function sourceHashForRecipe(recipe: RecipeSource[]): string {
  if (!Array.isArray(recipe) || recipe.length === 0) return "missing";
  const perSource = recipe.map((src) => {
    const path = src?.path ?? "";
    if (!path || !existsSync(path)) return "missing";
    try {
      if (isDurablePartsDir(path)) return hashParts(readParts(path));
      const lines = hashSourceDir(path);
      if (lines.length === 0) return "missing";
      return createHash("sha256").update(lines.join("\n")).digest("hex");
    } catch {
      // An unreadable source has no usable hash; record it as missing.
      return "missing";
    }
  });
  if (perSource.length === 1) return perSource[0];
  return createHash("sha256").update(JSON.stringify(perSource)).digest("hex");
}

// Append one build record. Recording is observational: a write error is
// reported on stderr and never changes the emit outcome.
export function appendBuildJob(dataDir: string, record: BuildJobRecord): void {
  try {
    mkdirSync(dataDir, { recursive: true });
    appendFileSync(buildJobsFile(dataDir), JSON.stringify(record) + "\n");
  } catch (e) {
    console.error(`build-record: cannot append ${buildJobsFile(dataDir)}: ${(e as Error).message}`);
  }
}

// REQ-557 — base drift is measured against the base's *current emission* (the
// emitter's committed baseline, dry-run), never the frozen overlay snapshot and
// never the overlaid package manifest. Four distinct states keep a caller from
// reporting "current" when it could not resolve the base.
export function baseEmissionState(
  root: string, installDir: string, slug: string, entry: RegistryEntry | undefined,
): BaseEmissionState {
  const recorded = entry?.base_content_hash;
  if (!recorded) return { state: "none", reason: "no recorded base content hash" };
  const resolved = resolveEmitter(root, installDir, slug, entry);
  if (!resolved) return { state: "unavailable", recorded, reason: "no recorded emitter or source" };
  const r = spawnSync("node", [resolved.emitter, ...resolved.args, "--dry-run", "--json"], {
    cwd: root, encoding: "utf-8",
  });
  if (r.status !== 0) {
    return { state: "no-hash", recorded, reason: `emitter exited ${r.status}` };
  }
  try {
    const lines = (r.stdout ?? "").trim().split("\n");
    const parsed = JSON.parse(lines[lines.length - 1] ?? "{}");
    const current = parsed.content_hash;
    if (typeof current !== "string") throw new Error("no content_hash");
    return { state: current === recorded ? "current" : "changed", recorded, current };
  } catch {
    return { state: "no-hash", recorded, reason: "emitter did not report a content hash" };
  }
}

// Apply durable metadata to a staged package before the gates run (REQ-671):
// manifest fields, and the converted-source artifact copy.
function applyStagingMetadata(
  staging: string,
  metadata: Record<string, any> | undefined,
  metadataDir: string | undefined,
): void {
  if (!metadata) return;
  const manifestPath = join(staging, "manifest.json");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf-8"));
  if (typeof metadata.name === "string" && metadata.name.trim() !== "") manifest.name = metadata.name;
  for (const key of ["source_license", "creator", "attribution", "converter", "built_at"]) {
    if (metadata[key] !== undefined) manifest[key] = metadata[key];
  }
  if (metadata.source_workflow !== undefined) manifest.source_workflow = metadata.source_workflow;
  if (metadata.converted_source !== undefined) {
    if (!metadataDir) throw new Error("converted_source requires metadataDir");
    const rel = metadata.converted_source;
    if (typeof rel !== "string" || isAbsolute(rel)) {
      throw new Error(`converted_source '${String(rel)}' must be a relative path`);
    }
    const root = resolve(metadataDir);
    const src = resolve(root, rel);
    if (!(src.startsWith(root + sep))) {
      throw new Error(`converted_source '${rel}' escapes the parts directory`);
    }
    if (!existsSync(src)) throw new Error(`converted_source '${rel}' not found in ${metadataDir}`);
    cpSync(src, join(staging, "converted-source.md"));
    manifest.converted_source = "converted-source.md";
    manifest.source_workflow = "convert";
  }
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
}

// REQ-563/REQ-564/REQ-671 — one staged rebuild path shared by `build-ruleset`
// and `update`: run the emitter into `<install>/<slug>.staging-<pid>` via its
// `--out` argument with `--staged`, apply durable metadata, run each package
// gate separately, then back up and swap. A gate defect or emitter failure
// removes staging and leaves the installed package untouched. An emitter that
// cannot stage is refused, never installed un-gated.
//
// The gate set is REQ-430 (tool schemas), REQ-559 (model shape) and REQ-560
// (ruleset-free replay).
export function runRebuildWithGates({
  root, installDir, slug, emitter, args, metadata, metadataDir, record,
}: {
  root: string;
  installDir: string;
  slug: string;
  emitter: string;
  args: string[];
  metadata?: Record<string, any>;
  metadataDir?: string;
  record?: BuildJobContext;
}): RebuildResult {
  const target = join(installDir, slug);
  const staging = `${target}.staging-${process.pid}`;
  const metadataConverter = typeof metadata?.converter === "string" && metadata.converter.trim() !== ""
    ? { name: metadata.converter }
    : null;
  const emitRecord = (fields: {
    outcome: "ok" | "failed";
    gates: RebuildGateResult[];
    content_hash?: string | null;
    counts?: { index: number; tools: number; collections: number };
    converter?: { name: string } | null;
    coverage?: RulesetCoverage | null;
    package_format?: string;
    reason?: string | null;
  }): void => {
    if (!record) return;
    appendBuildJob(record.dataDir, {
      schema_version: 1,
      outcome: fields.outcome,
      slug,
      recipe: (record.recipe ?? []).map((r) => ({ path: r.path, role: r.role })),
      source_hash: sourceHashForRecipe(record.recipe ?? []),
      content_hash: fields.content_hash ?? null,
      package_format: record.packageFormat ?? fields.package_format ?? "",
      counts: fields.counts ?? { index: 0, tools: 0, collections: 0 },
      gates: fields.gates,
      converter: fields.converter ?? null,
      ...(fields.coverage ? { coverage: fields.coverage } : {}),
      reason: fields.reason ?? null,
      recorded_at: new Date().toISOString(),
    });
  };
  const coverageForStaging = (): RulesetCoverage | null => {
    try {
      const indexPath = join(staging, "index.json");
      const modelPath = join(staging, "model.json");
      if (!existsSync(indexPath) || !existsSync(modelPath)) return null;
      const index = JSON.parse(readFileSync(indexPath, "utf-8"));
      const model = JSON.parse(readFileSync(modelPath, "utf-8"));
      const sources = readdirSync(staging)
        .filter((name) => name.toLowerCase().endsWith(".md"))
        .sort()
        .map((name) => ({ name, markdown: readFileSync(join(staging, name), "utf-8") }));
      let decisionsText = "";
      const stagedDecisions = join(staging, "DECISIONS.md");
      if (existsSync(stagedDecisions)) {
        decisionsText = readFileSync(stagedDecisions, "utf-8");
      } else {
        for (const source of record?.recipe ?? []) {
          const candidate = join(source.path, "DECISIONS.md");
          if (existsSync(candidate)) {
            decisionsText = readFileSync(candidate, "utf-8");
            break;
          }
        }
      }
      return calculateRulesetCoverage({ sources, index, model, decisionsText });
    } catch {
      // Coverage is observational and never changes the emit outcome.
      return null;
    }
  };
  const outIdx = args.indexOf("--out");
  if (outIdx < 0 || outIdx === args.length - 1) {
    const reason = "emitter cannot stage (no --out argument)";
    emitRecord({ outcome: "failed", gates: [], reason, converter: metadataConverter });
    return { ok: false, reason, gates: [] };
  }
  const staged = [...args];
  staged[outIdx + 1] = staging;
  if (!staged.includes("--staged")) staged.push("--staged");
  rmSync(staging, { recursive: true, force: true });
  // Some emitters write straight into `--out` instead of creating it.
  mkdirSync(staging, { recursive: true });

  const run = spawnSync("node", [emitter, ...staged], { cwd: root, encoding: "utf-8" });
  const output = `${run.stdout ?? ""}${run.stderr ?? ""}`.trim();
  if (run.status !== 0) {
    rmSync(staging, { recursive: true, force: true });
    const reason = `emitter exited ${run.status}: ${output.slice(-400)}`;
    emitRecord({ outcome: "failed", gates: [], reason, converter: metadataConverter });
    return { ok: false, reason, gates: [] };
  }

  try {
    applyStagingMetadata(staging, metadata, metadataDir);
  } catch (e) {
    rmSync(staging, { recursive: true, force: true });
    const reason = `metadata application failed: ${(e as Error).message}`;
    emitRecord({ outcome: "failed", gates: [], reason, converter: metadataConverter });
    return { ok: false, reason, gates: [] };
  }

  const modelGateArgs = [staging];
  const convertedSource = join(staging, "converted-source.md");
  if (existsSync(convertedSource)) {
    try {
      const stagedManifest = JSON.parse(readFileSync(join(staging, "manifest.json"), "utf-8"));
      if (stagedManifest?.source_workflow === "convert") {
        modelGateArgs.push("--source", convertedSource);
      }
    } catch {
      // Unreadable manifest is a gate failure; let check-ruleset-model report it.
    }
  }
  const gateDefs: Array<[string, string, string[]]> = [
    ["check-ruleset-package", "scripts/check-ruleset-package.ts", [staging]],
    ["check-ruleset-model", "scripts/check-ruleset-model.ts", modelGateArgs],
    ["test-ruleset-nonovel", "holonovel/scripts/test-ruleset-nonovel.ts", ["--package", staging]],
  ];
  const gates: RebuildGateResult[] = [];
  for (const [name, gate, gateArgs] of gateDefs) {
    const r = spawnSync("npx", ["tsx", join(root, gate), ...gateArgs], {
      cwd: root, encoding: "utf-8",
    });
    const detail = `${r.stdout ?? ""}${r.stderr ?? ""}`.trim();
    if (r.status !== 0) {
      gates.push({ name, status: "fail", defect: detail.slice(-600) });
    } else {
      gates.push({ name, status: "pass" });
    }
  }

  // Read the staged manifest summary before staging removal so a gate failure
  // can still record the staged hash and counts (REQ-671).
  const readSummary = (): {
    content_hash?: string;
    counts?: { index: number; tools: number; collections: number };
    converter?: { name: string };
    package_format?: string;
  } => {
    try {
      const manifest = JSON.parse(readFileSync(join(staging, "manifest.json"), "utf-8"));
      const summary: {
        content_hash?: string;
        counts?: { index: number; tools: number; collections: number };
        converter?: { name: string };
        package_format?: string;
      } = {};
      if (typeof manifest?.content_hash === "string") summary.content_hash = manifest.content_hash;
      if (manifest?.counts && typeof manifest.counts === "object") {
        summary.counts = {
          index: Number(manifest.counts.index ?? 0),
          tools: Number(manifest.counts.tools ?? 0),
          collections: Number(manifest.counts.collections ?? 0),
        };
      }
      if (typeof manifest?.converter === "string" && manifest.converter.trim() !== "") {
        summary.converter = { name: manifest.converter };
      }
      if (typeof manifest?.package_format === "string") summary.package_format = manifest.package_format;
      return summary;
    } catch {
      // No readable staged manifest: fall back to null hash and zero counts.
      return {};
    }
  };

  const failed = gates.find((g) => g.status === "fail");
  if (failed) {
    const summary = readSummary();
    const coverage = coverageForStaging();
    rmSync(staging, { recursive: true, force: true });
    const reason = `${failed.name} failed: ${failed.defect ?? ""}`;
    emitRecord({
      outcome: "failed",
      gates,
      content_hash: summary.content_hash ?? null,
      counts: summary.counts,
      converter: summary.converter ?? metadataConverter,
      coverage,
      package_format: summary.package_format,
      reason,
    });
    return { ok: false, reason, gates };
  }

  const summary = readSummary();
  const coverage = coverageForStaging();
  const content_hash = summary.content_hash;
  const counts = summary.counts;

  if (existsSync(target)) {
    const backup = join(installDir, "..", `rulesets-backup-${slug}-${Date.now()}`);
    cpSync(target, backup, { recursive: true });
  }
  cpSync(staging, target, { recursive: true });
  rmSync(staging, { recursive: true, force: true });
  emitRecord({
    outcome: "ok",
    gates,
    content_hash: content_hash ?? null,
    counts,
    converter: summary.converter ?? metadataConverter,
    coverage,
    package_format: summary.package_format,
    reason: null,
  });
  return { ok: true, gates, content_hash, counts };
}

const DURABLE_PART_FILES = ["index.json", "model.json", "tools.json", "resources.json", "prompts.json"];

export function isDurablePartsDir(dir: string): boolean {
  if (!dir) return false;
  return DURABLE_PART_FILES.every((f) => existsSync(join(dir, f))) && existsSync(join(dir, "ruleset.json"));
}

function baseDurableSource(entry: RegistryEntry | undefined): string | null {
  const candidates: string[] = [];
  for (const src of entry?.sources ?? []) {
    if (src.role === "new") candidates.push(src.path);
  }
  if (entry?.source) candidates.push(entry.source);
  return candidates.find((p) => isDurablePartsDir(p)) ?? null;
}

// REQ-563/REQ-564/REQ-671 — resolve the per-slug rebuild invocation. Order:
// recorded emitter → committed repo emitter → an emitter discovered beside the
// recorded source → the built-in durable-parts emitter when a source path is a
// durable parts directory containing ruleset.json. The built-in script is an
// explicit trusted path; existing trusted-root rules and external emitters are
// unchanged.
export function resolveEmitter(
  root: string,
  installDir: string,
  slug: string,
  entry: RegistryEntry | undefined,
): ResolvedEmitter | null {
  const repoEmitter = join(root, "scripts", "ruleset-builds", slug, "build-package.mjs");
  const builtInEmitter = join(root, "scripts", "emit-ruleset-package.mjs");
  const durableSource = baseDurableSource(entry);
  const candidates: string[] = [];
  if (entry?.emitter) candidates.push(entry.emitter);
  if (existsSync(repoEmitter)) candidates.push(repoEmitter);
  if (entry?.source) {
    const src = entry.source;
    candidates.push(join(src, "build", "build-package.mjs"));
    candidates.push(join(join(src, ".."), "build", "build-package.mjs"));
    candidates.push(join(src, "build-package.mjs"));
  }
  if (durableSource) candidates.push(builtInEmitter);
  // Only execute an emitter that resolves under the repo's per-slug build
  // directory (or an operator-configured trusted root), plus the explicit
  // built-in emitter path. The registry lives in a writable data dir, so an
  // unconstrained path is a code-execution vector (CR-16).
  const trustedRoots = [join(root, "scripts", "ruleset-builds", slug)];
  if (process.env.HOLONOVEL_TRUSTED_EMITTER_ROOT) trustedRoots.push(process.env.HOLONOVEL_TRUSTED_EMITTER_ROOT);
  const isExplicitBuiltIn = (candidate: string): boolean => {
    try {
      return candidate === builtInEmitter || realpathSync(candidate) === realpathSync(builtInEmitter);
    } catch {
      return false;
    }
  };
  const isTrusted = (candidate: string): boolean => {
    if (isExplicitBuiltIn(candidate)) return true;
    try {
      const real = realpathSync(candidate);
      return trustedRoots.some((rootDir) => {
        let realRoot: string;
        try { realRoot = realpathSync(rootDir); } catch { return false; }
        return real === realRoot || real.startsWith(realRoot + sep);
      });
    } catch {
      return false;
    }
  };
  const emitter = candidates.find((c) => existsSync(c) && isTrusted(c));
  if (!emitter) return null;
  const target = join(installDir, slug);
  if (emitter === builtInEmitter) {
    // REQ-671 — built-in args name the durable parts directory, slug, and out.
    const args = entry?.emitter_args && entry.emitter_args.length > 0
      ? entry.emitter_args
      : ["--parts", durableSource ?? entry?.source ?? "", "--slug", slug, "--out", "{dir}"];
    return { emitter, args: args.map((a) => a.replaceAll("{dir}", target)) };
  }
  // REQ-563 — a repo emitter supplies its own committed baseline, so `--out`
  // is the only argument it needs; injecting `--baseline {dir}` would make a
  // fresh clone depend on an installed package.
  const args = entry?.emitter_args ?? ["--out", "{dir}"];
  return { emitter, args: args.map((a) => a.replaceAll("{dir}", target)) };
}

// REQ-557/REQ-671 — supplement entries are the registry recipes carrying a
// supplement role/source or a base content hash.
export function isSupplementEntry(entry: RegistryEntry | undefined): boolean {
  if (!entry) return false;
  if (Array.isArray(entry.supplements) && entry.supplements.length > 0) return true;
  if (Array.isArray(entry.sources) && entry.sources.some((s) => s.role === "supplement")) return true;
  return entry.base_content_hash !== undefined;
}

// Shared supplement-drift classifier (REQ-557, REQ-671): used by both `update`
// and `update-rulesets` so both name missing-base and every drift state.
export function supplementDrifts(
  root: string,
  installDir: string,
  registry: Record<string, RegistryEntry>,
): SupplementDrift[] {
  const out: SupplementDrift[] = [];
  for (const [slug, entry] of Object.entries(registry)) {
    if (!isSupplementEntry(entry)) continue;
    if (!existsSync(join(installDir, slug, "manifest.json"))) {
      out.push({ slug, state: "missing-base", reason: `supplement missing installed base — install ${slug} first` });
      continue;
    }
    const base = baseEmissionState(root, installDir, slug, entry);
    if (base.state === "changed") {
      out.push({ slug, state: "changed", recorded: base.recorded, current: base.current });
    } else if (base.state === "unavailable") {
      out.push({ slug, state: "unavailable", reason: base.reason ?? "no recorded emitter or source" });
    } else if (base.state === "no-hash") {
      out.push({ slug, state: "no-hash", reason: base.reason ?? "emitter did not report a content hash" });
    } else if (base.state === "none") {
      out.push({ slug, state: "none", reason: base.reason ?? "no recorded base content hash" });
    }
  }
  return out;
}

// REQ-671 — repair a missing or malformed registry entry shape for an
// installed package without inventing a source path.
export function repairRegistryEntry(
  entry: RegistryEntry | undefined,
  currentPackageFormat: string,
  stamp: string,
  installedPackageFormat?: string,
): RegistryEntry {
  const out: RegistryEntry = { ...(entry ?? {}) };
  if (typeof out.source !== "string") out.source = "";
  if (!Array.isArray(out.sources)) {
    out.sources = out.source ? [{ path: out.source, role: "new" }] : [];
  }
  if (typeof out.package_format !== "string") {
    out.package_format = installedPackageFormat ?? currentPackageFormat;
  }
  if (typeof out.built_at !== "string") out.built_at = stamp;
  return out;
}
