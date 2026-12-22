// config-defaults.ts — §7.6 explicit-default parity audit.
//
// Parses literal defaults in holonovel/src (configInt/configBool/configNumber
// and process.env fallbacks) and compares them with the explicit defaults in
// the §7.6 configuration table. Exemptions apply only to a missing explicit
// default, never to a code-versus-spec value mismatch.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { walkTsFiles } from "./walk.js";

const ROOT = join(import.meta.dirname, "..", "..");
const DEFAULT_SOURCES = join(ROOT, "holonovel", "src");
const DEFAULT_RUNTIME_SPEC = join(ROOT, "spec", "04-runtime.md");
const DEFAULT_EXEMPTIONS = join(ROOT, "spec", "audit", "config-default-exemptions.json");

export interface ConfigDefaultExemption {
  reason: string;
}

export interface ConfigDefaultExemptions {
  version: number;
  entries: Record<string, ConfigDefaultExemption>;
}

export interface ConfigDefaultAuditInput {
  sources?: Record<string, string>;
  runtimeSpec?: string;
  exemptions?: ConfigDefaultExemptions;
}

export type ConfigDefaultFindingKind =
  | "missing_spec_default"
  | "default_mismatch"
  | "conflicting_code_defaults"
  | "unparsed_code_default";

export interface ConfigDefaultFinding {
  kind: ConfigDefaultFindingKind;
  variable: string;
  codeDefault: string;
  specDefault: string | null;
  message: string;
}

function readSourceTree(dir: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const file of walkTsFiles(dir)) {
    const key = file.slice(ROOT.length + 1);
    out[key] = readFileSync(file, "utf-8");
  }
  return out;
}

function readExemptions(path: string): ConfigDefaultExemptions {
  if (!existsSync(path)) return { version: 1, entries: {} };
  const parsed = JSON.parse(readFileSync(path, "utf-8")) as ConfigDefaultExemptions;
  return { version: parsed.version ?? 1, entries: parsed.entries ?? {} };
}

function skipQuoted(text: string, index: number): number {
  const quote = text[index]!;
  let i = index + 1;
  while (i < text.length) {
    if (text[i] === "\\") {
      i += 2;
      continue;
    }
    if (text[i] === quote) return i + 1;
    i++;
  }
  return text.length;
}

function findCallClose(text: string, openIndex: number): number {
  let depth = 0;
  let i = openIndex;
  while (i < text.length) {
    const ch = text[i]!;
    if (ch === '"' || ch === "'" || ch === "`") {
      i = skipQuoted(text, i);
      continue;
    }
    if (ch === "(") depth++;
    else if (ch === ")") {
      depth--;
      if (depth === 0) return i;
    }
    i++;
  }
  return -1;
}

function splitTopLevelArgs(inner: string): string[] {
  const args: string[] = [];
  let start = 0;
  let depth = 0;
  let i = 0;
  while (i < inner.length) {
    const ch = inner[i]!;
    if (ch === '"' || ch === "'" || ch === "`") {
      i = skipQuoted(inner, i);
      continue;
    }
    if (ch === "(" || ch === "[" || ch === "{") depth++;
    else if (ch === ")" || ch === "]" || ch === "}") depth--;
    else if (ch === "," && depth === 0) {
      args.push(inner.slice(start, i).trim());
      start = i + 1;
    }
    i++;
  }
  args.push(inner.slice(start).trim());
  return args;
}

function defaultArgFor(reader: string, args: string[]): string | null {
  if (/Enum$/.test(reader)) return args[2] ?? null;
  return args[1] ?? null;
}

