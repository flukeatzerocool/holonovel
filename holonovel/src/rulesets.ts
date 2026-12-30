// Ruleset package manager — declarative ruleset packages (REQ-389, REQ-390).
//
// A ruleset package is a self-contained declarative artifact in the install
// directory (REQ-389): six JSON files — manifest.json, index.json, model.json,
// tools.json, resources.json, prompts.json. The host loads a package without
// reading or re-parsing ruleset Markdown source, using only the prebuilt index
// and model the package ships.

import * as fs from "fs";
import * as path from "path";
import * as crypto from "crypto";
import { createRng, sessionRoll } from "./core/rng.js";
import { searchIndexWithTotal, type SearchResult } from "./core/ruleset-search.js";
import { configNumber } from "./core/config.js";
import { preflightFreeSpace, type FreeSpaceBytesFn } from "./core/state.js";
import { isSafeSlug, resolveWithin } from "./core/data-dir.js";
import {
  applyHardGates,
  scoreTool,
  summarizeScores,
  type Dimension,
  type HardGateFinding,
  type ToolDefinition,
} from "./core/tdqs.js";
import { PACKAGE_FORMAT } from "./generated/contract-fingerprints.js";
import {
  validatePackageParserVerbs,
  type PackageParserVerb,
  type PackageVerbRefusal,
} from "./world/model.js";

export interface RulesetSearchCoverageHeading {
  heading: string;
  anchor: string;
  waived?: boolean;
}

// build-time declared search-index coverage over a converted
// source's headings. A legacy package without this member reports
// `declared: false` in health rather than a fabricated value.
export interface RulesetSearchCoverageDeclaration {
  declared: true;
  source_headings: number;
  indexed: number;
  waived: Array<{ heading: string; anchor: string; reason: string }>;
  coverage_pct: number;
  headings: RulesetSearchCoverageHeading[];
}

export interface RulesetManifest {
  slug: string;
  name: string;
  host_version: string;
  // REQ-420 — the package-format fingerprint (spec-derived content hash of
  // §5.16, §5.17, §6.3, §6.4.2) is the host's compatibility signal. A package
  // whose fingerprint differs from — or is absent from — the host's current
  // value is held inactive rather than dropped (REQ-393).
  package_format: string;
  content_hash: string;
  built_at: string;
  counts: Record<string, number>;
  // REQ-383a — per-ruleset health fields. Optional and loader-compatible: a
  // package that does not carry them reports `not-declared` rather than a
  // fabricated value (REQ-383a requires the fields to be present).
  must_action_coverage?: number | string;
  verification_dispositions?: Record<string, number> | string;
  // declared heading coverage for converted source indexes.
  search_index_coverage?: RulesetSearchCoverageDeclaration;
  // REQ-432 — vendor package certification: a package built from an Appendix U
  // content source records its license here; the host flags any declared
  // license not present in Appendix U as [license-unattributed].
  source_license?: string;
  // REQ-618 — creator rights. Optional and loader-compatible: an older host
  // ignores them, and a package without them loads unchanged.
  creator?: string;
  attribution?: string;
  // REQ-446 — optional HMAC-SHA256 over the canonical manifest JSON (without
  // this member), verified with TTRPG_ARTIFACT_VERIFY_KEY when configured.
  signature?: string;
}

