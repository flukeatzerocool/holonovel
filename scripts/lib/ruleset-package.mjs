// ruleset-package.mjs — shared canonical-JSON + content-hash helpers for the
// ruleset build assets (scripts/ruleset-builds/<slug>/build-package.mjs) and
// the built-in durable-parts emitter (scripts/emit-ruleset-package.mjs,
// REQ-563, REQ-671).
//
// The hash is identical to the host's computeContentHash
// (holonovel/src/rulesets.ts, REQ-389): canonicalization strips to a compact
// JSON string over [index, model, tools, resources, prompts].

import * as crypto from "node:crypto";
import {
  cpSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync,
} from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import {
  headingContent,
  headingLineRange,
  normalizeAnchorKey,
  parseMarkdownHeadings,
  parseMarkdownTables,
  parseSearchOmissions,
} from "./ruleset-source.mjs";

export const canonical = (obj) => JSON.stringify(JSON.parse(JSON.stringify(obj)));

export function computeContentHash(index, model, tools, resources, prompts) {
  const h = crypto.createHash("sha256");
  for (const obj of [index, model, tools, resources, prompts]) h.update(canonical(obj));
  return h.digest("hex");
}

// REQ-552 — rephrase read-only tool descriptions so the TDQS mutation-verb scan
// does not match under readOnlyHint (the "persists nothing" family).
export function sanitizeReadOnlyDescription(d) {
  return String(d)
    .replace(/writes no state/gi, "no state change")
    .replace(/emits no audit entry/gi, "no audit entry")
    .replace(/changes no badge/gi, "no badge change")
    .replace(/persists nothing/gi, "no persistence");
}

// REQ-578 / REQ-582 / REQ-673 — a ruleset tool declares a host intent group,
// the phases it serves, and its mutation class (read for lookup/search/info/
// roll/table, write for create). A recorded user goal wins; otherwise fall back
// to the name/kind heuristic for legacy extracted tools. Shared so every
// emitter declares surfaces by one rule.
export const ALL_PHASES = ["none", "setup", "scene", "combat", "downtime", "closed"];
export function mutationClassFor(tool) {
  return tool.kind === "create" ? "write" : "read";
}
export function surfaceFor(tool) {
  const mutation_class = mutationClassFor(tool);
  // REQ-042g — a creation tool mutates the Novel and roster, so it is an
  // authoring surface rather than a lookup; it opens in setup and closes with
  // the Novel.
  if (tool.kind === "create") return { group: "author", phases: ["none", "setup", "scene", "closed"], mutation_class };
  const group = tool.user_goal
    ?? (tool.name === "core_mechanic" ? "table" : tool.kind === "roll" ? "resolve" : "lookup");
  if (group === "table") return { group, phases: ["none", "setup", "scene", "closed"], mutation_class };
  if (group === "resolve") return { group, phases: ["scene", "combat", "downtime"], mutation_class };
  return { group, phases: ALL_PHASES, mutation_class };
}

// Built-in and kit emitters normalise tools with the shared surface and
// read-only description sanitizer, in the kit's order.
export function normalizeTools(tools) {
  return tools.map((t) => ({
    ...t, ...surfaceFor(t), description: sanitizeReadOnlyDescription(t.description),
  }));
}

// Deterministic package emission (REQ-561): write the six-file declarative
// package from the canonical parts, deriving the content hash from the parts
// only (never the timestamp). Two emissions from identical parts + a fixed
// `builtAt` are byte-identical.
export function emitPackage(dir, { slug, name, hostVersion, packageFormat, index, model, tools, resources = [], prompts = [], builtAt = "1970-01-01T00:00:00.000Z", sourceWorkflow, searchIndexCoverage }) {
  const manifest = {
    slug, name, host_version: hostVersion, package_format: packageFormat,
    content_hash: computeContentHash(index, model, tools, resources, prompts),
    built_at: builtAt, counts: {},
    // REQ-585 — a converted package declares its source so the structure gate
    // can require per-table verification.
    ...(sourceWorkflow ? { source_workflow: sourceWorkflow } : {}),
    ...(searchIndexCoverage ? { search_index_coverage: searchIndexCoverage } : {}),
  };
  const files = {
    "manifest.json": manifest, "index.json": index, "model.json": model,
    "tools.json": tools, "resources.json": resources, "prompts.json": prompts,
  };
  mkdirSync(dir, { recursive: true });
  for (const [file, obj] of Object.entries(files)) {
    writeFileSync(join(dir, file), JSON.stringify(obj, null, 2) + "\n");
  }
  return manifest.content_hash;
}

