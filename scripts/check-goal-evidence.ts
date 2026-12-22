#!/usr/bin/env npx tsx
/**
 * check-goal-evidence.ts — §1 goal-evidence matrix and README claim gate. [gate]
 *
 * Validates docs/goal-evidence.md, spec/audit/goal-evidence-baseline.json, the
 * §7.6 default-parity audit, and the audited README claims in the Run a server
 * and How it works sections. `--report` prints findings and exits 0; default
 * mode exits 1 on any finding.
 *
 * Usage: npx tsx scripts/check-goal-evidence.ts [--report] [--help]
 * Exit codes: 0 = pass/report, 1 = finding or bad input, 2 = fatal.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { handleHelp, parseFlag, rejectUnknown } from "./lib/args.js";
import { auditDefaults, type ConfigDefaultFinding } from "./lib/config-defaults.js";
import { extractAppendixERows, extractReqHeaders } from "./lib/parse-spec.js";
import { GATES } from "./lib/gate-manifest.js";

const ROOT = join(import.meta.dirname, "..");
const GOAL_HEADER = "| Goal | Failure modes | REQs | Gates | Scenarios | Signal | Status |";
const CLAIM_HEADER = "| Claim | Evidence | Status |";
const USAGE = `Usage: npx tsx scripts/check-goal-evidence.ts [--report] [--help]

  --report  Print findings and exit 0 (default exits 1 on any finding)
  --help    Show this message.
`;

export interface GoalEvidenceBaselineEntry {
  id: string;
  scope: "goal" | "claim";
  goal: string | null;
  claim: string | null;
  gate: string | null;
  evidence: string | null;
  status: "verified" | "pending";
  reason: string;
  increment: string;
}

export interface GoalEvidenceBaseline {
  version: number;
  entries: GoalEvidenceBaselineEntry[];
}

export interface GoalEvidenceInput {
  goals: string[];
  readmeText: string;
  docText: string;
  defaultsGuideText: string;
  baseline: GoalEvidenceBaseline;
  requirementIds: string[];
  appendixEIds: string[];
  gates: string[];
  scripts: string[];
  repoPaths: string[];
  serverSuiteCommands?: number;
  fullSurfaceTokens?: number;
  defaultFindings: Array<Pick<ConfigDefaultFinding, "message">>;
}

export function slugify(text: string, maxLength = 60): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLength);
}

export function normalizeClaim(text: string): string {
  return text.replace(/\\\|/g, "|").replace(/\s+/g, " ").trim();
}

export function claimBaselineId(claim: string): string {
  const normalized = normalizeClaim(claim);
  const slug = slugify(normalized.slice(0, 40));
  const hash = createHash("sha256").update(normalized).digest("hex").slice(0, 8);
  return `claim:${slug}-${hash}`;
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim();
  const cells: string[] = [];
  let current = "";
  for (let i = 0; i < trimmed.length; i++) {
    const char = trimmed[i]!;
    if (char === "\\" && trimmed[i + 1] === "|") {
      current += "\\|";
      i++;
      continue;
    }
    if (char === "|") {
      cells.push(current.trim());
      current = "";
      continue;
    }
    current += char;
  }
  cells.push(current.trim());
  if (cells.length > 0 && cells[0] === "") cells.shift();
  if (cells.length > 0 && cells[cells.length - 1] === "") cells.pop();
  return cells;
}

interface DocTables {
  goalRows: string[][];
  claimRows: string[][];
  findings: string[];
}

function parseDocTables(docText: string): DocTables {
  const findings: string[] = [];
  const goalRows: string[][] = [];
  const claimRows: string[][] = [];
  const lines = docText.split("\n");
  let currentHeading = "";
  let inTable = false;
  let tableLines: string[] = [];
  const tables: Array<{ heading: string; lines: string[] }> = [];

  const flush = (): void => {
    if (tableLines.length > 0) tables.push({ heading: currentHeading, lines: tableLines });
    tableLines = [];
    inTable = false;
  };

  for (const line of lines) {
    const headingMatch = line.match(/^##\s+(.+?)\s*$/);
    if (headingMatch) {
      flush();
      currentHeading = headingMatch[1]!;
      continue;
    }
    if (line.trim().startsWith("|")) {
      inTable = true;
      tableLines.push(line.trim());
    } else if (inTable) {
      flush();
    }
  }
  flush();

  if (tables.length !== 2) findings.push(`goal-evidence document must contain exactly two tables (found ${tables.length})`);
  for (const table of tables) {
    const header = table.lines[0] ?? "";
    if (table.heading === "Goals" && header === GOAL_HEADER) {
      for (const line of table.lines.slice(2)) {
        const cells = splitTableRow(line);
        if (cells.length !== 7) findings.push(`Goals table row has ${cells.length} columns (expected 7): ${line}`);
        else goalRows.push(cells);
      }
    } else if (table.heading === "README claims" && header === CLAIM_HEADER) {
      for (const line of table.lines.slice(2)) {
        const cells = splitTableRow(line);
        if (cells.length !== 3) findings.push(`README claims table row has ${cells.length} columns (expected 3): ${line}`);
        else claimRows.push(cells);
      }
    } else {
      findings.push(`unexpected table under heading '${table.heading || "(none)"}': ${header}`);
    }
  }
  if (!tables.some((table) => table.heading === "Goals" && table.lines[0] === GOAL_HEADER)) {
    findings.push("missing Goals table under '## Goals' with the required header");
  }
  if (!tables.some((table) => table.heading === "README claims" && table.lines[0] === CLAIM_HEADER)) {
    findings.push("missing README claims table under '## README claims' with the required header");
  }
  return { goalRows, claimRows, findings };
}

export function extractReadmeClaims(readmeText: string): string[] {
  const lines = readmeText.split("\n");
  const claimed: string[] = [];
  const seen = new Set<string>();
  const add = (raw: string): void => {
    const normalized = normalizeClaim(raw);
    if (!normalized || seen.has(normalized)) return;
    seen.add(normalized);
    claimed.push(normalized);
  };

  let section: "run" | "how" | null = null;
  let inFence = false;
  let inComment = false;
  let paragraph: string[] = [];
  let listItem: string[] | null = null;

  const flushParagraph = (): void => {
    if (paragraph.length > 0) add(paragraph.join(" "));
    paragraph = [];
  };
  const flushList = (): void => {
    if (listItem) add(listItem.join(" "));
    listItem = null;
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (trimmed.startsWith("```")) {
      flushParagraph();
      flushList();
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    if (!inComment && trimmed.startsWith("<!--")) {
      flushParagraph();
      flushList();
      if (!trimmed.endsWith("-->")) inComment = true;
      continue;
    }
    if (inComment) {
      if (trimmed.endsWith("-->")) inComment = false;
      continue;
    }
    const h2 = rawLine.match(/^##\s+(.+?)\s*$/);
    if (h2) {
      flushParagraph();
      flushList();
      const title = h2[1]!.trim();
      section = title === "Run a server" ? "run" : title === "How it works" ? "how" : null;
      continue;
    }
    if (!section) continue;
    if (/^#{1,6}\s/.test(rawLine)) {
      flushParagraph();
      flushList();
      continue;
    }
    if (trimmed === "") {
      flushParagraph();
      flushList();
      continue;
    }
    if (trimmed.startsWith(">")) {
      flushParagraph();
      flushList();
      continue;
    }
    if (trimmed.startsWith("|")) {
      flushParagraph();
      flushList();
      if (/^\|?[\s:|-]+\|?$/.test(trimmed)) continue;
      add(trimmed);
      continue;
    }
    const listMatch = rawLine.match(/^\s*(?:[-*+]|\d+\.)\s+(.*)$/);
    if (listMatch) {
      flushParagraph();
      flushList();
      listItem = [listMatch[1]!];
      continue;
    }
    if (listItem) {
      listItem.push(trimmed);
      continue;
    }
    paragraph.push(trimmed);
  }
  flushParagraph();
  flushList();
  return claimed;
}

function evidenceValid(
  evidence: string,
  status: string,
  gates: Set<string>,
  scripts: Set<string>,
  repoPaths: Set<string>,
): { ok: boolean; message?: string } {
  if (evidence === "evidence pending") {
    return status === "pending" ? { ok: true } : { ok: false, message: "status must be pending when Evidence is 'evidence pending'" };
  }
  if (status !== "verified") {
    return { ok: false, message: `status must be verified when Evidence is '${evidence}'` };
  }
  if (gates.has(evidence)) return { ok: true };
  if (scripts.has(evidence)) return { ok: true };
  if (repoPaths.has(evidence)) return { ok: true };
  return {
    ok: false,
    message: `Evidence '${evidence}' is not a gate manifest gate, a package test: script, or an existing repo path`,
  };
}

function auditDefaultsGuide(text: string): string[] {
  const findings: string[] = [];
  const expected = ["Storage and paths", "Mechanical limits", "Behavioral tuning"];
  const headings = [...text.matchAll(/^##\s+(.+?)\s*$/gm)].map((match) => match[1]!);
  if (JSON.stringify(headings) !== JSON.stringify(expected)) {
    findings.push(`defaults-guide headings must be exactly ${expected.map((h) => `## ${h}`).join(", ")} (got ${headings.map((h) => `## ${h}`).join(", ") || "none"})`);
  }
  for (const line of text.split("\n")) {
    if (line.trim().startsWith("|")) findings.push(`defaults-guide must not contain markdown table rows: ${line.trim().slice(0, 60)}`);
    if (/^\s*(?:[-*+]|\d+\.)\s+/.test(line) && /\bTTRPG_[A-Z0-9_]+\b/.test(line)) {
      findings.push(`defaults-guide list item names a TTRPG_ variable: ${line.trim().slice(0, 60)}`);
    }
  }
  return findings;
}

export function evaluateGoalEvidence(input: GoalEvidenceInput): string[] {
  const findings: string[] = [...auditDefaultsGuide(input.defaultsGuideText)];
  const tables = parseDocTables(input.docText);
  findings.push(...tables.findings);
  const gates = new Set(input.gates);
  const scripts = new Set(input.scripts);
  const repoPaths = new Set(input.repoPaths);
  const requirementIds = new Set(input.requirementIds);
  const appendixEIds = new Set(input.appendixEIds);
  const goalSet = new Set(input.goals);

  // Goals table.
  const goalRows = new Map<string, string[]>();
  for (const row of tables.goalRows) {
    const goal = row[0]!;
    if (goalRows.has(goal)) findings.push(`duplicate goal row: ${goal}`);
    goalRows.set(goal, row);
  }
  for (const goal of input.goals) {
    if (!goalRows.has(goal)) findings.push(`missing goal row: ${goal}`);
  }
  for (const goal of goalRows.keys()) {
    if (!goalSet.has(goal)) findings.push(`unknown goal row: ${goal}`);
  }
  for (const [goal, row] of goalRows) {
    const [, failureModes, reqs, gatesCell, scenarios, signal, status] = row as [
      string,
      string,
      string,
      string,
      string,
      string,
      string,
      string,
      "verified" | "pending",
    ];
    if (!failureModes?.trim()) findings.push(`goal ${goal} has an empty Failure modes cell`);
    const reqTokens = [...(reqs ?? "").matchAll(/\bREQ-\d{3}[a-z0-9]*\b/g)].map((m) => m[0]);
    for (const req of reqTokens) {
      if (!requirementIds.has(req)) findings.push(`dead REQ citation in goal ${goal}: ${req} has no header in spec/02-requirements.md`);
      if (!appendixEIds.has(req)) findings.push(`dead REQ citation in goal ${goal}: ${req} has no Appendix E manifest row`);
    }
    if (!scenarios?.trim()) findings.push(`goal ${goal} has an empty Scenarios cell`);
    if (!signal?.trim()) findings.push(`goal ${goal} has an empty Signal cell`);
    const commandClaim = signal?.match(/(\d+)-command server suite/);
    if (commandClaim && input.serverSuiteCommands !== undefined && Number(commandClaim[1]) !== input.serverSuiteCommands) {
      findings.push(`goal ${goal} Signal claims ${commandClaim[1]}-command server suite but holonovel/scripts/run-test-suite.ts defines ${input.serverSuiteCommands}`);
    }
    const tokenClaim = signal?.match(/(\d+) full-surface tokens/);
    if (tokenClaim && input.fullSurfaceTokens !== undefined && Number(tokenClaim[1]) !== input.fullSurfaceTokens) {
      findings.push(`goal ${goal} Signal claims ${tokenClaim[1]} full-surface tokens but holonovel/tool-definitions.json records ${input.fullSurfaceTokens}`);
    }
    if (status !== "verified" && status !== "pending") findings.push(`goal ${goal} has invalid Status '${String(status)}'`);
    const names = (gatesCell ?? "").split(",").map((name) => name.trim()).filter(Boolean);
    if (names.length === 0) findings.push(`goal ${goal} has an empty Gates cell`);
    if (status === "verified") {
      for (const name of names) {
        if (!gates.has(name) && !scripts.has(name)) findings.push(`goal ${goal} verified gate '${name}' is not a gate manifest name or package test: script`);
      }
    }
  }

  // README claims extraction and table.
  const auditedClaims = extractReadmeClaims(input.readmeText);
  const normalizedReadme = normalizeClaim(input.readmeText);
  const auditedSet = new Set(auditedClaims);
  const claimRows = new Map<string, { evidence: string; status: string }>();
  for (const row of tables.claimRows) {
    const claim = normalizeClaim(row[0] ?? "");
    const evidence = row[1] ?? "";
    const status = row[2] ?? "";
    if (claimRows.has(claim)) findings.push(`duplicate README claim row: ${claim}`);
    claimRows.set(claim, { evidence, status });
    if (!normalizedReadme.includes(claim)) findings.push(`stale README claim: quote not found in README.md (${claim})`);
    else if (!auditedSet.has(claim)) findings.push(`README claim is outside the audited sections: ${claim}`);
    if (status !== "verified" && status !== "pending") findings.push(`README claim has invalid Status '${status}': ${claim}`);
    const valid = evidenceValid(evidence, status, gates, scripts, repoPaths);
    if (!valid.ok) findings.push(`README claim '${claim}': ${valid.message}`);
  }
  for (const claim of auditedClaims) {
    if (!claimRows.has(claim)) findings.push(`missing README claim row: ${claim}`);
  }

  // Baseline entries.
  const entries = input.baseline?.entries ?? [];
  const goalEntries = new Map<string, GoalEvidenceBaselineEntry>();
  const claimEntries = new Map<string, GoalEvidenceBaselineEntry>();
  for (const entry of entries) {
    if (entry.scope === "goal") {
      const goal = entry.goal ?? "";
      if (goalEntries.has(goal)) findings.push(`duplicate baseline goal entry: ${goal}`);
      goalEntries.set(goal, entry);
      const row = goalRows.get(goal);
      if (!row) findings.push(`stale baseline id: ${entry.id}`);
      if (entry.id !== `goal:${slugify(goal)}`) findings.push(`baseline goal id mismatch for ${goal}: ${entry.id}`);
      if (entry.claim !== null) findings.push(`baseline goal entry ${entry.id} must have claim null`);
      if (entry.evidence !== null) findings.push(`baseline goal entry ${entry.id} must have evidence null`);
      if (!goalSet.has(goal)) findings.push(`stale baseline goal entry: ${entry.id}`);
      if (row) {
        if (entry.gate !== row[3]) findings.push(`baseline goal entry ${entry.id} gate does not mirror the Goals table`);
        if (entry.status !== row[6]) findings.push(`baseline goal entry ${entry.id} status does not mirror the Goals table`);
      }
      if (!entry.reason?.trim()) findings.push(`baseline goal entry ${entry.id} has no reason`);
    } else if (entry.scope === "claim") {
      const claim = normalizeClaim(entry.claim ?? "");
      if (claimEntries.has(claim)) findings.push(`duplicate baseline claim entry: ${claim}`);
      claimEntries.set(claim, entry);
      const expectedId = claimBaselineId(claim);
      if (entry.id !== expectedId) findings.push(`baseline claim id mismatch: ${entry.id} (expected ${expectedId})`);
      if (entry.goal !== null) findings.push(`baseline claim entry ${entry.id} must have goal null`);
      if (entry.gate !== null) findings.push(`baseline claim entry ${entry.id} must have gate null`);
      if (!auditedSet.has(claim)) findings.push(`stale baseline id: ${entry.id}`);
      const row = claimRows.get(claim);
      if (!row) findings.push(`stale baseline claim entry (no README claim row): ${entry.id}`);
      else {
        if (entry.evidence !== row.evidence) findings.push(`baseline claim entry ${entry.id} evidence does not mirror the README claims table`);
        if (entry.status !== row.status) findings.push(`baseline claim entry ${entry.id} status does not mirror the README claims table`);
      }
      if (!entry.reason?.trim()) findings.push(`baseline claim entry ${entry.id} has no reason`);
    } else {
      findings.push(`baseline entry has invalid scope: ${String((entry as any).scope)}`);
    }
    if (!entry.increment?.trim()) findings.push(`baseline entry ${entry.id} has no increment`);
  }
  for (const goal of input.goals) {
    if (!goalEntries.has(goal)) findings.push(`missing baseline goal entry: ${goal}`);
  }
  for (const claim of auditedClaims) {
    if (!claimEntries.has(claim)) findings.push(`missing baseline claim entry: ${claim}`);
  }
  if (input.baseline?.version !== 1) findings.push(`goal-evidence baseline version must be 1`);

  for (const finding of input.defaultFindings) findings.push(`default parity: ${finding.message}`);
  return findings;
}

function parseGoals(foundationsText: string): string[] {
  const start = foundationsText.indexOf("**Goals.**");
  if (start === -1) return [];
  const rest = foundationsText.slice(start);
  const end = rest.search(/\n\*\*[^*]+\*\*/);
  const block = end === -1 ? rest : rest.slice(0, end);
  const goals: string[] = [];
  for (const line of block.split("\n")) {
    const match = line.match(/^\s*-\s+\*\*([^*]+)\*\*/);
    if (match) goals.push(match[1]!.trim());
  }
  return goals;
}

