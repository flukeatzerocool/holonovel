#!/usr/bin/env npx tsx
/**
 * benchmark-session.ts — per-turn in-session instrumentation benchmark. [informational; gate with --strict]
 *
 * Boots ONE Holonovel server against the local project tree with a temporary
 * data directory and measures every turn in one persistent MCP session. The
 * default mode resumes the bundled Novel and derives its escape route;
 * `--scenario-file` instead runs a declarative setup/turns/win script for
 * novels with their own resolution conditions. `--novel-file` and
 * `--ruleset-dir` copy external saves/packages into the temp data directory so
 * source content is never modified or committed. Per turn it records:
 * latency, result envelope, persisted state effects, the audit entries
 * appended (parsed from `audit://novel`), which engine lanes fired or stayed
 * idle, and correctness anomalies (bad envelope, missing/unexpected audit,
 * broken audit hash chain, missing persistence, read-only mutation, missing
 * expected effect). Ends with a resolution predicate (or escape goal) and a
 * `manage_diagnostics verify` check.
 *
 * Usage: npx tsx holonovel/scripts/benchmark-session.ts [options]
 *   --server-dir <dir>  Holonovel project tree under test (default: this repo's holonovel/)
 *   --novel <slug>      Bundled Novel slug to resume (default: torre-nosferatu)
 *   --seed <n>          Server seed (default: 1)
 *   --json              Emit the machine-readable report only
 *   --out <path>        Write the JSON report to <path>
 *   --strict            Exit 1 when any correctness anomaly is found
 *   -h, --help          Show this message.
 *
 * Exit codes: 0 = report emitted, 1 = usage/state failure or --strict anomaly,
 * 2 = fatal runtime error.
 *
 * REQ citations: none — informational benchmark, not wired into a gate.
 */
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { arch, cpus, platform } from "node:os";
import { basename, join, resolve } from "node:path";
import { performance } from "node:perf_hooks";
import { handleHelp, parseFlag, parseValueFlag, rejectUnknown } from "../../scripts/lib/args.js";
import { MUTATING_READ_ACTIONS } from "../src/core/badge-gate.js";
import { installHarnessGuard, harnessComplete } from "./lib/harness-guard.js";
import { bootServer, type McpClient } from "./lib/mcp-client.js";
import { gitDirty, gitSha, specContentHash } from "./lib/eval-provenance.js";
import { buildWorldModel, deriveScript, findWinningPath, loadNovel } from "./lib/playability-model.js";
import { classifyResult } from "./lib/playtest-lib.js";
import { mkTempRoot } from "./lib/temp.js";
import {
  actionKey,
  analyzeTurn,
  evaluateWin,
  extractFeatures,
  parseAuditLog,
  parseScenarioFile,
  summarizeLanes,
  summarizeLatency,
  verifyAuditChain,
  type AnalyzeInput,
  type MutationClass,
  type ScenarioFile,
  type TurnRecord,
  type WinResult,
} from "./lib/session-benchmark.js";

installHarnessGuard();

const HOME = join(import.meta.dirname, "..");
const REPO_ROOT = join(import.meta.dirname, "..", "..");
const DEFAULT_SERVER_DIR = HOME;
const DEFAULT_SLUG = "torre-nosferatu";

const USAGE = `Usage: npx tsx holonovel/scripts/benchmark-session.ts [options]

  --server-dir <dir>    Holonovel project tree under test (default: ${DEFAULT_SERVER_DIR})
  --novel <slug>        Novel slug to resume (default: ${DEFAULT_SLUG}, or the loaded file's slug)
  --novel-file <path>   External Novel save to copy into a temp data dir (read-only at source)
  --ruleset-dir <path>  Ruleset package directory to copy into the temp data dir
  --scenario-file <path> Declarative scenario: setup steps, turns, and win predicate
  --seed <n>            Server seed (default: 1)
  --json                Emit the machine-readable report only
  --out <path>          Write the JSON report to <path>
  --strict              Exit 1 when any correctness anomaly is found
  -h, --help            Show this message.

Without --scenario-file the benchmark derives an escape-route walk from the
Novel's room graph (the bundled Torre Nosferatu baseline). With one, it runs
the scenario's turns and checks its declared resolution predicate.

Exit codes: 0 = report emitted, 1 = usage/state failure or --strict anomaly,
2 = fatal runtime error.`;

