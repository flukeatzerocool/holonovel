#!/usr/bin/env node
/**
 * test-golden-replay.ts — Appendix B/N/X golden-transcript replay. [gate]
 *
 * Reads B.3, N.3, and X.3 out of `spec/appendices-fixtures.md`, classifies each
 * record as replayable infrastructure, `[ruleset-package]`, or
 * `[ruleset-vocabulary]`, and replays the replayable subset against a stock
 * server with a clean data directory and a pinned `TTRPG_SEED`. Assertions are
 * status prefixes, `isError`, gating decisions, and structural fields — never
 * prose (REQ-277).
 *
 * Each fixture block is resolved lazily inside `main()`, so `--fixture b` runs
 * before `### X.3` exists and a missing block is a named exit-1 failure rather
 * than a module-load fatal.
 *
 * Usage: npx tsx scripts/test-golden-replay.ts [--fixture b|n|x] [--capture]
 * Exit codes: 0 = pass, 1 = a check failed, 2 = fatal (fixture unreadable).
 *
 * REQ citations: REQ-277 (fixture evolution), REQ-001/REQ-002 (envelope and
 * errors), REQ-032 (badge gating), REQ-041 (undo), REQ-042/REQ-042g (decisions
 * and ruleset-declared creation), REQ-043 (conditions), REQ-050 (seeded dice),
 * REQ-072 (recap), REQ-073 (countdowns), REQ-413/REQ-581 (retired surfaces).
 */