// ── REQ-671 — ruleset.json durable metadata schema ──────────────────────────
export const RULESET_JSON_KEYS = [
  "name",
  "source_license",
  "creator",
  "attribution",
  "source_workflow",
  "converted_source",
  "converter",
  "built_at",
];

// Mirrors APPENDIX_U_LICENSES in holonovel/src/rulesets.ts (T826 pins parity).
export const RULESET_SOURCE_LICENSES = [
  "CC BY 4.0",
  "CC BY-SA 4.0",
  "CC BY 3.0",
  "CC BY 4.0 / CC0 1.0",
  "Artistic License 2.0",
  "MIT",
];

const DURABLE_PART_FILES = ["index.json", "model.json", "tools.json", "resources.json", "prompts.json"];

function readJsonFile(file) {
  if (!existsSync(file)) throw new Error(`Missing package part '${basename(file)}' in ${dirname(file)}`);
  try {
    return JSON.parse(readFileSync(file, "utf-8"));
  } catch (e) {
    throw new Error(`Invalid JSON in '${basename(file)}': ${e.message}`);
  }
}

function isInside(parent, child) {
  const rel = relative(parent, child);
  return rel !== "" && !rel.startsWith(".." + sep) && rel !== ".." && !isAbsolute(rel);
}

// Schema validation for ruleset.json. Unknown keys fail; required `name`;
// optional source_license (Appendix U), creator, attribution, source_workflow
// (convert|markdown), converted_source (relative, inside the parts dir, target
// present), converter, built_at. A present converted_source sets the effective
// source_workflow to convert and conflicts with an explicit markdown workflow.
export function validateRulesetMetadata(value, partsDir) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("ruleset.json: expected a JSON object");
  }
  for (const key of Object.keys(value)) {
    if (!RULESET_JSON_KEYS.includes(key)) throw new Error(`ruleset.json: unknown key '${key}'`);
  }
  if (typeof value.name !== "string" || value.name.trim() === "") {
    throw new Error("ruleset.json: 'name' is required and must be a non-empty string");
  }
  for (const key of ["creator", "attribution", "converter"]) {
    if (value[key] !== undefined && (typeof value[key] !== "string" || value[key].trim() === "")) {
      throw new Error(`ruleset.json: '${key}' must be a non-empty string`);
    }
  }
  if (value.source_license !== undefined) {
    if (typeof value.source_license !== "string" || !RULESET_SOURCE_LICENSES.includes(value.source_license)) {
      throw new Error(`ruleset.json: source_license '${String(value.source_license)}' is not an Appendix U license`);
    }
  }
  if (value.built_at !== undefined && typeof value.built_at !== "string") {
    throw new Error("ruleset.json: 'built_at' must be a string");
  }
  if (value.source_workflow !== undefined
    && value.source_workflow !== "convert" && value.source_workflow !== "markdown") {
    throw new Error(`ruleset.json: source_workflow '${String(value.source_workflow)}' must be 'convert' or 'markdown'`);
  }
  const metadata = { ...value };
  if (value.converted_source !== undefined) {
    const relPath = value.converted_source;
    if (typeof relPath !== "string" || relPath.trim() === "") {
      throw new Error("ruleset.json: 'converted_source' must be a relative path string");
    }
    if (isAbsolute(relPath)) {
      throw new Error(`ruleset.json: converted_source '${relPath}' must be a relative path`);
    }
    if (value.source_workflow === "markdown") {
      throw new Error(`ruleset.json: converted_source '${relPath}' conflicts with source_workflow 'markdown'`);
    }
    if (!partsDir) {
      throw new Error(`ruleset.json: converted_source '${relPath}' requires the parts directory`);
    }
    const root = resolve(partsDir);
    const target = resolve(root, relPath);
    if (!isInside(root, target)) {
      throw new Error(`ruleset.json: converted_source '${relPath}' escapes the parts directory`);
    }
    if (!existsSync(target) || !statSync(target).isFile()) {
      throw new Error(`ruleset.json: converted_source '${relPath}' not found in ${partsDir}`);
    }
    metadata.source_workflow = "convert";
  }
  return metadata;
}

