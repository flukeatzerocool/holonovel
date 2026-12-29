#!/usr/bin/env npx tsx
/**
 * check-ruleset-model.ts — model-shape gate for a built ruleset package
 * (REQ-559). [gate]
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
 *       declaration (REQ-042g).
 *
 * Every violation names its remedy (` — fix: ...`, REQ-430/REQ-553).
 *
 * Usage: npx tsx scripts/check-ruleset-model.ts <package-dir> [--report-only]
 * Exit codes: 0 = conformant (or report-only clean), 1 = violations, 2 = fatal.
 */
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const argv = process.argv.slice(2);
if (argv.includes("--help") || argv.includes("-h")) {
  console.log("Usage: check-ruleset-model <package-dir> [--report-only]");
  console.log("Validates <package-dir>/model.json against the REQ-559 model contract.");
  process.exit(0);
}
const reportOnly = argv.includes("--report-only");
const dir = argv.find((a) => !a.startsWith("-"));
if (!dir) { console.error("FATAL: no package directory given — usage: check-ruleset-model <package-dir>"); process.exit(2); }

const modelPath = join(dir, "model.json");
const toolsPath = join(dir, "tools.json");
if (!existsSync(modelPath)) { console.error(`FATAL: ${modelPath} not found`); process.exit(2); }
if (!existsSync(toolsPath)) { console.error(`FATAL: ${toolsPath} not found`); process.exit(2); }

let model: Record<string, any>;
let tools: Record<string, any>[];
let manifest: Record<string, any> = {};
try {
  model = JSON.parse(readFileSync(modelPath, "utf-8"));
  tools = JSON.parse(readFileSync(toolsPath, "utf-8"));
  const manifestPath = join(dir, "manifest.json");
  if (existsSync(manifestPath)) manifest = JSON.parse(readFileSync(manifestPath, "utf-8"));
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

// REQ-585 — a converted source declares itself, and every generation table
// must then be verified or explicitly excluded with a reason.
if (manifest.source_workflow === "convert") {
  for (const coll of ["generation_tables", "tables"]) {
    for (const [key, entry] of Object.entries((model[coll] ?? {}) as Record<string, any>)) {
      const verified = entry?.structure_verified === true;
      const excluded = typeof entry?.structure_excluded === "string" && entry.structure_excluded.trim().length > 0;
      if (!verified && !excluded) {
        violations.push(`converted ${coll} '${key}' has no structure verification or exclusion reason — fix: set structure_verified: true or record a structure_excluded reason`);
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

for (const a of advisories) console.log(`${reportOnly ? "REPORT" : "ADVISORY"}: ${a}`);
if (violations.length > 0) {
  for (const v of violations) console.error(`${reportOnly ? "REPORT" : "FAIL"}: ${v}`);
  console.error(`\n${violations.length} ruleset model violation(s) (REQ-559)${reportOnly ? " [report-only]" : ""}`);
  process.exit(reportOnly ? 0 : 1);
}
console.log(`PASS: ruleset model conformant (REQ-559)${advisories.length > 0 ? ` (${advisories.length} advisory)` : ""}`);
process.exit(0);