import { cpSync, mkdirSync, mkdtempSync, rmSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { installHarnessGuard, harnessComplete } from "./lib/harness-guard.js";
import {
  assert,
  bootReplayClient,
  fencedBlockAfter,
  leadingRun,
  parseTranscript,
  type ReplayClient,
  type TranscriptRecord,
} from "./lib/transcript-replay.js";

installHarnessGuard();

const SERVER_SCRIPT = join(import.meta.dirname!, "..", "src", "index.ts");
const SPEC_PATH = join(import.meta.dirname!, "..", "..", "spec", "appendices-fixtures.md");
const SEED = "20261127";

const specText = readFileSync(SPEC_PATH, "utf-8");

interface FixturePackage {
  slug: string;
  partsDir: string;
}

interface Fixture {
  key: "b" | "n" | "x";
  label: string;
  heading: string;
  novelName: string;
  characterName: string;
  /** A committed package installed into this fixture's data dir before boot. */
  package?: FixturePackage;
}

const FIXTURES: Fixture[] = [
  {
    key: "b",
    label: "Appendix B",
    heading: "### B.3",
    novelName: "Tin Lanterns Replay",
    characterName: "Moss",
    package: {
      slug: "tin-lanterns",
      partsDir: join(import.meta.dirname!, "..", "testdata", "rulesets", "tin-lanterns"),
    },
  },
  {
    key: "n",
    label: "Appendix N",
    heading: "### N.3",
    novelName: "Captain Proton Replay",
    characterName: "Buster Kincaid",
    package: {
      slug: "captain-proton",
      partsDir: join(import.meta.dirname!, "..", "testdata", "rulesets", "captain-proton"),
    },
  },
  {
    key: "x",
    label: "Appendix X",
    heading: "### X.3",
    novelName: "Court Intrigue Replay",
    characterName: "Lady Vesper",
    package: {
      slug: "court-intrigue",
      partsDir: join(import.meta.dirname!, "..", "testdata", "rulesets", "court-intrigue"),
    },
  },
];

// The tool names a fixture's installed package declares, so a `create_*` or
// roll record replays only when that package actually ships the tool.
function declaredToolNames(pkg: FixturePackage | undefined): Set<string> {
  if (!pkg) return new Set();
  const tools = JSON.parse(readFileSync(join(pkg.partsDir, "tools.json"), "utf-8")) as Array<{ name: string }>;
  return new Set(tools.map((t) => t.name));
}

const GENERIC_CONDITIONS = new Set([
  "blinded", "charmed", "deafened", "frightened", "grappled", "incapacitated",
  "invisible", "paralyzed", "petrified", "poisoned", "prone", "restrained",
  "stunned", "unconscious",
]);

const RULESET_TOKENS = new Set([
  "ruleset", "create_delver", "create_hero", "create_courtier", "roll_move",
  "roll_heroic_feat", "roll_gambit", "respond",
]);

type ClassName = "replay" | "ruleset-package" | "ruleset-vocabulary";

interface Classification {
  cls: ClassName;
  reason: string;
}

interface Observation {
  record: TranscriptRecord;
  cls: ClassName;
  text: string;
  prefix: string[];
  isError: boolean;
}

// ── Classification ─────────────────────────────────────────────────

function classify(rec: TranscriptRecord, hasPackage: boolean, declaredTools: Set<string>): Classification {
  const marker = rec.comment?.match(/\[(ruleset-package|ruleset-vocabulary)\]/);
  let cls: ClassName = "replay";
  let reason = "infrastructure surface";
  if (RULESET_TOKENS.has(rec.token)) {
    cls = "ruleset-package";
    const req = /^roll_(move|heroic_feat|gambit)$/.test(rec.token) ? "REQ-050" : rec.token === "ruleset" ? "REQ-032" : "REQ-042";
    reason = `ruleset-derived tool or decision (${req})`;
  } else if (rec.token === "character" && rec.args.action === "import") {
    cls = "ruleset-package";
    reason = "roster import follows the skipped creation chain (REQ-042)";
  } else if (rec.token === "condition") {
    const condition = String(rec.args.condition ?? "").toLowerCase();
    if (!GENERIC_CONDITIONS.has(condition)) {
      cls = "ruleset-vocabulary";
      reason = `fixture condition '${condition}' (REQ-043)`;
    }
  }
  // A fixture package that declares a surface makes its records replayable.
  // These upgrades run BEFORE the marker override, so a `[ruleset-package]`
  // comment still forces the skip (the marker is removed only when the surface
  // is proven). `roll_move` is never upgraded because no package declares it.
  if (hasPackage) {
    if (/^create_/.test(rec.token) && declaredTools.has(rec.token)) {
      cls = "replay";
      reason = "package declares the creation tool (REQ-042g)";
    } else if ((rec.token === "roll_heroic_feat" || rec.token === "roll_gambit") && declaredTools.has(rec.token)) {
      cls = "replay";
      reason = "package declares the roll tool (REQ-050)";
    } else if (rec.token === "respond") {
      cls = "replay";
      reason = "creation chain drains through respond_decision (REQ-042)";
    } else if (rec.token === "character" && rec.args.action === "import") {
      cls = "replay";
      reason = "roster import follows the declared creation chain (REQ-042g)";
    }
  }
  if (marker) cls = marker[1] as ClassName;
  // The generic `ruleset` records have always been replayable once a package is
  // installed (the marker on a badge-gated table is the surface it exercises),
  // so this upgrade stays after the marker override.
  if (hasPackage && rec.token === "ruleset") {
    cls = "replay";
    reason = "ruleset package installed for this fixture (REQ-032)";
  }
  return { cls, reason };
}

// ── Mapping ────────────────────────────────────────────────────────

function rewriteIds<T>(value: T, dynamic: Map<string, string>): T {
  if (typeof value === "string") {
    // Declared creation prefixes (delver_01, hero_01, courtier_01) are real
    // roster ids, so only dynamic NPC ids are rewritten.
    let out = value;
    for (const [from, to] of dynamic) out = out.split(from).join(to);
    return out as unknown as T;
  }
  if (Array.isArray(value)) return value.map((v) => rewriteIds(v, dynamic)) as unknown as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, rewriteIds(v, dynamic)]),
    ) as unknown as T;
  }
  return value;
}

