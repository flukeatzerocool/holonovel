#!/usr/bin/env npx tsx
/**
 * test-script-tooling.ts — self-tests for the Script discipline and quality
 * detectors. [gate]
 *
 * Guards `scripts/lib/script-discipline.ts` and `scripts/lib/script-quality.ts`
 * against regression by feeding known-violation and known-clean fixtures to
 * the same pure detectors the gates run. Deterministic; no filesystem or
 * network. Wired into `check` and `check:fast`.
 *
 * Exit codes: 0 = pass, 1 = assertion failure, 2 = fatal.
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { contentIssues, shellIssues } from "./lib/script-discipline.js";
import { isReqHeaderRegex, topLevelHelpers, duplicateHelperPairs } from "./lib/script-quality.js";
import { jobHygiene } from "./lib/workflow-hygiene.js";
import { candidateReason, manifestGateNames, savingMs } from "./lib/gate-retirement.js";
import type { Gate } from "./lib/gate-manifest.js";

const ROOT = join(import.meta.dirname, "..");

let passed = 0;
let failed = 0;

function check(ok: boolean, label: string): void {
  if (ok) { passed++; console.log(`  PASS ${label}`); }
  else { failed++; console.error(`  FAIL ${label}`); }
}

function has(issues: string[], needle: string): boolean {
  return issues.some((i) => i.includes(needle));
}

function main(): void {
  // ── Discipline: contentIssues ───────────────────────────────────────────
  const clean = `#!/usr/bin/env npx tsx
/**
 * demo.ts — a compliant fixture. [gate]
 */
process.exit(0);
`;
  check(contentIssues("demo.ts", clean, false).length === 0, "compliant script reports no issues");

  // Fixture content is assembled from parts so this test's own source does not
  // trip the discipline detectors it is exercising (mirrors the gate's own
  // assembled literals).
  const HOLONOVEL_LIST = "[" + JSON.stringify("holonovel") + "]";
  const FILE_URL = "fileURLToPath" + "(" + "import" + "." + "meta" + "." + "url" + ")";
  const EMPTY_CATCH = "catch {" + "}";
  const dirty = [
    `const servers = ${HOLONOVEL_LIST};`,
    "process." + "exit(3);",
    `try { servers; } ${EMPTY_CATCH}`,
    `const p = ${FILE_URL};`,
  ].join("\n");
  const dirtyIssues = contentIssues("dirty.ts", dirty, false);
  check(has(dirtyIssues, "missing shebang"), "missing shebang detected");
  check(has(dirtyIssues, "missing header comment"), "missing header comment detected");
  check(has(dirtyIssues, "non-standard exit code 3"), "non-standard exit code detected");
  check(has(dirtyIssues, "hardcoded server list"), "hardcoded server list detected");
  check(has(dirtyIssues, "path resolution"), "fileURLToPath path resolution detected");
  check(has(dirtyIssues, "empty catch"), "empty catch block detected");

  const noRole = `#!/usr/bin/env npx tsx
// demo.ts — header with no role token.
process.exit(0);
`;
  check(has(contentIssues("norole.ts", noRole, false), "declares no role"), "missing role token detected");

  // lib files are exempt from shebang and role, but not from other rules.
  const libBody = `// lib.ts — shared helper.
try { x; } ${EMPTY_CATCH}
`;
  const libIssues = contentIssues("scripts/lib/lib.ts", libBody, true);
  check(!has(libIssues, "missing shebang"), "lib file exempt from shebang");
  check(!has(libIssues, "declares no role"), "lib file exempt from role token");
  check(has(libIssues, "empty catch"), "lib file still checked for empty catch");

  // ── Discipline: shellIssues ─────────────────────────────────────────────
  const cleanSh = `#!/usr/bin/env bash
# demo.sh — a compliant fixture.
set -euo pipefail
echo ok
exit 0
`;
  check(shellIssues("demo.sh", cleanSh).length === 0, "compliant shell script reports no issues");

  const dirtySh = `#!/bin/zsh
