// ruleset-build-kit.mjs — shared helpers for the ruleset package emitters.
//
// Role: build tooling support (REQ-563). The per-slug emitters
// (scripts/ruleset-builds/<slug>/build-package.mjs) consume these helpers so the
// flag parsing, package-format/host-version reads, read-only description
// sanitize (REQ-552), backup, and the package-gate binding (REQ-430) live in one
// place. Emitters run `runPackageGates` over the emitted package and refuse to
// finalize on any reported defect (REQ-430).
//
// No filesystem side effects beyond those the exported functions name.

import * as fs from "node:fs";
import * as path from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import {
  ALL_PHASES as PACKAGE_ALL_PHASES,
  computeContentHash,
  computeCounts,
  sanitizeReadOnlyDescription as packageSanitizeReadOnlyDescription,
  surfaceFor as packageSurfaceFor,
} from "./ruleset-package.mjs";

export {
  normalizeTools,
  sanitizeReadOnlyDescription,
  surfaceFor,
  ALL_PHASES,
} from "./ruleset-package.mjs";

export const PACKAGE_FILES = [
  "manifest.json",
  "index.json",
  "model.json",
  "tools.json",
  "resources.json",
  "prompts.json",
];

export function readJson(p) {
  return JSON.parse(fs.readFileSync(p, "utf-8"));
}

// REQ-397/REQ-613 — the install directory a direct emitter run falls back to.
// Mirrors the server resolver's precedence; see the call site comment.
export function defaultDataDir(repoRoot) {
  const explicit = process.env.TTRPG_DATA_DIR?.trim();
  if (explicit) return path.resolve(explicit);
  const legacy = path.join(repoRoot, "holonovel", ".holonovel-state");
  try {
    if (fs.statSync(legacy).isDirectory()) return legacy;
  } catch {
    // No legacy directory: fall through to the per-OS location.
  }
  const home = process.env.HOME ?? process.env.USERPROFILE ?? ".";
  if (process.platform === "win32") {
    const base = process.env.LOCALAPPDATA?.trim() || process.env.APPDATA?.trim() || path.join(home, "AppData", "Local");
    return path.join(base, "holonovel");
  }
  if (process.platform === "darwin") return path.join(home, "Library", "Application Support", "holonovel");
  const xdg = process.env.XDG_DATA_HOME?.trim();
  return path.join(xdg || path.join(home, ".local", "share"), "holonovel");
}