interface RegistryAction {
  mutation_class?: string;
}
interface SurfaceRegistry {
  actions?: Record<string, RegistryAction>;
}

interface Snapshot {
  parsed: any;
  rawSha: string;
  bytes: number;
  features: ReturnType<typeof extractFeatures>;
}

interface ReportAnomaly {
  turn: number | null;
  kind: "setup" | "game" | "verification" | "run";
  code: string;
  detail: string;
}

interface Options {
  serverDir: string;
  slug: string | null;
  seed: number;
  json: boolean;
  strict: boolean;
  out: string | null;
  novelFile: string | null;
  rulesetDir: string | null;
  scenarioFile: string | null;
}

function parseOptions(argv: string[]): Options {
  handleHelp(argv, USAGE);
  const valueFlags = new Set(["--server-dir", "--novel", "--seed", "--out", "--novel-file", "--ruleset-dir", "--scenario-file"]);
  rejectUnknown(argv, new Set([...valueFlags, "--json", "--strict", "--help", "-h"]), USAGE, valueFlags);
  const seedRaw = parseValueFlag(argv, "--seed") ?? "1";
  const seed = Number(seedRaw);
  if (!Number.isInteger(seed) || seed < 0) {
    process.stderr.write(`benchmark-session: --seed must be a non-negative integer, got '${seedRaw}'\n`);
    process.exit(1);
  }
  const serverDir = resolve(parseValueFlag(argv, "--server-dir") ?? DEFAULT_SERVER_DIR);
  if (!existsSync(join(serverDir, "src", "index.ts"))) {
    process.stderr.write(`benchmark-session: not a Holonovel project tree (missing src/index.ts): ${serverDir}\n`);
    process.exit(1);
  }
  const novel = parseValueFlag(argv, "--novel");
  if (novel !== null && !novel.trim()) {
    process.stderr.write("benchmark-session: --novel must be non-empty\n");
    process.exit(1);
  }
  const novelFile = parseValueFlag(argv, "--novel-file");
  if (novelFile !== null && !existsSync(novelFile)) {
    process.stderr.write(`benchmark-session: novel file not found: ${novelFile}\n`);
    process.exit(1);
  }
  const rulesetDir = parseValueFlag(argv, "--ruleset-dir");
  if (rulesetDir !== null && !existsSync(rulesetDir)) {
    process.stderr.write(`benchmark-session: ruleset directory not found: ${rulesetDir}\n`);
    process.exit(1);
  }
  const scenarioFile = parseValueFlag(argv, "--scenario-file");
  if (scenarioFile !== null && !existsSync(scenarioFile)) {
    process.stderr.write(`benchmark-session: scenario file not found: ${scenarioFile}\n`);
    process.exit(1);
  }
  return {
    serverDir,
    slug: novel,
    seed,
    json: parseFlag(argv, "--json"),
    strict: parseFlag(argv, "--strict"),
    out: parseValueFlag(argv, "--out"),
    novelFile,
    rulesetDir,
    scenarioFile,
  };
}

function sha256(bytes: Buffer | string): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function snapshot(dataDir: string, slug: string): Snapshot {
  const dir = join(dataDir, "novels");
  const files = readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
  for (const file of files) {
    const raw = readFileSync(join(dir, file));
    let parsed: any;
    try {
      parsed = JSON.parse(raw.toString("utf-8"));
    } catch {
      continue; // A partial or non-JSON file is not the active Novel; keep scanning.
    }
    if (parsed?.slug === slug || parsed?.name === slug) {
      return { parsed, rawSha: sha256(raw), bytes: raw.length, features: extractFeatures(parsed) };
    }
  }
  throw new Error(`Novel '${slug}' is not persisted under ${dir}`);
}

function mutationClassFor(
  registry: SurfaceRegistry,
  catalogAnnotations: Map<string, Record<string, boolean> | undefined>,
  tool: string,
  args: Record<string, unknown>,
): MutationClass {
  const key = actionKey(tool, args);
  const decl = registry.actions?.[key];
  if (decl) {
    if (decl.mutation_class === "read" && !MUTATING_READ_ACTIONS.has(key)) return "read";
    return "write";
  }
  const readOnly = catalogAnnotations.get(tool)?.readOnlyHint;
  if (readOnly === true) return "read";
  if (readOnly === false) return "write";
  return "unknown";
}

