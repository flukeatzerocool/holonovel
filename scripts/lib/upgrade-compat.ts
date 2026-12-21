// upgrade-compat.ts — previous-release compatibility comparison for the
// upgrade compatibility gate. Pure snapshot comparison plus filesystem/git
// snapshot loaders; no mutation.

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parseSpecDefault } from "./config-defaults.js";

export interface UpgradeSnapshot {
  packageVersion: string;
  runtimeSpec: string;
  toolDefinitions: any;
  registry: any;
  stateSource: string;
  fingerprintsSource: string;
  novelFormatVersion: number;
  dataFormat: string;
  packageFormat: string;
  fixtures: Record<string, string>;
}

export interface CompatFinding {
  level: "error" | "info";
  code: string;
  message: string;
}

const SNAPSHOT_FILES = [
  "holonovel/package.json",
  "spec/04-runtime.md",
  "holonovel/tool-definitions.json",
  "holonovel/tool-surface-registry.json",
  "holonovel/src/core/state.ts",
  "holonovel/src/generated/contract-fingerprints.ts",
] as const;

function parseNovelFormatVersion(source: string): number {
  const match = source.match(/export const NOVEL_FORMAT_VERSION\s*=\s*(\d+)/);
  if (!match) throw new Error("holonovel/src/core/state.ts has no NOVEL_FORMAT_VERSION");
  return Number(match[1]);
}

function parseFingerprint(source: string, name: string): string {
  const match = source.match(new RegExp(`export const ${name}\\s*=\\s*"([^"]+)"`));
  if (!match) throw new Error(`contract-fingerprints.ts has no ${name}`);
  return match[1]!;
}

function buildSnapshot(
  packageJson: string,
  runtimeSpec: string,
  toolDefinitions: string,
  registry: string,
  stateSource: string,
  fingerprintsSource: string,
  fixtures: Record<string, string>,
): UpgradeSnapshot {
  const pkg = JSON.parse(packageJson) as { version?: string };
  return {
    packageVersion: String(pkg.version ?? ""),
    runtimeSpec,
    toolDefinitions: JSON.parse(toolDefinitions),
    registry: JSON.parse(registry),
    stateSource,
    fingerprintsSource,
    novelFormatVersion: parseNovelFormatVersion(stateSource),
    dataFormat: parseFingerprint(fingerprintsSource, "DATA_FORMAT"),
    packageFormat: parseFingerprint(fingerprintsSource, "PACKAGE_FORMAT"),
    fixtures,
  };
}

export function loadSnapshotFromDir(root: string): UpgradeSnapshot {
  const read = (rel: string): string => {
    const path = join(root, rel);
    if (!existsSync(path)) throw new Error(`snapshot file missing: ${rel} under ${root}`);
    return readFileSync(path, "utf-8");
  };
  const fixtures: Record<string, string> = {};
  const fixturesDir = join(root, "scripts", "fixtures", "upgrade");
  if (existsSync(fixturesDir)) {
    for (const name of readdirSync(fixturesDir).sort()) {
      const path = join(fixturesDir, name);
      try {
        fixtures[name] = readFileSync(path, "utf-8");
      } catch {
        // Skip non-file entries; fixture snapshot is file content only.
      }
    }
  }
  const [pkg, runtimeSpec, toolDefs, registry, stateSource, fingerprintsSource] = SNAPSHOT_FILES.map(read);
  return buildSnapshot(pkg!, runtimeSpec!, toolDefs!, registry!, stateSource!, fingerprintsSource!, fixtures);
}