# demo.sh — bad fixture.
echo "\\033[31mred\\033[0m"
exit 7
`;
  const dirtyShIssues = shellIssues("demo.sh", dirtySh);
  check(has(dirtyShIssues, "disallowed shebang"), "disallowed shell shebang detected");
  check(has(dirtyShIssues, "missing 'set -euo pipefail'"), "missing pipefail detected");
  check(has(dirtyShIssues, "non-standard exit code 7"), "non-standard shell exit code detected");
  check(has(dirtyShIssues, "TTY guard"), "unguarded color detected");

  const colorFixture = `#!/usr/bin/env bash
# demo.sh — bad fixture.
set -euo pipefail
if [[ -t 1 ]]; then
    RED=$'\\033[31m'; GREEN=$'\\033[32m'; NC=$'\\033[0m'
else
    RED=""; GREEN=""; NC=""
fi
echo "\${RED}bad\${NC}"
exit 0
`;
  const colorIssues = shellIssues("demo.sh", colorFixture);
  check(has(colorIssues, "color variable GREEN is assigned but never referenced"), "unused color variable detected");
  check(!has(colorIssues, "color variable RED"), "referenced color variable not flagged");

  // ── Quality: C4 REQ-header predicate ────────────────────────────────────
  check(isReqHeaderRegex("/\\*\\*(REQ-\\d{3}[a-z0-9]*\\s+—\\s+.+?)\\.\\*\\*/g"), "REQ-header regex recognized");
  check(!isReqHeaderRegex("/\\bREQ-(\\d{3}[a-z0-9]*)\\b/g"), "bare citation regex not flagged");
  check(!isReqHeaderRegex("/^\\| REQ-\\d/"), "table-row detector not flagged");

  // ── Quality: C2 duplicate-helper ────────────────────────────────────────
  const helperBody = `async function doThing(proc, uri) {
  const resp = await send(proc, { method: "resources/read", params: { uri } });
  if (resp.error) throw new Error(\`RPC error: \${JSON.stringify(resp.error)}\`);
  const content = resp.result?.contents ?? [];
  return content.map((c) => c?.text ?? "").join("\\n");
}`;
  const defs = [
    ...topLevelHelpers(helperBody, "a.ts"),
    ...topLevelHelpers(helperBody, "b.ts"),
    ...topLevelHelpers("function onlyOnce(x) { return x; }", "c.ts"),
  ];
  const pairs = duplicateHelperPairs(defs);
  check(pairs.length === 1 && pairs[0].name === "doThing", "identical cross-file helper flagged as duplicate");
  check(pairs.every((p) => p.a.file !== p.b.file), "same-file helper not flagged");

  // ── Workflow hygiene: gate jobs need history and server deps ────────────
  const cleanJob = `  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
        with:
          fetch-depth: 0
      - name: Install server dependencies
        working-directory: holonovel
        run: npm ci
      - name: Fast gate
        run: npm run check:fast`;
  check(jobHygiene("ci.yml", "verify", cleanJob).length === 0, "hygienic gate job reports no issues");

  const shallowJob = cleanJob.replace("          fetch-depth: 0\n", "");
  check(has(jobHygiene("ci.yml", "verify", shallowJob), "fetch-depth: 0"), "shallow gate checkout flagged");

  const lateDepsJob = `  gates:
    steps:
      - uses: actions/checkout@v5
        with:
          fetch-depth: 0
      - name: Full gate
        run: npm run check
      - name: Install server dependencies
        working-directory: holonovel
        run: npm ci`;
  check(has(jobHygiene("ci.yml", "gates", lateDepsJob), "before installing server dependencies"), "gate before server deps flagged");

  const noGateJob = `  release:
    steps:
      - uses: actions/checkout@v5
        with:
          fetch-depth: 0
      - run: npm run build`;
  check(jobHygiene("release.yml", "release", noGateJob).length === 0, "job without a gate is not flagged");

  const commentOnlyJob = `  docs:
    steps:
      - uses: actions/checkout@v5
      - name: note
        run: echo "npm run check is documented elsewhere"`;
  check(jobHygiene("docs.yml", "docs", commentOnlyJob).length === 0, "a gate mention in a non-gate command is not flagged");

  // ── Retirement predicate (scripts/lib/gate-retirement.ts) ────────────────
  const fixtureGates: Gate[] = [
    { name: "alpha", description: "a", fast: ["a"], full: ["a"] },
    { name: "beta", description: "b", fast: ["b"], full: ["b"], coveredBy: ["alpha"] },
    { name: "gamma", description: "c", fast: ["c"], full: ["c"], protected: true, coveredBy: ["alpha"] },
    { name: "delta", description: "d", fast: ["d"], full: ["d"], coveredBy: ["nope", "delta"] },
    { name: "epsilon", description: "e", fast: null, full: ["e"] },
  ];
  const row = (gate: string, streak: number, failures = 0) => ({ gate, medianMs: 1000, zeroFindingStreak: streak, failures });

  check(
    candidateReason(row("alpha", 19), fixtureGates[0], fixtureGates, 20).reason === "streak below threshold",
    "under-threshold streak is not a candidate",
  );
  check(
    candidateReason(row("gamma", 99), fixtureGates[2], fixtureGates, 20).reason === "protected",
    "protected gate is not a candidate even with a cover",
  );
  check(
    candidateReason(row("alpha", 99), fixtureGates[0], fixtureGates, 20).reason === "no cover declared",
    "candidate without a cover is not writable",
  );
  check(
    candidateReason(row("delta", 99), fixtureGates[3], fixtureGates, 20).reason === "cover does not resolve: nope, delta",
    "self-referential and unknown covers do not resolve",
  );
  check(
    candidateReason(row("beta", 99), fixtureGates[1], fixtureGates, 20).writable,
    "candidate with a resolving cover is writable",
  );
  check(
    candidateReason(row("alpha", 99, 1), fixtureGates[0], fixtureGates, 20).reason === "has failed in the log",
    "a gate that ever failed is not a candidate",
  );
  const tierMedians = {
    fast: new Map([["alpha", 8000], ["beta", 2000], ["gamma", 9000]]),
    full: new Map([["alpha", 5000], ["epsilon", 3000]]),
  };
  check(
    savingMs(fixtureGates[0], tierMedians).fast === 0,
    "a non-critical-path fast gate buys no wall clock",
  );
  const criticalPath = savingMs({ name: "gamma", fast: ["g"], full: ["g"] }, tierMedians);
  check(criticalPath.fast === 1000, "the slowest fast gate buys its margin over the next-slowest");
  check(
    savingMs(fixtureGates[4], tierMedians).fast === 0 && savingMs(fixtureGates[4], tierMedians).full === 3000,
    "a full-only gate buys nothing in the fast tier",
  );
  check(
    manifestGateNames(fixtureGates).has("alpha") && !manifestGateNames(fixtureGates).has("playability"),
    "a telemetry row absent from the manifest is not a manifest gate",
  );
  check(
    candidateReason(row("playability", 99), undefined, fixtureGates, 20).reason === "not in the manifest",
    "a row absent from the manifest is never a candidate",
  );

  // ── Lint fixture (Increment B) ──────────────────────────────────────────
  const mainConfig = JSON.parse(readFileSync(join(ROOT, "biome.json"), "utf-8")) as {
    linter: { rules: unknown };
  };
  const fixtureConfig = JSON.parse(
    readFileSync(join(ROOT, "scripts", "fixtures", "lint", "lint-fixture.json"), "utf-8"),
  ) as { linter: { rules: unknown } };
  check(
    JSON.stringify(mainConfig.linter.rules) === JSON.stringify(fixtureConfig.linter.rules),
    "the lint fixture's rules match the gate's rules",
  );
  const biome = join(ROOT, "node_modules", ".bin", "biome");
  const fixtureRun = spawnSync(
    biome,
    ["lint", "--config-path", join(ROOT, "scripts", "fixtures", "lint", "lint-fixture.json"), join(ROOT, "scripts", "fixtures", "lint", "unused.ts")],
    { cwd: ROOT, encoding: "utf-8" },
  );
  check(fixtureRun.status === 1, "the lint fixture fails the rule set");
  check(
    /noUnusedVariables/.test(`${fixtureRun.stdout}${fixtureRun.stderr}`),
    "the lint fixture fails by rule name",
  );
  const gateRun = spawnSync(biome, ["lint", "scripts"], { cwd: ROOT, encoding: "utf-8" });
  check(gateRun.status === 0, "the gate passes with the ignored fixture present");

  console.log(`\nscript-tooling self-tests: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

try {
  main();
} catch (e: unknown) {
  console.error(`fatal: ${e instanceof Error ? e.message : String(e)}`);
  process.exit(2);
}
