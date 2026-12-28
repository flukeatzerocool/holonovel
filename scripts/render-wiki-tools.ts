#!/usr/bin/env npx tsx
/**
 * render-wiki-tools.ts — render the wiki Tools catalog from server definitions. [build tool]
 *
 * Reads holonovel/tool-definitions.json, renders the deterministic catalog
 * region, and writes it into .holonovel-state/wiki/Tools.md. With --check it
 * compares instead of writing.
 *
 * Usage: npx tsx scripts/render-wiki-tools.ts [--check] [--require-clone]
 * Exit codes: 0 = written/fresh (or clone absent), 1 = check mismatch or bad
 * source, 2 = fatal.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { handleHelp, parseFlag, rejectUnknown } from "./lib/args.js";
import { extractProperties, TOOL_DEFINITIONS_PATH, WIKI_DIR } from "./lib/spec-properties.js";
import { extractToolsRegion, renderToolsRegion, replaceToolsRegion, type ToolsDefinitions } from "./lib/wiki-tools.js";
import { WIKI_TOOL_GROUPS } from "./lib/wiki-tool-groups.js";

const TOOLS_PAGE = join(WIKI_DIR, "Tools.md");

const USAGE = `Usage: npx tsx scripts/render-wiki-tools.ts [--check] [--require-clone]

  --check           Compare the Tools.md region to the rendered catalog; exit 1 on drift.
  --require-clone   Fail when .holonovel-state/wiki/.git is absent.
  --help, -h        Show this message.

Exit codes: 0 = written / fresh / skipped, 1 = mismatch or bad source, 2 = fatal.
`;

function main(): void {
  const argv = process.argv.slice(2);
  handleHelp(argv, USAGE);
  rejectUnknown(argv, new Set(["--check", "--require-clone"]), USAGE);
  const checkMode = parseFlag(argv, "--check");
  const requireClone = parseFlag(argv, "--require-clone");

  if (!existsSync(join(WIKI_DIR, ".git"))) {
    if (requireClone) {
      console.error("render-wiki-tools: wiki clone not found at .holonovel-state/wiki");
      process.exit(1);
    }
    console.log("wiki clone not found — skipping");
    return;
  }

  const { props, errors } = extractProperties();
  if (errors.length > 0) {
    for (const e of errors) console.error(`render-wiki-tools: ${e}`);
    process.exit(1);
  }
  const defs = JSON.parse(readFileSync(TOOL_DEFINITIONS_PATH, "utf-8")) as ToolsDefinitions;
  const text = readFileSync(TOOLS_PAGE, "utf-8");
  const region = extractToolsRegion(text);
  if (!region.found) {
    console.error("render-wiki-tools: Tools.md has no @wiki:tools marker pair");
    process.exit(1);
  }
  const rendered = renderToolsRegion(props, defs, WIKI_TOOL_GROUPS);

  if (checkMode) {
    if (region.body.trim() !== rendered.trim()) {
      console.error("render-wiki-tools: Tools.md catalog is stale — run `npm run render-wiki-tools`");
      process.exit(1);
    }
    console.log("PASS: Tools.md catalog matches tool definitions");
    return;
  }

  const next = replaceToolsRegion(text, rendered);
  if (next === text) {
    console.log("Tools.md catalog up to date");
    return;
  }
  writeFileSync(TOOLS_PAGE, next);
  console.log(`updated .holonovel-state/wiki/Tools.md (${props.tool_count} tools, ${props.prompt_count} prompts)`);
}

try {
  main();
} catch (e: unknown) {
  console.error(`render-wiki-tools: fatal: ${(e as Error)?.message ?? e}`);
  process.exit(2);
}
