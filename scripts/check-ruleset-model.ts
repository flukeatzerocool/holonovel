#!/usr/bin/env npx tsx
/**
 * check-ruleset-model.ts — model-shape gate for a built ruleset package
 * (REQ-559, REQ-551). [gate]
 *
 * `check-ruleset-package` validates the declared tool schemas (REQ-430); this
 * gate validates the package MODEL those tools resolve against, closing the
 * defect class where a tool is well-formed but its backing data is missing or
 * unresolvable:
 *   (a) every `info` tool has a backing model entry;
 *   (b) every lookup/table/generation-table entry carries a unique, non-empty
 *       `name` (so key-only, heading-slug entries are caught);
 *   (c) every `roll` tool's `defaultDice` is valid notation and, when the
 *       description names a die, matches it; a roll tool with an optional
 *       `dice`/`notation` input parameter declares a valid `defaultDice`
 *       (REQ-559a);
 *   (d) no table entry keeps only an auto-generated `${file}-${headers}-${rows}`
 *       key without a human `name`;
 *   (g) every `create` tool carries a resolvable `model.creation[tool.name]`
 *       declaration (REQ-042g);
 *   (h) REQ-551 structural integrity: every declared `source_anchor` resolves
 *       to an index id or anchor, every `references`/`cross_refs` id closes
 *       against the index id set, and with `--source` index anchors resolve to
 *       derived, collision-safe source headings via the server's `deriveAnchor`.
 *       A converted package requires `--source`; a non-converted package warns
 *       without it and checks source when it is given. A converted
 *       `structure_excluded` table passes unregistered and fails when a table
 *       or collection lookup tool registers it.
 *
 * Every violation names its remedy (` — fix: ...`, REQ-430/REQ-553).
 *
 * Usage: npx tsx scripts/check-ruleset-model.ts <package-dir> [--source <file-or-dir>] [--report-only]
 * Exit codes: 0 = conformant (or report-only clean), 1 = violations, 2 = fatal.
 */
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { basename, join } from "node:path";
import { handleHelp, parseValueFlag, rejectUnknown } from "./lib/args.js";
import { calculateRulesetCoverage, type CoverageSource } from "./lib/ruleset-coverage.js";
import { normalizeAnchorKey, parseMarkdownHeadings } from "./lib/ruleset-source.mjs";

const USAGE = `Usage: check-ruleset-model <package-dir> [--source <file-or-dir>] [--report-only] [--json]
Validates <package-dir>/model.json against the REQ-559/REQ-551 model contract.
  --source <path>   source Markdown file or directory for anchor resolution
  --report-only     print findings and exit 0
  --json            print the coverage report as JSON on stdout
  --help, -h        show this message
`;
const argv = process.argv.slice(2);
handleHelp(argv, USAGE);
rejectUnknown(
  argv,
  new Set(["--report-only", "--source", "--json", "--help", "-h"]),
  USAGE,
  new Set(["--source"]),
);
const reportOnly = argv.includes("--report-only");
const jsonOutput = argv.includes("--json");
const sourceRequested = argv.includes("--source");
const sourceArg = parseValueFlag(argv, "--source");
if (sourceRequested && (sourceArg === null || sourceArg.trim() === "")) {
  console.error("FATAL: missing value for --source — usage: check-ruleset-model <package-dir> [--source <file-or-dir>]");
  process.exit(2);
}
const dir = argv.find((a) => !a.startsWith("-") && a !== sourceArg);
if (!dir) { console.error("FATAL: no package directory given — usage: check-ruleset-model <package-dir>"); process.exit(2); }

const modelPath = join(dir, "model.json");
const toolsPath = join(dir, "tools.json");
if (!existsSync(modelPath)) { console.error(`FATAL: ${modelPath} not found`); process.exit(2); }
if (!existsSync(toolsPath)) { console.error(`FATAL: ${toolsPath} not found`); process.exit(2); }