// cross-package coverage matching: normalize an anchor slug, heading
// text, or legacy "Chapter > Heading" path to one comparable slug.
export function normalizeSearchAnchor(value: string): string {
  let text = String(value ?? "").trim();
  if (!text) return "";
  const inline = text.match(/\{#([^}]+)\}/);
  if (inline) return inline[1]!.trim().toLowerCase();
  if (text.includes(">")) text = text.split(">").pop()!.trim();
  if (/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(text) && text === text.toLowerCase()) return text;
  const slug = text
    .replace(/\*[^*]+\*/g, "")
    .replace(/(^|\s)_([^_\s][^_]*)_(?=\W|$)/g, "$1")
    .toLowerCase()
    .replace(/[\p{P}\p{S}]/gu, "")
    .replace(/[\s\u00a0]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "section";
}

// REQ-432 — the Appendix U license values a vendor package may declare. A
// package declaring a source_license outside this set is held inactive with a
// [license-unattributed] flag. Keep this set equal to Appendix U's License
// column (parity asserted by `test-ruleset-gates`).
export const APPENDIX_U_LICENSES: ReadonlySet<string> = new Set([
  "CC BY 4.0",
  "CC BY-SA 4.0",
  "CC BY 3.0",
  "CC BY 4.0 / CC0 1.0",
  "Artistic License 2.0",
  "MIT",
]);

export interface RulesetIndexEntry {
  id: string;
  anchor: string;
  source_file: string;
  content: string;
  category: string;
  confidence: string;
  // REQ-061/REQ-280 — source heading path and inclusive line range when derived.
  heading_path?: string;
  line_range?: string | null;
  // REQ-210d — the index entry inherits the extracted entry's declared
  // `badge_scope`; absent means `shared`, so a package built before the field
  // existed keeps its current visibility.
  badge_scope?: "game_master" | "shared";
}

// REQ-578 / Appendix T.3 — the host-owned intent taxonomy. Keep in step with
// `holonovel/tool-surface-registry.json`; `check-tool-surface` asserts parity.
export const CORE_TOOL_GROUPS = [
  "table", "explore", "resolve", "narrate", "lookup", "referee", "author", "maintain",
] as const;
export const CORE_TOOL_PHASES = [
  "none", "setup", "scene", "combat", "downtime", "closed",
] as const;

export type RulesetToolMutationClass = "read" | "write";

// REQ-673 — package tools declare group, phases, and mutation_class; the host
// derives the remaining REQ-567 surface fields. The derived fields are typed so
// explicit non-default values can be rejected.
export interface RulesetToolSchema {
  name: string;
  title: string;
  description: string;
  kind: "lookup" | "search" | "roll" | "table" | "info" | "create";
  group?: string;
  phases?: string[];
  mutation_class?: RulesetToolMutationClass;
  entry?: boolean;
  ruleset?: string | null;
  preconditions?: string[];
  successors?: string[];
  edges?: string[];
  collection?: string;
  // REQ-558c — fixed dice notation for a roll tool when the caller supplies
  // none (e.g. a percentile `1d100` skill check); absent → host default `1d20`.
  defaultDice?: string;
  inputSchema: any;
}

// REQ-673 — mutation_class follows the declared kind: the five read kinds read,
// and `create` writes.
export const RULESET_TOOL_MUTATION_CLASSES: readonly RulesetToolMutationClass[] = ["read", "write"];

export function expectedMutationClass(kind: RulesetToolSchema["kind"]): RulesetToolMutationClass {
  return kind === "create" ? "write" : "read";
}

export interface DerivedRulesetToolSurface {
  group: string;
  phases: string[];
  entry: false;
  mutation_class: RulesetToolMutationClass;
  ruleset: string | null;
  preconditions: string[];
  successors: string[];
  edges: string[];
}

// REQ-673 — the host-owned derivation for a package tool's surface declaration.
// Explicit package values for the derived fields are rejected by validation.
export function deriveRulesetToolSurface(schema: RulesetToolSchema, slug?: string): DerivedRulesetToolSurface {
  return {
    group: schema.group ?? "",
    phases: Array.isArray(schema.phases) ? [...schema.phases] : [],
    entry: false,
    mutation_class: schema.mutation_class ?? expectedMutationClass(schema.kind),
    ruleset: slug ?? null,
    preconditions: [],
    successors: [],
    edges: [],
  };
}

// Appendix T.3 — a package group holds at most ten tools; groups below two
// tools are permitted for packages (the under-two merge rule binds host proxies).
export const PACKAGE_GROUP_TOOL_LIMIT = 10;

export interface PackageGroupBalanceDefect {
  group: string;
  count: number;
  defect: string;
}

export function validatePackageGroupBalance(tools: RulesetToolSchema[]): PackageGroupBalanceDefect[] {
  const counts = new Map<string, number>();
  for (const tool of tools) {
    const group = typeof tool?.group === "string" ? tool.group.trim() : "";
    if (!group) continue;
    counts.set(group, (counts.get(group) ?? 0) + 1);
  }
  return [...counts.entries()]
    .filter(([, count]) => count > PACKAGE_GROUP_TOOL_LIMIT)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([group, count]) => ({
      group,
      count,
      defect: `group '${group}' has ${count} tools (over the ${PACKAGE_GROUP_TOOL_LIMIT}-tool limit); split the group`,
    }));
}

// REQ-673 — the pre-field legacy surface defects are alert-only during format
// migration: the package still loads and is reported for rebuild.
export function isLegacySurfaceDefect(defect: string): boolean {
  return defect === "missing mutation_class"
    || defect === "missing surface group"
    || defect === "missing surface phases";
}

// REQ-042g — a ruleset-declared interactive creation workflow. The host reads
// these from `model.creation[tool.name]`; the `model` record type is unchanged,
// so a package that declares no creation surface loads exactly as before.
export interface RulesetCreationOption {
  value: string;
  label: string;
  // A grant is merged into the roster entry's stats in step order. A granting
  // option is rendered as the merged stats, never as a `Step: Label` tail.
  grant?: Record<string, number | string>;
}

export interface RulesetCreationStep {
  id: string;
  question: string;
  options: RulesetCreationOption[];
}

export interface RulesetCreationDeclaration {
  entity: string;
  // Roster-id prefix (`hero` → `hero_01`). Absent falls back to the tool name
  // after `create_`, then `character`.
  id_prefix?: string;
  steps: RulesetCreationStep[];
  // Static starting stats overlaid on the merged grants (e.g. `{ Peril: "0/8" }`).
  stats?: Record<string, number | string>;
}

// The pending-workflow payload for a declared chain (REQ-042g).
export interface RulesetCreationWorkflowState {
  kind: "ruleset_creation";
  slug: string;
  tool: string;
  name: string;
  stepIndex: number;
  answers: Array<{ stepId: string; value: string; label: string; grant?: Record<string, number | string> }>;
}

export interface RulesetPrompt {
  name: string;
  title?: string;
  text: string;
  [key: string]: any;
}

export interface RulesetPackage {
  slug: string;
  manifest: RulesetManifest;
  index: RulesetIndexEntry[];
  model: Record<string, Record<string, any>>;
  tools: RulesetToolSchema[];
  resources: any[];
  prompts: RulesetPrompt[];
}

export interface RollResult {
  total: number;
  dice: number[];
  modifier: number;
  notation: string;
}

// REQ-672 — a reload's per-slug classification against the pre-scan snapshot.
export interface RulesetReloadError {
  slug: string;
  reason: string;
}

export interface RulesetReloadClassification {
  added: string[];
  re_added: string[];
  changed: string[];
  unchanged: string[];
  removed: string[];
  errors: RulesetReloadError[];
}

// The content hash covers the canonical JSON of the five content files,
// concatenated in this fixed order (REQ-389). "Canonical" is minified JSON
// with the properties serialized exactly as they appear in the source object.
export function computeContentHash(
  index: any[],
  model: any,
  tools: any[],
  resources: any[],
  prompts: any[],
): string {
  const canonical = (obj: any) => JSON.stringify(JSON.parse(JSON.stringify(obj)));
  const h = crypto.createHash("sha256");
  for (const obj of [index, model, tools, resources, prompts]) {
    h.update(canonical(obj));
  }
  return h.digest("hex");
}

// REQ-672 — the tool digest recorded when a package's handlers are registered.
// Re-added and changed packages compare their declared tools against it: a
// matching digest can reuse the handlers still in the transport, while a changed
// digest needs a restart to register the fresh schemas.
export function computeToolDigest(tools: unknown): string {
  return crypto.createHash("sha256").update(JSON.stringify(tools)).digest("hex");
}

// ─── REQ-579a / REQ-650 — format-only package re-emit ───
// A package built outside this repository has no committed emitter (the
// committed-emitter requirement exempts it), so the shipped update command
// advances it by re-stamping the manifest at the host's current package format. The rules content is preserved
// byte-for-byte; the content hash must still match, tool schemas must still
// conform (REQ-430), and the original is backed up first.
export interface PackageUpgradeOutcome {
  slug: string;
  outcome: "current" | "updated" | "planned" | "deferred";
  from?: string | null;
  reason?: string;
}

function packageDirectoryBytes(dir: string): number {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const stat = fs.lstatSync(full);
    if (stat.isSymbolicLink()) continue;
    if (stat.isDirectory()) total += packageDirectoryBytes(full);
    else if (stat.isFile()) total += stat.size;
  }
  return total;
}

export function upgradeInstalledPackage(
  installDir: string,
  slug: string,
  opts: {
    apply: boolean;
    hostVersion: string;
    freeSpaceBytes?: FreeSpaceBytesFn;
    onSpaceProbeUnavailable?: () => void;
  },
): PackageUpgradeOutcome {
  if (!isSafeSlug(slug)) return { slug, outcome: "deferred", reason: "unsafe package slug" };
  const dir = path.join(installDir, slug);
  const manifestPath = path.join(dir, "manifest.json");
  let manifest: RulesetManifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8")) as RulesetManifest;
  } catch (e) {
    return { slug, outcome: "deferred", reason: `unreadable manifest: ${(e as Error).message}` };
  }
  if (manifest.package_format === PACKAGE_FORMAT) return { slug, outcome: "current" };
  const from = manifest.package_format ?? null;
  const reason = from ? "package-format fingerprint mismatch" : "missing package-format fingerprint";

  const read = (file: string): any => JSON.parse(fs.readFileSync(path.join(dir, file), "utf-8"));
  let index: any[], model: any, tools: RulesetToolSchema[], resources: any[], prompts: any[];
  try {
    index = read("index.json");
    model = read("model.json");
    tools = read("tools.json");
    resources = read("resources.json");
    prompts = read("prompts.json");
  } catch (e) {
    return { slug, outcome: "deferred", reason: `${reason}: unreadable package file (${(e as Error).message})` };
  }
  // REQ-673 — legacy packages missing a surface declaration (mutation_class,
  // group, or phases) still migrate their package format and remain flagged by
  // the host; other schema defects still defer.
  const defects = tools.flatMap((tool) =>
    validateToolSchema(tool, slug).map((defect) => ({ tool: tool.name, defect })));
  const blocking = defects.filter((d) => !isLegacySurfaceDefect(d.defect));
  if (blocking.length > 0) {
    return { slug, outcome: "deferred", reason: `${reason}: tool schema defect (${blocking[0].tool}: ${blocking[0].defect})` };
  }
  const balanceDefects = validatePackageGroupBalance(tools);
  if (balanceDefects.length > 0) {
    return { slug, outcome: "deferred", reason: `${reason}: tool schema defect (${balanceDefects[0].defect})` };
  }
  const hash = computeContentHash(index, model, tools, resources, prompts);
  if (hash !== manifest.content_hash) {
    return { slug, outcome: "deferred", reason: `${reason}: content hash mismatch — package changed since build` };
  }
  if (!opts.apply) return { slug, outcome: "planned", from, reason };

  try {
    const requiredBytes = packageDirectoryBytes(dir);
    const refusal = preflightFreeSpace(opts.freeSpaceBytes, installDir, requiredBytes, opts.onSpaceProbeUnavailable);
    if (refusal) return { slug, outcome: "deferred", reason: refusal };
    const backup = path.join(path.dirname(installDir), `rulesets-backup-${slug}-${Date.now()}`);
    fs.cpSync(dir, backup, { recursive: true });
    const next = {
      ...manifest,
      package_format: PACKAGE_FORMAT,
      host_version: opts.hostVersion,
      built_at: new Date().toISOString(),
    };
    const tmp = `${manifestPath}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(next, null, 2) + "\n", "utf-8");
    fs.renameSync(tmp, manifestPath);
    return { slug, outcome: "updated", from, reason };
  } catch (e) {
    return { slug, outcome: "deferred", reason: `${reason}: ${(e as Error).message}` };
  }
}

// REQ-446 — manifest signature. The payload is the manifest with the signature
// member removed and keys sorted, so emitter and host agree regardless of
// property order in the serialized package.
function canonicalManifest(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalManifest).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.keys(value as Record<string, unknown>)
      .filter((k) => k !== "signature")
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonicalManifest((value as Record<string, unknown>)[k])}`);
    return `{${entries.join(",")}}`;
  }
  return JSON.stringify(value ?? null);
}

