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

export type ConfigDefaultFindingKind = "missing_spec_default" | "default_mismatch";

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

function literalValue(expr: string): string | null {
  const trimmed = expr.trim().replace(/;+$/, "");
  if (trimmed === "true" || trimmed === "false") return trimmed;
  if (/^-?\d+(?:\.\d+)?$/.test(trimmed)) return String(Number(trimmed));
  const quoted = trimmed.match(/^(["'])(.*)\1$/);
  if (quoted) return quoted[2]!;
  return null;
}

function collectCodeDefaults(sources: Record<string, string>): Map<string, Set<string>> {
  const defaults = new Map<string, Set<string>>();
  const add = (name: string, expr: string): void => {
    const value = literalValue(expr);
    if (value === null) return;
    const set = defaults.get(name) ?? new Set<string>();
    set.add(value);
    defaults.set(name, set);
  };

  for (const text of Object.values(sources)) {
    for (const match of text.matchAll(/\bconfig(?:Int|Bool|Number)\(\s*["'](TTRPG_[A-Z0-9_]+)["']\s*,\s*([^)\n]+)\)/g)) {
      add(match[1]!, match[2]!);
    }
    for (const match of text.matchAll(
      /\bprocess\.env(?:\.(TTRPG_[A-Z0-9_]+)|\[["'](TTRPG_[A-Z0-9_]+)["']\])\s*\?\?\s*([^,;\n)]+)/g,
    )) {
      add((match[1] ?? match[2])!, match[3]!);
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
    if (/^(active|slug|autonomy|resolves|on|off|true|false)$/i.test(token) && pattern === patterns[0] && /^default\s+(active|slug|autonomy|resolves)/i.test(match[0])) {
      continue;
    }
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

  for (const [variable, values] of [...codeDefaults.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const codeDefault = [...values].sort()[0]!;
    const specDefault = specDefaults.has(variable) ? specDefaults.get(variable)! : null;
    if (specDefault === null || specDefault === undefined) {
      const exemption = exemptions.entries[variable];
      if (exemption && typeof exemption.reason === "string" && exemption.reason.trim() !== "") continue;
      findings.push({
        kind: "missing_spec_default",
        variable,
        codeDefault,
        specDefault: null,
        message:
          `${variable} has code default '${codeDefault}' but no explicit default in §7.6` +
          (exemption ? " and its exemption has no reason" : " and no exemption"),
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