function requireOk(label: string, result: { text: string; isError: boolean }): void {
  const cls = classifyResult(result.text, result.isError);
  if (cls.error_class !== "ok" || cls.prefix !== "[OK]") {
    throw new Error(`setup step '${label}' failed: ${cls.prefix} ${result.text.slice(0, 200)}`);
  }
}

function displayLine(record: TurnRecord): string {
  const tag = record.kind === "verification" ? "verify" : `t${String(record.turn).padStart(2, "0")}`;
  const markers = record.markers.length > 0 ? record.markers.join(",") : "-";
  const status = record.anomalies.length === 0 ? "clean" : `ANOMALY(${record.anomalies.map((a) => a.code).join(",")})`;
  return `${tag} ${record.label} ${record.prefix} ${record.ms}ms | fired=${record.fired.join(",")} | idle=${record.idle.join(",")} | markers=${markers} | ${status}`;
}

function groupLatency(turns: TurnRecord[], keyOf: (t: TurnRecord) => string): Record<string, ReturnType<typeof summarizeLatency>> {
  const groups = new Map<string, number[]>();
  for (const turn of turns) {
    const key = keyOf(turn);
    const list = groups.get(key) ?? [];
    list.push(turn.ms);
    groups.set(key, list);
  }
  return Object.fromEntries([...groups.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([key, values]) => [key, summarizeLatency(values)]));
}

function commandVerb(record: TurnRecord): string {
  if (record.tool === "run_command" && typeof record.args.command === "string") {
    return record.args.command.trim().split(/\s+/)[0]?.toLowerCase() || "(empty)";
  }
  return record.action ?? record.tool;
}