export function computeManifestSignature(manifest: RulesetManifest, key: string): string {
  return crypto.createHmac("sha256", key).update(canonicalManifest(manifest)).digest("hex");
}

// NdM[+|-X] dice parser. Returns total, per-die results, and modifier.
// Accepts an optional seed for a deterministic isolated draw (REQ-050).
// REQ-434 — also accepts Fudge dice: `NdF` (or bare `dF`) rolls N Fudge dice,
// each face drawn from a d6 and mapped 1–2 → −1, 3–4 → 0, 5–6 → +1.
export function rollDice(notation: string, seed?: string): RollResult {
  const trimmed = String(notation).trim();
  const fudge = trimmed.match(/^(\d+)?d[fF](?:([+-])(\d+))?$/);
  if (fudge) {
    const count = fudge[1] ? parseInt(fudge[1], 10) : 4;
    if (count < 1 || count > 1000) {
      throw new Error(`Invalid Fudge dice notation '${trimmed}'.`);
    }
    const dice: number[] = [];
    const rng = seed !== undefined ? createRng(seed) : null;
    for (let i = 0; i < count; i++) {
      const face = rng ? rng.roll(6) : sessionRoll(6);
      dice.push(face <= 2 ? -1 : face <= 4 ? 0 : 1);
    }
    const sign = fudge[2] === "-" ? -1 : 1;
    const modifier = fudge[3] ? sign * parseInt(fudge[3], 10) : 0;
    const total = dice.reduce((a, b) => a + b, 0) + modifier;
    return { total, dice, modifier, notation: trimmed };
  }
  const m = trimmed.match(/^(\d+)d(\d+)(?:([+-])(\d+))?$/i);
  if (!m) {
    throw new Error(`Invalid dice notation '${trimmed}'. Use NdM, e.g. 1d20, 3d6, 4d6+2, or dF for Fudge dice.`);
  }
  const count = parseInt(m[1], 10);
  const sides = parseInt(m[2], 10);
  if (count < 1 || count > 1000 || sides < 2 || sides > 100000) {
    throw new Error(`Dice notation '${trimmed}' out of range.`);
  }
  const dice: number[] = [];
  if (seed !== undefined) {
    const rng = createRng(seed);
    for (let i = 0; i < count; i++) dice.push(rng.roll(sides));
  } else {
    for (let i = 0; i < count; i++) dice.push(sessionRoll(sides));
  }
  const sign = m[3] === "-" ? -1 : 1;
  const modifier = m[4] ? sign * parseInt(m[4], 10) : 0;
  const total = dice.reduce((a, b) => a + b, 0) + modifier;
  return { total, dice, modifier, notation: trimmed };
}

// REQ-430 — ruleset tool-quality conformance: every package tool schema SHALL
// satisfy the REQ-552 TDQS conformance contract — a title, a three-clause
// description (REQ-024a), a description on every input parameter (REQ-427), no
// hard-gate defect (REQ-553), and a description within the recorded budget
// (REQ-024c). Returns the list of defects (empty = conformant).
export const RULESET_DESCRIPTION_BUDGET = configNumber("TTRPG_DESCRIPTION_BUDGET", 1000);

// REQ-430 — a package's aggregate declared-tool contribution (estimated
// tokens) must stay within the configured budget. Distinct from the per-tool
// description budget above; env-overridable for tests and large packages.
export const RULESET_PACKAGE_TOOL_BUDGET = configNumber("TTRPG_PACKAGE_TOOL_BUDGET", 4000);

export type RulesetToolAnnotations = {
  readOnlyHint: boolean;
  destructiveHint: boolean;
  idempotentHint: boolean;
  openWorldHint: boolean;
};

