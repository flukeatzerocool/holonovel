#!/usr/bin/env npx tsx
/**
 * check-ruleset-package.ts — TDQS conformance gate for a built ruleset package
 * (REQ-430). [gate]
 *
 * Reads a package directory's tools.json and validates every declared tool
 * schema against the REQ-552 TDQS conformance contract: a title, a three-clause
 * description (REQ-024a), a description on every input parameter (REQ-427), no
 * hard-gate defect (REQ-553), and a description within the recorded budget
 * (REQ-024c). The Build workflow (§6.4.2 step 4) runs this before handoff; a
 * defect blocks the package, so a ruleset cannot add a non-conformant tool to
 * the live surface.
 *
 * Usage: npx tsx scripts/check-ruleset-package.ts <package-dir>
 * Exit codes: 0 = conformant, 1 = violations, 2 = fatal (missing/unreadable).
 */
import { readFileSync, existsSync } from "node:fs";
import { basename, join } from "node:path";
import {
  validateToolSchema,
  validatePackageGroupBalance,
  RULESET_DESCRIPTION_BUDGET,
  RULESET_PACKAGE_TOOL_BUDGET,
  type RulesetToolSchema,
} from "../holonovel/src/rulesets.js";

const argv = process.argv.slice(2);
if (argv.includes("--help") || argv.includes("-h")) {
  console.log("Usage: check-ruleset-package <package-dir>");
  console.log("Validates <package-dir>/tools.json against the REQ-430 TDQS contract.");
  process.exit(0);
}

const dir = argv.find((a) => !a.startsWith("-"));
if (!dir) {
  console.error("FATAL: no package directory given — usage: check-ruleset-package <package-dir>");
  process.exit(2);
}
const toolsPath = join(dir, "tools.json");
if (!existsSync(toolsPath)) {
  console.error(`FATAL: ${toolsPath} not found`);
  process.exit(2);
}

let tools: RulesetToolSchema[];
try {
  const parsed = JSON.parse(readFileSync(toolsPath, "utf-8"));
  if (!Array.isArray(parsed)) {
    console.error(`FATAL: tools.json must be a JSON array of tool schemas`);
    process.exit(2);
  }
  tools = parsed as RulesetToolSchema[];
} catch (e) {
  console.error(`FATAL: tools.json is not valid JSON: ${(e as Error).message}`);
  process.exit(2);
}

// REQ-430/REQ-553 — every failure names its remedy so an operator can fix the
// package without guessing which field or prose clause to change.
function remedyForDefect(defect: string): string {
  if (defect === "missing title") return "add a human-readable title at least as long as the tool name";
  if (defect.includes("missing 'Use when'")) return "add a 'Use when:' clause naming when to call the tool";
  if (defect.includes("missing 'Do NOT use'")) return "add a 'Do NOT use when:' clause naming a sibling tool to use instead";
  if (defect.startsWith("parameter '")) return "add a non-empty description to the parameter schema";
  if (defect.startsWith("No Description:")) return "add a description that states the tool's purpose, when to use it, and when not to";
  if (defect.startsWith("Tautological Description:")) return "replace the tautological description with a summary of the tool's purpose, usage, and effects";
  if (defect.startsWith("Annotation Contradiction:")) return "align the description's mutation claim with the tool kind's read-only annotation, or change the description";
  if (defect.includes("description exceeds")) return `shorten the description to fit the ${RULESET_DESCRIPTION_BUDGET}B budget`;
  if (defect.includes("defaultDice")) return "use valid NdM/NdF dice notation such as 1d20 for defaultDice";
  if (defect.includes("missing surface group")) return "declare a group from the Appendix T.3 core groups";
  if (defect.includes("unknown surface group")) return "use one of the core surface groups listed in Appendix T.3";
  if (defect.includes("missing surface phases")) return "declare at least one phase from the core phase list";
  if (defect.includes("unknown surface phase")) return "use only core phases from Appendix T.3";
  if (defect.includes("missing mutation_class")) return "declare mutation_class: 'read' for lookup/search/info/roll/table, or 'write' for create";
  if (defect.includes("unknown mutation_class")) return "use mutation_class 'read' or 'write'";
  if (defect.includes("mutation_class") && defect.includes("does not match kind")) return "set mutation_class to the class matching the tool kind (read for lookup/search/info/roll/table, write for create)";
  if (defect.includes("non-default host field")) return "omit the host-derived field (entry, ruleset, preconditions, successors, edges); the host derives it";
  if (/^group '.*' has \d+ tools/.test(defect)) return "split the group so it holds ten or fewer tools (Appendix T.3)";
  return "fix the schema defect and re-emit the package";
}

// REQ-673 — the package slug resolves the derived ruleset field.
function packageSlug(dir: string): string {
  const manifestPath = join(dir, "manifest.json");
  if (existsSync(manifestPath)) {
    try {
      const parsed = JSON.parse(readFileSync(manifestPath, "utf-8"));
      if (parsed && typeof parsed.slug === "string" && parsed.slug.trim() !== "") return parsed.slug;
    } catch {
      // An unreadable manifest falls back to the directory name.
    }
  }
  return basename(dir);
}

const slug = packageSlug(dir);
const violations: string[] = [];
for (const schema of tools) {
  for (const defect of validateToolSchema(schema, slug)) {
    violations.push(`${schema.name}: ${defect} — fix: ${remedyForDefect(defect)}`);
  }
}
// REQ-673 — refusal for any package group over ten tools.
for (const defect of validatePackageGroupBalance(tools)) {
  violations.push(`(package): ${defect.defect} — fix: ${remedyForDefect(defect.defect)}`);
}

// REQ-430 — the package's aggregate tools/list contribution must fit the
// configured budget; the Build workflow refuses an over-budget package.
const aggregateTokens = Math.ceil(Buffer.byteLength(JSON.stringify(tools), "utf-8") / 4);
if (aggregateTokens > RULESET_PACKAGE_TOOL_BUDGET) {
  violations.push(
    `(package): aggregate tool budget exceeded: ${aggregateTokens} tokens > ${RULESET_PACKAGE_TOOL_BUDGET} — fix: reduce the package's tool text or split the ruleset into smaller packages`,
  );
}

if (violations.length > 0) {
  for (const v of violations) console.error(`FAIL: ${v}`);
  console.error(`\n${violations.length} ruleset tool-definition violation(s) (REQ-430)`);
  process.exit(1);
}
console.log(`PASS: ${tools.length} ruleset tool schema(s) conformant (REQ-430)`);
process.exit(0);
