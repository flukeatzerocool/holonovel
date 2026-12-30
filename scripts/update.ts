#!/usr/bin/env npx tsx
/**
 * update.ts — Unified Update entry point (REQ-395c, REQ-556). [entry point]
 *
 * Reconciles every tier to the host's current fingerprints in one command:
 * stale installed ruleset packages are rebuilt through their recorded emitter
 * (REQ-563/REQ-564) and stale persisted artifacts are migrated (REQ-424).
 * A slug whose emitter or source cannot be resolved is recorded deferred with
 * its reason; the run never reports a tier complete without an outcome.
 *
 * The default invocation is a side-effect-free dry run. `--apply` writes.
 * Exit codes: 0 = every tier updated/current/deferred, 1 = usage error,
 * 2 = fatal unexpected error.
 *
 * REQ-395c, REQ-421, REQ-424, REQ-556, REQ-557, REQ-563, REQ-564, REQ-579.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, appendFileSync } from "node:fs";
import { join } from "node:path";
import { handleHelp, parseFlag, rejectUnknown } from "./lib/args.js";
import { readAndCompute } from "./lib/contract-fingerprint.js";
import {
  loadRegistry, saveRegistry, installedManifests, resolveEmitter, runRebuildWithGates, baseEmissionState,
  isSupplementEntry, repairRegistryEntry,
} from "./lib/ruleset-registry.js";
import { validateToolSchema, validatePackageGroupBalance } from "../holonovel/src/rulesets.js";
import { readWebSnapshot } from "./lib/convert-web.js";
import { locateStateDir } from "../holonovel/src/core/data-dir.js";

const USAGE = `Usage: npx tsx scripts/update.ts [--apply] [--json] [--packages-only] [--data-only] [--record] [--help]

  --apply           Write changes. Default is a side-effect-free dry run.
  --json            Machine-readable outcome on stdout.
  --packages-only   Reconcile ruleset packages only.
  --data-only       Migrate persisted user data only.
  --record          Append the per-tier outcome to <state>/update-outcome.md (with --apply).
  --help            Show this message.
`;

const KNOWN = new Set(["--apply", "--json", "--packages-only", "--data-only", "--record", "--help", "-h"]);
const argv = process.argv.slice(2);
handleHelp(argv, USAGE);
rejectUnknown(argv, KNOWN, USAGE);

const apply = parseFlag(argv, "--apply");
const json = parseFlag(argv, "--json");
const packagesOnly = parseFlag(argv, "--packages-only");
const dataOnly = parseFlag(argv, "--data-only");
const record = parseFlag(argv, "--record");

const root = join(import.meta.dirname, "..");
// REQ-397 — the resolved state location, shared with the server; never a
// hardcoded in-tree directory.
const dataDir = locateStateDir(join(root, "holonovel")).dir;
const installDir = process.env.TTRPG_RULESET_DIRS ?? join(dataDir, "rulesets");

interface TierOutcome {
  tier: "package" | "data";
  name: string;
  outcome: "current" | "updated" | "deferred" | "planned";
  reason?: string;
}

// REQ-430 — the same load-time predicate the host uses for
// `spec_health.ruleset_package_alerts`.
function toolQualityDefects(slug: string): number {
  try {
    const tools = JSON.parse(readFileSync(join(installDir, slug, "tools.json"), "utf-8"));
    if (!Array.isArray(tools)) return 0;
    return tools.filter((t: any) => validateToolSchema(t, slug).length > 0).length
      + validatePackageGroupBalance(tools).length;
  } catch {
    // Unreadable tools.json is surfaced by the host, not counted as a defect.
    return 0;
  }
}

function staleReason(slug: string, pkg: { package_format?: string; missing_surface: boolean }, current: string): string | null {
  if (pkg.package_format !== current) return pkg.package_format ? "fingerprint mismatch" : "no package-format fingerprint";
  if (pkg.missing_surface) return "missing surface declaration";
  if (toolQualityDefects(slug) > 0) return "tool-quality defects";
  return null;
}

// REQ-676 — a stale web-source package is only rebuilt when its pinned
// snapshot still matches the recorded snapshot hash; an unavailable or
// mismatched snapshot defers rather than rebuilding from drifted provenance.
function webSnapshotMismatch(entry: { web_snapshot?: string; snapshot_sha256?: string } | undefined): string | null {
  if (!entry || (!entry.web_snapshot && !entry.snapshot_sha256)) return null;
  if (!entry.web_snapshot) return "web snapshot mismatch — no recorded snapshot path";
  if (!existsSync(join(entry.web_snapshot, "web-snapshot.json"))) {
    return `web snapshot mismatch — '${entry.web_snapshot}' has no web-snapshot.json`;
  }
  try {
    const current = readWebSnapshot(entry.web_snapshot).snapshot.snapshot_sha256;
    if (entry.snapshot_sha256 && current !== entry.snapshot_sha256) {
      return `web snapshot mismatch (recorded ${entry.snapshot_sha256.slice(0, 12)}… ≠ current ${current.slice(0, 12)}…)`;
    }
  } catch (error) {
    return `web snapshot mismatch — ${(error as Error).message}`;
  }
  return null;
}

function run(cmd: string, args: string[], env: Record<string, string> = {}): { status: number; out: string } {
  const r = spawnSync(cmd, args, { cwd: root, encoding: "utf-8", env: { ...process.env, ...env } });
  return { status: r.status ?? -1, out: `${r.stdout ?? ""}${r.stderr ?? ""}` };
}

function main(): number {
  const current = readAndCompute().packageFormat;
  const registry = loadRegistry(dataDir);
  const packages = installedManifests(installDir);
  const outcomes: TierOutcome[] = [];

  // ── Package tier ────────────────────────────────────────────────────
  // REQ-557/REQ-671 — one pass over the union of installed packages and
  // registry supplement entries: rebuild stale packages, defer missing bases
  // and every drift state by name, and repair registry shapes on --apply.
  if (!dataOnly) {
    const pkgBySlug = new Map(packages.map((p) => [p.slug, p]));
    const slugs = packages.map((p) => p.slug);
    for (const slug of Object.keys(registry)) {
      if (isSupplementEntry(registry[slug]) && !pkgBySlug.has(slug)) slugs.push(slug);
    }
    const stamp = new Date().toISOString();
    for (const slug of slugs) {
      const pkg = pkgBySlug.get(slug);
      const entry = registry[slug];
      const supplement = isSupplementEntry(entry);
      if (!pkg) {
        outcomes.push({
          tier: "package", name: slug, outcome: "deferred",
          reason: `supplement missing installed base — install ${slug} first`,
        });
        continue;
      }
      const reason = staleReason(slug, pkg, current);
      if (!reason) {
        outcomes.push({ tier: "package", name: slug, outcome: "current" });
      } else {
        const mismatch = webSnapshotMismatch(entry);
        if (mismatch) {
          outcomes.push({ tier: "package", name: slug, outcome: "deferred", reason: mismatch });
        } else {
          const resolved = resolveEmitter(root, installDir, slug, entry);
          if (!resolved) {
            outcomes.push({ tier: "package", name: slug, outcome: "deferred", reason: "no recorded emitter or source" });
          } else if (!apply) {
            outcomes.push({ tier: "package", name: slug, outcome: "planned", reason: `${resolved.emitter} ${resolved.args.join(" ")}` });
          } else {
            const result = runRebuildWithGates({
              root, installDir, slug, emitter: resolved.emitter, args: resolved.args,
              record: {
                dataDir,
                recipe: entry?.sources ?? (entry?.source ? [{ path: entry.source, role: "new" }] : []),
                packageFormat: current,
              },
            });
            if (result.ok) {
              // REQ-676 — keep the derived annotation hash in step with a rebuild.
              const nextEntry: typeof registry[string] = {
                ...(registry[slug] ?? { source: "" }),
                package_format: current,
                built_at: new Date().toISOString(),
              };
              const annotationDir = entry?.annotation_dir ?? entry?.web_snapshot;
              if (annotationDir && existsSync(join(annotationDir, "annotation_manifest.json"))) {
                try {
                  const manifest = JSON.parse(readFileSync(join(annotationDir, "annotation_manifest.json"), "utf-8"));
                  if (typeof manifest.freshness_sha256 === "string") {
                    nextEntry.annotation_freshness_sha256 = manifest.freshness_sha256;
                  }
                } catch {
                  // Missing annotation manifest is a provenance gap, not a rebuild failure.
                }
              }
              registry[slug] = nextEntry;
              outcomes.push({ tier: "package", name: slug, outcome: "updated" });
            } else {
              outcomes.push({ tier: "package", name: slug, outcome: "deferred", reason: result.reason ?? "emitter failed" });
            }
          }
        }
      }
      if (supplement) {
        const base = baseEmissionState(root, installDir, slug, entry);
        if (base.state === "changed") {
          outcomes.push({
            tier: "package", name: slug, outcome: "deferred",
            reason: `supplement base changed (stale base hash: ${base.recorded?.slice(0, 12)}… → ${base.current?.slice(0, 12)}…); re-run build-ruleset ${slug}+=<path>`,
          });
        } else if (base.state === "unavailable") {
          outcomes.push({
            tier: "package", name: slug, outcome: "deferred",
            reason: `supplement base hash unavailable: ${base.reason}`,
          });
        } else if (base.state === "no-hash") {
          outcomes.push({
            tier: "package", name: slug, outcome: "deferred",
            reason: `supplement base hash no-hash: ${base.reason}`,
          });
        } else if (base.state === "none") {
          outcomes.push({
            tier: "package", name: slug, outcome: "deferred",
            reason: `supplement base hash none — no recorded base content hash; re-run build-ruleset ${slug}+=<path>`,
          });
        }
      }
      if (apply) {
        registry[slug] = repairRegistryEntry(registry[slug], current, stamp, pkg.package_format);
      }
    }
    if (apply) saveRegistry(dataDir, registry);
  }

  // ── Data tier ───────────────────────────────────────────────────────
  let dataOutput = "";
  if (!packagesOnly) {
    const args = [join(root, "scripts", "migrate-user-data.ts"), ...(apply ? ["--apply"] : [])];
    const r = run("npx", ["tsx", ...args], { TTRPG_DATA_DIR: dataDir });
    dataOutput = r.out;
    if (r.status === 0) {
      outcomes.push({ tier: "data", name: "persisted artifacts", outcome: apply ? "updated" : "planned" });
    } else {
      outcomes.push({ tier: "data", name: "persisted artifacts", outcome: "deferred", reason: `migrate-user-data exited ${r.status}: ${r.out.trim().slice(-200)}` });
    }
  }

  // ── Report ──────────────────────────────────────────────────────────
  const notices = dataOutput
    .split("\n")
    .filter((line) => /\[WARNING\]|Checkpoint offered|No file was written|Insufficient disk space|free-space preflight/.test(line));
  if (json) {
    console.log(JSON.stringify({ applied: apply, package_format: current, outcomes }, null, 2));
  } else {
    console.log(`update — ${apply ? "APPLY" : "dry run"} (package-format ${current.slice(0, 12)}…)`);
    console.log(`Install directory: ${installDir}`);
    console.log("");
    for (const notice of notices) console.log(`  ${notice.trim()}`);
    if (notices.length > 0) console.log("");
    for (const o of outcomes) {
      const suffix = o.reason ? ` — ${o.reason}` : "";
      console.log(`  ${o.tier.padEnd(7)} ${o.name}: ${o.outcome}${suffix}`);
    }
    console.log("");
    const blockers = outcomes.filter((o) => o.outcome === "deferred");
    if (blockers.length === 0) console.log("Every tier is current or updated.");
    else console.log(`${blockers.length} tier(s) deferred — see reasons above.`);
    if (!apply) console.log("Dry run: no files written. Re-run with --apply.");
  }

  if (record && apply) {
    const stamp = new Date().toISOString();
    const lines = outcomes.map((o) =>
      `- ${o.tier}: ${o.name} — ${o.outcome}${o.reason ? ` (${o.reason})` : ""}`);
    appendFileSync(join(dataDir, "update-outcome.md"), `\n## Update outcome — ${stamp}\n\n${lines.join("\n")}\n`);
  }

  return 0;
}

try {
  process.exit(main());
} catch (e: any) {
  console.error(`update: ${e.message}`);
  process.exit(2);
}
