// empty-result.ts — REQ-668 structured empty-result reasons.
//
// One source for the covered action-to-reason table and the helper every
// covered handler uses to attach `structuredContent.no_results_reason`.

export const EMPTY_RESULT_TABLE = {
  "manage_novel.list": ["empty_store"],
  "manage_adventure.list": ["empty_store"],
  "manage_codex.list": ["empty_store"],
  "manage_note.list": ["empty_store"],
  "manage_note.list_server": ["empty_store"],
  "manage_story.list": ["empty_store"],
  "manage_character.roster_list": ["empty_store"],
  "manage_lore.list": ["empty_store", "filtered_by_badge"],
  "manage_lore.secret_list": ["empty_store", "filtered_by_badge"],
  "manage_ruleset.search": ["not_loaded", "not_configured", "no_matches"],
  "manage_belief.list": ["empty_store", "not_configured"],
  "manage_belief.evidence": ["empty_store", "not_configured"],
  "manage_belief.conflicts": ["empty_store", "not_configured"],
  "manage_belief.perception_list": ["empty_store", "not_configured"],
  "manage_belief.subjective_list": ["empty_store", "not_configured"],
  "manage_belief.knowledge_query": ["empty_store", "not_configured", "no_matches"],
  "manage_knowledge.index_list": ["not_built", "empty_store", "filtered_by_badge"],
  "manage_knowledge.index_relations": ["not_built", "empty_store", "filtered_by_badge"],
  "manage_knowledge.index_search": ["not_built", "empty_store", "no_matches", "filtered_by_badge"],
  "manage_knowledge.graph_nodes": ["not_built", "empty_store", "no_matches", "filtered_by_badge"],
  "manage_knowledge.graph_edges": ["not_built", "empty_store", "no_matches", "filtered_by_badge"],
  "manage_knowledge.graph_neighbors": ["not_built", "empty_store", "no_matches", "filtered_by_badge"],
} as const;

export type EmptyResultAction = keyof typeof EMPTY_RESULT_TABLE;
export type EmptyResultReason =
  | "empty_store"
  | "no_matches"
  | "not_built"
  | "filtered_by_badge"
  | "not_configured"
  | "not_loaded";

export function allowedReasons(action: string): readonly string[] {
  return (EMPTY_RESULT_TABLE as Record<string, readonly string[]>)[action] ?? [];
}

export function reasonAllowed(action: string, reason: EmptyResultReason): boolean {
  return allowedReasons(action).includes(reason);
}

/** Attach the structured empty-result reason to an OK/raw envelope. */
export function withNoResultsReason<T extends { structuredContent?: any }>(
  result: T,
  action: EmptyResultAction,
  reason: EmptyResultReason,
): T {
  if (!reasonAllowed(action, reason)) {
    throw new Error(`No-results reason '${reason}' is not allowed for '${action}'`);
  }
  if (result.structuredContent && typeof result.structuredContent === "object") {
    result.structuredContent.no_results_reason = reason;
  }
  return result;
}

export function isMutatingEmptyAction(action: string): boolean {
  return Object.hasOwn(EMPTY_RESULT_TABLE, action);
}