let model: Record<string, any>;
let tools: Record<string, any>[];
let manifest: Record<string, any> = {};
let indexEntries: Record<string, any>[] = [];
try {
  model = JSON.parse(readFileSync(modelPath, "utf-8"));
  tools = JSON.parse(readFileSync(toolsPath, "utf-8"));
  const manifestPath = join(dir, "manifest.json");
  if (existsSync(manifestPath)) manifest = JSON.parse(readFileSync(manifestPath, "utf-8"));
  const indexPath = join(dir, "index.json");
  if (existsSync(indexPath)) {
    const parsedIndex = JSON.parse(readFileSync(indexPath, "utf-8"));
    if (Array.isArray(parsedIndex)) indexEntries = parsedIndex;
  }
} catch (e) { console.error(`FATAL: package JSON is invalid: ${(e as Error).message}`); process.exit(2); }

const normId = (s: unknown) => String(s ?? "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const DICE_RE = /^(?:\d+)?d(?:100|20|12|10|8|6|4|f)(?:[+-]\d+)?$/i;
// A key that is purely generated: `<file>-md-<headers>-<count>` and similar.
const GENERATED_KEY_RE = /-md-|-\d+-?\d*$/;

function backingEntry(model: Record<string, any>, toolName: string): any {
  const want = normId(toolName);
  const info = model.info;
  if (info && typeof info === "object") {
    if (info[toolName] !== undefined) return info[toolName];
    const k = Object.keys(info).find((key) => normId(key) === want);
    if (k) return info[k];
  }
  for (const coll of Object.values(model)) {
    if (!coll || typeof coll !== "object" || Array.isArray(coll)) continue;
    const hit = Object.keys(coll).find((key) => normId(key) === want);
    if (hit) return (coll as any)[hit];
  }
  return null;
}

const violations: string[] = [];

function isRecordObject(value: unknown): value is Record<string, any> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const anchorKey = (value: unknown) => String(value ?? "").trim().toLowerCase();

// REQ-551 — index id/anchor sets used by the structural checks.
const indexIds = new Set<string>();
const indexAnchors = new Set<string>();
const indexAnchorLookup = (value: unknown): string => normalizeAnchorKey(String(value ?? ""));
for (const entry of indexEntries) {
  if (!isRecordObject(entry)) continue;
  if (typeof entry.id === "string" && entry.id.trim()) indexIds.add(anchorKey(entry.id));
  if (typeof entry.anchor === "string" && entry.anchor.trim()) {
    indexAnchors.add(anchorKey(entry.anchor));
    indexAnchors.add(indexAnchorLookup(entry.anchor));
  }
}

function checkStructuralRefs(label: string, entry: Record<string, any>): void {
  if (entry.source_anchor !== undefined) {
    if (typeof entry.source_anchor !== "string" || entry.source_anchor.trim() === "") {
      violations.push(`${label} source_anchor must be a non-empty string — fix: set source_anchor to an index entry id or anchor`);
    } else if (
      !indexIds.has(anchorKey(entry.source_anchor))
      && !indexAnchors.has(anchorKey(entry.source_anchor))
      && !indexAnchors.has(indexAnchorLookup(entry.source_anchor))
    ) {
      violations.push(`${label} source_anchor '${entry.source_anchor}' does not resolve to an index entry id or anchor — fix: add the anchor to index.json or correct source_anchor`);
    }
  }
  for (const field of ["references", "cross_refs"] as const) {
    const raw = entry[field];
    if (raw === undefined) continue;
    const items = Array.isArray(raw) ? raw : [raw];
    for (const item of items) {
      const id = isRecordObject(item) ? item.id : item;
      if (typeof id !== "string" || id.trim() === "") {
        violations.push(`${label} ${field} entry has no string id — fix: name a referenced index entry id in ${field}`);
        continue;
      }
      if (indexIds.has(anchorKey(id))) continue;
      violations.push(`${label} ${field} id '${id}' does not close against index.json — fix: add the referenced entry id to index.json or remove the stale ${field} id`);
    }
  }
}

function deriveFileAnchors(markdown: string): Set<string> {
  const anchors = new Set<string>();
  for (const heading of parseMarkdownHeadings(markdown)) {
    anchors.add(heading.anchor.toLowerCase());
  }
  return anchors;
}

interface SourceBundle {
  isSingleFile: boolean;
  files: Map<string, Set<string>>;
  rawFiles: Map<string, string>;
  singleAnchors: Set<string>;
  singleName: string;
}

function loadSourceBundle(path: string): SourceBundle | null {
  if (!existsSync(path)) return null;
  let info: ReturnType<typeof statSync>;
  try { info = statSync(path); } catch { return null; }
  if (info.isDirectory()) {
    const files = new Map<string, Set<string>>();
    const rawFiles = new Map<string, string>();
    const walk = (current: string) => {
      for (const dirent of readdirSync(current, { withFileTypes: true })) {
        const full = join(current, dirent.name);
        if (dirent.isDirectory()) walk(full);
        else if (dirent.isFile() && dirent.name.toLowerCase().endsWith(".md")) {
          const text = readFileSync(full, "utf-8");
          const name = basename(dirent.name).toLowerCase();
          files.set(name, deriveFileAnchors(text));
          rawFiles.set(name, text);
        }
      }
    };
    walk(path);
    return { isSingleFile: false, files, rawFiles, singleAnchors: new Set(), singleName: "" };
  }
  const text = readFileSync(path, "utf-8");
  const anchors = deriveFileAnchors(text);
  const name = basename(path).toLowerCase();
  return {
    isSingleFile: true,
    files: new Map([[name, anchors]]),
    rawFiles: new Map([[name, text]]),
    singleAnchors: anchors,
    singleName: path,
  };
}

// REQ-551 — every model entry and index entry that declares a source_anchor or
// reference closes against the index; sources are checked when provided.
for (const [collName, coll] of Object.entries(model)) {
  if (!isRecordObject(coll)) continue;
  for (const [key, entry] of Object.entries(coll)) {
    if (!isRecordObject(entry)) continue;
    checkStructuralRefs(`model.${collName} '${key}'`, entry);
  }
}
indexEntries.forEach((entry, position) => {
  if (!isRecordObject(entry)) return;
  const id = typeof entry.id === "string" && entry.id.trim() ? entry.id : `#${position}`;
  checkStructuralRefs(`index entry '${id}'`, entry);
});

// REQ-315a — a declared search index coverage manifest must match the shipped
// index: every non-waived declared heading needs a normalized anchor match.
const declaredCoverage = manifest.search_index_coverage;
if (declaredCoverage && declaredCoverage.declared === true && Array.isArray(declaredCoverage.headings)) {
  const shippedAnchors = new Set<string>();
  for (const entry of indexEntries) {
    if (!isRecordObject(entry)) continue;
    if (typeof entry.anchor === "string" && entry.anchor.trim()) {
      shippedAnchors.add(normalizeAnchorKey(entry.anchor));
    }
    if (typeof entry.id === "string" && entry.id.trim()) {
      shippedAnchors.add(normalizeAnchorKey(entry.id));
    }
  }
  for (const declared of declaredCoverage.headings) {
    if (!isRecordObject(declared) || declared.waived === true) continue;
    const anchor = typeof declared.anchor === "string" ? declared.anchor : "";
    const heading = typeof declared.heading === "string" ? declared.heading : anchor;
    if (!anchor && !heading) continue;
    const normalized = normalizeAnchorKey(anchor || heading);
    if (!shippedAnchors.has(normalized)) {
      violations.push(
        `search index is missing declared heading '${heading}' (${anchor || normalized}) — fix: regenerate index entries for every declared heading or record a justified search omission in the durable-parts DECISIONS.md`,
      );
    }
  }
}

const isConverted = manifest.source_workflow === "convert";
if (!sourceArg && !isConverted) {
  console.log("WARN: non-converted package — source heading/anchor resolution skipped; pass --source <file-or-dir> to check index anchors against source headings");
}
let sourceBundle: SourceBundle | null = null;
if (sourceArg) {
  sourceBundle = loadSourceBundle(sourceArg);
  if (!sourceBundle) {
    violations.push(`--source '${sourceArg}' not found — fix: pass an existing Markdown file or directory of Markdown files`);
  }
} else if (isConverted) {
  violations.push("converted package requires --source <file-or-dir> to resolve index anchors against source headings — fix: run check-ruleset-model with --source <source.md or directory>");
}
if (sourceBundle) {
  const bundle = sourceBundle;
  indexEntries.forEach((entry, position) => {
    if (!isRecordObject(entry)) return;
    const id = typeof entry.id === "string" && entry.id.trim() ? entry.id : `#${position}`;
    const label = `index entry '${id}'`;
    const anchor = typeof entry.anchor === "string" ? entry.anchor.trim() : "";
    const sourceFile = typeof entry.source_file === "string" ? entry.source_file.trim() : "";
    let anchors: Set<string> | null = null;
    let fileLabel = "";
    if (bundle.isSingleFile) {
      anchors = bundle.singleAnchors;
      fileLabel = sourceFile || basename(bundle.singleName);
    } else if (sourceFile) {
      fileLabel = basename(sourceFile);
      anchors = bundle.files.get(fileLabel.toLowerCase()) ?? null;
      if (!anchors) {
        violations.push(`${label} source_file '${fileLabel}' was not found in --source '${sourceArg}' — fix: include ${fileLabel} in the source directory or correct source_file`);
        return;
      }
    } else {
      violations.push(`${label} has no source_file to resolve in --source '${sourceArg}' — fix: set source_file to the source Markdown basename or pass a single source file`);
      return;
    }
    if (!anchor) {
      violations.push(`${label} has no anchor to resolve against source file '${fileLabel}' — fix: record the derived source heading anchor on the index entry`);
      return;
    }
    if (!anchors.has(normalizeAnchorKey(anchor))) {
      violations.push(`${label} anchor '${anchor}' does not resolve to a heading in source file '${fileLabel}' — fix: correct the anchor to a derived source heading or add the heading to the source`);
    }
  });

  // REQ-675 — duplicate explicit/derived anchor IDs across indexed source files
  // make combined references ambiguous; name the anchor and both files.
  const indexedFiles = new Set(
    indexEntries
      .map((entry) => (isRecordObject(entry) && typeof entry.source_file === "string" ? basename(entry.source_file).toLowerCase() : ""))
      .filter((name) => name.length > 0),
  );
  const checkedFiles = indexedFiles.size > 0
    ? [...bundle.files.keys()].filter((name) => indexedFiles.has(name)).sort()
    : [...bundle.files.keys()].sort();
  const anchorFiles = new Map<string, string[]>();
  for (const file of checkedFiles) {
    for (const anchor of [...(bundle.files.get(file) ?? [])].sort()) {
      const list = anchorFiles.get(anchor) ?? [];
      if (!list.includes(file)) list.push(file);
      anchorFiles.set(anchor, list);
    }
  }
  for (const [anchor, files] of [...anchorFiles.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    if (files.length < 2) continue;
    violations.push(
      `duplicate anchor ID '${anchor}' in indexed source files '${files[0]}' and '${files[1]}' — fix: prefix anchors with convert-source combine <label>=<md> or rename one source heading`,
    );
  }
}

// REQ-585 — a converted source declares itself, and every generation table
// must then be verified or explicitly excluded with a reason; an excluded
// table passes unregistered and fails when a tool registers it (REQ-551).
if (isConverted) {
  for (const coll of ["generation_tables", "tables"]) {
    for (const [key, entry] of Object.entries((model[coll] ?? {}) as Record<string, any>)) {
      const verified = entry?.structure_verified === true;
      const excluded = typeof entry?.structure_excluded === "string" && entry.structure_excluded.trim().length > 0;
      if (!verified && !excluded) {
        violations.push(`converted ${coll} '${key}' has no structure verification or exclusion reason — fix: set structure_verified: true or record a structure_excluded reason`);
        continue;
      }
      if (excluded) {
        const registering = tools.find((tool) => {
          if (!isRecordObject(tool)) return false;
          if (tool.kind === "table") {
            const collection = typeof tool.collection === "string" && tool.collection.trim()
              ? tool.collection.trim()
              : "tables";
            return collection === coll;
          }
          return tool.kind === "lookup" && tool.collection === coll;
        });
        if (registering) {
          violations.push(`converted ${coll} '${key}' is excluded (structure_excluded) but registered by tool '${registering.name}' — fix: remove the registering tool or verify the table and replace structure_excluded with structure_verified: true`);
        }
      }
    }
  }
}

const advisories: string[] = [];
const seenNames = new Map<string, string>();
const tableColls = ["tables", "generation_tables"];

function checkCollection(collName: string, coll: Record<string, any>): void {
  if (!coll || typeof coll !== "object" || Array.isArray(coll)) return;
  for (const [key, entry] of Object.entries(coll)) {
    const name = (entry as any)?.name;
    // (b) non-empty unique name — duplicate names are ADVISORY only: repeated
    // source headings (e.g. "Actions" per chapter) are legitimate.
    if (typeof name !== "string" || name.trim() === "") {
      // (d) only a generated key with no name is a violation; a hand-authored
      // key with no name in a non-table collection is tolerated.
      if (tableColls.includes(collName) && GENERATED_KEY_RE.test(key)) {
        violations.push(`table '${key}' has no human 'name' (auto-generated key) — fix: add a descriptive name field to the table entry`);
      }
      continue;
    }
    const nk = `${collName}:${name.trim().toLowerCase()}`;
    if (seenNames.has(nk)) advisories.push(`duplicate name '${name}' in ${collName} ('${key}' and '${seenNames.get(nk)}')`);
    else seenNames.set(nk, key);
  }
}

for (const tool of tools) {
  if (!tool || typeof tool !== "object") continue;
  // (e) REQ-578/REQ-582 — a declared intent group must match the user goal
  // recorded during extraction. Tools without a recorded goal (legacy packages)
  // are unaffected.
  if (typeof tool.user_goal === "string" && tool.user_goal && typeof tool.group === "string" && tool.group) {
    if (tool.user_goal !== tool.group) {
      violations.push(`tool '${tool.name}' declares group '${tool.group}' but records user goal '${tool.user_goal}' — fix: set group to the recorded user_goal or correct user_goal`);
    }
    // (f) REQ-584 — routing text must name the recorded goal.
    const desc = String(tool.description ?? "");
    if (!desc.toLowerCase().includes(tool.user_goal.toLowerCase())) {
      violations.push(`tool '${tool.name}' description does not name its recorded user goal '${tool.user_goal}' — fix: name the recorded user goal in the tool description`);
    }
  }
  if (tool.kind === "info") {
    // (a) info tool must be backed by a model entry.
    if (!backingEntry(model, tool.name)) {
      violations.push(`info tool '${tool.name}' has no backing model entry — fix: add an info entry keyed by the tool name in model.json`);
    }
  }
  if (tool.kind === "roll") {
    const props = tool?.inputSchema?.properties;
    const required: string[] = Array.isArray(tool?.inputSchema?.required) ? tool.inputSchema.required : [];
    const optionalDice = !!props && typeof props === "object"
      && ["dice", "notation"].some((key) => key in props && !required.includes(key));
    const missingDefault = tool.defaultDice === undefined || tool.defaultDice === null || String(tool.defaultDice).trim() === "";
    if (optionalDice && missingDefault) {
      violations.push(`roll tool '${tool.name}' exposes an optional dice parameter but declares no defaultDice — fix: add a valid defaultDice (for example "1d20") to the tool declaration so omitted dice still rolls`);
    }
    if (tool.defaultDice !== undefined) {
      // (c) valid notation + matches a die named in the description.
      const dd = String(tool.defaultDice).trim();
      if (!DICE_RE.test(dd)) {
        violations.push(`roll tool '${tool.name}' defaultDice '${dd}' is not valid notation — fix: set defaultDice to valid NdM/NdF notation such as 1d20`);
      }
      const desc = String(tool.description ?? "");
      const descDie = desc.match(/\b(?:1)?d(\d{2,3})\b/i)?.[1];
      if (descDie && !dd.toLowerCase().includes(`d${descDie}`)) {
        violations.push(`roll tool '${tool.name}' defaultDice '${dd}' does not match the 'd${descDie}' named in its description — fix: match defaultDice to the die named in the description or fix the description`);
      }
    }
  }
  if (tool.kind === "create") {
    // (g) REQ-042g — a create tool must carry a resolvable creation declaration:
    // a non-empty entity, at least one step with a unique non-empty id, at least
    // one option per step with a value and a label, grants that are objects with
    // non-empty keys, and a kebab-cased id_prefix when declared.
    const creation = (model as any)?.creation;
    const decl = creation && typeof creation === "object" ? creation[tool.name] : undefined;
    if (!decl || typeof decl !== "object" || Array.isArray(decl)) {
      violations.push(`create tool '${tool.name}' has no model.creation['${tool.name}'] declaration — fix: add a model.creation['${tool.name}'] declaration with entity, steps, and options`);
    } else {
      if (typeof decl.entity !== "string" || decl.entity.trim() === "") {
        violations.push(`creation '${tool.name}' has no non-empty entity — fix: set a non-empty entity name in model.creation['${tool.name}']`);
      }
      if (!Array.isArray(decl.steps) || decl.steps.length === 0) {
        violations.push(`creation '${tool.name}' has no steps — fix: add at least one creation step with an id and options`);
      } else {
        const stepIds = new Set<string>();
        decl.steps.forEach((step: any, index: number) => {
          if (typeof step?.id !== "string" || step.id.trim() === "") {
            violations.push(`creation '${tool.name}' step ${index} has no non-empty id — fix: give the creation step a non-empty id`);
          } else if (stepIds.has(step.id)) {
            violations.push(`creation '${tool.name}' has duplicate step id '${step.id}' — fix: make each creation step id unique`);
          } else {
            stepIds.add(step.id);
          }
          if (!Array.isArray(step?.options) || step.options.length === 0) {
            violations.push(`creation '${tool.name}' step '${step?.id ?? index}' has no options — fix: add at least one option with value and label`);
            return;
          }
          for (const opt of step.options) {
            if (typeof opt?.value !== "string" || opt.value.trim() === "") {
              violations.push(`creation '${tool.name}' step '${step.id}' has an option with no value — fix: add a non-empty value to the option`);
            }
            if (typeof opt?.label !== "string" || opt.label.trim() === "") {
              violations.push(`creation '${tool.name}' step '${step.id}' has an option with no label — fix: add a non-empty label to the option`);
            }
            if (opt?.grant !== undefined) {
              if (!opt.grant || typeof opt.grant !== "object" || Array.isArray(opt.grant)) {
                violations.push(`creation '${tool.name}' option '${opt.value ?? "?"}' has a non-object grant — fix: make the option grant an object of stat values`);
              } else if (Object.keys(opt.grant).some((key) => key.trim() === "")) {
                violations.push(`creation '${tool.name}' option '${opt.value ?? "?"}' has a grant with an empty key — fix: remove or name the empty grant key`);
              }
            }
          }
        });
      }
      if (decl.id_prefix !== undefined && !/^[a-z][a-z0-9-]*$/.test(String(decl.id_prefix))) {
        violations.push(`creation '${tool.name}' id_prefix '${decl.id_prefix}' is not kebab-cased — fix: use lowercase kebab-case for id_prefix`);
      }
    }
  }
  // Lookup collections per tool; table collections are scanned once below.
  if (tool.kind === "lookup") {
    const coll = tool.collection ?? "concepts";
    checkCollection(coll, model[coll]);
  }
}
for (const tc of tableColls) checkCollection(tc, model[tc]);

const coverageSources: CoverageSource[] = sourceBundle
  ? [...sourceBundle.rawFiles.entries()].map(([name, markdown]) => ({ name, markdown }))
  : [];
const coverage = calculateRulesetCoverage({
  sources: coverageSources,
  index: indexEntries,
  model,
  tools,
});
if (jsonOutput) {
  console.log(JSON.stringify(coverage, null, 2));
} else {
  const uncoveredCount = coverage.source_anchors - coverage.covered;
  const sample = coverage.uncovered_sample.length > 0 ? coverage.uncovered_sample.join(", ") : "—";
  console.log(
    `coverage: ${coverage.covered} of ${coverage.source_anchors} source anchors indexed; ${uncoveredCount} uncovered (sample: ${sample}); tables: ${coverage.tables_represented} represented, ${coverage.tables_excluded} excluded of ${coverage.table_candidates} candidates`,
  );
}

for (const a of advisories) {
  if (jsonOutput) console.error(`${reportOnly ? "REPORT" : "ADVISORY"}: ${a}`);
  else console.log(`${reportOnly ? "REPORT" : "ADVISORY"}: ${a}`);
}
if (violations.length > 0) {
  for (const v of violations) console.error(`${reportOnly ? "REPORT" : "FAIL"}: ${v}`);
  console.error(`\n${violations.length} ruleset model violation(s) (REQ-559)${reportOnly ? " [report-only]" : ""}`);
  process.exit(reportOnly ? 0 : 1);
}
if (!jsonOutput) {
  console.log(`PASS: ruleset model conformant (REQ-559)${advisories.length > 0 ? ` (${advisories.length} advisory)` : ""}`);
}
process.exit(0);
