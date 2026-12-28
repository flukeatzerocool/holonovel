#!/usr/bin/env npx tsx
/**
 * test-wiki-gate.ts — self-tests for the wiki property extractor and wiki gate. [gate]
 *
 * Guards spec-property extraction (authoritative tool/prompt sources,
 * fail-closed unknown markers) and every scripts/lib/wiki-checks.ts check.
 *
 * Exit codes: 0 = pass, 1 = assertion failure, 2 = fatal.
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { mkTempRoot } from "./lib/temp.js";
import { extractProperties, extractServerSurface, findStaleMarkers, type SpecProperties } from "./lib/spec-properties.js";
import {
  checkBannedClaims,
  checkCitationPolicy,
  checkInstallParity,
  checkMarkers,
  checkPageTypes,
  checkRequiredNotices,
  checkToolsFreshness,
  validateWikiManifest,
  type WikiFile,
} from "./lib/wiki-checks.js";
import { HOST_PROMPTS, extractToolsRegion, renderToolsRegion, replaceToolsRegion, type ToolsDefinitions } from "./lib/wiki-tools.js";
import { WIKI_TOOL_GROUPS } from "./lib/wiki-tool-groups.js";

let passed = 0;
let failed = 0;

function check(ok: boolean, label: string): void {
  if (ok) {
    passed++;
    console.log(`  PASS ${label}`);
  } else {
    failed++;
    console.error(`  FAIL ${label}`);
  }
}

function main(): void {
  const { props, errors } = extractProperties();
  check(errors.length === 0, `extractProperties reports no errors (${errors.join("; ")})`);
  check(props.tool_count === 37, `tool_count is 37 (got ${props.tool_count})`);
  check(props.prompt_count === 6, `prompt_count is 6 (got ${props.prompt_count})`);
  const surface = extractServerSurface();
  check(
    JSON.stringify(surface.prompt_names) ===
      JSON.stringify(["badge_briefing", "intro", "narrate", "novel_setup", "run_workflow", "session_zero"]),
    `prompt names from server registrations (got ${surface.prompt_names.join(",")})`,
  );
  check(!("resource_count" in props), "resource_count is not a spec property");

  const dir = mkTempRoot("wiki-gate-fixture-");
  try {
    const good = join(dir, "good.md");
    writeFileSync(good, `date: <!-- @spec:date -->${props.date}\n`);
    check(findStaleMarkers(good, props).length === 0, "current @spec markers pass");

    const stale = join(dir, "stale.md");
    writeFileSync(stale, "date: <!-- @spec:date -->1999-01-01\n");
    check(findStaleMarkers(stale, props).length === 1, "a stale @spec marker is reported");

    const unknown = join(dir, "unknown.md");
    writeFileSync(unknown, "tools: <!-- @spec:resource_count -->0\n");
    const unknownFindings = findStaleMarkers(unknown, props);
    check(
      unknownFindings.length === 1 && /unknown or retired/.test(unknownFindings[0].expected),
      "unknown/retired @spec property is reported, not skipped",
    );

    // Wiki check fixtures: each check fails on a faulty fixture and passes on a
    // corrected one.
    const typed = "**Tutorial.**\n\nBody.\n";
    const files = (...entries: [string, string][]): WikiFile[] =>
      entries.map(([name, text]) => ({ path: join(dir, name), text }));

    check(checkPageTypes(files(["Good.md", `# Good\n\n${typed}`])).ok, "page-types accepts a typed page");
    check(!checkPageTypes(files(["Bad.md", "# Bad\n\nBody.\n"])).ok, "page-types rejects a missing label");

    check(checkCitationPolicy(files(["Good.md", `# Good\n\n${typed}No citations here.\n`])).ok, "citation-policy accepts clean tutorial");
    check(
      !checkCitationPolicy(files(["Bad.md", `# Bad\n\n${typed}See REQ-001 and spec §5.1 and §6.2.\n`])).ok,
      "citation-policy rejects REQ, spec and bare section citations",
    );
    check(
      checkCitationPolicy(files(["Ref.md", "# Ref\n\n**Reference.** REQ-001 spec §5.1.\n"])).ok,
      "citation-policy exempts Reference pages",
    );

    check(checkBannedClaims(files(["Good.md", "The base server is ruleset-free.\n"])).ok, "banned-claims accepts clean text");
    check(!checkBannedClaims(files(["Bad.md", "D&D 5e ships today.\n"])).ok, "banned-claims rejects a stale claim");

    check(
      checkInstallParity(
        files(
          ["Getting-Started.md", 'Run npx -y holonovel and use "mcpServers". Node.js 22+.\n'],
          ["FAQ.md", "Run npx -y holonovel. Node.js 22+.\n"],
          ["Building-a-Server.md", "Node.js 22+.\n"],
        ),
        "22",
        "Run npx -y holonovel. Requires Node.js 22+.",
      ).ok,
      "install-parity accepts the corrected guides",
    );
    check(
      !checkInstallParity(
        files(
          ["Getting-Started.md", "Run npm run start. Node.js 24+.\n"],
          ["FAQ.md", "Node.js 24+.\n"],
          ["Building-a-Server.md", "Node.js 24+.\n"],
        ),
        "22",
        "Run npx -y holonovel. Requires Node.js 22+.",
      ).ok,
      "install-parity rejects stale install and Node claims",
    );

    const notes = (...extra: [string, string][]): WikiFile[] =>
      files(
        ["Home.md", "<!-- wiki:is-for-me -->\n"],
        ["Character-Creation.md", "<!-- wiki:requires-ruleset -->\n"],
        ["Combat.md", "<!-- wiki:requires-ruleset -->\n"],
        ["Playing-the-Game.md", "<!-- wiki:requires-ruleset -->\n"],
        ["Game-Mastering.md", "<!-- wiki:solo-play -->\n"],
        ["Example-Session.md", "# Example\n\n**Tutorial.**\n"],
        ["Preparing-a-Session.md", "# Prep\n\n**How-to.**\n"],
        ...extra,
      );
    check(checkRequiredNotices(notes(), dir).ok, "required-notices accepts all anchors and new pages");
    const missing = notes().filter((f) => !f.path.endsWith("Home.md"));
    check(!checkRequiredNotices(missing, dir).ok, "required-notices rejects a missing anchor");

    const sideDir = join(dir, "sidebar");
    mkdirSync(sideDir, { recursive: true });
    writeFileSync(join(sideDir, "Good.md"), "page\n");
    writeFileSync(join(sideDir, "_Sidebar.md"), "- [Good](Good)\n");
    check(validateWikiManifest(sideDir).ok, "sidebar-manifest accepts a listed page");
    writeFileSync(join(sideDir, "_Sidebar.md"), "- [Other](Other)\n");
    check(!validateWikiManifest(sideDir).ok, "sidebar-manifest rejects an unlisted page or dead link");

    const names = WIKI_TOOL_GROUPS.flatMap((g) => g.tools);
    const defs = {
      tool_count: names.length,
      tools: names.map((name, i) => ({
        name,
        title: `Tool ${i}`,
        description: `Does thing ${i}. Use when tested.`,
        action_enum: i === 0 ? [] : ["act"],
      })),
    } as ToolsDefinitions;
    const propsForTools = { ...props } as SpecProperties;
    propsForTools.tool_count = names.length;
    propsForTools.prompt_count = 6;
    const rendered = renderToolsRegion(propsForTools, defs, WIKI_TOOL_GROUPS);
    check(HOST_PROMPTS.length === 6, "HOST_PROMPTS lists six prompts");
    check(
      rendered.includes(`**${names.length} tools**`) && rendered.includes("| `set_badge` | — |"),
      "renderer includes counts and action-less tool row",
    );
    const withMarkers = "# Tools\n\n<!-- @wiki:tools:start -->\nold\n<!-- @wiki:tools:end -->\n";
    check(!checkToolsFreshness(files(["Tools.md", withMarkers]), propsForTools, defs).ok, "tools-freshness rejects stale region");
    const fresh = replaceToolsRegion(withMarkers, rendered);
    check(extractToolsRegion(fresh).body === rendered.trim(), "replaceToolsRegion writes the rendered body");
    check(checkToolsFreshness(files(["Tools.md", fresh]), propsForTools, defs).ok, "tools-freshness accepts fresh region");
    let rejected = false;
    try {
      renderToolsRegion(propsForTools, { tool_count: names.length, tools: defs.tools.slice(0, 2) }, WIKI_TOOL_GROUPS);
    } catch {
      rejected = true;
    }
    check(rejected, "renderer rejects incomplete tool definitions");

    check(
      checkMarkers(files(["M.md", `date: <!-- @spec:date -->${props.date}\n`]), props).ok,
      "checkMarkers accepts current marker",
    );
    check(!checkMarkers(files(["M.md", "x: <!-- @spec:resource_count -->0\n"]), props).ok, "checkMarkers rejects retired marker");
  } finally {
    try {
      rmSync(dir, { recursive: true, force: true });
    } catch {
      // Leftover fixture root is harmless; the reaper covers registered prefixes.
    }
  }

  console.log(`\nwiki-gate self-tests: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

try {
  main();
} catch (e: unknown) {
  console.error(`fatal: ${(e as Error)?.message ?? e}`);
  process.exit(2);
}