function mapBadge(value: unknown): string {
  const badge = String(value ?? "").toLowerCase();
  if (badge === "player" || badge === "game_master") return badge;
  if (badge === "delver" || badge === "hero" || badge === "courtier") return "player";
  if (badge === "lantern keeper" || badge === "dr. chaotica") return "game_master";
  return badge;
}

function badgeFromComment(comment: string | null): string | null {
  if (!comment || !/badge:/i.test(comment)) return null;
  if (/lantern keeper|chaotica|game master/i.test(comment)) return "game_master";
  if (/player|delver|hero|courtier/i.test(comment)) return "player";
  return null;
}

interface Call {
  token: string;
  name: string;
  args: Record<string, unknown>;
}

function mapDangers(value: unknown): Array<Record<string, unknown>> {
  if (!Array.isArray(value)) return [];
  return value.map((d) => (typeof d === "string" ? { name: d } : (d as Record<string, unknown>)));
}

function mapCall(rec: TranscriptRecord, fixture: Fixture, dynamic: Map<string, string>): Call {
  const a = rewriteIds(rec.args, dynamic);
  switch (rec.token) {
    case "novel": return { token: rec.token, name: "manage_novel", args: a };
    case "character": return { token: rec.token, name: "manage_character", args: a };
    case "diagnostics": return { token: rec.token, name: "manage_diagnostics", args: a };
    case "context": return { token: rec.token, name: "manage_context", args: a };
    case "session": {
      const action = String(a.action ?? "");
      if (action === "health") return { token: "diagnostics", name: "manage_diagnostics", args: { action: "health" } };
      if (action === "recap") return { token: "context", name: "manage_context", args: { action: "recap" } };
      throw new Error(`unmapped session action '${action}'`);
    }
    case "undo": return { token: rec.token, name: "manage_history", args: { action: "undo" } };
    case "combat": {
      const action = String(a.action ?? "");
      if (action === "init")
        return {
          token: rec.token,
          name: "manage_combat",
          args: { action: "init", participants: a.participants ?? [], dangers: mapDangers(a.dangers), ...(a.seed ? { seed: a.seed } : {}) },
        };
      if (action === "end") return { token: rec.token, name: "manage_combat", args: { action: "end", outcome: a.outcome } };
      // The N transcript uses the same `action` key for the tool action and the
      // ruleset move; JSON.parse keeps the last one, so any non-lifecycle value
      // is an advance with the move dropped.
      return { token: rec.token, name: "manage_combat", args: { action: "advance" } };
    }
    case "start_confrontation":
      return {
        token: "combat",
        name: "manage_combat",
        args: { action: "init", participants: a.participants ?? [], dangers: mapDangers(a.dangers), ...(a.seed ? { seed: a.seed } : {}) },
      };
    case "advance_confrontation":
      return { token: "combat", name: "manage_combat", args: { action: "advance" } };
    case "end_confrontation":
      return { token: "combat", name: "manage_combat", args: { action: "end", outcome: a.outcome } };
    case "countdown": return { token: rec.token, name: "manage_countdown", args: a };
    case "condition": return { token: rec.token, name: "manage_condition", args: a };
    case "npc": return { token: rec.token, name: "manage_npc", args: a };
    case "scene": return { token: rec.token, name: "manage_scene", args: a };
    case "set_badge": return { token: rec.token, name: "set_badge", args: { ...a, badge: mapBadge(a.badge) } };
    case "ruleset": {
      // REQ-558 — the fixture package's slug makes both calls Novel-independent.
      const slug = fixture.package?.slug;
      if (!slug) throw new Error(`ruleset record without a fixture package (${fixture.label})`);
      const action = String(a.action ?? "");
      if (action === "roll") {
        const args: Record<string, unknown> = { ...a, action: "roll", slug };
        // The fixture records a numeric seed; the host schema takes a string.
        if (args.seed !== undefined) args.seed = String(args.seed);
        return { token: rec.token, name: "resolve_mechanic", args };
      }
      if (action === "search") return { token: rec.token, name: "manage_ruleset", args: { ...a, slug } };
      throw new Error(`unmapped ruleset action '${action}' (${fixture.label})`);
    }
    case "create_delver":
    case "create_hero":
    case "create_courtier": {
      // REQ-042g — a declared creation tool registers as `<slug>_<name>`.
      const slug = fixture.package?.slug;
      if (!slug) throw new Error(`creation record without a fixture package (${fixture.label})`);
      return { token: rec.token, name: `${slug}_${rec.token}`, args: a };
    }
    case "respond":
      // The declared chain drains through the ordinary decision surface.
      return { token: rec.token, name: "respond_decision", args: a };
    case "roll_heroic_feat":
    case "roll_gambit": {
      const slug = fixture.package?.slug;
      if (!slug) throw new Error(`roll record without a fixture package (${fixture.label})`);
      const args: Record<string, unknown> = { ...a };
      // The fixture records a numeric seed; the host schema takes a string.
      if (args.seed !== undefined) args.seed = String(args.seed);
      return { token: rec.token, name: `${slug}_${rec.token}`, args };
    }
    default:
      throw new Error(`unmapped transcript token '${rec.token}' (${fixture.label})`);
  }
}