// Read and validate <dir>/ruleset.json; returns null when the file is absent.
export function readRulesetMetadata(dir) {
  const file = join(dir, "ruleset.json");
  if (!existsSync(file)) return null;
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(file, "utf-8"));
  } catch (e) {
    throw new Error(`ruleset.json: invalid JSON (${e.message})`);
  }
  return validateRulesetMetadata(parsed, dir);
}

// REQ-671 — counts helper: index length, tools length, and the sum of own-key
// counts over object-valued model collections (excluding manifest-like keys).
export function computeCounts(index, tools, model) {
  const excluded = new Set(["info", "creation", "parser_verbs", "prompt_inputs"]);
  let collections = 0;
  for (const [key, value] of Object.entries(model ?? {})) {
    if (excluded.has(key)) continue;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      collections += Object.keys(value).length;
    }
  }
  return {
    index: Array.isArray(index) ? index.length : 0,
    tools: Array.isArray(tools) ? tools.length : 0,
    collections,
  };
}

// Apply the durable metadata fields present on the manifest.
export function applyManifestMetadata(manifest, metadata) {
  if (!metadata) return manifest;
  for (const key of ["source_license", "creator", "attribution", "converter", "built_at"]) {
    if (metadata[key] !== undefined) manifest[key] = metadata[key];
  }
  if (metadata.source_workflow !== undefined) manifest.source_workflow = metadata.source_workflow;
  if (metadata.converted_source !== undefined) {
    manifest.converted_source = "converted-source.md";
    manifest.source_workflow = "convert";
  }
  return manifest;
}

// Copy the validated converted_source into <outDir>/converted-source.md.
export function copyConvertedSource(partsDir, metadata, outDir) {
  if (!metadata?.converted_source) return null;
  const root = resolve(partsDir);
  const src = resolve(root, metadata.converted_source);
  if (isAbsolute(metadata.converted_source) || !isInside(root, src)) {
    throw new Error(`ruleset.json: converted_source '${metadata.converted_source}' escapes the parts directory`);
  }
  if (!existsSync(src)) {
    throw new Error(`ruleset.json: converted_source '${metadata.converted_source}' not found in ${partsDir}`);
  }
  mkdirSync(outDir, { recursive: true });
  const dest = join(outDir, "converted-source.md");
  cpSync(src, dest);
  return dest;
}


// REQ-315a — build-time search index generation for converted sources. Every
// source heading is covered either by an existing index entry (matching
// normalized anchors, including legacy "Chapter > Heading" paths), a declared
// justified omission in the durable-parts DECISIONS.md, or a generated index
// entry. An omission rule without a justification refuses emission naming the
// heading.
function roundCoverage(value) {
  return Math.round(value * 100) / 100;
}