// REQ-078a/§6.3 — derive the prompt inputs the host composes prompts from.
// `authored` carries ruleset-native facts the extraction model does not
// represent structurally (tagline, native personality construct names,
// narrative-tone samples); derived keys win for structural data, authored keys
// fill the open-ended fields. Absent inputs are omitted so the host falls back.
export function derivePromptInputs(model, index, { name, authored = {} } = {}) {
  const cc = model?.character_creation ?? {};
  const prompts = {};
  if (name || model?.name) prompts.display_name = name ?? model.name;
  if (authored.tagline) prompts.tagline = authored.tagline;

  const mechanic = model?.resolution?.core_mechanic;
  if (mechanic?.name) {
    prompts.core_mechanic = mechanic.description
      ? `${mechanic.name} (${mechanic.description})`
      : mechanic.name;
  }

  const sourcebooks = [...new Set((index ?? []).map((e) => e?.source_file).filter(Boolean))]
    .map((f) => f.replace(/^.*\//, "").replace(/\.md$/i, ""))
    .sort();
  if (sourcebooks.length > 0) prompts.sourcebooks = sourcebooks;

  const categories = [];
  const optionsFor = (step) => {
    const species = Object.keys(cc.species ?? {});
    const classes = Object.keys(cc.classes ?? {});
    switch (step) {
      case "name": return null;
      case "species": case "ancestry": case "race":
        return { label: "Species", options: species };
      case "class": case "classes":
        return { label: "Class", options: classes };
      case "ability_scores":
        return {
          label: "Ability scores",
          options: [...(cc.ability_names ?? []), ...Object.keys(cc.stat_methods ?? {})],
          meaning: "each method shows how to generate and assign the numbers.",
        };
      case "background":
        return { label: "Background", options: Object.keys(model?.backgrounds ?? {}) };
      case "skills":
        return { label: "Skills", options: Object.keys(cc.skills ?? model?.skills ?? {}) };
      case "equipment":
        return { label: "Starting equipment", options: Object.keys(cc.starting_equipment ?? classes) };
      default:
        return { label: step.replace(/[_-]/g, " "), options: Object.keys(cc[step] ?? {}) };
    }
  };
  for (const step of Array.isArray(cc.steps) ? cc.steps : []) {
    const entry = optionsFor(step);
    if (entry && entry.options.length > 0) categories.push(entry);
  }
  if (categories.length > 0) prompts.creation_categories = categories;

  if (Array.isArray(authored.personality_constructs) && authored.personality_constructs.length > 0) {
    prompts.personality_constructs = authored.personality_constructs;
  }
  if (authored.example_of_play) prompts.example_of_play = authored.example_of_play;
  if (Array.isArray(authored.narrative_tone) && authored.narrative_tone.length > 0) {
    prompts.narrative_tone = authored.narrative_tone;
  }

  // Optional deterministic fallback: the first indexed example-of-play passage
  // supplies a tone excerpt when the build input does not author one.
  if (!prompts.example_of_play) {
    const entry = (index ?? []).find((e) => typeof e?.content === "string" && /example of play/i.test(e.content));
    if (entry) prompts.example_of_play = entry.content.trim().slice(0, 400);
  }

  return prompts;
}

export function readHostVersion(repoRoot) {
  return readJson(path.join(repoRoot, "package.json")).version;
}

export function readPackageFormat(repoRoot) {
  const gen = path.join(repoRoot, "holonovel", "src", "generated", "contract-fingerprints.ts");
  const src = fs.readFileSync(gen, "utf-8");
  const m = src.match(/export const PACKAGE_FORMAT = "([0-9a-f]+)";/);
  if (!m) throw new Error(`PACKAGE_FORMAT not found in ${gen}`);
  return m[1];
}

// The shared sanitize/surface helpers live in ruleset-package.mjs and are
// re-exported above so every emitter imports one definition.
const ALL_PHASES = PACKAGE_ALL_PHASES;
const sanitizeReadOnlyDescription = packageSanitizeReadOnlyDescription;
const surfaceFor = packageSurfaceFor;

// REQ-561 — a fixed build timestamp makes re-emission byte-deterministic. The
// override is honored for the determinism gate; production emission defaults to
// the wall clock.
export function buildTimestamp() {
  return process.env.HOLONOVEL_BUILD_TIMESTAMP ?? new Date().toISOString();
}

// Generic emitter flag parser. `spec` maps a flag name (without --) to an
// option key; boolean flags have null values. Always supports --help.
export function parseBuildArgs(argv, spec = {}) {
  const opts = { help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-h" || a === "--help") { opts.help = true; continue; }
    const key = a.replace(/^--/, "");
    if (!(key in spec)) throw new Error(`unknown flag '${a}'`);
    const dest = spec[key];
    opts[dest] = true;
    const next = argv[i + 1];
    if (next !== undefined && !next.startsWith("--")) { opts[dest] = next; i++; }
  }
  return opts;
}

export function backupInstallDir(outDir, installDir, slug) {
  const parent = installDir && outDir.startsWith(installDir + path.sep) ? path.dirname(installDir) : path.dirname(outDir);
  const backup = path.join(parent, `rulesets-backup-${slug}-${Date.now()}`);
  fs.cpSync(outDir, backup, { recursive: true });
  return backup;
}

// REQ-563 — the emitter runs the ruleset-package gates over the emitted package
// and refuses to finalize on any defect: REQ-430 (tool schemas), REQ-559
// (model shape) and REQ-560 (ruleset-free replay). Returns the combined output;
// callers treat a non-null message as a refusal.
export function runPackageGates(dir, repoRoot, opts = {}) {
  const source = opts.source ?? (fs.existsSync(path.join(dir, "converted-source.md"))
    ? path.join(dir, "converted-source.md")
    : null);
  const modelArgs = source ? [dir, "--source", source] : [dir];
  const gates = [
    ["scripts/check-ruleset-package.ts", [dir]],
    ["scripts/check-ruleset-model.ts", modelArgs],
    ["holonovel/scripts/test-ruleset-nonovel.ts", ["--package", dir]],
  ];
  const failures = [];
  for (const [gate, args] of gates) {
    const r = spawnSync("npx", ["tsx", path.join(repoRoot, gate), ...args], { cwd: repoRoot, encoding: "utf-8" });
    const out = `${r.stdout ?? ""}${r.stderr ?? ""}`;
    if (r.status !== 0) failures.push(`${path.basename(gate)}:\n${out.trim()}`);
  }
  return failures.length > 0 ? failures.join("\n") : null;
}

export function writePackageFiles(outDir, files) {
  fs.mkdirSync(outDir, { recursive: true });
  for (const f of PACKAGE_FILES) {
    fs.writeFileSync(path.join(outDir, f), JSON.stringify(files[f], null, 2) + "\n");
  }
}

// REQ-563 — re-emit a package from a committed durable baseline (or a
// `--baseline <dir>` override) with sanitized read-only descriptions, then run
// the package gates and refuse to finalize on any defect. Returns an exit code
// (0 = written or dry-run, 1 = gate refusal / failure). Thin per-slug recipes
// call this so the emitter logic lives in one place.
//
// `defaultBaselineDir` names a committed package directory (five parts) used
// when neither `--baseline` nor `<scriptDir>/baseline.json` exists, so a fresh
// clone emits without an installed package.
export function emitFromBaseline({ slug, name, repoRoot, scriptDir, argv, defaultBaselineDir }) {
  const opts = parseBuildArgs(argv, {
    baseline: "baselineDir", out: "out", "dry-run": "dryRun", "no-backup": "noBackup", json: "json",
    staged: "staged", source: "source",
  });
  if (opts.help) {
    console.log(`usage: node scripts/ruleset-builds/${slug}/build-package.mjs [--baseline <dir>] [--out <dir>] [--source <path>] [--dry-run] [--staged] [--no-backup] [--json]`);
    return 0;
  }
  // REQ-397 — do not invent an in-tree state directory. Same precedence as the
  // server resolver (REQ-613): TTRPG_DATA_DIR, an existing legacy directory,
  // then the per-OS user-data location. This module is plain ESM, so it cannot
  // import the TypeScript resolver; keep the two in step (test:data-dir pins the
  // TypeScript side, and this default is only used by a direct emitter run).
  const installDir = process.env.TTRPG_RULESET_DIRS ?? path.join(defaultDataDir(repoRoot), "rulesets");
  const outDir = path.resolve(opts.out ?? path.join(installDir, slug));

  const readParts = (dir) => ({
    index: readJson(path.join(dir, "index.json")),
    model: readJson(path.join(dir, "model.json")),
    tools: readJson(path.join(dir, "tools.json")),
    resources: readJson(path.join(dir, "resources.json")),
    prompts: readJson(path.join(dir, "prompts.json")),
  });

  let base;
  if (opts.baselineDir) {
    base = { name, counts: {}, ...readParts(opts.baselineDir) };
  } else if (defaultBaselineDir) {
    base = { name, counts: {}, ...readParts(defaultBaselineDir) };
  } else {
    base = readJson(path.join(scriptDir, "baseline.json"));
  }

  const tools = base.tools.map((t) => ({
    ...t, ...surfaceFor(t), description: sanitizeReadOnlyDescription(t.description),
  }));
  const packageFormat = readPackageFormat(repoRoot);
  const hostVersion = readHostVersion(repoRoot);
  const contentHash = computeContentHash(base.index, base.model, tools, base.resources, base.prompts);
  const counts = computeCounts(base.index, tools, base.model);
  const manifest = {
    slug,
    name: base.name ?? name,
    host_version: hostVersion,
    content_hash: contentHash,
    built_at: buildTimestamp(),
    counts: base.counts ?? {},
    package_format: packageFormat,
  };

  const baselineLabel = opts.baselineDir ?? defaultBaselineDir ?? path.join(scriptDir, "baseline.json");
  if (opts.json) {
    console.log(JSON.stringify({
      slug, out: outDir, baseline: baselineLabel, host_version: hostVersion,
      package_format: packageFormat, content_hash: contentHash, built_at: manifest.built_at,
      counts, dry_run: Boolean(opts.dryRun), staged: Boolean(opts.staged),
    }));
  } else {
    console.log(`build-package — ${slug}`);
    console.log(`  baseline:       ${baselineLabel}`);
    console.log(`  output:         ${outDir}`);
    console.log(`  host_version:   ${hostVersion}`);
    console.log(`  package_format: ${packageFormat}`);
    console.log(`  content_hash:   ${contentHash}`);
    if (opts.staged) {
      console.log(`  counts:         index=${counts.index} tools=${counts.tools} collections=${counts.collections}`);
    }
  }

  if (opts.dryRun) {
    if (!opts.json) console.log("\nDry run — no files written.");
    return 0;
  }

  const files = {
    "manifest.json": manifest,
    "index.json": base.index,
    "model.json": base.model,
    "tools.json": tools,
    "resources.json": base.resources,
    "prompts.json": base.prompts,
  };

  // REQ-563/REQ-671 — --staged is pure: write straight into --out and leave
  // the gate loop and backups to runRebuildWithGates.
  if (opts.staged) {
    writePackageFiles(outDir, files);
    if (!opts.json) console.log(`\nStaged ${PACKAGE_FILES.length} files to ${outDir}`);
    return 0;
  }

  // Gate before install: emit into a staging directory, run the package gates,
  // and only then back up and copy over the target. A gate refusal leaves the
  // installed package untouched.
  const staging = `${outDir}.staging-${process.pid}`;
  writePackageFiles(staging, files);
  const failures = runPackageGates(staging, repoRoot, { source: typeof opts.source === "string" ? opts.source : undefined });
  if (failures) {
    fs.rmSync(staging, { recursive: true, force: true });
    console.error(`\npackage gates failed (REQ-430) — ${slug} not finalized:\n${failures}`);
    return 1;
  }
  if (!opts.noBackup && fs.existsSync(outDir)) {
    const backup = backupInstallDir(outDir, installDir, slug);
    if (!opts.json) console.log(`  backup:         ${backup}`);
  }
  fs.cpSync(staging, outDir, { recursive: true });
  fs.rmSync(staging, { recursive: true, force: true });
  if (!opts.json) console.log(`\nWrote ${PACKAGE_FILES.length} files to ${outDir}`);
  return 0;
}

// REQ-563 — the shared emitter entry point. A per-slug `build-package.mjs` is a
// header plus one call to this function, so `--help`, `--check`, the pinned
// build timestamp, and the exit-code contract (0 = emitted/current, 1 = gate
// refusal or drift, 2 = fatal) live in one place rather than a copy per slug.
export function runEmitterCli({ slug, name, repoRoot, baselineDir, builtAt, argv = process.argv.slice(2) }) {
  const usage = `usage: node scripts/ruleset-builds/${slug}/build-package.mjs [--out <dir>] [--baseline <dir>] [--dry-run] [--json] [--no-backup] [--check]`;
  if (argv.includes("--help") || argv.includes("-h")) {
    console.log(usage);
    console.log("  --check  Emit to a temp dir and compare the six files with the committed package.");
    return 0;
  }

  const check = argv.includes("--check");
  const passthrough = argv.filter((a) => a !== "--check");
  const scriptDir = path.join(repoRoot, "scripts", "ruleset-builds", slug);
  const emit = (args) => {
    process.env.HOLONOVEL_BUILD_TIMESTAMP ??= builtAt;
    return emitFromBaseline({
      slug,
      name,
      repoRoot,
      scriptDir,
      argv: args,
      defaultBaselineDir: baselineDir,
    });
  };

  if (!check) {
    try {
      return emit(passthrough);
    } catch (e) {
      console.error(`build-package (${slug}): ${e.message}`);
      return 2;
    }
  }

  // ── --check: freshness comparison (REQ-563) ──────────────────────────────
  const scratch = fs.mkdtempSync(path.join(tmpdir(), `holonovel-${slug}-check-`));
  let status = 0;
  try {
    const rc = emit([...passthrough, "--out", scratch, "--no-backup"]);
    if (rc !== 0) {
      console.error("check-fixture-emitter: emission failed, cannot compare");
      status = 1;
    } else {
      const drifted = PACKAGE_FILES.filter((file) => {
        try {
          return fs.readFileSync(path.join(scratch, file), "utf-8") !== fs.readFileSync(path.join(baselineDir, file), "utf-8");
        } catch {
          // A missing committed file is drift, not a crash.
          return true;
        }
      });
      if (drifted.length > 0) {
        console.error(`check-fixture-emitter: committed package is stale: ${drifted.join(", ")}`);
        console.error(
          `Fix: node scripts/ruleset-builds/${slug}/build-package.mjs ` +
            `--out ${path.relative(repoRoot, baselineDir)} --no-backup`,
        );
        status = 1;
      } else {
        console.log(`PASS: ${slug} package is current (${PACKAGE_FILES.length} files)`);
      }
    }
  } catch (e) {
    console.error(`check-fixture-emitter: ${e.message}`);
    status = 2;
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
  return status;
}