// ── Replay ─────────────────────────────────────────────────────────

interface FixtureResult {
  observations: Observation[];
  skips: Array<{ record: TranscriptRecord; cls: ClassName; reason: string }>;
  mismatches: string[];
  setup: Array<{ token: string; args: Record<string, unknown>; text: string }>;
}

function summarize(token: string, action: unknown, text: string): string {
  if (token === "diagnostics" && action === "health") {
    const lines = text.split("\n");
    return lines.length > 8 ? `${lines.slice(0, 8).join("\n")}\n  … <spec_health body omitted>` : text;
  }
  if (token === "context" && action === "recap") {
    const first = text.split("\n")[0] ?? text;
    return first.length > 280 ? `${first.slice(0, 280)} … <recap body omitted>` : first;
  }
  return text;
}

function captureText(token: string, action: unknown, text: string): string {
  let out = summarize(token, action, text);
  if (token === "npc") {
    out = out.replace(/npc_[a-z0-9]+/g, "<npc-id>").replace(/npc:\/\/[a-z0-9_]+/g, "npc://<npc-id>");
  }
  return out;
}

async function replayFixture(client: ReplayClient, fixture: Fixture, block: string, capture: boolean): Promise<FixtureResult> {
  const records = parseTranscript(block, `spec/appendices-fixtures.md (${fixture.label})`);
  const declaredTools = declaredToolNames(fixture.package);
  const result: FixtureResult = { observations: [], skips: [], mismatches: [], setup: [] };
  const dynamic = new Map<string, string>();
  let badge = "player";

  const hasNovel = records.some((r) => r.token === "novel" && r.args.action === "create");
  const hasCharacter = records.some((r) => r.token === "character" && r.args.action === "create");
  if (!hasNovel || !hasCharacter) {
    const novel = await client.call("manage_novel", { action: "create", name: `${fixture.novelName}` });
    result.setup.push({ token: "novel", args: { action: "create", name: `${fixture.novelName}` }, text: novel.text });
    if (!hasCharacter) {
      const character = await client.call("manage_character", { action: "create", name: fixture.characterName });
      result.setup.push({ token: "character", args: { action: "create", name: fixture.characterName }, text: character.text });
      const badgeRes = await client.call("set_badge", { badge: "player" });
      result.setup.push({ token: "set_badge", args: { badge: "player" }, text: badgeRes.text });
    }
  }

  if (capture) {
    for (const s of result.setup) {
      process.stdout.write(`\n→ ${s.token} ${JSON.stringify(s.args)}\n${s.text}\n`);
    }
  }

  for (const rec of records) {
    const { cls, reason } = classify(rec, Boolean(fixture.package), declaredTools);
    if (cls !== "replay") {
      result.skips.push({ record: rec, cls, reason });
      if (capture) {
        process.stdout.write(`\n# [${cls}] ${reason}; REQ gap\n`);
        process.stdout.write(`→ ${rec.token} ${JSON.stringify(rec.args)}\n${rec.responseText}\n`);
      }
      continue;
    }
    const commentBadge = badgeFromComment(rec.comment);
    if (commentBadge && commentBadge !== badge) {
      const badgeRes = await client.call("set_badge", { badge: commentBadge });
      if (!badgeRes.text.startsWith("[OK]"))
        result.mismatches.push(`${fixture.label}: badge '${commentBadge}' refused: ${badgeRes.text.slice(0, 120)}`);
      badge = commentBadge;
    }
    const call = mapCall(rec, fixture, dynamic);
    const res = await client.call(call.name, call.args);
    const prefix = leadingRun(res.text);
    result.observations.push({ record: rec, cls, text: res.text, prefix, isError: res.isError });

    if (rec.token === "npc" && rec.args.action === "create") {
      const old = rec.responseText.match(/npc:\/\/([a-z0-9_]+)/)?.[1];
      const created = res.text.match(/\((npc_[a-z0-9]+)\)/)?.[1] ?? res.text.match(/npc:\/\/([a-z0-9_]+)/)?.[1];
      if (created) {
        if (old) dynamic.set(old, created);
        dynamic.set("death_bot_01", created);
      }
    }

    if (rec.expected !== null && prefix.join(" ") !== rec.expected.join(" ")) {
      result.mismatches.push(
        `${fixture.label}: ${rec.token} ${JSON.stringify(rec.args).slice(0, 70)} — expected ${rec.expected.join(" ")} but got ${prefix.join(" ") || "(none)"} — ${res.text.slice(0, 120)}`,
      );
    }
    if (rec.expected !== null) {
      const expectError = rec.expected[0] === "ERROR";
      if (res.isError !== expectError)
        result.mismatches.push(`${fixture.label}: ${rec.token} isError=${res.isError} for ${rec.expected.join(" ")}`);
    } else if (res.isError) {
      // A record with no bracket prefix (a JSON payload) asserts only that the
      // call did not fail; a [NOT_FOUND] body would still be caught below.
      result.mismatches.push(
        `${fixture.label}: ${rec.token} isError=true for a null-expected record — ${res.text.slice(0, 120)}`,
      );
    }
    if (/^\[ERROR\] \[(NOT_FOUND|STATE_CONFLICT|INVALID_INPUT)\]/.test(res.text)) {
      result.mismatches.push(
        `${fixture.label}: dependency-caused failure on ${rec.token}: ${res.text.split("\n")[0]!.slice(0, 160)}`,
      );
    }

    if (capture) {
      const printArgs = rec.token === "npc" && rec.args.action === "update"
        ? { ...call.args, npc_id: rec.args.npc_id }
        : call.args;
      process.stdout.write(`\n${rec.comment ? rec.comment + "\n" : ""}→ ${call.token} ${JSON.stringify(printArgs)}\n`);
      process.stdout.write(`${captureText(call.token, call.args.action, res.text)}\n`);
    }
  }

  if (capture) {
    for (const skip of result.skips) {
      const rec = skip.record;
      void rec;
    }
  }
  return result;
}