function applyConvertedSourceIndex(partsDir, metadata, slug, existingIndex, inputModel) {
  const index = Array.isArray(existingIndex) ? [...existingIndex] : [];
  const model = inputModel && typeof inputModel === "object" && !Array.isArray(inputModel) ? { ...inputModel } : {};
  const sourcePath = resolve(partsDir, metadata.converted_source);
  const markdown = readFileSync(sourcePath, "utf-8");
  const headings = parseMarkdownHeadings(markdown);
  if (headings.length === 0) {
    return {
      index,
      model,
      coverage: {
        declared: true,
        source_headings: 0,
        indexed: 0,
        waived: [],
        coverage_pct: 100,
        headings: [],
      },
    };
  }
  const decisionsPath = join(partsDir, "DECISIONS.md");
  const decisions = existsSync(decisionsPath) ? readFileSync(decisionsPath, "utf-8") : "";
  const omissions = parseSearchOmissions(decisions);
  const omittedByAnchor = new Map();
  for (const omission of omissions) {
    const match = headings.find((heading) =>
      normalizeAnchorKey(heading.anchor) === omission.anchor
      || normalizeAnchorKey(heading.text) === omission.anchor,
    );
    if (!match) continue;
    if (!omission.reason) {
      throw new Error(
        `DECISIONS.md search omission for heading '${match.text}' (${match.anchor}) has no justification — fix: add a reason after the heading (for example "- Search omission: ${match.text} — <justification>") or index the heading`,
      );
    }
    omittedByAnchor.set(match.anchor, { ...omission, heading: match.text });
  }
  // Enrich existing entries that match a source heading with the heading path
  // and line range when those are derivable and not already present.
  const headingByKey = new Map();
  headings.forEach((heading, position) => {
    for (const key of [heading.anchor, heading.text]) {
      const normalized = normalizeAnchorKey(key);
      if (normalized && !headingByKey.has(normalized)) {
        headingByKey.set(normalized, { heading, position });
      }
    }
  });
  const enriched = index.map((entry) => {
    if (!entry || typeof entry !== "object") return entry;
    const keys = [entry.anchor, entry.id]
      .filter((value) => typeof value === "string" && value.trim())
      .map((value) => normalizeAnchorKey(value));
    const match = keys.map((key) => headingByKey.get(key)).find(Boolean);
    if (!match) return entry;
    return {
      ...entry,
      heading_path: entry.heading_path ?? match.heading.path,
      line_range: entry.line_range ?? headingLineRange(markdown, headings, match.position),
    };
  });
  index.splice(0, index.length, ...enriched);
  const covered = new Set();
  for (const entry of index) {
    if (!entry || typeof entry !== "object") continue;
    if (typeof entry.anchor === "string" && entry.anchor.trim()) {
      covered.add(normalizeAnchorKey(entry.anchor));
    }
    if (typeof entry.id === "string" && entry.id.trim()) {
      covered.add(normalizeAnchorKey(entry.id));
    }
  }
  const usedIds = new Set(index.map((entry) => (entry && typeof entry.id === "string" ? entry.id : "")));
  const sourceFile = basename(metadata.converted_source);
  const declaredHeadings = [];
  const waived = [];
  let indexed = 0;
  for (let i = 0; i < headings.length; i++) {
    const heading = headings[i];
    const normalized = normalizeAnchorKey(heading.anchor);
    const omission = omittedByAnchor.get(heading.anchor);
    if (omission) {
      declaredHeadings.push({ heading: heading.text, anchor: heading.anchor, waived: true });
      waived.push({ heading: heading.text, anchor: heading.anchor, reason: omission.reason });
      continue;
    }
    if (covered.has(normalized)) {
      declaredHeadings.push({ heading: heading.text, anchor: heading.anchor });
      indexed++;
      continue;
    }
    let id = `${slug}-${heading.anchor}`;
    let suffix = 1;
    while (usedIds.has(id)) {
      id = `${slug}-${heading.anchor}-${suffix++}`;
    }
    usedIds.add(id);
    index.push({
      id,
      anchor: heading.anchor,
      heading_path: heading.path,
      line_range: headingLineRange(markdown, headings, i),
      source_file: sourceFile,
      content: headingContent(markdown, headings, i),
      category: "rules",
      confidence: "HIGH",
    });
    covered.add(normalized);
    declaredHeadings.push({ heading: heading.text, anchor: heading.anchor });
    indexed++;
  }
  // REQ-585/REQ-675 — converted source tables are emitted structurally when
  // rows are consistent, or explicitly excluded with the inconsistency reason.
  // Page-local preamble tables (no preceding heading) and tables under an
  // omitted heading are not candidates.
  const tables = model.tables && typeof model.tables === "object" && !Array.isArray(model.tables)
    ? { ...model.tables }
    : {};
  const existingAnchors = new Set();
  for (const collName of ["tables", "generation_tables"]) {
    const coll = model[collName];
    if (!coll || typeof coll !== "object" || Array.isArray(coll)) continue;
    for (const entry of Object.values(coll)) {
      if (!entry || typeof entry !== "object") continue;
      if (typeof entry.source_anchor === "string" && entry.source_anchor.trim()) {
        existingAnchors.add(normalizeAnchorKey(entry.source_anchor));
      }
    }
  }
  const tableCounts = new Map();
  for (const table of parseMarkdownTables(markdown)) {
    if (!table.heading) continue;
    if (omittedByAnchor.has(table.heading.anchor)) continue;
    const headingNorm = normalizeAnchorKey(table.heading.anchor);
    if (existingAnchors.has(headingNorm)) continue;
    const ordinal = (tableCounts.get(headingNorm) ?? 0) + 1;
    tableCounts.set(headingNorm, ordinal);
    let key = ordinal === 1 ? table.heading.anchor : `${table.heading.anchor}-${ordinal}`;
    let suffix = 2;
    while (Object.prototype.hasOwnProperty.call(tables, key)) {
      key = `${table.heading.anchor}-${ordinal}-${suffix++}`;
    }
    const name = ordinal === 1 ? table.heading.text : `${table.heading.text} (table ${ordinal})`;
    const entry = {
      name,
      headers: table.headers,
      rows: table.rows,
      source_anchor: table.heading.anchor,
      heading_path: table.heading.path,
      line_range: `${table.start_line}-${table.end_line}`,
    };
    if (table.consistent) entry.structure_verified = true;
    else entry.structure_excluded = `inconsistent table rows: ${table.issues.join("; ")}`;
    tables[key] = entry;
  }
  if (Object.keys(tables).length > 0 && (!model.tables || typeof model.tables !== "object" || Array.isArray(model.tables))) {
    model.tables = tables;
  } else if (Object.keys(tables).length > 0) {
    model.tables = tables;
  }

  const coveredCount = indexed + waived.length;
  return {
    index,
    model,
    coverage: {
      declared: true,
      source_headings: headings.length,
      indexed,
      waived,
      coverage_pct: headings.length === 0 ? 100 : roundCoverage((coveredCount / headings.length) * 100),
      headings: declaredHeadings,
    },
  };
}

