#!/usr/bin/env node
/**
 * emit-ruleset-package.mjs — built-in durable-parts package emitter
 * (REQ-563, REQ-671). [entry point]
 *
 * Emits, gates, and installs a ruleset package from a durable parts directory
 * (`index.json`, `model.json`, `tools.json`, `resources.json`, `prompts.json`,
 * and `ruleset.json`). `--staged` is pure: it writes the package files into
 * `--out` and leaves the gate loop and backups to `runRebuildWithGates`.
 * Direct invocation writes into a staging directory, runs the three package
 * gates, removes failed output, then backs up and swaps the result into
 * `--out`, printing a success line beginning `OK`. `--dry-run --json` computes
 * the content hash and counts without writing or gating.
 *
 * Exit codes: 0 = emitted/staged/dry-run/help, 1 = schema/input/gate failure,
 * 2 = unexpected error.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import {
  PACKAGE_FILES,
  backupInstallDir,
  buildTimestamp,
  readHostVersion,
  readPackageFormat,
  runPackageGates,
} from "./lib/ruleset-build-kit.mjs";
import { emitDurablePackage, RULESET_SOURCE_LICENSES } from "./lib/ruleset-package.mjs";

const USAGE = `usage: node scripts/emit-ruleset-package.mjs --parts <dir> [--slug <slug>] --out <dir> [--source <path>] [--staged] [--dry-run] [--json] [--no-backup] [--license <value>] [--help]

  --parts <dir>     Durable parts directory (index/model/tools/resources/prompts + ruleset.json)
  --slug <slug>     Package slug (default: the parts directory basename)
  --out <dir>       Output package directory
  --source <path>   Source Markdown file or directory forwarded to the model gate
  --staged          Pure: write package files into --out; skip gates and backups
  --dry-run         Validate and report content_hash/counts without writing
  --json            Machine-readable output
  --no-backup       Skip the backup of an existing --out on direct install
  --license <value> Override ruleset.json source_license (Appendix U value)
  --help            Show this message
`;

class InputError extends Error {}

function parseArgs(argv) {
  const valueFlags = new Set(["parts", "slug", "out", "license", "source"]);
  const boolFlags = new Set(["staged", "dry-run", "json", "no-backup", "help"]);
  const opts = { staged: false, dryRun: false, json: false, noBackup: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h") { opts.help = true; continue; }
    if (!arg.startsWith("--")) throw new InputError(`unknown argument '${arg}'`);
    const body = arg.slice(2);
    const eq = body.indexOf("=");
    const key = eq >= 0 ? body.slice(0, eq) : body;
    const inline = eq >= 0 ? body.slice(eq + 1) : undefined;
    if (valueFlags.has(key)) {
      let value = inline;
      if (value === undefined) {
        value = argv[i + 1];
        if (value === undefined || value.startsWith("--")) throw new InputError(`flag '--${key}' requires a value`);
        i++;
      }
      opts[key] = value;
    } else if (boolFlags.has(key)) {
      if (key === "dry-run") opts.dryRun = true;
      else if (key === "no-backup") opts.noBackup = true;
      else opts[key] = true;
    } else {
      throw new InputError(`unknown flag '--${key}'`);
    }
  }
  return opts;
}

function main(argv) {
  let opts;
  try {
    opts = parseArgs(argv);
  } catch (e) {
    console.error(`emit-ruleset-package: ${e.message}`);
    return 1;
  }
  if (opts.help) {
    console.log(USAGE);
    return 0;
  }
  if (!opts.parts) {
    console.error("emit-ruleset-package: --parts <dir> is required");
    return 1;
  }
  if (!opts.out) {
    console.error("emit-ruleset-package: --out <dir> is required");
    return 1;
  }
  if (opts.license !== undefined && !RULESET_SOURCE_LICENSES.includes(opts.license)) {
    console.error(`emit-ruleset-package: --license '${opts.license}': not an Appendix U license`);
    return 1;
  }
  const repoRoot = path.join(import.meta.dirname, "..");
  const partsDir = path.resolve(opts.parts);
  const outDir = path.resolve(opts.out);
  const slug = opts.slug ?? path.basename(partsDir);
  let hostVersion;
  let packageFormat;
  try {
    if (!fs.existsSync(partsDir)) throw new InputError(`parts directory not found: ${partsDir}`);
    hostVersion = readHostVersion(repoRoot);
    packageFormat = readPackageFormat(repoRoot);
  } catch (e) {
    console.error(`emit-ruleset-package: ${e.message}`);
    return 1;
  }

  const baseArgs = {
    partsDir, slug, hostVersion, packageFormat,
    license: opts.license, timestamp: buildTimestamp(),
  };

  if (opts.dryRun) {
    try {
      const result = emitDurablePackage({ ...baseArgs, outDir, dryRun: true });
      if (opts.json) {
        console.log(JSON.stringify({
          slug: result.slug,
          content_hash: result.content_hash,
          counts: result.counts,
          package_format: result.package_format,
          host_version: result.host_version,
        }));
      } else {
        console.log(`dry run — ${slug}`);
        console.log(`  content_hash:   ${result.content_hash}`);
        console.log(`  counts:         index=${result.counts.index} tools=${result.counts.tools} collections=${result.counts.collections}`);
      }
      return 0;
    } catch (e) {
      console.error(`emit-ruleset-package: ${e.message}`);
      return 1;
    }
  }

  if (opts.staged) {
    try {
      const result = emitDurablePackage({ ...baseArgs, outDir, dryRun: false });
      if (opts.json) {
        console.log(JSON.stringify({
          slug: result.slug,
          out: outDir,
          content_hash: result.content_hash,
          counts: result.counts,
          package_format: result.package_format,
          host_version: result.host_version,
          built_at: result.built_at,
          staged: true,
        }));
      } else {
        console.log(`Staged ${slug} into ${outDir}`);
      }
      return 0;
    } catch (e) {
      console.error(`emit-ruleset-package: ${e.message}`);
      return 1;
    }
  }

  // Direct invocation: emit into staging, gate, then back up and swap.
  const staging = `${outDir}.staging-${process.pid}`;
  fs.rmSync(staging, { recursive: true, force: true });
  let result;
  try {
    result = emitDurablePackage({ ...baseArgs, outDir: staging, dryRun: false });
  } catch (e) {
    fs.rmSync(staging, { recursive: true, force: true });
    console.error(`emit-ruleset-package: ${e.message}`);
    return 1;
  }
  const failures = runPackageGates(staging, repoRoot, {
    source: opts.source !== undefined ? path.resolve(opts.source) : undefined,
  });
  if (failures) {
    fs.rmSync(staging, { recursive: true, force: true });
    console.error(`\npackage gates failed (REQ-430, REQ-551, REQ-559, REQ-560) — ${slug} not finalized:\n${failures}`);
    return 1;
  }
  if (!opts.noBackup && fs.existsSync(outDir)) {
    const backup = backupInstallDir(outDir, undefined, slug);
    if (!opts.json) console.log(`  backup:         ${backup}`);
  }
  fs.cpSync(staging, outDir, { recursive: true });
  fs.rmSync(staging, { recursive: true, force: true });
  if (opts.json) {
    console.log(JSON.stringify({
      slug: result.slug,
      out: outDir,
      content_hash: result.content_hash,
      counts: result.counts,
      package_format: result.package_format,
      host_version: result.host_version,
      built_at: result.built_at,
    }));
  } else {
    console.log(`OK ${slug} — emitted ${PACKAGE_FILES.length} files to ${outDir}${result.manifest.converted_source ? " (+converted-source.md)" : ""}`);
  }
  return 0;
}

try {
  process.exit(main(process.argv.slice(2)));
} catch (e) {
  console.error(`emit-ruleset-package: ${e.message}`);
  process.exit(2);
}
