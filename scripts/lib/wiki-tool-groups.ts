// wiki-tool-groups.ts — curated wiki grouping of the server tool surface. [library]
//
// The renderer rejects a missing or duplicated tool, so adding a tool to
// holonovel/tool-definitions.json requires naming its wiki group.

export interface WikiToolGroup {
  title: string;
  tools: string[];
}

export const WIKI_TOOL_GROUPS: WikiToolGroup[] = [
  {
    title: "Session and badges",
    tools: ["set_badge", "respond_decision", "open_session", "take_turn", "close_session", "manage_history", "manage_staging"],
  },
  {
    title: "Characters and mechanics",
    tools: ["manage_character", "manage_identity", "resolve_mechanic"],
  },
  {
    title: "NPCs and agents",
    tools: ["manage_npc", "manage_agent"],
  },
  {
    title: "World model",
    tools: ["manage_world", "run_command"],
  },
  {
    title: "Combat and clocks",
    tools: ["manage_combat", "manage_condition", "manage_countdown"],
  },
  {
    title: "Scene and narrative",
    tools: ["manage_scene", "manage_faction", "manage_vow", "manage_relationship", "manage_story"],
  },
  {
    title: "Lore, belief, and knowledge",
    tools: ["manage_lore", "manage_knowledge", "manage_corpus", "manage_belief", "manage_causality"],
  },
  {
    title: "Novels, notes, codex, and archives",
    tools: ["manage_novel", "manage_note", "manage_codex", "manage_archive", "manage_artifact"],
  },
  {
    title: "Adventures, rulesets, and diagnostics",
    tools: ["manage_adventure", "manage_ruleset", "manage_diagnostics"],
  },
  {
    title: "Synthesis and context",
    tools: ["manage_synthesis", "manage_context"],
  },
];