function packageTestScripts(path: string): string[] {
  try {
    const pkg = JSON.parse(readFileSync(path, "utf-8")) as { scripts?: Record<string, string> };
    return Object.keys(pkg.scripts ?? {}).filter((name) => name.startsWith("test:"));
  } catch {
    // A missing package file means no package test scripts are claimable.
    return [];
  }
}

function serverSuiteCommandCount(): number {
  const text = readFileSync(join(ROOT, "holonovel", "scripts", "run-test-suite.ts"), "utf-8");
  const match = text.match(/const TESTS = \[([\s\S]*?)\];/);
  if (!match) return 0;
  return [...match[1]!.matchAll(/"([^"]+)"/g)].length;
}

function fullSurfaceTokens(): number {
  const definitions = JSON.parse(readFileSync(join(ROOT, "holonovel", "tool-definitions.json"), "utf-8")) as {
    surface_footprint?: { profiles?: { full?: { tokens?: number } } };
  };
  return Number(definitions.surface_footprint?.profiles?.full?.tokens ?? 0);
}

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  handleHelp(argv, USAGE);
  rejectUnknown(argv, new Set(["--report", "--help", "-h"]), USAGE);
  const report = parseFlag(argv, "--report");

  const read = (path: string): string => readFileSync(join(ROOT, path), "utf-8");
  const goals = parseGoals(read("spec/01-foundations.md"));
  const readmeText = read("README.md");
  const docPath = join(ROOT, "docs", "goal-evidence.md");
  const docText = existsSync(docPath) ? readFileSync(docPath, "utf-8") : "";
  const guidePath = join(ROOT, "docs", "defaults-guide.md");
  const defaultsGuideText = existsSync(guidePath) ? readFileSync(guidePath, "utf-8") : "";
  const baselinePath = join(ROOT, "spec", "audit", "goal-evidence-baseline.json");
  let baseline: GoalEvidenceBaseline = { version: 1, entries: [] };
  if (existsSync(baselinePath)) {
    baseline = JSON.parse(readFileSync(baselinePath, "utf-8")) as GoalEvidenceBaseline;
  }
  const requirementIds = extractReqHeaders(read("spec/02-requirements.md")).map((header) => header.id);
  const appendixEIds = extractAppendixERows(read("spec/appendices-reference.md")).map((row) => row.id);
  const gates = GATES.map((gate) => gate.name);
  const scripts = [...new Set([...packageTestScripts(join(ROOT, "package.json")), ...packageTestScripts(join(ROOT, "holonovel", "package.json"))])];
  const referencedPaths = [...docText.matchAll(/([A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)+|[A-Za-z0-9_.-]+\.(?:md|ts|json|mjs|js))/g)].map((match) => match[1]!);
  const repoPaths = referencedPaths.filter((path) => existsSync(join(ROOT, path)));
  const defaultFindings = auditDefaults();

  const findings = evaluateGoalEvidence({
    goals,
    readmeText,
    docText,
    defaultsGuideText,
    baseline,
    requirementIds,
    appendixEIds,
    gates,
    scripts,
    repoPaths,
    serverSuiteCommands: serverSuiteCommandCount(),
    fullSurfaceTokens: fullSurfaceTokens(),
    defaultFindings,
  });

  if (findings.length > 0) {
    for (const finding of findings) console.error(`FAIL: ${finding}`);
    console.error(`goal-evidence: ${findings.length} finding(s)`);
    if (report) return;
    process.exit(1);
  }
  console.log("goal-evidence: PASS");
}

const invokedDirectly = process.argv[1] ? import.meta.url === pathToFileURL(process.argv[1]).href : false;
if (invokedDirectly) {
  try {
    await main();
  } catch (error) {
    console.error(`check-goal-evidence: fatal: ${(error as Error).message}`);
    process.exit(2);
  }
}