async function main(): Promise<void> {
  const opts = parseOptions(process.argv.slice(2));
  let scenario: ScenarioFile | null = null;
  if (opts.scenarioFile) {
    try {
      scenario = parseScenarioFile(JSON.parse(readFileSync(opts.scenarioFile, "utf-8")));
    } catch (error) {
      process.stderr.write(`benchmark-session: invalid scenario file: ${error instanceof Error ? error.message : String(error)}\n`);
      process.exit(1);
    }
  }
  const registryPath = join(opts.serverDir, "tool-surface-registry.json");
  if (!existsSync(registryPath)) {
    throw new Error(`surface registry not found: ${registryPath}`);
  }
  const registry = JSON.parse(readFileSync(registryPath, "utf-8")) as SurfaceRegistry;
  const specPath = existsSync(join(REPO_ROOT, "holonovel.md"))
    ? join(REPO_ROOT, "holonovel.md")
    : join(opts.serverDir, "holonovel.md");

  const dataDir = mkTempRoot("holonovel-session-benchmark-");
  let client: McpClient | null = null;
  let setupAnomalies: ReportAnomaly[] = [];
  const turns: TurnRecord[] = [];
  let verification: TurnRecord | null = null;
  let catalog: string[] = [];
  let catalogAnnotations = new Map<string, Record<string, boolean> | undefined>();
  let goalRooms: string[] = [];
  let finalRoom: string | null = null;
  let finalNovel: any = null;
  let verifyClean = false;
  let excludedProbeSteps = 0;
  let baselineAuditEntries = 0;
  let chainOk = true;
  let scenarioName = "";
  let novelName = "";
  let slug = opts.slug ?? scenario?.slug ?? DEFAULT_SLUG;
  const setupActions: string[] = [];
  let lastAuditHash = "00000000";

  try {
    if (opts.novelFile) {
      const raw = readFileSync(opts.novelFile, "utf-8");
      let parsedFile: any;
      try {
        parsedFile = JSON.parse(raw);
      } catch {
        throw new Error(`novel file is not valid JSON: ${opts.novelFile}`);
      }
      const fileSlug =
        typeof parsedFile?.slug === "string" && parsedFile.slug.trim()
          ? parsedFile.slug.trim()
          : typeof parsedFile?.name === "string" && parsedFile.name.trim()
            ? parsedFile.name.trim()
            : null;
      if (!fileSlug) throw new Error(`novel file has no slug or name: ${opts.novelFile}`);
      if (opts.slug !== null && opts.slug !== fileSlug) {
        throw new Error(`--novel '${opts.slug}' does not match the loaded file slug '${fileSlug}'`);
      }
      if (scenario?.slug && scenario.slug !== fileSlug) {
        throw new Error(`scenario slug '${scenario.slug}' does not match the loaded file slug '${fileSlug}'`);
      }
      slug = opts.slug ?? fileSlug;
      mkdirSync(join(dataDir, "novels"), { recursive: true });
      writeFileSync(join(dataDir, "novels", `${fileSlug}.json`), raw);
    }
    if (opts.rulesetDir) {
      mkdirSync(join(dataDir, "rulesets"), { recursive: true });
      cpSync(opts.rulesetDir, join(dataDir, "rulesets", basename(opts.rulesetDir)), { recursive: true });
    }

    client = await bootServer({ serverDir: opts.serverDir, dataDir, seed: opts.seed });

    const listed = await client.call("manage_novel", { action: "list" });
    const listedCls = classifyResult(listed.text, listed.isError);
    if (listedCls.error_class === "defect" || listed.isError || !listed.text.includes(slug)) {
      throw new Error(`setup step 'manage_novel list' did not list '${slug}': ${listed.text.slice(0, 200)}`);
    }
    requireOk("manage_novel resume", await client.call("manage_novel", { action: "resume", slug }));
    const afterResume = snapshot(dataDir, slug);
    // A freshly seeded starter Novel opens with a pending decision; drain it so
    // badge switching and state writes are legal. External saves rarely have one.
    if (afterResume.parsed?.pending_workflow) {
      requireOk("respond_decision", await client.call("respond_decision", { decision: "present_choices", option: "takestair" }));
    }
    requireOk("set_badge", await client.call("set_badge", { badge: "game_master" }));
    // Ruleset-scoped tools (e.g. mothership_roll_dice) appear only once a
    // ruleset-bound Novel is active; snapshot the surface after resume.
    const toolInfos = await client.listTools();
    catalog = toolInfos.map((tool) => tool.name).sort();
    catalogAnnotations = new Map(toolInfos.map((tool) => [tool.name, tool.annotations]));
    if (scenario) {
      for (let i = 0; i < (scenario.setup ?? []).length; i++) {
        const step = scenario.setup![i]!;
        const res = await client.call(step.tool, step.args);
        requireOk(`scenario setup ${i + 1} (${step.tool})`, res);
        setupActions.push(`${step.tool} ${JSON.stringify(step.args)}`);
      }
    }

    const baseline = snapshot(dataDir, slug);
    novelName = String(baseline.parsed.name ?? slug);
    let gameSteps: Array<{ tool: string; args: Record<string, unknown> }>;
    if (scenario) {
      scenarioName = scenario.name;
      gameSteps = scenario.turns.map((step) => ({ tool: step.tool, args: step.args }));
    } else {
      const model = buildWorldModel(loadNovel(baseline.parsed));
      const path = findWinningPath(model);
      if (!path) {
        throw new Error(`no winning room-route found for Novel '${slug}'; supply --scenario-file for a novel with a different resolution`);
      }
      const script = deriveScript(model, path, [], opts.seed);
      goalRooms = script.goalRooms.map((room) => room.toLowerCase());
      const finalLook = script.steps.findIndex((step) => step.tag === "final_look");
      const routeSteps = finalLook >= 0 ? script.steps.slice(0, finalLook + 1) : script.steps;
      excludedProbeSteps = script.steps.length - routeSteps.length;
      gameSteps = routeSteps.map((step) => ({ tool: step.tool, args: step.args as Record<string, unknown> }));
      scenarioName = `${novelName} derived winning route`;
    }

    const baselineAuditText = await client.readResource("audit://novel");
    const initialAuditRows = parseAuditLog(baselineAuditText);
    const baselineChain = verifyAuditChain(initialAuditRows, "00000000");
    baselineAuditEntries = initialAuditRows.length;
    lastAuditHash = baselineChain.lastHash;
    if (!baselineChain.ok) {
      chainOk = false;
      setupAnomalies = baselineChain.anomalies.map((detail) => ({ turn: null, kind: "setup" as const, code: "audit_chain_break", detail }));
    }
    let auditCount = initialAuditRows.length;
    let before = baseline;

    if (!opts.json) {
      process.stdout.write(`Session benchmark — ${novelName} (${gameSteps.length} game turns, seed ${opts.seed})\n`);
      process.stdout.write(`Scenario: ${scenarioName}${scenario ? " (scenario-file)" : " (winning-route)"}\n`);
      process.stdout.write(`Server: ${opts.serverDir}${opts.strict ? " (strict)" : ""}\n`);
    }

    for (let i = 0; i < gameSteps.length; i++) {
      const step = gameSteps[i]!;
      const args = step.args;
      const t0 = performance.now();
      const result = await client.call(step.tool, args);
      const ms = performance.now() - t0;
      const after = snapshot(dataDir, slug);
      const rows = parseAuditLog(await client.readResource("audit://novel"));
      const appended = rows.slice(auditCount);
      const chain = verifyAuditChain(appended, lastAuditHash);
      if (rows.length < auditCount) chain.anomalies.push(`audit log shrank from ${auditCount} to ${rows.length}`);
      lastAuditHash = chain.lastHash;
      auditCount = rows.length;
      if (!chain.ok) chainOk = false;
      const cls = classifyResult(result.text, result.isError);
      const input: AnalyzeInput = {
        kind: "game",
        turn: i + 1,
        tool: step.tool,
        args,
        ms,
        prefix: cls.prefix,
        errorClass: cls.error_class,
        mcpError: cls.mcp_error,
        before: before.features,
        after: after.features,
        persistedChanged: before.rawSha !== after.rawSha,
        auditEntries: appended,
        chainAnomalies: chain.anomalies,
        mutationClass: mutationClassFor(registry, catalogAnnotations, step.tool, args),
        room: after.features.activeRoom ?? after.features.sceneLocation,
        persistedBytes: after.bytes,
      };
      const record = analyzeTurn(input);
      turns.push(record);
      if (!opts.json) process.stdout.write(`${displayLine(record)}\n`);
      before = after;
    }

    // Post-game verification turn (read-only, measured separately, not a game turn).
    const verifyArgs = { action: "verify" };
    const vt0 = performance.now();
    const verifyResult = await client.call("manage_diagnostics", verifyArgs);
    const vms = performance.now() - vt0;
    const verifyAfter = snapshot(dataDir, slug);
    const verifyRows = parseAuditLog(await client.readResource("audit://novel"));
    const verifyAppended = verifyRows.slice(auditCount);
    const verifyChain = verifyAuditChain(verifyAppended, lastAuditHash);
    if (verifyRows.length < auditCount) verifyChain.anomalies.push(`audit log shrank from ${auditCount} to ${verifyRows.length}`);
    lastAuditHash = verifyChain.lastHash;
    auditCount = verifyRows.length;
    if (!verifyChain.ok) chainOk = false;
    const verifyCls = classifyResult(verifyResult.text, verifyResult.isError);
    verification = analyzeTurn({
      kind: "verification",
      turn: 0,
      tool: "manage_diagnostics",
      args: verifyArgs,
      ms: vms,
      prefix: verifyCls.prefix,
      errorClass: verifyCls.error_class,
      mcpError: verifyCls.mcp_error,
      before: before.features,
      after: verifyAfter.features,
      persistedChanged: before.rawSha !== verifyAfter.rawSha,
      auditEntries: verifyAppended,
      chainAnomalies: verifyChain.anomalies,
      mutationClass: mutationClassFor(registry, catalogAnnotations, "manage_diagnostics", verifyArgs),
      room: verifyAfter.features.activeRoom ?? verifyAfter.features.sceneLocation,
      persistedBytes: verifyAfter.bytes,
    });
    verifyClean = /\[OK\]\s+State verification:\s+clean/.test(verifyResult.text);
    if (!verifyClean) {
      verification.anomalies.push({ code: "verify_not_clean", detail: verifyResult.text.split("\n")[0]?.slice(0, 200) ?? "(empty)" });
    }
    finalRoom = verifyAfter.features.activeRoom ?? verifyAfter.features.sceneLocation;
    finalNovel = verifyAfter.parsed;
    if (!opts.json) process.stdout.write(`${displayLine(verification)}\n`);
  } finally {
    if (client) await client.close();
    try {
      rmSync(dataDir, { recursive: true, force: true });
    } catch {
      // Temp-root cleanup is best-effort; the OS/tmp reaper owns leftovers.
    }
  }

  const allAnomalies: ReportAnomaly[] = [
    ...setupAnomalies,
    ...turns.flatMap((t) => t.anomalies.map((a) => ({ turn: t.turn, kind: "game" as const, code: a.code, detail: a.detail }))),
    ...(verification ? verification.anomalies.map((a) => ({ turn: null, kind: "verification" as const, code: a.code, detail: a.detail })) : []),
  ];
  let resolution: WinResult;
  if (scenario) {
    resolution = evaluateWin(scenario.win, finalNovel ?? {});
    for (const check of resolution.checks) {
      if (!check.ok) {
        allAnomalies.push({ turn: null, kind: "run", code: `win_check_failed:${check.id}`, detail: check.detail });
      }
    }
  } else {
    const goalReached = finalRoom !== null && goalRooms.includes(finalRoom.toLowerCase());
    resolution = {
      description: `reach an escape goal room (${goalRooms.join(", ") || "none"})`,
      passed: goalReached,
      checks: [{ id: "goal_room", ok: goalReached, detail: finalRoom ? `final room '${finalRoom}'` : "no final room" }],
    };
    if (!goalReached) {
      allAnomalies.push({
        turn: null,
        kind: "run",
        code: "goal_unreached",
        detail: `final room '${finalRoom ?? "(none)"}' is not an escape goal room (${goalRooms.join(", ") || "(none)"})`,
      });
    }
  }
  const clean = allAnomalies.length === 0;

  const usedTools = [...new Set([...turns.map((t) => t.tool), ...(verification ? [verification.tool] : [])])].sort();
  const unexercisedTools = catalog.filter((tool) => !usedTools.includes(tool));
  const allMeasured = verification ? [...turns, verification] : turns;
  const allAuditEntries = allMeasured.flatMap((t) => t.audit_entries);
  const markerCounts: Record<string, number> = {};
  for (const entry of allAuditEntries) markerCounts[entry.tool] = (markerCounts[entry.tool] ?? 0) + 1;
  const latency = summarizeLatency(turns.map((t) => t.ms));
  const allLanes = summarizeLanes(allMeasured);
  const calledLanes = allLanes.filter((lane) => lane.status === "called");
  const uncalledLanes = allLanes.filter((lane) => lane.status === "not-called");

  const report = {
    schema_version: 1,
    scenario: {
      name: scenarioName,
      kind: scenario ? "scenario-file" : "winning-route",
      slug,
      seed: opts.seed,
      route_turns: turns.length,
      excluded_probe_steps: excludedProbeSteps,
      setup_actions: setupActions,
      source_novel_file: opts.novelFile,
      source_ruleset_dir: opts.rulesetDir,
      source_scenario_file: opts.scenarioFile,
      ...(goalRooms.length > 0 ? { goal_rooms: goalRooms } : {}),
      final_room: finalRoom,
      resolution,
    },
    environment: {
      node: process.version,
      platform: platform(),
      arch: arch(),
      cpus: cpus().length,
      server_dir: opts.serverDir,
      server_git_sha: gitSha(opts.serverDir),
      server_git_dirty: gitDirty(opts.serverDir),
      spec_sha256: specContentHash(specPath),
    },
    latency_ms: {
      in_game: latency,
      by_tool: groupLatency(turns, (t) => t.tool),
      by_command_verb: groupLatency(turns, commandVerb),
      verification: verification ? verification.ms : null,
    },
    correctness: {
      clean,
      anomalies: allAnomalies,
      checks: {
        game_turns: turns.length,
        results_ok: turns.filter((t) => t.checks.result_ok).length,
        audit_ok: turns.filter((t) => t.checks.audit_ok).length,
        chain_ok: chainOk,
        persistence_ok: turns.filter((t) => t.checks.persistence_ok).length,
        effects_ok: turns.filter((t) => t.checks.effect_ok).length,
        verify_clean: verifyClean,
        resolution_ok: resolution.passed,
      },
      audit: {
        baseline_entries: baselineAuditEntries,
        measured_entries: allAuditEntries.length,
        chain_ok: chainOk,
        markers: Object.fromEntries(Object.entries(markerCounts).sort((a, b) => a[0].localeCompare(b[0]))),
      },
    },
    lanes: allLanes,
    tools: {
      catalog_size: catalog.length,
      exercised: usedTools,
      unexercised_count: unexercisedTools.length,
      unexercised: unexercisedTools,
    },
    turns,
    verification,
  };

  if (opts.out) writeFileSync(resolve(opts.out), `${JSON.stringify(report, null, 2)}\n`);
  if (opts.json) {
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  } else {
    process.stdout.write("\n");
    const checks = report.correctness.checks;
    process.stdout.write(`Correctness: ${clean ? "CLEAN" : `ANOMALIES (${allAnomalies.length})`}\n`);
    for (const anomaly of allAnomalies) {
      const where = anomaly.turn === null ? anomaly.kind : `${anomaly.kind} t${anomaly.turn}`;
      process.stdout.write(`  ANOMALY ${where} ${anomaly.code}: ${anomaly.detail}\n`);
    }
    process.stdout.write(
      `  checks: results ${checks.results_ok}/${checks.game_turns} [OK], audit ${checks.audit_ok}/${checks.game_turns}, ` +
      `chain intact=${checks.chain_ok}, persistence ${checks.persistence_ok}/${checks.game_turns}, ` +
      `effects ${checks.effects_ok}/${checks.game_turns}, verify clean=${checks.verify_clean}, resolution=${checks.resolution_ok}\n`,
    );
    process.stdout.write(`Resolution: ${resolution.passed ? "PASSED" : "FAILED"} — ${resolution.description}\n`);
    for (const check of resolution.checks) {
      process.stdout.write(`  [${check.ok ? "ok" : "FAIL"}] ${check.id}: ${check.detail}\n`);
    }
    process.stdout.write(
      `  audit: ${baselineAuditEntries} setup entries + ${allAuditEntries.length} measured entries; markers: ` +
      `${Object.entries(markerCounts).map(([k, v]) => `${k}=${v}`).join(" ") || "(none)"}\n`,
    );
    process.stdout.write(
      `Latency (in-game, ms): total ${latency.total} | mean ${latency.mean} | p50 ${latency.p50} | p95 ${latency.p95} | p99 ${latency.p99} | max ${latency.max} | verify ${verification?.ms ?? 0}\n`,
    );
    for (const [tool, summary] of Object.entries(report.latency_ms.by_tool)) {
      process.stdout.write(`  ${tool}: n=${summary.count} mean=${summary.mean} p95=${summary.p95} max=${summary.max}\n`);
    }
    for (const [verb, summary] of Object.entries(report.latency_ms.by_command_verb)) {
      process.stdout.write(`  ${verb}: n=${summary.count} mean=${summary.mean} p95=${summary.p95} max=${summary.max}\n`);
    }
    process.stdout.write(
      `Lanes called: ${calledLanes.map((lane) => `${lane.id}(${lane.calls})`).join(", ") || "(none)"}\n`,
    );
    process.stdout.write(
      `Lanes not called: ${uncalledLanes.map((lane) => `${lane.id}${lane.scenario ? "" : "*"}`).join(", ") || "(none)"} (* = outside this scenario)\n`,
    );
    process.stdout.write(
      `Tools exercised: ${usedTools.join(", ")} (${usedTools.length} of ${catalog.length} catalog tools; ` +
      `${unexercisedTools.length} unexercised by this scenario)\n`,
    );
    process.stdout.write(
      `Provenance: node ${process.version} ${platform()}/${arch()} | server git ${report.environment.server_git_sha ?? "unknown"}` +
      `${report.environment.server_git_dirty === null ? "" : report.environment.server_git_dirty ? " (dirty)" : " (clean)"} | ` +
      `spec ${report.environment.spec_sha256?.slice(0, 12) ?? "unknown"}\n`,
    );
  }

  harnessComplete();
  const anomaliesFound = allAnomalies.length > 0;
  if (opts.strict && anomaliesFound) process.exit(1);
}

main().catch((error) => {
  process.stderr.write(`benchmark-session: fatal: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(2);
});