// REQ-671 — emit the six-file package plus optional converted-source.md from a
// durable parts directory. Pure: no gates, no backups, no staging.
export function emitDurablePackage({
  partsDir,
  outDir,
  slug,
  hostVersion,
  packageFormat,
  license,
  timestamp,
  parts,
  dryRun = false,
}) {
  const readParts = parts ?? {
    index: readJsonFile(join(partsDir, "index.json")),
    model: readJsonFile(join(partsDir, "model.json")),
    tools: readJsonFile(join(partsDir, "tools.json")),
    resources: readJsonFile(join(partsDir, "resources.json")),
    prompts: readJsonFile(join(partsDir, "prompts.json")),
  };
  for (const file of DURABLE_PART_FILES) {
    if (!existsSync(join(partsDir, file))) throw new Error(`Missing package part '${file}' in ${partsDir}`);
  }
  const metadata = readRulesetMetadata(partsDir);
  if (!metadata) throw new Error(`ruleset.json: required for a durable parts directory (${partsDir})`);
  if (license !== undefined) {
    if (!RULESET_SOURCE_LICENSES.includes(license)) {
      throw new Error(`--license '${license}': not an Appendix U license`);
    }
    metadata.source_license = license;
  }
  const tools = normalizeTools(readParts.tools);
  const indexResult = metadata.converted_source
    ? applyConvertedSourceIndex(partsDir, metadata, slug, readParts.index, readParts.model)
    : { index: readParts.index, model: readParts.model, coverage: null };
  const index = indexResult.index;
  const model = indexResult.model;
  const contentHash = computeContentHash(index, model, tools, readParts.resources, readParts.prompts);
  const counts = computeCounts(index, tools, model);
  const builtAt = metadata.built_at ?? timestamp ?? new Date().toISOString();
  const manifest = {
    slug,
    name: metadata.name,
    host_version: hostVersion,
    package_format: packageFormat,
    content_hash: contentHash,
    built_at: builtAt,
    counts,
  };
  applyManifestMetadata(manifest, metadata);
  if (indexResult.coverage) manifest.search_index_coverage = indexResult.coverage;
  const files = {
    "manifest.json": manifest,
    "index.json": index,
    "model.json": model,
    "tools.json": tools,
    "resources.json": readParts.resources,
    "prompts.json": readParts.prompts,
  };
  if (!dryRun) {
    mkdirSync(outDir, { recursive: true });
    for (const [file, obj] of Object.entries(files)) {
      writeFileSync(join(outDir, file), JSON.stringify(obj, null, 2) + "\n");
    }
    copyConvertedSource(partsDir, metadata, outDir);
  }
  return {
    slug,
    out: outDir,
    content_hash: contentHash,
    counts,
    package_format: packageFormat,
    host_version: hostVersion,
    built_at: builtAt,
    manifest,
  };
}