// ── Main ───────────────────────────────────────────────────────────

function parseArgs(argv: string[]): { fixture: "b" | "n" | "x" | null; capture: boolean } {
  let fixture: "b" | "n" | "x" | null = null;
  let capture = false;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]!;
    if (arg === "--help" || arg === "-h") {
      process.stdout.write("usage: test-golden-replay.ts [--fixture b|n|x] [--capture]\n");
      process.exit(0);
    }
    if (arg === "--capture") capture = true;
    else if (arg === "--fixture") {
      const value = argv[i + 1];
      if (value !== "b" && value !== "n" && value !== "x") {
        process.stderr.write("--fixture must be b, n, or x\n");
        process.exit(2);
      }
      fixture = value;
      i += 1;
    } else {
      process.stderr.write(`unknown flag: ${arg}\n`);
      process.exit(2);
    }
  }
  return { fixture, capture };
}

// Install a committed fixture package into a fixture's data directory in the
// layout the server scans: `<dataDir>/rulesets/<slug>/` (REQ-389).
function installFixturePackage(dataDir: string, pkg: FixturePackage): void {
  const target = join(dataDir, "rulesets", pkg.slug);
  mkdirSync(target, { recursive: true });
  for (const file of ["manifest.json", "index.json", "model.json", "tools.json", "resources.json", "prompts.json"]) {
    cpSync(join(pkg.partsDir, file), join(target, file));
  }
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  const selected = options.fixture ? FIXTURES.filter((f) => f.key === options.fixture) : FIXTURES;

  console.log("Appendix B/N golden-transcript replay (REQ-277)");
  console.log(`  spec:   ${SPEC_PATH}`);
  console.log(`  seed:   ${SEED}`);

  let failed = 0;
  try {
    for (const fixture of selected) {
      // Resolve the block lazily: a fixture may select a heading that does not
      // exist yet, and that must be a named exit-1 failure, never a module-load
      // fatal (revision 1's defect).
      const block = specText.includes(fixture.heading)
        ? fencedBlockAfter(specText, fixture.heading, "spec/appendices-fixtures.md")
        : null;
      if (block === null) {
        failed += 1;
        console.error(`FATAL: ${fixture.key}: ${fixture.heading} not authored`);
        continue;
      }
      // Per-fixture isolation: a package installed for B is invisible to N.
      const dataDir = mkdtempSync(join(tmpdir(), `holonovel-golden-replay-${fixture.key}-`));
      let client: ReplayClient | null = null;
      try {
        if (fixture.package) installFixturePackage(dataDir, fixture.package);
        client = await bootReplayClient({
          serverScript: SERVER_SCRIPT,
          dataDir,
          env: { TTRPG_SEED: SEED, TTRPG_STARTER_NOVEL: "off" },
          clientName: `golden-replay-${fixture.key}`,
        });

        if (options.capture) process.stdout.write(`\n## ${fixture.label}\n`);
        const result = await replayFixture(client, fixture, block, options.capture);
        const replayCount = result.observations.length;
        const packageCount = result.skips.filter((s) => s.cls === "ruleset-package").length;
        const vocabCount = result.skips.filter((s) => s.cls === "ruleset-vocabulary").length;
        console.log(
          `  ${fixture.label}: replayed ${replayCount}, [ruleset-package] ${packageCount}, [ruleset-vocabulary] ${vocabCount}`,
        );
        if (!options.capture) {
          for (const skip of result.skips) {
            console.log(
              `    [${skip.cls}] ${skip.record.token} ${JSON.stringify(skip.record.args).slice(0, 80)} — ${skip.reason}`,
            );
          }
          if (result.mismatches.length > 0) {
            failed += 1;
            for (const mismatch of result.mismatches.slice(0, 6)) console.error(`  FAIL ${mismatch}`);
          } else {
            console.log(`  PASS ${fixture.label}: every replayed prefix and isError agrees`);
          }
        }
      } finally {
        if (client) await client.close();
        try {
          rmSync(dataDir, { recursive: true, force: true });
        } catch {
          /* best-effort temp cleanup */
        }
      }
    }

  } catch (error) {
    console.error(`FATAL: ${(error as Error).message}`);
    process.exitCode = 2;
    return;
  }

  if (!options.capture) {
    console.log(failed === 0 ? "\n  golden replay: PASS" : "\n  golden replay: FAIL");
    process.exitCode = failed === 0 ? 0 : 1;
  }
  harnessComplete();
}

main().catch((e) => {
  console.error(`FATAL: ${e?.message ?? e}`);
  process.exit(2);
});