// REQ-450 — kind-specific tool annotations. `lookup`/`search`/`info` read
// indexed data and are idempotent; `roll`/`table` synthesize a result and are
// non-idempotent. `create` (REQ-042g) is the one mutating kind: it writes the
// pending workflow to the Novel and the final drain writes a roster entry, so
// read-only would be false.
export function rulesetAnnotations(kind: RulesetToolSchema["kind"]): RulesetToolAnnotations {
  if (kind === "lookup" || kind === "search" || kind === "info") {
    return { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
  }
  if (kind === "create") {
    return { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false };
  }
  return { readOnlyHint: true, destructiveHint: false, idempotentHint: false, openWorldHint: false };
}

export interface RulesetToolQualityEntry {
  slug: string;
  tool: string;
  name: string;
  title: string;
  kind: RulesetToolSchema["kind"];
  conformant: boolean;
  defects: string[];
  scores: Record<Dimension, number>;
  tdqs: number;
  tier: string;
  smells: Dimension[];
  hard_gates: HardGateFinding[];
}

export interface RulesetPackageToolQuality {
  slug: string;
  tool_count: number;
  mean_tdqs: number;
  min_tdqs: number;
  description_quality: number;
  description_quality_tier: string;
  below_passing: string[];
  hard_gate_defects: Record<string, HardGateFinding[]>;
  conformant: number;
  non_conformant: number;
  tools: RulesetToolQualityEntry[];
}

export interface RulesetToolQualityReport {
  conformant: number;
  non_conformant: number;
  tool_count: number;
  mean_tdqs: number;
  min_tdqs: number;
  description_quality: number;
  description_quality_tier: string;
  below_passing: string[];
  hard_gate_defects: Record<string, HardGateFinding[]>;
  tools: RulesetToolQualityEntry[];
  packages: Record<string, RulesetPackageToolQuality>;
  load_errors: { slug: string; reason: string }[];
}

interface PackageToolQualityState {
  conformant: number;
  alerts: { tool: string; defects: string[] }[];
  quality: RulesetPackageToolQuality;
}

function scoreRulesetTool(slug: string, schema: RulesetToolSchema, siblings: string[]): RulesetToolQualityEntry {
  const defects = validateToolSchema(schema, slug);
  const def: ToolDefinition = {
    name: schema.name,
    title: schema.title,
    description: schema.description,
    inputSchema: schema.inputSchema,
    annotations: rulesetAnnotations(schema.kind),
  };
  const scored = scoreTool(def, siblings, RULESET_DESCRIPTION_BUDGET);
  return {
    slug,
    tool: schema.name,
    name: `${slug}_${schema.name}`,
    title: schema.title,
    kind: schema.kind,
    conformant: defects.length === 0,
    defects,
    scores: scored.scores,
    tdqs: scored.tdqs,
    tier: scored.tier,
    smells: scored.smells,
    hard_gates: scored.hardGates,
  };
}

function scoreRulesetTools(slug: string, tools: RulesetToolSchema[]): RulesetToolQualityEntry[] {
  const siblings = tools.map((t) => t.name);
  return tools.map((schema) => scoreRulesetTool(slug, schema, siblings));
}

function buildPackageToolQuality(
  slug: string,
  entries: RulesetToolQualityEntry[],
  conformant: number,
  nonConformant: number,
): RulesetPackageToolQuality {
  const summary = summarizeScores(
    entries.map((e) => ({ name: e.name, tdqs: e.tdqs, tier: e.tier, hardGates: e.hard_gates })),
  );
  return {
    slug,
    tool_count: summary.toolCount,
    mean_tdqs: summary.meanTdqs,
    min_tdqs: summary.minTdqs,
    description_quality: summary.descriptionQuality,
    description_quality_tier: summary.descriptionQualityTier,
    below_passing: summary.belowPassing,
    hard_gate_defects: summary.hardGateDefects,
    conformant,
    non_conformant: nonConformant,
    tools: entries,
  };
}

function packageBudgetAlert(tools: RulesetToolSchema[]): { tool: string; defects: string[] } | null {
  const aggregateTokens = Math.ceil(Buffer.byteLength(JSON.stringify(tools), "utf-8") / 4);
  if (aggregateTokens <= RULESET_PACKAGE_TOOL_BUDGET) return null;
  return {
    tool: "(package)",
    defects: [`aggregate tool budget exceeded: ${aggregateTokens} tokens > ${RULESET_PACKAGE_TOOL_BUDGET}`],
  };
}

// REQ-430/REQ-673 — one evaluation path shared by declared validation at
// registration, hydration, and the per-tool quality report, so a flagged
// package is reported without requiring hydration.
function evaluateRulesetTools(slug: string, tools: RulesetToolSchema[]): {
  entries: RulesetToolQualityEntry[];
  alerts: { tool: string; defects: string[] }[];
  conformant: number;
} {
  const entries = scoreRulesetTools(slug, tools);
  const alerts = entries.filter((e) => !e.conformant).map((e) => ({ tool: e.tool, defects: e.defects }));
  const budget = packageBudgetAlert(tools);
  if (budget) alerts.push(budget);
  for (const defect of validatePackageGroupBalance(tools)) {
    alerts.push({ tool: "(group)", defects: [defect.defect] });
  }
  const conformant = entries.filter((e) => e.conformant).length;
  return { entries, alerts, conformant };
}

export function validateToolSchema(schema: RulesetToolSchema, slug?: string): string[] {
  const defects: string[] = [];
  if (!schema.title || String(schema.title).trim() === "") defects.push("missing title");
  const desc = String(schema.description ?? "");
  if (!desc.includes("Use when")) defects.push("description missing 'Use when'");
  if (!desc.includes("Do NOT use")) defects.push("description missing 'Do NOT use'");
  const props = schema?.inputSchema?.properties;
  if (props && typeof props === "object") {
    for (const [key, value] of Object.entries(props)) {
      const p = value as any;
      if (!p || typeof p.description !== "string" || p.description.trim() === "") {
        defects.push(`parameter '${key}' missing description`);
      }
    }
  }
  const hardGates = applyHardGates({
    name: schema.name,
    title: schema.title,
    description: desc,
    inputSchema: schema.inputSchema,
    annotations: rulesetAnnotations(schema.kind),
  });
  for (const g of hardGates) defects.push(`${g.gate}: ${g.detail}`);
  if (Buffer.byteLength(desc, "utf-8") > RULESET_DESCRIPTION_BUDGET) {
    defects.push(`description exceeds the ${RULESET_DESCRIPTION_BUDGET}B budget`);
  }
  // REQ-558c — a declared defaultDice must be valid NdM / NdF notation.
  if (schema.defaultDice !== undefined && !/^(\d+)?d[fF](?:[+-]\d+)?$|^\d+d\d+(?:[+-]\d+)?$/i.test(String(schema.defaultDice).trim())) {
    defects.push(`defaultDice '${schema.defaultDice}' is not valid dice notation`);
  }
  // REQ-578 / Appendix T.3 — every generated tool declares a host group and at
  // least one phase; unknown values are build defects.
  if (!schema.group) {
    defects.push("missing surface group");
  } else if (!(CORE_TOOL_GROUPS as readonly string[]).includes(schema.group)) {
    defects.push(`unknown surface group '${schema.group}'`);
  }
  if (!Array.isArray(schema.phases) || schema.phases.length === 0) {
    defects.push("missing surface phases");
  } else {
    for (const phase of schema.phases) {
      if (!(CORE_TOOL_PHASES as readonly string[]).includes(phase)) {
        defects.push(`unknown surface phase '${phase}'`);
      }
    }
  }
  // REQ-673 — a package tool declares its kind-matched mutation class; a
  // legacy package missing the field still loads and is flagged.
  if (schema.mutation_class === undefined || schema.mutation_class === null || String(schema.mutation_class).trim() === "") {
    defects.push("missing mutation_class");
  } else if (!(RULESET_TOOL_MUTATION_CLASSES as readonly string[]).includes(schema.mutation_class)) {
    defects.push(`unknown mutation_class '${schema.mutation_class}'`);
  } else {
    const expected = expectedMutationClass(schema.kind);
    if (schema.mutation_class !== expected) {
      defects.push(`mutation_class '${schema.mutation_class}' does not match kind '${schema.kind}' (expected '${expected}')`);
    }
  }
  // REQ-673 — host-derived fields must be omitted or carry their default value.
  if (schema.entry !== undefined && schema.entry !== false) {
    defects.push(`non-default host field entry '${String(schema.entry)}' (host derives false)`);
  }
  if (schema.ruleset !== undefined && schema.ruleset !== null && (slug === undefined || schema.ruleset !== slug)) {
    defects.push(`non-default host field ruleset '${String(schema.ruleset)}' (host derives '${slug ?? "null"}')`);
  }
  for (const field of ["preconditions", "successors", "edges"] as const) {
    const value = schema[field];
    if (value !== undefined && (!Array.isArray(value) || value.length > 0)) {
      defects.push(`non-default host field ${field} ${JSON.stringify(value)} (host derives [])`);
    }
  }
  return defects;
}

// REQ-389 — declarative ruleset packages (six JSON files, content-hash
// validated); REQ-390 — lazy hydration on first use, eager via TTRPG_RULESETS;
// REQ-393 — update preservation: packages revalidate against the host's current
// package-format fingerprint (REQ-420) and are held inactive with a
// [package-incompatible] flag rather than dropped.
export class RulesetManager {
  readonly installDir: string;
  private installed = new Map<string, RulesetManifest>();
  private incompatible = new Map<string, { slug: string; reason: string }>();
  private hydrated = new Map<string, RulesetPackage>();
  // REQ-430 — per-package tool-quality results computed at hydration: the count
  // of conformant tool schemas and the list of non-conformant ones with defects.
  private toolQuality = new Map<string, PackageToolQualityState>();
  // REQ-430/REQ-552 — malformed tools.json per slug, cleared on a readable
  // array or missing file; surfaced as one load-error alert and load_errors.
  private toolSchemaErrors = new Map<string, string>();
  // REQ-389b/REQ-390a — packages whose load failed (content hash, unreadable
  // file) are recorded here so spec_health can surface the rejection without a
  // second hydration attempt.
  private loadFailures = new Map<string, string>();
  // REQ-222d–f — package-declared parser verbs, admitted and refused per slug.
  // Kept out of `loadFailures`: a package with one skipped declaration has
  // loaded, and that map means "package rejected" (REQ-389b).
  private admittedVerbsBySlug = new Map<string, PackageParserVerb[]>();
  private verbRefusalsBySlug = new Map<string, PackageVerbRefusal[]>();
  // REQ-390b — report-only index cache keyed by file mtime/size. Distinct from
  // hydration: this does not populate `hydrated` or change the hydrated count.
  private indexReportCache = new Map<string, { mtimeMs: number; size: number; entries: RulesetIndexEntry[] }>();
  // REQ-672 — in-memory hidden-until-restart slugs for re-added packages whose
  // tool digest changed. Empty on process start; a restart registers fresh tools.
  private hiddenToolSlugs = new Set<string>();

  constructor(installDir: string) {
    this.installDir = installDir;
  }

  // Scan the install directory and record installed package metadata, WITHOUT
  // loading index/model (lazy hydration — REQ-390). Returns an array of
  // per-slug validation errors (empty means clean). A package whose
  // package-format fingerprint differs from the host's current value is held
  // inactive with a [package-incompatible] flag (REQ-420, REQ-393).
  scan(): string[] {
    this.installed.clear();
    this.incompatible.clear();
    this.toolQuality.clear();
    this.toolSchemaErrors.clear();
    this.loadFailures.clear();
    this.admittedVerbsBySlug.clear();
    this.verbRefusalsBySlug.clear();
    this.indexReportCache.clear();
    const errors: string[] = [];
    if (!fs.existsSync(this.installDir)) return errors;
    const entries = fs.readdirSync(this.installDir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const slug = entry.name;
      const manifestPath = path.join(this.installDir, slug, "manifest.json");
      if (!fs.existsSync(manifestPath)) {
        errors.push(`${slug}: missing manifest.json`);
        continue;
      }
      try {
        const manifest: RulesetManifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8"));
        if (manifest.slug !== slug) {
          errors.push(`${slug}: manifest slug mismatch ('${manifest.slug}')`);
          continue;
        }
        if (!manifest.package_format || manifest.package_format !== PACKAGE_FORMAT) {
          const reason = manifest.package_format
            ? `package-format fingerprint mismatch ('${manifest.package_format}' != '${PACKAGE_FORMAT}')`
            : "missing package-format fingerprint";
          // REQ-420 — the flag is surfaced in spec_health naming the slug and
          // both fingerprints, not only on stderr.
          this.incompatible.set(slug, { slug, reason: `[package-incompatible] ${reason}` });
          errors.push(`${slug}: ${this.incompatible.get(slug)!.reason}`);
          continue;
        }
        // REQ-432b — a vendor package whose declared license is not recorded in
        // Appendix U is flagged [license-unattributed] and held inactive.
        if (manifest.source_license !== undefined && !APPENDIX_U_LICENSES.has(manifest.source_license)) {
          this.incompatible.set(slug, { slug, reason: `[license-unattributed] license '${manifest.source_license}' is not recorded in Appendix U` });
          errors.push(`${slug}: ${this.incompatible.get(slug)!.reason}`);
          continue;
        }
        this.installed.set(slug, manifest);
      } catch (e: any) {
        errors.push(`${slug}: unreadable manifest — ${e.message}`);
      }
    }
    return errors;
  }

  // REQ-672 — rescan the install directory without restart and classify every
  // slug against the pre-scan snapshot. Unlike `scan()`, this preserves the
  // records of unchanged/removed/changed packages; added, re-added, and changed
  // packages are content-hash verified from their five parts. `errors` are
  // rejected slugs removed from `installed` and excluded from the five sets.
  reload(opts: { previouslyRegistered?: ReadonlySet<string> } = {}): RulesetReloadClassification {
    const added: string[] = [];
    const re_added: string[] = [];
    const changed: string[] = [];
    const unchanged: string[] = [];
    const removed: string[] = [];
    const errors: RulesetReloadError[] = [];

    const beforeInstalled = new Map(this.installed);
    const onDisk = new Set<string>();
    if (fs.existsSync(this.installDir)) {
      for (const entry of fs.readdirSync(this.installDir, { withFileTypes: true })) {
        if (entry.isDirectory()) onDisk.add(entry.name);
      }
    }
    const nextIncompatible = new Map<string, { slug: string; reason: string }>();

    const clearData = (slug: string) => {
      this.hydrated.delete(slug);
      this.toolQuality.delete(slug);
      this.toolSchemaErrors.delete(slug);
      this.loadFailures.delete(slug);
      this.admittedVerbsBySlug.delete(slug);
      this.verbRefusalsBySlug.delete(slug);
      this.indexReportCache.delete(slug);
    };
    const reject = (slug: string, reason: string) => {
      errors.push({ slug, reason });
      this.installed.delete(slug);
      this.hiddenToolSlugs.delete(slug);
      clearData(slug);
    };

    // A pre-scan installed slug with no directory on disk was removed.
    for (const slug of beforeInstalled.keys()) {
      if (!onDisk.has(slug)) {
        removed.push(slug);
        this.installed.delete(slug);
        this.hiddenToolSlugs.delete(slug);
        clearData(slug);
      }
    }

    for (const slug of onDisk) {
      const dir = path.join(this.installDir, slug);
      const manifestPath = path.join(dir, "manifest.json");
      if (!fs.existsSync(manifestPath)) {
        reject(slug, "missing manifest.json");
        continue;
      }
      let manifest: RulesetManifest;
      try {
        manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8")) as RulesetManifest;
      } catch (e: any) {
        reject(slug, `unreadable manifest — ${e.message}`);
        continue;
      }
      if (manifest.slug !== slug) {
        reject(slug, `manifest slug mismatch ('${manifest.slug}')`);
        continue;
      }
      if (!manifest.package_format || manifest.package_format !== PACKAGE_FORMAT) {
        const reason = manifest.package_format
          ? `package-format fingerprint mismatch ('${manifest.package_format}' != '${PACKAGE_FORMAT}')`
          : "missing package-format fingerprint";
        nextIncompatible.set(slug, { slug, reason: `[package-incompatible] ${reason}` });
        reject(slug, `[package-incompatible] ${reason}`);
        continue;
      }
      if (manifest.source_license !== undefined && !APPENDIX_U_LICENSES.has(manifest.source_license)) {
        const reason = `[license-unattributed] license '${manifest.source_license}' is not recorded in Appendix U`;
        nextIncompatible.set(slug, { slug, reason });
        reject(slug, reason);
        continue;
      }

      const previous = beforeInstalled.get(slug);
      if (previous && previous.content_hash === manifest.content_hash) {
        // Unchanged: retain manifests, hydration, tool quality, parser state,
        // and the index-report cache exactly as they were.
        unchanged.push(slug);
        continue;
      }

      // Added, re-added, or changed packages verify all five parts against the
      // manifest's content hash before they are accepted.
      const verification = this.verifyPackageParts(dir, manifest);
      if (!verification.ok) {
        reject(slug, verification.reason);
        continue;
      }

      if (previous) {
        changed.push(slug);
      } else if (opts.previouslyRegistered?.has(slug)) {
        re_added.push(slug);
      } else {
        added.push(slug);
      }
      this.installed.set(slug, manifest);
      clearData(slug);
      this.hiddenToolSlugs.delete(slug);
    }

    this.incompatible.clear();
    for (const [slug, entry] of nextIncompatible) this.incompatible.set(slug, entry);

    const sorted = (values: string[]) => values.sort((a, b) => a.localeCompare(b));
    sorted(added);
    sorted(re_added);
    sorted(changed);
    sorted(unchanged);
    sorted(removed);
    errors.sort((a, b) => a.slug.localeCompare(b.slug));
    return { added, re_added, changed, unchanged, removed, errors };
  }

  private verifyPackageParts(dir: string, manifest: RulesetManifest): { ok: true } | { ok: false; reason: string } {
    try {
      const read = (name: string): any => {
        const file = path.join(dir, name);
        if (!fs.existsSync(file)) throw new Error(`missing ${name}`);
        return JSON.parse(fs.readFileSync(file, "utf-8"));
      };
      const index = read("index.json");
      const model = read("model.json");
      const tools = read("tools.json");
      const resources = read("resources.json");
      const prompts = read("prompts.json");
      if (!Array.isArray(index) || !model || typeof model !== "object" || !Array.isArray(tools)
        || !Array.isArray(resources) || !Array.isArray(prompts)) {
        return { ok: false, reason: "malformed package part" };
      }
      const hash = computeContentHash(index, model, tools, resources, prompts);
      if (hash !== manifest.content_hash) {
        return {
          ok: false,
          reason: `content hash mismatch — expected ${manifest.content_hash}, received ${hash}`,
        };
      }
      return { ok: true };
    } catch (e: any) {
      return { ok: false, reason: `unreadable package file — ${e?.message ?? e}` };
    }
  }

  installedSlugs(): string[] {
    return [...this.installed.keys()];
  }

  // REQ-620 — read-only manifest view for the artifact registry. Includes the
  // package directory so the registry can recompute the content hash.
  manifests(): { slug: string; manifest: RulesetManifest; dir: string }[] {
    return [...this.installed.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([slug, manifest]) => ({ slug, manifest, dir: path.join(this.installDir, slug) }));
  }

  // Content hash of one installed package (for export manifests). Returns
  // null when the slug is absent or no package is bound.
  contentHashFor(slug: string | null | undefined): string | null {
    if (!slug) return null;
    return this.installed.get(slug)?.content_hash ?? null;
  }

  // REQ-065b — a stable digest over installed package slugs and content hashes,
  // for build-fingerprint drift comparison at startup (REQ-065f).
  contentHashDigest(): string {
    const h = crypto.createHash("sha256");
    for (const slug of [...this.installed.keys()].sort()) {
      const manifest = this.installed.get(slug)!;
      h.update(slug);
      h.update("\0");
      h.update(manifest.content_hash ?? "");
      h.update("\n");
    }
    return h.digest("hex");
  }

  // REQ-420 — incompatible packages are reported in spec_health, held inactive,
  // and never silently dropped (REQ-393).
  incompatibleSlugs(): { slug: string; reason: string }[] {
    return [...this.incompatible.values()];
  }

  // REQ-389b — record a failed load (content-hash mismatch, missing file) so
  // the rejection is reported in spec_health.ruleset_package_alerts.
  recordLoadFailure(slug: string, reason: string): void {
    this.loadFailures.set(slug, reason);
  }

  loadFailuresFor(): { slug: string; reason: string }[] {
    return [...this.loadFailures.entries()].map(([slug, reason]) => ({ slug, reason: `[load-rejected] ${reason}` }));
  }

  toolSchemaErrorsFor(): { slug: string; reason: string }[] {
    return [...this.toolSchemaErrors.entries()]
      .map(([slug, reason]) => ({ slug, reason }))
      .sort((a, b) => a.slug.localeCompare(b.slug));
  }

  // REQ-430/REQ-673 — non-conformant ruleset-derived tools, surfaced in
  // spec_health naming slug, tool, and defects. Declared schemas are validated
  // at registration, so alerts are populated without requiring hydration.
  toolQualityAlerts(): { slug: string; tool: string; defects: string[] }[] {
    const out: { slug: string; tool: string; defects: string[] }[] = [];
    for (const [slug, q] of this.toolQuality) {
      for (const a of q.alerts) out.push({ slug, tool: a.tool, defects: a.defects });
    }
    // Non-hydrated packages not yet validated at registration still report
    // their declared-schema alerts (REQ-430/REQ-673).
    for (const slug of this.installed.keys()) {
      if (this.toolQuality.has(slug)) continue;
      const tools = this.toolSchemas(slug);
      if (tools.length === 0) continue;
      const { alerts } = evaluateRulesetTools(slug, tools);
      for (const a of alerts) out.push({ slug, tool: a.tool, defects: a.defects });
    }
    return out;
  }

  toolQualityCounts(): { conformant: number; non_conformant: number } {
    let conformant = 0;
    let nonConformant = 0;
    for (const q of this.toolQuality.values()) {
      conformant += q.conformant;
      nonConformant += q.alerts.length;
    }
    return { conformant, non_conformant: nonConformant };
  }

  // REQ-552/REQ-554 — per-tool deterministic TDQS proxies for installed
  // ruleset tools, computed from declared tools.json without hydration.
  toolQualityReport(): RulesetToolQualityReport {
    const packages: Record<string, RulesetPackageToolQuality> = {};
    const allEntries: RulesetToolQualityEntry[] = [];
    let conformantTotal = 0;
    let nonConformantTotal = 0;
    const slugs = this.installedSlugs().slice().sort((a, b) => a.localeCompare(b));
    for (const slug of slugs) {
      const tools = this.toolSchemas(slug);
      const { entries, alerts, conformant } = evaluateRulesetTools(slug, tools);
      const nonConformant = alerts.length;
      packages[slug] = buildPackageToolQuality(slug, entries, conformant, nonConformant);
      allEntries.push(...entries);
      conformantTotal += conformant;
      nonConformantTotal += nonConformant;
    }
    allEntries.sort((a, b) => a.name.localeCompare(b.name));
    const summary = summarizeScores(
      allEntries.map((e) => ({ name: e.name, tdqs: e.tdqs, tier: e.tier, hardGates: e.hard_gates })),
    );
    const loadErrorMap = new Map<string, string>();
    for (const [slug, reason] of this.loadFailures) loadErrorMap.set(slug, reason);
    for (const [slug, reason] of this.toolSchemaErrors) if (!loadErrorMap.has(slug)) loadErrorMap.set(slug, reason);
    const load_errors = [...loadErrorMap.entries()]
      .map(([slug, reason]) => ({ slug, reason }))
      .sort((a, b) => a.slug.localeCompare(b.slug));
    return {
      conformant: conformantTotal,
      non_conformant: nonConformantTotal,
      tool_count: summary.toolCount,
      mean_tdqs: summary.meanTdqs,
      min_tdqs: summary.minTdqs,
      description_quality: summary.descriptionQuality,
      description_quality_tier: summary.descriptionQualityTier,
      below_passing: summary.belowPassing,
      hard_gate_defects: summary.hardGateDefects,
      tools: allEntries,
      packages,
      load_errors,
    };
  }

  isInstalled(slug: string): boolean {
    return this.installed.has(slug);
  }

  // REQ-672 — a re-added package whose declared tool digest changed stays
  // hidden until a server restart registers the fresh tools. The marker is
  // in-memory only and empty on process start.
  toolsHiddenPendingRestart(slug: string): boolean {
    return this.hiddenToolSlugs.has(slug);
  }

  setToolsHiddenPendingRestart(slug: string): void {
    this.hiddenToolSlugs.add(slug);
  }

  clearToolsHiddenPendingRestart(slug: string): void {
    this.hiddenToolSlugs.delete(slug);
  }

  isHydrated(slug: string): boolean {
    return this.hydrated.has(slug);
  }

  prefixMap(): Record<string, string> {
    const map: Record<string, string> = {};
    for (const slug of this.installed.keys()) map[slug] = slug;
    return map;
  }

  // Load a package fully (index + model + tools + resources + prompts) after
  // validating its content hash against the host algorithm. Returns the loaded
  // package, cached for subsequent calls.
  hydrate(slug: string): RulesetPackage {
    if (this.hydrated.has(slug)) return this.hydrated.get(slug)!;
    const manifest = this.installed.get(slug);
    if (!manifest) {
      throw new Error(`Ruleset '${slug}' is not installed.`);
    }
    const dir = path.join(this.installDir, slug);
    const read = (name: string): any => {
      const p = path.join(dir, name);
      if (!fs.existsSync(p)) throw new Error(`Ruleset '${slug}' is missing ${name}.`);
      return JSON.parse(fs.readFileSync(p, "utf-8"));
    };
    const index = read("index.json");
    const model = read("model.json");
    const tools = read("tools.json");
    const resources = read("resources.json");
    const prompts = read("prompts.json");
    const hash = computeContentHash(index, model, tools, resources, prompts);
    if (hash !== manifest.content_hash) {
      throw new Error(
        `Ruleset '${slug}' content hash mismatch. Expected ${manifest.content_hash}, received ${hash}.`,
      );
    }
    // REQ-222e/f — a declaration that fails the contract is skipped and
    // recorded; the package itself still loads.
    const declaredVerbs = validatePackageParserVerbs((model as any)?.parser_verbs);
    this.admittedVerbsBySlug.set(slug, declaredVerbs.admitted);
    this.verbRefusalsBySlug.set(slug, declaredVerbs.refusals);
    const pkg: RulesetPackage = { slug, manifest, index, model, tools, resources, prompts };
    this.hydrated.set(slug, pkg);
    // REQ-430/REQ-673 — validate tool schemas at load; non-conformant tools
    // stay registered but are flagged in spec_health (never block loading).
    const { entries, alerts, conformant } = evaluateRulesetTools(slug, pkg.tools);
    this.toolQuality.set(slug, {
      conformant,
      alerts,
      quality: buildPackageToolQuality(slug, entries, conformant, alerts.length),
    });
    return pkg;
  }

  // REQ-390 — startup tool registration reads a package's declared schemas
  // from tools.json WITHOUT hydrating its index/model. Hydration (and content-
  // hash validation) is deferred until a Novel bound to the slug is activated
  // or one of its tools is called. A package with an unreadable tools.json
  // contributes no tools; other packages are unaffected.
  toolSchemas(slug: string): RulesetToolSchema[] {
    const p = path.join(this.installDir, slug, "tools.json");
    if (!fs.existsSync(p)) {
      this.toolSchemaErrors.delete(slug);
      return [];
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(p, "utf-8"));
      if (!Array.isArray(parsed)) throw new Error("tools.json must contain an array");
      this.toolSchemaErrors.delete(slug);
      return parsed as RulesetToolSchema[];
    } catch (e: any) {
      // Malformed tools.json — treat as no tools and record one load error;
      // existing callers (digest, action catalog) stay non-throwing.
      this.toolSchemaErrors.set(slug, `Ruleset '${slug}' has an unreadable tools.json: ${e?.message ?? e}`);
      return [];
    }
  }

  // REQ-023a/REQ-389 — startup prompt registration reads a package's declared
  // prompts from prompts.json WITHOUT hydrating its index/model. REQ-389c —
  // removal deregisters them through the host prompt surface.
  promptDeclarations(slug: string): RulesetPrompt[] {
    const p = path.join(this.installDir, slug, "prompts.json");
    if (!fs.existsSync(p)) return [];
    try {
      const parsed = JSON.parse(fs.readFileSync(p, "utf-8"));
      if (!Array.isArray(parsed)) {
        throw new Error("prompts.json must contain an array");
      }
      return parsed as RulesetPrompt[];
    } catch (e: any) {
      throw new Error(`Ruleset '${slug}' has an unreadable prompts.json: ${e?.message ?? e}`);
    }
  }

  // REQ-389c — a package's declared resources, read WITHOUT hydrating its
  // index/model so install-time registration stays lazy (REQ-390).
  resourceDeclarations(slug: string): any[] {
    const p = path.join(this.installDir, slug, "resources.json");
    if (!fs.existsSync(p)) return [];
    try {
      const parsed = JSON.parse(fs.readFileSync(p, "utf-8"));
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  // REQ-430 — validate a package's declared tool schemas at load (from
  // tools.json) without hydrating its index/model, so non-conformant tools are
  // flagged in spec_health while REQ-390 lazy hydration is preserved.
  validateDeclaredToolSchemas(slug: string, tools: RulesetToolSchema[]): void {
    const { entries, alerts, conformant } = evaluateRulesetTools(slug, tools);
    this.toolQuality.set(slug, {
      conformant,
      alerts,
      quality: buildPackageToolQuality(slug, entries, conformant, alerts.length),
    });
  }

  // REQ-390b/REQ-558d — read a package's index for an informational report
  // (confidence, anchor counts) WITHOUT hydrating it, so a spec_health read does
  // not itself change the hydrated-package count. The parsed report is cached by
  // file mtime/size, so repeated health calls do not re-parse multi-megabyte
  // indexes; the cache is distinct from hydration.
  indexForReport(slug: string): RulesetIndexEntry[] {
    const p = path.join(this.installDir, slug, "index.json");
    if (!fs.existsSync(p)) return [];
    try {
      const stat = fs.statSync(p);
      const hit = this.indexReportCache.get(slug);
      if (hit && hit.mtimeMs === stat.mtimeMs && hit.size === stat.size) return hit.entries;
      const parsed = JSON.parse(fs.readFileSync(p, "utf-8"));
      const entries = Array.isArray(parsed) ? parsed : [];
      this.indexReportCache.set(slug, { mtimeMs: stat.mtimeMs, size: stat.size, entries });
      return entries;
    } catch {
      // Unreadable/corrupt index contributes nothing here; the package's
      // rejection surfaces via hydration at call time (REQ-389b).
      return [];
    }
  }

  // REQ-390b — aggregate installed index bytes, read from the filesystem
  // without hydrating a package. The value is the sum of each installed
  // package's index.json size; a missing file contributes zero.
  installedIndexBytes(): number {
    let total = 0;
    for (const slug of this.installed.keys()) {
      try {
        total += fs.statSync(path.join(this.installDir, slug, "index.json")).size;
      } catch {
        // A package without an index.json contributes no bytes; its rejection
        // (if any) surfaces through the load-failure path.
      }
    }
    return total;
  }

  // REQ-674 — deterministic BM25-style ranking over the hydrated index through
  // the pure ruleset-search module.
  // REQ-210d — `visible` is the badge-visibility seam. The host passes a
  // predicate so an entry the caller's badge cannot see is dropped before the
  // result limit and before any total count, including on the blank-query
  // path below; the library form (no predicate) is the unfiltered one, for
  // GM-only callers.
  search(slug: string, query: string, maxResults: number = 10, visible?: (entry: RulesetIndexEntry) => boolean): RulesetIndexEntry[] {
    return this.searchWithTotal(slug, query, maxResults, visible).hits;
  }

  searchWithTotal(
    slug: string,
    query: string,
    maxResults: number = 10,
    visible?: (entry: RulesetIndexEntry) => boolean,
  ): SearchResult<RulesetIndexEntry> {
    const pkg = this.hydrate(slug);
    return searchIndexWithTotal(pkg.index, query, maxResults, visible);
  }

  // Install a package bundle (the six files) under the install dir, validating
  // slug uniqueness, host-version compatibility, and content-hash integrity.
  installPackage(slug: string, files: Record<string, any>): RulesetPackage {
    if (this.installed.has(slug)) {
      throw new Error(`[STATE_CONFLICT] Ruleset '${slug}' is already installed.`);
    }
    const manifest: RulesetManifest = files.manifest;
    if (!manifest || manifest.slug !== slug) {
      throw new Error(`[INVALID_INPUT] manifest.slug must equal '${slug}'.`);
    }
    // REQ-621 — the slug becomes a directory name; reject traversal before any
    // filesystem write so a crafted manifest cannot escape the install dir.
    if (!isSafeSlug(slug)) {
      throw new Error(`[INVALID_INPUT] slug '${slug}' must match ^[a-z0-9]+(?:-[a-z0-9]+)*$.`);
    }
    if (!resolveWithin(this.installDir, slug)) {
      throw new Error(`[INVALID_INPUT] slug '${slug}' resolves outside the install directory.`);
    }
    if (!manifest.package_format || manifest.package_format !== PACKAGE_FORMAT) {
      throw new Error(`[INVALID_INPUT] incompatible package-format fingerprint '${manifest.package_format}' (expected '${PACKAGE_FORMAT}').`);
    }
    const hash = computeContentHash(
      files.index ?? [],
      files.model ?? {},
      files.tools ?? [],
      files.resources ?? [],
      files.prompts ?? [],
    );
    if (hash !== manifest.content_hash) {
      throw new Error(`[INVALID_INPUT] content hash mismatch. Expected ${manifest.content_hash}, received ${hash}.`);
    }
    // REQ-446 — verify the manifest signature when a verification key is
    // configured. A declared signature with no configured key is accepted.
    const verifyKey = process.env.TTRPG_ARTIFACT_VERIFY_KEY;
    if (manifest.signature && verifyKey) {
      const want = computeManifestSignature(manifest, verifyKey);
      const provided = Buffer.from(manifest.signature, "utf8");
      const expected = Buffer.from(want, "utf8");
      if (provided.length !== expected.length || !crypto.timingSafeEqual(provided, expected)) {
        throw new Error(`[INVALID_INPUT] manifest signature does not verify. Expected ${want}, received ${manifest.signature}.`);
      }
    }
    // REQ-222d/e — a declared parser verb must carry a claim and a typed
    // effect; refuse the package before the first filesystem write.
    const verbCheck = validatePackageParserVerbs((files.model as any)?.parser_verbs);
    if (verbCheck.refusals.length > 0) {
      const first = verbCheck.refusals[0];
      const extra = verbCheck.refusals.length > 1 ? ` (+${verbCheck.refusals.length - 1} more)` : "";
      throw new Error(`[INVALID_INPUT] ${first.verb}: ${first.field} — ${first.reason}${extra}`);
    }
    const dir = path.join(this.installDir, slug);
    fs.mkdirSync(dir, { recursive: true });
    for (const [name, obj] of Object.entries({
      "manifest.json": files.manifest,
      "index.json": files.index ?? [],
      "model.json": files.model ?? {},
      "tools.json": files.tools ?? [],
      "resources.json": files.resources ?? [],
      "prompts.json": files.prompts ?? [],
    })) {
      fs.writeFileSync(path.join(dir, name), JSON.stringify(obj, null, 2) + "\n");
    }
    this.scan();
    return this.hydrate(slug);
  }

  removePackage(slug: string): void {
    if (!this.installed.has(slug)) {
      throw new Error(`[STATE_CONFLICT] Ruleset '${slug}' is not installed.`);
    }
    const dir = path.join(this.installDir, slug);
    fs.rmSync(dir, { recursive: true, force: true });
    this.installed.delete(slug);
    this.hydrated.delete(slug);
    this.toolQuality.delete(slug);
    this.toolSchemaErrors.delete(slug);
    this.loadFailures.delete(slug);
    this.admittedVerbsBySlug.delete(slug);
    this.verbRefusalsBySlug.delete(slug);
    this.indexReportCache.delete(slug);
    this.hiddenToolSlugs.delete(slug);
  }

  // REQ-222f — admitted declarations and refusals across hydrated packages.
  packageVerbAdmitted(): { slug: string; verb: PackageParserVerb }[] {
    const out: { slug: string; verb: PackageParserVerb }[] = [];
    for (const [slug, verbs] of this.admittedVerbsBySlug) {
      for (const verb of verbs) out.push({ slug, verb });
    }
    return out;
  }

  packageVerbRefusals(): { slug: string; verb: string; field: string; reason: string }[] {
    const out: { slug: string; verb: string; field: string; reason: string }[] = [];
    for (const [slug, refusals] of this.verbRefusalsBySlug) {
      for (const refusal of refusals) out.push({ slug, ...refusal });
    }
    return out;
  }
}

// REQ-061/REQ-280 — canonical source anchor lookup key: preserve canonical
// slugs, derive legacy "Chapter > Heading" paths and heading text.
export function sourceAnchorKey(value: string): string {
  let text = String(value ?? "").trim();
  if (!text) return "";
  const inline = text.match(/\{#([^}]+)\}/);
  if (inline) return inline[1]!.trim().toLowerCase();
  const alreadySlug = /^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(text) && text === text.toLowerCase();
  if (alreadySlug) return text;
  const slug = text
    .replace(/\*[^*]+\*/g, "")
    .replace(/(^|\s)_([^_\s][^_]*)_(?=\W|$)/g, "$1")
    .toLowerCase()
    .replace(/[\p{P}\p{S}]/gu, "")
    .replace(/[\s\u00a0]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "section";
}

// REQ-061/REQ-280 — compare source anchors across legacy heading paths and
// canonical slugs (full-path or current-heading forms both match).
export function sourceAnchorMatches(left: string, right: string): boolean {
  const keysFor = (value: string): Set<string> => {
    const keys = new Set<string>();
    const full = sourceAnchorKey(value);
    if (full) keys.add(full);
    const last = normalizeSearchAnchor(value);
    if (last) keys.add(last);
    return keys;
  };
  const leftKeys = keysFor(left);
  const rightKeys = keysFor(right);
  for (const key of leftKeys) if (rightKeys.has(key)) return true;
  return false;
}
