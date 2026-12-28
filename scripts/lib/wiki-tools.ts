// wiki-tools.ts — deterministic renderer for the wiki Tools catalog region. [library]
//
// The region between the start/end markers in .holonovel-state/wiki/Tools.md is
// generated from holonovel/tool-definitions.json and the curated group map.

import type { SpecProperties } from "./spec-properties.js";
import type { WikiToolGroup } from "./wiki-tool-groups.js";

export interface ToolDefinition {
  name: string;
  title?: string;
  description?: string;
  action_enum?: string[];
}

export interface ToolsDefinitions {
  tool_count?: number;
  tools: ToolDefinition[];
}

export const TOOLS_START_MARKER = "<!-- @wiki:tools:start -->";
export const TOOLS_END_MARKER = "<!-- @wiki:tools:end -->";

export const HOST_PROMPTS: { name: string; summary: string }[] = [
  { name: "intro", summary: "Welcome and getting started." },
  { name: "badge_briefing", summary: "The current badge's full briefing: scene, lore, signals, and turn handoff." },
  { name: "session_zero", summary: "A guided agreement on tone, safety, and the crew before play." },
  { name: "novel_setup", summary: "A three-step wizard: characters, story source, session zero." },
  { name: "run_workflow", summary: "Maps a natural-language intent to the right tool." },
  { name: "narrate", summary: "State-composed narration clearance for the active moment." },
];

function escapeCell(text: string): string {
  return text.replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();
}

function summarize(tool: ToolDefinition): string {
  const desc = (tool.description ?? "").trim();
  const title = (tool.title ?? tool.name).trim();
  const useIndex = desc.search(/\bUse when:/);
  const head = (useIndex >= 0 ? desc.slice(0, useIndex) : desc).trim();
  const sentence = head.split(/(?<=\.)\s+/)[0]?.trim() ?? "";
  if (!sentence) return escapeCell(title);
  return escapeCell(`${title} — ${sentence}`);
}

function actionsCell(tool: ToolDefinition): string {
  const actions = tool.action_enum ?? [];
  if (actions.length === 0) return "—";
  return actions.map((a) => `\`${a}\``).join(", ");
}

/** Render the full tools region body (between markers, excluding the markers). */
export function renderToolsRegion(props: SpecProperties, defs: ToolsDefinitions, groups: WikiToolGroup[]): string {
  const byName = new Map(defs.tools.map((t) => [t.name, t]));
  const seen = new Set<string>();
  const lines: string[] = [];

  lines.push(
    `The base holonovel server registers **${props.tool_count} tools** and **${props.prompt_count} host prompts**.`,
  );
  lines.push("");
  lines.push(
    "Each tool is an *action-discriminator*: one tool name with an `action` parameter that selects what it does. Installed ruleset packages register their own tools at runtime under a `<slug>_` prefix (for example `mothership_search_rules`), so those are not listed here — run `manage_context (action: discover)` or `manage_ruleset (action: list)` to see the live set for your server. Compatibility alias actions remain accepted but are not re-enumerated here.",
  );
  lines.push("");
  lines.push(
    "Most mutation actions are Game Master-gated and read actions are badge-filtered — see [Badges](Badges) for the full access matrix.",
  );
  lines.push("");

  for (const group of groups) {
    lines.push(`### ${group.title}`);
    lines.push("");
    lines.push("| Tool | Actions | What it does |");
    lines.push("|------|---------|--------------|");
    for (const name of group.tools) {
      if (seen.has(name)) throw new Error(`wiki tool groups list ${name} more than once`);
      seen.add(name);
      const tool = byName.get(name);
      if (!tool) throw new Error(`wiki tool groups name unknown tool ${name}`);
      lines.push(`| \`${tool.name}\` | ${actionsCell(tool)} | ${summarize(tool)} |`);
    }
    lines.push("");
  }

  const missing = defs.tools.map((t) => t.name).filter((n) => !seen.has(n));
  if (missing.length > 0) throw new Error(`wiki tool groups omit: ${missing.join(", ")}`);
  if (defs.tools.length !== props.tool_count) {
    throw new Error(`tool definitions have ${defs.tools.length} tools, expected ${props.tool_count}`);
  }
  if (HOST_PROMPTS.length !== props.prompt_count) {
    throw new Error(`HOST_PROMPTS has ${HOST_PROMPTS.length} entries, expected ${props.prompt_count}`);
  }

  lines.push("### Prompts");
  lines.push("");
  lines.push(`The server ships ${props.prompt_count} host prompts, surfaced in your client's prompt list:`);
  lines.push("");
  for (const p of HOST_PROMPTS) lines.push(`- **${p.name}** — ${p.summary}`);
  lines.push("");
  lines.push(
    "### Resources",
    "",
    "The server also registers read-only resource surfaces for direct lookup — from `novel://current` and `entity://{id}` through `room://{id}`, `npc://{id}`, `lore://{key}`, `world://map`, `audit://novel`, `codex://{id}`, the `guidance://` and `synthesis://` surfaces, and the four MCP Apps UI surfaces (`ui://character-sheet`, `ui://codex`, `ui://lore`, `ui://novel`) added for MCP Apps clients. Resource and resource-template counts are reported live by `manage_diagnostics (action: health)` rather than pinned here.",
 );

  return lines.join("\n");
}

export function extractToolsRegion(text: string): { found: boolean; body: string; start: number; end: number } {
  const start = text.indexOf(TOOLS_START_MARKER);
  const end = text.indexOf(TOOLS_END_MARKER);
  if (start === -1 || end === -1 || end < start) return { found: false, body: "", start: -1, end: -1 };
  const bodyStart = start + TOOLS_START_MARKER.length;
  return {
    found: true,
    body: text.slice(bodyStart, end).replace(/^\n+/, "").replace(/\n+$/, ""),
    start,
    end,
  };
}

export function replaceToolsRegion(text: string, regionBody: string): string {
  const region = extractToolsRegion(text);
  if (!region.found) {
    throw new Error(`Tools.md has no ${TOOLS_START_MARKER} … ${TOOLS_END_MARKER} marker pair`);
  }
  return (
    text.slice(0, region.start) +
    TOOLS_START_MARKER +
    "\n" +
    regionBody.trimEnd() +
    "\n" +
    TOOLS_END_MARKER +
    text.slice(region.end + TOOLS_END_MARKER.length)
  );
}