export function loadSnapshotFromGit(ref: string, cwd: string): UpgradeSnapshot {
  const show = (path: string): string => {
    try {
      return execFileSync("git", ["show", `${ref}:${path}`], { cwd, encoding: "utf-8" });
    } catch {
      throw new Error(`ref '${ref}' or path '${path}' is unavailable`);
    }
  };
  let fixturePaths: string[] = [];
  try {
    fixturePaths = execFileSync("git", ["ls-tree", "-r", "--name-only", ref, "scripts/fixtures/upgrade"], {
      cwd,
      encoding: "utf-8",
    })
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
  } catch {
    fixturePaths = [];
  }
  const fixtures: Record<string, string> = {};
  for (const rel of fixturePaths.sort()) {
    const name = rel.replace(/^scripts\/fixtures\/upgrade\//, "");
    try {
      fixtures[name] = execFileSync("git", ["show", `${ref}:${rel}`], { cwd, encoding: "utf-8" });
    } catch {
      // A path listed in the tree that cannot be read is ignored; the required
      // format-check finds a missing fixture as not changed.
    }
  }
  const [pkg, runtimeSpec, toolDefs, registry, stateSource, fingerprintsSource] = SNAPSHOT_FILES.map(show);
  return buildSnapshot(pkg!, runtimeSpec!, toolDefs!, registry!, stateSource!, fingerprintsSource!, fixtures);
}

export function latestReleaseTag(cwd: string): string | null {
  try {
    const out = execFileSync("git", ["tag", "--list", "v*", "--sort=-v:refname"], { cwd, encoding: "utf-8" });
    return out.split("\n").map((line) => line.trim()).filter(Boolean)[0] ?? null;
  } catch {
    return null;
  }
}

export function parseRuntimeDefaults(runtimeSpec: string): Record<string, string> {
  const out: Record<string, string> = {};
  const start = runtimeSpec.indexOf("### 7.6 Configuration surface");
  if (start === -1) return out;
  const end = runtimeSpec.indexOf("### 7.7 State model", start);
  const section = runtimeSpec.slice(start, end === -1 ? runtimeSpec.length : end);
  for (const line of section.split("\n")) {
    const match = line.match(/^\|\s*`?(TTRPG_[A-Z0-9_]+)`?\s*\|/);
    if (!match) continue;
    const cells = line.split("|").slice(1, -1).map((cell) => cell.trim());
    if (cells.length < 3) continue;
    const value = parseSpecDefault(cells[2]!);
    if (value !== null) out[match[1]!] = value;
  }
  return out;
}

function surfaceKeys(snapshot: UpgradeSnapshot): Set<string> {
  const keys = new Set<string>();
  for (const tool of (snapshot.toolDefinitions?.tools ?? []) as any[]) {
    const name = String(tool?.name ?? "");
    if (!name) continue;
    keys.add(name);
    for (const action of (tool?.action_enum ?? []) as string[]) keys.add(`${name}.${action}`);
  }
  return keys;
}

function compatibilityReplacement(snapshot: UpgradeSnapshot, key: string): string | null {
  const actionCompat = snapshot.registry?.actions?.[key]?.compatibility;
  if (actionCompat && typeof actionCompat.replacement === "string" && actionCompat.replacement) {
    return actionCompat.replacement;
  }
  const alias = (snapshot.toolDefinitions?.hidden_aliases ?? []).find((entry: any) => entry?.name === key);
  if (alias && typeof alias.replacement === "string" && alias.replacement) return alias.replacement;
  return null;
}

function replacementResolves(snapshot: UpgradeSnapshot, replacement: string, currentKeys: Set<string>): boolean {
  if (currentKeys.has(replacement)) return true;
  const decl = snapshot.registry?.actions?.[replacement];
  return Boolean(decl) && decl.compatibility?.retired !== true;
}

function anyChangedFixture(previous: Record<string, string>, current: Record<string, string>, pattern: RegExp): boolean {
  for (const name of Object.keys(current).sort()) {
    if (!pattern.test(name)) continue;
    if (!(name in previous) || previous[name] !== current[name]) return true;
  }
  return false;
}

export function compareSnapshots(previous: UpgradeSnapshot, current: UpgradeSnapshot): CompatFinding[] {
  const findings: CompatFinding[] = [];
  const previousKeys = surfaceKeys(previous);
  const currentKeys = surfaceKeys(current);
  for (const key of [...previousKeys].sort()) {
    if (currentKeys.has(key)) continue;
    const replacement = compatibilityReplacement(current, key);
    if (!replacement) {
      findings.push({ level: "error", code: "removed_surface_item", message: `removed surface item '${key}' has no compatibility declaration` });
    } else if (!replacementResolves(current, replacement, currentKeys)) {
      findings.push({
        level: "error",
        code: "unresolved_compatibility",
        message: `removed surface item '${key}' compatibility replacement '${replacement}' does not resolve`,
      });
    }
  }

  for (const prevTool of (previous.toolDefinitions?.tools ?? []) as any[]) {
    const name = String(prevTool?.name ?? "");
    const curTool = ((current.toolDefinitions?.tools ?? []) as any[]).find((tool) => tool?.name === name);
    if (!curTool) continue;
    const curParams = new Set(Object.keys(curTool.params ?? {}));
    const curRequired = new Set<string>(Array.isArray(curTool.required) ? curTool.required : []);
    for (const required of (Array.isArray(prevTool.required) ? prevTool.required : []) as string[]) {
      if (required === "action") continue;
      if (curRequired.has(required) && curParams.has(required)) continue;
      const actions = (curTool.action_enum ?? []) as string[];
      const declared = [name, ...actions.map((action) => `${name}.${action}`)].some((key) => {
        const replacement = compatibilityReplacement(current, key);
        return Boolean(replacement) && replacementResolves(current, replacement!, currentKeys);
      });
      if (!declared) {
        findings.push({
          level: "error",
          code: "removed_required_parameter",
          message: `removed required parameter '${name}.${required}' has no compatibility declaration`,
        });
      }
    }
  }

  if (previous.novelFormatVersion !== current.novelFormatVersion) {
    if (!anyChangedFixture(previous.fixtures, current.fixtures, /^novel-v.*\.json$/)) {
      findings.push({
        level: "error",
        code: "format_bump_without_fixture",
        message: `novel_format_version changed ${previous.novelFormatVersion} → ${current.novelFormatVersion} without a changed novel-v*.json fixture`,
      });
    }
  }
  if (previous.dataFormat !== current.dataFormat) {
    if (!anyChangedFixture(previous.fixtures, current.fixtures, /^(novel-v.*\.json|roster-old\.json|codex-old\.json|server-notes-old\.json)$/)) {
      findings.push({
        level: "error",
        code: "format_bump_without_fixture",
        message: `DATA_FORMAT changed ${previous.dataFormat.slice(0, 12)}… → ${current.dataFormat.slice(0, 12)}… without a changed data fixture`,
      });
    }
  }
  if (previous.packageFormat !== current.packageFormat) {
    if (!anyChangedFixture(previous.fixtures, current.fixtures, /^package-old-manifest\.json$/)) {
      findings.push({
        level: "error",
        code: "format_bump_without_fixture",
        message: `PACKAGE_FORMAT changed ${previous.packageFormat.slice(0, 12)}… → ${current.packageFormat.slice(0, 12)}… without a changed package-old-manifest.json fixture`,
      });
    }
  }

  const previousDefaults = parseRuntimeDefaults(previous.runtimeSpec);
  const currentDefaults = parseRuntimeDefaults(current.runtimeSpec);
  for (const variable of [...new Set([...Object.keys(previousDefaults), ...Object.keys(currentDefaults)])].sort()) {
    if (previousDefaults[variable] !== currentDefaults[variable]) {
      findings.push({
        level: "info",
        code: "default_changed",
        message: `§7.6 default ${variable} changed: ${previousDefaults[variable] ?? "(none)"} → ${currentDefaults[variable] ?? "(none)"}`,
      });
    }
  }
  return findings;
}