function literalValue(expr: string): string | null {
  const trimmed = expr.trim().replace(/;+$/, "");
  if (trimmed === "true" || trimmed === "false") return trimmed;
  if (/^-?\d+(?:\.\d+)?$/.test(trimmed)) return String(Number(trimmed));
  const quoted = trimmed.match(/^(["'])(.*)\1$/s);
  if (quoted) return quoted[2]!;
  const nested = trimmed.match(/^([A-Za-z_$][A-Za-z0-9_$]*(?:Int|Bool|Number|String|Enum|Locale))\(/);
  if (nested) {
    const open = trimmed.indexOf("(");
    const close = findCallClose(trimmed, open);
    if (close === -1) return null;
    const args = splitTopLevelArgs(trimmed.slice(open + 1, close));
    const inner = defaultArgFor(nested[1]!, args);
    return inner === null ? null : literalValue(inner);
  }
  return null;
}

interface CollectedDefaults {
  values: Set<string>;
  unparsed: boolean;
}

function collectCodeDefaults(sources: Record<string, string>): Map<string, CollectedDefaults> {
  const defaults = new Map<string, CollectedDefaults>();
  const entry = (name: string): CollectedDefaults => {
    const existing = defaults.get(name);
    if (existing) return existing;
    const created: CollectedDefaults = { values: new Set<string>(), unparsed: false };
    defaults.set(name, created);
    return created;
  };
  const add = (name: string, expr: string, markUnparsed: boolean): void => {
    const value = literalValue(expr);
    const target = entry(name);
    if (value === null) {
      if (markUnparsed) target.unparsed = true;
      return;
    }
    target.values.add(value);
  };

  for (const text of Object.values(sources)) {
    const reader = /\b([A-Za-z_$][A-Za-z0-9_$]*(?:Int|Bool|Number|String|Enum|Locale))\(\s*["'](TTRPG_[A-Z0-9_]+)["']\s*,/g;
    for (const match of text.matchAll(reader)) {
      const fn = match[1]!;
      const start = match.index ?? 0;
      const open = text.indexOf("(", start + fn.length);
      if (open === -1) continue;
      const close = findCallClose(text, open);
      if (close === -1) continue;
      const args = splitTopLevelArgs(text.slice(open + 1, close));
      const variable = (args[0] ?? "").trim().replace(/^["']|["']$/g, "");
      if (!/^TTRPG_[A-Z0-9_]+$/.test(variable)) continue;
      const expr = defaultArgFor(fn, args);
      if (expr === null) continue;
      add(variable, expr, true);
    }
    for (const match of text.matchAll(
      /\bprocess\.env(?:\.(TTRPG_[A-Z0-9_]+)|\[["'](TTRPG_[A-Z0-9_]+)["']\])\s*\?\?\s*([^,;\n)]+)/g,
    )) {
      const variable = (match[1] ?? match[2])!;
      const expr = match[3]!.trim();
      const simpleIdentifier = /^[A-Za-z_$][A-Za-z0-9_$]*(?:\.[A-Za-z_$][A-Za-z0-9_$]*)*$/.test(expr);
      add(variable, expr, simpleIdentifier);
    }
  }
  return defaults;
}

function normalizeValue(value: string): string {
  const trimmed = value.trim().replace(/^`|`$/g, "");
  const lower = trimmed.toLowerCase();
  if (lower === "on" || lower === "yes") return "true";
  if (lower === "off" || lower === "no") return "false";
  if (trimmed.endsWith("%") && /^-?\d+(?:\.\d+)?%$/.test(trimmed)) return String(Number(trimmed.slice(0, -1)));
  if (/^-?\d+(?:\.\d+)?$/.test(trimmed)) return String(Number(trimmed));
  if (lower === "true" || lower === "false") return lower;
  return trimmed;
}

function firstToken(raw: string): string | null {
  const cleaned = raw
    .trim()
    .replace(/^`/, "")
    .split(/[`\s;,)]/)[0]
    ?.replace(/\.$/, "");
  if (!cleaned) return null;
  return cleaned;
}

export function parseSpecDefault(description: string): string | null {
  const patterns = [
    /\(default\s+([^)]+)\)/i,
    /([`A-Za-z0-9_./-]+)`?\s*\(default[,)]/i,
    /\bdefaults?\s+to\s+([`A-Za-z0-9_./<>:-]+)/i,
  ];
  for (const pattern of patterns) {
    const match = description.match(pattern);
    if (!match?.[1]) continue;
    const token = firstToken(match[1]);
    if (!token) continue;
    return token;
  }
  return null;
}

function parseSpecDefaults(runtimeSpec: string): Map<string, string | null> {
  const out = new Map<string, string | null>();
  const start = runtimeSpec.indexOf("### 7.6 Configuration surface");
  if (start === -1) return out;
  const end = runtimeSpec.indexOf("### 7.7 State model", start);
  const section = runtimeSpec.slice(start, end === -1 ? runtimeSpec.length : end);
  for (const line of section.split("\n")) {
    if (!/^\|\s*`?TTRPG_[A-Z0-9_]+`?\s*\|/.test(line)) continue;
    const cells = line.split("|").slice(1, -1).map((cell) => cell.trim());
    if (cells.length < 3) continue;
    const variable = cells[0]!.replace(/`/g, "").trim();
    if (!/^TTRPG_[A-Z0-9_]+$/.test(variable)) continue;
    out.set(variable, parseSpecDefault(cells[2]!));
  }
  return out;
}

export function auditDefaults(input: ConfigDefaultAuditInput = {}): ConfigDefaultFinding[] {
  const sources = input.sources ?? readSourceTree(DEFAULT_SOURCES);
  const runtimeSpec = input.runtimeSpec ?? readFileSync(DEFAULT_RUNTIME_SPEC, "utf-8");
  const exemptions = input.exemptions ?? readExemptions(DEFAULT_EXEMPTIONS);
  const codeDefaults = collectCodeDefaults(sources);
  const specDefaults = parseSpecDefaults(runtimeSpec);
  const findings: ConfigDefaultFinding[] = [];

  const hasExemption = (variable: string): boolean => {
    const exemption = exemptions.entries[variable];
    return Boolean(exemption && typeof exemption.reason === "string" && exemption.reason.trim() !== "");
  };
  for (const [variable, collected] of [...codeDefaults.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const values = [...collected.values].sort();
    const specDefault = specDefaults.has(variable) ? specDefaults.get(variable)! : null;
    if (values.length > 1) {
      findings.push({
        kind: "conflicting_code_defaults",
        variable,
        codeDefault: values.join(", "),
        specDefault,
        message: `${variable} has conflicting code defaults: ${values.map((value) => `'${value}'`).join(", ")}`,
      });
      continue;
    }
    if (values.length === 0) {
      if (!collected.unparsed) continue;
      if (specDefault === null || specDefault === undefined) continue;
      if (hasExemption(variable)) continue;
      findings.push({
        kind: "unparsed_code_default",
        variable,
        codeDefault: "(unparsed)",
        specDefault,
        message: `${variable} has an unparsed code default while §7.6 states '${specDefault}' and no exemption reason exists`,
      });
      continue;
    }
    const codeDefault = values[0]!;
    if (specDefault === null || specDefault === undefined) {
      if (hasExemption(variable)) continue;
      findings.push({
        kind: "missing_spec_default",
        variable,
        codeDefault,
        specDefault: null,
        message:
          `${variable} has code default '${codeDefault}' but no explicit default in §7.6` +
          (exemptions.entries[variable] ? " and its exemption has no reason" : " and no exemption"),
      });
      continue;
    }
    if (normalizeValue(codeDefault) !== normalizeValue(specDefault)) {
      findings.push({
        kind: "default_mismatch",
        variable,
        codeDefault,
        specDefault,
        message: `${variable} code default '${codeDefault}' differs from §7.6 default '${specDefault}'`,
      });
    }
  }
  return findings;
}
