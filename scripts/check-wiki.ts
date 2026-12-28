#!/usr/bin/env npx tsx
/**
 * check-wiki.ts — gate the wiki clone against server facts and page policy. [gate]
 *
 * Reads .holonovel-state/wiki and runs deterministic checks (markers, tool
 * catalog freshness, sidebar, page labels, citation policy, required notices,
 * install parity, banned claims). Skips with exit 0 when the clone is absent,
 * unless --require-clone is passed.
 *
 * Usage: npx tsx scripts/check-wiki.ts [--json] [--require-clone]
 * Exit codes: 0 = pass or skipped, 1 = findings / missing required clone,
 * 2 = fatal.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { handleHelp, parseFlag, rejectUnknown } from "./lib/args.js";
import {
  extractProperties,
  README_PATH,
  TOOL_DEFINITIONS_PATH,
  WIKI_DIR,
} from "./lib/spec-properties.js";
import { runWikiChecks, type WikiFile } from "./lib/wiki-checks.js";
import type { ToolsDefinitions } from "./lib/wiki-tools.js";

const SERVER_PKG = join(import.meta.dirname, "..", "holonovel", "package.json");

const USAGE = `Usage: npx tsx scripts/check-wiki.ts [--json] [--require-clone]

  --json            Print machine-readable JSON results.
  --require-clone   Exit 1 when .holonovel-state/wiki/.git is absent.
  --help, -h        Show this message.

Exit codes: 0 = pass or skipped, 1 = findings / missing required clone, 2 = fatal.
`;

function main(): void {
  const argv = process.argv.slice(2);
  handleHelp(argv, USAGE);
  rejectUnknown(argv, new Set(["--json", "--require-clone"]), USAGE);
  const json = parseFlag(argv, "--json");
  const requireClone = parseFlag(argv, "--require-clone");

  if (!existsSync(join(WIKI_DIR, ".git"))) {
    if (requireClone) {
      console.error("check-wiki: wiki clone not found at .holonovel-state/wiki");
      process.exit(1);
    }
    if (json) console.log(JSON.stringify({ skipped: true, reason: "wiki clone not found" }));
    else console.log("wiki clone not found — skipping");
    return;
  }

  const { props, errors } = extractProperties();
  if (errors.length > 0) {
    for (const e of errors) console.error(`check-wiki: ${e}`);
    process.exit(1);
  }
  const defs = JSON.parse(readFileSync(TOOL_DEFINITIONS_PATH, "utf-8")) as ToolsDefinitions;
  const serverPkg = JSON.parse(readFileSync(SERVER_PKG, "utf-8")) as { engines?: { node?: string } };
  const engineMatch = /(\d+)/.exec(serverPkg.engines?.node ?? "");
  if (!engineMatch) {
    console.error("check-wiki: holonovel/package.json has no engines.node major");
    process.exit(1);
  }
  const expectedEngineMajor = engineMatch[1];
  const readmeText = readFileSync(README_PATH, "utf-8");

  const files: WikiFile[] = readdirSync(WIKI_DIR)
    .filter((f) => f.endsWith(".md"))
    .sort()
    .map((f) => ({ path: join(WIKI_DIR, f), text: readFileSync(join(WIKI_DIR, f), "utf-8") }));

  const results = runWikiChecks({
    files,
    wikiDir: WIKI_DIR,
    props,
    toolDefinitions: defs,
    expectedEngineMajor,
    readmeText,
  });

  if (json) {
    console.log(JSON.stringify({ skipped: false, ok: results.every((r) => r.ok), checks: results }, null, 2));
  } else {
    for (const result of results) {
      console.log(`${result.ok ? "PASS" : "FAIL"} ${result.name}`);
      for (const finding of result.findings) console.log(`  - ${finding}`);
    }
  }
  const failed = results.filter((r) => !r.ok);
  if (failed.length > 0) {
    if (!json) console.error(`check-wiki: ${failed.length} check(s) failed`);
    process.exit(1);
  }
  if (!json) console.log("PASS: wiki matches server facts and page policy");
}

try {
  main();
} catch (e: unknown) {
  console.error(`check-wiki: fatal: ${(e as Error)?.message ?? e}`);
  process.exit(2);
}
